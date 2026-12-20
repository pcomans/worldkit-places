import fs from 'node:fs'
import {createRequire} from 'node:module'
const [root,osm]=process.argv.slice(2)
const load=n=>import(root+'/pipeline/lib/'+n+'.mjs')
const {createProjection}=await load('projection')
const {readBuildingFile,fitCheck}=await load('building-file')
const {buildingFileSolids}=await load('building-draw')
const {courtOffsets}=await load('courtyards')
const {default:earcut}=await import(createRequire(root+'/package.json').resolve('earcut'))
const {execFileSync}=await import('node:child_process')
const features=JSON.parse(execFileSync('osmium',['export',osm,'-f','geojson','-a','type,id'],{maxBuffer:64e6})).features
const proj=createProjection({lon:-122.3708,lat:37.8237}).toPlan
const get=k=>features.find(f=>f.properties['@id']==k && f.geometry.type==='MultiPolygon').geometry.coordinates[0].map(r=>r.slice(0,-1).map(proj))
const [ring,...courtyards]=get(260282390)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=['w1258748457', 'w1258748458']
const plans=members.map(k=>get(+k.slice(1)).map(r=>r.map(local)))
const key={map_id:'w260282390',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
const raw = {
  geometry_budget:"unlimited",format: "worldkit/building",
  version: 1,
  key,
  written: { model: "GPT-6", date: "2026-12-20", description: "description.md" },
  fit: {
    outline: {
      lengths_m: edges.map((e) => round(e[1])),
      turns_deg: edges.map(([i, , a]) => round(((a - edges.at(i - 1)[2] + 540) % 360) - 180)),
      e0_bearing_deg: (450 - edges[0][2]) % 360,
      ev: "measured: local WGS84 projection of OSM outline",
    },
    members, courtyards:courtOffsets(courtyards,ring[0]),
    stands_on: "ground",
    base: { elevation_m: 4.534, ev: "measured: site survey grade" },
  },
  frame: { origin: "e0.start", u_along: ["e0"] },
  volumes: [],
};
const tau = 2 * Math.PI,
  seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
  rect = (x, y, X, Y) => [
    [x, y],
    [X, y],
    [X, Y],
    [x, Y],
  ],
  circle = (x, y, r, n = 24, b = r) => seq(n, (i) => [x + r * Math.cos((i * tau) / n), y + b * Math.sin((i * tau) / n)]);
let v;
function part(id, swatch, ev = "inferred: Street View, dimensions from 2023 EPT and bay spacing", far = "none") {
  v = { id, kind: "solid", swatch, vertices: [], triangles: [], ev, far };
  raw.volumes.push(v);
}
function mesh(vertices, tris) {
  const off = v.vertices.length;
  v.vertices.push(...vertices.map(([x, y, z]) => [round(x), round(y), round(z - base)]));
  v.triangles.push(...tris.map((t) => t.map((i) => i + off)));
}
function loft(rings) {
  const n = rings[0].length,
    m = (rings.length - 1) * n,
    t = [];
  for (let i = 1; i < n - 1; i++) t.push([0, i + 1, i], [m, m + i, m + i + 1]);
  for (let j = 0; j < m; j += n)
    for (let i = 0; i < n; i++) {
      let a = i + j,
        b = ((i + 1) % n) + j;
      t.push([a, b, b + n], [a, b + n, a + n]);
    }
  mesh(rings.flat(), t);
}
function slab(p, z, Z, holes = []) {
  const rings = [p, ...holes.map((h) => h.slice().reverse())],
    points = rings.flat(),
    n = points.length,
    tri = [],
    starts = [];
  let o = 0;
  for (const r of rings) {
    if (o) starts.push(o);
    for (let i = 0; i < r.length; i++) {
      const a = o + i,
        b = o + ((i + 1) % r.length);
      tri.push([a, b, b + n], [a, b + n, a + n]);
    }
    o += r.length;
  }
  const idx = earcut(points.flat(), starts);
  for (let i = 0; i < idx.length; i += 3) {
    let [a, b, c] = idx.slice(i, i + 3);
    tri.push([a, c, b], [a + n, b + n, c + n]);
  }
  mesh(
    [z, Z].flatMap((h) => points.map(([x, y]) => [x, y, typeof h === "function" ? h(x, y) : h])),
    tri,
  );
}
const box = (x, y, z, X, Y, Z) => slab(rect(x, y, X, Y), z, Z);
const add = (p, d, k = 1) => p.map((a, i) => a + d[i] * k),
  unit = (p) => p.map((a) => a / Math.hypot(...p)),
  cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
function rail(a, b, r, n = 4) {
  const dir = unit(add(b, a, -1)),
    u = unit(cross(dir, Math.abs(dir[2]) > 0.97 ? [0, 1, 0] : [0, 0, 1])),
    w = cross(dir, u);
  loft(
    [a, b].map((p) =>
      seq(n, (i) => {
        let angle = ((i + 0.5) * tau) / n;
        return add(add(p, u, r * Math.cos(angle)), w, r * Math.sin(angle));
      }),
    ),
  );
}
const parsedBuild=()=>{
 const parsed=readBuildingFile(raw,'w260282390')
 const fit=fitCheck(parsed,{...key,outline:ring,courtyards,members,stands_on:'ground'})
 if(!fit.fits)throw Error(fit.failures)
 const result=buildingFileSolids(raw,parsed,fit)
 console.log('validated',result.triangles)
 fs.writeFileSync('building.json',JSON.stringify(raw)+'\n')
}
// Surface coordinates x along the facade, z vertical, d outward.
// Keep the adjoining runs on separate mortar beds and reveals at the corners.
let active,cache,bed=0
function face(name,x,y,a,ev,dz=(bed++)*.00113){
 const u=Math.cos(a),w=Math.sin(a)
 cache=new Map()
 active={name,ev,p:(X,Z,D,level=false)=>[x+u*X+w*(D+.39*dz),y+w*X-u*(D+.39*dz),Z+(level?0:dz)]}
}
function colour(sw){
 if(!cache.has(sw)){part(active.name+'-'+cache.size,sw,active.ev);cache.set(sw,v)}
 v=cache.get(sw)
}
// Retain broad window masses in the far union. A batch groups panes
// of one bay while the near form keeps its original separated sashes.
function panel(sw,poly,d,D,batch=null){
 if(batch===null)colour(sw)
 else{
  let key='glazing-'+batch+'-'+sw.replace('.','-')
  if(!cache.has(key)){
   part(active.name+'-'+key,sw,active.ev,String(batch).startsWith('angle-')?'plan':'bounds')
   cache.set(key,v)
  }
  v=cache.get(key)
 }
 let n=poly.length,t=[],idx=earcut(poly.flat())
 for(let i=0;i<idx.length;i+=3){let [a,b,c]=idx.slice(i,i+3);t.push([a,c,b],[a+n,b+n,c+n])}
 for(let i=0;i<n;i++){let j=(i+1)%n;t.push([i,j,j+n],[i,j+n,i+n])}
 mesh([d,D].flatMap(h=>poly.map(([x,z])=>active.p(x,z,h,batch!==null))),t)
}
const strip=(sw,x,z,X,Z,d,D)=>panel(sw,rect(x,z,X,Z),d,D)
const arc=(x,z,r,n=16)=>seq(n+1,i=>[x+r*Math.cos(i*Math.PI/n),z+r*Math.sin(i*Math.PI/n)])
const ivory='stone_terracotta.0',sand='stone_terracotta.1',tan='stone_terracotta.2',stone='stone_terracotta.15',brick='brick.16',brown='brick.3',ash='stone_terracotta.17',frame='frame.0',brass='metal_sheet.6',black='metal_sheet.8',gray='metal_sheet.2',roof='roof.0',glass='glass.0',deep='glass.2',green='glass.1',bronze='metal_sheet.10',shade='stone_terracotta.7'
const inferred='inferred: 2023 roof survey and mapped footprint',extrapolated='guess: related street rhythms on unobserved walls'
function mass(id,x,y,X,Y,z,Z,mat,far='bounds'){part(id,mat,inferred,far);box(x,y,z,X,Y,Z)}
function sides(id,x,y,X,Y,fn){
 for(let [i,[u,w,l]] of [[x,y,X-x],[X,y,Y-y],[X,Y,X-x],[x,Y,Y-y]].entries()){
  face(id+'-'+i,u,w,i*Math.PI/2,i===1||i===3?extrapolated:undefined);fn(l,i)
 }
}
function windowBay(x,b,t,r,cols=1,rows=2,sw=frame,g=glass,d=0,batch=null){
 panel(g,rect(x-r,b,x+r,t),d-.038,d+.054,batch)
 for(let i=0;i<=cols;i++){
  let u=x-r+i*2*r/cols,a=i===0||i===cols?.052:.026
  strip(sw,u-a,b-.018,u+a,t+.018,d-.021,d+.13)
 }
 for(let i=0;i<=rows;i++){
  let z=b+i*(t-b)/rows
  strip(sw,x-r-.023,z-.036,x+r+.023,z+.036,d+.031,d+.159)
 }
}
function moulding(l,z,sw=sand,dp=.38){
 for(let [i,[lo,hi,D]] of [[-.52,-.41,.46],[-.39,-.14,.7],[-.117,.02,1]].entries())
  strip(sw,-.02,lo+z,l+.02,hi+z,-.04,dp*D)
}
function column(x,b,t,r,sw=sand,d=.16){
 const [u,w]=active.p(x,0,d)
 colour(sw)
 loft([[b,r*1.07],[b+.44,r],[t-.45,r*.86],[t,r*.95]].map(([z,R])=>circle(u,w,R,12).map(q=>[...q,z])))
 for(let [z,Z,R] of [[b-.02,b+.24,1.45],[b+.27,b+.37,1.22],[t-.39,t-.29,1.08],[t-.18,t+.023,1.38]])slab(circle(u,w,r*R,12),z,Z)
}
function dentils(L,z,n,sw=sand,d=.52){for(let i=0;i<n;i++){let x=(i+.5)*L/n;strip(sw,x-.088,z-.18,x+.088,z,-.08,d)}}
function fan(x,z,r,R,sw,d,D){panel(sw,[...arc(x,z,R),...arc(x,z,r).reverse()],d,D)}
function roofPlant(id,x,y,w,h,z,H,n){
 mass(id,x,y,x+w,y+h,z-.031,z+H,gray)
 mass(id+'-cap',x-.12,y-.12,x+w+.12,y+h+.12,z+H-.08,z+H+.09,roof)
 part(id+'-extract',black,'guess: rooftop plant details')
 for(let i=0;i<n;i++)slab(circle(x+(i+.5)*w/n,y+h*.5,Math.min(.38*w/n,.39*h),16),z+H+.06,z+H+.36)
}
function sash(x,b,t,r,arched,cols=6,rows=5,sw=frame,pane=glass,batch=null){
 const spring=t-(arched?r:0)
 const poly=arched?[[x-r,b],[x+r,b],...arc(x,spring,r)]:rect(x-r,b,x+r,t)
 panel(pane,poly,-.05,.071,batch)
 const top=dx=>spring+(arched?Math.sqrt(Math.max(0,r*r-dx*dx)):0)
 for(let i=0;i<=cols;i++){
  let a=i*2*r/cols-r,w=(i%2===0?.042:.018)
  strip(sw,x+a-w,b-.016,x+a+w,top(a)+.035,.055,i%2===0?.153:.124)
 }
 for(let j=0;j<=rows;j++){
  const z=b+(t-b)*j/rows
  if(arched&&j===rows)continue
  const h=j===0||j===rows||j===rows-1?.039:.018
  let f=arched&&z>spring?Math.sqrt(r*r-(z-spring)**2):r
  strip(sw,x-f-.012,z-h,x+f+.012,z+h,.08,.141)
 }
 if(arched)panel(sw,[...arc(x,spring,r+.027),...arc(x,spring,r-.04).reverse()],.046,.147)
 strip(grey,x-r-.1,b-.107,x+r+.1,b-.04,.026,.382)
}
const grey=ash
function ionic(x,b,t,r,mat=sand,d=.19){
 column(x,b,t,r,mat,d)
 for(let s of [-1,1]){
  let u=x+s*r*.86
  panel(mat,circle(u,t-.159,r*.53,16),d+r*.38,d+r*1.19)
  panel(ash,circle(u,t-.159,r*.318,14),d+r*1.14,d+r*1.235)
  panel(mat,circle(u,t-.159,r*.176,12),d+r*1.21,d+r*1.29)
 }
}
function door(x,b,t,sw=bronze,d=.22){
 strip(sw,x-1.57,b,x+1.57,t,d-.12,d)
 for(let i of [-1,1]){
  let X=x+.72*i
  windowBay(X,b+.21,t-.18,.624,1,1,sw,deep,d)
  strip(brass,x+i*.251-.028,b+.76,x+i*.251+.028,b+1.58,d+.124,d+.268)
  strip(brass,X-.673,b+.02,X+.673,b+.18,d-.02,d+.04)
 }
}
// Low-slope roof membrane sits inside the masonry perimeter. Retain the
// deck at every distance and reserve the flashing upstands for close views.
function deck(id,x,y,X,Y,z,mat='roof_membrane.2'){
 part('deck-'+id,mat,'guess: flat roof finish from top level of surveyed wing','bounds')
 box(x,y,z-.055,X,Y,z+.114)
 part('coping-'+id,'metal_sheet.20','guess: galvanized coping over perimeter')
 for(let h of [y,Y])box(x-.057,h-.102,z-.027,X+.057,h+.102,z+.339)
 for(let h of [x,X])box(h-.102,y+.035,z-.019,h+.102,Y-.035,z+.345)
}
mass('hall',.12,.11,41.78,37.05,0,7.99,stone)
mass('battery',.14,20.71,18.21,37.02,7.97,44.57,stone)
mass('bush',24.26,.13,41.8,12.55,7.92,44.54,stone)
mass('shaft',15.21,11.42,41.81,37.06,7.94,65.33,stone)
mass('shoulders',16.4,12.52,41.75,37.01,65.3,108.84,stone)
mass('crown',18.29,14.04,40.52,35.56,108.8,116.87,sand)
mass('top',19.11,14.89,39.72,34.77,116.81,117.19,roof)
part('antenna',gray)
rail([29,24,117.01],[29,24,131.18],.108,8)
function shell(x,b,r,mat=ivory){
 panel(mat,circle(x,b,r,12),.239,.419)
 for(let i=-2;i<=2;i++){
  let a=i*.405
  let u=x+Math.sin(a)*r*.69,w=b+Math.cos(a)*r*.53
  panel(sand,[[x+i*.034-.013,b-r*.88],[x+i*.034+.013,b-r*.88],[u+.04,w],[u-.04,w]],.411+i*.002,.448+i*.002)
 }
}
function storefront(id,x,y,a,L,N){
 face(id,x,y,a)
 let q=L/N
 strip(ash,.007,.02,L-.007,1.171,-.06,.134)
 for(let j=0;j<N;j++){
  let m=q*(j+.5),main=id==='bush'&&j===4
  if(main){
   let r=2.47
   sash(m,.16,9.96,r,true,4,4,black,deep,"main")
   for(let i=0;i<5;i++){
    let R=r+.074+i*.164,D=.35+i*.162
    fan(m,9.96-r,R,R+.159,i%2?stone:sand,-.138,D)
    for(let side of [-1,1]){
     let u=m+side*(R+.078)
     strip(i%2?stone:sand,u-.08,.077,u+.08,9.96-r-.004,-.211,D+.001)
     for(let k=0;k<7;k++)panel(ash,circle(u,1.72+k*.772,.059,8),D-.026,D+.036)
    }
   }
   for(let i=0;i<4;i++)strip(ash,m-2.41,.02+i*.118,m+2.41,.135+i*.118,.163,1.16-i*.211)
   door(m,.493,4.61,black,.19)
   continue
  }
  const r=q*.356
  windowBay(m,.143,6.66,r,4,2,black,deep,.113,j)
  if(j===1||j===N-2)door(m,.16,3.46,bronze,.316)
  for(let s of [-1,1])panel(stone,circle(m+s*r,6.64,.304,12),-.013,.354)
  let n=j===0||j===N-1?2:3
  for(let k=0;k<n;k++){
   let u=m+(k-(n-1)*.5)*1.48
   sash(u,7.76,10.12,.543,true,1,2,frame,glass)
  }
  strip(sand,m-r-.24,7.45,m+r+.24,7.62,-.079,.203)
 }
 moulding(L,11.47,ash)
 for(let j=0;j<N;j++)shell((j+.5)*q,11.12,.202)
}
storefront('bush',41.8,.13,Math.PI/2,36.89,6)
storefront('battery',41.81,37.05,Math.PI,41.64,7)
function flutes(id,x,y,a,L,N,b,t,main=false){
 face(id,x,y,a,main?undefined:extrapolated)
 let q=(L-1.48)/N
 for(let j=0;j<N;j++){
  let m=.74+q*(j+.5),u=m-q*.5
  let isolated=(j===0||j===N-1)
  if(!isolated)panel(black,rect(m-q*.333,b+.019,m+q*.333,t-.5),-.037,.023,j)
  for(let z=b+.441;z<t-2.51;z+=3.88){
   windowBay(m,z,z+2.437,q*(isolated?.24:.314),1,2,frame,j%3===2?deep:glass,.028)
   if(isolated)strip(ash,m-q*.286,z-.169,m+q*.286,z-.073,-.15,.178)
   else strip('metal_sheet.18',m-q*.282,z+2.597,m+q*.282,z+2.746,-.056,.083)
  }
  if(j!==0){
   strip(stone,u-q*.163,b-.224,u+q*.163,t-.123,-.143,.273)
   strip(ivory,u-.16,b-.54,u+.16,t+.007,-.18,.327)
   strip(tan,u-.089,b-.26,u+.089,b+2.5,.29,.373)
   shell(u,b+.32,.254)
   for(let i=-1;i<=1;i++)strip(sand,u+i*.135-.048,t-2.66,u+i*.135+.048,t+.226-.39*Math.abs(i),.069,.386)
  }
 }
}
flutes('bush-wing',41.8,.14,Math.PI/2,11.22,4,11.48,44.5,true)
flutes('battery-wing',15.21,37.02,Math.PI,15.06,5,11.5,44.51,true)
flutes('bush-verticals',41.81,11.43,Math.PI/2,25.6,9,11.5,65.31,true)
flutes('battery-verticals',41.81,37.06,Math.PI,26.55,9,11.5,65.31,true)
flutes('court-south',15.21,11.42,0,26.56,9,11.6,65.22)
flutes('court-west',15.21,37.06,-Math.PI/2,25.6,9,11.6,65.22)
sides('upper',16.4,12.52,41.75,37.01,(L,i)=>{
 const [x,y]=[[16.4,12.52],[41.75,12.52],[41.75,37.01],[16.4,37.01]][i]
 flutes('pilasters-'+i,x,y,i*Math.PI/2,L,9,65.43,108.73,true)
 moulding(L,108.84,sand,.49)
})
sides('arcade',18.29,14.04,40.52,35.56,L=>{
 for(let j=0;j<9;j++){
  let u=L*(j+.5)/9
  sash(u,109.55,114.88,.68,true,2,3,bronze,deep,j)
  fan(u,114.2,.744,.929,tan,-.021,.175)
  shell(u,115.67,.291)
 }
 moulding(L,116.87,sand,.67)
})
roofPlant('well',2.1,5,7.3,6.1,7.99,3.21,3)
deck('central',.47,.46,24.01,20.37,7.99)
deck('battery',.49,21.06,14.89,36.64,44.57)
deck('bush',24.61,.48,41.47,11.07,44.54)
deck('shaft',15.57,11.77,41.49,36.66,65.33)
deck('shoulders',16.73,12.81,41.38,36.72,108.84)
for(let [id,x,y,a,L,N] of [['rear-west',.14,37.02,-Math.PI/2,16.27,5],['court-a',.14,20.71,0,15.04,5],['rear-south',24.26,.13,0,17.54,5],['court-b',24.26,11.41,-Math.PI/2,11.25,3]]){
 face(id,x,y,a,extrapolated)
 for(let j=0;j<N;j++){
  let u=(j+.5)*L/N
  for(let f=0;f<9;f++)windowBay(u,9.35+3.879*f,11.73+3.879*f,.872,2,2)
  strip(sand,u-1.17,8.43,u-.981,43.89,-.161,.188)
 }
 moulding(L,44.54,tan,.44)
}

parsedBuild()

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
const [ring,...courtyards]=get(132238425)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=[]
const plans=members.map(k=>get(+k.slice(1)).map(r=>r.map(local)))
const key={map_id:'w132238425',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 3.181, ev: "measured: site survey grade" },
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
 const parsed=readBuildingFile(raw,'w132238425')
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
mass('base',.29,.03,67.69,82.27,0,10.85,tan)
mass('low',.31,.07,67.64,82.23,10.81,27.27,brick)
mass('market',.3,.05,30.13,82.25,27.23,43.03,brick)
mass('south',30.04,.042,67.61,13.46,27.16,43.06,brick)
mass('north',30.01,34.44,67.67,82.24,27.12,43.08,brick)
mass('market-penthouse',1.42,12.65,29.79,75.61,42.91,47.58,stone)
mass('penthouse-roof',13.83,8.68,29.64,73.71,42.89,48.98,roof)
mass('head',15.43,34.71,29.47,49.18,48.94,54.95,ash)
mass('upper-head',17.11,36.19,28.02,47.11,54.92,60.13,tan)
mass('upper-crest',19.1,38.76,25.85,44.71,60.09,64.91,sand)
sides('upper-piers',17.11,36.19,28.02,47.11,L=>{
 for(let j=0;j<4;j++)sash((j+.5)*L/4,55.64,59.21,.74,true,2,3,frame,deep)
 moulding(L,60.22,tan,.56)
})
roofPlant('east-box',45.74,45,8.22,10.81,43.08,3.43,3)
roofPlant('north-box',57.1,71.7,9.01,9.06,43.08,3.48,3)
sides('roof-arcade',1.42,12.65,29.79,75.61,L=>{
 let n=Math.floor(L/3)
 for(let j=0;j<n;j++)windowBay((j+.5)*L/n,44.26,46.91,1.17,2,3)
 moulding(L,47.71,tan,.52)
})
function facade(id,x,y,a,L,N,first=true,last=true){
 face(id,x,y,a,first?undefined:extrapolated)
 let q=(L-1.24)/N
 for(let j=0;j<N;j++){
  let u=.62+q*(j+.5),r=q*.407
  if(first){
   sash(u,.182,9.39,r,true,4,4,black,deep,id==='rear-low'?null:j)
   strip('metal_sheet.18',u-r,5.16,u+r,6.21,.137,.207)
   fan(u,9.39-r,r+.08,r+.301,sand,-.07,.299)
   fan(u,9.39-r,r+.316,r+.441,ivory,-.126,.37)
   panel(sand,[[u-.191,9.54],[u+.191,9.54],[u+.27,10.14],[u-.27,10.14]],.13,.52)
   for(let k=0;k<11;k++){
    let a=(k+.5)*Math.PI/11
    panel(tan,circle(u+(r+.191)*Math.cos(a),9.39-r+(r+.191)*Math.sin(a),.081,8),.27,.348)
   }
   if(j>0){
    ionic(u-q/2,.19,9.428-r,.392)
    panel(sand,circle(u-q/2,9.12,.586,16),-.128,.197)
    panel(tan,circle(u-q/2,9.12,.464,16),.118,.261)
    panel(ash,circle(u-q/2,9.12,.338,16),.19,.285)
   }
   if(j===Math.floor(N/2)||(id==='market'&&j===3))door(u,.063,3.69,frame,.327)
  }
  for(let s of [-1,1]){
   let X=u+s*q*.25
   for(let f=first?0:4;f<(last?7:4);f++){
    let b=11.72+3.886*f
    windowBay(X,b,b+2.239,.702,1,2,bronze,j%4===3?deep:glass,0,first&&id!=='rear-low'?j+"-tier-"+Math.floor(f/2):null)
    strip(brown,X-.906,b-.192,X+.906,b-.063,-.111,.244)
    strip(brown,X-.827,b+2.321,X+.827,b+2.518,-.03,.078)
   }
   if(last){
    windowBay(X,38.62,41.471,.801,2,2,frame,glass,0,j+"-arcade")
    column(X-q*.243,38.44,41.82,.245)
   }
  }
 }
 if(first){
  for(let x of [.38,L-.38])strip(tan,x-.301,.05,x+.301,10.33,-.13,.33)
  moulding(L,10.87,sand,.69);dentils(L,10.31,N*12,sand,.41)
 }
 if(last){
  moulding(L,38.17,tan,.571);moulding(L,42.98,sand,.949)
  dentils(L,42.411,N*9,tan,.78)
  for(let j=0;j<N*3;j++)strip(tan,(j+.5)*L/(N*3)-.18,41.95,(j+.5)*L/(N*3)+.18,42.35,-.09,.68)
 }
}
facade('south',.29,.03,0,67.4,11)
facade('bay',67.62,82.27,Math.PI,67.34,11)
facade('market',.29,82.219,-Math.PI/2,82.117,14)
facade('rear-low',67.69,.03,Math.PI/2,82.17,14,true,false)
facade('rear-high',67.67,34.44,Math.PI/2,47.722,8,false,true)
facade('rear-south',67.61,.06,Math.PI/2,13.36,2,false,true)
facade('court',30.13,13.46,Math.PI/2,20.94,3,false,true)
facade('court-north',30.15,34.44,0,37.47,6,false,true)
facade('court-south',67.57,13.46,Math.PI,37.42,6,false,true)
deck('market',.63,.37,29.88,81.92,43.03)
deck('south',30.24,.39,67.31,13.15,43.06)
deck('bay',30.26,34.79,67.35,81.88,43.08)
deck('court',30.51,13.81,67.34,34.11,27.27,'roof_gravel_or_pavers.1')
deck('upper',1.73,12.99,13.49,75.26,47.58,'roof_membrane.1')
deck('head',15.69,34.99,29.18,48.86,54.95)
deck('crest',19.41,39.03,25.44,44.35,64.91)
for(let [i,x,y] of [[1,45.72,44.997],[2,57.11,71.71]]){
 let L=i===1?8.2:8.98
 face('intake-'+i,x,y,0,extrapolated)
 strip(shade,.39,43.7,L-.39,45.94,-.039,.083)
 for(let k=0;k<13;k++)strip(gray,.42,43.83+k*.16,L-.42,43.9+k*.16,.051,.184)
}

parsedBuild()

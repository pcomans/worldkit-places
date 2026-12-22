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
const [ring,...courtyards]=get(1279504249)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=['w260291409', 'w1279504250']
const plans=members.map(k=>get(+k.slice(1)).map(r=>r.map(local)))
const key={map_id:'w1279504249',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 3.485, ev: "measured: site survey grade" },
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
 const parsed=readBuildingFile(raw,'w1279504249')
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
mass('podium',-.479,.202,43.68,42.304,0,7.19,stone)
mass('market',-.49,27.28,43.71,42.32,7.08,66.54,stone)
mass('return',-.06,.19,20.48,27.4,7.06,66.57,stone)
mass('roof-north',6.18,27.71,43.28,38.11,66.5,69.84,ash)
mass('roof-west',6.15,5.01,20.27,27.8,66.51,69.8,ash)
mass('lantern',6.32,15.79,18.79,28.81,69.71,79.28,stone)
mass('attic',7.32,16.79,17.79,27.81,79.24,84.74,sand)
mass('attic-cap',7.03,16.51,18.11,28.1,84.7,85.2,tan)
part('hip',gray,inferred,'bounds')
loft([rect(7.36,16.88,17.77,27.77).map(p=>[...p,85.1]),rect(10.1,20.16,15,24.51).map(p=>[...p,87.92])])
part('aerial',gray);rail([12.5,22,87.8],[12.5,22,95.08],.083,8)
sides('lantern',6.32,15.79,18.79,28.81,L=>{
 moulding(L,79.21)
 for(let j=0;j<5;j++)sash((j+.5)*L/5,72.67,77.7,.73,true,2,4,frame,glass,j)
})
sides('attic',7.32,16.79,17.79,27.81,L=>{for(let j=0;j<6;j++)windowBay((j+.5)*L/6,80.19,83.98,.55,1,5,ash,deep)})
function matson(id,x,y,a,L,N,front=false){
 face(id,x,y,a,front||id==='side'?undefined:extrapolated)
 let q=(L-1.34)/N
 for(let j=0;j<N;j++){
  let m=.67+q*(j+.5),portal=front&&j===3
  for(let f=0;f<11;f++)for(let i of [-1,1]){
   const u=m+i*q*.204,z=15.77+f*3.877
   windowBay(u,z,z+2.285,q*.146,1,2,frame,(Math.floor(f/2)+j)%5===2?deep:glass,0,j+'-tier-'+Math.floor(f/2))
   strip(ash,u-q*.18,z-.169,u+q*.18,z-.08,-.054,.231)
  }
  if(portal){
   let r=q*.76
   sash(m,.25,13.32,r,true,4,6,'frame.8',green,'portal')
   fan(m,13.32-r,r+.06,r+.527,tan,-.058,.39)
   fan(m,13.32-r,r+.54,r+.703,ivory,-.028,.46)
   for(let k=0;k<13;k++){
    let a=(k+.5)*Math.PI/13
    panel(ash,circle(m+(r+.3)*Math.cos(a),13.32-r+(r+.3)*Math.sin(a),.125,8),.32,.433)
   }
   door(m,.058,3.84,'frame.8',.34)
   strip(bronze,m-2.67,3.91,m+2.67,4.08,.11,1.11)
  } else {
   let adjust=front&&j===2?-.53:front&&j===4?.53:0
   let r=q*.5-.288-Math.abs(adjust)
   windowBay(m+adjust,.39,9.72,r,3,5,'frame.8',glass,0,j)
   for(let i of [-1,1])windowBay(m+adjust+r*.497*i,10.62,13.26,r*.353,1,2)
   if(j&&!(front&&j===4))ionic(m-q*.5,.14,9.84,.419,tan)
   if(front&&(j===2||j===4))ionic(m+adjust+Math.sign(-adjust)*(r+.152),.16,9.83,.385,tan)
  }
  sash(m,58.55,64.08,q*.348,true,3,3,frame,glass,j+'-attic')
  ionic(m-q*.5,58.12,64.33,.29,ivory)
  fan(m,64.08-q*.348,q*.348+.069,q*.348+.227,tan,-.028,.213)
 }
 for(let x of [.31,L-.31]){
  strip(tan,x-.29,.04,x+.29,65.29,-.055,.254)
  for(let z=.48;z<14;z+=.77){
   strip(stone,x-.243,z-.23,x+.243,z+.23,.223,.307)
   panel(ash,circle(x,z,.117,8),.289,.342)
  }
 }
 for(let z of [10.31,14.77,30.68,57.86,64.55,66.66])moulding(L,z,sand,z>65?.83:.49)
 for(let z of [14.17,66.08])dentils(L,z,N*9,ivory)
 for(let i=0;i<65;i++)strip(ash,.64,14.93+.658*i,L-.64,14.953+.658*i,-.024,.009)
}
matson('market',43.71,42.32,Math.PI,44.2,12,true)
matson('side',43.71,27.28,Math.PI/2,15.04,4)
matson('rear',-.06,.19,0,20.54,6)
matson('west',-.49,42.32,-Math.PI/2,14.98,4)
face('lightwell',20.48,.23,Math.PI/2,extrapolated)
for(let [i,L] of [27.05,23.19,27.05].entries()){
 if(i===1)face('lightwell-s',20.51,27.28,0,extrapolated)
 if(i===2)face('return',-.06,27.32,-Math.PI/2,extrapolated)
 for(let j=0;j<7;j++)for(let f=-2;f<12;f++){
  const z=15.77+f*3.877
  windowBay(L*(j+.5)/7,z,z+2.285,.95,2,2,frame,glass,0,j+'-return-'+Math.floor(f/2))
 }
}
deck('podium',20.8,.52,43.37,26.93,7.19,'roof_gravel_or_pavers.2')
deck('market',-.13,27.6,43.39,41.98,66.54)
deck('return',.31,.54,20.14,27.07,66.57)
deck('upper',6.44,27.99,42.96,37.78,69.84,'roof_membrane.1')
deck('core',6.51,5.34,19.91,27.51,69.8,'roof_membrane.1')
for(let [i,x,y,a,L] of [[1,20.49,.191,0,23.14],[2,43.68,.2,Math.PI/2,26.99]]){
 face('podium-return-'+i,x,y,a,extrapolated)
 for(let j=0;j<6;j++)windowBay((j+.5)*L/6,1.15,5.78,1.35,3,3,frame,glass,0,j)
 moulding(L,7.16,tan,.317)
}

parsedBuild()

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
const [ring,...courtyards]=get(44106213)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
// The first side is mapped in three edges.
const a=Math.atan2(ring[3][1]-ring[0][1],ring[3][0]-ring[0][0]),c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
// Drawn on the outline of the snapshot of 2026-11-17. Since then five points were mapped along its
// straight sides and one corner moved 0.07 m: the drawn sides are at most 0.27 m off the map's.
const outline=[[0,0],[90.60523402078879,2.1316282072803006e-14],[90.59508458198056,4.087206155894187],[90.56052309070091,22.530470611897407],[88.5600636750838,22.634369141587555],[88.69705099855824,31.5064351730722],[91.7667781795237,31.523542898287914],[91.83627322272459,40.5485441402905],[91.89069637886217,48.229313053645576],[88.0643086106967,48.09230457187411],[88.40385870903262,58.70470468661582],[90.49945624786628,58.61833558906336],[90.32867916849494,72.01888397585861],[90.21279539342848,81.25110849783002],[0.3011803274938316,82.8415682521128]],members=[]
const plans=members.map(k=>get(+k.slice(1)).map(r=>r.map(local)))
const key={map_id:'w44106213',snapshot:'2026-12-25'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 3.007, ev: "measured: site survey grade" },
  },
  frame: { origin: "e0.start", u_along: ["e0", "e12"] },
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
 const parsed=readBuildingFile(raw,'w44106213')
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
const shell='painted_smooth.18',navy='metal_sheet.22',nickel='metal_sheet.20'
part('post-office',shell,inferred,'footprint')
slab(outline,.0,19.07)
mass('setback',15.6,9.37,88.01,73.1,18.97,26.36,stone)
mass('return-a',87.96,10.16,90.42,22.39,19.01,27.56,stone)
mass('return-b',87.99,31.69,91.69,47.99,19.02,28.17,stone)
mass('return-c',87.943,58.9,90.19,71.92,19.04,27.51,stone)
mass('central',28.9,30.59,87.8,47.91,26.26,28.18,ash)
mass('west',19.34,10.71,37.9,19.13,26.31,29.71,sand)
roofPlant('stack',19.8,25.4,8.31,10.35,26.36,3.21,3)
roofPlant('fans',69.94,52.23,7.83,17.12,26.36,2.43,3)
sides('setback',15.6,9.37,88.01,73.1,(L,i)=>{
 let n=Math.floor(L/4.1)
 for(let j=0;j<n;j++){
  for(let k=0;k<2;k++)windowBay((j+.5)*L/n,19.79+k*3.17,22.06+k*3.17,1.56,4,2,frame,glass,0,j)
  strip(sand,j*L/n+.09,19.12,j*L/n+.34,26.31,-.026,.231)
 }
 moulding(L,26.47,stone,.43)
})
function crest(x,z,s){
 let p=[[.01,.08],[.17,.29],[.36,.4],[.62,.35],[.89,.18],[1.05,.23],[.94,.08],[1.01,-.1],[.81,.036],[.56,.133],[.461,.04],[.38,.157],[.19,.14],[.083,-.03],[-.094,-.06]]
 panel(navy,p.reverse().map(([u,w])=>[x+(u-.5)*s,z+w*s]),-.088,.347)
}
function street(id,j,k,N){
 let [x,y]=outline[j],[X,Y]=outline[k],a=Math.atan2(Y-y,X-x),L=Math.hypot(X-x,Y-y)
 face(id,x,y,a)
 strip(shade,.018,.035,L-.018,1.956,-.091,.151)
 strip(black,.036,14.57,L-.036,14.77,-.21,.432)
 strip(shade,.056,14.79,L-.056,15.041,-.132,.523)
 strip(stone,.033,18.89,L-.033,19.14,-.145,.246)
 let q=L/N
 for(let i=0;i<N;i++){
  let m=q*(i+.5),portal=id==='mission'&&(i===2||i===N-3),service=id==='spear'&&i===N-1
  let r=2.09
  sash(m,2.052,12.98,r,false,9,11,black,i%2?glass:deep,"angle-"+i)
  for(let s of [-1,1]){
   strip(frame,m+s*.699-.108,2.03,m+s*.699+.108,13.07,-.061,.193)
   strip(stone,m+s*2.274-.12,1.987,m+s*2.274+.12,14.486,-.102,.301)
  }
  for(let h of [5.44,9.05])strip(black,m-r-.005,h,m+r+.005,h+.166,-.032,.184)
  strip(navy,m-r,13.16,m+r,13.42,-.055,.211)
  for(let k=-1;k<=1;k++)crest(m+k*1.25,13.66,1.07)
  if(portal){
   strip(shade,m-2.13,.032,m+2.13,5.87,.159,.281)
   door(m,.059,3.49,'metal_sheet.15',.32)
   strip(black,m-1.57,3.58,m+1.57,5.04,.247,.352)
   for(let g=-6;g<=6;g++)strip(nickel,m+g*.218-.034,3.61,m+g*.218+.034,5.091,.328,.417)
   for(let g=-4;g<=4;g++)panel(ivory,circle(m+g*.306,4.36,.097,6),.38,.473)
   for(let s of [-1,1]){
    let u=m+s*3.33
    strip(ash,u-.52,2.16,u+.52,3.87,-.081,.208)
    windowBay(u,2.39,3.62,.397,5,1,black,deep,.19)
    strip(brass,u-.064,2.31,u+.064,3.47,.22,.438)
   }
  }
  if(service){
   strip(shade,m-2.36,.045,m+2.36,3.51,.164,.48)
   strip(black,m-1.83,.071,m+1.83,3.14,.44,.506)
   for(let s of [-1,1])strip(gray,m+s*.69-.67,.111,m+s*.69+.67,2.91,.483,.546)
   for(let g=0;g<10;g++)strip(gray,m-r,3.72+g*.151,m+r,3.8+g*.151,.153,.267)
  }
 }
 for(let i=0;i<2*N;i++)windowBay((i+.5)*q/2,15.086,17.71,1.002,4,4,black,glass,0,"angle-top-"+i)
}
street('spear',0,1,10)
street('mission',14,0,9)
street('east',13,14,10)
for(let [i,k] of [[1,3],[3,4],[4,5],[5,6],[6,8],[8,9],[9,10],[10,11],[11,13]]){
 let [x,y]=outline[i],[X,Y]=outline[k],L=Math.hypot(X-x,Y-y),n=Math.floor(L/3.5)
 face('rear-'+i,x,y,Math.atan2(Y-y,X-x),extrapolated)
 strip(shade,.028,.041,L-.028,1.898,-.069,.137)
 for(let j=0;j<n;j++)for(let f=0;f<4;f++)windowBay(L*(j+.5)/n,2.76+f*4.13,5.44+f*4.13,1.237,3,3)
}
deck('sorting',.64,.37,87.63,80.88,19.07,'roof_membrane.1')
deck('offices',15.93,9.69,87.69,72.78,26.36)
deck('centre',29.24,30.88,87.47,47.58,28.18,'roof_membrane.1')
deck('west',19.68,11.02,37.59,18.8,29.71)
for(let [i,x,y,L] of [[1,90.42,10.16,12.23],[2,91.69,31.69,16.3],[3,90.19,58.9,13.02]]){
 face('rear-loft-'+i,x,y,Math.PI/2,extrapolated)
 for(let j=0;j<4;j++)for(let f=0;f<2;f++)windowBay((j+.5)*L/4,19.9+3.39*f,22.15+3.39*f,1.15,4,3)
 moulding(L,26.67)
}

parsedBuild()

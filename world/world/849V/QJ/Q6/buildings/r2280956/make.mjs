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
const [ring,...courtyards]=get(2280956)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=['w944986473','r12734195']
const plans=members.map(k=>get(+k.slice(1)).map(r=>r.map(local)))
const key={map_id:'r2280956',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 3.487, ev: "measured: site survey grade" },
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
 const parsed=readBuildingFile(raw,'r2280956')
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
const buff='brick.16'
mass('south',.02,.05,43.342,26.5,0,25.31,buff)
mass('north',-1.05,42.83,43.372,75.67,.008,25.34,buff)
mass('street',23.21,26.42,43.361,42.92,.011,25.32,buff)
mass('walk',-.55,26.4,6.81,42.94,.019,25.29,buff)
mass('shaft',-13.49,27.28,-.48,42.57,.027,48.98,buff)
mass('tower-cap',-13.78,26.99,-.19,42.86,48.94,49.33,tan)
mass('tower-roof',-12.14,28.59,-1.81,41.34,49.26,50.32,buff)
part('pavilion',gray,inferred,'bounds')
loft([rect(-12.23,28.46,-1.78,41.48).map(p=>[...p,50.29]),rect(-7.44,33.44,-6.62,36.41).map(p=>[...p,52.65])])
part('mast',gray,undefined,'bounds');rail([-7,35,52.46],[-7,35,61],.089,8)
sides('belfry',-13.49,27.28,-.48,42.57,(L,i)=>{
 moulding(L,48.94,tan)
 for(let j=0;j<4;j++){
  let x=L/2+(j-1.5)*2.14
  sash(x,42.39,46.38,.79,true,1,2,black,deep,j);fan(x,45.59,.849,1.003,brown,-.01,.144)
  strip(buff,x-1,10.24,x-.84,41.29,-.04,.209)
  if(j===0||j===3)windowBay(x,38.87,40.58,.37,1,3)
 }
 for(let j=0;j<12;j++)fan(L/2+(j-5.5)*.72,46.99,.244,.35,buff,-.04,.131)
 for(let x of [1.35,L-1.35])strip(buff,x-.47,.03,x+.47,48.32,-.13,.228)
 let r=L*.22
 sash(L*.5,.22,8.52,r,true,5,3,black,deep,"entry");fan(L*.5,8.52-r,r+.05,r+.36,buff,-.15,.277)
})
function factory(label,x,y,a,L,N,fac=true){
 face(label,x,y,a,fac?undefined:extrapolated)
 let q=(L-1.26)/N
 strip(tan,.018,.1,L-.018,.69,-.18,.234)
 strip(buff,.012,7.44,L-.012,7.82,-.215,.23)
 moulding(L,25.81,tan,.48)
 strip(buff,.001,25.08,L-.001,25.69,-.212,.211)
 for(let j=0;j<N;j++){
  let m=.63+(j+.5)*q,edge=j===0||j===N-1
  if(edge)sash(m,1.17,4.32,1.037,false,4,6,frame,glass,j)
  else{
   const R=Math.min(2.44,q*.396)
   sash(m,.264,6.72,R,true,6,5,frame,j%3===2?deep:glass,j)
   fan(m,6.72-R,R+.066,R+.394,brown,-.016,.15)
   if(j===2||j===N-3){
    strip(frame,m-1.51,.212,m+1.51,3.39,.139,.232)
    for(let h of [-1,1]){
     let X=m+h*.69;windowBay(X,.41,3.06,.593,1,1,bronze,deep,.23)
     strip(brass,X-h*.485-.033,.91,X-h*.485+.033,1.69,.31,.46)
    }
   }
  }
  let count=edge?1:2
  for(let k=0;k<count;k++)for(let f=0;f<4;f++){
   let u=m+(k-(count-1)/2)*q*.363,z=8.06+f*4.096,r=q*.135
   sash(u,z,z+(f===3?3.51:2.713),r,f===3,fac&&f!==3?4:1,fac&&f!==3?5:2,frame,f===3?deep:glass,j+"-tier-"+f)
   if(f===3)fan(u,z+3.51-r,r+.033,r+.214,brown,-.062,.144)
  }
  for(let k=0;k<7;k++)fan(m+(k-3)*q/8,24.187,q*.04,q*.059,buff,-.033,.145)
  let u=m-q/2
  strip(buff,u-.292,.094,u+.292,25.01,-.08,.247)
 }
}
factory('bay',43.36,.08,Math.PI/2,75.54,13)
factory('embarcadero',43.44,75.67,Math.PI,44.46,8)
factory('harrison',.02,.05,0,43.25,8)
factory('west-n',-1.05,75.64,-Math.PI/2,32.88,6,false)
factory('west-s',.02,26.41,-Math.PI/2,26.42,5,false)
for(let [i,[x,y]] of [[6.81,26.5],[6.81,42.83],[23.21,42.83],[23.21,26.5]].entries()){
 face('court-'+i,x,y,(1-i)*Math.PI/2,extrapolated)
 for(let j=0;j<5;j++)for(let f=0;f<5;f++)windowBay(1.54+j*3.17,3+f*4.22,5.97+f*4.22,.94,2,3)
}
for(let [i,[x,y,X,Y,Z]] of [[2,44,39,63,29.81],[2.1,11,40.1,25,29.79],[24.45,24.93,39.04,44.05,29.83]].entries()){
 mass('clerestory-'+i,x,y,X,Y,25.19+i*.006,Z,buff)
 sides('clerestory-bays-'+i,x,y,X,Y,L=>{
  let n=Math.floor(L/2.6)
  for(let j=0;j<n;j++)windowBay(L*(j+.5)/n,25.95,29.16,1.07,2,2)
 })
}
roofPlant('ventilator',25.1,29,9.3,12.09,29.83,5,3)
part('sign-rails',gray)
for(let z of [30.8,32.22,34.3])rail([.4,61.2,z],[41.1,61.2,z],.096)
for(let x=2;x<41;x+=2.1){
 rail([x,61.12,29.65],[x,61.12,34.35],.08)
 rail([x,58.2,29.7],[x,61.13,34.12],.064)
}
const paths={H:['06 00','26 20','03 23'],I:['10 16'],L:['06 00 20'],S:['26 06 03 23 20 00'],B:['00 06 26 20 00','03 23'],R:['00 06 26 23 03 20'],O:['00 06 26 20 00'],C:['26 06 00 20'],F:['00 06 26','03 23'],E:['20 00 06 26','03 23']}
face('letters',40.71,61.2,Math.PI)
let stroke=0
for(let [i,ch] of [...'HILLS BROS COFFEE'].entries())for(let path of paths[ch]||[]){
 const pts=path.split(' ').map(a=>[i*2.36+a[0]*.799,31.04+a[1]*.531])
 for(let j=1;j<pts.length;j++){
  const [x,z]=pts[j-1],[X,Z]=pts[j],h=.162,dx=X-x,dz=Z-z,len=Math.hypot(dx,dz)
  const point=(x,z,s,t)=>[x+h*(dx*s-dz*t)/len,z+h*(dz*s+dx*t)/len]
  let d=.108+(stroke++)*.0009
  panel('painted_smooth.7',[point(x,z,-.85,-1),point(X,Z,.85,-1),point(X,Z,.85,1),point(x,z,-.85,1)],d-.115,d+.11)
 }
}
deck('harrison',.36,.38,42.97,26.18,25.31)
deck('bay',-.72,43.17,43.12,75.33,25.34)
deck('street',23.52,26.77,43.02,42.58,25.32)
deck('court',-.22,26.78,6.53,42.62,25.29)
deck('clerestory-n',2.31,44.31,38.68,62.68,29.81,'roof_membrane.1')
deck('clerestory-s',2.44,11.34,39.75,24.65,29.79,'roof_membrane.1')
deck('clerestory-e',24.76,25.23,38.69,43.71,29.83,'roof_membrane.1')

parsedBuild()

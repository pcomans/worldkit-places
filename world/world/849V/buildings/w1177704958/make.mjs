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
const [ring,...courtyards]=get(1177704958)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=[]
const key={map_id:'w1177704958',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
      ev: "measured: local WGS84 projection of OSM way",
    },
    members, courtyards:courtOffsets(courtyards,ring[0]),
    stands_on: "ground",
    base: { elevation_m: 3.409, ev: "measured: site survey grade" },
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
function part(id, swatch, ev = "inferred: dated street views, dimensions from 2023 EPT and bay spacing", far = "none") {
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
const white='exposed_concrete.0',cream='painted_smooth.1',steel='metal_sheet.15',grey='exposed_concrete.1',dark='metal_sheet.3',black='metal_sheet.8',gold='metal_sheet.6',tan='metal_sheet.5',bronze='metal_sheet.7',frame='frame.1',glass='glass.0',roof='roof.0'
const parsedBuild=()=>{
 const parsed=readBuildingFile(raw,'w1177704958')
 const fit=fitCheck(parsed,{...key,outline:ring,courtyards,members,stands_on:'ground'})
 if(!fit.fits)throw Error(fit.failures)
 const result=buildingFileSolids(raw,parsed,fit)
 console.log('validated',result.triangles)
 fs.writeFileSync('building.json',JSON.stringify(raw)+'\n')
}
const inferred='inferred: proportions from public views and survey elevations',detail='guess: weather trim, glazing and fixtures',equipment='guess: roof and service equipment'
function body(id,sw,p,z,Z,ev=inferred){part(id,sw,ev,'plan');slab(p,z,Z)}
function block(id,sw,x,y,z,X,Y,Z){body(id,sw,rect(x,y,X,Y),z,Z)}
function facade(id,[x,y],[X,Y]){
 let L=Math.hypot(X-x,Y-y),u=(X-x)/L,w=(Y-y)/L
 let point=(a,d)=>[x+u*a+w*d,y+w*a-u*d]
 const cache=new Map()
 function color(sw){
  if(!cache.has(sw)){part(id+'-'+cache.size,sw,detail);cache.set(sw,v)}
  v=cache.get(sw)
 }
 const panel=(sw,i,z,j,Z,d,D)=>{color(sw);slab([point(i,D),point(j,D),point(j,d),point(i,d)],z,Z)}
 function beam(sw,i,z,j,Z,d,D,r){
  color(sw)
  let h=Math.hypot(j-i,Z-z),dx=(Z-z)*r/h,dy=(i-j)*r/h
  let pp=[[i+dx,z+dy],[j+dx,Z+dy],[j-dx,Z-dy],[i-dx,z-dy]]
  loft([d,D].map(o=>pp.map(([a,t])=>[...point(a,o),t])))
 }
 return {L,point,panel,beam}
}
function around(id,p,fn){p.forEach((q,i)=>fn(facade(id+i,q,p[(i+1)%p.length]),i))}
function plant(id,x,y,z,n=3){
 part(id+'-shell',grey,equipment)
 for(let i=0;i<n;i++)box(x+3*i,y,z,x+3*i+2.7,y+4,z+1.6)
 part(id+'-rings',dark,equipment)
 for(let i=0;i<n;i++)for(let j=0;j<2;j++)slab(circle(x+3*i+1.35,y+j*2+1,.88,16),z+1.57,z+1.72)
 part(id+'-hub',black,equipment)
 for(let i=0;i<n;i++)for(let j=0;j<2;j++)slab(circle(x+3*i+1.35,y+j*2+1,.69,16),z+1.67,z+1.74)
}
// Park-level service rooms and exposed garage fascias.
body('garage','exposed_concrete.1',outline,0,7.24)
part('terrace','smooth_panel.2')
slab(outline,7.24,7.34)
const podium=[outline[0],outline[2],outline[7],outline[8]]
around('parking',podium,({panel:p,L},i)=>{
 const n=Math.round(L/7.15)
 for(let j=0;j<n;j++){
  let a=.4+j*(L-.8)/n,b=.4+(j+1)*(L-.8)/n
  for(let k=0;k<2;k++){
   const t=.24+k*3.31
   p(k===0&&j%4===1?'glass.2':'exposed_concrete.0',a+.053,t+.56,b-.29,t+2.98,-.254,.141)
   if(k||j%4!==1)for(let l=0;l<18;l++)p(white,a+.094+l*.355,t+.569,a+.205+l*.355,t+2.926,.13,.218)
   p(white,a+.057,t+2.96,b-.052,t+3.234,-.18,.354)
  }
  p(grey,a+.018,.015,a+.357,7.632,-.204,.403)
  p('frame.0',a+.11,7.358,a+.155,8.324,-.065,.024)
 }
 p(white,.5,6.733,L-.5,7.427,-.216,.512)
 p(dark,.369,8.311,L-.369,8.391,-.097,.066)
 p('metal_sheet.2',.388,7.884,L-.388,7.929,-.054,.028)
})
// The tower rises from the garage. Its offset is surveyed in the parent frame.
const p=rect(3.64,75.36,67.46,107.78)
block('lobby','glass.2',4.66,76.55,7.34,66.48,106.53,14.44)
body('curtain','glass.0',p,14.44,115.91)
part('opaque-core','smooth_panel.5')
box(4.08,75.78,14.61,66.95,107.32,115.62)
block('penthouse',dark,13,84.81,115.91,59.72,99.721,120.73)
plant('exhaust',19,88.2,120.705,5)
plant('mechanical',40,91.12,120.706,5)
part('top-deck',grey)
box(3.73,75.45,115.976,67.31,107.65,116.106)
around('truss',p,({panel:f,beam:b,L},i)=>{
 const n=i%2?2:4,span=(L-1.46)/n,vertical=31.862
 const painted='metal_sheet.17',shadow='metal_sheet.3'
 for(let j=0;j<=n*2;j++){
  let u=.73+j*span/2
  f(shadow,u-.42,7.371,u+.42,116.482,-.269,.863)
  f(painted,u-.28,7.355,u+.28,116.573,.829,.967)
  f('metal_sheet.2',u-.484,7.368,u-.438,116.505,-.306,.776)
  if(j===n*2)continue
  for(let a=1;a<5;a++){
   const t=u+a*span/10
   f(dark,t-.041,14.671,t+.041,110.631,-.049,.094)
   f('metal_sheet.16',t-.016,14.716,t+.016,110.563,.091,.125)
  }
  f(black,u+.438,110.88,u+span/2-.439,115.838,.01,.185)
  for(let a=0;a<14;a++)f(shadow,u+.456+a*.46,110.942,u+.551+a*.46,115.795,.17,.219)
 }
 for(let k=0;k<24;k++){
  let z=14.62+k*vertical/8
  f('smooth_panel.4',.271,z,L-.271,z+1.802,-.071,.059)
  f(shadow,.287,z+1.776,L-.287,z+1.898,-.025,.113)
  f('frame.0',.312,z+3.816,L-.312,z+3.916,-.05,.123)
 }
 for(let k=0;k<=3;k++){
  let z=14.829+k*vertical
  f(shadow,.524,z-.596,L-.524,z+.581,-.432,.739)
  f(painted,.534,z-.246,L-.534,z+.275,.71,.817)
  if(k===3)break
  for(let j=0;j<n;j++){
   const a=.73+j*span
   for(let side=0;side<2;side++){
    const x=a+side*span,X=a+(1-side)*span,d=.16+side*.217+k*.011+j*.006
    b(shadow,x+.011*(X-x),z+.351,X-.011*(X-x),z+vertical-.351,d,d+.392,.484)
    b(painted,x+.01*(X-x),z+.319,X-.01*(X-x),z+vertical-.319,d+.371,d+.456,.308)
   }
   let u=a+span/2,v=z+vertical/2
   f(shadow,u-.576,v-1.143,u+.576,v+1.143,.862,1.03)
   f(painted,u-.463,v-1.056,u+.463,v+1.056,1.021,1.064)
   for(let c of [-.28,.28])for(let l=0;l<5;l++)f(dark,u+c-.043,v-.88+l*.411,u+c+.043,v-.793+l*.411,1.051,1.097)
  }
 }
 f(shadow,.393,115.683,L-.393,116.493,-.232,.704)
 f(painted,.471,116.372,L-.471,116.569,-.301,.822)
})
// Raised garden pavilions and exposed paved areas.
for(const [j,x] of [6.18,46.23].entries())for(const [k,y] of [20.12,143.62].entries()){
 block('pavilion-'+j+'-'+k,white,x,y,7.34,x+18.551,y+18.242,12.753)
 block('plant-'+j+'-'+k,grey,x+4,y+4,12.753,x+14.672,y+12.618,14.016)
 around('pavilion'+j+k,rect(x,y,x+18.551,y+18.242),({L,panel:P})=>{
  P('glass.2',.34,7.53,L-.34,12.04,-.018,.112)
  P(white,.357,12.038,L-.357,12.653,-.028,.274)
  for(let a=1;a<12;a++)P(grey,a*1.45,7.36,a*1.45+.135,12.497,-.052,.178)
 })
}
parsedBuild()

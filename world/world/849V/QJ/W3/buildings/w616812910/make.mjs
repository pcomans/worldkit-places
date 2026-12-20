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
const [ring,...courtyards]=get(616812910)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=[]
const key={map_id:'w616812910',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 3.346, ev: "measured: site survey grade" },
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
 const parsed=readBuildingFile(raw,'w616812910')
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
  const xx=(j-i)*.013,zz=(Z-z)*.013;i+=xx;j-=xx;z+=zz;Z-=zz;let h=Math.hypot(j-i,Z-z),dx=(Z-z)*r/h,dy=(i-j)*r/h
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
// Clay Street entrance with the return walls straddling the projecting canopy.
body('lower-lights','glass.2',outline,0,3.87)
body('concourse',white,outline,3.87,10.92)
const wall=[outline[18],outline[19]]
const {panel:N,beam:B,L:length}=facade('clay',...wall)
N('glass.1',16,2.4,24,7,-.07,.11)
N('metal_sheet.15',15.67,5.33,24.33,5.57,-.01,1.37)
N('glass.4',15.81,5.252,24.19,5.38,.13,1.31)
for(let i=0;i<6;i++)N(dark,16.22+i*1.48,5.17,16.28+i*1.48,5.31,.12,1.308)
for(let i of [1.25,8,15,24.1,31.2])N(grey,i,3.45,i+3.7-(i===15?2.9:0),8.16,.03,.61)
for(let i of [15.39,24.12])N(white,i,.024,i+.42,5.28,.02,.6)
for(let i=0;i<4;i++)N(steel,18.28+i*1.12,1,18.317+i*1.12,1.63,.116,.24)
const glyphs={F:'000222 0111',O:'0002222000',U:'02002022',R:'000222210110 1120',E:'22020020 0111',M:'0002112220',B:'000222212000 0121',A:'00022220 0121',C:'22020020',D:'00021221201000',T:'0222 1210',N:'00022022'}
const sign='FOUR EMBARCADERO CENTER'
for(let i=0;i<sign.length;i++){
 if(sign[i]===' ')continue
 let strokeNum=0;for(let stroke of glyphs[sign[i]].split(' ')){
 strokeNum++;const pts=stroke.match(/../g).map(q=>[16.21+i*.334+Number(q[0])*.109,5.614+Number(q[1])*.156+strokeNum*.003])
 for(let k=1;k<pts.length;k++) B(steel,...pts[k-1],...pts[k],1.16+strokeNum*.021+k*.003,1.231+strokeNum*.021+k*.003,.015)
 }}
around('plinth',outline,({L,panel:p},i)=>{
 const n=Math.max(1,Math.round(L/1.36))
 p(grey,.23,.038,L-.23,.28,-.081,.081)
 p(dark,.23,2.93,L-.23,3.06,-.04,.128)
 p(white,.23,3.6,L-.23,4.03,-.067,.205)
 for(let j=0;j<n;j++)p(j%4===0?white:steel,j*L/n+.19,.18,j*L/n+(j%4===0?.39:.25),3.71,-.05,.163)
 for(let j=1;j<n;j+=2)p('exposed_concrete.2',j*L/n,4.045,j*L/n+.021,10.501,-.041,.012)
})
function fluted(id,q,Q,top){
 const {panel:p,L}=facade('fins'+id,q,Q)
 if(L<.9)return
 const n=Math.max(1,Math.round(L/1.5)),bay=(L-1.0)/n
 const levels=Math.round((top-10.92)/3.75),step=(top-10.92)/levels
 for(let j=0;j<=n;j++){
  let x=.5+bay*j
  p(grey,x-.116,10.62,x+.116,top+.139,-.073,.193)
  p(white,x-.076,10.547,x+.076,top+.171,.19,.295)
  p(dark,x+.12,10.831,x+.164,top-.05,-.045,.063)
  p(steel,x-.168,10.839,x-.132,top-.045,-.034,.071)
 }
 for(let j=0;j<levels;j++){
  let t=10.92+step*j
  p(grey,.39,t+.11,L-.39,t+1.32,-.046,.109)
  p('metal_sheet.16',.388,t+1.298,L-.23,t+1.398,-.031,.166)
  p(dark,.381,t+.021,L-.216,t+.142,-.033,.122)
 }
 p(white,.39,top-.22,L-.201,top+.081,-.089,.232)
 p('metal_sheet.1',.402,top+.061,L-.198,top+.183,-.29,.25)
}
// The lidar steps run along the long axis of the building.
const slices=[[-13,-6.57,150.35],[-6.57,.36,157.72],[.36,11.03,172.26],[11.03,17.2,157.72],[17.2,26,150.35]]
function split(p,x,sign){
 let points=[]
 for(let i=0;i<p.length;i++){
  const [a,b]=p[i],[A,B]=p[(i+1)%p.length]
  const inside=sign*(a-x)>=0
  if(inside)points.push([a,b])
  if(inside!==(sign*(A-x)>=0))points.push([x,b+(B-b)*(x-a)/(A-a)])
 }
 return points
}
for(let [index,[lo,hi,top]] of slices.entries()){
 let p=split(split(outline,lo,1),hi,-1)
 // At distance the concrete spandrels and fins blend with glazing. Keep
 // the near faces glazed and retain the pale mechanical screens and caps.
 const step=[149.38,150.59,157.96,150.59,149.38][index]
 body('shaft'+index,'smooth_panel.3',p,10.92,step)
 v.parts=[{id:'window-wall',swatch:'glass.0',ranges:[[0,v.triangles.length]]}]
 body('screen'+index,'exposed_concrete.1',p,step,top)
 v.parts=[{id:'window-wall',swatch:'glass.0',ranges:[[0,v.triangles.length]]}]

 part('roof'+index,white,inferred,'plan')
 slab(p,top,top+.24)
 const min= Math.min(...p.map(v=>v[1])),max=Math.max(...p.map(v=>v[1]))
 block('interior'+index,'smooth_panel.5',Math.max(lo,-12.1)+.45,Math.max(8.1,min+1.2),11.014,Math.min(hi,25)-.49,Math.min(57.51,max-1.2),top-.76)
}
outline.forEach((q,i)=>{
 let Q=outline[(i+1)%outline.length]
 let x=(q[0]+Q[0])/2
 fluted(i,q,Q,slices.find(([a,b])=>x>=a&&x<b)[2])
})
for(let [i,[x,z]] of [[-6.57,157.72],[.36,172.26],[11.03,172.26],[17.2,157.72]].entries()){
 let h=i===0||i===3?150.572:157.942
 part('cheek'+i,white)
 box(x-.14,8.83,h,x+.14,58.02,z+.29)
 part('cheek-joints'+i,grey)
 for(let j=0;j<32;j++)box(x-.17,9+j*1.52,h+.05,x+.17,9.115+j*1.52,z+.32)
}
plant('chillers',1,25,172.489,3)
plant('cooling',1,33,172.489,3)
plant('north-plant',-11.78,21,150.561,1)
part('aerial',steel,equipment)
for(let i=0;i<3;i++)slab(circle(5.5+i*1.7,57.1,.079,8),172.428,178.2+i*1.34)
parsedBuild()

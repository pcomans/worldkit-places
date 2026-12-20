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
const [ring,...courtyards]=get(93817368)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=['w944981401', 'w1487162810', 'w1487162811', 'r12734155']
const key={map_id:'w93817368',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 3.473, ev: "measured: site survey grade" },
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
 const parsed=readBuildingFile(raw,'w93817368')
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
function office(id,q,Q,bottom,top,levels,material,glassType,style){
 const {L,panel:p}=facade(id,q,Q)
 if(L<3.1)return
 const n=Math.max(1,Math.round((L-1.54)/(style==='shop'?5.69:5.69))),step=(L-1.54)/n,h=(top-bottom)/levels
 const web=style==='shop'?.87:.77
 p('smooth_panel.5',.377,bottom+.12,L-.377,top-.121,-.07,.054)
 p(glassType,.373,bottom+.163,L-.373,top-.158,.06,.092)
 for(let k=0;k<=n;k++){
  let x=.77+step*k
  p(material,x-web/2,bottom+.072,x+web/2,top-.086,-.036,.251)
  if(k===n)continue
  const b=Math.max(1,Math.round(step/1.32))
  for(let j=1;j<b;j++)p(dark,x+j*step/b-.032,bottom+.18,x+j*step/b+.032,top-.161,.081,.142)
 }
 for(let j=0;j<levels;j++){
  let z=bottom+h*j
  p(material,.39,z+.023,L-.39,z+(style==='shop'?.418:1.21),-.082,.184)
  p('metal_sheet.2',.397,z+1.19,L-.397,z+1.29,.085,.208)
  p(dark,.397,z+h-.69,L-.397,z+h-.63,.079,.152)
 }
 p(material,.403,top-.311,L-.403,top-.022,-.065,.296)
 p(steel,.416,top-.102,L-.416,top+.04,-.12,.347)
}
const stone='stone_terracotta.15',brick='brick.3'
body('shops',stone,outline,0,10.014)
body('perimeter',brick,outline,10.014,27.43)
part('roof',roof,inferred,'plan')
slab(outline,27.43,27.55)
const ringTower=rect(9.51,6.44,57.62,50.56),high=rect(11.574,8.129,56.419,45.131)
body('terrace',brick,ringTower,27.55,45.03)
body('terrace-roof',stone,ringTower,45.03,45.3)
body('tower',brick,high,45.3,68.66)
body('tower-roof',stone,high,68.66,68.92)
body('crown',stone,rect(15.67,10.21,52.672,44.715),68.92,72.61)
body('spine',stone,rect(25.12,45.131,44.622,60.102),45.3,64.29)
body('spine-foot',stone,rect(25.12,50.56,44.622,60.102),27.55,45.3)
body('lantern',stone,rect(27.92,44.83,41.36,56.89),64.29,76.42)
body('belfry','smooth_panel.3',rect(29.727,45.378,39.746,54.067),76.42,82.326)
body('cap',stone,rect(30.78,46.081,38.673,53.274),82.326,88.12)
const cornice=(p,z,t,sw,id)=>around(id,p,({panel:P,L})=>{
 if(L<1)return
 P(sw,.417,z,L-.417,z+t,-.064,.338)
 P(steel,.43,z+t-.088,L-.43,z+t+.059,-.173,.41)
})
const facades=(id,p,z,Z,n,sw,type,style)=>around(id,p,(_,i)=>office(id+'-'+i,p[i],p[(i+1)%p.length],z,Z,n,sw,type,style))
facades('shop',outline,0,9.61,2,stone,'glass.0','shop')
facades('loft',outline,10.14,27.06,4,brick,'glass.0','office')
facades('shoulder',ringTower,27.68,45.235,4,brick,'glass.0','office')
facades('clerestory',high,45.47,68.75,5,brick,'glass.0','office')
facades('top',rect(15.67,10.21,52.672,44.715),69.08,72.5,1,stone,'glass.2','office')
facades('spire',rect(29.727,45.378,39.746,54.067),76.7,82.21,1,stone,'glass.2','office')
cornice(outline,9.69,.351,stone,'lintels')
cornice(outline,26.84,.682,stone,'edge')
cornice(ringTower,45.12,.431,stone,'step')
cornice(high,68.832,.425,stone,'topband')
cornice(rect(30.78,46.081,38.673,53.274),87.631,.634,stone,'capband')
for(let [i,p] of [outline,ringTower,high].entries()){
 const {panel:A,L}=facade('apron'+i,p[0],p[1])
 let cnt=Math.round((L-1.54)/5.69)
 const z=[10.14,27.68,45.47][i],h=[4.23,4.38875,4.656][i]
 for(let k=0;k<4+i%3;k++)A(stone,.454,z+k*h+.088,L-.454,z+k*h+.29,.133,.271)
}
plant('east-plant',29,66,27.543,4)
plant('east-return',29,73,27.543,4)
plant('main-plant',16.4,14,72.611,4)
part('clerestory-coping',steel)
box(30.66,45.95,88.181,38.784,53.425,88.332)
part('clerestory-grid',dark)
for(let i=0;i<9;i++)box(31.07+i*.811,46.12,88.34,31.72+i*.811,53.18,88.381)
// Waterfront lantern. The top tier has a broad middle light and two
// narrow returns between pale piers. The sill below it steps out.
around('lantern-faces',rect(30.78,46.081,38.673,53.274),({L,panel:p})=>{
 const c=L/2
 for(const [l,r] of [[.73,1.4],[1.97,L-1.97],[L-1.4,L-.73]]){
  p('smooth_panel.4',l,82.995,r,87.238,-.045,.058)
  p('glass.4',l+.031,83.046,r-.031,87.188,.063,.102)
  p(grey,l-.081,82.863,r+.081,83.023,-.033,.174)
  for(let j=0;j<5;j++)p(dark,l+.024,83.37+j*.847,r-.024,83.43+j*.847,.074,.13)
 }
 for(let x of [.41,1.69,L-1.69,L-.41])p(stone,x-.202,82.597,x+.202,87.694,-.127,.196)
 for(let x of [c-.65,c+.65])p('frame.0',x-.043,83.016,x+.043,87.189,.062,.125)
})
cornice(rect(29.727,45.378,39.746,54.067),82.082,.347,stone,'lantern-sill')
cornice(rect(27.92,44.83,41.36,56.89),75.765,.652,stone,'lantern-ledge')
const {panel:windowPanel,L:bayWidth}=facade('bayside',[44.622,60.102],[25.12,60.102])
for(let j=0;j<2;j++){
 let l=.791+j*12.042,r=l+5.885
 windowPanel('smooth_panel.5',l,29.54,r,62.46,-.057,.069)
 windowPanel('glass.0',l+.022,29.621,r-.023,62.408,.072,.115)
 for(let i=0;i<8;i++)windowPanel(steel,l+.012,30.674+i*4.34,r-.02,30.846+i*4.34,.089,.169)
 for(let i=0;i<4;i++)windowPanel(dark,l+.961+i*1.31,29.574,l+1.031+i*1.31,62.362,.087,.146)
}
parsedBuild()

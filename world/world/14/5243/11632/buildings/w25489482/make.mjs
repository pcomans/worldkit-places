import fs from 'node:fs'
import {homedir} from 'node:os'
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
const [ring,...courtyards]=get(25489482)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=[]
const key={map_id:'w25489482',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    stands_on: "w25489482",
    base: { elevation_m: 3.024, ev: "measured: site survey grade" },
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
 const parsed=readBuildingFile(raw,'w25489482')
 const fit=fitCheck(parsed,{...key,outline:ring,courtyards,members,stands_on:'w25489482'})
 if(!fit.fits)throw Error(fit.failures)
 const result=buildingFileSolids(raw,parsed,fit)
 const corridor=rect(1.77,-.3,5.41,13.81).map(([u,w])=>[ring[0][0]+u*c-w*s,ring[0][1]+u*s+w*c]);check.checkBuildingClearance(key.map_id,result,[{way:"w132238426",n:1,ribbon:[[corridor]],floor_m:[3.154,3.608],clearance_m:2.5}])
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
// The mapped footway crosses the northern return. Split the pierhead below its soffit.
const front=[[0,0],[3.82,0],[29.7,.35],[64.71,1.97],[64.53,13.98],[54.83,13.83],[7.87,14.96],[-.24,13.06]]
body('north-abutment',white,[[0,0],[1.57,0],[1.25,13.04],[-.24,13.06]],0,4.69)
body('pierhead',white,[[5.94,.06],...front.slice(2,7),[5.52,13.48]],0,4.69)
body('overpass',white,front,4.69,7.89)
const shed=[[7.95,14.89],[54.76,13.76],...outline.slice(6,17)]
body('wharf',grey,shed,.012,7.58)
part('membrane',roof)
slab(shed,7.58,7.65)
part('headhouse-roof',roof)
slab(front,7.89,7.99)
const check=await load('building-clearance')
// The long warehouse sides follow the mapped jogs of the pier.
for(let i of [1,2,4,5,6,7,8,9,11,12]){
 let {L,panel:p}=facade('wharf'+i,shed[i],shed[(i+1)%shed.length])
 if(L<2)continue
 let n=Math.max(1,Math.round((L-.5)/5.8)),step=(L-.54)/n
 p('exposed_concrete.2',.24,.02,L-.24,.63,-.05,.19)
 p(white,.29,7.11,L-.29,7.74,-.04,.24)
 p('metal_sheet.1',.32,7.72,L-.32,7.82,-.087,.262)
 for(let j=0;j<n;j++){
  let a=.27+j*step,b=a+step
  p(white,a+.027,.57,a+.387,7.21,-.019,.153)
  p('smooth_panel.5',a+.442,.84,b-.29,6.82,.01,.066)
  p('glass.0',a+.48,.92,b-.32,6.76,.07,.106)
  p(steel,a+.42,.71,b-.265,.923,-.037,.223)
  p(steel,a+.451,6.713,b-.284,6.92,-.046,.178)
  for(let k=0;k<=5;k++){
   let x=a+.487+(step-.856)*k/5
   p(dark,x,.89,x+.061,6.86,.082,.154)
  }
  for(let k=1;k<5;k++){
   let z=.894+k*1.167
   p(dark,a+.471,z,b-.317,z+.049,.093,.143)
  }
  p(grey,a+.403,3.54,b-.245,4.027,-.039,.169)
 }
}
// The portal is slightly proud of the two angled wings.
const portal=facade('portal',[29.7,.48],[64.71,1.51])
const {panel:P,beam:B,point:V}=portal
const cx=0,cz=3.82,R=3.78
function profile(id,sw,ps,d,D){
 part(id,sw,inferred)
 const n=ps.length,idx=earcut(ps.flat()),tri=[]
 for(let i=0;i<n;i++){let j=(i+1)%n;tri.push([i,j,j+n],[i,j+n,i+n])}
 for(let i=0;i<idx.length;i+=3){
  let [a,b,c]=idx.slice(i,i+3)
  tri.push([a,c,b],[a+n,b+n,c+n])
 }
 mesh([d,D].flatMap(o=>ps.map(([x,z])=>[...V(x,o),z])),tri)
}
function arch(r,Z=cz,n=40){return seq(n+1,i=>[cx+r*Math.cos(Math.PI*i/n),Z+r*Math.sin(Math.PI*i/n)])}
body('pediment',white,[V(-8,.56),V(8,.56),V(8,-5),V(-8,-5)],7.941,9.88)
profile('peak',white,[[-5.11,9.88],[5.11,9.88],[0,11.62]],-4.98,.523)
P(white,-8,.04,8,7.941,-.58,.48)
profile('gate-shadow','smooth_panel.5',[[-R,.105],[R,.105],...arch(R)],.492,.553)
profile('gate','glass.0',[[-R+.06,.155],[R-.06,.155],...arch(R-.06)],.56,.598)
for(let z of [2.11,2.68,4.036,5.73]){
 let w=Math.sqrt(R*R-Math.max(0,z-cz)**2)-.044
 P('frame.0',-w,z,w,z+.087,.599,.694)
}
for(let i=-4;i<=4;i++){
 let a=i*.774,z=cz+Math.sqrt(R*R-a*a)
 P('frame.0',a-.044,.12,a+.044,z-.096,.571,.65)
 if(i%2===0)P(steel,a-.024,.89,a+.024,1.41,.66,.715)
}
for(let i=0;i<25;i++){
 const radial=(j,r)=>[Math.cos(j*Math.PI/25)*r,cz+Math.sin(j*Math.PI/25)*r]
 let r=i===12?5.11:4.87
 profile('stone-'+i,white,[radial(i+.04,3.89),radial(i+.04,r),radial(i+.96,r),radial(i+.96,3.89)],.545,i===12?1.13:.992)
}
for(let k of [-1,1]){
 const pair=(sw,x,z,X,Z,d,D)=>P(sw,k===1?x:-X,z,k===1?X:-x,Z,d,D)
 pair(white,5.15,.112,7.944,10.35,.443,.886)
 pair('exposed_concrete.1',3.91,.077,8.22,.564,.392,1.08)
 pair(white,3.83,.521,8.28,.67,.365,1.164)
 pair(white,3.935,.662,8.076,1.17,.416,.962)
 pair(white,3.812,1.15,8.149,1.315,.336,1.108)
 pair('glass.2',6.37,1.322,6.792,2.87,.885,.942)
 for(let i=0;i<6;i++)pair(white,3.902,1.319+i*.417,4.86,1.705+i*.417,.537,.974)
 pair(grey,5.068,9.321,8.062,9.597,.401,1.018)
 pair(white,4.923,9.577,8.261,9.911,.418,1.22)
 pair(white,4.974,9.83,8.334,10.04,.423,1.29)
 pair('metal_sheet.2',5.092,10.336,7.996,10.428,.439,.937)
 B(white,k*5.042,9.783,k*.018,11.53,.505,1.182,.203)
 B(grey,k*5.105,10.027,k*.029,11.79,.511,1.214,.055)
}
for(let i=0;i<60;i++){
 let x=-7.935+i*.267,z=9.464+Math.max(0,5.01-Math.abs(x))*.347
 P(white,x,z,x+.123,z+.151,.49,1.131)
}
P(dark,-.053,11.619,.053,16.447,-.38,-.263)
// Survey cross section gives a 24 m pediment, 16.4 m peak, and mast near u 32.
for(const vol of raw.volumes){
 const head=['north-abutment','pierhead','overpass','headhouse-roof'].includes(vol.id)
 if(head)for(const pt of vol.vertices)pt[2]=round(pt[2]*1.36)
 if(raw.volumes.indexOf(vol)<raw.volumes.findIndex(v=>v.id==='pediment'))continue
 for(let pt of vol.vertices){
  let x=pt[0]-29.7,y=pt[1]-.48
  let u=(x*.999567+y*.029404),d=(x*.029404-y*.999567)
  pt[0]=round(32.13+u*1.45*.999567+.029404*d)
  pt[1]=round(.6+u*1.45*.029404-.999567*d)
  pt[2]=round(pt[2]*1.383)
 }
}
for(let [id,q,Q,gap] of [['north',[0,0],[29.7,.35],true],['south',[29.7,.35],[64.71,1.97],false]]){
 let {L,panel:p}=facade(id+'wing',q,Q)
 const a=gap?.37:14.8,b=gap?19.98:L-.36
 p(white,a,9.62,b,10.43,-.091,.353)
 p(white,a-.021,9.785,b+.021,10.053,-.064,.489)
 p(grey,a+.08,10.399,b-.08,10.604,-.082,.166)
 p('metal_sheet.2',a+.018,10.58,b-.018,10.674,-.085,.212)
 for(let j=0;j<3;j++){
  let x=a+j*(b-a)/3,w=(b-a)/3
  for(let i=0;i<4;i++){
   let z=x+.74+i*(w-1.529)/4
   p('smooth_panel.5',z,6.04,z+.872,8.607,-.035,.062)
   p('glass.2',z+.024,6.08,z+.846,8.519,.064,.097)
   p('frame.0',z+.416,6.064,z+.445,8.535,.082,.133)
   for(let t=0;t<5;t++)p('frame.0',z+.017,6.16+t*.502,z+.86,6.19+t*.502,.09,.127)
  }
  p(grey,x+.2,5.85,x+w-.29,6.121,-.026,.204)
  for(let i=0;i<11;i++)p(white,x+.037,1.282+i*.693,x+.813,1.913+i*.693,-.044,.16)
  if(gap&&j===0)continue
  const n=j===2?2:1
  for(let k=0;k<n;k++){
   let l=x+.948+(w-.987)/n*k,r=x+.493+(w-.987)/n*(k+1)
   p('smooth_panel.5',l,.33,r,4.794,-.056,.078)
   p('glass.2',l+.041,.361,r-.041,4.74,.08,.118)
   p(dark,l+.019,3.44,r-.022,3.538,.081,.176)
   for(let h=1;h<5;h++)p('frame.0',l+(r-l)*h/5,.354,l+(r-l)*h/5+.076,4.767,.101,.165)
   p(white,l-.073,4.762,r+.109,4.931,-.088,.202)
   p(grey,l-.021,.069,r+.012,.48,-.06,.208)
  }
 }
}
plant('services',20,8,10.852,2)
for(let i=0;i<9;i++){
 let y=28+20*i,x=20.41-i*.52
 part('monitor-'+i,'metal_sheet.16',equipment)
 box(x,y,7.625,x+6.903,y+13.91,7.91)
 part('lights-'+i,'glass.4',equipment)
 for(let j=0;j<6;j++)box(x+.31,y+.193+j*2.27,7.924,x+6.592,y+2.215+j*2.27,8.107)
}
const letters=facade('portal-letters',[32.13,.6],[42.13,.894])
const { fontOutlines, lettering } = await load('hero-lettering')
const title = 'PIER 1'
const outlines = fontOutlines([title], { font: homedir() + '/.worldkit-cache/fonts/OpenSans-SemiBold.ttf', tracking: 10 })
const sign = lettering(outlines.get(title), { height: 0.535, depth: 0.077 })
const widthScale = 3.32 / (2 * Math.max(...sign.positions.map(([x]) => x)))
part('raised-name', black, 'inferred: raised PIER 1 capitals, approximated with Open Sans SemiBold')
mesh(sign.positions.map(([u, h, d]) => [...letters.point(u * widthScale, .529 + d), 13.513 + h]), sign.triangles)
parsedBuild()

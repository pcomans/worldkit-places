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
const features=osm.endsWith('.json')?JSON.parse(fs.readFileSync(osm)).features:JSON.parse(execFileSync('osmium',['export',osm,'-f','geojson','-a','type,id'],{maxBuffer:64e6})).features
const proj=createProjection({lon:-122.3708,lat:37.8237}).toPlan
const get=k=>features.find(f=>f.properties['@id']==k && f.geometry.type==='MultiPolygon').geometry.coordinates[0].map(r=>r.slice(0,-1).map(proj))
const [ring,...courtyards]=get(445566153)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[1][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local), members=[]
const key={map_id:'w445566153',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 3.864, ev: "measured: minimum outline terrain in the city build" },
  },
  frame: { origin: "e0.start", u_along: ["e1"] },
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
function part(id, swatch, ev = "inferred: Street View and site dimensions, see description for dates and estimates", far = "none") {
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
 const parsed=readBuildingFile(raw,'Tower')
 const fit=fitCheck(parsed,{...key,outline:ring,courtyards,members,stands_on:'ground'})
 if(!fit.fits)throw Error(fit.failures)
 const result=buildingFileSolids(raw,parsed,fit)
 console.log('validated',result.triangles)
 fs.writeFileSync('building.json',JSON.stringify(raw)+'\n')
}
const snow='smooth_panel.0',silver='metal_sheet.16',white='metal_sheet.15',blue='glass.4',teal='glass.1',shade='glass.0',ink='glass.2',graphite='metal_sheet.3',black='frame.0',bright='frame.1',grey='frame.9',deck='exposed_concrete.1',roof='roof.0'
const type=new Map()
function use(id,sw,e){id=id.replaceAll(".","-");if(!type.has(id)){part(id,sw,e);type.set(id,v)}v=type.get(id);if(sw!==v.swatch)throw Error(id)}
const estimate='guess: inferred service equipment and roof layout'
function body(id,p,z,h,sw,far='plan'){part(id,sw,'inferred: surveyed massing and mapped dimensions',far);slab(p,z,h);if(sw.startsWith('glass.')){part(id+'-liner','smooth_panel.12','inferred: shaded interiors behind curtain wall');slab(shrink(p,.989),z+.062,h-.06)}}
function shrink(p,k){let c=[0,1].map(i=>p.reduce((a,b)=>a+b[i],0)/p.length);return p.map(q=>add(c,add(q,c,-1),k))}
function sides(poly,cb){
poly.forEach((p,i)=>{let q=poly[(i+1)%poly.length],dir=add(q,p,-1),len=Math.hypot(...dir),[dx,dy]=unit(dir)
 const pt=(x,d)=>[p[0]+dx*x+dy*d,p[1]+dy*x-dx*d]
 const block=(x,X,z,Z,d,D)=>slab([pt(x,D),pt(X,D),pt(X,d),pt(x,d)],z,Z)
 const beam=(x,z,X,Z,d,r)=>rail([...pt(x,d),z],[...pt(X,d),Z],r)
 cb({i,len,pt,block,beam})})}
function facade(poly,z,Z,n,pitch=1.52,trim=grey,band=shade){
 sides(poly,({len,block})=>{
 let N=Math.max(1,Math.round(len/pitch)),step=(Z-z)/n
 use('mullions-'+trim,trim)
 for(let i=0;i<N;i++)block(i*len/N-.032,i*len/N+.032,z+.013,Z-.008,-.026,.098)
 use('spandrel-'+band,band)
 for(let j=0;j<n;j++)block(.087,len-.087,z+j*step,z+(j+.21)*step,-.012,.041)
 use('sill-'+trim,trim)
 for(let j=0;j<n;j++)block(.11,len-.11,z+j*step+.035,z+j*step+.108,-.033,.069)
 })
}
function plant(x,y,z,w,d,h){
 use('equipment',silver,estimate);box(x,y,z-.05,x+w,y+d,z+h)
 use('grilles',graphite,estimate)
 for(let i=0;i<6;i++)box(x+.12,y-.04,z+h*(.2+.11*i),x+w-.12,y+.04,z+h*(.2+.11*i)+.083)
 let n=Math.max(1,Math.floor(w/d))
 for(let i=0;i<n;i++){let a=x+w*(i+.5)/n,r=.37*Math.min(w/n,d)
 use('fan-rims',bright,estimate);slab(circle(a,y+d*.5,r,12),z+h-.06,z+h+.13)
 use('fan-discs',graphite,estimate);slab(circle(a,y+d*.5,r*.86,12),z+h+.09,z+h+.18)}
}
function portal(poly,i,at,z,h,d=1.1){
 sides(poly,o=>{if(o.i!==i)return
 let {block}=o,x=at
 use('portal-surround',silver);block(x-3,x+3,z+h,z+h+.25,-.2,d);block(x-2.958,x+2.958,z+h-.09,z+h+.012,-.22,d-.25)
 for(let a of [-2.91,2.91])block(x+a-.09,x+a+.082,z,z+h-.04,-.1,d*.67)
 use('door-reveals',ink);block(x-2.76,x+2.76,z+.017,z+h-.012,-.021,.142)
 for(let a of [-2.69,-1.34,0,1.34,2.69]){
 use('door-frames',bright);block(x+a-.045,x+a+.045,z,z+h,.13,.214)
 }
 for(let a of [z+.31,z+3.6,z+h-.1])block(x-2.73,x+2.73,a,a+.089,.143,.231)
 use('door-pulls',silver);for(let a of [-.14,.14])block(x+a-.03,x+a+.03,z+1,z+2.1,.2,.33)
// Transom gaskets, paired door hardware, rain cap, card reader and downlights.
 const fittings='guess: hardware proportions and lighting beneath the canopy'
 use('closure-channel',graphite,fittings)
 block(x-2.6,x+2.6,z+.087,z+.176,.091,.242)
 block(x-2.68,x+2.68,z+3.45,z+3.61,.085,.284)
 block(x-2.87,x+2.87,z+h+.034,z+h+.166,d-.023,d+.021)
 use('kickplates',silver,fittings)
 for(let a of [-1.265,.071])block(x+a,x+a+1.194,z+.132,z+.335,.189,.251)
 use('strikes',black,fittings)
 for(let a of [-.14,.14])for(let b of [1.06,1.98])block(x+a-.055,x+a+.055,z+b,z+b+.091,.107,.281)
 use('sensor',graphite,fittings)
 block(x-.24,x+.24,z+3.41,z+3.63,.22,.343)
 block(x+2.781,x+2.976,z+1.12,z+1.485,d*.67-.045,d*.67+.072)
 use('reader',ink,fittings)
 block(x+2.808,x+2.943,z+1.229,z+1.464,d*.67+.067,d*.67+.084)
 use('rain-grooves',graphite,fittings)
 for(let k=-2;k<=2;k++)block(x+k-.015,x+k+.015,z+h-.109,z+h-.083,-.13,d-.31)
 for(let k of [-1.53,1.53]){
 let [u,w]=o.pt(x+k,d*.5)
 use('cans',graphite,fittings);slab(circle(u,w,.14,12),z+h-.143,z+h-.054)
 use('lenses','smooth_panel.6',fittings);slab(circle(u,w,.106,12),z+h-.161,z+h-.131)
 }
 })
}
const shell=[[.65,.58],[35.1,.58],[35.1,25.98],[24.91,25.98],[24.91,39.92],[.65,39.92]]
const shop=shrink(shell,.949)
body('frontage',shop,0,8.54,shade)
body('transfer',shell,8.48,13.105,graphite)
facade(shop,.45,8.44,1,1.58,grey,ink)
portal(shop,0,20,.74,4.86,1.32)
portal(shop,0,27,.74,4.86,1.32)
sides(shell,({i,len,block,beam})=>{
 use('flutes',silver)
 let count=Math.round(len/.29)
 for(let j=1;j<count-1;j++)block(j*len/count+.06,j*len/count+.134,8.65,13.12,-.05,.184)
 use('flutes',silver)
 for(let j=0,N=2*Math.round(len/8);j<N;j++){use("cross-"+i+"-"+(j%2),white);beam(j*len/N,j%2?12.82:8.93,(j+1)*len/N,j%2?8.93:12.82,.35+.024*(j%2),.59)}
 use("transfer-rims-"+i,white);block(-.09,len+.09,8.28+.014*i,9.03+.014*i,-.12,.59)
 block(-.09,len+.09,12.72+.017*i,13.47+.017*i,-.1,.59)
 if(i===0){
 use('vehicle-opening',ink);block(.42,8.03,.14,6.11,-1.41,-.56)
 use('head-slots',silver)
 for(let j=0;j<7;j++)block(.44,8.05,6.12+j*.26,6.23+j*.26,-1.31,-.51)
 }
})
const levels=[13.24,86,155,191.2,217.4]
for(let t=0;t<4;t++){
 let p=shrink(shell,[1,.985,.966,.945][t]).map(([x,y])=>[x,y>35?[39.6,36.2,33.42,31.18][t]:y]),z=levels[t],Z=levels[t+1]
 body('shaft-'+t,p,z-.13,Z,blue)
 facade(p,z,Z,[17,17,11,8][t],1.41,grey,shade)
 body('belt-'+t,shrink(p,1.026),Z-1.14,Z+.04,white)
 sides(p,({i,len,block,beam,pt})=>{
 if(i===2||i===3)return
 const left=(i+t)%2===0
 let x=left?.32:len-.32,X=len-x
 use('superframe',white)
 beam(x,z,X,Z,.49,1.14)
 use('shadow-seams',silver)
 beam(x,z,X,Z,1.306,.053)
 for(let a of [0,len]){
 use('haunches-'+i,white)
 block(a-.52,a+.52,z+.02+i*.012,Z-.03-i*.012,-.25,.675)
 block(a-.69,a+.69,z+.063+i*.013,z+1.17+i*.013,-.28,.849)
 }
 use('trims',bright)
 block(.1,len-.1,Z-1.55,Z-1.39,-.06,.234)
 if(t===2){use('outrigger',silver);beam(x,Z-.6,X,Z-12,.48,.64)}
 })
}
body('crown-well',shrink(shell,.917).map(([x,y])=>[x,Math.min(y,30.95)]),217.36,218.1,roof)
plant(8,26,218.02,11,4,1.36)
plant(2.5,26,218.02,4,4,1.56)
body('spire',rect(3.85,3.96,4.31,4.42),217.4,244.4,silver)
use('lightning-anchor',graphite,estimate)
for(let j=0;j<4;j++)slab(circle(4.08,4.19,.51-j*.06,12),230+j*3.8,230.36+j*3.8)
sides(shell,({i,len,block})=>{
 if(i!==0)return
 use('parking-head',graphite)
 block(.37,8.14,5.97,6.42,-1.43,-.34)
 for(let x of [.27,8.14]){
 use('aluminium-gate',silver)
 block(x-.19,x+.19,.1,8.49,-1.18,-.24)
 for(let k=0;k<4;k++){
 use('gate-shadow',black);block(x-.135+k*.09,x-.093+k*.09,.13,8.35,-.35,-.212)
 }
 }
 use('hazard-bar','smooth_panel.10')
 block(.94,7.54,5.63,5.81,-.52,-.28)
 use('links',black)
 for(let x of [1.21,7.21])block(x-.027,x+.027,5.79,6.17,-.44,-.37)
 for(let k=0;k<11;k++){
 use('stripes',black)
 block(1.2+.58*k,1.43+.58*k,5.64,5.8,-.31,-.27)
 }
 use('ticket-unit',silver)
 block(8.68,9.11,.44,2.26,-1.14,-.26)
 use('ticket-grille',graphite)
 for(let k=0;k<9;k++)block(8.72,9.07,.63+k*.083,.68+k*.083,-.35,-.24)
 use('ticket-screen',ink)
 block(8.733,9.058,1.73,2.146,-.31,-.201)
})
// The 2023 returns climb from the east edge toward the mast.
const shroud=rect(2.15,1.88,33.43,25.25)
const crest=(x,y)=>230.8-.422*x+.042*y
// Slice the continuous inclined face so its rectangular stand-ins also climb toward the mast.
for(let i=0;i<7;i++){
 const x=2.15+i*31.28/7,X=2.15+(i+1)*31.28/7
 part('inclined-roof-'+i,shade,'inferred: sloping envelope of upper roof returns','bounds')
 v.swatch=silver; v.parts=[{id:'screen',swatch:shade,ranges:[[0,12]]}]
 slab(rect(x,1.88,X,25.25),216.31,crest)
 part('inclined-edge-'+i,white,'inferred: pale outline of upper screen','none')
 slab(rect(x-.083,1.79,X-.083,25.34),(x,y)=>crest(x,y)-.46,(x,y)=>crest(x,y)+.092)
}
sides(shroud,({i,len,block,pt})=>{
 for(let j=0,n=Math.round(len/1.51);j<n;j++){
 let x=(j+.5)*len/n,Z=crest(...pt(x,0))
 if(Z<217.95)continue
 use('roof-stiles',bright)
 block(x-.051,x+.051,217.34,Z-.16,-.039,.19)
 }
})

parsedBuild()

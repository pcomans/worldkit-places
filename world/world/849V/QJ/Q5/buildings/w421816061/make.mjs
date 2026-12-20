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
const [ring,...courtyards]=get(421816061)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local), members=[]
const key={map_id:'w421816061',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 0.343, ev: "measured: minimum outline terrain in the city build" },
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
// Spear Street. Four rounded lobes with a recessed waist at each cardinal point.
const podium=shrink(outline,.903), tower=shrink(outline,.975)
body('retail',podium,0,8.2,shade)
body('soffit',shrink(outline,.987),8.12,8.48,white)
body('clover',tower,8.43,131.1,teal)
body('cap',shrink(outline,.982),131.02,132,silver)
body('membrane',shrink(outline,.961),131.98,132.07,roof)
facade(podium,1.2,8.12,1,1.53,bright,blue)
portal(podium,27,1.6,3.9,4.04,1.36)
const center=outline.reduce((a,p)=>add(a,p,1/outline.length),[0,0])
sides(tower,({i,len,block,pt})=>{
 if(i%3===0){
 use('round-pilotis',white)
 let [x,y]=pt(.5,-.54);slab(circle(x,y,.47,16),.03,8.24)
 }
 use('caps',black)
 for(let t of [0,.5])block(len*t-.028,len*t+.028,8.45,131.07,-.035,.059)
 if(i%11===1){use('spines',white);block(.02,.36,8.44,131.6,-.04,.17)}
 for(let j=0;j<39;j++){
 let z=8.48+j*(131.02-8.48)/39
 use('smoke',shade);block(.025,len-.025,z,z+.63,-.03,.032)
 use('rails',graphite);block(.035,len-.035,z+.59,z+.68,-.02,.064)
 }
 if([5,16,27,38].includes(i)){
 for(let j=0;j<38;j++){
 let z=8.48+j*(131.02-8.48)/39
 use('terraces',white);block(-.69,len+.69,z-.032,z+.24,-.32,1.43)
 use('windscreens',blue);block(-.63,len+.63,z+.22,z+1.17,1.32,1.38)
 use('handrails',silver);block(-.66,len+.66,z+1.17,z+1.25,1.28,1.41)
 for(let a of [-.63,len+.57]){
 use('returns',blue);block(a,a+.06,z+.24,z+1.18,.02,1.35)
 use('posts',silver);block(a-.02,a+.07,z+.21,z+1.23,1.31,1.39)
 }
 }
 }
})
let [cx,cy]=center
body('penthouse',rect(cx-6,cy-6,cx+6,cy+6),132.03,133.35,silver)
plant(cx-5,cy-4,133.31,10,3,1.25)
plant(cx-5,cy+1,133.31,10,3,1.6)
// Upper retail band and modular pale infill below the strip windows.
sides(podium,({i,len,block,pt})=>{
 use('store-band',silver)
 block(.063,len-.063,7.09,7.23,-.022,.143)
 if(i===27||i===26||i===28)return
 for(let j=0;j<2;j++){
 let x=.051+j*len/2,X=(j+1)*len/2-.051
 use('tiles',white);block(x,X,6.48,7.098,-.039,.113)
 use('store-shadow',graphite);block(x+.015,X-.015,6.389,6.49,-.025,.121)
 if(i>29&&i<36){use('frost',blue);block(x+.01,X-.01,3.81,6.37,-.041,.086)}
 }
})
// Narrow vertical trim beyond the gaskets at alternating radial seams.
sides(tower,({i,len,block})=>{
 if(i%11===8){
 use('flashing',silver);block(.37,.49,8.62,131.22,-.022,.134)
 }
 if([5,16,27,38].includes(i)){
 for(let j=0;j<38;j++){
 let z=8.48+j*(131.02-8.48)/39
 use('glass-clamps',silver)
 for(let x of [.73,len-.73])block(x-.037,x+.037,z+.19,z+1.18,1.303,1.392)
 use('drip-channel',graphite);block(-.62,len+.62,z+.044,z+.104,1.39,1.444)
 }
 }
})

parsedBuild()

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
const [ring,...courtyards]=get(72963089)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[2][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local), members=[]
const key={map_id:'w72963089',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 1.092, ev: "measured: minimum outline terrain in the city build" },
  },
  frame: { origin: "e0.start", u_along: ["e2"] },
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
const main=shrink(outline,.971),retail=shrink(outline,.939)
body('retail',retail,0,8.7,shade,'footprint')
body('ventilation',main,8.61,11.62,graphite,'footprint')
body('corner-cap',shrink(main,1.017),11.52,11.95,silver,'none')
facade(retail,2.6,8.68,1,1.55,black,ink)
portal(retail,9,5.7,3.1,4.78,1.25)
portal(retail,2,21,2.95,4.9,1.2)
sides(main,({i,len,block})=>{
 use('vent-lips',silver)
 for(let k=0;k<15;k++)block(.11,len-.11,8.74+.18*k,8.806+.18*k,-.013,.076)
 use('pilasters',white)
 for(let i=0,N=Math.ceil(len/5);i<N;i++)block(i*len/N-.084,i*len/N+.084,8.68,11.58,-.01,.121)
 use('shop-trim-'+i,silver);block(.11,len-.11,8.44+.007*i,8.71-.006*i,-.79,.19)
})
body('tower',main,11.62,189.47,blue,'footprint')
facade(main,11.98,189.4,55,1.49,grey,shade)
sides(main,({i,len,block})=>{
 use('corner-blades',white);block(-.11,.18,11.78,189.7,-.1,.253)
 if(len>8){
 for(let j=0,N=Math.round(len/4.47);j<N;j++){
 use('panel-shadow',graphite);block(j*len/N+.237,j*len/N+.306,11.96,189.36,-.02,.083)
 use('faceted-fins',silver);block(j*len/N+.156,j*len/N+.245,11.94,189.56,-.018,.218)
 }
 }
})
// Opposite slopes connect the two high corners seen in the survey.
const ridge=[[-.04,.32],[10.44,.32],[10.44,-2.65],[18.01,-2.65],[47.29,17.45],[47.29,27.76],[33.87,27.76],[32.61,29.62],[29.71,29.62],[.43,10.17]]
body('crown',ridge,189.39,196.86,shade)
facade(ridge,189.49,196.79,2,1.4,bright,ink)
body('crown-cap',shrink(ridge,1.004),196.82,197.4,silver,'none')
body('roof',shrink(ridge,.988),197.36,197.53,roof,'none')
plant(17,9,197.51,9,3,1.55)
plant(19,14,197.51,9,3,1.73)
sides(main,({i,len,block})=>{
 if(![0,2,9,11].includes(i))return
 use('bulkhead',graphite)
 block(.52,len-.52,8.09,8.39,-.44,.092)
 use('fascia',silver)
 block(.32,len-.32,8.324,8.409,-.061,.118)
 use('joint-covers',white)
 for(let j=0,N=Math.floor(len/1.53);j<=N;j++){
 let x=.23+j*(len-.46)/N
 block(x-.019,x+.019,8.003,8.45,-.03,.127)
 }
})
sides(retail,({i,len,block})=>{
 if(i!==11)return
 use('lobby-piers',silver)
 for(let x of [1.06,7.28,14.56]){
 block(x-.29,x+.29,.08,8.56,-.071,.366)
 for(let j=0;j<7;j++){
 use('pier-seams',graphite)
 block(x-.27,x+.27,.9+j*1.09,.928+j*1.09,.344,.377)
 }
 use('lobby-piers',silver)
 }
 use('store-base',silver);block(.56,len-.55,2.26,3.34,-.038,.221)
})

parsedBuild()

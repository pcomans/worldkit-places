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
const [ring,...courtyards]=get(939499092)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[0][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local), members=['w693630795', 'w693630796']
const key={map_id:'w939499092',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
    base: { elevation_m: 2.964, ev: "measured: minimum outline terrain in the city build" },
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
const low=rect(11.9,.63,47.24,24.72),glassline=rect(8.54,50.5,43.98,80.95)
const plinth=rect(1.61,1.4,46.45,82.11)
body('arcade',plinth,0,6.42,shade)
facade(plinth,1.57,6.29,1,1.61,black,ink)
portal(plinth,1,61,.77,4.87,1.31)
portal(plinth,2,19.57,.60,4.79,1.3)
sides(plinth,({len,block})=>{
 use('pilotis',snow)
 for(let j=0,N=Math.round(len/5.8);j<N;j++)block(j*len/N-.34,j*len/N+.34,.03,6.71,-.17,.85)
})
const rust='smooth_panel.7',buff='smooth_panel.6'
body('low-rise',low,6.32,28.12,'smooth_panel.11')
body('low-rise-coping',shrink(low,1.005),28.09,28.52,silver)
body('garden-roof',shrink(low,.98),28.47,28.64,roof)
sides(low,({len,block,i})=>{
 if(i===2)return
 let n=8,b=len/n
 for(let j=0;j<n;j++){
 let x=j*b+.16,X=(j+1)*b-.16,d=[.37,.98,.26,.77][j%4]
 use('clay-panels-'+(j%4),j%4===2?buff:rust)
 block(x,X,6.44,28.19,-.15,d)
 for(let t=0;t<7;t++){
 let z=6.52+t*3.02
 use('low-sashes',shade);block(x+.16,X-.86,z+.24,z+2.57,d-.03,d+.074)
 use('low-rails',black);block(x+.15,X-.83,z+2.41,z+2.61,d-.05,d+.14)
 block(x+1.14,x+1.21,z+.21,z+2.58,d+.04,d+.117)
 }
 }
})
body('court',rect(11.68,24.86,26.43,49.92),6.38,7.48,deck)
body('rear-plant',rect(20,9,34,23),28.62,32.39,silver)
for(let [name,p,z,Z,n,sw] of [
 ['side',rect(.81,.82,11.79,49.3),6.36,17.34,3,buff],
 ['return',rect(26.53,24.84,47.39,48.27),6.39,22.39,5,rust],
 ['link',rect(.79,49.42,7.94,80.78),6.37,29.65,7,snow]
]){
 body(name,p,z,Z,sw)
 body(name+'-cap',shrink(p,1.008),Z-.042,Z+.41,silver,'none')
 sides(p,({len,block})=>{
 let bays=Math.max(1,Math.floor(len/4.08))
 for(let f=0;f<n;f++)for(let j=0;j<bays;j++){
 let x=j*len/bays+.35,X=(j+1)*len/bays-.38,a=z+(Z-z)*f/n+.48
 use('lower-lights',shade)
 block(x,X,a,a+2.31,-.064,.066)
 use('lower-trims',black)
 block(x-.038,X+.038,a-.083,a+.052,-.075,.148)
 block(x+1.165,x+1.238,a+.014,a+2.36,-.067,.137)
 }
 })
}
body('high-rise',glassline,6.25,128.55,shade)
const core=raw.volumes.find(v=>v.id==='high-rise')
core.swatch='smooth_panel.14'
core.parts=[{id:'recess',swatch:shade,ranges:[[0,core.triangles.length]]}]
body('roofline',shrink(glassline,1.034),128.47,129.49,snow)
body('membrane',shrink(glassline,.994),129.42,129.61,roof)
sides(glassline,({i,len,block,pt})=>{
 let slots=i%2?7:8,b=len/slots
 for(let t=0;t<38;t++){
 let pitch=(128.48-6.42)/38,z=6.42+t*pitch,Z=z+pitch
 let angle=t*tau/11+i*tau/4
 for(let j=0;j<slots;j++){
 let x=j*b+.038,X=(j+1)*b-.038
 let phase=angle+j*tau/slots
 let d=1.63+.49*Math.sin(angle)+.44*Math.sin(phase),D=1.63+.49*Math.sin(angle)+.44*Math.sin(phase+tau/slots)
 d=Math.round(d*5)/5;D=Math.round(D*5)/5; const bay=[pt(x-.012,d+.031),pt(X+.012,D+.031),pt(X+.012,-.012),pt(x-.012,-.012)]
 const open=j===Math.floor(slots/2)||(j===1&&i%2===0)
 use('folded-band-'+t,snow);v.far='bounds';slab(bay,z,z+(open?.26:.91))
 if(open){
 use('balustrade',blue);slab([pt(x,d),pt(X,D),pt(X,D-.082),pt(x,d-.082)],z+.25,z+1.21)
 use('deck-caps',bright);slab([pt(x-.008,d+.025),pt(X+.008,D+.025),pt(X+.008,D-.09),pt(x-.008,d-.09)],z+1.18,z+1.27)
 }else{
 use('angled-bays-'+t,blue);v.far='bounds';slab([pt(x,d+.031),pt(X,D+.031),pt(X,-.032),pt(x,-.032)],z+.91,Z)
 let w=(j+t)%4===0?1.49:.33
 use('folded-pier',snow);slab([pt(x+.012,d+.046),pt(x+w,d+.046+(D-d)*w/(X-x)),pt(x+w,-.013),pt(x+.012,-.026)],z+.87,Z+.032)
 let u=(x+X+w)/2,r=(d+D)/2+(D-d)*w/(2*(X-x))
 use('lights',black);block(u-.039,u+.039,z+.894,Z-.022,r-.065,r+.06)
 }
 }
 }
})
plant(11,54,129.57,18,5,2)
body("lift-core",rect(17,62,31,73),129.56,131.73,silver)
plant(18,63,131.69,5,9,1.98)
plant(21,18,32.32,12,4,1.25)

parsedBuild()

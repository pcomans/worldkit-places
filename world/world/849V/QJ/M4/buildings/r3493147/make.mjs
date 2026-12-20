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
const [ring,...courtyards]=get(3493147)
const edges=ring.map(([x,y],i)=>{const [X,Y]=ring[(i+1)%ring.length];return [i,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x)*180/Math.PI]})
const a=edges[3][2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=([x,y])=>[(x-ring[0][0])*c+(y-ring[0][1])*s,(y-ring[0][1])*c-(x-ring[0][0])*s]
const outline=ring.map(local),members=['w679150011','w679150012','w679150013','w679150015','r9430795']
const plans=members.map(k=>get(+k.slice(1)).map(r=>r.map(local)))
const key={map_id:'r3493147',snapshot:'2026-11-17'},base=0,round=n=>Math.round(n*1e6)/1e6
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
      ev: "measured: local WGS84 projection of OSM relation",
    },
    members, courtyards:courtOffsets(courtyards,ring[0]),
    stands_on: "ground",
    base: { elevation_m: 17.347, ev: "measured: site survey grade" },
  },
  frame: { origin: "e0.start", u_along: ["e3"] },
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
function part(id, swatch, ev = "inferred: Sep 2026 Street View, dimensions from 2023 EPT and bay spacing", far = "none") {
  if(id.startsWith('dial-') && ['metal_sheet.3','metal_sheet.8'].includes(swatch)) swatch='metal_sheet.22'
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
const white='painted_smooth.18',cream='painted_smooth.1',steel='metal_sheet.15',grey='exposed_concrete.1',dark='metal_sheet.3',black='metal_sheet.8',gold='metal_sheet.18',tan='metal_sheet.5',bronze='metal_sheet.18',frame='metal_sheet.21',glass='glass.0',roof='roof.0'
const guess='guess: continue industrial fenestration on unseen return walls'
const body=(id,x,y,z,X,Y,Z,swatch=white)=>{part(id,swatch,'inferred: OSM plan and 2023 EPT roof returns','bounds');box(x,y,z,X,Y,Z)}
// Storey blocks stop at the three open light wells. Offset construction joints.
body('bryant',.53,-68.22,0,75.94,-54.65,15.79)
body('second',.47,-55,.024,23.35,-13.35,15.76)
body('east',62.75,-54.9,.048,75.86,-23.15,15.73)
body('cross',23.1,-46.49,.063,63.14,-37.1,15.74)
body('westcourt',23.22,-37.33,.086,24.4,-13.17,15.68)
body('court',24.33,-27.62,.105,37.46,-13.25,19.65)
body('eastcourt',37.28,-37.25,.133,44.88,-23.21,15.69)
body('eastlight',44.8,-32.82,.167,62.95,-23.33,15.71)
body('penthouse',.39,-13.63,.19,24.66,-.48,26.29)
body('annex',24.46,-13.75,.213,37.6,-.55,23.46)
body('press',37.41,-23.59,.23,75.72,-.43,29.23)
body('tower',.45,-9.68,22.21,7.08,-3.54,43.38)
body('loggia',.69,-9.42,43.31,6.84,-3.8,46.29,dark)
const cx=3.765,cy=-6.61
const sq=(w,z)=>rect(cx-w,cy-w,cx+w,cy+w).map(([x,y])=>[x,y,z])
for(let i=0;i<14;i++){
 const r=3.67-3.575*i/14,Z=46.68+i*10.85/14
 part('crown-'+i,gold,undefined,'bounds')
 loft([sq(r,Z),sq(r-3.575/14+.003,Z+10.85/14+.004)])
}
const parsedBuild=()=>{
 // Set out shadow boards and clock courses on a common centimetre grid.
 for(const part of raw.volumes)if(part.id.includes('-panel-')){
  for(const pt of part.vertices){
   for(let i=0;i<2;i++)pt[i]=Math.round(pt[i]*100)/100
   // Adjacent wings share the same backing courses behind the sill and head.
   const datum=[1.81,4.21,5.08,6.265,8.68,9.69,10.87,13.31,14.58,15.41,17.84,19.92,22.35,24.48,26.91]
   const level=datum.find(h=>Math.abs(h-pt[2])<.098)
   if(level!==undefined)pt[2]=level
   if(part.id.startsWith('dial-'))pt[2]=round(pt[2]-.003*Number(part.id.split('-')[1]))
  }
 }
 const parsed=readBuildingFile(raw,'Schmidt')
 const fit=fitCheck(parsed,{...key,outline:ring,courtyards,members,stands_on:'ground'})
 if(!fit.fits)throw Error(fit.failures)
 const result=buildingFileSolids(raw,parsed,fit)
 console.log('validated',result.triangles)
 fs.writeFileSync('building.json',JSON.stringify(raw)+'\n')
}
// Surface coordinates x along the facade, z vertical, d outward.
let active,cache
function face(name,x,y,a,ev,dz=0){
 const u=Math.round(Math.cos(a)),w=Math.round(Math.sin(a))
 cache=new Map()
 active={name,ev,p:(X,Z,D)=>[x+u*X+w*D,y+w*X-u*D,Z+dz]}
}
function colour(sw){
 if(!cache.has(sw)){part(active.name+'-'+cache.size,sw,active.ev);cache.set(sw,v)}
 v=cache.get(sw)
}
function panel(sw,poly,d,D,keep=false){
 if(keep)part(active.name+'-panel-'+raw.volumes.length,sw,active.ev,'bounds')
 else colour(sw)
 let n=poly.length,t=[],idx=earcut(poly.flat())
 for(let i=0;i<idx.length;i+=3){let [a,b,c]=idx.slice(i,i+3);t.push([a,c,b],[a+n,b+n,c+n])}
 for(let i=0;i<n;i++){let j=(i+1)%n;t.push([i,j,j+n],[i,j+n,i+n])}
 mesh([d,D].flatMap(h=>poly.map(([x,z])=>active.p(x,z,h))),t)
}
const strip=(sw,x,z,X,Z,d,D)=>panel(sw,rect(x,z,X,Z),d,D)
const arc=(x,z,r,n=16)=>seq(n+1,i=>[x+r*Math.cos(i*Math.PI/n),z+r*Math.sin(i*Math.PI/n)])
function sash(x,b,t,r,arched,cols=6,rows=5,sw=frame,pane=glass){
 const spring=t-(arched?r:0)
 const poly=arched?[[x-r,b],[x+r,b],...arc(x,spring,r)]:rect(x-r,b,x+r,t)
 // A separate shadow surface behind the glass obscures the pale masonry core.
 panel('frame.0',poly,-.077,.032,true)
 panel(pane,poly,.041,.071)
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
function crown(x,z,r,width,top,sw=white){
 panel(sw,[[x-width,z],[x-r,z],...arc(x,z,r).reverse().slice(1),[x+width,z],[x+width,top],[x-width,top]],-.064,.304)
}
function factory(name,x,y,a,len,n,ev){
 face(name,x,y,a,ev,a===0?0:a<0?.012:.023)
 let step=len/n,r=step*.34
 const start=name==='second'?2*step-.624:-.22
 if(name==='second'){
  strip(white,-.23,.013,step*.16,1.266,-.184,.318)
  strip(white,step*.845,.014,step*1.155,1.25,-.181,.317)
 }
 strip('exposed_concrete.6',start,.008,len+.226,1.469,-.18,.343)
 strip(cream,start+.017,1.385,len+.219,1.91,-.151,.31)
 strip(white,-.178,5.026,len+.158,6.297,-.128,.292)
 strip(white,-.17,9.642,len+.167,10.868,-.126,.294)
 strip(white,-.182,14.693,len+.147,16.38,-.224,.326)
 strip(steel,-.218,16.308,len+.223,16.464,-.287,.368)
 strip('metal_sheet.2',-.186,16.209,len+.19,16.249,-.031,.346)
 strip('metal_sheet.20',-.189,16.234,len+.203,16.326,-.088,.378)
 for(let i=0;i<=n;i++){
  const X=i*step
  strip(white,X-(i?step*.16+.014:.32),1.11,X+(i<n?step*.16+.014:.32),14.736,-.193,.32)
  if(i===n)continue
  const q=X+step/2
  const tint=j=>['glass.0','glass.2','glass.0','glass.0','glass.0','glass.0','glass.2','glass.0'][(i*13+j*3+(name==='second'?2:0))%8]
  if(name==='second' && i<2){
   industrialBay(i,q,r)
  }else sash(q,1.867,5.069,r,false,6,5,'metal_sheet.21',tint(0))
  sash(q,6.266,9.678,r,false,6,5,'metal_sheet.21',tint(1))
  sash(q,10.83,14.57,r,true,6,5,'metal_sheet.21',tint(2))
  for(let j=0;j<2;j++){
   const A=X+.13+j*.19
   panel('metal_sheet.2',circle(A,7.73,.059,10),.308,.361)
   panel('metal_sheet.20',circle(A,7.73,.045,10),.349,.374)
  }
  strip('metal_sheet.2',X+.17,15.043,X+.339,15.292,.312,.369)
  for(let j=0;j<3;j++)strip('metal_sheet.20',X+.171,15.092+.062*j,X+.342,15.119+.062*j,.358,.391)
  if(i===n-2){
   for(let j=0;j<7;j++)
    strip('metal_sheet.3',q-.39,.393+.091*j,q+.39,.444+.091*j,.333,.392)
  }
  if(name!=='return'){
   // Paired expansion lines and toe course. Cast returns at the sill corners.
   if(i>=(name==='second'?2:0)){
    strip('exposed_concrete.7',X+.014,.058,X+step-.014,.162,.326,.362)
    strip('exposed_concrete.2',X-.008,.177,X+.008,1.45,.334,.351)
    strip('exposed_concrete.3',X+.022,1.438,X+step-.022,1.477,.318,.36)
    strip('metal_sheet.2',q-r-.067,1.73,q+r+.067,1.773,.29,.394)
    strip('frame.0',q-r+.022,5.011,q+r-.022,5.057,.104,.26)
    for(const side of [-1,1]){
     const y=q+side*(r-.09)
     strip('rubber.0',y-.014,1.909,y+.014,5.01,.063,.103)
     strip('exposed_concrete.3',q+side*(r+.058)-.037,1.754,q+side*(r+.058)+.037,5.033,.19,.338)
     const x=q+side*(r+.031)
     const len=.12+.17*((i*3+side+5)%4)/3
     panel('exposed_concrete.1',[[x-.019,1.752],[x-.005,1.752-len],[x+.022,1.718],[x+.025,1.752]],.296,.324)
    }
    // Fine glazing beads recessed behind the painted steel primary frames.
    for(let j=0;j<6;j++){
     const x=q-r+(j+.5)*r/3
     strip('rubber.0',x-r*.155,1.924,x-r*.146,5.021,.065,.109)
     strip('rubber.0',x+r*.146,1.924,x+r*.155,5.021,.065,.109)
    }
   }
   for(const z of [5.273,9.91])strip('exposed_concrete.1',X+.04,z,X+step-.04,z+.018,.281,.304)
  }
  crown(q,14.57-r+.007,r-.011,step*.373,14.77)
 }
}
function westShutter(){
 face('west-shutter',.393,-13.43,-Math.PI/2,undefined,.032)
 const i=-1,q=-2.397,r=1.539
 strip(white,q-r-.59,.01,q-r+.022,5.186,-.153,.354)
 strip(white,q+r-.021,.013,-.204,5.178,-.156,.353)
 strip(white,q-r-.533,5.021,-.197,5.941,-.157,.348)
 strip('exposed_concrete.6',q-r-.52,.061,q-r+.019,1.27,.344,.371)
 strip('exposed_concrete.6',q+r-.017,.064,-.209,1.274,.346,.378)
 industrialBay(i,q,r)
}
function industrialBay(i,q,r){
   // Recess both bays from the pier line. Separate the moving leaves from
   // stationary steel channels, weather stripping and the head casing.
   const green='metal_sheet.19',iron='frame.0',nickel='metal_sheet.20'
   strip(iron,q-r-.004,.026,q+r+.004,5.05,-.12,.041)
   strip(dark,q-r-.095,.023,q+r+.095,.117,-.09,.352)
   for(let j=0;j<6;j++)strip(nickel,q-r+.067,.107,q+r-.067,.126,.189+j*.027,.201+j*.027)
   for(const side of [-1,1]){
    let u=q+side*(r-.031)
    strip(green,u-.067,.038,u+.067,5.079,-.102,.229)
    strip(iron,u-.037,.089,u+.037,4.989,.221,.243)
    strip(green,u-.021,.097,u+.021,4.976,.239,.253)
    for(let j=0;j<6;j++){
     const h=.267+j*.87
     panel(nickel,circle(u,h,.016,8),.248,.262)
     strip(black,u-.008,h-.002,u+.008,h+.002,.257,.266)
    }
   }
   strip(green,q-r+.055,3.704,q+r-.055,5.024,.024,.121)
   for(let j=0;j<6;j++){
    const x=q-r+(j+.5)*r/3
    strip(iron,x-r*.15,3.915,x+r*.15,4.937,.109,.143)
    strip(j%3===0?'glass.5':'glass.0',x-r*.142,3.946,x+r*.142,4.904,.132,.154)
    strip(green,x-r*.154,4.393,x+r*.154,4.425,.128,.186)
    strip(green,x-r*.167,3.921,x-r*.143,4.955,.11,.199)
   }
   if(i<=0){
    strip(iron,q-r+.12,3.927,q+r-.12,4.626,.171,.225)
    for(let j=0;j<5;j++){
     const z=3.963+j*.128
     colour(dark)
     loft([q-r+.13,q+r-.13].map(x=>[[.196,z+.068],[.279,z],[.29,z+.031],[.209,z+.106]].map(([d,h])=>active.p(x,h,d)).reverse()))
    }
    for(const side of [-1,1]){
     const x=q+side*r/3
     strip(green,x-.059,3.913,x+.059,4.96,.165,.313)
    }
    strip(green,q-r+.051,4.536,q+r-.051,4.628,.125,.331)
    strip(nickel,q-.21,3.643,q+.21,3.814,.417,.514)
    strip(cream,q-.167,3.665,q+.167,3.793,.503,.566)
    strip('metal_sheet.2',q-r+.041,.103,q+r-.041,3.657,.017,.089)
    for(let j=0;j<43;j++){
     const h=.187+j*.08
     colour(j%7===0?'exposed_concrete.1':nickel)
     loft([q-r+.08,q+r-.08].map(x=>[[.077,h],[.108,h+.009],[.126,h+.055],[.12,h+.073],[.076,h+.076]].map(([d,z])=>active.p(x,z,d)).reverse()))
    }
    strip(dark,q-r+.09,.119,q+r-.09,.211,.078,.151)
    strip(nickel,q-r+.11,.155,q+r-.11,.183,.146,.167)
    strip(green,q-r-.119,3.55,q+r+.119,3.91,.072,.446)
    strip('metal_sheet.3',q-r-.142,3.555,q+r+.142,3.608,.13,.467)
    strip('metal_sheet.20',q-r-.154,3.89,q+r+.154,3.934,.1,.475)
    for(let side of [-1,1]){
     let x=q+side*.852
     strip(dark,x-.075,.243,x+.075,.452,.091,.142)
     panel(nickel,circle(x,.347,.045,16),.131,.153)
     strip(black,x-.008,.317,x+.008,.363,.146,.157)
    }
   }else{
    strip(green,q-r+.065,3.624,q+r-.065,3.93,.046,.253)
    strip(dark,q-r+.067,3.636,q+r-.067,3.684,.144,.276)
    for(let k=0;k<3;k++){
     const x=q+(k-1)*r*.642
     if(k!==1){
      strip(green,x-.534,.129,x+.534,3.657,.023,.135)
      strip('exposed_concrete.6',x-.529,.128,x+.529,1.417,.117,.181)
      strip('glass.0',x-.425,1.485,x+.425,2.418,.12,.157)
      strip(steel,x-.015,1.454,x+.015,2.449,.144,.184)
      strip(steel,x-.449,1.922,x+.449,1.954,.143,.178)
      strip(grey,x-.489,1.389,x+.489,1.479,.118,.249)
      strip('glass.2',x-.435,2.86,x+.435,3.648,.121,.15)
      strip('metal_sheet.21',x-.018,2.832,x+.018,3.661,.136,.189)
      strip(green,x-.47,3.204,x+.47,3.242,.134,.172)
      continue
     }
     strip(green,x-.532,.124,x+.532,3.652,.021,.112)
     strip(iron,x-.476,1.135,x+.476,3.534,.091,.125)
     strip('metal_sheet.3',x-.454,.244,x+.454,1.023,.099,.123)
     strip(green,x-.42,.279,x+.42,.992,.121,.143)
     strip('metal_sheet.2',x-.519,.128,x+.519,.234,.104,.168)
     for(const side of [-1,1]){
      const a=x+side*.245
      strip(k===1?'glass.2':'glass.0',a-.209,1.177,a+.209,3.485,.114,.133)
      strip(green,x+side*.491-.023,.239,x+side*.491+.023,3.57,.107,.178)
      strip('rubber.0',x+side*.458-.01,1.169,x+side*.458+.01,3.521,.118,.148)
     }
     for(let j=0;j<=3;j++){
      const h=1.15+j*.786
      strip(green,x-.472,h-.025,x+.472,h+.025,.103,.167)
      strip('rubber.0',x-.446,h-.031,x+.446,h-.019,.125,.153)
     }
     strip(green,x-.028,1.13,x+.028,3.561,.115,.173)
     // Articulated hinge barrels and a stand-off brass pull with escutcheons.
     for(const z of [.412,1.75,3.33]){
      strip(iron,x-.536,z-.077,x-.473,z+.077,.143,.197)
      colour('metal_sheet.2')
      rail(active.p(x-.523,z-.093,.196),active.p(x-.523,z+.093,.196),.021,10)
     }
     const a=x+.369
     strip(bronze,a-.043,.941,a+.043,1.619,.112,.177)
     for(const z of [1.027,1.537]){
      panel(gold,circle(a,z,.04,16),.172,.19)
      colour(gold)
      rail(active.p(a,z,.182),active.p(a,z,.276),.019,12)
     }
     colour(gold)
     rail(active.p(a,.984,.27),active.p(a,1.58,.27),.024,16)
     panel(nickel,circle(a,.876,.035,16),.126,.163)
     strip(black,a-.003,.855,a+.003,.899,.15,.166)
    }
    const p=q+r+.27
    strip(iron,p-.098,1.263,p+.098,1.614,.303,.373)
    strip('metal_sheet.2',p-.083,1.284,p+.083,1.596,.367,.384)
    strip(black,p-.066,1.51,p+.066,1.573,.376,.393)
    for(let j=0;j<12;j++)panel(nickel,circle(p+(j%3-1)*.044,1.473-Math.floor(j/3)*.048,.014,8),.378,.398)
   }

}
westShutter()
factory('bryant',.45,-68.195,0,75.54,16)
factory('second',.446,-13.43,-Math.PI/2,54.62,11)
factory('return',75.927,-68.153,Math.PI/2,44.49,9,guess)
// Four dials. Relief minute pips, concentric trims, hexagonal lattice,
// tapered hands and stepped pivots. Static hands follow the September view.
function dial(z){
 const disc=(sw,r,b,B,n=64)=>panel(sw,circle(0,z,r,n),b,B)
 const rod=(sw,x,y,X,Y,b,D,r)=>{colour(sw);rail(active.p(x,y,b),active.p(X,Y,D),r,6)}
 // Horizontal courses of the dark clock case keep the round silhouette at distance.
 for(let j=-4;j<=4;j++){
  const r=Math.sqrt(1.648**2-(j*.366)**2)
  panel('metal_sheet.22',rect(-r,z+j*.366-.183,r,z+j*.366+.183),-.061,.218,true)
 }
 disc(white,1.91,.236,.36)
 disc(steel,1.839,.337,.395)
 disc(black,1.65,.358,.412)
 disc(steel,.975,.401,.427)
 disc(dark,.924,.416,.443)
 for(let i=0;i<60;i++){
  const a=i*tau/60,q=1.74
  panel(black,circle(q*Math.cos(a),z+q*Math.sin(a),i%5===0?.064:.048,8),.384,.408)
 }
 for(let i=0;i<6;i++){
  const a=tau*i/6,b=a+tau/6,c=a+tau/12
  const u=.52*Math.cos(a),w=.52*Math.sin(a)
  rod(steel,u,z+w,.52*Math.cos(b),z+.52*Math.sin(b),.45,.452,.032)
  if(i%2===0)rod(steel,0,z,u,z+w,.452,.457,.029)
  rod(steel,u,z+w,.955*Math.cos(c),z+.955*Math.sin(c),.455,.459,.031)
 }
 for(let i=0;i<2;i++){
  const a=i?3.2:4.24,l=i?1.57:1.145
  panel(i?black:gold,[[-.21,-.074],[l*.82,-.064],[l,0],[l*.82,.064],[-.21,.074]].map(([x,y])=>[x*Math.cos(a)-y*Math.sin(a),z+x*Math.sin(a)+y*Math.cos(a)]),.48+i*.046,.517+i*.046)
 }
 // The cream outer bead catches a thin rim of light above the black dial.
 for(const [sw,r,d,D] of [[grey,1.879,.341,.38],[cream,1.668,.391,.428],['metal_sheet.5',1.01,.402,.437]]){
  for(let i=0;i<4;i++){
   const band=radius=>seq(21,k=>{
    const a=i*tau/4+.004+k*(tau/4-.008)/20
    return [radius*Math.cos(a),z+radius*Math.sin(a)]
   })
   panel(sw,[...band(r),...band(r-.028).reverse()],d,D)
  }
 }
 for(let j=0;j<12;j++){
  const a=tau*j/12
  panel('metal_sheet.21',circle(1.74*Math.cos(a),z+1.74*Math.sin(a),.019,10),.405,.422)
 }
 disc(gold,.142,.415,.592,24)
 disc(black,.081,.575,.61,16)
}
for(let i=0;i<4;i++){
 const a=i*Math.PI/2,f=i%2===0,w=f?3.315:3.07,r=f?3.07:2.81,depth=f?3.07:3.315
 face('dial-'+i,cx+depth*Math.sin(a),cy-depth*Math.cos(a),a,undefined,.003*i)
 // Narrow raised pilasters carry the clock face up from the lower bays.
 strip(white,-w-.23,25.74,-1.57,43.405,-.159,.251)
 strip(white,1.57,25.74,w+.23,43.405,-.159,.251)
 strip(white,-w-.18,35.532,w+.18,43.424,-.121,.258)
 strip(white,-1.73,25.75,1.73,27.61,-.09,.232)
 strip(white,-1.71,30.748,1.71,32.108,-.101,.234)
 sash(0,27.58,30.78,1.606,false,6,4)
 sash(0,32.09,35.663,1.604,true,6,5)
 crown(0,34.061,1.59,1.713,35.755)
 dial(39.42)
 const step=(r*2-.21)/7
 for(let j=0;j<7;j++){
  const x=(j-3)*step
  crown(x,45.33,.278,step*.498,46.341,cream)
  strip(cream,x-step*.5-.023,43.35,x-.269,45.6,-.3,.16)
 }
 strip(cream,3.5*step-.026,43.36,r+.04,45.625,-.255,.181)
 strip(cream,-3.5*step-.024,43.36,-r-.031+0.24,45.601,-.26,.181)
 strip(cream,-r-.143,45.86,r+.143,46.34,-.396,.189)
 for(const s of [-1,1]){
  colour(dark);rail(active.p(s*2.05,43.49,.294),active.p(s*2.05,45.97,1.24),.032,6)
  strip(dark,s*2.05-.11,45.88,s*2.05+.11,46.11,1.118,1.312)
  strip(steel,s*2.05-.09,46.095,s*2.05+.09,46.129,1.131,1.301)
 }
}
part('coving',cream,undefined,'bounds')
loft([sq(3.31,46.256),sq(3.78,46.609)])
part('roof-lip',bronze,undefined,'bounds')
loft([sq(3.8,46.58),sq(3.8,46.745)])
part('standing-seams',tan)
for(let i=0;i<4;i++)for(let k=-3;k<=3;k++){
 let a=tau*i/4
 const pt=(r,h)=>[cx+r*(Math.sin(a)+k/3.55*Math.cos(a)),cy+r*(-Math.cos(a)+k/3.55*Math.sin(a)),h]
 rail(pt(3.697,46.735),pt(.293,57.124),.045,6)
}
for(let i=0;i<4;i++)rail(sq(3.69,46.703)[i],sq(.125,57.57)[i],.073,6)
part('mast',bronze,undefined,'bounds')
rail([cx,cy,57.01],[cx,cy,61.213],.066,10)
part('mast-turnings',bronze)
for(const [z,r] of [[57.56,.332],[57.94,.189],[58.34,.23],[59.18,.353],[60.26,.127],[60.75,.163]]){
 loft(seq(9,i=>{const a=(i-4)*.369;return circle(cx,cy,r*Math.cos(a),16).map(p=>[...p,z+r*Math.sin(a)])}))
}
// The industrial window cadence carries to the stepped freeway-facing volumes.
function bank(id,x,y,a,n,pitch,rows,ev,dz=0){
 face(id,x,y,a,ev,dz)
 for(let i=0;i<n;i++)for(const b of rows){
  const q=pitch*(i+.5)
  sash(q,b,b+2.43,pitch*.319,false,4,2,'frame.0',(i+Math.floor(b))%4?'glass.0':'glass.5')
  strip(white,q-pitch*.377,b-.165,q+pitch*.377,b+2.65,-.205,.025)
 }
}
bank('freeway',24.48,-.49,Math.PI,5,4.76,[1.76,6.23,10.86,15.39,19.89],undefined,.021)
bank('annex-north',37.24,-.56,Math.PI,3,4.13,[1.77,6.24,10.87,15.43,19.94],guess,.042)
bank('rear',75.5,-.44,Math.PI,8,4.72,[1.72,6.19,10.82,15.34,19.86,24.43],guess,.066)
bank('rear-east',75.71,-23.52,Math.PI/2,5,4.6,[1.73,6.21,10.8,15.33,19.84,24.41],guess,.046)
bank('rear-south',37.58,-23.58,0,8,4.74,[17.54,22.31],guess,.022)
bank('rear-west',37.42,-.92,-Math.PI/2,5,4.43,[24.55],guess,.051)
bank('terrace',8.07,-13.62,0,4,4,[17.38,21.95],undefined,.019)
bank('second-block',.404,-.59,-Math.PI/2,3,4.29,[6.22,10.84,15.38,19.84],undefined,.018)
bank('tower-base',.43,-4,-Math.PI/2,1,5.58,[1.69],undefined,.032)
face('entry',.389,-.38,-Math.PI/2)
for(const x of [2.11]){
 strip(dark,x-1.58,.022,x+1.58,4.49,-.131,.228)
 strip(cream,x-1.75,4.44,x+1.75,4.79,-.174,.54)
 for(const s of [-1,1]){
  strip(glass,x+s*.67-.616,.21,x+s*.67+.616,3.083,.202,.253)
  strip(steel,x+s*.142-.033,1.155,x+s*.142+.033,1.94,.242,.332)
 }
 strip(glass,x-1.284,3.204,x+1.284,4.234,.186,.257)
}
face('loft',.4,-3.41,-Math.PI/2)
strip(white,-.06,22.54,6.49,27.72,-.2,.297)
sash(3.19,23.46,26.87,1.467,true)
face('upper',7.12,-13.62,0)
strip(white,-6.95,22.82,-.322,27.759,-.219,.233)
sash(-3.68,23.36,26.918,1.478,true)
// parapets, cap flashings, metal penthouse and vents
part('roofing',roof,'guess: membrane over flat roofs')
for(let [i,p] of raw.volumes.slice(0,11).entries()){
 let [[x,y],[X],[,Y],,[,,z]]=p.vertices
 box(x+.08,y+.075,z-.046,X-.073,Y-.067,z+.037)
}
part('parapets',cream)
box(.47,-68.18,15.69,75.9,-67.82,16.351)
box(.482,-67.998,15.657,.813,-13.487,16.367)
box(75.6,-67.962,15.61,75.96,-23.41,16.356)
box(.451,-.8,26.213,24.68,-.42,26.91)
box(37.39,-.77,29.175,75.75,-.37,29.93)
box(75.34,-23.57,29.137,75.79,-.55,29.893)
box(37.42,-23.62,29.19,75.6,-23.24,29.943)
body('stairhead',66.43,-14.3,29.137,70.94,-7,37.384,'painted_smooth.18')
part('stairhead-cap',grey)
box(66.181,-14.51,37.32,71.14,-6.83,37.623)
part('roofbox',grey,guess)
for(let i=0;i<5;i++)box(42+i*4.08,-16.95,29.15,45.32+i*4.08,-14.3,30.43)
part('fans',dark,guess)
for(let i=0;i<5;i++)for(let j=0;j<2;j++)slab(circle(42.87+i*4.08+j*1.57,-15.61,.677,16),30.32,30.55)
part('loft-roof','metal_sheet.10',guess)
loft([rect(8.4,-12.83,23.86,-1.42).map(p=>[...p,26.281]),rect(10.5,-7.14,21.63,-6.94).map(p=>[...p,28.75])])
part('tower-apron',cream)
box(.27,-10.38,22.48,7.456,-3.09,26.773)
part('tower-apron-coping',grey)
box(.242,-10.453,26.692,7.491,-3.013,26.852)
part('rear-vents',dark,guess)
for(let i=0;i<5;i++)box(65.956,-12.16+i*.779,31.237,66.71,-11.57+i*.779,32.685)
parsedBuild()

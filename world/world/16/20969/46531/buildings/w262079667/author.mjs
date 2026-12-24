// One-off offline modelling tool. WorldKit reads only building.json.
import {execFileSync} from 'node:child_process'
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const [kit, pbf, mode] = process.argv.slice(2)
assert(kit && pbf && ['plan','check','write'].includes(mode),
       'usage: node author.mjs WORLDKIT MAP.osm.pbf plan|check|write')
const lib = name => import(pathToFileURL(resolve(kit, 'pipeline/lib', name+'.mjs')))
const {createProjection} = await lib('projection')
const {fitRecord} = await lib('look-facade')
const {readBuildingFile, fitCheck, buildingFrame} = await lib('building-file')
const {buildingFileSolids} = await lib('building-draw')
const {default:earcut} = await import(pathToFileURL(resolve(kit, 'node_modules/earcut/src/earcut.js')))
const snapshot='2026-12-22', map_id='w262079667'
const members=[]
const projection=createProjection({lon:-122.4055481,lat:37.8012085})
const opl=execFileSync('osmium',['getid','-r',pbf,map_id,'-f','opl'],{encoding:'utf8'})
const nodes={}
const round=(v,d=6)=>+v.toFixed(d)
let way
for(const line of opl.trim().split('\n')){
  const id=line.split(' ')[0]
  if(id.startsWith('n')){
    const ll=line.match(/ x([^ ]+) y([^ ]+)$/).slice(1).map(Number)
    nodes[id]=projection.toPlan(ll).map(v=>round(v,3))
  }else{
    assert.equal(id,map_id)
    assert.match(line,/,height=6,/)
    const keys=line.split(' N')[1].split(',')
    assert.equal(keys.pop(),keys[0])
    way=keys.map(k=>nodes[k])
  }
}
const NW=way.findIndex(p=>p===nodes.n2677250270)
assert.equal(NW,2)
const {ring,outline}=fitRecord([...way.slice(NW),...way.slice(0,NW)])
assert.equal(ring.length,23)
const frame={origin:'e2.start',u_along:['e2','e4','e6']}
const now={map_id,snapshot,outline:way,members,stands_on:'ground'}
const {footprint}=buildingFrame(
  {key:{map_id},frame:{origin:2,u_along:[2,4,6]}},
  {fits:true,outline:ring})
if(mode==='plan'){console.log(footprint);process.exit(0)}
const {loadTerrainRaster}=await lib('terrain-raster')
const place=resolve(pbf,'../..')
const source=JSON.parse(readFileSync(resolve(place,'sources.json')))
assert.equal(source.osm.replication_timestamp.slice(0,10),snapshot)
const cfg=JSON.parse(readFileSync(resolve(place,'place.json')))
assert.deepEqual(cfg.origin,projection.origin)
assert.equal(cfg.terrain_survey,'CA_SanFrancisco_B23')
assert.equal(cfg.terrain_grid_m,1)
const raster=loadTerrainRaster(resolve(place,cfg.terrain))
const heightsAtEdges=[]
for(const [i,[x,y]] of ring.entries()){
  const [x1,y1]=ring[(i+1)%ring.length]
  for(let t=0;t<1;t+=1/100){
    const [a,b]=[x+(x1-x)*t,y+(y1-y)*t].map(Math.floor)
    for(const e of [a,a+1])for(const n of [b,b+1]){
      const z=raster.sampleLonLat(...projection.toLonLat([e,n]))
      assert(Number.isFinite(z),'missing survey along e'+i)
      heightsAtEdges.push(z)
    }
  }
}
const base=Math.floor(Math.min(...heightsAtEdges)*100)/100
const volumes=[]
const raw={format:'worldkit/building',version:1,key:{map_id,snapshot},
 written:{model:'Codex GPT-6',date:'2026-12-23',description:'description.md, w262079667, 2026-12-22 map'},
 fit:{outline:{...outline,ev:'measured: OSM w262079667 from the place projection'},members,
  stands_on:'ground',base:{elevation_m:base,ev:'measured: CA_SanFrancisco_B23 NAVD88 minimum of 1 m terrain grid vertices bordering the mapped outline, rounded down to centimetres'}},
 frame,volumes}
const made_by='author.mjs sha256:'+createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex')
const siding='wood_siding.8', grey='exposed_concrete.7', cap='wood_siding.9', roof='roof_shingle.3', metal='frame.0', frameGrey='wood_siding.9', glass='glass.0', pane='glass.5', trim='frame.1'
const Pi=Math.PI, deg=Pi/180
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const point=([x,y],z)=>[round(x),round(y),round(z-base)]
const circle=(count,r,x=0,y=0)=>seq(count,i=>[x+r*Math.cos(2*Pi*i/count),y+r*Math.sin(2*Pi*i/count)])
const box=(l,r,f,b)=>[[l,f],[r,f],[r,b],[l,b]]
function solid(id,swatch,ev,far='none'){
  const vertices=[],triangles=[]
  const out={id,kind:'solid',made_by,swatch,ev,far,vertices,triangles}
  volumes.push(out)
  const add=p=>vertices.push(p)-1
  const tri=(a,b,c)=>triangles.push([a,b,c])
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)}
  function paint(id,swatch,fn){
    const start=triangles.length; fn()
    ;(out.parts??=[]).push({id,swatch,ranges:[[start,triangles.length-start]]})
  }
  function loft(rows,bands=[]){
    const layers=rows.map(([xy,z])=>xy.map(p=>add(point(p,z))))
    const n=layers[0].length
    for(let i=1;i<layers.length;i++){
      const prev=layers[i-1],next=layers[i]
      const join=()=>{for(let j=0;j<n;j++)quad(prev[j],prev[(j+1)%n],next[(j+1)%n],next[j])}
      if(bands[i-1])paint('lift-'+i,bands[i-1],join)
      else join()
    }
    for(const i of [0,rows.length-1]){
      const index=earcut(rows[i][0].flat())
      const layer=layers[i]
      for(let k=0;k<index.length;k+=3){
        const t=index.slice(k,k+3).map(v=>layer[v])
        tri(...(i===0?t.reverse():t))
      }
    }
  }
  const post=(xy,z0,z1)=>loft([[xy,z0],[xy,z1]])
  // Panel in a vertical plane, along positive local x, extruded toward +y.
  function relief(profile,back,front,at=(x,y)=>[x,y]){
    const rows=[back,front].map(y=>profile.map(([x,z])=>add(point(at(x,y),z))))
    const index=earcut(profile.flat())
    for(let k=0;k<index.length;k+=3){
      const t=index.slice(k,k+3)
      tri(...t.map(j=>rows[0][j]));tri(...t.reverse().map(j=>rows[1][j]))
    }
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length
      quad(rows[0][j],rows[0][i],rows[1][i],rows[1][j])
    }
  }

  function beam(from,to,r,n=6){
    const axis=to.map((v,i)=>v-from[i])
    const norm=v=>v.map(s=>s/Math.hypot(...v))
    const cross=(p,q)=>p.map((v,i)=>p[(i+1)%3]*q[(i+2)%3]-p[(i+2)%3]*q[(i+1)%3])
    const u=norm(cross(axis,Math.abs(axis[0])+Math.abs(axis[1])<.001?[0,1,0]:[0,0,1]))
    const v=norm(cross(axis,u))
    const [f,b]=[from,to].map(p=>seq(n,i=>add(p.map((c,j)=>round(c+(u[j]*Math.cos(i*2*Pi/n)+v[j]*Math.sin(i*2*Pi/n))*r-(j===2?base:0))))))
    for(let i=0;i<n;i++)quad(f[i],f[(i+1)%n],b[(i+1)%n],b[i])
    for(let i=1;i<n-1;i++){tri(f[0],f[i+1],f[i]);tri(b[0],b[i],b[i+1])}
  }
  function bend(path,r,normal,closed=false){
    const n=6
    if(closed)path=path.slice(0,-1)
    const rows=path.map((p,i)=>{
      const f=path[closed?(i+1)%path.length:Math.min(path.length-1,i+1)]
      const b=path[closed?(i+path.length-1)%path.length:Math.max(0,i-1)]
      const axis=f.map((s,k)=>s-b[k])
      const vector=axis.map((s,j)=>(axis[(j+1)%3]*normal[(j+2)%3]-axis[(j+2)%3]*normal[(j+1)%3])/Math.hypot(...axis))
      return seq(n,j=>add(p.map((c,k)=>round(c+(normal[k]*Math.cos(j*2*Pi/n)+vector[k]*Math.sin(j*2*Pi/n))*r-(k===2?base:0)))))
    })
    for(let k=0;k<(closed?rows.length:rows.length-1);k++){
      const f=rows[k],b=rows[(k+1)%rows.length]
      for(let i=0;i<n;i++)quad(f[i],f[(i+1)%n],b[(i+1)%n],b[i])
    }
    if(!closed){
      const f=rows[0],b=rows.at(-1)
      for(let i=1;i<n-1;i++){tri(f[0],f[i+1],f[i]);tri(b[0],b[i],b[i+1])}
    }
  }
  return {post,loft,relief,beam,bend,paint,out}
}
const survey='inferred: B23 2023 survey, 1 m roof sections and OSM w262079667. Connections estimated from aerial view'
const front='inferred: October 2022 s1, s2 and December 2024 Montgomery view, within measured wall bays'
const stairs='inferred: s1 and Montgomery view, lidar stair returns around 50.3–54.0 NAVD88, foot adjusted to D graded ground'
const tower='inferred: east turret e12–16, B23 roof 60.7 m, bracket and coping spacing from Montgomery view'
const entrance='inferred: e6–e8 and B23 entry canopy 53.4 m, s1 trim and Montgomery finish'
const make=(id,swatch,ev=front,far='none')=>solid(id,swatch,ev,far)
const block=(id,colour,plan,lo,hi,ev=survey,far='plan')=>make(id,colour,ev,far).post(plan,lo,hi)
const slab=(id,c,l,r,f,b,lo,hi,ev=front,far='none')=>block(id,c,box(l,r,f,b),lo,hi,ev,far)
const wall=(id,c,l,r,f,b,lo,hi)=>slab(id,c,l,r,f,b,lo,hi,survey,'plan')
const main=[...footprint.slice(0,3),[9.85,0],[9.85,-.80],[12.05,-.80],[12.05,-1.32],[18.08,-1.32],[18.08,1.81],[19.22,1.81],[19.22,5.67],[17.05,8.68],...footprint.slice(18)]
block('foundation',grey,main,base,53.98)
const house=[...footprint.slice(0,3),[8.81,.03],[8.81,.47],[18.39,.47],[18.39,1.66],[19.22,1.66],[19.22,5.67],[17.05,8.68],...footprint.slice(18)]
block('shingled-hall',siding,house,53.98,57.56)
block('hall-roof','roof_membrane.2',house,57.56,57.85)
wall('side-annex',siding,16.91,19.29,1.54,5.73,53.34,57.58)
slab('square-bay',siding,19.2,20.29,2.18,5.2,53.76,57.52)
slab('square-bay-cap',frameGrey,19.15,20.41,2.04,5.34,57.49,57.64)

wall('west-storey',siding,3.34,9.62,.58,8.27,57.85,60.47)
block('rear-connector',siding,[[7.63,8.27],[9.62,8.27],[9.62,10.05],[13.64,10.05],[13.64,11.75],[7.63,11.75]],57.85,60.49)
wall('rear-pavilion',siding,1.22,7.92,14.91,19.12,57.85,60.42)
wall('stair-housing',siding,4.12,6.94,11.34,13.86,57.85,60.66)
slab('stair-housing-cap',roof,3.97,7.08,11.19,14.01,60.65,61.05,survey,'plan')
make('rear-roof','roof_membrane.0',survey,'plan').relief([[1.02,60.42],[8.11,60.42],[8.11,60.64],[1.02,61.26]],14.81,19.29)
slab('connector-roof','roof_membrane.1',7.54,13.77,8.32,11.86,60.49,60.62,survey,'plan')
// Cross hips meet the principal gable. The small ridge flats avoid coincident tips.
make('west-hip',roof,survey,'plan').loft([[box(3.05,11.1,.21,8.57),60.47],[box(3.05,11.1,.21,8.57),60.59],[box(7.14,11.1,4.32,4.48),61.94]])
make('gable-wall',siding,front,'plan').relief([[9.62,57.85],[15.96,57.85],[15.96,60.47],[12.79,61.74],[9.62,60.47]],.23,10.05)
const roofSection=[[9.19,60.29],[12.79,61.71],[16.39,60.29],[16.39,60.51],[12.79,61.93],[9.19,60.51]]
make('projecting-gable',roof,survey,'plan').relief(roofSection,-.39,10.37)
make('gable-rake',frameGrey).relief(roofSection,-.47,-.39)
for(const [i,x] of [9.87,12.79,15.71].entries()){
 const z=i===1?61.64:60.54
 slab('rafter-'+i,frameGrey,x-.075,x+.075,-.44,.31,z-.17,z+.06)
}
// Octagonal tower aligns with the east projection on the map.
const turret=r=>seq(8,i=>[18.60+r*Math.cos((i+.5)*Pi/4),7.77+r*Math.sin((i+.5)*Pi/4)])
block('tower-foot',grey,turret(1.95),base+.05,53.94,tower)
block('tower',siding,turret(1.95),53.94,60.16,tower)
make('corbelled-head',siding,tower,'plan').loft([[turret(1.95),60.16],[turret(2.22),60.44],[turret(2.22),60.71]])
block('tower-edge',frameGrey,turret(2.25),60.71,60.82,tower)
const corbels=make('turret-brackets',cap,tower)
const battlements=make('tower-merlons',siding,tower)
const covers=make('tower-caps',frameGrey,tower)
for(let i=0;i<8;i++){
 const a=i*Pi/4
 const local=(x,y)=>[18.60+y*Math.cos(a)-x*Math.sin(a),7.77+y*Math.sin(a)+x*Math.cos(a)]
 const facet=(w,y0,y1,x=0)=>[[x-w,y0],[x-w,y1],[x+w,y1],[x+w,y0]].map(p=>local(...p))
 for(const x of [-.56,0,.56])corbels.loft([[facet(.105,1.74,1.84,x),59.66],[facet(.16,1.74,2.05,x),60.39]])
 battlements.post(facet(.33,1.72,2.03),60.82,61.31)
 covers.post(facet(.37,1.68,2.07),61.31,61.40)
}

// Sashes, clipped stair lights and paired mouldings, each in the local wall plane.
const windows=[]
const south=(x,y)=>[x,y]
const east=(x,y)=>[-y,x]
function opening(id,at,x,f,z,w,h,n,shape='rect'){
 const l=x-w/2,r=x+w/2
 windows.push({at,f,l,r,b:z,t:z+h})
 const profile=(inset)=>{
   const a=l+inset,b=r-inset,top=z+h-inset,lo=z+inset
   if(shape==='clipped')return [[a,lo],[b,lo],[b,top-.13],[b-.13,top],[a+.13,top],[a,top-.13]]
   if(shape==='arched')return [[a,lo],[b,lo],...seq(15,i=>[x+(w/2-inset)*Math.cos(Pi*i/14),top-w/2+(w/2-inset)*Math.sin(Pi*i/14)])]
   return box(a,b,lo,top)
 }
 make(id+'-surround',frameGrey).relief(profile(0),f-.085,f+.04,at)
 const lit=id.startsWith('east-')||['gable-triplet','oriel','front-return'].includes(id)
 make(id+'-glass',lit?pane:glass).relief(profile(.062),f-.099,f-.08,at)
 const moulding=make(id+'-trim',cap)
 if(shape==='rect'){
   // Standing jambs and an overhung lintel leave the glazing back in shadow.
   for(const u of [l+.022,r-.022])moulding.relief(box(u-.044,u+.044,z+.026,z+h-.022),f-.181,f-.073,at)
   moulding.relief(box(l-.048,r+.048,z+h-.045,z+h+.056),f-.193,f+.015,at)
 }
 if(id==='oriel'){
   const arc=r=>seq(17,j=>[x+r*Math.cos(j*Pi/16),z+h-w/2+r*Math.sin(j*Pi/16)])
   moulding.relief([...arc(.707),...arc(.602).reverse()],f-.171,f-.058,at)
   for(const u of [l+.02,r-.02])moulding.relief(box(u-.055,u+.055,z+.028,z+h-w/2+.011),f-.165,f-.063,at)
 }
 moulding.relief(box(l-.045,r+.045,z-.057,z+.025),f-.157,f+.022,at)
 for(let i=1;i<n;i++){
   const u=l+w*i/n
   const a=id==='terrace-glazing'?.081:.039
   moulding.relief(box(u-a,u+a,z+.04,z+h-.04),f-.17,f-.098,at)
 }
}
opening('gable-triplet',south,13.19,.23,59.36,2.62,.82,3)
opening('terrace-glazing',south,14.85,.47,54.62,4.91,1.95,3)
opening('stair-door',south,10.96,.47,54.01,1.63,2.57,2)
for(let j=0;j<4;j++)opening('stair-light-'+j,south,6.66+j*.763,.58,57.99+j*.409,.61,.67+j*.103,1,'clipped')
for(let j=0;j<3;j++)opening('east-upper-'+j,east,1.11+j*1.93,-15.96,58.04,1.3,1.94,2)
opening('east-window',east,3.67,-20.29,54.49,2.74,2.35,2)
opening('east-arch',east,1.09,-18.39,54.73,.97,2.03,1,'arched')
opening('east-return',south,19.71,2.18,54.51,.85,2.28,1)
opening('front-return',south,17.96,.47,54.59,.69,2.12,1)
// Vertical bay and arched surround above the stair.
slab('oriel-box',siding,9.98,11.58,-.62,.267,57.76,60.56)
opening('oriel',south,10.78,-.62,58.48,1.36,1.97,1,'arched')
slab('oriel-apron',cap,10.04,11.52,-.686,-.601,57.89,58.39)
slab('oriel-field','wood_siding.4',10.16,11.40,-.718,-.67,57.986,58.292)
for(const [i,z] of [57.83,58.41,60.53].entries()){
  slab('oriel-band-'+i,frameGrey,9.925,11.635,-.788,.21,z-.05,z+.06)
}
for(const x of [10.07,11.49])slab('oriel-column-'+Math.round(x),cap,x-.077,x+.077,-.755,-.578,58.455,60.49)
slab('louvre-shadow',metal,11.91,13.67,.177,.27,60.61,61.1)
const louvres=make('louvre-blades','wood_siding.8')
for(let i=0;i<5;i++)louvres.post(box(11.88,13.70,.135,.191),60.611+.107*i,60.658+.107*i)
for(let i=0;i<4;i++)slab('louvre-upright-'+i,cap,11.895+.58*i,11.945+.58*i,.11,.178,60.60,61.13)
slab('lower-eave',frameGrey,9.69,18.68,.12,.76,57.34,57.50)
slab('lower-fascia',cap,9.67,18.76,.04,.74,57.50,57.69)
slab('east-fascia',cap,18.12,18.66,.19,1.71,57.46,57.62)
// Parapets are shingle faced. Broad crenels interrupt the narrow cap lines.
function parapet(id,at,l,r,d,z,body,count){
 const sill=make(id+'-wall',siding)
 const cornice=make(id+'-cornice',frameGrey)
 const posts=make(id+'-battlements',siding)
 const caps=make(id+'-copings',cap)
 sill.relief(box(l,r,z,z+body),d,d+.225,at)
 cornice.relief(box(l-.032,r+.032,z+body,z+body+.059),d-.04,d+.26,at)
 const pitch=(r-l-.32)/(count-1)
 for(let j=0;j<count;j++){
   const x=l+.16+pitch*j
   posts.relief(box(x-.143,x+.143,z+body+.059,z+body+.35),d+.013,d+.212,at)
   caps.relief(box(x-.166,x+.166,z+body+.35,z+body+.396),d-.01,d+.24,at)
 }
}
parapet('street',south,12.05,18.08,-1.34,53.98,.947,9)
parapet('street-return',east,-1.04,.46,-18.08,53.98,.947,3)
parapet('upper',south,16.01,18.32,.29,57.85,.405,5)
parapet('upper-return',east,.59,5.76,-18.32,57.85,.405,8)
function rail(id,p,q,count,h,ev=front){
 const members=make(id,metal,ev)
 const interp=(t,d)=>p.map((v,i)=>v+t*(q[i]-v)+(i===2?d:0))
 members.beam(interp(0,h),interp(1,h),.036,8)
 for(let k=0;k<=count;k++){
   members.beam(interp(k/count,-.023),interp(k/count,h),k%5===0?.029:.02,6)
 }
}
rail('upper-guard',[16.03,.61,57.84],[17.96,.61,57.84],10,1.16)
rail('east-guard',[17.95,.692,57.84],[17.95,5.98,57.84],27,1.16)
// The canopy projects over the low entry, leaving open space beneath.
slab('carriage-canopy',frameGrey,17.92,21.21,-1.55,2.07,53.10,53.39,entrance,'plan')
for(const [i,[x,y]] of [[18.27,-1.34],[21,-1.34],[21,1.81],[18.27,1.81]].entries()){
 const post=make('canopy-post-'+i,metal,entrance)
 post.loft([[49.98,.114],[50.53,.114],[50.62,.067],[52.82,.067],[52.96,.141],[53.125,.141]].map(([z,r])=>[circle(8,r,x,y),z]))
}
// Montgomery pavement is close to 50.1 m. In D the grade drops towards
// 48.78 at the outboard post. Carry the actual entry pad down to the
// foundation. A short sill slopes out to the graded lip across the threshold.
const paving='exposed_concrete.2'
const doorway='inferred: B23, D graded ground and Montgomery 2024, sloping entry threshold'
make('entry-pad',grey,doorway,'plan').relief(
  [[-2.42,base+.013], [2.018,base+.013], [2.018,50.252],[-1.409,50.252],[-2.42,50.205]],
  -21.20,-18.08,east)
make('entry-finish',paving,doorway).relief(
  [[-2.42,50.205],[-1.409,50.252],[2.018,50.252],[2.018,50.27],[-1.409,50.27],[-2.42,50.223]],
  -21.20,-18.08,east)
slab('gate-paving',paving,16.43,18.08,-2.316,-1.32,base+.055,50.19,doorway)
opening('entry-door',east,.14,-18.08,50.28,1.78,2.50,2,'arched')
slab('canopy-fascia',cap,17.94,21.29,-1.64,-1.545,52.873,53.43,entrance)
slab('canopy-recess',frameGrey,18.118,21.112,-1.669,-1.628,52.996,53.319,entrance)
slab('canopy-cap',frameGrey,17.89,21.33,-1.711,-1.48,53.41,53.5,entrance)
slab('canopy-lip',metal,17.89,21.33,-1.706,-1.482,52.825,52.91,entrance)
const crest=make('canopy-crest',metal,entrance)
for(let i=0;i<16;i++){
 const x=18.014+i*.213
 const arc=seq(9,j=>[x+.097*Math.cos(Pi*j/4),-1.615,53.585+.096*Math.sin(Pi*j/4)])
 crest.bend(arc,.013,[0,1,0],true)
 crest.beam([x,-1.62,53.5],[x,-1.62,53.719],.012)
}
const soffit=make('canopy-beams',cap,entrance)
for(const x of [18.16,19.12,20.08,21.04])soffit.post(box(x-.058,x+.058,-1.49,2.05),52.94,53.1)
// Service door, vent, lamp and plaque on the smooth lower storey.
slab('utility-jamb',frameGrey,16.476,17.296,-1.37,-1.29,50.24,52.58)
slab('utility-door',grey,16.524,17.248,-1.405,-1.359,50.25,52.53)
slab('wall-vent',metal,13.32,14.04,-1.36,-1.311,53.21,53.51)
const grille=make('vent-edges',paving)
for(const z of [53.196,53.486])grille.post(box(13.292,14.068,-1.403,-1.352),z,z+.039)
for(const x of [13.296,14.022])grille.post(box(x,x+.041,-1.399,-1.351),53.227,53.496)
for(let i=0;i<6;i++)grille.post(box(13.35,14.006,-1.382,-1.349),53.246+i*.04,53.26+i*.04)
slab('plaque',cap,17.435,17.972,-1.389,-1.302,51.88,52.39)
make('wall-lamp',trim).loft([[52.39,.187],[52.48,.182],[52.56,.132],[52.60,.045]].map(([z,r])=>[circle(10,r,17.70,-1.405),z]))
// Exterior flight along the foundation. Landings and ribs use the same pitch.
const run=4.75,rise=3.79,count=21,left=11.68,right=left+run
const stairZ=x=>53.98-(x-left)*rise/run
function flight(id,l,r,f,b,z0,z1,foot,n,ev){
 const body=[[l,foot],[r,foot]]
 const lip=make(id+'-nosing',paving,ev)
 for(let j=n-1;j>=0;j--){
   const z=z1-j*(z1-z0)/n
   const u=l+(j+1)*(r-l)/n
   body.push([u,z],[l+j*(r-l)/n,z])
   lip.post(box(u-.091,u+.021,f-.019,b-.012),z-.031,z+.006)
 }
 make(id,grey,ev).relief(body,f,b)
}
flight('street-flight',left,right,-2.25,-1.32,50.19,53.98,49.01,count,stairs)
slab('landing',grey,10.31,left,-2.25,-.80,49.01,53.98,stairs)
// The wall steps back behind the upper two treads, leaving a narrow
// notch beside the door if the landing stops at the flight edge.
slab('landing-return',grey,left,12.05,-1.32,-.80,49.11,53.98,stairs)
rail('stair-balusters',[left,-2.204,53.975],[right,-2.204,50.185],26,.946,stairs)
rail('landing-rail',[10.36,-2.205,53.98],[11.64,-2.205,53.98],8,.948,stairs)
rail('landing-end',[10.355,-2.131,53.98],[10.355,-1.389,53.98],5,.948,stairs)
// Behind the private landing the covered side flight continues west. The
// slatted rail, sloping canopy and high end of this run appear in s2 and
// Montgomery. The separate public stair and planted bank are outside it.
const uphill='inferred: s2 and Montgomery 2024, B23 side landing, canopy and D grade. Exact tread count obscured'
flight('uphill-flight',7.25,10.31,-1.38,-.40,53.98,56,52.78,11,uphill)
slab('uphill-end',grey,7.115,7.25,-1.38,-.4,53.11,56,uphill)
const deckGuard=make('uphill-guard',frameGrey,uphill)
for(const k of [0,1,2,3,4]){
 const x=7.256+k*.749,z=56-(x-7.25)*2.02/3.06
 deckGuard.post(box(x-.035,x+.035,-1.375,-1.298),z-.032,z+.985)
}
for(const h of [.185,.438,.691,.941]){
 deckGuard.relief([[7.14,56+h-.055],[10.327,53.97+h-.055],[10.327,53.97+h+.055],[7.14,56+h+.055]],-1.408,-1.355)
}
// Low roof over the ascending run supported at both ends against the wall.
const shelter=make('uphill-shelter',roof,uphill)
const bar=(x0,x1,z0,z1,thick)=>[[x0,z0-thick],[x1,z1-thick],[x1,z1],[x0,z0]]
// The short uphill return to the ridge keeps the cover over the high
// landing, then turns down the run as in the oblique Montgomery view.
const hood=(x1,x2,h1,h2,peak,t)=>[[x1,h1-t],[7.562,peak-t],[x2,h2-t],[x2,h2],[7.562,peak],[x1,h1]]
shelter.relief(hood(7.128,10.28,58.117,56.61,58.156,.088),-1.427,.157)
const fascia=make('shelter-fascia',frameGrey,uphill)
fascia.relief(hood(7.112,10.31,58.112,56.584,58.152,.128),-1.457,-1.391)
for(const [x,bottom,top] of [[7.195,55.971,58.078],[10.237,53.972,56.563]]){
 fascia.post(box(x-.037,x+.037,-1.337,-1.258),bottom,top)
}
// Diagonal weatherboard below the clipped window row and its high rake.
make('stair-string',frameGrey,front).relief(bar(7.46,9.989,57.116,58.571,.114),.353,.611)
make('light-rake',frameGrey,front).relief(bar(6.217,9.292,58.784,60.542,.051),.477,.624)
const skeleton=make('stair-awning',metal,stairs)
for(const y of [-2.218,-1.37]){
 skeleton.beam([left,y,56.24],[right,y,52.45],.023)
}
skeleton.beam([left,-1.794,56.672],[right,-1.794,52.882],.023)
for(let i=0;i<6;i++){
 const x=left+i*run/5
 const end=stairZ(x)+2.26
 const arch=seq(11,k=>[x,-1.794+.424*Math.cos(Pi*k/10),end+.432*Math.sin(Pi*k/10)])
 skeleton.bend(arch,.017,[1,0,0])
 if(i%2===0||i===5)skeleton.beam([x,-2.218,stairZ(x)-.02],[x,-2.218,end],.021)
}
const gate=make('stair-gate',metal,stairs)
gate.bend(seq(19,i=>[16.974+.488*Math.cos(Pi*i/18),-2.186,51.04+.432*Math.sin(Pi*i/18)]),.019,[0,1,0])
for(const x of [16.486,16.608,16.73,16.852,16.974,17.096,17.218,17.34,17.462])gate.beam([x,-2.186,50.172],[x,-2.186,51.04+.432*Math.sqrt(Math.max(0,1-((x-16.974)/.488)**2))],.016)
for(const z of [50.266,51.02])gate.beam([16.486,-2.186,z],[17.462,-2.186,z],.018)
// October 2022 close view. Four staggered courses on the street parapet.
// Keep seams clear of glazed apertures, especially the unbroken triplet.
const courses=make('shingle-courses',frameGrey,front)
const vertical=make('shingle-ends',frameGrey,front)
function shingles(at,a,b,f,lo,hi,limit=()=>b){
 const visible=windows.filter(win=>win.at===at&&Math.abs(win.f-f)<.04)
 for(let j=0;lo+j*.219<hi;j++){
   const z=lo+j*.219
   const max=limit(z)
   if(max<=a+.04)continue
   const l=Math.max(a,a+b-max)
   if(max<l+.04)continue
   courses.relief(box(l,max,z,z+.015),f-.022,f+.006,at)
   for(let i=0;;i++){
     const x=a+.138+i*.272+j%2*.136
     if(x>max-.019)break
     if(x<l+.019||visible.some(w=>x>w.l-.04&&x<w.r+.04&&z<w.t&&z+.219>w.b))continue
     const h=Math.min(hi,z+.218)
     if(h>z+.052)vertical.relief(box(x-.006,x+.006,z+.017,h-.003),f-.013,f+.005,at)
   }
 }
}
shingles(south,9.65,15.94,.23,57.94,61.53,z=>Math.min(15.94,12.79+(61.71-z)/.4))
shingles(south,3.35,9.59,.58,57.94,60.42)
shingles(south,8.89,18.37,.47,54.10,57.31)
shingles(south,12.08,18.035,-1.34,54.04,54.89)
shingles(east,.26,6.15,-15.96,57.968,60.387)
shingles(east,2.20,5.18,-20.29,53.824,57.454)
shingles(east,-1.022,.422,-18.08,54.053,54.893)
shingles(south,16.04,18.29,.29,57.962,58.242)
shingles(east,.61,5.73,-18.32,57.965,58.236)
const checked=readBuildingFile(raw,'w262079667/building.json')
const fit=fitCheck(checked,now)
assert(fit.fits,fit.failures.join('\n'))
const result=buildingFileSolids(raw,checked,fit)
assert.equal(result.massing.not_drawn.length,0,'unseen volumes')
console.log({base,triangles:result.triangles,colours:result.colours,volumes:volumes.length,
  reports:fit.reports,touching:result.massing.faces_touching.length,overlaps:result.massing.solid_overlaps.length})
const path=new URL('building.json',import.meta.url)
const serialized=JSON.stringify(raw)+'\n'
if(mode==='check')assert.equal(readFileSync(path,'utf8'),serialized,'building file differs from the checked source')
if(mode==='write')writeFileSync(path,serialized)

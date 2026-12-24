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
const snapshot = '2026-12-22', map_id='w28824850'
const members=['w451331530','w451331532','w451331533','w451331534','w451331535','r19887389']
const projection=createProjection({lon:-122.4055481,lat:37.8012085})
const opl=execFileSync('osmium',['getid','-r',pbf,map_id,...members,'-f','opl'],{encoding:'utf8'})
const nodes={}, ways={}, heights={}
const round=(v,d=6)=>+v.toFixed(d)
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length
const xyMean=a=>[0,1].map(k=>avg(a.map(p=>p[k])))
for(const line of opl.trim().split('\n')){
  const id=line.split(' ')[0]
  if(id.startsWith('n')){
    const ll=line.match(/ x([^ ]+) y([^ ]+)$/).slice(1).map(Number)
    nodes[id]=projection.toPlan(ll).map(v=>round(v,3))
  }else if(id.startsWith('w')){
    const keys=line.split(' N')[1].split(',')
    assert.equal(keys.pop(),keys[0],id+' must be closed')
    ways[id]=keys.map(k=>nodes[k])
  }else assert.match(line,/ Mw451331531@outer,w1453920039@inner$/)
  if(id===map_id||members.includes(id)) heights[id]=Number(line.match(/,height=([0-9]+)/)[1])
}
assert.deepEqual([map_id,...members].map(k=>heights[k]),[64,50,5,10,12,8,64])
const {ring,outline}=fitRecord(ways['w451331532'])
assert.equal(ring.length,29)
assert.equal(ring.flat().length,ways[map_id].flat().length)
assert(ways[map_id].every(p=>ring.some(q=>p[0]===q[0] && p[1]===q[1])))
const frame={origin:'e0.start',u_along:['e10','e16','e18']}
const now={map_id,snapshot,outline:ways[map_id],members,stands_on:'ground'}
const {toFrame,footprint}=buildingFrame(
  {key:{map_id},frame:{origin:0,u_along:frame.u_along.map(e=>+e.slice(1))}},
  {fits:true,outline:ring})
const plans=Object.fromEntries(Object.entries(ways).map(([k,a])=>[k,a.map(toFrame)]))
const shaft=plans.w451331530
const [cx,cy]=xyMean(shaft)
const radius=points=>avg(points.map(([x,y])=>Math.hypot(x-cx,y-cy)))
const R=round(radius(shaft),2), crownR=round(radius(plans.w451331531),2), innerR=round(radius(plans.w1453920039),2)
if(mode==='plan'){
  console.log({cx,cy,R,crownR,innerR})
  for(const [k,pts] of Object.entries(plans)) console.log(k,pts.map(([x,y],i)=>i+':'+[x-cx,y-cy].map(v=>round(v,3)).join(',')).join(' '))
  console.log('ring',ring)
  process.exit(0)
}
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
 written:{model:'Codex GPT-6',date:'2026-12-23',description:'description.md, w28824850, 2026-12-22 map'},
 fit:{outline:{...outline,ev:'measured: OSM w28824850 from the place projection'},members,
  stands_on:'ground',base:{elevation_m:base,ev:'measured: CA_SanFrancisco_B23 NAVD88 minimum of 1 m terrain grid vertices bordering the mapped outline, rounded down to centimetres'}},
 frame,volumes}
const made_by='author.mjs sha256:'+createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex')
const pale='exposed_concrete.1', shade='exposed_concrete.15', seam='exposed_concrete.2'
const dark='frame.0', light='frame.1', glass='glass.2', roof='roof_membrane.7'
const Pi=Math.PI, deg=Pi/180
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const loc=([x,y])=>[x-cx,y-cy]
const point=([x,y],z)=>[round(cx+x),round(cy+y),round(z-base)]
const polar=(a,r)=>[.025+r*Math.cos(a*deg),.525+r*Math.sin(a*deg)]
const circle=(count,r,x=0,y=0)=>seq(count,i=>[x+r*Math.cos(2*Pi*i/count),y+r*Math.sin(2*Pi*i/count)])
const disk=(n,r)=>seq(n,i=>polar(360*i/n,r))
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
  // Radial sweep with a varying soffit. u increases counter-clockwise around the axis.
  function sector(lo,hi,n,rin,rout,floor,ceiling){
    const a=seq(n+1,i=>{
      const angle=lo+(hi-lo)*i/n
      const z=typeof floor==='function'?floor(2*i/n-1):floor
      return [[rin,z],[rout,z],[rout,ceiling],[rin,ceiling]].map(([r,h])=>add(point(polar(angle,r),h)))
    })
    quad(...a[0]);quad(...a[n].slice().reverse())
    for(let i=0;i<n;i++)for(let j=0;j<4;j++){
      const k=(j+1)%4
      quad(a[i][j],a[i+1][j],a[i+1][k],a[i][k])
    }
  }
  return {post,loft,relief,sector,paint,out}
}
const frontEv='inferred: May 2025 s4 and September 2026 plaza, relief and proportions within the mapped portal'
const podiumEv='inferred: mapped w451331532 plan, lidar roof 95.5 and parapet 96.7, s3 east return'
const shaftEv='inferred: B23 lidar radial sections 101–128 and rim centre, 24 flutes and horizontal joints in coit-top and s4'
const crownEv='inferred: May 2025 coit-top and September 2026 plaza, B23 eight-bay profiles and gallery, upper deck and rim at 129.2, 136.1 and 143.2 NAVD88'
const lower=footprint.map(loc)
const portalX=.16
const north=10.96
const entryLeft=portalX-2.14,entryRight=portalX+2.14
// Lower wall follows the outline. Keep the doorway and the east windows back from it.
const groundPlan=[...lower.slice(0,27),[entryRight,north],[entryRight,10.48],[entryLeft,10.48],[entryLeft,north]]
const p=solid('mural-hall',pale,podiumEv,'plan')
p.post(groundPlan,base,95.55)
function paintRoof(mesh){
  const {vertices,triangles}=mesh.out
  const max=Math.max(...vertices.map(v=>v[2]))
  const ranges=[]
  triangles.forEach((t,i)=>{if(t.every(k=>vertices[k][2]===max))ranges.push([i,1])})
  mesh.out.parts=[{id:'red-deck',swatch:roof,ranges}]
}
paintRoof(p)
// Raised outer parapet follows each mapped facet except the portal projection.
function parapets(id,vertices,segments,low,high,scale,ev){
  for(const i of segments){
    const a=vertices[i],b=vertices[(i+1)%vertices.length]
    solid(id+'-'+i,pale,ev).post([a,b,b.map(x=>x*scale),a.map(x=>x*scale)],low,high)
  }
}
parapets('podium-edge',lower,seq(24,i=>i+1),95.55,96.67,.975,podiumEv)
const core=plans.w451331534.map(loc)
const centralPlan=[core[5],core[4],core[3],core[0]]
const central=solid('square-transition',pale,'measured: w451331534 and B23 99.9 roof','plan')
central.post(centralPlan,95.55,99.90)
paintRoof(central)
parapets('upper-coping',centralPlan,[0,1,2,3],99.9,100.88,.963,'inferred: B23 upper rim and pale edge on aerial view')
const middle=solid('entrance-roof',pale,frontEv,'plan')
middle.post([[-5.71,5.73],[5.60,5.73],[5.59,10.96],[-5.725,10.96]],95.51,97.90)
paintRoof(middle)
const raised=solid('raised-portal',pale,frontEv,'plan')
raised.post(box(-2,2.28,5.74,10.59),97.90,98.56)
paintRoof(raised)
solid('front-coping',pale,frontEv).post(box(-2.90,3.22,10.71,10.99),97.90,98.60)
const entrance=solid('portal-frame',pale,frontEv)
const plaque=solid('plaque-and-light',dark,frontEv)
const joinery=solid('entrance-joinery',light,frontEv)
const glazing=solid('entrance-glazing',glass,'inferred: dark opening in September plaza view, frames visible through s4 shutter reveal')
const X=portalX
entrance.post(box(entryLeft,entryRight,10.49,10.98),95.18,95.55)
entrance.post(box(entryLeft,entryRight,10.36,11.41),91.46,91.64)
for(const sign of [-1,1]){
 const x=X+sign*1.44
 solid("entrance-pier-"+sign,pale,frontEv).post(circle(12,.368,x,10.94),91.64,95.18)
}
glazing.post(box(entryLeft+.02,entryRight-.02,10.46,10.528),91.65,95.16)
for(const x of [-2.04,-1.05,0,1.05,2.04]){
 joinery.post(box(X+x-.038,X+x+.038,10.525,10.578),91.64,95.15)
}
for(const z of [91.71,94.55,95.075]){
 joinery.post(box(entryLeft,entryRight,10.524,10.58),z-.045,z+.045)
}
joinery.post(circle(10,.087,X,10.72),95.02,95.18)
plaque.post(circle(10,.09,X,10.72),94.96,95.02)
plaque.post(box(X+2.69,X+3.14,10.94,11.012),92.62,93.33)
// Shallow cast relief, subordinate to the paired posts, lintel and door.
const relief=solid('eagle-roundel',shade,frontEv)
relief.relief(circle(40,.85,X,96.91),10.94,10.999)
const carving=solid('cast-ornaments',pale,frontEv)
function emboss(profile,y0,y1){
 const winding=profile.reduce((s,[x,y],i)=>{const q=profile[(i+1)%profile.length];return s+x*q[1]-q[0]*y},0)
 carving.relief((winding<0?profile.reverse():profile).map(([x,y])=>[X+x,96.91+y]),y0,y1)
}
emboss([[-.23,-.60],[0,-.26],[.21,-.60],[.06,-.66],[-.10,-.68]],10.981,11.044)
for(const s of [-1,1]){
 emboss([[.07,-.1],[.26,.36],[.59,.50],[.76,.28],[.73,-.14],[.65,.03],[.61,-.31],[.51,-.08],[.46,-.43],[.36,-.19],[.31,-.36],[.23,-.13]].map(([x,y])=>[s*x,y]),10.991,11.065)
 const x=X+s*1.60
 for(const d of [-.14,0,.14])carving.post(circle(8,.067,x+d,10.975),96.09,97.73)
 for(const y of [-.48,.48])for(const flip of [-1,1]){
    emboss([[-.21,-.15],[-.21,-.09],[.21,.15],[.21,.09]].map(([u,v])=>[s*1.60+u,y+v*flip]),flip===1?11.017:11.015,flip===1?11.08:11.067)
 }
}
emboss([[-.17,-.16],[-.19,.19],[-.10,.34],[-.09,.5],[-.22,.54],[-.09,.62],[.11,.58],[.11,.32],[.2,.17],[.15,-.2],[0,-.37]],10.99,11.104)
// Flagstaff seen against the flutes. No decal or photograph applied.
const pole=solid('flagstaff',light,frontEv)
pole.loft([[circle(12,.075,X,10.27),98.56],[circle(12,.043,X,10.27),105.59]])
solid('staff-knob','frame.4',frontEv).loft([[circle(10,.043,X,10.27),105.59],[circle(10,.105,X,10.27),105.69],[circle(10,.04,X,10.27),105.79]])
// East windows stand between projecting reveal cheeks on the faceted wall.
const eastEv='inferred: May 2025 s3, three recessed gridded bays and two narrow return openings'
const east=solid('east-reveals',pale,eastEv)
const sash=solid('east-sashes',light,eastEv)
const panes=solid('east-windows','glass.0',eastEv)
function onEdge(i){
 const [x,y]=lower[i],[u,v]=lower[i+1],w=Math.hypot(u-x,v-y)
 const at=(s,d)=>[x+((u-x)*s+(v-y)*d)/w,y+((v-y)*s-(u-x)*d)/w]
 return [w,(mesh,a,b,p,q,z0,z1)=>mesh.post([at(a,q),at(b,q),at(b,p),at(a,p)],z0,z1)]
}
for(const i of [19,20,21]){
 const [w,put]=onEdge(i)
 const a=.43,b=w-.43
 put(panes,a,b,-.02,.042,92.06,94.89)
 for(const side of [[.01,a],[b,w-.01]])put(east,...side,-.018,.26,91.09,95.47)
 for(const z of [92.005,94.945])put(solid("east-sill-"+i+"-"+Math.floor(z),pale,eastEv),a,b,-.02,.23,z-.055,z+.055)
 for(const k of [0,1,2,3,4]){
  const x=a+(b-a)*k/4
  put(sash,x-.022,x+.022,.04,.093,92.08,94.87)
 }
 for(const z of [92.11,92.79,93.47,94.15,94.83])put(sash,a,b,.039,.097,z-.024,z+.024)
}
for(const i of [17,23]){
 const [w,put]=onEdge(i)
 put(panes,w/2-.12,w/2+.12,-.02,.028,92.57,93.87)
}
// Shallow scallops at 15 degree pitch with a tapered radius and narrow lift joints.
const drum=solid('fluted-shaft',pale,shaftEv,'plan')
const profiles=[],bands=[]
function flute(z,mark){
 const outer=5.36-(z-99.90)*.0085
 const plan=seq(24,i=>[[-7.5,.198],[-3.75,.148],[0,0],[3.75,.148]].map(([a,d])=>polar(15*i+a,outer-d))).flat()
 profiles.push([plan,z])
 if(mark)bands[profiles.length-2]=mark
}
flute(99.87)
for(let i=1;i<17;i++){
 const z=99.9+i*(128.34-99.9)/17
 flute(z-.012); flute(z+.012,seam)
}
flute(128.34)
drum.loft(profiles,bands)
const transition=solid('gallery-sill',pale,crownEv,'plan')
transition.loft([[disk(96,4.97),128.34],[disk(96,4.97),128.62],[disk(96,4.91),128.665],[disk(96,4.91),129.20]])
const galleryCore=solid('gallery-core',shade,crownEv,'plan')
galleryCore.post(disk(48,2.82),129.2,135.05)
const galleryRoof=solid('gallery-ceiling',pale,crownEv,'plan')
galleryRoof.post(disk(96,4.89),135.05,136.10)
const windows=solid('oculi',glass,crownEv)
const rims=solid('oculus-casings',pale,crownEv)
const bars=solid('oculus-grids',dark,crownEv)
const rail=solid('balustrade-rails',pale,crownEv)
const balusters=solid('turned-balusters',pale,crownEv)
const arches=solid('clerestory-arches',pale,crownEv)
const triples=solid('clerestory-glazing','glass.0',crownEv)
for(let i=0;i<8;i++){
 const a=45*i
 const orient=(x,d)=>{
    const [u,v]=polar(a,d)
    return [u+x*Math.sin(a*deg),v-x*Math.cos(a*deg)]
 }
 rims.relief(circle(24,.56,0,133.16),2.71,2.86,orient)
 windows.relief(circle(24,.445,0,133.16),2.855,2.872,orient)
 bars.relief(box(-.022,.022,132.72,133.6),2.863,2.888,orient)
 bars.relief(box(-.438,.438,133.14,133.18),2.864,2.89,orient)
 // Piers leave a path around the core. Arches are open to the gallery.
 solid('gallery-pier-'+i,pale,crownEv,'plan').sector(a+15,a+30,4,4.04,4.89,129.20,135.05)
 solid('gallery-arch-'+i,pale,crownEv,'plan').sector(a-15,a+15,12,4.04,4.89,
   t=>133.44+1.27*Math.sqrt(1-t*t),135.05)
 rail.sector(a-15,a+15,10,4.49,4.84,129.20,129.39)
 rail.sector(a-15,a+15,10,4.52,4.84,130.13,130.30)
 for(let k=0;k<10;k++){
   const [x,y]=polar(a-13.5+k*3,4.68)
   balusters.loft([[129.39,.09],[129.56,.065],[129.82,.095],[130.06,.054],[130.13,.088]].map(([z,r])=>[circle(6,r,x,y),z]))
 }
 // Small lights have deep arched reveals above the open observation floor.
 const band=solid('window-belt-'+i,pale,crownEv,'plan')
 band.sector(a-22.5,a+22.5,12,3.04,4.89,136.1,136.87)
 const back=solid('window-recess-'+i,seam,crownEv,'plan')
 back.sector(a-22.5,a+22.5,12,3.04,4.40,136.87,138.44)
 const head=solid('observation-sill-'+i,pale,crownEv,'plan')
 head.sector(a-22.5,a+22.5,12,3.04,4.89,138.44,139.13)
 for(const [s,e] of [[-33,-12],[-5.5,-3.25],[3.25,5.5]]){
   arches.sector(a+s,a+e,3,4.37,4.89,136.846,138.465)
 }
 for(const c of [-8.75,0,8.75]){
   solid("small-arch-"+i+"-"+Math.round(c),pale,crownEv).sector(a+c-3.25,a+c+3.25,8,4.37,4.89,t=>137.95+.30*Math.sqrt(1-t*t),138.465)
   triples.sector(a+c-3.25,a+c+3.25,4,4.345,4.45,136.858,138.39)
 }
 // Keep the upper ring open to the sky even in the distant representation.
 solid('summit-pier-'+i,pale,crownEv,'plan').sector(a+15,a+30,4,3.33,4.11,139.13,143.20)
 solid('summit-arch-'+i,pale,crownEv,'plan').sector(a-15,a+15,12,3.33,4.11,
    t=>140.78+1.08*Math.sqrt(1-t*t),143.2)
 solid('crown-rib-'+i,pale,crownEv).sector(a+16,a+29,4,4.06,4.29,139.09,141.8)
 solid('pier-rib-'+i,pale,crownEv).sector(a+16,a+29,4,4.87,5.01,128.36,139.26)
}
const checked=readBuildingFile(raw,'w28824850/building.json')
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

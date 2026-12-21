// Run from the harness checkout with node path/to/make.mjs w34313548 > candidate.json
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const lib=n=>import(resolve('pipeline/lib/'+n+'.mjs'))
const {default:earcut}=await import(resolve('node_modules/earcut/src/earcut.js'))
const {readBuildingFile,fitCheck,buildingFrame}=await lib('building-file'),{buildingFileSolids}=await lib('building-draw')
const {fitRecord}=await lib('look-facade')

export function fitted(now,name,source){
const raw={
 format:'worldkit/building',version:1,
 key:{map_id:now.map_id,snapshot:'2026-11-17'},
 written:{model:'gpt-6.3-astra',date:'2026-12-13',description:name+'. notes.md revision 1.'},
 fit:{outline:{...fitRecord(now.outline).outline,ev:'measured: joined map footprint, every corner'},members:now.members,stands_on:now.stands_on,base:now.base},
 frame:{origin:'e0.start',u_along:['e0']},volumes:[]
}
const [x0,y0]=now.outline[0],dx=now.outline[1][0]-x0,dy=now.outline[1][1]-y0,L=Math.hypot(dx,dy)
const P=now.outline.map(([x,y])=>[((x-x0)*dx+(y-y0)*dy)/L,((y-y0)*dx-(x-x0)*dy)/L])
const vertices=[],tris=new Map(),lookup=new Map()
const C='painted_smooth.1',roof='smooth_panel.8',reveal='painted_smooth.2',f='glass.0',g='glass.4',dark='glass.2',blue='painted_smooth.8',tin='metal_sheet.2',white='painted_smooth.0'
function ix(p){
 p=p.map(x=>+x.toFixed(6))
 let k=p.join()
 if(!lookup.has(k)){lookup.set(k,vertices.length);vertices.push(p)}
 return lookup.get(k)
}
function tri(c,...pts){if(!tris.has(c))tris.set(c,[]);tris.get(c).push(pts.map(ix))}
function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e)}
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const flat=(z)=>p=>[...p,z]
function plate(c,map,ring,holes=[],reverse=false){
 const pts=ring.concat(...holes),h=[];let n=ring.length
 for(let r of holes){h.push(n);n+=r.length}
 let ids=earcut(pts.flat(),h)
 function draw(a,b,d){
  const cross=(u,v,p)=>(v[0]-u[0])*(p[1]-u[1])-(v[1]-u[1])*(p[0]-u[0])
  if(Math.abs(cross(a,b,d))<1e-9)return
  for(const [u,v,w] of [[a,b,d],[b,d,a],[d,a,b]]){
   const mid=pts.find(p=>Math.abs(cross(u,v,p))<1e-9&&(p[0]-u[0])*(p[0]-v[0])+(p[1]-u[1])*(p[1]-v[1]) < -1e-9)
   if(mid){draw(u,mid,w);draw(mid,v,w);return}
  }
  tri(c,map(a),map(b),map(d))
 }
 for(let i=0;i<ids.length;i+=3){let t=ids.slice(i,i+3).map(k=>pts[k]);draw(...(reverse?t.reverse():t))}
}
function wrap(c,a,b){
 for(let j=0;j<a.length;j++){let k=(j+1)%a.length;quad(c,a[j],a[k],b[k],b[j])}
}
// A nested panel leaves a hole in the plane. Inner and outer contours share a closed reveal.
function plane(map,outer,c=C){
 let holes=[]
 function cut(r,z,inset,colour){
  let core=inset?r.map((p,i)=>[p[0]+(i===0||i===3?inset:-inset),p[1]+(i<2?inset:-inset)]):r
  holes.push(r)
  wrap(colour,r.map(p=>map(p,0)),core.map(p=>map(p,z)))
  return plane((p,d=0)=>map(p,d+z),core)
 }
 function grid(x,y,w,h,cols,rows,depth,shade,b=.08,bar=.08,trim=reveal){
  const r=rect(x,y,w,h);holes.push(r)
  const cuts=(v,s,n)=>[v+b,...Array.from({length:n-1},(_,i)=>[v+b+(s-2*b)*(i+1)/n-bar/2,v+b+(s-2*b)*(i+1)/n+bar/2]).flat(),v+s-b]
  const X=cuts(x,w,cols),Y=cuts(y,h,rows)
  const point=(i,j)=>map([X.at(i),Y.at(j)],depth)
  for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++)
   quad(i%2||j%2?f:shade(i/2,j/2),point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
  const rowsAt=[X.map((_,i)=>point(i,0)),Y.map((_,i)=>point(-1,i)),X.map((_,i)=>point(i,-1)).reverse(),Y.map((_,i)=>point(0,i)).reverse()]
  for(let m=0;m<4;m++){
   let a=map(r[m],0),z=map(r[(m+1)%4],0),line=rowsAt[m]
   tri(trim,a,z,line.at(-1))
   for(let i=line.length-1;i>0;i--)tri(trim,a,line[i],line[i-1])
  }
 }
 function box(r,d,mat,side=reveal,bevel=0){cut(r,d,bevel,side).end(mat)}
 return {cut,box,grid,end:(color=c)=>plate(color,p=>map(p,0),outer,holes)}
}
function wall(a,b,bottom,apex=null){
 const w=Math.hypot(a[0]-b[0],a[1]-b[1])
 const ring=[[0,bottom],[w,bottom],[w,b[2]]]
 if(apex)ring.push([Math.hypot(apex[0]-a[0],apex[1]-a[1]),apex[2]])
 ring.push([0,a[2]])
 return {w,...plane(([u,h],d=0)=>[a[0]+(b[0]-a[0])*u/w+d*(b[1]-a[1])/w,a[1]+(b[1]-a[1])*u/w-d*(b[0]-a[0])/w,h],ring)}
}
const hash=createHash('sha256').update(readFileSync(source)).digest('hex')
function storeSolid(id,far,evidence){
 const triangles=[],parts=[]
 for(const [swatch,faces] of tris){
  if(swatch!==C)parts.push({id:'field'+parts.length,swatch,ranges:[[triangles.length,faces.length]]})
  triangles.push(...faces)
 }
 raw.volumes.push({kind:'solid',id,vertices:vertices.slice(),triangles,swatch:C,parts,far,made_by:'make.mjs sha256:'+hash,ev:evidence})
 lookup.clear();vertices.length=0;tris.clear()
}
const H=now.height.m,green='painted_smooth.9',steel='metal_sheet.3',cream='painted_smooth.1',grey='painted_smooth.5',stone='painted_smooth.4'
function trim(s,z,c,h=.13,d=.05){
 if(s.w>.43)s.box(rect(.146,z,s.w-.292,h),d,c,c)
}
function door(s,x,c=steel,w=1.2){
 s.box(rect(x-w/2,.18,w,2.01),-.12,c,steel,.035)
 s.box(rect(x-w/2-.08,2.23,w+.16,.09),.07,c)
}
function vent(s,x,y,w=1,h=.56){
 const p=s.cut(rect(x-w/2,y,w,h),-.09,.028,steel)
 for(let j=.09;j<h-.087;j+=.095)p.box(rect(x-w/2+.08,y+j,w-.16,.027),.06,grey,steel)
 p.end(dark)
}
function pane(s,x,y,w,h,n=3,r=2,c=f){
 s.grid(x-w/2,y,w,h,n,r,-.13,(i,j)=>j===0?c:'glass.5',.085,.052,steel)
}
function block(id,Q,top,mat,cap,details,ev,far='footprint'){
 const T=Q.map((p,i)=>[...p,typeof top==='number'?top:top(p,i)])
 plate(mat,flat(0),Q,[],true)
 T.forEach((a,i)=>{
  const s=wall(a,T[(i+1)%T.length],0)
  s.end(details(s,i,s.w)||mat)
 })
 plate(cap,([x,y])=>T[Q.findIndex(q=>q[0]===x&&q[1]===y)],Q)
 storeSolid(id,far,ev)
}

function finish(){
const file=readBuildingFile(raw,name),fit=fitCheck(file,now)
assert(fit.fits,fit.failures.join('; '))
buildingFileSolids(raw,file,fit)
return raw
}
return {raw, P, plate, wall, rect, mix, flat, wrap, quad, tri, storeSolid, trim, pane, door, block, vent, H, green, steel, cream, grey, stone, C, reveal, f, g, dark, blue, tin, white,finish}
}

const sites=[
 {
  "id": "r274",
  "name": "Building 600",
  "now": {
   "map_id": "w34313548",
   "outline": [
    [
     251.977,
     380.651
    ],
    [
     299.502,
     288.249
    ],
    [
     315.147,
     296.23
    ],
    [
     267.631,
     388.631
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "measured: the map's height tag"
   },
   "base": {
    "elevation_m": 4.021,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "snapshot": "2026-11-17",
   "members": []
  }
 },
 {
  "id": "r409",
  "name": "Boarded housing row",
  "now": {
   "map_id": "w96665899",
   "outline": [
    [
     -490.422,
     469.923
    ],
    [
     -461.113,
     461.265
    ],
    [
     -458.551,
     469.878
    ],
    [
     -487.851,
     478.536
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "measured: the map's height tag"
   },
   "base": {
    "elevation_m": 2.243,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "snapshot": "2026-11-17",
   "members": []
  },
  "stations": {
   "upper_windows": [
    0.057332,
    0.192668,
    0.442668,
    0.307332,
    0.557332,
    0.692668,
    0.942668,
    0.807332
   ],
   "lower_windows": [
    0.10975,
    0.39025,
    0.60975,
    0.89025
   ],
   "entries": [
    0.05078,
    0.44922,
    0.55078,
    0.94922
   ]
  }
 },
 {
  "id": "r450",
  "name": "Campus low block",
  "now": {
   "map_id": "w96698662",
   "outline": [
    [
     79.397,
     -260.745
    ],
    [
     85.885,
     -272.91
    ],
    [
     94.091,
     -268.559
    ],
    [
     94.874,
     -270.035
    ],
    [
     107.376,
     -263.42
    ],
    [
     106.505,
     -261.8
    ],
    [
     109.806,
     -260.046
    ],
    [
     103.397,
     -248.036
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "guess: the build's default height (no height in the map)"
   },
   "base": {
    "elevation_m": 3.732,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "snapshot": "2026-11-17",
   "members": []
  }
 }
]
const key=process.argv[2],site=sites.find(s=>s.now.map_id===key)
if(!site)throw Error('Supply a map key from '+sites.map(s=>s.now.map_id).join(', '))
const {id,now,name}=site
const {raw,P,plate,wall,rect,mix,flat,wrap,quad,tri,storeSolid,trim,vent,pane,steel,cream,grey,stone,reveal,dark,tin,white,finish,block,door}=fitted(now,name,import.meta.filename)
if(id==='r409'){
 const roof=p=>[...p,6.31-.16*Math.abs(p[1]-4.49)]
 const L=mix(P[0],P[3],.5),R=mix(P[1],P[2],.5)
 plate(cream,flat(0),P,[],true)
 plate(grey,roof,[P[0],P[1],R,L])
 plate(grey,roof,[L,R,P[2],P[3]])
 P.forEach((p,i)=>{
  const q=P[(i+1)%4],s=wall(roof(p),roof(q),0,i%2?roof(mix(p,q,.5)):null)
  if(i%2===0){
   const {upper_windows,lower_windows,entries}=site.stations
   for(const [set,w,y,h]of [[upper_windows,1.4,3.76,1.1],[lower_windows,1.6,1.02,1.2],[entries,1.0,.3,1.98]])
    for(const t of set){
     const x=s.w*(i===0?t:1-t)
     s.box(rect(x-w/2,y,w,h),-.075,reveal,grey,.035)
    }
   for(let d of [.024,.5,.976])s.box(rect(d*s.w,.4,.092,4.92),.08,stone)
  }
  trim(s,5.35,stone,.14)
  s.end('wood_siding.0')
 })
 storeSolid('row','footprint','inferred: pale boards on openings per March 2025 record. Spacing and rear estimated. Shallow survey gable.')
}
if(id==='r450'){
 const z=p=>[...p,3.67-.026*Math.abs(p[0]-7.1)]
 const crossing=(p,q)=>mix(p,q,(7.1-p[0])/(q[0]-p[0]))
 const l=crossing(P[0],P[1]),r=crossing(P[6],P[7])
 plate(cream,flat(0),P,[],true)
 plate(white,z,[P[0],l,r,P[7]])
 plate(white,z,[l,...P.slice(1,7),r])
 for(const [i,p]of P.entries()){
  const q=P[(i+1)%P.length],s=wall(z(p),z(q),0,i===0?z(l):i===6?z(r):null)
  if(i===0)vent(s,5.5,2.21,.75,.59)
  if(i===1||i===3){
   const n=i===1?2:3
   for(let j=0;j<n;j++)pane(s,(j+.5)*s.w/n,1.04,1.9,1.28,2,1)
  }
  if(i===7){door(s,11);vent(s,8.46,1.86)}
  trim(s,3.18,stone,.13)
  s.end(cream)
 }
 storeSolid('low','footprint','inferred: low white roof from survey and aerial, estimated neutral facade')
}
if(id==='r274'){
 const split=89.6,body=rect(.06,1.9,split-.06,12.32)
 const band='painted_smooth.4'
 block('high',body,p=>6.02-.046*(p[1]-1.9),white,white,(s,i,w)=>{
  if(i===0){
   for(let n=0;n<5;n++){
    const x=5+16*n
    if(n<3)for(let j=0;j<4;j++)pane(s,x+j*1.53,2.02,.79,.75,1,1,dark)
    else for(let j=0;j<4;j++)pane(s,x+j*3.14,.95,2.43,1.97,2,2,dark)
    vent(s,x,4.7,.77,.63)
   }

  }
  if(i===2){
   for(let p of [21,47,71])door(s,p)
  }
  if(i===3){trim(s,2.81,white,.81,.033);return band}
  return i===0?white:band
 },'inferred: mono-pitch main roof. Street openings and blank striped end from partial September 2025 views. Hidden side estimated.','bounds')
 block('terminal',[[split,0],P[1],P[2],[split,17.56]],6.09,band,white,(s,i,w)=>{
  if(i===1)vent(s,7,4.71)
  if(i!==3)trim(s,3.12,white,.83,.045)
 },'inferred: elevated end region visible in survey','bounds')
 const slab=(id,y,w,z)=>raw.volumes.push({kind:'prism',id,plan:{polygon:rect(.06,y,split-.06,w)},z,swatch:band,ev:'inferred: open canopy from end view. Reach and thickness estimated.'})
 slab('walk',14.22,3.31,[3.37,3.81])
 slab('shade',.05,1.85,[3.12,3.96])
}
finish()
console.log(JSON.stringify(raw,null,1))

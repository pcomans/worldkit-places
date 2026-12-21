// Run from the harness checkout with node path/to/make.mjs w291189041 > candidate.json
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
  "id": "r218",
  "name": "Raised hillside office",
  "now": {
   "map_id": "w291189041",
   "snapshot": "2026-11-17",
   "outline": [
    [
     462.372,
     -1567.934
    ],
    [
     468.711,
     -1576.358
    ],
    [
     474.61,
     -1571.918
    ],
    [
     468.359,
     -1563.494
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 7,
    "ev": "measured: the map's height tag"
   },
   "base": {
    "elevation_m": 98.344,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r307",
  "name": "Open bank shelter",
  "now": {
   "map_id": "w864160248",
   "snapshot": "2026-11-17",
   "outline": [
    [
     804.98,
     -1578.711
    ],
    [
     805.429,
     -1588.101
    ],
    [
     811.829,
     -1587.79
    ],
    [
     811.372,
     -1578.4
    ],
    [
     806.45,
     -1578.633
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6.44,
    "ev": "measured: trusted survey replacing default, including terrain lift"
   },
   "base": {
    "elevation_m": 4.286,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 }
]
const key=process.argv[2],site=sites.find(s=>s.now.map_id===key)
if(!site)throw Error('Supply a map key from '+sites.map(s=>s.now.map_id).join(', '))
const {id,now,name}=site
const {raw,P,plate,wall,rect,mix,flat,wrap,quad,tri,storeSolid,trim,vent,pane,steel,cream,grey,stone,reveal,dark,tin,white,finish}=fitted(now,name,import.meta.filename)
function supported(){
 const room=id==='r218'
 // The retaining wall lies inside the west side of the shelter's mapped ring.
 const Q=room?P:rect(.06,2.1,9.28,4.23)
 const lower=room?3.74:2.9
 const roof=p=>[...p,room?9.62-.045*p[1]:2.99+.082*p[1]]
 plate(grey,flat(lower),Q,[],true)
 plate(room?white:tin,roof,Q)
 for(let i=0;i<Q.length;i++){
  let s=wall(roof(Q[i]),roof(Q[(i+1)%Q.length]),lower)
  if(room){
   trim(s,3.8,grey,.32,.028)
   trim(s,9.02,tin,.15,.12)
   if(i===0){
    pane(s,2.15,5.25,1.48,1.78,2,2)
    pane(s,8.34,5.25,1.48,1.78,2,2)
   }
   if(i===2)vent(s,s.w*.62,7.1,1.25,.78)
   s.end(cream)
  }else s.end(white)
 }
 storeSolid(room?'raised':'shelter',room?'footprint':'bounds','inferred: measured roof patch over open space. See notes.md for uncertainties.')
 // Each column stops at the soffit. Keep them separate so far views retain open ground.
 for(let u of (room?[.72,5.27,9.82]:[.47,4.7,8.93]))for(let v of (room?[.72,6.68]:[2.51,5.92])){
  let section=room?Array.from({length:12},(_,k)=>[u+.33*Math.cos(k*Math.PI/6),v+.33*Math.sin(k*Math.PI/6)]):rect(u-.11,v-.11,.22,.22)
  raw.volumes.push({kind:'prism',id:'post'+raw.volumes.length,plan:{polygon:section},z:[0,lower],swatch:room?stone:steel,ev:'inferred: post pattern, position and diameter estimated'})
 }
}
supported()
finish()
console.log(JSON.stringify(raw,null,1))

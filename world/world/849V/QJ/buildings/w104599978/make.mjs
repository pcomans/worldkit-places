// From the harness checkout run node /path/to/make.mjs r009 > new-building.json  (r010 for Pier 28)
// The outline below is the joined ring for the November 2026 map.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const lib=n=>import(resolve('pipeline/lib/'+n+'.mjs'))
const {default:earcut}=await import(resolve('node_modules/earcut/src/earcut.js'))
const {readBuildingFile,fitCheck,buildingFrame}=await lib('building-file'),{buildingFileSolids}=await lib('building-draw')
const {fitRecord}=await lib('look-facade')
const sites={"r009": {"map_id": "w104599978", "snapshot": "unknown", "outline": [[-1497.829, -3834.047], [-1495.989, -3842.627], [-1487.184, -3882.662], [-1268.487, -3815.012], [-1283.27, -3768.051], [-1457.637, -3819.907], [-1469.171, -3824.546], [-1476.135, -3828.287], [-1484.64, -3834.103], [-1491.727, -3839.663], [-1493.391, -3832.826]], "base": {"elevation_m": -0.6, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "height": {"m": 21, "ev": "measured: the map's height tag"}, "levels": null, "members": [], "stands_on": "w1255110403"}, "r010": {"map_id": "w104599994", "snapshot": "unknown", "outline": [[-1473.018, -3950.89], [-1468.167, -3974.864], [-1466.195, -3984.609], [-1268.848, -3942.121], [-1275.927, -3908.712], [-1437.775, -3943.054], [-1455.014, -3948.87], [-1467.542, -3956.295], [-1468.308, -3952.632], [-1468.845, -3950.057]], "base": {"elevation_m": 3.801, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "height": {"m": 15, "ev": "measured: the map's height tag"}, "levels": null, "members": [], "stands_on": "w1255110402"}}
const id=process.argv[2],now=sites[id],large=id==='r009'
const raw={
 format:'worldkit/building',version:1,
 key:{map_id:now.map_id,snapshot:'2026-11-17'},
 written:{model:'gpt-6.3-astra',date:'2026-12-13',description:large?'Pier 26. August 2024 street frontage.':'Pier 28. January 2025 street frontage.'},
 fit:{outline:{...fitRecord(now.outline).outline,ev:'measured: joined map footprint, all corners'},members:now.members,stands_on:now.stands_on,base:now.base},
 frame:{origin:'e0.start',u_along:['e0','e1']},volumes:[]
}
let vertices=[],tris=new Map(),lookup=new Map()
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

const C='stone_terracotta.0',trim='stone_terracotta.1',edge='stone_terracotta.2'
const toe='stone_terracotta.5',roof=large?'metal_sheet.3':'metal_sheet.2',jamb='stone_terracotta.6'
const gate='stone_terracotta.8',lights='glass.0',rail='stone_terracotta.2'
const [a,,b]=now.outline,l=Math.hypot(b[0]-a[0],b[1]-a[1])
const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1],u[0]]
const plan=now.outline.map(([x,y])=>[u,v].map(t=>(x-a[0])*t[0]+(y-a[1])*t[1]))
const arc=(cx,bottom,spring,r,n=16)=>[[cx-r,bottom],[cx+r,bottom],...Array.from({length:n+1},(_,i)=>[cx+r*Math.cos(i*Math.PI/n),spring+r*Math.sin(i*Math.PI/n)])]
function portal(map,cx,bottom,spring,r,type){
 const thick=type==='light'?.19:.24
 const contours=(margin,d)=>arc(cx,bottom-margin,spring,r+margin).map(p=>map(p,d))
 const contour=contours(thick,0),rim=contours(thick-.04,.075),inner=contours(0,.075)
 const recess=type==='gate'?(large?.38:6):.2
 const core=contours(0,-recess)
 wrap(edge,contour,rim)
 for(let j=0;j<rim.length;j++){
  const k=(j+1)%rim.length
  quad(j===0||j===9||j===10?edge:trim,rim[j],rim[k],inner[k],inner[j])
 }
 wrap(jamb,inner,core)
 const panel=(p)=>map(p,-recess)
 const cuts=[]
 if(type==='gate'){
  const opening=arc(cx,bottom,spring,r)
  if(!large)plate(gate,panel,opening)
  else{
   const cut=rect(cx-r+.19,bottom+.055,2*r-.38,spring-bottom-.2)
   wrap('stone_terracotta.7',cut.map(panel),cut.map(p=>map(p,-6)))
   plate(gate,p=>map(p,-6),cut)
   cuts.push(cut)
   for(let i=-2;i<=2;i++){
    const x=cx+(i-.5)*1.87+.16
    const high=t=>spring+Math.sqrt((r-.16)**2-(t-cx)**2)
    const y=spring+1.55-.22*i*i
    const pane=[[x,y],[x+1.55,y],...[1.55,.775,0].map(dx=>[x+dx,high(x+dx)])]
    cuts.push(pane)
    plate('metal_sheet.2',panel,pane)
   }
   plate(C,panel,opening,cuts)
  }
  return arc(cx,bottom-thick,spring,r+thick)
 }
 if(type!=='light'){
  const count=type==='gate'?2:3,n=type==='gate'?3:5
  const dx=2*r/count, dz=(spring-bottom)/n
  for(let k=0;k<count;k++)for(let j=0;j<n;j++){
   const x=cx-r+dx*k, y=bottom+dz*j
   const x0=x+(k===0?.095:.045),x1=x+dx-(k===count-1?.095:.045)
   const y0=y+(j===0?.1:.045),y1=y+dz-.045
   const opening=rect(x0,y0,x1-x0,y1-y0)
   cuts.push(opening)
   plate(type==='gate'?gate:lights,panel,opening)
  }
 }
 // Radial lights above the arch spring, with a solid centre boss.
 const radial=(theta,d)=>[cx+Math.cos(theta)*d,spring+Math.sin(theta)*d]
 for(let j=0;j<8;j++){
  const t=j*Math.PI/8,step=Math.PI/8
  const slice=[radial(t+.034,r-.09),radial(t+step/2,r-.09),radial(t+step-.034,r-.09),radial(t+step-.1,.25),radial(t+.1,.25)]
  cuts.push(slice)
  plate(lights,panel,slice)
 }
 plate(rail,panel,arc(cx,bottom,spring,r),cuts)
 return arc(cx,bottom-thick,spring,r+thick)
}
const hash=createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex')
function finish(id,swatch,ev,far='none'){
 const triangles=[],parts=[]
 for(let [t,faces] of tris){
  if(t!==swatch)parts.push({id:'field'+parts.length,swatch:t,ranges:[[triangles.length,faces.length]]})
  triangles.push(...faces)
 }
 raw.volumes.push({kind:'solid',id,vertices,triangles,swatch,...(parts.length?{parts}:{}),far,made_by:'make.mjs sha256:'+hash,ev})
 vertices=[];tris.clear();lookup.clear()
}
// Section stations across the shed, in metres from outer-left datum.
// The near-vertical breaks are the two walls of the long raised monitor.
const section=large?[[0,14.93],[18.4,15.62],[18.64,17.96],[24.94,18.22],[31.13,17.96],[31.37,15.63],[49.77,14.94]]
                   :[[0,11.74],[11.53,12.2],[11.85,13.8],[17.46,14.015],[23,13.8],[23.29,12.2],[34.4,11.74]]
const f=([x,y])=>x+(large?.084:.0117)*y
const stations=section.slice(1,-1).map(p=>p[0])
const z=p=>{
 const t=f(p)
 const i=stations.filter(d=>t>d).length, [x,h]=section[i], [x1,h1]=section[i+1]
 return h+(t-x)*(h1-h)/(x1-x)-now.base.elevation_m
}
const cut=(a,b)=>stations.map(t=>(t-f(a))/(f(b)-f(a))).filter(t=>t>0&&t<1).sort((x,y)=>x-y)
plate(toe,flat(0),plan,[],true)
const ring=[plan[0],...plan.slice(2)],split=[]
const G=large?4.94:.51,X=l/2
const front=([x,h],d=0)=>[x,h===0&&x===plan[1][0]?plan[1][1]:-d,h]

const W=large?8.35:6.3,H=large?22:13.48,wing=large?17.3:10.09
const shoulder=[[W,wing],[W,wing+.35],[W-1,wing+.35],[W-1.25,wing+.72],[W-1.78,wing+.72],[W-2.15,H-1.53],[W-3.12,H-1.53],[W-3.12,H-1.22]]
const crown=Array.from({length:15},(_,i)=>{let t=(7-i)/7;return [t*(W-3.5),H-.95*(1-Math.cos(t*Math.PI))/2]})
const skyline=[...shoulder,...crown,...shoulder.map(([x,y])=>[-x,y]).reverse()].map(([x,y])=>[x+X,y])
const span=[[l,wing+.33],[l-1.7,wing+.33],[l-1.7,wing],...skyline,[1.7,wing],[1.7,wing+.33],[0,wing+.33]]
const back=([x,h])=>[x+(x/l*(ring[2][0]-l)/ring[2][1]+(1-x/l)*ring.at(-1)[0]/ring.at(-1)[1])*.62,.62,h]
const ends=[back([0,0]).slice(0,2),back([l,0]).slice(0,2)]
const roofring=[...ends,...ring.slice(2)]
for(let [j,p] of roofring.entries()){
 const q=roofring[(j+1)%ring.length]
 split.push(p,...cut(p,q).map(t=>mix(p,q,t)))
}
for(let [j,p] of ring.entries()){
 const q=ring[(j+1)%ring.length],ts=cut(p,q),ap=ts.map(t=>mix(p,q,t))

 if(j===0){
  const holes=[portal(front,X,G, G+(large?5.86:4.73),large?5.1:3.65,'gate')]
  for(const sign of [-1,1]){
   for(const off of large?[11.7,19.75]:[12.1])holes.push(portal(front,X+sign*off,G+1.23,G+(large?5.17:4.1),large?2.56:2.76,'bay'))
   const door=rect(X+sign*(large?7.7:6.15)-.6,G,1.2,2.83)
   wrap(jamb,door.map(p=>front(p)),door.map(p=>front(p,-.24)))
   plate('stone_terracotta.7',p=>front(p,-.24),door)
   holes.push(door)
  }
  plate(C,front,[[0,0],[plan[1][0],0],[l,0],...span],holes)
  for(let t=1;t<span.length;t++)quad(trim,front(span[t]),front(span[t-1]),back(span[t-1]),back(span[t]))
  const [A,B]=ends
  const lower=[A,...cut(A,B).map(t=>mix(A,B,t)),B].map(t=>[t[0],z(t)])
  const upper=span.map(t=>{const [x,,h]=back(t);return [x,h]})
  plate(trim,([x,h])=>[x,.62,h],[...lower,...upper],[],true)
 }else{
  plate('metal_sheet.1',([t,h])=>[...mix(p,q,t),h],[[0,0],[1,0],
    ...(j===ring.length-1?[[1,wing+.33],[1-.62/p[1],wing+.33],[1-.62/p[1],z(ends[0])]]:[[1,z(q)]]),
    ...ts.reverse().map(t=>[t,z(mix(p,q,t))]),
    ...(j===1?[[.62/q[1],z(ends[1])],[.62/q[1],wing+.33],[0,wing+.33]]:[[0,z(p)]])])
 }
}
for(let i=0;i<section.length-1;i++){
 const a=stations[i-1]??-Infinity,b=stations[i]??Infinity
 const material=i===1||i===4?'glass.0':i===2||i===3?(large?'metal_sheet.2':'metal_sheet.1'):roof
 plate(material,p=>[...p,z(p)],split.filter(p=>f(p)>a-1e-7&&f(p)<b+1e-7))
}
finish('hall',C,'inferred: map hull, arch and window count from dated frontage, estimated recessed depth and divisions, unseen side finishes. Monitor sections from 20 April 2023 survey returns, interpolated at edges and along the length.','footprint')
// Independent closed mouldings embedded in the street wall.
function solid(id,c,ring,a,b){
 plate(c,a,ring,[],true)
 plate(c,b,ring)
 wrap(c,ring.map(a),ring.map(b))
 finish(id,c,'inferred: decorative profile and projection estimated from the street view.')
}
function relief(id,c,poly,d){
 solid(id,c,poly,p=>front(p,-.09),p=>front(p,d))
}
for(let s of [-1,1]){
 const suffix=s<0?'l':'r'
 const x0=s<0?.18:X+W,x1=s<0?X-W:l-.18,h=G+(large?10.32:8.2)
 const d=X+s*(large?7.7:6.15)
 relief('lintel'+suffix,edge,rect(d-.88,G+2.88,1.76,.22),.18)
 relief('plinth'+suffix,toe,rect(x0,G-.13,x1-x0,1.08),.07)
 const yz=[[-1.23,h-.26],[.07,h+.14],[.07,h+.43],[-1.23,h+.03]]
 solid('eaves'+suffix,large?'metal_sheet.3':'brick.0',yz,p=>[x0,...p],p=>[x1,...p])
 for(let i=0;i<7;i++){
  const t=x0+.48+i*(x1-x0-.96)/6
  solid('bracket'+suffix+i,'stone_terracotta.10',[[-1.15,h-.25],[.03,h-1],[.03,h+.16]],p=>[t,...p],p=>[t+.13,...p])
 }
}
const file=readBuildingFile(raw,id),fit=fitCheck(file,now)
assert(fit.fits,fit.failures.join('; '))
buildingFileSolids(raw,file,fit)
console.log(JSON.stringify(raw))

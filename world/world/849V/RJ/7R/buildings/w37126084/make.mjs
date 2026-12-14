// From the harness checkout run node /path/to/make.mjs > new-building.json
// The outline below is the joined ring for the November 2026 map.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const lib=n=>import(resolve('pipeline/lib/'+n+'.mjs'))
const {default:earcut}=await import(resolve('node_modules/earcut/src/earcut.js'))
const {readBuildingFile,fitCheck,buildingFrame}=await lib('building-file'),{buildingFileSolids}=await lib('building-draw')
const {fitRecord}=await lib('look-facade')
const now={"map_id": "w37126084", "snapshot": "unknown", "outline": [[985.695, -986.973], [1021.212, -1020.349], [1037.094, -1003.589], [1001.587, -970.213]], "stands_on": "ground", "base": {"elevation_m": 2.945, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "members": []}
const raw={
 format:'worldkit/building',version:1,
 key:{map_id:now.map_id,snapshot:'2026-11-17'},
 written:{model:'gpt-6.3-astra',date:'2026-12-13',description:'Building 262, Yerba Buena Island. DESCRIPTION.md revision 1.'},
 fit:{outline:{...fitRecord(now.outline).outline,ev:'measured: joined map footprint, all four corners'},members:now.members,stands_on:now.stands_on,base:now.base},
 frame:{origin:'e0.start',u_along:['e0']},volumes:[]
}
const vertices=[],tris=new Map(),lookup=new Map()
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
// Join the map exactly. The surveyed walls and roof move together to this
// ring. The recorded ridge is midway between the two scanned eaves.
const C='stone_terracotta.4',trim='stone_terracotta.2',edge='stone_terracotta.1'
const toe='stone_terracotta.5',roof='metal_sheet.3',jamb='stone_terracotta.6'
const gate='wood_siding.12',lights='glass.0',rail='frame.0'
const [a,b]=now.outline,l=Math.hypot(b[0]-a[0],b[1]-a[1])
const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1],u[0]]
const plan=now.outline.map(([x,y])=>[u,v].map(t=>(x-a[0])*t[0]+(y-a[1])*t[1]))
const eave=8.39,apex=12.917,band=8.07
const top=(x,h)=>[...x,h]
const middle=(j,h)=>top(mix(plan[j],plan[(j+1)%4],.5),h)
const arc=(cx,bottom,spring,r,n=16)=>[[cx-r,bottom],[cx+r,bottom],...Array.from({length:n+1},(_,i)=>[cx+r*Math.cos(i*Math.PI/n),spring+r*Math.sin(i*Math.PI/n)])]
function portal(map,cx,bottom,spring,r,type){
 const thick=type==='light'?.19:.24
 const contours=(margin,d)=>arc(cx,bottom-margin,spring,r+margin).map(p=>map(p,d))
 const contour=contours(thick,0),rim=contours(thick-.04,.075),inner=contours(0,.075)
 const recess=type==='gate'?.49:.2
 const core=contours(0,-recess)
 wrap(edge,contour,rim)
 for(let j=0;j<rim.length;j++){
  const k=(j+1)%rim.length
  quad(j===0||j===9||j===10?edge:trim,rim[j],rim[k],inner[k],inner[j])
 }
 wrap(jamb,inner,core)
 const panel=(p)=>map(p,-recess)
 const cuts=[]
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
plate(toe,flat(0),plan,[],true)
for(let j=0;j<4;j++){
 const a=plan[j],b=plan[(j+1)%4],w=Math.hypot(b[0]-a[0],b[1]-a[1])
 const map=([x,h],d=0)=>[a[0]+(b[0]-a[0])*x/w+(b[1]-a[1])*d/w,a[1]+(b[1]-a[1])*x/w-(b[0]-a[0])*d/w,h]
 const holes=[],gable=j%2===1
 if(gable){
  holes.push(portal(map,w/2,.97,4.1,2.42,'gate'))
  for(let cx of [.19*w,.81*w])holes.push(portal(map,cx,1.86,5.36,1.22,'bay'))
 }else{
  for(let k=0;k<6;k++)holes.push(portal(map,(k+.5)*w/6,1.86,5.36,1.22,'bay'))
 }
 plate(toe,map,rect(0,0,w,.65))
 plate(C,map,rect(0,.65,w,band-.65),holes)
 plate(trim,map,rect(0,band,w,.13))
 plate(roof,map,rect(0,band+.13,w,eave-band-.13))
 if(gable){
  const peak=apex-.19
  plate(C,map,[[0,eave],[w,eave],[w/2,peak]],[portal(map,w/2,8.93,9.03,1.74,'light')])
  plate(roof,map,[[0,eave],[w/2,peak],[w,eave],[w/2,apex]])
 }
}
const left=middle(3,apex),right=middle(1,apex)
quad(roof,top(plan[0],eave),top(plan[1],eave),right,left)
quad(roof,left,right,top(plan[2],eave),top(plan[3],eave))
const triangles=[],parts=[]
for(let [swatch,faces] of tris){
 if(swatch!==C)parts.push({id:'field'+parts.length,swatch,ranges:[[triangles.length,faces.length]]})
 triangles.push(...faces)
}
const hash=createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex')
raw.volumes.push({kind:'solid',id:'hall',vertices,triangles,swatch:C,parts,far:'footprint',made_by:'make.mjs sha256:'+hash,
 ev:'inferred: 2023 survey section fitted to the joined map ring. Central door, flanking openings and gable light from return recesses and prior 2022 photo notes. Trim, panes, finishes and hidden side bays estimated.'})
const file=readBuildingFile(raw,'Building 262'),fit=fitCheck(file,now)
assert(fit.fits,fit.failures.join('; '))
buildingFileSolids(raw,file,fit)
console.log(JSON.stringify(raw))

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
const now={"map_id": "w159280391", "snapshot": "unknown", "outline": [[-2381.897, -3724.031], [-2356.77, -3749.004], [-2328.763, -3721.034], [-2353.891, -3696.061], [-2355.035, -3697.193]], "base": {"elevation_m": 4.581, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "height": {"m": 32, "ev": "measured: the map's height tag"}, "levels": null, "members": [], "stands_on": "ground"}
const raw={
 format:'worldkit/building',version:1,
 key:{map_id:now.map_id,snapshot:'2026-11-17'},
 written:{model:'gpt-6.3-astra',date:'2026-12-13',description:'450 Mission. September 2026 street views and April 2023 survey. Recessed from the mapped edge on Mission.'},
 fit:{outline:{...fitRecord(now.outline).outline,ev:'measured: joined map footprint, all corners'},members:now.members,stands_on:now.stands_on,base:now.base},
 frame:{origin:'e0.start',u_along:['e0']},volumes:[]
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
const light='stone_terracotta.1',trim='stone_terracotta.2',base='stone_terracotta.5',dark='stone_terracotta.7',sash='frame.0',glass='glass.0'
const W=33.33,D=39.34
const hull=[[.15,0],[W,0],[W,D],[.15,D]]
const top=22.42,band=6.07
const arch=(x,y,w,h,cap=.4)=>[[x-w/2,y],[x+w/2,y],...Array.from({length:9},(_,i)=>[x+w/2-i*w/8,y+h-cap*(1-i/4)**2])]
function side(j){
 const a=hull[j],b=hull[(j+1)%4]
 const dx=b[0]-a[0],dy=b[1]-a[1],w=Math.hypot(dx,dy)
 return {w,map:([x,y],d=0)=>[a[0]+(x*dx+d*dy)/w,a[1]+(x*dy-d*dx)/w,y]}
}
function solid(id,poly,lo,hi,c,ev,far='none'){
 plate(c,lo,poly,[],true)
 plate(c,hi,poly)
 wrap(c,poly.map(p=>lo(p)),poly.map(p=>hi(p)))
 finish(id,c,ev,far)
}
function bar(id,j,x,z,w,h,d,c,inside=-.04){
 const {map}=side(j)
 solid(id,rect(x,z,w,h),p=>map(p,inside),p=>map(p,d),c,'inferred: estimated size and projection of observed street details.')
}
for(let layer=0;layer<2;layer++){
 const z0=layer?band:0,z1=layer?top:band
 plate(dark,flat(z0),hull,[],true)
 plate(layer?'roof.0':base,flat(z1),hull)
 for(let j=0;j<4;j++){
  const {w,map}=side(j),holes=[]
  function inset(poly,depth,colour,cuts=[],frame=sash){
   holes.push(poly)
   wrap(trim,poly.map(p=>map(p)),poly.map(p=>map(p,-depth)))
   const panel=p=>map(p,-depth)
   plate(frame,panel,poly,cuts)
   for(const cut of cuts)plate(colour,panel,cut)
  }
  if(j<2){
   const n=j?8:7,dx=(w-1.4)/n
   for(let k=0;k<n;k++){
    const x=.7+dx*(k+.5)
    if(layer){
     const width=dx*.77
     for(let r=0;r<4;r++){
      const y=band+.38+r*3.81,h=3.01
      const poly=r===3?arch(x,y,width,h+.34):rect(x-width/2,y,width,h)
      const cuts=[]
      let t=x-width/2+.085
      for(let frac of [.255,.49,.255]){
       const pane=(width-.41)*frac
       cuts.push(rect(t,y+.08,pane,1.76),rect(t,y+1.92,pane,r===3?1.03:1.01))
       t+=pane+.12
      }
      inset(poly,.19,glass,cuts,trim)
     }
    }else if(j===1&&k===4){
     const cuts=[rect(x-1.34,.57,.39,4.12),rect(x+.95,.57,.39,4.12),rect(x-.84,.57,.78,2.58),rect(x+.06,.57,.78,2.58),rect(x-.83,3.3,1.66,1.39)]
     inset(arch(x,.46,2.92,4.82,.38),.48,glass,cuts,'stone_terracotta.3')
    }else{
     const width=dx*.81,px=x-width/2
     const cuts=[rect(px+.065,3.73,width-.13,1.34)]
     for(let k=0;k<3;k++)cuts.push(rect(px+k*width/3+.06,.76,width/3-.12,2.83))
     inset(rect(px,.69,width,4.46),.24,'glass.1',cuts,dark)
    }
   }
  }
  plate(layer?light:base,p=>map(p),rect(0,z0,w,z1-z0),holes)
 }
 finish(layer?'upper':'shops',layer?light:base,'inferred: 2.1 m Mission setback and heights from survey. Bay counts, arched lobby and fenestration from the two September views. Pane divisions simplified. Blank party walls estimated.','plan')
}
for(let j=0;j<2;j++){
 const {w}=side(j)
 bar('store'+j,j,.05,5.53,w-.1,.52,.14,dark)
 bar('cap'+j,j,.08,6.11,w-.16,.18,.21,trim)
 bar('crown'+j,j,.08,21.72,w-.16,.28,.23,base)
 bar('lip'+j,j,.07,22.19,w-.14,.19,.28,dark,-.015)
}
for(let k=0;k<2;k++)bar('pier'+k,1,D/2+2.371+(k?1.56:-1.96),.58,.4,4.91,.19,dark)
bar('pediment',1,D/2+2.371-2.18,5.44,4.36,.82,.26,base,-.025)
bar('sill',1,D/2+2.371-2.04,6.28,4.08,.31,.28,dark,-.015)
// A simplified metal escape at mid-block over First.
for(let r=0;r<4;r++){
 const y=6.48+r*3.81,x=16.74
 bar('deck'+r,0,x-1.83,y,3.66,.13,1.12,base)
 bar('rail'+r,0,x-1.83,y+1,3.66,.07,1.12,dark,1.02)
 for(let k=0;k<=8;k++)bar('post'+r+'p'+k,0,x-1.81+.445*k,y+.12,.055,.91,1.11,dark,1.045)
 if(r<3){
  const {map}=side(0),a=r%2?-1.59:1.59
  solid('stair'+r,[[x+a,y+.115],[x+a+.22,y+.115],[x-a+.22,y+3.82],[x-a,y+3.82]],p=>map(p,.34),p=>map(p,.94),base,'inferred: simplified diagonal run of the photographed fire escape.')
 }
}
// Tiered roof rather than a single map-height extrusion.
for(const [name,x,y,w,d,z] of [['deck',5,4,19,30,22.6],['west',.4,19,4.3,10,25.84],['centre',12,12,10,8,25.01],['east',24.5,16,6,4,25.88],['north',8.5,28,9,4,27.17]]){
 solid(name,rect(x,y,w,d),flat(name==='deck'?22.28:22.39),flat(z),'metal_sheet.1','inferred: upper returns from the survey approximated as rectangular plant groups.','plan')
}
const file=readBuildingFile(raw,now.map_id),fit=fitCheck(file,now)
assert(fit.fits,fit.failures.join('; '))
buildingFileSolids(raw,file,fit)
console.log(JSON.stringify(raw))

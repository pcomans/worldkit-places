// Run from the harness checkout with node path/to/make.mjs w864132641 > candidate.json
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
  "id": "r304",
  "name": "Building 27",
  "now": {
   "map_id": "w864132641",
   "snapshot": "2026-11-17",
   "outline": [
    [
     814.444,
     -1331.696
    ],
    [
     814.594,
     -1332.828
    ],
    [
     814.761,
     -1336.602
    ],
    [
     815.281,
     -1344.071
    ],
    [
     827.043,
     -1343.35
    ],
    [
     831.912,
     -1338.056
    ],
    [
     832.246,
     -1337.7
    ],
    [
     831.489,
     -1325.636
    ],
    [
     824.983,
     -1325.891
    ],
    [
     824.921,
     -1324.415
    ],
    [
     831.428,
     -1324.148
    ],
    [
     831.419,
     -1323.882
    ],
    [
     830.855,
     -1312.327
    ],
    [
     819.982,
     -1312.916
    ],
    [
     819.841,
     -1312.561
    ],
    [
     819.639,
     -1312.25
    ],
    [
     819.366,
     -1312.006
    ],
    [
     819.066,
     -1311.828
    ],
    [
     818.732,
     -1311.706
    ],
    [
     818.327,
     -1311.673
    ],
    [
     817.913,
     -1311.728
    ],
    [
     817.535,
     -1311.883
    ],
    [
     817.209,
     -1312.128
    ],
    [
     816.971,
     -1312.394
    ],
    [
     816.804,
     -1312.716
    ],
    [
     816.698,
     -1313.082
    ],
    [
     816.689,
     -1313.46
    ],
    [
     816.76,
     -1313.859
    ],
    [
     816.936,
     -1314.225
    ],
    [
     817.182,
     -1314.536
    ],
    [
     817.491,
     -1314.769
    ],
    [
     817.851,
     -1314.936
    ],
    [
     818.292,
     -1315.08
    ],
    [
     819.234,
     -1315.058
    ],
    [
     819.736,
     -1315.136
    ],
    [
     819.788,
     -1316.834
    ],
    [
     815.738,
     -1317.056
    ],
    [
     816.258,
     -1326.823
    ],
    [
     819.375,
     -1326.657
    ],
    [
     819.454,
     -1328.288
    ],
    [
     818.406,
     -1328.344
    ],
    [
     818.723,
     -1334.26
    ],
    [
     817.755,
     -1334.315
    ],
    [
     817.667,
     -1331.74
    ],
    [
     817.182,
     -1330.908
    ],
    [
     816.355,
     -1330.564
    ],
    [
     815.448,
     -1330.708
    ],
    [
     814.84,
     -1331.107
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "measured: the map's height tag"
   },
   "base": {
    "elevation_m": 3.52,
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
// Work in axes down the long wing and towards the water.
const length=Math.hypot(...P[3].map((v,i)=>v-P[1][i]))
const [a,b]=P[3].map((v,i)=>(v-P[1][i])/length)
const xy=([x,y])=>[x*a-y*b,x*b+y*a], xyz=p=>[...xy(p),p[2]]
const wing=P.map(([x,y])=>[x*a+y*b,y*a-x*b])
const brown='painted_smooth.12',panel='painted_smooth.8'
const zFit=x=>7.95-.248*(x-4.92)
const rim=wing.map(([x,y],i)=>[x,y,i>=2&&i<=4?zFit(x):i===8?7.88:i===9?7.01:i>=10&&i<=12?2.96:i>=13&&i<=34?8.7:i===35?6.82:i===36||i===37?5.85:i===38?6.55:6.2])
const path=(i,j)=>rim.slice(i,j+1)
function along(index,coordinate,value,height){
 const one=rim[index],two=rim[index+1],p=mix(one,two,(value-one[coordinate])/(two[coordinate]-one[coordinate]))
 p[2]=height
 return p
}
const W=along(1,0,3.7,6.2),R=[4.92,10.85,7.95],V=[3.7,9.7,6.2],B=[-4,9.7,6.2]
const D=along(9,1,15.45,2.96),E=along(12,1,15.45,2.96)
const J=along(9,1,15.12,5.86),K=along(12,1,15.12,5.86)
const C=along(12,1,8.7,7.53),L=[-6.62,8.7,7.53],M=[-5.45,8.7,7.53]
const upper=[...path(0,1),W,...path(2,9),J,D,...path(10,12),E,K,C,...path(13,47)]
const divide=2.76
function skin(ring,base,upper){
 for(let i=0;i<ring.length;i++){
  const p=ring[i],q=ring[(i+1)%ring.length],s=wall(xyz(p),xyz(q),base)
  const w=s.w
  if(w>3.5&&Math.min(p[2],q[2])>base+2.5){
   const n=Math.floor(w/2.64)
   for(let j=0;j<n;j++){
    let x=(j+.5)*w/n
    if(!upper&&Math.abs(p[0]-rim[36][0])<.01&&j===1)s.box(rect(x-.65,.36,1.3,2.15),-.09,steel)
    else pane(s,x,base+1.06,1.37,1.23,2,1)
   }
   if(upper||Math.abs(p[0]-rim[36][0])>.01)trim(s,base+.68,stone,.09,.055)
  }
  s.end(cream)
 }
}
// Ground wall set back where a mapped footpath ends by the angled corner.
function bevel(i){
 const sum=p=>p[0]+p[1]
 return mix(rim[i],rim[i+1],(21.82-sum(rim[i]))/(sum(rim[i+1])-sum(rim[i])))
}
const lower=[...path(0,3),bevel(3),bevel(6),...path(7,47)]
plate(stone,flat(0),lower.map(xy),[],true)
plate(stone,flat(divide),lower.map(xy))
skin(lower.map(p=>[p[0],p[1],divide]),0,false)
storeSolid('arcade','plan','inferred: lower storey set back below the angled corner, estimated glazing')
plate(stone,flat(divide),upper.map(xy),[],true)
skin(upper,divide,true)
function cap(f,c=brown){
 const points=f.map(p=>p.slice(0,2))
 plate(c,p=>xyz(f[points.indexOf(p)]),points)
}
const solarFace=[rim[2],rim[3],rim[4],R]
const solar=[]
for(let i=0;i<4;i++)for(let j=0;j<9;j++){
 if(i===0&&j>6||i===1&&j>7)continue
 solar.push(rect(5.52+1.53*i,.78+j*1.13,1.48,1.08))
}
const slope=(d=0)=>p=>[...xy(p),zFit(p[0])+d]
plate(brown,slope(),solarFace.map(p=>p.slice(0,2)),solar)
for(let r of solar){
 wrap(tin,r.map(slope()),r.map(slope(.075)))
 plate(panel,slope(.075),r)
}
cap([R,...path(4,6)])
cap([R,...path(6,8)])
cap([...path(8,9),B,V,R])
cap([R,V,W,rim[2]])
cap([W,V,B,...path(38,47),...path(0,1)],tin)
cap([D,...path(10,12),E],tin)
cap([D,E,K,J],cream)
cap([J,K,C,L,rim[9]])
cap([C,rim[13],rim[34],rim[35],M,L])
cap(path(13,34),tin)
cap([M,...path(35,38)])
cap([L,M,rim[38],B,rim[9]])
storeSolid('wings','footprint','inferred: joined footprint with measured roof bands, estimated hipped return, end cap and solar field')
finish()
console.log(JSON.stringify(raw,null,1))

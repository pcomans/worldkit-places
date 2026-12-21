// Run from a harness checkout with node path/to/make.mjs w291188995 > candidate.json
// Site inputs use metres in the November 2026 joined map. Axis 0 or 1 is perpendicular to the ridge. Axis 2 is single pitch and null is level. Ground is the local entrance offset.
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
  "id": "r191",
  "axis": 1,
  "top": 3.31,
  "eave": 2.8,
  "front": 2,
  "ground": 0.026,
  "now": {
   "map_id": "w291188995",
   "snapshot": "2026-11-17",
   "outline": [
    [
     806.996,
     -1535.912
    ],
    [
     807.075,
     -1539.586
    ],
    [
     811.125,
     -1539.497
    ],
    [
     811.046,
     -1535.823
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "guess: the build's default height (no height in the map)"
   },
   "base": {
    "elevation_m": 4.228,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r217",
  "axis": 1,
  "top": 3.27,
  "eave": 2.76,
  "front": 3,
  "ground": 0.005,
  "now": {
   "map_id": "w291189040",
   "snapshot": "2026-11-17",
   "outline": [
    [
     806.82,
     -1531.594
    ],
    [
     806.837,
     -1532.416
    ],
    [
     806.899,
     -1535.268
    ],
    [
     810.949,
     -1535.179
    ],
    [
     810.87,
     -1531.506
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "guess: the build's default height (no height in the map)"
   },
   "base": {
    "elevation_m": 4.264,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r306",
  "axis": 1,
  "top": 3.24,
  "eave": 2.53,
  "front": 2,
  "ground": 0.005,
  "now": {
   "map_id": "w864160247",
   "snapshot": "2026-11-17",
   "outline": [
    [
     807.163,
     -1543.682
    ],
    [
     807.418,
     -1547.322
    ],
    [
     811.424,
     -1547.045
    ],
    [
     811.169,
     -1543.404
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "guess: the build's default height (no height in the map)"
   },
   "base": {
    "elevation_m": 4.236,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r198",
  "axis": 1,
  "top": 3.76,
  "eave": 3.27,
  "front": 0,
  "ground": 0.169,
  "now": {
   "map_id": "w291189010",
   "snapshot": "2026-11-17",
   "outline": [
    [
     497.677,
     -1573.627
    ],
    [
     501.903,
     -1576.28
    ],
    [
     503.664,
     -1573.439
    ],
    [
     499.438,
     -1570.775
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "guess: the build's default height (no height in the map)"
   },
   "base": {
    "elevation_m": 101.083,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r204",
  "axis": 0,
  "top": 3.54,
  "eave": 3.04,
  "front": 2,
  "ground": 0.029,
  "now": {
   "map_id": "w291189023",
   "snapshot": "2026-11-17",
   "outline": [
    [
     843.454,
     -1518.098
    ],
    [
     843.613,
     -1522.304
    ],
    [
     847.302,
     -1522.16
    ],
    [
     847.134,
     -1517.953
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 3,
    "ev": "measured: the map's height tag"
   },
   "base": {
    "elevation_m": 3.203,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r213",
  "axis": 1,
  "top": 3.72,
  "eave": 3.52,
  "front": 2,
  "ground": 0.246,
  "now": {
   "map_id": "w291189035",
   "snapshot": "2026-11-17",
   "outline": [
    [
     454.598,
     -1562.539
    ],
    [
     458.093,
     -1563.283
    ],
    [
     458.824,
     -1563.449
    ],
    [
     459.44,
     -1560.663
    ],
    [
     455.126,
     -1559.753
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "guess: the build's default height (no height in the map)"
   },
   "base": {
    "elevation_m": 101.273,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r214",
  "axis": null,
  "top": 3.68,
  "eave": 3.68,
  "front": 1,
  "ground": 0.074,
  "now": {
   "map_id": "w291189036",
   "snapshot": "2026-11-17",
   "outline": [
    [
     776.806,
     -1651.334
    ],
    [
     777.229,
     -1657.683
    ],
    [
     789.555,
     -1656.85
    ],
    [
     789.132,
     -1650.501
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 4,
    "ev": "measured: the map's height tag"
   },
   "base": {
    "elevation_m": 4.014,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r215",
  "axis": null,
  "top": 3.2,
  "eave": 3.2,
  "front": 0,
  "ground": 0.034,
  "now": {
   "map_id": "w291189037",
   "snapshot": "2026-11-17",
   "outline": [
    [
     461.641,
     -1550.519
    ],
    [
     464.987,
     -1551.384
    ],
    [
     465.955,
     -1547.655
    ],
    [
     462.61,
     -1546.778
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6,
    "ev": "guess: the build's default height (no height in the map)"
   },
   "base": {
    "elevation_m": 102.349,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r230",
  "axis": 0,
  "top": 8.03,
  "eave": 7.65,
  "front": 6,
  "ground": 0.284,
  "now": {
   "map_id": "w291189061",
   "snapshot": "2026-11-17",
   "outline": [
    [
     477.251,
     -1552.938
    ],
    [
     480.236,
     -1561.23
    ],
    [
     483.59,
     -1570.531
    ],
    [
     489.137,
     -1568.555
    ],
    [
     503.488,
     -1563.383
    ],
    [
     501.375,
     -1557.378
    ],
    [
     498.997,
     -1558.211
    ],
    [
     496.004,
     -1549.831
    ],
    [
     484.735,
     -1553.882
    ],
    [
     483.502,
     -1550.663
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 6.374,
    "ev": "inferred: the map's height tag, lifted by the build's never-buried net"
   },
   "base": {
    "elevation_m": 98.772,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 },
 {
  "id": "r308",
  "axis": 2,
  "top": 7.66,
  "eave": 6.91,
  "front": 1,
  "ground": 0.049,
  "now": {
   "map_id": "w864167204",
   "snapshot": "2026-11-17",
   "outline": [
    [
     801.458,
     -1686.241
    ],
    [
     802.083,
     -1695.309
    ],
    [
     833.074,
     -1693.189
    ],
    [
     832.449,
     -1684.121
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 7.115,
    "ev": "measured: trusted survey replacing default, including terrain lift"
   },
   "base": {
    "elevation_m": 3.925,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "members": []
  }
 }
]

const key=process.argv[2]
const site=sites.find(s=>s.now.map_id===key)
if(!site)throw Error('Supply a map key from '+sites.map(s=>s.now.map_id).join(', '))
const {id,axis,top,eave,front,ground,now}=site
 const title='Yerba Buena Island service estimate '+key
 const {raw,P,plate,wall,rect,mix,flat,wrap,quad,storeSolid,trim,door,vent,pane,steel,cream,grey,stone,reveal,dark,tin,white,finish}=fitted(now,title,import.meta.filename)
 const roof=['r191','r217','r204'].includes(id)?steel:['r306','r198','r214'].includes(id)?tin:white
 const a=axis===2?0:axis,X=P.map(p=>p[a]),lo=Math.min(...X),hi=Math.max(...X),mid=(lo+hi)/2
 function lift(p){return [...p,axis===null?top:top-(top-eave)*(axis===2?(p[a]-lo)/(hi-lo):Math.abs((p[a]-mid)*2/(hi-lo)))]}
 const sides=[[],[]]
 plate(cream,flat(0),P,[],true)
 for(let i=0;i<P.length;i++){
  const p=P[i],q=P[(i+1)%P.length],ridge=axis===1||axis===0
  let c=null
  if(ridge){
   sides[+(p[a]>mid)].push(p)
   if((p[a]-mid)*(q[a]-mid)<0){
    c=mix(p,q,(mid-p[a])/(q[a]-p[a]))
    sides.forEach(t=>t.push(c))
   }
  }
  const s=wall(lift(p),lift(q),0,c&&lift(c)),w=s.w
  if(id==='r213'&&i===0){
   for(const x of [1,1.94,2.88])vent(s,x,.69,.47,.67)
  }else if(id==='r213'&&i===front){
   for(const x of [w/2-1.045,w/2+.025])s.box(rect(x,.34,1.02,2.18),-.1,'painted_smooth.9',steel,.025)
   vent(s,w/2,2.68,.4,.46)
  }else if(i===front&&id==='r308'){
   for(let b=0;b<7;b++){
    const x=w*(b+.5)/7
    s.box(rect(x-1.91,.18,3.82,4.55),-.16,tin,steel,.06)
    s.box(rect(x-1.98,4.8,3.96,.16),.065,steel)
   }
  }else if(i===front){
   const d=Math.max(.16,ground+.035)
   const width=w>6?1.85:1.04
   s.box(rect((w-width)/2,d,width,2.02),-.11,steel,grey,.045)
   s.box(rect((w-width)/2-.06,d+2.08,width+.12,.11),.048,tin,steel)
   if(w>6)for(const x of [.2*w,.8*w])vent(s,x,d+1.32,1,.56)
  }else if(id==='r198'&&i===2)pane(s,w*.52,1.72,.85,.86,2,2)
  else if(id!=='r213'&&(i+P.length-front)%P.length===1&&w>2.3)vent(s,w*.5,Math.max(eave-1.1,1.4),Math.min(w*.36,1.25),.55)
  if(w>.8&&!(i===front&&eave<2.65)&&!(id==='r308'&&i===3))trim(s,eave-.2,grey,.13,.035)
  s.end(cream)
 }
 if(id==='r214'){
  const caps=[7.68,9.68,11.47].map(y=>rect(1.13,y-.3,1.22,.6))
  plate(roof,lift,P,caps)
  for(let cap of caps){
   wrap(tin,cap.map(lift),cap.map(flat(5.2)))
   plate(white,flat(5.2),cap)
  }
 }else for(const face of (axis===0||axis===1?sides:[P]))plate(roof,lift,face)
 storeSolid('utility','footprint','inferred: measured roof bands on joined map outline. Low confidence walls, openings, details and finishes. See notes.md.')
 finish()
console.log(JSON.stringify(raw,null,1))

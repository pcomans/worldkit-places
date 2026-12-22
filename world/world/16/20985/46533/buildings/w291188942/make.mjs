// Run from the harness checkout with node path/to/make.mjs w291188942 > candidate.json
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
return {plane,raw, P, plate, wall, rect, mix, flat, wrap, quad, tri, storeSolid, trim, pane, door, block, vent, H, green, steel, cream, grey, stone, C, reveal, f, g, dark, blue, tin, white,finish}
}

const sites=[
 {
  "id": "r184",
  "name": "Quarters A",
  "now": {
   "map_id": "w291188942",
   "outline": [
    [
     720.019,
     -1743.203
    ],
    [
     720.107,
     -1748.131
    ],
    [
     722.924,
     -1748.087
    ],
    [
     722.924,
     -1752.138
    ],
    [
     740.973,
     -1751.905
    ],
    [
     740.885,
     -1747.265
    ],
    [
     738.244,
     -1747.298
    ],
    [
     738.156,
     -1742.892
    ],
    [
     736.483,
     -1742.903
    ],
    [
     736.483,
     -1738.241
    ],
    [
     735.162,
     -1738.264
    ],
    [
     735.25,
     -1742.914
    ],
    [
     733.753,
     -1742.936
    ],
    [
     733.753,
     -1742.393
    ],
    [
     734.898,
     -1742.37
    ],
    [
     734.898,
     -1739.884
    ],
    [
     733.665,
     -1739.906
    ],
    [
     733.665,
     -1738.708
    ],
    [
     734.81,
     -1738.685
    ],
    [
     734.81,
     -1733.835
    ],
    [
     733.401,
     -1733.846
    ],
    [
     733.401,
     -1730.083
    ],
    [
     735.69,
     -1730.061
    ],
    [
     735.602,
     -1720.527
    ],
    [
     727.59,
     -1720.627
    ],
    [
     727.679,
     -1728.685
    ],
    [
     726.094,
     -1728.707
    ],
    [
     726.182,
     -1734.812
    ],
    [
     728.559,
     -1734.778
    ],
    [
     728.647,
     -1738.108
    ],
    [
     724.861,
     -1738.153
    ],
    [
     724.949,
     -1743.147
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 5,
    "ev": "measured: the map's height tag"
   },
   "base": {
    "elevation_m": 35.631,
    "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"
   },
   "snapshot": "2026-11-17",
   "members": []
  }
 },
 {
  "id": "r187",
  "name": "Quarters 9",
  "now": {
   "map_id": "w291188963",
   "outline": [
    [
     672.67,
     -1521.882
    ],
    [
     672.758,
     -1526.855
    ],
    [
     674.607,
     -1526.822
    ],
    [
     674.607,
     -1527.488
    ],
    [
     677.688,
     -1527.432
    ],
    [
     677.688,
     -1527.71
    ],
    [
     680.594,
     -1527.643
    ],
    [
     680.682,
     -1530.285
    ],
    [
     684.643,
     -1530.196
    ],
    [
     684.643,
     -1527.543
    ],
    [
     687.725,
     -1527.488
    ],
    [
     687.637,
     -1523.703
    ],
    [
     689.486,
     -1523.669
    ],
    [
     689.398,
     -1518.497
    ],
    [
     687.549,
     -1518.53
    ],
    [
     687.461,
     -1514.723
    ],
    [
     674.343,
     -1514.99
    ],
    [
     674.519,
     -1521.838
    ]
   ],
   "stands_on": "ground",
   "height": {
    "m": 8,
    "ev": "measured: the map's height tag"
   },
   "base": {
    "elevation_m": 45.747,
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
const {plane,raw,P,plate,wall,rect,mix,flat,wrap,quad,tri,storeSolid,trim,vent,pane,steel,cream,grey,stone,reveal,dark,tin,white,finish,block,door}=fitted(now,name,import.meta.filename)
const historic=id==='r184'
const color=historic?'brick.0':steel
const Q=P.map(p=>[...p])
const Z=historic?[3.84,3.84,3.86,3.86,5.85,7.15,7.18,4.4,5.29,5.25,6.25,6.4,7.97,7.98,6.67,6.6,7.98,7.99,6.3,3.63,3.63,5.2,4.7,4.69,3.67,3.66,3.68,3.67,3.63,3.7,3.6,3.82]:[3.64,3.64,3.73,3.73,3.88,3.88,4.88,4.92,6.12,6.68,5.1,5.78,5.79,5.78,5.78,4.54,3.7,3.7]
const edge=new Map()
if(historic){
 Q[3][0]=Q[4][0]=7.48;Q[4][1]=Q[5][1]
 Q[7]=[1.35,18.14]
 Q[22][1]=Q[23][1]=15.09
}
const rim=Q.map((p,i)=>[...p,Z[i]])
function add(i,k,t,z){
 const p=mix(rim[i],rim[(i+1)%rim.length],t)
 p[2]=z
 if(!edge.has(i))edge.set(i,[])
 edge.get(i).push(p)
 return p
}
function cross(i,k,x,z){return add(i,k,(x-rim[i][k])/(rim[(i+1)%rim.length][k]-rim[i][k]),z)}
const path=(a,b)=>rim.slice(a,b+1)
function cap(points,mat=color){
 const ring=points.map(p=>p.slice(0,2))
 plate(mat,p=>points[ring.indexOf(p)],ring)
}
const uv=p=>p.slice(0,2)
function slab(id,polygon,z,swatch){
 raw.volumes.push({kind:'prism',id,plan:{polygon},z,swatch,ev:'inferred: shaded porch and posts estimated from the agency gallery photograph'})
}
if(historic){
 // Reserve the roadside margin. Both edges below are clear of the mapped path.
 const L=cross(3,1,6.9,3.86),A=cross(3,1,7.6,5.85),B=cross(3,1,10.65,5.85),C=cross(3,1,13.4,8.21),D=cross(3,1,16.15,5.85)
 const E=cross(4,0,5.73,8.77),F=[5.73,13.4,8.77],G=[5.73,7.6,8.68]
 const H=[1.02,7.6,4.03],I=[1.02,10.42,5.22],J=[1.02,13.4,8.05],K=[1.02,16.14,5.18]
 const T=cross(7,1,16.99,4.3)
 // Split the original corner so the upper projection also stays back.
 T[0]=1.35
 const N=cross(23,1,12.9,6.02),O=cross(25,1,7.31,3.65)
 const R=[-14.38,12.9,6.07],S=[-12.88,12.9,5.22],U=[-12.88,7.31,3.65]
 const M=cross(18,0,-5.2,3.68)
 cap([...path(0,3),L,H,...path(30,31)],tin)
 cap([H,L,A,G])
 cap([A,B,F,G])
 cap([F,B,C])
 cap([F,C,D])
 cap([F,D,rim[4],E])
 cap([F,E,rim[5],rim[6],rim[7],T,K])
 cap([F,K,J])
 cap([F,J,I,G])
 cap([G,I,H])
 cap([K,T,...path(8,11)])
 cap([K,rim[11],rim[12],J])
 cap([J,rim[12],rim[13],rim[16],rim[17],rim[29],H,I])
 cap(path(13,16))
 cap([rim[17],rim[18],M,rim[29]])
 cap([M,rim[19],rim[20],rim[21],S,U,rim[27],rim[28],rim[29]],tin)
 cap([S,rim[21],rim[22],rim[23],N,R])
 cap([R,N,rim[24],rim[25]])
 cap([R,rim[25],O,U,S])
 cap([U,O,rim[26],rim[27]],tin)
 cap([H,rim[29],rim[30]],tin)
 slab('porch',rect(7.48,2.82,1.48,17.89),[3.45,3.69],white)
 for(let i=0;i<8;i++)slab('column'+i,rect(8.66,3.05+2.46*i,.17,.17),[0,3.45],white)
}else{
 const L=cross(5,1,6.71,4.27),A=cross(7,1,10.11,7.31),B=cross(12,0,-.5,7.35)
 const C=cross(15,1,11.24,4.54),D=cross(15,1,6.71,4.0)
 const E=[-.5,6.71,4.45],F=[-.5,11.24,8],G=[-3.13,8.11,5.65],H=[2.1,8.11,5.65]
 cap([...path(0,5),L,E,D,rim[16],rim[17]],tin)
 cap([L,rim[6],H,E])
 cap([H,rim[6],rim[7],A,F])
 cap([F,A,rim[8],rim[9],rim[10],rim[11]])
 cap([F,rim[11],rim[12],B])
 cap([F,B,rim[13],rim[14]])
 cap([F,rim[14],rim[15],C])
 cap([F,C,D,G])
 cap([D,E,G])
 cap([E,H,F,G])
}
const panePair=(s,x,y,h=1.48)=>{
 pane(s,x,y,.89,h,2,2,dark)
 if(historic)for(const i of [-.8,.5])s.box(rect(x+i,y,.3,h),-.044,steel)
}
const o=Q.length
plate(white,flat(0),historic?[...Q.slice(0,8),uv(edge.get(7)[0]),...Q.slice(8)]:Q,[],true)
for(let i=0;i<o;i++){
 const a=rim[i],b=rim[(i+1)%o]
 if(historic&&i===7){
  const t=edge.get(7)[0]
  wall(a,t,0).end(white)
  wall(t,b,0).end(white)
  continue
 }
 const w=Math.hypot(a[0]-b[0],a[1]-b[1])
 const shape=[[0,0],[w,0],[w,b[2]],...(edge.get(i)??[]).slice().reverse().map(p=>[Math.hypot(p[0]-a[0],p[1]-a[1]),p[2]]),[0,a[2]]]
 const s={w,...plane(([u,h],d=0)=>[a[0]+(b[0]-a[0])*u/w+d*(b[1]-a[1])/w,a[1]+(b[1]-a[1])*u/w-d*(b[0]-a[0])/w,h],shape)}
 if(historic&&i===3){
  for(const x of [1.8,4.65,7.59,13.56,16.42])panePair(s,x,1.41)
  s.box(rect(9.73,.58,1.54,2.35),-.09,white,grey)
  panePair(s,10.62,5.11,1.31)
 }else if(historic&&i===23)pane(s,w*.44,2.14,1,1.13,2,2)
 else if(historic&&[0,4,8,22,24,26,30].includes(i)){
  for(let n=0;n<Math.floor(w/3);n++)panePair(s,(n+.5)*w/Math.floor(w/3),i===24?1.86:1.52,1.23)
 }else if(!historic&&w>2.8){
  const n=Math.max(1,Math.floor(w/2.94))
  for(let k=0;k<n;k++){
   if(i===0&&k===0)s.box(rect(w/2-.59,.58,1.18,2.17),-.08,steel)
   else panePair(s,(k+.5)*w/n,1.5,1.37)
  }
  if(i===12||i===7)panePair(s,w/2,4.41,1.2)
 }
 s.end('wood_siding.0')
}
storeSolid('quarters',historic?'plan':'footprint','inferred: crossing ridges per clipped survey. Wall articulation and openings estimated. See notes.md.')
finish()
console.log(JSON.stringify(raw,null,1))

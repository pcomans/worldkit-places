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
const now={"map_id": "w291189336", "snapshot": "unknown", "outline": [[-145.525, -616.822], [-141.81, -623.815], [-134.89, -620.174], [-132.565, -624.547], [-131.518, -623.992], [-121.798, -642.317], [-107.315, -634.692], [-117.123, -616.212], [-115.881, -615.557], [-118.188, -611.206], [-111.752, -607.821], [-115.467, -600.828], [-121.851, -604.18], [-123.488, -601.083], [-124.782, -601.76], [-127.309, -596.999], [-141.88, -604.657], [-139.353, -609.43], [-140.26, -609.907], [-138.543, -613.148]], "stands_on": "ground", "base": {"elevation_m": 3.534, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "height": {"m": 10, "ev": "measured: the map's height tag"}, "members": []}
const raw={
 format:'worldkit/building',version:1,
 key:{map_id:now.map_id,snapshot:'2026-11-17'},
 written:{model:'gpt-6.3-astra',date:'2026-12-13',description:'Building 187, Treasure Island Chapel. DESCRIPTION.md revision 1.'},
 fit:{outline:{...fitRecord(now.outline).outline,ev:'measured: joined map footprint, all 20 corners'},members:now.members,stands_on:now.stands_on,base:now.base},
 frame:{origin:'e4.start',u_along:['e4']},volumes:[]
}
const [x0,y0]=now.outline[4],dx=now.outline[5][0]-x0,dy=now.outline[5][1]-y0,L=Math.hypot(dx,dy)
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
// Metres in the frame of the nave. Its main ridge uses the map height.
// Additional belfry and cross heights are estimates from dated street views.
const E=4.38,W=3.56,T=now.height.m,G=6.17,mid=8.18
const metal='metal_sheet.1',edge='metal_sheet.3',fr='frame.1',grey='smooth_panel.3',door='smooth_panel.8',pane='glass.0'
const heights=P.map((_,i)=>[4,5,6,7,14,15,16,17].includes(i)?E:W)
const wallTop=P.map((p,i)=>[...p,heights[i]])
const center=(i,z)=>[...mix(P[i],P[i+1],.5),z]
const peaks={0:center(0,G),5:center(5,T),10:center(10,G)}
function wall(a,b,bottom,apex=null){
 const w=Math.hypot(a[0]-b[0],a[1]-b[1])
 const ring=[[0,bottom],[w,bottom],[w,b[2]]]
 if(apex)ring.push([w/2,apex[2]])
 ring.push([0,a[2]])
 return {w,...plane(([u,h],d=0)=>[a[0]+(b[0]-a[0])*u/w+d*(b[1]-a[1])/w,a[1]+(b[1]-a[1])*u/w-d*(b[0]-a[0])/w,h],ring)}
}
const circle=(x,y,r)=>Array.from({length:16},(_,k)=>[x+r*Math.cos(Math.PI*k/8),y+r*Math.sin(Math.PI*k/8)])
function lights(s,x,z,w,h,n,material=pane){
 const bay=s.cut(rect(x,z,w,h),-.13,.045,reveal),l=(w-.16)/n
 for(let j=0;j<n;j++){
  const u=x+.127+j*l
  bay.box(rect(u,z+.11,l-.094,h*.705-.15),-.055,material,fr)
  bay.box(rect(u,z+h*.705+.055,l-.094,h*.295-.155),-.055,material,fr)
 }
 bay.end(white)
 s.box(rect(x-.04,z-.083,w+.08,.067),.078,white,reveal)
}
function steps(s,x,w){
 let slab=s.cut(rect(x,.035,w,.67),.47,0,metal)
 for(let j=1;j<=3;j++){
  const next=slab.cut(rect(x+.016*j,.035+.017*j,w-.032*j,.67-.18*j),.273,0,metal)
  slab.end('smooth_panel.2');slab=next
 }
 slab.end('smooth_panel.2')
}
function trim(s,w,z){
 s.box(rect(.048,z-.184,w-.096,.142),.243,white,reveal)
}
function rake(s,w,a,h){
 const k=(h-a)*2/w
 const zig=[[.053,a-.204],[w/2,h-.204-k*.053],[w-.053,a-.204],[w-.053,a-.045],[w/2,h-.045-k*.053],[.053,a-.045]]
 s.box(zig,.221,white,fr)
}
function naveFront(s,w){
 const m=w/2
 // Paired timber doors with round lights below a shallow porch.
 steps(s,m-2.03,4.06)
 const recess=s.cut(rect(m-1.015,.74,2.03,2.74),-.31,.073,reveal)
 for(const u of [m-.903,m+.016]){
  const leaf=recess.cut(rect(u,.838,.887,2.517),.038,0,door)
  for(let k=1;k<=5;k++)leaf.box(rect(u+k*.145,1.013,.019,1.323),-.017,'glass.3',door)
  leaf.box(circle(u+.444,2.75,.195),-.042,dark,tin)
  leaf.end(door)
 }
 recess.end(white)
 for(let sign of [-1,1]){
  lights(s,m+sign*1.47-.36,1.58,.72,2.57,2)
  lights(s,m+sign*5.93-.326,1.78,.652,1.42,1)
  s.box(rect(m+sign*2.03-.097,.733,.194,3.55),.689,white,C)
  s.box(rect(m+sign*2.46-.055,3.42,.11,.32),.103,metal,tin)
 }
 s.box(rect(m-2.67,4.31,5.34,.155),1.16,white,reveal)
 // Peaked, white-mullioned lights. Narrow lower sidelights and an
 // elongated central field with a restrained rectilinear grille.
 for(let k=-4;k<=4;k++){
  const a=m+(k-.5)*.45+.031,b=m+(k+.5)*.45-.031
  const upper=x=>T-.425-Math.abs(x-m)*2*(T-E)/w
  const z=Math.abs(k)<=1?8.06:Math.abs(k)===2?6.34:6.25
  s.box([[a,z],[b,z],[b,upper(b)],[a,upper(a)]],-.147,pane,white)
  if(Math.abs(k)>1)s.box(rect(a,Math.abs(k)===2?5.22:5.48,b-a,z-(Math.abs(k)===2?5.22:5.48)-.097),-.148,'glass.2',fr)
 }
 const lancet=s.cut(rect(m-.629,4.99,1.258,2.964),-.115,.033,fr)
 lancet.grid(m-.553,5.09,1.106,2.78,5,9,-.046,()=>dark,.03,.032,tin)
 lancet.end(reveal)
 for(let d of [-1,1])for(let x of [.677,1.13,2.02]){
  const z=4.58
  s.box(rect(m+x*d-.024,z,.048,T-.52-z-x*2*(T-E)/w),.112,white,fr)
 }
 rake(s,w,E,T)
}
plate(C,flat(0),P,[],true)
for(let i=0;i<20;i++){
 const s=wall(wallTop[i],wallTop[(i+1)%20],0,peaks[i]),w=s.w
 if(i===5)naveFront(s,w)
 if(i===4||i===6){
  const pitch=3.34
  for(let j=0;j<4;j++)lights(s,w/2+(j-1.5)*pitch-1.23,1.60,2.46,2.39,3)
  trim(s,w,E)
 }
 if(i===15){
  for(let [u,n] of [[2.53,2],[w/2,3],[w-2.53,2]])lights(s,u-.56*n,1.76,n*1.12,2.28,n,'glass.5')
  trim(s,w,E)
  for(let x of [1.8,7.9,14.16])s.box(rect(x,.69,.36,.17),-.048,grey,reveal)
 }
 if([1,9,11,19].includes(i)){
  const x=i===19?w-1.95:(i===11?2.97:.84)
  if(i!==19)lights(s,x,1.68,3.52,1.58,4,'glass.5')
  if(i===19)lights(s,x,1.68,1.68,1.58,2,'glass.5')
  if(i===11){
   steps(s,.33,2.29)
   s.grid(.56,.775,1.83,2.28,2,3,-.21,()=>pane,.095,.08,white)
  }
  trim(s,w,W)
 }
 if(i===2){
  steps(s,.3,2.2)
  s.grid(.495,.777,1.81,2.29,2,3,-.26,()=>pane,.115,.076,white)
 }
 if(i===0||i===10){
  rake(s,w,W,G)
  lights(s,w/2-1.185,1.54,2.37,1.72,3)
  s.grid(w/2-.31,4.97,.62,.42,1,3,-.08,()=>grey,.054,.04,white)
 }
 if(![2,5,11].includes(i)&&w>2)s.box(rect(.087,.132,w-.174,.36),.041,metal,reveal)
 s.end()
}
// The two pitched nave faces meet the lower transepts in valleys.
// All surfaces meet at exactly the same vertices, including the rear hip.
const ax=-12.5,bx=-5.42,cy=mid-3.54,ey=mid+3.54
const zCorner=T-(T-E)*3.54/mid
const belfry=[[ax,cy,zCorner],[bx,cy,zCorner],[bx,mid,T],[bx,ey,zCorner],[ax,ey,zCorner],[ax,mid,T]]
const ventPeak=[-15,mid,T],hip=[]
function slope(...points){
 const a=points.map(p=>typeof p==='number'?wallTop[p]:p)
 const xy=a.map(([x,y])=>[x,y])
 plate(roof,q=>a[xy.indexOf(q)],xy)
}
for(const east of [false,true]){
 const [a,b,c,d,e,h,k,l,j]=east?[11,10,9,8,7,6,15,14,13]:[0,1,2,3,4,5,16,17,18]
 const start=wallTop[e],finish=wallTop[l],peak=peaks[east?10:0]
 const rootForward=mix(start,finish,.306),rootRear=mix(start,finish,.78)
 const joint=[-8.96,east?2*mid-2.61:2.61,G]
 const front=belfry[east?3:1],back=belfry[east?4:0]
 const gablet=[-15,east?mid+1.48:mid-1.48,T-1.48*(T-E)/mid]
 hip.push(gablet)
 slope(e,h,peaks[5],belfry[2],front,joint,rootForward)
 slope(rootRear,joint,front,back,belfry[5],ventPeak,gablet,k,l)
 slope(peak,b,c,rootForward,joint)
 slope(peak,joint,rootRear,east?12:19,a)
 slope(c,d,e,rootForward)
 slope(rootRear,l,j,east?12:19)
}
slope(16,hip[0],hip[1],15)
const vent=wall(hip[1],hip[0],hip[0][2],ventPeak)
for(let j=0;j<4;j++){
 const w=1.945-.427*j
 vent.box(rect(1.48-w/2,hip[0][2]+.106+.178*j,w,.086),-.048,tin,white)
}
vent.end(white)
// The rear plane of the square belfry is blank. The long flanks have
// banks of vertical slots divided into three louvred groups.
// Tower shoe and belfry have closed, opposite contact faces at the nave ridge.
// Keeping the upper tower separate also gives it its own far-level volume.
const hash=createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex')
function storeSolid(id,far,evidence){
 const triangles=[],parts=[]
 for(const [swatch,faces] of tris){
  if(swatch!==C)parts.push({id:'field'+parts.length,swatch,ranges:[[triangles.length,faces.length]]})
  triangles.push(...faces)
 }
 raw.volumes.push({kind:'solid',id,vertices:vertices.slice(),triangles,swatch:C,parts,far,made_by:'make.mjs sha256:'+hash,ev:evidence})
 lookup.clear();vertices.length=0;tris.clear()
}
const lip=13.28, split=10.14
const seat=rect(ax,cy,bx-ax,ey-cy)
for(const i of [0,1,3,4]){
 const a=belfry[i],b=belfry[(i===1?3:i===4?0:i+1)]
 const w=Math.hypot(b[0]-a[0],b[1]-a[1])
 const outline=[[0,zCorner]]
 if(i===1||i===4)outline.push([w/2,T])
 outline.push([w,zCorner],[w,split],[0,split])
 const face=plane(([u,z],d=0)=>[a[0]+(b[0]-a[0])*u/w+d*(b[1]-a[1])/w,a[1]+(b[1]-a[1])*u/w-d*(b[0]-a[0])/w,z],outline)
 if(i===0||i===3){
  for(let j=-1;j<=1;j++){
   const x=w/2+j*.96-.375
   face.grid(x,8.16,.75,1.89,1,9,-.20,()=>dark,.068,.046,grey)
  }
 }
 for(let x of [.12,w-.195])face.box(rect(x,8.05,.075,2),.063,white,reveal)
 face.end()
}
plate(C,flat(split),seat)
storeSolid('chapel','footprint','inferred: exact joined footprint and tagged 10 m ridge. September 2025 front and rear views, June 2026 rear, 2023 side studies and earlier door details. Wing heights, steps, mullions and recesses estimated from photographs.')
plate(C,flat(split),seat,[],true)

for(const i of [0,1,3,4]){
 const a=belfry[i],b=belfry[(i===1?3:i===4?0:i+1)]
 const w=Math.hypot(b[0]-a[0],b[1]-a[1])
 const outline=rect(0,split,w,lip-split)
 const face=plane(([u,z],d=0)=>[a[0]+(b[0]-a[0])*u/w+d*(b[1]-a[1])/w,a[1]+(b[1]-a[1])*u/w-d*(b[0]-a[0])/w,z],outline)
 if(i===0||i===3){
  for(let j=-1;j<=1;j++){
   const x=w/2+j*.96-.375
   const bay=face.cut(rect(x,10.22,.75,2.71),-.156,.044,reveal)
   for(let a=0;a<2;a++){
    const z=10.312+a*1.29
    bay.grid(x+.081,z,.588,1.2,1,7,-.05,()=>dark,.032,.046,grey)
   }
   bay.end(white)
  }
 }
 for(let x of [.12,w-.195])face.box(rect(x,10.22,.075,2.82),.063,white,reveal)
 face.box(rect(.044,13.088,w-.088,.148),.097,white,reveal)
 face.end()
}
const square=(w,z)=>rect(-8.96-w/2,mid-w/2,w,w).map(flat(z))
const top=square(7.08,lip),curb=square(5.29,lip),rim=square(5.29,13.8),eaves=square(5.98,13.87),cap=square(5.98,13.99)
wrap(white,top,curb);wrap(C,curb,rim);wrap(reveal,rim,eaves);wrap(tin,eaves,cap)
// Folded standing seams are geometry in this metal cap.
const tip=square(.28,15.92)
for(let i=0;i<4;i++){
 const j=(i+1)%4,next=(r,t)=>mix(r[i],r[j],t)
 const folds=[]
 for(let m=1;m<7;m++){
  const p=m/7
  folds.push({t:p-.008,h:0},{t:p,h:.062},{t:p+.008,h:0})
 }
 const edgePoints=(r,scale)=>[r[i],...folds.map(({t,h})=>{const p=next(r,t);p[2]+=scale*h;return p}),r[j]]
 const lower=edgePoints(cap,1),upper=edgePoints(tip,.28)
 // Rib ends fold back down into unbroken cap and cross curb edges.
 const lowerIn=lower.map(p=>mix(p,[-8.96,mid,15.98],.032)),upperIn=upper.map((p,k)=>mix(p,lower[k],.056))
 for(let m=0;m<lower.length-1;m++){
  quad(m%3===0?metal:tin,lowerIn[m],lowerIn[m+1],upperIn[m+1],upperIn[m])
  tri(tin,cap[i],lowerIn[m+1],lowerIn[m])
  tri(tin,tip[j],upperIn[m],upperIn[m+1])
 }
 tri(tin,cap[i],cap[j],lowerIn.at(-1));tri(tin,tip[j],tip[i],upperIn[0])
}
const post=square(.122,15.92)
plate(edge,flat(15.92),tip.map(p=>p.slice(0,2)))
storeSolid('belfry','bounds','inferred: rear camera geometry and September 2025 and June 2026 views. Tower corners, louvres, cap outlines and seams estimated from the photographs.')
plate(edge,flat(15.92),post.map(p=>p.slice(0,2)),[],true)
const baseX=-8.96,baseY=mid
const outline=[[-.061,15.92],[.061,15.92],[.061,17.44],[.73,17.44],[.73,17.55],[.061,17.55],[.061,18.2],[-.061,18.2],[-.061,17.55],[-.73,17.55],[-.73,17.44],[-.061,17.44]]
const xf=(x)=> ([y,z])=>[baseX+x,baseY+y,z]
const qa=xf(.061),qb=xf(-.061)
plate(edge,qa,outline);plate(edge,qb,outline,[],true)
for(let k=1;k<outline.length;k++){
 const a=outline[k],b=outline[(k+1)%outline.length]
 quad(edge,qa(b),qa(a),qb(a),qb(b))
}
storeSolid('cross','none','inferred: the apex cross seen against the sky in 2023, September 2025 and June 2026. Height estimated from the September view.')
const file=readBuildingFile(raw,'Chapel'),fit=fitCheck(file,now)
assert(fit.fits,fit.failures.join('; '))
buildingFileSolids(raw,file,fit)
console.log(JSON.stringify(raw))

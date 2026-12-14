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
const now={"map_id": "w34313540", "snapshot": "unknown", "outline": [[349.642, -464.173], [378.925, -519.381], [392.959, -545.831], [403.419, -540.304], [403.868, -541.147], [409.767, -538.039], [414.089, -546.142], [491.514, -505.196], [486.865, -496.472], [493.116, -493.165], [492.262, -491.578], [500.204, -487.426], [512.723, -480.645], [470.841, -400.83], [451.138, -411.607], [450.416, -410.197], [407.266, -433.728], [408.279, -435.615], [405.743, -436.936], [405.373, -440.854], [404.361, -442.852], [403.014, -444.339], [401.244, -445.493], [399.175, -446.159], [396.904, -446.237], [395.116, -445.837], [392.184, -444.15], [389.587, -445.538], [388.601, -443.684]], "stands_on": "ground", "base": {"elevation_m": 2.247, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "height": {"m": 20, "ev": "measured: the map's height tag"}, "members": []}
const raw={
 format:'worldkit/building',version:1,
 key:{map_id:now.map_id,snapshot:'2026-11-17'},
 written:{model:'gpt-6.3-astra',date:'2026-12-13',description:'Building 3, Palace of Fine and Decorative Arts. DESCRIPTION.md revision 1.'},
 fit:{outline:{...fitRecord(now.outline).outline,ev:'measured: joined map footprint, all 29 corners'},members:now.members,stands_on:now.stands_on,base:now.base},
 frame:{origin:'e0.start',u_along:['e0','e1']},volumes:[]
}
const [x0,y0]=now.outline[0],dx=now.outline[2][0]-x0,dy=now.outline[2][1]-y0,L=Math.hypot(dx,dy)
const P=now.outline.map(([x,y])=>[((x-x0)*dx+(y-y0)*dy)/L,((y-y0)*dx-(x-x0)*dy)/L])
const vertices=[],tris=new Map(),lookup=new Map()
const C='painted_smooth.1',roof='painted_smooth.6',reveal='painted_smooth.2',f='glass.0',g='glass.4',dark='glass.2',blue='painted_smooth.8',tin='metal_sheet.2',white='painted_smooth.0'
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
// The low shell follows the map at every turn, including the round indentation
// on the north flank. Its roof has one opening for the raised hall.
const low=9.55, spring=15.6, peak=now.height.m, N=40
const Z=j=>spring+(peak-spring)*(1-((2*j-N)/N)**2)
const Q=[[6,12.5],[12,12.5],[80,12.5],[86,12.5],[86,18.7],[83,18.7],
 [83,106.8],[86,106.8],[86,113],[80,113],[12,113],[6,113],[6,106.8],[9,106.8],[9,18.7],[6,18.7]]
const silver='metal_sheet.1',jamb='painted_smooth.5',slate='glass.5',steel='metal_sheet.3'
function facade(a,b,bottom,top,arch=false){
 const w=Math.hypot(a[0]-b[0],a[1]-b[1])
 const ring=[[0,bottom],[w,bottom]]
 if(arch)for(let j=N;j>=0;j--)ring.push([w*j/N,Z(j)])
 else ring.push([w,top],[0,top])
 return {w,...plane(([u,h],d=0)=>[a[0]+(b[0]-a[0])*u/w+d*(b[1]-a[1])/w,
  a[1]+(b[1]-a[1])*u/w-d*(b[0]-a[0])/w,h],ring)}
}
function opening(s,x,z,w,h){
 const bay=s.cut(rect(x,z,w,h),-.27,.075,reveal)
 bay.grid(x+.14,z+.14,w-.28,h-.28,4,4,-.1,(a,b)=>b===3?g:slate,.065,.058,tin)
 bay.end(f)
}
function entrance(s,w){
 // ENE apron elevation. Recessed shutter in a blue surround and raised
 // signboard. Its panels are closed, without a route into the building.
 const m=w/2
 const portal=s.cut(rect(m-7.45,.24,14.9,5.52),.29,.045,tin)
 const aperture=portal.cut(rect(m-3.5,.46,7,4.99),-.79,.145,steel)
 aperture.grid(m-3.26,.70,6.52,4.51,1,13,-.11,()=>dark,.08,.049,dark)
 aperture.end(steel)
 portal.box(rect(m-6.43,1.13,1.72,2.91),-.085,blue,tin,.055)
 portal.box(rect(m-6.07,4.31,.5,.26),.042,white,tin)
 for(let j=0;j<4;j++)portal.box(rect(m+4.06+j*.79,1,.05,4.18),.05,tin,blue)
 portal.end(blue)
 s.box(rect(m-7.76,5.85,15.52,.39),.49,tin,steel)
 const raised=s.cut(rect(m-5.1,6.31,10.2,3.13),.245,.065,reveal)
 raised.box(rect(m-3.75,7.31,7.5,1.72),.07,white,silver,.05)
 raised.end(C)
 for(let flank of [0,1]){
  let x=flank?m+7.62:.09,span=m-7.71
  s.box(rect(x,.12,span,2.19),.045,'painted_smooth.4',reveal)
  s.box(rect(flank?m+5.29:.06,9.03,m-5.35,.39),.44,C,reveal)
  s.box(rect(flank?m+5.29:.06,8.88,m-5.35,.085),.17,tin,reveal)
  const pipe=flank?w-7:14
  s.box(rect(pipe,2.78,.12,5.95),.12,tin,reveal)
  s.box(rect(pipe-.13,2.37,.38,.35),.19,jamb,tin)
 }
}
plate(C,flat(0),P,[],true)
plate(silver,flat(low),P,[Q])
for(let i=0;i<P.length;i++){
 const s=facade(P[i],P[(i+1)%P.length],0,low),w=s.w
 if(i===12)entrance(s,w)
 if(i===6){
  // Historical industrial wing, east-end loading bays and punch windows.
  for(let j=0;j<9;j++)opening(s,3.39+7.31*j,2.82,2.42,2.85)
  const dock=s.cut(rect(w-15,.24,13.64,6.43),-.29,.12,reveal)
  dock.box(rect(w-13.55,.61,3.18,4.21),-.31,steel,tin,.13)
  dock.grid(w-8.92,.61,6.75,5.02,6,7,-.35,(x,y)=>y===3?slate:silver,.13,.073,tin)
  dock.end('painted_smooth.4')
  s.box(rect(w-15.17,6.82,14.15,.21),.42,white,reveal)
  s.box(rect(.15,9.09,w-.3,.29),.27,white,reveal)
 }
 if(i===7||i===5||i===8||i===4){
  for(let j=0;j<2;j++)opening(s,.6+j*(w/2),3.33,w/2-1.27,2.49)
 }
 if(i===10){
  s.box(rect(2.65,.37,1.8,2.97),-.25,tin,steel,.13)
  s.box(rect(2.39,3.48,2.36,.19),.65,white,reveal)
 }
 if([0,13,15,28].includes(i)){
  s.box(rect(.18,8.96,w-.36,.36),.33,C,reveal)
  s.box(rect(.19,.22,w-.38,.65),.06,silver,reveal)
 }
 s.end()
}
// Four shoulders taper into stepped caps flanking the arched roof.
function terrace(r,left){
 const surface=plane(([x,y],z=0)=>[x,y,spring+z],r,silver)
 for(let y of [12.66,106.96]){
  const x=left?6.16:80.16
  const upper=surface.cut(rect(x,y,5.68,5.88),1.18,.2,C)
  const cap=upper.cut(rect(x+.29,y+.29,5.10,5.30),.53,.1,C)
  cap.box(rect(x+.47,y+.47,4.74,4.94),.24,white,silver,.07)
  cap.end(reveal);upper.end(C)
 }
 surface.end()
}
terrace([10,11,12,13,14,15,0,1].map(i=>Q[i]),true)
terrace([2,3,4,5,6,7,8,9].map(i=>Q[i]),false)
for(let i=0;i<N;i++){
 const pt=(j,y)=>[12+68*j/N,y,Z(j)]
 quad(roof,pt(i,12.5),pt(i+1,12.5),pt(i+1,113),pt(i,113))
}
for(let i=0;i<Q.length;i++){
 const arched=i===1||i===9
 const s=facade(Q[i],Q[(i+1)%Q.length],low,spring,arched),w=s.w
 if(arched){
  const fascia=[]
  for(let j=0;j<=N;j++)fascia.push([.05+(w-.1)*j/N,Z(j)-.52])
  for(let j=N;j>=0;j--)fascia.push([.05+(w-.1)*j/N,Z(j)-.14])
  s.box(fascia,.16,C,reveal)
  for(let j=1;j<8;j++)s.box(rect(w*j/8-.033,11.68,.066,Z(j*N/8)-12.32),-.045,reveal,reveal)
  s.box(rect(.2,11.51,w-.4,.064),-.03,reveal,reveal)
  s.box(rect(.16,9.81,w-.32,.28),.22,white,reveal)
 }
 if([0,2,3,7,8,10,11,15].includes(i)){
  for(let n of [-1,1])s.box(rect(w/2+n*1.40-.19,9.7,.38,5.77),-.21,reveal,C,.069)
  s.box(rect(w/2-.71,9.75,1.42,5.68),.11,white,C,.055)
 }
 if(i===5||i===13){
  // Seven groups of three upper bays. Broad solid heads with narrow fins.
  const unit=(w-.56)/7
  for(let j=0;j<7;j++){
   const start=.28+j*unit
   const span=(unit-1.39)/3
   for(let b=0;b<3;b++){
    const x=start+.76+b*span
    const bay=s.cut(rect(x,9.78,span-.39,5.63),-.54,.094,reveal)
    bay.grid(x+.17,9.97,span-.73,3.51,3,5,-.13,(col,row)=>row===0?f:slate,.08,.067,tin)
    bay.end(C)
   }
   s.box(rect(start+.055,9.72,.47,5.72),.37,white,C,.078)
  }
 }
 s.end()
}
const triangles=[],parts=[]
for(let [swatch,faces] of tris){
 if(swatch!==C)parts.push({id:'field'+parts.length,swatch,ranges:[[triangles.length,faces.length]]})
 triangles.push(...faces)
}
const hash=createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex')
raw.volumes.push({kind:'solid',id:'palace',vertices,triangles,swatch:C,parts,far:'footprint',made_by:'make.mjs sha256:'+hash,
 ev:'inferred: footprint from joined map with measured base and tagged 20 m crown. November 2025 ENE views, 2003 HABS B3 and B4 flanks and 2026 aerial context. Projected depths, bay sizes and counts are estimates.'})
const file=readBuildingFile(raw,'Building 3'),fit=fitCheck(file,now)
assert(fit.fits,fit.failures.join('; '))
buildingFileSolids(raw,file,fit)
console.log(JSON.stringify(raw))

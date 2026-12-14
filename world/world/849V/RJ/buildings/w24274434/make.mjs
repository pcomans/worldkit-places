// From the harness checkout run node /path/to/make.mjs > new-building.json
// The outline below is the joined ring for the November 2026 map.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const lib=n=>import(resolve('pipeline/lib/'+n+'.mjs'))
const {default:earcut}=await import(resolve('node_modules/earcut/src/earcut.js'))
const {readBuildingFile,fitCheck,buildingFrame}=await lib('building-file'),{buildingFileSolids}=await lib('building-draw')
const now={"map_id": "w24274434", "outline": [[197.373, -564.278], [199.874, -568.962], [200.666, -568.54], [231.534, -626.168], [230.565, -626.678], [232.986, -631.207], [238.119, -628.476], [243.358, -638.255], [328.961, -592.714], [324.339, -584.101], [322.314, -585.178], [319.136, -579.262], [318.696, -579.495], [287.942, -521.979], [288.559, -521.646], [286.058, -516.962], [280.873, -519.714], [281.938, -521.712], [203.404, -563.346], [202.453, -561.581]], "members": [], "stands_on": "ground", "snapshot": "unknown"}
const raw=JSON.parse(readFileSync(new URL('./building.json',import.meta.url)))
raw.volumes=[]
const [x0,y0]=now.outline[2],dx=now.outline[3][0]-x0,dy=now.outline[3][1]-y0,L=Math.hypot(dx,dy)
const P=now.outline.map(([x,y])=>[((x-x0)*dx+(y-y0)*dy)/L,((y-y0)*dx-(x-x0)*dy)/L])
const vertices=[],tris=new Map(),lookup=new Map()
const C='painted_smooth.1',roof='metal_sheet.1',reveal='painted_smooth.2',f='glass.0',g='glass.4',dark='glass.2',blue='painted_smooth.8',tin='metal_sheet.2',white='painted_smooth.0'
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
const E=14.25,W=8.85,N=32,Z=i=>E+(20-E)*(1-((i-N/2)/(N/2))**2)
const arc=(i)=>Array.from({length:N+1},(_,j)=>[...mix(P[i],P[i+1],j/N),Z(j)])
const A=arc(2),B=arc(12).reverse()
for(let j=0;j<N;j++)quad(roof,A[j],A[j+1],B[j+1],B[j])
plate(C,flat(0),P,[],true)
plate(roof,flat(W),[6,7,8,9,10].map(j=>P[j]))
function shoulder(idx){
 const ring=idx.map(j=>P[j]),face=plane(([u,v],d=0)=>[u,v,E+d],ring,roof)
 for(let side of [0,1]){
 const x=idx[0]===3?65.94:-4.78,y=side?94.45:-.34
 const cap=face.cut(rect(x,y,4.32,4.46),2.65,.28,C)
 const tier=cap.cut(rect(x+.42,y+.42,3.48,3.62),.38,.08,reveal)
 tier.box(rect(x+.59,y+.59,3.14,3.28),.48,white,C,.14)
 tier.end(C);cap.end(C)
 }
 face.end()
}
shoulder([3,4,5,6,10,11,12]);shoulder([13,14,15,16,17,18,19,0,1,2])
function wall(i,j,base,top){
 const a=P[i],b=P[j],len=Math.hypot(a[0]-b[0],a[1]-b[1])
 const ring=[[0,base],[len,base]]
 if(j===6||j===10)if(base<W&&top>W)ring.push([len,W])
 if(i===2||i===12)for(let k=N;k>=0;k--)ring.push([len*k/N,Z(k)])
 else ring.push([len,top],[0,top])
 if(i===6||i===10)if(base<W&&top>W)ring.push([0,W])
 let surface=plane(([u,z],d=0)=>{let [x,y]=mix(a,b,u/len);return [x+d*(b[1]-a[1])/len,y-d*(b[0]-a[0])/len,z]},ring)
 return {...surface,len}
}
for(let i=0;i<20;i++){
 const s=wall(i,(i+1)%20,0,i>=6&&i<=9?W:E),w=s.len
 if(i===2){
 const t=w/2
 for(let x of [1.36,w-1.36-26.5]){
 const bay=s.cut(rect(x,1.16,26.5,11.25),-.56,.11,reveal)
 bay.grid(x+.2,1.35,26.1,10.86,24,12,-.22,(a,b)=>b===6||b===0?(a%6===0?dark:f):g,.12,.081,tin)
 bay.end(f)
 }
 s.box(rect(.45,12.79,w-.90,.34),.55,white,reveal)
 const door=s.cut(rect(t-3,.16,6,12.2),-1.06,.24,reveal)
 for(let j=-1;j<=1;j++)door.grid(t+j*1.74-.75,.50,1.5,2.62,2,2,-.22,()=>dark,.09,.058,tin)
 for(let j=-8;j<=8;j++){
 const x=t+j*.306-.033
 if(Math.abs(j)>4)door.box(rect(x,3.35,.066,8.18),.048,tin,f)
 else for(let [z,h] of [[3.35,1.55],[9.98,1.55]])door.box(rect(x,z,.066,h),.048,tin,f)
 }
 const relief=door.cut([[-.65,5.15],[.62,5.15],[.64,5.57],[.43,5.78],[.70,6.36],[.58,7.02],[.28,7.56],[.46,8.25],[.95,8.03],[1.14,8.39],[.86,9.39],[.36,9.57],[.14,9.24],[-.13,9.62],[-.34,9.48],[-.39,9.15],[-.92,8.85],[-1.02,8.11],[-.68,7.82],[-.67,7.45],[-.94,7.83],[-1.11,7.58],[-.66,6.87],[-.61,6.3],[-.35,5.68],[-.65,5.47]].map(([x,z])=>[x+t,z]),.35,0,reveal)
 relief.cut([[-.2,5.88],[.15,6.42],[.06,7.14],[.18,8.21],[-.25,8.59],[-.49,8.1],[-.28,7.07],[-.46,6.49]].map(([x,z])=>[x+t,z]),.17,0,C).end(white)
 relief.box(rect(t-.21,8.78,.36,.43),.14,white,C,.04)
 relief.end(C)
 door.end(g)

 for(const x of [t-7.2,t+7.2])s.grid(x-.33,14.26,.66,.73,1,4,-.11,()=>tin,.055,.05)
 }else if([0,4,10,14].includes(i)){
 s.grid((w-1.66)/2,1.8,1.66,11.72,4,14,-.16,()=>g,.14,.063,tin)
 }else if(i===17){
 let pitch=(w-1.44)/7
 for(let j=0;j<7;j++){
 let x=.72+j*pitch
 const bay=s.cut(rect(x,3.24,pitch-1.1,10.4),-.36,.11,reveal)
 bay.grid(x+.28,3.55,pitch-1.66,9.8,8,8,-.2,(a,b)=>b<2?'painted_smooth.4':b===5?f:g)
 bay.end(C)
 }
 }else if(i===7){
 const pitch=(w-1.24)/20
 for(let j=0;j<20;j++){
 let x=.62+j*pitch
 const panel=s.cut(rect(x,.42,pitch-.69,7.93),-.3,.065,reveal)
 panel.grid(x+.23,4.89,pitch-1.15,3.04,4,3,-.2,()=>g)
 if([3,16].includes(j))panel.grid(x+.24,.59,pitch-1.17,3.58,3,4,-.24,()=>blue,.105,.07)
 else panel.grid(x+.23,1.45,pitch-1.15,2.57,4,3,-.2,(a,b)=>b===2?g:'glass.5')
 panel.end(C)
 }
 s.box(rect(.18,8.46,w-.36,.22),.23,white,reveal)
 }else if(i===12){
 s.grid(19.4,.45,4.6,4.52,3,6,-.45,()=>tin,.18)
 s.grid(32.2,.45,13.52,7.31,5,10,-.48,(a,b)=>b===6?f:'painted_smooth.4',.18)
 }
 s.end()
}
const upper=wall(6,10,W,E)
for(let j=0;j<20;j++)upper.grid(.55+j*(upper.len-1.1)/20,10,(upper.len-1.1)/20-.68,3.4,4,3,-.21,()=>g)
upper.end()
const triangles=[],parts=[]
for(let [swatch,faces] of tris){
 if(swatch!==C)parts.push({id:'field'+parts.length,swatch,ranges:[[triangles.length,faces.length]]})
 triangles.push(...faces)
}
const hash=createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex')
raw.volumes.push({kind:'solid',id:'hall',vertices,triangles,swatch:C,parts,far:'footprint',made_by:'make.mjs sha256:'+hash,ev:'inferred: joined footprint and mapped 20 m height. May 2019 r138-s2 and historical archive observations shape the glazed front, pylons, side bays and service openings. Dimensions and depths estimated per DESCRIPTION.md.'})
const file=readBuildingFile(raw,'hangar'),fit=fitCheck(file,now)
assert(fit.fits,fit.failures.join('; '))
const frame=buildingFrame(file,fit),{near:mesh,triangles:counts,massing}=buildingFileSolids(raw,file,fit)
console.log(JSON.stringify(raw))

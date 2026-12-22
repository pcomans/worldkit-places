// Reproduce from the harness checkout with node path/to/make.mjs
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {P,raw,block,rect,trim,vent,door,grey,white,tin,steel,stone,wrap,quad,tri,plate,storeSolid,finish}=fitted({"map_id":"w1102337205","snapshot":"unknown","outline":[[771.744,-1468.239],[771.885,-1473.978],[774.658,-1473.911],[774.508,-1468.173]],"base":{"elevation_m":4.211,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":6,"ev":"guess: the build's default height (no height in the map)"},"members":[],"stands_on":"ground"},'Storage tank w1102337205',import.meta.filename)
const H=3.05,rounded=true
const note='inferred: shape from transverse survey profile. Pale finish, stiffeners, cap and concrete support estimated within mapped outline.'
if(!rounded){
 block('case',P,H,white,tin,(s,i,w)=>{
   trim(s,.18,stone,.19,.025);trim(s,H-.14,steel,.08,.03)
   if(i%2===1)s.box(rect(w*.55,1.09,.76,.86),.08,tin,steel)
   else for(const x of [.19,.79])s.box(rect(x*w,.45,.1,2.38),.045,grey,tin)
 },note)
}else{
 block('plinth',P,.45,stone,stone,()=>{},note)
 const L=P[1][0],width=Math.min(P[2][1],P[3][1])
 const r=(width-.21)/2,mid=width/2,cz=H-r
 function vessel(id,x1,x2,radius,mat,far){
  const section=Array.from({length:24},(_,k)=>{const a=k*Math.PI/12;return [mid+radius*Math.cos(a),cz+radius*Math.sin(a)]})
  const at=x=>p=>[x,...p]
  plate(steel,at(x1),section,[],true);plate(steel,at(x2),section)
  wrap(mat,section.map(at(x1)),section.map(at(x2)))
  storeSolid(id,far,note)
 }
 vessel('barrel',.055,L-.055,r,white,'footprint')
 for(const [i,x] of [.19,.79].entries()){
   vessel('band'+i,L*x,L*x+.11,r+.025,tin,'none')
   raw.volumes.push({kind:'prism',id:'foot'+i,plan:{polygon:rect(L*x-.17,mid-.63,.44,1.26)},z:[.439,.83],swatch:grey,ev:note})
 }
}
finish()

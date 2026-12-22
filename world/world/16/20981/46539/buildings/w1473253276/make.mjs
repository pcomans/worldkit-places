// Run from a harness checkout. The geometry helper is shared with the Fourth Street gym.
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const now={"map_id": "w1473253276", "snapshot": "unknown", "outline": [[-123.638, -33.809], [-122.493, -35.895], [-120.151, -34.63], [-121.287, -32.532]], "height": {"m": 6, "ev": "guess: the build's default height (no height in the map)"}, "base": {"elevation_m": 3.274, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "members": [], "stands_on": "ground"}
const {P,raw,block,pane,rect,plate,wrap,storeSolid,white,steel,grey,stone,f,dark,finish}=fitted(now,'Avenue D booth estimate',import.meta.filename)
const note='guess: glazing and door layout from the earlier four-sided booth study. No target street photo. Height, roof slope, projection, material and colour are approximate.'
const z=([x,y])=>2.78-y*.0524
block('booth',P,z,white,stone,(s,i,w)=>{
 if(i===1){
  const gate=s.cut(rect(.26,.083,.97,2.14),-.086,.023,steel)
  gate.box(rect(.364,1.05,.767,.979),-.035,f,steel)
  gate.box(rect(1.075,.79,.046,.18),.034,stone,stone)
  gate.end(grey)
  pane(s,1.88,1.02,.87,1.14,1,1)
 }else{
  pane(s,w/2,1.02,w-.5,1.14,2,1)
  s.box(rect(.18,.926,w-.36,.061),.092,grey,steel)
 }
 s.box(rect(.047,2.31,w-.094,.112),.038,grey)
},note)
const roof=rect(-.29,-.34,P[1][0]+.58,P[2][1]+.68)
const lower=p=>[...p,z(p)],upper=p=>[...p,z(p)+.15]
plate(white,lower,roof,[],true);wrap(steel,roof.map(lower),roof.map(upper));plate('metal_sheet.0',upper,roof)
storeSolid('roof','none',note)
finish()

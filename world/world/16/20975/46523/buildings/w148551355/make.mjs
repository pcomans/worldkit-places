// From the harness checkout run node path/to/make.mjs > candidate.json
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {block,P,H,steel,stone,white,blue,grey,dark,pane,vent,trim,rect,finish}=fitted({"map_id":"w148551355","snapshot":"unknown","outline":[[-1503.076,-4689.349],[-1499.986,-4694.555],[-1497.802,-4698.229],[-1497.265,-4705.721],[-1491.331,-4705.299],[-1492.388,-4691.591],[-1496.191,-4690.57],[-1495.76,-4688.173],[-1502.636,-4688.628]],"base":{"elevation_m":-0.168,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":7.66,"ev":"measured: trusted survey replacing default, including terrain lift"},"members":[],"stands_on":"ground"},'Street frontage',import.meta.filename)
block('frontage',P,H,stone,'smooth_panel.0',(s,i,w)=>{
 if(i===0){
  for(let x of [1.34,3.27])pane(s,x,4.88,1.55,1.68,2,3,dark)
  s.box(rect(4.59,3.98,1.18,2.41),-.13,blue)
  trim(s,6.85,blue,.18,.15)
 }else if(i===7||i===2){
  pane(s,w/2,5.03,w-.92,1.41,4,2,dark)
  trim(s,4.89,blue,.11,.17)
 }else if(i===4)vent(s,w*.7,5.4,2,.62)
 return white
},'inferred: identified street frontage with estimated openings, rear and trim. See DESCRIPTION.md.')
finish()

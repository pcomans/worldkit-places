// From the harness checkout run node path/to/make.mjs > candidate.json
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {block,P,H,steel,stone,white,blue,grey,dark,pane,vent,trim,rect,finish}=fitted({"map_id":"w939497444","snapshot":"unknown","outline":[[-2080.026,-4092.85],[-2074.867,-4097.834],[-2061.229,-4083.76],[-2066.371,-4078.809]],"base":{"elevation_m":16.034,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":6.431,"ev":"measured: trusted survey replacing default, including terrain lift"},"members":[],"stands_on":"ground"},'Street frontage',import.meta.filename)
block('frontage',P,H,stone,'smooth_panel.1',(s,i,w)=>{
 if(i===2){
  s.grid(.36,.41,w-.72,2.32,5,1,-.18,()=>dark)
  for(let x of [1.05,w-2.32])s.box(rect(x,3.37,1.27,1.86),-.09,'painted_smooth.12',steel)
  for(let y of [3,3.23])s.box(rect(.49,y,w-.98,.052),.33,steel)
  trim(s,H-.39,steel,.2,.14)
 }else if(i===0)vent(s,w*.5,4.38,2,.68)
 return 'painted_smooth.10'
},'inferred: identified street frontage with estimated openings, rear and trim. See DESCRIPTION.md.')
finish()

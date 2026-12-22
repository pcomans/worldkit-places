// From the harness checkout run node path/to/make.mjs > candidate.json
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {block,P,H,steel,stone,white,blue,grey,dark,pane,vent,trim,rect,finish}=fitted({"map_id":"w181368882","snapshot":"unknown","outline":[[-2456.882,-4000.481],[-2441.704,-4015.987],[-2436.774,-4011.081],[-2451.512,-3995.076]],"base":{"elevation_m":6.987,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":5,"ev":"measured: the map's height tag"},"members":[],"stands_on":"ground"},'Street frontage',import.meta.filename)
block('frontage',P,H,stone,'smooth_panel.3',(s,i,w)=>{
 if(i===2||i===1){
   const start=i===2?2.2:w*.32,end=i===2?w-2.2:start+2.4
   s.grid(start,.32,end-start,2.72,i===2?10:2,1,-.14,()=>dark,.11,.1,steel)
   if(i===2)s.box(rect(start-.23,3.16,end-start+.46,.65),.49,steel,steel)
   for(let x=.16;x<w-.4;x+=.59)for(let z=.53;z<4.75;z+=.56){
    if(x+.34>start-.34&&x<end+.34&&z<3.95)continue
    if(Math.sin(x*3+z*7)>.05)s.box(rect(x,z,.29,.21),.012,steel,grey)
   }
   trim(s,H-.18,white,.09)
 }
 return grey
},'inferred: identified street frontage with estimated openings, rear and trim. See DESCRIPTION.md.')
finish()

// Reproduce from the harness checkout with node path/to/make.mjs
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {P,block,rect,trim,vent,door,grey,white,tin,steel,stone,finish}=fitted({"map_id":"w1562993808","snapshot":"unknown","outline":[[1001.605,-1121.064],[1003.418,-1124.316],[1007.16,-1122.252],[1005.346,-1118.988]],"base":{"elevation_m":3.936,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":6,"ev":"guess: the build's default height (no height in the map)"},"members":[],"stands_on":"ground"},'Waterfront equipment enclosure',import.meta.filename)
const H=3.1,entry=3,paired=false,publicUse=false
block('shell',P,H,publicUse?stone:white,white,(s,i,w)=>{
 trim(s,H-.16,steel,.105,.035)
 if (i===entry){
   if (publicUse){
     for(const [x,h] of [[.21,.12],[.74,.34]]){s.box(rect(x*w-.515,h,1.03,2.01),-.11,grey,steel,.03);s.box(rect(x*w-.55,h+2.05,1.1,.08),.05,steel)}
     vent(s,w*.48,1.68,.73,.41)
   }else if(paired){
     for(const x of [-.5,.5])s.box(rect(w/2+x*.993-.477,.145,.954,2.16),-.055,tin,steel,.018)
   }else{
     door(s,.29*w,steel,1.06)
     vent(s,.73*w,1.65,.91,.48)
   }
 }else if(paired && w>4){
   for(let x=.22;x<w-.14;x+=.32)s.box(rect(x,.105,.046,H-.36),.022,stone,stone)
 }else if(i===(entry+2)%4 && !publicUse)vent(s,w/2,H-1,.87,.43)
},'guess: small footprint, approximate height from local return bands and roof from aerial. Walls, openings and trim inferred.')
finish()

// From the harness checkout run node path/to/make.mjs > candidate.json
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {block,P,H,steel,stone,white,blue,grey,dark,pane,vent,trim,rect,finish}=fitted({"map_id":"w745147329","snapshot":"unknown","outline":[[-2281.669,-4522.604],[-2264.281,-4539.697],[-2261.085,-4536.567],[-2278.121,-4519.519]],"base":{"elevation_m":11.118,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":20.122,"ev":"measured: trusted survey replacing default, including terrain lift"},"members":[],"stands_on":"ground"},'Street frontage',import.meta.filename)
block('frontage',P,H,stone,'smooth_panel.3',(s,i,w)=>{
 if(i===3){
   for(let j=0;j<5;j++){
     const z=.47+3.89*j
     pane(s,w/2,z+.09,w-.31,3.56,4,2,'glass.4')
     s.box(rect(.12,z+3.72,w-.24,.12),.045,stone)
     if(j)s.box(rect(.42,z-.04,1.38,.08),.24,steel)
   }
 }else if(i===1){
   for(let j=0;j<4;j++)s.grid(.24,2.36+j*4.23,w-.48,3.84,3,8,-.1,()=>steel,.09,.04,stone)
 }else for(let j=1;j<5;j++)pane(s,i===0?2.1:w-2.1,1.21+3.89*j,.72,2,1,2)
 return steel
},'inferred: identified street frontage with estimated openings, rear and trim. See DESCRIPTION.md.')
finish()

// From the harness checkout run node path/to/make.mjs > candidate.json
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {P,plate,wall,rect,flat,trim,pane,grey,stone,steel,storeSolid,finish}=fitted({"map_id":"w1311547236","snapshot":"unknown","outline":[[-1885.954,-4709.561],[-1880.892,-4714.989],[-1878.471,-4712.591],[-1883.542,-4707.153]],"base":{"elevation_m":10.54,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":6,"ev":"guess: the build's default height (no height in the map)"},"members":[],"stands_on":"ground"},'Elevated brick link',import.meta.filename)
const top=13.4,bottom=5.5,brick='brick.0'
plate(stone,flat(bottom),P,[],true)
plate(grey,flat(top),P)
for(const [i,p]of P.entries()){
 const s=wall([...p,top],[...P[(i+1)%P.length],top],bottom)
 if(i===0||i===2){
   const floor=(top-bottom)/2
   for(const z of [bottom,bottom+floor]){
     s.box(rect(.028,z+.045,s.w-.056,.36),.043,stone,grey)
     for(const f of [.205,.5,.795])pane(s,f*s.w,z+.83,.89,2.17,2,4)
   }
   trim(s,top-.165,grey,.125,.056)
 }
 s.end(brick)
}
storeSolid('bridge','footprint','inferred: photographed elevated masonry link and repeated divided windows. Survey roof, estimated soffit and rear elevation. Both ends bear against mapped walls.')
finish()

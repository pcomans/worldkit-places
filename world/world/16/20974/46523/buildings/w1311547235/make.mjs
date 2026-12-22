// From the harness checkout run node path/to/make.mjs > candidate.json
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {P,plate,wall,rect,flat,trim,pane,grey,stone,steel,storeSolid,finish}=fitted({"map_id":"w1311547235","snapshot":"unknown","outline":[[-1864.349,-4688.006],[-1858.961,-4693.245],[-1856.724,-4691.025],[-1862.121,-4685.786]],"base":{"elevation_m":10.743,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":6,"ev":"guess: the build's default height (no height in the map)"},"members":[],"stands_on":"ground"},'Elevated brick link',import.meta.filename)
const top=12.8,bottom=5.2,brick='brick.0'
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

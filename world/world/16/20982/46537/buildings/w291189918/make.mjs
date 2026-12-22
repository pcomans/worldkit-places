// From the harness checkout run node /path/to/make.mjs > new-building.json
// The outline below is the joined ring for the November 2026 map.
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const now={"map_id": "w291189918", "snapshot": "unknown", "outline": [[33.685, -475.972], [45.782, -498.67], [48.494, -497.238], [62.07, -522.7], [76.016, -515.33], [83.182, -528.794], [96.943, -521.523], [92.26, -512.733], [91.529, -513.121], [78.393, -488.481], [81.668, -486.749], [75.945, -476.016], [72.124, -478.036], [71.209, -476.327], [57.368, -483.642], [48.969, -467.892]], "stands_on": "ground", "height": {"m": 4.448, "ev": "measured: trusted survey replacing default, including terrain lift"}, "base": {"elevation_m": 3.292, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "members": []}
const {P, plate, rect, flat, wrap, storeSolid, trim, pane, door, block, H, steel, cream, stone, dark, white, finish}=fitted(now,"Oasis",import.meta.filename)
block('hall',P,H,cream,'painted_smooth.4',(s,i,w)=>{
 trim(s,H-.36,steel,.28,.094)
 trim(s,.02,stone,.145)
 if(i===0){
  const x=w/2
  for(let j=-1;j<=1;j++)pane(s,x+j*3.53,.19,3.33,2.56,4,2,dark)
  s.box(rect(x-5.85,2.85,11.7,.32),1.44,cream,steel)
  for(let j of [-1,1])s.box(rect(x+j*5.38-.08,.19,.16,2.63),.7,stone,white)
  for(let j of [-1,1])pane(s,x+j*9,2.5,5,.86,6,1,dark)
 }
 if(i===2)door(s,10.12)
 if(i===6||i===8){
  const n=i===6?2:5
  for(let j=0;j<n;j++){
   pane(s,w*(j+.5)/n,2.31,w/n-.92,1.04,4,1,dark)
   if(j)s.box(rect(w*j/n-.135,.22,.27,H-.62),.16,cream)
  }
 }
},'inferred: September 2025 southwest view shows one glazed entry under a canopy. High eastern windows follow a possible earlier view from September 2018. Group spacing and side door estimated. Exact joined footprint.')
// The stable roof returns form a higher rectangle over the long hall and
// a separate smaller projection at the NE. No upper windows were observed.
for(const [id,q,z] of [['raised',[[24,3.4],[54.32,3.4],[54.32,18.56],[24,18.56]],6.12],['return',rect(20.19,19.12,11.6,17.9),5.05]]){
 const low=q.map(flat(H)),top=q.map(flat(z-.16))
 plate(cream,flat(H),q,[],true)
 wrap(cream,low,top);wrap(steel,top,q.map(flat(z)))
 plate(stone,flat(z),q)
 storeSolid(id,'plan','measured: USGS April 2023 roof returns. Rectangular extents inferred from clustered heights and the aerial.')
}

finish()

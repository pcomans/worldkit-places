// From the harness checkout run node /path/to/make.mjs > new-building.json
// The outline below is the joined ring for the November 2026 map.
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const now={"map_id": "w96665902", "snapshot": "unknown", "outline": [[169.437, 402.406], [183.19, 376.533], [199.178, 384.958], [185.435, 410.83]], "stands_on": "ground", "height": {"m": 4, "ev": "measured: the map's height tag"}, "base": {"elevation_m": 3.744, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "members": []}
const {P, rect, trim, pane, block, vent, H, green, steel, stone, dark, white, finish}=fitted(now,"Ship Shape",import.meta.filename)
const khaki='metal_sheet.5',edge='smooth_panel.13'
block('store',P,H,khaki,white,(s,i,w)=>{
 trim(s,H-.28,edge,.25)
 trim(s,.012,stone,.12)
 if(!i){
  const x=w*.5
  pane(s,x-1.45,.65,3.6,1.9,4,1,'glass.4')
  pane(s,x+1.81,.16,2.73,2.41,4,2,dark)
  const visor=s.cut(rect(x-4,2.67,8,.86),1.37,0,green)
  for(let j=0;j<4;j++)visor.box(rect(x-3.96,2.714+j*.2,7.92,.082),.04,edge,steel)
  visor.end(green)
  for(let u of [x-6,x+6])s.box(rect(u-.095,.145,.19,H-.46),.075,edge,edge)
 }
 if(i===2){
  for(let u of [4,15,21])s.box(rect(u-.9,.16,1.8,2.24),-.14,green,edge)
  for(let u of [9.5,26])vent(s,u,1.67,1.58)
 }
 for(let u of [.08,w-.21])s.box(rect(u,.143,.12,H-.44),.08,edge,edge)
},'inferred: April 2019 shopfront and canopy, white roof in retained aerial. Exact four-corner plan. Door stations, louvres and panel trim estimated. Signs and murals omitted.')

finish()

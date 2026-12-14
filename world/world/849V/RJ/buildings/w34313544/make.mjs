// From the harness checkout run node /path/to/make.mjs > new-building.json
// The outline below is the joined ring for the November 2026 map.
import {fitted} from '../../buildings/w34313544/midrise-geometry.mjs'
const now={"map_id": "w34313544", "snapshot": "unknown", "outline": [[69.765, -346.776], [82.452, -370.362], [104.445, -358.641], [105.061, -359.784], [135.004, -343.823], [133.067, -340.227], [137.707, -337.752], [127.679, -319.116], [123.013, -321.614], [120.909, -317.696], [92.119, -333.057], [91.362, -332.613], [90.032, -332.347], [88.694, -332.524], [87.488, -333.124], [86.546, -334.089], [85.965, -335.299], [85.815, -336.642], [86.141, -338.041]], "stands_on": "ground", "height": {"m": 7, "ev": "measured: the map's height tag"}, "base": {"elevation_m": 3.386, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "members": []}
const {raw, P, plate, wall, rect, mix, flat, storeSolid, trim, pane, block, green, steel, cream, grey, stone, dark, white, finish}=fitted(now,"Fourth Street gym and annex",import.meta.filename)
// Partition the plan at existing corners. The east strip and semicircular drum
// close against the two chords. The main ridge joins the two gable ends.
const take=(...v)=>v.map(i=>P[i])
const evidence='inferred: gym massing in field photographs through September 2018 and 2026 overhead mosaic. Main roof aligns with e9. Heights, windows, ribs and projections estimated from the earlier gym study.'
const Q=take(2,3,4,5,8,9,10)
const mid=(a,b)=>mix(P[a],P[b],.5)
const west=[...mid(10,2),9.15],east=[...mid(5,8),9.15]
const T=Q.map(flat(6.65))
plate(green,flat(0),Q,[],true)
for(const [i,a] of T.entries()){
 const s=wall(a,T[(i+1)%T.length],0,i===3?east:i===6?west:null)
 const w=s.w
 if(i===1||i===5){
  const width=(w-3)/15
  for(let j=0;j<15;j++){
   const x=1.5+width*(j+.5)
   pane(s,x,4.78,width-.16,1.36,2,1,'glass.4')
   if(j&&j%3===0)s.box(rect(x-width/2-.069,.46,.138,4.22),-.12,'smooth_panel.13')
  }
  trim(s,6.38,'smooth_panel.13',.21,.14)
  trim(s,.12,grey,.28,-.08)
 }
 if(i===3||i===6)trim(s,6.43,green,.13,.19)
 s.end('metal_sheet.13')
}
function roofFace(list){
 const X=list.map(p=>p.slice(0,2))
 plate(green,([x,y])=>list[X.findIndex(q=>q[0]===x&&q[1]===y)],X)
}
roofFace([T[0],T[1],T[2],T[3],east,west])
roofFace([east,T[4],T[5],T[6],west])
storeSolid('gym','bounds',evidence)
raw.volumes[0].swatch=green
block('west',take(0,1,2,10,18),4.35,white,stone,(s,i,w)=>{
 if(i<2)trim(s,.18+3.91,grey,.23,-.08)
 if(!i){
  const front=s.cut(rect(11.15,.063,15.2,3.95),.045,0,cream)
  pane(front,15.63,1.13,5.96,2.21,5,3,'glass.1')
  pane(front,24.11,.15,3.7,3.08,4,2,dark)
  front.box(rect(21.98,3.29,4.28,.28),1.06,grey,steel)
  front.end(cream)
  const side=s.cut(rect(8.33,.15,1.6,2.35),.104,0,grey)
  side.box(rect(8.4,.22,1.46,2.21),-.42,'painted_smooth.7')
  side.end(white)
 }
},evidence,'footprint')
block('drum',P.slice(10),p=>6.65+p[0]*.45,white,'glass.4',(s,i,w)=>{
 if(i<8&&w>.7){
  pane(s,w/2,4.25,w-.21,.56,1,1,'glass.4')
 }
},evidence,'none')
block('east',take(5,6,7,8),5.05,stone,grey,(s,i)=>{if(i===1)trim(s,4.81,white,.13,-.08)},evidence,'none')

finish()

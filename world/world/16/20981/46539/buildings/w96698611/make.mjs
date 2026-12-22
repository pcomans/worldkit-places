// From the harness checkout run node /path/to/make.mjs > new-building.json
// The outline below is the joined ring for the November 2026 map.
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const now={"map_id": "w96698611", "snapshot": "unknown", "outline": [[-224.693, 223.74], [-224.49, 214.583], [-221.603, 214.65], [-221.409, 205.615], [-218.363, 205.681], [-218.16, 196.469], [-208.634, 196.669], [-208.66, 197.734], [-206.019, 197.79], [-205.861, 190.764], [-196.572, 190.964], [-196.775, 200.32], [-197.796, 200.298], [-197.857, 202.962], [-190.198, 203.117], [-190.4, 212.507], [-193.94, 212.43], [-194.133, 221.365], [-196.995, 221.298], [-197.188, 230.322], [-206.618, 230.111], [-206.591, 229.057], [-209.259, 229.001], [-209.417, 236.127], [-218.785, 235.927], [-218.583, 226.504], [-216.699, 226.537], [-216.646, 223.906]], "stands_on": "ground", "height": {"m": 3.686, "ev": "measured: trusted survey replacing default, including terrain lift"}, "base": {"elevation_m": 3.674, "ev": "measured: the lowest survey ground along the outline (the build's groundProfile)"}, "members": []}
const {P, plate, wall, rect, flat, wrap, quad, storeSolid, trim, pane, door, block, steel, cream, grey, stone, white, finish}=fitted(now,"Avenue E wings",import.meta.filename)
// Eight square roofs around the link. The low edges face outwards.
// The heights follow the March 2025 southern wedge and its opposite row.
const cedar='wood_siding.3',cap='painted_smooth.5',base=3.0
const evidence='inferred: March 2025 street views and the retained aerial show eight staggered roof panels, rising inward. Estimated pitch, trim sizes, skylights and opening positions. Original outline retained.'
block('link',P,base,cedar,grey,(s,i,w)=>{
 if([0,10,14,23].includes(i))door(s,w*.22,white,1.06)
 if(i===5)pane(s,2.03,1.27,3.24,1.04,3,2)
 if(i===9){
   pane(s,1.35,.69,1.7,1.69,1,1)
   pane(s,4.07,.65,2.81,1.76,2,1,'glass.4')
   pane(s,7.46,.65,2.69,1.76,2,1,'glass.4')
 }
 if([0,2,4,14,16,18,23,24,10].includes(i)){
  const x=w*.58
  pane(s,x,.86,w*.49,1.49,4,2)
  s.box(rect(x-w*.25,.74,w*.50,.09),.1,cream)
 }
 if(w>3)trim(s,.035,stone,.095)
},evidence)
for(const i of [0,2,4,9,14,16,18,23]){
 const a=P[i],b=P[i+1],w=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/w,dy=(b[1]-a[1])/w
 const pt=(u,v)=>[a[0]+dx*u-dy*v,a[1]+dy*u+dx*v]
 const d=[9,23].includes(i)?9.30:9.40
 const panel=[pt(.126,.015),pt(w-.126,.015),pt(w-.126,d),pt(.126,d)]
 const h0=3.22,h1=5.95
 const top=panel.map((p,j)=>[...p,j<2?h0:h1])
 plate(cedar,flat(base),panel,[],true)
 for(let j=0;j<4;j++){
  const s=wall(top[j],top[(j+1)%4],base)
  if(j===0||j===2)trim(s,top[j][2]-.18,white,.14,.052)
  if(j===1||j===3){
   const h=top[j][2],z=top[(j+1)%4][2]
   const at=t=>h+t*(z-h)/s.w-.027
   const x=.031,y=s.w-.031
   s.cut([[x,at(x)-.143],[y,at(y)-.143],[y,at(y)],[x,at(x)]],.056,0,white).end(white)
  }
  s.end(cedar)
 }
 quad(cap,...top)
 storeSolid('wing'+i,'none',evidence)
}
for(const [j,x,y] of [[0,4,14.45],[1,13.15,17.05],[2,21.85,16.63]]){
 const Q=rect(x-1.02,y-1.02,2.04,2.04)
 const top=Q.map(flat(base+.25))
 plate(steel,flat(base),Q,[],true)
 wrap(stone,Q.map(flat(base)),top)
 const inner=rect(x-.85,y-.85,1.7,1.7).map(flat(base+.28))
 wrap(white,top,inner);quad('glass.4',...inner)
 storeSolid('light'+j,'none',evidence)
}

finish()

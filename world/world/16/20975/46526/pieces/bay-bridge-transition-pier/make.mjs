import { writeFileSync } from 'node:fs';

// OSM way 236373807 v2, starting at node 2444072233, reversed for CCW winding.
const footprint = [
  [-122.3886299, 37.7883611], [-122.3885953, 37.7883383],
  [-122.3883837, 37.7881987], [-122.3883468, 37.7881743],
  [-122.3882720, 37.7882451], [-122.3883207, 37.7882772],
  [-122.3885075, 37.7884005], [-122.3885551, 37.7884319],
];

// Local metres across the bridge toward SE and along it toward the bay.
function point(x, y) {
  const u = 0.5 + x / 32.46, v = 0.5 + y / 10.26;
  return [0, 1].map(i => {
    const edge = (a, b) => (1-u)*footprint[a][i] + u*footprint[b][i];
    return +((1-v)*edge(0,3) + v*edge(7,4)).toFixed(9);
  });
}

const wall = { seen: {
  source: 'Street View from Spear Street looking north toward the bridge',
  date: '2026-09',
  shows: 'Recessed concrete wall between stepped projecting ends, with returns and horizontal joints.',
  inferred: 'The footing follows OSM w236373807. Setbacks, courses, back face and below-grade depth are estimates.',
  settle: 'Survey the base, both faces and offsets at the steps.'
}};
const end = { seen: {
  source: 'Street View from The Embarcadero looking west-northwest',
  date: '2025-05',
  shows: 'Stepped end buttress continues alongside the open lower roadway to the upper deck.',
  inferred: 'The inner posts, bearing widths and crossbeam are fitted to the two modeled slabs. Hidden details and heights are estimates.',
  settle: 'Check a transverse bridge section and bearing elevations at the transition.'
}};
const solids = [];
function add(name, colour, ring, bottom, top, evidence) {
  solids.push({ name, colour, prism: { ring, bottom, top }, evidence });
}
function block(name, colour, a, b, depth, bottom, top, evidence) {
  const corners = [[a,-depth],[b,-depth],[b,depth],[a,depth]];
  add(name, colour, corners.map(p => point(...p)), bottom,
    typeof top === 'function' ? corners.map(p => +top(...p).toFixed(4)) : top, evidence);
}

add('Mapped footing', '#aaa797', footprint, 2.9, 5.1, wall);
block('Plinth', '#b9b5a8', -16,16,4.96,5.1,8.6,wall);
block('Wall base', '#aba799', -9.7,9.7,3.6,8.6,14.3,wall);
block('Wall step', '#aea99d', -9.7,9.7,3.2,14.3,18.4,wall);
block('Recessed web', '#b2afa4', -8.5,8.5,2.8,18.4,44.5,wall);
for (const [side,sign] of [['Northwest',-1],['Southeast',1]]) {
  const pier = (name,a,b,d,lo,hi,colour) =>
    block(side+' '+name,colour,sign>0?a:-b,sign>0?b:-a,d,lo,hi,end);
  pier('return',8.5,9.7,3.42,18.4,44.5,'#b9b5a8');
  pier('buttress base',9.7,15.95,4.94,8.6,14.3,'#c4c1b5');
  pier('buttress step',9.7,15.65,4.78,14.3,22.8,'#c7c4b8');
  pier('buttress',9.7,15.35,4.52,22.8,44.5,'#cbc8bc');
  pier('portal upright',9.7,15.05,3.58,44.5,52.8,'#cbc8bc');
  pier('coping',9.7,15.12,3.65,52.8,53.28,'#bdbbad');
}

// Soffits at the centreline, with longitudinal grade and slight deck skew.
// A small embed keeps the sloping seats in contact across the full lane width.
block('Lower seat','#a5a296',-9.7,9.7,1.65,44.5,
  (x,y)=>45.085 + .0272*(y + .0103*(x-2.31)),end);
block('Upper crossbeam','#bcb9af',-9.7,9.7,1.65,51.55,
  (x,y)=>53.063 + .0295*(y + .0103*(x+1.14)),end);

const piece = {
  format:'world-harness/piece', version:2, id:'bay-bridge-transition-pier',
  note:'Concrete transition pier w236373807 at Spear Street. OSM footprint, inferred section fitted to the stacked roadway decks. No ground edits.',
  footprint, max_move_m:0, touches:['bridge_end:w8915062'], ground:[], solids
};
writeFileSync(new URL('piece.json',import.meta.url), JSON.stringify(piece,null,2)+'\n');

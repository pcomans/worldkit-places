import { writeFileSync } from 'node:fs';

// Metres along Fremont Street (northwest) and right of it (northeast), from
// the tower's corner at Fremont and Mission: OSM way 72963089, first node.
const ORIGIN = [-122.396491, 37.7904834], BEARING = 315.5 * Math.PI / 180;
const EAST = 111320 * Math.cos(ORIGIN[1] * Math.PI / 180), NORTH = 110990;
const point = (along, right) => [
  +(ORIGIN[0] + (along * Math.sin(BEARING) + right * Math.cos(BEARING)) / EAST).toFixed(9),
  +(ORIGIN[1] + (along * Math.cos(BEARING) - right * Math.sin(BEARING)) / NORTH).toFixed(9),
];

// Just outside the pit's rim on every side, where the survey reads street level.
const [SOUTH, NORTH_END, CURB, INSIDE] = [-45, 7, -8.2, 15];
const steps = (a, b) => {
  const n = Math.ceil(Math.abs(b - a) / 2);
  return Array.from({ length: n }, (_, i) => a + (b - a) * i / n);
};
const rim = [
  ...steps(CURB, INSIDE).map(r => point(SOUTH, r)),
  ...steps(SOUTH, NORTH_END).map(a => point(a, INSIDE)),
  ...steps(INSIDE, CURB).map(r => point(NORTH_END, r)),
  ...steps(NORTH_END, SOUTH).map(a => point(a, CURB)),
];

const piece = {
  format: 'world-harness/piece', version: 2, id: 'millennium-tower-pit',
  note: 'Fills the foundation dig that was open when the survey was flown.',
  footprint: [point(SOUTH, CURB), point(SOUTH, INSIDE), point(NORTH_END, INSIDE), point(NORTH_END, CURB)],
  max_move_m: 6, under: ['w72963089'],
  ground: [{
    name: 'street level', polygon: rim.map(p => [...p, null]),
    evidence: {
      seen: {
        source: 'Google Street View, Fremont and Mission streets', date: '2026-09',
        shows: 'Both sidewalks rebuilt, level with the curb and running flat to the storefront, with trees and people on them.',
        inferred: 'The ground under the tower, and the exact heights: level between the rims the survey shows.',
        settle: 'A survey flown after August 2023, which would measure the finished sidewalk.',
      },
    },
  }],
};
writeFileSync(new URL('piece.json', import.meta.url), JSON.stringify(piece, null, 2) + '\n');

// Writes piece.json, the grey-box east portal of the Yerba Buena Island
// tunnel (I-80 lower deck, OSM w50691047's east end), from a few measured
// numbers: node make.mjs <world-harness checkout> <place file>
//
// Moved into the world tree on 2026-11-14 (from ybi/pieces/yb-east-portal/):
// the shape is unchanged (frozen by the owner); each part now carries its
// photo evidence (EVIDENCE, FLOOR_EVIDENCE below; the harness's
// docs/WORLD.md). The checkout and the place file (whose terrain and
// origin it reads) are passed in, never found by a path from here.
//
// The frame: u along the portal's face (OSM w643588094's segment, the
// man_made=tunnel outline's edge, typed as world x, z 493.6, 1498.8 to
// 515.6, 1518.2 at the place's origin, kept as the [lon, lat] they named),
// from its north-west end; w in front of it (towards the trench,
// north-east), negative behind it (into the hill). Worked in the place's
// world x east, z south (the harness's toPlan of the anchors); written as
// [lon, lat] (the harness's pieceToFile: piece file version 2).
// Heights from the 2023 1 m survey (this folder's terrain), read with the
// harness's own terrain code; see NOTES.md (Tunnel mouth piece).

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [harness, placeFile] = process.argv.slice(2);
if (!harness || !placeFile) throw new Error("usage: node make.mjs <world-harness checkout> <place file>");
const { loadTerrainRaster } = await import(join(harness, "pipeline/lib/terrain-raster.mjs"));
const { createProjection } = await import(join(harness, "pipeline/lib/projection.mjs"));
const { pieceToFile } = await import(join(harness, "pipeline/lib/pieces.mjs"));
const { createTerrainSurface } = await import(join(harness, "pipeline/lib/terrain-surface.mjs"));
const place = JSON.parse((await import("node:fs")).readFileSync(placeFile, "utf8"));
const projection = createProjection(place.origin);
const surface = createTerrainSurface({ raster: loadTerrainRaster(join(dirname(placeFile), place.terrain), place.water_level_m), projection, gridM: 1 });
const survey = ([x, z]) => surface.elevationAt(x, -z);

// The anchors, [lon, lat] (the exact images of the x, z typed before the
// piece file held lon/lat), in the place's world x, z.
const toWorld = (lonLat) => {
  const [east, north] = projection.toPlan(lonLat);
  return [east, -north];
};
const A = toWorld([-122.36518653466135, 37.81023605052162]);
const B = toWorld([-122.36493633969083, 37.8100617773565]);
const FACE = Math.hypot(B[0] - A[0], B[1] - A[1]); // 29.33 m
const U = [(B[0] - A[0]) / FACE, (B[1] - A[1]) / FACE];
const W = [U[1], -U[0]];
const at = (u, w) => [A[0] + u * U[0] + w * W[0], A[1] + u * U[1] + w * W[1]].map((v) => Math.round(v * 1000) / 1000);
const r3 = (v) => Math.round(v * 1000) / 1000;

// Measured (survey, in the frame): the trench floor 56.1 m at the face,
// rising 3.6 % outwards (56.9 m 24 m out); the face's ends and the bench
// over the portal 70.1–71 m; the floor 56.1 m from u 6 to u 24 two metres
// out. Chosen (grey box): the lower opening as wide as that floor, the
// upper deck's slab across it, the upper deck's arch over that.
const FLOOR_AT_FACE = 56.05;
const FLOOR_GRADE = 0.036; // per metre outwards (w)
const floor = (w) => r3(FLOOR_AT_FACE + FLOOR_GRADE * w);
const OPEN = [6, 25]; // the openings' sides, u
const LOWER_TOP = 62.3; // under the upper deck's slab
const SLAB_TOP = 63.3; // the upper deck's slab, seen in the opening
const SPRING = 65.5; // the arch's springing
const CROWN = 69.3;
const TOP = 71.0; // the portal's top
const FOOT = 54.0; // walls' feet, under the ground
const RECESS = 3; // the openings' depth behind the face (the stub): the bench
// over the portal stays under its top this far back
const BACK = 4.5; // the stub's back slab ends this far behind the face
// The floor reaches this far under the solids round the openings, so its
// edge's one-cell step to the survey (a cell's diagonal, 0.71 m) is inside them.
const UNDER = 0.75;
const CONCRETE = "#9a968c";
const DARK = "#1c1c1e";
const BLACK = "#050506";

// The face: outline in [u, height] with the lower opening a notch from the
// floor; the upper opening an arch-topped hole.
const arch = [];
for (let k = 0; k <= 16; k += 1) {
  const t = Math.PI * (k / 16);
  const half = (OPEN[1] - OPEN[0]) / 2;
  arch.push([r3(OPEN[0] + half - half * Math.cos(t)), r3(SPRING + (CROWN - SPRING) * Math.sin(t))]);
}
const face = {
  name: "portal face",
  colour: CONCRETE,
  inner_colour: DARK,
  face: {
    from: at(0, 0),
    to: at(FACE, 0),
    outline: [[0, FOOT], [OPEN[0], FOOT], [OPEN[0], LOWER_TOP], [OPEN[1], LOWER_TOP], [OPEN[1], FOOT], [r3(FACE), FOOT], [r3(FACE), TOP], [0, TOP]],
    holes: [[[OPEN[0], SLAB_TOP], [OPEN[1], SLAB_TOP], ...arch.slice(1, -1).reverse(), [OPEN[0], SPRING]].map(([u, y]) => [u, y])],
    depth: BACK,
  },
};
// Fix the hole's order: along the slab, then the arch back from the far side.
face.face.holes = [[[OPEN[0], SLAB_TOP], [OPEN[1], SLAB_TOP], [OPEN[1], SPRING], ...arch.slice(1, -1).reverse(), [OPEN[0], SPRING]]];

// The side walls (the owner, 2026-11-14: "the tunnel is just concrete":
// one flat headwall and one short plain sloped wall per side, in its one
// colour, no steps, no blocks; Google Maps satellite: a short wall coming
// forward from each end of the headwall). One prism per side, in the face's
// colour, a rectangle in the frame: from the outer side of the mapped
// wall's first leg forward of the face's end (OSM w643588094, 0.8 m thick
// to its high side) across to the stub's lining inside the opening's side,
// from a metre back in the face to SIDE_LENGTH in front of it: so no sliver
// of bank shows between it and the opening, and the trench floor's step to
// the bank lies under it at both ends of every field cell out to where the
// floor's edge takes the build's ground. Its top slopes (a top per corner,
// two plain triangles): the face's top at the face's back, and at each
// front corner as low as keeps it SIDE_CLEAR over the survey everywhere
// under it (high on the bench at the outer corner, low over the trench
// floor at the inner). Its bottom stands BURY under the survey's lowest
// under it.
const SIDE_LENGTH = 5;
const SIDE_CLEAR = 0.3;
const { pieceGround } = await import(join(harness, "pipeline/lib/pieces.mjs"));
function sideWall(name, u0, u1) {
  const [w0, w1] = [-1, SIDE_LENGTH];
  const ring = [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
  const grid = [];
  for (let u = u0; u <= u1 + 1e-9; u += 0.25) for (let w = w0; w <= w1 + 1e-9; w += 0.25) grid.push(at(u, w));
  const lo = Math.min(...grid.map(survey));
  const top = [TOP, TOP, survey(ring[2]) + SIDE_CLEAR, survey(ring[3]) + SIDE_CLEAR];
  const make = () => ({ name, colour: CONCRETE, prism: { ring, bottom: Math.floor(lo - BURY), top: top.map(r3) } });
  // Raise the front corner nearest the worst shortfall until it clears.
  for (let pass = 0; pass < 200; pass += 1) {
    const solid = pieceGround({ id: "x", footprint: ring, ground: [], solids: [make()] }).solids[0];
    let worst = { deficit: 0.005, p: null };
    for (const p of grid) {
      const t = solid.extent([p[0], -p[1]])[0]?.[1];
      if (t != null && survey(p) + SIDE_CLEAR - t > worst.deficit) worst = { deficit: survey(p) + SIDE_CLEAR - t, p };
    }
    if (!worst.p) break;
    const k = [2, 3].sort((a, b) => Math.hypot(ring[a][0] - worst.p[0], ring[a][1] - worst.p[1]) - Math.hypot(ring[b][0] - worst.p[0], ring[b][1] - worst.p[1]))[0];
    top[k] = Math.min(TOP, top[k] + worst.deficit + 0.02);
  }
  return make();
}
const BURY = 1.5;

const quad = (u0, u1, w0, w1) => [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
const prism = (name, colour, ring, bottom, top) => ({ name, colour, prism: { ring, bottom, top } });
// The stub: its back slab (black, facing the openings, its sides inside the
// piers) and dark linings of the lower opening's sides and ceiling. The
// face's top closes it over: the bench behind the portal stays under it
// that far back.
const solids = [
  face,
  // The stub's back: a block in the face's colour from the face's back to
  // 3 m behind its front and up to its top, a metre past the openings'
  // sides into the face's solid ends, over the floor's back edge (its step
  // to the hill behind lies under it all along: the field's steps there are
  // up to a cell's diagonal long either side of the edge); in front of it a
  // black slab 0.25 m thick facing the openings.
  prism("stub back", BLACK, quad(OPEN[0] - 0.1, OPEN[1] + 0.1, -RECESS, -RECESS + 0.25), FOOT, CROWN + 0.5),
  prism("stub back, behind", CONCRETE, quad(OPEN[0] - 1, OPEN[1] + 1, -BACK + 0.01, -RECESS), FOOT, TOP),
  prism("stub lining, north-west", DARK, quad(OPEN[0], OPEN[0] + 0.25, -RECESS, 0), FOOT, LOWER_TOP),
  prism("stub lining, south-east", DARK, quad(OPEN[1] - 0.25, OPEN[1], -RECESS, 0), FOOT, LOWER_TOP),
  prism("stub lining, ceiling", DARK, quad(OPEN[0], OPEN[1], -RECESS, 0), LOWER_TOP - 0.05, LOWER_TOP),
  // The side walls, one each side (above).
  sideWall("side wall, north-west", -0.8, OPEN[0] + 0.25),
  sideWall("side wall, south-east", OPEN[1] - 0.25, 30.15),
];

// The ground: the trench floor on its grade, from the stub's back to the
// footprint's front edge; its corners on the banks' feet and the front edge
// take the build's ground (null), every metre along those edges so the
// floor follows it there.
const FRONT = 23;
const nullEdge = (points) => {
  const out = [];
  for (let k = 0; k + 1 < points.length; k += 1) {
    const [p, q] = [points[k], points[k + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])));
    for (let t = 0; t < n; t += 1) out.push([p[0] + ((q[0] - p[0]) * t) / n, p[1] + ((q[1] - p[1]) * t) / n]);
  }
  out.push(points.at(-1));
  return out.map(([u, w]) => [...at(u, w), null]);
};
const trench = [
  [...at(OPEN[0] - UNDER, -RECESS - UNDER), floor(-RECESS - UNDER)],
  [...at(OPEN[1] + UNDER, -RECESS - UNDER), floor(-RECESS - UNDER)],
  [...at(OPEN[1] + UNDER, 3.5), floor(3.5)],
  // The south-east bank's foot, out to the front edge, then back along it
  // and down the north-west bank's foot.
  ...nullEdge([[24.6, 4.5], [23.5, 8], [26, 12], [27, 18], [27.5, FRONT], [2, FRONT], [2.5, 14], [5.5, 8], [6, 4.5]]),
  [...at(OPEN[0] - UNDER, 3.5), floor(3.5)],
];
// Photo evidence per part (docs/WORLD.md in the harness), from the place's
// NOTES.md (Tunnel mouth piece, Review fixes): only that a portal with two
// decks exists and that a short wall comes forward from each end of the
// headwall were seen; every height, thickness and depth is a guess. The
// sources searched are this folder's evidence.json.
const EARTH_3D = "Google Earth 3D of the portal, imagery dated 2024-04-01 (looked at 2026-11-14 only: nothing saved, traced or measured)";
const SATELLITE = "Google Maps satellite, top view of the portal (map data 2026; the imagery's own date not shown; looked at 2026-11-14 only: nothing saved, traced or measured)";
const STUB_SETTLE = "a photo into the lower deck's opening from the trench road, showing how deep the tunnel's lining and ceiling run behind the face and how they meet it";
const STUB_GUESS = "a stand-in for the tunnel beyond the openings, not seen (Street View found only user photospheres inside the tunnel, Aug 2019): its depth (2.75 m) chosen so the bench behind stays under the face's top, its colours chosen";
const EVIDENCE = {
  "portal face": { seen: { source: EARTH_3D, date: "2024-04-01", shows: "a flat concrete headwall with the lower deck's opening and the upper deck entering an arch over it: a portal with two decks", inferred: "every dimension is a guess, not measured (the survey has no structure; 14 ft posted clearance): the openings' sides (6 and 25 m along the face), the lower opening's top (62.3 m), the upper deck's slab (to 63.3 m), the arch's springing (65.5 m) and crown (69.3 m), the face's top (71 m) and its depth (4.5 m); its line is the mapped wall's segment (OSM w643588094), not the photo's", settle: "a dated photo of the face from the trench road, square on, with the lower deck's opening and the arch over it whole: their heights against a car or a sign of known size, and the face's top" } },
  "stub back": { guess: `${STUB_GUESS}; a black slab facing the openings, where the car stops`, settle: STUB_SETTLE },
  "stub back, behind": { guess: `${STUB_GUESS}; a block in the face's colour closing the stub behind its back slab, sized to hide the floor's back edge`, settle: STUB_SETTLE },
  "stub lining, north-west": { guess: `${STUB_GUESS}; the opening's side lined dark, 0.25 m thick`, settle: STUB_SETTLE },
  "stub lining, south-east": { guess: `${STUB_GUESS}; the opening's side lined dark, 0.25 m thick`, settle: STUB_SETTLE },
  "stub lining, ceiling": { guess: `${STUB_GUESS}; the lower opening's ceiling under the upper deck's slab`, settle: STUB_SETTLE },
  "side wall, north-west": { seen: { source: SATELLITE, date: "2026-11-14", shows: "where a short wall comes forward from the north-west end of the headwall, seen from above: its place, not its height or the slope of its top", inferred: "its length (5 m forward of the face), its width (from beyond the mapped wall's first leg to the opening's lining), the slope of its top (the face's top at the back, 0.3 m over the survey at the front corners) and its foot (1.5 m under the survey) are guesses: the top view shows where the wall is, not its height", settle: "a dated photo from the trench road of the north-west side wall, showing how far it comes forward of the face, how its top falls and where it meets the bank" } },
  "side wall, south-east": { seen: { source: SATELLITE, date: "2026-11-14", shows: "where a short wall comes forward from the south-east end of the headwall, seen from above: its place, not its height or the slope of its top", inferred: "its length (5 m forward of the face), its width (from the opening's lining to beyond the mapped wall's first leg), the slope of its top (the face's top at the back, 0.3 m over the survey at the front corners) and its foot (1.5 m under the survey) are guesses: the top view shows where the wall is, not its height", settle: "a dated photo from the trench road of the south-east side wall, showing how far it comes forward of the face, how its top falls and where it meets the bank" } },
};
const FLOOR_EVIDENCE = { guess: "the trench floor's level (56.05 m at the face) and grade (3.6 % outwards) read from the 2023 1 m lidar survey, not from a photo, and carried on at that grade under the stub; its edges along the banks' feet traced from the survey's shape", settle: "a photo along the trench road towards the portal, showing the road's level against the face and where the banks meet the floor" };
for (const solid of solids) {
  if (!EVIDENCE[solid.name]) throw new Error(`no evidence for the solid "${solid.name}"`);
  solid.evidence = EVIDENCE[solid.name];
}
const MAX_MOVE = 15;
// The spots the footprint touches but the piece does not resolve (the
// place's NOTES.md, Second fix round): the upper deck's mouth on the face
// (the piece draws an opening there, but nothing of the upper deck: its
// viaduct, the bridge below, ends in the air at it); the upper deck's
// bridge (one of its ways ends on the face); the two tunnels' west mouths,
// 170 m away, whose tunnels run through the footprint behind the face.
// And the mapped retaining wall w643588094: replaced, not rebuilt: the
// piece removes the mapped line so it is not drawn across the opening; its
// further legs are drawn by nothing.
const TOUCHES = ["tunnel_mouth:w11415208:start", "tunnel_mouth:w11415208:end", "tunnel_mouth:w50691047:start", "bridge_end:w35536683", "retaining_wall:w643588094"];
const footprint = [at(-9, -10), at(43, -10), at(43, FRONT), at(-9, FRONT)];
const piece = {
  format: "world-harness/piece",
  version: 2,
  id: "yb-east-portal",
  note: "The east portal of the Yerba Buena Island tunnel (I-80 lower deck, OSM w50691047's east end; the trench road w52527662), grey box. Made by make.mjs in this folder; see the place's NOTES.md.",
  footprint,
  // The largest move off the survey its ground makes: the trench floor
  // under the stub, 14.8 m under the smeared survey behind the face.
  max_move_m: MAX_MOVE,
  // The mapped retaining wall the piece draws instead (its face, the side walls).
  replaces: ["w643588094"],
  // The unsolved spots the footprint touches but the piece does not
  // resolve (the place's NOTES.md says why each).
  touches: TOUCHES,
  ground: [{ name: "trench floor and stub floor", polygon: trench, evidence: FLOOR_EVIDENCE }],
  solids,
};
writeFileSync(join(here, "piece.json"), `${JSON.stringify(pieceToFile(piece, projection), null, 1)}\n`);
console.log(`piece.json: ${solids.length} solids, ${trench.length} floor corners`);

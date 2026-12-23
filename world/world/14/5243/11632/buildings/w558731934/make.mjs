// make.mjs: the place-side generator of the building file for way w558731934
// (the San Francisco Ferry Building), including its public market and clock.
// Run node make.mjs with HARNESS pointing to WorldKit and WH_GODOT set.
// The roof and market use Russo One 1.000 from Google Fonts (ofl/russoone).
// Cache RussoOne-Regular.ttf in ~/.worldkit-cache/fonts. Only generation needs it.
// Writes building.json beside it (format "worldkit/building" version 1,
// docs/BUILDINGS.md in the harness), its palette swatches in the file. Kept with the
// place; the modeller's first version (which also wrote the named faces, a
// colours side file and the bay-side gallery) stays in the private folder.
//
// Every number below carries its evidence mark and source. Sources:
//   D <sec>   the description, revision 3 (description/w558731934.description.md)
//   map       the map snapshot norcal-261117 (data/block.geojsonseq), put in the
//             file's frame by work/prep-map.mjs (output work/map-derived.json)
//   lidar     evidence/lidar/ferry-lidar.json (USGS 3DEP 2023); "xs" the roof
//             cross-section (1 m bins [k, k+1) in v, all u), "grid" the 2 m x 1 m
//             roof grid; heights here are survey z minus the deck 3.43
//   aerial    evidence/aerial-2024/ferry-rectified-10cm.png (2024, 0.1 m/px)
//   cNN       a dated photo in evidence/files (id as in evidence.json)
//   R1        the independent visual review of stage 1 (review/review-stage1.md),
//             its camera fitted to c04: on the axis at v -52, 1.6 m up, level,
//             f 1336 px on the 3840 px rendition, principal point (1928, 1898)
// Frame: origin the start of e1 (the north wing's front line, 1.535 m south of
// the north-west corner); u along the wings' front edges (bearing 143.708 deg);
// v a quarter turn counter-clockwise (toward the bay); z above the pier deck.
// Inside the building the generator works in "wall" coordinates (u, d, z): d is
// v measured from the wings' front line (which runs 0.033 m off v = 0 over its
// length), world = (u, vFront(u) + d, z), an affine map that keeps faces planar.

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

import { marketGoods } from "../../../../../../generators/market-goods.mjs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const harness = process.argv[2] || process.env.HARNESS;
if (!harness) throw Error("Set HARNESS or pass the WorldKit checkout to node make.mjs");
const { fontOutlines, lettering } = await import(pathToFileURL(join(harness, "pipeline/lib/hero-lettering.mjs")));

const HERE = new URL(".", import.meta.url).pathname;
const goodsSHA = createHash("sha256").update(JSON.stringify(marketGoods)).digest("hex");
const SCRIPT = "make.mjs";
const SELF_SHA = createHash("sha256").update(readFileSync(new URL(import.meta.url))).digest("hex");

// ===========================================================================
// PARAMETERS
// ===========================================================================

// --- The fit record (measured: map) -----------------------------------------
// The map's outline at the snapshot in the build's own plan frame (the
// harness's projection.mjs, from the downtown place's origin), e0 the 1.54 m
// stub before the 25.2 m edge: the modeller's record (made in PLAN.md's frame,
// work/map-derived.json) recomputed so the build's fit check takes it
// (2026-11-26, the building-wiring work), and recomputed again on 2026-12-05
// when the harness's plan frame moved to the WGS84 ellipsoid's two radii (the
// harness's projection-ellipsoid record, ferry.mjs --refit: the same vertices,
// start and direction; lengths up to 0.073 m shorter, turns up to 0.24 deg
// apart, e0 0.12 deg). It fits at downtown's and at the joined world's
// origins. The coordinates below stay in the modeller's frame; the build's
// frame differs from it by centimetres.
const OUTLINE_LENGTHS = [1.535, 25.17, 3.912, 47.63, 8.901, 22.357, 20.895, 8.908, 49.089, 3.828, 25.926, 0.923, 12.08, 1.891, 2.237, 2.085, 1.92, 6.008, 2.148, 18.942, 18.021, 7.089, 3.333, 2.58, 2.396, 8.454, 32.053, 2.49, 4.411, 6.887, 11.994, 1.144, 13.28, 7.089, 1.657, 1.859, 6.779, 15.835, 10.583, 2.038, 8.167, 2.711, 2.552, 27.892, 26.766, 2.085, 2.196, 2.224, 1.367, 12.638];
const OUTLINE_TURNS = [90.59, -0.35, 0.03, 0, -90.17, 90.22, -0.11, 89.85, -89.8, 1.09, -1.33, 0.22, 89.53, 0.95, -0.59, 0.03, -0.5, 0.39, -0.01, -0.02, 90.25, -0.07, 0.04, 0.14, -0.15, -0.01, 0.03, -0.1, 0.16, -0.06, -0.02, 0.07, -0.04, -0.06, 0.27, -0.22, 0.03, -0.05, 0.06, -0.04, 0, -0.06, 0.17, -0.11, 89.77, 0.14, -0.33, 0.2, 0.26, -0.3];
// The bearing of e0 itself (the stub, NW corner to O), clockwise from north,
// in the same frame. Not the frame's fitted u axis (the length-weighted mean
// of e1..e3, e8..e11): the format defines this field as the direction of the
// file's first edge.
const E0_BEARING = 143.37;
// The bay-side gallery (the map's member w1189071405) is left out of the
// file, as the place's file has had it since 2026-11-26 (the stage-3 look).
const MEMBERS = ["w24460886", "w404449724", "w406710833", "w406710834", "w406710835", "w406710836", "w406710837", "w406710838", "w406710839"];
const STANDS_ON = "w661723975";
const BASE = { elevation_m: 3.43, ev: "measured: lidar-2023, median of the pier's ground returns (class 2) round the building, survey elevation (NAVD 88 inferred); D Frame, 1.1" };

// Outline corners in the frame (measured: map).
const NW = [-1.535, -0.009];
const SW = [199.72, 0.024];
const SE = [199.926, 47.33];
const NE = [-1.356, 47.262];
// The pavilion's front vertices e5, e6, e7 starts and the return lines' map
// vertices (measured: map).
const PAV_FRONT = [[76.684, -8.888], [99.039, -8.859], [119.933, -8.872]];
const PAV_RETURN_N = [[76.706, 0.012], [76.684, -8.888]];
const PAV_RETURN_S = [[119.933, -8.872], [119.961, 0.036]];
// The pavilion is the map's outline in front of the frame's v 0 (the wings'
// front line through e1), a footprint clip, so its walls are the map's: the
// far form draws the map's outline too (the range's footprint), and a typed
// copy of it lies within a millimetre of it (PLAN.md's frame is about 0.15 %
// short of the build's). Its lower u bound cuts nothing: from u 38.2 (the
// front edge e3-e4) to the return at 76.8 the outline lies behind v 0
// (measured: map, at the joined world's and downtown's origins); midway.
const PAV_FROM_U = 57.5;
const PAV_TOP = 14.0; // the cornice ledge (measured: lidar grid v -9..-8; D 1.3)
// The attic (D 1.3, default 6; R1 correction 2): band 1.0 m at d -8.0..-7.0,
// top 16.05 (measured lidar); its ends on the pavilion's returns (seen: c04 at
// R1's fitted camera puts the corners at u 77.1 and 120.3, the full width
// within 0.4 m); legs 1 m round the front corners to -6.0 (measured: grid).
const ATTIC = { front: -8.0, back: -7.0, legBack: -6.0, legWidth: 1.0, z: [14.0, 16.05] };

// --- The tower (D 1.4) ---------------------------------------------------
const TOWER_CENTRE = [98.6, 4.95]; // measured: map, all eight parts concentric
const TOWER_HALF = 10.75 / 2;
const C04 = "seen: c04 (2016-04-22) at R1's fitted camera";
const TOWER_STAGES = [
  ["shaft", { rect: [10.75, 10.75] }, 5.35, 40.1, "inferred: soffit over the through passage at 5.35 (estimated), width 10.75 measured on c04 (280 px against the 7.0 m dial's 182 px); top 40.1 from the c04 camera fit (P, +-1 m); square inferred; D 1.4 T1"],
  ["attic-band", { rect: [10.75, 10.75] }, 40.1, 42.2, "inferred: c04 camera fit (P) for both levels; width as the shaft; D 1.4 T2"],
  ["main-cornice", { rect: [12.05, 12.05] }, 42.2, 43.6, "inferred: top the lidar level 43.6 (R1: c04 at the fitted camera reads 43.4, residual +0.2); width the map part w404449724 12.05; square (D Open point 5); D 1.4 T3"],
  ["belfry-plinth", { rect: [10.75, 10.75] }, 43.6, 44.8, "inferred: plinth top 44.8 from the c04 camera fit (P, D 1.4 T4); width as the shaft"],
  ["belfry-core", { rect: [6.9, 6.9] }, 44.8, 48.6, "inferred: the solid core 6.9 m wide (measured c04, D default 14); top the lidar level 48.6 under the belfry cornice", { "plan.rect": "inferred: the core square, set back 1.9 m on every face; c20 (2018) at R2b's reading gives the set-back 1.6 (range 1.3-2.2), the square core's 1.9 within it" }],
  ["belfry-cornice", { rect: [11.11, 11.11] }, 48.6, 51.1, "inferred: lidar levels 48.6 and 51.1 (R1: c04 reads 50.6, residual +0.5, kept); width the map part w406710833 11.11; D 1.4 T5"],
  // Above the belfry cornice: re-set from c04 at R1's fitted camera (R1 Q3:
  // the lidar's 2 m peaks are scan lines, not ledges), residuals against the
  // stage-1 lidar-matched levels given; bounds kept: the lidar's highest
  // dense surface 70.4 and the 72.5 top.
  ["step-1", { rect: [10.65, 10.65] }, 51.1, 52.1, `${C04}: step top 52.1 (stage 1 had the lidar's 53.1: -1.0); width c04; D 1.4 T6`],
  ["step-2", { rect: [8.3, 8.3] }, 52.1, 54.5, `${C04}: step top 54.5 (stage 1 55.1: -0.6); width the map part w406710834 8.3`],
  ["step-3", { rect: [7.2, 7.2] }, 54.5, 56.0, `${C04}: step top 56.0 (stage 1 57.3: -1.3); width c04`],
  ["upper-stage", { rect: [5.8, 5.8] }, 56.0, 60.5, `${C04}: body from 56.0 to the cornice's foot at row 430, 60.5 at the cornice's depth (stage 1 59.6: +0.9); width 5.8 c04; D 1.4 T7`],
  ["upper-cornice", { rect: [6.6, 6.6] }, 60.5, 61.1, `${C04}: cornice top 61.1 (stage 1 61.6: -0.5); width 6.6 c04`],
  ["lower-lantern", { round: 2.5 }, 61.1, 65.6, `${C04}: crown ring top 66.6, the ring 1.0 m deep (inferred); stage 3: the solid drum 2.5 m inside a ring of 12 columns (D 1.4 T8, default 17; the columns are the solid lantern-columns); D 1.4 T8`],
  ["lower-lantern-cornice", { round: 4.8 }, 65.6, 66.6, `${C04}: crown ring top 66.6; ring 4.8 (map part w406710836)`],
  ["upper-lantern", { round: 1.5 }, 66.6, 70.4, `${C04}: the dome's base at 70.7, held to the lidar's highest dense surface 70.4 (measured, R1); stage 3: the drum 1.5 m (D default 17) inside a ring of 10 columns on the 2.5 m circle (map part w406710838); D 1.4 T9`],
];
const DOME = { base: 70.4, seat: 70.3, d: 2.3, h: 1.4, sides: 16, steps: 6 };
const FINIAL = { profile: [[0, 71.65], [0.2, 71.7], [0.25, 72.0], [0.1, 72.25], [0.1, 72.5], [0, 72.5]], sides: 12 };
const POLE = { bottom: 72.4, top: 79.3, d: 0.15, sides: 8 };
// Belfry colonnade (D 1.4 T4, default 14): four corner piers 1.5 m on each
// face (measured c04, square on plan inferred) and four columns a face, 0.48
// m thick at +-0.83 and +-2.44 m from the axis (measured c04), standing on the
// plinth (44.8) under the belfry cornice (48.6), their fronts on the face.
const BELFRY = { z: [44.8, 48.6], pier: 1.5, columns: [-2.44, -0.83, 0.83, 2.44], col: 0.48, colSides: 8 };

// --- The roof (stage 1; see MODEL-NOTES) -----------------------------------
// Profiles across d, clockwise in (d, z). Each point [d, z, mark of d, mark of z].
const FRONT_RANGE = [ // the wings' front range, d 0..9.0, its own solid
  [0, 0, "map", "base"],
  [0, 14.74, "map", "wallTop"], // wall top (R2 correction 1): lidar p90 of the front row 14.71-14.74 (measured, direct); c04 at the fitted camera reads 15.1
  [0.7, 14.74, "desc", "wallTop"],
  [0.7, 13.45, "desc", "xs"], // gutter
  [2.0, 13.45, "fit", "xs"],
  [3.0, 13.882, "fit", "fit"], // on the slope: the end windows' slice line
  [5.47, 14.95, "fit", "fit"], // ridge
  [6.0, 14.732, "fit", "fit"], // on the slope: the end windows' slice line
  [9.0, 13.5, "desc", "xs"], // valley, at the nave's step
  [9.0, 0, "desc", "base"],
];
// Behind the pavilion the front block has no parapet (lidar grid v 0..1 at
// u 80-90 and 108-118 reads 13.2): its front rises to the gutter only.
const FRONT_BEHIND = [FRONT_RANGE[0], [0, 13.45, "map", "xs"], ...FRONT_RANGE.slice(4)];
const TC_D = TOWER_CENTRE[1] + TOWER_HALF; // 10.325: the tower's back face
const TC_Z = +(15.3 + ((17.32 - 15.3) * (TC_D - 9.0)) / (14.5 - 9.0)).toFixed(3);
// Volumes that touch along a plane are set 1 mm apart (the rear range from the
// front block): touching faces whose corners are rounded independently leave
// slivers the format reads as faces drawn twice. 1 mm draws nothing visible.
const GAP = 0.001;
const REAR_D = 9.0 + GAP;
const REAR_FRONT = [
  [REAR_D, 12.65, "desc", "soffit"],
  [REAR_D, 15.3, "desc", "xs"], // the nave's front edge
  [TC_D, TC_Z, "map", "fit"], // on the nave slope, where the tower's back face meets it
  [14.5, 17.32, "aerial", "fit"], // skylight's front eave
];
const NAVE_M = [[16.75, 18.35, "desc", "xs"]]; // glass ridge
const NAVE_R = [[14.5, 18.55, "aerial", "grid"], [19.5, 18.55, "aerial", "grid"]]; // raised section's eaves
const RAISED_RIDGE = { d: 17.0, z: 19.5, hip: 2.5 };
const MIDDLE = [
  [19.5, 17.18, "aerial", "fit"],
  [23.5, 15.74, "desc", "xs"],
  [23.5, 13.5, "desc", "xs"],
  [24.6, 13.5, "fit", "xs"],
];
const BAY_GABLE = { valley: [24.6, 13.5], ridge: [31.25, 16.53], back: [39.47, 13.0] };
const MONITOR = { d: [28.75, 33.5], wall: 16.6, ridge: 17.45 };
const BACK = [
  [39.47, 13.0, "fit", "xs"],
  [43.27, 14.35, "fit", "fit"],
  [45.96, 13.35, "fit", "xs"],
  ["B", 13.35, "map", "xs"],
  ["B", 12.65, "map", "soffit"],
  [23.22, 12.65, "desc", "soffit"],
  [23.22, 15.15, "desc", "soffit"],
  [19.5, 16.83, "aerial", "soffit"],
  [17, 17.93, "aerial", "soffit"],
  [14.5, 16.83, "aerial", "soffit"],
  [10.64, 15, "desc", "soffit"],
  [TC_D, 12.65, "map", "soffit"], // the floor's point under the tower's back face
];
// Stations along u: the skylight's joints (seen aerial, D 1.6; 85.1 and 112.4
// read here) and the tower's side faces (measured: map centre, c04 width).
const TOWER_U = [TOWER_CENTRE[0] - TOWER_HALF, TOWER_CENTRE[0] + TOWER_HALF];
const SEGMENTS = [ // [from, to, kind, cut by the tower]
  ["N", 24.0, "M", false], [24.0, 50.2, "R", false], [50.2, 85.1, "M", false], [85.1, TOWER_U[0], "R", false],
  [TOWER_U[0], TOWER_U[1], "R", true], [TOWER_U[1], 112.4, "R", false], [112.4, 147.4, "M", false],
  [147.4, 173.7, "R", false], [173.7, "S", "M", false],
];

// --- Stage 2: the wings' bay grid (D 2.1) --------------------------------
// Bays numbered from the pavilion outward; grid lines are pier centre lines.
// North: from the pavilion's north return (map e4.start u 76.706) to the
// north-west corner (u -1.535): 78.241 m / 18 = 4.3467 m. South: from the
// south return (map e8.start u 119.961) to the south-west corner (u 199.72):
// 79.759 m / 18 = 4.4311 m. Count seen (c22 south 1960; c04 + c06 north);
// pitch inferred (D: measured 4.30 +-0.10; Open point 2).
// Stage-2 review (R2, review/review-stage2.md): pier centres read in c04 at
// R1's fitted camera, +-0.4 m (measured): north u 71.5, 67.0, 62.6, 58.2,
// 41.0, 36.6 (piers 1-4, 8, 9 from the pavilion); south 125.8, 130.2, 134.4,
// 138.8, 147.2, 151.7, 156.1 (piers 1-4, 6-8). The grid: pier 1's line fitted
// to them at a fixed pitch (least squares): north 4.30 (D's own measured pitch,
// c04 4.30 +-0.10), south 4.31 (the free fit gives 4.313). Residuals: north
// +0.30 +0.10 0.00 -0.10 -0.10 -0.20; south -0.02 +0.07 -0.04 +0.05 -0.17 +0.02
// +0.11. The grid closes on the wing's far corner with a stated end pier.
// Stage-2b (R2b, review/review-stage2b.md): the north end pier is about
// 1.0 m (0.8-1.3, c06 2026: 62 px against 62-65 px for the next pier,
// corrected for perspective); 18 bays at >= 4.30, c04's phase and a 1.0 m end
// pier do not fit in the mapped 78.24 m, so the slack goes into the junction
// pier beside the pavilion, which no front photo sees (c04: the pavilion
// hides u 73.1-76.7). North: end 1.0, pitch 4.29 (R2b's closing), junction by
// closing. South, the same reasoning: end 1.0 (D's c22 1960 reading 0.8 at
// the south-west corner; no current photo; taken as the north's), pitch 4.31
// (c04 spacing), junction by closing (hidden in c04 too). Both ends inferred
// +-0.8 until the owner's square-on photo (shot list 3).
const WINGS = {
  north: { pavilion: PAV_RETURN_N[0][0], corner: NW[0], endPier: 1.0, pitch: 4.29, dir: -1, bays: 18 },
  south: { pavilion: PAV_RETURN_S[1][0], corner: SW[0], endPier: 1.0, pitch: 4.31, dir: 1, bays: 18 },
};
// Depths (R2b, c08 2015 with a camera from two vanishing points, f 670 px;
// c20 for the belfry): ground arcade 2.2 m from the wall face to the glass
// at the back of the piers (range 1.8-2.8; piers about 2.2 deep by 1.15-1.4
// wide, the arch soffit the full depth); upper recess 1.2 m to the window
// frame (0.9-1.5). Inferred, grey. Whether a walk continues behind the glass
// is not seen: the back is a dark plane at 2.2 (open point).
// The bay unit. Width: one width 3.0 for both storeys, a CHOICE so both
// storeys share jamb lines (the generator cuts each arch within one slice);
// measured (R2, c04 fitted): ground 3.15-3.2, upper 2.90-2.92; D 3.0 / 2.9.
// Heights (R2, c04 at R1's fitted camera, +-0.15 m; the description's set sat
// 1.0-1.25 m low, scaled to 14.1 which is the dentil line, not the wall top):
// ground arch crown 4.4 (springing at 2.9 for a 1.5 m radius; the impost
// read at 2.7 is stage-3 moulding); upper recess sill 5.8, crown 11.8
// (springing 10.3 for the 1.5 m radius; the cap block's top read at 9.85 is
// stage-3 moulding). Depths: plain (see MARK.recessDepth): orange.
const BAY_UNIT = {
  width: 3.0,
  ground: { spring: 2.9, depth: 2.2 },
  upper: { sill: 5.8, spring: 10.3, depth: 1.2 },
  arcSegments: 8,
};
// Exceptions (D 2.1): bays 11-12 of both wings one flat-headed ground opening
// (seen c06 2026 north, c22 1960 south; south today inferred), head 3.3
// (inferred, D default 3), no middle post; north bay 2 a flat-headed doorway
// one bay wide (seen c04, c03), head taken as 3.3 (inferred).
const FLAT_HEAD = 4.4; // D: "head at about the arches' crown" (inferred); the crown is now 4.4 (R2)
const DOUBLE_FLAT = [11, 12];
const NORTH_DOORWAY = 2;
// End windows N1 and S1 (D Stage 4, default 22): the wing's bay unit turned
// onto the end wall, centre d 4.5 (inferred), on the front range's ends.
const END_UNIT_D = 4.5;

// --- Stage 2: flush openings (faces only; D defaults 4, 10, 13, 22) -------
const PAVILION_BAYS = { // D 2.2, measured c04 at 30.6 px/m (+-0.3)
  pairs: [77.9, 84.6, 93.8, 103.0, 112.2, 118.95], col: 0.85, pairGap: 1.1, colZ: [3.5, 11.7], colOut: 0.43, colSides: 12,
  pedestal: { width: 2.2, z: [0, 3.5], depth: 1.0 }, // depth plain (D default 5 gives none): invented
  arches: { centres: [89.3, 98.3, 107.4], width: 6.3, spring: 7.9, entrance: 4.3, band: [4.3, 6.1] },
  // side bays' small arch: R2 in c04 at the fitted camera: crown 6.9 +-0.3, 3.9 m wide (120 px at 31.0 px/m); a half-circle: springing 4.95
  sides: { centres: [81.25, 115.6], windows: { width: 1.0, pitch: 1.45, z: [9.0, 11.0] }, arch: { width: 3.9, spring: 4.95 } },
};

// --- Surfaces (stage 4): one palette swatch per part (docs/BUILDINGS.md in
// the harness, Colours: a building file names a swatch for every surface,
// never a colour; the harness refuses a colour). Each swatch is the one of the
// part's material (the description, D 3: coated stone walls and tower, a
// smooth coated bay side, standing-seam roofs, glass, dark mullions, painted
// metal) nearest in sRGB to the flat colour sampled from dated daylight
// photos (the 2016 c04 is at dusk and not used for colour); that sample is
// kept beside each as the photo's evidence. The blue flags take
// painted_smooth.8, the palette's one blue: the nearest by CIELAB dE76 (47),
// where the sRGB-nearest is a grey (painted_smooth.5, 113 against 136). The
// flags drift from the photos (dE76): yellow 42 (to a tan), blue 47 (to a
// navy), red 25-26 (to a brick red), white 1. `swatch` on a volume or a stage
// ("<stack>/<stage>"), a solid's named parts (its triangle groups below) as
// `parts`; every volume, stage and solid names one (applySwatches refuses one
// left to the harness's default).
const SURFACES = {
  sources: {
    wall: "c06 2026-08-04 pier in midday sun C2C4BE and the description's #AEB0AA (c06): taken between",
    bay_side: "c19 2025-07-12 bay wall #939289 (D 3, measured)",
    roof: "c06 2026 front range dark grey standing seam; aerial-2024 #847D72 in full sun: darkened",
    glass: "c06 2026 glass 0F141A in shade: lifted for a game read",
    frames: "c06 2026 mullions 686C5E",
    tower: "c01 2024 and c06 2026: one shade lighter than the wings (D 3)",
    sign: "c19 2025 white capitals; c04/c02 dark steel lattice",
    flags: "c02 2022 and c06 2026: yellow, blue, white, red flags (they vary by date); the tower's US flag drawn red",
  },
  volumes: {
    // "<swatch> <the photo colour it stands for>"
    "front-range-north": { default: "stone_terracotta.4 #B4B6AF", reveal: "stone_terracotta.5 #A2A49D", "arcade-back": "glass.2 #222A33", "window-back": "glass.2 #26303A", roof: "metal_sheet.2 #75726C", floor: "exposed_concrete.2 #75726C" },
    "front-range-south": { default: "stone_terracotta.4 #B4B6AF", reveal: "stone_terracotta.5 #A2A49D", "arcade-back": "glass.2 #222A33", "window-back": "glass.2 #26303A", roof: "metal_sheet.2 #75726C", floor: "exposed_concrete.2 #75726C" },
    "front-behind-pavilion-north": { default: "stone_terracotta.4 #B4B6AF", roof: "metal_sheet.2 #75726C" },
    "front-behind-pavilion-south": { default: "stone_terracotta.4 #B4B6AF", roof: "metal_sheet.2 #75726C" },
    range: { default: "metal_sheet.2 #75726C", "bay-wall": "painted_smooth.5 #939289", "end-wall": "painted_smooth.5 #939289", skylight: "glass.6 #5E6873", monitor: "metal_sheet.2 #75726C", "front-wall": "stone_terracotta.4 #B4B6AF", "tower-cut": "stone_terracotta.4 #B4B6AF" },
    pavilion: "stone_terracotta.4 #B4B6AF",
    "pavilion-attic": "stone_terracotta.4 #B8BAB3",
    "pavilion-attic-north": "stone_terracotta.4 #B8BAB3",
    "pavilion-attic-south": "stone_terracotta.4 #B8BAB3",
    tower: "stone_terracotta.4 #C3C1B9",
    "tower/belfry-core": "stone_terracotta.5 #9E9C95",
    "belfry-colonnade": "stone_terracotta.4 #C3C1B9",
    dome: "stone_terracotta.4 #BDBBB3",
    finial: "stone_terracotta.4 #BDBBB3",
    flagpole: "painted_smooth.1 #DADAD6",
    "pavilion-columns": "stone_terracotta.4 #BCBDB6",
    "pavilion-pedestal-1": "stone_terracotta.4 #BCBDB6",
    "pavilion-pedestal-2": "stone_terracotta.4 #BCBDB6",
    "pavilion-pedestal-3": "stone_terracotta.4 #BCBDB6",
    "pavilion-pedestal-4": "stone_terracotta.4 #BCBDB6",
    "pavilion-pedestal-5": "stone_terracotta.4 #BCBDB6",
    "pavilion-pedestal-6": "stone_terracotta.4 #BCBDB6",
    "wing-cornices": "stone_terracotta.4 #BFC1BA",
    "pavilion-cornice": "stone_terracotta.4 #BFC1BA",
    "wing-window-frames": { default: "frame.0 #5E6358", panel: "painted_smooth.5 #8E918A" },
    "tower-ball-finials": "stone_terracotta.4 #C3C1B9",
    "lantern-columns": "stone_terracotta.4 #C3C1B9",
    "roof-flagpoles": "painted_smooth.1 #DADAD6",
    flags: { "flag-0": "painted_smooth.3 #E3C23A", "flag-1": "painted_smooth.8 #2F6FCF", "flag-2": "painted_smooth.0 #EEEEEA", "flag-3": "painted_smooth.7 #C2362B", "flag-4": "painted_smooth.8 #2F6FCF", "flag-us": "painted_smooth.7 #B22234" },
    "sign-san-francisco-letters": "painted_smooth.0 #F2F1EC",
    "sign-port-of-letters": "painted_smooth.0 #F2F1EC",
    "sign-san-francisco-frame": "metal_sheet.3 #3B3E42",
    "sign-port-of-frame": "metal_sheet.3 #3B3E42",
  },
};

// --- Sign (stage 1) ------------------------------------------------------
const SIGN = { d: [23.45, 23.75], letters: [18.3, 21.0], foot: 15.6, words: [["sign-san-francisco", "SAN FRANCISCO", 55, 82], ["sign-port-of", "PORT OF", 113, 129]] };

const MARK = {
  soffit: "inferred: roof underside above the nave and tenant shells, following the lidar roof",
  map: "measured: map outline w558731934 at the snapshot (work/map-derived.json)",
  base: "measured: the deck, z 0 (fit.base)",
  xs: "measured: lidar-2023 roof cross-section and grid",
  grid: "measured: lidar-2023 roof grid (2 m x 1 m cells)",
  fit: "measured: lidar-2023 cross-section, where two fitted slopes meet (bin medians within 0.25 m; see MODEL-NOTES)",
  desc: "measured: lidar-2023 as read in the description (D 1.2 table and default 8)",
  aerial: "seen: aerial-2024 (rectified, 0.1 m/px): the skylight band d 14.5..19.5 (D 1.6)",
  joint: "seen: aerial-2024 joints of the skylight's sections, corrected for lean (D 1.6); u 85.1 and 112.4 read here from the aerial under the tower's shadow, corrected the same way",
  hip: "inferred: hipped top of the raised sections (seen c04 2016, c06 2026; D 1.6): ridge 19.5 from the grid, its line at the band's middle, hips at the sides' slope",
  monitor: "measured: lidar-2023 roof grid, the raised band on the bay range; seen as a band in aerial-2024",
  tower: "measured: the tower's side faces, map centre and the 10.75 m width (c04)",
  plainDepth: "inferred: the pedestal's depth, an estimate of a seen object (c04): about 1.0 m (range 0.9-1.3), enclosing the 0.85 m column standing 0.43 m off the wall with a small margin",
  recessDepth: "inferred: recess depth from c08 (2015) at R2b's vanishing-point camera: ground arcade 2.2 m to the glass (range 1.8-2.8), upper recess 1.2 m to the window frame (0.9-1.5); the ground arcade's back a dark plane at 2.2 (whether a walk continues behind the glass is not seen)",
  wallTop: "measured: wall top 14.74, lidar-2023 90th percentile of the front row (14.71 cross-section, 14.74 R2); c04 at R1's fitted camera reads 15.1 (R2): the direct measure taken; the description's 14.1 is the dentil line",
};

// ===========================================================================
// GEOMETRY HELPERS
// ===========================================================================

const r4 = (x) => Math.round(x * 1e4) / 1e4;
const sub = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const lerp = (a, b, t) => a + (b - a) * t;

// The wall frame: d from the front line NW-SW.
const SLOPE_F = (SW[1] - NW[1]) / (SW[0] - NW[0]);
const vFront = (u) => NW[1] + (u - NW[0]) * SLOPE_F;
const W = (u, d, z) => [u, vFront(u) + d, z];
// The end planes in wall coordinates: u at depth d on the NW-NE and SW-SE lines.
const endU = (A, B) => {
  const k = (B[0] - A[0]) / (B[1] - A[1]);
  return (d) => A[0] + (k * (d + vFront(A[0]) - A[1])) / (1 - k * SLOPE_F);
};
const uNorth = endU(NW, NE);
const uSouth = endU(SW, SE);
const vBack = (u) => lerp(NE[1], SE[1], (u - NE[0]) / (SE[0] - NE[0]));

// A mesh under construction: vertices merged by exact (rounded) position.
function meshBuilder() {
  const vertices = [];
  const marks = [];
  const index = new Map();
  const triangles = [];
  const groups = [];
  const vertex = (p, m = [null, null, null]) => {
    const q = p.map(r4);
    const key = q.join(",");
    if (!index.has(key)) { index.set(key, vertices.length); vertices.push(q); marks.push([...m]); } else {
      const k = index.get(key);
      m.forEach((x, i) => { if (x && !marks[k][i]) marks[k][i] = x; });
    }
    return index.get(key);
  };
  const tri = (t, out, group) => {
    const [a, b, c] = t.map((k) => vertices[k]);
    const n = cross(sub(b, a), sub(c, a));
    if (Math.hypot(...n) < 1e-9) throw new Error(`degenerate triangle in ${group} at ${a}`);
    const tt = dot(n, out) < 0 ? [t[0], t[2], t[1]] : t;
    if (groups.length === 0 || groups.at(-1).part !== group) groups.push({ part: group, first: triangles.length, count: 0 });
    groups.at(-1).count += 1;
    triangles.push(tt);
  };
  // A planar polygon (vertex indices) by ear clipping in its plane, facing `out`.
  const polygon = (idsIn, out, group) => {
    const ids = idsIn.filter((k, i) => k !== idsIn[(i + 1) % idsIn.length]);
    const n = out.map(Math.abs);
    const drop = n.indexOf(Math.max(...n));
    const [i, j] = [0, 1, 2].filter((x) => x !== drop);
    const flat = ids.map((k) => [vertices[k][i], vertices[k][j]]);
    let area = 0;
    for (let k = 0; k < flat.length; k += 1) { const [a, b] = [flat[k], flat[(k + 1) % flat.length]]; area += a[0] * b[1] - b[0] * a[1]; }
    const ring = flat.map((_, k) => k);
    if (area < 0) ring.reverse();
    const ccw = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const inside = (p, a, b, c) => ccw(a, b, p) >= -1e-10 && ccw(b, c, p) >= -1e-10 && ccw(c, a, p) >= -1e-10;
    let guard = 0;
    while (ring.length > 3) {
      if ((guard += 1) > 100000) throw new Error(`ear clipping failed for ${group}`);
      let cut = false;
      for (let k = 0; k < ring.length; k += 1) {
        const [pa, pb, pc] = [ring[(k + ring.length - 1) % ring.length], ring[k], ring[(k + 1) % ring.length]];
        const [a, b, c] = [flat[pa], flat[pb], flat[pc]];
        if (ccw(a, b, c) <= 1e-10) continue;
        const same = (q, r) => q[0] === r[0] && q[1] === r[1];
        if (ring.some((q) => q !== pa && q !== pb && q !== pc && !same(flat[q], a) && !same(flat[q], b) && !same(flat[q], c) && inside(flat[q], a, b, c))) continue;
        tri([ids[pa], ids[pb], ids[pc]], out, group);
        ring.splice(k, 1);
        cut = true;
        break;
      }
      if (!cut) {
        // Only collinear tips left: drop one that lies between its neighbours.
        const k = ring.findIndex((pb, kk) => Math.abs(ccw(flat[ring[(kk + ring.length - 1) % ring.length]], flat[pb], flat[ring[(kk + 1) % ring.length]])) <= 1e-10);
        if (k < 0) throw new Error(`ear clipping found no ear for ${group}`);
        ring.splice(k, 1);
      }
    }
    if (Math.abs(ccw(flat[ring[0]], flat[ring[1]], flat[ring[2]])) > 1e-10) tri(ring.map((q) => ids[q]), out, group);
  };
  const quad = (a, b, c, d, out, group) => polygon([a, b, c, d], out, group);
  return { vertices, marks, triangles, groups, vertex, polygon, quad, tri };
}

// Several closed shells as one solid.
function mergeMeshes(list) {
  const out = { vertices: [], marks: [], triangles: [], groups: [] };
  for (const m of list) {
    const off = out.vertices.length;
    const toff = out.triangles.length;
    out.vertices.push(...m.vertices);
    out.marks.push(...m.marks);
    out.triangles.push(...m.triangles.map((t) => t.map((i) => i + off)));
    out.groups.push(...m.groups.map((g) => ({ ...g, first: g.first + toff })));
  }
  return out;
}

function prismSolid(ring, z0, z1, mark, group, markOf = null) {
  const m = meshBuilder();
  const mk = (k) => (markOf ? markOf(k) : mark);
  const lo = ring.map((p, k) => m.vertex([p[0], p[1], z0], mk(k)));
  const hi = ring.map((p, k) => m.vertex([p[0], p[1], z1], mk(k)));
  m.polygon([...lo].reverse(), [0, 0, -1], group);
  m.polygon(hi, [0, 0, 1], group);
  ring.forEach((p, k) => {
    const q = ring[(k + 1) % ring.length];
    m.quad(lo[k], lo[(k + 1) % ring.length], hi[(k + 1) % ring.length], hi[k], [q[1] - p[1], -(q[0] - p[0]), 0], group);
  });
  return m;
}
const ngon = (c, d, sides, turn = 0.5) => Array.from({ length: sides }, (_, j) => {
  const a = (2 * Math.PI * (j + turn)) / sides;
  return [c[0] + (d / 2) * Math.cos(a), c[1] + (d / 2) * Math.sin(a)];
});

function revolveSolid(c, profile, sides, mark, group) {
  const m = meshBuilder();
  const at = (r, z, j) => { const a = (2 * Math.PI * (j + 0.5)) / sides; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), z]; };
  const rings = profile.map(([r, z]) => (r === 0 ? [m.vertex([c[0], c[1], z], mark)] : Array.from({ length: sides }, (_, j) => m.vertex(at(r, z, j), mark))));
  for (let i = 0; i + 1 < rings.length; i += 1) {
    const [lo, hi] = [rings[i], rings[i + 1]];
    for (let j = 0; j < sides; j += 1) {
      const j1 = (j + 1) % sides;
      const a = (2 * Math.PI * (j + 1)) / sides;
      const dz = profile[i + 1][1] - profile[i][1];
      const dr = profile[i + 1][0] - profile[i][0];
      const outward = [Math.cos(a) * dz, Math.sin(a) * dz, -dr];
      if (lo.length === 1) m.tri([lo[0], hi[j], hi[j1]], outward, group);
      else if (hi.length === 1) m.tri([lo[j], lo[j1], hi[0]], outward, group);
      else m.quad(lo[j], lo[j1], hi[j1], hi[j], outward, group);
    }
  }
  return m;
}

// ===========================================================================
// FACES WITH OPENINGS (2D, x along the face, y up)
// ===========================================================================
// An opening: { x0, x1, y0 (0: a notch from the ground), kind "arch" (round
// head, radius (x1-x0)/2, springing `spring`) or "flat" (head `top`), depth,
// id }. Arches fill exactly one slice; flat openings may span several.
// Returns the face's polygons (outside the openings), each opening's outline
// at the face (for its recess), and the slice lines.
function faceWithOpenings(x0, x1, top, openings, arcN) {
  const xs = [...new Set([x0, x1, ...openings.flatMap((o) => [o.x0, o.x1])])].sort((a, b) => a - b);
  const topAt = (x) => {
    for (let k = 0; k + 1 < top.length; k += 1) {
      const [a, b] = [top[k], top[k + 1]];
      if (x >= a[0] && x <= b[0] && b[0] > a[0]) return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
    }
    if (x === top[0][0]) return top[0][1];
    return top.at(-1)[1];
  };
  const jt = (o) => (o.kind === "arch" ? o.spring : o.top);
  const headPts = (o, xa, xb) => { // the opening's head from left to right within [xa, xb]
    if (o.kind === "flat") return [[xa, o.top], [xb, o.top]];
    const r = (o.x1 - o.x0) / 2;
    const cx = (o.x0 + o.x1) / 2;
    const pts = [[o.x0, o.spring]];
    for (let k = 1; k < arcN; k += 1) { const a = Math.PI - (k * Math.PI) / arcN; pts.push([cx + r * Math.cos(a), o.spring + r * Math.sin(a)]); }
    pts.push([o.x1, o.spring]);
    return pts;
  };
  const events = (x) => {
    const ys = new Set();
    for (const o of openings) {
      if (o.x0 === x || o.x1 === x) { if (o.y0 > 0) ys.add(o.y0); ys.add(jt(o)); }
      else if (o.x0 < x && x < o.x1) { ys.add(jt(o)); if (o.y0 > 0) ys.add(o.y0); }
    }
    return [...ys];
  };
  const side = (x, ya, yb) => events(x).filter((y) => y > Math.min(ya, yb) + 1e-9 && y < Math.max(ya, yb) - 1e-9).sort((p, q) => (ya < yb ? p - q : q - p)).map((y) => [x, y]);
  const topBetween = (xa, xb) => top.filter((p) => p[0] > xa + 1e-9 && p[0] < xb - 1e-9);
  const polys = [];
  for (let s = 0; s + 1 < xs.length; s += 1) {
    const [xa, xb] = [xs[s], xs[s + 1]];
    const here = openings.filter((o) => o.x0 < xb - 1e-9 && o.x1 > xa + 1e-9).sort((p, q) => p.y0 - q.y0);
    for (const o of here) if (o.kind === "arch" && (o.x0 !== xa || o.x1 !== xb)) throw new Error(`arch ${o.id} does not fill its slice`);
    // Bands: from the ground (or the opening below) to the opening above (or the top).
    let lower = null;
    for (let k = 0; k <= here.length; k += 1) {
      const upper = here[k] ?? null;
      const yBottomL = lower ? jt(lower) : 0;
      if (upper && upper.y0 === 0) { lower = upper; continue; }
      const bottom = lower ? headPts(lower, xa, xb) : [[xa, 0], [xb, 0]];
      const yTopR = upper ? upper.y0 : topAt(xb);
      const yTopL = upper ? upper.y0 : topAt(xa);
      const poly = [...bottom, ...side(xb, bottom.at(-1)[1], yTopR), [xb, yTopR]];
      if (upper) poly.push([xa, upper.y0]);
      else poly.push(...topBetween(xa, xb).reverse(), [xa, yTopL]);
      poly.push(...side(xa, yTopL, yBottomL));
      polys.push(poly);
      lower = upper;
    }
  }
  const outlines = openings.map((o) => {
    const inner = xs.filter((x) => x > o.x0 + 1e-9 && x < o.x1 - 1e-9);
    const head = o.kind === "flat" ? [[o.x0, o.top], ...inner.map((x) => [x, o.top]), [o.x1, o.top]] : headPts(o, o.x0, o.x1);
    if (o.y0 === 0) return { o, closed: false, pts: [[o.x0, 0], ...head, [o.x1, 0]] };
    return { o, closed: true, pts: [[o.x0, o.y0], ...head, [o.x1, o.y0], ...inner.reverse().map((x) => [x, o.y0])] };
  });
  return { polys, outlines, xs };
}

// Cut an opening's recess into a solid: its reveals and its back.
// P(x, y, t): the 3D point at face position (x, y) and depth t into the solid;
// hint(dx, dy): a 3D direction for a 2D direction in the face; backOut: the
// back's facing (out of the solid, toward the street).
function recess(m, outline, P, hint, backOut, marks, groupBack, depthMarks = marks) {
  const { o, pts, closed } = outline;
  const c = [(o.x0 + o.x1) / 2, (o.y0 + (o.kind === "arch" ? o.spring + (o.x1 - o.x0) / 2 : o.top)) / 2];
  const n = pts.length;
  const segs = closed ? n : n - 1;
  for (let k = 0; k < segs; k += 1) {
    const [p, q] = [pts[k], pts[(k + 1) % n]];
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    // Facing into the opening: toward its centre, across the segment.
    let h = [c[0] - mid[0], c[1] - mid[1]];
    const t = [q[0] - p[0], q[1] - p[1]];
    const tl = Math.hypot(...t);
    const along = (h[0] * t[0] + h[1] * t[1]) / (tl * tl);
    h = [h[0] - along * t[0], h[1] - along * t[1]];
    m.quad(m.vertex(P(p[0], p[1], 0), marks), m.vertex(P(q[0], q[1], 0), marks), m.vertex(P(q[0], q[1], o.depth), depthMarks), m.vertex(P(p[0], p[1], o.depth), depthMarks), hint(h[0], h[1]), "reveal");
  }
  m.polygon(pts.map((p) => m.vertex(P(p[0], p[1], o.depth), depthMarks)), backOut, groupBack);
}

// ===========================================================================
// THE FRONT RANGE (wings' front block, d 0..9, with the bay grid)
// ===========================================================================

function wingOpenings(wing) {
  const { endPier: endW, pitch: p, dir, bays, pavilion, corner } = WINGS[wing];
  const half = BAY_UNIT.width / 2;
  const out = [];
  const last = corner - dir * (endW + half);
  const centre = (k) => last - dir * p * (bays - k);
  const edges = (k) => [Math.min(centre(k) - half, centre(k) + half), Math.max(centre(k) - half, centre(k) + half)];
  for (let k = 1; k <= bays; k += 1) {
    const [x0, x1] = edges(k);
    out.push({ id: `${wing}-${k}-upper`, x0, x1, y0: BAY_UNIT.upper.sill, kind: "arch", spring: BAY_UNIT.upper.spring, depth: BAY_UNIT.upper.depth, part: "window-recess" });
    if (DOUBLE_FLAT.includes(k)) continue;
    if (wing === "north" && k === NORTH_DOORWAY) out.push({ id: `${wing}-${k}-door`, x0, x1, y0: 0, kind: "flat", top: FLAT_HEAD, depth: BAY_UNIT.ground.depth, part: "arcade" });
    else out.push({ id: `${wing}-${k}-arch`, x0, x1, y0: 0, kind: "arch", spring: BAY_UNIT.ground.spring, depth: BAY_UNIT.ground.depth, part: "arcade" });
  }
  const [a, b] = [edges(DOUBLE_FLAT[0]), edges(DOUBLE_FLAT[1])];
  out.push({ id: `${wing}-11-12-flat`, x0: Math.min(a[0], b[0]), x1: Math.max(a[1], b[1]), y0: 0, kind: "flat", top: FLAT_HEAD, depth: BAY_UNIT.ground.depth, part: "arcade" });
  const junction = Math.abs(centre(1) - pavilion) - half;
  const endPier = Math.abs(corner - centre(bays)) - half;
  return { openings: out, pitch: p, centres: Array.from({ length: bays }, (_, k) => centre(k + 1)), junction, endPier };
}

const endUnit = (id) => [
  { id: `${id}-arch`, x0: END_UNIT_D - BAY_UNIT.width / 2, x1: END_UNIT_D + BAY_UNIT.width / 2, y0: 0, kind: "arch", spring: BAY_UNIT.ground.spring, depth: BAY_UNIT.ground.depth, part: "arcade" },
  { id: `${id}-upper`, x0: END_UNIT_D - BAY_UNIT.width / 2, x1: END_UNIT_D + BAY_UNIT.width / 2, y0: BAY_UNIT.upper.sill, kind: "arch", spring: BAY_UNIT.upper.spring, depth: BAY_UNIT.upper.depth, part: "window-recess" },
];

// A front-range piece between two end planes: uStart(d), uEnd(d); openings on
// the front face (x = u) and on either end (x = d).
function frontRangePiece({ uStart, uEnd, front, startOps, endOps, C = FRONT_RANGE }) {
  const m = meshBuilder();
  const mk = [null, null, null];
  const topY = C[1][1];
  const arcN = BAY_UNIT.arcSegments;
  // Front face (d = 0).
  const f = faceWithOpenings(uStart(0), uEnd(0), [[uStart(0), topY], [uEnd(0), topY]], front, arcN);
  for (const poly of f.polys) m.polygon(poly.map(([x, y]) => m.vertex(W(x, 0, y), mk)), [0, -1, 0], "front-wall");
  for (const ol of f.outlines) recess(m, ol, (x, y, t) => W(x, t, y), (hx, hy) => [hx, 0, hy], [0, -1, 0], mk, ol.o.part === "arcade" ? "arcade-back" : "window-back", [null, "recessDepth", null]);
  // End faces (x = d along the cross-section's top).
  const capTop = C.slice(1, -1).map(([d, z]) => [d, z]);
  const caps = [[uStart, startOps, -1], [uEnd, endOps, +1]];
  const capFaces = caps.map(([uf, ops, sgn]) => {
    const g = faceWithOpenings(0, C.at(-1)[0], capTop, ops, arcN);
    const P = (x, y, t) => W(uf(x) - sgn * t, x, y);
    for (const poly of g.polys) m.polygon(poly.map(([x, y]) => m.vertex(P(x, y, 0), mk)), [sgn, 0, 0], "end-wall");
    for (const ol of g.outlines) recess(m, ol, P, (hx, hy) => [0, hx, hy], [sgn, 0, 0], mk, ol.o.part === "arcade" ? "arcade-back" : "window-back", ["recessDepth", null, null]);
    return { g, uf, sgn };
  });
  // The parapet top (C[1] -> C[2]) with the front face's slice points.
  const xsFront = f.xs;
  m.polygon([...xsFront.map((x) => m.vertex(W(x, 0, topY), mk)), m.vertex(W(uEnd(C[2][0]), C[2][0], topY), mk), m.vertex(W(uStart(C[2][0]), C[2][0], topY), mk)], [0, 0, 1], "roof");
  // Other strips of the cross-section, from C[2] to the back face's foot.
  for (let i = 2; i < C.length - 1; i += 1) {
    const [p, q] = [C[i], C[i + 1]];
    const out = [0, -(q[1] - p[1]), q[0] - p[0]];
    m.quad(m.vertex(W(uStart(p[0]), p[0], p[1]), mk), m.vertex(W(uStart(q[0]), q[0], q[1]), mk), m.vertex(W(uEnd(q[0]), q[0], q[1]), mk), m.vertex(W(uEnd(p[0]), p[0], p[1]), mk), out, i === C.length - 2 ? "back-wall" : "roof");
  }
  // The floor, with the ground openings' notches.
  const notchesFront = front.filter((o) => o.y0 === 0).sort((a, b) => a.x0 - b.x0);
  const inNotch = (x, list) => list.some((o) => x > o.x0 + 1e-9 && x < o.x1 - 1e-9);
  const floor = [];
  for (const x of xsFront) {
    if (inNotch(x, notchesFront)) continue;
    const startsNotch = notchesFront.find((o) => o.x0 === x);
    const endsNotch = notchesFront.find((o) => o.x1 === x);
    if (endsNotch) floor.push([x, endsNotch.depth], [x, 0]);
    if (startsNotch) floor.push([x, 0], [x, startsNotch.depth]);
    if (!startsNotch && !endsNotch) floor.push([x, 0]);
  }
  const floorPts = floor.map(([x, d]) => W(x, d, 0));
  const capFloor = ({ g, uf, sgn }, ops) => {
    const notches = ops.filter((o) => o.y0 === 0);
    const pts = [];
    for (const x of g.xs) {
      if (inNotch(x, notches)) continue;
      const s = notches.find((o) => o.x0 === x);
      const e = notches.find((o) => o.x1 === x);
      if (e) pts.push(W(uf(x) - sgn * e.depth, x, 0), W(uf(x), x, 0));
      if (s) pts.push(W(uf(x), x, 0), W(uf(x) - sgn * s.depth, x, 0));
      if (!s && !e) pts.push(W(uf(x), x, 0));
    }
    return pts;
  };
  const endPts = capFloor(capFaces[1], endOps); // d from 0 to 9 at the end
  const startPts = capFloor(capFaces[0], startOps).reverse(); // d from 9 to 0 at the start
  const ring = [...floorPts, ...endPts, ...startPts];
  m.polygon(ring.map((p) => m.vertex(p, mk)), [0, 0, -1], "floor");
  return { m, f };
}

// ===========================================================================
// THE REAR RANGE (d 9 to the bay side)
// ===========================================================================

const gableZ = (d) => (d <= BAY_GABLE.ridge[0]
  ? lerp(BAY_GABLE.valley[1], BAY_GABLE.ridge[1], (d - BAY_GABLE.valley[0]) / (BAY_GABLE.ridge[0] - BAY_GABLE.valley[0]))
  : lerp(BAY_GABLE.ridge[1], BAY_GABLE.back[1], (d - BAY_GABLE.ridge[0]) / (BAY_GABLE.back[0] - BAY_GABLE.ridge[0])));
const R1 = [MONITOR.d[0], +gableZ(MONITOR.d[0]).toFixed(3), "monitor", "fit"];
const R2 = [MONITOR.d[1], +gableZ(MONITOR.d[1]).toFixed(3), "monitor", "fit"];
const BAY_M = [R1, [MONITOR.d[0], MONITOR.wall, "monitor", "monitor"], [BAY_GABLE.ridge[0], MONITOR.ridge, "monitor", "monitor"], [MONITOR.d[1], MONITOR.wall, "monitor", "monitor"], R2];
const BAY_R = [R1, [BAY_GABLE.ridge[0], BAY_GABLE.ridge[1], "fit", "fit"], R2];
const NAVE_START = REAR_FRONT.at(-1);
const NAVE_END = MIDDLE[0];
const rearProfile = (kind, cut) => {
  const full = [...REAR_FRONT, ...(kind === "M" ? NAVE_M : NAVE_R), ...MIDDLE, ...(kind === "M" ? BAY_M : BAY_R), ...BACK];
  return cut ? full.slice(2) : full; // the cut profile starts at the tower's back face
};

function stationPoint(st, [d, z]) {
  if (d === "B") return st === "N" ? [NE[0], NE[1], z] : st === "S" ? [SE[0], SE[1], z] : [st, vBack(st), z];
  const u = st === "N" ? uNorth(d) : st === "S" ? uSouth(d) : st;
  return W(u, d, z);
}

function rearRangeSolid() {
  const m = meshBuilder();
  const stMark = (s) => (typeof s !== "number" ? "map" : TOWER_U.includes(s) ? "tower" : "joint");
  const V = (s, p) => m.vertex(stationPoint(s, p), [stMark(s), p[2], p[3]]);
  const isHipEdge = (kind, p, q) => kind === "R" && p === NAVE_R[0] && q === NAVE_R[1];
  SEGMENTS.forEach(([a, b, kind, cut]) => {
    const prof = rearProfile(kind, cut);
    const n = prof.length;
    for (let i = 0; i < n; i += 1) {
      const [p, q] = [prof[i], prof[(i + 1) % n]];
      if (isHipEdge(kind, p, q)) continue;
      const dp = p[0] === "B" ? 47.3 : p[0];
      const dq = q[0] === "B" ? 47.3 : q[0];
      m.quad(V(a, p), V(a, q), V(b, q), V(b, p), [0, -(q[1] - p[1]), dq - dp], partOf(p, q, kind, cut));
    }
  });
  // Hipped tops over each run of raised sections.
  const runs = [];
  SEGMENTS.forEach(([a, b, kind]) => {
    if (kind !== "R") return;
    if (runs.length && runs.at(-1).at(-1) === a) runs.at(-1).push(b); else runs.push([a, b]);
  });
  for (const sts of runs) {
    const [ua, ub] = [sts[0], sts.at(-1)];
    const [v0, v1] = [NAVE_R[0][0], NAVE_R[1][0]];
    const rise = RAISED_RIDGE.z - NAVE_R[0][1];
    const rA = m.vertex(W(ua + RAISED_RIDGE.hip, RAISED_RIDGE.d, RAISED_RIDGE.z), ["hip", "hip", "hip"]);
    const rB = m.vertex(W(ub - RAISED_RIDGE.hip, RAISED_RIDGE.d, RAISED_RIDGE.z), ["hip", "hip", "hip"]);
    m.polygon([...sts.map((s) => V(s, NAVE_R[0])), rB, rA], [0, -rise, RAISED_RIDGE.d - v0], "skylight");
    m.polygon([...[...sts].reverse().map((s) => V(s, NAVE_R[1])), rA, rB], [0, rise, v1 - RAISED_RIDGE.d], "skylight");
    m.tri([V(ua, NAVE_R[1]), V(ua, NAVE_R[0]), rA], [-rise, 0, RAISED_RIDGE.hip], "skylight");
    m.tri([V(ub, NAVE_R[0]), V(ub, NAVE_R[1]), rB], [rise, 0, RAISED_RIDGE.hip], "skylight");
  }
  // Joints between segments whose profiles differ.
  for (let j = 0; j + 1 < SEGMENTS.length; j += 1) {
    const L = SEGMENTS[j];
    const R = SEGMENTS[j + 1];
    const u = L[1];
    const toward = (higherIsLeft) => (higherIsLeft ? [1, 0, 0] : [-1, 0, 0]);
    if (L[2] !== R[2]) {
      m.polygon([NAVE_START, ...NAVE_R, NAVE_END, ...NAVE_M.slice().reverse()].map((p) => V(u, p)), toward(L[2] === "R"), "skylight");
      m.polygon([...BAY_M, BAY_R[1]].map((p) => V(u, p)), toward(L[2] === "M"), "monitor");
    }
    if (L[3] !== R[3]) {
      m.polygon([REAR_FRONT[0], REAR_FRONT[1], REAR_FRONT[2], [TC_D, 12.65, "map", "soffit"]].map((p) => V(u, p)), toward(R[3]), "tower-cut");
    }
  }
  m.polygon(rearProfile("M", false).map((p) => V("N", p)), [-1, 0, 0], "end-wall");
  m.polygon(rearProfile("M", false).map((p) => V("S", p)), [1, 0, 0], "end-wall");
  return m;
}

function partOf(p, q, kind, cut) {
  const ds = [p[0], q[0]];
  if (ds.every((d) => d === "B")) return "bay-wall";
  if (p[1] === 0 && q[1] === 0) return "floor";
  if (ds.every((d) => d === REAR_D) || (cut && ds.every((d) => d === TC_D))) return "front-wall";
  const nums = ds.filter((d) => typeof d === "number");
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  if (lo >= 14.5 && hi <= 19.5) return "skylight";
  if (lo >= MONITOR.d[0] && hi <= MONITOR.d[1] && kind === "M") return "monitor";
  return "roof";
}


// ===========================================================================
// STAGE 3: SECONDARY DETAIL (detail solids laid out by loops over the grids)
// ===========================================================================
// Every object here is seen in dated photos; its sizes are estimates from
// those photos or from the measured parts beside it (marked inferred, one
// line each). Bars and boxes stand 1 cm apart where they would otherwise
// share a face in the same plane (the format refuses coplanar overlaps).

const centroid = (pts) => pts.reduce((a, p) => a.map((x, i) => x + p[i] / pts.length), [0, 0, 0]);
function convexInto(m, points, faces, group) {
  const ids = points.map((p) => m.vertex(p));
  const c = centroid(points);
  for (const f of faces) m.polygon(f.map((i) => ids[i]), sub(centroid(f.map((i) => points[i])), c), group);
}
const HEX_FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
// A box given by a map P(x, y, t) (affine) and ranges.
function boxP(m, P, [x0, x1], [y0, y1], [t0, t1], group) {
  convexInto(m, [P(x0, y0, t0), P(x1, y0, t0), P(x1, y1, t0), P(x0, y1, t0), P(x0, y0, t1), P(x1, y0, t1), P(x1, y1, t1), P(x0, y1, t1)], HEX_FACES, group);
}
// A local frame: origin o, unit axes ex, ey, et.
const frameP = (o, ex, ey, et) => (x, y, t) => [0, 1, 2].map((i) => o[i] + x * ex[i] + y * ey[i] + t * et[i]);
// A cylinder from base centre c along unit axis a, length L, radius r.
function cylinderInto(m, c, a, L, r, sides, group) {
  const ref = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const e1 = (() => { const v = cross(a, ref); const n = Math.hypot(...v); return v.map((x) => x / n); })();
  const e2 = cross(a, e1);
  const ring = (h) => Array.from({ length: sides }, (_, j) => { const t = (2 * Math.PI * (j + 0.5)) / sides; return [0, 1, 2].map((i) => c[i] + h * a[i] + r * (Math.cos(t) * e1[i] + Math.sin(t) * e2[i])); });
  const pts = [...ring(0), ...ring(L)];
  const faces = [Array.from({ length: sides }, (_, j) => j), Array.from({ length: sides }, (_, j) => sides + j)];
  for (let j = 0; j < sides; j += 1) faces.push([j, (j + 1) % sides, sides + ((j + 1) % sides), sides + j]);
  convexInto(m, pts, faces, group);
}
const unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };

// --- Fills of the wing recesses (D 2.1 fill, scaled to the R2 heights) ----
// Upper recess, from the sill 5.8 to the crown 11.8: a three-light window two
// panes high (5.8-8.2, mid rail 7.0), a band of blank panels (8.2-9.3), a
// transom (9.4-9.55), a fanlight with three bars and a spring bar (seen c04,
// c06, c03; heights scaled from D's 5.1-10.5 fill to 5.8-11.8, inferred).
function upperFill(m, P, o) {
  const xm = (o.x0 + o.x1) / 2;
  const r = (o.x1 - o.x0) / 2;
  const T = o.depth;
  const bar = (xs, ys, prot, g = "frame", off = 0) => boxP(m, P, xs, ys, [T - prot, T - off], g);
  for (const dx of [-0.5, 0.5]) bar([xm + dx - 0.05, xm + dx + 0.05], [o.y0 + 0.01, 8.19], 0.1);
  bar([o.x0 + 0.01, o.x1 - 0.01], [6.95, 7.05], 0.07, "frame", 0.005); // set off the glass: it crosses the mullions
  bar([o.x0 + 0.01, o.x1 - 0.01], [8.2, 9.3], 0.05, "panel");
  bar([o.x0 + 0.01, o.x1 - 0.01], [9.4, 9.55], 0.1);
  for (const dx of [-0.75, 0, 0.75]) bar([xm + dx - 0.04, xm + dx + 0.04], [9.56, o.spring + Math.sqrt(r * r - dx * dx) - 0.03], 0.1);
  bar([o.x0 + 0.01, o.x1 - 0.01], [o.spring - 0.05, o.spring + 0.05], 0.07, "frame", 0.005);
}
// Ground opening: shopfront glazing at the back of the arcade (seen c08 2015,
// c06 2026): mullions about every metre, a transom at the springing.
function groundFill(m, P, o) {
  const T = o.depth;
  const head = o.kind === "arch" ? o.spring : o.top;
  const w = o.x1 - o.x0;
  const n = Math.max(2, Math.round(w / 1.0)) - 1;
  for (let k = 1; k <= n; k += 1) { const x = o.x0 + (w * k) / (n + 1); boxP(m, P, [x - 0.05, x + 0.05], [0.01, Math.min(head, 2.85) - 0.01], [T - 0.08, T], "frame"); }
  boxP(m, P, [o.x0 + 0.01, o.x1 - 0.01], [2.85, 2.97], [T - 0.06, T], "frame");
  if (o.kind === "arch") boxP(m, P, [(o.x0 + o.x1) / 2 - 0.05, (o.x0 + o.x1) / 2 + 0.05], [2.98, head + (o.x1 - o.x0) / 2 - 0.04], [T - 0.08, T], "frame");
}

// Small detail under a pixel beyond the near ring: far "none" (docs/BUILDINGS.md,
// the solid's far table); the flagpole on the tower too. The cornices and the
// pavilion's columns too: they lie along the front's faces,
// which the far form draws from the map (the range's footprint), while their
// own coordinates are typed, so a box round one would meet the map's face
// within a millimetre ("plan" would too, and is refused for them, harness
// fault filed); beyond the near ring they are a pixel's ledge on the face.
const FAR_NONE = ["wing-cornices", "pavilion-cornice", "wing-window-frames", "tower-ball-finials", "roof-flagpoles", "flags", "sign-san-francisco-letters", "sign-san-francisco-frame", "sign-port-of-letters", "sign-port-of-frame"];

function stage3Volumes({ north, south }) {
  const out = [];
  const shellOf = (fn) => { const m = meshBuilder(); fn(m); return m; };
  const S3 = (id, m, ev) => out.push(solidVolume(id, m, ev, { far: FAR_NONE.includes(id) ? "none" : "bounds" }));

  // 1. Wing cornice and string course (seen c04, c06, c08, c23; R2: the dentil
  // line at 14.1, the wall top 14.74): a cornice band 13.3-14.1 standing
  // 0.8 m forward (D default 7, the lidar's cells at v -1 read 14.0), and a
  // string course 5.25-5.75 standing 0.15 m forward under the upper sills.
  const wingSpans = [[uNorth(0) + 0.002, WINGS.north.pavilion - 0.002], [WINGS.south.pavilion + 0.002, uSouth(0) - 0.002]];
  S3("wing-cornices", shellOf((m) => {
    const P = (x, y, t) => W(x, t, y);
    for (const [a, b] of wingSpans) {
      boxP(m, P, [a, b], [13.3, 14.1], [-0.8, 0], "cornice");
      boxP(m, P, [a, b], [5.25, 5.75], [-0.15, 0], "cornice");
    }
  }), "inferred: the wings' cornice 13.3-14.1, 0.8 m forward (D default 7, lidar cells at v -1 read 14.0; R2 reads the dentil line at 14.1 in c04) and the string course under the upper sills, 0.5 m high, 0.15 m forward (seen c04, c06, c08; sizes estimated)");

  // 2. Pavilion entablature and cornice (seen c04, c03; D 2.2): 11.7-13.0 and
  // 13.0-14.0, standing over the column pairs (0.9 and 1.15 m forward).
  const pv0 = PAV_FRONT[0][0] - 0.25;
  const pv1 = PAV_FRONT[2][0] + 0.25;
  const face = Math.min(...PAV_FRONT.map((p) => p[1])) - 0.002;
  S3("pavilion-cornice", shellOf((m) => {
    const P = (x, y, t) => [x, face - t, y];
    boxP(m, P, [pv0, pv1], [11.7, 12.99], [0, 0.9], "cornice");
    boxP(m, P, [pv0, pv1], [13.0, 14.0], [0.01, 1.15], "cornice"); // 1 cm off the wall: two shells of one solid may not share an edge
  }), "inferred: entablature 11.7-13.0 and cornice 13.0-14.0 (D 2.2, c04 heights +-0.4) over the column pairs, 0.9 and 1.15 m forward (estimated from c04: they cover the columns), 0.25 m past the returns");

  // 3. Window frames and glazing bars in every wing recess and in N1, S1.
  S3("wing-window-frames", shellOf((m) => {
    for (const g of [north, south]) {
      const P = (x, y, t) => W(x, t, y);
      for (const o of g.openings) (o.part === "window-recess" ? upperFill : groundFill)(m, P, o);
    }
    for (const [uf, sgn, id] of [[uNorth, -1, "N1"], [uSouth, 1, "S1"]]) {
      const P = (x, y, t) => W(uf(x) - sgn * t, x, y);
      for (const o of endUnit(id)) (o.part === "window-recess" ? upperFill : groundFill)(m, P, o);
    }
  }), "inferred: the recess fills of D 2.1 (three-light window two panes high, blank panels, transom, fanlight bars; shopfront mullions and transom at the back of the ground arcade), seen c04, c06, c03, c08; heights scaled to R2's opening heights; bars 0.08-0.1 m");


  const tc = TOWER_CENTRE;

  // 6. Belfry ball finials and T7's (seen c04): balls about 0.7 m across on
  // the corners of the first step, the top step and the upper stage's cornice.
  const balls = [];
  const sphere = (c, r) => revolveSolid(c.slice(0, 2), Array.from({ length: 7 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 6; return [i === 0 || i === 6 ? 0 : +(r * Math.cos(a)).toFixed(4), +(c[2] + r * Math.sin(a)).toFixed(4)]; }), 8, [null, null, null], "finial-ball");
  for (const [half, top] of [[10.65 / 2 - 0.4, 52.1], [7.2 / 2 - 0.4, 56.0], [6.6 / 2 - 0.35, 61.1]]) {
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) balls.push(sphere([tc[0] + sx * half, tc[1] + sy * half, top + 0.3], 0.35));
  }
  S3("tower-ball-finials", mergeMeshes(balls), "inferred: ball finials on the corners of the first and top steps and of the upper stage's cornice (seen c04), about 0.7 m across, sunk 0.05 m");

  // 7. Lantern columns (seen c04): 12 round the lower drum on the 4.0 m ring,
  // 10 round the upper drum on the 2.5 m ring (counts inferred +-2, D default 17).
  const cols = [];
  for (const [nCol, ring, d, z0, z1] of [[12, 4.0, 0.32, 61.1, 65.6], [10, 2.5, 0.22, 66.6, 70.4]]) {
    for (let k = 0; k < nCol; k += 1) {
      const a = (2 * Math.PI * (k + 0.5)) / nCol;
      const c = [tc[0] + (ring / 2 - d / 2) * Math.cos(a), tc[1] + (ring / 2 - d / 2) * Math.sin(a)];
      cols.push(prismSolid(ngon(c, d, 8), z0, z1, [null, null, null], "lantern-column"));
    }
  }
  S3("lantern-columns", mergeMeshes(cols), "inferred: the lanterns' open column rings (seen c04): 12 columns 0.32 m on the 4.0 m ring, 10 columns 0.22 m on the 2.5 m ring (counts D default 17, +-2), between the rings above and below");

  // 8. Roof flagpoles and flags (seen c04 2016, c02 2022, aerial-2024): 8 on
  // the wings' front roof just behind the parapet (D 3.4 stations), tops 22 m;
  // 3 on the pavilion roof (map nodes), tops 24 m; flags 1.8 x 1.2 m
  // (estimated); the tower's US flag 2.6 x 1.6 m (c04).
  const poles = [];
  const flags = [];
  const flag = (u, v, top, w, hgt, k) => { const m = meshBuilder(); boxP(m, (x, y, t) => [u + x, v + t, y], [0.09, 0.09 + w], [top - 0.1 - hgt, top - 0.1], [-0.015, 0.015], `flag-${k}`); return m; };
  const wingPoles = [2.2, 28.4, 50.3, 72.1, 125.7, 151.7, 173.6, 195.3];
  wingPoles.forEach((u, k) => { const v = vFront(u) + 1.35; poles.push(prismSolid(ngon([u, v], 0.15, 8), 13.4, 22.0, [null, null, null], "flagpole")); flags.push(flag(u, v, 22.0, 1.8, 1.2, k % 5)); });
  [82.95, 100.3, 118.3].forEach((u, k) => { poles.push(prismSolid(ngon([u, -5.5], 0.15, 8), 13.95, 24.0, [null, null, null], "flagpole")); flags.push(flag(u, -5.5, 24.0, 1.8, 1.2, (k + 2) % 5)); });
  S3("roof-flagpoles", mergeMeshes(poles), "inferred: 8 poles on the wings' front roof at the aerial's stations (D 3.4, u 2.2 ... 195.3, 1.35 m behind the front), tops 22 m, and 3 on the pavilion roof at the map's nodes, tops 24 m; 0.15 m thick (estimated)");
  S3("flags", mergeMeshes([...flags, flag(tc[0], tc[1], POLE.top, 2.6, 1.6, "us")]), "inferred: flags on every pole (seen c04, c02; their colours vary by date), about 1.8 x 1.2 m, the tower's US flag about 2.6 x 1.6 m (c04)");

  // D 3.5, c19. Use a heavy, squared O as in the white capitals against the skyline.
  // The two lines share the same cap height and occupy separate steel frames.
  const font = join(homedir(), ".worldkit-cache", "fonts", "RussoOne-Regular.ttf");
  if (createHash("sha256").update(readFileSync(font)).digest("hex") !== "bc0abcc660bd8b7ad3000ecb2898a27c58a29a50f7ec81652fa12e75148d09df")
    throw Error("Expected Russo One 1.000 for the roof sign at " + font);
  const { words, letters: [bottom, top], d: [back, front] } = SIGN;
  const outlines = fontOutlines([...words.map(([, text]) => text), ...signs], { font, tracking: 4 });
  out.push(...marketVolumes(north, south, outlines));
  for (const [id, text, u0, u1] of words) {
    const line = lettering(outlines.get(text), { height: top - bottom, depth: front - back });
    const xs = line.positions.map(([x]) => x);
    const scale = (u1 - u0) / (Math.max(...xs) - Math.min(...xs));
    const letters = meshBuilder();
    // Facing the bay, the reader’s right points along decreasing u.
    const ids = line.positions.map(([x, h, d]) => letters.vertex(W((u0 + u1) / 2 - scale * x, back + d, (bottom + top) / 2 + h)));
    for (const tri of line.triangles) letters.triangles.push(tri.map(i => ids[i]));
    S3(`${id}-letters`, letters, `inferred: "${text}" from c19 (2025-07-12), white raised capitals 2.7 m high, 0.3 m deep. Approximate face Russo One 1.000, Godot 4.7.2.`);
    const P = (x, y, t) => W(x, t, y);
    const frame = meshBuilder();
    const n = Math.max(2, Math.round((u1 - u0) / 3));
    for (let k = 0; k <= n; k += 1) { const u = u0 + ((u1 - u0) * k) / n; boxP(frame, P, [u - 0.1, u + 0.1], [15.6, 21.3], [23.2, 23.4], "sign-frame"); }
    boxP(frame, P, [u0 - 0.09, u1 + 0.09], [18.05, 18.2], [23.22, 23.38], "sign-frame");
    boxP(frame, P, [u0 - 0.09, u1 + 0.09], [21.31, 21.45], [23.22, 23.38], "sign-frame");
    for (let k = 0; k < n; k += 1) {
      const ua = u0 + ((u1 - u0) * k) / n + 0.11;
      const ub = u0 + ((u1 - u0) * (k + 1)) / n - 0.11;
      for (const [za, zb, t] of [[16.0, 18.0, [23.25, 23.35]], [18.0, 16.0, [23.27, 23.33]]]) {
        const L = Math.hypot(ub - ua, zb - za);
        const d = [(ub - ua) / L, (zb - za) / L];
        const nrm = [-d[1], d[0]];
        const mid = [(ua + ub) / 2, (za + zb) / 2];
        const Pd = (x, y, tt) => W(mid[0] + x * d[0] + y * nrm[0], tt, mid[1] + x * d[1] + y * nrm[1]);
        boxP(frame, Pd, [-L / 2 + 0.05, L / 2 - 0.05], [-0.05, 0.05], t, "sign-frame");
      }
    }
    S3(`${id}-frame`, frame, "inferred: the open steel lattice behind the letters (seen c04 2016, c02 2022 from the plaza): posts about every 3 m from the nave roof to 21.45, two rails, X bracing below the letters (sizes estimated)");
  }

  return out;
}

// ===========================================================================
// THE FILE
// ===========================================================================

const groupsOut = {};
function solidVolume(id, m, ev, extra = {}, evByExtra = {}) {
  const evBy = { ...evByExtra };
  m.marks.forEach((mk, k) => mk.forEach((key, i) => {
    if (key && MARK[key] && !MARK[key].startsWith("measured:") && MARK[key] !== ev) evBy[`vertices.${k}.${i}`] = MARK[key];
  }));
  groupsOut[id] = m.groups;
  return { id, kind: "solid", ...extra, made_by: `${SCRIPT} sha256:${SELF_SHA}`, ev, ...(Object.keys(evBy).length ? { ev_by: evBy } : {}), vertices: m.vertices, triangles: m.triangles };
}
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const onLineAtV = ([p, q], v) => [p[0] + ((v - p[1]) * (q[0] - p[0])) / (q[1] - p[1]), v];
const pavFaceV = (u) => (u <= PAV_FRONT[1][0] ? lerp(PAV_FRONT[0][1], PAV_FRONT[1][1], (u - PAV_FRONT[0][0]) / (PAV_FRONT[1][0] - PAV_FRONT[0][0])) : lerp(PAV_FRONT[1][1], PAV_FRONT[2][1], (u - PAV_FRONT[1][0]) / (PAV_FRONT[2][0] - PAV_FRONT[1][0])));

// The swatches (SURFACES) into the volumes: `swatch` on a volume or a stage,
// a solid's named parts as `parts` from its triangle groups (adjacent ranges
// joined). A name that matches nothing is refused, and so is a volume, stage
// or solid left naming no swatch (it would fall to the harness's default,
// massing.default: every surface of this building is chosen here).
function applySwatches(volumes) {
  const swatch = (entry, where) => {
    const m = /^([a-z_]+\.[a-z0-9]+) #[0-9A-Fa-f]{6}$/u.exec(entry);
    if (!m) throw new Error(`${where}: "${entry}" is not "<swatch> #<photo colour>"`);
    return m[1];
  };
  const byId = new Map(volumes.map((v) => [v.id, v]));
  for (const [name, value] of Object.entries(SURFACES.volumes)) {
    if (name.includes("/")) {
      const [stack, stage] = name.split("/");
      const s = byId.get(stack)?.stages?.find((x) => x.id === stage);
      if (!s) throw new Error(`swatch ${name}: no such stage`);
      s.swatch = swatch(value, name);
      continue;
    }
    const volume = byId.get(name);
    if (!volume) throw new Error(`swatch ${name}: no such volume`);
    if (typeof value === "string") { volume.swatch = swatch(value, name); continue; }
    if (volume.kind !== "solid") throw new Error(`swatch ${name}: named parts on a ${volume.kind}`);
    if (value.default) volume.swatch = swatch(value.default, name);
    const parts = [];
    for (const [part, entry] of Object.entries(value)) {
      if (part === "default") continue;
      const mine = groupsOut[name].filter((r) => r.part === part).map((r) => [r.first, r.count]).sort((x, y) => x[0] - y[0]);
      if (mine.length === 0) throw new Error(`swatch ${name}/${part}: no triangles named so`);
      const joined = [];
      for (const r of mine) {
        const last = joined.at(-1);
        if (last && last[0] + last[1] === r[0]) last[1] += r[1];
        else joined.push([...r]);
      }
      parts.push({ id: part, swatch: swatch(entry, `${name}/${part}`), ranges: joined });
    }
    if (parts.length) volume.parts = parts;
  }
  // No surface left to the default: every prism names a swatch, every stage
  // its own or its stack's, every solid its own unless its parts cover all
  // its triangles and it has no far stand-in (far "none").
  const covered = (v) => (v.parts ?? []).reduce((n, p) => n + p.ranges.reduce((m, [, c]) => m + c, 0), 0) === v.triangles.length && v.far === "none";
  const unnamed = volumes.flatMap((v) => (v.kind === "stack" ? v.stages.filter((st) => !st.swatch && !v.swatch).map((st) => `${v.id}/${st.id}`) : v.swatch || (v.kind === "solid" && covered(v)) ? [] : [v.id]));
  if (unnamed.length) throw new Error(`no swatch for ${unnamed.join(", ")}: name one in SURFACES (none falls to the harness's default)`);
  return volumes;
}

// The nave and entrance use the same fitted axes as the exterior. A vertical
// section has screen right, up and outward axes. Sweep closed outlines so an
// arch has a real soffit and the same opening in the collision surface.
const lights = [];
const assortment = {
  TEA: ["tea-caddy", "chocolate"], FISH: ["fish", "oyster"], OIL: ["olive-oil", "wine"],
  CAFE: ["latte", "croissant"], BAKE: ["croissant", "sourdough"],
  BREAD: ["baguette", "sourdough"], DELI: ["salami", "mushrooms"],
};
const signs = [...Object.keys(assortment), "BAY", "MARKET"];
function marketVolumes(north, south, outlines) {
  const stone = "stone_terracotta.17", trim = "stone_terracotta.4", base = "stone_terracotta.5";
  const dark = "frame.0", iron = "metal_sheet.3", brass = "metal_sheet.18", ivory = "painted_smooth.1";
  const pane = "glass.1", clear = "glass.6", black = "smooth_panel.5";
  const volumes = [];
  let parts, section, reason;
  function begin(id, ev) {
    section = id;
    reason = ev;
    parts = new Map();
  }
  function mesh(mat) {
    if (!parts.has(mat)) parts.set(mat, meshBuilder());
    return parts.get(mat);
  }
  function finish() {
    for (const [mat, m] of parts) {
      const id = section + "-" + mat.replace(".", "-");
      volumes.push(solidVolume(id, m, reason, { far: "none", swatch: mat }));
    }
  }
  const seq = (n, f) => Array.from({length: n}, (_, i) => f(i));
  const span = (x, w) => [x - w / 2, x + w / 2];
  const front = (x, z, t) => [x, -t, z];
  const box = (P, mat, x, z, t) => boxP(mesh(mat), P, x, z, t, section);
  const block = (mat, x, d, z) => box(front, mat, x, z, [-d[1], -d[0]]);
  function sweep(P, mat, points, a, b) {
    const m = mesh(mat);
    const dir = sub(P(0, 0, b), P(0, 0, a));
    const rings = [a, b].map(t => points.map(([x, y]) => m.vertex(P(x, y, t))));
    m.polygon(rings[0], dir.map(v => -v), section);
    m.polygon(rings[1], dir, section);
    const sign = Math.sign(points.reduce((sum, [x, y], i) => sum + points.at(i-1)[0]*y - points.at(i-1)[1]*x, 0));
    points.forEach(([x, y], i) => {
      const j = (i+1) % points.length;
      const [u, v] = points[j];
      const normal = sub(P(sign*(v-y), sign*(x-u), 0), P(0, 0, 0));
      m.quad(rings[0][i], rings[0][j], rings[1][j], rings[1][i], normal, section);
    });
  }
  function beam(P, mat, a, b, width, t) {
    const [dx, dy] = unit(sub(b, a));
    const Q = (x, y, z) => P(a[0] + x*dx - y*dy, a[1] + x*dy + y*dx, z);
    box(Q, mat, [0, Math.hypot(...sub(b, a))], span(0, width), t);
  }
  // The local sign frame always has its x axis to the reader's right.
  function title(P, mat, text, height, width) {
    const line = lettering(outlines.get(text), {height, depth:.025, tolerance:height/85});
    const scale = Math.min(1, width / (2*Math.max(...line.positions.map(([x]) => Math.abs(x)))));
    const m = mesh(mat);
    const ids = line.positions.map(([x,y,t]) => m.vertex(P(x*scale,y,t)));
    for(const tri of line.triangles) m.triangles.push(tri.map(j => ids[j]));
  }
  const arc = (x, z, r, h = r, n = 16) => seq(n+1, i => [x - r*Math.cos(i*Math.PI/n), z + h*Math.sin(i*Math.PI/n)]);
  const arch = (P, mat, x, z, r, h, w, t, n) =>
    sweep(P, mat, [...arc(x,z,r,h,n), ...arc(x,z,r+w,h+w,n).reverse()], ...t);
  // Two half rings, divided at the diameter with a slight reveal.
  function ring(P, mat, r, w, t) {
    for (const s of [-1,1]) arch((x,y,d) => P(x,s*(y+.004),d), mat,0,0,r,r,w,t,24);
  }
  const disk = (P, mat, r, a, b) => cylinderInto(mesh(mat), P(0,0,a), sub(P(0,0,1),P(0,0,0)), b-a, r, 48, section);
  begin("timepiece", "inferred: c11 dial, Roman hours and concentric rings. Four faces, 7 m across, hands fixed at c04 time 7:48. Stroke widths enlarged for the plaza.");
  const normals = [[0,-1,0],[1,0,0],[0,1,0],[-1,0,0]];
  const towerFace = (n,z) => frameP([TOWER_CENTRE[0]+n[0]*TOWER_HALF,TOWER_CENTRE[1]+n[1]*TOWER_HALF,z],[-n[1],n[0],0],[0,0,1],n);
  for (const n of normals) {
    const P = towerFace(n,34.85);
    const radial = a => (x,y,t) => P(x*Math.cos(a)+y*Math.sin(a), y*Math.cos(a)-x*Math.sin(a), t);
    disk(P, iron, 3.68, -.03,.24);
    disk(P, "painted_smooth.0", 3.46,.235,.30);
    disk(P, "metal_sheet.14", 2.44,.295,.345);
    disk(P, clear, 2.27,.341,.358);
    ring(P, dark, 3.41,.16,[.28,.39]);
    ring(P, black, 2.32,.17,[.31,.415]);
    ring(P, brass, 2.22,.075,[.325,.40]);
    ring(P, trim, 1.55,.075,[.335,.394]);
    const hours = ["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];
    for (let k=0; k<60; ++k) {
      const R = radial(k*Math.PI/30);
      box(R, black, span(0,k%5?.074:.145),[3.35,3.6],[.385,.433]);
      if (k%5) continue;
      const label = hours[k/5];
      const width = c => c==="I"?.12:.4;
      let left = -.5*([...label].reduce((a,c)=>a+width(c),0) + (label.length-1)*.082);
      for (const c of label) {
        if (c==="I") box(R,black,[left,left+.12],[2.52,3.33],[.296,.41]);
        else for (const s of [-1,1]) beam(R,black,[left+.2+(c==="X"?-s*.156:s*.013),2.54],[left+.2+s*.156,3.31],.112,s<0?[.298,.409]:[.301,.418]);
        left+=width(c)+.082;
      }
    }
    for(let k=0;k<8;k++) box(radial(k*Math.PI/4),trim,span(0,.062),[.19,2.26],[.34,.38]);
    for (const [a,len,w,t] of [[7.8*Math.PI/6,1.99,.185,.445],[1.6*Math.PI,3.05,.128,.527]]) {
      sweep(radial(a),black,[[-w,-.44],[w,-.44],[w*.62,len*.61],[w*1.36,len*.76],[0,len],[-w*1.36,len*.76],[-w*.62,len*.61]],t,t+.075);
    }
    disk(P,black,.28,.32,.63);
    disk(P,brass,.125,.625,.67);
  }
  finish();
  begin("campanile", "inferred: c03, c06 and c11 recessed panels, slit windows, attic lights and projecting string courses. Side elevations repeat the front.");
  for(const n of normals) {
    const P=towerFace(n,0);
    for(const s of [-1,1]) {
      for(const x of [1.24,4.16]) box(P,trim,span(s*x,.22),[16.1,38.78],[-.02,.145]);
      box(P,trim,span(s*2.7,3.1),[38.75,39.02],[.002,.17]);
    }
    for(const [x,z] of [[-2.84,23.3],[2.84,23.3],[0,18.25],[0,28.25]]) {
      box(P,stone,span(x,.94),span(z,2.42),[-.01,.105]);
      box(P,pane,span(x,.65),span(z,2.09),[.102,.145]);
      box(P,trim,span(x,.71),span(z,.103),[.138,.19]);
    }
    for(const x of [-4,-2.4,-.8,.8,2.4,4]) box(P,iron,span(x,1.12),[40.45,41.92],[-.01,.075]);
    for(const x of [-1.64,0,1.64]) box(P,pane,span(x,.98),[56.5,60.06],[-2.52,-2.43]);
    for(const [z,d] of [[40.1,.29],[42.17,.44],[43.48,.83],[44.76,.21],[49.08,.47],[51.02,.56]]) {
      box(P,stone,span(0,10.68),span(z,.21),[-.004,d]);
    }
  }
  finish();
  // The five pavilion openings have different heads. The three central
  // entrances continue under the clock, with grille work above the lintels.
  begin("portico", "inferred: c03 and c04 entrance arches, deep reveals, divided fanlights, paired capitals and side lights. Door clearances estimated.");
  for(const c of PAVILION_BAYS.pairs) {
    box(front,stone,span(c,2.18),[3.48,11.63],[7.54,8.87]);
    box(front,base,span(c,2.32),[.02,.58],[8.42,10.04]);
    box(front,trim,span(c,2.35),[3.31,3.54],[8.48,10.11]);
    for(const dx of [-.55,.55]) {
      const foot = [c+dx,pavFaceV(c+dx)-.43];
      for (const [a,b,r] of [[3.53,3.84,.526],[3.85,4.04,.47],[10.74,10.96,.48],[10.97,11.39,.524]]) {
        cylinderInto(mesh(trim),[...foot,a],[0,0,1],b-a,r,12,section);
      }
    }
    box(front,trim,span(c,2.41),[11.38,11.68],[8.37,10.12]);
    box(front,stone,span(c,2.64),[11.67,13.08],[9.69,10.17]);
    box(front,trim,span(c,2.88),[13.06,13.36],[9.96,10.23]);
  }
  for(const c of [77.15,119.41]) block(stone,span(c,.88),[-8.73,.04],[.025,11.62]);
  for(const c of [...PAVILION_BAYS.arches.centres,...PAVILION_BAYS.sides.centres]) {
    const small = PAVILION_BAYS.sides.centres.includes(c);
    const r = small?1.95:3.15, z = small?4.95:7.9;
    const half = small?2.4:3.59;
    sweep(front,stone,[[c-half,z],...arc(c,z,r),[c+half,z],[c+half,11.66],[c-half,11.66]],7.56,8.89);
    arch(front,trim,c,z,r,r,.29,[8.895,9.16]);
    box(front,trim,span(c,.46),[z+r-.14,z+r+.44],[8.85,9.24]);
    for (const sign of [-1,1]) {
      box(front,stone,span(c+sign*(r+.293),.59),[.04,z+.04],[7.58,8.92]);
      box(front,trim,span(c+sign*(r+.14),.26),[.045,z+.021],[8.91,9.13]);
    }
    sweep(front,pane,arc(c,z,r),7.93,8.02);
    box(front,dark,span(c,2*r+.08),span(z,.16),[7.99,8.18]);
    // Diamond tracery clipped by the semicircle.
    for(const s of [-1,1]) for(let k=-6;k<=6;k++) {
      const b=k*r*.303, h=b/2, dx=Math.sqrt(Math.max(0,(r*r-h*h)/2));
      const lo=Math.max(-h-dx,-b), hi=-h+dx;
      if(hi-lo>.1) beam(front,trim,[c+s*lo,z+b+lo],[c+s*hi,z+b+hi],.057,s===1?[8.025,8.09]:[8.035,8.107]);
    }
    for(let k=-2;k<=2;k++) {
      const x=k*r*.325;
      box(front,dark,span(c+x,.095),[z+.075,z+Math.sqrt(r*r-x*x)],[8.09,8.19]);
    }
    if(small) {
      box(front,pane,span(c,3.91),[.035,4.94],[7.89,8.03]);
      for(const j of [-1,0,1]) {
        box(front,pane,span(c+j*1.4,1.05),[8.36,10.84],[8.86,8.958]);
        box(front,trim,span(c+j*1.4,1.08),[9.62,9.73],[8.94,9.04]);
      }
      box(front,trim,span(c,4.38),[7.89,8.27],[8.87,9.09]);
    } else {
      box(front,stone,span(c,2*r+.1),[4.15,6.09],[7.55,8.91]);
      box(front,trim,span(c,2*r+.2),[4.04,4.32],[7.51,9.17]);
      box(front,base,span(c,2*r+.04),[4.53,4.69],[8.87,9.02]);
      box(front,trim,span(c,2*r+.18),[5.81,6.13],[7.47,9.22]);
      box(front,pane,span(c,2*r),[6.06,7.91],[7.91,8.04]);
      for(let k=-3;k<=3;k++) box(front,iron,span(c+k,.116),[6.1,7.93],[7.96,8.24]);
    }
    for(const side of [-1,1]) {
      const x=c+side*(r-.65);
      box(front,clear,span(x,1.29),[.07,3.24],[6.41,6.47]);
      for(const edge of [-.64,.64]) box(front,dark,span(x+edge,.118),[.05,3.27],[6.36,6.54]);
      box(front,brass,span(x,1.3),[1.04,1.12],[6.46,6.55]);
    }
    box(front,iron,span(c,2*r+.06),[3.23,3.42],[6.33,6.56]);
    box(front,pane,span(c,2*r),[3.4,4.21],[6.39,6.48]);
  }
  for(const [z,w] of [[11.75,1.25],[12.85,1.24],[13.92,1.33],[16.03,.23]])
    box(front,trim,[76.46,120.22],span(z,.18),z>15?[7.95,8+w]:[9.67,8.89+w]);
  finish();

  begin("arcades","inferred: c06 projecting mouldings, impost courses, cap blocks, masonry bases and arch surrounds on the Embarcadero.");
  for(const g of [north,south]){
    for(const x of g.centres) {
      arch(front,stone,x,10.3,1.52,1.52,.23,[-.02,.175],10);
      box(front,trim,span(x,.36),[11.72,12.29],[-.03,.246]);
      for(const s of [-1,1]) {
        box(front,stone,span(x+1.64*s,.235),[5.76,10.26],[-.023,.16]);
        box(front,trim,span(x+1.67*s,.41),[9.94,10.29],[-.05,.235]);
      }
    }
    for(const o of g.openings) if(o.part==="arcade" && o.kind==="arch")
      arch(front,stone,(o.x0+o.x1)/2,2.9,1.52,1.52,.21,[-.028,.137],8);
    for(const x of g.centres.slice(1).map((c,i)=>(c+g.centres[i])/2)) {
      if(g.openings.some(o=>o.part==="arcade" && o.x0<x && x<o.x1)) continue;
      box(front,base,span(x,1.39),[.01,.77],[-.25,.128]);
      box(front,stone,span(x,1.48),[2.63,2.89],[-.09,.216]);
    }
    const xs=g===north?[-1.52,76.66]:[119.98,199.71];
    for(const [z,d] of [[5.31,.31],[12.96,.28],[13.34,.91],[14.08,.94],[14.71,.22]])
      box(front,stone,xs,span(z,.155),[-.013,d]);
  }
  finish();
  // Let the long market meet the transverse street below the clock. Both
  // end walls close under the surveyed gables. Keep a broad open bay exit.
  const nave = 17, middle = 98.3;
  begin("market-shell","inferred: 2019 nave below the surveyed ridge, two gallery cuts, central cross passage. Rear hall and end walls below the survey roof estimated from c19.");
  for(const [a,b] of [[-1.32,94.1],[102.5,199.74]]) {
    block(base,[a,b],[26.32,47.22],[.027,12.74]);
    block(iron,[a+.01,b-.01],[26.24,26.34],[.03,4.87]);
  }
  block(stone,[94.06,102.55],[26.36,47.235],[4.89,12.71]);
  for(const [a,b] of [[76.73,85.68],[92.62,94.08],[102.57,104.05],[110.91,119.94]])
    block(stone,[a,b],[-7.64,9.13],[.028,5.49]);
  block(ivory,[77.1,119.5],[-7.63,9.18],[4.47,5.39]);
  for(const s of [-1,1]) {
    for(const [a,b] of [[-6,8.5],[26.39,46.29]]) {
      const P=(x,z,t)=>[middle+s*(4.16-t),x,z];
      const count=3, pitch=(b-a)/count;
      for(let j=0;j<count;j++) {
        const x=a+(j+.5)*pitch;
        box(P,base,span(x,pitch-.32),[.26,3.9],[-.28,.096]);
        box(P,pane,span(x,pitch-.56),[.63,3.67],[.089,.17]);
        for(const f of [-.31,0,.31]) box(P,iron,span(x+f*pitch,.095),[.62,3.68],[.158,.236]);
        box(P,iron,span(x,pitch-.47),[2.94,3.06],[.165,.247]);
        box(P,trim,span(x,pitch-.39),[.43,.69],[.081,.28]);
      }
      for(const z of [.23,3.93,4.23]) box(P,stone,[a,b],span(z,.14),[-.21,.19]);
    }
    for (const y of [31,36,41]) block(iron,span(middle+s*3.95,.26),span(y,.35),[.11,4.87]);
  }
  for(const x of [-1,199.39]) {
    block(stone,span(x,.71),[8.97,26.38],[.021,12.7]);
    block(ivory,span(x,.67),[10.39,23.46],[12.69,15.19]);
    const end = (d,z,t) => [x+t,d,z];
    sweep(end,ivory,[[10.61,15.11],[14.5,16.92],[17,18.04],[19.5,16.92],[23.29,15.22],[23.29,15.11]],-.33,.33);
    for (const side of [-1,1]) {
      sweep(end,pane,[[14.53,15.27],[14.53,16.54],[17,17.57],[19.47,16.54],[19.47,15.27]],side*.32,side*.389);
      for(let j=-3;j<4;j++) box(end,iron,span(17+j*.732,.078),[15.22,17.59-.311*Math.abs(j)],span(side*.398,.08));
    }
  }
  // Long terrazzo walk with border inlays and a contrasting crossing.
  // A polished dark walk between lighter stone margins. The low-roughness
  // finish approximates the photographed sheen with the existing swatches.
  block("stone_terracotta.16",[-.68,199.08],[9.06,26.25],[.004,.069]);
  block("metal_sheet.22",[-.658,199.05],[13.12,20.88],[.063,.089]);
  for(const [a,b] of [[-.64,22.67],[88.46,108.16],[173.91,199.02]])
    block("stone_terracotta.15",[a,b],[13.31,20.69],[.079,.094]);
  // The plaza rises toward the deck. Leave its slope exposed up to the
  // surveyed deck edge. Extend the stone finish only over the level deck.
  const pavingStart = .72;
  for(const [a,b] of [[pavingStart,9.08],[26.23,47.26]]) {
    block("stone_terracotta.16",span(middle,8.32),[a,b],[.012,.092]);
    for(const s of [-1,1]) block(iron,span(middle+s*3.18,.154),[a+.017,b-.017],[.087,.099]);
  }
  for(const x of [89.3,107.4]) block("stone_terracotta.16",span(x,6.5),[pavingStart,9.07],[.013,.091]);
  for(const s of [-1,1]) {
    block(iron,[-.63,199],[nave+s*3.88-.092,nave+s*3.88+.092],[.074,.101]);
    block(brass,[-.61,199],span(nave+s*3.64,.051),[.073,.098]);
  }
  for(let i=0;i<23;i++) block(base,span(middle+(i-11)*8.6,.088),[13.26,20.74],[.072,.097]);
  for(const [a,b] of [[-.73,22.7],[88.41,108.2],[173.89,199.12]]) block(stone,[a,b],[9.15,26.31],[4.98,5.44]);
  finish();
  begin("galleries","inferred: 2019 photo, two upper gallery walks behind clear guards, historic semicircular screens, cornices and narrow brick piers.");
  for(const s of [-1,1]) {
    const P=(x,y,t)=>[x,nave+s*(6.22-t),y];
    box(P,"brick.7",[-.59,199.04],[5.37,15.36],[-1.74,-.12]);
    for(const [a,b] of [[22.69,88.42],[108.19,173.9]]) {
      box(P,stone,[a,b],[4.97,5.45],[-2.12,1.32]);
      box(P,iron,[a+.013,b-.013],[4.8,5.19],[1.14,1.39]);
      box(P,clear,[a+.02,b-.02],[5.39,6.53],[1.18,1.235]);
      box(P,brass,[a,b],[6.47,6.595],[1.12,1.31]);
      for(let x=a+.08;x<b;x+=2.31) box(P,dark,span(x,.072),[5.25,6.52],[1.15,1.29]);
      const x=a<50?b:a;
      box(P,clear,span(x,.07),[5.41,15.08],[1.28,6.218]);
      for(const d of [1.34,3.77,6.17]) box(P,iron,span(x,.122),[5.42,15.16],span(d,.081));
      for(const z of [8.7,11.83,14.97]) box(P,iron,span(x,.11),span(z,.095),[1.21,6.2155]);
      box(P,iron,span(x,.124),[6.46,6.62],[1.19,6.215]);
    }
    for(const [z,d] of [[6.67,.13],[10.94,.25],[14.59,.34]]) box(P,stone,[-.61,199.06],span(z,.28),[-.18,d]);
    for(let i=-11;i<=11;i++) {
      const x=middle+i*8.6;
      box(P,"brick.16",span(x-4.17,.46),[5.43,14.9],[-.22,.19]);
      const r=3.23;
      sweep(P,pane,[[x-r,6.84],...arc(x,10.77,r),[x+r,6.84]],-.13,-.055);
      arch(P,ivory,x,10.77,r,r,.35,[-.14,.16]);
      for(let j=-4;j<=4;j++) {
        const u=j*.701;
        box(P,ivory,span(x+u,.088),[6.82,10.77+Math.sqrt(r*r-u*u)],[-.061,.044]);
        if(j<4) for(const sign of [-1,1]) for(const y of [7.02,8.46,9.9,11.34,12.78]) {
          const end = Math.min(y+1.31,10.76+Math.sqrt(r*r-(Math.abs(u+.35)+.35)**2));
          if(end-y>.45) beam(P,ivory,[x+u+.35-sign*.347,y],[x+u+.35+sign*.347,end],.051,sign===1?[.048,.11]:[.059,.125]);
        }
      }
    }
  }
  finish();

  begin("roof-iron","inferred: riveted truss rhythm, lateral purlins and glazed ridge from the 2019 nave. Repeated section follows surveyed eaves.");
  for(const d of [-5.95,-4.19,-2.49,0,2.49,4.19,5.95])
    block(iron,[-.74,199.19],span(nave+d,.135),span(17.86-Math.abs(d)*.434,.22));
  for(let i=-11;i<=12;i++){
    const x=middle+(i-.5)*8.6;
    const P=(d,z,t)=>[x+t,nave+d,z];
    arch(P,iron,0,8.05,6.02,8.21,.17,[-.094,.094],20);
    for(const side of [-1,1]) {
      box(P,iron,span(side*6.029,.66),[7.95,8.09],[-.267,.267]);
      beam(P,iron,[side*6.32,7.35],[side*5.78,7.97],.123,[-.134,.134]);
      box(P,brass,span(side*6.251,.18),[7.239,8.39],[-.223,.223]);
    }
    for(const s of [-1,1]) {
      beam(P,dark,[s*6.28,15.07],[s*.053,17.79],.19,[-.13,.13]);
      beam(P,iron,[s*5.99,12.89],[s*2.19,16.88],.135,[-.077,.077]);
      beam(P,iron,[s*5.91,15.09],[s*3.22,15.02],.114,[-.066,.066]);
      beam(P,iron,[s*2.55,15.52],[s*2.54,16.76],.115,[-.062,.062]);
    }
    for(let k=1;k<5 && i<12;k++) for(const s of [-1,1])
      beam(P,iron,[s*2.47,16.84],[s*.019,17.95],.066,span(k*1.72,.066));
  }
  finish();
  begin("shops","inferred: 2019 market arcade. Segmental brick heads and grilles. Bay count and open counters estimated.");
  const stalls=[];
  for(const s of [-1,1]) {
    const P=(x,y,t)=>[x,nave+s*(5.16-t),y];
    for(let i=-11;i<=11;i++) {
      if(Math.abs(i)<(s===1?1:2)) continue;
      const x=middle+i*8.6;
      stalls.push({x,P,s,i:i+11+(s===1?1:0)});
      box(P,"brick.7",span(x-3.84,.94),[.08,5.02],[-1.85,.12]);
      box(P,"brick.7",span(x+3.836,.955),[.081,5.023],[-1.857,.124]);
      const r=3.37,z=2.84;
      sweep(P,"brick.7",[[x-3.38,z],...arc(x,z,r,1.37,12),[x+3.38,z],[x+3.38,5.01],[x-3.38,5.01]],-1.81,.09);
      arch(P,"brick.16",x,z+.025,r,1.37,.215,[.076,.177],12);
      arch(P,iron,x,z+.01,r-.108,1.262,.117,[-.21,.053],12);
      box(P,iron,span(x,8.57),[4.71,4.97],[.05,.29]);
      box(P,black,span(x,8.58),[.06,5.05],[-3.8,-3.53]);
      box(P,iron,span(x,8.59),[4.52,4.95],[-3.58,-1.76]);
      for(const j of [-1,1]) {
        box(P,iron,span(x+j*3.31,.127),[.065,2.86],[-.19,.055]);
        box(P,base,span(x+j*3.71,.62),[.075,.51],[-.39,.176]);
      }
      box(P,brass,span(x-3.81,.095),[3.72,3.82],[.078,1.48]);
      box(P,iron,span(x-3.81,.064),[2.57,3.74],[.36,1.41]);
    }
  }
  finish();
  begin("displays","guess: fittings, signs, lamps, display glazing and illustrative stock. No tenant assignments. market-goods.mjs geometry sha256 " + goodsSHA);
  const enamel=["painted_smooth.17","painted_smooth.7","painted_smooth.8","painted_smooth.16","painted_smooth.15"];
  for(const [d,side,label] of [[9.35,1,"MARKET"],[26.29,-1,"BAY"]]) {
    block(iron,span(middle,5.54),span(d,.157),[3.66,4.52]);
    title((x,y,t)=>[middle+x*side,d-side*(.075+t),4.11+y],ivory,label,.483,4.91);
  }
  for(const {x,P,s,i} of stalls) {
    const mat=enamel[i%5], wood=i%2?"wood_siding.12":"wood_siding.3";
    box(P,mat,span(x,6.8),[.13,4.31],[-3.54,-3.38]);
    box(P,mat,span(x-3.81,.078),[2.65,3.63],[.42,1.35]);
    for(const y of [2.81,3.48]) box(P,brass,span(x-3.81,.088),span(y,.05),[.48,1.29]);
    for(const face of [-1,1]) {
      title((u,v,w)=>P(x-3.81+face*(.036+w),3.162+v,.885-face*s*u),ivory,signs[i%Object.keys(assortment).length],.209,.828);
    }
    lights.push({at:P(x,2.41,-.256).map(r4),rgb:[255,205,142],energy:68,range_m:5.35,cone_deg:67,
      ev:"guess: market stall counter wash below and ahead of the centre pendant. Estimated colour and strength."});
    for(const j of [-1,0,1]) {
      const y=2.72+(i%3)*.18;
      box(P,iron,span(x+j*1.79,.039),[y,4.56],[-1.45,-1.41]);
      box(P,brass,span(x+j*1.79,.47),[y-.19,y+.027],[-1.66,-1.2]);
      box(P,ivory,span(x+j*1.79,.39),[y-.24,y-.18],[-1.61,-1.25]);
    }
    // Folded grilles stand clear of each opening.
    for(const edge of [-1,1]){
      for(let k=0;k<5;k++) box(P,iron,span(x+edge*(3.009+.119*k),.038),[.117,2.57],[.187,.26]);
      for(let k=0;k<12;k++) box(P,iron,span(x+edge*3.247,.568),span(.167+k*.214,.029),[.177,.235]);
    }
    const c=x+(i%2?.53:-.59), d=i%3?.23:1.02;
    box(P,wood,span(c,4.55),[.08,.922],[d-1.14,d-.07]);
    box(P,stone,span(c,4.74),[.904,1.029],[d-1.24,d]);
    box(P,mat,span(c,4.56),[.22,.75],[d-.087,d-.042]);
    // Lay out alternating stock on boards so that the two faces of the aisle
    // read correctly. Product x is right, y is away from the customer, z is up.
    function stock(id, u, t, height, yaw, clearance) {
      const item = marketGoods[id];
      if (!item) throw new Error("Unknown counter product " + id);
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      for (const {vertices, triangles, swatch} of item) {
        const body = mesh(swatch);
        const local = vertices.map(([a, b, h]) => {
          if (h > clearance) throw new Error(id + " is too tall for the display");
          return body.vertex(P(u+s*(a*cos-b*sin), height+h, t-(a*sin+b*cos)));
        });
        for (const face of triangles) {
          const tri = face.map(k => local[k]);
          const [a,b,c] = tri.map(k => body.vertices[k]);
          body.tri(tri, cross(sub(b,a),sub(c,a)), section);
        }
      }
    }
    const [first, second] = assortment[signs[i%Object.keys(assortment).length]];
    const enclosed = i%2 && !["FISH","CAFE","BAKE","BREAD"].includes(signs[i%Object.keys(assortment).length]);
    if (enclosed) {
      box(P,clear,span(c,4.41),[1.023,1.47],[d-.15,d-.09]);
      box(P,brass,span(c,4.48),[1.46,1.51],[d-.98,d-.07]);
    }
    for (let j=-2; j<=2; j++) {
      const mid=c+j*.81, product=(j+i)%2 ? first : second;
      box(P,j%2?wood:stone,span(mid,.765),[1.025,1.077],[d-1.073,d-.21]);
      const small = ["oyster","chocolate","croissant","tea-caddy","olive-oil","wine"].includes(product);
      const n = small ? 3 : product==="latte" || product==="mushrooms" ? 2 : 1;
      for (let k=0; k<n; k++) {
        const u=mid+(k-(n-1)/2)*(n===2?.322:.211);
        const t=d-.485-.079*((j+k+2)%3);
        stock(product,u,t,1.076,((i+j+k)%5-2)*.075,.366);
      }
    }
    // Paper cartons at the back alternate with actual goods and shallow crates.
    for (let k=0; k<3; k++) {
      const y=1.28+k*.55;
      box(P,wood,span(x,5.63),[y,y+.085],[-3.41,-2.88]);
      for (let j=-3; j<=3; j++) {
        const u=x+j*.75, slot=(i+j+3+2*k)%7;
        if (slot === 2) {
          stock(k%2 ? first : second,u,-3.086,y+.084,0,.442);
        } else if (slot%2) {
          const h=slot===1 ? .312 : .224;
          box(P,wood,span(u,.651),[y+.082,y+h],[-3.351,-2.936]);
          for (const side of [-1,1]) box(P,brass,span(u+.271*side,.026),[y+.088,y+h-.004],[-2.943,-2.917]);
        } else {
          for (let n=-1; n<=1; n++) {
            const v=u+n*.186, h=.293+.047*((i+k+n+1)%3);
            box(P,n===0 ? ivory : mat,span(v,.163),[y+.08,y+h],[-3.29,-2.971]);
            box(P,n===0 ? mat : ivory,span(v,.132),[y+.145,y+.202],[-2.981,-2.954]);
          }
        }
      }
    }
  }
  finish();
  begin("waterfront","inferred: c19 repeated bay lunettes over a glazed gallery, c12 end returns. Number, sash divisions and service doors approximate.");
  const bay=(x,y,t)=>[x,47.24+t,y];
  box(bay,trim,[-1.33,199.72],[5.16,12.79],[-.065,.039]);
  for(let i=-9;i<=9;i++) {
    const x=middle+i*10.44;
    if(i!==9){
      box(bay,trim,span(x+5.22,1.36),[4.43,12.83],[-.16,.49]);
      box(bay,base,span(x+5.22,1.68),[7.68,8.25],[.32,.63]);
      box(bay,stone,span(x+5.22,.86),[.016,4.73],[-.13,.41]);
      beam(bay,iron,[x+4.29,3.22],[x+5.23,4.77],.118,[.31,.45]);
    }
    sweep(bay,pane,arc(x,8.05,4.35,3.95),-.09,.12);
    arch(bay,trim,x,8.05,4.35,3.95,.42,[.065,.38]);
    for(let j=-4;j<=4;j++) box(bay,iron,span(x+j,.108),[8,8.05+3.95*Math.sqrt(1-(j/4.35)**2)],[.1,.189]);
    box(bay,pane,span(x,8.76),[5.3,7.89],[-.08,.13]);
    if(i) box(bay,pane,span(x,9.5),[.07,4.49],[-.05,.16]);
    for(let j=-2;j<=2;j++) box(bay,trim,span(x+j*2.09,.147),[i?.04:4.96,7.97],[.115,.32]);
  }
  box(bay,trim,[-1.29,199.61],[4.72,5.18],[-.03,1.288]);
  box(bay,iron,[-1.302,199.623],[4.65,4.95],[1.26,1.406]);
  for(const z of [4.69,7.94,12.71]) box(bay,stone,[-1.15,199.52],span(z,.32),[-.12,z===4.69?1.21:.48]);
  for(const s of [-1,1]) {
    const end=(d,z,t)=>[s<0?-1.32-t:199.74+t,d,z];
    for(const d of [13.42,19.9,26.8,33.7,40.6]) {
      sweep(end,pane,[[d-2.16,5.7],...arc(d,9.65,2.16),[d+2.16,5.7]],-.08,.13);
      arch(end,trim,d,9.65,2.16,2.16,.24,[.075,.25]);
      box(end,pane,span(d,4.31),[.05,4.49],[-.06,.14]);
      for(const j of [-1,0,1]) box(end,iron,span(d+j,.105),[5.6,11.42],[.12,.21]);
    }
    for(const z of [4.85,12.49]) box(end,trim,[9.02,47.19],span(z,.31),[-.05,.34]);
  }
  finish();
  begin("pendants","guess: bronze pendants below the central crossing, positioned to leave the through route clear.");
  for (const y of [-4,2,8,17,24,30,36,42]) {
    const top = y < 10 ? 4.48 : y < 26 ? 4.99 : 4.9;
    for (const side of [-1,1]) {
      const x = middle + side*2.34;
      block(iron,span(x,.085),span(y,.085),[3.88,top]);
      cylinderInto(mesh(brass),[x,y,3.73],[0,0,1],.18,.38,12,section);
      cylinderInto(mesh(ivory),[x,y,3.58],[0,0,1],.16,.29,12,section);
      lights.push({at:[r4(x),y,3.52],rgb:[255,224,176],energy:94,range_m:6,cone_deg:62,
        ev:"guess: paired pendants in the passage, warm downward light. Output and range estimated."});
    }
  }
  finish();
  return volumes;
}

function build() {
  const volumes = [];

  // --- The front range: north and south pieces, cut by the tower. ---------
  const north = wingOpenings("north");
  const south = wingOpenings("south");
  const tw0 = () => TOWER_U[0];
  const tw1 = () => TOWER_U[1];
  const pvN = () => WINGS.north.pavilion;
  const pvS = () => WINGS.south.pavilion;
  const fn = frontRangePiece({ uStart: uNorth, uEnd: pvN, front: north.openings, startOps: endUnit("N1"), endOps: [] });
  const fbn = frontRangePiece({ uStart: pvN, uEnd: tw0, front: [], startOps: [], endOps: [], C: FRONT_BEHIND });
  const fbs = frontRangePiece({ uStart: tw1, uEnd: pvS, front: [], startOps: [], endOps: [], C: FRONT_BEHIND });
  const fs = frontRangePiece({ uStart: pvS, uEnd: uSouth, front: south.openings, startOps: [], endOps: endUnit("S1") });
  // The front offices bridge the passage. Keep the measured roof in place.
  for (const { m } of [fbn, fbs]) for (const v of m.vertices) if (v[2] === 0) v[2] = 5.36;
  const frEv = "seen: the wings' front block (wall top 14.74 lidar p90, gutter, ridge 14.95, valley 13.5 at d 9.0: lidar, measured) with the bay grid: 18 bays a wing (count seen c22, c04, c06), pier lines fitted to the piers in c04 at R1's fitted camera (R2; pitch 4.30 north, 4.31 south, residuals up to 0.3 m), openings 3.0 m for both storeys (a choice: measured 3.15-3.2 ground, 2.9 upper), crowns 4.4 and 11.8, sill 5.8 (c04 fitted, +-0.15 m); bays 11-12 one flat-headed opening, north bay 2 flat-headed, heads 4.4 (inferred: at the arches' crown); N1/S1 the same unit on the ends (D Stage 4, inferred); recess depths plain (see ev_by): orange";
  // Far: the footprint (the whole building, under the range's), not a box: a
  // box's front edge would be typed and run within a millimetre of the map's
  // front line ("plan", one outline each, is refused for them: harness fault
  // filed).
  volumes.push(solidVolume("front-range-north", fn.m, frEv, { far: "footprint" }));
  volumes.push(solidVolume("front-behind-pavilion-north", fbn.m, "inferred: office soffit at 5.36 under the measured front block behind the pavilion, without a parapet (lidar grid v 0..1 reads 13.2 there); roof profile as the wings'", { far: "footprint" }));
  volumes.push(solidVolume("front-behind-pavilion-south", fbs.m, "inferred: office soffit at 5.36 under the measured front block behind the pavilion, without a parapet (lidar grid v 0..1 reads 13.2 there); roof profile as the wings'", { far: "footprint" }));
  volumes.push(solidVolume("front-range-south", fs.m, frEv, { far: "footprint" }));

  // --- The rear range. ------------------------------------------------------
  const rear = rearRangeSolid();
  volumes.push(solidVolume("range", rear, "measured: the range behind the front block (d 9 to the bay side): plan from the map; roof profile across d fitted to the lidar-2023 cross-section and grid, constant along u; gables following the profile at both ends (D 1.2); cut round the tower's shaft; see ev_by for the seen and inferred numbers", { far: "footprint" }));

  // --- Pavilion, attic, tower (named shapes). --------------------------------
  volumes.push({ id: "pavilion", kind: "prism", plan: { footprint: { u: [PAV_FROM_U, null], v: [null, 0] } }, z: [11.6, PAV_TOP], ev: "measured: the map outline's pavilion (e4..e8), in front of the frame's v 0 (the wings' front line through e1); top the cornice ledge 14.0 (lidar grid v -9..-8, D 1.3); roof behind the attic flat at 14.0 (D default 6)", ev_by: { "z.0": "inferred: spring block above the entrance lunettes", "plan.footprint.u": "inferred: a bound that cuts nothing: the outline lies behind v 0 from u 38.2 (the front edge e3-e4) to the return at 76.8 (measured: map at the joined world's and downtown's origins); midway" } });
  // The attic: a band whose ends are the pavilion's returns and a leg inside
  // each return, so three clips (the map's returns are its outer walls).
  const a = ATTIC;
  const aN = (v) => onLineAtV(PAV_RETURN_N, v)[0];
  const aS = (v) => onLineAtV(PAV_RETURN_S, v)[0];
  const atticEv = "measured: lidar-2023 roof grid, band v -8.0..-7.0 at 15.8-16.0 (+-0.5 m), top 16.05 (D 1.3, default 6); legs to v -6.0 (grid cell u 78, v -7..-6: 15.8)";
  const onReturns = "seen: c04 (2016-04-22) at R1's fitted camera: the attic's corners at u 77.1 and 120.3, the full width (+-0.4 m), on the returns' lines: so the map's returns";
  volumes.push({ id: "pavilion-attic", kind: "prism", plan: { footprint: { u: [null, null], v: [a.front, a.back] } }, z: a.z, ev: `${atticEv}; its ends ${onReturns}` });
  volumes.push({ id: "pavilion-attic-north", kind: "prism", plan: { footprint: { u: [null, r4(aN(a.back) + a.legWidth)], v: [a.back, a.legBack] } }, z: a.z, ev: `${atticEv}; its outer side ${onReturns}; its inner side 1 m inside the return as typed (PLAN.md's frame)` });
  volumes.push({ id: "pavilion-attic-south", kind: "prism", plan: { footprint: { u: [r4(aS(a.back) - a.legWidth), null], v: [a.back, a.legBack] } }, z: a.z, ev: `${atticEv}; its outer side ${onReturns}; its inner side 1 m inside the return as typed (PLAN.md's frame)` });
  volumes.push({ id: "tower", kind: "stack", centre: TOWER_CENTRE, ev: "measured: the map's eight tower parts are concentric at u 98.6, v 4.95 (D 1.4)", stages: TOWER_STAGES.map(([id, plan, z0, z1, ev, evBy]) => ({ id, plan, z: [z0, z1], ev, ...(evBy ? { ev_by: evBy } : {}) })) });

  // Belfry colonnade: corner piers and columns (several shells, one solid).
  const tc = TOWER_CENTRE;
  const h = TOWER_HALF;
  const shells = [];
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x0 = tc[0] + sx * h;
    const x1 = tc[0] + sx * (h - BELFRY.pier);
    const y0 = tc[1] + sy * h;
    const y1 = tc[1] + sy * (h - BELFRY.pier);
    let ring = [[Math.min(x0, x1), Math.min(y0, y1)], [Math.max(x0, x1), Math.min(y0, y1)], [Math.max(x0, x1), Math.max(y0, y1)], [Math.min(x0, x1), Math.max(y0, y1)]];
    shells.push(prismSolid(ring, BELFRY.z[0], BELFRY.z[1], [null, null, null], "belfry-pier"));
    ring = null;
  }
  const colR = BELFRY.col / 2;
  for (const [nx, ny] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    for (const s of BELFRY.columns) {
      const c = [tc[0] + nx * (h - colR) + (ny !== 0 ? s : 0), tc[1] + ny * (h - colR) + (nx !== 0 ? s : 0)];
      shells.push(prismSolid(ngon(c, BELFRY.col, BELFRY.colSides), BELFRY.z[0], BELFRY.z[1], [null, null, null], "belfry-column"));
    }
  }
  volumes.push(solidVolume("belfry-colonnade", mergeMeshes(shells), "inferred: four corner piers 1.5 m on each face and four columns a face 0.48 m thick at +-0.83 and +-2.44 m from the axis (measured c04, D default 14), their fronts on the faces (seen c04 west; the other faces by D 2.3's inference), standing on the plinth at 44.8 (c04 fit, P) up to the belfry cornice 48.6; round columns as 8-sided prisms; piers square on plan (inferred)"));

  const dome = revolveSolid(tc, [[0, DOME.seat], [DOME.d / 2, DOME.seat], ...Array.from({ length: DOME.steps }, (_, i) => {
    const t = (i / DOME.steps) * (Math.PI / 2);
    return [+((DOME.d / 2) * Math.cos(t)).toFixed(4), +(DOME.base + DOME.h * Math.sin(t)).toFixed(4)];
  }), [0, DOME.base + DOME.h]], DOME.sides, [null, null, null], "dome");
  volumes.push(solidVolume("dome", dome, "inferred: base 2.3 m across (measured c04), cap about 1.4 m high (seen c04), on the upper lantern's top 70.4 (the lidar's highest dense surface; c04 at R1's camera 70.7); half-ellipse, the plain form of the ribbed cap; seat sunk 0.1 m (hidden); D 1.4 T10"));
  volumes.push(solidVolume("finial", revolveSolid(tc, FINIAL.profile, FINIAL.sides, [null, null, null], "finial"), "inferred: an estimate of the finial seen on the dome in c04 (2016-04-22): a small knob about 0.5 m across and 0.8 m tall (range +-0.3 m) under the pole; its top at the lidar's 72.5 (measured; c04 at R1's camera reads 73.6)"));
  const pole = revolveSolid(tc, [[0, POLE.bottom], [POLE.d / 2, POLE.bottom], [POLE.d / 2, POLE.top], [0, POLE.top]], POLE.sides, [null, null, null], "flagpole");
  const poleBy = {};
  pole.vertices.forEach((p, k) => { if (Math.hypot(p[0] - tc[0], p[1] - tc[1]) > 1e-6) { poleBy[`vertices.${k}.0`] = "inferred: 0.15 m thick, an estimate of the pole seen in c04 (1-2 px at 1920 width at about 57 m: 0.08-0.2 m)"; poleBy[`vertices.${k}.1`] = "inferred: 0.15 m thick (c04, range 0.08-0.2)"; } });
  volumes.push(solidVolume("flagpole", pole, "measured: top 79.3 (lidar-2023 sparse returns, D 1.4 T11); stands on the finial (foot hidden)", { far: "none" }, poleBy));

  // Pavilion columns (grey) and pedestals (orange depth).
  const P = PAVILION_BAYS;
  const colShells = [];
  const peds = [];
  for (const pc of P.pairs) {
    for (const s of [-P.pairGap / 2, P.pairGap / 2]) {
      const u = pc + s;
      const c = [u, pavFaceV(u) - P.colOut];
      colShells.push(prismSolid(ngon(c, P.col, P.colSides), P.colZ[0], P.colZ[1], [null, null, null], "pavilion-column"));
    }
    const [u0, u1] = [pc - P.pedestal.width / 2, pc + P.pedestal.width / 2];
    // Its back on v 0, the pavilion clip's own back line: it overlaps the
    // pavilion behind the face, so the union draws them as one volume and
    // the face it stands on is the pavilion's (the map's).
    peds.push({ id: `pavilion-pedestal-${peds.length + 1}`, kind: "prism", plan: { polygon: [[u0, pavFaceV(u0) - P.pedestal.depth], [u1, pavFaceV(u1) - P.pedestal.depth], [u1, 0], [u0, 0]].map((p) => p.map(r4)) }, z: P.pedestal.z, ev: "measured: one pedestal a pair, 2.2 m wide, 0 to 3.5 (D default 5, c04); its depth plain (see ev_by); its back the pavilion's back line, inside the pavilion", ev_by: { "plan.polygon.0.1": MARK.plainDepth, "plan.polygon.1.1": MARK.plainDepth } });
  }
  volumes.push(solidVolume("pavilion-columns", mergeMeshes(colShells), "measured: six pairs at u 77.9, 84.6, 93.8, 103.0, 112.2, 118.95, columns 0.85 m thick 1.1 m apart in a pair, shafts 3.5 to 11.7 (c04 ruler 30.6 px/m, +-0.1 m; heights inferred +-0.4 m), round as 12-sided prisms, centres 0.43 m in front of the wall (D default 5: touching it)", { far: "none" }));
  volumes.push(...peds);

  // Stage 3: detail solids (see STAGE 3 below).
  volumes.push(...stage3Volumes({ north, south }));

  const file = {
    format: "worldkit/building",
    version: 1,
    geometry_budget: "unlimited",
    lights,
    key: { map_id: "w558731934", snapshot: "2026-11-17" },
    written: { model: "GPT-6, building on Claude Opus 5.5", date: "2026-12-23", description: "description.md and revision 3, 2026-11-26. Public market, tower, entrances and waterfront." },
    fit: {
      outline: { lengths_m: OUTLINE_LENGTHS, turns_deg: OUTLINE_TURNS, e0_bearing_deg: E0_BEARING, ev: "measured: the map's outline w558731934 at the snapshot norcal-261117, in the harness's plan frame at downtown's origin (projection.mjs on the WGS84 ellipsoid, 2026-12-05); e0's bearing that of the 1.535 m stub itself" },
      members: MEMBERS,
      stands_on: STANDS_ON,
      base: BASE,
    },
    frame: { origin: "e1.start", u_along: ["e1", "e2", "e3", "e8", "e9", "e10", "e11"] },
    volumes: applySwatches(volumes),
  };
  return file;
}

const file = build();
writeFileSync(`${HERE}building.json`, `${JSON.stringify(file)}\n`);
console.log(`wrote building.json (${file.volumes.length} volumes); make.mjs sha256 ${SELF_SHA.slice(0, 12)}`);

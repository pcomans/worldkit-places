// make.mjs: the place-side generator of the building file for way w558731934
// (the San Francisco Ferry Building), stages 1 (shape) and 2 (openings).
// Standard library only, deterministic, no network. Run: node make.mjs
// Writes w558731934.building.json (format "worldkit/building" version 1 as on
// origin/world/building-file 1bc6b48), w558731934.faces.json (named faces and
// their flush openings, beside the file, for a later harness grid) and
// work/groups.json (the named parts of each solid's triangles).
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

const HERE = new URL(".", import.meta.url).pathname;
const SCRIPT = "model/make.mjs";
const SELF_SHA = createHash("sha256").update(readFileSync(new URL(import.meta.url))).digest("hex");

// ===========================================================================
// PARAMETERS
// ===========================================================================

// --- The fit record (measured: map, work/map-derived.json) -----------------
const OUTLINE_LENGTHS = [1.535, 25.168, 3.912, 47.627, 8.9, 22.356, 20.894, 8.907, 49.086, 3.828, 25.924, 0.923, 12.079, 1.891, 2.237, 2.085, 1.92, 6.007, 2.147, 18.94, 18.019, 7.088, 3.333, 2.58, 2.396, 8.454, 32.051, 2.49, 4.411, 6.887, 11.993, 1.144, 13.279, 7.088, 1.657, 1.859, 6.778, 15.834, 10.582, 2.038, 8.167, 2.711, 2.552, 27.89, 26.764, 2.085, 2.196, 2.223, 1.367, 12.636];
const OUTLINE_TURNS = [90.58, -0.35, 0.03, 0, -90.16, 90.22, -0.11, 89.85, -89.8, 1.09, -1.33, 0.22, 89.53, 0.95, -0.59, 0.03, -0.5, 0.39, -0.01, -0.02, 90.25, -0.07, 0.04, 0.14, -0.15, -0.01, 0.03, -0.1, 0.16, -0.06, -0.02, 0.07, -0.04, -0.06, 0.27, -0.22, 0.03, -0.05, 0.06, -0.04, 0, -0.06, 0.17, -0.11, 89.77, 0.14, -0.33, 0.2, 0.26, -0.3];
// The bearing of e0 itself (the 1.535 m stub, NW corner to O), clockwise from
// north in PLAN.md's plan frame: 143.37 deg (measured: map). Not the frame's
// fitted u axis (143.708 deg, the length-weighted mean of e1..e3, e8..e11):
// the format defines this field as the direction of the file's first edge.
const E0_BEARING = 143.37;
const MEMBERS = ["w24460886", "w404449724", "w406710833", "w406710834", "w406710835", "w406710836", "w406710837", "w406710838", "w406710839", "w1189071405"];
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
  ["shaft", { rect: [10.75, 10.75] }, 0, 40.1, "inferred: width 10.75 measured on c04 (280 px against the 7.0 m dial's 182 px); top 40.1 from the c04 camera fit (P, +-1 m); square inferred; D 1.4 T1"],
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
// front block, the pavilion from the front block, the pedestals from the
// pavilion): touching faces whose corners are rounded independently leave
// slivers the format reads as faces drawn twice. 1 mm draws nothing visible.
const GAP = 0.001;
const REAR_D = 9.0 + GAP;
const REAR_FRONT = [
  [REAR_D, 0, "desc", "base"],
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
  ["B", 0, "map", "base"],
  [TC_D, 0, "map", "base"], // the floor's point under the tower's back face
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
  north: { pavilion: 76.706, corner: NW[0], endPier: 1.0, pitch: 4.29, dir: -1, bays: 18 },
  south: { pavilion: 119.961, corner: SW[0], endPier: 1.0, pitch: 4.31, dir: 1, bays: 18 },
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
const CLOCK = { d: 7.0, z: 34.5 }; // diameter seen nrhp / measured c04; centre inferred c04 fit (D 2.3)
const ATTIC_BAND = { count: 7, w: 0.85, h: 1.1, pitch: 1.2, zc: 41.3 }; // D default 13; zc plain (mid-band above the string)
const LUNETTES = { count: 23, radius: 3.6, spring: 8.75 }; // D 2.4: seen c29/c19; even layout inferred; sizes measured c19
const SOUTH_END = [ // D Stage 4 (c29 at 3.8 px/m, +-1.5 m), flush and dark
  { id: "S2", d: 16.75, width: 6.3, sill: 6.9, crown: 13.3 },
  { id: "S3", d: 31.0, width: 6.7, sill: 6.9, crown: 12.6 },
  { id: "S4", d: 43.0, width: 5.0, sill: 6.7, crown: 11.7 },
];
const NORTH_END = [{ id: "N4", d: 43.0, width: 5.0, sill: 6.7, crown: 11.7 }]; // sized as S4 (inferred)


// --- Colours (stage 4, first pass): flat per part, from dated daylight photos
// (the 2016 c04 is at dusk and not used for colour). Pixel means, softened
// for flat shading; each with its photo.
const COLOURS = {
  about: "Flat colours per volume and per named part (work/groups.json names a solid's parts), from dated daylight photos. The format has no colour field yet; this file sits beside the building file.",
  sources: {
    wall: "c06 2026-08-04 pier in midday sun C2C4BE and the description's #AEB0AA (c06): taken between",
    bay_side: "c19 2025-07-12 bay wall #939289 (D 3, measured)",
    roof: "c06 2026 front range dark grey standing seam; aerial-2024 #847D72 in full sun: darkened",
    glass: "c06 2026 glass 0F141A in shade: lifted for a game read",
    frames: "c06 2026 mullions 686C5E",
    tower: "c01 2024 and c06 2026: one shade lighter than the wings (D 3)",
    sign: "c19 2025 white capitals; c04/c02 dark steel lattice",
    gallery: "c19 2025 dark band",
    flags: "c02 2022 and c06 2026: yellow, blue, white, red flags (they vary by date); the tower's US flag drawn red",
  },
  ground: "#8C8A85",
  volumes: {
    "front-range-north": { default: "#B4B6AF", reveal: "#A2A49D", "arcade-back": "#222A33", "window-back": "#26303A", roof: "#75726C", floor: "#75726C" },
    "front-range-south": { default: "#B4B6AF", reveal: "#A2A49D", "arcade-back": "#222A33", "window-back": "#26303A", roof: "#75726C", floor: "#75726C" },
    "front-behind-pavilion-north": { default: "#B4B6AF", roof: "#75726C" },
    "front-behind-pavilion-south": { default: "#B4B6AF", roof: "#75726C" },
    range: { default: "#75726C", "bay-wall": "#939289", "end-wall": "#939289", skylight: "#5E6873", "raised-section": "#7E7B76", monitor: "#75726C", "front-wall": "#B4B6AF", "tower-cut": "#B4B6AF" },
    pavilion: "#B4B6AF",
    "pavilion-attic": "#B8BAB3",
    tower: "#C3C1B9",
    "tower/belfry-core": "#9E9C95",
    "belfry-colonnade": "#C3C1B9",
    dome: "#BDBBB3",
    finial: "#BDBBB3",
    flagpole: "#DADAD6",
    "pavilion-columns": "#BCBDB6",
    "pavilion-pedestals": "#BCBDB6",
    "wing-cornices": "#BFC1BA",
    "pavilion-cornice": "#BFC1BA",
    "wing-window-frames": { default: "#5E6358", panel: "#8E918A" },
    "pavilion-window-frames": "#5E6358",
    "clock-dials": "#EAE6DA",
    "clock-marks-and-hands": "#1B1B1B",
    "tower-ball-finials": "#C3C1B9",
    "lantern-columns": "#C3C1B9",
    "roof-flagpoles": "#DADAD6",
    flags: { "flag-0": "#E3C23A", "flag-1": "#2F6FCF", "flag-2": "#EEEEEA", "flag-3": "#C2362B", "flag-4": "#2F6FCF", "flag-us": "#B22234" },
    "sign-san-francisco-letters": "#F2F1EC",
    "sign-port-of-letters": "#F2F1EC",
    "sign-san-francisco-frame": "#3B3E42",
    "sign-port-of-frame": "#3B3E42",
    gallery: "#4C5054",
    "gallery-posts": "#3F4346",
    "gallery-glazing": { default: "#5E6358", "gallery-glass": "#27313B" },
  },
  faces: { glass: "#26303A", dial: "#EAE6DA" },
};

// --- Gallery and sign (stage 1) ------------------------------------------
const GALLERY = { ring: [[-1.30, 47.0], [199.87, 47.0], [199.926, 47.33], [199.931, 50.244], [-1.345, 50.183], [-1.356, 47.262]], z: [3.7, 8.7] };
const SIGN = { d: [23.15, 23.45], letters: [18.3, 21.0], foot: 15.6, words: [["sign-san-francisco", 55, 82], ["sign-port-of", 113, 129]] };

const MARK = {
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
    m.polygon([...sts.map((s) => V(s, NAVE_R[0])), rB, rA], [0, -rise, RAISED_RIDGE.d - v0], "raised-section");
    m.polygon([...[...sts].reverse().map((s) => V(s, NAVE_R[1])), rA, rB], [0, rise, v1 - RAISED_RIDGE.d], "raised-section");
    m.tri([V(ua, NAVE_R[1]), V(ua, NAVE_R[0]), rA], [-rise, 0, RAISED_RIDGE.hip], "raised-section");
    m.tri([V(ub, NAVE_R[0]), V(ub, NAVE_R[1]), rB], [rise, 0, RAISED_RIDGE.hip], "raised-section");
  }
  // Joints between segments whose profiles differ.
  for (let j = 0; j + 1 < SEGMENTS.length; j += 1) {
    const L = SEGMENTS[j];
    const R = SEGMENTS[j + 1];
    const u = L[1];
    const toward = (higherIsLeft) => (higherIsLeft ? [1, 0, 0] : [-1, 0, 0]);
    if (L[2] !== R[2]) {
      m.polygon([NAVE_START, ...NAVE_R, NAVE_END, ...NAVE_M.slice().reverse()].map((p) => V(u, p)), toward(L[2] === "R"), "raised-section");
      m.polygon([...BAY_M, BAY_R[1]].map((p) => V(u, p)), toward(L[2] === "M"), "monitor");
    }
    if (L[3] !== R[3]) {
      m.polygon([REAR_FRONT[0], REAR_FRONT[1], REAR_FRONT[2], [TC_D, 0, "map", "base"]].map((p) => V(u, p)), toward(R[3]), "tower-cut");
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
  if (lo >= 14.5 && hi <= 19.5) return kind === "M" ? "skylight" : "raised-section";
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

function stage3Volumes({ north, south }) {
  const out = [];
  const shellOf = (fn) => { const m = meshBuilder(); fn(m); return m; };
  const S3 = (id, m, ev) => out.push(solidVolume(id, m, ev, { far: "bounds" }));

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

  // 4. Pavilion: bars over the flush great arches and side bays (seen c04, c03).
  const P_ = PAVILION_BAYS;
  S3("pavilion-window-frames", shellOf((m) => {
    const bar = (xs, ys, prot, off = 0) => { const xc = (xs[0] + xs[1]) / 2; const fv = pavFaceV(xc) - 0.002; boxP(m, (x, y, t) => [x, fv - t, y], xs, ys, [off, prot], "frame"); };
    for (const c of P_.arches.centres) {
      const r = P_.arches.width / 2;
      for (const k of [-2, -1, 0, 1, 2]) {
        const x = c + k * 1.05;
        bar([x - 0.06, x + 0.06], [0.01, 4.19], 0.08);
        bar([x - 0.05, x + 0.05], [6.11, 7.84], 0.08);
        bar([x - 0.05, x + 0.05], [7.96, P_.arches.spring + Math.sqrt(r * r - (k * 1.05) ** 2) - 0.05], 0.08);
      }
      bar([c - r, c + r], [4.2, 4.3], 0.06, 0.005);
      bar([c - r, c + r], [6.0, 6.1], 0.06, 0.005);
      bar([c - r, c + r], [7.85, 7.95], 0.06, 0.005);
    }
    for (const c of P_.sides.centres) {
      for (const j of [-1, 0, 1]) { const x = c + j * P_.sides.windows.pitch; bar([x - 0.5, x + 0.5], [9.95, 10.05], 0.06, 0.005); }
      const r = P_.sides.arch.width / 2;
      bar([c - r, c + r], [4.25, 4.35], 0.06, 0.005);
      bar([c - 0.05, c + 0.05], [4.36, P_.sides.arch.spring + r - 0.05], 0.08);
    }
  }), "inferred: glazing bars over the pavilion's flush openings (seen c04, c03, c01): the great arches' lunette, window band and entrance mullions at about 1.05 m, the side bays' window and door bars; bars 0.1 m, standing 0.06-0.08 m off the wall");

  // 5. Clock faces on all four tower faces (seen: west c04, north c06, east
  // c19, south c21/c08): dial 7.0 m (nrhp, c04), centre 34.85 (R2, c04 fitted),
  // twelve hour marks, two hands at the time c04 shows (about 7:48).
  const tc = TOWER_CENTRE;
  const h = TOWER_HALF;
  const cz = 34.85;
  const faces4 = [[[0, -1, 0], [1, 0, 0]], [[1, 0, 0], [0, 1, 0]], [[0, 1, 0], [-1, 0, 0]], [[-1, 0, 0], [0, -1, 0]]]; // [normal, right as seen from outside]
  S3("clock-dials", shellOf((m) => {
    for (const [n] of faces4) cylinderInto(m, [tc[0] + n[0] * h, tc[1] + n[1] * h, cz], n, 0.12, 3.5, 32, "dial");
  }), "inferred: four dials 7.0 m across (seen west c04, north c06, east c19, south c21; nrhp 23 ft), 0.12 m proud of the shaft, centre 34.85 (R2, c04 at the fitted camera)");
  S3("clock-marks-and-hands", shellOf((m) => {
    for (const [n, right] of faces4) {
      const c = [tc[0] + n[0] * h, tc[1] + n[1] * h, cz];
      const up = [0, 0, 1];
      const at = (theta, ox) => { const d = [0, 1, 2].map((i) => Math.sin(theta) * right[i] + Math.cos(theta) * up[i]); const sd = [0, 1, 2].map((i) => Math.cos(theta) * right[i] - Math.sin(theta) * up[i]); return frameP(c, sd, d, n); };
      for (let k = 0; k < 12; k += 1) {
        const w = k % 3 === 0 ? 0.32 : 0.18;
        boxP(m, at((k * Math.PI) / 6), [-w / 2, w / 2], [2.7, 3.3], [0.12, 0.16], "clock-marks");
      }
      boxP(m, at(((7 + 48 / 60) * Math.PI) / 6), [-0.12, 0.12], [-0.3, 1.9], [0.16, 0.2], "clock-hands");
      boxP(m, at((48 / 60) * 2 * Math.PI), [-0.08, 0.08], [-0.4, 2.8], [0.205, 0.245], "clock-hands");
    }
  }), "inferred: twelve hour marks (seen c04, c11: Roman numerals drawn as bars) and two hands set to about 7:48 as c04 shows, on all four dials");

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

  // 9. The roof sign (D 3.5; seen c19 2025 from the bay, c04 and c02 from the
  // plaza: white capitals on an open steel lattice): letters 2.7 m high, z
  // 18.3-21.0, a 3 x 5 block font, facing the bay (reading toward lower u);
  // the frame: posts about every 3 m, two rails, X bracing below the letters.
  const FONT = {
    P: [3, [[0, 0, 1, 5], [1, 4, 3, 5], [2, 2, 3, 4], [1, 2, 2, 3]]],
    O: [3, [[0, 0, 1, 5], [2, 0, 3, 5], [1, 4, 2, 5], [1, 0, 2, 1]]],
    R: [3, [[0, 0, 1, 5], [1, 4, 3, 5], [2, 3, 3, 4], [1, 2, 2, 3], [2, 0, 3, 2]]],
    T: [3, [[0, 4, 3, 5], [1, 0, 2, 4]]],
    F: [3, [[0, 0, 1, 5], [1, 4, 3, 5], [1, 2, 2, 3]]],
    S: [3, [[0, 4, 3, 5], [0, 3, 1, 4], [0, 2, 3, 3], [2, 1, 3, 2], [0, 0, 3, 1]]],
    A: [3, [[0, 0, 1, 5], [2, 0, 3, 5], [1, 4, 2, 5], [1, 2, 2, 3]]],
    N: [4, [[0, 0, 1, 5], [3, 0, 4, 5], [1, 3, 2, 4], [2, 2, 3, 3]]],
    C: [3, [[0, 0, 1, 5], [1, 4, 3, 5], [1, 0, 3, 1]]],
    I: [3, [[0, 4, 3, 5], [1, 1, 2, 4], [0, 0, 3, 1]]],
  };
  const U = 2.7 / 5;
  for (const [id, text, u0, u1] of [["sign-san-francisco", "SAN FRANCISCO", 55, 82], ["sign-port-of", "PORT OF", 113, 129]]) {
    const widthU = [...text].reduce((s, ch, i) => s + (ch === " " ? 2 : FONT[ch][0]) + (i < text.length - 1 && ch !== " " && text[i + 1] !== " " ? 1 : 0), 0);
    let start = (u0 + u1) / 2 + (widthU * U) / 2; // the first letter at the high-u end (left, seen from the bay)
    const letters = meshBuilder();
    const P = (x, y, t) => W(x, t, y);
    [...text].forEach((ch, i) => {
      if (ch === " ") { start -= 2 * U; return; }
      const [w, rects] = FONT[ch];
      // each stroke inset 5 mm: strokes of one letter may not share an edge
      for (const [x0, y0, x1, y1] of rects) boxP(letters, P, [start - x1 * U + 0.005, start - x0 * U - 0.005], [18.3 + y0 * U + 0.005, 18.3 + y1 * U - 0.005], [23.45, 23.75], "sign-letters");
      start -= (w + (text[i + 1] && text[i + 1] !== " " ? 1 : 0)) * U;
    });
    S3(`${id}-letters`, letters, `inferred: the letters "${text}" as c19 (2025-07-12) shows them from the bay, white block capitals 2.7 m high at z 18.3-21.0 (c19 ruler), a simple block font, 0.3 m deep, in front of the frame`);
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

  // 10. The bay-side gallery's posts and glazing (seen c19 2025, c21 2011,
  // c12 2022): posts under its outer edge at half the lunette pitch, a glazed
  // band 4.85-7.7 on its outer face with mullions about every 2.9 m.
  const A = GALLERY.ring[4];
  const B = GALLERY.ring[3];
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const tg = [(B[0] - A[0]) / L, (B[1] - A[1]) / L, 0];
  const ng = [-tg[1], tg[0], 0];
  const Pg = frameP([A[0], A[1], 0], tg, [0, 0, 1], ng);
  const posts = meshBuilder();
  const nPosts = 46;
  for (let k = 0; k <= nPosts; k += 1) { const sx = Math.min(L - 0.25, Math.max(0.25, (L * k) / nPosts)); boxP(posts, Pg, [sx - 0.15, sx + 0.15], [0, GALLERY.z[0]], [-0.5, -0.2], "gallery-post"); }
  S3("gallery-posts", posts, "inferred: posts under the gallery's outer edge (seen c19 2025), 0.3 m square at half the lunette pitch (about 4.4 m, estimated), from the deck to its underside 3.7");
  const glaze = meshBuilder();
  boxP(glaze, Pg, [0.05, L - 0.05], [4.85, 7.7], [0, 0.03], "gallery-glass");
  const nM = 69;
  for (let k = 1; k < nM; k += 1) { const sx = (L * k) / nM; boxP(glaze, Pg, [sx - 0.05, sx + 0.05], [4.86, 7.69], [0.035, 0.09], "frame"); }
  S3("gallery-glazing", glaze, "inferred: the gallery's glazed band 4.85-7.7 (D 1.5, c19 ruler) on its outer face, mullions about every 2.9 m (c19 shows about 6 lights a bay; drawn at 3 a bay)");
  return out;
}

// ===========================================================================
// THE FILE AND THE FACES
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
// Where a line through two points crosses the front line.
const onFront = ([p, q]) => {
  // p + t (q - p) with v = vFront(u) - GAP
  const f = (t) => p[1] + t * (q[1] - p[1]) - vFront(p[0] + t * (q[0] - p[0])) + GAP;
  const t = f(0) / (f(0) - f(1));
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
};
const onLineAtV = ([p, q], v) => [p[0] + ((v - p[1]) * (q[0] - p[0])) / (q[1] - p[1]), v];
const pavFaceV = (u) => (u <= PAV_FRONT[1][0] ? lerp(PAV_FRONT[0][1], PAV_FRONT[1][1], (u - PAV_FRONT[0][0]) / (PAV_FRONT[1][0] - PAV_FRONT[0][0])) : lerp(PAV_FRONT[1][1], PAV_FRONT[2][1], (u - PAV_FRONT[1][0]) / (PAV_FRONT[2][0] - PAV_FRONT[1][0])));

function build() {
  const volumes = [];
  const faces = [];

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
  const frEv = "seen: the wings' front block (wall top 14.74 lidar p90, gutter, ridge 14.95, valley 13.5 at d 9.0: lidar, measured) with the bay grid: 18 bays a wing (count seen c22, c04, c06), pier lines fitted to the piers in c04 at R1's fitted camera (R2; pitch 4.30 north, 4.31 south, residuals up to 0.3 m), openings 3.0 m for both storeys (a choice: measured 3.15-3.2 ground, 2.9 upper), crowns 4.4 and 11.8, sill 5.8 (c04 fitted, +-0.15 m); bays 11-12 one flat-headed opening, north bay 2 flat-headed, heads 4.4 (inferred: at the arches' crown); N1/S1 the same unit on the ends (D Stage 4, inferred); recess depths plain (see ev_by): orange";
  volumes.push(solidVolume("front-range-north", fn.m, frEv, { far: "bounds" }));
  volumes.push(solidVolume("front-behind-pavilion-north", fbn.m, "measured: the front block behind the pavilion, without a parapet (lidar grid v 0..1 reads 13.2 there); roof profile as the wings'", { far: "bounds" }));
  volumes.push(solidVolume("front-behind-pavilion-south", fbs.m, "measured: the front block behind the pavilion, without a parapet (lidar grid v 0..1 reads 13.2 there); roof profile as the wings'", { far: "bounds" }));
  volumes.push(solidVolume("front-range-south", fs.m, frEv, { far: "bounds" }));

  // --- The rear range. ------------------------------------------------------
  const rear = rearRangeSolid();
  volumes.push(solidVolume("range", rear, "measured: the range behind the front block (d 9 to the bay side): plan from the map; roof profile across d fitted to the lidar-2023 cross-section and grid, constant along u; gables following the profile at both ends (D 1.2); cut round the tower's shaft; see ev_by for the seen and inferred numbers", { far: "footprint" }));

  // --- Pavilion, attic, tower (named shapes). --------------------------------
  const backN = onFront(PAV_RETURN_N);
  const backS = onFront(PAV_RETURN_S);
  volumes.push({ id: "pavilion", kind: "prism", plan: { polygon: [...PAV_FRONT, backS, backN].map((p) => p.map(r4)) }, z: [0, PAV_TOP], ev: "measured: the map outline's pavilion vertices e5..e7, its returns met with the wings' front line (where it touches the front block); top the cornice ledge 14.0 (lidar grid v -9..-8, D 1.3); roof behind the attic flat at 14.0 (D default 6)" });
  const a = ATTIC;
  const aN = (v) => onLineAtV(PAV_RETURN_N, v)[0];
  const aS = (v) => onLineAtV(PAV_RETURN_S, v)[0];
  volumes.push({ id: "pavilion-attic", kind: "prism", plan: { polygon: [[aN(a.front), a.front], [aS(a.front), a.front], [aS(a.legBack), a.legBack], [aS(a.legBack) - a.legWidth, a.legBack], [aS(a.back) - a.legWidth, a.back], [aN(a.back) + a.legWidth, a.back], [aN(a.legBack) + a.legWidth, a.legBack], [aN(a.legBack), a.legBack]].map((p) => p.map(r4)) }, z: a.z, ev: "measured: lidar-2023 roof grid, band v -8.0..-7.0 at 15.8-16.0 (+-0.5 m), top 16.05 (D 1.3, default 6); legs to v -6.0 (grid cell u 78, v -7..-6: 15.8)", ev_by: { "plan.polygon.0.0": "seen: c04 (2016-04-22) at R1's fitted camera: the attic's north corner at u 77.1, the full width (+-0.4 m); on the return's line", "plan.polygon.1.0": "seen: c04 at R1's fitted camera: the south corner at u 120.3; on the return's line", "plan.polygon.2.0": "seen: c04, on the south return's line", "plan.polygon.7.0": "seen: c04, on the north return's line" } });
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
  volumes.push(solidVolume("flagpole", pole, "measured: top 79.3 (lidar-2023 sparse returns, D 1.4 T11); stands on the finial (foot hidden)", {}, poleBy));

  // Pavilion columns (grey) and pedestals (orange depth).
  const P = PAVILION_BAYS;
  const colShells = [];
  const pedShells = [];
  const pedBy = {};
  for (const pc of P.pairs) {
    for (const s of [-P.pairGap / 2, P.pairGap / 2]) {
      const u = pc + s;
      const c = [u, pavFaceV(u) - P.colOut];
      colShells.push(prismSolid(ngon(c, P.col, P.colSides), P.colZ[0], P.colZ[1], [null, null, null], "pavilion-column"));
    }
    const [u0, u1] = [pc - P.pedestal.width / 2, pc + P.pedestal.width / 2];
    const ring = [[u0, pavFaceV(u0) - P.pedestal.depth], [u1, pavFaceV(u1) - P.pedestal.depth], [u1, pavFaceV(u1) - GAP], [u0, pavFaceV(u0) - GAP]];
    pedShells.push(prismSolid(ring, P.pedestal.z[0], P.pedestal.z[1], [null, null, null], "pedestal", (k) => (k < 2 ? [null, "plainDepth", null] : [null, null, null])));
  }
  volumes.push(solidVolume("pavilion-columns", mergeMeshes(colShells), "measured: six pairs at u 77.9, 84.6, 93.8, 103.0, 112.2, 118.95, columns 0.85 m thick 1.1 m apart in a pair, shafts 3.5 to 11.7 (c04 ruler 30.6 px/m, +-0.1 m; heights inferred +-0.4 m), round as 12-sided prisms, centres 0.43 m in front of the wall (D default 5: touching it)"));
  const peds = mergeMeshes(pedShells);
  volumes.push(solidVolume("pavilion-pedestals", peds, "measured: one pedestal a pair, 2.2 m wide, 0 to 3.5 (D default 5, c04); its depth plain (see ev_by)"));

  // Gallery and sign (stage 1).
  const gallery = prismSolid(GALLERY.ring, GALLERY.z[0], GALLERY.z[1], [null, null, null], "gallery");
  const gBy = {};
  gallery.vertices.forEach((p, k) => { if (p[2] === GALLERY.z[0]) gBy[`vertices.${k}.2`] = "inferred: underside 3.7 from the c19 (2025-07-12) ruler (D 1.5)"; if (p[1] === 47.0) gBy[`vertices.${k}.1`] = "inferred: the back sunk 0.27 m into the range's bay wall (hidden overlap)"; });
  volumes.push(solidVolume("gallery", gallery, "measured: plan the map member w1189071405 (building=roof) beside the bay side, 2.9 m deep; roof 8.7 (lidar median); D 1.5, default 11", {}, gBy));
  // Stage 3: detail solids (see STAGE 3 below).
  volumes.push(...stage3Volumes({ north, south }));

  // --- Named faces (beside the file) ----------------------------------------
  const tFront = [1, SLOPE_F, 0].map((x, i, arr) => x / Math.hypot(...arr));
  const nFront = [tFront[1], -tFront[0], 0];
  const face = (f) => faces.push(f);
  for (const [wing, g, dir] of [["north", north, -1], ["south", south, 1]]) {
    face({ id: `front-${wing}-wing`, on: `front-range-${wing}`, origin: W(WINGS[wing].pavilion, 0, 0).map(r4), along: tFront.map((x) => r4(x * dir)), up: [0, 0, 1], width: r4(Math.abs(WINGS[wing].corner - WINGS[wing].pavilion)), height: 14.74, facing: nFront.map(r4), mark: "seen: pier lines fitted to c04 at R1's fitted camera (R2); heights c04 fitted; depths plain", grid: { bays: 18, pitch: r4(g.pitch), pier1_u: WINGS[wing].pier1, junction_pier: r4(g.junction), end_pier: r4(g.endPier), numbered: "from the pavilion", opening_width: BAY_UNIT.width, opening_width_note: "a choice: one width for both storeys so they share jamb lines; measured ground 3.15-3.2, upper 2.9", ground: { arch_spring: BAY_UNIT.ground.spring, crown: BAY_UNIT.ground.spring + 1.5, impost_read: 2.7, depth: 1.35 }, upper: { sill: BAY_UNIT.upper.sill, spring: BAY_UNIT.upper.spring, crown: BAY_UNIT.upper.spring + 1.5, cap_block_top_read: 9.85, depth: 0.6 }, exceptions: [`bays 11-12: one flat-headed opening, head ${FLAT_HEAD}, depth 1.35`, ...(wing === "north" ? [`bay 2: flat-headed doorway, head ${FLAT_HEAD}`] : [])] }, cut: true, centres_u: g.centres.map(r4), fill_later: "in each upper recess: three-light window 5.1-7.35, three blank panels 7.45-8.55, transom 8.8, lattice fanlight 8.8-10.5 (D 2.1, seen c04 c03 c06 c23)" });
  }
  // Pavilion front: flush openings (D default 4, PLAIN).
  const pavEls = [];
  for (const [k, c] of P.arches.centres.entries()) {
    pavEls.push({ id: `great-arch-${k + 1}-entrance`, shape: "rect", s: [c - P.arches.width / 2, c + P.arches.width / 2], z: [0, P.arches.entrance], fill: "glass" });
    pavEls.push({ id: `great-arch-${k + 1}-lights`, shape: "arch", s: [c - P.arches.width / 2, c + P.arches.width / 2], z: [P.arches.band[1], P.arches.spring], spring: P.arches.spring, fill: "glass" });
  }
  for (const [k, c] of P.sides.centres.entries()) {
    for (const j of [-1, 0, 1]) pavEls.push({ id: `side-${k + 1}-window-${j + 2}`, shape: "rect", s: [c + j * P.sides.windows.pitch - P.sides.windows.width / 2, c + j * P.sides.windows.pitch + P.sides.windows.width / 2], z: P.sides.windows.z, fill: "glass" });
    pavEls.push({ id: `side-${k + 1}-arch-and-door`, shape: "arch", s: [c - P.sides.arch.width / 2, c + P.sides.arch.width / 2], z: [0, P.sides.arch.spring], spring: P.sides.arch.spring, fill: "glass" });
  }
  face({ id: "pavilion-front", on: "pavilion", origin: [PAV_FRONT[0][0], PAV_FRONT[0][1], 0], along: [1, 0, 0], up: [0, 0, 1], width: r4(PAV_FRONT[2][0] - PAV_FRONT[0][0]), height: 14.0, facing: [0, -1, 0], s_is_u: true, mark: "measured: c04 ruler 30.6 px/m (+-0.3); heights inferred +-0.4; flush: D default 4 (PLAIN)", cut: false, elements: pavEls });
  // Tower faces: clocks, attic-band openings.
  const towerFaces = [["west", [tc[0] - h, tc[1] - h], [1, 0, 0], [0, -1, 0]], ["south", [tc[0] + h, tc[1] - h], [0, 1, 0], [1, 0, 0]], ["east", [tc[0] + h, tc[1] + h], [-1, 0, 0], [0, 1, 0]], ["north", [tc[0] - h, tc[1] + h], [0, -1, 0], [-1, 0, 0]]];
  for (const [name, o, along, facing] of towerFaces) {
    const els = [{ id: "clock", shape: "circle", s_centre: h, z_centre: CLOCK.z, d: CLOCK.d, fill: "dial", mark: "seen: west c04 c01 c03, north c06, east c19 c21, south c21 c08 c22; d 7.0 (nrhp, c04); centre 34.5 inferred (c04 fit)" }];
    for (let k = 0; k < ATTIC_BAND.count; k += 1) {
      const sc = h + (k - (ATTIC_BAND.count - 1) / 2) * ATTIC_BAND.pitch;
      els.push({ id: `attic-opening-${k + 1}`, shape: "rect", s: [r4(sc - ATTIC_BAND.w / 2), r4(sc + ATTIC_BAND.w / 2)], z: [r4(ATTIC_BAND.zc - ATTIC_BAND.h / 2), r4(ATTIC_BAND.zc + ATTIC_BAND.h / 2)], fill: "glass", mark: "measured c04 (sizes, pitch); centre height plain; west face seen, others inferred (D 2.3)" });
    }
    face({ id: `tower-${name}`, on: "tower", origin: [o[0], o[1], 0], along, up: [0, 0, 1], width: 10.75, height: 40.1, facing, cut: false, elements: els, also: "belfry core: two dark windows a face (seen c04 west; sizes not measured, not placed)" });
  }
  // Bay side: 23 lunettes, evenly (D 2.4), flush (D default 10).
  const bayLen = Math.hypot(SE[0] - NE[0], SE[1] - NE[1]);
  const tBay = [(SE[0] - NE[0]) / bayLen, (SE[1] - NE[1]) / bayLen, 0];
  const pitchL = bayLen / LUNETTES.count;
  face({ id: "bay-side", on: "range", origin: [NE[0], NE[1], 0], along: tBay.map(r4), up: [0, 0, 1], width: r4(bayLen), height: 13.35, facing: [r4(-tBay[1]), r4(tBay[0]), 0], cut: false, mark: "seen: 23 (c29 2021, c19 2025); laid out evenly (inferred); radius 3.6, springing 8.75 (measured c19 ruler, 3 %); flush (D default 10, PLAIN)", grid: { count: LUNETTES.count, pitch: r4(pitchL), first_centre: r4(pitchL / 2) }, elements: Array.from({ length: LUNETTES.count }, (_, k) => ({ id: `lunette-${k + 1}`, shape: "half-round", s: [r4(pitchL * (k + 0.5) - LUNETTES.radius), r4(pitchL * (k + 0.5) + LUNETTES.radius)], z: [LUNETTES.spring, LUNETTES.spring + LUNETTES.radius], spring: LUNETTES.spring, fill: "glass" })) });
  // End walls: S2-S4, N4 flush (D default 22), on the rear range's ends.
  const endFace = (id, uf, sgn, list) => face({ id, on: "range", end: sgn < 0 ? "north" : "south", origin: W(uf(0), 0, 0).map(r4), along: (() => { const [A, B] = sgn < 0 ? [NW, NE] : [SW, SE]; const L = Math.hypot(B[0] - A[0], B[1] - A[1]); return [r4((B[0] - A[0]) / L), r4((B[1] - A[1]) / L), 0]; })(), up: [0, 0, 1], s_is_d: true, width: 47.3, height: 18.35, facing: [sgn, 0, 0], cut: false, mark: "inferred: c29 (2021, 3.8 px/m) +-1.5 m; N4 sized as S4 (c12 2022); flush (D default 22)", elements: list.map((w) => ({ id: w.id, shape: "arch", s: [w.d - w.width / 2, w.d + w.width / 2], z: [w.sill, w.crown], spring: w.crown - w.width / 2, fill: "glass" })) });
  endFace("end-south", uSouth, 1, SOUTH_END);
  endFace("end-north", uNorth, -1, NORTH_END);

  const file = {
    format: "worldkit/building",
    version: 1,
    key: { map_id: "w558731934", snapshot: "2026-11-17" },
    written: { model: "Claude Opus 5.5 (claude-opus-5-5), modeller", date: "2026-11-26", description: "description of w558731934, revision 3, 2026-11-26 (private folder ferry-building/description); stages 1 (shape) and 2 (openings), after the stage-1 review (model/review/review-stage1.md)" },
    fit: {
      outline: { lengths_m: OUTLINE_LENGTHS, turns_deg: OUTLINE_TURNS, e0_bearing_deg: E0_BEARING, ev: "measured: the map's outline w558731934 at the snapshot norcal-261117, projected in PLAN.md's local frame (work/prep-map.mjs); e0's bearing that of the 1.535 m stub itself" },
      members: MEMBERS,
      stands_on: STANDS_ON,
      base: BASE,
    },
    frame: { origin: "e1.start", u_along: ["e1", "e2", "e3", "e8", "e9", "e10", "e11"] },
    volumes,
  };
  return { file, faces };
}

const { file, faces } = build();
writeFileSync(`${HERE}w558731934.building.json`, `${JSON.stringify(file, null, 1)}\n`);
writeFileSync(`${HERE}w558731934.faces.json`, `${JSON.stringify({ about: "Named faces of w558731934 in the building file's frame (u, v, z above the deck), beside the building file (the format has no faces yet). Each face: origin, along (unit), up, width, height, facing; elements in face coordinates s (metres along) and z; cut: true where the openings are cut as recesses in the solid, false where they are flush (the description's PLAIN defaults) and drawn only as regions. Made by model/make.mjs.", made_by: `${SCRIPT} sha256:${SELF_SHA}`, faces }, null, 1)}\n`);
writeFileSync(`${HERE}work/groups.json`, `${JSON.stringify(groupsOut)}\n`);
writeFileSync(`${HERE}w558731934.colours.json`, `${JSON.stringify({ ...COLOURS, made_by: `${SCRIPT} sha256:${SELF_SHA}` }, null, 1)}\n`);
console.log(`wrote w558731934.building.json (${file.volumes.length} volumes) and w558731934.faces.json (${faces.length} faces); make.mjs sha256 ${SELF_SHA.slice(0, 12)}`);

// Salesforce Tower (415 Mission St), map id w431972186: the hero building file's generator.
// Written by Claude Opus 5.5 (claude-opus-5-5), 2026-12-07. Run `node make.mjs` here: it writes
// building.json beside it and reads nothing but itself (for its hash, kept in every solid's made_by).
//
// Sources (no file is read at run time; the numbers below are typed from them):
// - The map: Geofabrik norcal-261117 (md5 7ed38d98...), way w431972186 v19 and its ten parts
//   w1053143796..805, through the harness's own projection (createProjection, round3) at the
//   `world` place's origin; the fit record and the frame numbers come from the harness's
//   fitCheck and buildingFrame on that ring (checked to fit at the sf-transit-center origin too).
// - USGS 3DEP lidar CA_SanFrancisco_B23 (flown 2023-04-20), the EPT copy, read with the
//   harness's readSurvey: the outermost wall returns (99.5th percentile) along the tower's four
//   side normals and four diagonals, per 10 m band, above ground 4.8 m NAVD88 (the ground returns'
//   median beside the tower). The base below is the place's terrain along the outline.
// - Street View: Jun 2023 (Transit Center park path), Sep 2022 (Salesforce Park), Sep 2026 (1st St at
//   Mission, Google): pale glass,
//   a white horizontal band at every floor, rounded corners.
//
// The form: a rounded square ("superellipse": |x/a|^p + |y/a|^p = 1, a its half-width and p
// set by the half-diagonal d through d/a = 2^(1/2 - 1/p)) turned to the tower's sides, constant
// to about 141 m and then tapering to the crown, as the lidar shows. One solid a tier (the far
// form draws each tier as a prism over its own outline, so the taper steps afar). The facade (glass, a
// white band each floor, the fins) runs on to the roof; above it only the fins stand open, a short strip
// to the rim (Earth 3D close oblique; owner's markup of the crown, 2026-12-08).
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const MADE_BY = `make.mjs sha256:${createHash("sha256").update(readFileSync(fileURLToPath(import.meta.url))).digest("hex")}`;

// --- The fit record (the map's ring at the world origin, from map edge 50 on) -------------
const LENGTHS = [7.897,3.081,1.558,1.166,5.56,5.92,3.046,1.008,0.957,0.971,0.766,0.764,1.138,0.88,0.801,1.758,2.198,7.968,2.718,4.458,2.079,2.701,1.943,1.695,2.409,2.388,4.841,1.669,0.937,0.664,0.83,0.688,1.244,0.34,0.323,0.821,1.018,1.168,1.292,2.064,1.432,1.973,3.359,3.488,2.76,2.496,1.091,3.832,2.714,2.911,2.722,5.273,1.824,1.465,1.484,1.243,1.223,1.081,3.423,3.779,5.147,6.026,2.555,3.375,2.281,2.356,1.599,1.855,1.43,2.563,7.416,5.077,0.927,0.976,0.824,1.23,0.761,1.085,1.907,3.467,3.493,2.748];
const TURNS = [0.51,2.93,3.02,3.33,1.23,9.06,3.66,7.09,9.3,6.04,5.6,5.88,3.16,16.34,0.14,4.43,2.83,3.17,1.36,4.24,0.76,2.04,3.94,1.86,-1.53,2.8,2.1,5.44,13.03,-1.33,9.11,8.59,2.03,25.9,-24.72,15.57,7.9,1.22,1.96,-0.44,2.94,5.68,-2.07,3.37,2.96,2,-2.22,5.27,1.17,3.9,2.21,0.45,5.79,11.95,9.44,9.78,11.64,8.05,7.59,3.2,4.79,3.53,4.24,1.82,2.1,1.6,1.71,0.99,1.34,-98.48,90.16,87.35,-62.53,10.11,13.02,6.48,4.75,8.96,6.07,5.41,0.58,3.36];
const E0_BEARING = 319.63;
const MEMBERS = [796, 797, 798, 799, 800, 801, 802, 803, 804, 805].map((k) => `w1053143${k}`);
const BASE_M = 5.03; // the place's terrain along the outline: median of 48 samples within 6 m outside, 4.74 to 5.49
const GROUND_LIDAR_M = 4.8; // the lidar profile's heights are above this

// --- In the frame (origin e0.start, u along e0) ---------------------------------------------
const CENTRE = [5.156, 26.847]; // the outline's centroid
const SIDE_DEG = 5.79; // the tower's sides (bearing 313.84: the crown parts' paired roof directions) against u
const BUMP = [[-19.433, 11.448], [-21.983, 11.191], [-21.218, 3.815], [-16.149, 4.104], [-18.186, 7.962]]; // map part w1053143802

// --- The lidar profile: [band middle above 4.8 m, half-width a, half-diagonal d] -----------
// Bands 40-140 m are one shaft (means 26.87, 31.58: every band within 0.05 / 0.2 m of them).
const SHAFT = [26.87, 31.58];
const SHAFT_TO = 141.5;
const TAPER = [[145, 26.75, 31.40], [155, 26.70, 31.32], [165, 26.55, 31.10], [175, 26.43, 30.95], [185, 26.25, 30.77],
  [195, 26.05, 30.55], [205, 25.73, 30.15], [215, 25.45, 29.75], [225, 25.15, 29.45], [235, 24.75, 28.97], [245, 24.27, 28.38],
  [255, 23.62, 27.50], [265, 22.97, 26.67], [275, 22.08, 25.67], [285, 20.97, 24.32], [295, 19.90, 22.80], [305, 18.60, 21.15],
  [315, 16.93, 19.02], [321, 15.20, 16.40], [327, 14.60, 15.70]];
const r3 = (x) => Math.round(x * 1000) / 1000;
function section(z) { // z above the base
  const h = z + BASE_M - GROUND_LIDAR_M;
  // The shaft holds to 141.5 m above 4.8 m, just over tier 1's top (140.8 + 0.23), so the taper's first
  // ring lies a clear 18 mm inside the shaft's (the stable rule: no two outlines a hair apart).
  if (h <= SHAFT_TO) return SHAFT;
  const pts = [[SHAFT_TO, ...SHAFT], ...TAPER];
  for (let k = 1; k < pts.length; k++) if (h <= pts[k][0]) { const [z0, a0, d0] = pts[k - 1], [z1, a1, d1] = pts[k]; const t = (h - z0) / (z1 - z0); return [a0 + t * (a1 - a0), d0 + t * (d1 - d0)]; }
  return TAPER.at(-1).slice(1);
}

// --- Heights (above the base) ----------------------------------------------------------------
const LOBBY_TOP = 12; // guess: a tall glazed ground storey; no photo of the base yet
const STOREY = 4.6; // inferred: 60 storeys between the lobby and 288 m, where the lidar's returns cluster inside the crown
// The facade's floor lines run on past 288 at the same storey (Earth close oblique: the grid's rows keep
// their height to the top band): 67 lines, the last at 320.2, then glass up to the roof deck.
const FLOOR_LINES = 67;
// inferred: the white band's height at each floor line. The photos show the band (BUILDINGS.md, Evidence
// marks: an unseen dimension of a thing seen is inferred, not guessed); its height read as about a fifth
// of the storey in the Street View zoom and the Earth close oblique, not measured.
const BAND = 1.0;
// The lobby's top is the one guess in the facade: no photo shows the base. Its numbers are marked guess by
// path (ev_by), so the triangles they touch count as invented.
const GUESS_LOBBY = "guess: the lobby's top at 12 m, a tall glazed ground storey; no photo of the base yet";
// The top, from two sources: the lidar (3DEP 2023, heights above the base) and the Earth close oblique
// (4/11/2024; scratch rim/profile.mjs, a storey 31 px there).
// - The roof deck, measured: within 10 m of the centre 23,754 returns lie at 323.25-323.5 m, the densest
//   quarter metre over the crown: the tiers' top cap.
// - Over it a closed white band, inferred: Earth shows a white band 5-8 px (0.75-1.2 m) under the strip;
//   the lidar's returns on the wall ring (13-16.5 m out) are dense up to 324.5 m. One band height, as the
//   floors' bands.
// - Then the open strip of fins, inferred: Earth shows slats 7-10 px (1.0-1.5 m) with the deck behind; the
//   lidar's wall-ring returns are sparse at 324.75-325.5 m. Here 1.4 m.
// - Then the rim: one continuous ring BAND high, its top RIM_TOP (the wall ring's returns' 99th percentile,
//   326.8; their dense flat top is at about 326.1, 325.75-326.25 m, which the ring's middle covers).
const DECK = 323.4; // measured: see above
const TOP_BAND = r3(DECK + BAND); // 324.4: inferred, see above
const RIM_TOP = 326.8; // measured: the wall ring's returns' 99th percentile above the base (map 326)
const RIM_FROM = r3(RIM_TOP - BAND); // 325.8: inferred, see above; open from TOP_BAND to here, 1.4 m
// Ten tiers, finer toward the top where the taper is steepest, so the far form (one prism a tier) steps
// by under a metre and reads as the curve from afar (game shot embarcadero-far: five tiers showed as steps).
// Above 288 the taper is steepest: a tier each storey up to the roof.
const TIERS = [...[0, 28, 33, 38, 42, 46, 49, 52, 55, 58, 60, 61, 62, 63, 64, 65, 66, 67].map((k) => (k === 0 ? 0 : r3(LOBBY_TOP + k * STOREY))), DECK]; // tier tops at floor lines, the last the deck

const N = 48; // points round each section
const ang = (SIDE_DEG * Math.PI) / 180;
const [cu, su] = [Math.cos(ang), Math.sin(ang)];
function ring([a, d], z) {
  const p = 1 / (0.5 - Math.log2(d / a));
  const out = [];
  for (let i = 0; i < N; i++) {
    const t = (2 * Math.PI * (i + 0.5)) / N;
    const c = Math.cos(t), s = Math.sin(t);
    const x = a * Math.sign(c) * Math.abs(c) ** (2 / p), y = a * Math.sign(s) * Math.abs(s) ** (2 / p);
    out.push([r3(CENTRE[0] + x * cu - y * su), r3(CENTRE[1] + x * su + y * cu), r3(z)]);
  }
  return out;
}

// A closed tier: rings at the given heights (bottom first); returns vertices, triangles and the
// triangle ranges per kind ("band", "lobby") so they can be coloured.
function tier(zs, kindOf, topKind = "cap") {
  const V = [], T = [], kinds = [];
  const rings = zs.map((z) => { const at = V.length; V.push(...ring(section(z), z)); return at; });
  const cB = V.length; V.push([r3(CENTRE[0]), r3(CENTRE[1]), r3(zs[0])]);
  for (let i = 0; i < N; i++) { T.push([cB, rings[0] + ((i + 1) % N), rings[0] + i]); kinds.push("cap"); }
  for (let k = 0; k + 1 < zs.length; k++) {
    const L = rings[k], U = rings[k + 1], kind = kindOf(zs[k], zs[k + 1]);
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; T.push([L + i, L + j, U + j], [L + i, U + j, U + i]); kinds.push(kind, kind); }
  }
  const O = rings.at(-1), zt = zs.at(-1);
  const cT = V.length; V.push([r3(CENTRE[0]), r3(CENTRE[1]), r3(zt)]);
  for (let i = 0; i < N; i++) { T.push([cT, O + i, O + ((i + 1) % N)]); kinds.push(topKind); }
  return { V, T, kinds };
}
function ranges(kinds, want) {
  const out = [];
  kinds.forEach((k, i) => { if (k !== want) return; const last = out.at(-1); if (last && last[0] + last[1] === i) last[1] += 1; else out.push([i, 1]); });
  return out;
}

// Heights of the rings in [z0, z1]: floor lines and the band tops between them.
function storeyRings(z0, z1) {
  const zs = new Set([z0, z1]);
  if (z0 < LOBBY_TOP && z1 >= LOBBY_TOP) zs.add(LOBBY_TOP);
  for (let k = 0; k <= FLOOR_LINES; k++) { const f = r3(LOBBY_TOP + k * STOREY); for (const z of [f, r3(f + BAND)]) if (z > z0 && z < z1) zs.add(z); }
  return [...zs].sort((a, b) => a - b);
}
const kindOf = (z0, z1) => (z1 <= LOBBY_TOP ? "lobby" : r3(z1 - z0) === BAND && Math.abs(((z0 - LOBBY_TOP) / STOREY) - Math.round((z0 - LOBBY_TOP) / STOREY)) < 1e-6 ? "band" : "glass");

// Look. Photos: Street View 1st St at Mission (Google, Sep 2026), Salesforce Park (Sep 2022), Google Earth
// 3D (imagery 4/11/2024, a far view from the north-east and a close oblique of the crown). The facade is a
// dense white grid (a band each floor, vertical fins about 1.5-2 m apart) over blue-grey glass; its mean
// pixel is about (95-113, 117-126, 143-144), the crown lighter (132,148,166) (measured, scratch sample.mjs).
// The fins are drawn as geometry (below), N evenly along the wall, 3.8-3.9 m apart up the shaft and 2.0 m at
// the rim (measured): about half
// the photos' density, as the triangle limit allows. The glass is near-dielectric: metallic 0.45 and 0.8 made the game mirror its sky
// and read saturated blue (game facade mean 143,178,215 against the photos' about 105,122,143). Neutral
// albedo, so it reads the same under any light (owner's material brief).
// Each surface a palette swatch (docs/BUILDINGS.md in the harness, Colours:
// a building file names a swatch, never a colour, roughness or metallic): the
// one of its material nearest in sRGB to the flat colour this file drew
// before (kept here as the evidence: glass #62666a roughness 0.35 metallic
// 0.1; bands #ecece8 and fins #dcdcd8 roughness 0.55 metallic 0.05, white
// metal; lobby glass #4f565c roughness 0.2 metallic 0.2; roof #8b8b88 0.9).
const GLASS = { swatch: "glass.5" };
const BANDC = { swatch: "metal_sheet.0" };
const LOBBY = { swatch: "glass.0" };
const FINC = { swatch: "metal_sheet.0" }; // the fins
const ROOF = { swatch: "roof.0" };

const EV_TIER = "inferred: sections fitted to the 3DEP 2023-04-20 lidar's wall returns per 10 m band (half-width and half-diagonal, about +-0.3 m), turned to the sides the map's crown parts give; the storey lines (z of the inner rings) spread from the map's 61 levels up to the crown floor in the lidar (288) and on at the same storey to the roof, as the Earth close oblique shows the grid's rows to the top; each band's top 1.0 m over its floor line, the unseen height of a band the photos show";
// The z of each ring at the lobby's top, marked guess.
function guessRings(V) {
  const by = {};
  V.forEach(([, , z], i) => { if (z === LOBBY_TOP) by[`vertices.${i}.2`] = GUESS_LOBBY; });
  return by;
}
const volumes = [];
for (let k = 0; k + 1 < TIERS.length; k++) {
  const top = k + 2 === TIERS.length;
  const { V, T, kinds } = tier(storeyRings(TIERS[k], TIERS[k + 1]), kindOf, top ? "roof" : "cap");
  const parts = [["bands", BANDC, "band"], ["lobby", LOBBY, "lobby"], ["roof", ROOF, "roof"]].map(([id, look, kind]) => ({ id, ...look, ranges: ranges(kinds, kind) })).filter((p) => p.ranges.length);
  volumes.push({ id: `tier-${k + 1}`, kind: "solid", ...GLASS, far: "plan", made_by: MADE_BY, parts, ev: EV_TIER, ev_by: guessRings(V), vertices: V, triangles: T });
}
const FIN_OUT = 0.15, FIN_IN = 0.45, FIN_W = 0.5; // inferred: fins read about half a metre wide in the close oblique
// The fins end inside the rim ring, so their tops are buried in it (a fin top in the ring's top plane would
// flicker). The rim's top, RIM_TOP 326.8, is the returns' 99th percentile; their dense surface is at about 326.1.
const FIN_TOP = r3(RIM_TOP - BAND / 2); // 326.3
// The fins: one solid of N shells, each a box FIN_W wide standing FIN_OUT proud of the wall and FIN_IN deep,
// from the lobby's top to the rim in one piece; above the top band they are the open strip, their tops inside the rim. Spaced evenly along the wall, not at the ring's points (those are even by angle and bunch
// at the corners): fin f sits at the same fraction (f / N) of the ring's length at every level, counted from
// a face's middle, so each face has 12 and they run up the taper together. Measured (centre to centre,
// scratch finwall.mjs): 3.81-3.89 m apart at the lobby's top, 2.94-3.01 at 284.8 m, 2.05-2.08 at 320.8,
// against the photos' 1.5-2 m. Each
// fin's facing is the chord across its own width. A ring at the shaft's end and at every lidar taper knot.
const zOf = (h) => r3(h - BASE_M + GROUND_LIDAR_M); // a lidar height (above 4.8 m) to the file's
const finZs = [LOBBY_TOP, zOf(SHAFT_TO), ...TAPER.map(([h]) => zOf(h)).filter((z) => z < FIN_TOP - 0.5), FIN_TOP];
// The point at fraction q of a closed ring's length, counted from the middle of its edge N-1 -> 0 (a face's middle).
function along(R, q) {
  const n = R.length, len = R.map((p, i) => Math.hypot(R[(i + 1) % n][0] - p[0], R[(i + 1) % n][1] - p[1]));
  const total = len.reduce((x, y) => x + y, 0);
  let s = ((((total - len[n - 1] / 2) + q * total) % total) + total) % total, i = 0; // from vertex 0
  while (s > len[i]) { s -= len[i]; i += 1; }
  const p = R[i], r = R[(i + 1) % n], t = s / len[i];
  return [p[0] + t * (r[0] - p[0]), p[1] + t * (r[1] - p[1])];
}
const EV_FINS = "inferred: vertical fins seen in Street View (Sep 2022, Sep 2026) and the Earth close oblique (4/11/2024), about 1.5-2 m apart there (here N evenly along the wall, 3.8-3.9 m apart up the shaft, 2.0 at the rim), on the sections fitted to the lidar; their size read from the close oblique, the rim from the lidar";
const finFrame = (z, f) => { // the fin's centre on the wall, its tangent and outward normal at height z
  const R = ring(section(z), z), total = R.reduce((x, p, i) => x + Math.hypot(R[(i + 1) % N][0] - p[0], R[(i + 1) % N][1] - p[1]), 0);
  const q = f / N, dq = FIN_W / 2 / total, P = along(R, q), A = along(R, q - dq), B = along(R, q + dq);
  const tx = B[0] - A[0], ty = B[1] - A[1], tl = Math.hypot(tx, ty), t = [tx / tl, ty / tl];
  return { P, t, n: [t[1], -t[0]] }; // outward on a counter-clockwise ring
};
{
  const V = [], T = [];
  for (let f = 0; f < N; f += 1) {
    const levels = finZs.map((z) => {
      const { P, t, n } = finFrame(z, f);
      const at = (o, w) => [r3(P[0] + n[0] * o + t[0] * w), r3(P[1] + n[1] * o + t[1] * w), r3(z)];
      const k = V.length; V.push(at(FIN_OUT, -FIN_W / 2), at(FIN_OUT, FIN_W / 2), at(-FIN_IN, FIN_W / 2), at(-FIN_IN, -FIN_W / 2));
      return k; // corners counter-clockwise from above: out-left, out-right, in-right, in-left
    });
    const L0 = levels[0], Lt = levels.at(-1);
    T.push([L0, L0 + 2, L0 + 1], [L0, L0 + 3, L0 + 2]); // bottom, facing down
    T.push([Lt, Lt + 1, Lt + 2], [Lt, Lt + 2, Lt + 3]); // top, facing up
    for (let k = 0; k + 1 < levels.length; k++) for (let e = 0; e < 4; e++) { const a = levels[k] + e, b = levels[k] + ((e + 1) % 4), c = levels[k + 1] + ((e + 1) % 4), d = levels[k + 1] + e; T.push([a, b, c], [a, c, d]); }
  }
  const evBy = {}; for (let f = 0; f < N; f++) for (let c = 0; c < 4; c++) evBy[`vertices.${f * finZs.length * 4 + c}.2`] = GUESS_LOBBY;
  console.log(`fins: ${finZs.length} levels, ${T.length} triangles, ${T.length / N} a fin`);
  volumes.push({ id: "fins", kind: "solid", ...FINC, far: "none", made_by: MADE_BY, ev: EV_FINS, ev_by: evBy, vertices: V, triangles: T });
}
// The top band and the rim: closed ring shells from the wall (out FIN_OUT + 0.1 for the rim, over the fins'
// faces: at + 0.05 a fin's corner stood 17 mm out of it, scratch finwall.mjs; 0 for the band, so the fins stand proud of it as of the floors' bands) to RING_IN in, past the
// fins' inner faces, so the fins run through them. Far none: afar the top is the deck's tier.
const RING_IN = 0.5; // inferred: past FIN_IN, unseen
function ringShell(z0, z1, out) {
  const V = [], T = [];
  const at = (z, o) => { const [a, d] = section(z); return ring([a + o, d + o], z); };
  const o0 = V.length; V.push(...at(z0, out)); const o1 = V.length; V.push(...at(z1, out));
  const i0 = V.length; V.push(...at(z0, -RING_IN)); const i1 = V.length; V.push(...at(z1, -RING_IN));
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    T.push([o0 + i, o0 + j, o1 + j], [o0 + i, o1 + j, o1 + i]); // outer, facing out
    T.push([i0 + i, i1 + j, i0 + j], [i0 + i, i1 + i, i1 + j]); // inner, facing in
    T.push([o1 + i, o1 + j, i1 + j], [o1 + i, i1 + j, i1 + i]); // top, facing up
    T.push([o0 + i, i0 + j, o0 + j], [o0 + i, i0 + i, i0 + j]); // bottom, facing down
  }
  return { vertices: V, triangles: T };
}
const EV_TOP = "inferred: the top band and the rim from the Earth close oblique (4/11/2024: a white band under the open strip, a white top edge over it) and the lidar's returns on the wall ring (dense to 324.5, sparse 324.75-325.5, dense again 325.75-326.25 m); the rim's top measured (99th percentile, 326.8); their depth in unseen";
volumes.push({ id: "top-band", kind: "solid", ...BANDC, far: "none", made_by: MADE_BY, ev: EV_TOP, ...ringShell(DECK, TOP_BAND, 0) });
volumes.push({ id: "rim", kind: "solid", ...BANDC, far: "none", made_by: MADE_BY, ev: EV_TOP, ...ringShell(RIM_FROM, RIM_TOP, FIN_OUT + 0.1) });
// The east wing outside the tower only: the map part's points outside the shaft's ring, then the
// ring's own points back along the tower (so the two share those points exactly and no bottom
// overlaps). Each end joins the ring point that leaves the segment wholly outside the ring.
function wingPlan() {
  const R = ring(SHAFT, 0).map(([u, v]) => [u, v]);
  const inside = ([x, y]) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, yi] = R[i], [xj, yj] = R[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const n = BUMP.length;
  const out = BUMP.map((p) => !inside(p));
  const first = out.findIndex((o, i) => o && !out[(i - 1 + n) % n]);
  const chain = []; for (let i = first; out[i % n]; i++) chain.push(BUMP[i % n]);
  const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  const clear = (p, k) => R.every((_, i) => { const j = (i + 1) % R.length; return i === k || j === k || !cross(p, R[k], R[i], R[j]); }) && !inside([(p[0] + R[k][0]) / 2, (p[1] + R[k][1]) / 2]);
  const near = (p) => R.map((q, k) => [Math.hypot(q[0] - p[0], q[1] - p[1]), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k).find((k) => clear(p, k));
  const kEnd = near(chain.at(-1)), kStart = near(chain[0]);
  const back = []; for (let k = kEnd; ; k = (k - 1 + R.length) % R.length) { back.push(R[k]); if (k === kStart) break; }
  return [...chain, ...back];
}
volumes.push({ id: "east-wing", kind: "prism", plan: { polygon: wingPlan() }, z: [0, 26.4], ...LOBBY,
  ev: "measured: the map's part w1053143802 (5 levels) outside the shaft and its roof in the lidar at 26.6 above 4.8 m", ev_by: { plan: "inferred: the map part's points outside the shaft, closed along the shaft's ring" } });

const file = {
  format: "worldkit/building", version: 1,
  key: { map_id: "w431972186", snapshot: "2026-11-17" },
  written: { model: "claude-opus-5-5", date: "2026-12-07", description: "none yet: written from the map, the 3DEP 2023 lidar and Street View (Jun 2023, Sep 2022, Sep 2026; make.mjs's header)" },
  fit: { outline: { lengths_m: LENGTHS, turns_deg: TURNS, e0_bearing_deg: E0_BEARING, ev: "measured: the map's outline (norcal-261117) through the place's projection" },
    members: MEMBERS, stands_on: "ground",
    base: { elevation_m: BASE_M, ev: "measured: the place's terrain along the outline (median of 48 samples, 4.74 to 5.49)" } },
  frame: { origin: "e0.start", u_along: ["e0"] },
  volumes,
};
// No surface left to the harness's default (massing.default): every prism and
// solid names a swatch (a solid's parts are on top of its own).
const unnamed = volumes.filter((v) => !v.swatch).map((v) => v.id);
if (unnamed.length) throw new Error(`no swatch for ${unnamed.join(", ")}: every surface of this building is chosen here`);
writeFileSync(join(here, "building.json"), JSON.stringify(file) + "\n");
const tris = volumes.reduce((s, v) => s + (v.triangles?.length ?? 0), 0);
console.log(`building.json: ${volumes.length} volumes, ${tris} triangles in solids; ${MADE_BY}`);

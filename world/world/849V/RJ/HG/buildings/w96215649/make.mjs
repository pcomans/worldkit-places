// 1212 Mariner Drive (w96215649): a unique hero, written from DESCRIPTION.md
// and the dated photos it names (p1 front, Mar 2025; p2 east corner,
// Sep 2025; p3 west corner, Mar 2025). The first housing building modelled to
// a unique hero's bar (harness docs/FAMILIES.md, The port, step 2): what
// differs between buildings of this kind is kept in CONFIG, so the housing
// family can be lifted from this script.
//
// From the harness checkout: node <this file> > <this folder>/building.json
// It refuses, naming what, a file the harness's reader or fit check refuses.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const lib = (n) => import(resolve(`pipeline/lib/${n}.mjs`));
const { readBuildingFile, fitCheck, buildingFrame } = await lib("building-file");
const { buildingFileSolids } = await lib("building-draw");
const { fitRecord } = await lib("look-facade");

// What the map holds now (the build's plan frame, the place's origin), and the
// base the build measured (todo.json, the lowest survey ground along the
// outline).
const BASE_M = 2.615; // the build's groundProfile (todo.json looks, base_m), places 87a0ae2
const NOW = {
  map_id: "w96215649", snapshot: "unknown", stands_on: "ground", members: [],
  outline: [[-219.217, 582.991], [-216.32, 572.514], [-202.48, 576.299], [-202.814, 577.531], [-188.78, 581.371], [-188.481, 580.283], [-173.954, 584.257], [-176.868, 594.812], [-180.011, 593.958], [-186.773, 592.104], [-190.7, 591.027], [-191.149, 592.637], [-194.098, 591.827], [-201.555, 589.784], [-205.755, 588.641], [-205.253, 586.821], [-208.158, 586.022], [-215.255, 584.079]],
  base: { elevation_m: BASE_M, ev: "measured: the lowest survey ground along the outline (the build's groundProfile)" },
};

// The housing row, as seen. Heights above the base; offsets along a wall from
// its block's centre (+ toward the wall's end on the right, seen from outside).
const CONFIG = {
  swatch: {
    siding: "wood_siding.14", trim: "painted_smooth.0", roof: "roof_shingle.2", soffit: "painted_smooth.0",
    glass: "glass.0", blind: "painted_smooth.1", door: "painted_smooth.15", screen: "wood_siding.9",
    bin: "wood_siding.8", stoop: "exposed_concrete.0", vent: "metal_sheet.17", lamp: "metal_sheet.3",
  },
  wall_top_m: 5.54, // the soffit at the wall (p1: 5.5 to 5.6 m by the door's 2.03 m)
  // The upper storey overhangs the ground floor's front (p1, p2: a shadowed soffit over the doors, the
  // downspouts jogging back): the map's outline is the upper storey's. The rear: no photo, kept flush.
  overhang: { setback_m: 0.45, underside_m: 2.42 },
  roof: { slope: 0.085, overhang_m: 0.36, rake_m: 0.3, thickness_m: 0.15, gutter_m: 0.11 },
  // Each block's front and rear: openings mirrored about the block's centre.
  front: {
    upper: [{ at: 1.75, w: 1.75, sill: 4.0, head: 5.2 }, { at: 5.9, w: 1.75, sill: 4.0, head: 5.2 }],
    lower: [
      { kind: "window", at: 1.05, w: 0.9, sill: 1.24, head: 2.14 },
      { kind: "entry", at: 3.07, w: 0.92, side: 0.4, sill: 0.13, head: 2.14 }, // the door, its sidelight toward the centre
      { kind: "window", at: 5.8, w: 1.75, sill: 0.9, head: 2.14 },
    ],
    screen: { at: 0, w: 1.15, h: 1.9, out: 0.75 },
    bins: [{ at: 1.8, w: 1.35, h: 1.1, d: 0.75, out: 0.15 }, { at: -1.8, w: 1.35, h: 1.1, d: 0.75, out: 0.15 }],
  },
  rear: { // no photo of the rear: by rule, marked guess
    upper: [{ at: 1.75, w: 1.5, sill: 3.95, head: 5.15 }, { at: 5.9, w: 1.5, sill: 3.95, head: 5.15 }],
    lower: [
      { kind: "slider", at: 4.6, w: 1.8, sill: 0.13, head: 2.14 },
      { kind: "window", at: 1.6, w: 0.9, sill: 1.24, head: 2.14 },
    ],
  },
  // The two ends: positions from the end wall's front corner (p2, p3).
  east_end: [
    { kind: "window", from_front: 2.2, w: 1.0, sill: 4.0, head: 5.2 },
    { kind: "window", from_front: 2.2, w: 1.0, sill: 0.95, head: 2.14 },
    { kind: "window", from_front: 6.1, w: 0.65, sill: 4.55, head: 5.15 },
  ],
  blinds: [0, 0.35, 1, 0.15, 0.6, 0, 0.9, 0.25], // share of a pane under a drawn blind, in turn (p1: blinds and curtains, varied)
};
const EV = {
  seen: "seen: p1 (front, Mar 2025), read off by the 2.03 m door, within 0.3 m",
  end: "seen: p2 (east corner, Sep 2025); positions inferred within 0.4 m",
  rear: "guess: the rear is in no photo: the front's upper windows, a slider and a window a unit, by rule",
  roof: "measured: the survey (flown 2023-04-20) reads the roof at 5.64 m at its eaves and 6.1 m at its ridge over the base (slope 0.085); seen: a gable at the east end in p2",
  outline: "measured: the map's outline, every corner",
};
const S = CONFIG.swatch;

// ---- The file and its frame -------------------------------------------------
const rec = fitRecord(NOW.outline);
const raw = {
  format: "worldkit/building", version: 1,
  key: { map_id: NOW.map_id, snapshot: "2026-12-15" },
  written: { model: "claude-opus-5-5", date: "2026-12-18", description: "1212 Mariner Drive. DESCRIPTION.md revision 1." },
  fit: { outline: { ...rec.outline, ev: EV.outline }, members: NOW.members, stands_on: NOW.stands_on, base: NOW.base },
  frame: { origin: "e1.start", u_along: ["e1", "e3", "e5"] },
  volumes: [],
};
const fitOf = (r) => fitCheck(readBuildingFile(r, "make.mjs"), NOW);
const frame = buildingFrame(readBuildingFile({ ...raw, volumes: [{ id: "probe", kind: "prism", plan: { footprint: { u: [null, null], v: [null, null] } }, z: [0, 1], ev: "guess: probe" }] }, "make.mjs"), fitOf({ ...raw, volumes: [{ id: "probe", kind: "prism", plan: { footprint: { u: [null, null], v: [null, null] } }, z: [0, 1], ev: "guess: probe" }] }));
const F = frame.footprint.map(([u, v]) => [+u.toFixed(4), +v.toFixed(4)]);

// The three blocks, from the footprint: rear runs along +u at the lowest v of
// each step, fronts along -u. [u0, u1] each wall's own extent.
const edge = (i) => [F[i], F[(i + 1) % F.length]];
const BLOCKS = [
  { id: "west", rear: edge(1), front: [F[15], F[0]] },
  { id: "middle", rear: edge(3), front: [F[11], F[14]] },
  { id: "east", rear: edge(5), front: [F[7], F[10]] },
].map((b) => {
  const rv = b.rear[0][1], fv = b.front[0][1];
  const u0 = Math.min(b.rear[0][0], b.front[1][0]), u1 = Math.max(b.rear[1][0], b.front[0][0]);
  return { ...b, rv, fv, u0, u1, vm: (rv + fv) / 2 };
});

// ---- Meshes -------------------------------------------------------------------
// A solid is built shell by shell; each shell is closed and turned to face
// out by its own volume. Shells in one solid never share a point (they may
// cross); every layer of a facade has its own distance from the wall.
const hash = createHash("sha256").update(readFileSync(new URL(import.meta.url))).digest("hex");
const normal = ([a, b, c]) => { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n); return n.map((x) => x / l); };
function solid(id, far, ev, own) {
  const vertices = [], index = new Map();
  let bySwatch = new Map();
  const ix = (p) => { const q = p.map((x) => +x.toFixed(4)); const k = q.join(); if (!index.has(k)) { index.set(k, vertices.length); vertices.push(q); } return index.get(k); };
  function shell(swatch, tris) { // tris: [[p,p,p], ...] in the frame; flipped if inside out
    let vol = 0;
    for (const [a, b, c] of tris) vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    if (!(Math.abs(vol) > 1e-9)) throw new Error(`${id}: a shell with no volume`);
    for (let t of tris) { // a swatch may be chosen triangle by triangle, by its outward normal
      if (!(vol > 0)) t = [t[0], t[2], t[1]];
      const sw = typeof swatch === "function" ? swatch(normal(t)) : swatch;
      const list = bySwatch.get(sw) ?? []; bySwatch.set(sw, list);
      list.push(t.map(ix));
    }
  }
  function store() {
    const triangles = [], parts = [];
    const main = own ?? [...bySwatch.keys()][0];
    if (bySwatch.has(main)) { const l = bySwatch.get(main); bySwatch.delete(main); bySwatch = new Map([[main, l], ...bySwatch]); }
    for (const [swatch, list] of bySwatch) {
      if (swatch !== main) parts.push({ id: `p${parts.length}`, swatch, ranges: [[triangles.length, list.length]] });
      triangles.push(...list);
    }
    raw.volumes.push({ id, kind: "solid", swatch: main, ...(parts.length ? { parts } : {}), far, made_by: `make.mjs sha256:${hash}`, ev, vertices, triangles });
  }
  return { shell, store };
}

// A box in a wall's own axes: s along the wall, d out of it, z up.
function wallAxes(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const n = [t[1], -t[0]]; // outward: the footprint runs counter-clockwise
  const at = (s, d, z) => [a[0] + t[0] * s + n[0] * d, a[1] + t[1] * s + n[1] * d, z];
  return { L, t, n, at };
}
function boxTris(P) { // P(i,j,k) the corner at s=i, d=j, z=k
  const c = [0, 1, 2, 3, 4, 5, 6, 7].map((m) => P(m & 1, (m >> 1) & 1, (m >> 2) & 1));
  return [[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 5], [0, 5, 4], [2, 6, 7], [2, 7, 3], [0, 4, 6], [0, 6, 2], [1, 3, 7], [1, 7, 5]].map((f) => f.map((k) => c[k]));
}
const box = (W, s0, s1, d0, d1, z0, z1) => boxTris((i, j, k) => W.at(i ? s1 : s0, j ? d1 : d0, k ? z1 : z0));
// A rectangular ring (a casing, a sash): the outer [s0,s1]x[z0,z1] less the
// inner inset by w, d0..d1 out of the wall.
function ringTris(W, s0, s1, z0, z1, w, d0, d1) {
  const o = [[s0, z0], [s1, z0], [s1, z1], [s0, z1]], i = [[s0 + w, z0 + w], [s1 - w, z0 + w], [s1 - w, z1 - w], [s0 + w, z1 - w]];
  const P = ([s, z], d) => W.at(s, d, z), tris = [];
  for (let k = 0; k < 4; k++) {
    const m = (k + 1) % 4;
    tris.push([P(o[k], d1), P(o[m], d1), P(i[m], d1)], [P(o[k], d1), P(i[m], d1), P(i[k], d1)]); // front
    tris.push([P(o[k], d0), P(i[m], d0), P(o[m], d0)], [P(o[k], d0), P(i[k], d0), P(i[m], d0)]); // back
    tris.push([P(o[k], d0), P(o[m], d0), P(o[m], d1)], [P(o[k], d0), P(o[m], d1), P(o[k], d1)]); // outer side
    tris.push([P(i[k], d0), P(i[m], d1), P(i[m], d0)], [P(i[k], d0), P(i[k], d1), P(i[m], d1)]); // inner side
  }
  return tris;
}
// A prism along u of a convex polygon in (v, z), from u0 to u1.
// caps: the polygon's triangles as index triples, when it is not convex.
function prismU(poly, u0, u1, caps = null) {
  const tris = [], n = poly.length, P = (u, [v, z]) => [u, v, z];
  const fan = caps ?? Array.from({ length: n - 2 }, (_, k) => [0, k + 1, k + 2]);
  for (const [i, j, k] of fan) { tris.push([P(u0, poly[i]), P(u0, poly[k]), P(u0, poly[j])]); tris.push([P(u1, poly[i]), P(u1, poly[j]), P(u1, poly[k])]); }
  for (let k = 0; k < n; k++) { const m = (k + 1) % n; tris.push([P(u0, poly[k]), P(u0, poly[m]), P(u1, poly[m])], [P(u0, poly[k]), P(u1, poly[m]), P(u1, poly[k])]); }
  return tris;
}

// ---- Openings -----------------------------------------------------------------
let blindTurn = 0;
// A window (or a glazed door) at s0..s1 along the wall, z0..z1: a white casing
// 0.03 proud, the glass just proud of the siding, a slider's two sashes and
// meeting rail, a drawn blind on part of it.
function windowAt(M, W, s0, s1, z0, z1, { sashes = 2, sill = true } = {}) {
  M.shell(S.trim, ringTris(W, s0 - 0.09, s1 + 0.09, z0 - 0.09, z1 + 0.09, 0.1, -0.02, 0.03));
  if (sill) M.shell(S.trim, box(W, s0 - 0.14, s1 + 0.14, -0.015, 0.055, z0 - 0.145, z0 - 0.085));
  M.shell(S.glass, box(W, s0 + 0.005, s1 - 0.005, -0.03, 0.002, z0 + 0.005, z1 - 0.005));
  const drop = CONFIG.blinds[blindTurn++ % CONFIG.blinds.length];
  if (drop > 0) M.shell(S.blind, box(W, s0 + 0.035, s1 - 0.035, -0.012, 0.007, z1 - 0.03 - (z1 - z0 - 0.06) * drop, z1 - 0.03));
  if (sashes === 2) {
    const m = (s0 + s1) / 2;
    M.shell(S.trim, ringTris(W, s0 + 0.012, m + 0.022, z0 + 0.012, z1 - 0.012, 0.045, -0.025, 0.014));
    M.shell(S.trim, ringTris(W, m - 0.026, s1 - 0.012, z0 + 0.017, z1 - 0.017, 0.045, -0.024, 0.017));
  } else M.shell(S.trim, ringTris(W, s0 + 0.012, s1 - 0.012, z0 + 0.012, z1 - 0.012, 0.05, -0.025, 0.014));
}
// An entry: a door and its glazed sidelight in one white casing, a post
// between them; the sidelight on the side `toward` (-1 or +1).
function entryAt(M, W, s, o, toward) {
  const half = (o.w + o.side + 0.1) / 2, mid = s + toward * ((o.side + 0.1) / 2);
  const [a, b] = [mid - half, mid + half];
  const door = toward > 0 ? [a, a + o.w] : [b - o.w, b];
  const lite = toward > 0 ? [b - o.side, b] : [a, a + o.side];
  const post = toward > 0 ? [door[1], lite[0]] : [lite[1], door[0]];
  const [z0, z1] = [o.sill, o.head];
  M.shell(S.trim, ringTris(W, a - 0.09, b + 0.09, z0 - 0.012, z1 + 0.09, 0.1, -0.02, 0.03));
  M.shell(S.trim, box(W, post[0] - 0.003, post[1] + 0.003, -0.019, 0.024, z0 + 0.001, z1 + 0.003));
  M.shell(S.door, box(W, door[0] + 0.004, door[1] - 0.004, -0.03, 0.006, z0, z1 - 0.004));
  const knob = toward > 0 ? door[1] - 0.11 : door[0] + 0.05;
  M.shell(S.lamp, box(W, knob, knob + 0.06, -0.01, 0.07, z0 + 0.95, z0 + 1.02));
  M.shell(S.glass, box(W, lite[0] + 0.004, lite[1] - 0.004, -0.03, 0.002, z0 + 0.15, z1 - 0.006));
  M.shell(S.stoop, box(W, a - 0.25, b + 0.25, -0.05, 1.05, 0.003, z0 - 0.003));
}

// One wall's openings, mirrored about the block's centre: the wall from a to b
// (counter-clockwise), its own centre.
// set: how far the ground floor stands back from the wall a-b (the overhang).
function facade(M, a, b, side, set = 0) {
  const Wu = wallAxes(a, b), c = Wu.L / 2;
  const W = { ...Wu, at: (s, d, z) => Wu.at(s, d - set, z) }; // the ground floor's own wall
  const both = (x) => [c - x, c + x];
  for (const o of side.upper) for (const s of both(o.at)) windowAt(M, Wu, s - o.w / 2, s + o.w / 2, o.sill, o.head);
  if (set > 0) M.shell(S.soffit, box(Wu, 0.02, Wu.L - 0.02, -set - 0.01, 0.012, OV.underside_m - 0.03, OV.underside_m - 0.002)); // the overhang's soffit
  for (const o of side.lower) for (const s of both(o.at)) {
    const [s0, s1] = [s - o.w / 2, s + o.w / 2];
    if (o.kind === "entry") entryAt(M, W, s, o, s < c ? 1 : -1);
    else if (o.kind === "slider") windowAt(M, W, s0, s1, o.sill, o.head, { sill: false });
    else windowAt(M, W, s0, s1, o.sill, o.head);
  }
  if (side.screen) { // a slatted privacy screen standing out from the wall
    const q = side.screen, s0 = c + q.at - q.w / 2, d = q.out;
    M.shell(S.screen, box(W, s0 - 0.045, s0 + 0.045, d - 0.045, d + 0.045, 0.005, q.h + 0.04));
    M.shell(S.screen, box(W, s0 + q.w - 0.045, s0 + q.w + 0.045, d - 0.044, d + 0.046, 0.006, q.h + 0.05));
    const n = 7, gap = 0.035, sw = (q.w - 0.09 - gap * (n + 1)) / n;
    for (let k = 0; k < n; k++) { const x = s0 + 0.045 + gap * (k + 1) + sw * k; M.shell(S.screen, box(W, x, x + sw, d - 0.012, d + 0.012, 0.08 + 0.001 * k, q.h - 0.002 * k)); }
    M.shell(S.screen, box(W, s0 - 0.07, s0 + q.w + 0.07, d - 0.06, d + 0.06, q.h - 0.08, q.h + 0.01));
  }
  for (const q of side.bins ?? []) { // the bin boxes, one a unit
    const s0 = c + q.at - q.w / 2;
    M.shell(S.bin, box(W, s0, s0 + q.w, q.out, q.out + q.d, 0.004, q.h));
    M.shell(S.bin, box(W, s0 - 0.03, s0 + q.w + 0.03, q.out - 0.03, q.out + q.d + 0.03, q.h - 0.001, q.h + 0.05)); // its lid
  }
}

// ---- Volumes --------------------------------------------------------------------
const R = CONFIG.roof, ZW = CONFIG.wall_top_m, OV = CONFIG.overhang, ZF = OV.underside_m;
// The ground floor's outline: the footprint with every front edge (e7 to e17, e0's start) set back.
// (From the frame's own footprint, unrounded: where it meets the upper storey's, its corners are the same points.)
const FL = frame.footprint.map(([u, v], k) => (k === 0 || k >= 7 ? [u, v - OV.setback_m] : [u, v]));
// The roofs first: at the far levels the first part's face wins (their tops).
// Each block its own shallow gable, the ridge along u: a bent plate over
// siding gables, its eaves and outer rakes overhanging; white fascia, rake
// boards and soffit. Where two blocks meet, their roofs split halfway between
// the rear and the front party lines (the map's steps differ by up to 0.7 m),
// the middle block's roof lapping 2 cm past the split each way.
const T = R.thickness_m;
const under = (B, v) => ZW - 0.02 + (Math.min(v - B.rv, B.fv - v)) * R.slope; // the plate's underside over v
const splits = [(BLOCKS[0].u1 + BLOCKS[1].u0) / 2, (BLOCKS[1].u1 + BLOCKS[2].u0) / 2];
const roofSpan = { west: [BLOCKS[0].u0 - R.rake_m, splits[0]], middle: [splits[0] - 0.02, splits[1] + 0.02], east: [splits[1], BLOCKS[2].u1 + R.rake_m] };
const gableSpan = { west: [BLOCKS[0].u0, splits[0] + 0.01], middle: [splits[0] - 0.005, splits[1] + 0.005], east: [splits[1] - 0.01, BLOCKS[2].u1] };
const roofSwatch = (n) => (n[2] > 0.5 ? S.roof : S.soffit);
for (const [k, B] of BLOCKS.entries()) {
  const [ua, ub] = roofSpan[B.id];
  const v0 = B.rv - R.overhang_m, v1 = B.fv + R.overhang_m;
  const ze = under(B, v0), zr = under(B, B.vm);
  const plate = [[v0, ze], [B.vm, zr], [v1, ze], [v1, ze + T], [B.vm, zr + T], [v0, ze + T]];
  const M = solid(`roof-${B.id}`, "plan", EV.roof, S.roof);
  M.shell(roofSwatch, prismU(plate, ua, ub, [[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4]]));
  M.store();
  const [ga, gb] = gableSpan[B.id], zb = ZW - 0.01 - 0.002 * k;
  const G = solid(`gable-${B.id}`, "none", EV.roof);
  G.shell(S.siding, prismU([[B.rv, zb], [B.fv, zb], [B.fv, ZW + 0.001 * k], [B.vm, zr + 0.015], [B.rv, ZW + 0.001 * k]], ga, gb));
  G.store();
  // Fascia along both eaves, a gutter on each, rake boards at the outer ends.
  const E = solid(`eaves-${B.id}`, "none", EV.roof);
  const flat = { at: (s, d, z) => [s, d, z] };
  E.shell(S.trim, box(flat, ua - 0.006, ub + 0.006, v0 - 0.03, v0 + 0.004, ze - 0.012, ze + T + 0.012));
  E.shell(S.trim, box(flat, ua - 0.006, ub + 0.006, v1 - 0.004, v1 + 0.03, ze - 0.012, ze + T + 0.012));
  E.shell(S.trim, box(flat, ua + 0.03, ub - 0.03, v0 - 0.035 - R.gutter_m, v0 - 0.036, ze + 0.02, ze + 0.02 + R.gutter_m));
  E.shell(S.trim, box(flat, ua + 0.03, ub - 0.03, v1 + 0.036, v1 + 0.035 + R.gutter_m, ze + 0.02, ze + 0.02 + R.gutter_m));
  const rake = [[v0 + 0.001, ze - 0.01], [B.vm, zr - 0.01], [v1 - 0.001, ze - 0.01], [v1 - 0.001, ze + T + 0.01], [B.vm, zr + T + 0.01], [v0 + 0.001, ze + T + 0.01]];
  const caps = [[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4]];
  if (B.id === "west") E.shell(S.trim, prismU(rake, ua - 0.03, ua + 0.004, caps));
  if (B.id === "east") E.shell(S.trim, prismU(rake, ub - 0.004, ub + 0.03, caps));
  E.store();
}
// The walls: the ground floor set back at the fronts, the upper storey over the whole footprint, to the soffit.
raw.volumes.push({ id: "ground-floor", kind: "prism", plan: { polygon: FL }, z: [0, ZF], swatch: S.siding, ev: "seen: p1, p2: lap siding, the fronts set back under the upper storey; the setback 0.45 m read within 0.15 m from p2" });
raw.volumes.push({ id: "upper-storey", kind: "prism", plan: { footprint: { u: [null, null], v: [null, null] } }, z: [ZF, ZW], swatch: S.siding, ev: "seen: p1, p2, p3: lap siding to the soffit at about 5.54 m (read by the 2.03 m door)" });

// Fronts (seen) and rears (by rule).
for (const B of BLOCKS) {
  const Fm = solid(`front-${B.id}`, "none", EV.seen);
  facade(Fm, B.front[0], B.front[1], CONFIG.front, OV.setback_m);
  Fm.store();
  const Rm = solid(`rear-${B.id}`, "none", EV.rear);
  facade(Rm, B.rear[0], B.rear[1], CONFIG.rear);
  Rm.store();
}
// The east end (seen) and the west end (plain: p3 shows siding and a lamp).
{
  const M = solid("ends", "none", EV.end);
  const W = wallAxes(F[6], F[7]); // east end, from its rear corner to its front
  for (const o of CONFIG.east_end) { const s = W.L - o.from_front; windowAt(M, W, s - o.w / 2, s + o.w / 2, o.sill, o.head); }
  M.shell(S.lamp, box(W, W.L - 4.5, W.L - 4.3, 0.005, 0.12, 1.95, 2.2));
  const Ww = wallAxes(F[0], F[1]);
  M.shell(S.lamp, box(Ww, Ww.L / 2 - 0.1, Ww.L / 2 + 0.1, 0.005, 0.12, 1.95, 2.2));
  M.store();
}
// Corner boards at every outside corner, downspouts at each block's front and rear ends.
{
  const M = solid("corners", "none", "seen: p1, p2, p3: white corner boards at every outside corner, downspouts at the blocks' ends");
  const n = F.length;
  for (const [ring, z0, z1] of [[F, ZF + 0.003, ZW - 0.03], [FL, 0.004, ZF - 0.003]]) for (let k = 0; k < n; k++) {
    const p = ring[k], a = ring[(k + n - 1) % n], b = ring[(k + 1) % n];
    const t1 = [p[0] - a[0], p[1] - a[1]], t2 = [b[0] - p[0], b[1] - p[1]];
    const turn = t1[0] * t2[1] - t1[1] * t2[0];
    const l1 = Math.hypot(...t1), l2 = Math.hypot(...t2);
    if (Math.abs(turn) / (l1 * l2) < 0.2 || turn < 0) continue; // straight on, or an inside corner
    const W1 = wallAxes(a, p), W2 = wallAxes(p, b);
    M.shell(S.trim, box(W1, l1 - 0.1, l1 + 0.026, -0.02, 0.026, z0, z1));
    M.shell(S.trim, box(W2, 0.026 - 0.001, 0.1, -0.021, 0.025, z0 + 0.002, z1 - 0.002));
  }
  // Downspouts: at the fronts down the upper storey, a jog back under the overhang, down the ground floor.
  const top = ZW - 0.06 - CONFIG.roof.overhang_m * CONFIG.roof.slope;
  for (const B of BLOCKS) for (const [[a, b], set] of [[B.front, OV.setback_m], [B.rear, 0]]) {
    const W = wallAxes(a, b);
    for (const s of [0.3, W.L - 0.3]) {
      if (set === 0) { M.shell(S.trim, box(W, s - 0.04, s + 0.04, 0.06, 0.14, 0.05, top)); continue; }
      M.shell(S.trim, box(W, s - 0.04, s + 0.04, 0.06, 0.14, ZF - 0.1, top));
      M.shell(S.trim, box(W, s - 0.035, s + 0.035, -set + 0.065, 0.135, ZF - 0.16, ZF - 0.07));
      M.shell(S.trim, box(W, s - 0.04, s + 0.04, -set + 0.06, -set + 0.14, 0.05, ZF - 0.12));
    }
  }
  M.store();
}
// Vent stacks on the roof, two a unit (p1, p2 show them; places a guess).
{
  const M = solid("vents", "none", "seen: p1, p2: small vent stacks on the roof; their places a guess");
  for (const B of BLOCKS) for (const f of [0.2, 0.42, 0.58, 0.8]) {
    const u = B.u0 + (B.u1 - B.u0) * f, v = B.vm + (f < 0.5 ? 1.2 : -1.6);
    const z = under(B, v) + T - 0.1; // set into the plate
    M.shell(S.vent, box({ at: (s, d, zz) => [s, d, zz] }, u - 0.05, u + 0.05, v - 0.05, v + 0.05, z, z + 0.5));
  }
  M.store();
}

// ---- Check and write ----------------------------------------------------------------
const file = readBuildingFile(raw, "make.mjs");
const fit = fitCheck(file, NOW);
if (!fit.fits) throw new Error(`make.mjs: the file does not fit: ${fit.failures.join("; ")}`);
buildingFileSolids(raw, file, fit);
console.log(JSON.stringify(raw));

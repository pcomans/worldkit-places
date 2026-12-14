// Rebuild the building file with the matching WorldKit checkout and OSM extract.
// node make.mjs <harness-root> <world.osm.pbf> [output-file]
// The input snapshot is pinned so a moved outline can't silently refit the model.
import fs from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [root, osm, output] = process.argv.slice(2);
if (!root || !osm) throw Error("Pass the WorldKit checkout and the fitted world.osm.pbf");
const load = (name) => import(pathToFileURL(resolve(root, "pipeline/lib", name + ".mjs")));
const { createProjection } = await load("projection");
const { readBuildingFile, fitCheck } = await load("building-file");
const { buildingFileSolids } = await load("building-draw");
const { default: earcut } = await import(pathToFileURL(createRequire(resolve(root, "package.json")).resolve("earcut")));
const features = JSON.parse(
  execFileSync("osmium", ["export", resolve(osm), "-f", "geojson", "--add-unique-id=type_id"], { maxBuffer: 64 * 1024 * 1024 }),
).features;
const toPlan = createProjection({ lon: -122.3708, lat: 37.8237 }).toPlan;
const ring = features
  .find((f) => f.id === "w542375290")
  .geometry.coordinates.slice(0, -1)
  .map(toPlan);
const edges = ring.map(([x, y], i) => {
  let [X, Y] = ring[(i + 1) % ring.length];
  return [i, Math.hypot(X - x, Y - y), (Math.atan2(Y - y, X - x) * 180) / Math.PI];
});
const a = (edges[141][2] * Math.PI) / 180,
  c = Math.cos(a),
  s = Math.sin(a);
const local = ([x, y]) => [(x - ring[0][0]) * c + (y - ring[0][1]) * s + 420, (y - ring[0][1]) * c - (x - ring[0][0]) * s + 26];
const outline = ring.map(local);
const xy = (p) => local(toPlan(p)).map(Math.round);
const members = [
  "r10725926",
  "w773887797",
  "w773887812",
  "w773887809",
  "w773887808",
  "w773887810",
  "w773887796",
  "w773887804",
  "w773887803",
  "w773887802",
  "w616222772",
  "w616385884",
  "w616222775",
  "w616222774",
  "w616385861",
  "w616385891",
  "w616385859",
  "w616385886",
  "w616385863",
  "w616385887",
  "w616385862",
  "w1375817012",
  "w773887807",
  "w773887801",
];
if (
  createHash("sha256").update(JSON.stringify(ring)).digest("hex") !==
  "8c31f313a88a3d9e7f4e0d57e782ed2322187dab90a256d69013ffe805b3de6c"
)
  throw Error("Footprint or projection changed, refit required");
const key = { map_id: "w542375290", snapshot: "2026-11-17" };
const base = -11,
  round = (n) => Math.round(n * 1e5) / 1e5;
const raw = {
  format: "worldkit/building",
  version: 1,
  key,
  written: { model: "GPT-6", date: "2026-12-13", description: "description.md, first architectural study" },
  fit: {
    outline: {
      lengths_m: edges.map((e) => round(e[1])),
      turns_deg: edges.map(([i, , a]) => round(((a - edges.at(i - 1)[2] + 540) % 360) - 180)),
      e0_bearing_deg: (450 - edges[0][2]) % 360,
      ev: "measured: local WGS84 projection of OSM way",
    },
    members,
    stands_on: "ground",
    base: { elevation_m: base, ev: "guess: foundation datum below two assumed train box levels relative to terrain" },
  },
  frame: { origin: "e0.start", u_along: ["e141"] },
  volumes: [],
};
const metal = "metal_sheet.15",
  white = "painted_smooth.0",
  dark = "metal_sheet.3",
  glass = "glass.1",
  clear = "glass.4",
  slate = "smooth_panel.4",
  stone = "stone_terracotta.16",
  floor = "stone_terracotta.15",
  shell = "exposed_concrete.15",
  oak = "wood_siding.3",
  gold = "painted_smooth.3",
  navy = "painted_smooth.8";
const tau = 2 * Math.PI,
  seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
  rect = (x, y, X, Y) => [
    [x, y],
    [X, y],
    [X, Y],
    [x, Y],
  ],
  circle = (x, y, r, n = 24, b = r) => seq(n, (i) => [x + r * Math.cos((i * tau) / n), y + b * Math.sin((i * tau) / n)]);
let v;
function part(id, swatch, ev = "inferred: sections and March 2018 update, proportions approximate", far = "none") {
  v = { id, kind: "solid", swatch, vertices: [], triangles: [], ev, far };
  raw.volumes.push(v);
}
function mesh(vertices, tris) {
  const off = v.vertices.length;
  v.vertices.push(...vertices.map(([x, y, z]) => [round(x - 420), round(y - 26), round(z - base)]));
  v.triangles.push(...tris.map((t) => t.map((i) => i + off)));
}
function loft(rings) {
  const n = rings[0].length,
    m = (rings.length - 1) * n,
    t = [];
  for (let i = 1; i < n - 1; i++) t.push([0, i + 1, i], [m, m + i, m + i + 1]);
  for (let j = 0; j < m; j += n)
    for (let i = 0; i < n; i++) {
      let a = i + j,
        b = ((i + 1) % n) + j;
      t.push([a, b, b + n], [a, b + n, a + n]);
    }
  mesh(rings.flat(), t);
}
function slab(p, z, Z, holes = []) {
  const rings = [p, ...holes.map((h) => h.slice().reverse())],
    points = rings.flat(),
    n = points.length,
    tri = [],
    starts = [];
  let o = 0;
  for (const r of rings) {
    if (o) starts.push(o);
    for (let i = 0; i < r.length; i++) {
      const a = o + i,
        b = o + ((i + 1) % r.length);
      tri.push([a, b, b + n], [a, b + n, a + n]);
    }
    o += r.length;
  }
  const idx = earcut(points.flat(), starts);
  for (let i = 0; i < idx.length; i += 3) {
    let [a, b, c] = idx.slice(i, i + 3);
    tri.push([a, c, b], [a + n, b + n, c + n]);
  }
  mesh(
    [z, Z].flatMap((h) => points.map(([x, y]) => [x, y, typeof h === "function" ? h(x, y) : h])),
    tri,
  );
}
const box = (x, y, z, X, Y, Z) => slab(rect(x, y, X, Y), z, Z);
const add = (p, d, k = 1) => p.map((a, i) => a + d[i] * k),
  unit = (p) => p.map((a) => a / Math.hypot(...p)),
  cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
function rail(a, b, r, n = 4) {
  const dir = unit(add(b, a, -1)),
    u = unit(cross(dir, Math.abs(dir[2]) > 0.97 ? [0, 1, 0] : [0, 0, 1])),
    w = cross(dir, u);
  loft(
    [a, b].map((p) =>
      seq(n, (i) => {
        let angle = ((i + 0.5) * tau) / n;
        return add(add(p, u, r * Math.cos(angle)), w, r * Math.sin(angle));
      }),
    ),
  );
}
const G = 5.65,
  M = 11.45,
  D = 17.64,
  R = 26.35,
  A = 293,
  B = 2;
const hall = circle(A, B, 7.8, 32),
  parkEye = circle(A, B, 9.3, 32);
const perimeter = outline.slice().reverse();
const west = [65, 176].map((x) => rect(x, x === 65 ? -2.7 : -2.73, x + 15, 0.4));
const flight = rect(245, -6, 260, 0),
  upper = rect(257, 1, 278, 7);
part("deck", shell, "measured: OSM boundary and survey w377918797, inferred section thickness and voids", "footprint");
slab(perimeter, 16.32, D, [hall, flight, ...west]);
part("garden-plate", stone, "inferred: stepped roof survey and park loop", "footprint");
slab(perimeter, 25.28, R, [parkEye, upper]);
part("island", floor, "inferred: 511 station map and surveyed bay locations", "bounds");
slab(
  [
    [32, -5],
    [40, -8.5],
    [395, -8.5],
    [407, -4],
    [410, 2],
    [407, 8],
    [397, 11.7],
    [39, 11.7],
    [32, 8],
  ],
  D,
  D + 0.14,
  [circle(A, B, 7.65, 32), flight, ...west],
);
part("hall-terrazzo", floor, "inferred: street samples and section");
box(237, -18, 4.8, 318, 22, G);
part("gallery", stone, "inferred: partial second floor setbacks and stair opening", "bounds");
slab(rect(237, -17, 262, 19), 10.87, M, [flight]);
part("west-gallery", shell, undefined, "bounds");
box(115, -14, 10.84, 208, 18, M);
part("west-end", shell, undefined, "bounds");
box(36, -14, 10.84, 98, 18, M);
for (const [i, x, X] of [
  [0, 36, 98],
  [1, 115, 152],
  [3, 166, 208],
  [2, 308, 317],
]) {
  part("retail-" + i, glass, "guess: recessed tenant envelopes below gallery", "bounds");
  box(x, -10.3, 3.3, X, 12.4, 10.8);
  part("display-sill-" + i, stone, "guess: protected tenant frontage");
  for (let y of [-11.96, 12.45]) box(x + 0.02, y, 4.35, X - 0.02, y + 1.5, i == 2 ? G + 0.8 : 7.56);
  part("display-panel-" + i, oak, "guess: recessed display cabinets");
  for (let u = x + 2; u < X - 3; u += 8.5) for (let y of [-10.8, 12.46]) box(u, y, 7.57, u + 2.86, y + 0.36, 9.33);
  part("fascia-" + i, dark);
  for (const y of [-12.44, 14.08]) box(x - 0.1, y, 9.87, X + 0.1, y + 0.36, 10.5);
  part("storefront-" + i, metal);
  for (let u = x + 0.15; u < X; u += 3.4) for (const y of [-12.14, 13.98]) box(u, y, 4.05, u + 0.11, y + 0.16, 9.86);
}
part("trainbox", shell, "guess: unfinished B1 and B2 nominal dimensions from train box section");
for (const z of [-9.8, -2.45, 2.8]) box(8, -19, z - 0.65, 424, 23, z);
for (let y of [-19.48, 23.01]) box(7.98, y, -10.47, 424.02, y + 0.46, 2.83);
for (let x of [7.5, 424.03]) box(x, -19.45, -10.46, x + 0.47, 23.45, 2.82);
part("trainbox-grid", "exposed_concrete.2", "guess: schematic structural bays");
for (let x = 16; x < 420; x += 16) for (let y of [-10, 14]) box(x, y, -10, x + 1.25, y + 1.25, 2.6);
part("undercroft", white);
for (let x of [18, 49, 70, 90, 125, 145, 175, 198, 242, 264, 290, 312])
  for (let sign of [-1, 1]) {
    const y = 2 + sign * 16.4;
    rail([x, y, 3], [x, y, 16.3], 0.76, 8);
    rail([x, y, 6.93], [x, 2 + sign * 23, 16.29], 0.54, 6);
  }
part("platform-piers", metal);
for (let x = 46; x < 400; x += 18)
  if (x < 240 || x > 317) for (let y of [-6.7, 10]) rail([x, y, 17.76], [x, y, 25.31], 0.47, 8);
part("hall-crown", metal, "inferred: TJPA Light Column section, tapered radial structure");
const point = (r, z, t) => [A + r * Math.cos(t), B + r * Math.sin(t), z];
for (let i = 0; i < 16; i++) {
  const t = (i * tau) / 16;
  const profile = [
    [2.52, G],
    [3.85, 14.6],
    [5.3, 19.8],
    [8.32, 26.9],
    [8.65, 28.15],
  ];
  loft(
    profile.map(([r, h]) =>
      seq(6, (j) =>
        add(point(r + 0.195 * Math.cos((j * tau) / 6), h, t), [-Math.sin(t), Math.cos(t), 0], 0.195 * Math.sin((j * tau) / 6)),
      ),
    ),
  );
}
function hoop(r, z, h, w, n = 32) {
  slab(circle(A, B, r + w, n), z, z + h, [circle(A, B, r - w, n)]);
}
part("oculus-bands", white);
for (const [r, z] of [
  [2.65, 6.8],
  [3.4, 11.5],
  [4.52, 17.18],
  [5.91, 21.1],
  [7.2, 24.22],
  [8.64, 28.02],
])
  hoop(r, z, 0.24, 0.17);
part("skylight", clear);
loft(
  [
    [8.62, 28.3],
    [6.2, 29.64],
    [3.15, 30.4],
    [0.62, 30.57],
  ].map(([r, z]) => circle(A, B, r, 32).map((p) => [...p, z])),
);
part("skylight-seams", metal);
for (let i = 0; i < 16; i++) {
  let t = (i * tau) / 16;
  rail(point(8.69, 28.33, t), point(6.18, 29.7, t), 0.075);
  rail(point(6.19, 29.71, t), point(0.6, 30.63, t), 0.074);
}
part("well-guards", glass);
for (let [r, z] of [
  [7.94, D + 0.14],
  [9.48, R],
])
  hoop(r, z, 1.22, 0.06);
part("handrail", dark);
for (let [r, z] of [
  [7.94, D + 0.14],
  [9.48, R],
])
  hoop(r, z + 1.22, 0.09, 0.082);
// Inclined walk strips beside visible nosings. No moving stairs.
function flightRun(id, x, X, y, h, H) {
  const dz = (H - h) / (X - x),
    s = (u) => h + (u - x) * dz;
  part(id + "-walk", slate);
  slab(rect(Math.min(x, X), y, Math.max(x, X), y + 2.6), (u) => s(u) - 0.31, s);
  part(id + "-steps", metal);
  let n = Math.round(Math.abs(H - h) / 0.176);
  for (let i = 0; i < n; i++) {
    let u = x + ((X - x) * i) / n,
      d = (X - x) / n;
    box(Math.min(u, u + d) + 0.006, y + 0.02, s(u) - 0.08, Math.max(u, u + d) - 0.006, y + 0.71, s(u + d));
  }
  part(id + "-rails", dark);
  for (let j of [y, y + 2.6]) {
    rail([x, j, h + 1], [X, j, H + 1], 0.085);
    for (let i = 0; i < 6; i++) {
      let u = x + ((X - x) * (i + 0.5)) / 6;
      rail([u, j, s(u) - 0.03], [u, j, s(u) + 1], 0.054);
    }
  }
}
flightRun("gallery-flight", 260, 245, -5.8, G, M);
flightRun("boarding-flight", 245, 260, -2.9, M, D + 0.14);
flightRun("park-flight", 257, 278, 2.7, D + 0.14, R);
for (let x of [65, 176]) {
  const id = "west-" + x;
  part(id + "-stairs", slate, "guess: static escalator linking the west mezzanine to the island");
  const slope = (u) => M + ((D + 0.14 - M) * (u - x)) / 15;
  slab(rect(x, -2.57, x + 15, 0.26), (u) => slope(u) - 0.26, slope);
  part(id + "-rail", dark);
  for (let y of [-2.58, 0.29]) {
    rail([x, y, M + 1], [x + 15, y, D + 1.14], 0.097);
    box(x, y, D + 0.14, x + 15, y + 0.06, D + 1.18);
    for (let i = 0; i < 5; i++) {
      let u = x + 0.5 + 3.25 * i;
      rail([u, y, slope(u)], [u, y, slope(u) + 1], 0.06);
    }
  }
  box(x - 0.2, -2.61, D + 0.14, x - 0.03, 0.35, D + 1.18);
}
part("lift-towers", slate, "guess: lift stand-ins aligned to terminal access groups");
for (let x of [94, 196, 239, 303, 410]) box(x, 7.1, x == 410 ? 10.8 : 3.21, x + 3.7, 10.5, R + 3.68);
part("lift-doors", "metal_sheet.1", "guess: paired sliding doors");
for (let x of [94, 196, 239, 303, 410])
  for (let h of [D + 0.14, R, ...(x == 303 ? [G] : x == 410 ? [] : [M])])
    for (let d of [0.66, 1.88]) box(x + d, 7.01, h, x + d + 1.17, 7.095, h + 2.55);
part("lift-caps", white);
for (let x of [94, 196, 239, 303, 410]) box(x - 0.33, 6.75, R + 3.68, x + 4, 10.84, R + 3.93);
part("entry-aprons", floor, "inferred: street heights sampled from terrain");
slab(
  rect(266, 22, 300, 25.4),
  (x, y) => G - (y - 22) * 0.24 - 0.18,
  (x, y) => G - (y - 22) * 0.24,
);
part("hall-frame", metal);
for (let y of [-17.87, 21.86]) for (let x = 237.8; x < 317; x += 4) rail([x, y, G], [x, y, 16.31], 0.137);
part("transoms", dark);
for (let y of [-17.68, 21.67]) for (let z of [9.47, 12.71, 15.82]) box(237.9, y, z, 317.7, y + 0.12, z + 0.105);
part("clerestory", clear);
for (let y of [-17.73, 21.81]) box(237.94, y, 9.6, 317.64, y + 0.05, 15.78);
part("lobby-inlay", gold);
for (let r of [3, 6.5, 10.3]) hoop(r, G + 0.002, 0.008, 0.044);
part("bay-markers", "painted_smooth.9", "inferred: OSM mapped boarding poles");
let bays = features.filter(
  (f) =>
    f.geometry.type == "Point" &&
    /^Salesforce Transit Center Bay \d+$/.test(f.properties.name) &&
    Number(f.id.slice(1)) < 6000000000,
);
for (let f of bays) {
  let [x, y] = xy(f.geometry.coordinates);
  y = y > 0 ? 11 : -8;
  box(x - 0.54, y - 0.025, 20.12, x + 0.54, y + 0.325, 20.56);
}
part("bay-stems", dark);
for (let f of bays) {
  let [x, y] = xy(f.geometry.coordinates);
  y = y > 0 ? 11 : -8;
  box(x - 0.48, y, D + 0.14, x + 0.48, y + 0.3, 20.12);
}
part("information-displays", clear, "inferred: 36 inward-facing passenger information panels at mapped bays");
for (let f of bays) {
  let [x, y] = xy(f.geometry.coordinates);
  y = y > 0 ? 10.967 : -7.695;
  box(x - 0.38, y, 18.55, x + 0.38, y + 0.03, 19.89);
}
part("curbs", gold);
for (let y of [-8.27, 11.32]) box(41, y, D + 0.143, 394, y + 0.15, D + 0.156);
part("island-seating", oak);
for (let x = 57; x < 390; x += 18)
  if (x < 234 || x > 320) for (let y of [-4.5, 5.1]) box(x, y, D + 0.145, x + 4.6, y + 0.68, D + 0.59);
// Folded screen. Follow the actual scallops, with a gap at the two ramp lanes.
function skinPoint(i, z, inset) {
  let [x, y] = outline[i % outline.length];
  let p = outline.at(i - 1),
    q = outline[(i + 1) % outline.length],
    d = unit([q[1] - p[1], p[0] - q[0]]);
  return [x + d[0] * inset, y + d[1] * inset, z];
}
function ribbon(start, end, z, Z, a, b, w) {
  const section = (j) => [skinPoint(j, z, a), skinPoint(j, z, a + w), skinPoint(j, Z, b + w), skinPoint(j, Z, b)];

  // Path clockwise, inner vector is right. Reverse so ring normal follows path.
  loft(seq(end - start + 1, (k) => section((start + k) % 226).reverse()));
}
part("veil", "metal_sheet.16", "inferred: metal screen along mapped scallops", "footprint");
for (let [i, j] of [
  [125, 331],
  [111, 120],
])
  ribbon(i, j, 11.2, 16.25, 2.86, 0.55, 0.097);
part("cornice", white);
ribbon(125, 346, 24.6, 25.27, 0.19, 0.08, 0.21);
part("upper-screen", "metal_sheet.16", "inferred: Fremont Street, September 2026, continuous perforated panels", "plan");
ribbon(125, 331, 16.29, 24.58, 0.55, 0.22, 0.103);
part("west-return", "metal_sheet.16", "inferred: return between the western portal and the twin ramp lanes", "plan");
ribbon(111, 120, 16.29, 24.58, 0.55, 0.22, 0.103);
part("ramp-header", "metal_sheet.16", "inferred: fascia spanning both surveyed ramp mouths", "bounds");
ribbon(105, 111, 23.47, 24.58, 0.265, 0.22, 0.103);
part("ramp-edge", white);
ribbon(105, 111, 23.18, 23.46, 0.275, 0.265, 0.22);
part("ramp-markings", white, "inferred: lane edge stripes continued from the twin openings into the deck");
for (let x of [8.6, 13.45, 19.4, 24.45]) box(x, -20.86, D + 0.002, x + 0.13, -10, D + 0.009);
for (let y of [-12.5, 15.52]) box(39, y, D + 0.002, 398, y + 0.12, D + 0.009);
part("ramp-reveals", dark, "inferred: returned panel ends at the ramp opening");
for (let x of [6.45, 27.4]) box(x, -20.65, D + 0.01, x + 0.39, -19.9, 23.18);
part("expansion-joints", dark);
for (let i = 0; i < 226; i += 4)
  if ((i < 105 || i > 111) && (i < 120 || i > 124)) rail(skinPoint(i, 16.36, 0.53), skinPoint(i, 24.55, 0.21), 0.044);
part("park-rail", dark);
ribbon(125, 346, R + 1.19, R + 1.28, 0.34, 0.34, 0.15);
part("park-edges", clear);
ribbon(125, 346, R + 0.006, R + 1.18, 0.38, 0.38, 0.074);
part("beds", "stone_terracotta.6", "guess: unplanted raised bed profiles");
for (let [x, y, r, b] of [
  [42, -6, 29, 7],
  [94, 10, 26, 6],
  [150, -6, 37, 8],
  [205, 10, 31, 7],
  [348, -6, 29, 8],
  [397, 8, 21, 7],
]) {
  loft(
    [
      [r, b, R + 0.005],
      [r, b, R + 0.39],
      [r * 0.89, b * 0.83, R + 0.68],
      [r * 0.58, b * 0.54, R + 1.33],
    ].map(([a, c, z]) => circle(x, y, a, 18, c).map((p) => [...p, z])),
  );
}
part("amphitheatre", oak, "inferred: western stepped seating");
for (let j = 0; j < 6; j++) {
  let r = 7 + j * 1.34;
  const arc = (a) => seq(15, (i) => [31 + a * Math.cos(2.11 + i * 0.146), 6 + a * Math.sin(2.11 + i * 0.146)]);
  slab([...arc(r + 1.32), ...arc(r).reverse()], R + 0.01, R + 0.36 * (j + 1));
}
part("water-channel", slate);
box(66, 20.5, R + 0.003, 370, 21.6, R + 0.22);
part("fountain-lip", white);
for (let y of [20.34, 21.62]) box(65.94, y, R + 0.004, 370.08, y + 0.14, R + 0.34);
part("sky-lanterns", clear, "inferred: OSM west and east roof lights");
for (let [x, r] of [
  [133, 9],
  [358, 8],
])
  loft(
    [
      [r, R + 0.006],
      [r, R + 0.65],
      [r * 0.78, R + 2],
      [r * 0.22, R + 2.76],
    ].map(([a, z]) => circle(x, 2, a, 16, a * 0.64).map((p) => [...p, z])),
  );
part("girders", white);
for (let x of [238, 242, 263, 268, 273, 278, 282, 305, 311, 315]) {
  for (let y of [-16.2, 16.4]) rail([x, y, G], [x, y, 16.33], 0.48, 8);
}
part("ceiling-fins", metal);
for (let i = 0; i < 28; i++) {
  let y = -16 + i * 1.28;
  if (Math.abs(y - B) > 8.1) box(263, y, 16.05, 306, y + 0.14, 16.315);
  else {
    box(263, y, 16.05, 284, y + 0.14, 16.315);
    box(302, y, 16.05, 307, y + 0.14, 16.315);
  }
}
part("hall-tiles", "smooth_panel.8", "inferred: contrasting floor medallions in entrance photographs");
for (let x of [268, 274, 280, 304])
  for (let y of [-11, -4, 4, 12]) if (Math.hypot(x - A, y - B) > 11.5) slab(circle(x, y, 1.16, 10), G + 0.001, G + 0.009);
part("seats", oak);
for (let x of [268, 277, 304]) for (let y of [-12.9, 13]) box(x, y, G + 0.015, x + 3, y + 0.73, G + 0.53);
part("gallery-balustrade", dark);
for (let [x, X] of [
  [36, 98],
  [115, 208],
  [237, 262],
]) {
  for (let y of [-13.95, 17.9]) box(x + 0.06, y, M, X - 0.06, y + 0.1, M + 1.12);
  for (let u of [x + 0.02, X - 0.17]) box(u, -13.83, M, u + 0.096, 17.85, M + 1.12);
}
part("plaza-shade", metal, "guess: louvres at east transit plaza");
for (let i = 0; i < 20; i++) box(344, -18 + 2 * i, 15.72, 420, -17.84 + 2 * i, 16.31);
part("promenade", floor, "inferred: perimeter loop, unplanted");
slab(
  [
    [7, -12],
    [14, -17.4],
    [411, -18.4],
    [423, -13],
    [425, 14],
    [417, 19.8],
    [11, 20],
    [6, 14],
  ],
  R + 0.001,
  R + 0.018,
  [
    [
      [11, -10],
      [16, -13.5],
      [408, -14.5],
      [419, -11],
      [421, 12],
      [415, 16.1],
      [14, 16.3],
      [10, 12],
    ],
  ],
);
part("fountain-grates", dark);
for (let i = 0; i < 24; i++) box(67 + 13 * i, 20.62, R + 0.22, 68.5 + 13 * i, 21.46, R + 0.252);
part("reveal", navy, "inferred: fascia behind the hall wayfinding");
box(265.1, 21.89, 9.01, 297.7, 22.14, 10.03);
part("arrival-posts", dark, "inferred: entrance bollards at the covered frontage");
for (let x = 241; x < 317; x += 3.6) if (x < 266 || x > 300) rail([x, 22.52, 4.76], [x, 22.52, 6.35], 0.119, 6);
part("stairs-guard", dark);
for (let [x, X, y, Y, z] of [
  [245, 260, -6, 0, M],
  [245, 260, -6, 0, D + 0.14],
  [257, 278, 1, 7, R],
]) {
  for (let b of [y - 0.05, Y + 0.05]) box(x, b, z, X, b + 0.067, z + 1.08);
}
console.log(
  "total",
  raw.volumes.reduce((s, v) => s + v.triangles.length, 0),
);

const parsed = readBuildingFile(raw, "terminal");
const fit = fitCheck(parsed, { ...key, outline: ring, members, stands_on: "ground" });
const result = buildingFileSolids(raw, parsed, fit);
console.log("worldkit", fit.fits, result.triangles);
// The normal road check only sees ground passages. The bus ramps end at
// the facade. Check a six metre wide continuation through each portal
// above the 17.64 m slab, up to the underside of the entry fascia.
const { checkBuildingClearance } = await load("building-clearance");
const world = (x, y) => [ring[0][0] + (x - 420) * c - (y - 26) * s, ring[0][1] + (y - 26) * c + (x - 420) * s];
for (const [way, x] of [
  ["w616216465", 11],
  ["w377918797", 22],
]) {
  const ribbon = [[rect(x - 3, -25, x + 3, -9).map(([a, b]) => world(a, b))]];
  checkBuildingClearance(key.map_id, result, [{ way, n: 1, ribbon, floor_m: [D + 0.02, D + 0.02], clearance_m: 5.39 }]);
}
fs.writeFileSync(output || new URL("./building.json", import.meta.url), JSON.stringify(raw) + "\n");

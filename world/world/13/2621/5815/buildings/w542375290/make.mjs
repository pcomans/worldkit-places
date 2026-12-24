// Rebuild the building file with the matching WorldKit checkout and OSM extract.
// Cache OpenSans-SemiBold.ttf in ~/.worldkit-cache/fonts. Only generation needs it.
// node make.mjs <harness-root> <world.osm.pbf> [output-file]
// The input snapshot is pinned so a moved outline can't silently refit the model.
import fs from "node:fs";
import { homedir } from "node:os";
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
  geometry_budget: "unlimited",
  key,
  written: { model: "GPT-6, Claude Opus 5.6", date: "2026-12-23", description: "description.md, type study" },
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
  clear = "glass.6",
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
function soffit() {
  const bands = [];
  for (let [i, t] of v.triangles.entries()) if (t.every((j) => v.vertices[j][2] === v.vertices[0][2])) bands.push([i, 1]);
  v.parts = [{ id: "fluted-underside", swatch: "metal_sheet.17", ranges: bands }];
}
part("deck", shell, "measured: OSM boundary and survey w377918797, inferred section thickness and voids", "footprint");
slab(perimeter, 16.32, D, [hall, flight, ...west]);
soffit();
part("garden-plate", "stone_terracotta.17", "inferred: stepped roof survey and park loop", "footprint");
slab(perimeter, 25.28, R, [parkEye, upper]);
soffit();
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
  part("display-glass-" + i, clear, "inferred: glazing between sill and fascia in front of display cabinets");
  for (const y of [-11.94, 13.89]) box(x + 0.02, y, i === 2 ? G + 0.81 : 7.57, X - 0.02, y + 0.04, 9.85);
  part("storefront-" + i, metal);
  for (let u = x + 0.15; u < X; u += 3.4) for (const y of [-12.14, 13.98]) box(u, y, 4.05, u + 0.11, y + 0.16, 9.86);
}
part("trainbox", shell, "guess: unfinished B1 and B2 nominal dimensions from train box section");
for (const z of [-9.8, -2.45, 2.8]) box(8, -19, z - 0.65, 424, 23, z);
for (let y of [-19.48, 23.01]) box(7.98, y, -10.47, 424.02, y + 0.46, 2.83);
for (let x of [7.5, 424.03]) box(x, -19.45, -10.46, x + 0.47, 23.45, 2.82);
part("trainbox-grid", "exposed_concrete.2", "guess: schematic structural bays");
for (let x = 16; x < 420; x += 32) for (let y of [-10, 14]) box(x, y, -10, x + 1.25, y + 1.25, 2.6);
part("undercroft", white);
for (let x of [18, 49, 70, 90, 125, 145, 175, 198, 242, 264, 290, 312])
  for (let sign of [-1, 1]) {
    const y = 2 + sign * 16.4;
    rail([x, y, 3], [x, y, 16.3], 0.76, 6);
    rail([x, y, 6.93], [x, 2 + sign * 23, 16.29], 0.54, 6);
  }
part("platform-piers", metal);
for (let x = 46; x < 400; x += 18)
  if (x < 240 || x > 317) for (let y of [-6.7, 10]) rail([x, y, 17.76], [x, y, 25.31], 0.47, 6);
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
  hoop(r, z, 0.24, 0.17, r < 5 ? 16 : 24);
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
part("well-guards", clear);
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
  part(id + "-walk", "metal_sheet.17");
  slab(rect(Math.min(x, X), y, Math.max(x, X), y + 2.6), (u) => s(u) - 0.31, s);
  part(id + "-steps", metal);
  let n = Math.round(Math.abs(H - h) / 0.176);
  // One sawtooth profile per flight avoids the internal end faces of
  // individual treads. Rotate the extrusion from the floor into section.
  const path = [
    [x, h - 0.1],
    [X, H - 0.1],
  ];
  for (let i = n; i > 0; i--) {
    let u = x + ((X - x) * i) / n,
      d = (X - x) / n;
    path.push([u, s(u)], [u - d, s(u)]);
  }
  slab(X > x ? path : path.reverse(), -y - 0.71, -y - 0.02);
  v.vertices = v.vertices.map(([a, b, c]) => [
    round(a + (a + 420 - (x + X) / 2) * -0.001),
    round(-(c + base) - 26),
    round(b + 26 - base),
  ]);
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
const liftStarts = [94, 196, 239, 303, 410];
part("lift-towers", slate, "guess: lift stand-ins aligned to terminal access groups");
for (const x of liftStarts) box(x, 7.1, x == 410 ? D : 3.21, x + 3.7, 10.5, R + 3.68);
part("lift-doors", "metal_sheet.1", "guess: paired sliding doors");
for (const x of liftStarts)
  for (let h of [D + 0.14, R, ...(x == 303 ? [G] : x == 410 ? [] : [M])])
    for (let d of [0.66, 1.88]) box(x + d, 7.01, h, x + d + 1.17, 7.095, h + 2.55);
part("lift-caps", white);
for (const x of liftStarts) box(x - 0.33, 6.75, R + 3.68, x + 4, 10.84, R + 3.93);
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
for (let r of [3, 6.5, 10.3]) hoop(r, G + 0.002, 0.008, 0.044, r < 5 ? 20 : 32);
part("bay-markers", "painted_smooth.9", "inferred: OSM mapped boarding poles");
let bays = features.filter(
  (f) =>
    f.geometry.type == "Point" &&
    /^Salesforce Transit Center Bay \d+$/.test(f.properties.name) &&
    Number(f.id.slice(1)) < 6000000000,
);
// Shape all signs together. Only the generator needs the font.
const { fontOutlines, lettering } = await load("hero-lettering");
const title = "SALESFORCE TRANSIT CENTER";
const numbers = bays.map((f) => f.properties.name.split(" ").at(-1));
if (bays.length !== 36 || new Set(numbers).size !== 36) throw Error("Review changed bay assignments");
const outlines = fontOutlines([title, ...numbers], { font: homedir() + "/.worldkit-cache/fonts/OpenSans-SemiBold.ttf" });
const ranges = [];
for (const [i, f] of bays.entries()) {
  const [x, y] = xy(f.geometry.coordinates);
  // The two rows face each other across the island. The board back is
  // the placement plane and its front is split along the digit outlines.
  const sign = y > 0 ? 1 : -1;
  const plate = lettering(outlines.get(numbers[i]), {
    height: 0.3,
    depth: 0.35,
    board: [1.08, 0.44],
    tolerance: 0.0045,
  });
  ranges.push([v.triangles.length, plate.inkCount]);
  mesh(
    plate.positions.map(([u, h, d]) => [x + sign * u, (sign > 0 ? 11.325 : -8.025) - sign * d, 20.34 + h]),
    plate.triangles,
  );
}
v.parts = [{ id: "bay-numbers", swatch: white, ranges }];
part("entry-name", white, "inferred: raised station identification with approximate Open Sans lettering");
const nameplate = lettering(outlines.get(title), { height: 0.7, depth: 0.072, tolerance: 0.0055 });
mesh(
  nameplate.positions.map(([u, h, d]) => [281.4 - u, 22.139 + d, 9.52 + h]),
  nameplate.triangles,
);
part("bay-stems", dark);
for (let f of bays) {
  let [x, y] = xy(f.geometry.coordinates);
  y = y > 0 ? 11 : -8;
  box(x - 0.48, y, D + 0.14, x + 0.48, y + 0.3, 20.12);
}
part("information-displays", "glass.4", "inferred: 36 inward-facing passenger information panels at mapped bays");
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
  // Approximate the long narrow trim by chords. Test both inner and outer
  // vertices to keep the cross section aligned at the ends of each curve.
  const sections = seq(end - start + 1, (k) => section((start + k) % 226).reverse());
  const tol = v.id.startsWith("park-") ? 0.35 : end - start > 150 ? 0.24 : 0;
  function retain(i, j) {
    if (!tol) return sections.slice(i, j);
    let m = -1,
      max = tol;
    // Keep the original anchor at each expansion joint.
    if (v.id === "upper-screen") {
      for (let k = i + 1; k < j; k++) {
        if (((start + k) % 226) % 4 === 0) return [...retain(i, k), ...retain(k, j)];
      }
    }
    for (let k = i + 1; k < j; k++)
      for (let t = 0; t < 4; t++) {
        const [x, y] = sections[i][t],
          [X, Y] = sections[j][t],
          [u, w] = sections[k][t];
        const f = Math.min(1, Math.max(0, ((u - x) * (X - x) + (w - y) * (Y - y)) / ((X - x) ** 2 + (Y - y) ** 2)));
        const err = Math.hypot(u - x - (X - x) * f, w - y - (Y - y) * f);
        if (err > max) {
          max = err;
          m = k;
        }
      }
    return m < 0 ? [sections[i]] : [...retain(i, m), ...retain(m, j)];
  }
  loft([...retain(0, sections.length - 1), sections.at(-1)]);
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
  if ((i < 105 || i > 111) && (i < 120 || i > 124)) rail(skinPoint(i, 16.36, 0.53), skinPoint(i, 24.55, 0.21), 0.044, 3);
part("park-edges", clear);
ribbon(125, 346, R + 0.006, R + 1.28, 0.65, 0.65, 0.115);
v.parts = [{ id: "rail-cap", swatch: dark, ranges: seq((v.triangles.length - 4) / 8, (i) => [4 + i * 8, 2]) }];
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
    ].map(([a, c, z]) => circle(x, y, a, 14, c).map((p) => [...p, z])),
  );
}
part("amphitheatre", oak, "inferred: western stepped seating");
for (let j = 0; j < 6; j++) {
  let r = 7 + j * 1.34;
  const arc = (a) => seq(11, (i) => [31 + a * Math.cos(2.11 + i * 0.2044), 6 + a * Math.sin(2.11 + i * 0.2044)]);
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
  for (let y of [-16.2, 16.4]) rail([x, y, G], [x, y, 16.33], 0.48, 6);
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
for (let x of [268, 277, 304]) for (let y of [-12.9, 13]) box(x, y, G + 0.39, x + 3, y + 0.73, G + 0.53);
part("gallery-balustrade", dark);
for (let [x, X] of [
  [36, 98],
  [115, 208],
  [237, 262],
]) {
  for (let y of [-13.95, 17.9]) box(x + 0.06, y, M, X - 0.06, y + 0.1, M + 1.12);
  for (let u of [x + 0.02, X - 0.17]) box(u, -13.83, M, u + 0.096, 17.85, M + 1.12);
}
// The bus plaza between Fremont and Beale: lanes and platforms on the ground,
// a glazed floor over them, and the lift core and columns that carry the deck.
// Floor, glazing and core keep to their mapped outlines, from the ceiling over Fremont eastward.
part("plaza-floor", stone, "measured: outline OSM w773887797 from level 1, inferred: west edge and thickness", "footprint");
slab([[347.2, -18.45], [414.2, -18.67], [414.3, -6.95], [409.16, -6.91], [409.26, 6.93], [414.42, 6.89], [414.5, 20.22], [347.2, 20.66]], 10.84, M);
part("plaza-offices", glass, "measured: walls OSM w1213210736 at level 1, inferred: dark glazing up to the deck, Beale Street, April 2023", "bounds");
slab([[347.4, -11.88], [414, -12.31], [414, -7], [409.1, -7], [409.2, 7], [414, 7], [414, 14.55], [347.4, 15]], M, 16.32);
part("plaza-mullions", dark, "inferred: Beale Street, April 2023, spacing approximate");
for (let i = 0; i < 12; i++) {
  const x = 347.5 + 6 * i, t = (x - 347.4) / 66.6;
  for (const y of [-11.97 - 0.43 * t, 14.98 - 0.45 * t]) box(x - 0.06, y, M + 0.02, x + 0.06, y + 0.11, 16.31);
}
for (let y = -6.5; y < 14; y += 5.3) box(347.31, y - 0.06, M + 0.02, 347.41, y + 0.06, 16.31);
part("plaza-shade", metal, "guess: louvres at east transit plaza");
for (let i = 0; i < 13; i++) box(347.5, -17.9 + 3 * i, 10.25, 408.9, -17.74 + 3 * i, 10.83);
for (let i = 0; i < 13; i++) box(414.7, -18 + 3 * i, 15.72, 420, -17.84 + 3 * i, 16.31);
part("plaza-core", "painted_smooth.13", "measured: outline OSM w616385887, inferred: orange panels, Beale Street, April 2023", "bounds");
slab([[409.16, -6.91], [414.3, -6.95], [414.42, 6.89], [409.26, 6.93]], 6.9, 16.32);
// Mapped sidewalks (tunnel=building_passage) cut through that outline on the ground: the ground storey stands back from them,
// and the storeys above start 2.9 m over the sidewalks' ground, which is about 4 m.
part("plaza-core-foot", "painted_smooth.13", "inferred: the core's ground storey, set back from the mapped sidewalks through it");
slab([[409.45, -4.6], [414.3, -4.6], [414.42, 6.89], [409.95, 6.93], [409.45, 5.5]], 3.21, 6.9);
part("plaza-core-doors", "metal_sheet.1", "inferred: paired sliding doors on the core's faces, in line with the OSM door nodes");
for (const [x, y] of [[409.39, -0.47], [409.39, 2.71], [414.32, 2.68], [414.32, -0.5]])
  for (const d of [-1.19, 0.02]) box(x, y + d, 3.3, x + 0.13, y + d + 1.17, 5.9);
part("plaza-columns", white, "inferred: pale round columns, Beale Street, April 2023, placed clear of the mapped lanes, platforms, footways and rooms");
for (const [y, r, xs] of [
  [-11.24, 0.28, [356, 366.5, 377, 387.5]],
  [-2.95, 0.62, [356, 366.5, 377, 387.5, 398]],
  [5.6, 0.62, [377, 387.5, 398]],
])
  for (const x of xs) rail([x, y, 3], [x, y, 10.86], r, 8);
part("plaza-fans", white, "inferred: raking columns fanning from shared feet under the rounded end, Beale Street, April 2023");
for (const [x, y, tops] of [
  [426, -12.6, [[426, -12.6], [421, -17.6], [428.6, -7.4]]],
  [426.4, -3.1, [[426.4, -3.1], [428.3, -5.7], [427.8, -0.8]]],
  [426.4, 5.2, [[426.4, 5.2], [427.9, 2.6], [428.4, 8]]],
  [426, 14, [[426, 14], [428.8, 9.9], [421.4, 20]]],
])
  for (const [X, Y] of tops) rail([x, y, 3], [X, Y, 16.33], 0.56, 8);
part("promenade", "stone_terracotta.17", "inferred: perimeter loop, unplanted");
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
for (let x = 241; x < 317; x += 4.8) if (x < 266 || x > 300) rail([x, 22.52, 4.76], [x, 22.52, 6.35], 0.119, 6);
part("stairs-guard", dark);
for (let [x, X, y, Y, z] of [
  [245, 260, -6, 0, M],
  [245, 260, -6, 0, D + 0.14],
  [257, 278, 1, 7, R],
]) {
  for (let b of [y - 0.05, Y + 0.05]) box(x, b, z, X, b + 0.067, z + 1.08);
}
// Low ribs follow the street below the bus deck. Keep all new attachments
// exclusively above the graded headroom or behind the street edge.
part("fremont-liners", metal, "inferred: parallel white baffles over Fremont, September street panorama");
for (let i = 0; i < 26; i++) {
  const x = 318.94 + i * 1.11;
  box(x, -21.6, 12.24, x + 0.17, 22.34, 16.315);
}
part("fremont-lintels", dark);
for (let y of [-18, -8, 2, 12, 21]) box(318.77, y, 12.93, 347.12, y + 0.15, 13.24);
part("fremont-braces", white, "inferred: inclined perimeter members flanking Fremont");
for (let [x, y, dir] of [
  [325.6, -15, -1],
  [325.6, 16, -1],
  [342.5, 16, 1],
]) {
  rail([x, y, 3.25], [x, y, 10.25], 0.635, 8);
  rail([x, y, 9.73], [x + dir * 3.63, y, 16.23], 0.52, 8);
  rail([x, y, 9.73], [x - dir * 3.63, y, 16.23], 0.505, 8);
}
part("light-column-web", metal, "inferred: radial diagonal ties between the collector hoops");
for (let i = 0; i < 16; i++) {
  const t = (tau * i) / 16;
  rail(point(5.98, 21.16, t), point(7.38, 24.32, t + tau / 16), 0.094);
  rail(point(7.38, 24.32, t + tau / 16), point(8.57, 28.07, t), 0.097);
}
part("recessed-strips", "smooth_panel.1", "inferred: linear luminaire housings between ceiling fins");
for (let y of [-12.84, -8.99, 11.5, 15.38]) box(264, y, 15.96, 305.9, y + 0.42, 16.3);
part("diffusers", "painted_smooth.1");
for (let y of [-12.84, -8.99, 11.5, 15.38])
  for (let x of [264.25, 274.65, 285.05, 295.45]) box(x, y + 0.075, 15.92, x + 10.03, y + 0.34, 15.959);
part("escalator-cheeks", "metal_sheet.1");
for (const [x, X, y, h, H] of [
  [260, 245, -5.8, G, M],
  [245, 260, -2.9, M, D + 0.14],
  [257, 278, 2.7, D + 0.14, R],
]) {
  for (let d of [y + 0.085, y + 2.42]) {
    let slope = (u) => h + ((u - x) * (H - h)) / (X - x);
    slab(
      rect(Math.min(x, X) + 0.04, d, Math.max(x, X) - 0.04, d + 0.105),
      (u) => slope(u) + 0.023,
      (u) => slope(u) + 0.82,
    );
  }
}
part("seat-feet", dark);
for (let x of [268, 277, 304])
  for (let y of [-12.9, 13]) for (let k of [0.24, 2.58]) box(x + k, y + 0.09, G + 0.002, x + k + 0.15, y + 0.64, G + 0.385);
part("landing-combs", "painted_smooth.3", "inferred: contrasting comb plates at the three escalator landings");
for (let [x, y, h, dir] of [
  [260, -5.8, G, 1],
  [245, -5.8, M, -1],
  [245, -2.9, M, -1],
  [260, -2.9, D + 0.14, 1],
  [257, 2.7, D + 0.14, -1],
  [278, 2.7, R, 1],
]) {
  const u = x + dir * 0.2;
  box(Math.min(x, u) + 0.008, y + 0.1, h + 0.001, Math.max(x, u) - 0.008, y + 2.5, h + 0.012);
}
part("frame-bases", dark, "inferred: dark plinths on the hall uprights");
for (const x of [238, 242, 263, 268, 273, 278, 282, 305, 311, 315])
  for (const y of [-16.2, 16.4]) rail([x, y, G + 0.004], [x, y, G + 0.35], 0.52, 6);
part("inset-handrails", slate);
for (const y of [-6.13, 0.17]) rail([245, y, M + 1.13], [260, y, M + 1.13], 0.063);

console.log(
  "total",
  raw.volumes.reduce((s, v) => s + v.triangles.length, 0),
);

// Fixture centres in the same station coordinates as the surrounding solids.
// Downlights keep the island and storefront wash below their slabs.
raw.lights = [];
// Move the grid row clear of the lift doors wherever it crosses a shaft.
const gridY = (x, y) => y >= 7.01 && y <= 10.5 && liftStarts.some((u) => x >= u && x <= u + 3.7) ? 5.8 : y;
function lamp(x, y, z, energy, range_m, cone_deg, zone, rgb = [255, 232, 204]) {
  raw.lights.push({
    at: [round(x - 420), round(y - 26), round(z - base)], energy, range_m, rgb,
    ...(cone_deg ? { cone_deg } : {}),
    ev: "inferred: " + zone + ", approximate lighting design, no photometric survey",
  });
}
for (const y of [-12.84, -8.99, 11.5, 15.38])
  for (const x of [264.25, 274.65, 285.05, 295.45])
    lamp(x + 5.015, y + 0.21, 15.62, 6.4, 16, 70, "hall diffuser");
for (const x of [241, 251, 261, 310, 316])
  for (const y of [-11, 2, 14])
    lamp(x, y, 15.45, 4.2, 14, 63, "gallery and lobby");
for (const x of [241, 254])
  for (const y of [-12, 4, 15]) lamp(x, y, 10.48, 2.4, 8, 65, "mezzanine soffit");
for (const x of [273, 281.4, 289.8]) lamp(x, 24.1, 11.2, 2, 7, null, "entry fascia wash");
for (const angle of seq(6, i => i * tau / 6))
  lamp(A + 6 * Math.cos(angle), B + 6 * Math.sin(angle), 12.6, 1.3, 10, null, "light column accents", [234, 244, 255]);
for (let x = 44; x < 400; x += 13)
  for (const y of [-5.2, 8.2])
    if (Math.hypot(x - A, y - B) > 10) lamp(x, gridY(x, y), 24.6, 5.2, 12, 66, "bus island lighting", [255, 244, 225]);
for (const [start, end] of [[36, 98], [115, 208]]) {
  for (let x = start + 5; x < end; x += 11) {
    for (const y of [-12.8, 15.3]) lamp(x, y, 10.33, 2.3, 9, 68, "retail arcade");
    for (const y of [-6, 9]) lamp(x, gridY(x, y), 15.65, 2.1, 8, 66, "western gallery");
  }
}
for (let x = 352; x < 423; x += 14)
  for (const y of [-9, 10]) lamp(x, y, x < 409 ? 10.2 : 15.4, 8, 18, 66, "east plaza canopy");

// Low-output accents on the upper landing, entrance soffit and island.
for (const x of [243, 256, 268, 280, 306])
  for (const y of [-5, 7]) lamp(x, y, 14.1, 0.5, 9, null, "soffit accent", [255, 241, 224]);
for (const x of [223, 326, 338])
  for (const y of [-13, -3, 7, 17]) lamp(x, y, 14.5, 2.6, 16, null, "street passage wash", [246, 249, 255]);
for (const f of bays) {
  const [x, y] = xy(f.geometry.coordinates);
  lamp(x, y > 0 ? 12.7 : -9.4, 21.7, 0.32, 5, null, "wayfinding accent", [255, 249, 235]);
}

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

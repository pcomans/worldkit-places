// Bridge step S4: the lidar points within CORRIDOR m of the lower deck's ways (and the decks over them), for the
// own-surface reader (surf.py). Read only: the place's map, its point cloud (data/point-cloud) and the harness's own
// readers (the harness checkout given), so the plan metres and the lines are the build's.
//
//   node extract.mjs <harness checkout> <place.json> <out folder> [--ways-only]
// Writes <out>/pts.f32 (x, y, z, class per point, float32, plan metres; withheld and noise left out as the derive step
// does) and <out>/ways.json ({ key: { line [[x, y]...], digest (decks.mjs lineDigest), length_m, stations [s...]
// (decks.mjs stationsOf), tags, in_place [bool per station] } }), and prints what it read.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const WAYS_ONLY = process.argv.includes("--ways-only");
// --all-decks (round 3, the hidden rule on the survey's extent): every way the place's decks files measure, points
// of the deck and ground classes (17, 2) only, within CORRIDOR of each: what the measurement of the decks' real
// extent and of the hidden rule's flips reads (world-harness-data/world-test-plan/bridge-s4-hidden/).
const ALL_DECKS = process.argv.includes("--all-decks");
const [H, placePath, OUT] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!H || !placePath || !OUT) throw new Error("usage: node extract.mjs <harness> <place.json> <out folder>");
const lib = (f) => import(join(H, "pipeline/lib", f));
const { loadPlace } = await lib("place.mjs");
const { readOsmFeatures } = await lib("osm.mjs");
const { createProjection } = await lib("projection.mjs");
const { findSources, readEpt, eptNodeBounds, readEptBinary, readLas, planTransform, eptDatumOf } = await lib("point-cloud.mjs");
const { readAsDrawn } = await lib("passages.mjs");
const { placeLand } = await lib("piers.mjs");
const { lineDigest, stationsOf } = await lib("decks.mjs");
const { pointInMultiPolygon } = await lib("geometry.mjs");
const { squareOfPoints } = await lib("world-tree.mjs");
const { NOISE_CLASSES } = await lib("roof-heights.mjs");

// The eastbound lower route, on-ramp to the covered stretch (PLAN.md section 2), and the ways over it (their tops).
export const LOWER = ["w468201421", "w661905443", "w739661211", "w50690291", "w661905446", "w179235221", "w52721870", "w50691047", "w52527662", "w1034687989"];
export const UPPER = ["w1343738800", "w8921938", "w23874736", "w11415208", "w497579295", "w839972873"];
// Ways beside the route that meet it (2026-12-10, the lead's item 3): the ramp w179235237 from the lower deck's node at
// w739661211/w50690291 to w661905445's end, drawn as a ground road 12.3 m under that node.
export const SIDE = ["w179235237", "w661905445"];
const CORRIDOR = 20; // m each side of a line kept (the reader looks 16 m across)
const CELL = 10;

const place = loadPlace(placePath);
const projection = createProjection(place.origin);
const mapFeatures = [...readOsmFeatures(place.osm, projection)];
const { land: clip } = placeLand(place, projection, mapFeatures, placePath);
const features = readAsDrawn(mapFeatures, clip).features;
const byKey = new Map(features.filter((f) => f.line).map((f) => [f.source_key, f]));
const ways = {};
const allDeckKeys = () => {
  const keys = new Set();
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name === "decks.json") for (const x of JSON.parse(readFileSync(f, "utf8")).decks) keys.add(x.source_key); } };
  walk(join(dirname(placePath), "world"));
  return [...keys].sort();
};
for (const key of ALL_DECKS ? allDeckKeys() : [...LOWER, ...UPPER, ...SIDE]) {
  const f = byKey.get(key);
  if (!f) throw new Error(`the map as the build reads it has no way ${key}`);
  const st = stationsOf(f.line);
  ways[key] = { line: f.line, digest: lineDigest(f.line), length_m: st.at(-1).s, stations: st.map((x) => x.s), in_place: st.map((x) => pointInMultiPolygon(x.p, clip)),
    // its folder's square: the smallest holding its line on the outline (docs/DECKS.md, A hand deck profile)
    square: squareOfPoints(projection, st.map((x) => x.p).filter((p) => pointInMultiPolygon(p, clip))), tags: f.tags, role: LOWER.includes(key) ? "lower" : UPPER.includes(key) ? "upper" : SIDE.includes(key) ? "side" : "deck" };
}
if (WAYS_ONLY) {
  mkdirSync(OUT, { recursive: true });
  const old = JSON.parse(readFileSync(join(OUT, "ways.json"), "utf8"));
  writeFileSync(join(OUT, "ways.json"), JSON.stringify({ ...old, ways }));
  for (const [k, w] of Object.entries(ways)) console.log(k, w.square, w.digest);
  process.exit(0);
}
// 10 m cells within CORRIDOR of any line
const cells = new Set();
const ck = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
for (const w of Object.values(ways)) {
  const L = w.line;
  for (let i = 1; i < L.length; i += 1) {
    const d = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
    for (let s = 0; s <= d + 1e-9; s += 2) {
      const t = d ? s / d : 0;
      const x = L[i - 1][0] + t * (L[i][0] - L[i - 1][0]), y = L[i - 1][1] + t * (L[i][1] - L[i - 1][1]);
      for (let dx = -CORRIDOR; dx <= CORRIDOR; dx += CELL / 2) for (let dy = -CORRIDOR; dy <= CORRIDOR; dy += CELL / 2) cells.add(ck(x + dx, y + dy));
      bx0 = Math.min(bx0, x - CORRIDOR - CELL); by0 = Math.min(by0, y - CORRIDOR - CELL); bx1 = Math.max(bx1, x + CORRIDOR + CELL); by1 = Math.max(by1, y + CORRIDOR + CELL);
    }
  }
}
const folder = join(dirname(placePath), "data", "point-cloud");
const src = findSources(folder);
if (src.tiles.length) throw new Error(`${folder}: ${src.tiles.length} LAS/LAZ tiles; this reader reads the EPT only (the place's record has none)`);
const ept = readEpt(src.ept.path);
const datum = eptDatumOf(placePath, folder);
const t = planTransform(ept.srs.wkt, datum.horizontal, projection, { min: [ept.bounds[0] - 1, ept.bounds[1] - 1], max: [ept.bounds[3] + 1, ept.bounds[4] + 1] }, src.ept.path);
const noise = new Set(NOISE_CLASSES);
let buf = new Float32Array(1 << 24), n = 0, read = 0, dropped = 0, nodes = 0;
const o = [0, 0];
const visit = (p) => {
  read += 1;
  if (p.withheld || noise.has(p.cls)) { dropped += 1; return; }
  if (ALL_DECKS && p.cls !== 17 && p.cls !== 2) return;
  t.toPlan(p.x, p.y, o);
  if (o[0] < bx0 || o[0] > bx1 || o[1] < by0 || o[1] > by1 || !cells.has(ck(o[0], o[1]))) return;
  if (n * 4 + 4 > buf.length) { const b = new Float32Array(buf.length * 2); b.set(buf); buf = b; }
  buf[n * 4] = o[0]; buf[n * 4 + 1] = o[1]; buf[n * 4 + 2] = p.z; buf[n * 4 + 3] = p.cls; n += 1;
};
// a node is read when its box, in the plan, meets the corridors' box (its corners through the same transform)
const started = performance.now();
for (const node of src.ept.nodes) {
  const b = eptNodeBounds(ept, node.key);
  const cs = [[b.min[0], b.min[1]], [b.max[0], b.min[1]], [b.min[0], b.max[1]], [b.max[0], b.max[1]]].map(([x, y]) => [...t.toPlan(x, y, [0, 0])]);
  const [nx0, ny0, nx1, ny1] = [Math.min(...cs.map((c) => c[0])), Math.min(...cs.map((c) => c[1])), Math.max(...cs.map((c) => c[0])), Math.max(...cs.map((c) => c[1]))];
  if (nx1 < bx0 || nx0 > bx1 || ny1 < by0 || ny0 > by1) continue;
  // and meets a corridor cell somewhere (coarse: any cell inside its box)
  let meets = false;
  for (let x = Math.floor(nx0 / CELL); x <= Math.floor(nx1 / CELL) && !meets; x += 1) for (let y = Math.floor(ny0 / CELL); y <= Math.floor(ny1 / CELL); y += 1) if (cells.has(`${x},${y}`)) { meets = true; break; }
  if (!meets) continue;
  nodes += 1;
  if (ept.dataType === "laszip") await readLas(node.path, () => visit);
  else readEptBinary(node.path, ept, visit);
}
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "pts.f32"), Buffer.from(buf.buffer, 0, n * 16));
writeFileSync(join(OUT, "ways.json"), JSON.stringify({ place: place.id, harness: H, point_cloud: folder, ept_nodes_read: nodes, points_read: read, points_kept: n, ways }));
console.log(`${nodes} of ${src.ept.nodes.length} EPT nodes read, ${read} points, ${dropped} withheld/noise, ${n} kept within ${CORRIDOR} m of ${Object.keys(ways).length} ways (${((performance.now() - started) / 1000).toFixed(1)} s)`);
for (const [k, w] of Object.entries(ways)) console.log(k, w.role, w.tags.highway, `layer ${w.tags.layer ?? 0}`, w.tags.bridge ? "bridge" : w.tags.tunnel ? "tunnel" : "", `${w.length_m.toFixed(1)} m`, w.digest, `in place ${w.in_place.filter(Boolean).length}/${w.in_place.length}`);

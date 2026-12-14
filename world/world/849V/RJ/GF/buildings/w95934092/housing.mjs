// From a harness checkout: node /path/to/housing.mjs w95934092 > /tmp/building.json
// Keep this recipe and instances.json together. The normal build only reads building.json.
// Coordinates are metres along e0, left of e0, above the joined base. Each wall
// feature has a local center and unit tangent. Grade samples are offsets from
// the same base. These design inputs contain no imagery or terrain raster.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const { rowHousing } = await import(resolve("tools/lib/row-housing.mjs"));
export const instances = JSON.parse(readFileSync(new URL("./instances.json", import.meta.url)));
const rnd = (x) => +x.toFixed(4),
  xy = (p) => p.slice(0, 2),
  delta = (a, b) => xy(b).map((x, i) => x - a[i]);
const pale = "painted_smooth.0",
  grey = "wood_siding.4",
  cream = "painted_smooth.1",
  peach = "painted_smooth.3",
  blue = "painted_smooth.8",
  green = "painted_smooth.9",
  slate = "metal_sheet.2",
  tile = "painted_smooth.7",
  brown = "smooth_panel.8",
  glass = "glass.0";

export function assemble(r) {
  const { id, key, eave, peak, ring } = r,
    roofs = [];
  const gate = r.type === "carport-row",
    fish = r.type === "garage-wings",
    court = r.type === "stepped-row",
    salmon = r.finish === "peach";
  const wall = fish || court ? (salmon ? pale : cream) : grey,
    lower = salmon ? peach : wall,
    cap = fish ? (salmon ? tile : brown) : court || gate ? brown : slate;
  const ev =
      "inferred: " + id + " dated references, reprojected source wall stations, heights adapted to joined ground",
    guess = "guess: " + id + " approximate trim, finish and hidden detail";

  // The carport site has a surveyed ridge offset. Other rows follow their
  // own section centers, garage wings use the stored hip triangulation.
  const offset = r.ridge_override;
  const mesh = r.roof;
  const lo = Math.min(...mesh.flat().map((p) => p[2])),
    hi = Math.max(...mesh.flat().map((p) => p[2]));
  const H = rnd(eave - 0.105),
    split = rnd(H * 0.49);
  const roofPoint = ([x, y, h]) => {
    if (gate) {
      if (h === hi) y = offset.v;
      h = peak - offset.rear_grade * Math.abs(y - offset.v);
    } else h = eave + ((h - lo) / (hi - lo)) * (peak - eave);
    return [x, y, h];
  };
  const plan = r.house ?? ring;
  const groundPlan = plan.map((p) => p.slice());
  if (fish)
    for (const i of [0, 1, 4, 5]) {
      groundPlan[i][1] += 0.2;
      groundPlan[i][0] += i === 0 || i === 4 ? 0.019 : -0.019;
    }
  if (court) for (let i = 8; i < 24; i++) groundPlan[i][1] -= 0.3;
  const measured = "inferred: B23 survey height profile over prior sectional triangulation, estimated eave trim";
  if (r.sections) {
    const parts = r.sections;
    for (const [i, j, l, r] of parts) {
      const vs = mesh.slice(i, j).flat().map(roofPoint);
      const y0 = Math.min(...vs.map((p) => p[1])),
        y1 = Math.max(...vs.map((p) => p[1])),
        zt = Math.max(...vs.map((p) => p[2])),
        ym = gate ? offset.v : (y0 + y1) / 2;
      const front = eave,
        rear = gate ? peak - offset.rear_grade * (y1 - ym) : eave;

      roofs.push({
        id: "roof" + i,
        span: [l, r],
        profile: [
          [y0, front],
          [ym, zt],
          [y1, rear],
        ],
      });
    }
  } else if (fish) {
    // The imported hip net has vertical gablet faces at the two front ridge stops.
    const tops = mesh.map((t) => t.map(roofPoint)),
      uniq = [];
    const index = tops.map((T) =>
      T.map((p) => {
        let k = uniq.findIndex((q) => Math.hypot(...delta(p, q)) < 0.001);
        if (k < 0) {
          k = uniq.length;
          uniq.push(p);
        }
        return k;
      }),
    );
    // Restore the two upright gablet faces. The top return leans back slightly.
    const fixed = index.map((T) => T.map((k) => uniq[k]));
    const point = (k) => uniq[k];
    for (const [a, b, c] of [
      [1, 5, 7],
      [14, 18, 23],
    ]) {
      const L = point(a),
        Q = point(b),
        M = point(c);
      M[1] += 0.08;
      fixed.push([L, Q, M]);
    }
    fixed.splice(4, 1, [point(6), point(7), point(1)], [point(6), point(1), point(0)]);

    roofs.push({ id: "roof", triangles: fixed, faces: 2, side: salmon ? peach : cream });
  } else roofs.push({ id: "roof", triangles: mesh.map((t) => t.map(roofPoint)), side: pale });
  const stairs = r.stairs.map((s) => ({
    ...s,
    landing_depth_m: Math.min(s.landing_depth_m, ring[2][1] - s.frame[0][1] - s.risers * s.going_m - 0.013),
  }));
  return rowHousing({
    key: { map_id: key, snapshot: "2026-11-17" },
    written: {
      model: "codex",
      date: "2026-12-13",
      description: "Treasure Island housing, reprojected family study with estimated finishes, revision 1",
    },
    base: r.base,
    ring: r.outline,
    plan,
    groundPlan,
    wall_m: H,
    split_m: split,
    roofs,
    features: r.features.map((o) =>
      o.kind === "screens"
        ? { ...o, depth_m: Math.min(o.depth_m, 1.32), height_m: Math.min(o.height_m, 1.68) }
        : o,
    ),
    carports: r.carports,
    stairs,
    vents: r.vents.map(roofPoint),
    evidence: { walls: ev, trim: guess, roof: measured },
    swatches: {
      upper: wall,
      lower,
      trim: pale,
      roof: cap,
      gable: pale,
      metal: slate,
      glazing: glass,
      screen: court ? cream : grey,
      entry: r.entry === "green" ? green : salmon || court ? brown : blue,
      garage: salmon ? "painted_smooth.3" : "metal_sheet.1",
      shutter: peach,
    },
  });
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const input = instances.find((x) => x.key === process.argv[2]);
  assert(input, "supply a housing map id: " + instances.map((x) => x.key).join(", "));
  console.log(JSON.stringify(assemble(input), null, 1));
}

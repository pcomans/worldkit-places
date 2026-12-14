// From the harness checkout, run node /path/to/grid.mjs > new-building.json
// and compare to the file alongside this script. No photo files are needed.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(import.meta.url);
const stamp = "grid.mjs sha256:" + createHash("sha256").update(readFileSync(script)).digest("hex");
const lib = (name) => import(resolve("pipeline/lib/" + name + ".mjs"));
const { buildingMassing } = await lib("building-massing");
const { readBuildingFile, fitCheck } = await lib("building-file");

export function grid(file) {
  const width = file.fit.outline.lengths_m[0];
  const white = "painted_smooth.0";
  const round = (x) => +x.toFixed(6);
  const ev = "inferred: profile widths, depths and divisions estimated from September 2026 glazing and structural grid, scaled to 8–28 m";
  const drafts = [];
  function face(id, x1, x2, z1, z2, depth, swatch) {
    const polygon = [[x1, -depth], [x2, -depth], [x2, 0], [x1, 0]].map(pt => pt.map(round));
    drafts.push({ id, kind: "prism", plan: { polygon }, z: [round(z1), round(z2)], swatch, ev });
  }
  const tiers = [8.47, 13.22, 18.12, 23.02, 27.77];
  for (let i = 0; i < 4; i++) {
    const lo = tiers[i];
    for (const [j, offset] of [1.04, 2.16, 3.18, 3.83].entries()) {
      face("rail_" + i + "_" + j, 0, width, lo + offset - .043, lo + offset + .043, .068, "frame.1");
    }
    if (i) face("floor_" + i, 0, width, lo - .16, lo + .16, .125, white);
  }
  for (const [i, [u, w]] of [[.043, .29], [.27, .085], [.47, .085], [.742, .34], [.98, .34]].entries()) {
    face("upright_" + i, u * width - w / 2, u * width + w / 2, 8.47, 27.77, w > .12 ? .155 : .09, w > .12 ? white : "frame.1");
  }

  // The frame attaches to the face of the full-depth glazing. Build its
  // applied profiles as one solid using the original November plan.
  const input = readBuildingFile({ ...file, volumes: drafts }, "grid");
  const outline = [[-2241.716, -3864.515], [-2232.154, -3874.671], [-2229.434, -3871.974], [-2239.075, -3862.018]];
  const fitted = fitCheck(input, { ...file.key, outline, members: ["w1410037753", "w1410037754", "w1505735165"], stands_on: "ground" });
  const m = buildingMassing(input, fitted);
  const vertices = m.positions.map(([u, v, h]) => [round(u), round(v), round(h - file.fit.base.elevation_m)]);
  const triangles = [], parts = [];
  for (const swatch of [white, "frame.1"]) {
    const first = triangles.length;
    triangles.push(...m.triangles.filter((_, i) => m.swatch[i] === swatch));
    if (swatch !== white) parts.push({ id: "fine_rails", swatch, ranges: [[first, triangles.length - first]] });
  }
  return { id: "grid", kind: "solid", far: "none", swatch: white, ev, vertices, triangles, parts, made_by: stamp };
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  const file = JSON.parse(readFileSync(new URL("./building.json", import.meta.url)));
  file.volumes = file.volumes.filter(v => v.id !== "grid");
  file.volumes.push(grid(file));
  console.log(JSON.stringify(file, null, 1));
}

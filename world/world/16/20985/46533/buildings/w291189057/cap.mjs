// An eight-plane metal roof with a small ball vent. Run from the
// harness root with node path/to/cap.mjs > preview.json.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
const script = fileURLToPath(import.meta.url);
export function cap(centre, radius, lo, top, sides = 8) {
  const vertices = [], triangles = [];
  // A single closed surface including the crown vent. Its far plan keeps
  // the roof over the lantern without ever extending onto the gallery.
  const profile = [[radius, lo], [radius, lo + .05], [.074, top - .192], [.074, top - .167], [.105, top - .117], [.105, top - .063], [.063, top - .016]];
  for (const [r, h] of profile) {
    for (let i = 0; i < sides; i++) {
      const angle = (i + .5) * 2 * Math.PI / sides;
      vertices.push([centre[0] + r * Math.cos(angle), centre[1] + r * Math.sin(angle), h].map(x => +x.toFixed(6)));
    }
  }
  for (let i = 1; i < sides - 1; i++) triangles.push([0, i + 1, i]);
  for (let j = 1; j < profile.length; j++) {
    for (let i = 0; i < sides; i++) {
      const a = sides * (j - 1) + i, b = sides * (j - 1) + (i + 1) % sides;
      triangles.push([a, b, a + sides], [b, b + sides, a + sides]);
    }
  }
  const pole = vertices.length;
  vertices.push([...centre, top]);
  for (let i = 0; i < sides; i++) triangles.push([pole - sides + i, pole - sides + (i + 1) % sides, pole]);
  return { id: "cap", kind: "solid", swatch: "painted_smooth.7", far: "plan",
    made_by: "cap.mjs sha256:" + createHash("sha256").update(readFileSync(script)).digest("hex"),
    ev: "inferred: published 25 ft tower height and National Register pyramidal copper roof with ball vent, scaled to lantern",
    vertices, triangles };
}
if (process.argv[1] && resolve(process.argv[1]) === script) {
  const object = JSON.parse(readFileSync(new URL("./building.json", import.meta.url)));
  const c = object.volumes.find(v => v.id === "lantern").centre;
  object.volumes = object.volumes.filter(v => v.id !== "cap");
  object.volumes.push(cap(c, 1.39, 7.03, 7.62));
  console.log(JSON.stringify(object, null, 1));
}

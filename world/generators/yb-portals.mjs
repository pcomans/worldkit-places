// Each vertical member must be stationed on the way carrying its centre.
// The origin is the shared node. Positive out lies on the approach.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export function portalMembers() {
  const python = process.env.WK_PYTHON;
  if (!python) throw Error("Set WK_PYTHON to the Blender Python executable");
  const script = fileURLToPath(new URL("./yb-portals.py", import.meta.url));
  const model = JSON.parse(execFileSync(python, ["-B", script], { encoding: "utf8" }));
  const approach = {}, bore = {};
  for (const end of ["east", "west"]) {
    approach[end] = [];
    bore[end] = [];
    for (const part of model[end]) {
      (part.out < 0 ? bore : approach)[end].push(part);
    }
  }
  return { approach, bore };
}

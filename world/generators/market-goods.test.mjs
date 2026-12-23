// Run with node market-goods.test.mjs <harness checkout>.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { marketGoods } from "./market-goods.mjs";

if (!process.argv[2]) throw Error("Pass the harness checkout for the solid checks");
const { closedSolidFaults } = await import(pathToFileURL(resolve(process.argv[2], "pipeline/lib/solid-checks.mjs")));
assert.equal(Object.keys(marketGoods).length, 12);
for (const [name, shells] of Object.entries(marketGoods)) {
  const heights = shells.flatMap(s => s.vertices.map(p => p[2]));
  assert.equal(Math.min(...heights), 0, name + " must sit on its base");
  assert.ok(Math.max(...heights) < .422, name + " exceeds the shelf clearance");
  for (const {vertices, triangles} of shells)
    assert.deepEqual(closedSolidFaults({positions: vertices, triangles}), [], name);
}

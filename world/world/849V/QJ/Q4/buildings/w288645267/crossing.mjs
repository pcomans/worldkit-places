// From the harness checkout run node /path/to/crossing.mjs w288645267 > building.json
// Keep this authoring recipe and instances.json beside the first shelter.
// The normal place build reads only the resulting v1 building files.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const { forkedShelter } = await import(resolve("tools/lib/forked-shelter.mjs"));
export const instances = JSON.parse(readFileSync(import.meta.dirname + "/instances.json"));

export function assemble({ key, footing_m, ring, bays, height_m, top_m, survey }) {
  const ground = Number((top_m - height_m).toFixed(6));
  const feet_m = [footing_m ?? ground, ...Array(bays).fill(ground)];
  const base = {
    elevation_m: Math.min(...feet_m),
    ev: footing_m == null ? "measured: joined roof datum less mapped height" :
      "inferred: first post extends below the 3.42 m low terrain bound. Roof datum retained.",
  };
  return forkedShelter({
    key: { map_id: key, snapshot: "2026-11-17" },
    written: {
      model: "gpt-6.3-astra", date: "2026-12-13",
      description: "The Crossing at East Cut. Two and three bay shelters. White membrane and painted metal inferred from January 2023 through September 2026 street views.",
    },
    ring, bays, top_m, base, feet_m, survey,
  });
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const input = instances.find((x) => x.key === process.argv[2]);
  assert(input, "supply one shelter map id");
  console.log(JSON.stringify(assemble(input), null, 1));
}

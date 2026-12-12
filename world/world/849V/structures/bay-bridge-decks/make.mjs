// The Bay Bridge's decks at their real widths, as one structure file (Board msg_5882fb32, was Linear PHP-141;
// bridge-finish-plan S7, the owner's 2026-12-09 answer Q5 "A1 width/offset: phase 1"). Roadways only: the
// slabs' widths, nothing else; the heights stay the build's plan (docs/STRUCTURES.md).
//
//   node make.mjs <harness checkout> <place.json>
//
// Reads the place's map with the harness's own reader (the lines and their digests are the build's). Each
// roadway's width is the roadway width (item 51, curb to curb) of the US National Bridge Inventory record whose
// structure it lies on (FHWA NBI 2025, California file CA25.txt, the file pinned in docs/DECKS.md, The inventory
// of structures); a record over two levels or two decks gives both, so one deck is half of it. See notes.md.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const [H, placePath] = process.argv.slice(2);
if (!H || !placePath) throw new Error("usage: node make.mjs <harness checkout> <place.json>");
const lib = (f) => import(join(H, "pipeline/lib", f));
const { readOsmFeatures } = await lib("osm.mjs");
const { createProjection } = await lib("projection.mjs");
const { lineDigest } = await lib("decks.mjs");
const place = JSON.parse(readFileSync(placePath, "utf8"));
const projection = createProjection(place.origin);
const features = [...readOsmFeatures(join(dirname(placePath), "data", "world.osm.pbf"), projection)];
const lineOf = (key) => {
  const f = features.find((x) => x.source_key === key);
  if (!f) throw new Error(`${key}: not in the place's map`);
  return f.line;
};
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
// Metres along a way's line to its node shared with another way (a station of the plan: a node shared with another deck way).
const alongTo = (key, other) => {
  const line = lineOf(key);
  const nodes = new Set(lineOf(other).map((p) => `${p[0]},${p[1]}`));
  let s = 0;
  for (let k = 0; k < line.length; k += 1) {
    if (k) s += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
    if (nodes.has(`${line[k][0]},${line[k][1]}`)) return round(s);
  }
  throw new Error(`${key} shares no node with ${other}`);
};
const lengthOf = (key) => lineOf(key).slice(1).reduce((n, q, k) => n + Math.hypot(q[0] - lineOf(key)[k][0], q[1] - lineOf(key)[k][1]), 0);
const way = (key, s) => ({ key, line_digest: lineDigest(lineOf(key)), ...(s ? { s } : {}) });

// The records (NBI 2025, CA25.txt; item 8 structure number, item 51 roadway width curb to curb, item 52 deck
// width out to out, item 28A lanes on it, item 49 length, item 27 year built).
const NBI = {
  "34 0003": "34 0003, the west span crossing (1936, 3140.5 m, 10 lanes on its two levels): roadway 35.4 m, deck 38.2 m",
  "34 0004F": "34 0004F, the island's west viaduct (1936, 80 m, 5 lanes): roadway 17.7 m, deck 19.4 m",
  "34 0004G": "34 0004G, the island's east viaduct (2007, 106.3 m, 5 lanes): roadway 17.7 m, deck 24 m",
  "34 0006": "34 0006, the east span (2013, 3512.3 m, 10 lanes on its two side-by-side decks): roadway 48 m, deck 50.2 m",
};
const WEST = 17.7; // 35.4 / 2: one level of 34 0003; 34 0004F's and 34 0004G's own 17.7 (58 ft)
const EAST = 24.0; // 48 / 2: one deck of 34 0006
// w237731428 (eastbound east span): its first 36 m are not drawn (hidden under the westbound, the build's
// rule), so it is borne from the station after; the on-ramp w329394287 joins it at a node, where two roadways meet.
const RAMP = alongTo("w237731428", "w329394287");
const roadway = (id, ways, width_m, ev) => ({ id, ways, width_m, u_m: 0, thickness_m: 1, clearance_m: 4.88, colour: "#5c6070", ev,
  ev_by: {
    u_m: "plain: on the map's line, as the build draws a deck",
    thickness_m: "plain: the build's own deck slab's 1 m (decks.mjs DECK_THICKNESS_M), unchanged",
    clearance_m: "seen: the design's 16 ft (4.88 m) headroom, published for the bridge's decks (as yb-tunnel's); read and listed only",
  } });
const body = {
  format: "world-harness/structure", version: 1, id: "bay-bridge-decks",
  note: "The Bay Bridge's road decks at their real widths, from the US National Bridge Inventory's roadway widths (curb to curb): the west span's two stacked levels and the island's viaducts 17.7 m each, the east span's two side-by-side decks 24 m each. Roadways only: the heights are the build's plan; the tunnel is yb-tunnel's. Ways without a record (the approaches on land, the ramps) keep the build's own width.",
  written: { model: "claude-opus-5-5", date: "2026-12-12", description: "FHWA National Bridge Inventory 2025, California (CA25.txt, SHA-256 6f9cf692...b465f5, fetched 2026-11-27): records 34 0003, 34 0004F, 34 0004G, 34 0006, matched to the map's ways by position, length and lane count; the map's ways (bridge:name San Francisco-Oakland Bay Bridge, lanes=5 each). See notes.md." },
  made_by: { script: "make.mjs", sha256: createHash("sha256").update(readFileSync(fileURLToPath(import.meta.url))).digest("hex") },
  roadways: [
    roadway("west-upper", [way("w8921938")], WEST, `inferred: the upper level of ${NBI["34 0003"]}; one level is half its roadway (the record's 10 lanes are 5 a level, as the map's lanes=5)`),
    roadway("west-lower", [way("w661905446"), way("w179235221")], WEST, `inferred: the lower level of ${NBI["34 0003"]}, half its roadway; w179235221 its 9 m on to the island's viaduct (${NBI["34 0004F"]})`),
    roadway("ybi-west-upper", [way("w23874736")], WEST, `measured: ${NBI["34 0004F"]}: the record's roadway width, the westbound upper road from the tunnel`),
    roadway("ybi-west-lower", [way("w52721870")], WEST, `inferred: ${NBI["34 0004F"]}: the eastbound lower road under it into the tunnel, as wide (the tunnel's own 17.7 m, yb-tunnel)`),
    roadway("ybi-east-upper", [way("w497579295", [36, 80])], WEST, `measured: ${NBI["34 0004G"]}: the record's roadway width, the westbound road into the tunnel; from 36 m (the ramp w1034687989 runs beside it at its height before) to its last station short of the tunnel's east face (80 m of 81.2: at 17.7 m its slab stood under the hill beside the face, 0.25 m², the build of harness e8962fd2)`),
    roadway("ybi-east-lower", [way("w52527662", [2, round(lengthOf("w52527662"))])], WEST, `inferred: ${NBI["34 0004G"]}: the eastbound lower road out of the tunnel under it, as wide (the tunnel's own 17.7 m); from its first station past the tunnel's east face (2 m: at 17.7 m its slab stood under the hill beside the face, 0.75 m², the build of harness e8962fd2)`),
    roadway("east-westbound", [way("w236348361"), way("w236348360")], EAST, `inferred: the westbound deck of ${NBI["34 0006"]}; one deck is half its roadway`),
    roadway("east-westbound-island", [way("w929579737", [56, 338])], EAST, `inferred: the westbound deck of ${NBI["34 0006"]} over the island (the record starts at the tunnel's east portal), half its roadway; between its two ramps (w322962944 beside it at its height to 54 m, w839972873 from 340 m)`),
    roadway("east-eastbound", [way("w237731428", [38, 210])], EAST, `inferred: the eastbound deck of ${NBI["34 0006"]}, half its roadway; from its first drawn station to where the on-ramp w329394287 comes beside it at its height (212 m)`),
    roadway("east-eastbound-on", [way("w237731428", [RAMP, round(lengthOf("w237731428"))])], EAST, `inferred: the eastbound deck of ${NBI["34 0006"]}, half its roadway; from the on-ramp w329394287's join on`),
  ],
  frame: { roadway: "west-upper", offset_m: 0, ev: "plain: the upper road's line (no parts read it)" },
  // A deck way the build draws through the roadways' strips at another height: the lower approach under the
  // upper deck's west end (w50690291).
  crosses: ["w50690291"], panels: {}, parts: [],
};
writeFileSync(join(HERE, "structure.json"), `${JSON.stringify(body, null, 1)}\n`);
console.log(`wrote structure.json: ${body.roadways.length} roadways; w237731428 split at ${RAMP} m`);

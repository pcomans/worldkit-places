// The Yerba Buena Island tunnel as one structure file (bridge step S5, slice 1: the closed bore), and the
// lower level's hand deck profile it needs (a level under another is planned from its profile).
//
//   node make.mjs <harness checkout> <place.json>
//
// Reads the place's map with the harness's own reader (the lines and their digests are the build's) and the
// lower level's two neighbours' hand profiles (world/generators/bay-bridge-lower-deck, bridge step S4). Writes structure.json beside
// it (made_by: this script's SHA-256) and ../../decks/w50691047/profile.json. See notes.md.
import { portalMembers } from "../../../../../../generators/yb-portals.mjs";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
const length = (l) => l.slice(1).reduce((n, q, k) => n + Math.hypot(q[0] - l[k][0], q[1] - l[k][1]), 0);
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

const UPPER = "w11415208"; // westbound, from the east portal
const LOWER = "w50691047"; // eastbound, from the west portal
const [upper, lower] = [lineOf(UPPER), lineOf(LOWER)];

// The lower level's profile: straight between its neighbours' profiled ends at the two portals (w52721870's last
// station, the west portal; w52527662's first, the east portal), each the upper road over it less 6.32 m (HAER CA-32
// sheet 20). Read from their files, so the three meet to the millimetre.
const profileOf = (square, key) => JSON.parse(readFileSync(join(HERE, "../../../../..", square, "decks", key, "profile.json"), "utf8"));
const west = profileOf("16/20983/46533", "w52721870").stations.at(-1);
const east = profileOf("16/20984/46534", "w52527662").stations[0];
if (Math.abs(west[0] - length(lineOf("w52721870"))) > 0.01 || east[0] !== 0) throw new Error("the neighbours' profiles do not end at the tunnel's portals");
const L = length(lower);
const stations = [];
for (let s = 0; s < L - 1; s += 2) stations.push(s);
stations.push(round(L));
const profile = {
  format: "world-harness/deck-profile", version: 1, way: LOWER, line_digest: lineDigest(lower),
  sources: [`Bridge step S5, 2026-12-10: written by world/12/1311/2908/structures/yb-tunnel/make.mjs, straight between the lower road's heights at the tunnel's two portals in its neighbours' profiles (w52721870 at its end, ${west[1]}; w52527662 at its start, ${east[1]}), each the upper road over it less 6.32 m (HAER CA-32 sheet 20, scaled). Nothing of the lower road in the tunnel is read: the survey sees the hill.`],
  stations: stations.map((s) => {
    const z = round(west[1] + ((east[1] - west[1]) * s) / L, 2);
    if (s === 0) return [0, z, "seen", `the tunnel's west portal: w52721870's last station (${west[3].slice(0, 60)}...)`];
    if (s === round(L)) return [s, z, "seen", `the tunnel's east portal: w52527662's first station (${east[3].slice(0, 60)}...)`];
    return [s, z, "guess", "in the tunnel: straight between the two portals' heights (the upper road's own plan straight between its ends, less 6.32 m)"];
  }),
};
const profileDir = join(HERE, "../../decks", LOWER);
mkdirSync(profileDir, { recursive: true });
writeFileSync(join(profileDir, "profile.json"), `${JSON.stringify(profile, null, 1)}\n`);

// The structure: one bore, two levels. Numbers below; each marked.
const WALL = 0.8;
const OUTER_WIDTH = 23.0; // the owner, 2026-12-09
const OUTER_HEIGHT = 18.0; // the owner, 2026-12-09
const SEP = 6.32; // upper top over lower top, HAER CA-32 sheet 20
const THICK = 0.4;
const INVERT = 1.0;
const ROOF = 1.0;
const CLEARANCE = 4.88; // 16 ft
const upperClear = round(OUTER_HEIGHT - SEP - THICK - INVERT - ROOF);
// The lower way runs about 3.3 m to the left of the upper's line (its plan, looking along the upper westbound):
// its slab is drawn under the upper's (u_m), the two decks stacked as they are. u_m is to the left along the
// roadway's own way (docs/STRUCTURES.md), and the lower way runs eastbound: the upper's line is to its left,
// so +3.3 (until 2026-12-10 -3.3, read to the frame's left by the tube and to the way's own by the drawn slab:
// the slab drawn 6.6 m off, through the shell's wall under the hill; the owner's review).
const lowerU = 3.3;
// replaces: the map's headwall each face's footprint holds (its stretch there cut; notes.md, The map's headwalls).
const portal = (ev, replaces, lo, hi) => ({ outline: [[lo, -9], [hi, -9], [hi, 15.4], [lo, 15.4]], depth: 1.0, replaces, colour: "#9e9a90", ev });
const body = {
  format: "world-harness/structure", version: 1, id: "yb-tunnel",
  note: "The Yerba Buena Island tunnel of the Bay Bridge: one bore, the westbound upper deck over the eastbound lower (bridge step S5, slice 1, the closed bore). Daylight portal rings and vaulted lining above the exposed lower framing.",
  written: { model: "GPT-6", date: "2026-12-28", description: "Portal widths fitted to mapped returns. The owner's one bore (2026-12-09: 160 m long, 23 m wide, 18 m high, both decks stacked, two portals), HAER CA-32 sheet 20's 6.32 m between the decks, the map's ways (their whole lengths: the faces' own stations are not known, so the bore runs the upper way's 170.5 m and its two openings take the rest), the 16 ft design headroom. See notes.md." },
  made_by: { script: "make.mjs", sha256: createHash("sha256").update(readFileSync(fileURLToPath(import.meta.url))).digest("hex") },
  roadways: [
    { id: "upper", ways: [{ key: UPPER, line_digest: lineDigest(upper) }], width_m: 17.7, u_m: 0, thickness_m: THICK, clearance_m: CLEARANCE, colour: "#55565a",
      ev: "guess: the upper deck's slab, five lanes with their shoulders (17.7 m, 58 ft) on the map's line, 0.4 m thick",
      ev_by: { clearance_m: "seen: the design's 16 ft (4.88 m) headroom, published for the bridge's decks; the map tags the bore maxheight 14 ft (4.27 m), the posted limit, which is a sign's margin under the structure's own room, so the structure's number stands (DESIGN 4.3: the one clearance rule reads the structure first)" } },
    { id: "lower", ways: [{ key: LOWER, line_digest: lineDigest(lower) }], width_m: 17.7, u_m: lowerU, thickness_m: THICK, clearance_m: CLEARANCE, colour: "#55565a",
      ev: "guess: the lower deck's slab as the upper's, under it: the map draws the lower way about 3.3 m to the side of the upper's line (u_m), the decks stack in the bore",
      ev_by: { clearance_m: "seen: the design's 16 ft (4.88 m) headroom; the map's maxheight 14 ft (4.27 m) is the posted limit, under it (as the upper's)" } },
  ],
  frame: { roadway: "upper", offset_m: 0, ev: "plain: the bore's axis on the upper road's line" },
  crosses: [], panels: {},
  parts: [{
    id: "bore", kind: "tube", s: [0, round(length(upper))], along: "upper",
    section: { kind: "box", inner_width_m: round(OUTER_WIDTH - 2 * WALL), wall_m: WALL, invert_m: INVERT },
    levels: [{ roadway: "lower", clear_m: 5.32 }, { roadway: "upper", clear_m: upperClear, top: { roof_m: ROOF } }],
    sides: { left: [{ s: [0, round(length(upper))], is: "wall" }], right: [{ s: [0, round(length(upper))], is: "wall" }] },
    ends: { start: { portal: portal("inferred: cast headwall from September 2026 approach, fitted around the existing bore", ["w643588094"], -13.34, 15.95) }, end: { portal: portal("inferred: west arch from May 2023 and September 2026 views, width from the mapped returns", ["w643588092"], -13.34, 15.65) } },
    colour: "#8f8b84", inner_colour: "#6e6a64",
    ev: "guess: a box for the bore's arch, 23 m wide and 18 m high overall (the owner, 2026-12-09), its walls 0.8 m, its invert and roof 1.0 m; the upper level's room the rest of the height",
    ev_by: { "levels.0.clear_m": "inferred: 5.32 m to the underside with exposed framing below, retaining the 4.88 m traffic envelope within HAER's 6.32 m separation" },
  }],
};
// September 2026 photographs show separate lighting arrangements for the
// tiled upper arch and the exposed steelwork under the upper floor.
const groups = new Map();
const porcelain = "#d3ceba", cement = "#9e9a90", metal = "#494b4a", lens = "#fff7d7";
let along = "upper";
function bar(name, size, colour, through_level, points) {
  const id = along + "-" + name;
  if (!groups.has(id)) groups.set(id, {
    kind: "bar", id, along, way: along === "upper" ? UPPER : LOWER,
    size_m: size, colour, through_level, paths: [],
    ev: "inferred: proportions and pitch fitted to the dated tunnel photographs in notes.md",
  });
  const part = groups.get(id);
  if (part.size_m.join() !== size.join() || colour !== part.colour) throw Error(id);
  part.paths.push(points.map(p => p.map(n => round(n))));
}
const span = (id, size, colour, through, a, b, u, z) =>
  bar(id, size, colour, through, [[a,u,z],[b,u,z]]);
const sides = [-1,1];
const end = length(upper);
function arch(s, lift = 0) {
  return Array.from({length: 33}, (_, k) => {
    const f = (k-16)/16;
    return [s,10.68*f,9.11-5.28*f*f+lift];
  });
}
const bays = 44;
for (let i=0; i<bays; i++) {
  const x = end*(i+0.5)/bays;
  bar("vault",[round(end/bays+0.04),0.16],porcelain,2,arch(x));
  if (i%4===0) bar("joint",[0.064,0.03],"#858176",1,arch(x,-0.086));
}
for (const s of [0,end]) {
  // Reveal and two raised concentric cast bands at each mouth.
  // The highest backing is needed only at the springings. Remove the
  // redundant crown behind the solid headwall so it clears the path.
  for (let n = 0; n < 7; n++) {
    const band = arch(s, 0.36 + 0.78*n);
    const runs = n === 6 ? [band.slice(0, 9), band.slice(-9)] : [band];
    for (const run of runs) bar("spandrel", [2.04, 0.86], cement, 2, run);
  }
  bar("ring-inner",[2.54,0.42],"#bcb5a9",2,arch(s,0.21));
  bar("shadow",[2.57,0.11],"#595853",2,arch(s,0.56));
  bar("ring-outer",[2.4,0.59],"#b3ac9e",2,arch(s,0.94));
}
// The roof fill is behind the common node, on the bore's own way.
const { bore } = portalMembers();
for (const [mouth, s, direction] of [["east", 0, 1], ["west", end, -1]]) {
  for (const [i, part] of bore[mouth].entries()) {
    const name = mouth + "-" + part.name + "-" + i;
    const station = s - direction * part.out, u = -direction * part.right;
    bar(name, part.size, part.colour, part.level,
        [[station, u, part.bottom], [station, u, part.top]]);
    groups.get("upper-" + name).ev = "inferred: Blender fill behind the parapet, height from the adjacent path and survey raster";
  }
}
for (const [level,road] of [["upper",upper],["lower",lower]]) {
  along=level;
  const hi=level==="upper", len=length(road);
  const count=Math.ceil(len/5);
  for(let i=0;i<count;i++){
    const a=i*len/count,b=(i+1)*len/count;
    for(const side of sides){
      span("walk",[1.65,0.2],cement,2,a,b,side*9.72,0.095);
      span("curb",[0.19,0.27],"#b7b3a7",2,a,b,side*8.91,0.125);
      span("edge",[0.16,0.014],"#f9f6e6",1,a,b,side*8.52,0.02);
      span("liner",[0.14,hi?4.1:4.86],hi?porcelain:"#a19b88",2,a,b,side*10.58,hi?2.02:2.43);
      span("service",[0.14,0.115],metal,1,a,b,side*10.45,3.24);
      span("channel",[0.36,0.16],metal,2,a,b,side*(hi?6.55:7.18),hi?7.01:5.09);
      if(hi)for(const d of [0.18,0.5,0.82]){
        const c=a+(b-a)*d;
        span("lamp",[0.24,0.11],lens,1,c-.26,c+.26,side*6.55,6.89);
      }
    }
    if(!hi){
      bar("beam",[0.41,0.33],metal,2,[[a,-10.5,5.17],[a,10.5,5.17]]);
      for(const u of [-7.18,-3.6,0,3.6,7.18]){
        span("stringer",[0.21,0.28],"#574f4a",1,a,b,u,5.19);
        span("fixture",[0.42,0.074],lens,1,a+1.88,a+2.4,u,5.02);
      }
    }
  }
  for(let a=1;a<len-3;a+=12)for(const u of [-5.13,-1.71,1.71,5.13])
    span("dash",[0.13,0.014],"#faf7e6",1,a,a+3,u,0.02);
}
// Leave the structural shell readable and keep each detail group on
// one line, as in the adjacent spans.
const shell = JSON.stringify(body, null, 1);
const details = Array.from(groups.values(), part => JSON.stringify(part)).join(",\n  ");
writeFileSync(join(HERE, "structure.json"), shell.replace(/\n ]\n}$/, `,\n  ${details}\n ]\n}\n`));
console.log(`wrote structure.json (bore s 0 to ${round(length(upper))} m, inner ${round(OUTER_WIDTH - 2 * WALL)} m, upper clear ${upperClear} m) and ${LOWER}'s profile (${stations.length} stations, ${west[1]} to ${east[1]})`);

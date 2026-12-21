// The Bay Bridge's decks at their real widths, as one structure file (Board msg_5882fb32, was Linear PHP-141;
// bridge-finish-plan S7, the owner's 2026-12-09 answer Q5 "A1 width/offset: phase 1"). Roadways and members; the heights stay the build's plan (docs/STRUCTURES.md).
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
// The upper deck's line beside a lower way: the signed distance (left of the lower way's direction positive, as a
// roadway's u_m: decks.mjs slabRows) from the lower way's line to the nearest upper line, every 5 m along it, its
// median to 0.05 m. The map draws each lower way about 3.3 m beside the upper's line; the decks stack (the photos,
// the tunnel file yb-tunnel's lower u_m 3.3), so the lower slab is drawn under the upper (the review of 2026-12-12).
const UPPER_LINES = ["w8921938", "w23874736", "w497579295", "w11415208"];
const besideUpper = (keys) => {
  const us = [];
  for (const key of keys) {
    const l = lineOf(key);
    for (let i = 1; i < l.length; i += 1) {
      const [a, b] = [l[i - 1], l[i]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
      for (let t = 0; t < len; t += 5) {
        const p = [a[0] + (t / len) * (b[0] - a[0]), a[1] + (t / len) * (b[1] - a[1])];
        let best = null;
        for (const u of UPPER_LINES.map(lineOf)) {
          for (let k = 1; k < u.length; k += 1) {
            const [c, e] = [u[k - 1], u[k]];
            const l2 = (e[0] - c[0]) ** 2 + (e[1] - c[1]) ** 2;
            const tt = Math.max(0, Math.min(1, ((p[0] - c[0]) * (e[0] - c[0]) + (p[1] - c[1]) * (e[1] - c[1])) / l2));
            const q = [c[0] + tt * (e[0] - c[0]), c[1] + tt * (e[1] - c[1])];
            const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
            if (!best || d < best.d) best = { d, q };
          }
        }
        if (best.d > 8) throw new Error(`${key}: no upper deck's line within 8 m at ${p.map(round)}: a lower way stacks under one`);
        us.push((best.q[0] - p[0]) * n[0] + (best.q[1] - p[1]) * n[1]);
      }
    }
  }
  us.sort((x, y) => x - y);
  return { u: Math.round(us[us.length >> 1] * 20) / 20, lo: round(us[0], 2), hi: round(us.at(-1), 2), n: us.length };
};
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
const roadway = (id, ways, width_m, ev, lower = false) => {
  const b = lower ? besideUpper(ways.map((w) => w.key)) : null;
  return { id, ways, width_m, u_m: b ? b.u : 0, thickness_m: 1, clearance_m: 4.88, colour: "#5c6070", ev,
  ev_by: {
    u_m: b ? `measured: under the upper deck's line, which lies ${b.lo} to ${b.hi} m beside this lower way's map line (left positive, ${b.n} points every 5 m, the median taken); the decks stack (the photos; yb-tunnel's lower u_m 3.3)` : "plain: on the map's line, as the build draws a deck",
    thickness_m: "plain: the build's own deck slab's 1 m (decks.mjs DECK_THICKNESS_M), unchanged",
    clearance_m: "seen: the design's 16 ft (4.88 m) headroom, published for the bridge's decks (as yb-tunnel's); read and listed only",
  } };
};
const body = {
  format: "world-harness/structure", version: 1, id: "bay-bridge-decks", geometry_budget: "unlimited",
  note: "The Bay Bridge's road decks at their real widths, from the US National Bridge Inventory's roadway widths (curb to curb): the west span's two stacked levels and the island's viaducts 17.7 m each, the east span's two side-by-side decks 24 m each. The heights are the build's plan; the tunnel is yb-tunnel's. Ways without a record (the approaches on land, the ramps) keep the build's own width.",
  written: { model: "GPT-6", date: "2026-12-14", description: "Bridge members from drawings, dated photographs and mapped axes in notes.md. Roads from FHWA National Bridge Inventory 2025, California (CA25.txt, SHA-256 6f9cf692...b465f5, fetched 2026-11-27): records 34 0003, 34 0004F, 34 0004G, 34 0006, matched to the map's ways by position, length and lane count; the map's ways (bridge:name San Francisco-Oakland Bay Bridge, lanes=5 each). See notes.md." },
  made_by: { script: "make.mjs", sha256: createHash("sha256").update(readFileSync(fileURLToPath(import.meta.url))).digest("hex") },
  roadways: [
    roadway("west-upper", [way("w8921938")], WEST, `inferred: the upper level of ${NBI["34 0003"]}; one level is half its roadway (the record's 10 lanes are 5 a level, as the map's lanes=5)`),
    roadway("west-lower", [way("w661905446"), way("w179235221")], WEST, `inferred: the lower level of ${NBI["34 0003"]}, half its roadway; w179235221 its 9 m on to the island's viaduct (${NBI["34 0004F"]})`, true),
    roadway("ybi-west-upper", [way("w23874736")], WEST, `measured: ${NBI["34 0004F"]}: the record's roadway width, the westbound upper road from the tunnel`),
    roadway("ybi-west-lower", [way("w52721870")], WEST, `inferred: ${NBI["34 0004F"]}: the eastbound lower road under it into the tunnel, as wide (the tunnel's own 17.7 m, yb-tunnel)`, true),
    roadway("ybi-east-upper", [way("w497579295", [36, round(lengthOf("w497579295"))])], WEST, `measured: ${NBI["34 0004G"]}: the record's roadway width, the westbound road into the tunnel; from 36 m (the ramp w1034687989 runs beside it at its height before)`),
    roadway("ybi-east-lower", [way("w52527662")], WEST, `inferred: ${NBI["34 0004G"]}: the eastbound lower road out of the tunnel under it, as wide (the tunnel's own 17.7 m)`, true),
    roadway("east-westbound", [way("w236348361"), way("w236348360")], EAST, `inferred: the westbound deck of ${NBI["34 0006"]}; one deck is half its roadway`),
    roadway("east-westbound-island", [way("w929579737", [56, 338])], EAST, `inferred: the westbound deck of ${NBI["34 0006"]} over the island (the record starts at the tunnel's east portal), half its roadway; between its two ramps (w322962944 beside it at its height to 54 m, w839972873 from 340 m)`),
    roadway("east-eastbound", [way("w237731428", [38, 210])], EAST, `inferred: the eastbound deck of ${NBI["34 0006"]}, half its roadway; from its first drawn station to where the on-ramp w329394287 comes beside it at its height (212 m)`),
    roadway("east-eastbound-on", [way("w237731428", [RAMP, round(lengthOf("w237731428"))])], EAST, `inferred: the eastbound deck of ${NBI["34 0006"]}, half its roadway; from the on-ramp w329394287's join on`),
  ],
  frame: { roadway: "west-upper", offset_m: 0, ev: "plain: the upper road's line" },
  // A deck way the build draws through the roadways' strips at another height: the lower approach under the
  // upper deck's west end (w50690291).
  crosses: ["w50690291","w237731428"], panels: {}, parts: [],
};
// Local dimensions are in metres. Each path uses station along its own map
// way, offset to the left of its drawn road, and height above its surface.
// Keep the road profile in the build. Survey and drawing fits are in notes.md.
const batches = new Map();
const steel = "#68787d", pale = "#aabbba", shadow = "#43545e";
const concrete = "#a59985", stone = "#c4b9a6", white = "#e9eeee";
let along, mapWay, source;
function frame(id, index = 0) {
  along = id;
  const road = body.roadways.find(r => r.id === id);
  mapWay = road.ways[index].key;
  source = id.startsWith("east") ? "MTC elevation and September 2026 views" :
    "HAER sheets 7 and 9, mapped piers and September 2026 views";
}
function member(name, size, colour, level, points) {
  const id = [along, mapWay, name].join("-");
  if (!batches.has(id)) {
    const shape = Array.isArray(size) ? { kind:"bar", size_m:size } : { kind:"cable", diameter_m:size };
    batches.set(id, { id, ...shape, along, way:mapWay, colour, through_level:level,
      ev:"inferred: " + source + ", dimensions and spacing fitted visually", paths:[] });
  }
  const part = batches.get(id);
  if (part.colour !== colour || part.through_level !== level ||
      JSON.stringify(part.size_m ?? part.diameter_m) !== JSON.stringify(size)) throw Error(id);
  part.paths.push(points.map(p=>p.map(v=>typeof v==="number"?round(v):v)));
}
const line = (name,size,colour,level,a,b) => member(name,size,colour,level,[a,b]);
const sides = [-1,1];
function run(a,b,spacing,fn) {
  const count = Math.max(1,Math.round((b-a)/spacing));
  for(let i=0;i<count;i++)fn(a+(b-a)*i/count,a+(b-a)*(i+1)/count,i);
}
function strip(name,size,colour,level,a,b,u,h,step=10) {
  run(a,b,step,(s,t)=>line(name,size,colour,level,[s,u,h],[t,u,h]));
}
function finish(a,b,half,east=false,lower=false) {
  for(const side of sides){
    const u=side*(half+0.2);
    strip("parapet",[0.42,1.03],east?"#cbcac1":steel,3,a,b,u,0.48);
    strip("rail",0.095,pale,1,a,b,u,1.1);
    strip("curb",[0.33,0.16],"#91948e",2,a,b,side*(half-0.15),0.079);
    strip(side>0?"yellow-line":"edge-line",[0.15,0.014],side>0?"#f0c24e":"#efeee4",1,a,b,side*(east?9.3:8.22),0.018,3);
  }
  const lane=east?3.64:3.42;
  for(const offset of [-1.5,-0.5,0.5,1.5])run(a,b,12,(s,t)=>{
    const u=lane*offset;
    line("dash",[0.13,0.015],"#efeee4",1,[s,u,0.019],[Math.min(s+3,t),u,0.019]);
  });
  if(lower)return;
  run(a,b,east?44:51,(s,t,i)=>{
    const side=east?1:(i%2===0?1:-1), u=side*(half+0.24);
    const x=(s+t)/2;
    line("mast",east?0.26:0.15,east?white:steel,2,[x,u,0.5],[x,u,east?14:8.4]);
    if(east){
      for(let j=0;j<5;j++)line("lamp",[0.26,0.33],white,1,[x,u,10.6+j*0.67],[x,u-0.54,10.73+j*0.67]);
    }else{
      line("arm",0.105,steel,1,[x,u,8.3],[x,u-side*2.7,9.1]);
      line("lamp",[0.38,0.19],pale,1,[x,u-side*2.7,9.1],[x,u-side*3.6,9.1]);
    }
  });
}
frame("west-upper");
finish(0,3186.49,8.85);
// West floor system. Build the truss from the two chords and one panel
// pitch. The side webs, floor beams and lateral bracing share the joints.
for(const side of sides){
  for(const z of [-0.72,-8.46])strip("chord",[0.79,0.78],steel,4,0,3186.49,side*9.69,z);
  strip("fascia",[0.18,0.79],pale,3,0,3186.49,side*9.13,-0.44);
}
for(const u of [-7.1,-3.55,0,3.55,7.1])strip("stringer",[0.36,0.55],steel,1,0,3186.49,u,-1.22);
const towers=[356.4,1060.7,1817.9,2521.9];
const anchors=[0,...towers.slice(0,2),1438.9,...towers.slice(2),2878.9,3186.49];
for(let j=1;j<anchors.length;j++)run(anchors[j-1],anchors[j],7.65,(s,t,i)=>{
  for(const side of sides){
    const u=side*9.69;
    const a=[s,u,i%2?-0.72:-8.46],b=[t,u,i%2?-8.46:-0.72];
    line("diagonal",[0.49,0.61],steel,4,a,b);
    line("web-edge",[0.09,0.7],pale,1,[a[0],u+side*0.24,a[2]],[b[0],u+side*0.24,b[2]]);
    line("upright",[0.42,0.45],steel,2,[s,u,-8.5],[s,u,-0.55]);
    for(const h of [-8.27,-0.92])line("gusset",[0.62,1.1],shadow,1,[s-0.48<0?0:s-0.48,u,h],[s+0.48,u,h]);
  }
  line("cross-web",[0.36,1.02],steel,2,[s,-9.75,-1.45],[s,9.75,-1.45]);
  line("flange",[0.59,0.105],pale,1,[s,-9.75,-1.98],[s,9.75,-1.98]);
  for(const u of [-7,-5,-3,-1,1,3,5,7])line("stiffener",[0.47,0.062],pale,0,[s,u,-1.96],[s,u,-1.02]);
  for(const side of sides)line("lateral",[0.19,0.17],shadow,1,[s,0,-1.67],[t,side*8.84,-1.67]);
});
frame("west-lower");
finish(0,3142.73,8.85,false,true);
for(const u of [-7,-3.5,0,3.5,7])strip("floor",[0.39,0.7],shadow,2,0,3142.73,u,-1.29);
frame("west-upper");
// The towers are placed on the mapped pylon axes. Each portal leaves
// both decks clear. The shafts flare as they descend to the concrete.
const rises=[78,78,78,78];
for(const [i,s] of towers.entries()){
  const h=rises[i];
  const base=i===0||i===3?-51:-64;
  line("caisson",[22,37],concrete,4,[s,0,"water"],[s,0,base-3]);
  line("cap",[18,33],stone,4,[s,0,base-3],[s,0,base]);
  const width=z=>11.95-z*0.017;
  for(const side of sides){
    const u=z=>side*width(z);
    line("shaft",[5.4,3.2],steel,4,[s,u(base),base],[s,u(h),h]);
    for(const k of sides)line("shaft-rib",[0.4,3.47],pale,2,[s+2.54*k,u(base),base],[s+2.54*k,u(h),h]);
    line("saddle",[5.65,3.92],shadow,4,[s,u(h),h-1.3],[s,u(h),h+1.55]);
    line("saddle-cover",[5.83,4.08],pale,3,[s,u(h),h+1.55],[s,u(h),h+2]);
  }
  for(const [a,b] of [[base,-11],[10,h-3]]) {
    run(a,b,23,(z,q)=>{
      for(const side of sides)line("tower-brace",[2.28,1.68],steel,4,[s,side*width(z),z],[s,-side*width(q),q]);
      line("brace-joint",[3.05,2.54],pale,2,[s,0,(z+q)/2-1.48],[s,0,(z+q)/2+1.48]);
    });
    for(const z of [a,b])line("strut",[4.3,2.05],steel,4,[s,-width(z),z],[s,width(z),z]);
  }
}
for(const s of [1438.9,2878.9]){
  line("anchor-base",[56,41],concrete,4,[s,0,"water"],[s,0,-11]);
  for(const sign of sides)line("anchor-side",[47,6.4],stone,4,[s,sign*13,-11],[s,sign*13,6]);
  line("anchor-roof",[48,3.75],stone,4,[s,-16,7.75],[s,16,7.75]);
  for(const k of sides)line("anchor-trim",[1.5,1],concrete,3,[s+23.5*k,-16,8.4],[s+23.5*k,16,8.4]);
}
for(let i=0;i<6;i++){
  const a=anchors[i],b=anchors[i+1];
  const start=i%3===0,end=i%3===2;
  const height=t=>start?4+74*t*t:end?4+74*(1-t)**2:4+74*(2*t-1)**2;
  for(const side of sides){
    const u=side*10.35;
    const at=s=>[s,u,height((s-a)/(b-a))];
    run(a,b,15.3,(s,t,k)=>{
      const m=(s+t)/2;
      member("main-cable",0.73,pale,4,[at(s),at(m),at(t)]);
      if(k===0)return;
      const h=at(s)[2];
      line("band",0.96,shadow,2,at(s-0.37),at(s+0.37));
      for(const d of [-0.18,0.18])line("hanger",0.081,steel,3,[s+d,u,h],[s+d,side*9.77,-0.6]);
      line("hanger-foot",[0.8,0.5],shadow,1,[s,side*9.6,-0.61],[s,side*10.24,-0.61]);
    });
  }
}
for(const [id,a,b] of [["ybi-west-upper",0,131.77],["ybi-west-lower",0,117.19],["ybi-east-upper",36,81.21],["ybi-east-lower",0,47.33]]){
  frame(id);
  finish(a,b,8.85,false,id.endsWith("lower"));
  // Where the stacked roads converge, only the bottom flange is
  // exposed below the 1 m upper slab. Keep the lower road's full room.
  const upper=id.endsWith("upper");
  for(const u of [-7,0,7])strip("approach-girder",[1.2,upper?0.2:0.84],steel,3,a,b,u,upper?-1.08:-1.35);
}
// East crossing. Work in each carriageway's own stationing. Their
// separation changes on the curve so transfer stations by projection.
const { pointAlong } = await lib("decks.mjs");
const { project } = await lib("ground-moves.mjs");
const westbound = lineOf("w236348361"), eastbound = lineOf("w237731428");
const across = s => project(eastbound,pointAlong(westbound,s)).s;
const shell = "#d5d3c8", shade = "#949997";
for(const [id,i,a,b] of [
  ["east-westbound",0,0,3059.69],["east-westbound",1,0,99.64],
  ["east-westbound-island",0,56,338],["east-eastbound",0,38,210],
  ["east-eastbound-on",0,RAMP,3481.325]
]){
  frame(id,i);
  finish(a,b,12,true);
  const eb=id==="east-eastbound-on";
  const main=eb||id==="east-westbound"&&!i;
  const sOf=eb?across:s=>s;
  for(const sign of sides) {
    strip("edge",[0.65,1],white,4,a,b,sign*12.08,-0.48);
    strip("reveal",[0.17,0.22],shade,2,a,b,sign*12.43,-0.64);
  }
  if(!main)continue;
  // The closed box deepens over the Skyway piers.
  const piers=Array.from({length:15},(_,k)=>239+160*k);
  const depth=s=>s<220?1.1+s/110:s>2460?3.45:3.3+2.8*Math.pow(Math.cos((s-239)*Math.PI/160),4);
  run(0,3058,8,(s,t)=>{
    const x=sOf(s), y=sOf(t);
    line("soffit",[13.6,0.55],shade,4,[x,0,-depth(s)],[y,0,-depth(t)]);
    for(const sign of sides){
      const u=sign*7;
      // Run a pair of overlapping webs down from the slab and up
      // from the soffit. Step the section with the available depth so
      // neither web can emerge through a shallow landing.
      const h=Math.ceil(Math.max(depth(s),depth(t))*2)/4;
      const web=(tier,at)=>line("web-"+tier+"-"+Math.round(4*h),[0.55,h],shell,4,[x,u,at(s)],[y,u,at(t)]);
      web("top",()=>-0.25-h/2);
      web("base",k=>-depth(k)+h/2);
      line("outrigger",[0.42,0.55],shell,2,[x,u,-depth(s)+0.48],[x,sign*11.9,-0.69]);
    }
  });
  // Bicycle and pedestrian path on the outside of the eastbound box.
  if(eb){
    const end=across(155);
    strip("path",[4.9,0.49],shell,3,across(3000),end,-15,-0.15);
    for(const u of [-17.37,-12.65]){
      for(const z of [0.5,1,1.54])strip("path-rail",0.095,white,2,across(3000),end,u,z);
      run(across(3000),end,3.6,s=>line("path-post",[0.09,0.09],shade,1,[s,u,0],[s,u,1.56]));
    }
  }
  for(const k of [...piers,2479,3004]){
    const s=sOf(k);
    const h=k>2460?-3.4:-6;
    line("shaft",[6.8,10.6],shell,4,[s,0,"water"],[s,0,h-0.2]);
    line("cap",[8,1.4],shell,4,[s,-7,h-0.7],[s,7,h-0.7]);
    for(const sign of sides){
      line("flare",[5.8,1.25],shell,3,[s,sign*4.65,h-6],[s,sign*7,h-1]);
      line("rib",[1.35,0.42],shade,2,[s,sign*5.28,"water"],[s,sign*5.28,h-3]);
    }
  }
}
// Self-anchored suspension span. Four longitudinally slotted tower legs,
// saddle, two splayed cable planes and a return under the western end.
frame("east-westbound");
const top=2864.2, axis=21, crown=103.5;
line("tower-foot",[29,14],shell,4,[top,axis,"water"],[top,axis,-11]);
for(const i of sides)for(const j of sides){
  const at=z=>[top+i*(4.7-z*0.022),axis+j*(3.05-z*0.011),z];
  line("shaft-steel",[4.65,3.55],white,4,at(-12),at(crown));
  for(const u of [-1.62,1.62]){
    const edge=z=>{const [s,x]=at(z);return [s+u,x+j*1.79,z]};
    line("seam",[0.2,0.22],shell,2,edge(-11),edge(crown));
  }
  for(let z=-6;z<102;z+=4.5){
    const [s,u]=at(z);
    line("link",[0.93,0.72],shade,3,[s,axis,z],[s,u,z]);
    line("tie",[0.92,0.84],white,3,[top,u,z],[s,u,z]);
  }
}
line("saddle",[10.4,3.5],white,4,[top,axis-4.4,crown],[top,axis+4.4,crown]);
for(const sign of sides){
  const outer=axis+sign*34;
  for(const end of [2479,3004]){
    const a=end<top?0.74:0.43;
    const knot=t=>[top+(end-top)*t,axis+sign*(2.5+31.5*t),crown*(1-t)*(1-a*t)+0.65*t];
    run(0,1,11.8/Math.abs(end-top),(t,r,k)=>{
      member("suspension",0.78,white,4,[knot(t),knot((t+r)/2),knot(r)]);
      if(k===0)return;
      const [s,u,z]=knot(t);
      line("clamp",1.03,shell,2,knot(t-0.0018),knot(t+0.0018));
      for(const d of [-0.25,0.25])line("suspender",0.095,white,3,[s+d,u,z],[s+d,outer,-0.75]);
      line("bracket",[1.32,1.1],white,3,[s,outer,-0.82],[s,outer-sign*1.62,-0.82]);
    });
  }
  member("return",0.78,white,4,[[3004,outer,0.65],[3006,outer,-2],[3007,outer-sign*2,-5],[3007,axis,-5]]);
}

// The eastern approach has three terraces and a fenced cap over
// the portal. Keep the flanking walls beyond both carriageways.
frame("ybi-east-upper");
source="September 2026 east portal observation in yb-tunnel/notes.md";
const mouth=81.22;
for(const side of sides){
  for(let j=0;j<3;j++) {
    const u=side*(12.5+2.1*j), a=mouth-[19,15,10][j],h=[1.2,3.6,7.9][j];
    const c=["#91887a","#9d978c","#aea698"][j];
    line("terrace"+j,[2.22,h+2],c,2,[a,u,(h-2)/2],[mouth,u,(h-2)/2]);
    line("coping"+j,[2.34,0.13],stone,2,[a,u,h],[mouth,u,h]);
    run(a,mouth,4,(s,t)=>line("form"+j,[0.045,0.045],"#676460",1,[s,u-side*1.11,0],[s,u-side*1.11,h]));
  }
  const axis=side*13.72;
  line("pier",[4.8,4.32],"#a69e91",3,[mouth-2.4,axis,-2],[mouth-2.4,axis,16.94]);
  line("pier-cap",[5.14,4.65],stone,2,[mouth-2.4,axis,16.94],[mouth-2.4,axis,17.3]);
  line("recess",[0.07,0.07],shadow,1,[mouth-4.82,side*11.71,3.65],[mouth-4.82,side*11.71,16.93]);
  for(let j=0;j<5;j++){
    const a=mouth-4.88-j*2.85;
    line("wing",[0.78,4.7],"#a5a097",2,[a,side*15.52,10.05],[a,side*15.52,14.75]);
    line("wing-panel",[0.64,7.32],"#aaa395",2,[a-2.85,side*15.52,10.95],[a,side*15.52,10.95]);
    line("wing-rail",[0.31,0.21],pale,2,[a-2.85,side*15.52,14.94],[a,side*15.52,14.94]);
  }
}
for(let j=-2;j<=2;j++){
  const u=4.1*j;
  line("cast-joint",[0.047,0.046],"#736f68",1,[mouth-1.06,u,10.6-0.045*u*u],[mouth-1.06,u,16.9]);
}
for(let j=-6;j<=6;j++){
  line("rail-post",[0.13,0.12],pale,1,[mouth-0.7,j*1.81,17],[mouth-0.7,j*1.81,17.8]);
}
line("top-rail",[0.31,0.21],pale,2,[mouth-0.7,-11.6,17.8],[mouth-0.7,11.6,17.8]);

body.parts = Array.from(batches.values());
const base = JSON.stringify({...body,parts:[]},null,1);
const parts = body.parts.map(p => JSON.stringify(p)).join(",\n  ");
writeFileSync(join(HERE,"structure.json"),base.replace('"parts": []','"parts": [\n  '+parts+'\n ]')+'\n');
console.log(body.parts.length,'groups',body.parts.reduce((n,p)=>n+p.paths.length,0),'members');

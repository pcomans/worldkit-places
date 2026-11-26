# Transit center and Rincon Hill: what the first builds found

Round 1, 2026-11-18, harness `phase3a/second-place` (98fe9b7), rules
unchanged: no limit tuned, no accept, decision or piece filed. World
coordinates are `x, z` (east, south) in metres from the place's origin.
Pictures (not in Git) are in `world-harness-data/second-place/shots/`
(`lidar/` and `map-only/`); builds in `.../second-place/builds/`.

## The two builds

Both `build-slice.mjs --grade`, 20 cells, 193 tile files, about 360 s and
3.3 to 3.5 GB peak each on an M1 Pro.

| | map only | with the point cloud |
|---|---|---|
| roofs | 401 buildings: 316 from a `height` tag, 27 from `building:levels` × 3 m, 58 the 6 m default guess | 401 measured; 24 drawn with the survey's height (15 replacing the default guess, 8 differing from the map by over 1 m, 1 a stepped roof with no height in the map); 377 keep the map's (325 because the measurement is not trusted, 45 agree within 1 m, 5 stepped, 2 newer than the survey); 42 still the 6 m guess |
| decks (36 structure ways) | 27 a guess, 9 not drawn, 24 unsupported | 25 measured, 1 a guess, 1 on the ground, 9 not drawn, 25 unsupported |
| drive check (28 bridges) | 0 pass, 19 fail, 9 not drawn | 1 pass, 17 fail, 10 not drawn |
| the build fails on | 29 reasons | 30 reasons |
| ground check | levels 0 and 1: 2 open edges, 1 T-junction | the same |
| buildings lifted (never buried) | 23 of 401 | 23 of 401 |

Failing reasons (both builds): 5 roads moved past the 2 m limit (up to
3.8 m), 10 `ground_moved_too_far` (up to 4.5 m), 5 (map only) or 6
retaining walls whose ground is moved past the limit (up to 5.6 m), 3
tunnel mouths (two of them First and Fremont Streets under the terminal),
3 `road_under_structure` (no open ground), the gate on the shipped roads
(181 grade-change readings and 16 crossfall readings over the place's
limits; 4 readings past the drivable bounds, on w27772070 and w468201421,
grade change 1.135 against 0.3), and the ground check.

Roof trust flags over the 401 measured buildings: overhang 315, stepped
199, two levels 184, low roof 11, few points 2, low coverage 3, mostly
ground 3, tiny outline 3. The survey's ground against the terrain: median
−0.002 m, 5th to 95th percentile −0.10 to +0.10 m; the EPT copy's GPS times
are undated, so the flight day was not checked.

## What looks or drives wrong, worst first

Each with a picture and the cause as far as it is known; a cause marked
*guess* is not confirmed.

1. **The bus ramp and the terminal's bus deck are not drawn at all.**
   Every `highway=busway` way draws nothing (classify.mjs has no class
   for it): the 9 bridge ways of the ramp from the terminal over Howard and
   Folsom to the bridge, and the terminal's elevated bus lanes. The survey
   measures a built deck at nearly every station of them. The drive check
   lists them as "not drawn: highway=busway is drawn as nothing" and then
   says "the map says it is not finished", which is false (that text is
   meant for `highway=construction`). Pictures: `lidar/busramp-top.png`,
   `lidar/overview-se.png`. Not one of the study's 14 spots.
2. **Streets run into the terminal's wall.** The terminal (w542375290,
   `building=transportation`, 30 m, `layer=-1`) is drawn as one solid box
   from the ground, but First and Fremont Streets and the bus lanes pass
   under it (`tunnel=building_passage`). The build treats them as tunnels:
   "the tunnel is not drawn, the ground road ends square at its mouth"
   (tunnel_mouth w175507524 and w619378862, failing the build), and the
   box stands across the road, so a car meets a wall.
   Pictures: `lidar/first-st-under-terminal.png`, `lidar/terminal-top.png`.
   Cause: one box a building, to the ground (study spot 6); a building
   over a passage is not modelled.
3. **The roof measurements are mostly thrown away.** 325 of 401 roofs are
   "not trusted", 315 of them flagged as overhung: in dense downtown a
   tower's walls, setbacks and neighbours put returns more than 5 m over a
   cell's lowest. The trust rules were fitted on the first place (low
   buildings, few towers). The tallest (w431972186) keeps the map's 326 m
   (its crown); the survey reads its roof at 279.9 m and its top at
   293.0 m. Those are over the outline's lowest ground (4.8 m above sea
   level; derive-heights.mjs subtracts it from each return before the
   median), not above sea level. Pictures: `lidar/overview-se.png`,
   `lidar/tallest-se.png`. Study spot 4.
4. **Survey roofs that cut towers down.** Two of the 8 buildings drawn at
   the survey's height because it differs from the map's by over 1 m lose
   most of their height: w260318171, tagged 93 m, drawn at 16.8 m (its
   top 18.2 m), and w288716389, tagged 40 m, drawn at 10.5 m (top 10.6 m).
   Both pass every trust rule. Unexplained: the outline may be a podium
   under a tower mapped as another outline, or the tower may be newer
   than the survey (2023-04-20); neither is checked. Not changed: the rule
   stands this round.
5. **Stacked and crossing ramps collide.** The drive check's commonest
   failures are slabs running through each other (`through`, 8 bridges)
   and steps onto a deck (13): the I-80 approach, its ramps and the
   streets beside them stack two and three levels. Without the survey the
   guessed decks also stand in jagged spikes where they meet
   (`map-only/overview-se.png`, centre). Pictures:
   `lidar/freeway-ramps-top.png`, `lidar/freeway-ramps-se.png`,
   `lidar/motorway-drop.png` (the high approach deck ends in mid air,
   upper left). Study spot 5 (stacked decks are not separated).
6. **The freeway floats, cut off at the box's edge.** The bridge's
   approach deck runs out over the place's edge high in the air and stops
   there, with nothing under it and no ground beyond: the place is cut
   to its box and the deck is drawn only inside it. Pictures:
   `lidar/motorway-drop.png` (upper left), `lidar/overview-se.png` (right
   edge). Not one of the study's 14 spots.
7. **An inland place in open sea.** Every overview shows the place as an
   island in sea to the horizon: the place gives no `water_level_m`, the
   game draws its water plane at 0 m (`water_level` 0 when none is given)
   and nothing of the city beyond the box. Pictures:
   `lidar/overview-se.png`, `map-only/overview-se.png`,
   `lidar/motorway-drop.png`. Study spot 8 (one sea level assumed).
8. **Steep streets, walls and grading limits.** The place's default
   grading (`grade_change` 0.1) fails 181 readings, and the fit cuts the
   ground up to 5.6 m beside retaining walls (Saint Francis Place,
   w8919206, beside wall w1105933679; a service road w1116462967 beside
   wall w1116462968). Green earth cliffs stand at the end of Saint Francis
   Place. The steepest streets on the survey: Saint Francis Place 17.8 %,
   First Street's service lane 17.8 %, Rincon Street 15.6 %. Pictures:
   `lidar/steep-stfrancis.png`, `lidar/steep-rincon.png`. Study spot 7
   (*guess*: the steep-city setting of 0.2 to 0.25 would remove much of it;
   not tried, it is the owner's call).
9. **A crack in the ground mesh.** Levels 0 and 1 have 2 open edges and
   a T-junction on a quarter line at world (−451.6, 139.1), across a road
   in cell 849VQJP2. Picture: `lidar/tjunction-top.png` (the few bright
   specks in the middle). Cause unknown (*guess*: the quarters on either
   side of the line disagree on one vertex of a road's edge).
10. **The far levels stopped the build.** A block (x2, x4) of the far
   levels reaches cells beyond the place, where an inland place without a
   water level has no height; a street running on into them stopped the
   build. Fixed in the harness (98fe9b7, far-mesh.mjs; after review
   limited to boundaries of the pad cells alone, which gives the same
   tiles). Study spot 8 (one sea level assumed everywhere).
11. **Not checked, flagged:** the game also resets a fallen player or car
   at `water_level` − 3 m, and this place's terrain goes down to −8 m
   (under buildings near world 292, −213); whether anything there falls
   below the reset was not tried. The tower of 326 m is above the 200 m
   shadow pancake (study spot 13); its shadow was not inspected.

## The study's 14 hard-wired spots

Bit: 4 (roof constants), 5 (stacked decks), 6 (one box a building), 7
(grading defaults), 8 (no water level: the far levels stopped, and the
place stands in open sea), 11 (the
fetch: the export limit was wrong, `-latest` redirects, no point-cloud
step; all fixed), 12 (a new world tree and word list were needed; done).
Did not bite here: 1 (metres), 2 (WKT present), 3 (datum checks passed),
9 (the catalog date was the flight day), 10 (one survey for both).
Not checked: 13 (shadows), 14 (projection, NAD83 read as WGS84).

## Downloads

All through the harness's fetch tool except a few probes of the export
limit with curl (about 130 MB, same request with smaller sizes):
the Geofabrik region file once (656 MB), the terrain four times (about
36 MB each with its index; once the export failed whole, once a band
failed), the EPT nodes once (1.18 GB). About 2.1 GB in all, under the
3 GB limit.

## The south row added (2026-11-21)

Owner-approved ("Grow both", 2026-11-21): the place grows by its south
row, `849VQJJ2+` to `849VQJJ6+` (lat 37.7800 to 37.7825), to 5 × 5 cells,
so that one aligned 4 × 4 block, `849VQJJ2-x4` (rows J, M, P, Q; columns
2 to 5: the terminal, the bus ramp and all five deck cells), is whole for
the world test, which repeats such a block. Only `clip_polygon`'s south
edge moved (37.7825 to 37.78); origin and spawn are unchanged.

Fetched and built with harness branch `fix/fetch-pin-and-sea-cell` at
7fcd83d (not `main`): its fetch takes the map snapshot `sources.json`
records by its MD5, where `main` follows Geofabrik's "-latest" (a newer
snapshot) and no longer finds the region under the path recorded here
(Geofabrik moved it into a `norcal/` folder; the region is now named by
its index id, `norcal`).

- **Download** (measured): a dry run first, its total about 179,194,737
  bytes (the terrain counted by its pixels, plus the indexes and
  checksums read); the download, capped at 190,000,000 bytes, brought
  181,570,291. The same map snapshot (`norcal-261117.osm.pbf`, MD5
  7ed38d98…, 2026-11-17T21:24:30Z, from the cache, nothing downloaded for
  it), the same survey (`CA_SanFrancisco_B23`, the terrain export locked to
  its 1 raster) and the same EPT copy. The terrain, exported again whole:
  3257 × 3086 px, 42.6 MB, three bands, seams 0.2 and 0.1 mm. The point
  cloud: 704 new EPT nodes (135.2 MB); 7008 nodes, 265.8 M points in all.
- **Catalog**: 401 → 617 buildings; every earlier unit unchanged.
- **Derive steps** (`derive-heights.mjs`, `derive-decks.mjs`, same
  harness): 617 buildings measured. Every earlier per-cell roof
  measurement is unchanged (only each file's run-wide checks and digest
  changed); the squares holding buildings across cells kept every earlier
  entry and gained the new ones. Decks: 42 structure ways (36 before); the
  ways crossing the old south edge gained stations south of it (every
  earlier station kept), 5 gained a different `beyond`, 6 ways are new
  (w1417055809, w1417055815, w31609103, w394443187, w510583844, w8915062).
- **The car's start**: the build's default start cell is the middle of its
  sorted cell list, which moved from `849VQJQ2` to `849VQJP4` with the new
  cells. The build was run with `--start=849VQJQ2` (README, Building it).
  Not a fault fixed here: noted for the harness.

### The build, before and after

`build-slice.mjs --grade --start=849VQJQ2`, harness 7fcd83d. Before: the
same harness on the 5 × 4 place (its tiles byte-identical with `main`'s,
run times aside).

| | 5 × 4 (before) | 5 × 5 (after) |
|---|---|---|
| cells, tiles | 20, 193 | 25, 238 |
| the build fails on | 32 reasons | 33 reasons |
| todo.json failing items | 26 | 27 |
| unsolved: bridge_end | 16 | 19 |
| unsolved: retaining_wall | 28 | 31 |
| unsolved: road_under_structure | 43 | 55 |
| unsolved: road_moved_too_far, ground_moved_too_far, tunnel_mouth | 7, 10, 21 | 7, 10, 21 |
| drive check (bridges) | 28: 1 pass, 25 fail, 2 not drawn | 33: 1 pass, 30 fail, 2 not drawn |
| buildings lifted (never buried) | 23 | 26 |
| ground check, levels 0 and 1 | 2 open edges, 1 T-junction | the same, the same spot (world −451.6, 139.1, cell 849VQJP2) |
| complete aligned 4 × 4 blocks | none (`849VQJJ2-x4` 12 of 16) | `849VQJJ2-x4`, 16 of 16 cells, every level |

New failing items:

- `road_moved_too_far:w111550911`: its centre line moves 3.282 m off the
  ground the fit reads, at world 148.3, 898.9, at the new south edge.
- `road_under_structure:w1378950381:w617730080` (cell `849VQJJ3`): graded
  on its own grade for 4.5 m under the ramp w617730080, the survey there
  not read.

Gone: `road_moved_too_far:w8920077` (3.827 m at world −86.3, 644.0): the
ground south of the old edge is now the place's.

New unsolved items (not failing): bridge ends of w1417055809,
w1417055815, w31609103 and the I-80 approach w8915062; road-under-structure
stretches under w28825281, w394443187, w510583844, w8915062 and
w617730080; retaining walls w1316953355, w1316953358 (a suspected wall
under a hedge) and w386661654. The bridge end of w8921938 is no longer
listed. None of these is fixed; no per-place correction was added.

The world tree's generated lists (`open.json`, `summary.json`) in this
folder are from the first builds; the next build with the tree rewrites
them. Pictures: none taken for this round; the owner looks at the grown
place.

## The two north rows added (2026-11-26)

Owner's request: the Ferry Building's surroundings, built and connected to
downtown. The place grows by rows `849VQJV2+` to `849VQJV6+` and
`849VQJW2+` to `849VQJW6+` (lat 37.7925 to 37.7975), less `849VQJW6+`:
34 cells. Origin unchanged. Fetched and built with harness `main`
(f7c2199), worktree `world-harness-worktrees/build-ferry`; evidence,
builds and pictures in `world-harness-data/world-test-plan/ferry-rows/`
(`REPORT.md` there has the full fault list).

- **Place file:** `clip_polygon` grown north; `water_level_m: -1.08`
  added (the bay's level the first place and the 100-cell measurement
  place state for the same survey; the place now holds bay water). No
  `sea_area`: the outline takes in every cell, so there is no cell for it
  to sort.
- **`849VQJW6+` refused** (measured): the 2023 survey ends in the bay
  there; the raster has no data over about 4,000 m² of the cell's 77,400 m²
  (its north-east), and the build refuses no-data on the land: "the
  terrain raster has no data at 4986 survey vertices the build meshes as
  land, inside the place's outline and 10 m round it: 849VQJW6+ 4986".
  The outline leaves the cell out (a notch at the north-east corner).
- **Download** (measured, the fetch tool with `--max-bytes 200000000`):
  190,408,182 bytes. Map: the same snapshot `norcal-261117.osm.pbf` from
  the cache, cut again to the new box (677,778 bytes; 741 buildings, 617
  before). Terrain: exported again whole, 3293 × 4211 px in 4 pieces,
  60.8 MB, seams at most 0.3 mm, now asked with `noData=-999999`. Point
  cloud: 741 EPT nodes downloaded (125.9 MB); 1,036 nodes copied from
  another author's downtown fetch (`world-test-plan/piers/lidar-downtown`,
  same EPT, checked by the fetch by size and MD5); 8,785 nodes, 331.3 M
  points in all.
- **Derive steps** (harness f7c2199): 741 buildings measured, 71
  structure ways. The re-exported terrain moved every earlier building's
  measured ground and roof by at most 6.8 cm (9 of 440 by more than 1 cm):
  that is the whole change in the earlier cells' `roof-heights.json`.
- **The pier under the Ferry Building is in the raster** (measured): the
  fresh export holds the pier w661723975 at a median 3.43 m (no no-data;
  the 100-cell place's older raster has none there).
- **Build** `build-slice.mjs --grade --start=849VQJQ2` (main f7c2199,
  `node --max-old-space-size=20480`): 34 cells, 321 tile files, 649 s wall
  on a busy machine (load 10 at the start), peak resident 6.8 GB; fails on
  36 reasons (33 for the 25 cells on 2026-11-21 with an older harness). The
  ground check passes at every level (the old T-junction in 849VQJP2 is
  gone). Drive check: 58 bridges, 9 pass, 42 fail, 7 not drawn; 22 passages,
  17 pass.
- **What looks wrong in the new rows** (pictures in the evidence folder):
  the bay inside the outline is unknown ground (magenta), not water (the
  survey's flattened water, −1.07 m, stands 1 cm above the water level);
  the Ferry Building (w558731934) stands, drawn as one flat 15 m box (the
  map's height; no clock tower, building parts are not drawn), on its
  pier's deck at the survey's 3 m, the deck drawn as unknown ground; the
  floating gates' gangways run out as lines over nothing; the terminal's
  canopy (w69707604, `building=roof`) is a solid box; Pier 1's shed runs
  past the north edge.
- **The seam to downtown is closed** (measured): tests/slice-check.mjs
  finds no border mismatch between any tiles at levels 0 to 2 (row R
  against row V included); its failures are 150 level-4 skirt edges on the
  east edge of block `849VQJJ6-x4`.

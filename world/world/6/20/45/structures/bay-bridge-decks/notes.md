# bay-bridge-decks

The Bay Bridge's road decks drawn at their real widths (Board msg_5882fb32, was Linear PHP-141;
bridge-finish-plan S7, owner's answer Q5 2026-12-09 "A1 width/offset: phase 1"). Before this
file every deck way was drawn at the motorway class's 12 m (classify.mjs STRUCTURE_WIDTHS_M).

Source: FHWA National Bridge Inventory 2025, California, CA25.txt (SHA-256 6f9cf692...b465f5,
fetched 2026-11-27, the file docs/DECKS.md's inventory study used; public domain, credit
"Federal Highway Administration, U.S. Department of Transportation: National Bridge Inventory").
Item 51 is the roadway width curb to curb, the drivable surface; item 52 the deck out to out.

| record | structure | lanes | roadway | a deck | ways |
|---|---|---|---|---|---|
| 34 0003 | west span crossing, 1936, 3140.5 m | 10 (5 a level) | 35.4 m | 17.7 m | w8921938 (upper), w661905446 + w179235221 (lower) |
| 34 0004F | island west viaduct, 1936, 80 m | 5 | 17.7 m | 17.7 m | w23874736 (upper), w52721870 (lower) |
| 34 0004G | island east viaduct, 2007, 106.3 m | 5 | 17.7 m | 17.7 m | w497579295 from 36 m (upper), w52527662 (lower) |
| 34 0006 | east span, 2013, 3512.3 m | 10 (5 a deck) | 48.0 m | 24.0 m | w236348361 + w236348360, w929579737 56-338 m (westbound); w237731428 38-210 m and from 302.7 m (eastbound) |

Matched by hand: the record's point (items 16, 17) at the way's end, its length against the
way's, its lane count against the map's lanes=5. A record over two levels or two decks gives
both: one deck is half (marked inferred). The tunnel (yb-tunnel) is 17.7 m already.

Not borne: the approaches on land and the ramps (no record matched to them), w1212176124
(not drawn: hidden), w237731428's first 36 m (hidden). Each keeps the build's width; the
build lists each width step (todo.json structures[].handovers).

Written by make.mjs (`node make.mjs <harness> <place.json>`).

Ranges (2026-12-12, the build's two-way check, docs/STRUCTURES.md): a ramp running beside a
borne road at its height must be borne by the same file, so the ranges stop where one does
(w322962944, w839972873 by w929579737; w1034687989 by w497579295; w329394287 by w237731428
from 212 m to its join at 302.7 m). Those stretches keep the build's 12 m. `crosses` lists the
deck ways that pass through the strips at another height (w50690291 and the restored lower section of w237731428).

## The lower decks under the upper (u_m)

The map draws each lower way 3.2 to 3.46 m beside the upper's line (measured by make.mjs, every 5 m); the decks
stack (the photos; the tunnel file yb-tunnel draws its lower roadway at u_m 3.3). The lower roadways (west-lower,
ybi-west-lower, ybi-east-lower) are drawn under the upper deck: u_m the median offset (3.45, 3.3, 3.35 m). At
u_m 0 a 17.7 m lower slab stood 1.55 m past the tunnel hole's half width (10.7 m) at the east face (the review of
2026-12-12, Board msg_5882fb32_4). Where a lower roadway hands over to a way it does not bear (the SF approach
w661905443, the island's w1212176124), that way is drawn at its class width on its own line.

## Full crossing study, 2026-12-14

### What the place covers

At revision 2c0a814, both western deck centrelines and the short island
viaduct ranges fit inside the place. The west water corridor already
contains 25 sea cells. East of the island the two mapped carriageways
together cross at least 14 missing level-16 cells. Each crosses 13 and
they share 12. This is a lower bound for streaming the full structure.

To reproduce, take each roadway's way keys and station ranges from
`structure.json`. Walk the projected map lines at intervals of 0.2 m
or less. Collect distinct `gridIdAt` results where `deckInPlace` is false
using the place's land and sea cells. This measures centreline coverage
only. The missing cells at each grid row were

| Row | Columns inclusive |
| --- | --- |
| 46536 | 20987–20988 |
| 46537 | 20988–20993 |
| 46538 | 20992–20997 |

Check the full width, cable and path extents, approach roads and sightlines
before choosing the final boundary. The long ways reach Oakland even
though the current map extract lacks coverage around them. Extend the
extract and classify the cells before filling water. The Oakland landing
needs shore and ground. An empty water tile there would erase the land.

### Drawings and field checks

- **West crossing.** Use the [Coast Guard plan and elevation](https://www.navcen.uscg.gov/sites/default/files/pdf/bridges/publicNotices/D11_PN11-165-25_SFOBB_Modification.pdf#page=4)
  for the relative positions of the anchorages and piers. Separate
  existing conditions from proposed fender work. The historic
  [structural assembly](https://www.loc.gov/resource/hhh.ca1352.sheet/?sp=7)
  and [connection details](https://www.loc.gov/resource/hhh.ca1352.sheet/?sp=9)
  explain how the suspension system, truss and stacked roadways meet.
  Verify present-day bracing, barriers and road use against the photos.
- **Yerba Buena.** Compare the [tunnel drawing](https://www.loc.gov/resource/hhh.ca1352.sheet/?sp=13)
  with both ends of the existing `yb-tunnel`. Check the transition from
  the lower truss through the portal from a driver's eye height. Preserve
  the lower roadway offsets described above.
- **East crossing.** The [MTC plan and elevation](https://files.mtc.ca.gov/library/pub/28860.pdf#page=20)
  separates the island transition, suspension span, Skyway and Oakland
  approach. Use the [enlarged drawing](https://files.mtc.ca.gov/library/pub/28602.pdf#page=187)
  to follow the cable and deck alignments. [TYLin's design account](https://www.tylin.com/work/projects/san-francisco-oakland-bay-bridge-new-east-span)
  identifies four shafts within the single 525 ft tower and a continuous
  cable looping below the west end. The twin viaducts carry an outboard
  walking and cycling path. Check its ends against the
  [MTC trail map](https://mtc.ca.gov/digital-library/3341-bay-bridge-trail-map).

### Repeatable views

Street View via Browserbase. These are the returned cameras, in degrees.
Pitch is upward from horizontal. September 2026 unless indicated. All
imagery stays outside the place and the game.

| Latitude | Longitude | Heading | Pitch | Visible feature |
| --- | --- | --- | --- | --- |
| 37.8042786 | -122.3714378 | 220.2 | 13 | Upper deck, main cables, paired hangers and X-braced towers |
| 37.7919732 | -122.3844172 | 40.3 | 0 | Lower deck, repeating floor beams, perforated diagonals and rails |
| 37.8076353 | -122.3676162 | 40.8 | 5 | Truss to island approach, drainage and overhead signage |
| 37.8190869 | -122.3503257 | 247.8 | 22 | Sign gantry and distant east tower, partly obscured |
| 37.8217446 | -122.3319944 | 259.6 | 5 | Skyway median, lighting masts and parapets |
| 37.8218613 | -122.3269291 | 82.1 | 0 | Oakland touchdown, fence and palms, October 2026 |
| 37.8169647 | -122.3558727 | 230.2 | 19 | White east tower, inclined hanger groups and cable bands |
| 37.8021938 | -122.3734499 | 221.8 | 19 | Lower level facing traffic, stringers and underside bracing |
| 37.7903139 | -122.3887110 | 51.5 | 10 | West elevation, tower openings and truss depth, April 2025 |

The second tower request landed on the lower level. Verify which deck is
visible from the actual frame before using a camera for alignment.
All nine views use a 75° vertical field of view.
Match the crop as well as the camera pose.

## Daylight bridge, 2026-12-14

The Oakland cut keeps the shoreline and about 430 m of approach.
The toll plaza and interchange are deferred. The larger test area and
its separate canopy and overpass inputs are preserved at a187202.

The west tower axes follow the mapped supports at 356.4, 1060.7,
1817.9 and 2521.9 m along the upper way. The truss depth, chords,
stiffeners, bracing, parapets, lighting, cable curves, caissons and
anchorage envelopes are drawing and photo fits. The steel tower tops
rise about 78 m from the roadway.

The east tower follows w237735191, about 21 m left of the westbound
axis at station 2864.2. Four shafts rise to a common saddle. The
385 m and 140 m spans use paired inclined hangers and a cable return
beneath the short side. The twin boxes follow separate map lines.
Skyway supports are an architectural fit to the drawing's typical
160 m span, not individual survey measurements. This spacing is local
to the authored structure. The general freeway pass still requires
mapped supports.

The two profiles under `6/20/45/decks` preserve exposed 2023 LiDAR returns.
The first 166 m on the eastbound side run beneath or next to another
level. The hidden start is estimated. Eastern grades beyond the flight
coverage interpolate drawing-based controls to the Alameda ground
at the two landings. The bare-earth returns at the mapped deck ends
(2.88 and 3.69 m) fall several metres below the approach pavement.
A drive at 19 m/s jumped at that step. Use the crest about 10 m inland
and continue its grade over the omitted part of the abutment. This gives
estimated deck ends of 7.87 and 7.94 m. The harness carries the decks
on to meet the roads. Paired webs taper into the shallow box so they
remain below the outside lanes. Replace those estimates when deck returns become
available. Check the visible level at each end before reusing medians.

Run `node make.mjs <harness checkout> <place.json>` beside this file.
The generated groups carry separate distance limits for silhouette,
framing, rails and fine work. Night lighting is deferred.

### Daylight preview checks

A 43-cell ungraded preview included all 158 groups, 51,006 paths and
723,432 member triangles before clipping. In the exported level-zero
tiles, sample the four main map lines at 0.25 m intervals, beginning
0.125 m in. Follow the nearest upward-facing deck surface in elevation
from the known starting level. All 51,479 samples found a slab. The
largest change between neighbours on any one line was 0.019 m.
This check does not span way boundaries. At the island overlap near
station 121 m on w237731428, the drive report jumped to an upper
surface about 8.58 m higher. The lower surface continues through it.

The preview still reported road widths, passage and deck clearance
and road-ground conflicts. Inspect the drive report separately,
particularly at the landing, transitions and ramps. The canopy test used the wider area.

### Earlier wide-area tests, 14 December 2026

The wider daylight preview exported 3,891 tiles across 181 cells, including
55 sea cells. The bridge had 216 groups and 729,852 triangles before
clipping. The island structure had 29 parts and 39,100 triangles. No part
reported paths outside coverage. This preview predates the last hidden
profile and flange adjustments. The native captures use the updated
lighting from worldkit 2d77e396, with unknown ground displayed as #788678.
The side bracing and overhead steel follow the lower-deck photographs.
Check the upper arch and two rows of fittings looking west into the bore,
the crossed hangers on the east span and the transition onto land from the Skyway.
The roadway furniture, planting, island buildings and distant skyline
remain simplified. The water ends at the edge of the selected cells.

The lower approach used to lose wheel contact east of the tunnel. Its
covered profile now blends from station 54 to a curve through the
published 51.339 m lower level at Bent 48. The station is inferred.
The viaduct joins at 51.45 m. Regenerating the profile from the survey
readings reproduced the file and world/generators/bay-bridge-lower-deck/check.py passed.

For the physics check, use the native RaycastCar at 60 fixed frames per
second. A temporary driver follows the joined directional motorway map
lines at up to 19 m/s, choosing the continuation with the most lanes.
Sample each map segment in equal steps of at most one metre, excluding
its last point. Spawn on the selected level, aim twelve samples ahead
and drive with steering and throttle. After the first second record
resets, speed and consecutive physics frames with no grounded wheel.
The car uses the game's physics and streamed collisions.

The driving preview used 65 cells and 1,411 tiles. Both previews used
ungraded terrain and omitted the separate grade-dependent Bryant pier
and its decision. Terrain and barriers were exported before the rendering
update. The 65-cell run reports 22 validation failures after export
(two coarse ground checks, three widths, ten crossings and seven ground
intrusions). The 181-cell run reports 23 (three widths, ten crossings,
ten ground intrusions). The automated drive report separately flags
width, step and continuity problems at merges and stacked roadways.
A successful drive only establishes a traversable line in each direction.
The wider graded build stopped at tile 17/42018/93080 where a service alley
by a basin moved terrain 0.269 m from the reference, outside the 0.15 m
bound. Keep this check in place.

On this route the eastbound run from w661905446 to the interchange
covered 10.73 km and the westbound return to w8921938 covered 10.52 km.
Both finished with zero resets and zero airborne frames after launch.
Minimum speeds were 18.44 and 18.42 m/s respectively.

Check overhead room separately. In the exported T0 tiles sample the
borne centreline every metre or less, offset to the authored roadway,
and extend out to 8 m either way at 0.5 m intervals. Compare each
same-level deck surface with the overhead pieces and slab undersides.
Do not count a different deck as the road where a strip narrows.
The three upper approach girders originally left only 4.43 m near
the east portal. Expose just their lower flanges under the metre-thick
slab where the roads converge. The flange meshes also collide in game.
Both full drives preceded this change.
The six-cell island rebuild on the integrated harness exported 132 tiles.
The minimum sampled clearance on these approaches was 4.98 m eastbound
and 5.89 m westbound against the 4.88 m target. Its build verdict still
lists 16 failures (two coarse ground checks, three widths, ten crossings
and a ramp intrusion). These samples exclude off-deck points and do
not certify the width or vertical clearance of every ramp.

### Graded crossing and shoreline, 15 December 2026

The final footprint retains both spans, the bore and about 430 m of
Oakland approach. The 114-cell graded export includes the separate
Bryant pier and 55 sea cells. It wrote 2,452 tiles. The bridge generator
reproduced all 51,541 members from the reduced map clip. The two tunnel
outputs also reproduced byte for byte.

The earlier 7.87 and 7.94 m landing guesses met the graded ground
before a crest. The car lost wheel contact there for up to 17 frames.
The updated profiles use the graded approach beyond the crest as the
tie point. Projecting the pavement at the build's 4.8% transition
grade puts both deck ends near 8.58 m. Ease the last 24 m of each
deck into that slope. The transitions reach 32.044 m eastbound and
36.784 m westbound. These elevations are inferred. The measurements
on the exposed parts of the decks are unchanged.

On the joined motorway lines described above, sample indices 1335 to
8790 eastbound and 3740 to 11265 westbound cover 7.408 and 7.477 km.
Both drives finished without resets. Neither landing lost wheel
contact. Westbound had continuous contact after launch. Eastbound
the car briefly lost contact for two frames near the island exit
where a covered deck is lifted onto graded ground. The checker lists
a 0.341 m drop between stations 60 and 62 of w1212176124. Leave
the terrain and road checks enabled here.

The T0 scan found no gaps along the two driven deck lines. Minimum
sampled overhead room was 4.98 m eastbound and 5.18 m westbound.
The scan excludes other levels where a roadway narrows. It does not
certify every lane or ramp. The drive report still flags merges,
ambiguous stacked roads, steps, width and a side ramp clearance.

The parent build with the same San Francisco and island land cells
reported the same 21 build failures, line for line, including trail
and ramp ground intrusions, grade, moves, a parking tag and deck
conflicts. The larger footprint had five additional grade-change
readings (271 versus 266), with 340 crossfall readings in each.
The build exits nonzero. The ground mesh checks passed at all five
levels. Daylight captures use the gameplay tint #788678 for unknown
ground. Water stops at the edge of the exported cells.

### Portal survey and support check, 28 December 2026

See the dated views and map offsets in yb-tunnel/notes.md. The tube
keeps the arch, slab and openings. The two approaches carry the side
walls from Blender. The old east panels, piers and floating recess
strips are gone. Both ends use the upper way's station at the shared
node. The west way points away from the portal.

Set WK_PYTHON to Python with bpy and run the same make.mjs command as
above. It reads the evaluated Blender boxes from world/generators/yb-portals.py.
To save the editable source scene, run
`"$WK_PYTHON" -B world/generators/yb-portals.py "$WK_ASSETS"`
from the places checkout. Each end has its own collection. Show one
at a time, with the chosen level visible. The exported members use
through_level for distance and the normal bridge collision.

The old tubular rail centred at 1.10 m cleared its parapet by 57.5 mm.
At 1.025 m it seats into the 0.995 m top. The cycle deck started at
12.55 m, 145 mm outside the edge beam. Moving the strip and both rails
250 mm towards the beam gives 105 mm nominal bearing. The rail now
leaves view with its posts. These are section checks, not measurements
of the real fastenings. Longitudinal joints on curves still depend on
the individual chords.

The typical Skyway spacing, hanger pitch, hidden profiles, lower road
offsets, truss sizes, lighting and assumed water footings remain fits.
The cable and box alignments on the east span use different roadway
frames. Individual bearing seats, the loaded shape of the cables and
the connection of the far hanger feet to the opposite deck have not
been surveyed.

The steps retain solid fill behind each course. Its height below the
coping and the concrete ends are estimates from the approach photos
and the aerial view. The same Blender scene supplies the backing on
the tunnel way. Regenerate both structures together as described in
yb-tunnel/notes.md.

## Landward cable ends

At station 2878.9 the 56 by 41 m anchorage envelope concealed the
mapped Spear Street pier. Street View from Spear and the upper deck
(September 2026) and the Embarcadero (January and May 2025) shows a
narrow support and no enclosing roof across the upper roadway. Omit
the six speculative paths here. Keep the offshore anchorage, both
roadways, their finishes and the cable paths. The transition pier
piece receives the cable ends.

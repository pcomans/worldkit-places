# Treasure Island and Yerba Buena Island: measured notes

Place-specific notes for the world-harness trial place in this directory
(`place-areas.json`, the two islands as one place of two areas; `place.json`
and `place-ybi.json` as in README.md). The template repository keeps its
rules in general words (docs/GRADING.md and the others); what a build of
this place found, with way ids, coordinates and street names, is kept here.
World coordinates below are `x, z` (east, south), as the build prints them.

## Round H (2026-11-14, world-harness e164a51, branch phase2h/round-f)

Builds: the two islands (`place-areas.json`, `--grade`) 671 s, peak 5.1 GB;
Treasure Island alone (`../slice/place.json`) 302 s, peak 4.8 GB; M1 Pro,
one build at a time (a test sweep and a slice check ran beside them).

- **The two-island build fails, by design, on six named spots** (Large
  moves: every patch of the field moved more than max_move_m = 2 m off the
  survey is named and fails until this place accepts it with its size):
  - `tunnel_mouth:w50691047:end` 7.756 m: the east portal of the Yerba
    Buena tunnel, the field's largest move, at 510, 1514: the I-80 stub
    w52527662's mapped width (12 m) is wider than the trench between the
    wing walls, so its north-west edge is cut 7.8 m into the slope beside
    the wing wall w643588094.
  - `retaining_wall:w1249412147` 6.641 m at 287, 1555: the tank yard's
    fence on its unmapped 7-10 m step (a suspected wall under a fence); the
    road beside it is cut into the step.
  - `retaining_wall:w1170347860` 3.714 m at 626.5, 1403.5: the bank on the
    left of the Treasure Island Road link w1034687991 from about 33 to 58 m
    along it (the survey 3-4 m up 3 m from its centre line). The fit's
    crossfall limit splits that bank between the road's centre (lifted
    0.4-1.2 m over the survey) and its edge (cut 2-2.6 m): the "road lifted
    0.7-1.2 m beyond the deck" the round-G review saw is this bank, not the
    covered stretch.
  - `retaining_wall:w1370667344` 3.665 m at 154, 1434: Yerba Buena Road's
    cut beside its retaining wall.
  - `bridge_end:w237731428` 2.971 m at 635.5, 1414.5, within 15 m of
    one of the east span approach's ends (what moves it there is not
    inspected further).
  - `retaining_wall:w643588095` 2.572 m at 497.5, 1549: the east portal's
    other wing wall.
  No accepts were added to `place-areas.json` (that is the owner's
  decision). Pictures and the web export were made from a build of a
  scratch-only copy that accepts these six with their sizes.
- Treasure Island alone passes: largest field move 0.81 m, nothing past
  the limit; todo: 2 bridge ends, 3 retaining walls.
- **Under the off-ramp** (w1034687991 under w1034687990): the covered
  stretch is now 9.8-36.3 m along the road (the deck's own reach 23.3-29.3
  m, each end widened to open ground; round G 17.3-35.3 m with a fixed
  6 m margin). The survey's hump runs from 13.5 m (44.7 m) to 33 m
  (43.9 m), peaking at 51.0 m at 22 m: it begins 12.8 m before the
  crossing and ends about 6 m after it. Round H's road runs straight from
  44.87 m at 9 m to 44.3 m at 35 m (round G kept a crest of 1.6-2 m under
  the deck, 46.4 m at 21 m); the stretch's ground move off the survey,
  its size, is 6.82 m (listed, not failing: a covered stretch's move
  does not fail). Profile: round-h scratch `profile-under-offramp.txt`.
- The east portal's mouth stretch is 5 m (found from where the survey
  reads as open ground; round G 6 m fixed); the road's centre line ends
  1.18 m under the survey there.
- Covered stretches: 20 under structures (each its own
  road_under_structure item, the longest 26.5 m), 1 at a mouth. Round G
  merged some (79-123 m on w1034687991 under three decks): the deck
  footprints there read open ground at once, so they stay apart now.
- todo.json counts: tunnel_mouth 4, bridge_end 12, road_moved_too_far 0,
  ground_moved_too_far 0, road_under_structure 20, retaining_wall 47
  (every mapped retaining wall now, 7 more than round G's 40 suspected),
  odd_water 1.
- The gate: no fault of the mesh, nothing undrivable, 0 conflicts. Worst
  ways as round G: w8916394 change of grade 0.28 (bound 0.3), w8917525
  0.25, w131826261 crossfall 0.49 (bound 0.6), w440000111 0.484, w8916443
  0.242, w1055870064 0.24; w1034687991's worst crossfall 0.41 at 629.7,
  1400.8. Treasure Island alone: worst crossfall 0.33 (w484288320).
- Coarse levels: the level-3 border still lies up to 4.21 m under the finer
  ground (slice-check), level 4 2.04 m. At the survey's vertices the coarse
  ground sinks more than 1 m under the field in 181 places, in clusters at
  the tank yard (5.8 m, named), the east portal (5.3 m, named), under the
  off-ramp (5.0 m, the covered cut: listed, not failing), at 586, 1496
  (2.2 m, beside retaining wall w1170347861, listed under the limit), 602,
  1510 (1.7 m), 498, 1550 (1.7 m, named), 159, 1433 (1.5 m, named), 631,
  1400 (1.3 m, named) and 635, 1523 (1.2 m).

## Moved from the template's docs/GRADING.md (round G text, as it stood at 05100c8)

These are round G's place-specific passages, kept as they were (round H
changed some of what they describe: see above).

#### Structures found (Structures are not ground)

On Treasure Island and Yerba Buena Island (OSM of 2026-08-27) the rules
find 37 bridge ways (the Bay Bridge's decks and ramps, the bridge trail,
the old Treasure Island Road ramps under construction, 15 small
footbridges, 3 of them on Treasure Island), two tunnels, five approaches
(I-80 between the west portal and the west span, w52721870 and w179235221;
I-80 from the east portal's junction to the east span, w1212176124; the
eastbound off-ramp, w1034687989; a ramp under construction, w11414754) and
eight parapets (the east span's, 0.5 m, about 3.5 km each). What they get
wrong, or cannot tell:

- I-80 from the east tunnel portal to the off-ramp's junction (w52527662,
  47 m) carries the bridge's name but no tag and lies outside every
  outline: it is a road on the ground, in a trench between the portal's
  wing walls (aerial imagery, 2024), and is graded as ground, ending square
  at the portal. Round F took it for a structure (a 'link': an untagged
  way between structures that no other way meets) and left a gap; that
  rule deleted a real road, fitted one way's shape and depended on the
  order structures were found in, and is withdrawn. Its last 6 m at the
  mouth are graded on the road's own grade (Under a structure and at a
  tunnel's mouth): the centre line ends 1.19 m under the survey there.
  The mapped width is wider than the trench the survey shows: at its
  north-west edge, against the wing wall (w643588094), the fit lies up to
  7.8 m under the survey, the field's largest move on the two islands;
  the brush lowers the slope beyond by about 2.4 m and the rest stands as
  a step of 5-6 m in one field cell (field triangles up to 17 in 1 at 510,
  1514). The portal's trench and pit are the survey's own (the owner's
  picture 3 and round G's, 2026-11-14).
- A way that passes under a bridge and ends on one of its nodes would be
  taken for an approach; a ground wall under a deck, inside its outline,
  for a parapet. None is found in these places.
- A place mapped without `man_made=bridge` outlines finds no approaches
  and no parapets: an untagged stub between a tunnel and a bridge is
  graded as ground, its ribbon ending square on both, and the move limit
  fails the build where the fit moves its centre line metres. `bridge:name` alone is not
  read as a structure: OSM puts it on approaches on the ground too.
- `man_made=tunnel` outlines are not read: the ground over a tunnel lies
  inside them (a service road over the Yerba Buena tunnel does).

#### Under a structure and at a tunnel's mouth (round G text)

##### Under a structure and at a tunnel's mouth

A ground road's survey is not its ground in two places, found from the
data alone (covered.mjs):

- **Under a structure.** Where a graded ground way's centre line crosses a
  structure way's (a bridge, deck or approach; not a tunnel) between the
  nodes of both, the bare-earth survey under the deck is interpolated from
  the ground round it, or carries the deck itself. Under the off-ramp
  w1034687990 (a low deck, layer 1) it puts a hump of 6 m on the Treasure
  Island Road link w1034687991, reaching 9 m along the road either side of
  the crossing (44.7 m, 51.0 m at the crossing, 44.1 m: profile every 2 m,
  2026-11-13); the fit cut the road 3.39 m under it (round F's
  `road_moved_too_far`). The covered stretch runs along the ground way
  within the structure's half width (over the sine of the angle they cross
  at, at most four times it) and 6 m more either side (`MARGIN_M`: the
  hump's reach past the deck's side there). Nineteen other crossings on
  the two islands (high decks over Yerba Buena Island's streets, the
  bridge trail over driveways) show no hump: the survey under them is
  smooth, and over their covered stretches the fit lies within 0.46 m of
  the survey (fit.json `covered`). A way that ends on a structure's node, or runs beside it, is
  not under it.
- **At a tunnel's mouth.** Where a graded ground way ends on a tunnel's
  node, its last 6 m: the survey there is the hillside over the headwall.

Over a covered stretch the fit reads the survey at the stretch's two ends,
each at the sample's own offset from the centre line (so the road keeps its
crossfall), interpolated along the way; where the stretch reaches a way's
end (a mouth, or a crossing near an end) the survey's grade over the 10 m
beyond it, carried on. The move limit reads the same ground. The field
round the road is the survey, as everywhere: where the road runs under a
hump the field cuts the road's ribbon through it and brushes the hump's
foot down to it (Measured). `fit.json` lists every covered stretch
(`covered`: way, kind, the structures, from and to along the way, the fit's
largest move off the survey over it); `todo.json` names the ground roads
under each structure in that structure's item.

**Long stretches fail.** Carrying a road on its own grade is for a short
covered stretch. One longer than 60 m (`COVER_LIMIT_M`) fails the build,
named (`road_under_structure`), until the place accepts it: the longest on
the two islands is 44 m (w1034687991 under the three decks of the east
span's approach, 79-123 m along it), the next 36 m and 31 m (streets under
the west approach's decks); 60 m is a third more than the longest, about
three decks' width, and still short enough that a straight grade across it
misses no real crest or dip a driver would feel on these islands.


#### Known gaps (round G text)

#### Known gaps (for the owner)

What a drive round Treasure and Yerba Buena Islands shows that is not
built yet (2026-11-13), each a known gap, not a fault of the ground:

- **Roads end in mid-air where a bridge is not drawn.** Bridges are not
  ground (above), and no deck is drawn yet: the ground road ends square at
  the bridge's first node and the bridge's span is a gap down to the
  surveyed ground under it (the Bay Bridge's ramps on Yerba Buena Island,
  the bridge trail, the small footbridges).
- **Under a low deck the ground is a hump with the road cut through it.**
  Under the off-ramp w1034687990 the survey carries a 6 m hump; the
  Treasure Island Road link under it is graded on its own grade (Under a
  structure), 4.7 m under the hump, and the field cuts the hump down to it
  with 1 in 4 banks: a pit between the roads where the deck should be
  overhead (the owner's picture 7, "the hole looks wrong"). Without the
  deck drawn there is no right ground there; the deck goes on the artist's
  list with its structure.
- **I-80 runs into the hillside at the tunnel portals and vanishes.**
  The tunnel is not drawn: the road ends square at each portal, against
  the survey's hillside over the tunnel; at the east portal the road's
  edge is cut up to 7.8 m into the wing wall's slope (above).
- **Treasure Island's ferry and marina gangways are not drawn.** The ferry
  gangway (w1036802527) and two private marina gangways are tagged
  `bridge=*`, so they count as bridges and, like them, are left out.
- **Roads under construction are not drawn.** `highway=construction` is
  no road class (classify.mjs), so the Treasure Island Road ramps and
  links mapped under construction are neither drawn nor graded.
- **Retaining walls are thin lines on a smeared step.** Where a mapped
  wall retains a bank (Yerba Buena Road's, 2-3 m; the east portal's wing
  walls, up to 11 m by the survey), the ground beside it is the survey's
  1 m smear of the step, a steep strip of ordinary ground, with the map's
  thin wall standing on it. Each is listed for an artist (Walls).
- **Mapped widths are narrower than some roads.** A way without a `width`
  tag gets its class's default (6 m for a residential road): Yerba Buena
  Road beside Panorama Park is about twice that (two lanes, bike lanes and
  parking, Street View, September 2025), so the graded ribbon covers its
  middle and the rest is brushed ground.
#### The move limit (round G text)

#### The move limit

Where the fit moves a graded road's centre line farther off the survey
than the place's `max_move_m` (docs/PLACE.md, `grading`; default 2 m,
way-check.mjs `MAX_MOVE_M`), the build fails and names each such way:
its id, the largest move, where it is (plan position and a `?at=` view,
as the worst ways have) and the stretches along it over the limit
(`fit.json` `move_limit`, way-check.mjs `movesOverLimit`; printed by the
build). Nothing is changed on the road: the fit's surface ships as it is,
and a person decides case by case (owner, 2026-11-13: "Yes, fail and
name"). The move is read along each fitted way's centre line every
quarter metre (half the field's grid, so the survey's bends at its
vertices are read).

**The centre line only.** The edges are not judged: a big move at one
edge with the centre line near the survey is a road cut into a bank or
filled out over a drop, its cross-section level where the ground slopes
across it. The fit wanted exactly that, and the brush, the walls and the
crossfall limit are there for it: on Yerba Buena Road (w1055870064 at
185, 1440) the survey's centre line runs smooth but a cut bank rises 3–7 m
2 m to its left; the service road w1055870071 (276–288, 1544–1554) runs
2 m from a 10–12 m drop to a pad. A rule that read the move 5 % inside each
edge too found 3.6 and 4.3 m there.

**Why it fails rather than changes the road.** Two earlier rules changed
the road where the limit bit, and neither could give a drivable road. The
first put a held stretch back on the survey and brushed the fit in on
either side: steps of up to 3.2 m over half a metre. The second
(2026-11-13) moved whole cross-sections back toward the survey by the
excess over the limit, so the stretch followed the survey's profile at
the limit's offset: it inherited the very roughness that made the fit move
it, and a limit of 2 m gave the Treasure Island Road link a change of grade
of 0.89 where the fit's own is under 0.1 (0.45 at 3 m), with a step at the
junction where the other way's anchors were not moved. A move of metres on
a centre line is the survey disagreeing with the way (a cutting the raster
smooths, a road rebuilt since the survey, a turn tighter than the fit
holds) or a road really cut that deep; which one is a question for a
person, not a rule.

Measured (2026-11-13, the 1 m 3DEP survey): Treasure Island's largest
centre-line move is 0.81 m, 1.19 m inside the default. On Yerba Buena
Island the Treasure Island Road link (w1034687991, at 622, 1417, the ramp
down from the bridge) moves 3.39 m (why the survey disagrees there, a road
rebuilt since the survey or a cutting it smooths, is not checked); the next largest are Yerba Buena Road
(w1055870064, 1.55 m) and the service road w1055870071 (1.16 m). Yerba Buena
Island's place file therefore keeps the default of 2 m, and its build fails
naming w1034687991 until that move is decided (Unsolved spots).

**Beside a road cut into a bank.** The blend reaches at most 20 m at
1 in 4, less where a wall, a building or another road is nearer (No room
for the slope): beside a road cut 3–4 m into a bank it lowers the bank's
foot and the rest stands as a cut face, steeper than 1 in 4, at the edge
of the road's cells, or as a vertical face along a mapped wall (Yerba
Buena Road's retaining wall at 152, 1434 stands 4 m over the road). That
is what such a road looks like: a cut face or a retaining wall beside the
carriageway, not the bank across it.


#### Walls (round G text)

#### Walls

Owner decision (2026-11-13, after round F): the pipeline does not build
retaining walls. "Flag the suspected wall and let a future artist handle
it." Round F's retaining-wall rule (the ground stepped at the wall, a strip
at road height, 1.41 m boxes in half-metre pieces) is gone: it stepped the
field per quarter-metre station with no hysteresis (147 stretches, 82 under
a metre, 41 of a single station that stepped the field but drew no box),
read the hillside behind a wall into its height (13.1 m at the east
portal) and drew stepped, overlapping boxes where a wall turned.

**Walls are not in the field.** Every mapped `barrier=wall` and
`barrier=retaining_wall` (not a parapet on a bridge) is drawn as the map's
thin line on the ground, with an even top (docs/SHAPES.md, Barrier tops),
and the graded field does not read it: the road's blend runs past a wall
as over open ground, up to its reach at 1 in 4. Round E masked every 0.5 m
cell a wall crossed: along an oblique wall the masked cells form a
staircase and the blend came down to it in saw-teeth. Round G first held
the blend to the wall's line instead (no step of the brush crossing it,
held to the slope of the true distance to it): along an open wall the
saw-teeth went, but where a road's graded edge meets the wall (Yerba Buena
Road's cut, 2.5 m, at 168, 1440: the owner's spot) the road's own anchor
cells, a 0.5 m staircase along the oblique edge, stood a cell from the
survey behind the wall and the step between them still showed as teeth.
On a 0.5 m grid a vertical step along an oblique line is a staircase
whatever masks it; without the wall the cut meets the hill by the brush's
smooth bank and the wall stands plain on the ground. What it changes: the
blend lowers or raises the ground behind a wall within its reach, as it
does in a yard without one (a garden behind a road's retaining wall is
cut down as the road is); nothing else in the field depends on walls.

**Suspected retaining walls** (wall-steps.mjs) are found and listed, and
change no geometry. Along every barrier line in the place (walls, retaining
walls, fences, hedges, guard rails), every half metre, the step is the
survey's discontinuity across it: on each side a straight line fitted to
the survey from 1.5 m to 4 m out, both extrapolated to the line, their
difference. The 1 m survey smears a vertical wall over a metre or two, so
the ground within 1.5 m is not read; the fitted slope on each side means a
wall on a uniform hillside reads no step, however steep. The steps are
smoothed along the line by a running median over 4 m, and a stretch is
decided with hysteresis: it begins where the smoothed step reaches 1 m and
ends where it falls under half that. For a `barrier=retaining_wall` whose
high side is on its left (OSM's convention: the low side on the right of
the way's direction) it begins at 0.5 m. Stretches of 2 m or more, adding
up to 3 m, make a suspected wall: one `retaining_wall` item per way in
`todo.json` (Unsolved spots), with its largest step, where, its high side,
whether that agrees with OSM's convention, and the stretches' length. On a
fence it reads "a suspected wall under a fence": the tank yard's fence on
Yerba Buena Island (w1249412147) stands on an unmapped step of about 7-10 m.
Fences are drawn and placed as before (owner: they get touched up later).

**Even tops** (docs/SHAPES.md, Barriers): every barrier's top is drawn in
straight runs, its foot under the ground; drawing only.


#### Inland water (round G text)

On Treasure and Yerba Buena Islands the one inland water area is
w1249412146 (`natural=water`, `water=basin`, 1,402 m², at 64, 1436 on
Yerba Buena Island). Google Earth's imagery of April 2024 shows an open pit
about 10 m deep with near-vertical concrete walls and a flat green bottom,
cut into the hillside beside a trail (the owner's picture pair of
2026-11-13); whether that green is standing water or a cover is not
verified (round F's notes called it a covered reservoir tank, which the
imagery does not show). By its tags it is a basin, so it is drawn as basin
ground on the surveyed ground, not as water, and listed as `odd_water`
(Unsolved spots): its walls and its floor are not modelled; whether to
retag it, model the pit or flatten its floor is a decision for the place.
No inland water on either island is flattened, so the flat-water rule is
exercised only by the tests.
#### Unsolved spots (round G text)

#### Unsolved spots

Owner-agreed principle (2026-11-13): a spot goes on this list only where a
general rule cannot solve it. It is a standing list any later work can add
to, not a phase. Every build writes it, one file beside its other outputs
(`todo.json`, unsolved.mjs), and prints a summary; it repeats no fact the
build computes elsewhere. Six kinds, for now:

- `tunnel_mouth`: a tunnel's end in the place (tunnels are not drawn: a
  gap, the ground road ending square at the mouth), id
  `tunnel_mouth:<way>:<start|end>`; size, the tunnel's length. Its text
  names the ground road's last metres graded on its own grade (Under a
  structure and at a tunnel's mouth).
- `bridge_end`: one item per connected structure, id
  `bridge_end:<its lowest way id>`: the bridge, deck and approach ways
  joined at their nodes (a viaduct with its ramps is one item; gangways
  tagged `bridge=*` among them), with its name (the ways' `name` or
  `bridge:name`, else its class), its ways, its ends in the place
  (`ends`), and what the build did: not drawn, a gap; how many ends meet a
  ground road (which ends square there) and how many stop with nothing on
  the ground; and the ground roads that pass under it, each with the
  stretch graded on its own grade. Size, the length of its ways.
- `road_moved_too_far`: a way over the move limit (The move limit), id
  `road_moved_too_far:<way>`; size, its largest centre-line move. Where a
  structure way lies within 15 m of that move, its text names it as the
  likely cause (the survey under or beside a deck is interpolated, or
  carries the deck).
- `road_under_structure`: a covered stretch longer than 60 m (Under a
  structure and at a tunnel's mouth), id `road_under_structure:<way>`;
  size, its length.
- `retaining_wall`: a suspected retaining wall (Walls), one per way, id
  `retaining_wall:<way>`; size, the survey's largest step across it.
- `odd_water`: an inland water whose outline's ground varies too much to lie
  flat, and every stormwater basin (Inland water), id `odd_water:<way>`;
  size, the ground's range along its outline.

Ids are built from map ids alone, never from positions or lengths, so they
stay the same from build to build while the map does. Each item says where
it is (plan x and world z, and a `?at=` view as the worst ways have), what
the build did there, a size and a status: `open`, or `decided` where the
place's own files carry a decision for that id (docs/PLACE.md,
`decisions`). Decided items stay listed, with the decision. A decision
whose spot no longer exists is reported (`stale`).

**What fails the build.** `road_moved_too_far` and `road_under_structure`
fail it until the place accepts them: `{"decision": "accept", "size_m":
<the size accepted>}`. The build fails again when the item's size later
grows past the accepted size by more than 0.1 m (`ACCEPT_MARGIN_M`), and an
accept that states no size does not pass. No other decision changes
whether the build passes.


#### Measured on Treasure and Yerba Buena Islands (rounds F and G)

#### Measured on Treasure and Yerba Buena Islands

2026-11-14, 8ca558d (round G), the two islands as one place (OSM of
2026-08-27, the 1 m 3DEP survey), grade change 0.1, move limit 2 m, M1 Pro,
Node 26.13.1; each build alone on the machine.

- The build: 662 s (fit 45 s, 289 ways, 0 conflicts, 92 spots, 10 unbuilt
  stretches; field 22 s; levels 0-2 392 s; the gate 93 s), peak memory 5.8
  GB (round F's 3.9 GB was measured with several builds at once; the
  difference is not investigated). Treasure Island alone 301 s, peak 4.9
  GB. Level 0 2,202,359 triangles, level 1 407,459, level 2 149,589,
  level 3 43,091, level 4 20,383; Treasure Island level 0 1,025,749.
- It passes on both places: no road over the move limit (round F's one,
  the Treasure Island Road link under the off-ramp, now reads its own
  grade there: Under a structure), no covered stretch over 60 m.
- The gate: no fault of the mesh, nothing undrivable; 139,036 outer
  strips read; the outline not read beside 10 unbuilt stretches, 62 m in
  all (`gate.outline_unread`; Treasure Island 3, 21 m). Worst ways:
  w8916394 change of grade 0.28 (bound 0.3), w8917525 0.25, w131826261
  crossfall 0.49 (bound 0.6), w440000111 0.48, w8916443 change of grade
  0.24. Treasure Island alone: worst crossfall 0.33 (w484288320).
- Field triangles with two or more road corners steeper than 1 in 2 and
  than the survey under them (the round-E review's measure): 799, 425
  steeper than 45° (round F 943 and 586). With all three corners on the
  road: 28, none steeper than 45° (round F the same), up to 0.67 at 636-638,
  1429-1433 where two motorway links run side by side at different
  heights. The steepest are the east portal's road edge against the wing
  wall (17 in 1, above) and the cut under the off-ramp (11 in 1 at 624,
  1419: the Treasure Island Road link 4.7 m under the survey's hump).
- Covered stretches (Under a structure and at a tunnel's mouth): 16, the
  longest 44 m; the fit lies up to 4.74 m off the survey over one (the
  hump), at most 0.46 m over the others.
- Unsolved spots (`todo.json`): 4 tunnel mouths, 12 structures, 40
  suspected retaining walls (9 of them under a fence), 1 odd water; none
  failing. Treasure Island alone: 2 structures, 3 suspected walls (all
  under fences).
- Levels 3 and 4: the deepest skirt is each level's own, 1.2 m and 2.4 m
  (round F 6.69 m and 3.99 m); the coarse borders lie at most 0.80 m (level
  3) and 1.55 m (level 4) over the finer ground, and up to 4.2 m under it
  (a step down from the finer side). `tests/slice-check.mjs` and the
  whole-ground check pass on both places.
- Driven as in round F (game/tests/slice_test.gd `--start=849VRJ6J`, raycast
  / wheeled car, three runs, identical to the hundredth): along the road at
  5 m/s p95 1.02 / 2.07 m/s², p99 1.53 / 3.15, no hops; at 15 m/s p99 13.3 /
  11.2, 10 hops each (round F 13.4 / 13.8). Across the quarter line at 180,
  1441 at 5 m/s p95 0.96 / 1.84, no hops; at 15 m/s 14 and 11 hops (the
  same as round F).

##### Round F

2026-11-13, e7cc29d (round F), the two islands as one place of two `areas`
(OSM of 2026-08-27, the 1 m 3DEP survey), graded with grade change 0.1 and
the default move limit of 2 m, M1 Pro, Node 26.9.0. The build times are
not comparable with earlier rounds: both builds ran at once, under the
test suite, a sweep, mutation runs and another program using the machine
at low priority.

- The build: 3,072 s (fit 75 s, 288 ways, 0 conflicts, 83 spots, 10
  unbuilt stretches; field 37 s; the gate 474 s), peak memory 3.9 GB.
  Treasure Island alone 1,155 s, peak 3.0 GB. Level 0 2,215,425 triangles
  (2,201,097 at f06eaac), level 1 426,577 (407,907), level 2 163,855
  (150,187): the retaining walls' steps and the outer strips' carried
  slopes. Treasure Island level 0 1,025,837.
- It exits 1 on one item only, by design: the move limit names the
  Treasure Island Road link (w1034687991, 3.39 m at 622, 1417) until the
  place decides it (Unsolved spots).
- The gate: no fault of the mesh, nothing undrivable on either place,
  with the cross-sections now also read out to the ribbons' outline
  (138,840 outer strips on both islands). Worst ways: w8916394 change of
  grade 0.28 (bound 0.3), w8917525 0.25, w131826261 crossfall 0.49 (bound
  0.6), w440000111 0.48, w8916443 change of grade 0.24. Treasure Island
  alone: worst crossfall 0.33 (w484288320).
- Field triangles with two or more road corners steeper than 1 in 2 and
  than the survey under them (the round-E review's measure): 943, 586
  steeper than 45° (1,294 and 732 at f06eaac). With all three corners on
  the road: 28 steeper than 1 in 2, none steeper than 45° (172 and 18).
  Up to 20 of the 28 are steeper than the gate's crossfall bound of 0.6
  (worst 0.67), all at 636–638, 1429–1433, where two motorway links
  (w440000111, w1170347858) run side by side at different heights over
  ground that is itself 1 in 2 (0.51–0.55); the gate's readings there are
  0.48. The rest are cut and fill faces beside the roads (No room for the
  slope) and the retaining walls' hidden steps.
- Retaining walls: 147 stretches, 1,544 m, up to 13.1 m high (the east
  tunnel portal's wing wall w643588094); 79 stretches leave a bank of more
  than a metre behind the wall or between it and a road (listed). Treasure
  Island: 4 stretches of one wall, under 3 m in all and under a metre high.
- Inland water: none on either island; the one water area, w1249412146
  (`water=basin`), is basin ground (Inland water).
- Unsolved spots (`todo.json`): 4 tunnel mouths, 15 bridge ends, 1 road
  moved too far, 79 retaining walls with a bank, 1 odd water (the basin);
  Treasure Island alone 2 bridge ends.
- Driven as in round E (game/tests/slice_test.gd `--start=849VRJ6J`, the
  raycast car first, the wheeled second, on round E's added car start on
  Yerba Buena Road at 140, 1425): along the road at 5 m/s p95 2.07 / 1.02
  m/s², p99 3.08 / 1.53, no hops (f06eaac: 2.06 / 1.02, 3.15 / 1.53);
  at 15 m/s p99 13.8 / 13.4 and 10 hops each (11.2 / 13.3, 10 hops). Across
  the quarter line at 180, 1441 at 5 m/s p95 1.82 / 0.96, no hops (the
  same); at 15 m/s 11 and 14 hops (10 and 14). At 5 m/s the same; at
  15 m/s the raycast car is a little worse on the road (p99 13.8 against
  11.2, one hop more at the crossing), not checked for run-to-run noise.
  The hops at 15 m/s are the road's own crests, which this round did not
  touch.
- The whole-ground check passes on levels 0, 1 and 2, in the build and
  on the built directory; `tests/slice-check.mjs` passes on both places:
  the coarse tiles' borders lie up to 6.3 m (level 3) and 3.5 m (level 4)
  off the finer ones', each covered by its own skirt (deepest 6.7 m and
  4.0 m).


## Round I (2026-11-14, world-harness 597c165, branch phase2h/round-f)

Builds: the two islands (`place-areas.json`, `--grade --start=849VRJJH`)
674 s, peak 5.5 GB, exit 1 on seven named spots; Treasure Island alone
(`../slice/place.json`, `--grade`) 297 s, peak 4.9 GB, exit 0. A covered
stretch now fails by its move, each item lists its patches (`by`: the
roads whose surface or blend makes them; `step_m`: the largest step across
one 0.5 m field cell), and an accept names each patch.

- `tunnel_mouth:w50691047:end` 7.756 m, 2 patches, by w52527662 (the I-80
  stub's edge cut into the slope); one-cell step 9.5 m at 509.25, 1513.75.
- `road_under_structure:w1034687991:w1034687990` 6.822 m (new as a
  failure: the off-ramp's covered stretch cut through the hump under the
  deck), 1 patch of 298 m², by its own way; step 5.2 m at 625.25, 1418.75.
- `retaining_wall:w1249412147` 6.641 m (tank yard fence), by service road
  w1055870071 +6.64 m; step 7.4 m at 280.25, 1549.75. Cause looked into:
  the road's mapped left edge lies over the bench face (its fit at about
  85 m over survey 78-81 m); the storage tank w1011514709 (a building, so a
  mask) stands 4-5 m away, and the brush is held to 1 in 4 of the mask:
  about 1 m of bank, the rest a cliff at the road's edge. A true conflict
  between the mapped width and the terrain, not a brush bug; left named.
- `retaining_wall:w1370667344` 3.665 m, by w1055870064; step 0.6 m.
- `retaining_wall:w1170347860` 3.109 m, 2 patches, by w1034687991 (-3.1)
  and w1034687988 (-2.1, a 0.25 m² patch at 585.5, 1496.5); step 4.0 m.
- `bridge_end:w237731428` 2.971 m, 1 patch of 0.5 m², by w440000111
  +2.97 m; step 4.2 m at 635.25, 1414.25. Cause looked into: road
  w440000111's edge at 49.6 m and the lowered covered off-ramp (44.1 m)
  are 7.5 m apart, with a survey gully (44.3 m) between them; at 1 in 4
  the ground can climb 1.9 m there, so steps are unavoidable. The brush's
  up/down split holds each side to zero where they meet, leaving 2.0 m at
  the off-ramp's edge and 3.0 m at w440000111's edge. A true conflict, not
  a brush bug; left named.
- `retaining_wall:w643588095` 2.572 m, 3 patches, by w8916443; step 2.1 m.

The shot list for `game/tests/shots.gd` (`--spots=`) is `shots.json` here
(the owner's three cell-border spots of 2026-11-12; same origin as
`../slice/place.json`).

## Tunnel mouth piece (2026-11-14, world-harness branch phase2i/tunnel-mouth)

The first hand-made piece: `pieces/yb-east-portal/piece.json`, written by
`pieces/yb-east-portal/make.mjs` (a frame along the portal's face and a few
measured numbers), listed in `place-areas.json` (`pieces`) and naming
`tunnel_mouth:w50691047:end` with `"decision": "piece"`. Backups of the
place file and these notes before the edit: `*.bak-2026-11-14-tunnel-mouth`.

**What the data says.** The portal's face is the segment of the
`man_made=tunnel` outline w1011831667 (and of the retaining wall
w643588094) from 493.6, 1498.8 to 515.6, 1518.2 (29.3 m). The lower deck's
tunnel w50691047 (layer −2) and the upper deck's w11415208 (layer −1) both
end on it, 3.3 m apart; the upper deck leaves on the bridge w497579295
(layer 3), drawn 3 m beside the ground road w52527662 over its whole
length: the transition structure's upper deck stands over the lower deck's
road. In the face's frame (u along it from its north-west end, w in front)
the 2023 1 m survey has the trench floor at 56.1 m at the face (u 6–22),
rising 3.6 % outwards (56.9 m 24 m out), banks rising about 1 in 1 to the
bench at 70 m (north-west from u ≈ 2, south-east from u ≈ 30), the face's
ends and the bench over the portal at 70.1–71.0 m up to 4 m behind it, the
hill above rising past 73 m 6 m behind it. w643588094 maps a block 7.6 ×
2.7 m beside the north-west end and a wall along the trench's south-east
side (u 35.3, w 2.5–11.7).

**Imagery looked at** (looked at only; nothing saved, traced or measured
from pixels): Google Earth 3D of the portal, imagery dated 2024-04-01 (the
earlier earth-compare picture in the session scratch); Google Maps Street
View on the lower deck just east of the portal, captured Sep 2026 (the
lower deck runs under the upper deck's slab there); Google Maps satellite.
Looked 2026-11-14. The face is a flat headwall with an arched opening and
pilasters, stepped wing walls either side, the upper deck entering the
arch over the lower deck.

**The piece** (grey box): the face (u 0–29.3, top 71.0 m, 4.5 m thick)
with the lower deck's opening u 6–25 from the floor to 62.3 m, the upper
deck's slab across it to 63.3 m and the upper opening, an arch springing
at 65.5 m to a crown at 69.3 m; a 3 m stub behind both openings, closed by
a black back slab (the car stops there), its sides and ceiling lined dark;
pilasters 3.5 m forward either side of the lower opening; the north-west
block and the south-east wall as OSM maps them, 0.8 m thick to their high
side, tops even at 70.5 m. Ground: one patch, the trench floor on its
3.6 % grade from 0.75 m under the stub's back slab out to the footprint's
front edge 23 m out, its corners null (the build's ground) along the
banks' feet and the front edge every metre. The footprint u −9 to 43, w −10
to 23. Guessed: the openings' heights and the arch (the survey has no
structure; 14 ft posted clearance), the face's thickness, the walls'
thickness, the stub's depth (kept to 3 m so the bench behind stays under
the face's top: deeper, the hill over the stub would need a lid).

**The upper deck is not drawn** (bridge_end:w35536683's structure; this
said bridge_end:w237731428 until the second fix round, wrongly: that is the
east span's approach, its ends 110 m and more away), so the upper opening
has nothing going into it and the lower deck's road lies open
to the sky where the real one runs under the upper deck.

### Review fixes (2026-11-14, later the same day)

Backups before these edits: `*.bak-2026-11-14-tunnel-mouth-fix` (the place
file, these notes, and `pieces/yb-east-portal/piece.json` and `make.mjs`).

**What the footprint holds, decided.** The harness now fails a build when a
footprint holds a spot without a piece decision of its own, and when it
holds a barrier or building its piece file does not list in `replaces`.
The footprint (u −9 to 43, w −10 to 23) holds:

- `tunnel_mouth:w50691047:end`, the lower deck's mouth: the piece (as before).
- `tunnel_mouth:w11415208:start`, the upper deck's mouth on the same face,
  3.3 m away: decided `piece` (withdrawn in the second fix round: the piece
  does not resolve it). The piece draws its opening (the arch over
  the upper deck's slab) and the dark stub behind it, which is all a mouth
  is; the viaduct leading into it stays its bridge's item. The footprint
  cannot be shrunk off it without leaving the face.
- `retaining_wall:w643588094`: decided `piece`, and the piece lists
  `w643588094` in `replaces`. The whole 65.6 m line lies in the footprint:
  its middle segment is the face itself, its legs the wings, which the
  piece draws; the item's text now says the piece draws it instead of the
  map's thin line.
- The upper deck's bridge (w497579295 ends on the face): wrongly named
  here as failing for its ground 2.97 m off the survey; that is
  bridge_end:w237731428, the east span's approach. The upper deck's way is
  in bridge_end:w35536683 (an end exactly at the upper mouth, 0.056 m,
  open, not failing). Corrected in the second fix round.
- The tunnels' west mouths (`w11415208:end`, `w50691047:start`): no
  longer held. Their tunnels run through the footprint behind the face,
  but a mouth is held by its point only (harness `heldSpots`).

**Imagery looked at** (looked at only; nothing saved, traced or measured
from pixels), 2026-11-14: Google Maps satellite, top view of the portal
(map data 2026): the headwall a long concrete strip, a short wall coming
forward from each end of it, the trench under the upper deck's viaduct,
trees on the banks beyond. Street View attempts on both decks just east
of the portal returned only user photospheres inside the tunnel
(Aug 2019), nothing of the wings; Google Earth web did not render.

**The wings, redone** (replaced again in the second fix round, below; reviewer: the walls sat as caps at bench height on
top of survey cliffs, the north-west block read as a stepped strip ending
in mid-air, the south-east wall's outer end stood in the air). The survey
has banks falling about 1 in 1 from the bench at 70 m to the trench floor
at 56 m beside the face's ends: read here as the lidar's view of stepped
wing walls (the earlier Google Earth look saw stepped wing walls). Now, in
`make.mjs`:

- Stepped wing walls either side of the face, from w 0 to 3.5: north-west
  over u −7.6 to 3.5 (the mapped block and leg), south-east over u 27.5 to
  35.4 (the mapped legs to w 2.5); and on the south-east on down the steep
  part of the bank under the mapped wall's leg up its top (u 30.9 to 35.3,
  w 3.5 to 11.7; from w 8 the floor's level ground reaches u 31). Columns
  2.2 m along the face and 1.75 m deep, each topped 0.3 m over the
  survey's highest under it and rounded up to a whole metre, a row's equal
  tops one prism; each stands from 1.5 m under the survey's lowest under
  it. So every step comes down to the ground in front of it, the lowest
  beside the pilasters and on the south-east bank to the trench floor's
  level, and no top is more than a column's rise plus 1.3 m over the
  ground under it. (Columns half that size, tried first, read as noise.)
- The pilasters (u 3.5–6 and 25–27.5) stand 5 m forward instead of 3.5,
  over the trench floor's corner, so the floor's step to the banks there
  lies under them (the harness's new inside-the-footprint check).
- The rest of the mapped wall on the south-east (up the bank's top at
  u 35.3 to w 11.7, then to u 41): 0.8 m thick to its high side, in pieces
  of at most 2 m, each 0.6 m over the survey's highest along it, rounded up
  to half a metre, from 1.5 m under its lowest: its top steps down with the
  ground and meets it at the end.

All of this is inference from the map's line and the survey's shape;
nothing beyond them was added except the pilasters' extra 1.5 m.

**The piece test's drive** (harness `game/tests/piece_test.gd`): from 30 m
out on the trench road w52527662 to the stub's back slab, 3 m behind the
face on the road's line: `--drive=525.92,1487.31,504.23,1512.19`.

### Second fix round (2026-11-14, later still)

Backups before these edits: `*.bak-2026-11-14-tunnel-mouth-fix2` (the
place file, these notes, `pieces/yb-east-portal/piece.json` and
`make.mjs`). The harness's rules changed: a footprint *touches* every
unsolved spot any part of which lies in it (its point or ends, any point of
any of its ways' lines, its ground past the limit), and each must be
acknowledged by the piece, either resolved (a piece decision) or listed in
the piece file's `touches` (overlapped, not resolved; then judged as any
other spot). A piece declares `max_move_m`, the largest move off the survey
its ground makes, and every piece decision repeats it.

**The bridge, checked again.** In the full build's `todo.json` the upper
deck's way w497579295 is in `bridge_end:w35536683` (8 ways; an end at
503.654, 1507.678, the upper mouth's point exactly; 0.056 m, open, not
failing). `bridge_end:w237731428` (5 ways: w237731428, w329394287,
w1034687989, w1034687990, w1212176124; ends at 638.8, 1414.9 and 631.3,
1426.2) is the east span's approach, 2.971 m and failing, far from the
portal. The notes above and the upper mouth's decision reason named the
wrong one; corrected.

**What the footprint touches, and how each is acknowledged** (the build
lists six):

- Resolved (piece decisions, `max_move_m` 15): `tunnel_mouth:w50691047:end`
  (the lower deck's mouth: the face, its opening, the stub, the trench
  floor) and `retaining_wall:w643588094` (the mapped wall: its middle
  segment is the face, its legs the wing walls; listed in `replaces`).
- Listed in `touches` (the piece overlaps them, does not resolve them):
  `tunnel_mouth:w11415208:start` (the upper deck's mouth: the piece draws
  an opening there, but nothing of the upper deck leads into it, so it is
  not resolved); `bridge_end:w35536683` (the upper deck's bridge: one of
  its ways ends on the face); `tunnel_mouth:w11415208:end` and
  `tunnel_mouth:w50691047:start` (the tunnels' west mouths, about 170 m
  away: their tunnels run through the footprint behind the face). All four
  stay open and none fails the build on its own.

**max_move_m: 15.** The trench floor under the stub lies 14.807 m under
the survey's smear behind the face (at 503, 1512), the largest move in the
footprint.

**The wings, a third time, then the owner's look.** First, per the
coordinator, one prism per leg of the mapped line w643588094 (three on the
north-west, four on the south-east, 0.8 m thick, tops sloping along each
leg on the bench's edge). Then the owner, looking at the stepped wings of
the first fix round: "the right one is not correct, the tunnel is just
concrete". So now: one flat headwall (the face, as before) and one short
plain sloped wall per side, in the face's one colour (#9a968c), no steps,
no blocks, no separate pilasters; nothing of the mapped line beyond the
first leg each side is drawn (the north-west block's other two legs, the
south-east run along the bank's top), though the piece still replaces the
whole line (it would otherwise be drawn across the face's opening).

Each side wall (`make.mjs` `sideWall`) is one rectangle in the face's
frame: from the outer side of the mapped first leg (0.8 m beyond the face's
end: u −0.8 on the north-west, 30.15 on the south-east) across to the
stub's lining 0.25 m inside the opening's side (u 6.25, 24.75), from a
metre back in the face to 5 m in front of it. So no bank shows between it
and the opening, and the trench floor's step to the bank lies under it at
both ends of every field cell (the harness's rule for a solid hiding a
step) out to where the floor's edge takes the build's ground. Its top is
two plain triangles: the face's top (71 m) along the face, and at each
front corner as low as keeps it 0.3 m over the survey everywhere under it:
north-west 71 m at the outer corner (the bench) and 57.2 m at the inner
(the trench floor); south-east 63.2 m outer, 56.7 m inner. Its bottom
stands 1.5 m under the survey's lowest under it. The mapped first leg is
2.7 m long; the walls stand 5 m forward to cover the floor's corner, as the
pilasters did. Inferred, not seen: their length and the slope of their
tops.

**Also changed** for the harness's new rule that a solid hides a step
only where its plan holds both ends of the step and it fills from the
step's low side to its high side: the stub's back is now a block in the
face's colour from 3 m to 4.5 m behind the face, up to the face's top and
a metre past the openings' sides (the floor's back edge, 3.75 m behind
the face, lies under it all along, a field cell's diagonal either side),
with a black slab 0.25 m thick in front of it facing the openings (so the
stub is 2.75 m deep now, not 3); the stub's side linings are 0.25 m thick
(the harness's least for a solid is 0.2 m).

**Imagery**: nothing new looked at this round.

**The piece test's drive**, moved with the stub's back (2.75 m behind
the face now): `--drive=525.92,1487.31,504.40,1512.00`.

### Third fix round (2026-11-14, later still)

Backups: `*.bak-2026-11-14-tunnel-mouth-fix3` (the place file, these
notes, `pieces/yb-east-portal/piece.json` and `make.mjs`). The piece's
shape is unchanged (its looks are frozen); only its `touches` changed.

- `retaining_wall:w643588094` moved from a piece decision to the piece's
  `touches`: replaced, not rebuilt: the piece removes the mapped line so it
  is not drawn across the opening; its further legs are drawn by nothing.
  The harness's new rule allows it there: without the piece its size is
  0.009 m (it does not fail), with it 0.013 m, so the piece does not change
  its status.
- The lower mouth's decision reason says a 2.75 m stub (it said 3 m).
- The harness now reads each spot's ground past the limit without the
  pieces (the field solved again with none) for what a footprint touches,
  and lists both sizes. In a cut-down build of four cells the footprint
  still touches the same six spots; `tunnel_mouth:w50691047:end` (the
  piece's decision) is 7.756 m without the piece and 0.001 m with it; the
  five in `touches` are 0 to 0.056 m either way.
- The harness's brush outside a footprint is the build's again (a change
  of the second round undone). The piece's join stays 0.034 m (slope
  0.048), and every tile of the cut-down build is byte for byte the
  second round's.

## World tree (2026-11-14, world-harness branch phase2j/world-tree)

Decisions and pieces no longer live in `place-areas.json`: they moved to the
world tree at `../world/` (its own local git repository, no remote; the
harness's docs/WORLD.md). `place-areas.json` now says `"world": "../world"`
and holds no `pieces` or `decisions` (backup:
`place-areas.json.bak-2026-11-14-world-tree`). The piece's old folder is kept
whole as `pieces.bak-2026-11-14-world-tree/`; these notes' backup is
`NOTES.md.bak-2026-11-14-world-tree`.

- `tunnel_mouth:w50691047:end`'s piece decision, unchanged, is
  `world/849V/RJ/6M/spots/tunnel_mouth.w50691047.end/decision.json` (the
  mouth's point lies in cell 849VRJ6M).
- The piece is `world/849V/RJ/pieces/yb-east-portal/` (its footprint crosses
  the cells 6M, 6P and 5P of 849VRJ, so it is filed in the 6-digit square):
  `piece.json`, `make.mjs`, `evidence.json`, `notes.md`. Its shape is
  unchanged (re-running `make.mjs` gives the same geometry); `make.mjs` now
  reads `ybi/place-areas.json` by default and gives every part a photo
  evidence label: seen, the portal face (a portal with two decks, Google
  Earth 3D, imagery 2024-04-01) and the two side walls (a short wall coming
  forward from each end of the headwall, satellite top view looked at
  2026-11-14), every dimension of them noted as inferred; guessed, the five
  stub parts and the trench floor. `evidence.json` lists the five looks
  recorded above (Tunnel mouth piece; Review fixes), including that the
  first look's Street View note (captured Sep 2026) and the second's (only
  user photospheres inside the tunnel, Aug 2019) disagree.
- The build writes `open.json`/`open.md` for every cell it builds and
  `summary.json`/`summary.md` for 849VRJ, 849V and the root into the tree.

## Sea cell 849VRJCC (2026-11-23, worldkit aefaa89)

`place.json` lists one sea cell, `"sea_cells": ["849VRJCC"]` (harness
docs/PLACE.md, `sea_cells`). Why: the cell is open water south-west of
Treasure Island with no land in it, so no outline covers it and it was not
built; it is the one cell missing from the 4 × 4 block 849VRJCC-x4, and
listing it makes that block whole (owner, 2026-11-22). The build makes it
the water at the place's level (−1.08 m) and nothing else, at every level.

**The map extract was cut again, offline.** A place with sea cells needs
`data/clip.geojson` beside `place.json`: the polygon the extract was cut to
(the outline and the sea cell) and the extract's SHA-256 (`extract_sha256`).
The extract this place had (`4cf17ab6…c2c1`, `sources/osm-and-terrain.md`)
was a box cut and has no such record. The map snapshot cannot be fetched
again: it is an OSM API map call of 2026-08-28, and the API serves today's
map. So the extract was cut again from the snapshot kept on disk
(`treasure-island/data/osm/treasure-island-2026-08-27.osm`, SHA-256
`3b6f6af31a1c82de3fa51fcbc02fe7e3723fdb629c948ae6523ef46c157b4549`, the
recorded `3b6f6af3…4549`), with the harness's own fetch functions at
aefaa89 (`clipGeoJson` and `osmPlan`'s `osmium extract --polygon
data/clip.geojson --strategy smart --set-bounds`, then the record rewritten
with the extract's SHA-256, as the fetch does), without the network. The
new extract is SHA-256
`3b19b3182607d43140a20666eb20a33efe7179bb2ebaa5824409bb076dbec943`
(280,890 bytes); the record's `extract_sha256` is the same. Against the
box cut it holds nothing new or changed; it lacks 364 objects (292 nodes,
68 ways, 4 relations) outside the outline and the sea cell: marina and
Coast Guard piers and their private gangways, the ferry terminal's
pontoon, ferry route and footways off the gangway, the Bay Bridge's tower
footprints and cable-stayed deck pieces off Yerba Buena Island, the three
rock islets, a breakwater, the Transbay Tube outline, and one private
service road (w484287787).

**Measured effect of the re-cut on the place's edges** (the place built
with and without the sea cell at harness aefaa89, tile by tile; only the
re-cut changes these, the sea cell is far from both):

- The private service road w484287787 lies just outside the outline; its
  drawn width reached in. It is gone: 12 triangles fewer (road 8 → 2,
  terrain 8 → 2) in 849VRJCP-se at levels 0 and 1 and in 849VRJCP at
  level 2, at x 627.2–628.0, z 330.3–332.0; the coarse tiles 849VRJCP-x2
  (level 3) and 849VRJCJ-x4 (level 4) lose 2 triangles each there.
- The ferry gangway w1036802527 (a 6 m guessed deck at the place's edge,
  849VRJ8H+M3) lost the ways it met outside the place (the terminal's
  pontoon and its footways). Its inner end, joined to w1222514694, stays at
  4.068 m; its outer end at x −132.83, z 786.70 moved from 3.762 m (sloped
  towards the ways outside) to 4.068 m (level), 1.794 m over the ground
  instead of 1.488 m; its steepest grade 0.076 → 0.025. The tiles that
  carry the deck change only in it: 849VRJ8H-nw (levels 0, 1), 849VRJ8H
  (2), 849VRJ8G-x2 (3), 849VRJ6C-x4 (4).
- Eleven deck records `not drawn: it lies outside the place` (the marina
  gangways w1222505181 and w1222523119 to w1222523126, the Coast Guard's
  w864132645 and w864132649) are no longer listed: those ways are not in
  the extract. Nothing drawn changes with them.

The sea cell's own tiles (849VRJCC-ne/-nw/-se/-sw at levels 0 and 1,
849VRJCC at level 2) are new and hold only the water at −1.08 m; the
coarse tiles that contain it (849VRJCC-x2 at level 3, 849VRJCC-x4 at
level 4) change only in their water triangles. No other tile changes; the
neighbouring cells 849VRJCF and 849VRJFC are byte for byte the same. The
build fails on the same 6 known items as without the sea cell. The survey
count `no_data_outside_outline` is 124,965 vertices in 16 cells (122,185
in 15 without): 849VRJCC's margin beyond the block, 4,460, is counted
under it, and 849VRJFC's drops from 10,676 to 8,996 (its margin inside the
sea cell is known sea, not counted).

On this machine the extract, `clip.geojson` and the terrain are in
`world-harness-data/first-place-sea-cell/data/` (this folder's `data` is a
link to it, as Git ignores `data/`); the box-cut extract stays in
`world-harness-data/ybi/`. The world tree's generated lists were not
rewritten in Git: a build at aefaa89 rewrites every one of them (harness
changes since they were written, besides the sea cell's new cell
849V/RJ/CC), which is left for its own change.

## Sea area (2026-11-25, harness branch world/sea-cells)

`place.json` states a sea area instead of listing the sea cell (harness
docs/PLACE.md, `sea_area`): the 4 × 4 block 849VRJCC-x4, whose one cell the
outline does not cover is 849VRJCC. The build finds the sea cells from the
map's coastline; on this place that is 849VRJCC alone, as before, so the
world keeps its 61 cells.

Why the block and not the cell's own rectangle: the build reads which side
of the coastline a cell is on at the coastline nearest its middle (here
254 m off, on the island), and only trusts that when the straight way there
lies inside the extract's polygon. With the cell alone it does not, and the
cell is undecided (not built), on both snapshots (measured with the
harness's classifier, evidence in world-harness-data/world-test-plan/sea-cells/real/).

**The extract was cut again, from the pinned snapshot** (owner,
2026-11-25: the first place moves to the current snapshot,
`norcal-261117.osm.pbf`, the second place's; `sources/osm-and-terrain.md`).
The frozen 2026-08-28 snapshot the old extract came from was deleted with
its folder on 2026-11-25, so the old map cannot be cut again. 849VRJCC is
sea on the new map (nothing but water mapped in it; the bay's relation's
`gnis:feature_id` and `wikimedia_commons` are non-physical keys now).

What changed in the map (old extract `3b19b318…c943`, cut to the outline
and the cell, against the new one, counted by the harness's own reader
over every object; the full list with ids is in the author's evidence,
world-harness-data/world-test-plan/sea-cells/real/first-place-mapdiff.tsv):

- Inside the old extract's polygon: added 2 buildings, 41 road objects
  (ways and nodes: crossings, signals), 40 paths, 32 barriers, 33 ground
  covers and 28 others; removed 4 road objects (one way), 1 path, 3
  barriers, 2 ground covers, 4 others; geometry changed for 3 buildings,
  70 road and 61 path objects, 16 ground covers, 15 barriers, 23 others.
- Tags that change how something is built: 1 bridge (w1000066948:
  `man_made=bridge` became `bridge=yes`), 2 buildings (a type, one
  `building:levels=6` added), 13 roads (surfaces, lanes, a signal became a
  stop), 30 paths (access, one footway now a path), 4 ground covers (one
  residential land use now construction), 4 barriers. Address and other
  tags only: 146 buildings, 166 other objects.
- Only in the wider polygon (the sea area's block, new): 9 coastline ways
  (the old extract held none), the bay's relation, 11 others.
- The world tree's map ids all hold: the decision's way w50691047 and the
  piece's ways (w11415208, w35536683, w52527662, w643588094) are in the new
  map with the same geometry and tags.

Not rebuilt: the place and its demo stages are built again only when the
harness branch lands (world/sea-cells: `sea_area`); a build of this place
at the harness's main refuses this file (`sea_area` is a field it does not
know), and the harness branch refuses the old file (`sea_cells`).

## Rebuilt on the new map (2026-11-26, worldkit f7c2199)

The whole place built once on the extract `ti-ybi-norcal-261117.osm.pbf`
with its sea area, after the derive steps were run again on it (the 2023
point cloud on disk, nothing downloaded). Against the build on the old map
(demo-2's last stage, harness left-column at an earlier commit); evidence
and tools in world-harness-data/world-test-plan/rebuild-first/, the faults
by kind and cell in world-harness-data/scale-plan/issues/first-place-261117.md.

- Derived inputs: 303 roofs (2 new: w1562993807, w1562993808; 3 measured
  again for a new outline: w34313520, w291189013, w1473253276; 298 the
  same, byte for byte); 32 deck records (2 new, the footways w1562993841
  and w1562993844, which the survey shows on the ground; 30 the same).
- Cells: 61 full, as before; the sea area finds 849VRJCC sea (0 shore,
  land, undecided, touched or refused).
- Buildings 301 → 303 drawn. The 2 new service buildings on Yerba Buena's
  east shore (849VRJ7R+F6, +C6) are drawn at the default 6 m: the survey
  reads roofs of 2.1 and 1.3 m there but at two levels, not trusted.
  w1249412093 (849VRJ9H+R6) is now drawn 18 m tall from its new
  `building:levels=6`, while the survey measures 5.0 m (not trusted:
  5.5 % overhung): a map conflict to look at.
- Roads and paths: 656 → 708 ways classified, 289 → 304 graded. Spots 84 →
  86: new `ground_moved_too_far:w1557792788` (a service road added on the
  south of Treasure Island, 2.171 m, fails the build),
  `road_under_structure:w1562993809:w1000067342` (0.053 m),
  `retaining_wall:w1562993806` (0 m); `retaining_wall:w1252737759` gone
  (its fence re-drawn); `w8920387` split, its two spots now under
  w1562993797 at the same sizes.
- Build checks: 6 reasons as before, but not the same six:
  `ground_moved_too_far:w1557792788` new; `retaining_wall:w1370667344`
  gone (3.665 → 0.511 m: the road w1055870064 beside it re-drawn).
- Decks and the drive check: the same 20 measured, 2 guessed, 9 not
  drawn; the same 6 pass and 8 fail with the same criteria; 2 more not
  drawn (the new footways, on the ground). The re-tagged outline
  w1000066948 (`man_made=bridge` → `bridge=yes`) is no longer read as a
  bridge outline; no way or wall depended on it, so nothing drawn changes.
- The piece yb-east-portal and the decision tunnel_mouth.w50691047.end
  apply as before (same numbers; no stale decision).

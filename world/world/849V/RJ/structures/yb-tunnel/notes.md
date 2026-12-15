# yb-tunnel: notes

The Yerba Buena Island tunnel of the Bay Bridge as one structure file (bridge
step S5, slice 1: the closed bore). `make.mjs` writes `structure.json` and the
lower level's hand deck profile `../../decks/w50691047/profile.json`:

    node make.mjs <world-harness checkout> <this place's place.json>

**What it is** (the owner, 2026-12-09): one bore, 160 m long, 23 m wide and
18 m high overall, both decks stacked (the upper westbound, w11415208, over the
lower eastbound, w50691047), two portals. It replaces the hand-made piece
`yb-east-portal` and its decision on `tunnel_mouth:w50691047:end` (deleted;
PHP-297): the tube draws both portals.

**Its length.** The bore runs the upper way's whole 170.5 m (its plan's
stations 0 and 170.483), not the owner's 160 m: the map's ways end a few metres
outside the real faces, whose stations are not known here (world-test-plan
tunnel-cases CASES.md 7.1). The two openings take the ground between the
way's end and the hill.

**Its heights are the plan's.** The upper level is planned by the build's
guess rule between its neighbours' ends. The lower, under it, has its own
hand profile (a level under another is never guessed): straight between its
neighbours' profiled heights at the two portals (w52721870's end, 45.99;
w52527662's start, 49.81), each the upper road over it less 6.32 m (HAER CA-32
sheet 20). The 6.32 m is checked on the build (the upper's plan less the
lower's, along the bore).

**16 ft, not the map's 14 ft.** The map tags both ways `maxheight=14'0"`
(4.27 m). The roadways' `clearance_m` is the design's 16 ft (4.88 m), the
structure's own headroom: a posted `maxheight` is the limit signed for
traffic, set under the structure's room by a margin, and the one clearance
rule reads the structure's number first (DESIGN 4.3). The drive check (P2-3)
reads it.

**Guesses** (all marked in the file): the box for the arch, its walls 0.8 m,
invert and roof 1.0 m; the decks' slabs 17.7 m wide (58 ft) and 0.4 m thick;
the lower's slab drawn 3.3 m to the side of its map line (`u_m`), under the
upper's, as the map draws the lower way about that far off the upper's line;
the backing faces (26 m wide, 9 m under the upper road to 17 m over it,
1 m deep).

**Daylight finish, 2026-12-14.** September 2026 Street View observations
via Browserbase, listed as latitude, longitude, bearing and upward pitch
in degrees with a 75° field of view. Keep the images private.

- 37.8104264, -122.3648604, 206.1°, +5°. The east approach gives the
  stepped concrete arch, paired square piers, cap and upper railing.
  The west face repeats this treatment by inference.
- 37.8091646, -122.3662083, 44.1°, +2°. The upper room has a pale tiled
  lining, a curved ceiling and two continuous rows of lights.
- 37.8086858, -122.3664946, 22.3°, +7°. The lower room has exposed
  steel beams, longitudinal members and separate ceiling fixtures.

The arch follows a sampled parabola inside the structural box. Sections,
spacing, colours and offsets of the fixtures, curbs and stripes are visual
estimates. Both sets of details follow their own shifted road centres.
The first preview hid the lower framing above the concrete soffit.
The underside of the concrete now sits 5.32 m above the lower deck.
Exposed beams and fixtures occupy the space below it, above the
4.88 m clearance envelope. The road profiles stay fixed. The eastern
terraces, coping, flanking panels and rail posts follow the upper
approach in the adjacent bridge generator.

**The map's headwalls: design (review F3, the lead, 2026-12-10).** The map
draws each portal's headwall as a `barrier=retaining_wall` across the road at
the way's end (w643588094 at the east portal, w643588092 at the west). Drawn
whole, the east one stood across the upper carriageway (native play,
2026-12-10). The r2 rule (any wall within 2 m of a tube way's end node, left
out whole) was a second way of doing what the pieces already do, and is gone.
Now a portal face does what a piece does with its footprint (harness
docs/PIECES.md, What it replaces; build-slice.mjs, the barriers' clip):

- The face's plan footprint, across its outline's whole width: from its
  slab's outer surface (its plane outward by its `depth`) back over its
  opening (decided after the measurement below).
- A map wall's stretch inside that footprint is cut out (the same clipLine
  the pieces use); the rest of the wall is drawn. A wing wall running past the
  face's width stays drawn outside it; a wall 2.5 m off the face is drawn.
- The portal lists what it cuts in its `replaces`, as a piece does, checked
  both ways: a wall held and not listed, or listed and not held, fails the
  build. Nothing is cut that the file does not name.

What this leaves on the island (the frame's stations, measured from the map,
scratch/review-bridge-s5/measure/walls.mjs): the west headwall crosses the
road 0.02 m outside the face's plane, inside the slab: cut over the face's
26 m. The east headwall runs slantwise, from 0.3 m inside the face's plane at
one side of the road to 0.3 m outside it at the other: the face cuts its
stretch outside the plane (about 14 m); about 12 m, up to 0.24 m inside the
plane, stays drawn. Measured (S5 r3 build, 2026-12-10,
scratch/bridge-s5/measure/east-walls.mjs): that stretch is drawn from u 0 to
15.7, its base at 55.7 m, on the upper road; native play upper westbound from
the east approach stops against it at the face (route s 42.5 of 260.5 m, run
twice; scratch/bridge-s5/play/run-r3). With the footprint reaching 2 m behind
the face's plane as well (an experiment, not landed), the car drives through
(257.6 of 260.5 m, 0 resets; play/run-r3-expb). The lead's call
(2026-12-10): the footprint reaches back behind the face's plane as far as
the end's opening is cut (the opening's own s; no new number), so a wall is
cut where the ground is opened and under the slab, nowhere else. On the
island the east opening runs 1.99 m in, past the headwall's 0.3 m. The wall w643588095, 26 m in over the
bore, is the hill's and is drawn.

**The east entry's ground lip** (2026-12-10): the survey rose up to 1.6 m
over the upper road in the last metre before the face, under the face's slab.
The opening now runs on under the slab (harness, the lead's option a), so the
lip is gone; the face's floor shows at road height. The lower level drives
through both portals; see the S5 reports.

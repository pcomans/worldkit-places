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
the stand-in faces (26 m wide, 9 m under the upper road to 17 m over it, 1 m
deep, orange until the artist's faces come). Dated photos of the east portal's
face: world-harness-data scratch/bridge-s5/photos (the west's outer face not
found).

**The map's headwalls.** The map draws each portal's headwall as a
`barrier=retaining_wall` across the road at the way's end (w643588094 at the
east portal, w643588092 at the west). The tube's faces draw the portals, so
the build does not draw them (harness: a wall within 2 m of a tube way's end
node; listed in todo.json under the part, `walls_not_drawn`). Drawn, the east
one stood across the upper carriageway (native play, 2026-12-10). The wall
w643588095, 26 m in over the bore, is the hill's and is drawn.

**Open (2026-12-10, native play):** entering the upper level at the east
portal the car stops against the ground: the survey rises up to 1.6 m over
the upper road in the last metre before the face (the real headwall stands
there; the map's way ends about a metre outside it), under the approach deck
w497579295's end and the face's slab. The lower level drives through both
portals; see the S5 report.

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
deck way that passes through the strips at another height (w50690291).

## The lower decks under the upper (u_m)

The map draws each lower way 3.2 to 3.46 m beside the upper's line (measured by make.mjs, every 5 m); the decks
stack (the photos; the tunnel file yb-tunnel draws its lower roadway at u_m 3.3). The lower roadways (west-lower,
ybi-west-lower, ybi-east-lower) are drawn under the upper deck: u_m the median offset (3.45, 3.3, 3.35 m). At
u_m 0 a 17.7 m lower slab stood 1.55 m past the tunnel hole's half width (10.7 m) at the east face (the review of
2026-12-12, Board msg_5882fb32_4). Where a lower roadway hands over to a way it does not bear (the SF approach
w661905443, the island's w1212176124), that way is drawn at its class width on its own line.


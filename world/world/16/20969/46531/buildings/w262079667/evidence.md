# Julius’ Castle authoring record

Run in the standalone demo workspace with its pinned place, WorldKit
checkout, Node and osmium. Only building.json is consumed as geometry.
The other files are the authoring source, description, private evidence
record and measurement scripts. No imagery is included.

    node authors/w262079667/study.mjs
    node authors/w262079667/author.mjs worldkit place/data/telegraph-hill.osm.pbf check
    node authors/w262079667/contacts.mjs

Changing check to write regenerates building.json. The last command
uses tools/surfaces.mjs and the graded tiles in builds/D. It reads the
saved building's stair profiles and support extents in the same frame
as study.mjs. Neither measurement script changes the model.

## December 23 review

I inspected all three stage D samples from shot 09 (D-03-1 to D-03-3
in the private built review) alongside December 2024 castle-montgomery
and October 2022 castle-side, s1 and s2. Nearby source cameras differ
from the orbit. The first version, SHA-256
c4c33a19c13f8c0d873fb042ae4fffd93f7b72931a8e9f4b6383d9d745834254,
had a visible open edge above a sloping apron, 21 front steps ending
at an abbreviated landing and no rising continuation beneath the row of
clipped lights. Shingles looked white in direct sun. The windows read as
flat dark panels with very little separation between frame and pane.

The revision extends the entrance pad to the paved lip, closes the
small notch by the top two treads, links the two landings and adds
the uphill approach with a slatted guard and short pitched cover.
The B23 sections at v around −1 to −0.5 m show the cover rising from
roughly 56.5–56.9 m near u=10 to 57.8–58 m near u=7. Foliage and
the cover itself conceal the exact path underneath. The sloping hood,
its short uphill return and the treads are estimated from both obliques,
the clear heights and the D grade. The public stair farther up the hill,
brick retaining walls, roadside paving and planted bank remain outside
this building. A lower door buried beneath that bank is still omitted.

The shaded side reference supports a darker grey wall over a charcoal
base. The parapet, gable and visible returns use staggered joints in
courses about 0.22 m high. The entry canopy keeps its later dark fascia.
Standing jambs, sills and an arched reveal give the window edges depth.
The more reflective upper and east lights use a lighter glass finish.
Unverified rear openings, unreadable lettering, temporary obstacles and
interiors remain omitted. The distant model simplifies roof slopes and
omits the close stairs, crenels, rails and trim.

## Measurements and checks

The CA_SanFrancisco_B23 study used 24 overlapping EPT nodes totalling
7.1 MB. The 70th percentile per square metre separated broad slopes and
elevations. Median sections across the stair helped isolate the approach
from tree returns. The 48.67 m NAVD88 base is the lowest sampled raw
terrain grid corner bordering an edge, rounded down to centimetres.
Large uphill burial is expected.

The D samples use a grid on each tread and support. Heights are relative
to the existing grade. They cannot establish collision or walkability.

| Element | Result |
|---|---|
| Main flight | 21 inferred risers in 4.75 m from 50.19 to 53.98 m. Minimum tread clearance above ground 0.202 m. Minimum vertical space to the canopy rails about 2.06 m. |
| Uphill flight | 11 inferred risers from 53.98 to 56.00 m. Minimum tread clearance 0.049 m. Minimum vertical space to the underside of the cover 2.04 m. |
| Landing | Upper face clears D by at least 0.132 m. Return fills the 0.37 m notch to the east. |
| Gate and high end | Minimum exposed heights 0.033 and 0.067 m. |
| Entry pad | D grade at the original outboard lip falls to 48.86 m. The revised footing goes to 48.683 m. Samples show at least 0.090 m of burial. At the outer front edge v=−2.42 m the surface is 0.016–0.183 m above D. A side face about 1.49 m high remains visible where the grade drops under the corner. |

The revised building passed the reader, fit, near and far geometry,
coplanar flicker and rounded tile checks. Reproduction matched exactly.
SHA-256 is a85120a361ad8a8cfbe8a7d112cb30b28871d5158ee854ccc73a55b402831b0b.
The file uses the reversed ring starting at the map's vertex 2.
There are 149 volumes, 23,520 near and 2,636 distant triangles,
60 touching face pairs and 459 contacts or overlaps of extents at
roof joins, glazing, trim, treads and other details. No volume was
omitted. The revised geometry still needs a new in-game comparison.

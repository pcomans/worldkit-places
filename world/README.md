# world

## Telegraph Hill and North Beach

The fifth area takes in Telegraph Hill and North Beach, from Washington
Square to Sansome Street. It meets downtown in cells 16/20971/46529 and
16/20972/46529. The land now covers 132 grid cells. The authored looks,
family members and models are the shared tree's own. The eleven
`road_surveys` in `place.json` name the nodes of the pinned November map.

The map is cut from the same `norcal-261117` snapshot with the larger
outline. Its SHA-256 is
`612afab72896142627455ab837cf5a0aacc73ec2518d6b8f1d0d77e2d820a359`.
The lidar is the same USGS survey over the larger area: 28,952 nodes and
1,146,167,499 points. Building heights, roof shapes, decks and trees were
measured again for the whole selection in this place's frame. The trees
use the full San Francisco Public Works street tree inventory (DataSF
tkzw-k3nq) as of December 19, 2026.

The harness must support `road_surveys`, the canted-bays family and deck
measurements of version 7.

## Trees of San Francisco's woods

No source says where in a mapped wood each tree stands, so the harness
plants woods by rule. `object_palette`, `wood` in `place.json` says how
common each kind is: blue gum 15.9, Monterey pine 8.4 and Monterey cypress
3.8, their shares in percent of all the city's trees in the USDA Forest
Service's 2007 survey
([Assessing Urban Forest Effects and Values: San Francisco's Urban Forest](https://research.fs.usda.gov/treesearch/19660)).
These three make up most of the old plantations. That each wood has them in
the city's proportions is a guess.

## San Francisco Bay water

The sea area runs from the Golden Gate to the narrows between Point
San Pablo and Point San Pedro and south to the head of the Bay. It
follows the coastline of the pinned Northern California map. The outer
ring includes the islands so the classifier sees their coasts. It
skirts the surveyed San Francisco wharves to keep the land footprint
at the 99 grid cells it had before Telegraph Hill joined. Two more
surveyed piers (w1222505176 and w1222505177) fall within existing land
cells.

On the pinned map, 9,798 whole level-16 cells lie off the built land.
The standard sea rules select 7,253, including all 55 from the bridge
corridor. Of the 7,198 additions, 602 carry mapped objects classified
as standing in the water. The other candidates remain unknown
(774 shore, 340 land, 778 undecided and 653 refused).

Re-cut the map with the command in `sources.json` against the same
`norcal-261117` snapshot. Generate `data/clip.geojson` with the harness
fetch planner's `clipGeoJson(place)` before extraction and
`clipGeoJson(place, extractSha256)` afterward. The map SHA-256 was then
`3390c82cd2682b8b0a97e376b54d9eaef8e71cbee18fb89e701f6a08dcad587d`.
That change left the terrain, point cloud and water level as they were.

## Downtown landmarks

The individual models below use the shared WorldKit palette and the
building file format. Use WorldKit with the architectural finish swatches
introduced in `a04e9c3c`. Each model has a near form for level 0 and a
simplified form for more distant tiles. The building files are the build
inputs. Their companion scripts regenerate them from the mapped outlines.

To revise one, open its folder and run the following command with absolute
paths and the harness dependencies and osmium installed. For the raised
signs at Hills Brothers, Four Embarcadero Center, Pier 1 and the transit
center, cache Open Sans SemiBold ([SIL Open Font License](https://github.com/googlefonts/opensans))
at `~/.worldkit-cache/fonts/OpenSans-SemiBold.ttf`. The generators bake its
outlines into the near geometry.

```sh
node make.mjs "$HARNESS" "$PLACE/data/world.osm.pbf"
```

The script checks the fit and geometry of both forms. Build the world
afterward to check placement, terrain and passage clearances. The notes
record which details come from observations and which are estimates.
Photographs stay outside this repository.

| Landmark | Map key | Near triangles | Far triangles |
| --- | --- | ---: | ---: |
| [Schmidt Lithograph Building](world/14/5243/11631/buildings/r3493147/description.md) | [`r3493147`](world/14/5243/11631/buildings/r3493147/building.json) | 111,280 | 24,820 |
| [181 Fremont](world/16/20973/46526/buildings/w445566153/description.md) | [`w445566153`](world/16/20973/46526/buildings/w445566153/building.json) | 24,800 | 1,676 |
| [MIRA](world/15/10487/23263/buildings/w939499092/description.md) | [`w939499092`](world/15/10487/23263/buildings/w939499092/building.json) | 73,460 | 8,090 |
| [Hills Brothers Building](world/16/20975/46526/buildings/r2280956/description.md) | [`r2280956`](world/16/20975/46526/buildings/r2280956/building.json) | 148,996 | 19,122 |
| [One Maritime Plaza](world/13/2621/5816/buildings/w1177704958/description.md) | [`w1177704958`](world/13/2621/5816/buildings/w1177704958/building.json) | 55,876 | 452 |
| [Four Embarcadero Center](world/15/10486/23264/buildings/w616812910/description.md) | [`w616812910`](world/15/10486/23264/buildings/w616812910/building.json) | 49,056 | 734 |
| [Shell Building](world/16/20971/46527/buildings/w260282390/description.md) | [`w260282390`](world/16/20971/46527/buildings/w260282390/building.json) | 144,836 | 10,008 |
| [Southern Pacific Building](world/16/20973/46528/buildings/w132238425/description.md) | [`w132238425`](world/16/20973/46528/buildings/w132238425/building.json) | 226,888 | 24,500 |
| [Pier 1](world/14/5243/11632/buildings/w25489482/description.md) | [`w25489482`](world/14/5243/11632/buildings/w25489482/building.json) | 23,364 | 260 |
| [Park Tower at Transbay](world/15/10486/23263/buildings/w611390934/description.md) | [`w611390934`](world/15/10486/23263/buildings/w611390934/building.json) | 23,736 | 216 |
| [Rincon Annex](world/9/163/363/buildings/w44106213/description.md) | [`w44106213`](world/9/163/363/buildings/w44106213/building.json) | 53,348 | 11,370 |
| [2 Folsom Street](world/15/10487/23263/buildings/w93817368/description.md) | [`w93817368`](world/15/10487/23263/buildings/w93817368/building.json) | 24,876 | 464 |
| [Millennium Tower](world/15/10486/23263/buildings/w72963089/description.md) | [`w72963089`](world/15/10486/23263/buildings/w72963089/building.json) | 27,016 | 228 |
| [The Infinity II](world/15/10487/23263/buildings/w421816061/description.md) | [`w421816061`](world/15/10487/23263/buildings/w421816061/building.json) | 68,700 | 1,868 |
| [Matson Building](world/16/20972/46527/buildings/w1279504249/description.md) | [`w1279504249`](world/16/20972/46527/buildings/w1279504249/building.json) | 145,880 | 25,316 |

One Maritime Plaza shares the Golden Gateway Garage footprint. The model
uses the garage key and includes the tower at its mapped offset. This keeps
the two overlapping outlines in one model. Pier 1 leaves the footway
through its northern wing open at both levels of detail.

## Bay Bridge and Oakland touchdown history

The fourth area follows the mapped shoreline and extends about 430 m
inland along I-80. Keep the headland near longitude -122.330 so the
last bridge tile includes land under the abutments. The toll plaza and
MacArthur Maze are outside this build.

Use a harness with per-area terrain and structure members. Fetch the
pinned Northern California snapshot as described in docs/FETCH.md.
The combined map clip has SHA-256
`542ee739fbc4285d97be8a42fbe4e6bdfcf412811c0113f55fdd65347b8c3aba`.
It adds nine buildings to the original catalog.

The original `data/terrain.tif`, point cloud and `survey.json` cover the
San Francisco acquisition. The top-level harness revision in `sources.json`
identifies that fetch. The shoreline uses `data/terrain-oakland.tif`
from USGS CA_AlamedaCounty_2021_B21. Both surveys use NAVD88.
The record under `terrain.areas.oakland` comes from a standalone fetch
at `9cb6601a3fa526c91a18a9f4dcbe3cc2f790b8fb`. The combined fetch plan
requests the same 2524 × 1152 pixel extent in one piece. To check it
from the harness with the recorded snapshot, run
`node tools/fetch_place.mjs ../worldkit-places/world/place.json --geofabrik norcal --dry-run --cache <cache>`.

The bridge corridor originally had 55 sea cells. Four other candidates away
from the centre lines remain undecided and are omitted. The bridge
uses the existing island tunnel and two new east-span profiles.
See [bridge evidence](world/6/20/45/structures/bay-bridge-decks/notes.md)
for the measured and estimated portions.

## Original build history

The original joined place: downtown San Francisco, Treasure Island and Yerba
Buena Island in one world (the owner, 2026-12-03 and 2026-12-04: one world,
id `world`, name "World"). Written by hand from the two places this
repository held at f3aba8b (history: both deleted on 2026-12-12, the owner;
`world` is the one place); the water design's piece P6
(`world-harness-data/water-design/DESIGN.md` section 8).

- `place.json`: the original three `areas`. `downtown` is the old downtown place's
  `clip_polygon` as it was (with the Ferry Building rows);
  `treasure-island` and `yerba-buena-island` are the old island place's
  areas as they were. Origin: Treasure Island's (-122.3708, 37.8237), the tree's
  (world/frame.json; its piece holds [lon, lat] since projection ticket 1,
  but a tree's decks files still hold plan metres from its origin, so the
  harness keeps the check).
- **Bay water heights** use NAVD88 metres. The playable sea surface
  (`water_level_m`) is +0.969 m, the mean sea level at
  [NOAA station 9414290](https://tidesandcurrents.noaa.gov/datums.html?datum=MSL&epoch=0&id=9414290&name=San+Francisco&units=1)
  for the 1983–2001 epoch. This is a single reference level for the selection.
  It does not simulate tides. The flattened water in the terrain survey
  (`survey_water_level_m`) stays at −1.07 m for interpreting survey returns.
  Floating docks follow the sea surface. Fixed deck heights come from survey samples.
- The original `sea_area` (bridge step S2, harness branch `world/sea-cells`): one ring
  on the halving grid's lines (each corner 1e-7 degree outward, so every
  cell is taken in whole) round the Bay Bridge's west span between
  downtown and Yerba Buena Island: 25 grid cells off the land, all sea
  (0 shore, 0 land, 0 refused, 0 undecided on that branch), the span's 11
  cells among them, so the span's decks are drawn over the water. Its
  shape: the spike's span corridor grown one cell (33 cells off the land),
  less the 8 border cells whose nearest coastline lay past the extract's
  edge (the build refuses such a cell: the sea area must reach the
  coastline). The bridge's pier foundations (Pier B, D, E, mapped
  `man_made=pier`) and the air-gap station stand in it as parts of the
  bridge (owner, 2026-12-09: "On the bridge = bridge"); they are not
  drawn.
- The original `data/world.osm.pbf` and `data/clip.geojson` (not in Git): the map
  extract was re-cut to the outline and the sea area by running the
  fetch's recorded command by hand, because the fetch tool has no map-only
  path (it always downloads the terrain again). The command is the one
  `sources.json` records (`osm.extract_command`), run against the cached
  snapshot it records (norcal-261117, its MD5 and replication timestamp
  checked first), with `data/clip.geojson` written by the harness's own
  `clipGeoJson` (tools/lib/fetch-plan.mjs) and then given the extract's
  SHA-256 as the fetch does: `world-harness-data/world-test-plan/bridge-s2/
  scripts/recut.mjs` (`recut-twice.sh` beside it ran it twice: identical bytes). So `sources.json` is
  unchanged: same snapshot, same command. The extract's SHA-256 is
  `1d45192f53376dba8af62d14ae49b3bbd2b46d62fd4ccbe1acda2b27c2e0bacc` (822087 bytes) and the record's `d675a3527885e5b16b5ffb669e1e3cf7086e73d103d8588e3f4cb05eeb7bfc5a`. The terrain and the point
  cloud are the fetch's as before.
- The original `sources.json`, `ATTRIBUTION.md` and `catalog.json`: the fetch's record
  and skeleton building catalog (harness 1bae8bcb, 2026-12-05), unchanged:
  the map snapshot norcal-261117 (the snapshot both places were built from
  and the one the world tree's map ids refer to), the terrain and the
  point cloud (CA_SanFrancisco_1_B23's EPT copy: 17589 nodes, 677349486
  points, `data/point-cloud`, datum NAD83(2011) and NAVD88), and their
  credits. `data/` is not in Git; the folder on disk must be the record's
  (its node keys' `nodes_sha256`, nodes, points and bytes). The record
  predates the ellipsoid projection (harness 2419a05e): re-planned on
  harness 392665b7, the terrain part of the point cloud's area reaches
  about 3.5 m past the recorded area's north edge, while its decks and
  buildings parts lie inside it (by 100 m or more). The decks were derived
  from this record as it is; a new fetch would record the new area.
- `survey.json`: the survey both places name, its vertical datum as the
  code `NAVD88`.
- `world/`: `frame.json` naming `world` and the origin; the island's piece
  `yb-east-portal` and its decision `tunnel_mouth.w50691047.end` were
  copied unchanged (same origin), and deleted in bridge step S5 (the owner,
  2026-12-09: the tunnel's structure file `12/1311/2908/structures/yb-tunnel`
  draws the portals; PHP-297); the Ferry Building's building file
  `w558731934`, copied (its fit holds at the new origin: the largest edge
  difference 8.6 mm against the 50 mm tolerance), then made by its
  `make.mjs` beside it, which also states the pavilion and its attic as
  footprint clips (the map's walls) and gives the front blocks and the
  front's details far stand-ins that never meet the map's outline within
  a millimetre, so harness main's sliver check passes it.
  To regenerate the roof signs, cache [Aldrich Regular 1.002](https://github.com/google/fonts/blob/main/ofl/aldrich/Aldrich-Regular.ttf)
  at `~/.worldkit-cache/fonts/Aldrich-Regular.ttf` and run `node make.mjs "$HARNESS"`
  in the building folder. The generator
  checks the font digest and bakes the outlines into the near model.
  The game and world builder need only the building file.
- `world/**/decks.json`: the decks, derived for this place (26 squares,
  method 5) on harness 392665b7, from the harness, with `node
  pipeline/derive-decks.mjs <places>/world/place.json
  <places>/world/data/point-cloud --survey=<places>/world/survey.json`
  under the machine lock; generated, never
  edited: derived again when the survey, the map's structure ways or the
  deck method change. Roof heights are not derived for this place yet
  (PHP-316): every building height here is the map's.
- `world/**/buildings/<map key>/look.json`: 68 downtown looks. 22 come
  from the 2026-12-07 API run (Sonnet 5.5 over the API, checked by
  Opus 5.5; batch 1 of its landing: the 25 with the most agreement between
  the two models, no podium, none waiting for a catalogue change; 3 held
  at review: w260291406, w79377160, w113103847). Their fit records are the
  run's own (`fit.outline` recomputed the same way as below). The other 46
  come from the next-50 shootout (28 first, 14 more on 2026-12-06 once harness 9a05c248
  built them, and 4 more on 2026-12-07 once harness 5fe4ff39, PHP-222
  branch 1, drew a look's far form from its record's boxes: w112774489,
  w1487223700, w32612520, and w945361247, whose tier cores meet along an
  edge only, PHP-301) (picked 2026-11-30 by the model each file's `written`
  names; its run record, whose sha256 the file holds, stays in the data
  folder). Each fit record (`fit.outline` only) is recomputed for the
  ellipsoid plan frame at this place's origin, from the map's ring as the
  build reads it; key, picks, seen faces and parts are as picked. None is
  refused. Left out: three that draw worse than their plain box next to their Street View:
  w91626348 (100 First: a dark slate base where the real building has
  beige stone piers), w260318176 (One Hawthorne: dark glass from the
  third storey where the real podium is beige cast stone for five to ten storeys)
  and w359267373 (340 Fremont: white walls on the five-to-seven-storey podium,
  where the real podium is dark charcoal panels; needs a podium part of its
  own, which waits for per-part looks).
- Left out: the Bay Bridge's structure (towers, cables, truss, piers; until
  the bridge talk). Its decks are drawn as plain slabs wherever they lie in
  the place's grid cells, the span over the sea cells too.

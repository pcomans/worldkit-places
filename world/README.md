# world

## Oakland and the Bay Bridge

The fourth area follows the Alameda shoreline at the touchdown and
continues through the toll plaza and MacArthur Maze. Its western edge
follows the coastline in the recorded map. Trimming the small headland
at longitude -122.330 would omit a tile the bridge needs.

Use the harness with per-area terrain and structure members. Fetch the
recorded Northern California snapshot as in docs/FETCH.md. Keep the
default terrain in `data/terrain.tif` and the separate Alameda County
2021 export in `data/terrain-oakland.tif`. Both are NAVD88. The Oakland
survey covers the landing, plaza and interchange. The original point
cloud and `survey.json` describe only the San Francisco acquisition.

This extension used the existing default raster and the fetcher's
Oakland export. See `sources.json` under `terrain.areas.oakland` for
the 16 requests and 74,077 seam comparisons. The largest difference
was 0.0002 m. The joined map was cut again from the same verified PBF
using the recorded command and the updated clip, then sealed with the
harness's clipGeoJson. Its SHA-256 is
`d3da6f54a8495f7bef9d344b9488ddbf1f85739b168becafee9ca52b4ffc3fd4`.
The merged catalog adds 423 buildings. North of the toll plaza the
outline follows the highway side of the lagoon. Survey voids farther
north fall outside the clip and its 10 m terrain margin.

The source record combines two fetches. Its top-level harness revision
`1bae8bcb7f85539b427c4638eb4c7d3b3f0058d7` identifies the original
San Francisco fetch. The Alameda terrain record came from a standalone
fetch at `16ac4d4644554eec57b8c732f24615c10734c5fb`. To check the
combined plan from the harness, run
`node tools/fetch_place.mjs ../worldkit-places/world/place.json --geofabrik norcal --dry-run --cache <cache>`
with the recorded Northern California snapshot.

Shellmound Street (`849V/RP/decks/w25007082/profile.json` below the
world tree) uses USGS CA_AlamedaCo_2_2021 bridge-deck returns. At each
2 m station and the endpoint, take the median elevation of non-withheld
class 17 returns within 2 m of the axis and 1 m along it. The 283.205 m
profile rises from about 6.46 m to 12.5 m and ends near 7.53 m.
This survey measures the local overpass, independently of the authored
Bay Bridge geometry.

The expanded sea area has 55 sea cells. Four other candidates away
from the centre lines remain undecided and are omitted. The bridge
uses the existing island tunnel and two new east-span profiles.
See [bridge evidence](world/849V/structures/bay-bridge-decks/notes.md)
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
  harness keeps the check). `water_level_m` -1.07 and
  `terrain_survey` CA_SanFrancisco_B23, as both places state.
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
  2026-12-09: the tunnel's structure file `849V/RJ/structures/yb-tunnel`
  draws the portals; PHP-297); the Ferry Building's building file
  `w558731934`, copied (its fit holds at the new origin: the largest edge
  difference 8.6 mm against the 50 mm tolerance), then made by its
  `make.mjs` beside it, which also states the pavilion and its attic as
  footprint clips (the map's walls) and gives the front blocks and the
  front's details far stand-ins that never meet the map's outline within
  a millimetre, so harness main's sliver check passes it.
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

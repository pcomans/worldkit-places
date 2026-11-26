# Transit center and Rincon Hill, San Francisco (`sf-transit-center`)

The second place built with the harness, and the first whose data the
harness fetched itself: the multi-level bus terminal south of Market
Street (the Salesforce Transit Center) with its elevated bus ramp to the
Bay Bridge, Rincon Hill, and the freeway ramps of the bridge's west
approach (I-80). Owner-approved download for this one place, 2026-11-18,
on the same 2023 lidar survey as the first place (`CA_SanFrancisco_B23`).
It was built with the harness's rules unchanged, to show where they fail on
a new place: see `NOTES.md`.

## The box

Whole 8-digit plus-code cells, from `849VQJJ2+` (south-west) to
`849VQJW5+` (north-east): 5 cells across, 7 up, less the north-east
corner cell `849VQJW6+` (34 cells), lon −122.4000 to −122.3875, lat
37.7800 to 37.7975. The two north rows, `849VQJV2+` to `849VQJW6+` (the
Ferry Building, the Embarcadero and its piers), were added on 2026-11-26
(owner's request: the Ferry Building's surroundings, connected to
downtown); `849VQJW6+` is left out because the 2023 survey has no data in
its north-east part (open bay at the survey's edge: the build refuses it,
`NOTES.md`, 2026-11-26). The owner's rough box (lon −122.3985
to −122.3885, lat 37.784 to 37.791) was grown outward to whole cells with
the fetch tool's `--snap-to-cells` (5 × 4 cells, 2026-11-18), then by its
south row, `849VQJJ2+` to `849VQJJ6+` (2026-11-21, `NOTES.md`), so that
the aligned 4 × 4 block `849VQJJ2-x4` (rows J to Q, columns 2 to 5) is
whole. The origin and spawn stayed where they were (the origin also in 2026-11-26's growth). The terminal building
(w542375290, `building=transportation`, lon −122.39879 to −122.39495, lat
37.7876 to 37.79063) and the bus ramp's elevated part to the bridge (lat
37.7832 to 37.7877) lie inside, and since 2026-11-21 so does the bus-ramp
way that goes on south at ground level beside the freeway (w617731167, to
lat 37.78222).

## Files

| File | What |
|---|---|
| `place.json` | The recipe (harness `docs/PLACE.md`), written by the fetch tool's `--new` and then given `"world": "world"` by hand. Its `osm` and `terrain` point into `data/`, which Git ignores. |
| `sources.json` | What the fetch downloaded, from where and when (harness `docs/FETCH.md`): the Geofabrik file, its MD5 and snapshot time, the terrain export (in three bands) and its survey lock, the lidar EPT nodes, the harness commit. Written by the fetch tool. |
| `ATTRIBUTION.md` | The data credits, written by the fetch tool. |
| `catalog.json` | The skeleton building catalog, written by the fetch tool (401 buildings on 2026-11-18; the 2026-11-21 fetch for the south row added 216, 617 in all, changing and dropping none). |
| `survey.json` | The lidar survey's description for the derive steps (`--survey=`); the same survey as the first place. |
| `world/` | The world tree: `frame.json` (by hand), the measured roofs (`roof-heights.json`) and decks (`decks.json`) the derive steps wrote, and the build's generated lists. |
| `NOTES.md` | What the first builds found: counts, the drive check, and a ranked list of what looks or drives wrong. |

## Getting the data

From a harness checkout (branch `fix/fetch-pin-and-sea-cell` or later:
it fetches the map snapshot `sources.json` records, by its MD5), with
`data/` this folder's data folder (a link to a folder elsewhere is fine).
A dry run first gives the byte total to use as the limit:

```sh
node tools/fetch_place.mjs <this folder>/place.json --geofabrik norcal \
  --ept https://usgs-lidar-public.s3.amazonaws.com/CA_SanFrancisco_1_B23/ept.json \
  --dry-run [--cache <folder for the region file>]
node tools/fetch_place.mjs <this folder>/place.json --geofabrik norcal \
  --ept https://usgs-lidar-public.s3.amazonaws.com/CA_SanFrancisco_1_B23/ept.json \
  --download --max-bytes <limit> [--cache <folder for the region file>]
```

`norcal` is the region's id in Geofabrik's index. A fetch from nothing
downloads about 2 GB: the region file `norcal-261117.osm.pbf` (656 MB,
taken from the cache when a file of that name there has the recorded MD5,
else from Geofabrik while it still has it; when it no longer does, the
fetch refuses, and a newer snapshot, which can change way ids, is taken
only with `--latest-snapshot`), the terrain (3257 × 3086 px at 0.5 m,
43 MB, in three bands) and 7008 EPT nodes (1.31 GB, 265.8 M points, in
`data/point-cloud/`). `sources.json` records what was used.

Then, for measured roofs and decks:

```sh
node pipeline/derive-heights.mjs <this folder>/place.json <this folder>/data/point-cloud --survey=<this folder>/survey.json
node pipeline/derive-decks.mjs <this folder>/place.json <this folder>/data/point-cloud --survey=<this folder>/survey.json
```

## Building it

```sh
node pipeline/build-slice.mjs <this folder>/place.json <output-dir> --grade --start=849VQJQ2
node pipeline/check-decks.mjs <this folder>/place.json <output-dir>
```

`--start=849VQJQ2` keeps the car's start cell where it was before the
south row was added: without it the build takes the middle of its sorted
cell list, which moved to `849VQJP4` with the five new cells (`NOTES.md`,
2026-11-21).

To play the build (a place folder, natively; the game's own loader,
game/README.md):

```sh
<Godot> --path game -- --slice=<output-dir>
```

The build writes every tile and then fails on its own checks (29 reasons
map only, 30 with the measurements in the first builds; 33 for the 5 × 5
place on 2026-11-21; 36 for the 34 cells on 2026-11-26, `NOTES.md`): no accepts or decisions were filed, by
design.

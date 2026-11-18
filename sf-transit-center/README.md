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

Whole 8-digit plus-code cells, from `849VQJM2+` (south-west) to
`849VQJR6+` (north-east): 5 cells across, 4 up, lon −122.4000 to
−122.3875, lat 37.7825 to 37.7925; 1099.7 × 1113.2 m, 1.224 km². The
owner's rough box (lon −122.3985 to −122.3885, lat 37.784 to 37.791) grown
outward to whole cells with the fetch tool's `--snap-to-cells`. The
terminal building (w542375290, `building=transportation`, lon
−122.39879 to −122.39495, lat 37.7876 to 37.79063) and the bus ramp's
elevated part to the bridge (lat 37.7832 to 37.7877) lie inside. The one
bus-ramp way that goes on south at ground level beside the freeway
(w617731167, to lat 37.78222) ends 31 m outside the south edge; the build
clips it there.

## Files

| File | What |
|---|---|
| `place.json` | The recipe (harness `docs/PLACE.md`), written by the fetch tool's `--new` and then given `"world": "world"` by hand. Its `osm` and `terrain` point into `data/`, which Git ignores. |
| `sources.json` | What the fetch downloaded, from where and when (harness `docs/FETCH.md`): the Geofabrik file, its MD5 and snapshot time, the terrain export (in three bands) and its survey lock, the lidar EPT nodes, the harness commit. Written by the fetch tool. |
| `ATTRIBUTION.md` | The data credits, written by the fetch tool. |
| `catalog.json` | The skeleton building catalog (401 buildings), written by the fetch tool. |
| `survey.json` | The lidar survey's description for the derive steps (`--survey=`); the same survey as the first place. |
| `world/` | The world tree: `frame.json` (by hand), the measured roofs (`roof-heights.json`) and decks (`decks.json`) the derive steps wrote, and the build's generated lists. |
| `NOTES.md` | What the first builds found: counts, the drive check, and a ranked list of what looks or drives wrong. |

## Getting the data

From a harness checkout (branch `phase3a/second-place` or later), with
`data/` this folder's data folder (a link to a folder elsewhere is fine):

```sh
node tools/fetch_place.mjs <this folder>/place.json --geofabrik north-america/us/california/norcal \
  --ept https://usgs-lidar-public.s3.amazonaws.com/CA_SanFrancisco_1_B23/ept.json \
  --download --max-bytes <limit> [--cache <folder for the region file>]
```

It downloads about 1.9 GB: the Geofabrik region file (656 MB, kept in the
cache and used again while its MD5 matches), the terrain (3257 × 2574 px
at 0.5 m, 36 MB, in three bands), and 6304 EPT nodes (1.18 GB, 236.6 M
points, in `data/point-cloud/`). Geofabrik's file changes daily, so a
fetch on another day gives a newer map snapshot and can change way ids;
`sources.json` records the one used.

Then, for measured roofs and decks:

```sh
node pipeline/derive-heights.mjs <this folder>/place.json <this folder>/data/point-cloud --survey=<this folder>/survey.json
node pipeline/derive-decks.mjs <this folder>/place.json <this folder>/data/point-cloud --survey=<this folder>/survey.json
```

## Building it

```sh
node pipeline/build-slice.mjs <this folder>/place.json <output-dir> --grade
node pipeline/check-decks.mjs <this folder>/place.json <output-dir>
```

The build writes every tile and then fails on its own checks (29 reasons
map only, 30 with the measurements, `NOTES.md`): no accepts or decisions were filed,
by design.

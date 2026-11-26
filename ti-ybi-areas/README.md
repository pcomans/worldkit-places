# Treasure Island and Yerba Buena Island (`ti-ybi-areas`)

The first place built with the harness: the two islands in San Francisco
Bay as one place of two areas, `treasure-island` and `yerba-buena-island`.
The folder is named by the place's id, which the world tree's `frame.json`
also names; a build of a place with another id refuses the tree.

## Files

| File | What |
|---|---|
| `place.json` | The recipe (harness `docs/PLACE.md`). Its `osm` and `terrain` point into `data/`, which Git ignores; `world` points at `world/`. |
| `world/` | The world tree (harness `docs/WORLD.md`): `frame.json`; the decision and notes on the spot `tunnel_mouth:w50691047:end`; the hand-made piece `yb-east-portal` (`piece.json`, `evidence.json`, `notes.md` and `make.mjs`, the script that writes the piece); and the build's generated lists (`open.json`/`open.md` per cell, `summary.json`/`summary.md` per square), which the next build with the tree rewrites. |
| `survey.json` | The lidar survey's description for `pipeline/derive-heights.mjs` and `pipeline/derive-decks.mjs` (`--survey=`). |
| `shots.json` | Camera views across cell borders for the game's `game/tests/shots.gd`. |
| `NOTES.md` | What builds of this place found, round by round, with way ids and coordinates. |
| `sources/` | Where the downloaded data came from: the map extract and terrain (`osm-and-terrain.md`), the lidar point cloud (`lidar.md`) and the aerial pictures used to check the build from above (`aerial-naip-*.md`). |

`NOTES.md`, `sources/` and the world tree are copied unchanged from where
they were first written, outside any repository. Paths in them such as
`place-areas.json`, `../slice/place.json`, `raw/` or `ybi/` refer to that
first folder layout, not to this folder; `place-areas.json` is this
folder's `place.json`.

## The data it needs

Put these in `data/` before a build (the terrain's size and SHA-256 in
`sources/osm-and-terrain.md`):

- `data/ti-ybi-norcal-261117.osm.pbf`: the OpenStreetMap extract, cut
  offline (2026-11-25) with the harness's own fetch functions from the
  pinned Geofabrik snapshot `norcal-261117.osm.pbf` (MD5
  `7ed38d98ef8b5527397fe185d612eb54`, replication 2026-11-17T21:24:30Z,
  656,319,485 bytes; the second place's snapshot: one pinned snapshot for
  both places, owner 2026-11-25), to the outline and the sea area (NOTES.md,
  Sea area; `sources/osm-and-terrain.md`). SHA-256
  `bc00c10ef164aaaab7466cd5000265a10aed562d401a2da638d88338de3331e7`
  (272,229 bytes). The map before it (the 2026-08-27 OSM API snapshot, now
  gone) and what changed: NOTES.md, Sea area.
- `data/clip.geojson`: the polygon that extract was cut to and its SHA-256
  (`extract_sha256`), which the build reads for a place with a sea area
  (harness `docs/PLACE.md`, `sea_area`). It is written with the extract.
- `data/ti-ybi-usgs-3dep-1m-2023.tif`: USGS 3DEP 1 m elevation of the
  2023 survey `CA_SanFrancisco_B23`, a mosaic of two exports on one pixel
  grid.

For measured roofs and decks, the survey's point cloud (about 1.3 GB, LAZ
tiles and an EPT copy, `sources/lidar.md`) is read once by the derive steps,
which write `roof-heights.json` and `decks.json` into the world tree:

```sh
node pipeline/derive-heights.mjs <place.json> <point-cloud-folder> --survey=<this folder>/survey.json
node pipeline/derive-decks.mjs <place.json> <point-cloud-folder> --survey=<this folder>/survey.json
```

## Building it

From a harness checkout:

```sh
node pipeline/build-slice.mjs <this folder>/place.json <output-dir> --grade
```

## Getting the data on a new machine

The harness cannot fetch this place's data yet:

- Its fetch tool runs only as a dry run until a place is approved
  (`REAL_FETCH_APPROVED` in `tools/fetch_place.mjs`).
- Even when it runs, it takes Geofabrik's latest extract
  (`--geofabrik north-america/us/california/norcal`), not the frozen
  2026-08-28 snapshot, so way ids and the world tree's spots could change.
- It makes a single terrain export at 0.5 m pixels, not this place's 1 m
  mosaic. Add `"terrain_survey": "CA_SanFrancisco_B23"` to the recipe to
  lock it to the same survey.
- It fetches no point cloud.

Until then, copy the data files from a machine that has them, check
them against the SHA-256 above and in `sources/osm-and-terrain.md`, and get
the point cloud by the steps in `sources/lidar.md`. The extract and its
`clip.geojson` can also be cut again offline from the frozen snapshot (NOTES.md,
Sea cell 849VRJCC); the snapshot itself cannot be fetched again.

# Yerba Buena Island (with Treasure Island): trial place data

Assembled 2026-11-13 for the world-harness YBI trial (detached worktree
`world-harness-worktrees/ybi-trial` at 954a8d0). Nothing here is in any repo.

## Files

| File | What | SHA-256 |
|---|---|---|
| `place.json` | TI + YBI as one place: `clip_polygon` is a list of two rings (TI's outline from `../slice/place.json`, YBI's from OSM way w26767311, 250 points). Needs the trial patch (the stock format takes one ring). Origin, water level (−1.08 m), grid, chunk size as TI's. | |
| `place-ybi.json` | YBI alone (fallback / comparison): YBI's ring only, spawn on YBI. | |
| `ti-ybi-2026-08-27.osm.pbf` | `osmium extract -s smart -b -122.3805,37.8040,-122.3560,37.8335` (osmium 1.19.1) of the frozen raw snapshot `treasure-island/data/osm/treasure-island-2026-08-27.osm` (SHA-256 3b6f6af3…4549; OSM API map call of 2026-08-28T04:35:57Z, bbox -122.386,37.805,-122.350,37.836). No new OSM was fetched: the frozen snapshot already covers YBI. © OpenStreetMap contributors, ODbL 1.0. | 4cf17ab646285771a971fdadf53ec9be951939ffb71ec3a6a622ae39d1ebf2c1 |
| `raw/ybi-usgs-3dep-1m-2023.tif` | NEW FETCH, YBI only: USGS 3DEP ImageServer `exportImage`, bbox `-122.37650805664025,37.80399609375,-122.35599438476525,37.81901220703125` (EPSG:4326), size 1556×1139, F32 TIFF, bilinear, `mosaicRule={"mosaicMethod":"esriMosaicLockRaster","lockRasterIds":[72150]}`. Raster 72150 is "USGS 1 Meter 10 x55y419 CA_SanFrancisco_B23", acquired 2023-04-20, NAVD 88 — the same tile TI's frozen raster was locked to (then catalogue OBJECTID 71423; the catalogue has since renumbered it, 71423 now points at a Texas survey). Bbox snapped to TI's raster pixel grid (pixel 1.318359375e-5°). Fetched 2026-11-13T21:34:32Z, 5,310,158 bytes. No account, no personal details sent (generic user agent). Public domain (USGS). `raw/export.json` is the service's reply. | 5a7208725f12dc788e6715fd12aa72aaf8d06f81bb1326a2fdd35a63cdfcd494 |
| `ti-ybi-usgs-3dep-1m-2023.tif` | Mosaic of TI's frozen raster (`treasure-island/data/terrain/treasure-island-ybi-usgs-3dep-2023.tif`, SHA-256 3af54acd…3f3f) and the YBI export on TI's pixel grid: 1821×2200, left −122.380001708984, top 37.833, uncompressed float32 strips, PixelIsArea, EPSG:4326, NoData −999999. TI's pixels win; in the 1.05 M pixels both cover they agree to 7.6 µm (same source, same grid). Made by `scratchpad/ybi-trial/tools/merge-terrain.mjs`. | 88cab5d892a7646f28d21c2c3961f5a1643a895fb4be1b930e93eb5087d9a48d |

Why a new terrain fetch: TI's raster (bbox −122.380…−122.358, 37.806…37.833)
covers YBI's shore but not the whole plus-code cells round it (east column to
−122.3575, south row to 37.805), and the build needs the raster to cover every
cell it builds.

## Not used

The 0.25 m NOAA/USGS OPR lidar DEM tiles of the same 2023-04-20 survey
(`treasure-island/build/noaa-opr-2023/`, 20 tiles, EPSG:7131) include five
that reach YBI (05450305, 05500305, 05500310, 05500315, 05550310). The
world-harness pipeline at 954a8d0 reads one geographic float32 GeoTIFF only
(`terrain-raster.mjs`), and TI's graded build used the 1 m 3DEP raster, so the
trial uses the 1 m raster for both islands. No lidar tile was fetched.

## The map since 2026-11-25: the pinned Geofabrik snapshot

The first place's map is cut from the same Geofabrik snapshot as the second
place's (owner, 2026-11-25: one pinned snapshot for both), replacing the
2026-08-27 OSM API snapshot (its raw file, `treasure-island/data/osm/...`,
was deleted with that folder on 2026-11-25).

| | |
|---|---|
| provider | geofabrik |
| url | https://download.geofabrik.de/north-america/us/california/norcal/norcal-latest.osm.pbf |
| resolved_url | https://download.geofabrik.de/north-america/us/california/norcal/norcal-261117.osm.pbf |
| md5 | 7ed38d98ef8b5527397fe185d612eb54 (checked on the cached file, 2026-11-25) |
| replication_timestamp | 2026-11-17T21:24:30Z (read with `osmium fileinfo`) |
| region_bytes | 656,319,485 |
| extract_command | `osmium extract --polygon data/clip.geojson --strategy smart --set-bounds --overwrite --output data/ti-ybi-norcal-261117.osm.pbf <cache>/norcal-261117.osm.pbf` (the harness's `osmPlan`, its record `clipGeoJson`: the union of the outline and the sea area) |
| extract | `data/ti-ybi-norcal-261117.osm.pbf`, SHA-256 bc00c10ef164aaaab7466cd5000265a10aed562d401a2da638d88338de3331e7, 272,229 bytes |
| record | `data/clip.geojson` (`extract_sha256` the extract's) |

Cut offline from the cached region file with the harness's functions at
worldkit branch world/sea-cells 524850e (no network); no `sources.json` is
written (this place's records are these files). The terrain is unchanged.

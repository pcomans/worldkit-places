# USGS 3DEP lidar point cloud CA_SanFrancisco_B23: Treasure Island + Yerba Buena Island (place `ti-ybi-areas`)

Classified airborne lidar points of the same 2023 survey the place's bare-earth
terrain comes from, cut to the place. Owner-approved download for this place
only (2026-11-15). Not in any repo. Fetched for a roof-height measurement study
(work in `../_work/roof-heights/`, outside this folder).

## What it is

- **Survey:** USGS 3DEP project `CA_SanFrancisco_B23`, work unit `CA_SanFrancisco_1_B23` (work unit ID 300449), Quality Level 0, Lidar Base Specification 2023 rev. A. Contractor NV5 Geospatial (contract GPSC); sensor "Riegl 1560ii/ii-s - Rotating Polygonal Mirror" (project report). Linear-mode lidar.
- **Flight date:** 2023-04-20 (project report: collection start and end 2023-04-20). Point GPS times in the downloaded points run 2023-04-20 11:08 to 15:05 UTC (04:08 to 08:05 local time).
- **Same survey as the terrain:** the place's 1 m bare-earth raster (`../../ybi/ti-ybi-usgs-3dep-1m-2023.tif`, "CA_SanFrancisco_B23", 2023-04-20) and the 0.25 m OPR DEM tiles used earlier are both derived from these points. Not an independent check of them.
- **Producer of record:** U.S. Geological Survey, National Geospatial Program (3DEP). LAS files written 2024-02-06 by "NV5 Geospatial Lidar Suite"; USGS metadata publication date 2024-08-21; project report dated 2024-07-23.
- **Format:** LAZ (LAS 1.4, point data record format 6), scale 0.01 m on X, Y, Z.
- **Coordinate system (original tiles):** horizontal EPSG:7131, NAD83(2011) / San Francisco CS13 (Transverse Mercator, lat0 37.75, lon0 -122.45, k 1.000007, false E 48000, false N 24000), metres. Vertical EPSG:5703, NAVD88 height, GEOID18, metres. Stored as a compound WKT in an EVLR (not a VLR).
- **Coordinate system (EPT copy):** horizontal EPSG:3857 (Web Mercator, metres, scale 0.01); Z unchanged (NAVD88 GEOID18 metres; the EPT's `srs` names only the horizontal code).
- **Classes present** (non-withheld points of all 23 tile squares, 256.5 M points): 1 unclassified 106.0 M, 2 ground 121.0 M, 9 water 21.1 M, 17 bridge deck 8.1 M, 20 ignored ground 0.18 M; 87,857 points withheld (noise). The project report lists 1, 2, 4 (medium vegetation), 7, 9, 17, 18, 20, but **class 4 does not occur anywhere in this place and there is no building class 6**: buildings, trees, vehicles, cranes and the bridge superstructure are all class 1.
- **Point density:** median 76 points per m² over the 3.18 km² of 0.5 m cells that hold any point (p10 28, p90 124); on roofs (inside building outlines shrunk 1 m) median 95 per m². Returns per pulse up to 8; 83 % of points are single returns.
- **Same datum as the place's terrain:** 421,346 sampled class-2 ground points minus the place's 1 m bare-earth raster (bilinear, reprojected to EPSG:7131 on a 0.5 m grid): median +0.002 m, mean absolute 0.14 m, 5th-95th percentile -0.37 to +0.48 m (slopes). Both NAVD88 metres; no vertical shift needed.
- **Accuracy (project report):** point cloud non-vegetated vertical accuracy RMSEz 1.73 cm (required 5.0), NVA 95 % 3.38 cm, VVA 95th percentile 11.66 cm.

## Licence and credit

USGS-authored or produced data are in the U.S. public domain ("USGS-authored or produced data and information are considered to be in the U.S. Public Domain", https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits, read 2026-11-15). The tile metadata adds: "Acknowledgement of the originating agencies would be appreciated in products derived from these data", and asks users who modify the data to describe their modifications. Suggested credit: **"Lidar: U.S. Geological Survey, 3D Elevation Program (3DEP), CA_SanFrancisco_B23 (2023)."**

## How it was fetched

Tile selection: the work unit's virtual point cloud listing (`CA_SanFrancisco_1_B23.vpc`, STAC items with each tile's data extent in EPSG:7131) intersected with both outlines of `../../ybi/place-areas.json`, each grown by 30 m. **23 tiles, 256,505,321 points, 1,424,720,206 bytes** (sizes from each tile's USGS metadata XML on S3, `transize` in MiB; the 9 tiles fetched match to the byte). Under the 8 GB limit.

Two official USGS hosts were used:

1. **Original tiles from rockyweb** (9 of 23): `https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/CA_SanFrancisco_B23/CA_SanFrancisco_1_B23/LAZ/<name>.laz`. One connection, GET with resume into `.part`, renamed on completion, size checked against Content-Length; 2026-11-15 23:09 to 2026-11-16 01:01 UTC. The server ran at about 80-120 kB/s and answered 429 (Too Many Requests) to HEAD requests and to the first GET after each file for 1 to 15 minutes. A restart of the machine stopped it during the 10th tile; that partial file was deleted. These tiles are not on the AWS bucket `prd-tnm` (404); only their metadata is.
2. **The rest from the USGS 3DEP public bucket** (AWS Open Data, anonymous): `https://usgs-lidar-public.s3.amazonaws.com/CA_SanFrancisco_1_B23/` in Entwine Point Tile (EPT) form: `ept.json`, `ept-hierarchy/*.json`, `ept-data/<D-X-Y-Z>.laz`. Every EPT data node whose cube meets the 14 missing tiles' squares (±5 m) was fetched: **4,639 nodes, 828,982,101 bytes**, 2026-11-16 01:51 to 01:57 UTC, 3 connections; each file's MD5 checked against its S3 ETag (all single-part). The nodes partition the points; they also reach into neighbouring squares, so they hold more points (179.4 M) than the 14 squares (160.3 M).

Check that the EPT copy is the same data: the EPT points falling in the square of original tile 05450325 (2,981,532 points, from nodes that straddle it) were matched to that tile by GPS time and return number: 99.65 % matched within 5 cm (median 3 mm, p99 5 mm: Web Mercator rounding), Z identical, class identical for every matched point. Per tile square, the EPT point count equals the tile listing's to within ±500 points (≤ 0.005 %; points within millimetres of a tile edge land in the neighbour after the reprojection).

User-Agent `lidar-fetch/1.0`, no account, no credentials, no personal details. Tools: Python 3.15 standard library (fetch), laspy 2.7.0 + lazrs 0.8.2 + pyproj 3.8.0 (read), GDAL 3.13.3 (selection).

## Files

| Path | What |
|---|---|
| `USGS_LPC_CA_SanFrancisco_B23_*.laz` | 9 original tiles (table below) |
| `ept-data/*.laz` | 4,639 EPT data nodes (Web Mercator); per-file bytes, ETag, MD5 and SHA-256 in `ept-meta/ept-data-manifest.json` |
| `ept-meta/ept.json` | the EPT's own description (bounds, schema, srs) |
| `ept-meta/ept-hierarchy/*.json` | the 50 hierarchy files read to find the nodes |
| `ept-meta/ept_plan.json` | the selected nodes and the Web Mercator boxes used |
| `tile-metadata/*.xml` | USGS FGDC metadata of each of the 23 tiles (from `prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/LPC/Projects/CA_SanFrancisco_B23/CA_SanFrancisco_1_B23/metadata/`) |
| `tile-metadata/project_report.pdf` | USGS project report (`prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/metadata/CA_SanFrancisco_B23/USGS_CA_SanFrancisco_B23_Project_Report.pdf`) |

Tiles (bytes; points from the work unit's listing; MD5; SHA-256):

| Tile | Held as | Bytes | Points | MD5 | SHA-256 |
|---|---|---|---|---|---|
| `USGS_LPC_CA_SanFrancisco_B23_05400320.laz` | original tile (rockyweb) | 25682102 | 4801391 | `ab7a6d343c8de7be07faccfd2203424c` | `6d0ae639c0060633e98322b172dcf84cecd08615c73570f6fc492a521c6d2d97` |
| `USGS_LPC_CA_SanFrancisco_B23_05400325.laz` | original tile (rockyweb) | 41323611 | 7658405 | `1fda1d2f10981d7e4ef3c044eefea4ee` | `308636f9e3df31dca07fcfc2da4d9d161a4ac2e5ff872b1f8ebacfd685f233ef` |
| `USGS_LPC_CA_SanFrancisco_B23_05400330.laz` | original tile (rockyweb) | 1529213 | 275387 | `e049d1ab2093c4204a3b7ba96a890636` | `ff84a479acbb006bac46b43a84fc237c52df48feec6d3966d893569fb460aad0` |
| `USGS_LPC_CA_SanFrancisco_B23_05450300.laz` | original tile (rockyweb) | 13075799 | 2331877 | `c25591f3659db91d260ca551dacacb76` | `98c6a72be7bbe135477dac972f89f21ffbaf7856f9f2e4eeca1b7b4d5a0e2a1d` |
| `USGS_LPC_CA_SanFrancisco_B23_05450305.laz` | original tile (rockyweb) | 52460834 | 8879324 | `f838e7499e1ae5090b73c7d30070ecda` | `2a76b98d0d0832b930cfd651aa37d015efc510fff4c0f9bef0669b115d13278d` |
| `USGS_LPC_CA_SanFrancisco_B23_05450310.laz` | original tile (rockyweb) | 30524136 | 5614066 | `e841bcf18df054ba6b9afa872aa45d2f` | `639bd91c6d2c0e65445589794d651ffc7f6c1b039592987f05dd624cda0656a4` |
| `USGS_LPC_CA_SanFrancisco_B23_05450315.laz` | original tile (rockyweb) | 78818037 | 14853313 | `7e934e8c0da1c504bab3caa620f692d3` | `20616f604ad05df2ff42889872abf2450a9b2a0e277bd426f30228639b57e338` |
| `USGS_LPC_CA_SanFrancisco_B23_05450320.laz` | original tile (rockyweb) | 108591201 | 20665872 | `ac59559822f65ecf96ca911360352717` | `f4bc244f4d3433a1781d27c8f789d3aba16103b0b01a94fde0085b9f6ef3aef1` |
| `USGS_LPC_CA_SanFrancisco_B23_05450325.laz` | original tile (rockyweb) | 112310078 | 21459996 | `a701a3dabbe1119d3982275336d8a7ec` | `d1be9f61c8182c0b7fbdf1db839e2788b7c92f120bdcf609a3e484f7493d7f20` |
| `USGS_LPC_CA_SanFrancisco_B23_05450330.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (30469238 on server) | 5645045 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05500300.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (66941343 on server) | 11051311 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05500305.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (191906639 on server) | 32144372 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05500310.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (15304093 on server) | 2792472 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05500315.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (91878683 on server) | 17455652 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05500320.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (112142063 on server) | 21221092 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05500325.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (77458478 on server) | 14845822 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05500330.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (5901603 on server) | 1055519 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05550300.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (50713996 on server) | 8045555 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05550305.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (140532756 on server) | 24070284 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05550310.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (57259956 on server) | 9916531 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05550315.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (40988365 on server) | 7576536 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05550320.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (30420924 on server) | 5619951 | | |
| `USGS_LPC_CA_SanFrancisco_B23_05600310.laz` | not on disk; its square came from the EPT copy (`ept-data/`) | (48487058 on server) | 8525548 | | |

Rockyweb's ETag is not an MD5 (nginx `inode-size` form), so the original tiles were checked by size and by decoding every point (each decoded count equals the listing's count).

## Pitfalls

- **No building or vegetation class here.** Class 1 holds roofs, trees, cars, cranes, ship masts and the bridge's towers and cables alike. A roof height read from class 1 picks up overhanging trees and the bridge deck/superstructure; use the lowest return per cell, or flag the building (see the study).
- **The survey is a snapshot of 2023-04-20.** Buildings finished later (a 22-storey tower then at about 50 m; a condominium site then bare) and buildings since demolished disagree with a 2026 map.
- **Horizontal offset:** OSM outlines fit the points best when shifted about 1 m east (EPSG:7131 taken as WGS84 with a zero-offset transformation). Shrink outlines about 1 m before reading roof points.
- **rockyweb throttles:** about 100 kB/s and 429 replies after each file. The EPT bucket on S3 delivered the same points about 50 times faster; it is the practical access path, at the cost of Web Mercator coordinates.
- **EPT CRS:** EPSG:3857 horizontal, scale 0.01 m; reproject to the project CRS before measuring distances. Its `srs` does not name the vertical datum.
- **Older surveys cover the same spot** (TNM lists ARRA_CA_GOLDENGATE_2010 and CA_NoCAL_3DEP_Supp_Funding_2018 tiles here); select by project name, not by location alone.
- **Water:** class 9 and 17 points lie over the bay; bridge decks are class 17 (excluded from roofs).

## Fetched

2026-11-15 (rockyweb tiles) and 2026-11-16 (EPT nodes, metadata), UTC.

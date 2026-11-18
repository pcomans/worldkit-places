# NAIP 2024: Treasure Island + Yerba Buena Island (place `ti-ybi-areas`)

Public-domain US government aerial orthoimagery, cut to one rectangle for
from-above QA comparison. Owner-approved download for this place only
(2026-11-14). Not in any repo.

## File

| File | What | Size | SHA-256 |
|---|---|---|---|
| `naip-2024-ti-ybi-rgbn.tif` | 4-band (R, G, B, NIR) uint8 cloud-optimised GeoTIFF, DEFLATE + predictor 2, 512 px blocks, internal overviews (cubic) | 79637137 bytes | `7d23fecf5497dee4821f2ab00b9a3c99e60cce96cf3c46e00e0797fe16d6b821` |
| `stac-items/*.json` | The Planetary Computer STAC item of each source tile (as served on the fetch date) | small | see below |

- **Coordinate system:** EPSG:26910, NAD83 / UTM zone 10N, metres, PixelIsArea. This is the source tiles' own CRS and grid; pixels are copied, not resampled (nearest on the identical 0.6 m grid; a sample window was checked byte-identical to the source tile).
- **Grid:** 3980 x 5670 px at 0.6 m. Upper-left corner (554343.6 E, 4187697.0 N), lower-right (556731.6 E, 4184295.0 N), i.e. 2388 m x 3402 m.
- **Lon/lat of the corners (EPSG:4326):** UL -122.382418, 37.835084; LR -122.355548, 37.804278.
- **Rectangle rule:** bounding box of both outlines in `../../ybi/place-areas.json` (areas `treasure-island` and `yerba-buena-island`; world frame origin -122.3708, 37.8237 per `../../world/frame.json`) in EPSG:26910, plus 300 m on each side, snapped outward to the 0.6 m grid. Every outline vertex is >= 300.1 m from the raster edge.
- **No-data:** none set. No pixel in the file has all four bands = 0 (checked).
- **Bands:** 1 Red, 2 Green, 3 Blue, 4 Near-infrared (band 4 is tagged `Undefined` colour interpretation by GDAL; it is NIR per the NAIP spec and the STAC `eo:bands`).

## Source

- **Programme:** USDA National Agriculture Imagery Program (NAIP), producer/licensor USDA Farm Production and Conservation Business Center (FPAC-BC), Geospatial Enterprise Operations. California 2024, 60 cm (`ca_060cm_2024`).
- **Acquisition date:** 2024-05-20 (all four quarter-quads; date taken from the tile names `..._20240520` and the STAC `datetime`). Visually cloud-free over the rectangle (preview checked).
- **Resolution:** 0.6 m ground sample distance.
- **Host:** Microsoft Planetary Computer, public Azure blob `naipeuwest/naip` (anonymous HTTPS, no account, no SAS token needed, no requester-pays). A mirror of the USDA tiles as COGs; not a USDA server. Catalogue: https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip
- **Source tiles** (NAIP quarter-quad tiles (DOQQs) m_3712213_ne/_se and m_3712214_nw/_sw; tile URL prefix `https://naipeuwest.blob.core.windows.net/naip/v002/ca/2024/ca_060cm_2024/37122/`). Only the byte ranges covering the rectangle were read (HTTP range requests, 38 GETs, 103706384 bytes downloaded in total, versus ~1.6 GB for the four whole tiles):

| Tile | Whole-tile size | Blob Last-Modified |
|---|---|---|
| `m_3712213_ne_10_060_20240520.tif` | 446671877 bytes | 2026-10-30T19:27:30Z |
| `m_3712213_se_10_060_20240520.tif` | 429994490 bytes | 2026-10-30T19:31:28Z |
| `m_3712214_sw_10_060_20240520.tif` | 319056282 bytes | 2026-10-30T19:26:07Z |
| `m_3712214_nw_10_060_20240520.tif` | 435156403 bytes | 2026-10-30T19:27:43Z |

Where tiles overlap (each DOQQ carries a buffer), the later tile in the command order wins; all-zero source pixels count as empty. Sampled overlaps agree closely (77-100 % of pixels identical, mean absolute difference <= 0.27 DN), so seams are not visible on land; faint banding on open water comes from the source flight lines.

## Licence

NAIP imagery is public domain. The data.gov record of the NAIP collection (publisher: Farm Production and Conservation Business Center, USDA) gives licence https://www.usa.gov/publicdomain/label/1.0/ and access level "public": https://catalog.data.gov/dataset/national-agriculture-imagery-program-naip-imagery . USDA's FGDC metadata for a current NAIP year (checked: Minnesota 2025, published 2026-04-21, via https://mnatlas.org/metadata/2025_fsa.html; the California tile's own FGDC metadata was not available from this host and was not checked) lists Access Constraints "None" and asks that the USDA-FPAC-BC Geospatial Enterprise Operations branch be credited in derived products. Suggested credit: "Imagery: USDA Farm Production and Conservation Business Center, National Agriculture Imagery Program (2024)." The Planetary Computer STAC record labels the collection `proprietary` (a generic STAC placeholder); whether Microsoft's Planetary Computer terms of use add anything for hosting was not checked.

## Fetch

- **Fetched:** 2026-11-15T05:58:13Z (UTC), by an agent on the owner's Mac, generic User-Agent `aerial-fetch/1.0`, no credentials.
- **Tools:** GDAL 3.13.3 (Homebrew), `gdalwarp` over `/vsicurl/`.
- **Command** (written to `naip-2024-ti-ybi-rgbn.tif.part`, renamed on success):

```sh
export GDAL_HTTP_USERAGENT="aerial-fetch/1.0" GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR \
       CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif GDAL_HTTP_MAX_RETRY=5 GDAL_HTTP_RETRY_DELAY=3 \
       CPL_VSIL_SHOW_NETWORK_STATS=YES
BASE=https://naipeuwest.blob.core.windows.net/naip/v002/ca/2024/ca_060cm_2024/37122
gdalwarp -overwrite -of COG \
  -te 554343.6 4184295.0 556731.6 4187697.0 -tr 0.6 0.6 -t_srs EPSG:26910 -r near \
  -srcnodata "0 0 0 0" -wo UNIFIED_SRC_NODATA=YES -wo INIT_DEST=0 -dstnodata None \
  -co COMPRESS=DEFLATE -co PREDICTOR=2 -co BLOCKSIZE=512 -co BIGTIFF=NO \
  /vsicurl/$BASE/m_3712213_ne_10_060_20240520.tif \
  /vsicurl/$BASE/m_3712213_se_10_060_20240520.tif \
  /vsicurl/$BASE/m_3712214_sw_10_060_20240520.tif \
  /vsicurl/$BASE/m_3712214_nw_10_060_20240520.tif \
  naip-2024-ti-ybi-rgbn.tif.part
mv naip-2024-ti-ybi-rgbn.tif.part naip-2024-ti-ybi-rgbn.tif
```

STAC items: `curl https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/ca_m_<tile>_10_060_20240520`.

## Pitfalls

- Elevated structures (Bay Bridge decks, the YBI viaduct) are not orthorectified: they lean away from the camera and sit metres off their true footprint. Ground features (roads at grade, kerbs, building bases) register to OSM within about 1-3 m in spot checks.
- Building roofs are displaced likewise (relief displacement); compare footprints at the base, not the roof edge.
- Water shows sun glint and flight-line banding; do not read it as shoreline change.
- Colour balance differs between years and between flight lines; not suitable for absolute colour matching without care.

## Checksums (SHA-256)

```
7d23fecf5497dee4821f2ab00b9a3c99e60cce96cf3c46e00e0797fe16d6b821  naip-2024-ti-ybi-rgbn.tif
986d8d9c9083dda2f9ed2482588dedf266c266109e3b52d209db35b51cedf05c  stac-items/ca_m_3712213_ne_10_060_20240520.json
46418625e1350095f5218798d607da8f6cdbb1433bb17612ef38883ef545189a  stac-items/ca_m_3712213_se_10_060_20240520.json
79a0d892aa8bf0d807cf8d84d95655df32dd84e2b2db7ada38cd80a7a1d35d87  stac-items/ca_m_3712214_nw_10_060_20240520.json
ea0050e2b3c8d0d06dd5227df47aa7e64cdd7d859c8f886f5714ba44f3217310  stac-items/ca_m_3712214_sw_10_060_20240520.json
```

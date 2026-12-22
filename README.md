# worldkit-places

The places built with the [WorldKit](https://github.com/pcomans/worldkit-harness)
harness. The harness holds the code and names no real place; this repository
holds the places. Each place is one small folder at the top level, named by
its id.

## What goes in a place's folder

- `place.json`, the recipe: the place's outline, origin, spawn, settings,
  and where its data files are, as paths relative to the folder (the
  harness's `docs/PLACE.md`).
- What a person writes by hand: the world tree (`world/`, the decisions on
  unsolved spots and the hand-made pieces, `docs/WORLD.md` in the harness),
  notes, camera views for checks, the survey description the roof-height
  and deck steps take.
- Small records worth keeping: the fetch's `sources.json`, `ATTRIBUTION.md`
  and `catalog.json` once a real fetch writes them (`docs/FETCH.md`), notes
  on where the downloaded data came from, and the world tree's generated
  lists of open spots and photos needed, which the build rewrites and which
  are meant to be kept in Git with the tree.

## What stays out

- Downloaded data: OpenStreetMap extracts, elevation rasters, lidar point
  clouds, aerial pictures. They go in the place's `data/` folder, which Git
  ignores, and can be fetched again from their public sources.
- Built worlds: tiles, chunk records, build folders, Godot exports, logs.
- Pictures of any kind: reference photos, Street View captures,
  screenshots, imagery. The world tree refuses an image too.
- Keys, tokens and personal details.

Keep an authored asset together regardless of file size. For a hero
building or structure that needs unrestricted detail, set
`"geometry_budget": "unlimited"` in its `building.json` or `structure.json`.
Omit this field to retain the usual triangle limits. To find the
exceptions in a region, run `git grep -l '"geometry_budget"'` with the
region's world tree path after `--` as a path filter.

`.gitignore` keeps the usual names out, but check what you add.

## Building a place

From a checkout of the harness, after its setup (Node, `osmium-tool`,
`npm ci`; see its README), give it the place's recipe:

```sh
node pipeline/build.mjs <places checkout>/<place>/place.json [output-dir]
```

That builds the chunk records (default output `build/<id>` in the harness
checkout it is run from). The tiled build the game streams, which also reads the place's
world tree and writes its lists back into it, is

```sh
node pipeline/build-slice.mjs <places checkout>/<place>/place.json <output-dir> --grade
```

Put the output folder outside this repository. The recipe's `osm`,
`terrain` and `world` paths are read relative to `place.json`, so the data
must be in the place's `data/` folder first.

## Getting the downloaded data again

The harness's fetch tool reads the recipe and fetches the place's
OpenStreetMap extract (from Geofabrik), its USGS 3DEP elevation and, with
`--ept`, the survey's lidar point cloud into the place's `data/` folder,
and writes `sources.json`, `ATTRIBUTION.md` and `catalog.json` beside the
recipe:

```sh
node tools/fetch_place.mjs <places checkout>/<place>/place.json --geofabrik <region> --dry-run
node tools/fetch_place.mjs <places checkout>/<place>/place.json --geofabrik <region> \
  --download --max-bytes <limit> [--ept <URL of the survey's ept.json>] [--cache <folder>]
```

Nothing is downloaded without `--download` and a byte limit for that run
(`docs/FETCH.md` in the harness). A place's `data/` may be a link to a
folder elsewhere; Git ignores it either way. Each place's own README says
what its data is, where it came from and anything the fetch tool cannot
get.

## Licences

The place data is under the ODbL 1.0, as OpenStreetMap requires, and the
scripts are under the MIT licence. See [LICENSE.md](LICENSE.md).

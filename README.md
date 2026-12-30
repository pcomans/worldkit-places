# WorldKit places

The open data behind the WorldKit world, starting with the San Francisco Bay
Area. It says which buildings, trees, bridges and corrections belong where,
and how we know.

**[See pictures of the world](https://worldkit.build)** ·
[Browse the landmarks](world/README.md#downtown-landmarks) ·
[Suggest a fix](https://github.com/pcomans/worldkit-places/issues)

This repository holds data, not a game you can open. To walk, drive and fly
through the world, [open it in Chrome](https://worldkit.build/play). To build a world from
it, or to start with your own town, use
[worldkit-harness](https://github.com/pcomans/worldkit-harness).

## One building, up close

The [Hills Brothers Building](world/world/16/20975/46526/buildings/r2280956/description.md)
shows how a landmark is recorded:

- **Measured:** its outline comes from OpenStreetMap, and its roof heights
  come from a 2023 lidar survey.
- **Seen:** the window rhythm, brickwork and proportions follow dated street
  views. No images are stored here.
- **Guessed:** hidden sides, small hardware and ornament are inferred, and
  the notes say so.

Ordinary buildings have a shorter record, `look.json`, that picks materials
and windows from a shared catalogue. Many of their details are estimates.

## Help improve it

- **Something looks wrong?** [Open an issue](https://github.com/pcomans/worldkit-places/issues)
  with the building or street, what's wrong and how you know.
- **Want to add your town?** Follow
  [Model your hometown](https://github.com/pcomans/worldkit-harness/blob/main/docs/HOMETOWN.md)
  first. When you have something you can walk through, open an issue here and
  we'll work out how to add it.

Please share only data and pictures you have the right to share.

## Repository layout

- `world/place.json` defines the build region, survey and relative data paths.
- `world/world/<level>/<x>/<y>/` holds authored records on the global
  halving grid. One owner contains the full feature. Neighbouring selections
  read that same record. Each record retains its source coordinate frame.
- `world/world/selections/world/` holds the selection frame and its generated
  review lists. The harness describes ownership in
  [WORLD.md](https://github.com/pcomans/worldkit-harness/blob/main/docs/WORLD.md).
- `world/downloads.lock.json` pins survey and map files to the source record.
  `world/ATTRIBUTION.md` records attribution.
- `cities.txt` lists the cities with a link of their own, such as
  [worldkit.build/play/san-francisco](https://worldkit.build/play/san-francisco),
  and where each begins. Before the website is published,
  `node checks/cities.mjs path/to/vercel.json` writes the links into its settings.
- `hydrant-tops.json` says where a high-pressure hydrant's top is blue, red or
  black, and how we know. The hydrant lists are derived with it.
- `assets.lock.json` pins the [asset repository](https://github.com/pcomans/worldkit-assets)
  by commit and checksums for the tree models and textures.

## What stays out

- Downloaded data: OpenStreetMap extracts, elevation rasters, lidar point
  clouds, aerial pictures. They go in the place's `data/` folder, which Git
  ignores, and can be fetched again from their public sources.
- Built worlds: tiles, chunk records, build folders, player exports, logs.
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

Run these commands from the configured harness checkout. Set the two
variables to the respective checkout roots. The build reads the asset
revision from `assets.lock.json` out of the asset repository's history, so
it does not matter which commit is checked out there.

```sh
export WK_WORLD_ROOT=/path/to/worldkit-places
export WK_ASSETS=/path/to/worldkit-assets
node pipeline/build-slice.mjs "$WK_WORLD_ROOT/world/place.json" "$WK_SCRATCH/world-build" --grade
```

The builder verifies the selected downloads, stages the pinned assets and
writes the tiles outside this repository. See
[storage and cache setup](https://github.com/pcomans/worldkit-harness/blob/main/docs/WORLD_STORAGE.md).

## Getting the downloaded data again

The harness's fetch tool reads the recipe and fetches the place's
OpenStreetMap extract (from Geofabrik), its USGS 3DEP elevation and, with
`--ept`, the survey's lidar point cloud into the place's `data/` folder,
and writes `sources.json`, `ATTRIBUTION.md` and `catalog.json` beside the
recipe:

```sh
node tools/fetch_place.mjs "$WK_WORLD_ROOT/world/place.json" --geofabrik <region> --dry-run
node tools/fetch_place.mjs "$WK_WORLD_ROOT/world/place.json" --geofabrik <region> \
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

# Working agreement

For everyone changing this repository, person or agent.

- **`world` is the one place.** A new neighborhood or town goes into it:
  widen the outline in `world/place.json`, then fetch and measure again in
  the world's own frame. Never add a second recipe at the top level, or a
  second folder under `world/world/selections/`. A trial of a smaller area
  belongs in scratch, not here.
- **A design and the map it needs land together.** Buildings, bridges and
  corrections name map ids. If the pinned map lacks one, the whole world
  stops building. Build the squares you touched from the exact files you are
  about to merge.
- **Everything goes through a pull request.** Never push to `main`.
- **Never edit a generated file by hand:** measurements, catalogs, download
  locks and lists come from the harness's commands.
- **No pictures, downloaded data, keys or personal details.** See
  [README.md](README.md).

`node checks/layout.mjs` checks the layout. It runs on every pull request. It
cannot see the map, so it does not check that the map ids exist: the build does.

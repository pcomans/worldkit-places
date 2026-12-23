# Bay Bridge transition pier at Spear Street

Run `node make.mjs` to regenerate `piece.json`. The footprint and footing
use all eight nodes of [OSM way 236373807](https://www.openstreetmap.org/way/236373807)
in reverse order, omitting the duplicate closing node. The long sides run
across the roadway. Only the interior steps use the four-corner interpolation.
The footing starts at 2.9 m within the local terrain (roughly 3.5–3.9 m).
The piece makes no changes to terrain.

The stepped profile is a visual interpretation. The back face mirrors the
visible face. The opening and simple bearing seats fit the WorldKit slabs.
Neither the crossbeam nor the end heights are surveyed. The tops stop near
the upper slab, omitting cable fittings and steelwork.

For a refit, sample the generated deck rows at the middle of the footing
and fit each seat to the underside. The lower road w661905446 is about
46.08 m high there and the upper w8921938 about 54.05 m (world elevations).
Each slab is 1 m thick. Across the 3.3 m deep seats the nominal embed is
9 mm. Keep the lower lane clear through the opening and check both slopes
again if the road profiles or slab depths change.

The lower bridge item records this contact. The upper item already has a
decision for another pier at Bryant Street. No other pier, anchorage or
unmapped support is supplied here.

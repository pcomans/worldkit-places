# Bay Bridge lower deck

These scripts work out the road heights of the Bay Bridge's eastbound lower
deck, from the San Francisco on-ramp to the road east of the Yerba Buena
tunnel. The aerial survey mostly sees the upper deck, so the lower road is
read from the slivers visible at its edges and filled in between them from
published drawings. Every height says whether it was measured, seen in a
drawing or guessed.

They live here because one run writes profiles for eleven roads that belong
to several map squares: `world/world/<level>/<x>/<y>/decks/<way>/`. The
build reads those profiles and never runs these scripts.

Run them in this order, on a scratch copy of `world/` first, with the
place's survey at `world/data`:

```sh
node extract.mjs <harness checkout> <world>/place.json <scratch>
uv run --no-project --with numpy python surf.py <scratch> <way>   # every way extract.mjs prints
uv run --no-project --with numpy python road.py <scratch> <way>   # w468201421, w52527662, w1034687989, w1212176124
uv run --no-project --with numpy python profile.py <world> <scratch>
uv run --no-project --with numpy python check.py <world> <scratch>
```

`rules.py` holds the rules both `profile.py` and `check.py` use to decide
where the road's own surface is visible.

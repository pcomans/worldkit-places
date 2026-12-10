"""Where the lower road's own surface is seen, per way: the one rule profile.py measures by and check.py checks by.
From the environment artist's record of 2026-11-29 (world-harness-data/world-test-plan/artist-bay-bridge/NOTES.md,
section 2.1, and profile.py there), on surf.py's surfaces (the horizontal surfaces under the deck over the line):

- the bridge's lower deck (w661905446): its road edges, seen through the gap between the upper deck's edge and the
  truss, at 7.75-8.25 m under the deck over it, 4-12.5 m either side of the line, a surface of at least 9 returns
  (the barrier tops at 7.0 m under and the truss's bottom chord at 9.3-10.4 m under lie outside the band);
  per side L (left of the way's direction) and R;
- the approach's merge (w50690291, s0 to 22.5): its south strip under the upper deck's edge, 8.3-8.8 m under it,
  right of the line, at least 100 returns (s24 on lies inside the anchorage's walls: the surfaces seen there at 7.0
  and 8.0 m under, 11-15 m off the line, are ledges on the walls' outside, not the road; the artist's reading);
- no other lower way on the route: hidden under the upper deck (w661905443, w739661211: the surface 9-16 m right
  of them is the Sterling ramp beside), on the Yerba Buena west viaduct (w179235221, w52721870: the surfaces at
  5.0-7.6 m under, 9-16 m right of the line, are not told apart from the viaduct's structure) or covered
  (w52527662: under the upper road in its rock cut).
"""

BAND = {"w661905446": dict(lo=7.75, hi=8.25, omin=4.0, omax=12.5, nmin=9, sides=("L", "R"))}
STRIP = {"w50690291": dict(lo=8.3, hi=8.8, nmin=100, side="R", s_max=22.5)}


def pick(r, side, lo, hi, nmin, omin=None, omax=None):
    """The surface of most returns on `side` with dz in [lo, hi] (and its offsets within [omin, omax])."""
    best = None
    for q in r["surfs"]:
        if q["side"] != side or q["dz"] is None or not lo <= q["dz"] <= hi or q["n"] < nmin:
            continue
        near_, far_ = sorted((abs(q["o"][0]), abs(q["o"][1])))
        if omin is not None and near_ < omin:
            continue
        if omax is not None and far_ > omax:
            continue
        if best is None or q["n"] > best["n"]:
            best = q
    return best


def sides_seen(way, rows):
    """{side: {s: (z, dz, surface)}} where the road's edge is seen on that side (the bridge's lower deck only)."""
    b = BAND.get(way)
    out = {}
    if not b:
        return out
    for sd in b["sides"]:
        out[sd] = {}
        for r in rows:
            q = pick(r, sd, b["lo"], b["hi"], b["nmin"], b["omin"], b["omax"])
            if q:
                out[sd][round(r["s"], 3)] = (q["z"], q["dz"], q)
    return out


def own_surface(way, rows):
    """{s: z} at the stations where the way's own surface is seen (the mean of the sides seen there)."""
    if way in BAND:
        sides = sides_seen(way, rows)
        keys = sorted(set().union(*[set(v) for v in sides.values()]))
        return {s: sum(sides[sd][s][0] for sd in sides if s in sides[sd]) / sum(1 for sd in sides if s in sides[sd]) for s in keys}
    if way in STRIP:
        t = STRIP[way]
        out = {}
        for r in rows:
            if r["s"] <= t["s_max"]:
                q = pick(r, t["side"], t["lo"], t["hi"], t["nmin"])
                if q:
                    out[round(r["s"], 3)] = q["z"]
        return out
    return {}

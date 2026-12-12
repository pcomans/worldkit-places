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
- the on-ramp (w468201421, s0 to 66) and the TI exit (w1034687989, s92 on): the survey's ground on the road's own
  line (road.py: class 2 within 3 m of the line, at least 20 returns, spread p90-p10 at most 0.35 m): the road
  on its fill, or out from under the upper road; elsewhere both are covered (the upper deck over them) and nothing
  of them is seen on their line;
- the ramp w179235237 (mapped as a ground road, from w661905445's end up to the lower deck's node at w739661211 /
  w50690291; 2026-12-10, the lead's item 3): its deck surface seen under the upper deck's edge, on or just right of
  its line (the surface of most returns, any side, nearest offset within 6 m, at least 100 returns, 8.4-9.2 m under
  the deck over it); the same surface the approach's profile reads beside w661905443 and w739661211;
- no other lower way on the route: hidden under the upper deck (w661905443, w739661211: the surface 9-16 m right
  of them is the Sterling ramp beside), on the Yerba Buena west viaduct (w179235221, w52721870: the surfaces at
  5.0-7.6 m under, 9-16 m right of the line, are not told apart from the viaduct's structure) or covered
  (w52527662: under the upper road in its rock cut).
"""

BAND = {"w661905446": dict(lo=7.75, hi=8.25, omin=4.0, omax=12.5, nmin=9, sides=("L", "R"))}
STRIP = {"w50690291": dict(lo=8.3, hi=8.8, nmin=100, side="R", s_max=22.5)}
RAMP = {"w179235237": dict(lo=8.4, hi=9.2, nmin=100, near=6.0)}
ROAD = {"w468201421": dict(nmin=20, spread=0.35, s_min=0.0, s_max=66.0), "w1034687989": dict(nmin=20, spread=0.35, s_min=92.0, s_max=1e9)}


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


def own_surface(way, rows, road=None):
    """{s: z} at the stations where the way's own surface is seen (the mean of the sides seen there). rows: surf.py's;
    road: road.py's rows, needed for the ways in ROAD (refused without them)."""
    if way in ROAD:
        if road is None:
            raise ValueError(f"{way}: its own surface is read by road.py; no road rows given")
        t = ROAD[way]
        return {round(r["s"], 3): r["z"] for r in road
                if t["s_min"] <= r["s"] <= t["s_max"] and r.get("n", 0) >= t["nmin"] and r.get("spread", 9) <= t["spread"]}
    if way in BAND:
        sides = sides_seen(way, rows)
        keys = sorted(set().union(*[set(v) for v in sides.values()]))
        return {s: sum(sides[sd][s][0] for sd in sides if s in sides[sd]) / sum(1 for sd in sides if s in sides[sd]) for s in keys}
    if way in RAMP:
        t = RAMP[way]
        out = {}
        for r in rows:
            best = None
            for q in r["surfs"]:
                if q["dz"] is None or not t["lo"] <= q["dz"] <= t["hi"] or q["n"] < t["nmin"]:
                    continue
                if min(abs(q["o"][0]), abs(q["o"][1])) > t["near"] and not q["o"][0] <= 0 <= q["o"][1]:
                    continue
                if best is None or q["n"] > best["n"]:
                    best = q
            if best:
                out[round(r["s"], 3)] = best["z"]
        return out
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


# Profiles made but held out of the world tree: the build refuses them (docs/DECKS.md, A hand deck profile: where the
# derive step truly measured the way, the profile agrees within STACKED_M). The derive step's trusted stations on
# these ways read the upper road's deck over them (7-9 m higher): the hidden rule does not hide them, the upper deck
# ways' drawn half width (6 m, width_m 12) not reaching their lines there, though the survey's upper deck does.
# profile.py writes them to <extract>/held/<way>/profile.json; check.py checks them there. The stations: build s4b's
# refusal, 2026-12-10 (world-test-plan/bridge-s4/logs/build-s4b.log). What was tried to let them in (round 3,
# world-test-plan/bridge-s4-hidden/, none landed): the hidden rule on the survey's measured extent of the upper deck
# (hides w179235237's in its strip form; not w1034687989's end, s101.6, which reads a 60 m surface no mapped upper
# deck is near, 836 ground returns at 51.76 under 300 deck returns at 59.96; and it hides a way beside a deck at one
# height, a made-up test's case, no guard separating them), and a station read as two surfaces more than 4 m apart
# being untrusted (1,870 right readings lost; these ways' strips hold the upper deck only). The lead's call.
# 2026-12-12 (Board msg_fd1f3e24, harness world/ti-ramp): both let in. The harness's hidden rule now also takes a
# reading out of the way's reach from where it lies under a deck (its clearance and the deck's thickness under the
# top, its class's grade on a deck since) as not its own, and on a way the map tags on the ground a lower ground-class
# reading within reach as its own: w1034687989's s32-92 and w179235237's s16-50 are hidden, w1034687989's s94-101.616
# read its own surface (51.60-51.76, the profile's measured stations agree), so the guard passes on the real readings.
HELD = {}

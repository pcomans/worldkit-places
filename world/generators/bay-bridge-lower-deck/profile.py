"""Bridge step S4: the hand deck profiles of the Bay Bridge's eastbound lower road, from the San Francisco on-ramp
(w661905443) to the covered stretch east of the Yerba Buena tunnel (w52527662), written into the world tree as
<world>/world/<level>/<x>/<y>/decks/<way>/profile.json, with its frame.json and coverage.json (docs/DECKS.md, A hand deck profile; the harness reads version 1).

  uv run --no-project --with numpy python profile.py <places world folder> <extract folder>

Inputs: extract.mjs's ways.json (the build's lines, their digests, stations and squares), road.py's readings (the
survey's ground on a road's own line: w468201421, w1034687989) and surf.py's readings
(surf/<way>.json: per station the deck over the line, the survey's ground, the horizontal surfaces under the deck).
Every station of every way gets a height and an evidence word (measured | seen | guess) with its basis:

- measured: the road's own surface seen at the station (rules.py own_surface: the bridge deck's two road edges, or
  the merge's south strip). On the bridge the line's height is the deck over it less dz, dz the mean of the two
  sides' (each side's dz straight between its own seen stations, a 5-station median against single strays; the
  artist's Nov 29 rule).
- guess, joined: between two measured stations at most 20 m apart (the harness's JOIN_MAX_M): the deck over it
  less dz, dz straight between them.
- guess, not seen: on the bridge where no own reading lies within 20 m: the same rule, the depth straight between
  the measured stations either side (at most 126 m apart). HAER CA-32 sheet 5's 8.052 m (the owner, 2026-12-09:
  "upper minus 8.052 m, marked", for where no reading exists) is not needed as a height: the lower road's own
  edges are seen along the whole span (measured median 8.02 m under the upper, 0.03 m from HAER's).
- seen: at the two tunnel portals: the upper road (measured, the survey's class 2 there) less 6.32 m (HAER
  CA-32 sheet 20, scaled).
- guess, with its basis in words: hidden stretches (under the double-deck approach, inside the anchorage's walls,
  on the Yerba Buena west viaduct, in the covered stretch): the deck over it less dz, dz straight between stated
  anchors (measured ends, or published separations at stated places).
"""
import json, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rules import BAND, HELD, own_surface, pick, sides_seen

WORLD, EX = sys.argv[1], sys.argv[2]
JOIN_MAX_M = 20.0
HAER_SPAN = 8.052   # HAER CA-32 sheet 5: upper road to lower road at W5 (seen; the owner's ruling, 2026-12-09)
HAER_VIADUCT = 7.0  # HAER: about 7.0 m on the Yerba Buena west viaduct (inferred from sheet 6 and the 1961 lowering)
HAER_BORE = 6.32    # HAER CA-32 sheet 20: the lower road 6.32 m under the upper road in the tunnel (scaled, seen)
BENT48 = 7.81       # Dameron et al. 2015: at Bent 48 eastbound 51.339 m, 7.81 m under westbound (seen)
BENT48_P = 163.0    # Bent 48 about 163 m east of the east portal (inferred, +-20 m)
SOURCES_COMMON = [
    "Bridge step S4, 2026-12-10: world/generators/bay-bridge-lower-deck/profile.py (made_by) on surf.py's readings (world/generators/bay-bridge-lower-deck/surf.py, "
    "the environment artist's own-surface reader of 2026-11-29, rules unchanged) of the place's point cloud (USGS 3DEP "
    "CA_SanFrancisco_1_B23, EPT, the fetch's record in sources.json), cut by world/generators/bay-bridge-lower-deck/extract.mjs along the "
    "build's own lines (harness world/bridge-s4).",
]

meta = json.load(open(os.path.join(EX, "ways.json")))
ways = meta["ways"]
rows = {w: json.load(open(os.path.join(EX, "surf", f"{w}.json")))["rows"] for w in ways if os.path.exists(os.path.join(EX, "surf", f"{w}.json"))}


def S(w):
    return np.array([r["s"] for r in rows[w]])


def top(w, ground_from=None):
    """The deck over the line at each station (class 17); where there is none and ground_from is given, from that
    station on, the survey's ground over the line (the upper road the survey classes as ground)."""
    out = np.array([r.get("top", np.nan) for r in rows[w]], float)
    if ground_from is not None:
        for i, r in enumerate(rows[w]):
            if np.isnan(out[i]) and r["s"] >= ground_from and "ground" in r:
                out[i] = r["ground"]
    return out


def median5(v):
    out = v.copy()
    for i in range(len(v)):
        w = v[max(0, i - 2):i + 3]
        w = w[~np.isnan(w)]
        if len(w) and not np.isnan(v[i]):
            out[i] = np.median(w)
    return out


R = {}  # way -> list of [s, z, evidence, basis]
D = {}  # way -> dz under the deck over it, per station (for the summary)


# ---- the bridge's lower deck, w661905446: measured edges, joined, HAER where no reading within 20 m -----------------
w = "w661905446"
s, t = S(w), top(w)
sides = sides_seen(w, rows[w])
dz_side = {}
for sd, seen in sides.items():
    v = np.full(len(s), np.nan)
    for i, r in enumerate(rows[w]):
        if round(r["s"], 3) in seen:
            v[i] = t[i] - seen[round(r["s"], 3)][0]
    ok = ~np.isnan(v)
    dz_side[sd] = (np.interp(s, s[ok], median5(v)[ok]), ok)
meas = dz_side["L"][1] | dz_side["R"][1]
dz = median5(np.where(meas, 0.5 * (dz_side["L"][0] + dz_side["R"][0]), np.nan))
mi = np.where(meas)[0]
st, dzs = [], []
for i in range(len(s)):
    if meas[i]:
        both = dz_side["L"][1][i] and dz_side["R"][1][i]
        st.append([s[i], t[i] - dz[i], "measured", f"its road edge seen {'on both sides' if both else 'on the ' + ('left' if dz_side['L'][1][i] else 'right') + ' side'} under the upper deck's edge (rules.py); the deck over it ({t[i]:.2f}, the survey's class 17) less {dz[i]:.2f}, the mean of the two sides' depth"])
        dzs.append(dz[i])
        continue
    a = mi[mi < i][-1] if (mi < i).any() else None
    b = mi[mi > i][0] if (mi > i).any() else None
    if a is not None and b is not None:
        # One rule for every gap (the artist's): the depth straight between the measured stations either side. Its
        # own readings lie at most 126 m apart along the whole bridge, so HAER's 8.052 m is a check here, not a
        # height (measured median 8.02 m); written as a height it stepped up to 0.22 m at the gaps' ends.
        d = dz[a] + (dz[b] - dz[a]) * (s[i] - s[a]) / (s[b] - s[a])
        how = "joined" if s[b] - s[a] <= JOIN_MAX_M else f"not seen for {s[b] - s[a]:.0f} m"
        st.append([s[i], t[i] - d, "guess", f"{how}: the deck over it ({t[i]:.2f}, the survey's class 17) less {d:.2f}, the depth straight between its measured stations at {s[a]:.0f} and {s[b]:.0f} m (HAER CA-32 sheet 5: 8.052 m)"])
    else:
        d = np.nan  # before the first or after the last measured station: below
        st.append([s[i], np.nan, None, None])
    dzs.append(d)
R[w], D[w] = st, dzs
first446 = mi[0]
last446 = mi[-1]


# ---- the merge and the anchorage, w50690291 (and w661905446 before its first measured station) ----------------------
w = "w50690291"
s5, t5 = S(w), top(w)
own = own_surface(w, rows[w])
m5 = np.array([round(x, 3) in own for x in s5])
dz5 = median5(np.array([t5[i] - own[round(s5[i], 3)] if m5[i] else np.nan for i in range(len(s5))]))
k_last = np.where(m5)[0][-1]
L5 = ways[w]["length_m"]
span = (L5 - s5[k_last]) + R["w661905446"][first446][0]
d_a, d_b = dz5[k_last], D["w661905446"][first446]
st = []
for i in range(len(s5)):
    if m5[i]:
        st.append([s5[i], t5[i] - dz5[i], "measured", f"its south strip seen under the upper deck's edge (rules.py); the deck over it ({t5[i]:.2f}) less {dz5[i]:.2f}"])
    elif s5[i] < s5[k_last]:
        a, b = np.where(m5[:i])[0][-1], i + np.where(m5[i:])[0][0]
        d = dz5[a] + (dz5[b] - dz5[a]) * (s5[i] - s5[a]) / (s5[b] - s5[a])
        st.append([s5[i], t5[i] - d, "guess", f"joined: the deck over it less {d:.2f}, the depth straight between its measured stations at {s5[a]:.0f} and {s5[b]:.0f} m"])
    else:
        d = d_a + (d_b - d_a) * (s5[i] - s5[k_last]) / span
        st.append([s5[i], t5[i] - d, "guess", f"hidden inside the San Francisco anchorage's walls: the deck over it ({t5[i]:.2f}) less {d:.2f}, the depth straight from its own last measured station (s{s5[k_last]:.0f}, {d_a:.2f}) to the bridge deck's first (w661905446 s{R['w661905446'][first446][0]:.0f}, {d_b:.2f}) over {span:.0f} m"])
R[w] = st
z0_50690291 = st[0][1]
dz0_50690291 = dz5[0]
# w661905446 before its first measured station: the same line continued
for i in range(first446):
    q = R["w661905446"][i]
    d = d_a + (d_b - d_a) * (L5 - s5[k_last] + q[0]) / span
    tt = rows["w661905446"][i]["top"]
    R["w661905446"][i] = [q[0], tt - d, "guess", f"inside the San Francisco anchorage, as w50690291 from s{s5[k_last]:.0f}: the deck over it ({tt:.2f}) less {d:.2f}"]


# ---- the hidden approach, w661905443 and w739661211: between w468201421's last measured station and w50690291's first
w = "w468201421"
anchor = None
for r in rows[w]:
    if r["s"] <= 121:
        q = pick(r, "R", 8.3, 8.9, 100) or pick(r, "L", 8.3, 8.9, 100)
        if q and "top" in r:
            anchor = (r["s"], r["top"] - q["z"], q)
s_a, d_a, q_a = anchor
L468 = ways[w]["length_m"]
L443, L739 = ways["w661905443"]["length_m"], ways["w739661211"]["length_m"]
total = (L468 - s_a) + L443 + L739
for w, off in (("w661905443", L468 - s_a), ("w739661211", L468 - s_a + L443)):
    st = []
    for r in rows[w]:
        d = d_a + (dz0_50690291 - d_a) * (off + r["s"]) / total
        st.append([r["s"], r["top"] - d, "guess", f"hidden under the upper deck: the deck over it ({r['top']:.2f}) less {d:.2f}, the depth straight from the deck surface seen beside the on-ramp w468201421's end (its s{s_a:.0f}: {q_a['o'][0]}..{q_a['o'][1]} m off the ramp's line, {d_a:.2f} under the deck over it) to w50690291's first ({dz0_50690291:.2f}) over {total:.0f} m; the Sterling ramp's surface beside it (9-16 m right) reads the same depth"])
    R[w] = st


# ---- the on-ramp, w468201421 (a ground road the upper deck covers from s68: docs/DECKS.md, A ground road under a deck)
# Measured on its fill (road.py: the survey's ground on its own line); covered from s68 on, nothing of it seen on its
# line: straight from its last measured station to the lower deck's start (w661905443 s0, the deck surface beside it).
w = "w468201421"
road_rows = {x: json.load(open(os.path.join(EX, "road", f"{x}.json")))["rows"] for x in ("w468201421", "w1034687989")}
if [round(r["s"], 3) for r in road_rows[w]] != [round(x, 3) for x in ways[w]["stations"]]:
    sys.exit(f"{w}: road.py's stations are not the way's: run road.py again")
own = own_surface(w, rows[w], road_rows[w])
ms = sorted(own)
L = ways[w]["length_m"]
z_end = R["w661905443"][0][1]
st = []
for r in road_rows[w]:
    s_, key = r["s"], round(r["s"], 3)
    if key in own:
        st.append([s_, own[key], "measured", f"the survey's ground on its own line (road.py: {r['n']} class-2 returns within 3 m of the line, spread {r['spread']} m): the ramp on its fill"])
    elif s_ < ms[-1]:
        a = max(x for x in ms if x < s_); b = min(x for x in ms if x > s_)
        z = own[a] + (own[b] - own[a]) * (s_ - a) / (b - a)
        st.append([s_, z, "guess", f"joined: straight between its measured stations at {a:.0f} and {b:.0f} m"])
    else:
        z = own[ms[-1]] + (z_end - own[ms[-1]]) * (s_ - ms[-1]) / (L - ms[-1])
        st.append([s_, z, "guess", f"covered by the upper deck (w619027325, w1343738800 over it), nothing of it seen on its line: straight from its last measured station (s{ms[-1]:.0f}, {own[ms[-1]]:.2f}) to the lower deck's start (w661905443 s0, {z_end:.2f}: the deck surface seen beside the ramp's end)"])
R[w] = st


# ---- the ramp w179235237 (mapped as a ground road under the upper deck's edge), from w661905445's end to the lower
# deck's node at w739661211's end / w50690291's start: measured where its deck surface is seen (rules.py RAMP), joined
# between, and from its last measured station straight to the node (w50690291's s0).
w = "w179235237"
own = own_surface(w, rows[w])
ms = sorted(own)
L = ways[w]["length_m"]
z_node = R["w50690291"][0][1]
st = []
for r in rows[w]:
    s_, key = r["s"], round(r["s"], 3)
    if key in own:
        st.append([s_, own[key], "measured", f"its deck surface seen under the upper deck's edge (rules.py RAMP), {r['top'] - own[key]:.2f} under the deck over it ({r['top']:.2f})"])
    elif s_ < ms[0]:
        sys.exit(f"{w}: s{s_} before its first measured station")
    elif s_ < ms[-1]:
        a = max(x for x in ms if x < s_); b = min(x for x in ms if x > s_)
        z = own[a] + (own[b] - own[a]) * (s_ - a) / (b - a)
        st.append([s_, z, "guess", f"{'joined' if b - a <= JOIN_MAX_M else f'not seen for {b - a:.0f} m'}: straight between its measured stations at {a:.0f} and {b:.0f} m"])
    else:
        z = own[ms[-1]] + (z_node - own[ms[-1]]) * (s_ - ms[-1]) / (L - ms[-1])
        st.append([s_, z, "guess", f"under the upper deck, its surface not told apart: straight from its last measured station (s{ms[-1]:.0f}, {own[ms[-1]]:.2f}) to the lower deck's node it ends on (w50690291 s0, {z_node:.2f})"])
R[w] = st


# ---- the Yerba Buena west viaduct, w179235221 and w52721870, to the tunnel's west portal ----------------------------
d_end = D["w661905446"][last446]
s_last = R["w661905446"][last446][0]
L446 = ways["w661905446"]["length_m"]
L179, L527 = ways["w179235221"]["length_m"], ways["w52721870"]["length_m"]
c_vi = L179 + 64.0          # where the upper road leaves the steel viaduct (w52721870 s64; the artist's reading)
c_end = L179 + L527          # the tunnel's west portal
def viaduct_dz(c):
    c0 = L446 - s_last  # chain from the last measured station of the bridge
    c = c + c0
    if c <= c_vi + c0:
        return d_end + (HAER_VIADUCT - d_end) * c / (c_vi + c0)
    return HAER_VIADUCT + (HAER_BORE - HAER_VIADUCT) * (c - c_vi - c0) / (c_end - c_vi)
# w661905446 after its last measured station (at the Yerba Buena cable bent): the viaduct's taper begins there
for i in range(last446 + 1, len(R["w661905446"])):
    q = R["w661905446"][i]
    tt = rows["w661905446"][i]["top"]
    d = viaduct_dz(q[0] - L446)
    R["w661905446"][i] = [q[0], tt - d, "guess", f"past its last measured station (s{s_last:.0f}) at the Yerba Buena cable bent: the deck over it ({tt:.2f}) less {d:.2f}, the depth straight from its last measured {d_end:.2f} toward HAER's about {HAER_VIADUCT} m on the west viaduct (as w179235221)"]
for w, off, gfrom in (("w179235221", 0.0, None), ("w52721870", L179, 56.0)):
    tw = top(w, ground_from=gfrom)
    st = []
    for i, r in enumerate(rows[w]):
        c = off + r["s"]
        d = viaduct_dz(c)
        what = "the deck over it" if "top" in r else "the upper road over it (the survey's class 2: it classes the upper road as ground there)"
        if w == "w52721870" and i == len(rows[w]) - 1:
            st.append([r["s"], tw[i] - HAER_BORE, "seen", f"the tunnel's west portal: {what} ({tw[i]:.2f}) less {HAER_BORE} m, the lower road's depth under the upper in the tunnel (HAER CA-32 sheet 20, scaled)"])
            continue
        st.append([r["s"], tw[i] - d, "guess", f"under the upper road on the Yerba Buena west viaduct, nothing of the lower road told apart: {what} ({tw[i]:.2f}) less {d:.2f}, the depth straight from the bridge's last measured {d_end:.2f} (w661905446 s{s_last:.0f}) to HAER's about {HAER_VIADUCT} m (inferred) where the upper road leaves the steel viaduct (w52721870 s64), then to {HAER_BORE} m at the west portal (HAER sheet 20)"])
    R[w] = st


# ---- the covered stretch east of the tunnel, w52527662 ----------------------------------------------------------
w = "w52527662"
s6 = S(w)
g = np.array([r.get("ground", np.nan) for r in rows[w]], float)
fit = (s6 >= 6) & ~np.isnan(g)
k, c0 = np.polyfit(s6[fit], g[fit], 1)  # the upper road in its rock cut (class 2), straight; the portal's hill over s0-4
up = np.where(s6 >= 6, g, k * s6 + c0)
st = []
for i, r in enumerate(rows[w]):
    if i == 0:
        st.append([r["s"], up[i] - HAER_BORE, "seen", f"the tunnel's east portal: the upper road over it ({up[i]:.2f}: the survey's class 2 in its rock cut, s6-47 straight back to the portal under the hill) less {HAER_BORE} m (HAER CA-32 sheet 20, scaled)"])
        continue
    d = HAER_BORE + (BENT48 - HAER_BORE) * r["s"] / BENT48_P
    st.append([r["s"], up[i] - d, "guess", f"covered by the upper road (the survey's class 2 over it, {up[i]:.2f}): less {d:.2f}, the depth straight from {HAER_BORE} m at the east portal (HAER sheet 20) to {BENT48} m at Bent 48 about {BENT48_P:.0f} m on (Dameron et al. 2015; its place inferred, +-20 m)"])
R[w] = st


# ---- the lower road straight on from w52527662's end, w1212176124 (2026-12-11, tunnel round 3): covered by the upper
# deck (w497579295, w929579737; the build: hidden at 63 of its 64 stations, so not drawn without a profile) to the east
# viaduct (w237731428). Nothing of it seen on its line (road.py: no class 2 within 3 m from s16 on). The same rule as
# w52527662 carried on along the route (the owner, 2026-12-09: hidden lower-deck heights from this script): the upper
# road over it less d, d straight from HAER's 6.32 m at the east portal through Dameron's 7.81 m at Bent 48 (163 m on),
# then refit after station 54 as below. The upper road over it is the deck over
# the line (class 17) from s12, before that the survey's class 2 (the upper road in its rock cut, as w52527662's).
# Tie the hidden approach to the published lower-deck elevation at
# Bent 48. The bent's station is inferred, so the fit remains a guess.
# Blend in from the last shared ramp section. End at the neighbouring
# viaduct grade, preserving the 2023 returns from station 166 onward.
def bent48_fit(stations):
    start, bend, end = 54.0, 115.661, 124.176
    z0 = round(float(next(r[1] for r in stations if r[0] == start)), 2)
    for row in stations:
        s = row[0]
        if s <= start:
            continue
        if s < 102:
            z = z0 + (51.29 - z0) * (s - start) / (102 - start)
        else:
            # Quadratic through the three estimated stations.
            x, b, e = s - 102, bend - 102, end - 102
            z = 51.29 + 0.049*x*(x-e)/(b*(b-e)) + 0.16*x*(x-b)/(e*(e-b))
        row[1:] = [z, "guess", "covered eastbound viaduct: approach to Dameron et al. Bent 48 at 51.339 m (inferred s115.661), joining the east span at 51.45 m"]

w = "w1212176124"
L662 = ways["w52527662"]["length_m"]
t12 = top(w, ground_from=0.0)
st = []
for i, r in enumerate(rows[w]):
    c = L662 + r["s"]
    d = HAER_BORE + (BENT48 - HAER_BORE) * c / BENT48_P
    what = "the deck over it (the survey's class 17)" if "top" in r else "the upper road over it (the survey's class 2 in its rock cut)"
    st.append([r["s"], t12[i] - d, "guess", f"covered by the upper road, nothing of it seen on its line: {what} ({t12[i]:.2f}) less {d:.2f}, w52527662's depth carried on, {c:.1f} m from the east portal: straight from {HAER_BORE} m at the portal (HAER sheet 20) through {BENT48} m at Bent 48 about {BENT48_P:.0f} m on (Dameron et al. 2015; its place inferred, +-20 m){', the line continued past it' if c > BENT48_P else ''}"])
bent48_fit(st)
R[w] = st


# ---- the TI exit, w1034687989: covered by the upper road (w497579295, w929579737, w839972873 on layer 3) to s~90,
# then out from under it. Measured where the survey's ground is seen on its own line (road.py); before that straight
# from w52527662's end. The deck the derive step reads over it (57.5-59.9 m) is the upper road's, 7-8 m higher.
w = "w1034687989"
if [round(r["s"], 3) for r in road_rows[w]] != [round(x, 3) for x in ways[w]["stations"]]:
    sys.exit(f"{w}: road.py's stations are not the way's: run road.py again")
own = own_surface(w, rows[w], road_rows[w])
ms = sorted(own)
z0 = R["w52527662"][-1][1]
st = []
for r in road_rows[w]:
    s_, key = r["s"], round(r["s"], 3)
    if key in own:
        st.append([s_, own[key], "measured", f"the survey's ground on its own line (road.py: {r['n']} class-2 returns within 3 m of the line, spread {r['spread']} m): out from under the upper road"])
    elif s_ < ms[0]:
        z = z0 + (own[ms[0]] - z0) * s_ / ms[0]
        st.append([s_, z, "guess", f"covered by the upper road (its deck read over it, 57.5-59.9 m), nothing of it seen on its line: straight from w52527662's end ({z0:.2f}) to its first measured station (s{ms[0]:.0f}, {own[ms[0]]:.2f})"])
    else:
        a = max(x for x in ms if x < s_); b = min((x for x in ms if x > s_), default=None)
        if b is None:
            sys.exit(f"{w}: s{s_} past its last measured station")
        z = own[a] + (own[b] - own[a]) * (s_ - a) / (b - a)
        st.append([s_, z, "guess", f"joined: straight between its measured stations at {a:.0f} and {b:.0f} m"])
R[w] = st


# ---- write -------------------------------------------------------------------------------------------------------
SRC = {
    "w661905446": ["HAER CA-32 (San Francisco-Oakland Bay Bridge), sheet 5: 8.052 m upper road to lower road at W5 (public domain, 1999)."],
    "w50690291": [],
    "w661905443": [],
    "w739661211": [],
    "w179235221": ["HAER CA-32: about 7.0 m on the Yerba Buena west viaduct (inferred from sheet 6 and the 1961 lowering), 6.32 m in the tunnel (sheet 20, scaled)."],
    "w52721870": ["HAER CA-32: about 7.0 m on the Yerba Buena west viaduct (inferred from sheet 6 and the 1961 lowering), 6.32 m in the tunnel (sheet 20, scaled)."],
    "w468201421": [],
    "w179235237": [],
    "w1034687989": [],
    "w52527662": ["HAER CA-32 sheet 20: 6.32 m in the tunnel (scaled).", "Dameron et al. 2015 (YBITS plan and elevation): at Bent 48 eastbound 51.339 m, westbound 59.152 m, 7.81 m apart; Bent 48 about 163 m east of the portal (inferred)."],
    "w1212176124": ["Tunnel round 3, 2026-12-11: w52527662's rule carried on along the route (the owner's ruling of 2026-12-09: hidden lower-deck heights from this script, committed as profiles).", "HAER CA-32 sheet 20: 6.32 m in the tunnel (scaled).", "Dameron et al. 2015 (YBITS plan and elevation): at Bent 48 eastbound 51.339 m, westbound 59.152 m, 7.81 m apart; Bent 48 about 163 m east of the portal (inferred)."],
}
summary = {}
for w, st in R.items():
    bad = [q for q in st if q[2] is None or not np.isfinite(q[1])]
    if bad:
        sys.exit(f"{w}: {len(bad)} stations without a height, first at {bad[0][0]} m")
    if [round(q[0], 3) for q in st] != [round(x, 3) for x in ways[w]["stations"]]:
        sys.exit(f"{w}: the stations are not the way's")
    sq = ways[w]["square"]
    folder = os.path.join(WORLD, "world", *sq.split("/"), "decks", w)
    if w in HELD:  # the build refuses it (rules.py HELD): kept out of the tree, checked where it is
        folder = os.path.join(EX, "held", w)
    os.makedirs(folder, exist_ok=True)
    body = {"format": "world-harness/deck-profile", "version": 1, "way": w, "line_digest": ways[w]["digest"],
            "stations": [[round(float(q[0]), 3), round(float(q[1]), 2), q[2], q[3]] for q in st],
            "sources": SOURCES_COMMON + SRC[w]}
    with open(os.path.join(folder, "profile.json"), "w") as f:
        f.write("{\n" + ",\n".join([f' "{k}": {json.dumps(body[k])}' for k in ("format", "version", "way", "line_digest", "sources")]
                                  + [' "stations": [\n' + ",\n".join("  " + json.dumps(x) for x in body["stations"]) + "\n ]"]) + "\n}\n")
    # beside it: the frame its metres are in, and the cells its line crosses when there are more than one
    records = {"frame.json": meta["frame"], "coverage.json": ways[w]["cells"] if len(ways[w]["cells"]) > 1 else None}
    for name, record in records.items():
        path = os.path.join(folder, name)
        if record is not None:
            with open(path, "w") as f:
                f.write(json.dumps(record, indent=2) + "\n")
        elif os.path.exists(path):
            sys.exit(f"{w}: {path} is there, but its line touches one cell only")
    ev = {e: sum(1 for q in st if q[2] == e) for e in ("measured", "seen", "guess")}
    summary[w] = {"stations": len(st), **ev, "z_first": body["stations"][0][1], "z_last": body["stations"][-1][1]}
    print(f"{w:12s} {len(st):5d} stations  measured {ev['measured']:4d}  seen {ev['seen']:4d}  guess {ev['guess']:4d}   z {body['stations'][0][1]:6.2f} -> {body['stations'][-1][1]:6.2f}  {os.path.relpath(folder, WORLD)}")
json.dump(summary, open(os.path.join(EX, "profile-summary.json"), "w"), indent=1)

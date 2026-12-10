"""Horizontal surfaces under a deck, per station: the environment artist's own-surface reader of 2026-11-29
(world-harness-data/world-test-plan/artist-bay-bridge/surf.py), unchanged in its rules, run on extract.mjs's output.
  uv run --no-project --with numpy python surf.py <extract folder> <way> [win=1.5]  -> <extract folder>/surf/<way>.json

Per station s (the way's own stations, decks.mjs stationsOf: every 2 m and its end; returns within +-win m along):
  top:    the highest cluster (0.4 m gaps) of class-17 returns within |offset| <= 8 m holding >= 20 points
          (the deck seen from the air over this line: the upper deck where one lies over it);
  ground: median of class 2 within |offset| <= 16 m, and its count;
  surfs:  every horizontal surface below top - 3 m and above ground + 1.5 m (all usable classes, |offset| <= 16):
          a peak of the height histogram per side (0.1 m bins, >= 3x the density within +-1 m; points within 0.15 m of it)
          (L = offset > 4, M = |o| < 4, R = offset < -4), kept when >= 6 points, spread p90-p10 <= 0.25 m, and covering
          >= 0.6 m of offset; each with z (median), n, its offset range, and dz = top - z.
No smoothing, no choice: this file is the evidence; profile.py chooses.
"""
import json, sys, os
import numpy as np

EX, way = sys.argv[1], sys.argv[2]
WIN = float(sys.argv[3]) if len(sys.argv) > 3 else 1.5
UNUSABLE = {7, 9, 13, 14, 15, 18}

meta = json.load(open(os.path.join(EX, "ways.json")))
v = meta["ways"][way]
xy = np.array(v["line"], float)
cum = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
P = np.fromfile(os.path.join(EX, "pts.f32"), np.float32).reshape(-1, 4).astype(float)
bb0, bb1 = xy.min(0) - 20, xy.max(0) + 20
P = P[(P[:, 0] > bb0[0]) & (P[:, 0] < bb1[0]) & (P[:, 1] > bb0[1]) & (P[:, 1] < bb1[1])]
P = P[~np.isin(P[:, 3].astype(int), list(UNUSABLE))]
# a 20 m grid over the points, so a station reads only the cells round it (the rules are unchanged)
G = 20.0
gk = np.floor(P[:, 0] / G).astype(np.int64) * 1000003 + np.floor(P[:, 1] / G).astype(np.int64)
order = np.argsort(gk, kind="stable")
P, gk = P[order], gk[order]
uk, first = np.unique(gk, return_index=True)
last = np.r_[first[1:], len(gk)]
cellidx = dict(zip(uk.tolist(), zip(first.tolist(), last.tolist())))


def near(p):
    cx, cy = int(np.floor(p[0] / G)), int(np.floor(p[1] / G))
    parts = [P[a:b] for dx in (-1, 0, 1) for dy in (-1, 0, 1) for a, b in [cellidx.get((cx + dx) * 1000003 + (cy + dy), (0, 0))]]
    return np.concatenate(parts) if parts else P[:0]


def at(s):
    k = min(max(np.searchsorted(cum, s, side="right") - 1, 0), len(cum) - 2)
    return xy[k] + (s - cum[k]) / (cum[k + 1] - cum[k]) * (xy[k + 1] - xy[k]), (xy[k + 1] - xy[k]) / (cum[k + 1] - cum[k])


def clusters(z, gap):
    i = np.argsort(z)
    zs = z[i]
    cut = np.where(np.diff(zs) > gap)[0] + 1
    return [i[a:b] for a, b in zip(np.r_[0, cut], np.r_[cut, len(zs)])]


rows = []
for s in v["stations"]:
    p, d = at(s)
    nrm = np.array([-d[1], d[0]])
    Pn = near(p)
    rel = Pn[:, :2] - p
    al, of = rel @ d, rel @ nrm
    m = (np.abs(al) <= WIN) & (np.abs(of) <= 16)
    Q, o = Pn[m], of[m]
    row = {"s": s, "n": int(len(Q))}
    dk = (Q[:, 3] == 17) & (np.abs(o) <= 8)
    top = None
    if dk.sum() >= 20:
        cl = [c for c in clusters(Q[dk, 2], 0.4) if len(c) >= 20]
        if cl:
            c = max(cl, key=lambda c: np.median(Q[dk, 2][c]))
            top = float(np.median(Q[dk, 2][c]))
            row["top"] = round(top, 2)
            row["top_n"] = int(len(c))
    g = Q[:, 3] == 2
    if g.sum():
        row["ground"] = round(float(np.median(Q[g, 2])), 2)
        row["ground_n"] = int(g.sum())
    gz = row.get("ground", -1e9)
    hi = (top - 3.0) if top is not None else 1e9
    surfs = []
    for side, sel in (("L", o >= 4), ("M", np.abs(o) < 4), ("R", o <= -4)):
        mm = sel & (Q[:, 2] < hi) & (Q[:, 2] > gz + 1.5)
        if mm.sum() < 6:
            continue
        zz, oo, cc = Q[mm, 2], o[mm], Q[mm, 3]
        lo = zz.min()
        hb = np.bincount(((zz - lo) / 0.1).astype(int))
        w3 = np.convolve(hb, np.ones(3), "same")
        found = []
        for j in np.argsort(-w3):
            if w3[j] < 6:
                break
            if any(abs(j - f) <= 3 for f in found):
                continue
            ring = np.r_[w3[max(0, j - 10):max(0, j - 3)], w3[j + 4:j + 11]]
            if len(ring) and w3[j] < 3 * ring.mean():
                continue
            found.append(j)
        for j in found:
            zc = lo + (j + 0.5) * 0.1
            c = np.where(np.abs(zz - zc) <= 0.15)[0]
            if len(c) < 6:
                continue
            p10, p90 = np.percentile(zz[c], [10, 90])
            span = float(oo[c].max() - oo[c].min())
            if p90 - p10 > 0.25 or span < 0.6:
                continue
            z = float(np.median(zz[c]))
            surfs.append({"side": side, "z": round(z, 2), "n": int(len(c)), "o": [round(float(oo[c].min()), 1), round(float(oo[c].max()), 1)],
                          "dz": round(top - z, 2) if top is not None else None, "c17": int((cc[c] == 17).sum())})
    row["surfs"] = surfs
    rows.append(row)
os.makedirs(os.path.join(EX, "surf"), exist_ok=True)
out = os.path.join(EX, "surf", f"{way}.json")
json.dump({"way": way, "digest": v["digest"], "win": WIN, "rows": rows}, open(out, "w"), indent=0)
print(out, len(rows), "stations,", sum(1 for r in rows if "top" in r), "with a top")

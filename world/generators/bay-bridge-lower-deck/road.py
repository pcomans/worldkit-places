"""The survey's ground on a road's own line, per station: for the ways the survey classes as ground where they run
(the on-ramp w468201421 on its fill; w1034687989 east of the tunnel, under the upper road), beside surf.py's wider
reading (its ground is the median within 16 m, mixing the streets beside).
  uv run --no-project --with numpy python road.py <extract folder> <way> [half=3] [win=1.5]  -> <extract>/road/<way>.json

Per station s (the way's stations, as surf.py): the class-2 returns within |offset| <= half m and |along| <= win m:
their count n, median z, and spread p90 - p10; and the highest class-17 cluster within |offset| <= 8 m (surf.py's
top, the deck over the line), so a reader can tell a ground surface under a deck. No choice here: rules.py chooses.
"""
import json, os, sys
import numpy as np

EX, way = sys.argv[1], sys.argv[2]
HALF = float(sys.argv[3]) if len(sys.argv) > 3 else 3.0
WIN = float(sys.argv[4]) if len(sys.argv) > 4 else 1.5
v = json.load(open(os.path.join(EX, "ways.json")))["ways"][way]
xy = np.array(v["line"], float)
cum = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
P = np.fromfile(os.path.join(EX, "pts.f32"), np.float32).reshape(-1, 4).astype(float)
bb0, bb1 = xy.min(0) - 20, xy.max(0) + 20
P = P[(P[:, 0] > bb0[0]) & (P[:, 0] < bb1[0]) & (P[:, 1] > bb0[1]) & (P[:, 1] < bb1[1])]
P = P[np.isin(P[:, 3].astype(int), [2, 17])]
rows = []
for s in v["stations"]:
    k = min(max(np.searchsorted(cum, s, side="right") - 1, 0), len(cum) - 2)
    d = (xy[k + 1] - xy[k]) / (cum[k + 1] - cum[k])
    p = xy[k] + (s - cum[k]) * d
    rel = P[:, :2] - p
    al, of = rel @ d, rel @ np.array([-d[1], d[0]])
    row = {"s": s}
    g = (np.abs(al) <= WIN) & (np.abs(of) <= HALF) & (P[:, 3] == 2)
    if g.sum():
        z = P[g, 2]
        row.update(n=int(g.sum()), z=round(float(np.median(z)), 2), spread=round(float(np.percentile(z, 90) - np.percentile(z, 10)), 2))
    t = (np.abs(al) <= WIN) & (np.abs(of) <= 8) & (P[:, 3] == 17)
    if t.sum() >= 20:
        z = np.sort(P[t, 2])
        cut = np.where(np.diff(z) > 0.4)[0] + 1
        cl = [c for c in np.split(z, cut) if len(c) >= 20]
        if cl:
            row["top"] = round(float(np.median(cl[-1])), 2)
    rows.append(row)
os.makedirs(os.path.join(EX, "road"), exist_ok=True)
json.dump({"way": way, "digest": v["digest"], "half": HALF, "win": WIN, "rows": rows}, open(os.path.join(EX, "road", f"{way}.json"), "w"))
print(f"{way}: {len(rows)} stations, {sum(1 for r in rows if 'z' in r)} with ground on the line")

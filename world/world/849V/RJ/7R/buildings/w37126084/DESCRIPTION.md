# Building 262 · Yerba Buena Island

Revision 1. Joined November 17, 2026 map way w37126084, fitted December 13, 2026.

A long masonry hall has two steeply outlined gable ends and a single straight ridge. Each end has a broad recessed arch, a narrower opening on either side and a lunette high in the gable. The long elevations repeat tall, narrow openings. The model uses six bays on each side, with the hidden portions completed by symmetry. Stone surrounds, dark painted frames, fanlights, timber door leaves, dark sheet roofing and a darker plinth are interpretations. The building is closed, with no walkable interior.

## Evidence and fit

The April 20, 2023 USGS survey CA_SanFrancisco_B23 resolves the structure beneath the bridge. The joined height reader correctly declines to combine two distinct levels. The roof median is 11.58 m and the higher returns include the road more than 53 m above the base. Neither value represents the ridge. The present custom model uses the lower returns independently.

- The archival point arrays are b29 from USGS_LPC_CA_SanFrancisco_B23_05550310.npz and USGS_LPC_CA_SanFrancisco_B23_05600310.npz. The four source corners in EPSG 7131 were fitted to joined plan metres by affine transformation. Maximum corner residual was 0.30 mm. The following measurements use the local axes parallel and perpendicular to the first long map edge, with zero height at the joined base elevation of 2.945 m.
- The lower section spans 31 m horizontally and 7–14 m vertically. The two fitted pitches are 21.47 and 21.60 degrees with median vertical residuals under 0.021 m. Their intersection is 12.917 m above the mapped base. At the walls they reach roughly 8.4 m. Only the lower points were used. The bridge deck is a separate structure. The minimum deck elevation measured in the last complete joined tiles over this ring is 54.924 m, over 39 m higher than the model ridge.
- The end profiles and side profiles show points within 26 cm of each fitted wall. Grid spacing is 1 m. Orange marks offsets from 9 to 26 cm and dark points are closer. Both ends have a central void reaching about 6.5 m in the wall plane, flanking recessed groups and upper semicircular features. The less obscured long wall shows intervals near 8.2 m. Gaps in coverage prevent measuring every bay. Opening depth, sash divisions, colours, doors and underside details are estimates.
- The earlier Treasure Island project records a November 2022 Google Maps contributor photograph in tools/config/ybi-context.json. Its author observed stone, arched doors and a lunette. The original photograph was unavailable in the local archive. Only that written observation corroborates the point section. Its guessed 30 degree pitch and 6 m eave are superseded here by the lower profile. No imagery is embedded.

### Why the model stays on the map

Wall fits using the 1.5–7.8 m band give end planes near u = 1.18 and 50.34 m. Side planes are near v = −5.79 and 17.17 m. Their midline at v = 5.69 m agrees with the ridge at v = 5.68 m. The observed 49.16 by 22.96 m envelope matches the map's 48.74 by 23.09 m within about 1%. Both walls and ridge are displaced together by about 1.4 m along the long axis and −5.86 m across it relative to the map. Treating that displacement as a ridge offset alone would create an asymmetric roof contradicted by the scan. The structure is fitted as one to the exact joined outline, with a centred ridge. The map remains the position reference. The model does not claim an independent correction of the map.

## Reproduction and checks

Run the adjacent make.mjs with Node from the harness checkout and collect its stdout as building.json. It uses the existing harness building reader, assembly and fit checks. The footprint matches at all four corners. The single outward-facing closed solid has 6,700 near triangles and a 12-triangle far footprint prism. The latter fills the roof silhouette at distance. No mapped ground way crosses the building.

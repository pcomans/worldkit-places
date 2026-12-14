# Building 3, Palace of Fine and Decorative Arts

Revision 1, December 13, 2026. Treasure Island, map way w34313540, November 17, 2026 snapshot.

From the ENE apron a continuous pale wall extends nearly the whole width of the building. Its dark central opening sits in a modest blue surround, with a shallow projecting head and pale signboard above. A kerb-colored lower band returns toward each end. The broad arched crown rises beyond that lower wall, with faint divisions in the upper face and four raised and channelled corner pylons. The long sides have recessed glazing separated by strong piers below thick opaque heads. The southeast extension has a low industrial elevation with square openings and a pair of service bays.

## Evidence

* The November 2025 Avenue N street photographs establish the ENE wall, opening size relative to the facade, colors, crown, and stepped pylons. Different zooms of this view provide one angle. The tenant's lettering is omitted.
* The roof in the 2026 area mosaic has a dark main surface, lighter margins, projecting low wings, and corner heads. The area metadata does not date each individual pixel. No imagery is used as texture.
* HABS CA-2785-B-3 and B-4 from 2003 support the historical side rhythm, high openings, west crown and southeast service wing. The return openings, number of panes, rib spacing, recess depths and western details are inferred. Their present condition is unverified. No specific current tenant equipment is represented.
* The joined map supplies the full 29-edge base ring, the 20 m crown height and the empty member list. The lowest survey ground along the outline is 2.247 m. The surrounding deck at 9.55 m above base, spring line at 15.6 m, four stepped shoulders and aperture proportions are artistic estimates using the mapped height as scale. Nearby annexes w1222514685 and w1222514686 retain their independent map footprints. Neither is drawn here.

## Implementation and checks

A single watertight solid contains the ground perimeter, the recessed facades, and the upper roof. The door faces are closed. The near collision uses the exterior triangles. The far representation is the harness footprint prism, so the curved crown, height steps and openings appear at the near level only. For independent regeneration, run the sibling make.mjs in the harness checkout with its installed dependencies and direct stdout to a new file. It includes the dated input ring and measured base. No study folder, archived image, or previous building file is required.

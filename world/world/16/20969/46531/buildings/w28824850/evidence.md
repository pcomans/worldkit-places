# Coit Tower authoring record

Keep these files together in the private authoring workspace. Only
building.json supplies geometry to the build. The prose in description.md
predates the model. No image data is included.

From the demo workspace run the following with the same WorldKit checkout,
pinned place, Node and osmium. The study reports lidar distributions.
The author reads the map and terrain, using dimensions from the study and
description. Change the last argument to write to regenerate.

    node authors/w28824850/study.mjs
    node authors/w28824850/author.mjs worldkit place/data/telegraph-hill.osm.pbf check

On 2026-12-23 the serialized file matched a second generation byte for
byte. SHA-256 was
607d66af212d2a44af576946b20f43b50ca6e2555c6ba3d7e27668a50cb612a6.
The WorldKit reader, fit and buildingFileSolids passed against the six
named map parts and reversed outline. There were 159 volumes and 25,700
near and 12,266 distant triangles, with no omitted volumes, 223 pairs
of faces touching and 342 plan and height contacts or intersections.
The solids meet or penetrate at deck seats, recessed glazing, parapets,
relief and structural junctions. The check refuses coplanar flicker but
does not establish that all intersections are invisible. Radial sections
of both returned meshes through 16 directions showed the eight bays open
at 140.1 m and a continuous rim at 142.5 m. At 131.5 m all eight gallery
openings saw the core at 2.82 m radius between the piers.

The foundation extends to 90.74 m, the lowest sampled 1 m terrain grid
corner under the outline edges. Local burial is expected. The threshold
is 91.64 m. Check after grading for exposed gaps and approach step height.
No built-world visual verdict or walkability claim is made here.

The portal depicts the September view with the shutter raised. The eagle
is simplified, with the paired reliefs, plaque and flagstaff modelled in
geometry. Plaque lettering, fabric, moving doors, interiors, side-facing
gallery arches behind the piers and stairs beyond the building remain
unmodelled. The east windows use the May view. The rear and west openings
are unknown and those walls remain plain. Near arches become squared
openings at distance, where decoration, small openings and balustrades
also disappear. The laser and map discrepancy and all capture dates
are recorded in description.md.

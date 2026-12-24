# w542375290 · 2026-11-17 snapshot · 2026-12-13 · GPT-6

One transportation outline, 226 edges, 24 mapped parts in the joined world. The pilot outline alone misses those parts. The map puts the primary dome east of the centre of the Grand Hall and two lower skylights near the outer wings. No existing box or window family represents the through-streets, stacked bus island and flared skylight together. Use closed solids grouped into architectural assemblies.

- Seen in the March 2018 TJPA update p. 2 and July 2018 aerial in the park article p. 8. Long continuous overhanging roof, inset volumes underneath, rounded ends. The west wing ends at First. The central hall stands between First and Fremont. The street transit plaza is east of Fremont. The roof has a perimeter walk with inset planting areas. No vegetation in this pass.
- Seen on TJPA's building section slide 4. The hall is a tall void with an expanding ribbed light collector above the opening and inclined perimeter supports. The mezzanine does not bridge the void. Deck and roof overhang the street. The 2018 update p. 9 shows pale ceiling panels, dark boarding openings and a regular pier rhythm.
- e0–e21 east and e22–e110 south. Page 13 shows pale cylindrical supports, raking braces and a curved perforated screen at the bus plaza. Page 11 shows the recessed Natoma edge. e111–e135 west and e136–e225 north. Aerial evidence for outline, mapped ramp at west, Mission approach on north. Individual storefront details and western end elevation not shown. Infer repeated bays where needed.
- Check 1. Clear Shaw Alley, First and Fremont. Check 2. Preserve two mapped ramp throats. Check 3. Keep the passenger island inside the bus loop. Check 4. Leave a continuous central hall sightline through both upper slabs.
- Sufficient for a first architectural pass. Exact step runs, lower level depths, tenant partitions, core dimensions and planting bed outlines not shown. Treat as provisional. The pilot survey flags a stepped overhang with roof heights 22.876 and 27.186 m above its ground reference. Ramp w377918797 starts at elevation 17.64 m. Use this local deck constraint, not a uniform 30 m extrusion.

## Visual checks

- Google Maps Street View, 119 Fremont Street, September 2026. Panorama wNaHW0lDNz6vSULJPPTH6w at 37.7901336, −122.3962595 facing 135 degrees. A pale, finely perforated continuous veil extends down to a curved lip. Exposed diagonal columns and parallel ceiling ribs frame the open street. The current material suggests the perforations without recreating the exact Penrose arrangement.
- Google Maps aerial view at 37.789104, −122.396886, accessed 13 December 2026. Reference for the streets and roof orientation only. A Mission view landed in an unrelated interior and a First Street capture was blank. Neither informed the model.
- Bing Images, Salesforce Transit Center San Francisco Grand Hall interior, viewed 13 December 2026. The images show the ellipse, broad radial supports and floor discs. Use the TJPA section for proportions. Source image pixels are excluded from this model and texture generation.
- The upper gallery, store display depths, escalator positions and furniture are inferred or provisional. The bridge landings beyond the perimeter, active transport, moving equipment, tenant access and vegetation are outside this pass. The two basement shells are inaccessible by design.
- Additional Bing Images checks on the same date for the bus deck, plaza skylights and facade detail. Freestanding dark boarding displays with green headers face the island. Light roof rims follow the undulating outer screen. Upper and lower bands turn the ends together. The geometry uses shaped bands and joints. The second study uses a finer FAL lattice, fluted soffits and staggered roof pavers. The new Fremont supports are placed in gaps between the mapped corridors. Ceiling fixtures are modelled housings with pale diffusers, without additional light sources. Individual holes are approximated in the FAL material.

## Play and fit checks

- Use the matching harness branch for the swatches and road clearance test. The street entrance is at 37.789626, −122.396632. Head southeast through the columns, turn southwest before the light column, then use the three switchback flights. The middle flight goes northeast to the passenger island. The final flight goes northeast to the roof.
- The two exterior busway decks w377918797 and w616216465 arrive at 17.63 m and 17.62 m. The island roadway is at 17.64 m. Leave a wide opening in the upper screen with the bottom of its fascia at 23.18 m. Keep both ramp corridors clear in both meshes. The automatic street-level passage check excludes elevated busways.
- The mapped park connector w1375817014 above the busway has no trusted deck elevation in this build. The walkable circuit stays on the roof. The external ramps have separate drive-check step warnings away from the portal. No road data was changed.
- The metal, concrete, stone and terrazzo swatches use FAL. The first assembly rendered glass as opaque. Retail displays suggest depth, with static doors and no tenant access. The frontage carries raised letters and all 36 boarding poles display their mapped numbers. The information screens still lack timetable text.

## Repeat the walk

From the harness root, set BUILDING to the absolute path of this directory and TILESET to the local tileset.json. The exact start accounts for the distance between the car and player. The first two targets steer around the parked car. The script moves the existing player by normal walking input and checks elevation and horizontal progress. It does not exercise doors, vehicles or basement access.

```sh
source paths.local.sh
node tools/machine-lock.mjs run --name=terminal-walk -- "$WH_GODOT" --headless --fixed-fps 60 --path game --script "$BUILDING/walk.gd" -- --world=real --world-file="$TILESET" --at-lat=37.789652953106 --at-lon=-122.39659261258083 --exact-start
```

## Lettering pass, 14 December 2026

The generator shapes the name and all 36 mapped bay numbers together using Godot 4.7.2's Open Sans SemiBold at 48 px with 2 px tracking. The face, spacing and thickness approximate station signage. They are not a survey of the original typeface. At the entrance the raised name is 700 mm high with a 72 mm extrusion. Each 300 mm bay number is inlaid on its green face with a shared white swatch. The two rows face in opposite directions toward the island. No fonts, strings or new node types are shipped in the tiles.

For the same triangle budget, the long screen and cornice runs allow chord deviations up to 24 cm, and roof edge trim up to 35 cm. The upper screen retains the anchors at the expansion joints. The mapped slab outlines and opening constraints stay fixed. Review both sides of the boarding island and check the letter counters and shadows from the entrance plaza.

To regenerate, source the matching harness's paths.local.sh, then run the command at the top of make.mjs. The included building.json is sufficient to build and play.


## Glazing and lighting, 14 December 2026

The hall upper windows, atrium guards, perimeter parapet glazing, roof
lanterns and central dome use clear glass. Eight new panes enclose the
display cabinets between the sills and fascia. Keep the dark lining behind
the tenant shells and information displays. The western and eastern roof
lanterns retain the existing roof slab below them. The central dome opens
onto the full-height void.

The 226 local lights are a proposed design. Their energy, colour, positions
and spacing are inferred. The hall grid follows the sixteen modelled strip
diffusers. The perimeter fixtures illuminate the retail arcade, galleries,
east plaza and island. Omnidirectional accents pick up the centrepiece and
the raised name. Additional fixtures wash the two street crossings, ceiling and bay numbers. The building remains static, with no tenant access.

## East end on its columns, 23 December 2026

The model had nothing between the street and the bus deck east of Fremont:
the rounded end hung in the air, and the lift at x = 410 began at 10.8 m.

- Google Maps, a visitor's street-level photo on Beale Street, April 2023,
  at 37.7908781, −122.3953567, viewed 23 December 2026. White raking columns
  fan out from shared feet under the rounded end. More columns stand along
  the sides. An orange lift core stands on the ground, and a dark glazed
  floor hangs behind the veil.
- Google Maps, street level at 178 Beale Street, viewed the same day. The
  orange wall and the raking columns from the side.
- Mapped: the outline of the floor (w773887797, level 1), of its walls
  (w1213210736) and of the core (w616385887), and which way the core's doors
  face.
- Inferred: the floor's west edge, set where the ceiling over Fremont ends,
  its height and mullions, the number, spacing and thickness of the columns
  and fans, the doors' size and the core's shade of orange. The columns stand
  in what the map leaves free between lanes, platforms, footways and rooms.

The lift now begins at the bus deck, 17.64 m. The plaza lamps hang under the
new floor. The added parts pass the 31,000 triangle budget, so the building
asks for the unlimited one.

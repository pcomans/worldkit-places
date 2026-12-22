# Salesforce Transit Center · World Harness reference study

San Francisco, California. This is a source guide for a six-level landmark with four playable levels. Measurements below support a first blockout. Exact floor elevations, facade offsets and the basement structure remain open.

## Agreed scope

- Reach the four above-ground levels on foot via fixed escalators or in flight. Keep lift doors static. Leave B1 and B2 as inaccessible concrete shells. Future rail fit-out is reference only.
- Model public circulation and walkable stairs. Give storefronts visible depth behind glass and keep tenant and service rooms closed.
- Target modern AAA open-world detail with realistic lighting and materials optimized for gameplay. Defer rooftop planting.
- Focus on the center. Preserve the surrounding world unless an actual conflict prevents the building or a necessary connection from working.

## WorldKit integration assessment

Use the downtown area of the joined `world` place, derived from `sf-transit-center`, and catalog unit `b-w542375290`. Its world summary retains a 30 m map height and flags multiple roof levels and an overhang. Do not scale the whole section to that single height.

The place's initial NOTES.md reports blocked streets and missing busways. Later passage and bus-road study renders show a street opening and an elevated approach. Current main supports busways. Those studies do not establish exact alignment in a combined build.

Fit the hero asset to the existing First and Fremont road surfaces and western bus approach. Check the entry and exit lanes separately for position, width, grade, clearance and continuous collision. Check entrance thresholds against existing sidewalks. If a mismatch persists after registering the center, adjust only the conflicting segment up to the nearest sound connection. No external rebuild has been justified yet.

## Register the drawings

Use [TJPA Exhibit B-3, page 19](https://www.tjpa.org/files/2018/01/1_Salesforce_Transit_Center_LEED_Energy_Star_Consultant_RFP.pdf#page=19) for stacked overhead plans. Compare with the [exploded leasing diagram, page 4](https://www.tjpa.org/media/34612/download#page=4). Align First, Fremont and Beale street crossings and check both ends against the site footprint. Preserve the open streets under the building. The [511 station map](https://511.org/media/439/show) is particularly useful for which routes connect, but its spacing is schematic.

The supplied March 2018 construction update, p. 2, divides west, central and east into grid lines 1–10, 10–20 and 20–35. Use these as reference zones. Equal bay spacing is unverified. Pages 6–8 show roof grading, 9–10 the deck ceiling and bus scale, and 11–14 street soffits, columns and the plaza.

## Vertical checks

[TJPA Grand Hall section, slide 4](https://www.tjpa.org/files/2016/09/TG27-1_Pre-Bid_Presentation.pdf#page=4) gives these approximate local dimensions. Use the hall floor as zero for this cross-section only.

| Feature | Drawing | Metric |
|---|---:|---:|
| Bus structure underside | 35 ft | +10.67 m |
| Bus deck surface | 40 ft | +12.19 m |
| Park at hall | 70 ft | +21.34 m |
| Light Column upper span | 55 ft | 16.76 m |
| Full vertical arrow through Light Column | 120 ft | 36.58 m |

The last arrow spans above and below street level. It does not establish basement depths. Check the [Light Column sections, slide 27](https://www.tjpa.org/files/2012/10/Item8_PCPA-Amendment-5-with-presentation.pdf#page=27) before shaping the ribs. Keep the opening continuous through the deck and preserve the ground-floor sightline to the skylight.

## What players encounter

| Level | Layout and modeling priorities |
|---|---|
| Roof | Approximately 427 m long, 5.4 acres. Follow the perimeter loop, western amphitheater, central plaza, play area, fountain trough, skylights and bridge landings. Retain raised soil profiles, curbs and guards without planting. |
| 3 | Sawtooth boarding edges on a central pedestrian island. Clockwise bus loop with a western ramp connection. Match bay signs, waiting enclosures, pavement markings and overhead panel rhythm. |
| 2 | Partial retail and office floor. Trace the separate volumes around open areas. Preserve the Grand Hall void and views through glass. |
| 1 | Approach from Mission via Mission Square. Grand Hall between First and Fremont, street bus plaza between Fremont and Beale, storefronts along Minna and Natoma. Distinguish the western service frontage. |
| B1 | Existing train box. Future passenger concourse with waiting, ticketing and retail. |
| B2 | Existing train box. Future three island platforms and six tracks. |

See [TJPA level descriptions](https://www.tjpa.org/salesforce-transit-center), [The Portal](https://www.tjpa.org/portaldtx/about-portal) and the supplied 011223-salesforce.pdf p. 2. The latter illustrates a completed rail concept. The basement lid and uncut ground separate the shell from play.

The [park access drawing](https://www.tjpa.org/media/39391/download#page=1) identifies elevator groups at the amphitheater, Shaw Alley, First Street, Grand Hall and Bus Plaza/Beale. Check intermediate stops individually against 511. [TJPA's FAQ](https://www.tjpa.org/salesforce-transit-center/faq) confirms five groups and one street-to-park escalator route. Use the supplied Roof Park 3D Diagram article pp. 5–8 for construction sequence and aerial proportions. Its 5.2-acre figure differs from TJPA's 5.4. Use the drawn perimeter for geometry.

## Suggested first playable test

Build one continuous route from Mission Square through the hall to the bus island and roof, then back on foot. Confirm that both unfinished levels stay sealed. Check curb transitions, door clearance, headroom, open edges, landing alignment and camera clipping at human height. Verify that streets remain traversable beneath the deck.

For close views, prioritize the [Penrose-pattern metal screen](https://www.tjpa.org/transbay-program/building-center), [exposed steel nodes](https://www.castconnex.com/projects/salesforce-transit-center), glass, terrazzo, soffit seams and readable wayfinding. Model the curved silhouette, supports and panel joints. Test a perforation mask at walking distance and from across the street for shimmer. Use separate simple collision surfaces.

Before final detailing, verify the Level 2 and basement elevations, exact core footprints, local street grades and current storefronts against dimensioned drawings or measured photographs. This study makes no asset format or runtime changes.

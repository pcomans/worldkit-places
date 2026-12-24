# Telegraph Hill and North Beach

Start at Washington Square and follow Filbert Street toward Coit Tower.
The shared tree in [world/world](../world/world) holds the authored records
by OpenStreetMap ID. This recipe selects the neighborhood from that tree.
The downtown selection overlaps it, so its existing records are also
visible to a build of the neighborhood.

- The December 22, 2026 map and 2023 lidar are pinned by the source and
  download records. See [attribution](ATTRIBUTION.md).
- The 1,244 [description records](descriptions) include the dated evidence
  decisions. Of these, 877 have a look, eight use the version 3
  canted-bays family, and three have individual models. The remaining
  356 have no authored façade. No reference photographs are included.
- Coit Tower is w28824850, Saints Peter and Paul Church is w29902626,
  and Julius’ Castle is w262079667.
- Rebuilding this selection requires the canted-bays generator and
  road_surveys support in the harness. Use the matching pinned street assets.

The shared tree keeps measurements under selections/telegraph-hill in
the original coordinate frame. A larger selection must derive its own
measurements against its acquisition. Do not copy roof heights, deck
stations or tree coordinates across selection frames.

Adding a selection does not expand the outline or change the acquisition
of the existing Bay Area recipe. To include both in a release, extend
the land area, carry the road surveys into the expanded recipe, acquire
the combined data and review the graded build, including the downtown seam.

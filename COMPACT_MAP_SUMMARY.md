# Compact Map region summary
Base production SHA: 0789198b417b045a812596a4bbf3fc76f6d77cd1

On the Map overview, replace the five full-width expandable progress rows
with a static 3-column, 2-row grid of five square tiles (North, West, East,
South, Island-wide), each showing collected/total counts. The Checklist tab
retains the complete expandable detail and marking controls unchanged.

Tiles are intentionally noninteractive so Map does not duplicate Checklist
navigation. The image map's existing interactive North/West/East/South regions
remain available. Responsive CSS supports 320–402px mobile viewports; test
that tiles fit the viewport without horizontal overflow.

Counts are still derived live from the same 69 award records, with totals
49+52+11+12+6=130. No changes to farm storage, planner routes, walnuts,
coordinates, purchases, history/Undo, or v2 backup semantics.

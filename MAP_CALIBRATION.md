# Golden Walnut Tracker — Run 3: Island North & Volcano map calibration

## Sources and geometry

- Official location instructions: https://stardewvalleywiki.com/Golden_Walnut (Island North section).
- Official Island North map image: https://stardewvalleywiki.com/File:Ginger_Island_North.png — 840 × 1080 pixels.
- Island North native tile grid: `Island_N`, 70 × 90 tiles: https://stardew.gs/maps/browse/.
- Game-tile coordinate reference: https://stardew.app/island/walnuts. The slingshot tree (58,11) is documented at https://vestigo.gg/en/stardew-valley/island.
- Wiki Golden Walnut screenshot category: https://stardewvalleywiki.com/Category:Golden_Walnut_Location_images

The map image is 12 pixels per tile along both axes. The app positions markers at tile centers:
`xPercent = 100 * (tileX + 0.5) / 70`, `yPercent = 100 * (tileY + 0.5) / 90`.
Percentages are rounded to three decimals for persistence. Game-tile coordinates were cross-referenced with the *descriptions* on the official Wiki; **the coordinates are independently published community data, not a coordinate table from the Wiki**.

## Reviewed Island North map points

| Source ID | Walnut source | Tile x,y | Walnuts |
| --- | --- | --- | ---: |
| 34 | Entrance stone circle | 26,81 | 1 |
| 35 | Entrance hidden western bush | 9,84 | 1 |
| 36 | Northeast flower circle | 42,77 | 1 |
| 37 | Eastern stone circle | 57,79 | 1 |
| 38 | Field Office sand patch | 62,54 | 1 |
| 39 | Dig Site upper stone circle | 19,39 | 1 |
| 40 | Dig Site west bridge bush | 4,42 | 1 |
| 41 | Dig Site east hidden path, bush one | 45,38 | 1 |
| 67 | Dig Site east hidden path, bush two | 47,40 | 1 |
| 48 | Volcano entrance southeast bush | 56,27 | 1 |
| 49 | Volcano entrance sand arc | 54,21 | 1 |
| 50 | Slingshot volcano tree | 58,11 | 1 |
| 51 | Journal Scrap #10 dig spot | 27,28 | 1 |
| 52 | Far northwest stone circle | 19,13 | 1 |
| 53 | Far northwest hidden bush | 20,26 | 1 |
| 54 | Lava river secret exit, first bush | 13,33 | 1 |

Total: **16** mapped single-walnut sources. Neighboring markers are grouped for mobile touch targets.

## Locations not shown as North outdoor pins

- Source 68, second lava-river bush: **coordinate conflict**. One reference gives `(5,39)` and another gives `(5,30)`; retain the Wiki directions and do not select either pin before adjudication.
- Sources 60 and 69, the two Forge bushes: coordinates `(28,36)` and `(9,34)` belong to the separate **Caldera** 48 × 48 tile map. They are stored as `verifiedTile` records, not projected onto Island North.
- Sources 42–47, the Field Office rewards: they are **earned inside the Field Office**, not collectible on single outdoor tiles. The outdoor map remains unpinned for these rewards; use the Field Office guide and checkboxes.
- Sources 55–59, dungeon drops/chests: activity-based and randomized, so they are not single outdoor map pins.

## Integrity checks

- Every `verifiedPin` requires `status: reviewed`, matching map identity, finite percentages between 0 and 100, and incomplete-or-visible filter.
- `tests/smoke.mjs` checks source counts, 130-walnut ledger, 16 North pins, tile-grid transforms, coordinate provenance, separate Forge coordinates, and withheld disputed position.
- Previous Island East coordinate status remains unchanged.
- No source artwork is copied into this repository; regional maps are loaded from the Wiki.

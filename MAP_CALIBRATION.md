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

## Run 4: West, South, Southeast, and Pirate Cove

Location instructions: https://stardewvalleywiki.com/Golden_Walnut.

Published tile references: https://stardew.app/island/walnuts, https://www.nyxoo.com/en/stardew/golden-walnuts/ and https://gamesomg.com/stardew-valley-map/.

### Image-to-tile transforms

| Display map | Native grid | Wiki image | Exact image dimensions | Tile center calculation |
| --- | --- | --- | --- | --- |
| West | Island_W 110×110 | [Ginger Island West](https://stardewvalleywiki.com/File:Ginger_Island_West.png) | 1080×1080 | ((x+0.5)/110, (y+0.5)/110) |
| South | Island_S 43×60 | [Ginger Island South](https://stardewvalleywiki.com/File:Ginger_Island_South.png) | 688×960 | ((x+0.5)/43, (y+0.5)/60) |
| Southeast | Island_SE 43×60 | [IslandSouthEastDistances](https://stardewvalleywiki.com/File:IslandSouthEastDistances.png) | 688×960 | ((x+0.5)/43, (y+0.5)/60) |
| Pirate Cove | IslandSouthEastCave 40×41 | [Pirate Cove](https://stardewvalleywiki.com/File:Pirate_Cove.png) | 640×656 | ((x+0.5)/40, (y+0.5)/41) |

The Southeast image is a Wiki **fishing-distance overlay**, not a clean gameplay screenshot, and is labeled as such in the app. No game artwork was copied into the repository.

### West exterior pins

| Source ID | Tile | Source | Source ID | Tile | Source |
| --- | --- | --- | --- | --- | --- |
| 12 | 104,74 | Journal Scrap #6 | 16 | 62,76 | Blue starfish triangle |
| 17 | 43,74 | Starfish diamond | 18 | 30,75 | Tide pool X |
| 19 | 21,81 | Tide pool indents | 20 | 38,56 | Coconut tree by pond |
| 22 | 18,42 | Journal Scrap #4 | 23 | 25,30 | Lower Qi cliff |
| 24 | 15,3 | Northern Qi bush | 26 | 31,24 | Tiger Grove tree |
| 27 | 39,24 | Tiger Grove grass | 28 | 54,18 | Bridge trail |
| 30 | 64,30 | East of Tiger Grove | 31 | 88,14 | Farm Express pebble pattern |
| 32 | 104,3 | Farm Express hidden path | 33 | 75,29 | Farmhouse overlook |

Sixteen West fixed-location sources were mapped. The Gourmand Frog rewards (9–11), Pirate's Wife quest (21), Whack-a-Mole (15), and the Crystal Cave puzzle (29) remain in the written guide instead of acquiring speculative exterior pins. The shipwreck bush (14) has a separately identified interior coordinate (2,4) and is not projected onto the West outdoor map. Farm and mussel activity counters remain separate.

### South map spaces

- Source 61, Island South cliff bush: tile (31,5) on **South** 43×60.
- Source 63, yellow starfish diamond: tile (25,17) on **Southeast** 43×60.
- Source 66, Pirate Cove barrel dig: tile (36,26) on **PirateCove** 40×41.
- Source 62, starfish-pool fishing: activity counter (not a fixed pickup tile).
- Source 64, rainy-day Mermaid: multi-tile puzzle location, no defensible single-coordinate pin.
- Source 65, darts: activity counter (not a fixed pickup tile).

These are *community-published game-tile references cross-checked to the official Wiki descriptions*. The Wiki establishes the rewards and map artwork, not an official list of coordinates. The app projects only matching map identities and uses separate tabs for South, Southeast, and Pirate Cove.


## Run 7 — East and Caldera source-backed map pins

- Island East source 3, Jungle path bush: tile **(17,37)** on the 43 × 60 `IslandEast` map (688 × 960 pixels, 16 pixels per tile).
- Island East source 6, hidden shrine bush: tile **(23,34)** on the same 43 × 60 map. Sources: [stardew.app](https://stardew.app/island/walnuts), [Gamenavi coordinates](https://gamenavi.net/stardew-valley/tools/golden-walnuts/), and the [Wiki map image](https://stardewvalleywiki.com/File:Ginger_Island_East.png).
- Source 60, first Forge bush: tile **(28,36)** on the separate 48 × 48 Caldera map.
- Source 69, second Forge bush: tile **(9,34)** on Caldera. These use the [Wiki's 768 × 768 Caldera fishing-distance image](https://stardewvalleywiki.com/File:CalderaDistances.png), accurately described as a distance overlay, not a clean game screenshot. Positions are corroborated by [stardew.app](https://stardew.app/island/walnuts) and [Gamenavi](https://gamenavi.net/stardew-valley/tools/golden-walnuts/).

Total **39** map pins now have tile-coordinate references. Island East interior/tree and puzzle rewards remain in their written guides; no guessed indoor tile is drawn on the East exterior. The two Forge pins are displayed on a dedicated *Volcano Forge* map tab, never projected onto the outdoor North image.

The second lava-river bush (source 68) remains **unresolved**: independent published references disagree on (5,30) versus (5,39). Source-matched written guidance remains available until the tile is adjudicated.

## Run 7 mobile-browser QA

A separate GitHub Actions workflow, `Mobile Browser QA`, uses Playwright Chromium mobile emulation at **320**, **390**, and **402** CSS-pixel widths. It checks horizontal overflow, map pin/detail navigation, zoom buttons, simulated touch pinch, south/forge submaps, and image-failure fallback, and uploads screenshots as a workflow artifact. It runs on Ubuntu 24.04 to support the Playwright browser environment. Chromium emulation is **not a physical iPhone Safari test**; image availability may also vary by Wiki network and browser hotlink policies.


## Run 8 — Remaining fixed-source audit and evidence classifications

The official [Golden Walnut guide](https://stardewvalleywiki.com/Golden_Walnut) describes source mechanisms and locations but does not enumerate game-tile coordinates. The independent [stardew.app coordinate list](https://stardew.app/island/walnuts) and [HundoDex](https://stardewvalley.hundodex.com/ginger-island/walnuts) distinguish position information from puzzle rewards.

- **39 map pins** remain calibrated and displayed. No speculative exterior or interior marker was added in this run.
- **18 fixed-source records intentionally lack map pins:** Island East (banana shrine, Leo's hut tree, Gem Birds shrine); Island West (three Gourmand Frog challenges, shipwreck interior, whack-a-mole, Pirate's Wife, Crystal Cave); Island North (six Field Office rewards and one disputed lava-river bush); Island South (Mermaid puzzle).
- **Shipwreck:** A separately published interior coordinate (2,4) is recorded. The Wiki's [Shipwreckindoor.PNG](https://stardewvalleywiki.com/File:Shipwreckindoor.PNG) is a 262×309 cropped screenshot, not a tile-aligned map. Showing (2,4) as a pin on the outside West map or directly on that screenshot would mislead.
- **Leo's hut:** The original `Island_Hut` game map is 16×16 tiles ([map catalogue](https://stardew.gs/maps/browse/)). The Walnut Wiki depicts the interior but provides no reviewed tree tile on a matching complete interior map. Keep written instructions.
- **Field Office:** Large Animal (6), Snake (3), Frog (1), Bat (1), and the Purple Flower and Purple Starfish surveys (1 each) are collection or quiz rewards rather than separate outdoor bush pickups. Keep them grouped in the Field Office guide.
- **Gem Birds, Mermaid, Crystal Cave, Gourmand Frog, Whack-a-Mole, Pirate's Wife:** multi-step or single-occasion reward challenges. One point representing the *reward pickup* would be misleading. Existing directions and source image links remain accessible.
- **Lava-river bush #2:** Genuine published data conflict remains. [stardew.app](https://stardew.app/island/walnuts) says **(5,39)**, while [Vestigo](https://vestigo.gg/en/stardew-valley/island) and [HundoDex](https://stardewvalley.hundodex.com/ginger-island/walnuts) say **(5,30)**. The [official Wiki](https://stardewvalleywiki.com/Golden_Walnut) confirms *two bushes in the river clearing* without publishing either coordinate. Neither tile is yet substantiated as the canonical in-game point, so no pin is displayed.

### Completion and accessibility

Every unmapped fixed-source record now carries a reason shown in its details and regional list. Individual activity counters are separate from atomic reward checkboxes. Multi-walnut fixed rewards such as the Banana Shrine (3) and Field Office large animal (6) are tested for correct completion and reversal without changing the 130-walnut ledger.

Modal dialogs now receive focus, support Escape to close, and restore focus to the element from which they were opened. Walnut checkboxes and activity counter buttons have descriptive accessible names. Mobile browser regression checks cover key activation, Escape, one reward's persistence after reload, and completion reversal.

This is still **Chromium mobile emulation**. Native iOS Safari and VoiceOver behavior need physical-device acceptance testing.

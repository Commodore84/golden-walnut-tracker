# Contextual planner audit — 2026-12-15

Baseline SHA: `e88b31f911ad5045deea45e0e7fc02269f8563e1`. Eight Wiki-grounded, expandable **While You're Here**
reminders use existing per-farm `preps[sourceId]` boolean state. The reminder
list only knows access unlocks, **not** actual user location, in-game weather,
day, time, or inventory. It does not award walnuts, adjust readiness, or reorder
the five planner sequences. All 69 sources/130 walnuts, 39 reviewed map pins,
11 upgrades and v2 backup/Undo remain unchanged.

- Fishing (island-wide), mussel nodes (West): opportunistic, up to five each.
  https://stardewvalleywiki.com/Golden_Walnut
- Gem Birds: rainy island day, bird in a random island region; record which
  regional gem belongs to which pedestal.
  https://stardewvalleywiki.com/Ginger_Island
- Volcano: bring watering can for lava crossings, appropriate food and tools;
  dungeon rocks, enemies and crates are separate walnut activities.
  https://stardewvalleywiki.com/Volcano_Dungeon
- Fossils: field office after Professor Snail rescue; collect through Bone
  Nodes, fishing, panning and artifact spots while progressing island unlocks.
  https://stardewvalleywiki.com/Island_Field_Office
- The Pirate's Wife: talk to Birdie on the far-west beach; do exchanges
  during mainland trips. https://stardewvalleywiki.com/Birdie
- Mermaid: prepare Flute Blocks before a rainy Southeast visit after resort.
  https://stardewvalleywiki.com/Flute_Block
- Pirate Cove: after resort, non-rainy even-numbered day after 8 PM,
  up to three walnut rewards from darts.
  https://stardewvalleywiki.com/Ginger_Island

Reminders have no GPS awareness, weather forecast or game-time automation.
Uses native details disclosure, not nested scroll. Existing v2 backup preps
and cross-farm isolation apply without migration.

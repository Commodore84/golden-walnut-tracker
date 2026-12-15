# Planner preparation evidence audit — 2026-12-15

Starting production SHA: `ed3967c52e3e6b11815929947418497fccdec312`.

Source ledger: 69 unique walnut records, 130 total walnuts, 39 calibrated
map pins, and all 11 parrot upgrades / 116 walnuts remain unchanged.
Each ledger record already references a Wiki source and has either recorded
mechanical prerequisites or a descriptive activity / puzzle action. The
audit distinguishes access unlocks from player inventory and preparation:
location access alone must **not** imply a Banana is held or Frog crops
are mature.

## Verified preparation cases
- Banana shrine (source 4; 3 walnuts): a Banana is required. Banana Sapling:
  crack Golden Coconuts (chance after first guaranteed walnut),
  Island Trader for 5 Dragon Teeth (Trader itself requires farmhouse repair),
  or complete Field Office Large Animal fossils. Banana fruit tree requires
  28 days to mature. Sources: https://stardewvalleywiki.com/Banana_Sapling
  and https://stardewvalleywiki.com/Golden_Walnut .
- Island farm harvests (source 8; up to 5): West farm can be planted
  when West opens, before farmhouse repair. Eligible crops are non-regrowing
  and do not require scythe harvest. Farm preparation never grants walnuts.
  Source: https://stardewvalleywiki.com/Golden_Walnut
- Gourmand Frog (sources 9,10,11; 5 each): farmhouse unlock required,
  plant Melon 12 days, Wheat 4 days, Garlic 4 days. Each crop must be
  mature and **unharvested**. They can grow in parallel but must be shown
  in Melon → Wheat → Garlic order. Sources:
  https://stardewvalleywiki.com/Ginger_Island
  https://stardewvalleywiki.com/Melon
  https://stardewvalleywiki.com/Wheat
  https://stardewvalleywiki.com/Garlic .
- Existing prep descriptions retained for fishing (2), rainy Gem Birds (7),
  mussels (13), Birdie's multi-step quest (21), fossils (42–45),
  rainy Mermaid (64), and even-day/night pirates (65). These remain
  contextual reminders, not item flags with invented readiness certainty.
  Sources: https://stardewvalleywiki.com/Golden_Walnut ,
  https://stardewvalleywiki.com/Island_Field_Office ,
  https://stardewvalleywiki.com/Ginger_Island .

## Implementation and compatibility
- New per-farm `prepMilestones` records *self-reported* stages. They are
  independent of progress, spending, purchases, history/Undo and route IDs.
- A Banana Shrine reward is not guided-route ready until the player confirms
  they have a Banana. Frog rewards require player-confirmed mature crops,
  their original farmhouse access, and completion in correct order.
- Existing location access rules, manually recorded collection data, five
  published/custom route orders, all 69 award records, and version-2 JSON
  exports are retained. Legacy v2 backups without prep milestones import
  with `not-started` states instead of silently granting readiness.
- Route prep milestones are user observations; no invented game clock,
  season, inventory contents, weather predictions, or automation.
- Manual iCloud Files backup remains; no Supabase and no mandatory offline.

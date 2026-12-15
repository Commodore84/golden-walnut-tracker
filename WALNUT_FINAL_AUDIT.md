# Final walnut ledger and planner acceptance audit — December 15, 2026

Verified starting production SHA: `5207d05ce8a84f245ac25d6b80de81d58cf761dd`.

## Verified structure
- 69 unique source IDs, 130 total walnuts.
- All: 2 sources / 6 walnuts; East: 5 / 11; West: 26 / 52;
  North (including Volcano and Field Office): 30 / 49; South: 6 / 12.
- 39 tile-calibrated markers with cross-referenced coordinates and distinct map identities.
- 18 fixed-source records intentionally unpinned, with instructions and an evidence classification:
  interiors, puzzles, quests, Field Office and the disputed lava-river bush.
- Source 68 remains unpinned: stardew.app gives (5,39); HundoDex/Vestigo
  give (5,30). The official Wiki describes two bushes in this clearing but
  does not resolve the precise tile. No fabricated map marker was introduced.
- Seven separately-earned multi-walnut counters and ten atomic multi-walnut
  sources, matching the existing guide's reward semantics.
- 11 parrot upgrades total 116 walnuts; wallet after all 130 and 11 upgrades: 14.

## Five-route regression
`tests/full-progression.mjs` validates all five route options from a new
farm with a per-source 130-walnut completion simulation. It uses explicit
simulated milestone flags for rain, scraps, Professor Snail, Forge and pirate
night rather than treating flags as automatic game rewards.
It verifies prerequisite-gated collection, essential upgrade purchases,
all eleven upgrades, in-progress counters, route sessions, custom order,
farm isolation, bounded Undo history and version-2 JSON round-trips.

These tests validate tracker behavior, not optimal in-game walking routes or
independently measured coordinate positions. Pin positions are only as
reliable as the cited community tile coordinates and map-grid alignment.

## Scope and exclusions
Simple manual iCloud Share Sheet / Files restore remains unchanged.
Local `walnut-companion-v2` saving remains authoritative. No Supabase,
accounts, auto cloud sync, or mandatory offline capability.
Physical iPhone checks still needed for Share Sheet → Save to Files →
iCloud Drive, Files picker restore, touch gestures, and storage persistence.

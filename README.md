# Golden Walnut Tracker

An independent, unofficial companion for tracking all 130 Golden Walnuts on Ginger Island in *Stardew Valley*. Designed primarily for use alongside Nintendo Switch 2.

## Current prototype

The single-page HTML prototype includes:
- Four selectable Ginger Island regions using externally referenced wiki maps
- Location-based collection checklists and activity counters
- Multiple named farm profiles and local browser persistence
- Import/export backups
- Parrot upgrade purchases, walnut spending, prerequisites, and route recommendations
- Direct links to wiki guides and video walkthroughs

**Current limitations:** Exact tile-level walnut map pins and in-app screenshot galleries are not yet verified or complete. Some map images require internet access. The route planner is heuristic, not a verified shortest-path algorithm.

## Hosting

GitHub Pages can serve the app directly from `index.html` at the root of the `main` branch. No Vercel service, backend, API keys, or database is needed.

To publish: **Settings → Pages → Build and deployment → Deploy from a branch → main → /(root)**.

## Copyright and attribution

This is a fan-made companion and is not affiliated with or endorsed by ConcernedApe. *Stardew Valley* and original game images belong to their respective rights holders. External wiki map links are intended as references; redistribution and public use of game artwork should be reviewed before wider release. Avoid copying copyrighted images directly into this repository without permission.

## Progress storage

Progress lives in each browser's local storage. Back up before clearing browser data or moving devices. There is no automatic synchronization between devices.

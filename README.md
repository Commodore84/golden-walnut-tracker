# Golden Walnut Tracker

An independent, unofficial companion for tracking all 130 Golden Walnuts on Ginger Island in *Stardew Valley*. Designed primarily for use alongside Nintendo Switch 2.

## Current features

The single-page HTML prototype includes:
- Regional Ginger Island maps with pinch zoom, pan, and source-backed tile-coordinate markers (East, North, West, South, Southeast, Pirate Cove, and separate Volcano Forge/Caldera map)
- Location-based collection checklists and activity counters
- Multiple named farm profiles and local browser persistence
- Import/export backups
- Parrot upgrade purchases, walnut spending, prerequisites, and route recommendations
- Wiki-hosted image previews for 58 walnut sources, with links to original Wiki pages and video walkthroughs

**Current limitations:** 39 location sources have cross-referenced tile-coordinate pins; other locations remain in the written guide where exact placements are not substantiated. Wiki-hosted game imagery requires internet access; if maps fail to load, the tracker preserves a coordinate-aligned schematic grid and opens the original Wiki file. The route planner is heuristic, not a verified shortest-path algorithm. iPhone Safari touch behavior has not been tested on physical hardware.

## Hosting

GitHub Pages can serve the app directly from `index.html` at the root of the `main` branch. No Vercel service, backend, API keys, or database is needed.

The repository's GitHub Actions workflow checks `tests/smoke.mjs` and `tests/e2e.mjs` before deploying GitHub Pages. The public app is at https://commodore84.github.io/golden-walnut-tracker/.

## Copyright and attribution

This is a fan-made companion and is not affiliated with or endorsed by ConcernedApe. *Stardew Valley* and original game images belong to their respective rights holders. External wiki map links are intended as references; redistribution and public use of game artwork should be reviewed before wider release. Avoid copying copyrighted images directly into this repository without permission.

## Progress storage

Progress lives in each browser's local storage. Back up before clearing browser data or moving devices. There is no automatic synchronization between devices. Invalid/corrupted saved JSON is not automatically overwritten: the app offers a raw-data download before explicitly starting fresh. Failed local-storage writes roll back attempted edits and display a warning. The backup format remains version 2; unsupported versions are rejected without replacing progress.

## Offline and Home Screen use

Open the tracker once while online before using it without connectivity. A scoped service worker caches the application HTML and installation manifest, allowing subsequent offline startup and progress tracking. Online navigation checks for an updated page. Wiki-hosted game maps and location images are **not cached**; offline visits display a correctly proportioned tile-grid fallback and links to their Wiki source pages for later use. Offline reliability is not guaranteed if the browser evicts cached website data or removes local storage. Safari and an installed Home Screen web app may not share storage; use JSON exports to transfer progress and do not assume automatic synchronization.

## Testing

- `node tests/smoke.mjs`: source totals, prerequisite and map-data checks.
- `node tests/e2e.mjs`: all 69 walnut source limits, 11 upgrades and dependent reversals, isolated farm profiles, JSON backup import/export, planner, submaps, and zoom model tests.
- GitHub Pages will not deploy when either test fails.
- `.github/workflows/browser-qa.yml` runs **Chromium and WebKit** mobile emulation at 320, 390, and 402 CSS pixels; checks map gestures, zoom, region switches, image loading/fallbacks, completion controls, farm switching, and actual JSON download/import. Each engine uploads its own screenshots. Chromium uses emulated two-finger input; the WebKit runner tests touch handlers with synthetic DOM events because native hardware multitouch is unavailable. These tests do **not** replace physical iPhone Safari, PWA, or VoiceOver QA.

## Run 12B PWA upgrades

Versioned shell caching now offers an explicit **Update app** control when an updated worker is waiting, and checks for updates when connectivity returns or the app regains focus. The application cache is separate from farm progress in localStorage. Android-compatible SVG and 180px PNG installation icons are supplied; a PNG Apple touch icon is referenced for iOS. Browser storage can still be evicted; export backups before reinstalling or clearing website data. Physical iPhone Home Screen icon rendering, installation, offline cold launch, and VoiceOver require device testing.

## Run 13 release acceptance

The Run 12B exact SHA ff420e29697c46289305b91215647027d5a61d5a passed publishing, Chromium and WebKit mobile QA, including emulated offline use and browser persistence. The Linux WebKit offline cold-launch limitation remains; see [IPHONE_QA.md](./IPHONE_QA.md) for native acceptance steps. The PWA contract suite now verifies install assets, actual PNG dimensions, explicit worker activation, replacement of obsolete shell caches, network-first app upgrades and offline fallback without clearing local farm saves.


## Run 21 — collection semantics and undo audit

Audited all **17 multi-walnut source records** against the [Stardew Valley Wiki Golden Walnut guide](https://stardewvalleywiki.com/Golden_Walnut), its [Volcano Dungeon section](https://stardewvalleywiki.com/Volcano_Dungeon), and the [Darts game](https://stardewvalleywiki.com/Darts). The 69 source IDs, 130-walnut sum, original pins, and farm backup version `2` are unchanged.

- **Separately earned (7 sources; one walnut per collection):** island fishing (2), island farm crop harvests (8), mussel nodes (13), Volcano Dungeon rocks (55), monsters (56), metal crates (57), Pirate Cove darts (65). Darts awards one walnut for each of the first three victories.
- **Awarded together (10 sources; one completion action):** banana altar (4, three), Gem Birds puzzle (7, five), Gourmand Frog melon/wheat/garlic (9–11, five each), Pirate's Wife quest (21, five), crystal cave Simon Says (29, three), Field Office large animal and snake donations (42–43, six and three respectively), rainy-day mermaid (64, five). All remaining sources pay a single walnut.

These modes affect the Checklist, details dialog, and guided-route **Collected** action. Existing partial counts in earlier saves remain valid rather than being silently normalized. The undoable, bounded (100-item) collection/purchase history lives independently in each farm profile; Undo reverses only the most recent history entry, including a cascading purchase reversal as a single event. Legacy farms load with an empty history rather than fabricated past events. Existing JSON backup format/version remains valid and preserves new history.


## Run 22 — verified offline readiness and asset-rights audit (2026-12-15)

The app currently references **8 external map images and 53 unique Wiki-hosted guide screenshots** (61 unique image URLs). Chromium and WebKit mobile QA include an online-load audit of every URL, map/error fallback inspection, and an offline shell/cache regression. Availability is tested at build time; the Wiki can still be unreachable in the field.

### Rights and offline eligibility

The [Wiki's site license](https://stardewvalleywiki.com/Stardew_Valley_Wiki:About) is CC BY-NC-SA 3.0 **except developer-owned images, art, and lore**. The [game-image license template](https://stardewvalleywiki.com/Template:License_CA) identifies copyrighted ConcernedApe game imagery as freely usable **on that wiki**, not generally licensed for redistribution or bulk storage in third-party apps. A thumbnail loading publicly does not supply such permission. Therefore the eight Wiki game maps and 53 Wiki guide screenshots are **not added to our deploy or optional offline cache**. Their links, attribution and existing schematic/written fallbacks remain available; third-party videos and pages require connectivity. If explicit permission is obtained later, eligibility can be reevaluated per asset.

### App shell only — optional Prepare for Offline Play

Access **Farm Profiles → Offline readiness**. This checks or re-downloads the five first-party, same-origin files to the preexisting `golden-walnut-shell-v21` service worker cache: `index.html`, `manifest.webmanifest`, and three installation PNGs. It reports progress item by item, verifies each cache entry, shows cached response bytes and browser-reported **origin usage/quota estimate** (if supported), and reports failures clearly. The app's written collection directions, checklists, farm data, backup and guide logic are already bundled in `index.html`. The optional action does **not** fetch or cache third-party imagery, alter game data, clear caches, or write local farm state. Intermittent/offline networks, Cache Storage restrictions and quota exceptions leave successful existing entries intact; only real cache verification grants the "ready" label. Cached website content can still be evicted by the browser.

The app's map fallback is an original schematic grid with calibrated pins where supported; it is not a replacement game screenshot. Wiki previews use a visible failure fallback and source links. Offline video/Wiki navigation is not available.

### Storage and testing

Shell size is measured from cached responses on the user's device, rather than inventing a remote download total. The storage quota estimate is a browser-dependent upper bound, **not** guaranteed available storage. Opaque cross-origin image caching would also have unpredictable quota accounting, which is another reason it is deliberately excluded.

Regression coverage includes the 61-image inventory, first-party-only cache eligibility, successful preparation, simulated quota failure, offline reconnection behavior and farm-state isolation; mobile QA checks explanatory UI at 320/390/402 CSS pixels, and PWA contracts check shell-cache versioning. Linux WebKit emulation is not physical iPhone Home Screen QA. Physical iPhone installation, cold offline start and storage eviction remain device-level acceptance limitations.


## Run 23 — offline PWA reliability acceptance (2026-12-15)

Run 22 was verified at production SHA `915a7ad8fe462f28cadd8c6a6e234b2888293848`, with successful Chromium and WebKit mobile QA. Run 23 isolates the app shell in `golden-walnut-shell-v23` (five first-party files), keeps third-party copyrighted Wiki images online-only, and does **not** alter localStorage farm saves. On a successful install, the worker verifies its new shell before removing obsolete tracker caches; a failed install discards only the incomplete new version. Updates still require the explicit Update app action when a new worker waits.

Navigation is network-first with a four-second timeout and cached-shell fallback for network failures and server errors (including HTTP 503). Failed cache writes must not prevent online navigation. If cache eviction removes the shell and the device is offline, the service worker shows a recoverable 503 explanation instead of pretending the tracker can run; reconnecting and opening the site restores the shell. Wiki maps and screenshots are not cached; the existing schematic/fallback and text instructions remain.

Regression tests explicitly simulate quota errors, failed worker installation, cache eviction, stalled network, server 503, reconnect/reload, and backup preservation. The HTTP-origin Playwright test exercises preparation and cached navigation and distinguishes Linux-WebKit limitations from verified browser behavior.

**Physical iPhone acceptance required:** actual Safari Add to Home Screen installation, force-quit/cold offline launch, updates through the Home Screen PWA, OS storage eviction, app suspension/reopening, and on-device backup restoration. Playwright's Linux WebKit does not fully emulate installed iOS WebKit; no automated result proves native iOS cold-start reliability. Export a JSON farm backup before clearing website data or reinstalling.

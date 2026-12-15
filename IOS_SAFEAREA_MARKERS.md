# iPhone safe-area and walnut pin contrast — 2026-12-15

Starting production SHA: `02e1aa70cf0d7b81d7e6c268155efb37c6b85c1f`.

## Changes
- For narrow-screen Safari/web: add 10 CSS pixels of top breathing room.
- For installed iPhone standalone mode: increase top safe-area offset from
  `max(44px, inset) + 13px` to `max(44px, inset) + 23px`.
- Ensure scrollable bottom padding of 50px plus the current safe-area inset
  (standalone: `max(34px, inset) + 50px`).
- Increase the **visible** single walnut marker from approximately 3–10px
  to 10–15px, depending on map native tile grid and width, with a bright
  gold fill, ivory border and dual dark/light contrast halo.
- Give grouped markers a high-contrast dark outline and light halo; keep
  original 32px single-pin hit targets, marker positions, grouping behavior
  and completion states.
- Preserve all 69 source records / 130 walnuts, 39 reviewed pins, 11 upgrades,
  five route choices, farm data/history/Undo and version-2 backups.

## QA
- Chromium and WebKit at 320, 390 and 402px: validate top/bottom padding,
  no horizontal overflow, increased marker size/halo, cluster legibility,
  tap/keyboard modal actions, planner navigation and backup/restore.
- Both browser engines emulate mobile; they **cannot** prove iOS system
  status blur, true safe-area insets or bottom Home indicator behavior.
  Actual installed-iPhone screenshot and end-of-page scrolling remain
  necessary acceptance checks. Do not clear PWA storage during testing.

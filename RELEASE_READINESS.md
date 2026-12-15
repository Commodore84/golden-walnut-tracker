# Golden Walnut Tracker release-readiness / iPhone acceptance

Baseline production SHA: `5104b974be394bf2eeaa926c32025cc65f0139fc`.

## Evidence-backed audit
- Source catalogue remains 69 records totaling **130 walnuts**.
- **39** reviewed tile-coordinate pins stay unchanged; no synthetic coordinates.
- Source 68 (second lava-river bush) still has conflicting published
  coordinates (5,30) vs (5,39); keep written directions until adjudicated.
- Planner supports Salamence, Wiki, progression, adaptive, and custom routes,
  route sessions, purchased upgrades, skipped/prepared tasks, and Undo history.
- Local `walnut-companion-v2` and version-2 backup/restore remain the source
  of truth. No Supabase code is added to production.
- Share Sheet backup does not prove iCloud storage: users must select Save to
  Files → iCloud Drive and confirm the result in Apple's Files app.
- Fixed verified fallback defect: browsers whose `navigator.canShare()`
  throws must offer a normal backup download rather than exiting with an
  unhandled exception. Explicit user cancellation does not download.

## Real iPhone checklist (use a test farm; retain an existing backup)
1. Open the installed Home Screen app, enter Farm Profiles, and tap
   Back Up to iCloud. Choose **Save to Files → iCloud Drive**.
2. Open the iOS Files app → iCloud Drive; check the JSON backup is present
   and note its date. Do not assume the Share Sheet alone saved the file.
3. Use Restore Backup and select the saved file from Files. Read the replace-all
   confirmation. Do not restore over important live farms without a backup.
4. On a **test farm**, verify collected walnuts, activity counters, purchases,
   selected route and current step, custom route, history and Undo.
5. Cancel Share Sheet once and confirm progress stays unchanged; verify that
   unsupported file sharing offers a download instead.
6. Force-quit/reopen the Home Screen app and ensure current local progress is
   still present. Verify map pinch, safe areas and tap targets in portrait.
7. Do not clear website data or uninstall before confirming a recoverable
   backup. Browser tests cannot prove physical iOS Files integration.

The app does not require offline availability; offline handling is not a
release acceptance gate. Wiki game artwork remains referenced online-only.

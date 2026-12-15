# Golden Walnut Tracker — final physical-iPhone acceptance

Automated release gates cover 69 source records (130 walnuts), 39 reviewed pins,
five planner routes, all 11 upgrades, history/Undo, complete version-2 backup
round-trips, and Chromium/WebKit mobile emulation at 320/390/402 CSS pixels.
Browser QA screenshots for East, Volcano Forge and Pirate Cove were inspected
at these widths in both engines. Regional maps and controls fit the viewport
in inspected captures. Emulated browser QA does **not** validate iOS native
Share Sheet destinations, VoiceOver, physical touch or iPhone storage behavior.

## Seven-minute user acceptance — use a disposable test farm

1. **Back up first:** Home Screen app → Farm Profiles → Back Up to iCloud →
   **Save to Files → iCloud Drive**. Open the native Files app and confirm the
   JSON document exists in the selected folder; a Share Sheet opening alone
   does not prove iCloud saved it. Leave important farms untouched.
2. **Test farm:** Create a disposable farm; collect one bush and a multi-walnut
   puzzle, increment an activity, pick a route and start a guided session.
   Record a reversible parrot purchase only after enough walnuts are marked.
3. **Second backup:** Save a fresh iCloud Drive backup with the test farm.
   In Files, distinguish it from older backups using name/date. The app does
   not automatically version or overwrite an existing file.
4. **Restore:** Change the test farm, then use Farm Profiles → Restore Backup.
   Choose the newer file from Files and read the **replace-all-farms**
   confirmation. Verify all farms, the selected farm, collected total,
   activity counters, purchases, route cursor, and Undo history. Do not restore
   into an environment with irreplaceable unsaved farm changes.
5. **Persistence/update:** Force-close and relaunch the Home Screen app; verify
   the same selected farm and planner position. If an update banner appears,
   accept it and verify the progress again. Do not uninstall or clear website
   data to force an update.
6. **Touch/accessibility:** On the actual device, test one- and two-finger
   map gestures, an isolated pin and a cluster, zoom/reset, modal dismissal,
   portrait safe area/Dynamic Island, and VoiceOver navigation to the
   **Restore Backup** button and completion controls.
7. **Cancel/fallback:** Cancel one Share Sheet and one Restore picker. Verify
   no progress is lost and the app doesn't claim iCloud backup succeeded.
   If Share Sheet file sharing is unavailable, confirm normal download fallback.

The Restore Backup control is now a semantic button. Declining a restore or selecting an invalid file leaves the current farm data intact and allows the same file to be selected again.

## Current limits
- iCloud Drive backup is **manual**, while local progress saving is automatic.
- The installed Home Screen PWA and Safari can have separate local storage;
  do not assume the farm data syncs between them.
- Backup restore replaces *all* farm profiles after confirmation.
- Never treat browser emulation as an actual iPhone test.
- Offline operation is **not** a release requirement.
- The second lava-river bush remains unpinned due to conflicting coordinates.

If anything fails, capture a screenshot, state iPhone/iOS version, whether
Safari or Home Screen PWA, and the exact steps to reproduce. Until those
real-device checks are reported, physical acceptance remains open.

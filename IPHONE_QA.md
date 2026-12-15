# Golden Walnut Tracker — Physical iPhone Acceptance Checklist

The repository's **Mobile Browser QA** workflow exercises 320, 390, and 402 px Chromium and WebKit mobile emulation. It is *not* a substitute for physical Safari, iOS PWA, or VoiceOver testing.

On an actual iPhone, open **https://commodore84.github.io/golden-walnut-tracker/** in Safari (or launch the previously installed Home Screen icon). Use a test farm or export an existing backup first so progress does not get overwritten.

1. **Initial layout:** No clipped content, unwanted sideways scroll, disappearing buttons or safe-area overlap in portrait. Check with Safari browser chrome visible and as Home Screen web app.
2. **Maps and touch:** Open each of East, North, West, South, Southeast, Pirate Cove and Volcano Forge. Drag with one finger, pinch with two, zoom out/in and reset. Look for dropped frames, accidental page movement and unusable clusters.
3. **Walnut pins:** Tap an isolated pin and a numbered cluster. The proper source guide should open; dismiss with X or by tapping outside. Verify the map has not lost its position unexpectedly.
4. **Completion and reversals:** Mark a 1-walnut bush collected, a 3-walnut puzzle (Banana Shrine) and an activity counter. The total must change by 1, 3 and the selected activity increment. Reverse these changes and confirm totals return.
5. **Persistence:** In a test farm, mark one walnut, close/reopen Safari or the PWA, and verify the value survives. Switch between two test farm profiles and check they do not share progress.
6. **Guide screenshots:** Open the Wiki image previews and links in East, North, West and South. Confirm the images load on Wi-Fi and cellular; if not, confirm the original Wiki link and mapped tile grid remain usable.
7. **Backup:** Export both farm profiles and import the resulting JSON into a *separate test environment*. Confirm progress and purchases restore without resetting the wrong farm.
8. **Accessibility:** With VoiceOver enabled, navigate region selectors, open a walnut, check its collection box and close its dialog. The Close control, collected state, activity counters and map pin actions must be understandable aloud. External links should be identifiable.
9. **Rotation and system text:** Check enlarged text and landscape briefly. The portrait layout is primary, but critical controls should remain reachable.
10. **Final screenshot/report:** For any defect, capture a screenshot, note the region, farm-profile state, actions, device model, iOS version, and whether Safari or installed PWA was used.

All tests above are manual. Do not assume they have passed until run on an actual iPhone. Detailed coordinate and evidence status is in [MAP_CALIBRATION.md](./MAP_CALIBRATION.md).

## Cross-browser automated coverage

GitHub Actions runs Chromium and WebKit separately at the three supported phone widths. Both exercise walnut completion and undo, farm isolation, backup download/import and invalid-backup protection, map navigation, accessible dialog focus, Wiki assets and image fallbacks. Chromium checks emulated multitouch input; Linux WebKit checks the app gesture handlers with synthetic touch-shaped DOM events, not native iOS hardware. Screenshots are attached to the two browser jobs. These checks do not establish iOS safe-area insets, native pinch quality, Home Screen PWA storage behavior, or VoiceOver compatibility.

## Run 11 — Offline and storage acceptance

1. Open the website online, then launch it from the Home Screen while offline. The application should open and display the original game-map location pins on a schematic grid if Wiki imagery cannot load. Reconnect and confirm maps load again.
2. Record a walnut while offline, close/reopen the app, and confirm its progress remains saved. Repeat after restoring connectivity.
3. Test Safari and Home Screen PWA as **separate storage containers** until verified otherwise. Export a JSON backup from the source before importing it into the destination; do not assume storage sync.
4. Before clearing Safari website data or reinstalling, export all farm profiles. Browser cache and local storage can be evicted by iOS; PWA offline support does not make saved progress indestructible.
5. If the tracker reports unreadable saved progress, download the raw saved data and only then choose Start fresh, or restore a known-good version-2 JSON backup. Verify that a malformed import leaves existing progress intact.
6. Verify status bar safe areas, browser chrome, native pinch scrolling and VoiceOver on physical iOS; Playwright WebKit on Linux is not a physical Safari test.

**Run 11 result:** Linux Playwright WebKit throws an internal error during offline navigation even after its service worker has cached the app shell. Browser automation therefore verifies WebKit cached resources and offline edits only; verify actual Home Screen cold startup on a physical iPhone before relying on it.

## Run 13 — PWA upgrade acceptance on a physical iPhone (not yet completed)

Use a test farm and export a complete JSON backup before beginning. Do **not** clear website data, uninstall an existing PWA, or delete farm profiles merely to test upgrades.

1. **Published installation assets:** In Safari, use Share → Add to Home Screen. Check that the walnut icon, “Walnut Tracker” title, and standalone launch appear correctly. Test both light and dark Home Screen appearances. This step requires physical iOS.
2. **Existing installation upgrade:** On an already-installed app, navigate online, then resume after a new release. If an update is waiting, verify the “Tracker update ready” message. Choose **Update app** and confirm the active farm, marked walnuts, and purchased upgrades are preserved; no involuntary reload should occur.
3. **Offline cold launch:** After an online visit, turn on Airplane Mode with Wi-Fi off, fully close and relaunch the Home Screen app. Confirm the tracker starts, farm progress remains, and Wiki imagery falls back to the schematic tile grid. Linux WebKit cannot certify this test.
4. **Offline edits and reconnection:** Mark a walnut offline, close and relaunch if possible, then reconnect. Verify the edit persists and that Wiki artwork returns without losing saved progress.
5. **Storage warning:** If storage is unavailable, ensure the notice clearly explains that the attempted edit was reverted, identifies backup/export, and does not falsely claim progress saved. Do not deliberately clear real user data to simulate a quota failure.
6. **Native interface:** Check Dynamic Island/status-bar overlap, Safari vs Home Screen storage separation, VoiceOver announcements, map gestures and pinch, 320/390/402-width approximations, and safe-area layout on an actual device.

**Automated Run 13 finding:** Commit ff420e29697c46289305b91215647027d5a61d5a passed GitHub Pages, Chromium and Linux WebKit QA. All eight Wiki maps and 53 Wiki previews loaded in both browser jobs. Linux WebKit verified offline edits and cached assets but did not verify fresh offline navigation because of a Playwright engine error. The new automated cache-lifecycle tests are model-level checks and cannot replace actual installation/upgrade testing on iOS.

## Run 14 — Browser screenshot evidence and release notes

- Exact previous commit `9b5b13b23aabdf5ec745cc1d6f3575e4f17417dd` passed Chromium and WebKit mobile QA, with all 8 reference maps and 53 Wiki preview files loading.
- Visual audit of both downloaded artifact sets found that several WebKit screenshots were captured while remote Wiki imagery was still loading. The application displayed its correctly sized schematic grid and map pins; this was not evidence of missing walnut coordinates. The browser QA capture now waits for an image to finish loading or for a visible fallback before saving each map screenshot.
- Prior Linux WebKit fresh-offline navigation remains unverified because of a test-runner error, despite cached shell resources and offline progress succeeding. Native iPhone Safari, Home Screen icon display, cold offline startup, VoiceOver, safe-area insets, and PWA-versus-Safari storage isolation require on-device checks.
- GitHub Pages deployment run 49341464052 initially failed when the Pages upload artifact was not yet found by the deploy action; retrying the same run then created duplicate `github-pages` artifacts. A fresh commit and fresh publish run are necessary to avoid duplicate artifacts after that retry.
- Golden Walnut source records, map coordinates, and collection totals remain unchanged.

## Run 24 — On-Device Diagnostics acceptance

The Farm Profiles menu now includes **On-Device Diagnostics**, a read-only panel suitable for installed iPhone Home Screen testing. It checks standalone-mode detection; current service-worker registration/control; the five-file `golden-walnut-shell-v23` cache **without creating a missing cache**; local farm snapshot readability and normalized equivalence; browser-reported origin usage/quota and persistent-storage status; locally observed waiting/installing updates; and round-trip JSON backup validation. A selected external backup can be parsed and validated without importing or overwriting farms (5 MB maximum).

**Physical iPhone steps (not covered by Linux browser emulation):** while online, open the installed tracker from its Home Screen icon; navigate to Farm Profiles → On-Device Diagnostics → Run diagnostics and inspect all results. Export a backup, validate it using the optional file picker, and verify that its contents match the expected farm profiles. Separately use Offline readiness to prepare the app, then place the phone in Airplane Mode, force-quit, cold-launch, and confirm that progress, route sessions, and history remain present. Reconnect, reopen, check update state, and rerun diagnostics. Test a real JSON restore only with a separate exported backup and deliberate user confirmation. Avoid clearing Safari data or deleting the app before exporting a recoverable backup.

**Limitations:** standalone detection and `navigator.standalone` identify display mode but cannot cryptographically prove an iOS installation. A readable localStorage snapshot cannot prove durability after OS eviction. `navigator.storage.persisted()` and quota estimates describe browser-reported state, not guaranteed available capacity. Worker checks do not query remote release availability; pending updates are locally observed only. A successful JSON round-trip does not verify the contents of a user's separate external backup unless that file is selected. No on-device diagnostic changes or restores farm data.

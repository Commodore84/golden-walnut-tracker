# Supabase cloud backup foundation (STAGED — NO SYNC)
Base production SHA: `3cdc4df6bd3ecbec0a53b8f0e421ea3e795408da`.
This branch adds email-OTP sign-in and a future-proof two-table snapshot database migration.
**No client-side farm upload/download, reconciliation, or automatic sync is implemented.**
Local `walnut-companion-v2` saving and version-2 JSON export/restore remain authoritative.

## Project owner setup (not performed automatically)
1. Create a Supabase project at https://supabase.com/dashboard. Keep it in your own account.
2. Open SQL Editor and apply `supabase/schema.sql`. Review the statements first.
3. In Authentication → Providers, enable Email. In Authentication → Email Templates,
   replace both the **Magic Link / OTP** and **Confirm signup** templates with
   an email displaying `{{ .Token }}` (otherwise a magic link may be sent).
   Configure sender/SMTP if Supabase-hosted email limits block testing.
4. Under Project Settings → API copy **Project URL** and **publishable key**
   (or legacy anon key) into `cloud-config.js` before publishing.
   These are public browser configuration values, not secrets.
   NEVER add a `service_role`, `sb_secret_` key, database password,
   SMTP password, or personal access token to GitHub.
5. Launch `cloud-backup.html` from the Farm Profiles link and test email OTP
   on a device. Test two distinct users: each must see only their own rows.
6. Before any cloud-writing feature ships, verify SQL RPC revision-conflict
   behavior, first-insert race, history retention, invalid payload rejection,
   cross-account RLS, restoration with existing farms, and lost-response retries.

## Database contracts
- `tracker_saves`: one version-2 JSON snapshot/account with server revision.
- `tracker_save_history`: last 10 successfully committed revisions/account.
- Both tables have RLS. Authenticated users can SELECT only their own records.
- Direct client INSERT/UPDATE/DELETE is revoked; only authenticated RPC
  `save_tracker_snapshot(expected_revision,payload)` can mutate records.
- RPC uses an account-scoped advisory transaction lock and compare-and-swap
  revision to prevent stale updates; mismatches return a conflict.
- The RPC deliberately remains unused by the browser in this foundation.
- JSON shape is minimally enforced in SQL and must be fully passed through
  existing `sanitizeStore` / `parseBackup` before a future restore.
- Supabase does not independently guarantee durability of a user's only copy.
  Keep version-2 JSON export for emergency recovery.

## GitHub Pages
- Current app remains a static GitHub Pages site; no backend deployment.
- `cloud-config.js` defaults to empty (sign-in setup shows unavailable).
- `cloud-backup.html` loads the pinned Supabase client from a CDN ONLY when
  public project configuration is present. It does not access local farm data.
- An authentication session is **not** a successful cloud backup.
- Keep automatic uploads gated until signed-off reconciliation tests pass.

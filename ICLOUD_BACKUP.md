# Manual iPhone iCloud backup

Local saves remain automatic. Farm Profiles → Back Up to iCloud opens the native
file Share Sheet where supported. Choose Save to Files → iCloud Drive and
confirm. The app cannot silently create iCloud backups or know if the user saved
the file. When file sharing is unsupported, it downloads the same JSON backup.

Restore Backup opens the OS Files picker and preserves existing v2 validation,
replacement confirmation, and local-storage rollback. Existing JSON backups
remain compatible. All farm profiles, current selection, walnut counts, purchases,
planner routes, route sessions, flags, and bounded history/Undo are included.

On physical iPhone, confirm Save to Files is available in Safari and Home Screen
PWA, verify actual Files placement, cancel behavior, and restore to a test farm.
Browser QA uses a mocked Share Sheet plus real file download and restore.
No login, backend, database or automatic cloud sync.

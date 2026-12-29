# Database backup runbook

Room TBA UPV runs on Neon Postgres. [`backup.yml`](../.github/workflows/backup.yml) runs nightly at 02:00 Philippine time, or by hand from the Actions tab. It runs `pg_dump`, encrypts the dump with `gpg`, and keeps it as a workflow artifact for 90 days. Only the encrypted file is uploaded.

## Secrets

Set these as GitHub Actions secrets:

| Secret | Purpose |
| --- | --- |
| `PROD_DATABASE_URL` | Neon direct connection string (not the pooled one) |
| `BACKUP_PASSPHRASE` | Encrypts the dump. Long and random, e.g. `openssl rand -base64 32` |
| `R2_*` | Optional. Also copies the encrypted dump to Cloudflare R2 |

Keep the passphrase in a password manager too. GitHub never shows it again, and without it the backups can't be read. After changing it, keep the old one until its backups expire.

## Restore

Use Postgres 17 tools or later. Restore into a new Neon branch or a local database first, never straight over production.

1. Open **Actions** → **Database backup** → a green run, then download and unzip `db-backup-<run_id>`.
2. Decrypt it. `gpg` asks for the passphrase:

   ```sh
   gpg --output room-tba.dump --decrypt room-tba-YYYYMMDD-HHMMSS.dump.gpg
   ```

3. Restore into an empty database:

   ```sh
   pg_restore --no-owner --no-privileges --exit-on-error -d "$TARGET_URL" room-tba.dump
   ```

4. Compare the row counts with production:

   ```sql
   SELECT 'buildings' AS tbl, COUNT(*) FROM buildings
   UNION ALL SELECT 'rooms', COUNT(*) FROM rooms
   UNION ALL SELECT 'dorms', COUNT(*) FROM dorms
   UNION ALL SELECT 'places', COUNT(*) FROM places
   UNION ALL SELECT 'editor_history', COUNT(*) FROM editor_history;
   ```

Delete the decrypted dump when you're done. It holds account data. Don't commit dumps to git.

For a mistake from the last 6 hours, restoring from Neon's own history is quicker.

## If a backup fails

Check the run's log for a missing secret or a connection error, fix it, then run the workflow by hand. GitHub pauses scheduled workflows in a public repo after 60 days without activity, so check that it is still enabled after a long break.

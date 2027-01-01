# Backup and recovery

No scheduled backup or hosted restore has been verified. Before a production cutover, assign an owner, agree on retention, maximum data loss and recovery time, and verify available backup features for the selected Supabase plan.

## Before schema changes

1. Record the project reference, exact Git commit and migration versions. Confirm the correct project with a second check of the dashboard URL. The SQL editor history and CLI migration ledger may differ.
2. Use authorized backup tooling to export schema, grants, functions, policies and application data. Confirm which managed Auth data is included and use a supported identity recovery procedure. Record redirect, provider, Realtime and bucket settings separately. Store credentials in the secret manager.
3. Copy private Storage objects separately with a restricted service identity. A database export of object metadata cannot restore the file bytes. Record bucket, object key, size and digest. Reconcile the inventory against application references.
4. Encrypt exports, restrict access, verify file digests and store a separate copy. Keep customer data out of GitHub Actions logs, releases and developer fixtures.

## Restore drill

Restore into an isolated project with outbound jobs and email disabled. Reconcile identity IDs first, then ownership and record counts, then Storage paths. Ensure completed erasure requests are respected. Compare grants and function definitions to the migrated schema. Check guest denial, learner isolation, instructor ownership, private media, certificates, messages and assignment grades. Record elapsed time, data loss window and discrepancies.

If deployment regresses, stop affected writes and jobs. Roll back to a verified compatible client where possible. Preserve the original database, compare recovery data in isolation and switch only after owner review. Re-enable delivery once and reconcile pending jobs to avoid duplicate messages. Never reset a hosted database during recovery.

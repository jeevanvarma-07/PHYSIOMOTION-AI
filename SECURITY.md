# Synthetic use only

## Session feedback 0.10.0

Only the explicit patient message from a review appears in the patient portal. The therapist’s full rehabilitation PDF contains private staff notes. Review any export before sharing. Patient ratings and messages are sensitive records.

## Connected clinic 0.7.0

Keep the connected clinic on a dedicated HTTPS origin. Protect its database and secrets separately from phone backups. Verify the address with the clinic before entering an invitation code. Sign out before leaving a shared device. See deploy/README.md for deployment checks.

Android uses a separate local database and disables Android backup. Protect the signing directory and any exported reports. Only use synthetic data. The loopback server requires a per-process cookie. This preview has no cross-device authentication or synchronization.
Loopback single-process development server. Django passwords and sessions, strict SameSite, CSRF, 30 minute session lifetime and eight failed attempts per IP per five-minute local cache window. Admin uses superuser login through the same sign-in endpoint. Therapists require assigned clinic and doctor. Legacy exempt views and sockets must stay disconnected. Browser CSP restricts connections to self. Reports and state have no shared caching.
SQLite, downloaded PDFs and the local key require OS file protections and encrypted storage. No field-level encryption. Administrators are trusted across clinics. Client-supplied metrics are checked for structure and relationships but cannot prove physical performance. The UI can retain loaded data after session expiry. Audit is not tamper-proof. Before deployment review roles, retention, consent withdrawal, device controls, TLS, secrets, incident response, dependency licenses and data protection law.

## Offline snapshot
On PowerShell 7 with the server stopped, use ./scripts/snapshot.ps1 -Demo -File ./sample.pmbackup. Omit -Demo for local db.sqlite3. Applies only to the default SQLite filenames. The utility makes a checked SQLite copy, clears active sessions and encrypts with Windows current-user DPAPI. Protect the Windows profile. This is not portable recovery across accounts. Use trusted backups only.
For restore, preserve the old database and sidecars separately first. Add -Restore with the same file, mode, Windows user and machine. Existing destination files are refused. Run migrations and verify counts and access before use. Only the trusted OS operator should have filesystem access.

Patient activation requires an invitation from the assigned therapist. Codes expire after 15 minutes. Reissuing a pending code invalidates the previous one. Revocation, archiving and consent withdrawal disable portal access. Check grants after restoring a backup because a snapshot may predate a revocation.

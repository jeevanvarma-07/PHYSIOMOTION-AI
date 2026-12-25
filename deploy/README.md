# PhysioMotion connected clinic 0.21.0

## Voice coaching and rest 0.19.0

Voice coaching needs an installed English voice. The app keeps visual instructions available if speech fails. Update the clinic package and Android app together to use the native voice in connected sessions. Voice and rest choices apply to the current exercise screen only.

This package serves the therapist dashboard and patient portal from one HTTPS origin. It includes the compiled web app, offline guide assets, model, Django code and deployment configuration. It contains no accounts or patient database. Use fictional records for supervised technical evaluation. No clinical or production authorization is implied.

## Host the clinic

Use a dedicated Linux host with Docker Engine and the Compose plugin. Point a DNS hostname you control at the host. Allow inbound TCP 80 and 443 for Caddy. Keep application port 8000 and database port 5432 private. Use a trusted host, encrypted storage, restricted administrator access and protected backups. Review local privacy requirements before any real patient use.

Extract the archive and work in its root. Run the following commands once, replacing the example hostname. Keep deploy/.env private. Never overwrite the existing database password on an upgrade.

```sh
umask 077
test ! -e deploy/.env && printf 'CLINIC_HOST=%s\nDB_PASSWORD=%s\nSECRET_KEY=%s\n' 'clinic.example.org' "$(openssl rand -hex 32)" "$(openssl rand -hex 48)" > deploy/.env
docker compose --env-file deploy/.env -f deploy/compose.yaml config --quiet
docker compose --env-file deploy/.env -f deploy/compose.yaml up -d --build
docker compose --env-file deploy/.env -f deploy/compose.yaml ps
docker compose --env-file deploy/.env -f deploy/compose.yaml exec app python manage.py check --deploy
docker compose --env-file deploy/.env -f deploy/compose.yaml exec app python manage.py create_clinic "Movement Clinic" therapist
```

Wait for migrations to complete before creating the clinic. The last command prompts privately for a new therapist password. It creates an inactive owner and one therapist scoped to the new clinic. Keep the same Compose project name and persistent volumes on upgrades. Back up PostgreSQL, test restore in isolation and keep secrets out of shared archives. The HSTS policy only covers the configured hostname. Decide about subdomains and preload with the domain administrator.

## Use two devices

1. The therapist opens the HTTPS clinic address, signs in, registers a fictional patient with consent and creates an active plan with a reached start date. In the patient overview choose Invite patient. Deliver the clinic address, username and one-time code privately. The code expires after 15 minutes.
2. The patient opens PhysioMotion on Android and selects Connect to a clinic. Existing local users can sign out first. Enter only the trusted HTTPS origin, with no path. A current mobile browser at that same address is another option. Verify the domain before entering credentials or granting camera access.
3. Choose Activate patient account, enter the assigned username and code, and set a separate patient password. Subsequent visits use Sign in. The connected clinic has separate accounts from the offline app.
4. Review the assignment and instructions. The camera processes movement on the device. The clinic receives measurement drafts after completed reps and pauses. Drafts are separate from the therapist inbox. The patient stops and selects Save and send report. Wait for the delivery confirmation. The app retries a temporary connection failure up to twice while the summary stays open. If confirmation still fails, keep the summary open and retry after reconnecting.
5. The therapist opens Home reports awaiting review in Motion Lab. Open the patient's history to review the entry. Reports offers the updated PDF. Record review removes the session from the pending list. In Plans choose Revise plan and save the new targets. The patient sees a change notice after refresh. Superseded plans cannot accept new sessions.

Both screens check for changes every 10 seconds while visible, plus when returning online or to the foreground. Therapy forms and live therapist assessments defer refresh. There are no push notifications or automatic emails. Do not use plan updates for emergency instructions. Changes may close an active patient session. Avoid revising a plan while the patient is exercising.

Connected use needs a network. The offline installation does not import, export or queue private records to the shared server. Never uninstall to switch clinics. Sign out on shared devices before leaving the connected screen.

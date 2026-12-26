# Simple PhysioMotion clinic server guide

Use this guide when you want a therapist on one device to receive reports from a patient using another device. The APK alone is enough for an offline college demonstration. The clinic ZIP is used for this connected workflow.

## What you need

- A Linux server with a public IP address
- A domain name such as `clinic.yourdomain.com`
- Docker Engine and the Docker Compose plugin installed on the server
- Ports 80 and 443 allowed through the server firewall
- The PhysioMotion clinic ZIP

A server is a computer that stays online. You can use a college Linux machine or a Linux VPS from a provider you already trust. You need administrator access and permission to host the project. The domain must point to the server's public IP address.

## Step 1, point the domain to the server

In your domain provider's DNS panel, create an `A` record. Set the name to `clinic` or another subdomain and set the value to the server's public IPv4 address. Wait until the name resolves before starting the application.

## Step 2, copy and extract the clinic package

Copy `PhysioMotion-Clinic.zip` to the server. For example, from Windows PowerShell:

```powershell
scp "C:\PROJECTS\PHYSIOMOTION AI\PhysioBuddy\PhysioMotion-Clinic.zip" linux-user@SERVER_IP:/tmp/
```

Then connect to the server and extract it:

```sh
ssh linux-user@SERVER_IP
sudo mkdir -p /opt/physiomotion
sudo chown "$USER":"$USER" /opt/physiomotion
unzip /tmp/PhysioMotion-Clinic.zip -d /opt/physiomotion
cd /opt/physiomotion
```

## Step 3, create private server settings

Replace `clinic.example.org` with the domain you configured. These values stay on the server and must not be included in screenshots or the report.

```sh
umask 077
printf 'CLINIC_HOST=%s\nDB_PASSWORD=%s\nSECRET_KEY=%s\n' \
  'clinic.example.org' "$(openssl rand -hex 32)" "$(openssl rand -hex 48)" > deploy/.env
```

## Step 4, start the services

```sh
docker compose --env-file deploy/.env -f deploy/compose.yaml config --quiet
docker compose --env-file deploy/.env -f deploy/compose.yaml up -d --build
docker compose --env-file deploy/.env -f deploy/compose.yaml ps
```

Wait until the application and database containers show as running. Caddy obtains the HTTPS certificate after the domain points to the server and ports 80 and 443 are reachable.

## Step 5, create the therapist account

Run this once after the containers are ready. The command asks for the therapist password privately.

```sh
docker compose --env-file deploy/.env -f deploy/compose.yaml exec app python manage.py check --deploy
docker compose --env-file deploy/.env -f deploy/compose.yaml exec app python manage.py create_clinic "College Test Clinic" therapist
```

Open `https://clinic.example.org` on the therapist computer and sign in with username `therapist` and the password entered by the command. Register a fictional patient and create an active plan.

## Step 6, connect the patient APK

On the Android phone:

1. Open PhysioMotion.
2. Choose **Connect to a clinic**.
3. Enter `https://clinic.example.org` with no extra path.
4. On the login page choose **Activate patient account**.
5. Enter the username and one-time code issued from the therapist patient profile.
6. Set a separate patient password.
7. Open **My exercises**, choose the assignment, complete the camera check and save the session.

The patient chooses **Save and send report**. The therapist opens **Home reports awaiting review** to see the submitted session. The therapist can open the patient's history and revise a future exercise plan.

## Step 7, stop or update the clinic

```sh
docker compose --env-file deploy/.env -f deploy/compose.yaml ps
docker compose --env-file deploy/.env -f deploy/compose.yaml logs --tail=100 app
docker compose --env-file deploy/.env -f deploy/compose.yaml down
```

Use `down` only when you intend to stop the services. Keep `deploy/.env` and the Docker database volume. Do not delete the volume during an upgrade because it contains the clinic records.

## Common problems

- The browser shows a certificate error when the DNS record or port 80/443 setup is incomplete.
- The APK asks for a clinic address because it is in connected mode. Use the offline setup section on the first screen for a one-phone demo.
- A desktop invitation cannot activate an offline phone account. Both users must use the same hosted clinic for remote reports.
- If a report does not appear, keep the patient summary open, restore the network and retry **Save and send report**.
- Use fictional records during the college demonstration. Do not put passwords, invitation codes, database files or `.env` contents in the report or screenshots.

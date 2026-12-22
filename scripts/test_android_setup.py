"""Check Android setup on an isolated in-memory Django database."""
from pathlib import Path
import os
import sys
import secrets

root = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(root/"backend"), str(root/"android/app/src/main/python")]
os.environ.update(DJANGO_SETTINGS_MODULE="physioapp.settings", SECRET_KEY=secrets.token_hex(),
                  DATABASE_URL="sqlite:///:memory:", PM_DEMO="0")
import django
django.setup()
from django.conf import settings
from django.core.management import call_command
from django.test import Client, override_settings
from physioapp.models import User, Hospital, PatientProfile, Entry
assert settings.DATABASES["default"]["NAME"] == ":memory:"
call_command("migrate", verbosity=0)
with override_settings(ROOT_URLCONF="phone_urls", ALLOWED_HOSTS=["testserver"],
                       WHITENOISE_ROOT=root/"android/app/src/main/site"):
    c = Client()
    assert b"Clinic name" in c.get("/").content
    password = secrets.token_hex()
    data = {"clinic":"Test clinic", "therapist":password, "admin":password}
    assert c.post("/", data).status_code == 200 and not User.objects.exists()
    data["admin"] = secrets.token_hex()
    assert c.post("/", data).status_code == 302
    assert not PatientProfile.objects.exists() and not Entry.objects.exists()
    assert Hospital.objects.get().name == data["clinic"]
    for name in ("admin","therapist"):
        assert c.login(username=name,password=data[name])
        c.logout()
    print("Android setup verified with empty clinic and two isolated accounts")

"""Synthetic development data only. Run with manage.py shell."""
import os
import secrets
from django.db import transaction
from django.conf import settings
from physioapp.models import User, Hospital, DoctorProfile, PatientProfile, Entry

if settings.DATABASES["default"]["NAME"] != settings.BASE_DIR / "demo.sqlite3":
    raise RuntimeError("Demo database required")
with transaction.atomic():
    password = secrets.token_urlsafe(16)
    admin, _ = User.objects.get_or_create(username="demo.admin", defaults=dict(is_superuser=True, is_staff=True))
    therapist, _ = User.objects.get_or_create(username="demo.therapist", defaults=dict(is_staff=True))
    for user in (admin, therapist):
        user.set_password(password)
        user.save()
    clinic, _ = Hospital.objects.get_or_create(admin=admin, defaults=dict(name="Demo clinic"))
    doctor, _ = DoctorProfile.objects.get_or_create(user=therapist, defaults=dict(hospital=clinic))
    person, created = User.objects.get_or_create(username="synthetic.001", defaults=dict(first_name="Sample Patient", is_active=False))
    if created:
        p = PatientProfile.objects.create(user=person, hospital=clinic, doctor=doctor,
            details=dict(name="Sample Patient", area="Knee", dob="1990-01-01", consent="Granted"))
        Entry.objects.create(patient=p, author=therapist, kind="plan", data=dict(
            name="Synthetic test only", goals="Verify counters", start="2025-01-01",
            review="2030-01-01", exercise="knee", side="Left", status="Active",
            origin=100, target=145, reps=2, sets=1, hold=0, speed=None, version=1, template=1))
print("Demo only | demo.therapist or demo.admin | temporary password", password)

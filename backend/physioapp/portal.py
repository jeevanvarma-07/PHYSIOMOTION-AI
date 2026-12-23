"""Patient-only projections and therapist-controlled account enrollment."""
from datetime import date, timedelta
from secrets import token_hex

from django.conf import settings
from django.contrib.auth import login
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.http import JsonResponse
from django.utils import timezone

from .models import Audit, Entry, PortalAccess


def denial(message="Patient access is unavailable.", status=403):
    return JsonResponse({"error": message}, status=status)


def patient_account(user):
    return not (user.is_staff or user.is_superuser or user.is_hospital_admin
                or hasattr(user, "doctorprofile") or hasattr(user, "managed_hospital"))


def permitted(grant):
    p = grant.patient
    return (not p.archived and p.details.get("consent") == "Granted"
            and p.hospital_id == grant.hospital_id == grant.doctor.hospital_id
            and p.doctor_id == grant.doctor_id and grant.doctor.user.is_doctor
            and grant.doctor.user.is_active and patient_account(p.user))


def current_grant(user):
    if not user or not user.is_active or not patient_account(user):
        return None
    grant = PortalAccess.objects.select_related(
        "patient__user", "doctor__user", "hospital"
    ).filter(patient__user=user, activated__isnull=False).first()
    return grant if grant and permitted(grant) else None


def revoke(p, actor):
    grant = PortalAccess.objects.filter(patient=p)
    if not grant.exists():
        return
    grant.delete()
    if patient_account(p.user):
        p.user.is_active = False
        p.user.set_unusable_password()
        p.user.save(update_fields=["is_active", "password"])
    Audit.objects.create(actor=actor, action="portal revoked", subject=p.pk)


def status(p):
    grant = getattr(p, "portalaccess", None)
    if not grant:
        return "Off"
    if not permitted(grant):
        return "Blocked"
    if grant.activated:
        return "Active" if p.user.is_active else "Blocked"
    age = (timezone.now() - grant.issued).total_seconds()
    return "Expired" if age > settings.PASSWORD_RESET_TIMEOUT else "Invited"


def manage(p, actor, action):
    if action == "revoke":
        revoke(p, actor)
        return JsonResponse({"patient": p.pk})
    if p.archived or p.details.get("consent") != "Granted" or not patient_account(p.user):
        return denial("Check the patient account and consent before inviting.")
    if p.user.is_active:
        return denial("Revoke existing access before issuing another invitation.")
    grant, _ = PortalAccess.objects.update_or_create(
        patient=p, defaults={"hospital": p.hospital, "doctor": p.doctor, "activated": None}
    )
    user = p.user
    if len(user.username) == 32 and user.username.isalnum():
        user.username = "patient." + token_hex(5)
    # A new unusable password invalidates any previous invitation.
    user.set_unusable_password()
    user.save(update_fields=["username", "password"])
    code = default_token_generator.make_token(user)
    Audit.objects.create(actor=actor, action="portal invited", subject=p.pk)
    return JsonResponse({"patient": p.pk, "username": user.username, "code": code,
                         "minutes": settings.PASSWORD_RESET_TIMEOUT // 60})


def activate(request, data):
    if request.user.is_authenticated:
        return denial("Sign out before activating a patient account.")
    key = "activation:" + request.META["REMOTE_ADDR"]
    if cache.get(key, 0) >= 8:
        return denial("Try again in five minutes.", 429)
    grant = PortalAccess.objects.select_for_update().filter(
        patient__user__username=str(data.get("username", "")).strip(),
        patient__user__is_active=False, activated__isnull=True
    ).first()
    if not grant or not permitted(grant) or not default_token_generator.check_token(
            grant.patient.user, str(data.get("code", "")).strip()):
        cache.add(key, 0, 300)
        cache.incr(key)
        Audit.objects.create(action="activation failed")
        return denial("Check the username and code or ask for a new invitation.", 400)
    user = grant.patient.user
    password = data.get("password")
    if not isinstance(password, str) or not 12 <= len(password) <= 128:
        return denial("Choose a password with 12 to 128 characters.", 400)
    try:
        validate_password(password, user)
    except ValidationError as exc:
        return denial(" ".join(exc.messages), 400)
    user.set_password(password)
    user.is_active = True
    user.save(update_fields=["password", "is_active"])
    grant.activated = timezone.now()
    grant.save(update_fields=["activated"])
    login(request, user)
    Audit.objects.create(actor=user, action="portal activated", subject=grant.patient_id)
    return JsonResponse({})


# Explicit projection prevents notes, clinician reviews and other profiles
# from leaking into the patient application as staff records evolve.
PLAN_FIELDS = ("position", "total", "weekdays", "name", "exercise", "side", "origin", "target", "sets", "reps", "hold",
               "speed", "formLimit", "instructions", "restrictions", "start", "review", "version")


def patient_state(grant):
    p = grant.patient
    records = Entry.objects.filter(patient=p)
    plans = records.filter(kind="plan", author=grant.doctor.user)
    replaced = records.filter(kind="plan", parent__isnull=False).values("parent_id")
    assignments = []
    for e in plans.exclude(pk__in=replaced).order_by("-pk"):
        if e.data["status"] == "Active" and e.data["start"] <= date.today().isoformat():
            assignments.append({"id": e.pk, "created": e.created, "data": {k: e.data.get(k) for k in PLAN_FIELDS}})
    # Attendance must not depend on the 30-row recent history limit.
    scheduled = [a["id"] for a in assignments if a["data"]["weekdays"]]
    attendance = [
        dict(plan=parent, saved=created, reps=len(events))
        for parent, created, events in records.filter(
            kind="session", parent_id__in=scheduled,
            created__gte=timezone.now() - timedelta(days=15)
        ).values_list("parent_id", "created", "data__events")
    ]
    history = []
    recent = list(records.filter(kind="session", parent__in=plans).select_related("parent").order_by("-pk")[:30])
    shared = []
    messages = records.filter(kind="review", author=grant.doctor.user, parent__patient=p,
                              parent__kind="session", parent__parent__in=plans,
                              data__followUp__gt="").select_related("parent__parent").order_by("-pk")
    for review in messages[:30]:
        session = review.parent
        plan = session.parent.data
        shared.append(dict(id=review.pk, text=review.data["followUp"], sent=review.created,
                           started=session.data["started"], exercise=plan["exercise"], side=plan["side"]))
    for e in recent:
        plan = e.parent.data
        events = e.data["events"]
        spans = [r["max"] - r["min"] for r in events if "min" in r and "max" in r]
        history.append(dict(id=e.pk, started=e.data["started"], exercise=plan["exercise"],
                            pain=e.data.get("pain"), difficulty=e.data.get("difficulty"),
                            span=sum(spans)/len(spans) if spans else None,
                            side=plan["side"], count=len(e.data["events"]),
                            goal=plan["sets"] * plan["reps"], seconds=e.data["seconds"]))
    return JsonResponse(dict(user=p.user.username, role="patient", name=p.user.first_name,
                             clinic=grant.hospital.name, patient=p.pk, assignments=assignments,
                             history=history, attendance=attendance, followUps=shared))

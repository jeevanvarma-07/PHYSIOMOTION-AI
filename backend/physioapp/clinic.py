import json

from datetime import date, datetime, timedelta
from django.utils import timezone
from uuid import uuid4, UUID

from django import forms
from django.conf import settings
from django.utils.cache import set_response_etag, get_conditional_response
from django.contrib.auth import authenticate, login, logout
from django.core.cache import cache
from django.db import transaction, IntegrityError
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_http_methods

from .models import Audit, Entry, PatientProfile, User, SessionDraft
from .report import report
from .exercises import MOVEMENTS
from . import portal


def error(msg, status=400):
    return JsonResponse({"error": msg}, status=status)


def choice(*items):
    return forms.ChoiceField(choices=[(v, v) for v in items])


def note():
    return forms.CharField(max_length=1500, required=False)


class Patient(forms.Form):
    name = forms.CharField(max_length=150)
    dob = forms.DateField()
    area = forms.CharField(max_length=100)
    history = note()
    condition = note()
    goals = note()
    notes = note()
    consent = choice("Granted", "Pending", "Withdrawn")


class Assessment(forms.Form):
    area = forms.CharField(max_length=100)
    discomfort = note()
    mobility = note()
    angle = forms.FloatField(min_value=0, max_value=360, required=False)
    function = note()
    strength = note()
    restrictions = note()
    notes = note()


class Plan(forms.Form):
    weekdays = forms.RegexField(regex=r"^[1-7]{1,7}\Z", required=False)

    def clean_weekdays(self):
        days = self.cleaned_data["weekdays"]
        if len(set(days)) != len(days):
            raise forms.ValidationError("Choose each weekday only once.")
        return "".join(sorted(days))

    name = forms.CharField(max_length=100)
    goals = forms.CharField(max_length=1000)
    start = forms.DateField()
    review = forms.DateField()
    status = choice("Draft", "Active", "Paused", "Completed", "Archived")
    exercise = choice(*MOVEMENTS)
    side = choice("Left", "Right")
    reps = forms.IntegerField(min_value=1, max_value=100)
    sets = forms.IntegerField(min_value=1, max_value=10)
    origin = forms.FloatField(min_value=0, max_value=180)
    target = forms.FloatField(min_value=0, max_value=180)
    hold = forms.FloatField(min_value=0, max_value=600, required=False)
    formLimit = forms.FloatField(min_value=0.1, max_value=180, required=False)
    trunkLimit = forms.FloatField(min_value=0.1, max_value=180, required=False)
    speed = forms.FloatField(min_value=1, max_value=2000, required=False)
    instructions = note()
    restrictions = note()


class Review(forms.Form):
    outcome = choice("Reviewed", "Approved", "Needs follow-up")
    followUp = forms.CharField(required=False, max_length=1000)
    notes = forms.CharField(max_length=1500)


def number(v, upper):
    if type(v) not in (int, float) or not 0 <= v <= upper:
        raise ValueError
    return v


def tracking_stats(raw, count):
    if not isinstance(raw, dict) or not isinstance(raw.get("excluded"), dict):
        raise ValueError
    frames = number(raw["frames"], 10_000_000)
    breaks = number(raw["interruptions"], frames)
    allowed = {"absent", "crowd", "hidden", "outside", "short", "jump", "gap", "recovering"}
    excluded = raw["excluded"]
    if set(excluded) - allowed or type(frames) is not int or type(breaks) is not int:
        raise ValueError
    if any(type(n) is not int or not 0 < n <= frames for n in excluded.values()):
        raise ValueError
    skipped = sum(excluded.values())
    if (bool(skipped) != bool(breaks) or breaks > skipped or
            breaks > frames - skipped + 1 or frames - skipped < 3 * count):
        raise ValueError
    return dict(frames=frames, excluded=excluded, interruptions=breaks)


def measurement(d, plan):
    duration = number(d["seconds"], 86400)
    lost = number(d["lost"], duration)
    partial = number(d["partial"], 10000)
    reps = d["events"]
    if not isinstance(reps, list) or len(reps) > plan["sets"] * plan["reps"] or not duration:
        raise ValueError
    started, ended = (datetime.fromisoformat(d[k]) for k in ("started", "ended"))
    if not started.tzinfo or not ended.tzinfo or (ended - started).total_seconds() + .05 < duration:
        raise ValueError
    if type(partial) is not int:
        raise ValueError
    tracking = tracking_stats(d["tracking"], len(reps)) if "tracking" in d else None
    end = 0
    occupied = 0
    cleaned = []
    for r in reps:
        row = {k: number(r[k], limit) for k, limit in dict(
            min=180, max=180, peak=50000, mean=50000, out=duration,
            hold=duration, back=duration, at=duration).items()}
        elapsed = row["out"] + row["hold"] + row["back"]
        if (row["at"] - end + 0.001 < elapsed or row["hold"] < (plan["hold"] or 0)
                or row["min"] > min(plan["origin"], plan["target"])
                or row["max"] < max(plan["origin"], plan["target"])
                or row["mean"] > row["peak"] or row["hold"] < .1 or not row["out"] or not row["back"]):
            raise ValueError
        occupied += elapsed
        if tracking is not None:
            if "formChange" in r:
                row["formChange"] = None if r["formChange"] is None else number(r["formChange"], 180)
            row["trunk"] = None if r.get("trunk") is None else number(r["trunk"], 180)
        end = row["at"]
        cleaned.append(row)
    if occupied + lost > duration + .01:
        raise ValueError
    extra = {}
    algorithm = "2D v2" if tracking is not None else "2D v1"
    if "counterVersion" in d:
        if type(d["counterVersion"]) is not int or d["counterVersion"] not in (3, 4, 5, 6, 7) or tracking is None:
            raise ValueError
        extra["counterVersion"] = d["counterVersion"]
        algorithm = f"2D v{d['counterVersion']}"
    if extra.get("counterVersion") in (5, 6, 7):
        dual = extra["counterVersion"] >= 6
        keys = {"form", "torso", "unseen"}
        if dual:
            keys.update({"extra", "both", "movement"})
        posture = d["tracking"].get("posture")
        if (not isinstance(posture, dict) or set(posture) != keys
                or any(type(n) is not int or n < 0 for n in posture.values())
                or sum(posture.values()) > partial):
            raise ValueError
        tracking["posture"] = posture
        for r, row in zip(reps, cleaned):
            if dual:
                drift = plan["exercise"] in {"standUp","squat","chairSquat","wallSlide","hipLift","march","wallWalk"}
                limit = 5 if drift else (plan.get("formLimit") or 15)
                row["extraChange"] = number(r.get("extraChange"), limit)
            if row.get("formChange") is None or row["formChange"] > (plan.get("formLimit") or 15):
                raise ValueError
            if plan.get("trunkLimit") and (row["trunk"] is None or row["trunk"] > plan["trunkLimit"]):
                raise ValueError
    if "calibration" in d:
        baseline = d["calibration"]
        if not isinstance(baseline, dict) or set(baseline) != {"angle", "spread", "frames"}:
            raise ValueError
        frames = baseline["frames"]
        if type(frames) is not int or not 5 <= frames <= 160:
            raise ValueError
        extra["calibration"] = dict(angle=number(baseline["angle"], 180),
                                    spread=number(baseline["spread"], 5), frames=frames)
    return dict(**extra, tracking=tracking, started=started.isoformat(), ended=ended.isoformat(), events=cleaned, seconds=duration, lost=lost, partial=partial,
                comment=str(d.get("comment", ""))[:1000], model="Pose Lite 1",
                algorithm=algorithm, completed=len(reps) == plan["sets"] * plan["reps"])


@never_cache
@ensure_csrf_cookie
@require_http_methods(["GET", "POST"])
def api(request, action):
    try:
        with transaction.atomic():
            d = json.loads(request.body or b"{}")
            if not isinstance(d, dict):
                raise ValueError
            response = dispatch(request, action, d)
            if action == "state" and response.status_code == 200 and getattr(settings, "PM_CONNECTED", False):
                response["X-Physio-Clinic"] = "connected"
                if request.user.is_authenticated:
                    set_response_etag(response)
                    return get_conditional_response(request, etag=response["ETag"], response=response)
            return response
    except (ValueError, KeyError, TypeError, OverflowError, IntegrityError):
        return error("Invalid or duplicate record. Refresh and check the values.")


def dispatch(request, action, d):
    user = request.user
    if (request.method == "GET") != (action in ("state", "report")):
        return error("Method unavailable", 405)
    if action == "activate":
        return portal.activate(request, d)
    if action == "login":
        key = "attempts:" + request.META["REMOTE_ADDR"]
        if cache.get(key, 0) >= 8:
            return error("Try again in five minutes", 429)
        account = authenticate(request, username=str(d["username"]), password=str(d["password"]))
        if not account or not (
                (account.is_staff and account.is_superuser)
                or (account.is_doctor and getattr(getattr(account, "doctorprofile", None), "hospital_id", None))
                or portal.current_grant(account)) :
            cache.add(key, 0, 300)
            cache.incr(key)
            Audit.objects.create(action="failed login")
            return error("Check your sign-in details", 401)
        login(request, account)
        Audit.objects.create(actor=account, action="login")
        return JsonResponse({})
    if action == "logout":
        logout(request)
        return JsonResponse({})
    if not user.is_authenticated:
        return JsonResponse({"user": None}) if action == "state" else error("Sign in", 401)
    if action in ("session", "draft") and d.get("account", user.username) != user.username:
        return error("Sign back in to the original account.", 401)
    if user.is_superuser and action == "state":
        return JsonResponse(dict(user=user.username, admin=True))
    if not user.is_staff:
        grant = portal.current_grant(user)
        if not grant:
            logout(request)
            return error("Patient access has ended.", 403)
        if action == "state":
            return portal.patient_state(grant)
        if action not in ("session", "draft"):
            return error("Patient accounts can only submit assigned sessions.", 403)
        p = get_object_or_404(PatientProfile.objects.select_for_update(), pk=grant.patient_id)
        if not portal.current_grant(user):
            return error("Patient access has ended.", 403)
        if d.get("patient") != p.pk:
            return error("This patient is not assigned to your account.", 403)
        parent = get_object_or_404(Entry, pk=int(d["parent"]), patient=p,
                                   kind="plan", author=grant.doctor.user)
        return save_session(p, user, parent, d, action)
    doctor = getattr(user, "doctorprofile", None)
    if not user.is_doctor or not doctor or not doctor.hospital_id:
        return error("Requires a therapist assigned to a clinic", 403)
    patients = PatientProfile.objects.filter(doctor=doctor, hospital=doctor.hospital)
    if action == "state":
        return JsonResponse(dict(user=user.username, clinic=doctor.hospital.name,
            patients=[dict({"name": p.user.get_full_name() or p.user.username, "area": "", "consent": "Pending"}, id=p.pk, archived=p.archived, portalStatus=portal.status(p), **p.details) for p in patients.select_related("user", "portalaccess__doctor__user", "portalaccess__patient__user").order_by("-pk")],
            entries=list(Entry.objects.filter(patient__in=patients).order_by("-pk").values(
                "id", "patient_id", "kind", "created", "parent_id", "data", "author__username"))))
    if action in ("invite", "revoke"):
        p = get_object_or_404(patients.select_for_update(), pk=int(d["patient"]))
        return portal.manage(p, user, action)
    if action == "report":
        p = get_object_or_404(patients, pk=int(request.GET["patient"]))
        Audit.objects.create(actor=user, action=action, subject=p.pk)
        return report(p)
    if action not in ("patient", "archive", "assessment", "plan", "session", "draft", "review"):
        return error("Unknown command")
    p = None
    if action != "patient" or d.get("patient"):
        p = get_object_or_404(patients.select_for_update(), pk=int(d["patient"]))
    parent = None
    token = None
    if action == "archive":
        p.archived = not p.archived
        if p.archived:
            portal.revoke(p, user)
        p.save(update_fields=["archived"])
        data = {"archived": p.archived}
    else:
        if p and p.archived:
            return error("Restore patient first")
        if action in ("session", "draft", "review") or (action == "plan" and d.get("parent")):
            parent = get_object_or_404(Entry, pk=int(d["parent"]), patient=p,
                                       kind="session" if action == "review" else "plan")
            if action != "review" and Entry.objects.filter(parent=parent, kind="plan").exists():
                return error("Plan changed. Refresh before continuing.")
        if action in ("session", "draft"):
            return save_session(p, user, parent, d, action)
        else:
            form = dict(patient=Patient, assessment=Assessment, plan=Plan, review=Review)[action](d)
            if not form.is_valid():
                return error(form.errors.as_text())
            data = json.loads(json.dumps(form.cleaned_data, default=str))
        if action == "patient":
            if data["dob"] > date.today().isoformat():
                return error("Birth date must not be in the future")
            if not p:
                account = User.objects.create_user(uuid4().hex, password=None, is_active=False)
                p = PatientProfile(user=account, doctor=doctor, hospital=doctor.hospital)
            p.user.first_name = data["name"]
            p.user.save()
            if data["consent"] != "Granted":
                portal.revoke(p, user)
            p.details = data
            p.date_of_birth = data["dob"]
            p.save()
        if action == "plan":
            return save_plan(p, user, parent, data, d)
    entry = Entry.objects.create(patient=p, author=user, kind=action, data=data,
                                 parent=parent, token=token)
    Audit.objects.create(actor=user, action=action, subject=p.pk)
    return JsonResponse({"patient": p.pk, "id": entry.pk})

def save_plan(patient, user, parent, first, payload):
    # One immutable entry per movement keeps session links stable across revisions.
    if parent and parent.data.get("retired"):
        return error("This movement has been removed.")
    extras = payload.get("additional", [])
    if not isinstance(extras, list) or len(extras) > 8:
        return error("Choose up to nine movements per plan.")
    previous = {}
    if parent and parent.data.get("bundle"):
        if parent.data["position"] != 1 or "additional" not in payload:
            return error("Open the full plan before revising it.")
        previous = {e.pk: e for e in Entry.objects.filter(
            patient=patient, kind="plan", data__bundle=parent.data["bundle"]
        ).exclude(pk=parent.pk)}
    shared = {k: first[k] for k in ("name", "goals", "start", "review", "status", "weekdays")}
    rows = [(first, parent)]
    for index, item in enumerate(extras, 2):
        if not isinstance(item, dict):
            return error("Invalid exercise.")
        prior = None
        if "id" in item:
            key = item["id"]
            if type(key) is not int or key not in previous:
                return error("Exercise does not belong to this revision.")
            prior = previous.pop(key)
        form = Plan({**item, **shared})
        if not form.is_valid():
            return error(f"Exercise {index} · {form.errors.as_text()}")
        rows.append((json.loads(json.dumps(form.cleaned_data, default=str)), prior))
    version = parent.data["version"] + 1 if parent else 1
    bundle = uuid4().hex
    seen = set()
    for index, (data, _) in enumerate(rows, 1):
        movement = (data["exercise"], data["side"])
        if movement in seen:
            return error(f"Exercise {index} repeats a movement on the same side.")
        seen.add(movement)
        direction = MOVEMENTS[data["exercise"]][1]
        if (data["target"] - data["origin"]) * direction < 5 or data["review"] < data["start"]:
            return error(f"Exercise {index} · Check dates and direction. Separate thresholds by at least 5°.")
        data.update(version=version, template=1, position=index, total=len(rows))
        if len(rows) > 1:
            data["bundle"] = bundle
    for prior in previous.values():
        Entry.objects.create(patient=patient, author=user, kind="plan", parent=prior,
            data={**prior.data, "status": "Archived", "retired": True, "bundle": None, "version": version})
    for data, prior in reversed(rows):
        entry = Entry.objects.create(patient=patient, author=user, kind="plan", data=data, parent=prior)
    Audit.objects.create(actor=user, action="plan", subject=patient.pk)
    return JsonResponse({"patient": patient.pk, "id": entry.pk})


def preserves_progress(previous, values):
    return (previous["started"] == values["started"]
            and previous["events"] == values["events"][:len(previous["events"])]
            and all(values[k] >= previous[k] for k in ("seconds", "partial", "lost"))
            and (values.get("tracking") or {}).get("frames", 0)
            >= (previous.get("tracking") or {}).get("frames", 0))


def save_session(patient, actor, parent, payload, action):
    if (patient.archived or patient.details.get("consent") != "Granted"
            or parent.data["status"] != "Active"
            or parent.data["start"] > date.today().isoformat()):
        return error("Requires consent and an active plan")
    if Entry.objects.filter(parent=parent, kind="plan").exists():
        return error("Plan changed. Refresh before continuing.")
    drafts = SessionDraft.objects.filter(author=actor, plan=parent)
    if action == "draft":
        SessionDraft.objects.filter(created__lt=timezone.now() - timedelta(hours=24)).delete()
        if payload["op"] == "read":
            draft = drafts.first()
            return JsonResponse({"draft": dict(draft.data, token=str(draft.token)) if draft else None})
        token = UUID(str(payload["token"]))
        if payload["op"] == "discard":
            drafts.filter(token=token).delete()
            return JsonResponse({})
        if payload["op"] not in ("progress", "keep") or Entry.objects.filter(token=token).exists():
            return error("Check history before continuing.", 409)
        values = measurement(payload, parent.data)
        if values["tracking"] is None:
            values.pop("tracking")
        values["comment"] = ""
        if payload["op"] == "progress":
            if not values.get("tracking"):
                raise ValueError
            values["paused"] = True
        draft, created = SessionDraft.objects.get_or_create(
            author=actor, plan=parent, defaults={"token": token, "data": values})
        if not created and (draft.token != token or draft.data != values):
            previous = draft.data
            if (draft.token != token or not previous.get("paused")
                    or not preserves_progress(previous, values)):
                return error("Another summary is waiting for review.", 409)
            updated = drafts.filter(pk=draft.pk, token=token, data=previous).update(
                data=values, created=timezone.now())
            if not updated:
                return error("Progress changed. Reopen the exercise.", 409)
        return JsonResponse({})
    data = measurement(payload, parent.data)
    data["source"] = "Therapist" if actor.is_staff else "Patient portal"
    for field, minimum, maximum in (("pain", 0, 10), ("difficulty", 1, 5)):
        if field not in payload:
            continue
        value = payload[field]
        if actor.is_staff or type(value) is not int or not minimum <= value <= maximum:
            return error("Invalid patient rating.")
        data[field] = value
    token = UUID(str(payload["token"]))
    existing = Entry.objects.filter(token=token, patient=patient, author=actor,
                                    parent=parent, kind="session").first()
    if existing:
        if existing.data != data:
            return error("Session already saved with different details. Check history.", 409)
        return JsonResponse({"patient": patient.pk, "id": existing.pk})
    current = drafts.select_for_update().filter(token=token).first()
    if current and not preserves_progress(current.data, data):
        return error("Newer progress exists. Reopen the exercise to review it.", 409)
    entry = Entry.objects.create(patient=patient, author=actor, kind="session", data=data,
                                 parent=parent, token=token)
    drafts.filter(token=token).delete()
    Audit.objects.create(actor=actor, action="session", subject=patient.pk)
    return JsonResponse({"patient": patient.pk, "id": entry.pk})

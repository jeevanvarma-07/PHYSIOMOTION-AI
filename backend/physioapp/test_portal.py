from datetime import datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

from django.core.cache import cache
from django.test import Client, TestCase

from .models import Audit, DoctorProfile, Entry, Hospital, PatientProfile, User


class PortalTests(TestCase):
    def setUp(self):
        cache.clear()
        owner = User.objects.create_superuser("owner")
        clinic = Hospital.objects.create(name="Synthetic clinic", admin=owner)
        self.therapist = User.objects.create_user("staff", is_staff=True)
        self.doctor = DoctorProfile.objects.create(user=self.therapist, hospital=clinic)
        self.client.force_login(self.therapist)
        self.patient = Client()
        self.ids = []
        self.plans = []
        for name in ("Example A", "Example B"):
            pid = self.post("patient", name=name, dob="1990-01-01", consent="Granted",
                            area="Knee", notes="PRIVATE CHART").json()["patient"]
            self.ids.append(pid)
            plan = self.post("plan", patient=pid, name="Assigned " + name, goals="PRIVATE GOAL",
                             exercise="knee", side="Left", reps=2, sets=1, origin=90, target=140,
                             instructions="Demo only", formLimit=8, status="Active", start="2020-01-01",
                             review="2030-01-01").json()["id"]
            self.plans.append(plan)
        self.pid = self.ids[0]
        self.password = uuid4().hex
        self.invite = self.post("invite", patient=self.pid).json()

    def post(self, action, **data):
        return self.client.post("/api/" + action, data, content_type="application/json")

    def send(self, action, **data):
        return self.patient.post("/api/" + action, data, content_type="application/json")

    def activate(self):
        self.assertEqual(self.send("activate", **self.invite, password=self.password).status_code, 200)

    def test_invitation_lifecycle(self):
        old = self.invite
        self.invite = self.post("invite", patient=self.pid).json()
        self.assertEqual(self.send("activate", **old, password=self.password).status_code, 400)
        self.assertEqual(self.send("activate", **self.invite, password="short").status_code, 400)
        self.activate()
        self.assertEqual(self.post("invite", patient=self.pid).status_code, 403)
        self.send("logout")
        self.assertEqual(self.send("activate", **self.invite, password=self.password).status_code, 400)
        self.assertEqual(self.send("login", username=self.invite["username"], password=self.password).status_code, 200)
        self.assertEqual(self.post("revoke", patient=self.pid).status_code, 200)
        self.assertIsNone(self.patient.get("/api/state").json()["user"])
        self.assertEqual(self.send("login", username=self.invite["username"], password=self.password).status_code, 401)
        self.assertTrue(Audit.objects.filter(action="portal revoked", subject=self.pid).exists())

    def test_expiry_and_csrf(self):
        browser = Client(enforce_csrf_checks=True)
        self.assertEqual(browser.post("/api/activate", self.invite, content_type="application/json").status_code, 403)
        with patch("django.contrib.auth.tokens.default_token_generator._now",
                   return_value=datetime.now()+timedelta(minutes=16)):
            self.assertEqual(self.send("activate", **self.invite, password=self.password).status_code, 400)

    def test_scope_and_session(self):
        self.activate()
        self.post("assessment", patient=self.pid, area="Knee", notes="PRIVATE ASSESSMENT")
        response = self.patient.get("/api/state")
        self.assertEqual([p["id"] for p in response.json()["assignments"]], self.plans[:1])
        self.assertEqual(response.json()["assignments"][0]["data"]["formLimit"], 8)
        for secret in ("PRIVATE", "Example B", self.invite["code"]):
            self.assertNotContains(response, secret)
        for action in ("invite", "revoke", "patient", "assessment", "archive", "plan", "review"):
            self.assertEqual(self.send(action, patient=self.pid).status_code, 403)
        self.assertEqual(self.patient.get("/api/report?patient=" + str(self.pid)).status_code, 403)
        result = dict(token=str(uuid4()), seconds=4, lost=0, partial=1, events=[],
                      started="2026-01-01T00:00:00Z", ended="2026-01-01T00:00:04Z",
                      source="Therapist", completed=True)
        self.assertEqual(self.send("session", patient=self.ids[1], parent=self.plans[1], **result).status_code, 403)
        self.assertEqual(self.send("session", patient=self.pid, parent=self.plans[1], **result).status_code, 404)
        scope = dict(patient=self.pid, parent=self.plans[0])
        self.assertEqual(self.send("draft", op="read", patient=self.ids[1], parent=self.plans[1]).status_code, 403)
        self.assertEqual(self.send("draft", op="keep", comment="PRIVATE", **scope, **result).status_code, 200)
        self.assertIsNone(self.post("draft", op="read", **scope).json()["draft"])
        self.assertNotContains(self.send("draft", op="read", **scope), "PRIVATE")
        self.send("draft", op="discard", **scope, token=result["token"])
        self.assertIsNone(self.send("draft", op="read", **scope).json()["draft"])
        for field, invalid in (("pain", -1), ("pain", 11), ("pain", False),
                               ("difficulty", 0), ("difficulty", 6), ("difficulty", 2.5)):
            self.assertEqual(self.send("session", **scope, **result, **{field: invalid}).status_code, 400)
        baseline = dict(angle=31.2, spread=1.5, frames=12)
        for bad in (dict(frames=4), dict(angle=181), dict(spread=6), dict(video="untrusted")):
            self.assertEqual(self.send("session", calibration={**baseline, **bad}, **scope, **result).status_code, 400)
        result.update(pain=0, difficulty=5, calibration=baseline)
        sid = self.send("session", **scope, **result).json()["id"]
        entry = Entry.objects.get(pk=sid)
        self.assertEqual(entry.data["calibration"], baseline)
        self.assertEqual(entry.author.username, self.invite["username"])
        self.assertEqual(entry.data["source"], "Patient portal")
        self.assertFalse(entry.data["completed"])
        self.post("review", patient=self.pid, parent=sid, outcome="Approved", notes="PRIVATE REVIEW")
        state = self.patient.get("/api/state")
        self.assertNotContains(state, "PRIVATE")
        self.assertEqual(len(state.json()["history"]), 1)
        row = state.json()["history"][0]
        self.assertEqual((row["pain"], row["difficulty"], state.json()["followUps"]), (0, 5, []))
        self.assertEqual(self.post("review", patient=self.pid, parent=sid, outcome="Reviewed",
                                   notes="PRIVATE", followUp="Check your appointment.").status_code, 200)
        updated = self.patient.get("/api/state")
        self.assertNotContains(updated, "PRIVATE")
        self.assertEqual(updated.json()["followUps"][0]["text"], "Check your appointment.")
        self.assertEqual(self.send("session", **scope, **dict(result, pain=4)).status_code, 409)
        plan = Entry.objects.get(pk=self.plans[0])
        Entry.objects.create(patient=plan.patient, kind="plan", parent=plan,
                             author=self.therapist, data=dict(plan.data, status="Paused"))
        self.assertFalse(self.patient.get("/api/state").json()["assignments"])
        self.assertEqual(self.send("session", patient=self.pid, parent=plan.id, **result).status_code, 400)

    def test_consent_and_archive_revoke(self):
        self.activate()
        self.post("patient", patient=self.pid, dob="1990-01-01", area="Knee", name="Example A", consent="Withdrawn")
        self.assertIsNone(self.patient.get("/api/state").json()["user"])
        self.assertEqual(self.post("invite", patient=self.pid).status_code, 403)
        invite = self.post("invite", patient=self.ids[1]).json()
        self.post("archive", patient=self.ids[1])
        self.post("archive", patient=self.ids[1])
        self.assertEqual(self.send("activate", **invite, password=self.password).status_code, 400)

    def test_clinic_and_therapist_boundary(self):
        self.activate()
        other = User.objects.create_user("other", is_staff=True)
        new_doctor = DoctorProfile.objects.create(user=other, hospital=self.doctor.hospital)
        self.client.force_login(other)
        self.assertEqual(self.post("invite", patient=self.pid).status_code, 404)
        self.assertEqual(self.post("revoke", patient=self.pid).status_code, 404)
        PatientProfile.objects.filter(pk=self.pid).update(doctor=new_doctor)
        self.assertEqual(self.patient.get("/api/state").status_code, 403)
        self.assertEqual(self.send("login", username=self.invite["username"], password=self.password).status_code, 401)

    def test_weekday_schedule(self):
        self.activate()
        payload = dict(Entry.objects.get(pk=self.plans[0]).data, patient=self.pid,
                       parent=self.plans[0])
        for invalid in ("0", "11", "8", "Mon"):
            payload["weekdays"] = invalid
            self.assertEqual(self.post("plan", **payload).status_code, 400)
        payload["weekdays"] = "741"
        response = self.post("plan", **payload)
        self.assertEqual(response.status_code, 200)
        assignments = self.patient.get("/api/state").json()["assignments"]
        self.assertEqual([a["data"]["weekdays"] for a in assignments], ["147"])
        self.assertFalse(Entry.objects.get(pk=self.plans[0]).data["weekdays"])

    def test_plan_bundle_revision_and_removal(self):
        self.activate()
        original = Entry.objects.get(pk=self.plans[0])
        second = dict(exercise="elbow", side="Right", sets=2, reps=5, origin=150, target=160)
        payload = dict(original.data, patient=self.pid, parent=original.pk, additional=[second])
        self.assertEqual(self.post("plan", **payload).status_code, 400)
        self.assertFalse(Entry.objects.filter(parent=original).exists())
        second["target"] = 60
        second["id"] = self.plans[1]
        self.assertEqual(self.post("plan", **payload).status_code, 400)
        del second["id"]
        result = self.post("plan", **payload)
        self.assertEqual(result.status_code, 200)
        first, other = self.patient.get("/api/state").json()["assignments"]
        self.assertEqual(first["id"], result.json()["id"])
        self.assertEqual(other["data"]["target"], 60)
        self.assertEqual(other["data"]["version"], 2)
        self.assertNotIn("bundle", other["data"])
        payload.update(parent=other["id"], additional=[])
        self.assertEqual(self.post("plan", **payload).status_code, 400)
        payload.update(parent=first["id"])
        self.assertEqual(self.post("plan", **payload).status_code, 200)
        self.assertEqual(len(self.patient.get("/api/state").json()["assignments"]), 1)
        self.assertEqual(self.post("plan", **payload).status_code, 400)
        self.assertTrue(Entry.objects.get(parent_id=other["id"]).data["retired"])

    def test_attendance_has_own_scope_and_history_window(self):
        self.activate()
        for pk in self.plans:
            plan = Entry.objects.get(pk=pk)
            plan.data["weekdays"] = "1234567"
            plan.save()
            for i in range(32):
                session = Entry.objects.create(
                    patient=plan.patient, parent=plan, author=self.therapist, kind="session",
                    data=dict(started="2026-01-01T12:00:00Z", seconds=4,
                              events=[], notes="PRIVATE"))
            Entry.objects.filter(pk=session.pk).update(created=session.created - timedelta(days=20))
        state = self.patient.get("/api/state").json()
        self.assertEqual(len(state["history"]), 30)
        oldest = Entry.objects.filter(kind="session", parent_id=self.plans[0]).order_by("pk").first()
        self.assertNotIn(oldest.pk, [r["id"] for r in state["history"]])
        self.post("review", patient=self.pid, parent=oldest.pk, outcome="Reviewed",
                  notes="PRIVATE", followUp="New note about an older visit")
        current = self.patient.get("/api/state")
        self.assertNotContains(current, "PRIVATE")
        self.assertEqual(current.json()["followUps"][0]["text"], "New note about an older visit")
        self.assertEqual(len(state["attendance"]), 31)
        for row in state["attendance"]:
            self.assertEqual(set(row), {"plan", "saved", "reps"})
            self.assertEqual(row["plan"], self.plans[0])
            self.assertEqual(row["reps"], 0)

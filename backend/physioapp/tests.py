from uuid import uuid4
from django.test import TestCase, Client
from django.core.cache import cache
from .models import DoctorProfile, Hospital, User, Entry


class Workflow(TestCase):
    def setUp(self):
        cache.clear()
        self.admin = User.objects.create_superuser("admin", password="test-only")
        clinic = Hospital.objects.create(name="Test", admin=self.admin)
        self.user = User.objects.create_user("therapist", password="test-only", is_staff=True)
        self.doctor = DoctorProfile.objects.create(user=self.user, hospital=clinic)
        self.client.force_login(self.user)
        self.pid = self.post("patient", name="Test Person", area="Arm", dob="1990-01-01", consent="Granted").json()["patient"]

    def post(self, action, **values):
        return self.client.post("/api/" + action, values, content_type="application/json")

    def test_csrf_and_admin(self):
        c = Client(enforce_csrf_checks=True)
        self.assertEqual(c.post("/api/login").status_code, 403)
        c.get("/api/state")
        self.assertEqual(c.post("/api/login", {"username":"admin","password":"test-only"},
                         content_type="application/json", HTTP_X_CSRFTOKEN=c.cookies["csrftoken"].value).status_code, 200)
        self.assertTrue(c.get("/api/state").json()["admin"])
        self.assertEqual(c.get("/admin/").status_code, 200)
        self.assertEqual(self.client.get("/admin/").status_code, 302)

    def test_boundaries(self):
        other = User.objects.create_user("second", is_staff=True)
        profile = DoctorProfile.objects.create(user=other, hospital=self.doctor.hospital)
        self.client.force_login(other)
        for cross in (False, True):
            if cross:
                profile.hospital = Hospital.objects.create(name="Other", admin=other)
                profile.save()
            self.assertFalse(self.client.get("/api/state").json()["patients"])
            self.assertEqual(self.post("assessment", patient=self.pid, area="Leg").status_code, 404)
            self.assertEqual(self.client.get(f"/api/report?patient={self.pid}").status_code, 404)
        self.client.logout()
        self.assertEqual(self.post("archive", patient=self.pid).status_code, 401)

    def test_expanded_library(self):
        from .exercises import MOVEMENTS, FORM_CHECKS
        self.assertEqual(len(MOVEMENTS), 30)
        self.assertEqual(set(MOVEMENTS), set(FORM_CHECKS))
        for key, (_, sign) in MOVEMENTS.items():
            with self.subTest(exercise=key):
                result = self.post("plan", patient=self.pid, name="Library", goals="Test",
                                   start="2020-01-01", review="2030-01-01", status="Active",
                                   exercise=key, side="Right", origin=90, target=90+20*sign,
                                   sets=1, reps=2)
                self.assertEqual(result.status_code, 200)
        self.assertEqual(Entry.objects.filter(kind="plan", patient_id=self.pid).count(), 30)

    def test_exercise_library(self):
        increasing = ["knee", "elbowExtension", "shoulder", "armLift"]
        decreasing = ["elbow", "kneeCurl", "hipLift", "hipSide", "squat"]
        for side in ("Left", "Right"):
            movements = []
            for exercise in increasing + decreasing:
                start, target = (40, 80) if exercise in increasing else (165, 135)
                movement = dict(exercise=exercise, side=side, origin=start, target=target, sets=1, reps=2)
                shared = dict(patient=self.pid, name="Library", goals="Test",
                              start="2020-01-01", review="2030-01-01", status="Active")
                invalid = dict(movement, origin=target, target=start)
                self.assertEqual(self.post("plan", **shared, **invalid).status_code, 400)
                movements.append(movement)
            result = self.post("plan", **shared, **movements[0], additional=movements[1:])
            self.assertEqual(result.status_code, 200)
            self.assertEqual(Entry.objects.filter(kind="plan", data__side=side).count(), 9)
            self.assertEqual(self.post("plan", **shared, **movements[0], additional=movements).status_code, 400)

    def test_flow(self):
        self.assertEqual(self.post("assessment", patient=self.pid, area="Arm", angle=60).status_code, 200)
        data = dict(patient=self.pid, name="Test", goals="Test", start="2020-01-01",
            review="2030-01-01", exercise="elbow", side="Right", origin=140, target=60,
            sets=1, reps=1, status="Active")
        plan = self.post("plan", **data).json()["id"]
        result = dict(patient=self.pid, parent=plan, started="2026-01-01T12:00:00Z", ended="2026-01-01T12:00:05Z", seconds=5, lost=0, partial=0,
            token=str(uuid4()), events=[dict(min=50,max=150,peak=170,mean=70,out=1,hold=.5,back=1,at=4)])
        result["tracking"] = dict(frames=120, interruptions=1, excluded={"jump": 2})
        from .clinic import measurement
        for version in (3, 4):
            record = measurement(dict(result, counterVersion=version), dict(data, hold=0))
            self.assertEqual(record["algorithm"], f"2D v{version}")
            self.assertEqual(record["counterVersion"], version)
        for version in (True, 2, 5, "4"):
            with self.assertRaises(ValueError):
                measurement(dict(result, counterVersion=version), dict(data, hold=0))
        counts = dict(form=1, torso=0, unseen=0)
        checked = dict(result, counterVersion=5, partial=1, tracking=dict(result["tracking"], posture=counts))
        limits = dict(data, hold=0, formLimit=7, trunkLimit=10)
        for form, trunk in [(None, 0), (7.1, 0), (0, None), (0, 10.1)]:
            checked["events"] = [dict(result["events"][0], formChange=form, trunk=trunk)]
            with self.assertRaises(ValueError):
                measurement(checked, limits)
        checked["events"] = [dict(result["events"][0], formChange=7, trunk=10)]
        self.assertEqual(measurement(checked, limits)["algorithm"], "2D v5")
        with self.assertRaises(ValueError):
            measurement(dict(checked, partial=0), limits)
        dual = dict(checked, counterVersion=6, tracking=dict(checked["tracking"],
            posture=dict(counts, extra=0, both=0, movement=0)))
        for value in (None, True, 7.1):
            dual["events"] = [dict(checked["events"][0], extraChange=value)]
            with self.assertRaises(ValueError):
                measurement(dual, limits)
        dual["events"][0]["extraChange"] = 7
        self.assertEqual(measurement(dual, limits)["events"][0]["extraChange"], 7)
        self.assertEqual(measurement(dict(dual, counterVersion=7), limits)["algorithm"], "2D v7")
        with self.assertRaises(ValueError):
            measurement(dict(dual, counterVersion=7, events=checked["events"]), limits)
        with self.assertRaises(ValueError):
            measurement(dual, dict(limits, exercise="squat"))
        result["events"][0]["trunk"] = 12.4
        for invalid in (True, -1, 181, "20"):
            result["events"][0]["formChange"] = invalid
            self.assertEqual(self.post("session", **result).status_code, 400)
        result["events"][0]["formChange"] = 19.5
        for invalid in ({"frames": 1}, {"excluded": {"unknown": 1}}, {"interruptions": -1}):
            bad = dict(result, tracking={**result["tracking"], **invalid})
            self.assertEqual(self.post("session", **bad).status_code, 400)
        scope = dict(patient=self.pid, parent=plan)
        progress = dict(result, seconds=2, events=[])
        self.assertEqual(self.post("draft", op="progress", **progress).status_code, 200)
        self.assertTrue(self.post("draft", op="read", **scope).json()["draft"]["paused"])
        self.assertEqual(self.post("draft", op="progress", **result).status_code, 200)
        self.assertEqual(self.post("draft", op="progress", **progress).status_code, 409)
        self.assertEqual(self.post("session", **progress).status_code, 409)
        self.assertEqual(self.post("draft", op="keep", **result).status_code, 200)
        self.assertEqual(self.post("draft", op="progress", **result).status_code, 409)
        restored = self.post("draft", op="read", **scope).json()["draft"]
        self.assertEqual(restored["token"], result["token"])
        self.assertEqual(self.post("draft", op="keep", **dict(result, token=str(uuid4()))).status_code, 409)
        sid = self.post("session", **scope, **restored).json()["id"]
        self.assertIsNone(self.post("draft", op="read", **scope).json()["draft"])
        saved = Entry.objects.get(pk=sid).data
        self.assertEqual(saved["algorithm"], "2D v2")
        self.assertEqual(saved["events"][0]["formChange"], 19.5)
        self.assertEqual(saved["events"][0]["trunk"], 12.4)
        self.assertEqual(saved["tracking"]["excluded"], {"jump": 2})
        self.assertEqual(self.post("session", **result).json()["id"], sid)
        self.assertEqual(self.post("session", **result, comment="Different").status_code, 409)
        self.assertEqual(self.post("session", **result, account="other").status_code, 401)
        self.assertEqual(Entry.objects.filter(token=result["token"]).count(), 1)
        self.assertEqual(self.post("review", parent=sid, patient=self.pid, outcome="Approved", notes="Test").status_code, 200)
        self.assertEqual(self.post("plan", parent=plan, **dict(data, target=55)).status_code, 200)
        self.assertEqual(Entry.objects.get(pk=sid).parent.data["target"], 60)
        self.assertEqual(self.post("session", **dict(result, token=str(uuid4()))).status_code, 400)
        pdf = self.client.get(f"/api/report?patient={self.pid}")
        self.assertTrue(b"".join(pdf.streaming_content).startswith(b"%PDF"))

    def test_limit(self):
        cache.set("attempts:127.0.0.1", 8)
        self.assertEqual(self.post("login").status_code, 429)


    def test_archive_and_consent(self):
        plan = self.post("plan", patient=self.pid, name="Test", goals="Test",
            start="2020-01-01", review="2030-01-01", exercise="knee", side="Left",
            origin=65, target=120, sets=1, reps=2, status="Active").json()["id"]
        self.assertEqual(self.post("patient", patient=self.pid, name="Test Person",
            area="Knee", dob="1990-01-01", consent="Withdrawn").status_code, 200)
        blocked = self.post("session", patient=self.pid, parent=plan)
        self.assertContains(blocked, "Requires consent", status_code=400)
        self.assertEqual(self.post("archive", patient=self.pid).status_code, 200)
        self.assertEqual(self.post("assessment", patient=self.pid, area="Arm").status_code, 400)
        self.assertFalse(Entry.objects.filter(kind="session").exists())

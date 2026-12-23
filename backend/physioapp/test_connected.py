from io import StringIO
from secrets import token_hex
from unittest.mock import patch
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings, RequestFactory
from .connected import ClientAddress
from .models import Hospital, User, DoctorProfile

class ConnectedTests(TestCase):
    def setUp(self):
        self.password = token_hex(16)
        with patch("physioapp.management.commands.create_clinic.getpass",return_value=self.password):
            call_command("create_clinic","Sync clinic","syncstaff",stdout=StringIO())
        self.assertTrue(self.client.login(username="syncstaff",password=self.password))

    def test_setup_is_scoped_and_repeat_safe(self):
        self.assertEqual(DoctorProfile.objects.get().hospital.name, "Sync clinic")
        self.assertFalse(Hospital.objects.get().admin.is_active)
        self.assertFalse(User.objects.get(username="syncstaff").is_superuser)
        with self.assertRaises(CommandError):
            call_command("create_clinic","Sync clinic","other")
        self.assertEqual(User.objects.count(),2)
        self.assertNotIn("X-Physio-Clinic",self.client.get("/api/state"))

    @override_settings(PM_CONNECTED=True)
    def test_conditional_refresh_checks_identity_first(self):
        initial=self.client.get("/api/state")
        self.assertEqual(initial["X-Physio-Clinic"],"connected")
        headers={"HTTP_IF_NONE_MATCH":initial["ETag"]}
        self.assertEqual(self.client.get("/api/state",**headers).status_code,304)
        result=self.client.post("/api/patient",dict(name="Fictional",area="Arm",dob="1991-01-01",consent="Granted"),content_type="application/json")
        self.assertEqual(result.status_code,200)
        updated=self.client.get("/api/state",**headers)
        self.assertEqual(updated.status_code,200)
        self.assertNotEqual(updated["ETag"],initial["ETag"])
        self.client.logout()
        self.assertIsNone(self.client.get("/api/state",HTTP_IF_NONE_MATCH=updated["ETag"]).json()["user"])

    def test_proxy_requires_single_address(self):
        proxy=ClientAddress(lambda request: request.META["REMOTE_ADDR"])
        factory=RequestFactory()
        self.assertEqual(proxy(factory.get("/")).status_code,400)
        self.assertEqual(proxy(factory.get("/",HTTP_X_REAL_IP="192.0.2.1")),"192.0.2.1")

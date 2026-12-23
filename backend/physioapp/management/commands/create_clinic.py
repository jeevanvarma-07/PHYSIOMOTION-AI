from getpass import getpass
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_slug
from django.db import transaction
from physioapp.models import Hospital, DoctorProfile, User

class Command(BaseCommand):
    help = "Create an isolated clinic with one therapist. Passwords are entered privately."

    def add_arguments(self, parser):
        parser.add_argument("clinic")
        parser.add_argument("therapist")

    @transaction.atomic
    def handle(self, *args, **kwargs):
        name = kwargs["clinic"].strip()
        login = kwargs["therapist"].strip()
        if not 1 <= len(name) <= 80 or not 1 <= len(login) <= 100:
            raise CommandError("Check clinic name and username lengths.")
        try:
            validate_slug(login)
        except ValidationError:
            raise CommandError("Use letters, numbers, underscores or hyphens for the username.")
        if Hospital.objects.filter(name=name).exists() or User.objects.filter(username__in=[login,login+"-owner"]).exists():
            raise CommandError("Clinic or username already exists.")
        user = User(username=login,is_staff=True)
        password = getpass("Therapist password (12-128 characters): ")
        if not 12 <= len(password) <= 128 or password != getpass("Confirm password: "):
            raise CommandError("Check password length and confirmation.")
        try:
            validate_password(password,user)
        except ValidationError as exc:
            raise CommandError(" ".join(exc.messages))
        user.set_password(password)
        user.save()
        owner = User.objects.create_user(login+"-owner",password=None,is_active=False)
        hospital = Hospital.objects.create(name=name,admin=owner)
        DoctorProfile.objects.create(user=user,hospital=hospital)
        self.stdout.write("Clinic ready. Sign in with the therapist username.")

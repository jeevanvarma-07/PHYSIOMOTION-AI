from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import FileResponse, HttpResponse
from django.middleware.csrf import get_token
from django.shortcuts import redirect
from django.urls import path
from django.utils.html import format_html
from django.views.decorators.cache import never_cache
from physioapp.models import Hospital, User, DoctorProfile, PatientProfile, Entry
from physioapp.urls import urlpatterns as base

@transaction.atomic
def seed(password,admin_password):
    if User.objects.exists():
        return
    for value in (password,admin_password):
        if not 12 <= len(value) <= 128:
            raise ValidationError("Use 12 to 128 characters for each password.")
        validate_password(value)
    if password==admin_password:
        raise ValidationError("Use a different password for each account.")
    owner=User.objects.create_superuser("demo.admin",password=admin_password)
    staff=User.objects.create_user("demo.therapist",password=password,is_staff=True)
    clinic=Hospital.objects.create(admin=owner,name="Demo clinic")
    doctor=DoctorProfile.objects.create(hospital=clinic,user=staff)
    person=User.objects.create_user("synthetic.001",first_name="Sample Patient",is_active=False)
    patient=PatientProfile.objects.create(user=person,hospital=clinic,doctor=doctor,
        details=dict(name="Sample Patient",area="Knee",dob="1990-01-01",consent="Granted"))
    Entry.objects.create(patient=patient,author=staff,kind="plan",data=dict(
        name="Synthetic test only",goals="Verify counters",start="2025-01-01",review="2030-01-01",
        exercise="knee",side="Left",status="Active",origin=100,target=145,reps=2,sets=1,
        hold=0,speed=None,version=1,template=1))

@never_cache
def home(request):
    if User.objects.exists():
        return FileResponse(open(settings.WHITENOISE_ROOT/"index.html","rb"))
    error=""
    if request.method=="POST":
        try:
            seed(request.POST.get("therapist",""),request.POST.get("admin",""))
            return redirect("/")
        except ValidationError as exc:
            error=" ".join(exc.messages)
    return HttpResponse(format_html((settings.WHITENOISE_ROOT/"onboarding.html").read_text(),get_token(request),error))

urlpatterns=[path("",home),*base[1:]]

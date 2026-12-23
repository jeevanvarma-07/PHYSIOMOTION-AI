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
from physioapp.models import Hospital, User, DoctorProfile
from physioapp.urls import urlpatterns as base

@transaction.atomic
def seed(password,admin_password,clinic_name):
    if User.objects.exists():
        return
    clinic_name = clinic_name.strip()
    if not 1 <= len(clinic_name) <= 80:
        raise ValidationError("Enter a clinic name of up to 80 characters.")
    for value in (password,admin_password):
        if not 12 <= len(value) <= 128:
            raise ValidationError("Use 12 to 128 characters for each password.")
        validate_password(value)
    if password==admin_password:
        raise ValidationError("Use a different password for each account.")
    owner=User.objects.create_superuser("admin",password=admin_password)
    staff=User.objects.create_user("therapist",password=password,is_staff=True)
    clinic=Hospital.objects.create(admin=owner,name=clinic_name)
    DoctorProfile.objects.create(hospital=clinic,user=staff)

@never_cache
def home(request):
    if User.objects.exists():
        return FileResponse(open(settings.WHITENOISE_ROOT/"index.html","rb"))
    error=""
    if request.method=="POST":
        try:
            seed(request.POST.get("therapist",""),request.POST.get("admin",""),request.POST.get("clinic",""))
            return redirect("/")
        except ValidationError as exc:
            error=" ".join(exc.messages)
    return HttpResponse(format_html((settings.WHITENOISE_ROOT/"onboarding.html").read_text(),"open" if error else "",get_token(request),error))

urlpatterns=[path("",home),*base[1:]]

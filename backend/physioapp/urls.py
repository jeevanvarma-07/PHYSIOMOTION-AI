from django.contrib import admin
from django.urls import path
from django.http import FileResponse
from django.conf import settings
from .clinic import api

from django.shortcuts import redirect

admin.site.login = lambda request, **kwargs: redirect("/")
urlpatterns = [
    path("", lambda r: FileResponse(open(settings.WHITENOISE_ROOT / "index.html", "rb"))),
    path("api/<str:action>", api),
    path("admin/", admin.site.urls),
]

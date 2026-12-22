import os
from pathlib import Path
from physioapp.settings import *

BASE_DIR = Path(os.environ["PM_PRIVATE"])
DATABASES = {"default":{"ENGINE":"django.db.backends.sqlite3","NAME":BASE_DIR/"clinic.sqlite3"}}
INSTALLED_APPS = [app for app in INSTALLED_APPS if app not in ("corsheaders","channels")]
MIDDLEWARE = [m for m in MIDDLEWARE if "whitenoise" not in m]
ROOT_URLCONF = "phone_urls"
WHITENOISE_ROOT = Path(os.environ["PM_SITE"])
DEBUG = False
ALLOWED_HOSTS = ["127.0.0.1"]
USE_I18N = False
X_FRAME_OPTIONS = "DENY"

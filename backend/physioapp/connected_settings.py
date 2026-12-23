"""Settings only for the TLS-terminating clinic stack. Never used on the phone."""
from .settings import *
import re

PM_CONNECTED = True
if DEBUG or os.environ.get("PM_DEMO") == "1" or len(SECRET_KEY) < 50:
    raise ImproperlyConfigured("Disable debug and demo mode. Use a dedicated 50+ character secret.")
host = os.environ.get("CLINIC_HOST", "")
if not re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}", host):
    raise ImproperlyConfigured("CLINIC_HOST requires a DNS name without scheme or port.")
if DATABASES["default"]["ENGINE"] != "django.db.backends.postgresql":
    raise ImproperlyConfigured("The clinic service requires its own PostgreSQL database.")
ALLOWED_HOSTS = [host]
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = True
SESSION_COOKIE_NAME = "__Host-pm_session"
SECURE_SSL_REDIRECT = True
# Only Caddy is exposed. The app port must never be published.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_HSTS_SECONDS = 3600
SECURE_REFERRER_POLICY = "same-origin"
CACHES = {"default": {"BACKEND": "django.core.cache.backends.db.DatabaseCache",
                      "LOCATION": "clinic_cache"}}
MIDDLEWARE.insert(0, "physioapp.connected.ClientAddress")

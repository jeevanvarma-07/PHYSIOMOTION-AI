import os
import secrets
import threading
from pathlib import Path
from http.cookies import SimpleCookie
from wsgiref.simple_server import make_server, WSGIRequestHandler, WSGIServer
from socketserver import ThreadingMixIn

class Server(ThreadingMixIn, WSGIServer):
    daemon_threads = True

class Quiet(WSGIRequestHandler):
    def log_message(self, *args):
        pass

running = None

def start(private, site):
    global running
    if running:
        return running
    key = Path(private) / "django.key"
    if not key.exists():
        key.write_text(secrets.token_hex(48))
    os.environ.update(SECRET_KEY=key.read_text(), PM_PRIVATE=private, PM_SITE=site,
                      DJANGO_SETTINGS_MODULE="phone_settings")
    import sys, zipfile
    libs = Path(site).parent / "packages"
    if not (libs/"ready").exists():
        with zipfile.ZipFile(Path(site)/"libraries.zip") as bundle:
            bundle.extractall(libs)
        (libs/"ready").touch()
    sys.path.insert(0, str(libs))
    import django
    from django.core.wsgi import get_wsgi_application
    from django.core.management import call_command
    from whitenoise import WhiteNoise
    from django.contrib import admin
    import mimetypes
    mimetypes.add_type("application/wasm",".wasm")
    app = WhiteNoise(get_wsgi_application(), root=site, max_age=0)
    app.add_files(str(Path(admin.__file__).parent/"static"),prefix="static/")
    call_command("migrate", interactive=False, verbosity=0)
    token=secrets.token_hex(32)
    def private_app(env,respond):
        cookies=SimpleCookie()
        try:
            cookies.load(env.get("HTTP_COOKIE",""))
            allowed=secrets.compare_digest(cookies["pm_device"].value,token)
        except Exception:
            allowed=False
        if not allowed or env.get("HTTP_HOST")!=address or env.get("PATH_INFO")=="/libraries.zip":
            respond("403 Forbidden",[("Content-Type","text/plain")])
            return [b"Private application"]
        return app(env,respond)
    server=make_server("127.0.0.1",0,private_app,server_class=Server,handler_class=Quiet)
    address="127.0.0.1:"+str(server.server_port)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    running="http://"+address+"|"+token
    return running

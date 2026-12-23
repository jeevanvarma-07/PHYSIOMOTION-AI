"""Build the clinic transfer archive from a previously built Vite application."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256

root = Path(__file__).resolve().parents[1]
output = root / "PhysioMotion-Clinic.zip"
dist = root / "frontend/dist"
if sha256((dist / "pose.task").read_bytes()).hexdigest() != "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a":
    raise SystemExit("Check the pose model before packaging")
files = ["LICENSE","THIRD_PARTY_LICENSES.md","backend/manage.py","backend/local.lock",
         "backend/physioapp/management/commands/create_clinic.py",
         "frontend/dist/index.html","frontend/dist/mark.svg","frontend/dist/pose.task"]
files += ["deploy/"+name for name in ("README.md","Caddyfile","compose.yaml","Dockerfile","Dockerfile.dockerignore")]
files += ["backend/physioapp/"+name+".py" for name in (
    "__init__","admin","clinic","connected","connected_settings","exercises","models","portal","report","settings","urls","wsgi")]
for pattern in ("backend/physioapp/migrations/*.py","frontend/dist/assets/index-*.js",
                "frontend/dist/assets/index-*.css","frontend/dist/assets/ibm-plex-*.woff*",
                "frontend/dist/wasm/vision_*.js","frontend/dist/wasm/vision_*.wasm",
                "frontend/dist/movements/*.webp","frontend/dist/movements/*.mp4"):
    files.extend(p.relative_to(root).as_posix() for p in sorted(root.glob(pattern)))
if not any(b"Save and send report" in (root / f).read_bytes() for f in files if "/index-" in f and f.endswith(".js")):
    raise SystemExit("Rebuild the connected frontend")
with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
    for name in files:
        path = root / name
        if path.is_symlink() or not path.resolve().is_relative_to(root):
            raise ValueError(name)
        archive.write(path,name)
with ZipFile(output) as archive:
    assert archive.testzip() is None
    assert len([n for n in archive.namelist() if n.endswith(".mp4")]) == 30
    assert not any(n.endswith((".env",".p12",".dpapi",".sqlite3",".key",".pem")) for n in archive.namelist())
print(output,output.stat().st_size)

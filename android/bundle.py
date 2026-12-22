"""Stage pure Python dependencies only, never the desktop database or environment."""
from pathlib import Path
import sysconfig
import zipfile

site = Path(sysconfig.get_paths()["purelib"])
out = Path("app/build/generated/python-libraries")
out.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(out/"libraries.zip","w",zipfile.ZIP_DEFLATED) as archive:
    for name in ("django","dj_database_url","asgiref","sqlparse","reportlab","charset_normalizer","tzdata","whitenoise"):
        if not (site/name).is_dir():
            raise RuntimeError("Missing package "+name)
        for package in [site/name,*site.glob(name+"-*.dist-info")]:
            for path in package.rglob("*"):
                if path.suffix in {".pyd",".dll",".exe",".pyc"} or "__pycache__" in path.parts:
                    continue
                if name=="django" and "locale" in path.parts and path.suffix != ".py":
                    continue
                if path.is_file():
                    archive.write(path,path.relative_to(site))

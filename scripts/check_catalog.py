"""Compare the server, JavaScript, signed Android assets and clinic build."""
import json
from pathlib import Path
import runpy
import subprocess
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
server = runpy.run_path(str(root / "backend/physioapp/exercises.py"))
code = """
import {templates} from './src/motion.js';
import {checks} from './src/formCheck.js';
console.log(JSON.stringify({templates,checks}));
"""
client = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", code], cwd=root / "frontend"))
catalog = client["templates"]
assert len(catalog) == 30
assert catalog.keys() == server["MOVEMENTS"].keys() == server["FORM_CHECKS"].keys() == client["checks"].keys()
with ZipFile(root / "android/PhysioMotion.apk") as phone, ZipFile(root / "PhysioMotion-Clinic.zip") as clinic:
    for key, item in catalog.items():
        assert server["MOVEMENTS"][key] == (item["name"], item["sign"]), key
        assert client["checks"][key]["label"] == server["FORM_CHECKS"][key], key
        for ext in ("mp4", "webp"):
            asset = f"movements/{key}.{ext}"
            source = (root / "frontend/public" / asset).read_bytes()
            assert source and source == phone.read("assets/site/" + asset) == clinic.read("frontend/dist/" + asset), asset
print("PASS 30 movements, form rules and 60 matching guide files in both packages")

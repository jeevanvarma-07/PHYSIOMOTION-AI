import base64
import sqlite3
import sys
from pathlib import Path

source = sqlite3.connect(Path(sys.argv[1]).as_uri()+"?mode=ro", uri=True)
memory = sqlite3.connect(":memory:")
source.backup(memory)
memory.execute("delete from django_session")
memory.commit()
if memory.execute("pragma integrity_check").fetchone() != ("ok",):
    raise RuntimeError("Integrity check failed")
print(base64.b64encode(memory.serialize()).decode())

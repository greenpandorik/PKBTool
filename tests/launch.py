"""Start the packaged application without touching physical devices."""
import os
import subprocess
import sys
import urllib.request

with subprocess.Popen([sys.argv[1], "gui"], env={**os.environ, "PKB_NO_OPEN": "1"},
                      stdout=subprocess.PIPE) as app:
    try:
        line = app.stdout.readline().decode("utf-8")
        base, token = line.split()[-1].split("#")
        assert base.startswith("http://127.0.0.1:") and len(token)==48
        with urllib.request.urlopen(base, timeout=5) as response:
            html = response.read().decode()
            assert 'id="board"' in html and 'id="language"' in html
        req = urllib.request.Request(base+"quit", data=b"", headers={
            "X-PKB":token,"Origin":base.rstrip("/")})
        with urllib.request.urlopen(req,timeout=5) as response:
            assert response.read()==b"true"
        assert app.wait(timeout=5)==0
    finally:
        if app.poll() is None:
            app.kill()

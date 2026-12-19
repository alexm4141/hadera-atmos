#!/usr/bin/env python3
# ---------------------------------------------------------------------------
# HADERA / ATMOS — server control (phone home-screen shortcut backend)
#
# A tiny always-on control server the phone's browser can reach at
# http://localhost:5179. Home-screen URL shortcuts tap it to start/stop
# the Vite app server.
#
#   http://localhost:5179/        control panel (status + start/stop)
#   http://localhost:5179/start   one-tap start
#   http://localhost:5179/stop    one-tap stop
#   http://localhost:5179/status  JSON { running, url }
#
# Run with:  python3 atmos-control.py
# It stays up for as long as the OpenChamber container is alive.
# ---------------------------------------------------------------------------
import http.server
import socketserver
import subprocess
import urllib.request
import os

PROJECT = os.path.dirname(os.path.abspath(__file__))
APP_PORT = 5173
APP_URL = f"http://localhost:{APP_PORT}/"
CTRL_PORT = 5179
START_SH = os.path.join(PROJECT, "start.sh")
APP_LOG = "/tmp/opencode/atmos-app.log"

# Precise pattern for the Vite dev-server tree. All three members
# (npm run dev / sh -c vite / node …vite) contain this exact substring,
# and it is specific enough not to hit an unrelated process.
STOP_PATTERN = f"{APP_PORT} --strictPort"


def app_running():
    """True if the Vite app server answers on APP_PORT."""
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{APP_PORT}/", timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


def _pids_on_port(port):
    """PIDs listening on a TCP port, read straight from /proc (no external tools)."""
    port_hex = f"{port:04X}"
    inodes = set()
    for tcpfile in ("/proc/net/tcp", "/proc/net/tcp6"):
        try:
            with open(tcpfile) as f:
                lines = f.readlines()[1:]
        except OSError:
            continue
        for ln in lines:
            parts = ln.split()
            if len(parts) < 10 or parts[3] != "0A":  # 0A == LISTEN
                continue
            local = parts[1]
            if local.rsplit(":", 1)[-1] == port_hex:
                inodes.add(parts[9])
    pids = set()
    import glob
    for fd_dir in glob.glob("/proc/[0-9]*/fd"):
        pid = fd_dir.split("/")[2]
        try:
            for fd in os.listdir(fd_dir):
                try:
                    link = os.readlink(os.path.join(fd_dir, fd))
                except OSError:
                    continue
                m = link.split(":")[-1] if link.startswith("socket:[") else ""
                if m in inodes:
                    pids.add(int(pid))
        except (OSError, PermissionError):
            continue
    pids.discard(os.getpid())
    return pids


def start_app():
    if app_running():
        return "already_running"
    with open(APP_LOG, "a") as log:
        subprocess.Popen(
            ["/bin/bash", START_SH],
            cwd=PROJECT,
            stdout=log,
            stderr=subprocess.STDOUT,
            start_new_session=True,  # detach: survives after this request returns
            close_fds=True,
        )
    return "started"


def stop_app():
    # 1) Kill by port first (pure-Python, never matches an unrelated shell).
    for pid in _pids_on_port(APP_PORT):
        try:
            os.kill(pid, 15)  # SIGTERM
        except OSError:
            pass
    # 2) Sweep the dev-server tree by precise pattern (cleans up orphaned parents).
    try:
        subprocess.run(["pkill", "-f", STOP_PATTERN], capture_output=True)
    except Exception:
        pass
    return "stopped"


# --- HTML -----------------------------------------------------------------
ICON_SVG = """<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'>
<defs><radialGradient id='g' cx='50%' cy='35%' r='75%'>
<stop offset='0%' stop-color='#0a2a38'/><stop offset='100%' stop-color='#05070c'/></radialGradient></defs>
<rect width='512' height='512' rx='104' fill='url(#g)'/>
<rect x='1' y='1' width='510' height='510' rx='103' fill='none' stroke='#35e0ff' stroke-opacity='.35' stroke-width='2'/>
<circle cx='256' cy='206' r='70' fill='#35e0ff' opacity='.9'/>
<circle cx='256' cy='206' r='70' fill='none' stroke='#7af0ff' stroke-width='6' opacity='.5'/>
<path d='M96 330 q68 -60 160 -60 t160 60' fill='none' stroke='#4dffa6' stroke-width='16' stroke-linecap='round' opacity='.9'/>
<path d='M96 372 q68 -50 160 -50 t160 50' fill='none' stroke='#35e0ff' stroke-width='12' stroke-linecap='round' opacity='.55'/>
</svg>"""

MANIFEST = {
    "name": "ATMOS — Hadera Server Control",
    "short_name": "ATMOS",
    "description": "Start or stop the Hadera / Atmos meteorological dashboard.",
    "id": "/",
    "start_url": "/",
    "scope": "/",
    "display": "standalone",
    "orientation": "portrait",
    "theme_color": "#05070c",
    "background_color": "#05070c",
    "icons": [
        {"src": "/icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any"}
    ],
}

PAGE_CSS = """
:root { --bg:#05070c; --ink:#cfe9f2; --dim:#6d8794; --cyan:#35e0ff; --cyan2:#7af0ff;
        --line:rgba(122,240,255,.16); --panel:rgba(12,24,32,.62); }
* { box-sizing:border-box; }
html,body { margin:0; min-height:100%; }
body {
  background:radial-gradient(120% 90% at 50% -10%, #0a2430 0%, #05070c 55%, #04050a 100%);
  color:var(--ink);
  font-family:ui-monospace,'SF Mono','JetBrains Mono',Menlo,monospace;
  display:flex; align-items:center; justify-content:center; padding:24px;
  -webkit-font-smoothing:antialiased;
}
.card {
  width:min(420px,100%);
  background:var(--panel);
  border:1px solid var(--line);
  border-radius:22px; padding:30px 26px 26px;
  backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px);
  box-shadow:0 20px 60px rgba(0,0,0,.5), inset 0 1px 0 rgba(122,240,255,.08);
  position:relative; overflow:hidden;
}
.card::before {
  content:""; position:absolute; inset:0 0 auto 0; height:1px;
  background:linear-gradient(90deg,transparent, var(--cyan2), transparent);
  opacity:.7;
}
.eyebrow { color:var(--dim); font-size:11px; letter-spacing:.28em; text-transform:uppercase; }
.title { font-size:26px; font-weight:700; letter-spacing:.04em; margin:8px 0 2px;
         text-shadow:0 0 24px rgba(53,224,255,.35); }
.title .slash { color:var(--cyan); text-shadow:0 0 18px var(--cyan); }
.sub { color:var(--dim); font-size:12.5px; margin-bottom:22px; }
.status {
  display:flex; align-items:center; gap:10px; padding:14px 16px; margin-bottom:20px;
  border:1px solid var(--line); border-radius:14px; background:rgba(5,10,14,.5);
  font-size:14px;
}
.dot { width:11px; height:11px; border-radius:50%; background:#ff5d6c; flex:none;
       box-shadow:0 0 10px #ff5d6c; }
.dot.on { background:#4dffa6; box-shadow:0 0 14px #4dffa6; }
.url {
  display:block; text-align:center; color:var(--cyan2); text-decoration:none;
  font-size:12.5px; margin-bottom:20px; padding:8px; border-radius:10px;
  border:1px dashed var(--line); background:rgba(53,224,255,.04); word-break:break-all;
}
.url:hover { background:rgba(53,224,255,.09); }
.row { display:flex; gap:12px; }
.btn {
  flex:1; text-align:center; text-decoration:none; font-weight:700; font-size:15px;
  letter-spacing:.06em; padding:15px 0; border-radius:14px; color:#04121a;
  transition:transform .12s ease, box-shadow .12s ease, filter .12s ease;
}
.btn:active { transform:translateY(1px) scale(.99); }
.btn.start { background:linear-gradient(180deg,#7dffa9,#23d67d);
             box-shadow:0 10px 30px rgba(35,214,125,.32); }
.btn.stop  { background:linear-gradient(180deg,#ff8a95,#ff4557);
             box-shadow:0 10px 30px rgba(255,69,87,.30); }
.btn.start:hover { filter:brightness(1.05); }
.btn.stop:hover  { filter:brightness(1.05); }
.foot { margin-top:18px; text-align:center; color:var(--dim); font-size:10.5px;
        letter-spacing:.04em; }
.msg { text-align:center; font-size:15px; margin:6px 0 22px; }
"""

def panel_html():
    return f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#05070c">
<link rel="manifest" href="/manifest.json">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<title>HADERA / ATMOS — Server Control</title>
<style>{PAGE_CSS}</style>
</head><body>
<div class="card">
  <div class="eyebrow">Coastal Meteorological Command</div>
  <div class="title">HADERA <span class="slash">/</span> ATMOS</div>
  <div class="sub">Server control · tap to start or stop the dashboard</div>
  <div class="status">
    <span class="dot" id="dot"></span>
    <span id="statustext">checking…</span>
  </div>
  <a class="url" id="appurl" href="{APP_URL}" target="_blank" rel="noopener">{APP_URL}</a>
  <div class="row">
    <a class="btn start" href="/start">▶ START</a>
    <a class="btn stop"  href="/stop">■ STOP</a>
  </div>
  <div class="foot">control server :5179 · app server :5173</div>
</div>
<script>
async function tick() {{
  try {{
    const r = await fetch('/status', {{cache:'no-store'}});
    const s = await r.json();
    const dot = document.getElementById('dot');
    const txt = document.getElementById('statustext');
    const url = document.getElementById('appurl');
    if (s.running) {{
      dot.classList.add('on'); txt.textContent = 'RUNNING'; url.style.pointerEvents='auto';
    }} else {{
      dot.classList.remove('on'); txt.textContent = 'STOPPED';
    }}
  }} catch (e) {{ /* keep last state */ }}
}}
tick(); setInterval(tick, 2500);
</script>
</body></html>"""

def action_html(kind, detail):
    running = app_running()
    color = "#4dffa6" if running else "#ff5d6c"
    label = "RUNNING" if running else "STOPPED"
    return f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#05070c">
<title>HADERA / ATMOS</title>
<style>{PAGE_CSS}</style>
</head><body>
<div class="card">
  <div class="eyebrow">HADERA <span style="color:var(--cyan)">/</span> ATMOS</div>
  <div class="title">{"Server started" if kind=='start' else "Server stopped"}</div>
  <div class="sub">{detail}</div>
  <div class="status"><span class="dot {"on" if running else ""}"></span>
    <span style="color:{color}">{label}</span></div>
  <a class="url" href="{APP_URL}" target="_blank" rel="noopener">{APP_URL}</a>
  <div class="row"><a class="btn start" href="/start">▶ START</a>
  <a class="btn stop" href="/stop">■ STOP</a></div>
  <div class="foot"><a href="/" style="color:var(--cyan2)">back to control panel</a></div>
</div>
<script>setTimeout(()=>location.replace('/'), 2600);</script>
</body></html>"""


class Handler(http.server.BaseHTTPRequestHandler):
    def _send(self, code, html, ctype="text/html; charset=utf-8"):
        body = html.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code, obj):
        import json
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass

    def do_GET(self):
        path = self.path.split("?")[0].rstrip("/") or "/"
        if path == "/":
            self._send(200, panel_html())
        elif path == "/manifest.json":
            import json
            self._json(200, MANIFEST)
        elif path == "/icon.svg":
            self._send(200, ICON_SVG, ctype="image/svg+xml")
        elif path == "/status":
            self._json(200, {"running": app_running(), "url": APP_URL})
        elif path == "/start":
            res = start_app()
            self._send(200, action_html("start", "Vite dev server is spinning up…"))
        elif path == "/stop":
            stop_app()
            self._send(200, action_html("stop", "All Vite processes terminated."))
        else:
            self._send(404, "<h1>404</h1>")


def main():
    # Single-threaded on purpose: every request here is instant (start/stop
    # spawn a detached subprocess and return immediately), and a threaded
    # server crashed the container runtime once with a native abort.
    socketserver.TCPServer.allow_reuse_address = True
    socketserver.TCPServer.daemon_threads = True
    with socketserver.TCPServer(("0.0.0.0", CTRL_PORT), Handler) as srv:
        print(f"HADERA/ATMOS control server on http://localhost:{CTRL_PORT}/ "
              f"(controls app on :{APP_PORT})", flush=True)
        srv.serve_forever()


if __name__ == "__main__":
    main()

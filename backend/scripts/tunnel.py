"""Keep the backend reachable from the deployed website.

Opens a free localhost.run SSH tunnel to 127.0.0.1:8000, and every time the
tunnel gets an address it is saved to Supabase (runtime_config.backend_url),
where the Vercel site looks it up. If the tunnel drops, it reconnects.

Run: uv run python scripts/tunnel.py      (start-all.ps1 does this for you)

Why localhost.run: Cloudflare quick tunnels time out on this network, and
localtunnel corrupts upload requests. localhost.run passes uploads and the live
event stream correctly (tested 3 Dec 2026), but its free tier adds ~1 s delay.
"""

import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))

from publish_url import publish  # noqa: E402

SSH = [
    "ssh", "-T",
    "-o", "StrictHostKeyChecking=accept-new",
    "-o", "ServerAliveInterval=30",
    "-o", "ExitOnForwardFailure=yes",
    "-R", "80:127.0.0.1:8000",
    "nokey@localhost.run", "--", "--output", "json",
]


def run_once() -> None:
    proc = subprocess.Popen(SSH, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    assert proc.stdout is not None
    for line in proc.stdout:
        line = line.strip()
        if not line.startswith("{"):
            continue
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if event.get("type", "").endswith("tunnel.registered"):
            address = (event.get("data") or {}).get("address")
            if address:
                try:
                    publish(f"https://{address}")
                except Exception as err:  # keep the tunnel up even if Supabase hiccups
                    print(f"[tunnel] could not publish {address}: {err}", flush=True)
    proc.wait()


if __name__ == "__main__":
    while True:
        print("[tunnel] connecting to localhost.run ...", flush=True)
        run_once()
        print("[tunnel] disconnected; reconnecting in 5 s", flush=True)
        time.sleep(5)

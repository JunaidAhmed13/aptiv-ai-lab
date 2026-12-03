"""Save the backend's current public URL (the tunnel address) in Supabase.

The deployed website reads it from there, so a new tunnel URL needs no redeploy.
Run by hand: uv run python scripts/publish_url.py https://<tunnel-host>
(scripts/tunnel.py calls publish() automatically.)
"""

import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app import config  # noqa: E402  (loads .env)


def publish(url: str) -> None:
    if not (config.SUPABASE_URL and config.SUPABASE_SERVICE_KEY):
        raise RuntimeError("Supabase is not configured in backend/.env")
    from supabase import create_client

    url = url.rstrip("/")
    db = create_client(config.SUPABASE_URL, config.SUPABASE_SERVICE_KEY)
    db.table("runtime_config").upsert(
        {"key": "backend_url", "value": url, "updated_at": datetime.now(timezone.utc).isoformat()}
    ).execute()
    print(f"[tunnel] published backend URL: {url}", flush=True)


if __name__ == "__main__":
    if len(sys.argv) != 2 or not sys.argv[1].startswith("https://"):
        sys.exit("usage: publish_url.py https://<tunnel-host>")
    publish(sys.argv[1])

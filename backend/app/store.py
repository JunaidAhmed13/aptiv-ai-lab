"""Persistence. Two interchangeable stores with the same methods:

- SupabaseStore: used when SUPABASE_URL and SUPABASE_SERVICE_KEY are set.
  Tables: jobs, candidates, job_events (see supabase/schema.sql).
- LocalStore:    JSON files in data/jobs/, for offline use and tests.

Every read and delete is filtered by user_id, so one recruiter can never see
another's jobs. CV files are never stored: only extracted results.
"""

from __future__ import annotations

import json
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Protocol

from . import config

SUMMARY_FIELDS = (
    "id", "user_id", "label", "jd_file_name", "cv_count", "status", "blind_mode", "model",
    "created_at", "started_at", "finished_at", "duration_s", "error", "summary",
)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class Store(Protocol):
    kind: str

    def create_job(self, job: dict[str, Any]) -> None: ...
    def update_job(self, job_id: str, **fields: Any) -> None: ...
    def save_results(self, job_id: str, user_id: str, candidates: list[dict], events: list[dict]) -> None: ...
    def list_jobs(self, user_id: str, limit: int = 50) -> list[dict]: ...
    def get_job(self, user_id: str, job_id: str) -> dict | None: ...
    def delete_job(self, user_id: str, job_id: str) -> bool: ...
    def fail_unfinished(self) -> int: ...


# ---------------------------------------------------------------- local

class LocalStore:
    kind = "local"

    def __init__(self, root: str):
        self.dir = Path(root) / "jobs"
        self.dir.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()

    def _path(self, job_id: str) -> Path:
        return self.dir / f"{job_id}.json"

    def _read(self, job_id: str) -> dict | None:
        p = self._path(job_id)
        if not p.exists():
            return None
        return json.loads(p.read_text(encoding="utf-8"))

    def _write(self, doc: dict) -> None:
        tmp = self._path(doc["id"]).with_suffix(".tmp")
        tmp.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
        tmp.replace(self._path(doc["id"]))

    def create_job(self, job):
        with self._lock:
            self._write({**job, "candidates": [], "events": []})

    def update_job(self, job_id, **fields):
        with self._lock:
            doc = self._read(job_id)
            if doc:
                doc.update(fields)
                self._write(doc)

    def save_results(self, job_id, user_id, candidates, events):
        with self._lock:
            doc = self._read(job_id)
            if doc and doc["user_id"] == user_id:
                doc["candidates"] = candidates
                doc["events"] = [e for e in events if e["type"] == "trace"]
                self._write(doc)

    def list_jobs(self, user_id, limit=50):
        out = []
        for p in self.dir.glob("*.json"):
            doc = json.loads(p.read_text(encoding="utf-8"))
            if doc.get("user_id") == user_id:
                out.append({k: doc.get(k) for k in SUMMARY_FIELDS})
        out.sort(key=lambda j: j["created_at"], reverse=True)
        return out[:limit]

    def get_job(self, user_id, job_id):
        doc = self._read(job_id)
        return doc if doc and doc.get("user_id") == user_id else None

    def delete_job(self, user_id, job_id):
        with self._lock:
            doc = self._read(job_id)
            if not doc or doc.get("user_id") != user_id:
                return False
            self._path(job_id).unlink()
            return True

    def fail_unfinished(self):
        n = 0
        for p in self.dir.glob("*.json"):
            doc = json.loads(p.read_text(encoding="utf-8"))
            if doc.get("status") in ("queued", "running"):
                self.update_job(doc["id"], status="failed", error="Server restarted before the job finished.",
                                finished_at=now_iso())
                n += 1
        return n


# ---------------------------------------------------------------- supabase

class SupabaseStore:
    kind = "supabase"

    def __init__(self, url: str, key: str):
        from supabase import create_client

        self.db = create_client(url, key)

    def create_job(self, job):
        self.db.table("jobs").insert(job).execute()

    def update_job(self, job_id, **fields):
        self.db.table("jobs").update(fields).eq("id", job_id).execute()

    def save_results(self, job_id, user_id, candidates, events):
        if candidates:
            rows = [{
                "job_id": job_id,
                "user_id": user_id,
                "rank": c.get("rank"),
                "source_file": c.get("source_file"),
                "full_name": c.get("full_name"),
                "email": c.get("email"),
                "phone": c.get("phone"),
                "overall_fit_score": c.get("overall_fit_score"),
                "recommendation": c.get("recommendation"),
                "semantic_match": c.get("semantic_match"),
                "data": c,
            } for c in candidates]
            self.db.table("candidates").delete().eq("job_id", job_id).execute()
            self.db.table("candidates").insert(rows).execute()
        if events:
            rows = [{
                "job_id": job_id, "seq": e["seq"], "type": e["type"], "t": e.get("t"),
                "agent": e.get("agent"), "event": e.get("event"), "message": e.get("message"),
                "data": e.get("data") or {},
            } for e in events if e["type"] == "trace"]
            for i in range(0, len(rows), 500):
                self.db.table("job_events").insert(rows[i:i + 500]).execute()

    def list_jobs(self, user_id, limit=50):
        res = (self.db.table("jobs").select(",".join(SUMMARY_FIELDS))
               .eq("user_id", user_id).order("created_at", desc=True).limit(limit).execute())
        return res.data

    def get_job(self, user_id, job_id):
        res = self.db.table("jobs").select("*").eq("id", job_id).eq("user_id", user_id).limit(1).execute()
        if not res.data:
            return None
        job = res.data[0]
        cands = self.db.table("candidates").select("data").eq("job_id", job_id).order("rank").execute()
        evs = (self.db.table("job_events").select("seq,t,agent,event,message,data")
               .eq("job_id", job_id).order("seq").execute())
        job["candidates"] = [r["data"] for r in cands.data]
        job["events"] = [{"type": "trace", **r} for r in evs.data]
        return job

    def delete_job(self, user_id, job_id):
        res = self.db.table("jobs").delete().eq("id", job_id).eq("user_id", user_id).execute()
        return bool(res.data)  # candidates and events cascade

    def fail_unfinished(self):
        res = (self.db.table("jobs")
               .update({"status": "failed", "error": "Server restarted before the job finished.",
                        "finished_at": now_iso()})
               .in_("status", ["queued", "running"]).execute())
        return len(res.data or [])


def make_store() -> Store:
    if config.SUPABASE_URL and config.SUPABASE_SERVICE_KEY:
        return SupabaseStore(config.SUPABASE_URL, config.SUPABASE_SERVICE_KEY)
    return LocalStore(config.LOCAL_DATA_DIR)

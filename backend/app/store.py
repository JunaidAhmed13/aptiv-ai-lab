"""Saving results to Supabase (tables: jobs, candidates, job_events; see supabase/schema.sql).

Every read and delete is filtered by user_id, so one recruiter can never see
another's jobs. CV files are never stored: only the extracted results.
"""

from __future__ import annotations

from datetime import datetime, timezone

from supabase import create_client

from . import config

SUMMARY_FIELDS = (
    "id", "user_id", "label", "jd_file_name", "cv_count", "status", "blind_mode", "model",
    "created_at", "started_at", "finished_at", "duration_s", "error", "summary",
)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class Store:
    kind = "supabase"

    def __init__(self):
        if not (config.SUPABASE_URL and config.SUPABASE_SERVICE_KEY):
            raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in backend/.env")
        self.db = create_client(config.SUPABASE_URL, config.SUPABASE_SERVICE_KEY)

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


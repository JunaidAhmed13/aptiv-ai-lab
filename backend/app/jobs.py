"""Job manager: a queue, one GPU worker thread, and a live event log per job.

POST /jobs returns at once with a job id. The worker runs the agents and
appends events (trace steps, rubric, each finished candidate, status) to the
job's in-memory log. The SSE endpoint streams that log to the browser. When
the job ends, results and the trace are saved to the store and the CV text
is dropped from memory.
"""

from __future__ import annotations

import queue
import threading
import time
import uuid
from dataclasses import dataclass, field
from typing import Any

from . import config
from .pipeline import Cancelled, CvInput, run_job
from .schemas import Rubric
from .store import Store, now_iso
from .trace import Trace, TraceEvent

LIVE_JOB_TTL_S = 3600  # finished jobs stay in memory this long for SSE replays
FINAL_STATUSES = {"done", "failed", "cancelled"}


@dataclass
class LiveJob:
    id: str
    user_id: str
    status: str = "queued"
    events: list[dict] = field(default_factory=list)
    candidates: dict[str, dict] = field(default_factory=dict)  # by source_file
    rubric: dict | None = None
    cancel: threading.Event = field(default_factory=threading.Event)
    finished_mono: float | None = None
    # inputs, cleared when the job ends
    jd_text: str = ""
    cvs: list[CvInput] = field(default_factory=list)
    given_rubric: Rubric | None = None
    blind_mode: bool = True
    _lock: threading.Lock = field(default_factory=threading.Lock)

    def emit(self, type_: str, **payload: Any) -> None:
        with self._lock:
            self.events.append({"seq": len(self.events) + 1, "type": type_, **payload})

    def events_since(self, seq: int) -> list[dict]:
        with self._lock:
            return self.events[seq:]

    @property
    def finished(self) -> bool:
        return self.status in FINAL_STATUSES


class JobManager:
    def __init__(self, store: Store):
        self.store = store
        self.live: dict[str, LiveJob] = {}
        self.q: queue.Queue[str] = queue.Queue()
        self._worker = threading.Thread(target=self._run_worker, name="gpu-worker", daemon=True)
        self._worker.start()

    # ---------------- public API ----------------

    def submit(self, user_id: str, label: str, jd_file_name: str, jd_text: str,
               cvs: list[CvInput], rubric: Rubric | None, blind_mode: bool,
               read_errors: list[dict]) -> LiveJob:
        self._evict_old()
        job = LiveJob(id=str(uuid.uuid4()), user_id=user_id, jd_text=jd_text, cvs=cvs,
                      given_rubric=rubric, blind_mode=blind_mode)
        self.store.create_job({
            "id": job.id, "user_id": user_id, "label": label, "jd_file_name": jd_file_name,
            "cv_count": len(cvs), "status": "queued", "blind_mode": blind_mode,
            "model": config.CHAT_MODEL, "rubric": rubric.model_dump() if rubric else None,
            "errors": read_errors, "created_at": now_iso(),
        })
        self.live[job.id] = job
        job.emit("status", status="queued", queue_position=self.queue_position(job.id) + 1)
        self.q.put(job.id)
        return job

    def get_live(self, user_id: str, job_id: str) -> LiveJob | None:
        job = self.live.get(job_id)
        return job if job and job.user_id == user_id else None

    def queue_position(self, job_id: str) -> int:
        """0 = running or next; n = n jobs ahead."""
        waiting = list(self.q.queue)
        return waiting.index(job_id) if job_id in waiting else 0

    def cancel(self, user_id: str, job_id: str) -> bool:
        job = self.get_live(user_id, job_id)
        if not job or job.finished:
            return False
        job.cancel.set()
        job.emit("status", status="cancelling")
        return True

    # ---------------- worker ----------------

    def _run_worker(self) -> None:
        while True:
            job_id = self.q.get()
            job = self.live.get(job_id)
            if job is None:
                continue
            try:
                self._run_one(job)
            except Exception as err:  # never let the worker thread die
                print(f"[jobs] worker crashed on {job_id}: {err}", flush=True)

    def _run_one(self, job: LiveJob) -> None:
        if job.cancel.is_set():
            self._finish(job, "cancelled", None, [], error="Cancelled before it started.")
            return

        job.status = "running"
        started = now_iso()
        self.store.update_job(job.id, status="running", started_at=started)
        job.emit("status", status="running", started_at=started)

        def on_event(ev: TraceEvent) -> None:
            job.emit("trace", **ev.__dict__)

        def on_rubric(r: Rubric) -> None:
            job.rubric = r.model_dump()
            job.emit("rubric", rubric=job.rubric)
            self.store.update_job(job.id, rubric=job.rubric)

        def on_candidate(c: dict) -> None:
            job.candidates[c["source_file"]] = c
            job.emit("candidate", candidate=c)

        trace = Trace(on_event=on_event, echo=True)
        try:
            result = run_job(job.jd_text, job.cvs, trace, rubric=job.given_rubric,
                             blind_mode=job.blind_mode, on_rubric=on_rubric,
                             on_candidate=on_candidate, is_cancelled=job.cancel.is_set)
            self._finish(job, "done", result, result["candidates"])
        except Cancelled:
            self._finish(job, "cancelled", None, list(job.candidates.values()), error="Cancelled by the user.")
        except Exception as err:
            trace.add("Pipeline", "error", f"job failed: {err}")
            self._finish(job, "failed", None, list(job.candidates.values()), error=str(err))

    def _finish(self, job: LiveJob, status: str, result: dict | None, candidates: list[dict],
                error: str | None = None) -> None:
        candidates = sorted(candidates, key=lambda c: c.get("rank") or 999)
        qualified = sum(1 for c in candidates if (c.get("overall_fit_score") or 0) >= 8)
        summary = {
            "ranked": len(candidates),
            "failed": len(result["errors"]) if result else 0,
            "qualified": qualified,
            "top_score": max((c.get("overall_fit_score") or 0 for c in candidates), default=None),
        }
        fields: dict[str, Any] = {
            "status": status, "finished_at": now_iso(), "summary": summary, "error": error,
        }
        if result:
            fields["duration_s"] = result["duration_s"]
            fields["rubric"] = result["rubric"]
        try:
            # Read existing read-errors (unreadable PDFs) and add pipeline errors.
            if result and result["errors"]:
                existing = (self.store.get_job(job.user_id, job.id) or {}).get("errors") or []
                fields["errors"] = existing + result["errors"]
            self.store.update_job(job.id, **fields)
            self.store.save_results(job.id, job.user_id, candidates, job.events)
        except Exception as err:
            print(f"[jobs] could not save job {job.id}: {err}", flush=True)
            job.emit("warning", message=f"Results could not be saved: {err}")

        job.status = status
        job.finished_mono = time.monotonic()
        job.jd_text, job.cvs = "", []  # drop CV text from memory
        job.emit("done", status=status, summary=summary, error=error)

    def _evict_old(self) -> None:
        now = time.monotonic()
        for jid in [j.id for j in self.live.values()
                    if j.finished_mono and now - j.finished_mono > LIVE_JOB_TTL_S]:
            self.live.pop(jid, None)

"""FastAPI server for the Aptiv screening agents.

Security model
- The server listens on 127.0.0.1 only. The browser never talks to it directly:
  the Next.js app's server routes call it after Clerk has signed the user in.
- Every call except /health must carry X-API-Key (shared secret in both .env
  files) and X-User-Id (the Clerk user id, set by the Next.js server, never by
  the browser). All job reads/writes are filtered by that user id.

Endpoints
  GET    /health                  model + storage status (no auth)
  POST   /rubric                  JD file -> rubric (so the recruiter can edit it first)
  POST   /jobs                    start a screening, returns {job_id} at once
  GET    /jobs                    this user's history
  GET    /jobs/{id}               full job (live state while running)
  GET    /jobs/{id}/events        live progress, Server-Sent Events
  POST   /jobs/{id}/cancel        stop a queued/running job
  DELETE /jobs/{id}               delete a job and its results
  POST   /screen                  legacy one-shot call (old n8n webhook contract)
"""

from __future__ import annotations

import asyncio
import json
import re
import secrets
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import ValidationError
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile

from . import config, llm
from .agents import JDAnalyst
from .jobs import JobManager
from .pdf import PdfError, pdf_to_text
from .pipeline import GPU_LOCK, CvInput, screen
from .schemas import Rubric
from .store import make_store
from .trace import Trace

USER_ID_RE = re.compile(r"^[A-Za-z0-9_\-:.|]{1,128}$")
SSE_POLL_S = 0.4
SSE_HEARTBEAT_S = 15

store = make_store()
manager: JobManager | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global manager
    if not config.BACKEND_API_KEY:
        print("[aptiv] WARNING: BACKEND_API_KEY is not set; every protected call will be refused.", flush=True)
    stale = store.fail_unfinished()
    if stale:
        print(f"[aptiv] marked {stale} unfinished job(s) from a previous run as failed", flush=True)
    manager = JobManager(store)
    # Warm the model so the first real request doesn't pay the load time.
    try:
        await run_in_threadpool(lambda: llm.client.generate(
            model=config.CHAT_MODEL, prompt="ok", keep_alive=config.KEEP_ALIVE,
            options={"num_predict": 1, "num_ctx": config.NUM_CTX}))
        print(f"[aptiv] {config.CHAT_MODEL} loaded; storage: {store.kind}", flush=True)
    except Exception as err:
        print(f"[aptiv] could not warm {config.CHAT_MODEL}: {err}", flush=True)
    yield


app = FastAPI(title="Aptiv screening backend", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["X-API-Key", "X-User-Id", "Content-Type", "Last-Event-ID"],
)


# ------------------------------------------------------------------ auth

def current_user(
    x_api_key: str | None = Header(default=None),
    x_user_id: str | None = Header(default=None),
) -> str:
    if not config.BACKEND_API_KEY:
        raise HTTPException(503, "Backend API key is not configured.")
    if not x_api_key or not secrets.compare_digest(x_api_key, config.BACKEND_API_KEY):
        raise HTTPException(401, "Invalid or missing API key.")
    if not x_user_id or not USER_ID_RE.match(x_user_id):
        raise HTTPException(401, "Missing or invalid user id.")
    return x_user_id


# ------------------------------------------------------------------ helpers

async def read_pdf(f: UploadFile) -> str:
    data = await f.read(config.MAX_FILE_BYTES + 1)
    if len(data) > config.MAX_FILE_BYTES:
        raise HTTPException(400, f"{f.filename}: larger than 10 MB")
    try:
        return pdf_to_text(data, f.filename or "file.pdf")
    except PdfError as err:
        raise HTTPException(400, str(err))


async def parse_upload(request: Request, need_cvs: bool = True):
    """Returns (jd_name, jd_text, cvs, read_errors, form). Same field names as the old webhook."""
    try:
        form = await request.form(max_files=config.MAX_CVS + 2)
    except Exception:
        raise HTTPException(400, "Invalid upload. Expected multipart form data.")
    files = [(k, v) for k, v in form.multi_items() if isinstance(v, UploadFile)]
    jd = next((v for k, v in files if k == "job_description"), None) \
        or next((v for k, v in files if not k.lower().startswith("cv")), None)
    cv_files = [v for k, v in files if k.lower().startswith("cv")]

    if jd is None:
        raise HTTPException(400, "A job description PDF (field 'job_description') is required.")
    if need_cvs and not cv_files:
        raise HTTPException(400, "At least one CV (fields 'CV_1', 'CV_2', ...) is required.")
    if len(cv_files) > config.MAX_CVS:
        raise HTTPException(400, f"Too many CVs (max {config.MAX_CVS}).")

    jd_text = await read_pdf(jd)
    cvs, errors, seen = [], [], set()
    for f in cv_files:
        name = f.filename or "cv.pdf"
        if name in seen:  # labels must be unique; they key the results
            stem, dot, ext = name.rpartition(".")
            name = f"{stem or name}_{len(seen) + 1}{dot}{ext}"
        seen.add(name)
        try:
            cvs.append(CvInput(name, await read_pdf(f)))
        except HTTPException as err:  # skip unreadable CVs, report them
            errors.append({"file": f.filename, "error": err.detail})
    if need_cvs and not cvs:
        raise HTTPException(400, {"message": "None of the CVs could be read.", "errors": errors})
    return jd.filename or "job_description.pdf", jd_text, cvs, errors, form


def parse_bool(value, default: bool) -> bool:
    if value is None or value == "":
        return default
    return str(value).strip().lower() in ("1", "true", "yes", "on")


def live_view(job) -> dict:
    cands = sorted(job.candidates.values(), key=lambda c: -c["overall_fit_score"])
    return {"status": job.status, "rubric": job.rubric, "candidates": cands,
            "events": [e for e in job.events if e["type"] == "trace"]}


# ------------------------------------------------------------------ routes

@app.get("/health")
def health():
    try:
        info = llm.health()
    except Exception:
        raise HTTPException(503, "The local model server (Ollama) is not reachable.")
    return {**info, "storage": store.kind, "queue_length": manager.q.qsize() if manager else None}


@app.post("/rubric")
async def build_rubric(request: Request, user_id: str = Depends(current_user)):
    _, jd_text, _, _, _ = await parse_upload(request, need_cvs=False)

    def run() -> Rubric:
        with GPU_LOCK:
            return JDAnalyst(Trace(echo=False)).run(jd_text[: config.MAX_JD_CHARS])

    rubric = await run_in_threadpool(run)
    return {"rubric": rubric.model_dump()}


@app.post("/jobs", status_code=202)
async def create_job(request: Request, user_id: str = Depends(current_user)):
    jd_name, jd_text, cvs, errors, form = await parse_upload(request)
    rubric = None
    if form.get("rubric"):
        try:
            rubric = Rubric.model_validate_json(str(form.get("rubric")))
        except ValidationError as err:
            raise HTTPException(400, f"Invalid rubric: {err.errors()[0]['msg']}")
    label = (str(form.get("label") or "").strip() or jd_name.rsplit(".", 1)[0])[:120]
    blind = parse_bool(form.get("blind_mode"), config.BLIND_MODE_DEFAULT)

    job = manager.submit(user_id, label, jd_name, jd_text, cvs, rubric, blind, errors)
    return {"job_id": job.id, "status": job.status,
            "queue_position": manager.queue_position(job.id), "cv_count": len(cvs),
            "unreadable": errors}


@app.get("/jobs")
def list_jobs(limit: int = 50, user_id: str = Depends(current_user)):
    return {"jobs": store.list_jobs(user_id, max(1, min(limit, 200)))}


@app.get("/jobs/{job_id}")
def get_job(job_id: str, user_id: str = Depends(current_user)):
    doc = store.get_job(user_id, job_id)
    if doc is None:
        raise HTTPException(404, "Job not found.")
    live = manager.get_live(user_id, job_id)
    if live and not live.finished:  # still running: overlay what we have so far
        doc.update(live_view(live))
    return doc


@app.get("/jobs/{job_id}/events")
async def job_events(job_id: str, request: Request, after: int = 0,
                     last_event_id: str | None = Header(default=None),
                     user_id: str = Depends(current_user)):
    live = manager.get_live(user_id, job_id)
    if live is None:
        doc = store.get_job(user_id, job_id)
        if doc is None:
            raise HTTPException(404, "Job not found.")

        async def finished_stream():  # finished long ago: one final event
            payload = {"seq": 1, "type": "done", "status": doc["status"],
                       "summary": doc.get("summary"), "error": doc.get("error")}
            yield f"id: 1\nevent: done\ndata: {json.dumps(payload)}\n\n"

        return StreamingResponse(finished_stream(), media_type="text/event-stream")

    start = int(last_event_id) if (last_event_id or "").isdigit() else max(0, after)

    async def stream():
        seq, idle = start, 0.0
        yield "retry: 3000\n\n"
        while True:
            if await request.is_disconnected():
                return
            new = live.events_since(seq)
            for ev in new:
                seq = ev["seq"]
                yield f"id: {seq}\nevent: {ev['type']}\ndata: {json.dumps(ev, ensure_ascii=False)}\n\n"
            if new:
                idle = 0.0
            if live.finished and not live.events_since(seq):
                return
            await asyncio.sleep(SSE_POLL_S)
            idle += SSE_POLL_S
            if idle >= SSE_HEARTBEAT_S:
                idle = 0.0
                yield ": ping\n\n"

    return StreamingResponse(stream(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.post("/jobs/{job_id}/cancel")
def cancel_job(job_id: str, user_id: str = Depends(current_user)):
    if not manager.cancel(user_id, job_id):
        raise HTTPException(409, "Job is not running or does not exist.")
    return {"status": "cancelling"}


@app.delete("/jobs/{job_id}")
def delete_job(job_id: str, user_id: str = Depends(current_user)):
    live = manager.get_live(user_id, job_id)
    if live and not live.finished:
        raise HTTPException(409, "Cancel the job before deleting it.")
    if not store.delete_job(user_id, job_id):
        raise HTTPException(404, "Job not found.")
    manager.live.pop(job_id, None)
    return {"deleted": job_id}


@app.post("/screen")
async def legacy_screen(request: Request, user_id: str = Depends(current_user)):
    """One blocking call with the old n8n contract. Prefer /jobs: this can take minutes."""
    _, jd_text, cvs, errors, form = await parse_upload(request)
    blind = parse_bool(form.get("blind_mode"), config.BLIND_MODE_DEFAULT)
    result = await run_in_threadpool(lambda: screen(jd_text, cvs, Trace(), blind_mode=blind))
    result["errors"] = errors + result["errors"]
    return result

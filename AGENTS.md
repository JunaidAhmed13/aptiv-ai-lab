# AGENTS.md — Aptiv (AI Lab Multi-Agent CV Screening)

Instructions for coding agents working in `D:\AI Lab Project`. Read this before editing code.

## Project Overview

Aptiv is a multi-agent CV screening system running on a local Ollama model (`qwen3:8b`, RTX 2070 Max-Q 8 GB).
CSL 325 AI Lab project (Bahria University Islamabad).

```
Browser
  -> Next.js App Router (frontend/, port 3000 local / Vercel prod)
       Clerk auth + /api/aptiv/[...path] server proxy (adds X-API-Key + X-User-Id)
  -> Tunnel (localhost.run via backend/scripts/tunnel.py, URL stored in Supabase runtime_config)
  -> FastAPI (backend/, 127.0.0.1:8000)
       Single GPU worker queue -> LangGraph per-CV graph -> Ollama (localhost:11434)
  -> Supabase Postgres (jobs, candidates, job_events, runtime_config)
       CV PDFs are parsed in memory only and never stored.
```

## Repo Layout (Active App Only)

- `backend/app/`: FastAPI API, job queue, LangGraph pipeline, Supabase store, deterministic tools, schemas.
  - `main.py` — HTTP + SSE routes (`/health`, `/rubric`, `/jobs`, `/jobs/{id}`, `/jobs/{id}/events`, `/jobs/{id}/cancel`, `DELETE /jobs/{id}`).
  - `config.py` — env-driven settings (`OLLAMA_HOST`, `CHAT_MODEL`, `NUM_CTX=8192`, `CV_CONCURRENCY=2`, `MAX_REVISIONS=1`, `BLIND_MODE_DEFAULT=true`).
  - `jobs.py` — `JobManager`, single `gpu-worker` thread, in-memory `LiveJob` event log for SSE replay (TTL 3600s).
  - `pipeline.py` — `run_job()` orchestration, `GPU_LOCK`, weighted scoring, `MUST_HAVE_FLOOR=4` / `MUST_HAVE_CAP=5.9`, ranking, shortlist interviews.
  - `graph.py` — LangGraph `StateGraph`: `parse -> blind -> score -> verify -(revise max 1)-> score / finalize`.
  - `agents/` — `base.py` (`Agent`, `WrongDocument`), `jd_analyst.py`, `cv_parser.py`, `scorer.py`, `verifier.py`, `interviewer.py`.
  - `llm.py` — `chat_json()` using Ollama structured JSON output (`format=schema.model_json_schema()`, `think=False`, retry on `ValidationError`).
  - `tools.py` — deterministic `find_quote()` (RapidFuzz `partial_ratio >= 90`) and `redact()` (blind mode PII stripping).
  - `pdf.py` — PyMuPDF in-memory text extraction; rejects files < 40 chars.
  - `store.py` — Supabase client (`jobs`, `candidates`, `job_events`), always filtered by `user_id`.
  - `schemas.py` — Pydantic models doubling as Ollama JSON schemas.
  - `trace.py` — timestamped `TraceEvent` log.
- `backend/tests/test_logic.py` — 14 deterministic unit tests (no LLM required).
- `backend/scripts/` — operational (`tunnel.py`, `publish_url.py`) and dev/eval scripts (`api_smoke.py`, `evaluate.py`, `export_graph.py`, `make_samples.py`, `screen_cli.py`, `verifier_probe.py`).
- `backend/supabase/schema.sql` — Postgres DDL with RLS enabled.
- `frontend/app/` — Next.js 15 / React 19 / TypeScript / Tailwind 3 / Clerk v7.
  - `(auth)/sign-in`, `(auth)/sign-up` — Clerk auth pages.
  - `api/aptiv/[...path]/route.ts` — allow-listed streaming proxy to backend.
  - `dashboard/` — history (`page.tsx`), upload + rubric editor (`new/page.tsx`), live SSE + ranked results (`results/[id]/page.tsx`).
- `frontend/components/` — `dashboard/`, `effects/`, `landing/`, `results/`, `run/`, `screening/`, `ui/`.
- `frontend/lib/` — `api.ts` (React Query hooks), `types.ts`, `agents.ts`, `export.ts`, `file-validation.ts`, `score.ts`, `use-job-stream.ts`, `utils.ts`.
- `start-all.ps1`, `Start Aptiv.bat`, `stop-all.ps1`, `Stop Aptiv.bat` — local launcher/stopper scripts.

## Five Agents + Deterministic Rules

| # | Agent | Role |
|---|---|---|
| 1 | JD Analyst | `DocCheck` guard (rejects non-JD) -> builds weighted rubric (4–7 criteria, `must`/`nice`, weight 1–5) |
| 2 | CV Parser | Extracts profile; `is_cv=False` raises `WrongDocument` and skips that CV |
| 3 | Scorer | 0–10 per criterion with verbatim evidence quotes; accepts Verifier feedback on revise loop |
| 4 | Verifier | Runs `find_quote()` tool + LLM audit; flags missing quotes, unsupported claims, score diffs >= 3 |
| 5 | Interviewer | 5 tailored questions for top 3 candidates scoring >= 5 |

Deterministic code rules (never delegated to the LLM):
- Overall score = weighted average of criterion scores.
- Must-have cap: any `must` criterion `< 4` caps overall score at `5.9`.
- Evidence gate: any criterion score `> 3` without a verified quote is lowered to `3`.
- Blind mode: `redact()` strips name, email, phone, URLs, personal/address lines, gendered pronouns before Scorer/Verifier.
- Wrong-document guard: `WrongDocument` stops the job for bad JDs, or skips individual bad CVs.

## Non-Negotiable Rules

1. **Secrets**: Never commit `.env`, `.env.local`, API keys, or service keys. Never expose `BACKEND_API_KEY` or `SUPABASE_SERVICE_KEY` to client code (`NEXT_PUBLIC_`).
2. **Auth**: `AUTH_DISABLED=true` is for **local testing only**. Never set it on Vercel or production.
3. **Privacy**: Never write uploaded PDFs to disk or store raw CV text in Supabase.
4. **Proxy allow-list**: Any new backend endpoint called by the browser must be added to `ROUTES` in `frontend/app/api/aptiv/[...path]/route.ts`.
5. **User isolation**: Every Supabase query in `backend/app/store.py` must filter by `user_id`.
6. **GPU concurrency**: Keep `GPU_LOCK` in `pipeline.py` and keep `CV_CONCURRENCY <= OLLAMA_NUM_PARALLEL` (2 on this laptop).
7. **Git hygiene**: Do not push `report/`, `Final Deliverables/`, or `frontend-v1-old-ui/` (already gitignored).
8. **Minimal edits**: Make surgical changes; keep backend and frontend contracts (`schemas.py` <-> `frontend/lib/types.ts`) in sync.

## Common Commands

```powershell
# Backend unit tests (fast, no GPU needed)
cd "D:\AI Lab Project\backend"
uv run pytest -q

# End-to-end API smoke test (requires backend running)
uv run python scripts/api_smoke.py 3

# Verifier planted-error probe (requires Ollama)
uv run python scripts/verifier_probe.py 3

# Frontend build / lint
cd "D:\AI Lab Project\frontend"
npm run build
npm run lint

# Start full local engine (Ollama + hidden tunnel + FastAPI)
powershell -File "D:\AI Lab Project\start-all.ps1"
```

## Gotchas

- `backend/app/pipeline.py` uses `rapidfuzz.utils.default_process` for fallback criterion matching so casing/punctuation differences (e.g., `"SQL"` vs `"sql"`) still match.
- `frontend/middleware.ts` protects `/dashboard(.*)` and `/api/aptiv(.*)`. `next.config.mjs` sets `X-Robots-Tag: noindex, nofollow`.
- When `BACKEND_URL` is unset (Vercel), `/api/aptiv` reads `runtime_config.backend_url` from Supabase (20 s cache).
- `frontend/` has `package.json` with Next.js 15 + React 19 + Clerk v7. Keep `app/api/aptiv/[...path]/route.ts` on `runtime = "nodejs"` with `maxDuration = 300` for SSE streaming.
- Windows PowerShell 5.1 is the local shell: use `;` instead of `&&`, and `-LiteralPath` when handling Next.js bracket routes like `[[...sign-in]]`.

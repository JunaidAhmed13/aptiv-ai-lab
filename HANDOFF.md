# HANDOFF.md — Aptiv AI Lab Project

Snapshot as of `2026-12-19`, merged from `CONTEXT.md` and live codebase/`git status` audit.

## Project Identity & Links

- **Course**: CSL 325 AI Lab semester project, Bahria University Islamabad, BS(CS)-5 (Instructor: Sir Abdul Rahman).
- **Title**: *Aptiv: A Multi-Agent CV Screening System on a Local Language Model*.
- **Group**: Malik Junaid Ahmed (`01-134242-061`), Zaryab Ishaq (`01-134242-144`), Rana Muhammad Bilal (`01-134242-157`), Shah Murad (`01-134242-113`).
- **Live preview**: `https://aptivcv.vercel.app` (`noindex` meta + `X-Robots-Tag` + `robots.txt`; Clerk sign-up is NOT email-locked).
- **GitHub**: `https://github.com/JunaidAhmed13/aptiv-ai-lab` (`main`, HEAD `32e037b`).
- **Vercel**: project `aptivcv` (team `riskryzen-gmailcoms-projects`, Root Directory = `frontend`, Framework = Next.js).
- **Supabase**: project `aptiv-ai-lab` (`fqeliuizsmcmxlwsmtsv`). Tables: `jobs`, `candidates`, `job_events`, `runtime_config`.
- **Clerk**: app `"Aptiv"` (dev instance).

## Current State

- **Git HEAD**: `32e037b` (`Reject wrong documents: JD type check and CV is_cv check`) on branch `main`.
- **Core app status**: Feature-complete. 5-agent pipeline, LangGraph revise loop, wrong-document guard, blind mode, SSE live trace, Clerk auth proxy, and Supabase persistence are all implemented.
- **Cleanup done (`2026-12-19`)**: Removed `frontend-v1-old-ui/`, `backend/data/`, `backend/runs/`, `backend/.pytest_cache/`, `frontend/public/`, and `.impeccable/hook.cache.json` files. Consolidated root docs into `README.md`, `AGENTS.md`, and `HANDOFF.md` (viva guide folded into `backend/HOW_IT_WORKS.md`).
- **Ollama env (User scope)**: `OLLAMA_MODELS=D:\Ollama\models`, `OLLAMA_NUM_PARALLEL=2`, `OLLAMA_FLASH_ATTENTION=1`, `OLLAMA_KV_CACHE_TYPE=q8_0`.
- **Demo sample files**: `Test Files/` (`jd_junior_python_backend.pdf` + 5 CVs + `wrong_docs/`). Demo result: Sara `8.4`, Bilal `3.8`.

## Uncommitted Working Tree Changes

- `M backend/app/pipeline.py` — adds `processor=utils.default_process` to RapidFuzz fallback criterion matching so `"SQL"` matches `"sql"`.
- `M start-all.ps1` — simplified launcher: starts Ollama, spawns hidden `tunnel.py` (kills stale tunnel first), runs uvicorn in foreground window.
- `M README.md`, `M backend/HOW_IT_WORKS.md` — updated after root doc consolidation.
- `D frontend/.impeccable/hook.cache.json`, `D PLAN.md` — deleted during cleanup.
- `?? AGENTS.md`, `?? HANDOFF.md` — new canonical root docs.
- `?? Start Aptiv.bat`, `?? Stop Aptiv.bat`, `?? stop-all.ps1` — one-click local launcher/stopper wrappers.
- `?? Test Files/wrong_docs/` — sample non-JD/non-CV PDFs (`book_chapter.pdf`, `invoice.pdf`, `recipe.pdf`).

## Vercel & Report Notes

- **Vercel pause/unpause**: `POST https://api.vercel.com/v1/projects/prj_O1NZq2stIhSa8WXOwqPdMvsmuhkk/{pause|unpause}?teamId=team_FsWFyh6pHUSTEUPEQKiwNqTT` (Bearer token from `%APPDATA%\com.vercel.cli\Data\auth.json`; refresh via `npx vercel whoami` in `frontend/`).
- **Blocked deploy after unpause**: `npx vercel redeploy <deployment-url> --target production`.
- **Vercel env vars**: Clerk keys + 4 Clerk URL vars, `BACKEND_API_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`. Never set `BACKEND_URL` or `AUTH_DISABLED` on Vercel.
- **Documents (`report/` -> `report/out/`, packaged in `Final Deliverables/`)**:
  - Report: `cd backend; uv run python ../report/build_short.py` -> `Aptiv_AI_Lab_Report.{docx,pdf}` (14 pages).
  - Proposal: `cd backend; uv run python ../report/build_proposal.py` -> `Aptiv_Project_Proposal.{docx,pdf}` (1 page).
  - PDF export: `& "D:\AI Lab Project\report\to_pdf.ps1" -Docx <path>` (Word COM; trailing Quit RPC error is harmless).
  - Diagrams: `report/diagrams/workflow2.html`, `architecture2.html` -> `render2.py`.
  - Screenshots: `report/shots.py public|app|live` (`APTIV_JOB=319f8a85-fe86-48d3-8e4b-c94e3685990d`).

## Known Code Debt / Open Items

- `backend/supabase/schema.sql`: still defines unused `semantic_match real` column on `public.candidates` (embeddings removed in `5af43f4`).
- `backend/app/pipeline.py`: `aggregate(rubric, ev, text="")` accepts an unused `text` parameter.
- `backend/pyproject.toml`: dev dependency group mixes test deps (`httpx`, `pytest`) with report deps (`matplotlib`, `playwright`, `python-docx`, `qrcode`).
- `backend/app/trace.py`: docstring still references "Phase 1" and "Phase 3".
- Clerk signup allowlist (restricting signup to the 4 group emails) is not yet implemented.

## Verification Status

- Not re-run during doc cleanup pass (no app logic modified).
- Last recorded results: `backend` `uv run pytest -q` -> 14/14 passing; `uv run python scripts/api_smoke.py 2` -> 20/20 passing (backend running); `frontend` `npm run build` passing.

## Recommended Next Steps

1. Review and commit current working tree changes (`pipeline.py`, launcher scripts, `Test Files/wrong_docs/`, doc cleanup).
2. Run `cd backend; uv run pytest -q` to verify the `pipeline.py` edit.
3. Optionally add `hook.cache.json` to `.gitignore` so tool cache files never re-dirty `git status`.
4. Optionally remove unused `semantic_match` column from `backend/supabase/schema.sql` and unused `text` param from `aggregate()` in `backend/app/pipeline.py`.

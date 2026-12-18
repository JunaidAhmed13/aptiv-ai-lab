# Aptiv: AI agents that screen CVs (AI Lab project)

Upload one job description and a batch of CVs. Five AI agents running on a **local model** read every CV, score it against the role with quotes as proof, check each other's work, and return a ranked shortlist with interview questions.

## How it fits together

```
Browser ──> Next.js website (frontend/, port 3000)
              │  /api/aptiv/*  server route: checks sign-in, adds secret key + user id
              ▼
            FastAPI backend (backend/, 127.0.0.1:8000)
              │  job queue ──> LangGraph agents ──> Ollama (qwen3:8b on the GPU, port 11434)
              ▼
            Supabase (cloud Postgres): jobs, candidates, agent trace. CV files are never stored.
```

| Agent | Job |
|---|---|
| JD Analyst | Turns the job description into a weighted rubric (editable before the run) |
| CV Parser | Turns each CV into structured data |
| Scorer | Scores each rubric item 0-10 with exact quotes from the CV |
| Verifier | Checks every quote with a search tool, audits claims, sends bad work back to the Scorer |
| Interviewer | Writes tailored questions for the top candidates |

Plus blind mode (hides identity before scoring).

## Run it

```powershell
& "D:\AI Lab Project\start-all.ps1"
```

Then open http://localhost:3000. Sign-in is switched off for local testing (`AUTH_DISABLED=true` in `frontend/.env.local`); remove that line before deploying.

## Folders

| Path | What |
|---|---|
| `backend/` | Python agents and API. Details and API reference: `backend/README.md`, viva guide: `backend/HOW_IT_WORKS.md` |
| `frontend/` | Aptiv Next.js website (Clerk auth, live SSE agent view, ranked results) |
| `AGENTS.md` | Rules, architecture, commands, and gotchas for coding agents |
| `HANDOFF.md` | Current project state, links, uncommitted changes, and next steps |
| `Test Files/` | Sample JD, CVs, and `wrong_docs/` test PDFs |
| `Final Deliverables/` | Packaged submission snapshot (report, proposal, screenshots, source copy) |
| `Start Aptiv.bat` / `start-all.ps1` | Starts Ollama, hidden tunnel, and FastAPI backend |
| `Stop Aptiv.bat` / `stop-all.ps1` | Stops the local backend, tunnel, and Ollama |

## Tests

```powershell
cd "D:\AI Lab Project\backend"
uv run pytest -q                          # 14 logic tests
uv run python scripts/api_smoke.py 3      # 20 end-to-end API checks (backend must be running)
uv run python scripts/verifier_probe.py 3 # planted-error test for the Verifier
```

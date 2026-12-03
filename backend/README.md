# Aptiv backend (AI Lab project)

Python backend for the Aptiv CV screener. Five AI agents run on a **local model** (Ollama, `qwen3:8b`, on the laptop's GPU). No cloud AI, no API key, and CV files are never saved.

## The agents

| # | Agent | What it does | Uses tools |
|---|---|---|---|
| 1 | **JD Analyst** | Reads the job description once and builds a weighted rubric of must-have and nice-to-have criteria. The recruiter can edit it before screening. | |
| 2 | **CV Parser** | Turns each CV into a structured profile (contact, jobs, education, skills, years). | |
| 3 | **Scorer** | Scores the candidate 0-10 on every rubric criterion. Each score must come with word-for-word quotes from the CV. | |
| 4 | **Verifier** | Audits the Scorer. Checks every quote really exists in the CV, then reviews every strength, concern and score. If something is wrong it **sends the candidate back to the Scorer with feedback** (the revise loop). | `find_quote` |
| 5 | **Interviewer** | Writes 5 tailored interview questions for each shortlisted candidate, aimed at their gaps and at confirming their claims. | |

Non-LLM helpers: **blind mode** (`redact`) removes name, email, phone, links, address, gender and personal-detail lines before scoring. **Embeddings** (`nomic-embed-text`) give each CV a semantic match score against the JD, used as a fast baseline and to process the best matches first.

### Per-CV agent graph (LangGraph)

```mermaid
graph TD
  start([start]) --> parse[CV Parser]
  parse --> blind[Blind mode: redact identity]
  blind --> score[Scorer]
  score --> verify[Verifier: find_quote tool + review]
  verify -- revise, max 1 loop --> score
  verify -- pass --> finalize[Evidence gate + clean-up]
  finalize --> e([end])
```

Job level: `JD Analyst -> embeddings -> per-CV graph (2 CVs at a time) -> rank -> Interviewer (top 3 scoring 5+)`.

### How the final score is decided (in code, not by the model)

1. **Evidence gate:** quotes not found in the CV are deleted. A criterion scored above 3 with no verified quote is lowered to 3.
2. **Claims the Verifier flagged** are removed from strengths and concerns if they survived the revision.
3. **Overall** = weighted average of criterion scores, using the rubric weights.
4. **Must-have cap:** if any must-have criterion is below 4, the overall is capped at 5.9.
5. **Recommendation:** 8+ Strongly recommend, 6.5+ Recommend, 5+ Consider, else Not recommended. The frontend marks 8+ as qualified.

## Run

Ollama must be running. Its tray app starts with Windows, and models are stored in `D:\Ollama\models`.

```powershell
cd "D:\AI Lab Project\backend"
.\start.ps1                      # or: uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Other commands:

```powershell
uv run pytest -q                                   # 14 logic tests, no model needed
uv run python scripts/api_smoke.py 3               # 20 end-to-end API checks (server must be running)
uv run python scripts/verifier_probe.py 3          # planted-error test: does the Verifier catch them?
uv run python scripts/screen_cli.py samples/jd_junior_python_backend.pdf "samples/cv_*.pdf"
uv run python scripts/make_samples.py              # regenerate the fictional sample PDFs
uv run python scripts/export_graph.py              # agent graph -> docs/agent_graph.mmd
```

## Settings (`.env`)

| Variable | Default | Meaning |
|---|---|---|
| `BACKEND_API_KEY` | (required) | Shared secret. The Next.js server must send it as `X-API-Key`. |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | CORS origins. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | empty | Set both to store results in Supabase (`supabase/schema.sql`). Empty = local JSON in `data/`. **SupabaseStore is written but not yet tested**: once a project exists, apply `schema.sql`, set both values, and re-run `scripts/api_smoke.py`. |
| `CHAT_MODEL` / `EMBED_MODEL` | `qwen3:8b` / `nomic-embed-text` | Ollama models. |
| `CV_CONCURRENCY` | `2` | CVs processed at once. Keep at or below Ollama's `OLLAMA_NUM_PARALLEL`. |
| `MAX_REVISIONS` | `1` | Verifier -> Scorer loops per CV. |
| `BLIND_MODE_DEFAULT` | `true` | Blind mode when the request doesn't say. |
| `INTERVIEW_TOP_N`, `INTERVIEW_MIN_SCORE` | `3`, `5` | Who gets interview questions. |
| `USE_EMBEDDINGS` | `true` | Semantic match pre-ranking. |
| `MAX_CVS` | `30` | CVs per job. |

## API

The server listens on `127.0.0.1:8000` only. The browser never calls it directly. The Next.js server routes call it after Clerk sign-in and add two headers:

- `X-API-Key: <BACKEND_API_KEY>`
- `X-User-Id: <Clerk user id>`. Every job read, list and delete is filtered by this, so users can't see each other's jobs.

| Method | Path | Body / query | Returns |
|---|---|---|---|
| GET | `/health` | none (no auth) | `{ollama, chat_model_ready, embed_model_ready, storage, queue_length}` |
| POST | `/rubric` | multipart `job_description` (PDF) | `{rubric}` (~10 s) |
| POST | `/jobs` | multipart `job_description`, `CV_1..CV_n` (PDFs); optional `label`, `blind_mode` (`true`/`false`), `rubric` (JSON string, an edited rubric) | **202** `{job_id, status, queue_position, cv_count, unreadable}` |
| GET | `/jobs?limit=50` | | `{jobs: [summary]}`, newest first |
| GET | `/jobs/{id}` | | full job: `status, rubric, summary, candidates[], events[], errors[]` (live data while running) |
| GET | `/jobs/{id}/events` | `Last-Event-ID` header or `?after=n` to resume | Server-Sent Events stream (below) |
| POST | `/jobs/{id}/cancel` | | `{status: "cancelling"}` |
| DELETE | `/jobs/{id}` | | `{deleted}` |
| POST | `/screen` | same as `/jobs` | blocking, returns the old n8n response shape `{candidates: [...]}`. It **also needs the two auth headers**, so the old, unmodified frontend can't call it. Prefer `/jobs`: this can take minutes. |

Errors: `400` bad input, `401` bad key or user id, `404` not found (or not yours), `409` wrong state, `503` model or key not configured.

### Live events (`/jobs/{id}/events`)

Each SSE message has `id: <seq>`, `event: <type>` and JSON `data`:

| event | data |
|---|---|
| `status` | `{status: queued/running/cancelling, queue_position?}` |
| `rubric` | `{rubric}` once the JD Analyst is done |
| `trace` | `{t, agent, event, message, data}`: one agent step, for the live agent-trace screen |
| `candidate` | `{candidate}` each time a CV finishes (sent again when interview questions are added) |
| `warning` | `{message}` |
| `done` | `{status: done/failed/cancelled, summary: {ranked, failed, qualified, top_score}, error}`. The stream then closes. |

### Candidate object

The fields the current frontend already reads stay exactly as before: `full_name, email, phone, position, overall_fit_score, recommendation, strengths, concerns_or_gaps, final_notes, submitted_date`. New fields:

```jsonc
{
  "rank": 1,
  "source_file": "cv_sara_malik.pdf",
  "semantic_match": 78.7,                 // embedding similarity to the JD, 0-100
  "must_have_cap_applied": false,
  "criteria": [{ "criterion": "...", "kind": "must", "weight": 5, "score": 8,
                 "evidence": ["exact quote from the CV"], "reasoning": "..." }],
  "verification": {
    "first_pass": { "quotes_checked": 9, "quotes_found": 9, "missing_quotes": [],
                    "unsupported_claims": [], "wrong_scores": [], "verdict": "pass" },
    "final": { ... }, "revisions": 0
  },
  "blind_mode": true,
  "redactions": ["name x3", "phone x2"],
  "interview_questions": [{ "question": "...", "targets": "...", "good_answer": "..." }],
  "profile": { "headline": "...", "total_years_experience": 2.5, "skills": [...], "work_experience": [...], ... }
}
```

## Layout

```
app/
  main.py        FastAPI app, auth, endpoints, SSE
  jobs.py        job queue, GPU worker thread, live event log
  pipeline.py    job orchestration, scoring maths, ranking
  graph.py       per-CV LangGraph (parse -> blind -> score <-> verify -> finalize)
  agents/        jd_analyst, cv_parser, scorer, verifier, interviewer (+ base)
  tools.py       find_quote, redact (blind mode), cosine
  llm.py         Ollama wrapper: JSON-schema output, validation, retry
  store.py       SupabaseStore / LocalStore
  schemas.py     Pydantic schemas = the JSON each agent must return
  pdf.py, trace.py, config.py
supabase/schema.sql   tables + RLS
scripts/              CLI, API smoke test, sample generator, graph export
tests/                pytest logic tests
samples/              fictional test PDFs
```

## Verifier quality

`scripts/verifier_probe.py` gives the Verifier an evaluation of a graphic designer's CV with 6 planted errors: a fake quote, 3 invented claims and 2 inflated scores. Result (2 Dec 2026): **caught 6/6 in every run** (18/18 over 3 runs). There was 1 false alarm per run: it flagged a true concern because that concern contradicted the fake quote. On real, mostly accurate evaluations it usually passes in ~1 s. It is lenient on borderline judgement calls, for example whether a design degree counts as "related".

Quotes shortened with "..." are accepted when every part is in the CV. The Scorer is also told not to use them.

## Performance (RTX 2070 Max-Q, 8 GB)

`qwen3:8b` runs 100% on the GPU, at about 46 tokens/s for one request. Ollama is set to `OLLAMA_NUM_PARALLEL=2` with flash attention and a q8 KV cache, so two CVs run at once. 5 CVs with all five agents: **~136 s** (it was 361 s before tuning). The first result streams in after ~35 s.

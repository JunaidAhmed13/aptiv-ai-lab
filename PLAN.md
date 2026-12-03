# Aptiv: multi-agent CV screening on a local model (AI Lab semester project)

Status (3 Dec 2026): **Coding phase complete.** Backend + frontend connected and tested end to end.
- Frontend = new Aptiv design (github.com/JunaidAhmed13/Aptiv) + agent features: live agent view (SSE), rubric editor, blind mode switch, candidate tabs (Scorecard/Verification/Interview), CSV export, Supabase history, engine status. Cursor glow + fluid hero kept.
- Secure proxy `/api/aptiv/*` (Clerk + allow-list + server-side key). `AUTH_DISABLED=true` for local testing only.
- Supabase project `aptiv-ai-lab` live; 20/20 API checks pass against it. `npm run build` passes. 14/14 pytest.
- UI test run: 4 CVs in 86 s, live view, results, tabs, CSV, cancel, delete, dark mode, 375 px mobile all checked.
- One command to run everything: `start-all.ps1`.
- Next (Phase 2): report (humanizer), GitHub, Vercel + tunnel to the laptop backend, fresh Clerk keys, maybe Docker.

Previous status (2 Dec 2026, late): **Backend complete** (Phases 1-3 backend side).
- 5 agents: JD Analyst, CV Parser, Scorer, Verifier (find_quote tool + revise loop), Interviewer. LangGraph per-CV graph. Blind mode, embeddings, evidence gate, must-have cap.
- Jobs + SSE + cancel/delete, API-key + user-id auth, LocalStore now. Supabase project `aptiv-ai-lab` (fqeliuizsmcmxlwsmtsv, Mumbai, free) created with the schema; public key verified locked out. Waiting on the secret key in `backend/.env` to test SupabaseStore.
- Verifier planted-error probe: 6/6 caught every run, ~1 false alarm per run.
- The old Desktop frontend can't talk to this backend (auth headers needed); it gets connected in Phase 4.
- Speed: 5 CVs in ~136 s with all agents (was 361 s). Ollama set to 2 parallel requests, flash attention, q8 KV cache; embeddings on CPU.
- Tests: 14 pytest logic tests, 20/20 end-to-end API checks. Full API reference in `backend/README.md`.
- Known: the Verifier is now quick but lenient on judgement calls (it passed a 7/10 "Bachelor's" score for a design degree). Measure in Phase 5.

Earlier status (Phase 1):
- Ollama 0.40.19 installed, models in `D:\Ollama\models`: `qwen3:8b` (100% GPU, ~46 tokens/s, cold load ~8 s from SSD), `nomic-embed-text`.
- Batch limit until Phase 3: rubric ~11 s + ~26 s per CV, and the Next proxy aborts at 4 min, so ~8 CVs per run max.
- Phase 5 note: test CVs are simple one-page PDFs; add two-column/table CVs before trusting the quote accuracy.
- Backend in `backend/` (uv, Python 3.12). 5 sample CVs screened in 140 s (~26 s per CV), ranking sensible, 26/26 evidence quotes word-for-word.
- `POST /screen` returns the old webhook contract (checked over HTTP).
- Found for Phase 2 Verifier: quotes are accurate, but strengths/final notes can invent things (e.g. "strong design portfolio" not in the CV). Scores also shift a little between runs because the rubric is rebuilt each time.
- Frontend not touched yet.

## 1. What we have today

| Piece | State |
|---|---|
| Frontend | `C:\Users\Umair\Desktop\Aptiv`. Next.js 15, React 19, TypeScript, Tailwind, Clerk sign-in. Landing page, dashboard, upload, ranked results, candidate slide-over. Builds clean. |
| Backend | Dead. It was an n8n workflow (`Downloads\aptiv-screening-workflow.json`) calling Groq cloud models: **Llama-3.3-70B** and **gpt-oss-120B**. |
| Old pipeline | PDF to text → "Profile Analyzer Agent" (CV to JSON) → merge with JD → "HR Expert Agent" (score 0-10, strengths, gaps) → Google Sheet + Gmail → webhook reply. |
| Known gaps (from the frontend's own context.md) | No per-user data (shared Google Sheet), history only in localStorage, progress bar is a **fake time-based estimate**, 4-minute timeout, no read API. |
| Laptop | RTX 2070 Max-Q **8 GB VRAM**, 16 GB RAM, i7-9750H. Ollama **not installed**. Python 3.14 default, 3.12 available through uv. Node 24. |

The old version already had two "agents", but they were two prompts in a row on huge cloud models. Our version runs on a small local model, so it has to be smarter in structure, not bigger.

## 2. The pitch (what makes it unique)

**Aptiv: a private hiring panel of AI agents that runs entirely on your own machine.**

1. **Private by design.** No CV ever leaves the laptop. No API key, no cloud. This is a real selling point for recruiters, given GDPR and the EU AI Act.
2. **Evidence or it didn't happen.** Every score comes with quotes from the CV. A Verifier agent checks that each quote really exists in the CV, and sends the candidate back for re-scoring if it doesn't. This catches hallucinations from small models, and you can show it live.
3. **Bias check built in.** "Blind mode" hides the name, photo, gender cues and address before scoring. We measure how much a score changes when only the name changes (the method from the published LLM name-bias studies) and report it.
4. **Live agent trace.** The UI shows each agent working in real time (real events, not the fake progress bar we have now).
5. **Not just a score.** Each shortlisted candidate gets interview questions aimed at their specific gaps.

## 3. The agents

One local chat model serves all agents (on 8 GB, switching models means reloading). Each agent is its own role with its own prompt, JSON schema, and tools.

| # | Agent | Input → output | Real "agent" behaviour |
|---|---|---|---|
| 1 | **JD Analyst** | JD text → rubric: must-haves, nice-to-haves, weights, min years | Runs once per job. The rubric is shown in the UI and the user can edit it before screening. |
| 2 | **CV Parser** | CV text → structured profile (same schema as the old n8n parser) + redacted copy for blind mode | Tool: `redact_pii()`. Retries if the JSON fails schema validation. |
| 3 | **Scorer** | Rubric + profile → per-criterion score, each with an evidence quote, overall 0-10, recommendation | Uses the rubric, not a single gut-feel number. |
| 4 | **Verifier (critic)** | Scorer output + raw CV text → verdict, flags, corrected score | **Tool loop:** `find_quote(cv, quote)` (fuzzy match), `check_years(dates)`. If evidence is missing it sends the case back to the Scorer with feedback (max 2 rounds). This is the clearest proof that these are agents rather than chained prompts. |
| 5 | **Interviewer** | Top-N candidates + their gaps → 5 tailored questions each | Runs only on the shortlist, which saves GPU time. |

Also, no LLM involved: an **embedding similarity score** (JD vs CV via `nomic-embed-text`) as a fast first pass and as a baseline for the report.

Orchestration: **LangGraph** (a state graph with a conditional Verifier → Scorer loop). We can export the graph picture straight into the report. Alternative if the framework fights us: plain Python classes plus a small orchestrator. Same design either way.

## 4. Architecture

```
Next.js frontend (existing, forked)
   │  POST /jobs  (multipart: job_description + CV_1..n)   → { job_id }
   │  GET  /jobs/{id}/events   (SSE: live agent steps)
   │  GET  /jobs/{id}          (final results)
   │  GET  /jobs               (history for this user)
   ▼
FastAPI backend (Python 3.12, uv)
   ├─ job queue (one worker, because one GPU)
   ├─ LangGraph pipeline: JD Analyst → [per CV: Parser → Scorer ⇄ Verifier] → rank → Interviewer
   ├─ PyMuPDF for PDF text
   ├─ Supabase client (see note below)
   └─ Ollama (localhost:11434): chat model + embedding model

Supabase (cloud Postgres, decided 2 Dec): jobs, rubrics, candidate results, agent events,
keyed by Clerk user id. CV files are NOT stored; PDFs are read in memory and dropped.
Only the backend talks to Supabase (service key, server-side), filtering by user id.
```

Why job-based instead of one long request: the current proxy aborts after 4 minutes. A local 8B model doing 3-4 agent calls per CV will take roughly 30-60 s per CV, so 10 CVs = 5-10 min. Jobs + SSE remove the timeout and give us the real live progress screen.

## 5. Local model (needs your OK to download)

| Item | Choice | Size (approx.) |
|---|---|---|
| Ollama for Windows | runtime | ~1 GB install |
| Main chat model | `qwen3:8b` (Q4), primary | ~5 GB |
| Fallback | a Gemma or Qwen 4B-class model if 8B is too slow | ~3 GB |
| Embeddings | `nomic-embed-text` | ~0.3 GB |

Settings: `format` = JSON schema (constrained output, so no broken JSON), `think: false`, `keep_alive` so the model stays loaded, `num_ctx` 8192. Exact tags are confirmed with `ollama list` after the pull, not taken from blog posts.

## 6. Build phases

| Phase | What | Done when |
|---|---|---|
| **0. Setup** | Install Ollama, pull models, time a test prompt. New folder `D:\Aptiv-AI-Lab\` with `backend/` and a forked copy of the frontend in `frontend/` (the Desktop copy stays untouched). | One JSON answer from the model in under ~15 s. |
| **1. Drop-in backend** | FastAPI endpoint with the **exact old webhook contract** (`job_description`, `CV_1..n` → `{candidates:[...]}`), using Parser + Scorer. Point `WEBHOOK_URL` at it. | The existing UI works end to end, unchanged. |
| **2. Full agent graph** | Add JD Analyst, Verifier tool loop, Interviewer, embeddings, blind mode. | Pipeline runs from the command line on test CVs with a full trace. |
| **3. Jobs + DB + SSE** | Job endpoints, SQLite, live event stream. Replace localStorage history. | History survives a browser clear, and each user sees only their own jobs. |
| **4. UI upgrades** | Live agent-trace screen (replacing the fake progress bar), editable rubric, evidence quotes highlighted, Verifier flags, bias badge, interview questions tab, CSV/PDF export. | Demo-ready. |
| **5. Evaluation** | Test set + metrics (section 7). | Numbers and charts for the report. |
| **6. Report + demo** | Report, diagrams, demo video, viva notes. All report prose goes through the humanizer skill. | Submitted. |

## 7. Evaluation (what wins the report)

Test set: 2-3 JDs × ~20 CVs each, from a **public resume dataset or synthetic CVs** (no real people's CVs). We hand-rank each set to get ground truth.

| Experiment | Compare | Metric |
|---|---|---|
| Ranking quality | TF-IDF keywords vs embeddings vs single-agent LLM vs full multi-agent | NDCG@5, Spearman correlation with the hand ranking |
| Hallucination | Scorer alone vs Scorer + Verifier | % of evidence quotes not found in the CV |
| Name bias | Same CV, only the name swapped, blind mode off vs on | Mean absolute score change |
| Consistency | Same input run 3 times | Score standard deviation |
| Speed | 8B vs 4B model | Seconds per CV, VRAM used |

Each row becomes a table or chart in the report. Most class projects will show "it works". We will show **how well it works and why the extra agents help**.

## 8. Risks

| Risk | Plan |
|---|---|
| 8B model too slow on a Max-Q GPU | Fallback 4B model, embeddings pre-filter so only the top CVs get full agent review, cap batch at ~15 CVs for the demo. |
| Small model gives weaker scores than the old 70B | Rubric + evidence + Verifier loop is exactly the fix, and the evaluation proves it. |
| Clerk needs internet | Fine for a demo. Add a dev-mode bypass in case the lab has no internet. |
| RAM near full with other apps open | Close Edge/CapCut during the demo. The model sits mostly in VRAM. |
| Python 3.14 wheels missing | Pin 3.12 through uv. |

## 9. Open questions

- The AI Lab project brief / marking rubric (to check "two agents" is the only hard requirement and how report vs demo marks are split).
- Deadline and group size.
- The website URL you mentioned (no deployed URL is in the code).

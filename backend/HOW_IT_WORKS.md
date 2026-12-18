# How the backend works (viva guide)

One model (qwen3:8b) runs locally in Ollama. Five agents use it, each with its
own job, its own instructions (system prompt) and its own output format.

## The files, one line each

| File | What it does |
|---|---|
| `app/main.py` | The web API (FastAPI). Checks the secret key, reads the uploaded PDFs, starts jobs, streams progress. |
| `app/jobs.py` | A queue with one worker thread, so only one screening uses the GPU at a time. Keeps a live event log per job. |
| `app/pipeline.py` | One screening from start to end: rubric, every CV through the graph, ranking, interview questions. |
| `app/graph.py` | The LangGraph graph for ONE CV: parse -> blind -> score -> verify -> (back to score once if needed) -> finalize. |
| `app/agents/` | The five agents. Each is a small class: a name, a system prompt, and a `run()` method. |
| `app/agents/base.py` | What every agent shares: send the prompt to the model, get back JSON that matches its schema, log it. |
| `app/llm.py` | Talks to Ollama. Forces the answer into a JSON schema and retries if it does not fit. |
| `app/schemas.py` | The output format of every agent (Pydantic models). These are also the JSON schemas given to the model. |
| `app/tools.py` | Plain-code tools: `find_quote` (is this quote really in the CV?) and `redact` (blind mode). |
| `app/pdf.py` | PDF to text, in memory. Files are never saved. |
| `app/store.py` | Saves jobs and results to Supabase. Every query is filtered by the user's id. |
| `app/trace.py` | A timestamped log of what each agent did. This is what the website shows live. |
| `app/config.py` | Settings from `.env`. |

## The five agents

1. **JD Analyst** reads the job description and writes a rubric: 4-7 criteria, each "must" or "nice", weight 1-5.
2. **CV Parser** turns the CV text into a profile: name, contact, jobs, education, skills.
3. **Scorer** gives each criterion a 0-10 score with a short quote from the CV as proof.
4. **Verifier** checks the Scorer. First a tool looks up every quote in the CV; then the model lists claims the CV does not support and scores that are clearly wrong. If it finds problems, the CV goes back to the Scorer once, with the problems listed.
5. **Interviewer** writes 5 questions for each shortlisted candidate, aimed at their weakest areas.

## Wrong files (a book, a recipe, a CV in the JD slot)

- **JD slot:** the JD Analyst first makes one short call that only asks "job description, CV, or other?". Anything but a job description stops the job with a clear message, so no CV is scored (about 3 s).
- **CV slot:** the CV Parser also decides `is_cv`. If the file is not a CV it is skipped and listed under errors, e.g. "recipe.pdf: not a CV (looks like: recipe), skipped". The other CVs still run.
- Tested 4 Dec 2026: 5 CVs, a book chapter, a recipe and an invoice in the JD slot were all rejected and the real JD accepted 3 of 3 times; the book, recipe, invoice and the JD in the CV slot were all skipped while Sara still ranked first (8.4). Test files: `Test Files/wrong_docs`.
- Code limits that were already there: only PDFs up to 10 MB, scanned PDFs with no text are rejected, and only the first 12,000 characters of a CV (8,000 of a JD) are read, so a whole book cannot tie up the GPU.

## What code decides (not the model)

- The overall score: weighted average of the criterion scores.
- Must-have rule: if any must-have scores below 4, the overall score is capped at 5.9.
- Evidence gate: a criterion score above 3 needs at least one quote that really is in the CV; otherwise it is lowered to 3.
- Blind mode: name, email, phone, links and gendered words are removed before the Scorer sees the CV.

## Why LangGraph

The per-CV flow has a loop (Verifier can send the CV back to the Scorer). LangGraph
describes that flow as a graph: each step is a node, arrows are edges, and one
conditional edge after `verify` decides "back to score" or "finalize". All nodes
read and write one shared state (the CV text, profile, scores, verification).


---

## Plain-English Viva Guide (merged from PROJECT_EXPLAINED.md)

### One-line answer
> Aptiv is a CV screener where five small AI agents split the work, running on a model on our own laptop, so it's free and no CV leaves our machine.

### Simple analogy
Think of the team like an exam board:
- **JD Analyst** writes the marking scheme (weighted rubric).
- **CV Parser** extracts the candidate's facts into a clean profile.
- **Scorer** marks the paper with verbatim quotes from the CV.
- **Verifier** is the second examiner (tool checks every quote, model checks claims/scores, sends back once if wrong).
- **Interviewer** prepares 5 viva questions for the top shortlisted candidates.

In code, an agent is a Python class with a **name**, a **role** (system prompt), and a **fixed Pydantic JSON schema**. All five agents share `qwen3:8b` locally.

### Why deterministic code rules matter
Models are bad at arithmetic and sometimes invent things, so plain code decides:
- **Final score** = weighted average of criterion scores.
- **Must-have rule**: any `must` criterion below 4 caps overall score at `5.9`.
- **Proof rule**: any score above 3 without a verified quote drops to `3`.
- **Blind mode**: strips name, email, phone, links, personal lines, and gendered words before scoring.

### Real demo run
- Role: Junior Python Backend Developer (2 CVs) -> Sara **8.4** ("Strongly recommend"), Bilal **3.8** ("Not recommended").
- Took ~1 minute on the laptop; 3 repeated runs of 5 CVs gave the same ranking all 3 times.
- Verifier planted-error test: caught 18 of 18 planted mistakes across probe runs.

### Likely viva questions
- **Where are the agents in code?** `backend/app/agents/`, one file per agent extending `Agent` in `base.py`.
- **Why a local model instead of ChatGPT?** Free, and CVs are private data that never leave the laptop.
- **How do you stop hallucinations?** Required verbatim quotes + `find_quote()` tool check + Verifier revise loop + evidence gate.
- **Can the LLM override the final score?** No — code computes the weighted average and enforces the must-have cap and proof rule.
- **What does Supabase store?** Jobs, scores, quotes, and agent trace logs — never raw CV PDFs.
- **What are the limits?** Text-based PDFs only (no scanned images), ~30 s per CV on laptop GPU, engine only runs while the laptop is on.

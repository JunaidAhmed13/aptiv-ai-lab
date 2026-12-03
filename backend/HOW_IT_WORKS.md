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

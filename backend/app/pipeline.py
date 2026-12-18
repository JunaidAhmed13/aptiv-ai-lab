"""Job-level orchestration.

  1. JD Analyst builds the rubric (or the user supplies an edited one).
  2. Each CV runs through the per-CV agent graph (graph.py):
     CV Parser -> blind mode -> Scorer <-> Verifier -> evidence gate.
  3. Ranking. The overall score is computed in code from criterion scores:
       weighted average (rubric weights); capped at 5.9 if any must-have < 4.
  4. Interviewer writes questions for the shortlist.
"""

from __future__ import annotations

import threading
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime
from typing import Callable

from rapidfuzz import fuzz, process, utils

from . import config
from .agents import Interviewer, JDAnalyst
from .graph import build_cv_graph
from .schemas import CandidateProfile, Evaluation, Rubric
from .trace import Trace

# One GPU: only one job runs at a time.
GPU_LOCK = threading.Lock()

MUST_HAVE_FLOOR = 4
MUST_HAVE_CAP = 5.9


class Cancelled(Exception):
    pass


@dataclass
class CvInput:
    label: str  # file name
    text: str


def recommendation_for(score: float) -> str:
    if score >= 8:
        return "Strongly recommend"
    if score >= 6.5:
        return "Recommend"
    if score >= 5:
        return "Consider"
    return "Not recommended"


def aggregate(rubric: Rubric, ev: Evaluation, text: str = "") -> tuple[float, list[dict]]:
    """Match the scorer's items to rubric criteria and compute the overall score."""
    by_name = {s.criterion: s for s in ev.criterion_scores}
    rows: list[dict] = []
    total = weight_sum = 0.0
    capped = False

    for c in rubric.criteria:
        if c.name in by_name:  # exact name first; fuzzy only as a fallback
            s = by_name[c.name]
        else:
            # default_process lowercases and strips punctuation, so "SQL" matches "sql"
            match = process.extractOne(c.name, list(by_name), scorer=fuzz.token_sort_ratio,
                                       processor=utils.default_process) if by_name else None
            s = by_name[match[0]] if match and match[1] >= 70 else None
        score = s.score if s else 0
        rows.append({
            "criterion": c.name,
            "kind": c.kind,
            "weight": c.weight,
            "score": score,
            "evidence": s.evidence if s else [],
            "reasoning": s.reasoning if s else "Not scored by the model.",
        })
        total += score * c.weight
        weight_sum += c.weight
        if c.kind == "must" and score < MUST_HAVE_FLOOR:
            capped = True

    overall = total / weight_sum if weight_sum else 0.0
    if capped:
        overall = min(overall, MUST_HAVE_CAP)
    return round(overall, 1), rows


def _phrases(items: list[str]) -> str:
    # The frontend splits on commas/semicolons, so keep each phrase comma-free.
    return ", ".join(i.replace(",", " /").replace(";", " /").strip() for i in items if i.strip())


def to_candidate(state: dict, rubric: Rubric, blind_mode: bool) -> dict:
    profile: CandidateProfile = state["profile"]
    ev: Evaluation = state["evaluation"]
    overall, rows = aggregate(rubric, ev)
    first = state.get("first_verification")
    last = state.get("verification")
    capped = any(r["kind"] == "must" and r["score"] < MUST_HAVE_FLOOR for r in rows)
    return {
        # --- the exact contract the existing frontend expects ---
        "full_name": profile.full_name,
        "email": profile.email,
        "phone": profile.phone,
        "position": rubric.role_title,
        "overall_fit_score": overall,
        "recommendation": recommendation_for(overall),
        "strengths": _phrases(ev.strengths),
        "concerns_or_gaps": _phrases(ev.concerns_or_gaps),
        "final_notes": ev.final_notes,
        "submitted_date": datetime.now().strftime("%Y%m%d-%H%M%S"),
        # --- extras ---
        "source_file": state["label"],
        "must_have_cap_applied": capped,
        "criteria": rows,
        "verification": {
            "first_pass": first.as_dict() if first else None,
            "final": last.as_dict() if last else None,
            "revisions": state.get("revisions", 0),
        },
        "blind_mode": blind_mode,
        "redactions": state.get("redactions", []),
        "profile": profile.model_dump(),
        "interview_questions": [],
    }


def run_job(
    jd_text: str,
    cvs: list[CvInput],
    trace: Trace,
    *,
    rubric: Rubric | None = None,
    blind_mode: bool = config.BLIND_MODE_DEFAULT,
    on_rubric: Callable[[Rubric], None] | None = None,
    on_candidate: Callable[[dict], None] | None = None,
    is_cancelled: Callable[[], bool] = lambda: False,
) -> dict:
    started = time.perf_counter()
    with GPU_LOCK:
        trace.add("Pipeline", "info",
                  f"screening {len(cvs)} CV(s) with {config.CHAT_MODEL}, blind mode {'on' if blind_mode else 'off'}")

        # 1. rubric
        if rubric is None:
            rubric = JDAnalyst(trace).run(jd_text[: config.MAX_JD_CHARS])
        else:
            trace.add("JD Analyst", "info", "using the rubric supplied by the recruiter")
        trace.add("JD Analyst", "info", f"{rubric.role_title}: " + "; ".join(
            f"{c.name} ({c.kind}, w{c.weight})" for c in rubric.criteria))
        if on_rubric:
            on_rubric(rubric)

        # 2. per-CV agent graph, CV_CONCURRENCY CVs at a time (Ollama batches them on the GPU)
        graph = build_cv_graph(rubric, trace, blind_mode)
        candidates: list[dict] = []
        errors: list[dict] = []
        texts: dict[str, str] = {}
        done_count = 0
        lock = threading.Lock()

        def process(i: int, cv: CvInput) -> None:
            nonlocal done_count
            if is_cancelled():
                return
            trace.add("Pipeline", "info", f"candidate {i} of {len(cvs)}: {cv.label}", index=i, total=len(cvs))
            try:
                state = graph.invoke({"label": cv.label, "raw_text": cv.text[: config.MAX_CV_CHARS]})
                cand = to_candidate(state, rubric, blind_mode)
                with lock:
                    texts[cv.label] = state["text"]
                    candidates.append(cand)
                    done_count += 1
                trace.add("Pipeline", "info",
                          f"{cv.label}: {cand['overall_fit_score']} / 10, {cand['recommendation']} "
                          f"({done_count}/{len(cvs)} done)", score=cand["overall_fit_score"])
                if on_candidate:
                    on_candidate(cand)
            except Exception as err:  # one bad CV must not sink the whole batch
                with lock:
                    errors.append({"file": cv.label, "error": str(err)})
                    done_count += 1
                trace.add("Pipeline", "error", f"{cv.label}: {err}")

        with ThreadPoolExecutor(max_workers=max(1, config.CV_CONCURRENCY)) as pool:
            list(pool.map(lambda a: process(*a), enumerate(cvs, 1)))
        if is_cancelled():
            raise Cancelled()

        # 3. rank
        candidates.sort(key=lambda c: c["overall_fit_score"], reverse=True)
        for rank, c in enumerate(candidates, 1):
            c["rank"] = rank

        # 4. interview questions for the shortlist
        shortlist = [c for c in candidates if c["overall_fit_score"] >= config.INTERVIEW_MIN_SCORE]
        shortlist = shortlist[: config.INTERVIEW_TOP_N]
        if shortlist:
            interviewer = Interviewer(trace)

            def interview(c: dict) -> None:
                if is_cancelled():
                    return
                try:
                    kit = interviewer.run(rubric, c, texts[c["source_file"]], c["source_file"])
                    c["interview_questions"] = [q.model_dump() for q in kit.questions]
                    if on_candidate:
                        on_candidate(c)
                except Exception as err:
                    trace.add("Interviewer", "error", f"{c['source_file']}: {err}")

            with ThreadPoolExecutor(max_workers=max(1, config.CV_CONCURRENCY)) as pool:
                list(pool.map(interview, shortlist))
            if is_cancelled():
                raise Cancelled()
        else:
            trace.add("Interviewer", "info", f"no candidate reached {config.INTERVIEW_MIN_SCORE}; no interviews")

        duration = round(time.perf_counter() - started, 1)
        trace.add("Pipeline", "info",
                  f"done in {duration} s: {len(candidates)} ranked, {len(errors)} failed, "
                  f"{len(shortlist)} shortlisted for interview")
        return {
            "candidates": candidates,
            "rubric": rubric.model_dump(),
            "errors": errors,
            "duration_s": duration,
            "model": config.CHAT_MODEL,
            "blind_mode": blind_mode,
        }


def screen(jd_text: str, cvs: list[CvInput], trace: Trace | None = None, **kw) -> dict:
    """Synchronous helper for the command-line scripts."""
    trace = trace or Trace()
    result = run_job(jd_text, cvs, trace, **kw)
    result["trace"] = trace.as_list()
    return result

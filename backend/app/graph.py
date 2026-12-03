"""Per-CV agent graph (LangGraph).

    START -> parse -> blind -> score -> verify --pass--------------> finalize -> END
                                 ^          |
                                 +-revise---+   (at most MAX_REVISIONS times)

- parse:    CV Parser agent extracts the profile (sees the full CV, so contact
            details can be shown to the recruiter).
- blind:    if blind mode is on, the identity is redacted before scoring.
- score:    Scorer agent. On a revise loop it also gets the Verifier's feedback.
- verify:   Verifier agent. Full review (tools + model) on the first pass; after a
            revision only the exact quote tool runs, to save GPU time.
- finalize: evidence gate + clean-up, in code.
"""

from __future__ import annotations

from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph
from rapidfuzz import fuzz

from . import config
from .agents import CVParser, Scorer, Verification, Verifier
from .agents.verifier import check_quotes
from .schemas import CandidateProfile, Evaluation, Rubric
from .tools import find_quote, redact
from .trace import Trace

EVIDENCE_GATE = 3  # a criterion score above this needs at least one verified quote


class CVState(TypedDict, total=False):
    label: str
    raw_text: str
    text: str  # what the Scorer/Verifier see (redacted in blind mode)
    redactions: list[str]
    profile: CandidateProfile
    evaluation: Evaluation
    verification: Verification
    first_verification: Verification
    revisions: int
    history: list[dict[str, Any]]


def build_cv_graph(rubric: Rubric, trace: Trace, blind_mode: bool):
    parser, scorer, verifier = CVParser(trace), Scorer(trace), Verifier(trace)

    def parse(s: CVState) -> CVState:
        return {"profile": parser.run(s["raw_text"], s["label"]), "revisions": 0, "history": []}

    def blind(s: CVState) -> CVState:
        if not blind_mode:
            return {"text": s["raw_text"], "redactions": []}
        text, removed = redact(s["raw_text"], s["profile"].full_name)
        trace.add("Blind mode", "tool", f"{s['label']}: removed " + (", ".join(removed) or "nothing"))
        return {"text": text, "redactions": removed}

    def score(s: CVState) -> CVState:
        v = s.get("verification")
        if v is not None and v.needs_revision:
            ev = scorer.run(rubric, s["profile"], s["text"], s["label"],
                            feedback=v.feedback, previous=s["evaluation"])
            return {"evaluation": ev, "revisions": s["revisions"] + 1,
                    "history": s["history"] + [{"round": s["revisions"], "verification": v.as_dict()}]}
        return {"evaluation": scorer.run(rubric, s["profile"], s["text"], s["label"])}

    def verify(s: CVState) -> CVState:
        full = s["revisions"] == 0
        v = verifier.run(rubric, s["evaluation"], s["text"], s["label"]) if full \
            else quick_verify(s["evaluation"], s["text"], s["label"], trace)
        out: CVState = {"verification": v}
        if full:
            out["first_verification"] = v
        return out

    def route(s: CVState) -> str:
        if s["verification"].needs_revision and s["revisions"] < config.MAX_REVISIONS:
            trace.add("Verifier", "info", f"{s['label']}: sending back to the Scorer")
            return "score"
        return "finalize"

    def finalize(s: CVState) -> CVState:
        ev = apply_gates(s["evaluation"], s["text"], s.get("first_verification"))
        return {"evaluation": ev}

    g = StateGraph(CVState)
    g.add_node("parse", parse)
    g.add_node("blind", blind)
    g.add_node("score", score)
    g.add_node("verify", verify)
    g.add_node("finalize", finalize)
    g.add_edge(START, "parse")
    g.add_edge("parse", "blind")
    g.add_edge("blind", "score")
    g.add_edge("score", "verify")
    g.add_conditional_edges("verify", route, {"score": "score", "finalize": "finalize"})
    g.add_edge("finalize", END)
    return g.compile()


def quick_verify(ev: Evaluation, text: str, label: str, trace: Trace) -> Verification:
    """Tool-only re-check after a revision (no model call)."""
    v = check_quotes(ev, text)
    v.verdict = "revise" if v.missing_quotes else "pass"
    trace.add("Verifier", "tool",
              f"re-check {label}: {v.quotes_found}/{v.quotes_checked} quotes found, verdict {v.verdict.upper()}")
    return v


def _same_claim(a: str, b: str) -> bool:
    # token_sort (not token_set): a short flagged claim must not match a longer, different one.
    return fuzz.token_sort_ratio(a.lower(), b.lower()) >= 85


def apply_gates(ev: Evaluation, text: str, first: Verification | None) -> Evaluation:
    """Final safety net, applied in code whatever the agents did:
    1. drop evidence quotes that are not in the CV;
    2. a score above EVIDENCE_GATE with no verified quote is lowered to EVIDENCE_GATE;
    3. drop strengths/concerns the Verifier flagged as unsupported if they survived the revision.
    """
    ev = ev.model_copy(deep=True)
    for cs in ev.criterion_scores:
        cs.evidence = [q for q in cs.evidence if find_quote(text, q)[0]]
        if not cs.evidence and cs.score > EVIDENCE_GATE:
            cs.reasoning += f" [Score lowered from {cs.score} to {EVIDENCE_GATE}: no verified evidence.]"
            cs.score = EVIDENCE_GATE
    if first is not None and first.unsupported_claims:
        bad = [c["claim"] for c in first.unsupported_claims]
        ev.strengths = [x for x in ev.strengths if not any(_same_claim(x, b) for b in bad)]
        ev.concerns_or_gaps = [x for x in ev.concerns_or_gaps if not any(_same_claim(x, b) for b in bad)]
    return ev

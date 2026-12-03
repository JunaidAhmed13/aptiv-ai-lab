"""Verifier: the critic agent.

Step 1 (tool, exact): every evidence quote is looked up in the CV text with
        find_quote. Missing quotes are hard failures.
Step 2 (model):       the model lists only the PROBLEMS it finds: claims in the
        strengths / concerns / notes the CV does not support, and criterion scores
        that are clearly wrong.
Decision (code):      revise if any quote is missing, any claim is unsupported, or
        any score is off by SCORE_TOLERANCE points or more. The pipeline then
        sends the candidate back to the Scorer with the feedback (graph.py).
"""

from __future__ import annotations

from dataclasses import dataclass, field

from ..schemas import Evaluation, Rubric, VerifierReview
from ..tools import find_quote
from .base import Agent

SCORE_TOLERANCE = 3  # smaller disagreements are judgement calls, not errors


@dataclass
class Verification:
    quotes_checked: int = 0
    quotes_found: int = 0
    missing_quotes: list[dict] = field(default_factory=list)  # {criterion, quote, similarity}
    unsupported_claims: list[dict] = field(default_factory=list)  # {claim, issue}
    wrong_scores: list[dict] = field(default_factory=list)  # {criterion, given_score, suggested_score, issue}
    verdict: str = "pass"
    feedback: str = ""
    model_checked: bool = False

    @property
    def needs_revision(self) -> bool:
        return self.verdict == "revise"

    def as_dict(self) -> dict:
        return {
            "quotes_checked": self.quotes_checked,
            "quotes_found": self.quotes_found,
            "missing_quotes": self.missing_quotes,
            "unsupported_claims": self.unsupported_claims,
            "wrong_scores": self.wrong_scores,
            "verdict": self.verdict,
            "model_checked": self.model_checked,
        }


def check_quotes(ev: Evaluation, cv_text: str) -> Verification:
    """Tool step, shared by the full and the quick (post-revision) check."""
    v = Verification()
    for cs in ev.criterion_scores:
        for quote in cs.evidence:
            v.quotes_checked += 1
            found, sim = find_quote(cv_text, quote)
            if found:
                v.quotes_found += 1
            else:
                v.missing_quotes.append({"criterion": cs.criterion, "quote": quote, "similarity": sim})
    return v


class Verifier(Agent):
    name = "Verifier"
    role = (
        "You audit another AI's candidate evaluation against the original CV. Report ONLY real "
        "problems; return empty lists if the evaluation is accurate.\n"
        "unsupported_claims: check each item in strengths, concerns_or_gaps, and each sentence "
        "of final_notes. List one only if it states something the CV does not say, overstates "
        "the CV, or calls a degree/experience relevant when the rubric does not ask for it. "
        "A concern that something is MISSING is fine if the CV indeed lacks it. "
        "Copy the claim text exactly.\n"
        "wrong_scores: list a criterion only if its score is clearly wrong given the CV, "
        "off by 3 or more points (e.g. 8 with no evidence, or 0 when the CV clearly shows it). "
        "Do not list small judgement differences.\n"
        "Never comment on the candidate's name, gender, age or nationality."
    )

    def run(self, rubric: Rubric, ev: Evaluation, cv_text: str, label: str) -> Verification:
        # ---- step 1: tool ----
        v = check_quotes(ev, cv_text)
        self.trace.add(
            self.name, "tool",
            f"find_quote on {label}: {v.quotes_found}/{v.quotes_checked} quotes found in the CV",
            missing=len(v.missing_quotes),
        )

        # ---- step 2: model ----
        tool_report = (
            "All evidence quotes were found word-for-word in the CV."
            if not v.missing_quotes else
            "These evidence quotes were NOT found word-for-word in the CV. They may be invented, "
            "or a real fact quoted inexactly: check the CV text yourself before judging the fact:\n" +
            "\n".join(f"- [{m['criterion']}] \"{m['quote']}\"" for m in v.missing_quotes)
        )
        user = (
            "RUBRIC CRITERIA:\n" +
            "\n".join(f"- {c.name} ({c.kind}): {c.description}" for c in rubric.criteria) +
            f"\n\nEVALUATION TO CHECK:\n{ev.model_dump_json(indent=1)}\n\n"
            f"TOOL RESULT (quote search):\n{tool_report}\n\n"
            f"CV TEXT:\n===\n{cv_text}\n==="
        )
        review: VerifierReview = self.ask(user, VerifierReview, f"reviewed {label}")
        v.model_checked = True

        criteria = {c.name for c in rubric.criteria}
        given = {cs.criterion: cs.score for cs in ev.criterion_scores}
        # Drop "claims" that are just criterion names (a small-model confusion).
        v.unsupported_claims = [
            {"claim": c.claim, "issue": c.issue} for c in review.unsupported_claims
            if c.claim.strip() and c.claim.strip() not in criteria
        ]
        # Keep only real disagreements, judged on the score the Scorer actually gave.
        v.wrong_scores = [
            {"criterion": w.criterion, "given_score": given.get(w.criterion, w.given_score),
             "suggested_score": w.suggested_score, "issue": w.issue}
            for w in review.wrong_scores
            if abs(given.get(w.criterion, w.given_score) - w.suggested_score) >= SCORE_TOLERANCE
        ]

        problems: list[str] = []
        for m in v.missing_quotes:
            problems.append(
                f"- Evidence for '{m['criterion']}' is not an exact quote: \"{m['quote']}\". Replace it with "
                "one continuous piece of text copied from the CV. Lower the score only if the CV really lacks it.")
        for c in v.unsupported_claims:
            problems.append(f"- Unsupported claim: \"{c['claim']}\" ({c['issue']}). Remove or correct it.")
        for w in v.wrong_scores:
            problems.append(f"- '{w['criterion']}' scored {w['given_score']}, should be about "
                            f"{w['suggested_score']}: {w['issue']}")

        v.verdict = "revise" if problems else "pass"
        v.feedback = "\n".join(problems)
        self.trace.add(
            self.name, "info",
            f"{label}: verdict {v.verdict.upper()}"
            + (f" ({len(v.missing_quotes)} bad quotes, {len(v.unsupported_claims)} unsupported claims, "
               f"{len(v.wrong_scores)} wrong scores)" if problems else ""),
        )
        return v

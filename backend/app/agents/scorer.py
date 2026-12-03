from ..schemas import CandidateProfile, Evaluation, Rubric
from .base import Agent


class Scorer(Agent):
    """Scores one candidate against the rubric, one criterion at a time, with evidence.
    Can be sent back by the Verifier with feedback to produce a revised evaluation."""

    name = "Scorer"
    role = (
        "You are a strict, fair hiring evaluator. Score the candidate against EACH rubric "
        "criterion separately.\n"
        "Rules:\n"
        "- Return one criterion_scores item per rubric criterion, using the exact criterion name.\n"
        "- score 0-10: 0-3 no/weak evidence, 4-6 partial, 7-8 clearly meets, 9-10 clearly exceeds.\n"
        "- reasoning: one short sentence.\n"
        "- evidence: 1-2 SHORT quotes (under 15 words) copied word-for-word from the CV TEXT. "
        "If there is no evidence, return an empty list and score 0-3. Never paraphrase inside quotes "
        "and never use '...' to join parts; quote one continuous piece of text.\n"
        "- Judge only job-relevant facts. Ignore name, gender, age, nationality, photo, address.\n"
        "- strengths / concerns_or_gaps: up to 5 short phrases each, no commas inside a phrase. "
        "Every strength must be something the CV actually states. Do not praise things the CV "
        "does not show (e.g. a portfolio, leadership, communication) and do not call a degree "
        "or experience 'relevant' unless the rubric says it is.\n"
        "- final_notes: 2-3 plain sentences a recruiter can act on, only stating facts from the CV."
    )

    def run(
        self,
        rubric: Rubric,
        profile: CandidateProfile,
        cv_text: str,
        label: str,
        feedback: str = "",
        previous: Evaluation | None = None,
    ) -> Evaluation:
        user = (
            f"RUBRIC:\n{rubric.model_dump_json(indent=1)}\n\n"
            f"PARSED FACTS: total_years_experience={profile.total_years_experience}, "
            f"headline={profile.headline!r}\n\n"
            f"CV TEXT (quote evidence from here):\n===\n{cv_text}\n==="
        )
        if feedback and previous is not None:
            user += (
                f"\n\nYOUR PREVIOUS EVALUATION:\n{previous.model_dump_json(indent=1)}\n\n"
                f"A VERIFIER CHECKED IT AGAINST THE CV AND FOUND THESE PROBLEMS:\n{feedback}\n\n"
                "Return a corrected evaluation. Fix every problem listed; keep what was correct."
            )
            return self.ask(user, Evaluation, f"re-scored {label} after Verifier feedback")
        return self.ask(user, Evaluation, f"scored {label}")

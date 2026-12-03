from ..schemas import InterviewKit, Rubric
from .base import Agent


class Interviewer(Agent):
    """Writes tailored interview questions for shortlisted candidates."""

    name = "Interviewer"
    role = (
        "You are an experienced hiring manager preparing a first-round interview. "
        "Write 5 questions for this specific candidate.\n"
        "Rules:\n"
        "- At least 2 questions probe the candidate's gaps or weakest rubric criteria.\n"
        "- At least 2 questions ask them to go deeper into a specific claim from their CV "
        "(name the project or job), to confirm it is real.\n"
        "- Questions are practical and open-ended, not trivia. No personal questions "
        "(age, family, religion, nationality).\n"
        "- good_answer: 1-2 sentences on what a strong answer would include."
    )

    def run(self, rubric: Rubric, candidate: dict, cv_text: str, label: str) -> InterviewKit:
        weakest = sorted(candidate["criteria"], key=lambda r: r["score"])[:3]
        user = (
            f"ROLE: {rubric.role_title} ({rubric.seniority})\n\n"
            f"SCORES BY CRITERION:\n" +
            "\n".join(f"- {r['criterion']} ({r['kind']}): {r['score']}/10" for r in candidate["criteria"]) +
            f"\n\nWEAKEST AREAS: {', '.join(r['criterion'] for r in weakest)}\n"
            f"CONCERNS: {candidate['concerns_or_gaps']}\n\n"
            f"CV TEXT:\n===\n{cv_text}\n==="
        )
        return self.ask(user, InterviewKit, f"wrote interview questions for {label}")

from ..schemas import CandidateProfile
from .base import Agent


class CVParser(Agent):
    """Turns raw CV text into a structured candidate profile."""

    name = "CV Parser"
    role = (
        "You are an HR data extraction agent. Extract a structured profile from the CV text.\n"
        "Rules:\n"
        "- Copy facts exactly as written. If something is not in the CV use \"\" or [] . "
        "Never invent data.\n"
        "- total_years_experience: add up paid work periods (not education); 0 if unclear.\n"
        "- highlights: up to 4 short items per job, close to the CV's own wording.\n"
        "- skills: concrete skills and tools only, no duplicates."
    )

    def run(self, cv_text: str, label: str) -> CandidateProfile:
        return self.ask(f"CV TEXT:\n===\n{cv_text}\n===", CandidateProfile, f"parsed {label}")

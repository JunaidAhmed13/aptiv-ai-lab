from ..schemas import CandidateProfile
from .base import Agent, WrongDocument


class CVParser(Agent):
    """Turns raw CV text into a structured candidate profile."""

    name = "CV Parser"
    role = (
        "You are an HR data extraction agent. Extract a structured profile from the CV text.\n"
        "Rules:\n"
        "- First decide is_cv and document_type. If the text is not a CV/resume (a book, an "
        "article, a job ad, an invoice...), set is_cv false and leave the other fields empty.\n"
        "- Copy facts exactly as written. If something is not in the CV use \"\" or [] . "
        "Never invent data.\n"
        "- total_years_experience: add up paid work periods (not education); 0 if unclear.\n"
        "- highlights: up to 4 short items per job, close to the CV's own wording.\n"
        "- skills: concrete skills and tools only, no duplicates."
    )

    def run(self, cv_text: str, label: str) -> CandidateProfile:
        profile = self.ask(f"CV TEXT:\n===\n{cv_text}\n===", CandidateProfile, f"parsed {label}")
        if not profile.is_cv:  # skipped: not scored, not ranked, listed as an error
            raise WrongDocument(f"not a CV (looks like: {profile.document_type or 'something else'}), skipped")
        return profile

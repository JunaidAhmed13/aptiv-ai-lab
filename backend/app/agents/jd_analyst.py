from typing import Literal

from pydantic import BaseModel, Field

from ..llm import chat_json
from ..schemas import Rubric
from .base import Agent, WrongDocument

CHECK_ROLE = (
    "You classify one document. A job description is written by an employer about a role they "
    "want to fill (responsibilities, requirements). A CV/resume is written by one person about "
    "their own name, contact details, education and past jobs. Anything else is 'other'."
)


class DocCheck(BaseModel):
    document_type: Literal["job_description", "cv_resume", "other"]
    looks_like: str = Field(description="1-3 words only, e.g. novel, invoice, recipe")


class JDAnalyst(Agent):
    """Reads the job description once and turns it into a scoring rubric."""

    name = "JD Analyst"
    role = (
        "You are a senior technical recruiter. You read a job description and turn it "
        "into a short, fair scoring rubric.\n"
        "Rules:\n"
        "- 4 to 7 criteria. Each must be checkable from a CV (skills, experience, education, "
        "certifications, domain). Never use age, gender, nationality, photo or similar.\n"
        "- kind='must' only for requirements the JD states as required; everything else 'nice'.\n"
        "- weight 1-5 by how central it is to the job.\n"
        "- min_years_experience: the number the JD asks for, or 0 if it does not say.\n"
        "- Use only what the JD says. Do not invent requirements."
    )

    def run(self, jd_text: str) -> Rubric:
        # Step 1: is this really a job description? (short separate call, ~3 s)
        check, _ = chat_json(CHECK_ROLE, f"DOCUMENT:\n===\n{jd_text[:4000]}\n===", DocCheck)
        if check.document_type != "job_description":
            kind = "a CV" if check.document_type == "cv_resume" else "some other document"
            self.trace.add(self.name, "error", f"not a job description ({check.looks_like})")
            raise WrongDocument(f"The job description file is not a job description (it looks like {kind}).")
        # Step 2: build the rubric
        return self.ask(f"JOB DESCRIPTION:\n===\n{jd_text}\n===", Rubric, "built rubric")

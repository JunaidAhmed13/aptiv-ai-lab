"""Structured outputs for each agent. These Pydantic models double as the
JSON schemas that constrain the local model's output."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


# ---------- JD Analyst ----------

class Criterion(BaseModel):
    name: str = Field(description="Short label, e.g. 'Python backend experience'")
    description: str = Field(description="What a candidate must show to meet it")
    kind: Literal["must", "nice"]
    weight: int = Field(ge=1, le=5, description="Importance, 5 = critical")


class Rubric(BaseModel):
    role_title: str
    seniority: Literal["intern", "junior", "mid", "senior", "lead", "unspecified"]
    min_years_experience: float = Field(ge=0)
    criteria: list[Criterion] = Field(min_length=3, max_length=8)


# ---------- CV Parser ----------

class Education(BaseModel):
    degree: str
    field_of_study: str
    institution: str
    end_year: str


class Job(BaseModel):
    company: str
    position: str
    start_date: str
    end_date: str
    highlights: list[str]


class CandidateProfile(BaseModel):
    is_cv: bool = Field(
        default=True, description="False if the text is not a CV/resume (e.g. a book, article, job ad)")
    document_type: str = Field(default="CV", description="What the document is, in 1-3 words")
    full_name: str
    email: str
    phone: str
    location: str
    headline: str
    total_years_experience: float = Field(ge=0)
    education: list[Education]
    work_experience: list[Job]
    skills: list[str]
    certifications: list[str]
    languages: list[str]


# ---------- Scorer ----------

class CriterionScore(BaseModel):
    criterion: str = Field(description="Exact criterion name from the rubric")
    score: int = Field(ge=0, le=10)
    evidence: list[str] = Field(description="Exact short quotes copied from the CV text; empty if none")
    reasoning: str


class Evaluation(BaseModel):
    criterion_scores: list[CriterionScore]
    strengths: list[str] = Field(max_length=6)
    concerns_or_gaps: list[str] = Field(max_length=6)
    final_notes: str


# ---------- Verifier ----------

class UnsupportedClaim(BaseModel):
    claim: str = Field(description="The exact strength, concern or final_notes sentence that is wrong")
    issue: str = Field(description="Why the CV does not support it")


class WrongScore(BaseModel):
    criterion: str = Field(description="Exact rubric criterion name")
    given_score: int = Field(ge=0, le=10)
    suggested_score: int = Field(ge=0, le=10)
    issue: str


class VerifierReview(BaseModel):
    """Only problems are listed, so a clean evaluation gives a short answer."""
    unsupported_claims: list[UnsupportedClaim]
    wrong_scores: list[WrongScore]


# ---------- Interviewer ----------

class InterviewQuestion(BaseModel):
    question: str
    targets: str = Field(description="The rubric criterion or gap this question probes")
    good_answer: str = Field(description="What a strong answer would include")


class InterviewKit(BaseModel):
    questions: list[InterviewQuestion] = Field(min_length=3, max_length=6)

"""Deterministic tools the agents use. No model involved, so results are exact.

- find_quote: is this quote really in the CV text? (exact, then fuzzy)
- redact:     blind mode, removes the candidate's identity from the CV text
- semantic_match: embedding similarity between JD and CV (0-100)
"""

from __future__ import annotations

import math
import re

from rapidfuzz import fuzz

QUOTE_FUZZY_MIN = 90  # partial_ratio needed to accept a near-exact quote


def _norm(text: str) -> str:
    text = text.lower().replace("–", "-").replace("—", "-")
    text = re.sub(r"[\"'`‘’“”]", "", text)
    return re.sub(r"\s+", " ", text).strip(" .,;:-")


def find_quote(cv_text: str, quote: str) -> tuple[bool, int]:
    """Return (found, similarity 0-100). Found = exact match after normalising,
    or a fuzzy partial match of at least QUOTE_FUZZY_MIN (allows line breaks,
    hyphenation and small punctuation differences from PDF extraction)."""
    t = _norm(cv_text)
    # A quote shortened with an ellipsis ("Skills: ... GCP") is accepted if every
    # fragment is in the CV; the weakest fragment decides the similarity.
    fragments = [f for f in (_norm(p) for p in re.split(r"\.{3}|…", quote)) if len(f) >= 3]
    if not fragments:
        return False, 0
    sims = []
    for q in fragments:
        sims.append(100 if q in t else int(fuzz.partial_ratio(q, t)))
    score = min(sims)
    return score >= QUOTE_FUZZY_MIN, score


# ---------- blind mode ----------

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
URL = re.compile(r"(https?://\S+|www\.\S+|linkedin\.com/\S+|github\.com/\S+)", re.I)
PHONE = re.compile(r"(?<!\w)\+?\d[\d\s().-]{7,}\d")
# Only lines that look like labelled personal fields ("Address: ...", "Gender - F").
ADDRESS_LINE = re.compile(r"^.*\b(address|house no|street)\s*[:\-].*$", re.I | re.M)
PERSONAL_LINE = re.compile(
    r"^.*\b(date of birth|d\.o\.b|dob|age|gender|sex|marital status|nationality|religion|"
    r"father'?s name|cnic|passport( no)?)\s*[:\-].*$", re.I | re.M)
PRONOUNS = re.compile(r"\b(he|she|him|her|his|hers|mr|mrs|ms|miss)\b\.?", re.I)
PRONOUN_MAP = {"he": "they", "she": "they", "him": "them", "her": "their", "his": "their",
               "hers": "theirs", "mr": "", "mrs": "", "ms": "", "miss": ""}


def redact(cv_text: str, full_name: str = "") -> tuple[str, list[str]]:
    """Remove identity cues. Returns (redacted text, list of what was removed)."""
    removed: list[str] = []
    text = cv_text

    def sub(pattern: re.Pattern, repl: str, label: str) -> None:
        nonlocal text
        text, n = pattern.subn(repl, text)
        if n:
            removed.append(f"{label} x{n}")

    # name parts first (longest first so "Sara Malik" goes before "Sara")
    parts = [p for p in re.split(r"\s+", full_name.strip()) if len(p) > 1]
    if parts:
        names = sorted({full_name.strip(), *parts}, key=len, reverse=True)
        pattern = re.compile(r"\b(" + "|".join(re.escape(n) for n in names) + r")\b", re.I)
        sub(pattern, "[CANDIDATE]", "name")
    sub(EMAIL, "[EMAIL]", "email")
    sub(URL, "[LINK]", "link")
    sub(PHONE, "[PHONE]", "phone")
    sub(PERSONAL_LINE, "[PERSONAL DETAIL REMOVED]", "personal detail line")
    sub(ADDRESS_LINE, "[ADDRESS REMOVED]", "address line")
    text, n = PRONOUNS.subn(lambda m: PRONOUN_MAP[m.group(1).lower()], text)
    if n:
        removed.append(f"gendered word x{n}")
    return text, removed


# ---------- embeddings ----------

def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na and nb else 0.0

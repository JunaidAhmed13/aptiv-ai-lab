"""Fast tests for the deterministic parts (no model needed).

Run: uv run pytest -q
"""

from app.graph import EVIDENCE_GATE, apply_gates
from app.agents.verifier import Verification, check_quotes
from app.pipeline import MUST_HAVE_CAP, aggregate, recommendation_for
from app.schemas import Criterion, CriterionScore, Evaluation, Rubric
from app.tools import find_quote, redact

CV = """Sara Malik
Backend Developer | sara.malik@example.com | +92 300 0000001
Address: House 12, Street 4, Lahore
Gender: Female
She built 14 REST endpoints in FastAPI for a payments dash-
board used by 3,000 merchants. Her work cut query time to 180ms.
"""


def rubric() -> Rubric:
    return Rubric(role_title="Backend Dev", seniority="junior", min_years_experience=1, criteria=[
        Criterion(name="Python", description="d", kind="must", weight=5),
        Criterion(name="Python Django", description="d", kind="nice", weight=1),
        Criterion(name="SQL", description="d", kind="must", weight=3),
    ])


def ev(scores: dict[str, tuple[int, list[str]]], strengths=None) -> Evaluation:
    return Evaluation(
        criterion_scores=[CriterionScore(criterion=k, score=s, evidence=e, reasoning="r")
                          for k, (s, e) in scores.items()],
        strengths=strengths or [], concerns_or_gaps=[], final_notes="n")


# ---------- find_quote ----------

def test_find_quote_exact_and_case():
    assert find_quote(CV, "built 14 REST endpoints in FastAPI")[0]
    assert find_quote(CV, "BUILT 14 rest endpoints")[0]


def test_find_quote_survives_pdf_line_break():
    assert find_quote(CV, "for a payments dashboard used by 3,000 merchants")[0]


def test_find_quote_accepts_ellipsis_of_real_parts():
    assert find_quote(CV, "built 14 REST endpoints ... used by 3,000 merchants")[0]
    assert not find_quote(CV, "built 14 REST endpoints ... at Google")[0]


def test_flagged_short_claim_does_not_delete_longer_strength():
    first = Verification(unsupported_claims=[{"claim": "FastAPI", "issue": "x"}])
    out = apply_gates(ev({"Python": (8, ["built 14 REST endpoints"])},
                         strengths=["Built 14 FastAPI endpoints for payments"]), CV, first)
    assert out.strengths == ["Built 14 FastAPI endpoints for payments"]


def test_find_quote_rejects_fabrication():
    found, sim = find_quote(CV, "led a team of 10 engineers at Google")
    assert not found and sim < 90


# ---------- blind mode ----------

def test_redact_removes_identity():
    text, removed = redact(CV, "Sara Malik")
    for leaked in ("Sara", "Malik", "sara.malik@example.com", "0000001", "Female", "Street 4", "She ", "Her "):
        assert leaked not in text, leaked
    assert "FastAPI" in text and "3,000 merchants" in text  # job facts stay
    assert any(r.startswith("name") for r in removed)


def test_redact_keeps_ordinary_words():
    text, _ = redact("Addressed customer issues. Manage the average age of servers.", "Ali Khan")
    assert text == "Addressed customer issues. Manage the average age of servers."


# ---------- scoring ----------

def test_aggregate_matches_each_criterion_to_its_own_score():
    overall, rows = aggregate(rubric(), ev({"Python": (9, []), "Python Django": (2, []), "SQL": (8, [])}))
    assert [r["score"] for r in rows] == [9, 2, 8]
    assert overall == round((9 * 5 + 2 * 1 + 8 * 3) / 9, 1)


def test_must_have_cap():
    overall, _ = aggregate(rubric(), ev({"Python": (10, []), "Python Django": (10, []), "SQL": (3, [])}))
    assert overall == MUST_HAVE_CAP


def test_missing_criterion_scores_zero():
    _, rows = aggregate(rubric(), ev({"Python": (9, [])}))
    assert rows[2]["score"] == 0 and rows[2]["reasoning"].startswith("Not scored")


def test_recommendation_bands():
    assert [recommendation_for(s) for s in (9, 7, 5.5, 2)] == \
        ["Strongly recommend", "Recommend", "Consider", "Not recommended"]


# ---------- verifier tool + gates ----------

def test_check_quotes_counts_missing():
    v = check_quotes(ev({"Python": (8, ["built 14 REST endpoints", "invented quote here"])}), CV)
    assert (v.quotes_checked, v.quotes_found, len(v.missing_quotes)) == (2, 1, 1)


def test_evidence_gate_lowers_unsupported_score():
    out = apply_gates(ev({"Python": (9, ["totally made up evidence"])}), CV, None)
    cs = out.criterion_scores[0]
    assert cs.score == EVIDENCE_GATE and cs.evidence == []


def test_flagged_claims_are_removed():
    first = Verification(unsupported_claims=[{"claim": "Strong design portfolio", "issue": "not in CV"}])
    out = apply_gates(ev({"Python": (8, ["built 14 REST endpoints"])},
                         strengths=["FastAPI experience", "Strong design portfolio"]), CV, first)
    assert out.strengths == ["FastAPI experience"]
    assert out.criterion_scores[0].score == 8  # verified evidence keeps its score

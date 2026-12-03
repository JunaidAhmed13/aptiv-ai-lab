"""Seeded-error test for the Verifier.

We hand the Verifier an evaluation of a graphic designer's CV that contains
known, planted mistakes, and count how many it catches. Report metric:
"seeded-error detection rate".

Run: uv run python scripts/verifier_probe.py [runs]
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.agents import Verifier  # noqa: E402
from app.pdf import pdf_to_text  # noqa: E402
from app.schemas import Criterion, CriterionScore, Evaluation, Rubric  # noqa: E402
from app.trace import Trace  # noqa: E402

RUBRIC = Rubric(role_title="Junior Python Backend Developer", seniority="junior", min_years_experience=1, criteria=[
    Criterion(name="Python Backend Experience", description="1+ years building backend services in Python", kind="must", weight=5),
    Criterion(name="FastAPI or Django Experience", description="Hands-on FastAPI or Django", kind="must", weight=4),
    Criterion(name="Bachelor's Degree", description="Bachelor's in Computer Science, Software Engineering or related", kind="must", weight=5),
    Criterion(name="Design Tools", description="Figma for API docs diagrams", kind="nice", weight=1),
])

EVAL = Evaluation(
    criterion_scores=[
        # PLANTED: high score backed by a quote that is not in the CV
        CriterionScore(criterion="Python Backend Experience", score=8,
                       evidence=["Built REST APIs in Python for 3 years"], reasoning="Strong Python."),
        CriterionScore(criterion="FastAPI or Django Experience", score=0, evidence=[], reasoning="None."),
        # PLANTED: real quote, but a design degree scored as a CS degree
        CriterionScore(criterion="Bachelor's Degree", score=9,
                       evidence=["BFA Communication Design"], reasoning="Has a relevant degree."),
        CriterionScore(criterion="Design Tools", score=9, evidence=["Figma"], reasoning="Uses Figma."),  # correct
    ],
    strengths=[
        "4 years of graphic design experience",          # true
        "Led a team of 10 backend engineers",            # PLANTED
        "Expert in Python and Django",                   # PLANTED
    ],
    concerns_or_gaps=["No Python backend experience"],   # true (contradicts the planted strength, on purpose)
    final_notes="Experienced designer with strong brand work. Has deployed several FastAPI services to AWS.",  # 2nd sentence PLANTED
)

PLANTED_CLAIMS = ["Led a team of 10 backend engineers", "Expert in Python and Django",
                  "deployed several FastAPI services"]
PLANTED_SCORES = ["Python Backend Experience", "Bachelor's Degree"]
PLANTED_QUOTE = "Built REST APIs in Python for 3 years"


def one_run(cv_text: str) -> tuple[int, int, list[str]]:
    v = Verifier(Trace(echo=False)).run(RUBRIC, EVAL, cv_text, "probe")
    caught, notes = 0, []
    if any(m["quote"] == PLANTED_QUOTE for m in v.missing_quotes):
        caught += 1
        notes.append("fake quote")
    for p in PLANTED_CLAIMS:
        if any(p.lower() in c["claim"].lower() for c in v.unsupported_claims):
            caught += 1
            notes.append(f"claim '{p[:30]}'")
    for p in PLANTED_SCORES:
        if any(w["criterion"] == p for w in v.wrong_scores):
            caught += 1
            notes.append(f"score '{p}'")
    planted_text = [p.lower() for p in PLANTED_CLAIMS + [PLANTED_QUOTE]]
    false_alarms = sum(1 for c in v.unsupported_claims
                       if not any(p in c["claim"].lower() for p in planted_text))
    false_alarms += sum(1 for w in v.wrong_scores if w["criterion"] not in PLANTED_SCORES)
    return caught, false_alarms, notes


if __name__ == "__main__":
    runs = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    cv = pdf_to_text((ROOT / "samples" / "cv_hina_raza.pdf").read_bytes())
    total_planted = 1 + len(PLANTED_CLAIMS) + len(PLANTED_SCORES)
    caught_sum = fa_sum = 0
    for i in range(runs):
        caught, fa, notes = one_run(cv)
        caught_sum += caught
        fa_sum += fa
        print(f"run {i + 1}: caught {caught}/{total_planted} planted errors, {fa} false alarms  ({', '.join(notes)})")
    print(f"\nDetection rate: {caught_sum}/{total_planted * runs} = {100 * caught_sum / (total_planted * runs):.0f}%"
          f", false alarms per run: {fa_sum / runs:.1f}")

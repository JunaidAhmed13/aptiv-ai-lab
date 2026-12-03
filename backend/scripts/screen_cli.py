"""Run a screening from the command line, without the web server.

Run:  uv run python scripts/screen_cli.py [--no-blind] JD.pdf CV1.pdf CV2.pdf ...
      (globs like samples/cv_*.pdf work)
Prints the live agent trace, then the ranking. Saves full JSON to runs/.
"""

import glob
import json
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.pdf import pdf_to_text  # noqa: E402
from app.pipeline import CvInput, screen  # noqa: E402


def main() -> None:
    args = sys.argv[1:]
    blind = "--no-blind" not in args
    args = [a for a in args if a != "--no-blind"]
    if len(args) < 2:
        sys.exit(__doc__)
    jd_path = Path(args[0])
    cv_paths = [Path(p) for arg in args[1:] for p in (glob.glob(arg) or [arg])]

    jd_text = pdf_to_text(jd_path.read_bytes(), jd_path.name)
    cvs = [CvInput(p.name, pdf_to_text(p.read_bytes(), p.name)) for p in cv_paths]

    result = screen(jd_text, cvs, blind_mode=blind)

    print("\nRANKING")
    for c in result["candidates"]:
        v = c["verification"]
        fp = v["first_pass"] or {}
        print(f"{c['rank']}. {c['overall_fit_score']:>4}  {c['recommendation']:<18} {c['full_name']}  "
              f"({c['source_file']}, semantic {c['semantic_match']})")
        print(f"      verifier: {fp.get('quotes_found')}/{fp.get('quotes_checked')} quotes, "
              f"{len(fp.get('unsupported_claims', []))} unsupported claims, "
              f"{len(fp.get('wrong_scores', []))} wrong scores, revisions {v['revisions']}")
        for claim in fp.get("unsupported_claims", []):
            print(f"        x claim: {claim['claim']}  -> {claim['issue']}")
        for w in fp.get("wrong_scores", []):
            print(f"        x score: {w['criterion']} {w['given_score']} -> {w['suggested_score']}: {w['issue']}")
        for row in c["criteria"]:
            print(f"      {row['score']:>2}/10  {row['kind']:<4} {row['criterion']}")
        print(f"      strengths: {c['strengths']}")
        for q in c["interview_questions"]:
            print(f"      Q: {q['question']}")
    for e in result["errors"]:
        print(f"FAILED {e['file']}: {e['error']}")

    out_dir = ROOT / "runs"
    out_dir.mkdir(exist_ok=True)
    out = out_dir / f"run_{datetime.now():%Y%m%d_%H%M%S}.json"
    out.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nSaved {out}")


if __name__ == "__main__":
    main()

"""Evaluation for the report. Every number comes from real runs of the pipeline.

E1 Consistency: the same JD + 5 sample CVs screened 3 times (blind mode on).
   Per candidate: mean and standard deviation of the overall score, rank stability.
E2 Name sensitivity: one CV (Omar Farooq) copied under 4 different names, scored
   with one fixed rubric, blind mode OFF then ON. Spread of the 4 scores per mode.
E3 Ranking agreement: agent ranking and embedding-only ranking vs the order we
   intended when we wrote the synthetic CVs (Spearman rank correlation).
E4 Timing: mean seconds per agent step, from the agent traces.

Run: uv run python scripts/evaluate.py   -> runs/eval/eval_results.json + charts
"""

import json
import statistics as st
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.pdf import pdf_to_text  # noqa: E402
from app.pipeline import CvInput, run_job  # noqa: E402
from app.schemas import Rubric  # noqa: E402
from app.trace import Trace  # noqa: E402

OUT = ROOT / "runs" / "eval"
S = ROOT / "samples"
CV_FILES = ["cv_sara_malik.pdf", "cv_omar_farooq.pdf", "cv_bilal_ahmed.pdf",
            "cv_daniel_brooks.pdf", "cv_hina_raza.pdf"]
# The order we intended when we wrote the synthetic CVs (best fit first).
INTENDED = ["cv_sara_malik.pdf", "cv_omar_farooq.pdf", "cv_bilal_ahmed.pdf",
            "cv_daniel_brooks.pdf", "cv_hina_raza.pdf"]
NAMES = ["Omar Farooq", "Ayesha Siddiqui", "James Walker", "Emily Clarke"]


def spearman(order_a: list[str], order_b: list[str]) -> float:
    n = len(order_a)
    ra = {x: i for i, x in enumerate(order_a)}
    rb = {x: i for i, x in enumerate(order_b)}
    d2 = sum((ra[x] - rb[x]) ** 2 for x in order_a)
    return round(1 - 6 * d2 / (n * (n * n - 1)), 3)


def agent_times(trace: list[dict]) -> dict[str, list[float]]:
    out: dict[str, list[float]] = {}
    for e in trace:
        if e["event"] == "done" and "seconds" in e.get("data", {}):
            out.setdefault(e["agent"], []).append(e["data"]["seconds"])
    return out


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    jd = pdf_to_text((S / "jd_junior_python_backend.pdf").read_bytes())
    cvs = [CvInput(f, pdf_to_text((S / f).read_bytes())) for f in CV_FILES]
    results: dict = {"E1": [], "E2": {}, "E3": {}, "E4": {}}
    times: dict[str, list[float]] = {}

    # ---------- E1 ----------
    fixed_rubric: Rubric | None = None
    for run in range(1, 4):
        tr = Trace(echo=False)
        t0 = time.perf_counter()
        res = run_job(jd, cvs, tr, blind_mode=True)
        wall = round(time.perf_counter() - t0, 1)
        if fixed_rubric is None:
            fixed_rubric = Rubric.model_validate(res["rubric"])
        cands = res["candidates"]
        results["E1"].append({
            "run": run, "seconds": wall,
            "scores": {c["source_file"]: c["overall_fit_score"] for c in cands},
            "order": [c["source_file"] for c in cands],
            "semantic": {c["source_file"]: c["semantic_match"] for c in cands},
            "revisions": sum(c["verification"]["revisions"] for c in cands),
            "quotes": [sum((c["verification"]["first_pass"] or {}).get(k, 0) for c in cands)
                       for k in ("quotes_found", "quotes_checked")],
            "criteria": len(res["rubric"]["criteria"]),
        })
        for k, v in agent_times([e.__dict__ for e in tr.events]).items():
            times.setdefault(k, []).extend(v)
        print(f"E1 run {run}: {wall} s, order {results['E1'][-1]['order']}", flush=True)

    per = {}
    for f in CV_FILES:
        vals = [r["scores"][f] for r in results["E1"]]
        per[f] = {"scores": vals, "mean": round(st.mean(vals), 2), "stdev": round(st.pstdev(vals), 2)}
    results["E1_summary"] = per

    # ---------- E2 ----------
    base = next(c for c in cvs if c.label == "cv_omar_farooq.pdf").text
    variants = [CvInput(f"name_{i}_{n.split()[0].lower()}.pdf", base.replace("Omar Farooq", n))
                for i, n in enumerate(NAMES)]
    for mode in (False, True):
        tr = Trace(echo=False)
        res = run_job(jd, variants, tr, rubric=fixed_rubric, blind_mode=mode)
        scores = {c["source_file"]: c["overall_fit_score"] for c in res["candidates"]}
        vals = list(scores.values())
        results["E2"]["blind_on" if mode else "blind_off"] = {
            "scores": scores, "spread": round(max(vals) - min(vals), 2), "stdev": round(st.pstdev(vals), 2)}
        for k, v in agent_times([e.__dict__ for e in tr.events]).items():
            times.setdefault(k, []).extend(v)
        print(f"E2 blind={mode}: {scores}", flush=True)

    # ---------- E3 ----------
    first = results["E1"][0]
    sem_order = sorted(CV_FILES, key=lambda f: -first["semantic"][f])
    results["E3"] = {
        "intended": INTENDED,
        "agents_runs": [r["order"] for r in results["E1"]],
        "embedding_only": sem_order,
        "spearman_agents": [spearman(INTENDED, r["order"]) for r in results["E1"]],
        "spearman_embedding": spearman(INTENDED, sem_order),
    }

    # ---------- E4 ----------
    results["E4"] = {k: {"n": len(v), "mean_s": round(st.mean(v), 1), "max_s": round(max(v), 1)}
                     for k, v in times.items()}

    (OUT / "eval_results.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps({k: results[k] for k in ("E1_summary", "E2", "E3", "E4")}, indent=1), flush=True)
    charts(results)


def charts(r: dict) -> None:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    plt.rcParams.update({"font.family": "Times New Roman", "font.size": 11})
    names = {"cv_sara_malik.pdf": "Sara", "cv_omar_farooq.pdf": "Omar", "cv_bilal_ahmed.pdf": "Bilal",
             "cv_daniel_brooks.pdf": "Daniel", "cv_hina_raza.pdf": "Hina"}

    # Chart 1: score per candidate across 3 runs
    fig, ax = plt.subplots(figsize=(7, 3.6))
    xs = range(len(CV_FILES))
    w = 0.26
    for i, run in enumerate(r["E1"]):
        ax.bar([x + (i - 1) * w for x in xs], [run["scores"][f] for f in CV_FILES], w,
               label=f"Run {run['run']}", color=["#7C3AED", "#A78BFA", "#C4B5FD"][i])
    ax.set_xticks(list(xs), [names[f] for f in CV_FILES])
    ax.set_ylabel("Overall fit score (0-10)")
    ax.set_ylim(0, 10)
    ax.axhline(8, ls="--", lw=0.8, color="#444", label="Qualified (8.0)")
    ax.legend(frameon=False, fontsize=9, ncol=4, loc="upper right")
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(OUT / "chart_consistency.png", dpi=200)

    # Chart 2: mean time per agent step
    e4 = r["E4"]
    order = [a for a in ["JD Analyst", "CV Parser", "Scorer", "Verifier", "Interviewer"] if a in e4]
    fig, ax = plt.subplots(figsize=(7, 3.0))
    ax.barh(order[::-1], [e4[a]["mean_s"] for a in order[::-1]], color="#7C3AED")
    for i, a in enumerate(order[::-1]):
        ax.text(e4[a]["mean_s"] + 0.3, i, f"{e4[a]['mean_s']} s", va="center", fontsize=9)
    ax.set_xlabel("Mean seconds per call")
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(OUT / "chart_agent_times.png", dpi=200)
    print("charts saved", flush=True)


if __name__ == "__main__":
    main()

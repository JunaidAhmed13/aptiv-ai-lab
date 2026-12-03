"""End-to-end API test against a running server (uvicorn app.main:app --port 8000).

Run: uv run python scripts/api_smoke.py [n_cvs]
Checks auth, starts a job, streams live SSE events, fetches results,
checks another user cannot see the job, tests cancel and delete.
"""

import json
import sys
import time
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app import config  # noqa: E402  (loads .env)

BASE = "http://127.0.0.1:8000"
KEY = config.BACKEND_API_KEY
ALICE = {"X-API-Key": KEY, "X-User-Id": "user_test_alice"}
BOB = {"X-API-Key": KEY, "X-User-Id": "user_test_bob"}
S = ROOT / "samples"
results: list[tuple[str, bool]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok))
    print(f"{'PASS' if ok else 'FAIL'}  {name}  {detail}")


def files(n: int):
    cvs = sorted(S.glob("cv_*.pdf"))[:n]
    out = [("job_description", ("jd.pdf", (S / "jd_junior_python_backend.pdf").read_bytes(), "application/pdf"))]
    out += [(f"CV_{i}", (p.name, p.read_bytes(), "application/pdf")) for i, p in enumerate(cvs, 1)]
    return out


def main(n: int) -> None:
    c = httpx.Client(base_url=BASE, timeout=httpx.Timeout(30, read=600))

    r = c.get("/health")
    check("health", r.status_code == 200 and r.json()["chat_model_ready"], r.text)

    check("no key -> 401", c.get("/jobs").status_code == 401)
    check("wrong key -> 401", c.get("/jobs", headers={**ALICE, "X-API-Key": "nope"}).status_code == 401)
    check("bad user id -> 401", c.get("/jobs", headers={**ALICE, "X-User-Id": "a b<script>"}).status_code == 401)
    check("missing JD -> 400", c.post("/jobs", headers=ALICE, files=files(1)[1:]).status_code == 400)
    bad = [files(1)[0], ("CV_1", ("x.pdf", b"not a pdf", "application/pdf"))]
    r = c.post("/jobs", headers=ALICE, files=bad)
    check("unreadable CV -> 400", r.status_code == 400, r.text[:120])

    # start a real job
    t0 = time.perf_counter()
    r = c.post("/jobs", headers=ALICE, files=files(n), data={"label": "Smoke test", "blind_mode": "true"})
    check("create job -> 202", r.status_code == 202, r.text)
    job_id = r.json()["job_id"]

    # second job, to test queue + cancel
    r2 = c.post("/jobs", headers=ALICE, files=files(1), data={"label": "To cancel"})
    job2 = r2.json()["job_id"]
    check("second job queued", r2.json()["queue_position"] >= 0, r2.text)
    check("cancel queued job", c.post(f"/jobs/{job2}/cancel", headers=ALICE).status_code == 200)

    # other user cannot see it
    check("bob cannot read alice's job", c.get(f"/jobs/{job_id}", headers=BOB).status_code == 404)
    check("bob cannot stream alice's job", c.get(f"/jobs/{job_id}/events", headers=BOB).status_code == 404)
    check("bob cannot delete alice's job", c.delete(f"/jobs/{job_id}", headers=BOB).status_code == 404)

    # live events
    counts: dict[str, int] = {}
    first_candidate_s = None
    with c.stream("GET", f"/jobs/{job_id}/events", headers=ALICE) as s:
        event = None
        for line in s.iter_lines():
            if line.startswith("event: "):
                event = line[7:]
                counts[event] = counts.get(event, 0) + 1
            elif line.startswith("data: ") and event:
                data = json.loads(line[6:])
                if event == "trace":
                    print(f"   SSE [{data['t']:6.1f}s] {data['agent']:<12} {data['message'][:90]}")
                elif event == "candidate" and first_candidate_s is None:
                    first_candidate_s = time.perf_counter() - t0
                elif event == "done":
                    print(f"   SSE done: {data}")
                    break
    check("SSE streamed trace + candidates + done",
          counts.get("trace", 0) > 5 and counts.get("candidate", 0) >= n and counts.get("done") == 1, str(counts))
    if first_candidate_s:
        print(f"   first candidate result after {first_candidate_s:.0f} s")

    # replay from the middle with Last-Event-ID
    with c.stream("GET", f"/jobs/{job_id}/events", headers={**ALICE, "Last-Event-ID": "5"}) as s:
        ids = [int(l[4:]) for l in s.iter_lines() if l.startswith("id: ")]
    check("SSE resume from Last-Event-ID", ids and ids[0] == 6, f"first id {ids[:1]}")

    r = c.get(f"/jobs/{job_id}", headers=ALICE)
    doc = r.json()
    ok = (r.status_code == 200 and doc["status"] == "done" and len(doc["candidates"]) == n
          and all(k in doc["candidates"][0] for k in ("full_name", "overall_fit_score", "recommendation",
                                                      "strengths", "concerns_or_gaps", "submitted_date")))
    check("job result saved with frontend fields", ok, f"status={doc.get('status')} n={len(doc.get('candidates', []))}")
    for cand in doc["candidates"]:
        print(f"   #{cand['rank']} {cand['overall_fit_score']:>4} {cand['recommendation']:<18} {cand['full_name']}"
              f"  interview Qs: {len(cand['interview_questions'])}")

    jobs = c.get("/jobs", headers=ALICE).json()["jobs"]
    by_id = {j["id"]: j for j in jobs}
    check("history lists both jobs", job_id in by_id and job2 in by_id)
    check("cancelled job marked cancelled", by_id.get(job2, {}).get("status") == "cancelled",
          str(by_id.get(job2, {}).get("status")))
    check("bob's history is empty of alice's jobs",
          all(j["id"] not in (job_id, job2) for j in c.get("/jobs", headers=BOB).json()["jobs"]))

    check("delete job", c.delete(f"/jobs/{job2}", headers=ALICE).status_code == 200)
    check("deleted job gone", c.get(f"/jobs/{job2}", headers=ALICE).status_code == 404)

    passed = sum(ok for _, ok in results)
    print(f"\n{passed}/{len(results)} checks passed; job {job_id} took {time.perf_counter() - t0:.0f} s")
    sys.exit(0 if passed == len(results) else 1)


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 3)

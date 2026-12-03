"""Export the per-CV LangGraph as a Mermaid diagram (for the report).

Run: uv run python scripts/export_graph.py   -> docs/agent_graph.mmd
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.graph import build_cv_graph  # noqa: E402
from app.schemas import Criterion, Rubric  # noqa: E402
from app.trace import Trace  # noqa: E402

rubric = Rubric(role_title="x", seniority="junior", min_years_experience=0,
                criteria=[Criterion(name=f"c{i}", description="d", kind="must", weight=1) for i in range(3)])
mermaid = build_cv_graph(rubric, Trace(echo=False), blind_mode=True).get_graph().draw_mermaid()
out = ROOT / "docs" / "agent_graph.mmd"
out.parent.mkdir(exist_ok=True)
out.write_text(mermaid, encoding="utf-8")
print(mermaid)
print(f"Saved {out}")

"""Agent trace: a timestamped log of what each agent did.

Every agent writes its steps here. Phase 1 prints it and returns it with the
results. Phase 3 will stream the same events to the UI over SSE.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any, Callable


@dataclass
class TraceEvent:
    t: float  # seconds since the job started
    agent: str
    event: str  # "start" | "done" | "retry" | "error" | "info"
    message: str
    data: dict[str, Any] = field(default_factory=dict)


class Trace:
    def __init__(self, on_event: Callable[[TraceEvent], None] | None = None, echo: bool = True):
        self._start = time.perf_counter()
        self.events: list[TraceEvent] = []
        self._on_event = on_event
        self._echo = echo

    def add(self, agent: str, event: str, message: str, **data: Any) -> TraceEvent:
        ev = TraceEvent(round(time.perf_counter() - self._start, 2), agent, event, message, data)
        self.events.append(ev)
        if self._echo:
            print(f"[{ev.t:7.1f}s] {agent:<12} {event:<6} {message}", flush=True)
        if self._on_event:
            self._on_event(ev)
        return ev

    def as_list(self) -> list[dict[str, Any]]:
        return [ev.__dict__ for ev in self.events]

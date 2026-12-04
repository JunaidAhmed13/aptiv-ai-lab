"""Base class: an agent has a name, a role (system prompt), and runs one step."""

from __future__ import annotations

from typing import TypeVar

from pydantic import BaseModel

from ..llm import chat_json
from ..trace import Trace

T = TypeVar("T", bound=BaseModel)


class Agent:
    name: str = "agent"
    role: str = ""  # system prompt

    def __init__(self, trace: Trace):
        self.trace = trace

    def ask(self, user: str, schema: type[T], label: str = "") -> T:
        self.trace.add(self.name, "start", label or "thinking")
        obj, stats = chat_json(self.role, user, schema)
        if stats["attempts"] > 1:
            self.trace.add(self.name, "retry", f"needed {stats['attempts']} attempts to get valid JSON")
        self.trace.add(
            self.name, "done",
            f"{label} ({stats['seconds']} s, {stats['tokens']} tokens)".strip(),
            **stats,
        )
        return obj


class WrongDocument(ValueError):
    """The uploaded file is not the kind of document the agent expects (e.g. a book instead of a CV)."""

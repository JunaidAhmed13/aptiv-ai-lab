"""Thin wrapper around the local Ollama model.

`chat_json` asks for an answer that must match a Pydantic schema. Ollama's
`format` option constrains decoding to the JSON schema, and we still validate
in Python. If validation fails we send the error back to the model and retry.
"""

from __future__ import annotations

import time
from typing import TypeVar

from ollama import Client
from pydantic import BaseModel, ValidationError

from . import config

T = TypeVar("T", bound=BaseModel)

client = Client(host=config.OLLAMA_HOST, timeout=600)


class LLMError(RuntimeError):
    pass


def chat_json(
    system: str,
    user: str,
    schema: type[T],
    *,
    temperature: float = 0.0,
    retries: int = 2,
) -> tuple[T, dict]:
    """Return (validated object, stats). Stats: seconds, output tokens, attempts."""
    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": user},
    ]
    started = time.perf_counter()
    tokens = 0
    last_error: Exception | None = None

    for attempt in range(1, retries + 2):
        resp = client.chat(
            model=config.CHAT_MODEL,
            messages=messages,
            format=schema.model_json_schema(),
            think=False,  # qwen3 would otherwise spend tokens "thinking" before the JSON
            keep_alive=config.KEEP_ALIVE,
            options={"num_ctx": config.NUM_CTX, "temperature": temperature},
        )
        tokens += resp.eval_count or 0
        text = resp.message.content or ""
        try:
            obj = schema.model_validate_json(text)
            return obj, {
                "seconds": round(time.perf_counter() - started, 1),
                "tokens": tokens,
                "attempts": attempt,
            }
        except ValidationError as err:
            last_error = err
            messages += [
                {"role": "assistant", "content": text},
                {
                    "role": "user",
                    "content": f"That JSON did not match the schema:\n{err}\nReturn the corrected JSON only.",
                },
            ]

    raise LLMError(f"Model output never matched {schema.__name__}: {last_error}")


def embed(texts: list[str]) -> list[list[float]]:
    # Run the small embedding model on the CPU so it never evicts the chat model from the GPU.
    resp = client.embed(model=config.EMBED_MODEL, input=texts, keep_alive=config.KEEP_ALIVE,
                        options={"num_gpu": 0})
    return [list(v) for v in resp.embeddings]


def health() -> dict:
    """Check that Ollama is up and the models we need are pulled."""
    names = {m.model for m in client.list().models}
    return {
        "ollama": "up",
        "chat_model": config.CHAT_MODEL,
        "chat_model_ready": config.CHAT_MODEL in names,
        "embed_model": config.EMBED_MODEL,
        "embed_model_ready": any(n.startswith(config.EMBED_MODEL) for n in names),
    }

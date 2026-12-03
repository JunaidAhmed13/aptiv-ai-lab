"""Settings, read from environment variables with sensible local defaults."""

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
CHAT_MODEL = os.getenv("CHAT_MODEL", "qwen3:8b")
EMBED_MODEL = os.getenv("EMBED_MODEL", "nomic-embed-text")

# 8192 fits a CV + rubric + answer and keeps the model 100% on the 8 GB GPU.
NUM_CTX = int(os.getenv("NUM_CTX", "8192"))
# Keep the model loaded between requests so we don't pay the cold-load cost each time.
KEEP_ALIVE = os.getenv("KEEP_ALIVE", "30m")

# Long CVs are cut to this many characters before they reach the model (~3k tokens).
MAX_CV_CHARS = int(os.getenv("MAX_CV_CHARS", "12000"))
MAX_JD_CHARS = int(os.getenv("MAX_JD_CHARS", "8000"))

MAX_CVS = int(os.getenv("MAX_CVS", "30"))
MAX_FILE_BYTES = 10 * 1024 * 1024

# Agents
MAX_REVISIONS = int(os.getenv("MAX_REVISIONS", "1"))  # Verifier -> Scorer loops per CV
BLIND_MODE_DEFAULT = os.getenv("BLIND_MODE_DEFAULT", "true").lower() == "true"
INTERVIEW_TOP_N = int(os.getenv("INTERVIEW_TOP_N", "3"))  # shortlist size for the Interviewer
INTERVIEW_MIN_SCORE = float(os.getenv("INTERVIEW_MIN_SCORE", "5"))
USE_EMBEDDINGS = os.getenv("USE_EMBEDDINGS", "true").lower() == "true"
# CVs processed at once. Must not exceed Ollama's OLLAMA_NUM_PARALLEL (set to 2 on this laptop).
CV_CONCURRENCY = int(os.getenv("CV_CONCURRENCY", "2"))

# Security: the Next.js proxy must send this in the X-API-Key header.
BACKEND_API_KEY = os.getenv("BACKEND_API_KEY", "")
ALLOWED_ORIGINS = [o for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o]

# Storage: Supabase when both are set, otherwise local JSON files in data/.
SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "")
LOCAL_DATA_DIR = os.getenv("LOCAL_DATA_DIR", str(ROOT / "data"))

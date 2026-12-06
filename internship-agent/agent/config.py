"""Configuration: read settings from the environment (.env file).

Why a separate file? Secrets (like your API key) must never be written
inside the code. We keep them in a ".env" file that is gitignored, and
this module is the ONE place that reads them.
"""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

# The project root is the folder that contains "agent/".
ROOT = Path(__file__).resolve().parent.parent


@dataclass(frozen=True)
class Settings:
    anthropic_api_key: str | None
    profile_path: Path


def load_settings() -> Settings:
    """Load .env (if present), then build a Settings object."""
    load_dotenv(ROOT / ".env")
    profile = os.getenv("PROFILE_PATH", "profile/me.json")
    return Settings(
        anthropic_api_key=os.getenv("ANTHROPIC_API_KEY") or None,
        profile_path=ROOT / profile,
    )

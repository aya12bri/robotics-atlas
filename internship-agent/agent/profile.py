"""Your profile: the single source of truth about YOU.

Every later step (scoring, CV tailoring, the hallucination guard) reads
this file. If a skill is not here, the agent is not allowed to claim it.
That is the whole idea behind the guard we build in Step 4.

We use pydantic: you describe the shape of the data once, and pydantic
checks it for you and gives clear errors when something is missing.
"""

import json
from pathlib import Path

from pydantic import BaseModel, Field


class Education(BaseModel):
    school: str
    degree: str
    years: str


class Experience(BaseModel):
    title: str
    organization: str
    bullets: list[str] = Field(default_factory=list)


class Profile(BaseModel):
    name: str
    email: str
    location: str
    target_roles: list[str]
    target_locations: list[str] = Field(default_factory=list)
    languages: list[str] = Field(default_factory=list)
    skills: list[str]
    education: list[Education] = Field(default_factory=list)
    experience: list[Experience] = Field(default_factory=list)


def load_profile(path: Path) -> Profile:
    """Read a JSON file and turn it into a validated Profile."""
    if not path.exists():
        raise FileNotFoundError(
            f"Profile not found: {path}\n"
            "Copy profile/sample.json to profile/me.json and edit it."
        )
    data = json.loads(path.read_text(encoding="utf-8"))
    return Profile.model_validate(data)

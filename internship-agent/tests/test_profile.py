import json

import pytest
from pydantic import ValidationError

from agent.config import ROOT
from agent.profile import Profile, load_profile


def test_sample_profile_is_valid():
    profile = load_profile(ROOT / "profile" / "sample.json")
    assert profile.name
    assert "Python" in profile.skills


def test_missing_required_field_is_rejected():
    data = json.loads((ROOT / "profile" / "sample.json").read_text(encoding="utf-8"))
    del data["skills"]  # "skills" is required
    with pytest.raises(ValidationError):
        Profile.model_validate(data)


def test_missing_file_gives_helpful_error(tmp_path):
    with pytest.raises(FileNotFoundError, match="sample.json"):
        load_profile(tmp_path / "nope.json")

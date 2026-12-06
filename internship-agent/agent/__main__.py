"""Command line entry point.  Usage:  python -m agent check

For now there is one command, "check", that verifies your setup works.
Later steps add "run" (the full agent).
"""

import sys

from agent.config import load_settings
from agent.profile import load_profile


def check() -> int:
    settings = load_settings()
    ok = True

    # 1. API key present?
    if settings.anthropic_api_key:
        print("[ok]   ANTHROPIC_API_KEY found")
    else:
        print("[FAIL] ANTHROPIC_API_KEY missing (put it in .env)")
        ok = False

    # 2. Profile loads and is valid?
    try:
        profile = load_profile(settings.profile_path)
        print(f"[ok]   Profile loaded: {profile.name} "
              f"({len(profile.skills)} skills, "
              f"{len(profile.target_roles)} target roles)")
    except Exception as exc:  # show any problem clearly
        print(f"[FAIL] Profile problem: {exc}")
        ok = False

    return 0 if ok else 1


def main() -> int:
    command = sys.argv[1] if len(sys.argv) > 1 else "check"
    if command == "check":
        return check()
    print(f"Unknown command: {command}. Try: python -m agent check")
    return 2


if __name__ == "__main__":
    sys.exit(main())

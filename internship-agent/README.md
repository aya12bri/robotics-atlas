# Internship Agent

An AI agent that finds internship offers, scores them against my profile,
tailors my CV and cover letter, and prepares everything so that **I** apply.
A human approves every application. The agent never touches LinkedIn's website.

> Work in progress, built step by step. See the roadmap below.

## Setup

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then put your Anthropic API key in .env
cp profile/sample.json profile/me.json   # then edit with your real info
python -m agent check
pytest
```

## Roadmap

- [x] Step 1: project skeleton, config, validated profile
- [ ] Step 2: read job offers (LinkedIn alert emails via Gmail, public sources)
- [ ] Step 2b: parse offers found in posts
- [ ] Step 3: fit scoring with Claude
- [ ] Step 4: CV/letter tailoring with a hallucination guard
- [ ] Step 5: the agent loop (Claude chooses tools)
- [ ] Step 6: daily digest
- [ ] Step 7: "I applied" command and tracker
- [ ] Step 8: tests, diagram, demo

## Design decisions

- **Human in the loop**: the agent prepares, I submit.
- **Terms-of-service safe**: no scraping or bots on LinkedIn.
- **Privacy**: real profile and API key are gitignored; only a fake sample is public.

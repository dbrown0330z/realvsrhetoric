# Real vs. Rhetoric

Data-driven explainers on contested topics: what's real, what's rhetoric, and where the honest disagreements are.

## Run locally

```
python3 -m http.server 8000
```
Open http://localhost:8000.

## Add a topic

In Claude Code, from this folder: `/new-topic <topic>` (see `.claude/skills/new-topic/SKILL.md`). Or copy `templates/topic.html` to `topics/<slug>/index.html` and follow `CLAUDE.md`.

## Review and publish

The site is hosted on GitHub Pages from the `main` branch at https://realvsrhetoric.com (DNS at Porkbun). Every push to `main` goes live within about a minute, so `main` is treated as production:

1. Every change is made on its own branch (`topic/<slug>` or `edit/<name>`).
2. It's reviewed in the local preview (`python3 -m http.server 8000`) at desktop and phone width, light and dark.
3. It goes live only with `/publish` in Claude Code, which merges the branch into `main`, pushes, checks the live page, and deletes the branch (see `.claude/skills/publish/SKILL.md`).

Full rules are in `CLAUDE.md`.

## Theme

Pages follow the reader's system light/dark setting. The toggle in the top bar overrides it and remembers the choice (stored in the browser as `ga-theme`).

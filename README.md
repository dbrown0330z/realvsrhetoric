# Real vs. Rhetoric

Data-driven explainers on contested topics: what's real, what's rhetoric, and where the honest disagreements are.

## Run locally

```
python3 -m http.server 8000
```
Open http://localhost:8000.

## Add a topic

In Claude Code, from this folder: `/new-topic <topic>` (see `.claude/skills/new-topic/SKILL.md`). Or copy `templates/topic.html` to `topics/<slug>/index.html` and follow `CLAUDE.md`.

## Publish

1. Create a GitHub repo and push this folder:
   ```
   git init && git add . && git commit -m "Initial site"
   git remote add origin https://github.com/<you>/realvsrhetoric.git
   git push -u origin main
   ```
2. Connect the repo to a static host (Netlify, Cloudflare Pages or GitHub Pages). No build command; publish directory is the repo root.
3. Add your custom domain in the host's settings and point your registrar's DNS at it.

Every push to `main` then updates the live site.

## Theme

Pages follow the reader's system light/dark setting. The toggle in the top bar overrides it and remembers the choice (stored in the browser as `ga-theme`).

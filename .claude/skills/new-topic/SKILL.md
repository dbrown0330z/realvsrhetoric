---
name: new-topic
description: Research and build a new Real vs. Rhetoric explainer page on a contested topic, from the shared template and style kit. Use when asked to add, create or build a topic page, e.g. "/new-topic housing costs".
---

# New Real vs. Rhetoric topic

Build `topics/<slug>/index.html` for the topic in the arguments. Follow CLAUDE.md throughout, including its review and publishing workflow.

## 0. Branch
`git checkout main && git pull --ff-only`, then `git checkout -b topic/<slug>`. All work for this topic happens on that branch; never commit to `main`.

## 1. Frame the questions
List the 6–10 claims people commonly make about the topic, from all sides. These become the sections and the scorecard rows. If the user supplied research notes or a chat summary, start from those.

## 2. Research
- Search the web for each claim. Prefer government data (Census, BLS, CBO, agencies), peer-reviewed research and nonpartisan groups; include advocacy sources from each side, labeled by lean.
- Get the latest figures (note the year) and convert to rates or shares wherever groups differ in size.
- Note where good data doesn't exist, and say so on the page rather than filling the gap.

## 3. Outline
Group the sections into 3–5 parts (for example: who/what, money, safety, choices). For each section, write one heading that states the finding and pick one chart or table. Draft the scorecard: claim, verdict (true / mixed / false or misleading), one-line reason.

## 4. Build
- Copy `templates/topic.html` to `topics/<slug>/index.html`.
- Fill in title, description, nav, hero, parts, sections, scorecard and sources.
- Draw charts with `GA.bars`, `GA.waffle` and `GA.stack`. Use only CSS tokens for colour. Add any new reusable component to `assets/rvr.css` or `assets/charts.js`, not to the page.
- Add a card for the topic to the top of the `.topics` grid in `index.html`.

## 5. Check
- Every number on the page appears in a listed source.
- Start the preview with the `rvr-site` launch config (or `python3 -m http.server 8000`) and check the page and the homepage at about 360px and full width, in light and dark mode (use the toggle).
- No page-level `<style>` blocks or hex colours.

## 6. Hand over for review
Commit on `topic/<slug>` and push the branch. Do not publish. Show the user the page in the preview, give them the local link (http://localhost:8000/topics/<slug>/), summarize what the page concludes and any claims where the evidence was thin, and tell them to type `/publish` once they're happy with it.

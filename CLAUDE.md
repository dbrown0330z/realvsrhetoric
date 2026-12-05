# Real vs. Rhetoric

A static website of data-driven explainers on contested topics. Each page checks popular claims against evidence, shows both sides' strongest case, and ends with a "real vs. rhetoric" scorecard. Plain HTML/CSS/JS, no build step: any static host serves it as-is.

## Structure

- `assets/rvr.css`: the only stylesheet. All colours, type, layout, components and the light/dark theme live here.
- `assets/charts.js`: shared chart helpers (`GA.bars`, `GA.waffle`, `GA.stack`) and the theme toggle.
- `templates/topic.html`: the skeleton every new topic starts from.
- `topics/<slug>/index.html`: one folder per topic, so its URL is `/topics/<slug>/`.
- `index.html`: homepage with one `.topic` card per page, newest first.

## Rules for every page

1. Start from `templates/topic.html`. Link `../../assets/rvr.css` and `../../assets/charts.js`; keep the theme-restore `<script>` in `<head>` and the `.theme-toggle` button in the site bar.
2. **No page-level `<style>` blocks and no hex colours in pages.** Use the CSS tokens (`var(--teal)`, `var(--claret)`, `var(--grey)`, `var(--teal2)`, `var(--gold)`, `var(--violet)`). If a page needs a new component, add it to `rvr.css` so every page gets it.
3. Colour meaning is fixed across the site: teal = the subject / positive, claret = the focus or concern, grey = baseline or context. Gold and violet only for extra categories.
4. Draw charts with `GA.*` helpers. If a new chart type is needed, add it to `charts.js` as a reusable function, using CSS tokens only, so it works in both themes.
5. Page shape: hero (finding as headline, 4 KPIs, one picture) → 3–5 part banners grouping sections → scorecard → sources.
6. Every figure needs a source in the Sources list. Label each source's lean (e.g. "left-leaning", "restrictionist", "nonpartisan"). Prefer government data and nonpartisan research.
7. Compare groups of different sizes with **rates** (per person, per 100,000, share of group), never raw counts.
8. On contested questions, show both sides' strongest case (`.two` cards) and don't give a verdict of your own beyond what the evidence supports.
9. Keep text tight: 1–2 short paragraphs per section, headings that state the point.
10. Must work at 360px wide and in both light and dark mode. Check both before finishing.
11. Add the new topic's card to `index.html`.

## Review and publishing (required for every change)

`main` is production. GitHub Pages serves it at https://realvsrhetoric.com, and every push to `main` goes live within about a minute. Nothing reaches `main` without the user's review and an explicit publish.

1. **Branch first.** Before editing anything, `git checkout main && git pull --ff-only`, then create a branch: `topic/<slug>` for a new topic, `edit/<short-name>` for any other change. Never commit or push to `main` directly. Commit on the branch and push it (`git push -u origin <branch>`) as a backup; branches don't affect the live site.
2. **Review locally.** Start the preview with the `rvr-site` launch config (`.claude/launch.json`, port 8000; or `python3 -m http.server 8000` from the repo root). Check every changed page at full width and at 360px, in light and dark mode, and show the user. Give them the local link (e.g. http://localhost:8000/topics/<slug>/) so they can open it in their own browser too.
3. **Revise on the same branch** until the user is happy. The user approving the page is not a request to publish.
4. **Publish only with `/publish`**, and only when the user types it or explicitly says to publish. It merges the branch into `main`, pushes, confirms the live page, and deletes the branch (see `.claude/skills/publish/SKILL.md`).

If several branches are in review at once, keep them separate and publish each on its own.

## Preview

Use the `rvr-site` launch config, or `python3 -m http.server 8000` from the repo root, then open http://localhost:8000.

---
name: new-topic
description: Research and build a new Real vs. Rhetoric explainer page on a contested topic, from the shared template and style kit. Use when asked to add, create or build a topic page, e.g. "/new-topic housing costs".
---

# New Real vs. Rhetoric topic

Build `topics/<slug>/index.html` for the topic in the arguments. Follow CLAUDE.md throughout.

## 1. Frame the questions
List the 6–10 claims people commonly make about the topic, from all sides. These become the sections and the scorecard rows. If the user supplied research notes or a chat summary, start from those.

## 2. Research
- Search the web for each claim. Prefer government data (Census, BLS, CBO, agencies), peer-reviewed research and nonpartisan groups; include advocacy sources from each side, labeled by lean.
- Get the latest figures (note the year) and convert to rates or shares wherever groups differ in size.
- Note where good data doesn't exist, and say so on the page rather than filling the gap.

## 3. Outline
Order the parts from the big picture (how big is it, how does it compare) to detail (who, where, why) to choices and policy. Pick the 4–5 biggest claims for the rhetoric section at the top.
Group the sections into 3–5 parts (for example: who/what, money, safety, choices). Choose the hero picture first: the one chart that tells the whole story. Then give each part a `.lead` opener with its finding as a big statement and its strongest chart. For each section, write one heading that states the finding and pick one chart or table. Draft the scorecard: claim, verdict (True / Mostly true / Depends / Mostly not true / Not true), one-line reason. Then draft the bottom line: one-sentence overall read, what the data settles, what is still contested, and the values trade-offs each side weighs (CLAUDE.md rule 8).

## 4. Build
- Copy `templates/topic.html` to `topics/<slug>/index.html`.
- Fill in title (search-phrased, under ~60 characters) and meta description (140–160 characters, leading with the question people search; CLAUDE.md "Search and sharing"), hero (topic name as the title, finding as the subhead), the section menu under the hero, **the rhetoric** section (what each camp says, then 4–5 claim cards with verdicts linking to their parts), parts, sections, scorecard and sources.
- Open the page with one strong hero picture and open every part with a `.lead` band (finding + strongest chart).
- Draw charts with `GA.columns`, `GA.dots`, `GA.diverge`, `GA.grid`, `GA.splits`, `GA.bars`, `GA.waffle` and `GA.stack`, picking the form that shows the story. Draw baselines and averages as dashed reference `lines`, never as bars. Use only CSS tokens for colour. Add any new reusable component to `assets/rvr.css` or `assets/charts.js`, not to the page.
- Add the topic to the site pages: a card at the top of the `.topics` grid (its `.teaser` hook picked by the "Home card hook" rules in CLAUDE.md) and updated stats and latest-topic claims panel in `index.html`, a `<tbody>` row group in the `topics/index.html` table (copy an existing one), then run `node tools/claims.mjs` to add its scorecard to `claims/index.html` and refresh the home carousel rows (no footnotes or part links there; one link per topic).
- Footnote every figure (KPIs, text, chart notes, tables, scorecard) with `<sup><a href="#sN">N</a></sup>`, numbered by first appearance and listed in a numbered `<ol class="src">` so each number matches its superscript, and end each source with a `<span class="lean">` tag (CLAUDE.md rule 6). The MLB page is the reference.

## House style (details in CLAUDE.md)
- Verdicts: one five-step scale, `verdict t|mt|dep|mn|nt` = True / Mostly true / Depends / Mostly not true / Not true. No other labels; nuance goes in the Why cell. Depends only for real splits.
- Claims: word them the way people actually say them. The scorecard holds every claim (6–10), sorted by verdict (True → Mostly true → Depends → Mostly not true → Not true, ties in part order), each claim cell ending with `<a class="cl-part" href="#partN">Checked in part N →</a>`; the rhetoric cards follow the same order; the 4–5 rhetoric cards are its most-heard claims, one per part where possible, from both sides, with the exact same wording and verdict.
- Text: explanatory text as `ul.pts` bullets, one fact and one footnote per bullet; `p.note` for chart notes and source lines, full column width.
- Long lists of places (states, countries) go in a full-width "View as a list" (`details.listview`, `table.sortable`), sorted by the page's main measure, with a peer filter where comparing like with like matters.

## 5. Check
- Run `node tools/seo.mjs --images` to fill the page's search/share block, ClaimReview data, sitemap entry and share image; open `assets/share/<slug>.png` to check it.
- Every number on the page has a footnote, and every source has a lean tag.
- Run `python3 -m http.server 8000` and check the page at about 360px and full width, in light and dark mode (use the toggle).
- No page-level `<style>` blocks or hex colours.

Then summarize what the page concludes and any claims where the evidence was thin.

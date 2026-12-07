# Real vs. Rhetoric

A static website of data-driven explainers on contested topics. Each page checks popular claims against evidence, shows both sides' strongest case, and ends with a "real vs. rhetoric" scorecard. Plain HTML/CSS/JS, no build step: any static host serves it as-is.

## Structure

- `assets/rvr.css`: the only stylesheet. All colours, type, layout, components and the light/dark theme live here.
- `assets/charts.js`: shared chart helpers (`GA.bars` (with optional dashed reference `lines`), `GA.waffle`, `GA.stack`, `GA.columns`, `GA.dots`, `GA.diverge`, `GA.grid`, `GA.splits`, `GA.line` trend lines over time, `GA.timeline` milestones on one track, `GA.shares` width = share of people, height = size of change, `GA.pair` two measures side by side per row, e.g. guns vs. deaths by country). Dated events use static `<ol class="milestones">` (one `<li>` per date, `<b>` year), the claims filter (`GA.filters`), the home claims carousel (`GA.carousel`), the theme toggle and the Share menu (`GA.share`, fills each `.share-slot` in a topic hero: copy link, email via the reader's own mail app, device share sheet on phones).
- `assets/favicon.svg`: the logo mark (an R with a footnote 1).
- `templates/topic.html`: the skeleton every new topic starts from.
- `topics/<slug>/index.html`: one folder per topic, so its URL is `/topics/<slug>/`.
- `index.html`: homepage. Hero, then the topic cards (`.ftopic`, the main call to action), then a claims carousel (`GA.carousel`, one `.slide` per topic), then quieter stats and "How every page works" (`.band.quiet`).
- `topics/index.html`, `claims/index.html`, `method/index.html`, `about/index.html`: site pages in the top nav (Home, Topics, Claims, Method, About).

## Rules for every page

1. Start from `templates/topic.html`. Link `../../assets/rvr.css` and `../../assets/charts.js`; keep the theme-restore `<script>` in `<head>`, the site bar (logo, site nav, `.theme-toggle`), the `.subnav` section menu (under the hero, sticky, ending with "Return to top") and the `.site-foot` footer.
2. **No page-level `<style>` blocks and no hex colours in pages.** Use the CSS tokens (`var(--teal)`, `var(--amber)`, `var(--grey)`, `var(--teal2)`, `var(--gold)`, `var(--violet)`). Inline SVG takes colour from classes in `rvr.css` (`.logo`, `.mark2`, `.illo .f-*`/`.s-*`). If a page needs a new component, add it to `rvr.css` so every page gets it.
3. Colour meaning is fixed across the site: teal = the subject / evidence / positive, amber = the focus, concern or claim, grey = baseline or context. Gold and violet only for extra categories, e.g. group splits such as gun owners vs. non-owners (`GA.pair` with `ltone:"o", rtone:"v"`, `GA.line` tones `v`/`o`, keys `.sw.v`/`.sw.o`). **Never label groups by political party** (no Democrats/Republicans): show the overall trend and splits by non-party groups (owners vs. non-owners, rural vs. urban, age); if a political divide matters, describe it as "the two sides" without naming parties. The palette is deliberately neutral: never pair red with blue.
   Verdicts use one five-step scale on every page, as chips: `<span class="verdict t|mt|dep|mn|nt">` = **True**, **Mostly true**, **Depends**, **Mostly not true**, **Not true** (teal → teal tint → dashed grey → amber tint → amber). No other labels (no "Overstated", "Partly", "Contested"): put the nuance in the one-line read or Why cell. Use Depends only for real splits, where credible evidence points both ways or the answer turns on what you count or value, not as a default for grey areas.
4. Draw charts with `GA.*` helpers. If a new chart type is needed, add it to `charts.js` as a reusable function, using CSS tokens only, so it works in both themes.
5. Page shape: hero (topic name as the `h1.topic-title`, then the finding as `h2.finding` with 4 KPIs beside one picture) → `.subnav` section menu → **the rhetoric** → 3–5 part banners grouping sections → scorecard → bottom line → sources.
   **The rhetoric** (`section.band.rhetoric#rhetoric`, right after the `.subnav`, first link in it): the high-level frame before any detail. An `h2` "What people say about X, and what this page checks", a one-line `.lede`, then `.rh-sides` (two blocks: what each camp says, named by position, never by party) and a `.rh-grid` of 4–6 `.rh` cards, one per big claim: the claim as `<q>`, its verdict chip, a one-line read with no figures (figures live in the parts, footnoted), and a link "Checked in part N →". Use the same verdicts as the scorecard.
   **Order from big picture to detail.** Parts go from the widest question (how big is it, how does it compare) to the specific (who, where, why) to choices and policy. Within each part, the `.lead` gives the headline answer, then sections narrow it down.
   **Lead with a strong visual.** The hero picture is the one chart that tells the whole story at a glance, and every part opens with a `.lead` band: the part's finding as a big statement plus its strongest chart. Pick the chart form that shows the story (`GA.columns` skyline, `GA.dots` rank strip, `GA.diverge` two-way bars, `GA.grid` heat grid, `GA.waffle`), not just bars.
   **Charts must read at a glance.** Never draw a reference value (a baseline, an average, "everyone else") as a data bar: draw it as a dashed line (`lines` option on `GA.bars` and `GA.columns`) or the 50% line of `GA.splits`. Use `GA.diverge` for net support or gains vs. losses. Chart keys use `<ul class="mixkey"><li><span class="sw a"></span> label</li></ul>` (`a` teal, `c` amber, `g` grey). Headlines stay to 1–2 lines on desktop. Stat cards (`.cards`) carry a small chart under the big number (`.bars.mini`, `.diverge.mini`, `.dots.mini`, or `GA.line` for change over time) with the source in a `p.note`, not a paragraph of numbers; use `.cards.five` for five cards.
6. **Footnotes and source tags (the MLB page is the reference).** Every figure gets a footnote right after it: `<sup><a href="#s3">3</a></sup>`, several in a row when a figure combines sources. That includes KPIs, chart notes, table cells, card text and each scorecard "Why" cell. Number sources by first appearance (`id="s1"`, `"s2"`…) and list each as `<li id="sN"><a href="URL">What it shows (Publisher, date)</a> <span class="lean">tag</span></li>`. Every source carries a lean tag. Use: `government`, `nonpartisan`, `peer-reviewed`, `news`, `independent` (trackers, data sites), `reference`, `left-leaning`, `conservative`, `libertarian`, a side in the debate (`pro-immigration`, `restrictionist`, `owners' side`, `players' side`), or a party (`Democratic staff`). When an outlet reports someone else's data, say both (`conservative outlet, CBP data`). Open the Sources section with a `.note` naming who leans which way. On `claims/index.html`, footnotes link to the topic page (`../topics/<slug>/#s3`, with `aria-label="Source 3"`). Prefer government data and nonpartisan research.
7. Compare groups of different sizes with **rates** (per person, per 100,000, share of group), never raw counts.
8. On contested questions, show both sides' strongest case (`.two` cards) and don't give a verdict of your own beyond what the evidence supports.
   **Bottom line** (`section.band.bottomline#bottom-line`, after the scorecard, linked in the `.subnav`): a one-sentence overall read as the `h2`, a short `.lede` tying the findings together, then three `.bl-grid` columns: *What the data settles*, *Still contested*, *Where it comes down to values*. Footnote every figure. Write the values column as paired framings each side holds (e.g. "rule of law vs. compassion"), never as the site's own view. If the evidence doesn't point to a bottom line, say so.
9. Keep text tight: 1–2 short paragraphs per section, headings that state the point.
10. Must work at 360px wide and in both light and dark mode. Check both before finishing.
11. Add the new topic to `index.html` (an `.ftopic` card with its verdict `.mix`, a carousel `.slide` with 4 of its claims, and the stats), `topics/index.html` and `claims/index.html` (its scorecard rows with footnotes).

## Dates and updates

- Every topic has one tag (`US Policy` or `Sports` for now; add new ones as needed): the hero `.pagemeta` eyebrow, the home `.ftopic` kicker, and on `topics/index.html` a `.ttag` in the eyebrow plus `data-tags="us-policy"` on its `<article>`. Add a pill to the Topics filter bar when a new tag appears.
- Topic heroes carry a `.pagemeta` row: eyebrow, **Published** full date (`<time datetime="2026-12-06">December 6, 2026</time>`, never changes) and the `.share-slot`. Listings use the same full date (`index.html` `.ftopic` kicker, `topics/index.html` eyebrow, home "last updated" stat).
- When a released page changes a figure, chart, verdict or claim: add `<span class="upd-tag">Updated</span>` with the new date and a "What changed" link (`#changes`) to the hero `.pagemeta`, put the same Updated tag and date wherever the topic is listed, and add a dated entry at the top of `section#changes` (just above Sources; see the template). Typo fixes don't count.

## Cache busting

Pages link `rvr.css` and `charts.js` with a version query (`?v=YYYYMMDDx`). Whenever you change either file, bump the version in every page and the template, or returning visitors get the old file with the new HTML and charts break.

## Preview

`python3 -m http.server 8000` from the repo root, then open http://localhost:8000.

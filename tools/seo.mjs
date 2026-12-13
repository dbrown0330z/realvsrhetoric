#!/usr/bin/env node
// Search and share setup for every page. Run from the repo root after adding a page
// or changing a title, description, hero, "Last updated" date or scorecard:
//
//   node tools/seo.mjs            # head tags, structured data, sitemap.xml
//   node tools/seo.mjs --images   # also redraw the share images (needs Playwright)
//
// It reads each page's own <title>, meta description, hero and scorecard, and writes:
// - the block between <!-- seo:start --> and <!-- seo:end --> in each page's <head>:
//   canonical URL, Open Graph and Twitter share tags, JSON-LD structured data
//   (Article + one ClaimReview per scorecard row on topic pages);
// - sitemap.xml (lastmod = the topic's "Last updated" date);
// - assets/share/<slug>.png (1200×630 share images) with --images.
// The site still has no build step: the output is committed and served as-is.

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";

const SITE = "https://realvsrhetoric.org";
const NAME = "Real vs. Rhetoric";
const VERDICTS = { nt: [1, "Not true"], mn: [2, "Mostly not true"], dep: [3, "Depends"], mt: [4, "Mostly true"], t: [5, "True"] };

const esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const strip = s => s.replace(/<sup>.*?<\/sup>/gs, "").replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#39;|&rsquo;/g, "’").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const pick = (re, s) => (s.match(re) || [])[1];

// Pages: home, site pages, and one folder per topic
const pages = ["index.html", "topics/index.html", "claims/index.html", "method/index.html", "about/index.html"];
for (const d of readdirSync("topics", { withFileTypes: true }))
  if (d.isDirectory() && existsSync(join("topics", d.name, "index.html"))) pages.push(`topics/${d.name}/index.html`);

const gitDate = f => { try { return execSync(`git log -1 --format=%cs -- "${f}"`).toString().trim(); } catch { return ""; } };
const today = new Date().toISOString().slice(0, 10);

function read(file) {
  const html = readFileSync(file, "utf8");
  const path = "/" + file.replace(/index\.html$/, "");
  const slug = pick(/^topics\/([^/]+)\/index\.html$/, file);
  const p = {
    file, html, path, slug, url: SITE + path,
    title: strip(pick(/<title>(.*?)<\/title>/s, html) || NAME),
    desc: strip(pick(/<meta name="description" content="([^"]*)">/, html) || ""),
  };
  if (slug) {
    p.h1 = strip(pick(/<h1 class="topic-title">(.*?)<\/h1>/s, html) || slug);
    p.finding = strip(pick(/<h2 class="finding">(.*?)<\/h2>/s, html) || "");
    p.tag = strip(pick(/<div class="pagemeta"><p class="eyebrow">(.*?)<\/p>/s, html) || "");
    p.date = pick(/class="pm-date">[^<]*<time datetime="([\d-]+)"/, html) || today;
    const score = pick(/<section[^>]*id="scorecard"[^>]*>(.*?)<\/section>/s, html) || "";
    p.claims = [...(pick(/<tbody>(.*?)<\/tbody>/s, score) || "").matchAll(/<tr>(.*?)<\/tr>/gs)].map(([, row]) => {
      const td = [...row.matchAll(/<td>(.*?)<\/td>/gs)].map(m => m[1]);
      const v = pick(/class="verdict (\w+)"/, td[1] || "");
      return { claim: strip((td[0] || "").replace(/<a class="cl-part".*?<\/a>/s, "")).replace(/^[“"]|[”"]$/g, ""), v, why: strip(td[2] || "") };
    }).filter(c => c.claim && VERDICTS[c.v]);
    p.image = `/assets/share/${slug}.png`;
  } else {
    p.date = gitDate(file) || today;
    p.image = "/assets/share/site.png";
  }
  return p;
}

const all = pages.map(read);
const topics = all.filter(p => p.slug);
const newest = topics.map(p => p.date).sort().pop() || today;
for (const p of all) if (!p.slug && ["/", "/topics/", "/claims/"].includes(p.path)) p.date = newest > p.date ? newest : p.date;

const org = { "@type": "Organization", "@id": SITE + "/#org", name: NAME, url: SITE + "/", logo: SITE + "/assets/favicon.svg" };

function jsonld(p) {
  const graph = [];
  if (p.path === "/") graph.push(org, { "@type": "WebSite", "@id": SITE + "/#site", name: NAME, url: SITE + "/", description: p.desc, publisher: { "@id": org["@id"] } });
  if (p.slug) {
    graph.push({
      "@type": "Article", headline: `${p.h1}: ${p.finding}`.slice(0, 110), description: p.desc, url: p.url,
      image: SITE + p.image, dateModified: p.date, articleSection: p.tag || undefined,
      author: { "@id": org["@id"] }, publisher: org, mainEntityOfPage: p.url,
    });
    for (const c of p.claims) graph.push({
      "@type": "ClaimReview", url: p.url + "#scorecard", claimReviewed: c.claim, reviewBody: c.why || undefined,
      datePublished: p.date, author: { "@id": org["@id"] },
      itemReviewed: { "@type": "Claim", name: c.claim },
      reviewRating: { "@type": "Rating", ratingValue: VERDICTS[c.v][0], bestRating: 5, worstRating: 1, alternateName: VERDICTS[c.v][1] },
    });
  }
  if (!graph.length) return "";
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>\n`;
}

function block(p) {
  const t = esc(p.slug ? `${p.h1}: ${p.finding}` : p.title), d = esc(p.desc), img = SITE + p.image;
  const alt = esc(p.slug ? `${p.h1}: ${p.finding}` : `${NAME}: data fact-checks of contested claims`);
  return `<!-- seo:start (generated by tools/seo.mjs; edit the title, description, hero or scorecard, then rerun) -->
<link rel="canonical" href="${p.url}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:type" content="${p.slug ? "article" : "website"}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${p.url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
${p.slug ? `<meta property="article:modified_time" content="${p.date}">\n` : ""}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${img}">
${jsonld(p)}<!-- seo:end -->`;
}

for (const p of all) {
  const b = block(p);
  let html = p.html;
  if (/<!-- seo:start.*?<!-- seo:end -->/s.test(html)) html = html.replace(/<!-- seo:start.*?<!-- seo:end -->/s, () => b);
  else html = html.replace(/(<meta name="description"[^>]*>\n)/, (m) => m + b + "\n");
  if (html !== p.html) { writeFileSync(p.file, html); console.log("updated", p.file); }
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${all.map(p => `  <url><loc>${p.url}</loc><lastmod>${p.date}</lastmod></url>`).join("\n")}
</urlset>
`;
writeFileSync("sitemap.xml", sitemap);
console.log(`sitemap.xml: ${all.length} pages; ${topics.reduce((n, p) => n + p.claims.length, 0)} ClaimReview items`);

// Share images
if (process.argv.includes("--images")) {
  const { createRequire } = await import("node:module");
  const req = createRequire(import.meta.url);
  let pw; try { pw = req("playwright"); } catch { pw = req(join(execSync("npm root -g").toString().trim(), "playwright")); }
  const { chromium } = pw;
  mkdirSync("assets/share", { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const logo = `<svg class="logo" width="48" height="48" viewBox="0 0 120 120" aria-hidden="true"><rect class="tile" width="120" height="120" rx="22"></rect><text class="r" x="20" y="96">R</text><text class="n" x="80" y="50">1</text></svg>`;
  const css = readFileSync("assets/rvr.css", "utf8");
  const cards = [{ slug: "site", h1: NAME, finding: "Popular claims on contested topics, checked against the data. Every figure footnoted.", tag: "", claims: [] }, ...topics];
  for (const c of cards) {
    const mix = c.claims.length ? `<div class="sc-mix"><span>${c.claims.length} claims checked</span><div class="mix">${
      ["t", "mt", "dep", "mn", "nt"].flatMap(v => c.claims.filter(x => x.v === v).map(() => `<i class="${v}" style="flex:1"></i>`)).join("")}</div><span class="sc-url">realvsrhetoric.org</span></div>`
      : `<div class="sc-mix"><span class="sc-url">realvsrhetoric.org</span></div>`;
    const html = `<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><style>${css}</style></head><body style="margin:0">
<div class="sharecard"><div class="sc-top"><span>${logo}${NAME}</span>${c.tag ? `<p class="eyebrow">${esc(c.tag)}</p>` : ""}</div>
<h1 class="${c.h1.length > 18 ? "long" : ""}">${esc(c.h1)}</h1><p class="sc-find">${esc(c.finding)}</p>${mix}</div></body></html>`;
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `assets/share/${c.slug}.png` });
    console.log("image", c.slug);
  }
  await browser.close();
}

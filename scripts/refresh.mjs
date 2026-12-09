#!/usr/bin/env node
/**
 * Rebuild `src/projects.json` from what is actually public on GitHub.
 *
 * Hand-maintaining this list is how a portfolio ends up linking to a repository that went
 * private, or missing one that went public. The API is the truth; this file is a cache of it,
 * committed so the site builds without a token and renders identically offline.
 *
 * Presentation details that GitHub does not know (order, portfolio blurb, and occasional
 * deployment/topic overrides) live in CURATED below, keyed by repo name. A repo with no
 * entry still renders at the end using its GitHub metadata. Silence is better than dropping it.
 */
import { readFileSync, writeFileSync } from "node:fs";

const USER = "rlawoals0529";

/** Rank, and the line that says why it is worth a click. Lower rank shows first. */
const CURATED = {
  "Ariadne": {
    "rank": 1,
    "blurb": "Checks public sites for a username and separates confirmed matches, possible matches, missing accounts, and blocked checks.",
    "description": "Checks public sites for a username and separates confirmed matches, possible matches, missing accounts, and blocked checks."
  },
  "FantasyStats": {
    "rank": 2,
    "blurb": "Displays fantasy-football scoring distributions, player comparisons, and a scorecard using nflverse statistics.",
    "description": "Displays fantasy-football scoring distributions, player comparisons, and a scorecard using nflverse statistics."
  },
  "sidereal": {
    "rank": 3,
    "blurb": "Visualizes Wikimedia edits, USGS earthquakes, ISS position, and NOAA aurora forecasts in a shared WebGL sky.",
    "description": "Visualizes Wikimedia edits, USGS earthquakes, ISS position, and NOAA aurora forecasts in a shared WebGL sky."
  },
  "shelfwear": {
    "rank": 4,
    "blurb": "Analyzes Steam libraries from local files or public profiles, with playtime views, comparisons, and share-card exports.",
    "description": "Analyzes Steam libraries from local files or public profiles, with playtime views, comparisons, and share-card exports."
  },
  "secondread": {
    "rank": 5,
    "blurb": "Analyzes pasted code and diffs with syntax-tree checks, showing findings and the context needed to review them.",
    "description": "Analyzes pasted code and diffs with syntax-tree checks, showing findings and the context needed to review them."
  },
  "notepad": {
    "rank": 6,
    "blurb": "A text-based calculator for arithmetic, units, currencies, and dates, with results shown beside each line.",
    "description": "A text-based calculator for arithmetic, units, currencies, and dates, with results shown beside each line."
  },
  "pc-audit": {
    "rank": 7,
    "blurb": "Collects Windows system measurements and displays a local hardware and performance report.",
    "description": "Collects Windows system measurements and displays a local hardware and performance report."
  },
  "discern": {
    "rank": 8,
    "blurb": "Compares evaluation results using Wilson confidence intervals and paired McNemar tests.",
    "description": "Compares evaluation results using Wilson confidence intervals and paired McNemar tests."
  },
  "depgraph": {
    "rank": 9,
    "blurb": "Explores npm dependency graphs with a PostgreSQL-backed API and an interactive web interface.",
    "description": "Explores npm dependency graphs with a PostgreSQL-backed API and an interactive web interface."
  },
  "decoder": {
    "rank": 10,
    "blurb": "Identifies and decodes pasted tokens, hashes, timestamps, and nested encodings in the browser.",
    "description": "Identifies and decodes pasted tokens, hashes, timestamps, and nested encodings in the browser."
  },
  "tokenview": {
    "rank": 11,
    "blurb": "Visualizes tokenization and text embeddings with models running in the browser.",
    "description": "Visualizes tokenization and text embeddings with models running in the browser."
  },
  "hikari": {
    "rank": 12,
    "blurb": "A desktop-widget system with file-based widgets, explicit capability permissions, and a web preview.",
    "description": "A desktop-widget system with file-based widgets, explicit capability permissions, and a web preview."
  },
  "yozora": {
    "rank": 13,
    "blurb": "A collection of fifteen coordinated terminal and VS Code themes, also available as CSS design tokens.",
    "description": "A collection of fifteen coordinated terminal and VS Code themes, also available as CSS design tokens."
  },
  "skill-radar": {
    "rank": 14,
    "blurb": "Uses browser-based text embeddings to compare agent-skill triggers, semantic overlap, and token costs.",
    "description": "Uses browser-based text embeddings to compare agent-skill triggers, semantic overlap, and token costs."
  },
  "pane": {
    "rank": 16,
    "blurb": "A dependency-free Node.js CLI for Chrome navigation, JavaScript evaluation, screenshots, and console capture.",
    "description": "A dependency-free Node.js CLI for Chrome navigation, JavaScript evaluation, screenshots, and console capture."
  },
  "neon-bar": {
    "rank": 17,
    "blurb": "A Windows status bar for Zebar and GlazeWM with workspaces, media, system measurements, and theme selection.",
    "description": "A Windows status bar for Zebar and GlazeWM with workspaces, media, system measurements, and theme selection."
  },
  "skill-lint": {
    "rank": 18,
    "blurb": "Checks agent skill files for broken references, naming mismatches, trigger collisions, and context size.",
    "description": "Checks agent skill files for broken references, naming mismatches, trigger collisions, and context size."
  },
  "agent-skills": {
    "rank": 19,
    "blurb": "Reusable Markdown workflows for code review, testing, issue triage, and UI design, with a searchable catalog.",
    "description": "Reusable Markdown workflows for code review, testing, issue triage, and UI design, with a searchable catalog."
  },
  "Astralys": {
    "rank": 900,
    "blurb": "A browser-based image workspace for resizing, cropping, format conversion, metadata removal, and image-to-PDF export.",
    "description": "A browser-based image workspace for resizing, cropping, format conversion, metadata removal, and image-to-PDF export."
  },
  "atlas": {
    "rank": 900,
    "blurb": "A sourced gaming-peripheral catalog with filters, side-by-side comparisons, mouse-shape overlays, and sensitivity tools.",
    "description": "A sourced gaming-peripheral catalog with filters, side-by-side comparisons, mouse-shape overlays, and sensitivity tools.",
    "demo": "https://atlas.rlawoals0529.workers.dev",
    "topics": [
      "gaming",
      "peripherals",
      "react",
      "cloudflare-workers"
    ]
  },
  "destiny-roadmap": {
    "rank": 900,
    "blurb": "A personal Destiny 2 checklist with prerequisites, equipment routes, source links, and browser-local progress.",
    "description": "A personal Destiny 2 checklist with prerequisites, equipment routes, source links, and browser-local progress."
  },
  "ev-purchase-prediction": {
    "rank": 900,
    "blurb": "A Kaggle EV-purchase classification project using cross-validation, feature engineering, and model ensembles.",
    "description": "A Kaggle EV-purchase classification project using cross-validation, feature engineering, and model ensembles."
  },
  "gemma-4-developer-agent": {
    "rank": 900,
    "blurb": "A Gemma-based coding-agent competition entry with repository tools, patch generation, and benchmark packaging.",
    "description": "A Gemma-based coding-agent competition entry with repository tools, patch generation, and benchmark packaging."
  }
};
const HIDDEN_PROJECTS = new Set(["streaming-markdown", "arc-agi-3-agent", "homeward"]);

const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`, {
  headers: { accept: "application/vnd.github+json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
});
if (!res.ok) {
  // Loud. A generator that writes an empty list on a 403 deletes the thing it maintains.
  console.error(`GitHub returned ${res.status}`);
  process.exit(1);
}

const repos = (await res.json())
  .filter((r) => !r.fork && !r.archived && !r.private && r.name !== USER && r.name !== `${USER}.github.io`);

if (repos.length === 0) {
  console.error("no public repositories came back, which cannot be right");
  process.exit(1);
}

const projects = repos
  .filter((r) => !HIDDEN_PROJECTS.has(r.name.toLowerCase()))
  .map((r) => {
    const curated = CURATED[r.name];
    return {
      name: r.name,
      blurb: curated?.blurb ?? r.description ?? "",
      description: curated?.description ?? r.description ?? "",
      language: r.language ?? null,
      topics: curated?.topics ?? (r.topics ?? []).slice(0, 4),
      repo: r.html_url,
      // Curated overrides cover live deployments that are intentionally not set as the repo homepage.
      demo: curated?.demo ?? (r.homepage && r.homepage.trim() !== "" ? r.homepage : null),
      stars: r.stargazers_count,
      rank: curated?.rank ?? 900,
    };
  })
  .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));

const before = JSON.parse(readFileSync("src/projects.json", "utf8") ?? "[]");
if (projects.length < before.length) {
  console.error(`refusing to shrink the list from ${before.length} to ${projects.length}`);
  console.error("if a repository really did go private, delete it from src/projects.json by hand");
  process.exit(1);
}

writeFileSync("src/projects.json", JSON.stringify(projects, null, 2) + "\n");
console.log(`${projects.length} projects, ${projects.filter((p) => p.demo).length} with a live demo`);
for (const p of projects) if (!CURATED[p.name]) console.log(`  no blurb written for ${p.name}, using its GitHub description`);

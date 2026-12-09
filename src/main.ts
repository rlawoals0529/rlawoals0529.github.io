import "./professional.css";
import "./atmosphere.css";
import projects from "./projects.json";
import palettes from "./theme/palettes.json";
import { grid, esc } from "./render";
import { renderSpotlights } from "./spotlights";
import type { Project } from "./types";
import { createThemeStore, grouped, type Theme } from "./lib/theme";
import { wirePalette } from "./lib/palette-keys";

const THEMES = palettes as Theme[];
const HIDDEN_PROJECTS = new Set(["arc-agi-3-agent", "homeward"]);
const all = (projects as Project[]).filter((project) => !HIDDEN_PROJECTS.has(project.name.toLowerCase()));

/* ---- the grid ----------------------------------------------------------------------------- */

const live = all.filter((p) => p.demo);
const rest = all.filter((p) => !p.demo);

const mount = (id: string, html: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is not in the page`);
  el.innerHTML = html;
};

mount("spotlight-grid", renderSpotlights());
mount("live-grid", grid(live));
// Continues from where the first grid stopped, so the numbers read as one list.
mount("rest-grid", grid(rest, live.length));

// After both grids are mounted, or it finds no cards.


const count = document.getElementById("counts");
if (count) count.textContent = `${all.length} projects · ${live.length} live in your browser`;

document.getElementById("portfolio-summary")!.textContent = `${all.length} public projects`;

const heroProjectCount = document.getElementById("hero-project-count");
const heroLiveCount = document.getElementById("hero-live-count");
if (heroProjectCount) heroProjectCount.textContent = String(all.length);
if (heroLiveCount) heroLiveCount.textContent = String(live.length);

/* ---- project explorer --------------------------------------------------------------------- */

const searchInput = document.getElementById("project-search") as HTMLInputElement | null;
const filterButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-filter]")];
const projectCards = [...document.querySelectorAll<HTMLElement>(".card")];
const projectSections = [...document.querySelectorAll<HTMLElement>("[data-project-section]")];
const emptyState = document.getElementById("project-empty");
let activeFilter = "all";

const gamingTerms = ["gaming", "fantasy-football", "nfl", "steam", "desktop-widgets", "optimization"];
const dataTerms = ["data-visualization", "monte-carlo", "evaluation", "llm", "browser-ml", "embeddings", "ab-testing", "confidence-intervals", "ai-agents"];

const cardMatchesFilter = (card: HTMLElement, filter: string) => {
  const language = card.dataset.language ?? "";
  const topics = card.dataset.topics ?? "";
  if (filter === "all") return true;
  if (filter === "live") return card.dataset.live === "true";
  if (filter === "typescript" || filter === "python") return language === filter;
  if (filter === "gaming") return gamingTerms.some((term) => topics.includes(term));
  if (filter === "data") return dataTerms.some((term) => topics.includes(term));
  return true;
};

const applyProjectFilters = () => {
  const query = (searchInput?.value ?? "").trim().toLowerCase();
  const url = new URL(location.href);
  query ? url.searchParams.set("q", query) : url.searchParams.delete("q");
  activeFilter !== "all" ? url.searchParams.set("filter", activeFilter) : url.searchParams.delete("filter");
  history.replaceState(null, "", url);
  let visible = 0;

  for (const card of projectCards) {
    const matchesFilter = cardMatchesFilter(card, activeFilter);
    const matchesSearch = !query || (card.dataset.search ?? "").includes(query);
    const show = matchesFilter && matchesSearch;
    card.hidden = !show;
    if (show) visible += 1;
  }

  for (const section of projectSections) {
    section.hidden = !section.querySelector(".card:not([hidden])");
  }

  if (emptyState) emptyState.hidden = visible !== 0;
  if (count) {
    const suffix = visible === all.length ? `${live.length} live in your browser` : `${visible} matching`;
    count.textContent = `${all.length} projects · ${suffix}`;
  }
};

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter ?? "all";
    for (const candidate of filterButtons) {
      const active = candidate === button;
      candidate.classList.toggle("is-active", active);
      candidate.setAttribute("aria-pressed", String(active));
    }
    applyProjectFilters();
  });
}

searchInput?.addEventListener("input", applyProjectFilters);

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput?.focus();
    searchInput?.scrollIntoView({ block: "center", behavior: "auto" });
  }
});

/* ---- contact ------------------------------------------------------------------------------ */

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
  button.addEventListener("click", async () => {
    const value = button.dataset.copy;
    const action = button.querySelector<HTMLElement>(".contact-action");
    if (!value) return;

    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      if (action) action.textContent = "Copied";
      window.setTimeout(() => {
        if (action) action.textContent = "Copy";
      }, 1600);
    } catch {
      if (action) action.textContent = value;
    }
  });
}

/* ---- palette ------------------------------------------------------------------------------ */

const store = createThemeStore(THEMES, "lapis-zenith", "portfolio:theme");
const list = document.getElementById("palette-list");
const paletteToggle = document.getElementById("palette-toggle") as HTMLButtonElement | null;
const paletteDropdown = document.getElementById("palette-dropdown");
const paletteLabel = document.getElementById("palette-toggle-label");
const paletteChip = document.getElementById("palette-toggle-chip");

if (list && paletteToggle && paletteDropdown && paletteLabel && paletteChip) {
  list.innerHTML = grouped(THEMES)
    .map(
      (g) => `
    <fieldset class="palette-group">
      <legend>${g.label}</legend>
      <div class="swatches">
        ${g.themes
          .map(
            (t) => `<button class="swatch" type="button" data-theme="${t.id}">
              <span class="swatch-page" style="--swatch-accent: ${esc(t.accent)}" aria-hidden="true">
              </span>
              <span class="swatch-name">${t.label}</span>
            </button>`,
          )
          .join("")}
      </div>
    </fieldset>`,
    )
    .join("");

  const buttons = [...list.querySelectorAll<HTMLButtonElement>("button[data-theme]")];
  let chosen = store.initial();

  const syncToggle = () => {
    const theme = THEMES.find((t) => t.id === chosen);
    paletteLabel.textContent = theme?.label ?? "Palette";
    paletteChip.dataset.theme = chosen;
  };

  const select = (id: string) => {
    chosen = store.apply(id);
    syncToggle();
  };

  const closePalette = () => {
    paletteDropdown.hidden = true;
    paletteToggle.setAttribute("aria-expanded", "false");
  };

  const openPalette = () => {
    paletteDropdown.hidden = false;
    paletteToggle.setAttribute("aria-expanded", "true");
  };

  const picker = wirePalette(list, buttons, {
    select,
    current: () => chosen,
    onEscape: () => {
      closePalette();
      paletteToggle.focus();
    },
  });

  paletteToggle.addEventListener("click", () => {
    if (paletteDropdown.hidden) openPalette();
    else closePalette();
  });

  document.addEventListener("click", (event) => {
    const target = event.target as Node;
    if (paletteDropdown.hidden || paletteDropdown.contains(target) || paletteToggle.contains(target)) return;
    closePalette();
  });

  select(chosen);
  picker.refresh();
}

const savedFilters = new URLSearchParams(location.search);
if (searchInput) searchInput.value = savedFilters.get('q') ?? '';
const requestedFilter = savedFilters.get('filter') ?? 'all';
activeFilter = filterButtons.some(b => b.dataset.filter === requestedFilter) ? requestedFilter : 'all';
const syncFilters = () => {
  for (const button of filterButtons) {
    const selected = button.dataset.filter === activeFilter;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  applyProjectFilters();
};
syncFilters();
document.getElementById('reset-filters')?.addEventListener('click', () => {
  activeFilter = 'all';
  if (searchInput) searchInput.value = '';
  syncFilters();
  searchInput?.focus();
});
const motion = matchMedia('(prefers-reduced-motion: reduce)');
if (!motion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('is-revealed');
      reveal.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px 80px 0px', threshold: 0.05 });
  for (const section of document.querySelectorAll('.spotlight-card, .contact')) {
    section.classList.add('reveal-ready');
    reveal.observe(section);
  }
}

/* Reading preferences remain local and work when storage is unavailable. */
const readPreference = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const writePreference = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* session preference still applies */ } };
const projectIndex = document.getElementById('work');
const viewButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-project-view]')];
const setProjectView = (view: string) => {
  const selected = view === 'list' ? 'list' : 'grid';
  if (projectIndex) projectIndex.dataset.view = selected;
  for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.projectView === selected));
  writePreference('portfolio:view', selected);
};
setProjectView(readPreference('portfolio:view') ?? 'grid');
for (const button of viewButtons) button.addEventListener('click', () => setProjectView(button.dataset.projectView ?? 'grid'));
const motionButton = document.getElementById('motion-toggle');
const setPaused = (paused: boolean) => {
  document.documentElement.dataset.motion = paused ? 'paused' : 'playing';
  motionButton?.setAttribute('aria-pressed', String(paused));
  if (motionButton) motionButton.textContent = paused ? 'Resume animations' : 'Pause animations';
};
setPaused(readPreference('portfolio:motion') === 'paused');
motionButton?.addEventListener('click', () => {
  const paused = document.documentElement.dataset.motion !== 'paused';
  setPaused(paused);
  writePreference('portfolio:motion', paused ? 'paused' : 'playing');
});
const sectionLinks = [...document.querySelectorAll<HTMLAnchorElement>('.nav-actions a[href^="#"]')];
if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver(entries => {
    const current = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (!current) return;
    for (const link of sectionLinks) {
      if (link.hash === '#' + current.target.id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-5% 0px -55% 0px' });
  for (const link of sectionLinks) {
    const section = document.getElementById(link.hash.slice(1));
    if (section) sectionObserver.observe(section);
  }
}

/* Load the working excerpts only when a visitor expands them. */
for (const preview of document.querySelectorAll<HTMLDetailsElement>('.project-preview')) {
  let mounting: Promise<void> | undefined;
  preview.addEventListener('toggle', () => {
    const label = preview.querySelector('.preview-disclosure-label');
    if (label) label.textContent = preview.open ? 'Show less' : 'Show more';
    if (!preview.open || mounting) return;
    mounting = import('./previews').then(({ mountPreview }) => mountPreview(preview)).catch(() => {
      mounting = undefined;
      const result = preview.querySelector('[data-result]');
      if (result) result.textContent = 'Preview could not load. Close and reopen to retry, or use the full project link.';
    });
  });
}

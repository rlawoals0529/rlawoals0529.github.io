import { esc } from "./render";

type Visual = "thread" | "probability" | "sky" | "shelf";

type Spotlight = {
  name: string;
  eyebrow: string;
  summary: string;
  stack: string;
  scope: string;
  problem: string;
  decisions: string[];
  takeaway: string;
  demo: string;
  repo: string;
  visual: Visual;
};

const SPOTLIGHTS: Spotlight[] = [
  {
    name: "Atlas",
    eyebrow: "Peripheral catalog & comparison",
    summary: "A sourced catalog of gaming mice, mousepads, skates, keyboards, and switches with comparison and setup tools.",
    stack: "React / TypeScript / Vite / Cloudflare Workers",
    scope: "Catalog data / filters / shape comparison / sensitivity tools",
    problem: "Peripheral specifications and review measurements use different sources and formats. Comparing products requires retaining those differences.",
    decisions: ["Keep manufacturer specifications, independent measurements, and derived guidance labeled separately.", "Compare mouse geometry with aligned top and side outlines.", "Provide category-specific filters and shareable setup and comparison URLs."],
    takeaway: "React interface, a shared sourced catalog, Worker API, shape overlays, and DPI-to-cm/360 conversion tools.",
    demo: "https://atlas.rlawoals0529.workers.dev",
    repo: "https://github.com/rlawoals0529/atlas",
    visual: "thread",
  },
  {
    name: "Ariadne",
    eyebrow: "Evidence-aware search",
    summary:
      "Checks public sites for a username, reports the evidence behind each result, and compares up to six usernames.",
    stack: "React 19 · TypeScript · Vite · Cloudflare Workers",
    scope: "Search model · source adapters · comparison UX · Worker",
    problem:
      "Username-finding tools are useful, but broad profile checks are noisy. A page that happens to load should not automatically count as proof that the account belongs to the username being searched.",
    decisions: [
      "Separate exact first-party adapters from broad profile-page checks, and expose that distinction in the UI.",
      "Keep Found separate from Maybe when comparing friends so uncertain pages do not inflate overlap.",
      "Keep credentialed integrations server-side and avoid storing searches or comparisons.",
    ],
    takeaway:
      "React frontend, source-specific adapters, and a Cloudflare Worker API. Results retain their source and check status.",
    demo: "https://ariadne.rlawoals0529.workers.dev",
    repo: "https://github.com/rlawoals0529/Ariadne",
    visual: "thread",
  },
  {
    name: "sidereal",
    eyebrow: "Real-time visualization",
    summary:
      "Maps Wikimedia edits, earthquakes, ISS position, and aurora forecasts to a shared WebGL visualization.",
    stack: "Cloudflare Workers · Durable Objects · WebSockets · WebGL",
    scope: "Realtime feeds · provenance rules · WebGL · shared presence",
    problem:
      "A real-time visualization gets less trustworthy when decorative effects are visually indistinguishable from actual events.",
    decisions: [
      "Make 'every light traces to a measured event' a renderer rule rather than just a design intention.",
      "Label the regional approximation used for Wikipedia edits instead of inventing a precise editor location.",
      "Use the real sidereal rotation rate and a Durable Object-backed shared room for live presence.",
    ],
    takeaway:
      "WebGL rendering, WebSocket presence, Cloudflare Workers, and Durable Objects. Wikipedia placement uses language-region approximations.",
    demo: "https://sidereal.rlawoals0529.workers.dev",
    repo: "https://github.com/rlawoals0529/sidereal",
    visual: "sky",
  },
  {
    name: "shelfwear",
    eyebrow: "Privacy + product",
    summary:
      "Analyzes Steam libraries from local files or public profiles, with playtime views, comparisons, and share-card exports.",
    stack: "TypeScript · React · Vite · Cloudflare Workers",
    scope: "Local parsing · privacy boundaries · sharing UX · Worker API",
    problem:
      "The easiest way to analyze a game library is not necessarily the most private, and Steam's local files and public API expose different kinds of information.",
    decisions: [
      "Parse local Steam files in-browser so private local data does not need to be uploaded.",
      "Keep the Steam API key server-side for public-profile mode and do not persist imported libraries.",
      "Make share cards and comparisons stateless so the social layer does not require user accounts.",
    ],
    takeaway:
      "Browser-side Steam-file parsing, a credentialed Worker for public profiles, and browser-generated share cards.",
    demo: "https://shelfwear.rlawoals0529.workers.dev",
    repo: "https://github.com/rlawoals0529/shelfwear",
    visual: "shelf",
  },
];

export function renderSpotlights(): string {
  return SPOTLIGHTS.map(
    (project, index) => {
      const caseId = `case-${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}`;
      return `
      <article id="${caseId}" class="spotlight-card ${index === 0 ? "spotlight-lead" : ""}" data-case="${esc(project.visual)}">
        <div class="spotlight-copy">
          <div class="spotlight-topline">
            <span class="spotlight-number">${String(index + 1).padStart(2, "0")}</span>
            <span class="spotlight-eyebrow">${esc(project.eyebrow)}</span>
          </div>
          <h3>${esc(project.name)}</h3>
          <p class="spotlight-summary">${esc(project.summary)}</p>
          <p class="spotlight-scope"><span>Built across</span> ${esc(project.scope)}</p>
          <p class="spotlight-stack">${esc(project.stack)}</p>
        </div>

        

        <details class="spotlight-details">
          <summary>Open case notes <span aria-hidden="true">+</span></summary>
          <div class="case-notes">
            <section>
              <span class="case-label">Problem</span>
              <p>${esc(project.problem)}</p>
            </section>
            <section>
              <span class="case-label">Key decisions</span>
              <ul>
                ${project.decisions.map((decision) => `<li>${esc(decision)}</li>`).join("")}
              </ul>
            </section>
            <section class="case-takeaway">
              <span class="case-label">Implementation</span>
              <p>${esc(project.takeaway)}</p>
            </section>
          </div>
        </details>

        <div class="spotlight-actions">
          <a href="${esc(project.demo)}">Open project <span aria-hidden="true">&#8599;</span></a>
          <a href="${esc(project.repo)}">Source <span aria-hidden="true">&#8599;</span></a>
        </div>
      </article>`;
    },
  ).join("");
}

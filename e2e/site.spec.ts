import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Read rather than imported. Playwright runs this file through its own loader, which is stricter
 * about JSON modules than Vite is, and an import attribute here would not survive the tsconfig
 * the app is built with. Reading it keeps one source of truth without fighting two loaders.
 */
const HIDDEN_PROJECTS = new Set(["arc-agi-3-agent", "homeward"]);
const projects: { name: string; demo: string | null }[] = JSON.parse(
  readFileSync(fileURLToPath(new URL("../src/projects.json", import.meta.url)), "utf8"),
).filter((p: { name: string }) => !HIDDEN_PROJECTS.has(p.name.toLowerCase()));
const live = projects.filter((p) => p.demo);

async function ready(page: Page) {
  await page.goto("/");
  await expect(page.locator(".card").first()).toBeVisible();
}

test("every project is on the page, and the live ones are marked", async ({ page }) => {
  await ready(page);
  await expect(page.locator(".card")).toHaveCount(projects.length);
  await expect(page.locator(".live")).toHaveCount(live.length);
  await expect(page.locator("#counts")).toContainText(`${projects.length} projects`);
});

test("the whole card is the target, not only its title text", async ({ page }) => {
  await ready(page);
  const card = page.locator(".card").first();
  const hit = card.locator(".card-hit");
  const [cardBox, hitBox] = await Promise.all([card.boundingBox(), hit.boundingBox()]);
  expect(cardBox).toBeTruthy();
  expect(hitBox).toBeTruthy();
  expect(Math.abs(hitBox!.width - cardBox!.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(hitBox!.height - cardBox!.height)).toBeLessThanOrEqual(2);
});

test("a card carries exactly one overlay link, so it has one primary accessible target", async ({ page }) => {
  await ready(page);
  const cards = page.locator(".card");
  const count = await cards.count();
  for (let i = 0; i < count; i += 1) {
    const hit = cards.nth(i).locator("a.card-hit");
    await expect(hit).toHaveCount(1);
    expect(await hit.getAttribute("aria-label")).toBeTruthy();
  }
});

test("no demo link is a dead one", async ({ page, request }) => {
  await ready(page);
  // The first action link in a card is the demo when there is one. Scoped to cards that carry
  // a live marker, so this counts the same set the page claims is live.
  const hrefs = await page
    .locator(".card:has(.live) .card-actions a")
    .evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).href).filter((h) => !h.includes("github.com")));
  expect(hrefs.length).toBe(live.length);
  for (const href of hrefs) {
    const res = await request.get(href);
    expect(res.status(), `${href} did not respond`).toBeLessThan(400);
  }
});

test("the skip link moves focus, not only the viewport", async ({ page }) => {
  await ready(page);
  await page.keyboard.press("Tab");
  await expect(page.locator("a.skip")).toBeFocused();
  await expect.poll(async () => (await page.locator("a.skip").boundingBox())!.y).toBeGreaterThanOrEqual(0);
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("work");
});

test("contact section exposes email without a Discord handle", async ({ page }) => {
  await ready(page);
  await expect(page.getByRole("link", { name: "Contact", exact: true })).toHaveAttribute("href", "#contact");
  await expect(page.getByRole("heading", { name: "Say hello", exact: true })).toBeVisible();
  await expect(page.getByText("Open to work", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /rlawoals00529@gmail\.com/ })).toHaveAttribute("href", "mailto:rlawoals00529@gmail.com");
  await expect(page.locator("#contact")).not.toContainText(/Discord|jaemin/i);
});

test("portfolio metadata, favicon, and social card are publish-ready", async ({ page, request }) => {
  await ready(page);

  await expect(page).toHaveTitle(/James Kim/);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/favicon.svg");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://rlawoals0529.github.io/");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://rlawoals0529.github.io/social-card.png",
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

  const [favicon, social] = await Promise.all([
    request.get("/favicon.svg"),
    request.get("/social-card.png"),
  ]);

  expect(favicon.status()).toBeLessThan(400);
  expect(social.status()).toBeLessThan(400);
  expect(social.headers()["content-type"]).toContain("image/png");
});

test('profile has experience and working section links', async ({ page }) => {
  await ready(page);
  await expect(page.getByRole('heading', { name: 'James Kim.' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Experience' })).toContainText('Ironflow AI');
  await page.getByRole('link', { name: 'View selected work' }).click();
  await expect(page).toHaveURL(/#featured$/);
  await expect(page.locator('#featured-title')).toBeInViewport();
});

test('search state survives refresh and empty results can be reset', async ({ page }) => {
  await ready(page);
  await page.locator('#project-search').fill('no-such-project-xyz');
  await expect(page.locator('#project-empty')).toBeVisible();
  await page.reload();
  await expect(page.locator('#project-search')).toHaveValue('no-such-project-xyz');
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(page.locator('.card:visible')).toHaveCount(projects.length);
});

test('every project has a description and Atlas links to the deployed catalog', async ({ page }) => {
  await ready(page);
  const descriptions = await page.locator('.card p').allTextContents();
  expect(descriptions.every(text => text.trim().length > 30)).toBe(true);
  await expect(page.locator('.card').filter({hasText:'Homeward'})).toHaveCount(0);
  await expect(page.locator('.card').filter({hasText:'atlas'}).locator('.card-hit')).toHaveAttribute('href','https://atlas.rlawoals0529.workers.dev');
});

test("featured work exposes deeper project decisions without forcing navigation", async ({ page }) => {
  await ready(page);
  await expect(page.locator(".spotlight-card")).toHaveCount(4);
  const ariadne = page.locator(".spotlight-card").filter({ hasText: "Ariadne" });
  await expect(ariadne).toContainText("Evidence-aware search");
  
  await ariadne.locator("summary").click();
  await expect(ariadne).toContainText("Problem");
  await expect(ariadne).toContainText("exact first-party adapters");
  await expect(ariadne).toContainText("Implementation");
  await expect(ariadne.getByRole("link", { name: /Open project/ })).toHaveAttribute(
    "href",
    "https://ariadne.rlawoals0529.workers.dev",
  );
});

test("project explorer filters and searches without losing the full index", async ({ page }) => {
  await ready(page);
  const allCards = page.locator(".card");
  await expect(allCards).toHaveCount(projects.length);

  await page.getByRole("button", { name: "Python", exact: true }).click();
  const visiblePython = page.locator('.card[data-language="python"]:visible');
  expect(await visiblePython.count()).toBeGreaterThan(0);
  await expect(page.locator('.card:not([data-language="python"]):visible')).toHaveCount(0);

  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.locator("#project-search").fill("Ariadne");
  await expect(page.locator(".card:visible")).toHaveCount(1);
  await expect(page.locator(".card:visible")).toContainText("Ariadne");

  await page.locator("#project-search").fill("");
  await expect(page.locator(".card:visible")).toHaveCount(projects.length);
});

test("palette picker is a disclosure and the choice survives a reload", async ({ page }) => {
  await ready(page);
  const toggle = page.locator("#palette-toggle");
  const dropdown = page.locator("#palette-dropdown");

  await expect(dropdown).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  await toggle.click();
  await expect(dropdown).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  const before = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.locator('.swatch[data-theme="sakura-lake"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "sakura-lake");
  await expect(page.locator("#palette-toggle-label")).toHaveText("Sakura Lake");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(before);
  expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe("light");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "sakura-lake");
  await expect(page.locator("#palette-toggle-label")).toHaveText("Sakura Lake");
  await expect(page.locator("#palette-dropdown")).toBeHidden();
});

test("Escape closes the palette dropdown and restores the palette from before previewing", async ({ page }) => {
  await ready(page);
  const toggle = page.locator("#palette-toggle");
  await toggle.click();
  const starting = await page.locator("html").getAttribute("data-theme");

  const selected = page.locator('.swatch[aria-checked="true"]');
  await selected.focus();
  await page.keyboard.press("ArrowRight");
  expect(await page.locator("html").getAttribute("data-theme")).not.toBe(starting);

  await page.keyboard.press("Escape");
  await expect(page.locator("html")).toHaveAttribute("data-theme", starting!);
  await expect(page.locator("#palette-dropdown")).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("body text clears AA in every palette", async ({ page }) => {
  await ready(page);
  const lum = ([r, g, b]: number[]) => {
    const f = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
  };
  const rgb = (s: string) => (s.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((m, n) => n - m) as [number, number];
    return (x + 0.05) / (y + 0.05);
  };

  const ids = await page.locator(".swatch").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.theme!));
  expect(ids.length).toBe(31);
  for (const id of ids) {
    const c = await page.evaluate((theme) => {
      document.documentElement.dataset.theme = theme;
      const p = document.querySelector(".card p")!;
      // The cell is transparent now, so the substrate behind the text is the page itself.
      // Measuring against the card would read rgba(0,0,0,0) and score nothing.
      return { text: getComputedStyle(p).color, bg: getComputedStyle(document.body).backgroundColor };
    }, id);
    // 4.5:1, the threshold for text this size. It was failing in thirteen of fifteen before the
    // card copy moved off --dim, which is a metadata colour.
    expect(ratio(c.text, c.bg), `${id} card copy`).toBeGreaterThanOrEqual(4.5);
  }
});

test("nothing scrolls sideways, at any width", async ({ page }) => {
  await page.goto("/");
  for (const width of [1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const m = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, view: window.innerWidth }));
    expect(m.doc, `overflow at ${width}`).toBeLessThanOrEqual(m.view);
  }
});

test('reduced motion disables entrance and hover animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  await expect(page.locator('.hero-copy')).toHaveCSS('animation-name','none');
  await expect(page.locator('.btn').first()).toHaveCSS('transition-duration','0s');
});

test("the server under test is this app, not another app on the same port", async ({ page }) => {
  await page.goto("/");
  /*
   * playwright.config.ts reuses a server that is already listening, so a port two projects
   * share means one project's running preview quietly answers the other's tests. That has
   * happened here twice, and once it produced a completely green run against the wrong page.
   * Ports are unique now; this is what catches the next way it goes wrong.
   */
  await expect(page).toHaveTitle(/James Kim/);
});

test('reading layout persists and filtering works in list view', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(page.locator('#work')).toHaveAttribute('data-view','list');
  await page.reload();
  await expect(page.getByRole('button', { name: 'List view', exact: true })).toHaveAttribute('aria-pressed','true');
  await page.locator('#project-search').fill('Ariadne');
  await expect(page.locator('.card:visible')).toHaveCount(1);
  for (const width of [1440,768,390]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole('button', { name: 'Grid view', exact: true }).click();
  await expect(page.locator('#work')).toHaveAttribute('data-view','grid');
});

test('Atlas excerpt converts sensitivity, rejects invalid values, and collapses with keyboard', async ({ page }) => {
  await ready(page);
  const preview = page.locator('[data-preview="atlas"]');
  await preview.locator('summary').click();
  await expect(preview.locator('[data-result]')).toHaveText('0.3143 target sensitivity\n51.95 cm per full turn');
  await preview.locator('[data-field="dpi"]').fill('1600');
  await expect(preview.locator('[data-result]')).toContainText('25.98 cm per full turn');
  await preview.getByRole('button', {name:'Swap games',exact:true}).click();
  await expect(preview.locator('[data-result]')).toContainText('25.98 cm per full turn');
  await preview.getByRole('button', {name:'Reset',exact:true}).click();
  await expect(preview.locator('[data-field="dpi"]')).toHaveValue('800');
  await preview.locator('[data-field="dpi"]').fill('0');
  await expect(preview.locator('[data-result]')).toHaveAttribute('data-error','true');
  await preview.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(preview).not.toHaveAttribute('open','');
  await expect(preview.locator('summary')).toContainText('Show more');
});
test('decoder excerpt handles text, JSON, malformed input, and literal markup locally', async ({ page }) => {
  await ready(page);
  const preview = page.locator('[data-preview="decoder"]');
  await preview.locator('summary').click();
  await expect(preview.locator('[data-result]')).toHaveText('Hello, world.');
  await preview.locator('[data-field="input"]').fill('not valid!');
  await expect(preview.locator('[data-result]')).toHaveAttribute('data-error','true');
  await preview.locator('[data-field="mode"]').selectOption('json');
  await preview.getByRole('button', {name:'Load example'}).click();
  await expect(preview.locator('[data-result]')).toContainText('"local": true');
  await preview.locator('[data-field="input"]').fill('{"value":"<img src=x onerror=alert(1)>"}');
  await expect(preview.locator('[data-result]')).toContainText('<img src=x onerror=alert(1)>');
  await expect(preview.locator('[data-result] img')).toHaveCount(0);
  await preview.getByRole('button', {name:'Clear input',exact:true}).click();
  await expect(preview.locator('[data-field="input"]')).toHaveValue('');
  await expect(preview.locator('[data-result]')).toHaveText('Enter a value to see its contents.');
  for (const width of [1440,768,390]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("résumé page and PDF are reachable from the portfolio", async ({ page, request }) => {
  await ready(page);
  await expect(page.getByRole("link", { name: "View résumé", exact: true })).toHaveAttribute("href", "/resume/");
  await page.getByRole("link", { name: "View résumé", exact: true }).click();
  await expect(page).toHaveTitle("James Kim — Résumé");
  await expect(page.getByRole("heading", { name: "James Kim", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "shelfwear.rlawoals0529.workers.dev", exact: true })).toHaveAttribute("href", "https://shelfwear.rlawoals0529.workers.dev");
  await expect(page.getByRole("link", { name: "Download PDF", exact: false })).toHaveAttribute("href", "/resume.pdf");
  const pdf = await request.get("/resume.pdf");
  expect(pdf.ok()).toBeTruthy();
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  }
});

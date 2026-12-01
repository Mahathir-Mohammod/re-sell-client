// End-to-end browser pass for "The Resale Studio" upgrade.
//
// Drives the demo runner's isolated data (never Atlas) through one real browser and
// checks the homepage, comparison tray, seller price guide, buyer deal scores and the
// buyer/seller order timeline.
//
// Usage (demo runner already up, in re-sell-client):
//   STUDIO_DEMO_PASSWORD=... node scripts/check-studio.mjs
//
// Screenshots land in os.tmpdir()/resell-studio-proof. The password, cookies and
// tokens are never printed.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const API = process.env.API_URL ?? "http://localhost:5000";
const PASSWORD = process.env.STUDIO_DEMO_PASSWORD;
const PROOF_DIR = path.join(os.tmpdir(), "resell-studio-proof");

const DEMO = {
  ayesha: "ayesha@studio.test",
  marcus: "marcus@studio.test",
  buyer: "buyer@studio.test",
  admin: "admin@studio.test",
};

const CANDIDATES = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

// ---------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const text = (value) => (value ?? "").toString();

// innerText is CSS-uppercased in several Studio labels, so text assertions are
// case-insensitive by default.
const has = (haystack, needle) => text(haystack).toLowerCase().includes(needle.toLowerCase());

async function poll(fn, { timeout = 30_000, interval = 100, what = "condition" } = {}) {
  const deadline = Date.now() + timeout;
  let last;
  while (Date.now() < deadline) {
    try {
      const value = await fn();
      if (value) return value;
      last = value;
    } catch (error) {
      last = error;
    }
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for ${what}${last instanceof Error ? ` (${last.message})` : ""}`);
}

async function bodyText(page) {
  return page.evaluate(() => document.body.innerText);
}

// Wait for a specific response, ignoring CORS preflights. Callers register the wait
// before clicking so the response cannot be missed.
function waitForApi(page, { pathname, method = "GET", status = [200], timeout = 20_000 }) {
  const wanted = Array.isArray(status) ? status : [status];
  return page.waitForResponse(
    (res) => {
      if (res.request().method() !== method) return false;
      let path;
      try {
        path = new URL(res.url()).pathname;
      } catch {
        return false;
      }
      return path === pathname && wanted.includes(res.status());
    },
    { timeout }
  );
}

// Runs in the page: find a control by its text, aria-label or title, optionally click it.
function findControl(tagName, wanted, wantExact, act) {
  const nodes = Array.from(document.querySelectorAll(tagName));
  const matches = (candidate) =>
    wantExact ? candidate.trim() === wanted : candidate.toLowerCase().includes(wanted.toLowerCase());
  const found = nodes.find((node) => {
    const value = (node.innerText || node.textContent || "").trim();
    return (
      matches(value) ||
      matches(node.getAttribute("aria-label") ?? "") ||
      matches(node.getAttribute("title") ?? "")
    );
  });
  if (!found) return false;
  if (act) found.click();
  return true;
}

async function clickText(page, tag, label, { exact = false } = {}) {
  await poll(() => page.evaluate(findControl, tag, label, exact, false), { what: `${tag} "${label}"` });
  const clicked = await page.evaluate(findControl, tag, label, exact, true);
  assert.ok(clicked, `could not click ${tag} "${label}"`);
}

// Next's App Router navigates client-side, so wait on the URL instead of a load event.
async function actAndWaitForUrl(page, action, predicate, what) {
  const previous = page.url();
  await action();
  await poll(
    () => {
      const current = page.url();
      return current !== previous && predicate(new URL(current));
    },
    { what }
  );
  return new URL(page.url());
}

// Until React has hydrated an element, a click or a form submit falls through to the
// browser's native behaviour. React marks every node it owns with an internal fiber.
async function waitForReact(page, selector) {
  await poll(
    () =>
      page.evaluate((target) => {
        const element = document.querySelector(target);
        if (!element) return false;
        return Object.keys(element).some((key) => key.startsWith("__reactFiber$") || key.startsWith("__reactProps$"));
      }, selector),
    { what: `${selector} to hydrate` }
  );
}

async function gotoHydrated(page, url, selector) {
  // domcontentloaded plus a hydration poll: a dev recompile may reload the page once,
  // and the poll simply retries in the new context.
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await waitForReact(page, selector);
}

async function gotoHome(page) {
  await gotoHydrated(page, `${BASE}/`, "#hero-search");
}

async function login(page, email) {
  await gotoHydrated(page, `${BASE}/login`, "#email");
  await page.type("#email", email);
  await page.type("#password", PASSWORD);
  await actAndWaitForUrl(page, () => clickText(page, "button", "Sign in", { exact: true }), (url) => !url.pathname.startsWith("/login"), `login for ${email}`);
}

function newContext(browser, { width = 1440, height = 1000, dark = false, reducedMotion = true } = {}) {
  return browser.createBrowserContext({ width, height, dark, reducedMotion }).catch(() => browser.createBrowserContext());
}

async function newPage(browser, options = {}) {
  const context = await newContext(browser, options);
  const page = await context.newPage();
  // The dev API allows 300 requests per 15 minutes; keep an eye on the budget.
  page.on("response", (res) => {
    if (res.url().startsWith(API)) suite.apiCalls += 1;
  });
  await page.setCacheEnabled(false);
  await page.setDefaultNavigationTimeout(90_000);
  await page.setViewport({ width: options.width ?? 1440, height: options.height ?? 1000, deviceScaleFactor: 1 });
  // The host OS theme would otherwise leak into "light" screenshots via next-themes'
  // system default, so every page pins its colour scheme explicitly.
  const features = [{ name: "prefers-color-scheme", value: options.colorScheme ?? "light" }];
  if (options.reducedMotion !== false) features.push({ name: "prefers-reduced-motion", value: "reduce" });
  await page.emulateMediaFeatures(features);
  return { context, page };
}

async function closeContext(context) {
  try {
    await context.close();
  } catch {
    // already gone
  }
}

async function shoot(page, name) {
  fs.mkdirSync(PROOF_DIR, { recursive: true });
  const file = path.join(PROOF_DIR, name);
  await page.screenshot({ path: file, captureBeyondViewport: false });
  return file;
}

// ---------------------------------------------------------------------------
// pre-flight: browser, password, and proof that this is the demo runner's data
// ---------------------------------------------------------------------------

const suite = { passed: 0, apiCalls: 0 };
function step(label) {
  console.log(`\n${label}`);
}
function ok(label, detail = "") {
  suite.passed += 1;
  console.log(`  ok  ${label}${detail ? ` (${detail})` : ""}`);
}

if (!PASSWORD) {
  console.error("STUDIO_DEMO_PASSWORD must be set (export it in this shell; it is never printed).");
  process.exit(1);
}

const executablePath = CANDIDATES.find((candidate) => fs.existsSync(candidate));
if (!executablePath) {
  console.error("No Chromium-based browser found. Tried:\n  " + CANDIDATES.join("\n  "));
  process.exit(1);
}

async function assertDemoRunner() {
  const health = await fetch(`${API}/api/health`).catch(() => null);
  if (health?.status === 429) {
    throw new Error("The API rate limiter is exhausted (300 requests / 15 min). Restart the demo runner and retry.");
  }
  assert.ok(health?.ok, `API health check failed at ${API}/api/health — is the demo runner up?`);

  const featured = await fetch(`${API}/api/products/featured?limit=8`).then((res) => res.json());
  const items = featured?.data ?? [];
  const kit = items.find((item) => item.slug === "studio-mirrorless-camera-kit");
  assert.ok(kit, "featured listings must contain studio-mirrorless-camera-kit");
  assert.equal(Number(kit.price), 245, "the demo camera kit must be $245");

  // Warm the dev compiler for the routes the suite visits first.
  for (const route of ["/", "/products", "/login"]) {
    const res = await fetch(`${BASE}${route}`);
    assert.ok(res.ok, `client route ${route} must answer 200`);
  }
}

// ---------------------------------------------------------------------------
// sections
// ---------------------------------------------------------------------------

async function homeSection(browser) {
  step("1. homepage: layout, fonts, theme, search and links");

  const { context, page } = await newPage(browser, { width: 1440, height: 1000 });
  try {
    await gotoHome(page);
    await page.waitForSelector("h1");
    await page.evaluate(() => document.fonts.ready);
    await poll(
      () => page.evaluate(() => document.fonts.check('16px "Studio Sans"') && document.fonts.check('700 16px "Studio Display"')),
      { what: "both Studio fonts" }
    );
    const lightCanvas = await page.evaluate(() => ({
      dark: document.documentElement.classList.contains("dark"),
      hero: getComputedStyle(document.querySelector("section.studio-surface")).backgroundColor,
    }));
    assert.equal(lightCanvas.dark, false, "the light screenshot must really be light");
    assert.equal(lightCanvas.hero, "rgb(246, 245, 239)", `the Studio canvas is bone #f6f5ef (got ${lightCanvas.hero})`);
    ok("light mode uses the approved bone canvas", lightCanvas.hero);
    await shoot(page, "home-1440-light.png");

    const wide = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const lines = h1 ? Array.from(h1.querySelectorAll("span")).map((span) => span.innerText.trim()).filter(Boolean) : [];
      const img = document.querySelector("figure img");
      return {
        lines,
        h1: h1?.innerText ?? "",
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        image: img ? { complete: img.complete, width: img.naturalWidth, src: img.getAttribute("src") } : null,
        fonts: {
          sans: document.fonts.check('16px "Studio Sans"'),
          display: document.fonts.check('700 16px "Studio Display"'),
        },
      };
    });

    assert.deepEqual(wide.lines, ["Good things.", "Second life."], "H1 must be the two designed lines");
    ok("H1 renders the two approved lines");
    assert.ok(wide.fonts.sans && wide.fonts.display, "both Studio fonts must load");
    ok("both self-hosted fonts loaded");
    assert.ok(wide.overflow <= 0, `document width must not exceed the viewport (overflow ${wide.overflow}px)`);
    ok("no horizontal overflow at 1440");
    assert.ok(wide.image?.complete && wide.image.width > 0, "hero photo must load");
    ok("hero photo is not broken", wide.image.src?.slice(0, 40));

    // hero price + guide band
    const homeBody = await bodyText(page);
    assert.ok(has(homeBody, "$245"), "hero must show the demo camera kit at $245");
    assert.ok(/\$260\s*[–-]\s*\$320/.test(homeBody), "price-guide band must show $260–$320");
    assert.ok(has(homeBody, "5 comparable listings"), "band must show five comparable listings");
    ok("hero $245 with the $260-$320 band over five peers");

    // fresh finds = the four newest fixture listings
    const finds = await page.evaluate(() => {
      const section = document.querySelector('[aria-labelledby="finds-title"]');
      return section ? Array.from(section.querySelectorAll("article")).map((card) => card.innerText) : [];
    });
    assert.ok(finds.length >= 4, `fresh finds must render four cards (got ${finds.length})`);
    for (const title of ["Wireless headphones", "Birch counter stool", "Suede low-top sneakers", "Steel city bike"]) {
      assert.ok(finds.some((card) => has(card, title)), `fresh finds must contain "${title}"`);
    }
    ok("fresh finds lists the four newest fixture titles");

    // real category / shop-all links
    const rail = await page.evaluate(() =>
      Array.from(document.querySelectorAll('nav[aria-label="Filter listings by category"] a')).map((a) => ({
        href: a.getAttribute("href"),
        label: a.innerText.trim(),
      }))
    );
    for (const href of ["/products?category=electronics", "/products?category=furniture", "/products?category=fashion", "/products?category=vehicles", "/products"]) {
      assert.ok(rail.some((link) => link.href === href), `category rail must link to ${href}`);
    }
    ok("category rail uses real slugs and Shop all");

    // theme toggle persists across a reload
    await clickText(page, "button[role='radio']", "Dark", { exact: true });
    await poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")), { what: "dark theme" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")), { what: "dark theme after reload" });
    const themeState = await page.evaluate(() => ({
      dark: document.documentElement.classList.contains("dark"),
      stored: window.localStorage.getItem("theme"),
      bg: getComputedStyle(document.querySelector("header")).backgroundColor,
    }));
    assert.equal(themeState.dark, true, "theme must persist");
    assert.equal(themeState.stored, "dark", "next-themes must store the choice");
    assert.equal(themeState.bg, "rgb(23, 25, 20)", `dark Studio header background (got ${themeState.bg})`);
    ok("theme persists and the Studio header goes dark", themeState.bg);
    await clickText(page, "button[role='radio']", "Light", { exact: true });
    await poll(() => page.evaluate(() => !document.documentElement.classList.contains("dark")), { what: "light theme" });

    // search round-trip: camera & kit must encode the ampersand
    await page.type("#hero-search", "camera & kit");
    const searched = await actAndWaitForUrl(
      page,
      () => page.evaluate(() => document.querySelector("#hero-search").form.requestSubmit()),
      (url) => url.pathname === "/products",
      "the search results route"
    );
    assert.equal(searched.pathname, "/products");
    assert.equal(searched.searchParams.get("search"), "camera & kit", "the ampersand must survive encoding");
    ok("search 'camera & kit' round-trips through the URL");

    // empty submit lands on /products without a search param
    await gotoHome(page);
    const empty = await actAndWaitForUrl(
      page,
      () => page.evaluate(() => document.querySelector("#hero-search").form.requestSubmit()),
      (url) => url.pathname === "/products",
      "the empty search route"
    );
    assert.equal(empty.searchParams.get("search"), null, "empty submit adds no search param");
    ok("empty search submit goes to /products");

    // camera quick link
    await gotoHome(page);
    const quick = await actAndWaitForUrl(
      page,
      () => clickText(page, "a", "Cameras", { exact: true }),
      (url) => url.pathname === "/products" && url.searchParams.get("search") === "camera",
      "the camera quick link"
    );
    assert.equal(quick.searchParams.get("search"), "camera");
    ok("camera quick link searches 'camera'");

    // real category link
    await gotoHome(page);
    const category = await actAndWaitForUrl(
      page,
      () => page.evaluate(() => document.querySelector('nav[aria-label="Filter listings by category"] a[href="/products?category=furniture"]').click()),
      (url) => url.pathname === "/products" && url.searchParams.get("category") === "furniture",
      "the category rail link"
    );
    assert.equal(category.searchParams.get("category"), "furniture");
    ok("category rail link opens that category");

    // the price-guide anchor reaches the band
    await gotoHome(page);
    await page.evaluate(() => document.querySelector('a[href="/#price-guide"]').click());
    await poll(
      () => page.evaluate(() => {
        const band = document.getElementById("price-guide");
        if (!band) return false;
        const box = band.getBoundingClientRect();
        return box.top >= 0 && box.top < window.innerHeight;
      }),
      { what: "#price-guide to scroll into view" }
    );
    ok("#price-guide anchor reaches the band");

    // mobile layout
    await page.setViewport({ width: 375, height: 850 });
    await gotoHome(page);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("dark")), false, "375px light capture");
    await shoot(page, "home-375-light.png");
    const narrow = await page.evaluate(() => {
      const figure = document.querySelector("figure").getBoundingClientRect();
      const h1 = document.querySelector("h1").getBoundingClientRect();
      const cards = Array.from(document.querySelectorAll('[aria-labelledby="finds-title"] article'));
      const widths = cards.map((card) => Math.round(card.getBoundingClientRect().width));
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        stacked: figure.top >= h1.bottom,
        columns: new Set(widths).size,
        widths,
      };
    });
    assert.ok(narrow.overflow <= 0, `375px home must not overflow (got ${narrow.overflow}px)`);
    assert.ok(narrow.stacked, "the photo must stack below the headline on mobile");
    assert.equal(narrow.columns, 1, "fresh finds uses two equal columns at 375px");
    assert.ok(narrow.widths.every((width) => width > 150 && width < 180), "mobile cards share the gutter two-up");
    ok("375px stacks the hero and keeps two listing columns", narrow.widths.join("px, ") + "px");

    // 661px lockup + drawer paths
    await page.setViewport({ width: 700, height: 900 });
    await gotoHome(page);
    const headerHeight = await page.evaluate(() => Math.round(document.querySelector("header > div:nth-child(2) > div").getBoundingClientRect().height));
    assert.equal(headerHeight, 74, `the Studio header row is 74px above 660px (got ${headerHeight})`);
    await page.setViewport({ width: 375, height: 850 });
    await gotoHome(page);
    const mobileHeight = await page.evaluate(() => Math.round(document.querySelector("header > div:nth-child(2) > div").getBoundingClientRect().height));
    assert.equal(mobileHeight, 62, `the Studio header row is 62px at 375px (got ${mobileHeight})`);
    await clickText(page, "button", "Open menu");
    await poll(() => page.evaluate(() => Boolean(document.getElementById("mobile-menu"))), { what: "the mobile drawer" });
    const drawer = await page.evaluate(() => {
      const menu = document.getElementById("mobile-menu");
      return {
        text: menu.innerText,
        hrefs: Array.from(menu.querySelectorAll("a")).map((a) => a.getAttribute("href")),
      };
    });
    for (const href of ["/products", "/categories", "/#price-guide", "/about", "/contact", "/login?redirect=/dashboard/wishlist"]) {
      assert.ok(drawer.hrefs.includes(href), `drawer must expose ${href}`);
    }
    assert.ok(has(drawer.text, "Sign in"), "a signed-out drawer offers sign-in");
    ok("mobile drawer exposes the approved routes, 62px row");

    // dark mobile screenshot
    await gotoHome(page);
    await page.evaluate(() => {
      window.localStorage.setItem("theme", "dark");
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")), { what: "dark mobile" });
    await shoot(page, "home-375-dark.png");
    const darkOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(darkOverflow <= 0, "dark mobile must not overflow");
    ok("dark mobile screenshot captured", "home-375-dark.png");
  } finally {
    await closeContext(context);
  }
}

async function comparisonSection(browser) {
  step("2. comparison: tray, dialog, limit, filters and reload");

  const { context, page } = await newPage(browser, { width: 1440, height: 1000 });
  try {
    await page.goto(`${BASE}/products`, { waitUntil: "networkidle2" });
    await page.evaluate(() => window.localStorage.removeItem("resell-compare-ids"));
    await page.reload({ waitUntil: "networkidle2" });

    const cameras = [
      "studio-mirrorless-camera-kit",
      "studio-mirrorless-camera-260",
      "studio-mirrorless-camera-280",
      "studio-mirrorless-camera-320",
    ];

    // Click a card's own Compare control (not the product link).
    const selectCard = async (slug) => {
      await poll(
        () =>
          page.evaluate((target) => {
            const link = document.querySelector(`a[href="/products/${target}"]`);
            const button = link?.closest("article")?.querySelector("button[aria-label*='comparison']");
            return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__reactFiber$"));
          }, slug),
        { what: `card ${slug}` }
      );
      const clicked = await page.evaluate((target) => {
        const link = document.querySelector(`a[href="/products/${target}"]`);
        const card = link?.closest("article");
        const button = card?.querySelector("button[aria-label*='comparison']");
        if (!button) return false;
        button.click();
        return true;
      }, slug);
      assert.ok(clicked, `could not select ${slug}`);
    };

    // The trigger refetches before opening, so it must be settled and enabled first.
    const openComparison = async () => {
      await poll(
        () =>
          page.evaluate(() => {
            const tray = document.querySelector('[aria-label="Comparison tray"]');
            const button = tray && Array.from(tray.querySelectorAll("button")).find((b) => b.innerText.trim() === "Compare");
            return Boolean(button) && !button.disabled;
          }),
        { what: "Compare to be enabled" }
      );
      const response = waitForApi(page, { pathname: "/api/products/compare", status: [200, 304] });
      await page.evaluate(() => {
        const tray = document.querySelector('[aria-label="Comparison tray"]');
        Array.from(tray.querySelectorAll("button")).find((b) => b.innerText.trim() === "Compare").click();
      });
      await response;
      await poll(() => page.evaluate(() => document.querySelector("dialog")?.open === true), { what: "the comparison dialog" });
    };

    // one selection: Compare disabled
    await selectCard(cameras[0]);
    await poll(() => page.evaluate(() => Boolean(document.querySelector('[aria-label="Comparison tray"]'))), { what: "the tray" });
    await poll(
      () => page.evaluate(() => {
        const tray = document.querySelector('[aria-label="Comparison tray"]');
        const button = Array.from(tray.querySelectorAll("button")).find((b) => b.innerText.trim() === "Compare");
        return button && button.disabled;
      }),
      { what: "Compare to be disabled with one selection" }
    );
    ok("one selection disables Compare");

    // two selections: real rows from the API
    await selectCard(cameras[1]);
    await poll(
      () => page.evaluate(() => {
        const tray = document.querySelector('[aria-label="Comparison tray"]');
        return tray && tray.innerText.includes("2/3");
      }),
      { what: "two selections" }
    );
    await poll(
      () => page.evaluate(() => {
        const tray = document.querySelector('[aria-label="Comparison tray"]');
        const button = Array.from(tray.querySelectorAll("button")).find((b) => b.innerText.trim() === "Compare");
        return button && !button.disabled;
      }),
      { what: "Compare to enable with two selections" }
    );

    await openComparison();

    const dialog = await page.evaluate(() => {
      const el = document.querySelector("dialog[open]");
      return {
        text: el.innerText,
        rows: el.querySelectorAll("tbody tr").length,
        links: Array.from(el.querySelectorAll("tbody a")).map((a) => a.getAttribute("href")),
      };
    });
    assert.ok(dialog.text.includes("$245"), "the kit's $245 must be in the table");
    assert.ok(dialog.text.includes("$260"), "the second camera's $260 must be in the table");
    assert.ok(has(dialog.text, "Lowest price"), "the cheapest column is labelled");
    assert.equal((dialog.text.match(/Lowest price/g) ?? []).length, 1, "only the cheapest is highlighted");
    assert.ok(has(dialog.text, "Ayesha Rahman") && has(dialog.text, "4.5"), "Ayesha's 4.5 seller rating must show");
    assert.ok(has(dialog.text, "Marcus Lee") && has(dialog.text, "4.0"), "Marcus's 4.0 seller rating must show");
    ok("two selections load real rows with lowest price and seller ratings");

    // Escape closes and returns focus to the trigger
    await page.keyboard.press("Escape");
    await poll(() => page.evaluate(() => document.querySelector("dialog")?.open !== true), { what: "Escape to close" });
    // The dialog's close event runs after the element closes, so poll for the focus move.
    const focused = await poll(
      () =>
        page.evaluate(() => {
          const active = document.activeElement;
          const label = (active?.innerText ?? "").trim();
          return label === "Compare" ? label : null;
        }),
      { what: "focus to return to the Compare trigger", timeout: 5_000 }
    ).catch(() => null);
    assert.equal(focused, "Compare", "focus returns to the Compare trigger");
    ok("Escape closes the dialog and restores trigger focus");

    // three selections: usable at 375
    await page.setViewport({ width: 375, height: 850 });
    await page.goto(`${BASE}/products`, { waitUntil: "networkidle2" });
    await selectCard(cameras[2]);
    await poll(
      () => page.evaluate(() => document.querySelector('[aria-label="Comparison tray"]').innerText.includes("3/3")),
      { what: "three selections" }
    );
    await openComparison();
    const narrowDialog = await page.evaluate(() => {
      const el = document.querySelector("dialog[open]");
      const scroller = el.querySelector("table").parentElement;
      return {
        columns: el.querySelectorAll("tbody tr:first-child td").length,
        bodyOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        scrolls: scroller.scrollWidth > scroller.clientWidth,
      };
    });
    assert.equal(narrowDialog.columns, 3, "three listing columns at 375px");
    assert.equal(narrowDialog.bodyOverflow, 0, "the dialog must not widen the page");
    assert.ok(narrowDialog.scrolls, "the table scrolls inside its own container");
    ok("three columns stay usable at 375px");
    await page.keyboard.press("Escape");
    await poll(() => page.evaluate(() => document.querySelector("dialog")?.open !== true), { what: "Escape at 375px" });

    // fourth selection is refused with a toast
    await page.setViewport({ width: 1440, height: 1000 });
    await page.goto(`${BASE}/products`, { waitUntil: "networkidle2" });
    await selectCard(cameras[3]);
    await poll(() => page.evaluate(() => document.body.innerText.includes("Compare up to 3 listings")), { what: "the limit toast" });
    const stillThree = await page.evaluate(() => {
      const tray = document.querySelector('[aria-label="Comparison tray"]').innerText;
      const stored = JSON.parse(window.localStorage.getItem("resell-compare-ids") ?? "[]");
      return { tray, stored: stored.length };
    });
    assert.ok(stillThree.tray.includes("3/3"), "the tray stays at 3/3");
    assert.equal(stillThree.stored, 3, "storage still holds exactly three ids");
    ok("a fourth selection shows the limit toast and changes nothing");

    // price bounds + filter change + reload keep the selection
    await page.goto(`${BASE}/products?category=electronics`, { waitUntil: "networkidle2" });
    await page.evaluate(() => {
      const min = document.querySelector('input[name="minPrice"]');
      const max = document.querySelector('input[name="maxPrice"]');
      min.value = "240";
      max.value = "390";
      min.closest("form").requestSubmit();
    });
    await poll(() => page.url().includes("minPrice=240") && page.url().includes("maxPrice=390"), { what: "both price bounds in the URL" });
    const bounded = new URL(page.url());
    assert.equal(bounded.searchParams.get("minPrice"), "240");
    assert.equal(bounded.searchParams.get("maxPrice"), "390");
    assert.equal(bounded.searchParams.get("page"), null, "the price range clears the page param");
    await poll(
      () => page.evaluate(() => document.querySelector('[aria-label="Comparison tray"]')?.innerText.includes("3/3")),
      { what: "the tray after filtering" }
    );
    await page.reload({ waitUntil: "networkidle2" });
    await poll(
      () => page.evaluate(() => document.querySelector('[aria-label="Comparison tray"]')?.innerText.includes("3/3")),
      { what: "the tray after reload" }
    );
    ok("selection survives a filter change and a reload");

    // failure + retry
    await page.setViewport({ width: 1440, height: 1000 });
    const failOnce = { active: true };
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const url = request.url();
      if (failOnce.active && url.includes("/api/products/compare")) {
        failOnce.active = false;
        request.respond({
          status: 503,
          contentType: "application/json",
          headers: { "access-control-allow-origin": BASE },
          body: JSON.stringify({ success: false, message: "unavailable" }),
        });
        return;
      }
      request.continue();
    });
    await page.evaluate(() => {
      window.dispatchEvent(new Event("resell-compare-refresh"));
    });
    await page.reload({ waitUntil: "networkidle2" });
    await poll(
      () => page.evaluate(() => document.querySelector('[aria-label="Comparison tray"]')?.innerText.includes("Could not load comparisons")),
      { what: "the compare error state" }
    );
    await clickText(page, "button", "Retry", { exact: true });
    await poll(
      () => page.evaluate(() => {
        const tray = document.querySelector('[aria-label="Comparison tray"]');
        return tray && tray.innerText.includes("3/3") && !tray.innerText.includes("Could not load comparisons");
      }),
      { what: "Retry to recover" }
    );
    ok("an API failure shows a named state and Retry recovers");

    // removing everything hides the tray
    for (let i = 0; i < 3; i += 1) {
      const removed = await page.evaluate(() => {
        const tray = document.querySelector('[aria-label="Comparison tray"]');
        const button = tray?.querySelector("button[data-compare-remove]");
        if (!button) return false;
        button.click();
        return true;
      });
      if (!removed) break;
      await sleep(150);
    }
    await poll(() => page.evaluate(() => !document.querySelector('[aria-label="Comparison tray"]')), { what: "the tray to disappear" });
    ok("the tray vanishes once every selection is removed");
  } finally {
    await closeContext(context);
  }
}

async function sellerSection(browser) {
  step("3. seller: price guide, edit exclusion and failure states");

  const { context, page } = await newPage(browser, { width: 1440, height: 1000 });
  try {
    await login(page, DEMO.ayesha);
    await gotoHydrated(page, `${BASE}/dashboard/seller/add-product`, "#title");

    const guideButton = async () =>
      page.evaluate(() => {
        const button = Array.from(document.querySelectorAll("button")).find((b) => b.innerText.includes("Check similar prices"));
        return button ? button.disabled : null;
      });

    await poll(async () => (await guideButton()) === true, { what: "the guide button to start disabled" });
    ok("the guide button is disabled with empty fields");

    await page.type("#title", "Mirrorless camera kit");
    await page.select("#category", "electronics");
    await page.select("#condition", "Like New");
    await poll(async () => (await guideButton()) === false, { what: "the guide button to enable" });
    ok("a title plus category and condition enables the guide");

    const guideRequest = waitForApi(page, { pathname: "/api/products/price-guide" });
    await clickText(page, "button", "Check similar prices");
    const response = await guideRequest;
    const payload = await response.json();
    assert.equal(payload.data.sampleCount, 6, "an unsaved title matches all six camera listings");
    assert.equal(payload.data.suggestedCents, 27000, "median asking price is $270");
    await poll(() => page.evaluate(() => document.body.innerText.includes("$245–$320")), { what: "the seller band" });
    const sellerPanel = await bodyText(page);
    assert.ok(has(sellerPanel, "Suggested asking price") && has(sellerPanel, "$270"), "the seller sees the $270 median");
    ok("guide shows $245-$320 with a $270 median over six listings");

    // editing the title hides the stale band without a new request
    const requests = [];
    page.on("response", (res) => {
      if (res.url().includes("/api/products/price-guide")) requests.push(res.status());
    });
    await page.click("#title", { clickCount: 3 });
    await page.type("#title", "Mirrorless camera");
    await poll(
      () => page.evaluate(() => !document.body.innerText.includes("$245–$320")),
      { what: "the old band to disappear after editing the title" }
    );
    assert.equal(requests.length, 0, "editing the title must not refetch");
    ok("editing the title hides the stale band without a request");

    // an unmatched two-term title is insufficient
    await page.click("#title", { clickCount: 3 });
    await page.type("#title", "Vintage desk lamp");
    await clickText(page, "button", "Check similar prices");
    await poll(() => page.evaluate(() => document.body.innerText.includes("Not enough comparable listings")), {
      what: "the insufficient panel",
    });
    ok("an unmatched title reports insufficient comparables");

    // guide-only 503: visible error, submit intact.
    // A brand-new tuple is used so React Query cannot serve a fresh cached result.
    await page.click("#title", { clickCount: 3 });
    await page.type("#title", "Mirrorless camera kit deluxe");
    await page.setRequestInterception(true);
    const failGuide = { active: true };
    page.on("request", (request) => {
      if (failGuide.active && request.url().includes("/api/products/price-guide")) {
        failGuide.active = false;
        request.respond({
          status: 503,
          contentType: "application/json",
          headers: { "access-control-allow-origin": BASE },
          body: JSON.stringify({ success: false, message: "unavailable" }),
        });
        return;
      }
      request.continue();
    });
    await clickText(page, "button", "Check similar prices");
    await poll(() => page.evaluate(() => document.body.innerText.includes("Price guide unavailable right now")), {
      what: "the guide failure message",
    });
    const submitIntact = await page.evaluate(() => {
      const button = Array.from(document.querySelectorAll("button")).find((b) => b.innerText.trim() === "Submit listing");
      return Boolean(button) && !button.disabled;
    });
    assert.ok(submitIntact, "the listing form stays usable after a guide failure");
    ok("a guide 503 shows an error and leaves Submit listing usable");

    // edit flow excludes the seller's own listing
    await page.goto(`${BASE}/dashboard/seller/my-products`, { waitUntil: "networkidle2" });
    // Wait for the listing rows, not just the page heading.
    await poll(
      () =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll("li")).some((li) => {
            if (!li.innerText.includes("Mirrorless camera kit")) return false;
            const edit = Array.from(li.querySelectorAll("button")).find((b) => b.innerText.includes("Edit"));
            return Boolean(edit) && Object.keys(edit).some((key) => key.startsWith("__reactFiber$"));
          })
        ),
      { what: "the seller's camera kit row" }
    );
    ok("the seller's own listing is editable from My products");
    await page.evaluate(() => {
      const row = Array.from(document.querySelectorAll("li")).find((li) => li.innerText.includes("Mirrorless camera kit"));
      Array.from(row.querySelectorAll("button")).find((b) => b.innerText.includes("Edit")).click();
    });
    await waitForReact(page, "#title");
    const excludeRequest = waitForApi(page, { pathname: "/api/products/price-guide" });
    await clickText(page, "button", "Check similar prices");
    const excludeResponse = await excludeRequest;
    const excludeUrl = new URL(excludeResponse.url());
    const excluded = excludeUrl.searchParams.get("excludeId");
    assert.ok(excluded && /^[a-f0-9]{24}$/.test(excluded), "the edit request carries the seller's own listing id");
    assert.equal(excludeUrl.searchParams.get("title"), "Mirrorless camera kit");
    const excludePayload = await excludeResponse.json();
    assert.equal(excludePayload.data.sampleCount, 5, "excluding the seller's own listing leaves five peers");
    ok("the edit flow excludes the seller's own listing", `excludeId ${excluded.slice(-6)}`);
  } finally {
    await closeContext(context);
  }
}

async function buyerSection(browser) {
  step("4. buyer detail: deal scores, cart, seller link, wishlist and reviews");

  const { context, page } = await newPage(browser, { width: 1440, height: 1000 });
  try {
    const open = async (slug, { width = 1440, height = 1000 } = {}) => {
      await page.setViewport({ width, height });
      await page.goto(`${BASE}/products/${slug}`, { waitUntil: "networkidle2" });
      await page.waitForSelector("h1");
      await waitForReact(page, "button");
    };

    await open("studio-mirrorless-camera-kit");
    await poll(() => page.evaluate(() => document.body.innerText.includes("Great deal")), { what: "the kit's Great deal label" });
    const kit = await bodyText(page);
    assert.ok(has(kit, "$245") && has(kit, "$260–$320"), "the kit shows $245 inside a $260-$320 band");
    ok("camera kit reads Great deal against $260-$320");

    await open("studio-mirrorless-camera-260");
    await poll(() => page.evaluate(() => document.body.innerText.includes("Fair price")), { what: "Fair price for -260" });
    const fair = await bodyText(page);
    assert.ok(has(fair, "$245–$320"), "the -260 listing sees the $245-$320 band");
    ok("-260 reads Fair price inside $245-$320");

    await open("studio-mirrorless-camera-390");
    await poll(() => page.evaluate(() => document.body.innerText.includes("Above typical")), { what: "Above typical for -390" });
    const above = await bodyText(page);
    assert.ok(has(above, "$245–$280"), "the -390 listing sees the $245-$280 band");
    ok("-390 reads Above typical above $245-$280");

    await open("studio-wireless-headphones");
    await poll(() => page.evaluate(() => document.body.innerText.includes("Not enough comparable listings")), {
      what: "the headphones' insufficient panel",
    });
    const headphones = await bodyText(page);
    for (const label of ["Great deal", "Fair price", "Above typical"]) {
      assert.ok(!has(headphones, label), `headphones must show no deal score (saw "${label}")`);
    }
    assert.ok(has(headphones, "Sample review:"), "the demo review is visible on the headphones page");
    ok("headphones show insufficient comparables and no score, with a visible review");

    // cart + seller link + wishlist sign-in
    const detail = await page.evaluate(() => ({
      sellerHref: Array.from(document.querySelectorAll("a")).find((a) => a.getAttribute("href")?.startsWith("/sellers/"))?.getAttribute("href"),
      addToCart: Array.from(document.querySelectorAll("button")).some((b) => b.innerText.includes("Add to cart")),
      save: Array.from(document.querySelectorAll("button")).some((b) => b.innerText.trim() === "Save"),
    }));
    assert.ok(detail.sellerHref && /^\/sellers\/[a-f0-9]{24}$/.test(detail.sellerHref), "a real seller profile link must be present");
    assert.ok(detail.addToCart && detail.save, "Add to cart and Save must be present");
    await clickText(page, "button", "Add to cart");
    await poll(() => page.evaluate(() => document.body.innerText.includes("Sign in to add items")), { what: "the cart sign-in prompt" });
    ok("anonymous Add to cart prompts sign-in");

    await clickText(page, "button", "Save", { exact: true });
    await poll(() => page.evaluate(() => document.body.innerText.includes("Sign in to save items")), { what: "the wishlist sign-in prompt" });
    await poll(() => page.evaluate(() => location.pathname === "/login"), { what: "the wishlist sign-in redirect" });
    ok("anonymous Save routes to sign-in");

    // the seller link opens a real profile
    await open("studio-wireless-headphones");
    const sellerPath = await page.evaluate(
      () => Array.from(document.querySelectorAll("a")).find((a) => a.getAttribute("href")?.startsWith("/sellers/"))?.getAttribute("href")
    );
    await page.goto(`${BASE}${sellerPath}`, { waitUntil: "networkidle2" });
    const profile = await page.evaluate(() => ({ heading: document.querySelector("h1")?.innerText ?? "", body: document.body.innerText }));
    assert.ok(has(profile.body, "Ayesha Rahman"), "the seller profile names Ayesha");
    assert.ok(has(profile.body, "4.5"), "Ayesha's seller rating comes from reviews");
    ok("the seller link opens Ayesha's real profile", profile.heading.slice(0, 24));
  } finally {
    await closeContext(context);
  }
}

async function openBuyerOrder(page, title) {
  await poll(
    () =>
      page.evaluate((wanted) =>
        Array.from(document.querySelectorAll("a")).some(
          (a) => a.getAttribute("href")?.startsWith("/dashboard/orders/") && a.innerText.includes(wanted)
        ), title),
    { what: `the ${title} order link` }
  );
  return actAndWaitForUrl(
    page,
    () =>
      page.evaluate((wanted) => {
        const link = Array.from(document.querySelectorAll("a")).find(
          (a) => a.getAttribute("href")?.startsWith("/dashboard/orders/") && a.innerText.includes(wanted)
        );
        link.click();
      }, title),
    (url) => url.pathname.startsWith("/dashboard/orders/") && url.pathname.split("/").pop().length === 24,
    `the ${title} order page`
  );
}

async function timelineSection(browser) {
  step("5. order timeline: seller Accept then the buyer sees the same order");

  const seller = await newPage(browser, { width: 1440, height: 1000 });
  const buyer = await newPage(browser, { width: 1440, height: 1000 });
  try {
    await login(seller.page, DEMO.marcus);
    await seller.page.goto(`${BASE}/dashboard/seller/manage-orders`, { waitUntil: "networkidle2" });
    await poll(
      () =>
        seller.page.evaluate(() => {
          const row = Array.from(document.querySelectorAll("tr")).find((el) => el.innerText.includes("Suede low-top sneakers"));
          const button = row && Array.from(row.querySelectorAll("button")).find((b) => b.innerText.includes("View timeline"));
          return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__reactFiber$"));
        }),
      { what: "Marcus's orders to hydrate" }
    );

    const pendingRow = await seller.page.evaluate(() => {
      const row = Array.from(document.querySelectorAll("tr, li")).find(
        (el) => el.innerText.includes("Suede low-top sneakers") && el.innerText.includes("pending")
      );
      return row ? row.innerText : null;
    });
    assert.ok(pendingRow, "the pending sneakers order must be in Marcus's list");

    // open the timeline for that order
    await seller.page.evaluate(() => {
      const row = Array.from(document.querySelectorAll("tr")).find(
        (el) => el.innerText.includes("Suede low-top sneakers") && el.innerText.includes("pending")
      );
      Array.from(row.querySelectorAll("button")).find((b) => b.innerText.includes("View timeline")).click();
    });
    await poll(() => seller.page.evaluate(() => Boolean(document.getElementById("seller-order-timeline")?.innerText.includes("Order placed"))), {
      what: "the seller timeline",
    });
    const beforeAccept = await seller.page.evaluate(() => document.getElementById("seller-order-timeline").innerText);
    assert.ok(has(beforeAccept, "Simulated demo order"), "simulated orders are labelled in the timeline");
    ok("Marcus opens the pending order's timeline");

    // Accept: expect a real PATCH 200 and a follow-up GET 200
    const patchWait = seller.page.waitForResponse(
      (res) => res.request().method() === "PATCH" && /\/api\/seller\/orders\/[a-f0-9]{24}\/status/.test(new URL(res.url()).pathname) && res.status() === 200,
      { timeout: 20_000 }
    );
    const followUp = seller.page.waitForResponse(
      (res) => res.request().method() === "GET" && /\/api\/seller\/orders\/[a-f0-9]{24}$/.test(new URL(res.url()).pathname) && res.status() === 200,
      { timeout: 20_000 }
    );
    await clickText(seller.page, "button", "Accept", { exact: true });
    await patchWait;
    await followUp;
    ok("Accept issues a real PATCH 200 and a refetched GET 200");

    await poll(
      () =>
        seller.page.evaluate(() => {
          const current = document.querySelector('#seller-order-timeline [aria-current="step"]');
          return current && current.innerText.toLowerCase().includes("accepted");
        }),
      { what: "the timeline to show Accepted as current" }
    );
    const accepted = await seller.page.evaluate(() => {
      const section = document.getElementById("seller-order-timeline");
      const current = section.querySelector('[aria-current="step"]');
      return {
        current: current.innerText,
        stamp: current.querySelector("time")?.getAttribute("datetime") ?? null,
        text: section.innerText,
      };
    });
    assert.ok(accepted.stamp, "the Accepted step carries a timestamp");
    assert.ok(has(accepted.text, "UTC"), "the timeline labels times as UTC");
    ok("the timeline shows Accepted as the current step with a timestamp", accepted.stamp);

    // the buyer sees the same accepted order
    await login(buyer.page, DEMO.buyer);
    await buyer.page.goto(`${BASE}/dashboard/orders`, { waitUntil: "networkidle2" });
    await poll(() => buyer.page.evaluate(() => document.body.innerText.includes("Suede low-top sneakers")), { what: "the buyer's orders" });
    await openBuyerOrder(buyer.page, "Suede");
    await buyer.page.waitForSelector('[aria-labelledby^="order-timeline-"]');
    const buyerTimeline = await buyer.page.evaluate(() => {
      const section = document.querySelector('section[aria-labelledby^="order-timeline-"]');
      const current = section.querySelector('[aria-current="step"]');
      return { current: current?.innerText ?? "", stamp: current?.querySelector("time")?.getAttribute("datetime") ?? null, text: section.innerText };
    });
    assert.ok(has(buyerTimeline.current, "Accepted"), "the buyer sees Accepted as current");
    assert.ok(buyerTimeline.stamp, "the buyer sees the accepted timestamp");
    assert.equal(buyerTimeline.stamp, accepted.stamp, "both views read the same recorded time");
    ok("the buyer context sees the same Accepted step and time");

    // delivered headphones show paid + delivered timestamps
    await buyer.page.goto(`${BASE}/dashboard/orders`, { waitUntil: "networkidle2" });
    await openBuyerOrder(buyer.page, "Wireless headphones");
    await buyer.page.waitForSelector('[aria-labelledby^="order-timeline-"]');
    await poll(
      () =>
        buyer.page.evaluate(() => {
          const section = document.querySelector('section[aria-labelledby^="order-timeline-"]');
          return section && section.innerText.includes("Delivered");
        }),
      { what: "the delivered timeline" }
    );
    const delivered = await buyer.page.evaluate(() => {
      const section = document.querySelector('section[aria-labelledby^="order-timeline-"]');
      const steps = Array.from(section.querySelectorAll("li")).map((li) => ({
        label: li.innerText,
        stamp: li.querySelector("time")?.getAttribute("datetime") ?? null,
      }));
      return { steps, text: section.innerText };
    });
    const paid = delivered.steps.find((step) => has(step.label, "Payment confirmed"));
    const deliveredStep = delivered.steps.find((step) => has(step.label, "Delivered"));
    assert.ok(paid?.stamp, "Payment confirmed shows a paid timestamp");
    assert.ok(deliveredStep?.stamp, "Delivered shows its timestamp");
    assert.ok(deliveredStep.label.includes("Current step"), "Delivered is the current step");
    ok("the delivered headphones order shows paid and delivered timestamps", deliveredStep.stamp);
    await shoot(buyer.page, "timeline-buyer-delivered.png");
  } finally {
    await closeContext(seller.context);
    await closeContext(buyer.context);
  }
}

// ---------------------------------------------------------------------------
// run
// ---------------------------------------------------------------------------

let browser;
try {
  await assertDemoRunner();
  ok("the demo runner is serving the seeded showcase", "kit $245");

  browser = await puppeteer.launch({
    executablePath,
    headless: "new",
    protocolTimeout: 120_000,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  // STUDIO_CHECK_ONLY=home,comparison,... narrows a debugging run to some sections.
  const only = (process.env.STUDIO_CHECK_ONLY ?? "").split(",").map((name) => name.trim()).filter(Boolean);
  const runSection = (name) => only.length === 0 || only.includes(name);
  const sections = [
    ["home", homeSection],
    ["comparison", comparisonSection],
    ["seller", sellerSection],
    ["buyer", buyerSection],
    ["timeline", timelineSection],
  ];
  for (const [name, run] of sections) {
    if (runSection(name)) await run(browser);
  }

  console.log(`\nStudio browser checks passed (${suite.passed} checks, ${suite.apiCalls} API requests, screenshots in ${PROOF_DIR})`);
} catch (error) {
  console.error(`\nStudio browser check failed:\n${error.message}`);
  if (error.stack) console.error(error.stack.split("\n").slice(1, 3).join("\n"));
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
}
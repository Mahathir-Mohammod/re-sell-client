// Navbar regression gate: at every width, exactly one navigation affordance must be
// visible, the action row must not collide with the centred nav, and no label may be
// clipped. Exits non-zero on any failure.
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EMAIL = process.env.EMAIL ?? "";
const OUT = path.join(os.tmpdir(), "navbar-gate");
const EXE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
fs.mkdirSync(OUT, { recursive: true });

const ROUTES = ["/", "/products", "/categories", "/about", "/contact", "/cart", "/login", "/register"];
const WIDTHS = [320, 360, 390, 480, 640, 661, 768, 900, 1024, 1100, 1280, 1366, 1440, 1920];

const browser = await puppeteer.launch({ executablePath: EXE, headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });

if (EMAIL) {
  const status = await page.evaluate(async (email) => {
    const res = await fetch("/api/auth/sign-in/email", {
      method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
      body: JSON.stringify({ email, password: "password123" }),
    });
    return res.status;
  }, EMAIL);
  console.log(`# signed in as ${EMAIL} (${status})\n`);
}

let failures = 0;

for (const route of ROUTES) {
  await page.goto(BASE + route, { waitUntil: "networkidle2" }).catch(() => {});
  await new Promise((r) => setTimeout(r, 400));

  for (const width of WIDTHS) {
    await page.setViewport({ width, height: 800, deviceScaleFactor: 1 });
    await new Promise((r) => setTimeout(r, 200));

    const v = await page.evaluate(() => {
      const header = document.querySelector("header");
      if (!header) return { err: "no header" };
      const shown = (el) => {
        if (!el) return false;
        const b = el.getBoundingClientRect();
        return b.width > 1 && b.height > 1 && getComputedStyle(el).visibility !== "hidden";
      };
      const nav = header.querySelector("nav[aria-label='Main']");
      const burger = header.querySelector("button[aria-controls='mobile-menu']");
      // The content row: the flex container that holds the cart button.
      const innerRow = [...header.querySelectorAll("div")].find((d) => {
        const cs = getComputedStyle(d);
        return cs.position === "relative" && cs.display.includes("flex") && d.querySelector("a[href='/cart']");
      }) ?? header;
      const kids = [...innerRow.children].filter(shown);
      const isFullWidthLayer = (el) => {
        const b = el.getBoundingClientRect();
        const rowW = innerRow.getBoundingClientRect().width;
        return b.width >= rowW - 2;
      };
      const overlaps = [];
      for (let i = 0; i < kids.length - 1; i++) {
        for (let j = i + 1; j < kids.length; j++) {
          if (isFullWidthLayer(kids[i]) || isFullWidthLayer(kids[j])) continue;
          const a = kids[i].getBoundingClientRect();
          const b = kids[j].getBoundingClientRect();
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 1 && oy > 1) {
            overlaps.push(`${(kids[i].textContent || kids[i].tagName).trim().slice(0, 14)} x ${(kids[j].textContent || kids[j].tagName).trim().slice(0, 14)} (${Math.round(ox)}px)`);
          }
        }
      }
      const clipped = [...header.querySelectorAll("a,button,span,p")]
        .filter((el) => shown(el) && el.scrollWidth > el.clientWidth + 1 &&
          !el.querySelector("svg") && (el.textContent || "").trim())
        .map((el) => `"${el.textContent.trim().slice(0, 16)}" ${el.scrollWidth}>${el.clientWidth}`);
      return {
        children: kids.map((k) => ({
          tag: k.tagName,
          text: (k.textContent || "").trim().slice(0, 18),
          ...(() => { const b = k.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right) }; })(),
        })),
        nav: shown(nav),
        burger: shown(burger),
        overlaps: [...new Set(overlaps)],
        clipped: [...new Set(clipped)],
        hScroll: document.documentElement.scrollWidth > innerWidth + 1,
        docW: document.documentElement.scrollWidth,
      };
    });

    const issues = [];
    if (v.err) issues.push(v.err);
    if (!v.nav && !v.burger) issues.push(`NO-NAV-AT-ALL ${JSON.stringify(v.children)}`);
    if (v.nav && v.burger) issues.push("BOTH-nav-and-burger");
    if (v.overlaps?.length) issues.push(`OVERLAP ${v.overlaps.join("; ")}`);
    if (v.clipped?.length) issues.push(`CLIPPED ${v.clipped.join("; ")}`);
    if (v.hScroll) issues.push("H-SCROLL");

    const tag = `${route === "/" ? "home" : route.slice(1)}-${width}`;
    if (issues.length) {
      failures += 1;
      await page.screenshot({ path: path.join(OUT, `fail-${tag}.png`), clip: { x: 0, y: 0, width, height: 110 } });
    }
    console.log(`${issues.length ? "FAIL" : "ok  "} ${route.padEnd(12)} ${String(width).padStart(4)}px  nav=${v.nav ? "Y" : "-"} burger=${v.burger ? "Y" : "-"} ${issues.join(" | ")}`);
  }
}

await browser.close();
console.log(`\n${failures === 0 ? "PASS" : `${failures} FAILURE(S)`}  screenshots: ${OUT}`);
process.exit(failures === 0 ? 0 : 1);
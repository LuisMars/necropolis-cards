// Shared set-up for the web-next UI tests: a private web-next/serve.py on a
// free port, one Chromium, a fresh context per test.
import "./slow-pc.mjs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright";
import { freePort } from "../ui/free-port.mjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export async function startServer() {
  const port = await freePort();
  const proc = spawn("python3", ["web-next/serve.py", String(port)], { cwd: ROOT, stdio: "ignore" });
  const base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(base)).ok) break; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  return { base, stop: () => proc.kill() };
}

export const launch = () => chromium.launch();

/** A page at `hash`, language `lang`, after the app is ready. Collects console errors in page.errors. */
export async function open(browser, base, { hash = "gatherings", lang = "en", width = 1280, seed } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("console", m => { if (m.type() === "error") page.errors.push(m.text()); });
  page.on("pageerror", e => page.errors.push(e.message));
  await page.goto(base);
  await page.evaluate(([l, s]) => { localStorage.setItem("necropolis-card-printer-lang-v1", l); if (s) eval(s); }, [lang, seed || ""]);
  await page.goto(`${base}#${hash}`);
  await page.reload();
  await page.waitForFunction(() => window.NC?.S?.ready);
  return page;
}

/** Load the sample gathering through the first-visit form. */
export async function sample(page) {
  await page.click('[data-act="sample"]');
  await page.waitForSelector(".fold");
}

/** Every visible interactive element smaller than 44 px in either direction. */
export const smallTargets = (page) => page.evaluate(() => [...document.querySelectorAll("button, a[href], input, [role=radio]")]
  .filter(el => el.offsetParent && !el.closest(".vh, .skip, .fine, [hidden]"))
  .map(el => ({ el, r: el.getBoundingClientRect() }))
  .filter(({ el, r }) => (r.height < 43.5 || (r.width < 43.5 && !el.matches("input"))) && !el.matches("input[type=checkbox]"))
  .map(({ el, r }) => `${el.tagName}.${el.className} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`));

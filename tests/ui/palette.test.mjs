/**
 * Theme: Vellum is the only theme. There is no theme control, the device
 * colour scheme does not change the page, and a theme stored by an earlier
 * version is deleted on load.
 */

import { test, before, after } from "node:test";
import { freePort } from "./free-port.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PORT = Number(process.env.NC_TEST_PORT) || await freePort();
const URL_ = `http://localhost:${PORT}/`;
const KEY = "necropolis-ui-palette-v56";

let server, browser;

before(async () => {
  server = spawn("python3", ["web/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(URL_)).ok) break; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

async function open(colorScheme, stored) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme });
  if (stored !== undefined) await ctx.addInitScript(([k, v]) => { if (!sessionStorage.seeded) { localStorage.setItem(k, v); sessionStorage.seeded = 1; } }, [KEY, stored]);
  const page = await ctx.newPage();
  page.on("dialog", d => d.accept());
  await page.goto(URL_);
  await page.waitForFunction(() => document.querySelector("#bd-body > *"));
  return page;
}
const state = page => page.evaluate(k => ({
  attr: document.documentElement.dataset.ncPalette,
  scheme: getComputedStyle(document.documentElement).colorScheme,
  bg: getComputedStyle(document.body).backgroundColor,
  stored: localStorage.getItem(k),
  control: document.querySelectorAll("#nc-theme-select,[data-nc-palette-control]").length,
  meta: document.querySelector('meta[name="theme-color"]').content,
}), KEY);

test("Vellum whatever the device colour scheme; no theme control; theme-color is Vellum's", async () => {
  for (const scheme of ["dark", "light"]) {
    const page = await open(scheme);
    assert.deepEqual(await state(page), { attr: undefined, scheme: "light", bg: "rgb(255, 255, 255)", stored: null, control: 0, meta: "#ffffff" });
    await page.context().close();
  }
});

test("a theme stored by an earlier version is deleted on load", async () => {
  for (const old of ["obsidian", "vellum", "auto", "slate", "no-such-palette"]) {
    const page = await open("dark", old);
    const s = await state(page);
    assert.equal(s.stored, null, old);
    assert.equal(s.bg, "rgb(255, 255, 255)", old);
    await page.context().close();
  }
});

test("the manifest uses Vellum's colours", async () => {
  const m = await (await fetch(URL_ + "manifest.webmanifest")).json();
  assert.equal(m.theme_color, "#ffffff");
  assert.equal(m.background_color, "#ffffff");
});

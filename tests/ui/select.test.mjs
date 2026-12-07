/**
 * Browser tests for the choice controls (web/js/choice.js) in the real app:
 * segmented radio rows for short choices, a full-list dialog for long ones.
 * The native <select> stays hidden as the source of truth.
 *
 *   npm run test:ui -- tests/ui/select.test.mjs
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

async function open(viewport = { width: 1100, height: 820 }) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(URL_);
  await page.waitForFunction(() => document.querySelector("#bd-body > *"));
  await page.click('nav.tabs a[data-dest="cards"]');
  return { page, errors };
}
const value = (page, id) => page.$eval(`#${id}`, s => s.value);

test("a short choice is a radio row; the select behind it is hidden and follows", async () => {
  const { page, errors } = await open();
  await page.click("#nav-settings");
  const group = page.locator('#settings-sheet [role=radiogroup]').first();
  assert.equal(await group.locator("[role=radio]").count(), 2);
  assert.equal(await page.$eval("#lang-select", s => s.getAttribute("aria-hidden")), "true");
  assert.equal(await page.locator('#lang-select ~ button[aria-checked="true"]').count(), 1);
  const h = await page.$eval('#lang-select ~ button', b => b.getBoundingClientRect().height);
  assert.ok(h >= 44, `target ${h}`);
  // One tab stop; arrow keys choose, as radios do.
  assert.equal(await page.locator('#lang-select ~ button[tabindex="0"]').count(), 1);
  await page.focus('#lang-select ~ button[aria-checked="true"]');
  await page.keyboard.press("ArrowRight");
  assert.equal(await value(page, "lang-select"), "es");
  assert.equal(await page.locator('#lang-select ~ button[aria-checked="true"]').textContent(), "Español");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await value(page, "lang-select"), "en");
  await page.click('#lang-select ~ button[data-v="es"]');
  assert.equal(await value(page, "lang-select"), "es");
  assert.deepEqual(errors, []);
});

test("a long list opens a dialog: search, Enter picks, Escape closes, focus returns", async () => {
  for (const viewport of [{ width: 1100, height: 820 }, { width: 390, height: 800 }]) {
    const { page, errors } = await open(viewport);
    const trigger = "#lib-category + .nc-select-trigger";
    assert.equal(await page.getAttribute(trigger, "aria-haspopup"), "dialog");
    await page.click(trigger);
    const dlg = page.locator("dialog.nc-choice[open]");
    assert.equal(await dlg.count(), 1);
    assert.ok(await dlg.locator("[role=option]").count() > 8);
    await page.keyboard.type("spell");
    assert.ok(await dlg.locator("[role=option]").count() < 5);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await dlg.count(), 0);
    assert.ok((await value(page, "lib-category")).length > 0);
    assert.equal(await page.evaluate(() => document.activeElement.matches("#lib-category + .nc-select-trigger")), true);
    await page.click(trigger);
    await page.keyboard.press("Escape");
    assert.equal(await dlg.count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement.matches("#lib-category + .nc-select-trigger")), true);
    assert.deepEqual(errors, []);
  }
});

test("no select is visible on any view", async () => {
  const { page } = await open();
  for (const dest of ["cards", "gatherings"]) {
    await page.click(`nav.tabs a[data-dest="${dest}"]`);
    const bare = await page.$$eval("select", els => els.filter(e => e.offsetParent !== null
      && !e.classList.contains("nc-select-src") && getComputedStyle(e).visibility !== "hidden").map(e => e.id));
    assert.deepEqual(bare, [], dest);
  }
});

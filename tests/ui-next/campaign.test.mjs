/** Campaign screen of web-next: start, wizard, Bazaar, ambitions. Run: node --test tests/ui-next/campaign.test.mjs */
import "./slow-pc.mjs";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { freePort } from "../ui/free-port.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PORT = await freePort();
const URL_ = `http://127.0.0.1:${PORT}/`;
let server, browser;

before(async () => {
  server = spawn("python3", ["web-next/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(URL_)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

async function open(width = 1280) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);   // the shared PC is slow under load
  const errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(URL_);
  await page.waitForFunction(() => window.NC?.S?.ready);
  await page.click('[data-act="sample"]');
  await page.evaluate(() => { location.hash = "gatherings/campaign"; });
  await page.waitForSelector(".cp-start, .cp-lead");
  return { page, ctx, errs };
}
const treasury = (page) => page.evaluate(() => NC.store.current().treasury);

test("round4 desktop Campaign: content left edge equals the title left edge", async () => {
  const { page, ctx } = await open(1280);
  const r = await page.evaluate(() => { const b = document.querySelector(".cp-start").getBoundingClientRect(); const h = document.querySelector("main h1, main h2").getBoundingClientRect(); return { b: b.left, h: h.left, w: b.width }; });
  assert.ok(Math.abs(r.b - r.h) < 2 && r.w <= 60 * 16 + 1, JSON.stringify(r));
  await ctx.close();
});

test("F1/F2: one explanation, one primary Start; start gives the treasury and one undo step", async () => {
  const { page, ctx, errs } = await open();
  assert.equal(await page.locator(".btn.primary").count(), 1);
  assert.match(await page.textContent(".cp-start .lead"), /obols left/);
  await page.click('[data-act="cp-start"]');
  await page.waitForSelector('[data-act="cp-wizard"]');
  assert.ok((await treasury(page)) >= 0);
  assert.equal(await page.locator("main .btn.primary, #app .btn.primary").count(), 1);
  await page.click('[data-act="undo"]');
  await page.waitForSelector(".cp-start");
  assert.deepEqual(errs, []);
  await ctx.close();
});

test("F10/F11/F14: wizard step line, typed dice, Next is not filled until applied", async () => {
  const { page, ctx, errs } = await open(390);
  await page.click('[data-act="cp-start"]');
  const t0 = await treasury(page);
  await page.click('[data-act="cp-wizard"]');
  assert.match(await page.textContent(".cp-stepline"), /Step 1 of 6/);
  await page.click('[data-act="wz-result"][data-value="loss"]');
  await page.click('[data-act="wz-next"]');           // to Maladies
  assert.match(await page.textContent(".cp-stepline"), /Step 2 of 6/);
  await page.click('[data-act="wz-next"]');           // leader not Shattered: nothing to apply
  assert.match(await page.textContent(".cp-stepline"), /Step 3 of 6/);
  assert.equal(await page.locator("#dlg-wz .btn.primary").count(), 1);
  assert.equal(await page.getAttribute('[data-act="wz-next"]', "class").then(c => c.includes("primary")), false);
  assert.equal(await page.locator('[data-act="wz-rew-typed"]').isDisabled(), true);
  await page.fill("#f-wz-die-d1", "3"); await page.dispatchEvent("#f-wz-die-d1", "change");
  await page.fill("#f-wz-die-d2", "8"); await page.dispatchEvent("#f-wz-die-d2", "change");
  await page.click('[data-act="wz-rew-typed"]');
  await page.waitForSelector(".cp-done");
  assert.equal(await treasury(page), t0 + 31);
  assert.equal(await page.locator('[data-act="wz-next"].primary').count(), 1);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  // Discard asks first
  await page.click('[data-act="wz-discard"]');
  await page.waitForSelector("#dlg-confirm");
  await page.click('#dlg-confirm [data-act="dlg-close"]');
  assert.ok(await page.evaluate(() => !!NC.store.current().campaign.afterBattle));
  assert.deepEqual(errs, []);
  await ctx.close();
});

test("F19/F20/F23: the Bazaar sells with no sequence open; every list is a picker", async () => {
  const { page, ctx, errs } = await open();
  await page.click('[data-act="cp-start"]');
  const t0 = await treasury(page);
  await page.click('[data-act="cp-tab"][data-value="sell"]');
  await page.waitForSelector(".cp-rows .btn");
  await page.locator('[data-act="cp-sell"]').first().click();
  await page.waitForTimeout(200);
  assert.ok((await treasury(page)) > t0);
  assert.equal(await page.locator("select").count(), 0);
  await page.click('[data-act="cp-tab"][data-value="recruit"]');
  await page.click('[data-act="cp-recruit"]');
  await page.waitForSelector("#picker .opt");
  await page.keyboard.press("Escape");
  assert.deepEqual(errs, []);
  await ctx.close();
});

test("F30: ambitions are added by picker, at most four", async () => {
  const { page, ctx, errs } = await open();
  await page.click('[data-act="cp-start"]');
  for (let i = 0; i < 4; i++) {
    await page.click('[data-act="cp-amb-add"]');
    await page.waitForSelector("#picker .opt");
    await page.click("#picker .opt >> nth=0");
    await page.click('#picker [data-act="pk-ok"]');
    await page.waitForSelector("#picker", { state: "detached" });
  }
  assert.equal(await page.isDisabled('[data-act="cp-amb-add"]'), true);
  assert.match(await page.textContent("#cp-ambitions"), /4 of 4 active/);
  assert.deepEqual(errs, []);
  await ctx.close();
});

test("F3: before a campaign starts, a compact list says what it unlocks", async () => {
  const { page, ctx } = await open(390);
  assert.equal(await page.locator(".cp-unlock li").count(), 5);
  assert.equal(await page.locator(".btn.primary").count(), 1);
  await ctx.close();
});

test("F4: at 1280 the started campaign fills both columns", async () => {
  const { page, ctx } = await open();
  await page.click('[data-act="cp-start"]');
  await page.waitForSelector(".cp-cols");
  const xs = await page.locator(".cp-cols > .sec").evaluateAll(els => [...new Set(els.map(e => Math.round(e.getBoundingClientRect().left)))]);
  assert.equal(xs.length, 2, xs.join());
  await ctx.close();
});

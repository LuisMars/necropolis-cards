/** Play screen (checklist G): HP/AP/Activated, Next turn, mana, rules, wake lock, undo, reset, 390 layout. */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { freePort } from "../ui/free-port.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PORT = await freePort();
const BASE = process.env.NC_BASE || `http://127.0.0.1:${PORT}/`;
let server, browser;

before(async () => {
  if (!process.env.NC_BASE) {
    server = spawn("python3", ["web-next/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
    for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

async function open(viewport = { width: 1280, height: 900 }, { lang = "en", init } = {}) {
  const ctx = await browser.newContext({ viewport });
  await ctx.addInitScript((l) => { if (!localStorage.getItem("necropolis-card-printer-lang-v1")) localStorage.setItem("necropolis-card-printer-lang-v1", l); }, lang);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.waitForFunction(() => window.NC?.S?.ready);
  await page.click('[data-act="sample"]');
  await page.evaluate(() => NC.go("gatherings/play"));
  await page.waitForSelector(".pl-card");
  return { ctx, page };
}
const card = (page, n = 0) => page.locator(".pl-card").nth(n);
const val = (loc) => loc.locator("output").textContent().then(s => s.trim());
const dec = (page, which) => card(page).locator(".step").nth(which).getByRole("button", { name: /−1/ });

test("G2 HP and AP steppers clamp; Activated toggles; shattered in words", async () => {
  const { ctx, page } = await open();
  assert.match(await val(card(page).locator(".step").nth(0)), /^17/);
  assert.match(await val(card(page).locator(".step").nth(1)), /^2/);
  await dec(page, 0).click();
  assert.match(await val(card(page).locator(".step").nth(0)), /^16/);
  await dec(page, 1).click();
  await dec(page, 1).click();
  assert.match(await val(card(page).locator(".step").nth(1)), /^0/);
  assert.ok(await dec(page, 1).isDisabled());
  for (let i = 0; i < 16; i++) await dec(page, 0).click();
  assert.match(await card(page).textContent(), /Shattered/);
  await card(page).locator(".chk input").check();
  assert.match(await page.locator(".pl [role=status]").textContent(), /1 of 3 figures activated/);
  await ctx.close();
});

test("G3 Next turn restores AP, clears Activated, keeps HP; G7 undo and reset", async () => {
  const { ctx, page } = await open();
  await dec(page, 0).click();
  await dec(page, 1).click();
  await card(page).locator(".chk input").check();
  await page.click('[data-act="pl-next"]');
  assert.match(await page.locator(".pl [role=status]").textContent(), /Turn 2/);
  assert.match(await val(card(page).locator(".step").nth(1)), /^2/);
  assert.match(await val(card(page).locator(".step").nth(0)), /^16/);
  assert.equal(await card(page).locator(".chk input").isChecked(), false);
  await page.click('#hdr [data-act="undo"]');
  assert.match(await page.locator(".pl [role=status]").textContent(), /Turn 1/);
  await page.keyboard.press("Control+z");
  assert.equal(await card(page).locator(".chk input").isChecked(), false);
  await page.click('[data-act="pl-reset"]');
  await page.click('dialog [data-act="dlg-close"]');
  assert.match(await val(card(page).locator(".step").nth(0)), /^16/);
  await page.click('[data-act="pl-reset"]');
  await page.click('[data-act="confirm-yes"]');
  await page.waitForTimeout(300);
  assert.match(await val(card(page).locator(".step").nth(0)), /^17/);
  await ctx.close();
});

test("G4 mana dice: shared per keyword, kept by Next turn", async () => {
  const { ctx, page } = await open();
  const mana = page.locator(".pl-mana .step").first();
  assert.match(await val(mana), /^3/);
  await mana.getByRole("button", { name: /−1/ }).click();
  await page.click('[data-act="pl-next"]');
  assert.match(await val(page.locator(".pl-mana .step").first()), /^2/);
  assert.match(await page.locator(".hdr-sum").textContent(), /Bone 2/);
  await ctx.close();
});

test("G5 rule chips open on tap", async () => {
  const { ctx, page } = await open();
  const chip = () => card(page).locator(".pl-chip[data-act]").first();
  assert.equal(await chip().getAttribute("aria-expanded"), "false");
  await chip().click();
  assert.equal(await chip().getAttribute("aria-expanded"), "true");
  assert.ok(await card(page).locator(".pl-rule").count() > 0);
  await ctx.close();
});

test("G6 wake lock held on Play and released on leaving", async () => {
  const init = () => {
    window.__wl = { held: 0, released: 0 };
    Object.defineProperty(navigator, "wakeLock", { value: { request: async () => { window.__wl.held++; const l = new EventTarget(); l.release = async () => { window.__wl.released++; }; return l; } } });
  };
  const { ctx, page } = await open(undefined, { init });
  assert.equal(await page.evaluate(() => window.__wl.held), 1);
  await page.evaluate(() => NC.go("gatherings"));
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.__wl.released), 1);
  await ctx.close();
});

test("G8 state survives reload and never touches the gathering", async () => {
  const { ctx, page } = await open();
  const was = await page.evaluate(() => JSON.stringify(NC.store.current()));
  await dec(page, 0).click();
  await page.reload();
  await page.waitForSelector(".pl-card");
  assert.match(await val(card(page).locator(".step").nth(0)), /^16/);
  assert.equal(await page.evaluate(() => JSON.stringify(NC.store.current())), was);
  await ctx.close();
});

for (const lang of ["en", "es"]) {
  test(`G11 no sideways scroll at 390 (${lang}); controls 44 px`, async () => {
    const { ctx, page } = await open({ width: 390, height: 844 }, { lang });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    for (const b of await page.locator(".pl-card .ib").all()) {
      const r = await b.boundingBox();
      assert.ok(r.width >= 43.5 && r.height >= 43.5, "44 px target");
      assert.ok(r.x >= 0 && r.x + r.width <= 390, "inside the screen");
    }
    await ctx.close();
  });
}

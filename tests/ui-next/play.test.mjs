/** Play screen (checklist G): HP/AP/Activated, Next turn, mana, rules, wake lock, undo, reset, 390 layout. */
import "./slow-pc.mjs";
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

test("G5 rules are a plain list that expands inline; no boxed chips", async () => {
  const { ctx, page } = await open();
  const row = () => card(page).locator(".pl-rn[data-act]").first();
  assert.equal(await row().getAttribute("aria-expanded"), "false");
  assert.equal(await row().evaluate(e => getComputedStyle(e).borderTopWidth), "0px");
  await row().click();
  assert.equal(await row().getAttribute("aria-expanded"), "true");
  assert.ok(await card(page).locator(".pl-rule").count() > 0);
  await ctx.close();
});

test("G8 HP and AP appear once (steppers); every stepper cell is a visible 44 px frame", async () => {
  const { ctx, page } = await open();
  assert.equal(await card(page).locator(".stats i").allTextContents().then(a => a.filter(x => /^(HP|AP)$/.test(x)).length), 0);
  const boxes = await card(page).locator(".step .ib, .step output").evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return [r.width, r.height, cs.borderTopWidth]; }));
  assert.ok(boxes.length >= 6);
  for (const [w, h, b] of boxes) { assert.ok(w >= 43.5 && h >= 43.5, `${w}x${h}`); assert.equal(b, "1px"); }
  await ctx.close();
});

test("G9 thrown weapon profile shows inline (Wardart)", async () => {
  const { ctx, page } = await open();
  const all = await page.locator(".pl-wpn").allTextContents();
  assert.ok(all.some(x => /Wardart/.test(x) && /Range/.test(x)), all.join("|"));
  await ctx.close();
});

test("G10 at 1280 the cards are one wide column (no odd-count hole)", async () => {
  const { ctx, page } = await open();
  const xs = await page.locator(".pl-card").evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().left)));
  assert.ok(new Set(xs).size === 1, xs.join());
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

test("G12 activated model is dimmed by a labelled checkbox, reversed by Next turn", async () => {
  const { ctx, page } = await open();
  await card(page).locator(".chk input").check();
  assert.ok(await card(page).evaluate(el => el.classList.contains("done")));
  assert.equal(await card(page).locator(".pl-tag.ok").count(), 0, "no Activated badge; the checkbox says it");
  assert.match(await card(page).locator(".chk").textContent(), /Activated/);
  const dim = await card(page).locator(".stats").evaluate(el => getComputedStyle(el).color);
  assert.notEqual(dim, await page.evaluate(() => getComputedStyle(document.body).color), "dimmed by the --ink-2 token");
  await page.click('[data-act="pl-next"]');
  assert.equal(await card(page).locator(".pl-tag.ok").count(), 0);
  assert.equal(await card(page).locator(".stats").evaluate(el => getComputedStyle(el).color), await page.evaluate(() => getComputedStyle(document.body).color));
  await ctx.close();
});

test("G13 weapon profile shows inline without opening a chip", async () => {
  const { ctx, page } = await open();
  const w = page.locator(".pl-wpn li").first();
  assert.ok(await w.count() > 0 || (await page.locator(".pl-wpn").count()) > 0);
  assert.match(await page.locator(".pl-wpn").first().textContent(), /Damage\s+\d/);
  assert.equal(await page.locator(".pl-rule").count(), 0);
  await ctx.close();
});

test("G14 shattered at 0 HP, controls still heal", async () => {
  const { ctx, page } = await open();
  for (let i = 0; i < 17; i++) await dec(page, 0).click();
  assert.match(await card(page).locator(".pl-tag").first().textContent(), /Shattered/);
  const plus = card(page).locator(".step").nth(0).getByRole("button", { name: /\+1/ });
  assert.ok(await plus.isEnabled());
  await plus.click();
  assert.match(await val(card(page).locator(".step").nth(0)), /^1/);
  assert.equal(await card(page).locator(".pl-tag").count(), 0);
  await ctx.close();
});

for (const lang of ["en", "es"]) {
  test(`G15 every Play control >= 44 px at 390 (${lang}), activated + shattered`, async () => {
    const { ctx, page } = await open({ width: 390, height: 844 }, { lang });
    await card(page).locator(".chk input").check();
    for (let i = 0; i < 17; i++) await dec(page, 0).click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    for (const el of await page.locator(".pl button:not([disabled]), .pl .chk").all()) {
      const r = await el.boundingBox();
      assert.ok(r.height >= 43.5 && r.width >= 43.5, `44 px: ${await el.textContent()} ${r.width}x${r.height}`);
    }
    await page.screenshot({ path: `/tmp/claude-1000/s/533103347705/scratchpad/shots/rebuild/play-fix-390-${lang}.png` });
    await ctx.close();
  });
}

test("G16 desktop Play has no hole: one column, or a full last row", async () => {
  const { ctx, page } = await open();
  const g = await page.evaluate(() => {
    const l = document.querySelector(".pl-list");
    return { cols: getComputedStyle(l).gridTemplateColumns.split(" ").length, n: l.children.length };
  });
  assert.ok(g.cols === 1 || g.n % g.cols === 0, JSON.stringify(g));
  await ctx.close();
});
test("G17 Spanish Play uses the book's stat terms (HP, PA), never an invented PV", async () => {
  const { ctx, page } = await open({ width: 390, height: 844 }, { lang: "es" });
  const txt = await page.locator(".pl-card").first().innerText();
  assert.ok(/\bHP\b/.test(txt) && /\bPA\b/.test(txt) && !/\bPV\b/.test(txt), txt);
  await ctx.close();
});

test("round4: weapons are inline only; count visible; HP and AP on one row at 390; plus as dark as minus; stat strip like Build", async () => {
  const { ctx, page } = await open({ width: 390, height: 844 });
  const wnames = await page.locator(".pl-wpn b").allTextContents();
  assert.ok(wnames.length > 0);
  const rows = await page.locator(".pl-rn").allTextContents();
  for (const n of wnames) assert.ok(!rows.some(r => r.trim() === n.trim()), `${n} is not also a disclosure row`);
  assert.ok(await page.locator(".pl-count").isVisible());
  assert.match(await page.locator(".pl-count").textContent(), /figures activated/);
  const ys = await card(page).locator(".step").evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().top)));
  assert.equal(ys[0], ys[1], "HP and AP steppers share a row");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const col = (n, i) => card(page).locator(".step").nth(n).locator(".ib").nth(i).evaluate(e => getComputedStyle(e).color);
  await dec(page, 1).click();   // AP below max: plus is live
  assert.equal(await col(1, 1), await col(1, 0));
  const fs = await card(page).locator(".stats b").first().evaluate(e => getComputedStyle(e).fontSize);
  await page.evaluate(() => NC.go("gatherings/build"));
  await page.waitForSelector(".stats b");
  assert.equal(await page.locator(".stats b").first().evaluate(e => getComputedStyle(e).fontSize), fs);
  await ctx.close();
});

test("round7: weapon lines carry rule text, Build's stat strip, ink Shattered border, no empty block at 1280", async () => {
  const { ctx, page } = await open();
  assert.match(await card(page).locator(".pl-wpn").textContent(), /Blade.*Range 1″ · Attacks \d+ · Damage .* · .*armour/s);
  assert.equal(await card(page).locator(".stats > span").count(), 3);   // same component as Build; HP and AP live in the steppers (G8)
  assert.equal(await card(page).locator(".stats").evaluate(e => e.className.includes("pl-stats")), true);
  const b = await card(page).boundingBox();
  const kids = await card(page).evaluate((el) => [...el.children].map(c => { const r = c.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom]; }));
  const lastBottom = Math.max(...kids.map(k => k[3]));
  assert.ok(b.y + b.height - lastBottom < 30, "nothing leaves a hole under the content");
  for (let i = 0; i < 17; i++) await dec(page, 0).click().catch(() => {});
  const cs = await card(page).evaluate(e => { const s = getComputedStyle(e); return { w: s.borderTopWidth, c: s.borderTopColor }; });
  assert.equal(cs.w, "2px");
  assert.notEqual(cs.c, await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--blood")));
  assert.equal(await page.locator(".pl.measure").count(), 1, "shares the centred measure column");
  await ctx.close();
});

test("round7: phone header keeps Turn, activated count and mana", async () => {
  const { ctx, page } = await open({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo(0, 600));
  const h = await page.locator(".hdr-sum").textContent();
  assert.match(h, /Turn 1/);
  assert.match(h, /0 of 3/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  const r = await page.locator(".hdr-sum").boundingBox();
  assert.ok(r.width > 0 && r.x + r.width <= 390);
  await ctx.close();
});

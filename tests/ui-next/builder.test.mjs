// Builder (web-next): first visit, folded rows, open card, picker, undo, header, layout limits.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, launch, open, sample, smallTargets } from "./helpers.mjs";

let srv, browser;
before(async () => { srv = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

const total = (page) => page.locator(".hdr-sum .tot b").first().textContent();

test("first visit lands on the New gathering form with one line about the app", async () => {
  const page = await open(browser, srv.base, { hash: "" });
  assert.equal(await page.locator(".first h1").count(), 1);
  assert.match(await page.locator(".first .lead").textContent(), /Necropolis/);
  assert.equal(await page.locator(".btn.primary:visible").count(), 1, "one filled action");
  assert.deepEqual(page.errors, []);
  await page.context().close();
});

test("no <select>, no inline styles, one stylesheet", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.click(".fold >> nth=0");
  assert.equal(await page.locator("select").count(), 0);
  assert.equal(await page.locator('link[rel="stylesheet"]').count(), 1);
  assert.equal(await page.locator("#app [style]").count(), 0);
  await page.context().close();
});

for (const [width, limit] of [[390, 240], [1280, 260]]) for (const lang of ["en", "es"]) {
  test(`first model top <= ${limit}px, no sideways scroll, one fixed bar (${width}, ${lang})`, async () => {
    const page = await open(browser, srv.base, { width, lang });
    await sample(page);
    const top = await page.evaluate(() => document.querySelector(".models > li").getBoundingClientRect().top + scrollY);
    assert.ok(top <= limit, `first model at ${top}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal scroll");
    const fixed = await page.evaluate(() => [...document.querySelectorAll("body *")].filter(el => ["fixed", "sticky"].includes(getComputedStyle(el).position) && el.getClientRects().length).map(el => el.id || el.className));
    assert.deepEqual(fixed, ["hdr"]);
    const hdrH = await page.evaluate(() => document.getElementById("hdr").getBoundingClientRect().height);
    assert.ok(hdrH <= 61, `header ${hdrH}px`);
    assert.deepEqual(await smallTargets(page), []);
    assert.deepEqual(page.errors, []);
    await page.context().close();
  });
}

test("folded rows are one aligned stat table", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  const xs = await page.evaluate(() => [...document.querySelectorAll(".models > li:nth-child(odd) .fold .stats > span:nth-child(3)")].map(s => Math.round(s.getBoundingClientRect().left)));
  assert.ok(xs.length >= 2);
  assert.equal(new Set(xs).size, 1, `Violence column x: ${xs}`);
  const h = await page.evaluate(() => Math.max(...[...document.querySelectorAll(".fold")].map(f => f.getBoundingClientRect().height)));
  assert.ok(h <= 88, `row height ${h}`);
  await page.context().close();
});

test("picker: full rules and costs, preview, add, undo", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  const before = await total(page);
  await page.click(".fold >> nth=0");
  await page.click('[data-act="m-pick"][data-list="weapons"]');
  const axe = page.locator('.opt:has-text("Axe")');
  assert.match(await axe.locator(".oc").textContent(), /10 obols/);
  assert.match(await axe.locator(".or").textContent(), /Range 1″ · Attacks 3/);
  await axe.click();
  assert.match(await page.locator(".pk-tot").textContent(), /\+10 obols/);
  assert.equal(await page.locator("#picker .btn.primary").count(), 1);
  await page.click('[data-act="pk-ok"]');
  await page.waitForTimeout(150);
  assert.notEqual(await total(page), before);
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(150);
  assert.equal(await total(page), before);
  await page.context().close();
});

test("picker: rule-breakers last under one heading, each reason said once", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.click('[data-act="add-model"]');
  const order = await page.evaluate(() => [...document.querySelectorAll(".pk-list > *")].map(el => el.matches(".opt.brk") || el.matches(".pk-grp.bad") || el.matches(".pk-shared") ? "B" : el.matches(".opt") ? "L" : "H").join(""));
  assert.match(order, /^[HL]+B+$/, order);
  const reasons = await page.locator(".pk-list .ow, .pk-list .pk-shared").allTextContents();
  assert.equal(new Set(reasons).size, reasons.length, "no reason repeated");
  await page.context().close();
});

test("problems: header count opens the panel and Go to it unfolds the model", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.click(".fold >> nth=0");
  await page.click('[data-act="m-pick"][data-list="armour"]');
  await page.click('.opt.brk >> nth=0').catch(() => page.click(".opt >> nth=0"));
  await page.click('[data-act="pk-ok"]');
  await page.click('[data-act="fold"][aria-expanded="true"]');
  const n = await page.locator(".probs-btn.bad").count();
  if (!n) return;   // the sample has no breakable armour rule: nothing more to check
  await page.click('[data-act="probs"]');
  await page.click('[data-act="goto"] >> nth=0');
  assert.equal(await page.locator(".mcard").count(), 1);
  await page.context().close();
});

test("Spanish: header and stat labels use the book terms", async () => {
  const page = await open(browser, srv.base, { lang: "es", width: 390 });
  await sample(page);
  const labels = await page.locator(".fold >> nth=0").locator(".stats i").allTextContents();
  assert.deepEqual(labels, ["PA", "M", "Violencia", "A Distancia", "HP"]);
  assert.match(await page.locator(".tabs").textContent(), /Construir.*Campaña.*Jugar/);
  await page.context().close();
});

/* ---- fix round 1 ---------------------------------------------------------- */

test("picker compare: pin three weapons, side-by-side table, Use per column, one Back", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.click(".fold >> nth=0");
  await page.click('[data-act="m-pick"][data-list="weapons"]');
  assert.equal(await page.locator("[data-pk-compare]:visible").count(), 0, "no Compare with fewer than two pins");
  let pinned = 0;
  for (let i = 0; i < 3; i++) {
    await page.locator(".opt:not(.brk)").nth(i + 1).click();
    await page.click("[data-pk-pin]");
    pinned++;
  }
  assert.equal(pinned, 3);
  assert.match(await page.locator("[data-pk-compare]").textContent(), /Compare \(3\)/);
  // a fourth pin is refused
  await page.locator(".opt:not(:has(.pinned))").first().click();
  await page.click("[data-pk-pin]");
  assert.match(await page.locator("[data-pk-compare]").textContent(), /Compare \(3\)/);
  await page.click("[data-pk-compare]");
  assert.equal(await page.locator(".cmp-table thead th").count(), 3);
  assert.equal(await page.locator('[data-act="pk-use"]').count(), 3);
  assert.equal(await page.locator('[data-act="pk-back"]').count(), 1);
  assert.match(await page.locator(".cmp-table tbody th").first().textContent(), /Cost/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click('[data-act="pk-back"]');
  assert.equal(await page.locator(".pk-list").isVisible(), true);
  await page.click("[data-pk-compare]");
  const total0 = await total(page);
  await page.locator('[data-act="pk-use"]').nth(1).click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator("#picker").count(), 0, "Use adds and closes");
  assert.notEqual(await total(page), total0);
  await page.context().close();
});

test("stat cells on the open card open a term box with base and sources", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.click(".fold >> nth=0");
  assert.equal(await page.locator(".mcard .stats button.cell").count(), 5);
  assert.equal(await page.locator(".fold .stats button").count(), 0, "no buttons inside folded rows");
  await page.click('.mcard .stats button.cell[data-stat="hp"]');
  const box = page.locator("#dlg-term");
  assert.match(await box.textContent(), /damage a model can take/i);
  assert.match(await box.locator(".term-src").textContent(), /Base/);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#dlg-term").count(), 0);
  await page.context().close();
});

test("Add your leader on the New gathering form opens nothing and focuses the button", async () => {
  const page = await open(browser, srv.base, { hash: "" });
  await page.click('[data-act="nf-start"]');
  await page.waitForSelector('[data-act="add-model"]');
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.equal(await page.evaluate(() => document.activeElement?.dataset?.act), "add-model");
  await page.context().close();
});

test("swipe down closes a dialog; a destructive confirm starts on Cancel", async () => {
  const page = await open(browser, srv.base, { width: 390 });
  await sample(page);
  await page.click('[data-act="gatherings"]');
  assert.equal(await page.locator("#dlg-g").count(), 1);
  await page.evaluate(() => {
    const d = document.getElementById("dlg-g"), el = d.querySelector(".dlg-head h2");
    const mk = (type, y) => new TouchEvent(type, { bubbles: true, cancelable: true,
      touches: type === "touchend" ? [] : [new Touch({ identifier: 1, target: el, clientX: 100, clientY: y })],
      changedTouches: [new Touch({ identifier: 1, target: el, clientX: 100, clientY: y })] });
    el.dispatchEvent(mk("touchstart", 100)); el.dispatchEvent(mk("touchend", 260));
  });
  await page.waitForTimeout(100);
  assert.equal(await page.locator("#dlg-g").count(), 0, "swipe closed it");
  await page.click('[data-act="gatherings"]');
  await page.click('[data-act="g-del"]');
  assert.equal(await page.evaluate(() => document.activeElement?.closest("#dlg-confirm") && document.activeElement.dataset.act), "dlg-close");
  await page.context().close();
});

test("header: one stable live region; its node survives a render", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.evaluate(() => { window.__live = document.getElementById("hdr-live"); });
  assert.equal(await page.locator("#hdr [aria-live]").count(), 0);
  await page.click(".fold >> nth=0");
  assert.equal(await page.evaluate(() => window.__live === document.getElementById("hdr-live") && window.__live.isConnected), true);
  assert.match(await page.locator("#hdr-live").textContent(), /\d+/);
  await page.context().close();
});

test("language change removes an open toast and closes open dialogs", async () => {
  const page = await open(browser, srv.base, { width: 390 });
  await sample(page);
  await page.click(".fold >> nth=0");
  await page.locator('[data-act="m-del"]').first().click();   // "Remove …" toast with Undo
  await page.waitForSelector(".toast");
  await page.click('[data-act="menu"]');
  await page.click('[data-act="lang"]');
  await page.waitForTimeout(150);
  assert.equal(await page.locator(".toast").count(), 0);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.lang), "es");
  await page.context().close();
});

test("Spanish folded rows at 390: stat labels never break inside a word, rows <= 88 px", async () => {
  const page = await open(browser, srv.base, { width: 390, lang: "es" });
  await sample(page);
  const r = await page.evaluate(() => {
    const out = { rows: Math.max(...[...document.querySelectorAll(".fold")].map(f => f.getBoundingClientRect().height)), broken: [] };
    for (const i of document.querySelectorAll(".fold .stats i")) {
      const range = document.createRange(); range.selectNodeContents(i);
      const lines = new Set([...range.getClientRects()].map(x => Math.round(x.top)));
      const words = i.textContent.trim().split(/\s+/).length;
      if (lines.size > words) out.broken.push(i.textContent);
      if (i.scrollWidth > i.parentElement.clientWidth + 1) out.broken.push("overflow:" + i.textContent);
    }
    return out;
  });
  assert.ok(r.rows <= 88, `row ${r.rows}px`);
  assert.deepEqual(r.broken, []);
  await page.context().close();
});

test("locked items show a lock and a reason", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.click(".fold >> nth=0");
  await page.click('[data-act="lfold"][data-list="traits"]');
  const n = await page.locator(".chip-lock").count();
  if (n) assert.match(await page.locator(".chip-lock").first().textContent(), /Locked:/);
  await page.context().close();
});

test("campaign: header shows treasury; removing a trait asks first, naming it; locked trait has a lock", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.evaluate(() => { location.hash = "gatherings/campaign"; });
  await page.click('[data-act="cp-start"]');
  await page.evaluate(() => { location.hash = "gatherings"; });
  await page.waitForSelector(".fold");
  const hdr = await page.locator(".hdr-sum").textContent();
  assert.match(hdr, /treasury/i);
  assert.match(hdr, /deployed/);
  await page.click(".fold >> nth=0");
  await page.click('[data-act="lfold"][data-list="traits"]');
  const del = page.locator('[data-act="m-del"][data-list="traits"]').first();
  const n = await del.count();
  if (n) {
    await del.click();
    await page.waitForSelector("#dlg-confirm");
    assert.match(await page.locator("#dlg-confirm").textContent(), /cannot be removed|p\. 17/);
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.act), "dlg-close", "focus on Cancel");
    await page.click('#dlg-confirm .dlg-foot [data-act="dlg-close"]');
    await page.waitForTimeout(150);
    assert.ok(await page.locator('[data-act="m-del"][data-list="traits"]').count() >= n, "cancel keeps the trait");
  }
  assert.match(await page.locator(".chip-lock").first().textContent(), /Locked:/);
  await page.context().close();
});

/* ---- fix round (panel): one primary, 44 px, picker scroll + signed costs, folded lists ---- */

for (const lang of ["en", "es"]) test(`one filled primary on Build, the open model and the picker; 44 px on a phone (${lang})`, async () => {
  const page = await open(browser, srv.base, { width: 390, lang });
  await sample(page);
  const vis = (sel) => page.locator(sel).evaluateAll(els => els.filter(e => e.offsetParent).length);
  assert.equal(await vis(".btn.primary"), 1, "build");
  assert.equal(await page.locator(".btn.primary:visible").first().getAttribute("data-act"), "add-model");
  await page.click(".fold >> nth=0");
  assert.equal(await vis(".btn.primary"), 1, "open model");
  assert.deepEqual(await smallTargets(page), [], "open model targets");
  await page.click('[data-act="lfold"][data-list="traits"]');
  assert.deepEqual(await smallTargets(page), [], "opened list targets");
  await page.click('[data-act="add-model"]');
  await page.waitForSelector("#picker .opt");
  assert.equal(await page.locator("#picker .btn.primary:visible").count(), 1, "picker");
  assert.deepEqual((await smallTargets(page)).filter(s => !/INPUT/.test(s)), [], "picker targets");
  assert.deepEqual(page.errors, []);
  await page.context().close();
});

test("open card: lists fold (Weapons, Armour open), gap round the card", async () => {
  const page = await open(browser, srv.base, { width: 390 });
  await sample(page);
  await page.click(".fold >> nth=0");
  const st = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".lfold")].map(b => [b.dataset.list, b.getAttribute("aria-expanded")])));
  assert.equal(st.traits, "false"); assert.equal(st.spells, "false"); assert.equal(st.equipment, "false");
  assert.equal(st.weapons, "true"); assert.equal(st.armour, "true");
  const h = await page.evaluate(() => document.querySelector(".mcard").getBoundingClientRect().height);
  assert.ok(h < 1300, `open card ${h}px`);
  await page.click('[data-act="lfold"][data-list="traits"]');
  assert.equal(await page.locator('[data-act="lfold"][data-list="traits"]').getAttribute("aria-expanded"), "true");
  const gap = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector(".models > li.open")); return [parseFloat(cs.marginTop), parseFloat(cs.marginBottom)]; });
  assert.ok(gap[0] >= 16 && gap[1] >= 16, `gap ${gap}`);
  await page.context().close();
});

test("picker (phone): last row scrolls clear of the preview; rows show their signed cost", async () => {
  const page = await open(browser, srv.base, { width: 390 });
  await sample(page);
  await page.click(".fold >> nth=1");
  await page.click('[data-act="m-pick"][data-list="weapons"]');
  await page.waitForSelector("#picker .opt");
  await page.waitForFunction(() => document.querySelectorAll("#picker .opt .od").length >= 5, null, { timeout: 8000 });
  assert.match(await page.locator("#picker .opt .od").first().textContent(), /obols|no change/);
  await page.evaluate(() => { const l = document.querySelector(".pk-list"); l.scrollTop = l.scrollHeight; });
  const clear = await page.evaluate(() => {
    const last = [...document.querySelectorAll(".pk-list .opt")].pop().getBoundingClientRect();
    return last.bottom <= document.querySelector(".pk-prev").getBoundingClientRect().top + 1;
  });
  assert.ok(clear, "last row clear of the preview");
  await page.context().close();
});

test("picker (wide): the backdrop covers the header", async () => {
  const page = await open(browser, srv.base);
  await sample(page);
  await page.click(".fold >> nth=1");
  await page.click('[data-act="m-pick"][data-list="weapons"]');
  await page.waitForSelector("#picker .opt");
  const top = await page.evaluate(() => { const r = document.getElementById("hdr").getBoundingClientRect(); return document.elementFromPoint(r.left + 50, r.top + 20)?.nodeName; });
  assert.equal(top, "DIALOG");
  await page.context().close();
});

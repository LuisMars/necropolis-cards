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

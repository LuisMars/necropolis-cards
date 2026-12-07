/**
 * Browser tests for the UX port: undo, picker order and effect line, folded
 * stat rows, phone jump row, first-visit covenant buttons, phone header tabs.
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
const LINK = "c1;pl0,a1,tc2,tb6,sn0,sn3,sn1,sb3,sb1;pm4,a1,ewm8;pm3,a1,ewm1;pm1,a1,ewm4,ea0;pm1,a1,ewm4,ea0;pm5,a1,twu8,ewm8";
const PHONE = { width: 390, height: 800 };

let server, browser, ctx;
before(async () => {
  server = spawn("python3", ["web/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(URL_)).ok) break; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  browser = await chromium.launch();
});
after(async () => { await ctx?.close(); await browser?.close(); server?.kill(); });

async function open(viewport) {
  await ctx?.close();
  ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  await page.goto(URL_);
  await page.waitForFunction(() => document.querySelector("#bd-body > *"));
  return page;
}
async function importLink(page, link = LINK, expand = true) {
  await page.click('nav.tabs a[data-dest="gatherings"]');
  if (await page.isHidden("#bd-import-panel")) {
    if (await page.isVisible("#bd-more") && await page.isHidden("#bd-import")) await page.click("#bd-more > summary");
    await page.locator('#bd-import:visible, #bd-body [data-act="import"]').first().click();
  }
  await page.fill("#json-in", link);
  await page.click("#load-warband-btn");
  await page.waitForSelector(".bd-bar");
  if (expand) await expandAll(page);
}
/** Models start folded; the old all-open view is the "Expand all" action. */
async function expandAll(page) {
  const b = page.locator('[data-act="fold-all"]');
  if (await b.count() && /Expand all/.test(await b.textContent())) { await b.click(); await page.waitForTimeout(100); }
}
const box = (page, sel) => page.locator(sel).first().boundingBox();
const overlaps = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
/** Classes of the visible fixed or sticky bars (wider than 60% of the viewport, 20-120 px tall). */
const stuckBars = (page) => page.evaluate(() => [...document.querySelectorAll("body *")]
  .filter(e => ["fixed", "sticky"].includes(getComputedStyle(e).position) && !e.closest("section.tab:not(.active)") && e.offsetHeight > 20 && e.offsetHeight < 120 && e.offsetWidth > innerWidth * 0.6 && !e.closest("[hidden]"))
  .map(e => e.className.split(" ")[0]));
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("undo: the button and Ctrl+Z take back a removed model", async () => {
  const page = await open({ width: 1280, height: 900 });
  await importLink(page);
  assert.equal(await page.locator('[data-act="undo"]').count(), 0, "no Undo before any edit");
  const n = () => page.locator(".bd-nav-model").count();
  const start = await n();
  await page.locator('[data-act="m-menu"]').last().click();
  await page.locator('[data-act="m-remove"]').last().click();
  await page.click('dialog.nc-dialog[open] [data-nd="ok"]');
  await page.waitForTimeout(150);
  assert.equal(await n(), start - 1);
  await page.click('[data-act="undo"]');
  assert.equal(await n(), start);
  await page.locator('[data-act="m-menu"]').last().click();
  await page.locator('[data-act="m-remove"]').last().click();
  await page.click('dialog.nc-dialog[open] [data-nd="ok"]');
  await page.waitForTimeout(150);
  assert.equal(await n(), start - 1);
  await page.locator("body").click({ position: { x: 2, y: 2 } });
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(150);
  assert.equal(await n(), start);
});

test("picker: rows that would break a rule come last; the effect line speaks", async () => {
  const page = await open({ width: 1280, height: 900 });
  await importLink(page);
  await page.locator('[data-act="m-pick"][data-list="weapons"]').first().click();
  await page.waitForSelector("dialog.bd-picker[open] .bd-picker-row");
  const titles = await page.locator(".bd-picker-group-title").allTextContents();
  if (titles.length > 1) assert.match(titles.at(-1), /break/i, "the rule-breaking group is last");
  await page.locator(".bd-picker-row").first().hover();
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(100);
  const fx = (await page.textContent(".bd-picker-effect")).trim();
  assert.ok(fx.length > 0, "the effect line says what adding does");
});

test("folded rows: five stats and the cost fit at 390 px", async () => {
  const page = await open(PHONE);
  await importLink(page);
  if (!(await page.locator("button.bd-fold.folded .bd-fold-stat").count())) {
    await page.locator('button.bd-fold[data-act="fold"]').first().click();
  }
  const folded = page.locator("button.bd-fold.folded").filter({ has: page.locator(".bd-fold-stats") }).first();
  assert.equal(await folded.locator(".bd-fold-stat").count(), 5);
  assert.ok(await folded.locator(".bd-fold-cost").isVisible());
  assert.ok(await noSideways(page), "no sideways overflow");
  const fb = await folded.boundingBox();
  assert.ok(fb.x >= 0 && fb.x + fb.width <= PHONE.width + 1);
});

test("phone: jump row is one line in the page flow; the header is the only bar that stays", async () => {
  const page = await open(PHONE);
  await importLink(page);
  const side = await box(page, ".bd-nav-list");
  assert.ok(side && side.height < 80, "jump row is one slim line: " + JSON.stringify(side));
  assert.deepEqual(await stuckBars(page), ["app"]);
  await page.evaluate(() => window.scrollTo(0, 1800));
  await page.waitForTimeout(150);
  assert.deepEqual(await stuckBars(page), ["app"]);
  const h = await box(page, "header.app");
  assert.ok(h.y >= 0 && h.y < 2 && h.height <= 52, `header stays on top: ${JSON.stringify(h)}`);
});

test("first visit: covenant buttons and one Start button", async () => {
  const page = await open(PHONE);
  await page.click('nav.tabs a[data-dest="gatherings"]');
  const choices = page.locator(".bd-cov-choice");
  assert.ok(await choices.count() >= 5);
  assert.equal(await page.locator('[data-act="start-first"]').count(), 1);
  await choices.first().click();
  assert.equal(await page.locator('.bd-cov-choice[aria-pressed="true"]').count(), 1);
  assert.equal(await page.locator("h2.bd-first-title").count(), 1);
  assert.equal(await page.locator('[data-act="load-sample"]').count(), 1);
  assert.ok(await page.locator(".bd-cov-choice i").count() >= 3, "each covenant shows its keyword");
  await page.click('[data-act="start-first"]');
  await page.waitForSelector(".bd-bar");
  // Start opens the leader list straight away.
  await page.waitForSelector('.nc-select-trigger[data-fid="add-model"][aria-expanded="true"]');
});

test("phone: one slim header line that holds the totals; no bottom band; update notice at the foot", async () => {
  const page = await open(PHONE);
  const h = await box(page, "header.app"), nav = await box(page, "nav.tabs");
  assert.ok(h.height <= 52, `header is one slim line, ${h.height} px`);
  assert.ok(nav.y >= 0 && nav.y + nav.height <= h.y + h.height + 1, "tabs sit inside the header");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("nav.tabs")).position), "static");
  await importLink(page);
  const h2 = await box(page, "header.app"), sum = await box(page, "#hdr-sum .bd-bar");
  assert.ok(h2.height <= 52, `header with totals is still one line, ${h2.height} px`);
  assert.ok(sum.y >= h2.y && sum.y + sum.height <= h2.y + h2.height + 1, "totals sit inside the header");
  assert.ok(await noSideways(page));
  await page.evaluate(() => window.scrollTo(0, 400));
  assert.equal(await page.locator("section.bd-bar:visible").count(), 1);
  await page.evaluate(() => { document.getElementById("nc-update").hidden = false; });
  const up = await box(page, "#nc-update");
  assert.ok(up.y + up.height <= PHONE.height && up.y > PHONE.height / 2, `update notice at the foot ${JSON.stringify(up)}`);
});

test("phone: the open tab is scrolled into view when the strip overflows", async () => {
  const page = await open({ width: 320, height: 700 });
  await page.click('nav.tabs a[data-dest="cards"]');
  await page.waitForTimeout(150);
  const r = await page.evaluate(() => {
    const n = document.querySelector("nav.tabs"), a = n.querySelector(".nav-item.active").getBoundingClientRect(), b = n.getBoundingClientRect();
    return { l: a.left - b.left, r: a.right - b.right };
  });
  assert.ok(r.l >= -1 && r.r <= 1, JSON.stringify(r));
});

test("phone: the legal footer ends at the page foot with no reserved bar space", async () => {
  const page = await open(PHONE);
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(250);
  }
  const f = await box(page, "footer.app-foot");
  assert.ok(f.y + f.height <= PHONE.height + 1, "footer fully visible at the end");
  const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("footer.app-foot")).paddingBottom));
  assert.ok(pad < 40, `footer bottom padding ${pad}`);
});

test("Spanish roster list at 390 px: the sheet is scaled to the screen and the summary bar doesn't overlap", async () => {
  const page = await open(PHONE);
  await importLink(page);
  await page.evaluate(() => { const e = document.getElementById("lang-select"); e.value = "es"; e.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.goto(`${URL_}#gatherings/roster/list`);
  await page.waitForSelector(".cl-page");
  await page.waitForTimeout(400);
  const sheet = await box(page, ".cl-page");
  assert.ok(sheet.x >= 0 && sheet.x + sheet.width <= PHONE.width + 1, `sheet ${JSON.stringify(sheet)} is cut off`);
  assert.ok(await noSideways(page));
  const th = await page.locator(".cl-table thead th").evaluateAll(els => els.map(e => e.getBoundingClientRect().height));
  assert.ok(th.every(h => h === th[0]), "a column header wraps");
  const kids = await page.locator(".bd-bar-row > *").evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
  for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) assert.ok(!overlaps(kids[i], kids[j]), `summary bar items ${i} and ${j} overlap`);
});

for (const vp of [{ width: 390, height: 800 }, { width: 1280, height: 900 }]) {
  test(`covenant change: the notice names the keyword change, fits at ${vp.width} px, and Undo restores it`, async () => {
    const page = await open(vp);
    await importLink(page);
    const keyword = () => page.locator("[id^=bd-model-] .bd-affinity-forced").first().innerText();
    // Make the leader a Revenant under Cairn-born (Bone), as an old save would hold it.
    await page.evaluate(() => {
      const k = "necropolis-builder-gatherings-v1";
      const d = JSON.parse(localStorage.getItem(k));
      d.gatherings[d.current].models[0].profile = "leaders/revenant";
      localStorage.setItem(k, JSON.stringify(d));
      localStorage.removeItem("necropolis-builder-drafts-v1");
    });
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#bd-body > *"));
    await expandAll(page);
    assert.match(await keyword(), /Bone/);
    const hp = () => page.locator("[id^=bd-model-]").first().innerText();
    const before = await hp();
    await page.click('[data-act="sheet-open"]');
    await page.click('dialog.bd-gsheet [data-cov="covenants/the-crescent-of-mourn"]');
    await page.waitForTimeout(300);
    await page.click('dialog.bd-gsheet .bd-picker-choices [data-act="sheet-close"]');
    assert.match(await keyword(), /Plasm/);
    const status = page.locator(".nc-toast");
    await status.waitFor({ state: "visible" });
    const text = await status.innerText();
    assert.match(text, /^The covenant changed the keyword of Revenant: Bone → Plasm \(Violence 5 → 6, HP 17 → 15\), mana moved[\s\S]*You can undo it\./);
    const sb = await status.boundingBox();
    assert.ok(sb.x >= 0 && sb.x + sb.width <= vp.width + 1, `status box ${JSON.stringify(sb)} overflows`);
    assert.ok(await noSideways(page), "page scrolls sideways");
    await status.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `/tmp/claude-1000/s/533103347705/scratchpad/shots/cov-${vp.width}.png` });
    await page.click('.nc-toast button');
    await page.waitForTimeout(200);
    assert.match(await keyword(), /Bone/);
    assert.equal(await hp(), before, "HP and mana are back");
  });
}

/* L5, L6 and the bar: the list is on the first screen, a folded model is a
   row of at most 88 px, the bar's first cell is the figure over a label.
   Measured on a normal gathering and on the over-budget link. */
const NORMAL = "c1;pl0,a1,tc2,tb6,sn0,sn3,sn1,sb3,sb1;pm4,a1,ewm8;pm3,a1,ewm1;pm1,a1,ewm4,ea0";
for (const [vp, top] of [[{ width: 390, height: 800 }, 240], [{ width: 360, height: 800 }, 240], [{ width: 1280, height: 900 }, 260]]) {
  for (const [name, link] of [["normal", NORMAL], ["over budget", LINK]]) {
    test(`visibility: first model, folded rows and the bar, ${name} gathering at ${vp.width} px`, async () => {
      const page = await open(vp);
      await importLink(page, link, false);
      await page.evaluate(() => scrollTo(0, 0));
      const m = await page.evaluate(() => {
        const cards = [...document.querySelectorAll("section.bd-model")];
        const bar = document.querySelector(".bd-bar-fig");
        const lh = parseFloat(getComputedStyle(bar).lineHeight) || 16;
        return { first: Math.round(cards[0].getBoundingClientRect().top + scrollY), heights: cards.map(c => Math.round(c.getBoundingClientRect().height)),
          barLines: Math.round(bar.getBoundingClientRect().height / lh) + (document.querySelector(".bd-bar-over") ? Math.round(document.querySelector(".bd-bar-over").getBoundingClientRect().height / lh) : 0), barText: bar.closest(".bd-bar-cost").innerText.replace(/\s+/g, " ") };
      });
      assert.ok(m.first <= top, `first model top ${m.first} > ${top}`);
      assert.ok(m.heights.every(h => h <= 88), `folded rows ${m.heights} > 88`);
      assert.ok(m.barLines <= 2 && m.barLines >= 1, `the bar's first cell is ${m.barLines} lines: ${m.barText}`);
      assert.ok(await noSideways(page), "no sideways overflow");
    });
  }
}

test("visibility: the roster page preview starts within 340 px at 1280", async () => {
  const page = await open({ width: 1280, height: 900 });
  await importLink(page, LINK, false);
  await page.click('[data-act="view"][data-view="roster"]');
  await page.waitForSelector(".wb-page");
  await page.evaluate(() => scrollTo(0, 0));
  const top = await page.evaluate(() => Math.round(document.querySelector(".wb-page").getBoundingClientRect().top + scrollY));
  assert.ok(top <= 340, `roster page preview starts at ${top}`);
});

test("visibility: Spanish at 360 px keeps the bar cell to two lines and the first model on screen", async () => {
  const page = await open({ width: 360, height: 800 });
  await importLink(page, LINK, false);
  await page.evaluate(() => { const e = document.getElementById("lang-select"); e.value = "es"; e.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(400);
  await page.evaluate(() => scrollTo(0, 0));
  const m = await page.evaluate(() => {
    const bar = document.querySelector(".bd-bar-fig");
    return { first: Math.round(document.querySelector("section.bd-model").getBoundingClientRect().top + scrollY),
      lines: Math.round(bar.getBoundingClientRect().height / (parseFloat(getComputedStyle(bar).lineHeight) || 16)) + Math.round(document.querySelector(".bd-bar-over").getBoundingClientRect().height / (parseFloat(getComputedStyle(bar).lineHeight) || 16)),
      heights: [...document.querySelectorAll("section.bd-model")].map(c => Math.round(c.getBoundingClientRect().height)) };
  });
  assert.ok(m.first <= 300, `Spanish first model top ${m.first}`);
  assert.ok(m.lines <= 2, `Spanish bar cell is ${m.lines} lines`);
  assert.ok(m.heights.every(h => h <= 88), `Spanish folded rows ${m.heights}`);
  assert.ok(await noSideways(page));
});

test("phone Play: no sideways scroll at 360 and 390, 44 px targets", async () => {
  for (const width of [360, 390]) {
    const page = await open({ width, height: 800 });
    await importLink(page);
    await page.click('[data-act="view"][data-view="play"]');
    await page.waitForSelector(".bd-play-row");
    const wide = await page.evaluate(() => {
      const d = document.documentElement;
      const out = [...document.querySelectorAll("#bd-body .bd-play-row *, #bd-body .bd-play-mana *")]
        .filter(el => el.getBoundingClientRect().right > d.clientWidth + 0.5).map(el => el.className || el.tagName);
      return { sw: d.scrollWidth, cw: d.clientWidth, out: out.slice(0, 5) };
    });
    assert.ok(wide.sw <= wide.cw, `${width}px: scrollWidth ${wide.sw} > ${wide.cw} (${wide.out})`);
    assert.deepEqual(wide.out, [], `${width}px: clipped ${wide.out}`);
    const small = await page.evaluate(() => [...document.querySelectorAll("#bd-body .bd-play-btn")]
      .filter(b => b.offsetParent && (b.getBoundingClientRect().width < 43.5 || b.getBoundingClientRect().height < 43.5))
      .map(b => `${b.dataset.act || b.className} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`));
    assert.deepEqual(small, [], `${width}px small targets`);
  }
});

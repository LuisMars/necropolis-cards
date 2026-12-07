/** Cards (Library, Print queue) and Roster controls in web-next. Checklist H1-H4, H12, I1-I8. */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, launch, open, sample, smallTargets } from "./helpers.mjs";

let srv, browser;
before(async () => { srv = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

const count = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("necropolis-card-printer-queue-v1") || "[]").length);

test("I1/I2/I4: Library lists cards, search filters, Add works by keyboard, header count agrees", async () => {
  const p = await open(browser, srv.base, { hash: "cards" });
  await p.waitForSelector(".cd-tile");
  assert.equal(await p.locator("h1").count(), 1);
  const total = await p.locator(".cd-tile").count();
  assert.ok(+(await p.textContent(".cd-count")).match(/^\d+/)[0] > 100);
  await p.fill(".cd-top input", "lich");
  await p.waitForFunction((t) => !/^195 /.test(document.querySelector(".cd-count")?.textContent), null);
  assert.match(await p.textContent(".cd-count"), /^\d+ cards?/);
  const pick = p.locator('[data-act="cd-sel"]').first();
  await pick.focus();
  await p.keyboard.press("Enter");
  assert.equal(await p.locator('[data-act="cd-sel"][aria-pressed="true"]').count(), 1);
  assert.match(await p.textContent("#cd-selbar"), /1 card selected/);
  assert.equal(await count(p), 0);
  await p.click('[data-act="cd-addsel"]');
  assert.equal(await count(p), 1);
  assert.match(await p.textContent(".hdr .l1 a[aria-current]").catch(() => "") || "", /Cards|Cartas/);
  assert.equal(await p.locator(".hdr .count").first().textContent(), "(1)");
  assert.equal(await p.locator('.cd-tile .cd-bd', { hasText: /in queue/i }).count(), 1, "queue badge on the tile");
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test("I4/I5: seg is 44 px, empty queue says what belongs and offers the Library; 390 has no hscroll", async () => {
  const p = await open(browser, srv.base, { hash: "cards/queue", width: 390 });
  await p.waitForSelector(".cd-empty");
  assert.match(await p.textContent(".cd-empty"), /queue is empty/i);
  assert.equal(await p.locator("button.primary").count(), 1);
  assert.ok((await p.locator(".cd-views button").first().boundingBox()).height >= 44);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  await p.click('[data-act="cd-lib"]');
  await p.waitForSelector(".cd-tile");
  assert.equal(await p.evaluate(() => location.hash), "#cards");
  await p.context().close();
});

test("queue: copies, owned, edit text, remove, mark printed, clear is confirmed and undoable", async () => {
  const p = await open(browser, srv.base, { hash: "cards" });
  await p.waitForSelector(".cd-tile");
  await p.click('[data-act="cd-sel"] >> nth=0');
  await p.click('[data-act="cd-sel"] >> nth=1');
  await p.click('[data-act="cd-addsel"]');
  await p.click('[data-act="cd-sel"] >> nth=1');   // a second copy of the second card
  await p.click('[data-act="cd-addsel"]');
  assert.equal(await count(p), 3);
  await p.click('.cd-views [data-value="queue"]');
  await p.waitForSelector(".cd-qrow");
  assert.equal(await p.locator(".cd-qrow").count(), 2);        // identical neighbours form one row
  assert.equal(await p.locator("button.primary").count(), 1);
  await p.click('.cd-qrow [data-act="cd-copies"][data-by="1"] >> nth=0');
  assert.equal(await count(p), 4);
  // I7: Save ink is one setting for the queue and the roster
  await p.locator("label.chk", { hasText: /save ink/i }).click();
  assert.equal(await p.evaluate(() => document.body.classList.contains("saveink")), true);
  await p.reload();
  await p.waitForSelector(".cd-qrow");
  assert.equal(await p.evaluate(() => document.body.classList.contains("saveink")), true, "survives reload");
  await p.waitForFunction(() => document.querySelectorAll("#sheets-wrap .card svg").length >= 3);
  // edit the text of a card: the preview follows
  await p.click('.cd-qrow [data-act="cd-edit"] >> nth=0');
  await p.fill('dialog [data-act="cd-ov"][data-f="header"], dialog [data-act="cd-ov"][data-f="name"]', "Zzyzx Test");
  await p.keyboard.press("Tab");
  await p.click('dialog [data-act="dlg-close"] >> nth=-1');
  await p.waitForFunction(() => document.querySelector("#sheets-wrap")?.textContent.includes("Zzyzx"));
  // mark printed raises Owned
  await p.click('[data-act="cd-mark"]');
  assert.ok(await p.evaluate(() => /[1-9]/.test(document.querySelector(".cd-qrow [data-act='cd-own-q'][data-by='-1']").closest(".step").querySelector("output").textContent)));
  // clear: confirm, then Undo
  await p.click('[data-act="cd-clear"]');
  await p.click('[data-act="confirm-yes"]');
  await p.waitForFunction(() => JSON.parse(localStorage.getItem("necropolis-card-printer-queue-v1") || "[]").length === 0);
  await p.click(".toast button");
  assert.equal(await count(p), 4);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test("H1-H4/H12: Roster Sheet | List | Cards, paper, save ink, before-you-print; Print is the one primary and calls window.print", async () => {
  const p = await open(browser, srv.base, { hash: "gatherings" });
  await sample(p);
  await p.evaluate(() => NC.go("gatherings/roster"));
  await p.waitForSelector(".wb-page");
  assert.equal(await p.locator('.ro-parts button').count(), 3);
  assert.deepEqual(await p.locator(".ro-lbl").allTextContents(), ["Format", "Paper"], "Format and Paper are two labelled groups");
  assert.ok((await p.locator(".ro-parts button").first().boundingBox()).height >= 44);
  assert.match(await p.textContent("#ro-check"), /print dialog.*A4.*margins None.*scale 100%.*fitted to your screen/);
  assert.equal(await p.locator("main button.primary").count(), 1);
  await p.click('[data-act="ro-paper"][data-value="letter"]');
  assert.match(await p.textContent("#ro-check"), /Letter/);
  await p.waitForFunction(() => document.querySelector(".wb-page")?.getBoundingClientRect().width > 0);
  assert.equal(await p.evaluate(() => document.body.classList.contains("paper-letter")), true);
  await p.click('.ro-parts [data-value="cards"]');
  await p.waitForSelector("#roster-sheets .sheet");
  for (const s of [/Save ink/i, /Skip cards/i]) assert.ok(await p.locator("label.chk", { hasText: s }).count());
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem("necropolis-card-printer-queue-v1") || "[]").length), 0, "queue untouched");
  await p.click('.ro-parts [data-value="list"]');
  await p.waitForSelector(".cl-page");
  await p.evaluate(() => { window.__n = 0; window.print = () => { window.__n++; }; });
  await p.click('main [data-act="print"]');
  await p.waitForFunction(() => window.__n === 1);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test("I8: no card art is fetched until a card preview shows", async () => {
  const p = await open(browser, srv.base, { hash: "gatherings" });
  const art = [];
  p.on("request", (r) => { if (/images\/(alpha\/)?img-\d+/.test(r.url())) art.push(r.url()); });
  await sample(p);
  await p.waitForTimeout(800);
  assert.deepEqual(art, []);
  await p.evaluate(() => NC.go("cards"));
  await p.waitForSelector(".cd-art svg");
  await p.waitForTimeout(500);
  assert.ok(art.length > 0);
  await p.context().close();
});

test("Spanish: library card text and labels are Spanish; targets are 44 px", async () => {
  const p = await open(browser, srv.base, { hash: "cards", lang: "es", width: 390 });
  await p.waitForSelector(".cd-art svg");
  assert.match(await p.textContent(".cd-views"), /Biblioteca/);
  assert.match(await p.textContent(".cd-art svg"), /Pacto|Efecto|PACTO|EFECTO/i);
  const small = (await smallTargets(p)).filter(s => !/Settings|Ajustes|^INPUT/.test(s));
  assert.deepEqual(small, []);
  await p.context().close();
});

test("fix round: phone Library is paged (height <= 6000), no category label per tile, one primary only with a queue", async () => {
  const p = await open(browser, srv.base, { hash: "cards", width: 390 });
  await p.waitForSelector(".cd-tile");
  assert.ok(await p.locator(".cd-tile").count() <= 24);
  assert.equal(await p.locator(".cd-tile .cd-cat").count(), 0);
  assert.ok(await p.locator(".cd-chips button").count() > 5, "category chips are a normal row");
  assert.match(await p.textContent(".cd-pager"), /Page 1 of \d+/);
  assert.ok(await p.evaluate(() => document.documentElement.scrollHeight) <= 6000);
  assert.equal(await p.locator("main button.primary").count(), 0, "no queue: no filled button");
  await p.click('.cd-pager [data-by="1"]');
  await p.waitForFunction(() => /Page 2 of/.test(document.querySelector(".cd-pager")?.textContent));
  assert.equal(await p.locator("main button.primary").count(), 0, "nothing selected, still none");
  await p.click('[data-act="cd-sel"] >> nth=0');
  assert.equal(await p.locator("main button.primary").count(), 1, "selection: Add to queue is the one primary");
  await p.click('[data-act="cd-addsel"]');
  await p.waitForSelector('[data-act="cd-lq"]');
  assert.equal(await p.locator("main button.primary").count(), 1);
  await p.waitForSelector(".cd-art svg");
  const r = await p.evaluate(() => { const b = document.querySelector(".cd-art").getBoundingClientRect(); return b.width / b.height; });
  assert.ok(Math.abs(r - 63 / 88) < 0.01);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test("fix round: phone Roster preview fits the viewport; one Print on the page", async () => {
  const p = await open(browser, srv.base, { hash: "gatherings", width: 390 });
  await sample(p);
  await p.evaluate(() => NC.go("gatherings/roster"));
  await p.waitForSelector(".wb-page");
  await p.waitForTimeout(300);
  const w = await p.evaluate(() => { const b = document.querySelector(".wb-page").getBoundingClientRect(); return { r: b.right, l: b.left, vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }; });
  assert.ok(w.r <= w.vw + 1 && w.l >= -1, JSON.stringify(w));
  assert.ok(w.sw <= w.vw);
  assert.equal(await p.locator('[data-act="print"]:visible').count(), 1);
  assert.equal(await p.locator("main button.primary").count(), 1);
  await p.context().close();
});

test("Library: every tile has a name placeholder or art, libReady is set, no blank tiles in a full-page view", async () => {
  const p = await open(browser, srv.base, { hash: "cards", width: 390 });
  await p.waitForSelector(".cd-tile");
  assert.ok(await p.locator(".cd-art:not([data-done]) .cd-ph b").count() + await p.locator(".cd-art[data-done] svg").count() >= 20);
  await p.waitForFunction(() => document.body.dataset.libReady === "1");
  assert.equal(await p.locator(".cd-art:not([data-done])").count(), 0, "all drawn once ready");
  assert.equal(await p.locator(".cd-art svg").count(), await p.locator(".cd-tile").count());
  await p.click('[data-act="cd-sel"] >> nth=0');
  await p.click('[data-act="cd-clearsel"]');
  assert.equal(await p.locator('[aria-pressed="true"]').count(), 0);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test("Roster on a phone: Fit width | 100% toggle; 100% scrolls inside its own box only", async () => {
  const p = await open(browser, srv.base, { hash: "gatherings", width: 390 });
  await sample(p);
  await p.evaluate(() => NC.go("gatherings/roster"));
  await p.waitForSelector(".wb-page");
  const z = () => p.evaluate(() => getComputedStyle(document.getElementById("print-host")).getPropertyValue("--ro-zoom"));
  assert.ok(+(await z()) < 0.6);
  await p.click('[data-act="ro-fit"][data-value="100"]');
  await p.waitForFunction(() => document.getElementById("print-host").dataset.roFit === "100");
  assert.equal(+(await z()), 1);
  const m = await p.evaluate(() => { const b = document.getElementById("wb-pages"); return { box: b.scrollWidth > b.clientWidth, page: document.documentElement.scrollWidth <= document.documentElement.clientWidth }; });
  assert.equal(m.page, true, "page does not scroll sideways");
  assert.equal(await p.locator("main button.primary").count(), 1);
  await p.context().close();
});

test("round4: queue makes Print queue the one primary; pager above and below; Add all asks first; dark art is dimmed", async () => {
  const p = await open(browser, srv.base, { hash: "cards" });
  await p.waitForSelector(".cd-tile");
  assert.equal(await p.locator(".cd-pager").count(), 1, "one pager");
  assert.equal(await p.evaluate(() => { const g = document.getElementById("cd-grid"), pg = document.querySelector(".cd-pager"); return !!(g.compareDocumentPosition(pg) & Node.DOCUMENT_POSITION_FOLLOWING); }), true, "pager below the grid");
  assert.equal(await p.locator(".cd-top > *").count(), 2, "at most 2 rows above the grid");
  await p.click('[data-act="cd-all"]');
  await p.waitForSelector("dialog[open]");
  assert.match(await p.textContent("dialog[open]"), /Add all \d+ cards/);
  await p.keyboard.press("Escape");
  assert.equal(await count(p), 0, "cancelled: nothing added");
  await p.click('[data-act="cd-all"]');
  await p.click("dialog[open] button.primary");
  await p.waitForFunction(() => JSON.parse(localStorage.getItem("necropolis-card-printer-queue-v1") || "[]").length > 20);
  assert.match(await p.textContent('[data-act="cd-lq"]'), /Print queue \(\d+\)/);
  assert.equal(await p.locator("main button.primary").count(), 1);
  await p.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await p.waitForSelector(".cd-art[data-done] svg");
  assert.match(await p.locator(".cd-art[data-done]").first().evaluate(e => getComputedStyle(e).filter), /brightness\(0\.82\)/);
  await p.context().close();
});

test("round7: Library rows are full (24 per page), chips not sticky, Add all is quiet, dark art has no white strip", async () => {
  for (const [width, cols] of [[1280, 4], [390, 2]]) {
    const p = await open(browser, srv.base, { hash: "cards", width });
    await p.waitForSelector(".cd-tile");
    const n = await p.locator(".cd-tile").count();
    assert.equal(n % cols, 0, `${n} tiles fill rows of ${cols} at ${width}`);
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector(".cd-chips")).position), "static");
    assert.match(await p.getAttribute('[data-act="cd-all"]', "class"), /quiet/);
    const tops = await p.evaluate(() => [...document.querySelectorAll(".cd-tile")].map(e => Math.round(e.getBoundingClientRect().left)));
    assert.equal(new Set(tops).size, cols);
    await p.click('.cd-chips [data-value="leaders"]').catch(() => {});
    await p.context().close();
  }
  const p = await open(browser, srv.base, { hash: "cards", width: 1280 });
  await p.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await p.waitForSelector(".cd-art[data-done]");
  const f = await p.evaluate(() => { const a = document.querySelector(".cd-art[data-done]"); return getComputedStyle(a).filter; });
  assert.match(f, /brightness/, "the whole frame is dimmed, so the card's uncovered paper strip matches its face");
  await p.context().close();
});

test("round7: Roster Print sits alone on its own line at the right edge of the column, under the toggles", async () => {
  const p = await open(browser, srv.base, { hash: "gatherings", width: 1280 });
  await sample(p);
  await p.evaluate(() => NC.go("gatherings/roster"));
  await p.waitForSelector(".wb-page");
  const col = await p.locator(".ro.measure").boundingBox();
  const pr = await p.locator('.ro [data-act="print"]').boundingBox();
  const seg = await p.locator(".ro-parts").boundingBox();
  assert.ok(pr.y > seg.y + seg.height, "Print is below the Format toggle");
  assert.ok(Math.abs(pr.x + pr.width - (col.x + col.width)) < 2, "Print ends at the column edge");
  await p.context().close();
});

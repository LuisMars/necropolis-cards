/**
 * Browser tests for the Builder: the page as a player uses it, in headless
 * Chromium, against the real site served by web/serve.py.
 *
 *   python3 web/bundle.py && npm install && npx playwright install chromium
 *   npm run test:ui
 *
 * Each test starts from an empty browser profile.
 */

import { test, before, after } from "node:test";
import { freePort } from "./free-port.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PORT = Number(process.env.NC_TEST_PORT) || await freePort();   // NC_TEST_PORT: when another session holds 8765
const URL_ = `http://localhost:${PORT}/`;
const LINK = "c1;pl0,a1,tc2,tb6,sn0,sn3,sn1,sb3,sb1;pm4,a1,ewm8;pm3,a1,ewm1;pm1,a1,ewm4,ea0;pm1,a1,ewm4,ea0;pm5,a1,twu8,ewm8";

let server, browser, lastContext;
const nativeDialogs = [];   // browser alert/confirm calls: the app should make none

before(async () => {
  server = spawn("python3", ["web/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(URL_)).ok) break; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close(); server?.kill();
  assert.deepEqual(nativeDialogs, [], "the app fired a native alert/confirm");
});

/** A fresh page on the site; collects page errors, accepts confirm dialogs. */
async function open() {
  await lastContext?.close();     // one page at a time: the suite is long
  lastContext = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await lastContext.newPage();
  // The redraw after an edit runs on the next tick: a click that returns at once can be read before it.
  const click = page.click.bind(page);
  page.click = async (...args) => { const r = await click(...args); await page.waitForTimeout(60); return r; };
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("dialog", d => { nativeDialogs.push(d.message()); d.accept(); });
  await page.goto(URL_);
  await ready(page);
  return { page, errors };
}
/** Accept the themed confirm (it replaced the browser's). */
const confirmOk = (page) => page.click('dialog.nc-dialog[open] [data-nd="ok"]');
/** The data is in and the Builder has drawn (it draws on every route). */
const ready = (page) => page.waitForFunction(() => document.querySelector("#bd-body > *"));
/** Follow a header destination link: "gatherings" or "cards". */
const go = (page, dest) => page.click(`nav.tabs a[data-dest="${dest}"]`);
/** Open the Import panel on the Gatherings page (unless it's open). */
async function openImport(page) {
  await go(page, "gatherings");
  if (await page.isHidden("#bd-import-panel")) {
    if (await page.isVisible("#bd-more") && await page.isHidden("#bd-import")) await page.click("#bd-more > summary");
    await page.locator('#bd-import:visible, #bd-body [data-act="import"]').first().click();
  }
}
async function importLink(page) {
  await openImport(page);
  await page.fill("#json-in", LINK);
  await page.click("#load-warband-btn");
  await page.waitForTimeout(300);
  await expandAll(page);
}
/** Models start folded; the old all-open view is the "Expand all" action. */
async function expandAll(page) {
  const b = page.locator('[data-act="fold-all"]');
  if (await b.count() && /Expand all/.test(await b.textContent())) { await b.click(); await page.waitForTimeout(100); }
}
/** Add an item through a list's "+ Add …" picker, then close it. */
async function pick(page, uid, list, value) {
  await page.click(`[data-act="m-pick"][data-uid="${uid}"][data-list="${list}"]`);
  await page.click(`dialog.bd-picker[open] .bd-picker-row[data-value="${value}"]`);
  await page.waitForTimeout(150);
  await page.click('dialog.bd-picker [data-pk="close"].primary');
}
/** "Already built? Start its campaign" lives in the Edit gathering sheet. */
async function startBuilt(page) {
  await page.click('[data-act="sheet-open"]');
  await page.click('dialog.bd-gsheet [data-act="start-built"]');
}
const text = async (page, sel) => ((await page.textContent(sel)) || "").replace(/\s+/g, " ").trim();

test("an imported link shows its models, cost and warnings", async () => {
  const { page, errors } = await open();
  await importLink(page);
  assert.equal(await page.locator(".bd-model").count(), 6);
  assert.match(await text(page, ".bd-ghead"), /1 problem/);          // one line with the count
  await page.click('.bd-ghead [data-act="own-warn"]');                 // opens the list
  assert.match(await text(page, ".bd-ghead"), /345 obols spent of the 300 for the first build/);
  assert.ok(!(await text(page, "#bd-model-m1")).includes("Mana points split"));   // locked mana is prefilled
  assert.deepEqual(errors, []);
});

test("importing the same warband again opens it instead of copying it", async () => {
  const { page } = await open();
  await importLink(page);
  await importLink(page);
  assert.equal(await page.evaluate(() =>
    JSON.parse(localStorage.getItem("necropolis-builder-gatherings-v1")).order.length), 1);
  assert.match(await text(page, "#match-list"), /Already saved as/);
});

test("drafts: changes wait for Save, Discard puts them back", async () => {
  const { page } = await open();
  await importLink(page);
  assert.equal(await page.isVisible(".bd-draft"), false);         // an import is saved already

  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  assert.ok(await page.isVisible(".bd-draft"));
  assert.match(await text(page, "#bd-model-m3 .bd-lists"), /Heavy Armour/);
  await page.click('[data-act="discard"]');
  await confirmOk(page);
  await page.waitForTimeout(100);
  assert.doesNotMatch(await text(page, "#bd-model-m3 .bd-lists"), /Heavy Armour/);

  await page.fill('[data-act="name"]', "The Faithful of Bone");
  await page.press('[data-act="name"]', "Tab");
  await page.waitForTimeout(100);
  await page.click('[data-act="save"]');
  await page.reload();
  await ready(page);
  await go(page, "gatherings");
  assert.equal(await page.inputValue(".bd-gname"), "The Faithful of Bone");
  assert.equal(await page.isVisible(".bd-draft"), false);
});

test("campaign: an undone ambition takes its treasure back", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.selectOption('[data-act="amb-add"]', "ambitions/scour-the-lands");
  for (let i = 0; i < 2; i++) await page.click('[data-act="amb-tick"][data-key="ambitions/scour-the-lands"][data-step="1"]');
  await page.click('[data-act="amb-complete"]');
  await page.selectOption('[data-act="t-pick"]', "minor-treasures/mana-bottle");
  await page.click('[data-act="t-take"]');
  await page.waitForTimeout(100);
  const chips = () => page.locator('details[data-fold="treasures"] .bd-item').allTextContents();
  assert.match((await chips()).join(" "), /Mana Bottle/);

  await page.click('[data-act="amb-undo"]');
  await page.waitForTimeout(100);
  assert.deepEqual(await chips(), []);
  assert.deepEqual(errors, []);
});

test("after-battle sequence: rewards and the log entry", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.click('[data-act="ab-open"]');
  await page.selectOption('[data-field="result"]', "loss");
  await page.click('[data-act="ab-step"][data-by="1"]');     // maladies: leader not Shattered
  await page.click('[data-act="ab-step"][data-by="1"]');     // victory rewards
  await page.fill("#ab-d1", "3");
  await page.fill("#ab-d2", "4");
  await page.click('[data-act="ab-apply-rewards"]');
  await page.waitForTimeout(100);
  assert.match(await text(page, ".bd-step"), /\+27 obols added \(20 \+ 3 \+ 4\)/);
  // Every step: its crumb is current and it has something to do.
  const crumbs = await page.locator(".bd-crumbs li button").allTextContents();
  assert.equal(crumbs.length, 6);                              // Battle + five steps; the Bazaar and the next scenario are Campaign folds
  for (let step = 3; step <= 5; step++) {
    await page.click('[data-act="ab-step"][data-by="1"]');
    await page.waitForTimeout(100);
    assert.equal(await text(page, '.bd-crumbs [aria-current="step"]'), crumbs[step].trim());
    assert.ok((await text(page, ".bd-step")).length > 10, `step ${step} is empty`);
  }
  assert.ok(await page.isVisible('[data-act="ab-finish"]'));   // the last step finishes
  for (let step = 5; step > 0; step--) {                        // and Back walks them all again
    await page.click('[data-act="ab-step"][data-by="-1"]');
    assert.equal(await text(page, '.bd-crumbs [aria-current="step"]'), crumbs[step - 1].trim());
  }
  for (let step = 0; step < 5; step++) await page.click('[data-act="ab-step"][data-by="1"]');
  await page.click('[data-act="ab-finish"]');
  await page.waitForTimeout(100);
  assert.equal(await page.isVisible(".bd-wizard"), false);
  const row = await page.locator('details[data-fold="log"] tr').nth(1).locator("td").allTextContents();
  assert.deepEqual([row[4], row[5]], ["Loss", "27"]);
  assert.match(await text(page, ".bd-bar"), /27/);
  assert.deepEqual(errors, []);
});

test("the roster shows the gathering", async () => {
  const { page } = await open();
  await importLink(page);
  await page.click('[data-act="view"][data-view="roster"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator(".wb-member").count(), 6);
});

test("an import lands in the Builder on the imported gathering", async () => {
  const { page } = await open();
  assert.match(page.url(), /#cards$/);                     // nothing saved yet: Cards first
  await importLink(page);
  assert.match(page.url(), /#gatherings$/);
  assert.equal(await page.getAttribute('[data-act="view"][data-view="gathering"]', "aria-pressed"), "true");
  assert.equal(await page.locator(".bd-model").count(), 6);
});

test("the address keeps the view: reload restores it, Back returns", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  assert.match(page.url(), /#gatherings\/campaign$/);
  await page.reload();
  await ready(page);
  assert.match(page.url(), /#gatherings\/campaign$/);
  assert.equal(await page.getAttribute('[data-act="view"][data-view="campaign"]', "aria-pressed"), "true");
  assert.equal(await page.getAttribute('nav.tabs a[data-dest="gatherings"]', "aria-current"), "page");

  await go(page, "cards");
  await page.click('[data-local="cards"] button[data-route="cards/queue"]');
  assert.ok(await page.isVisible('section.tab[data-tab="print"]'));
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#cards");
  assert.ok(await page.isVisible('section.tab[data-tab="library"]'));
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#gatherings/campaign");
  assert.equal(await page.getAttribute('[data-act="view"][data-view="campaign"]', "aria-pressed"), "true");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#gatherings");
  assert.equal(await page.getAttribute('[data-act="view"][data-view="gathering"]', "aria-pressed"), "true");

  // No address: the last place comes back.
  await page.goto(URL_);
  await ready(page);
  assert.match(page.url(), /#gatherings$/);
  assert.deepEqual(errors, []);
});

test("the roster follows the unsaved draft", async () => {
  const { page } = await open();
  await importLink(page);
  await page.fill('[data-act="m-name"][data-uid="m3"]', "Grimwald the Unsaved");
  await page.press('[data-act="m-name"][data-uid="m3"]', "Tab");
  await page.waitForTimeout(100);
  await page.click('[data-act="view"][data-view="roster"]');
  await page.waitForTimeout(300);
  assert.match(page.url(), /#gatherings\/roster$/);
  assert.ok(await page.isVisible(".bd-draft"));                     // still not saved
  assert.match(await text(page, "#wb-pages"), /Grimwald the Unsaved/);
  await page.click('[data-act="discard"]');
  await confirmOk(page);
  await page.waitForTimeout(300);
  assert.doesNotMatch(await text(page, "#wb-pages"), /Grimwald the Unsaved/);
});

test("adding the roster's cards to the queue leads to the queue", async () => {
  const { page } = await open();
  await importLink(page);
  await page.click('[data-act="view"][data-view="roster"]');
  await page.click('.bd-roster-bar [data-act="cards"]');
  await page.waitForTimeout(200);
  const n = Number(await page.textContent("#queue-count"));
  assert.ok(n > 0);
  assert.equal(await page.getAttribute("#nav-queue-link", "aria-label"), `${n} cards in the print queue`);
  await page.click('.bd-roster-bar [data-act="open-queue"]');
  assert.match(page.url(), /#cards\/queue$/);
  assert.ok(await page.isVisible("#queue-list .queue-item"));
});

test("the Print button names what it prints, and is absent when it can't", async () => {
  const { page } = await open();
  const btn = "#global-print-btn";
  // Cards, empty queue.
  assert.equal(await text(page, btn), "Print 0 cards");
  assert.ok(await page.isHidden(btn));
  // Gatherings with nothing open.
  await go(page, "gatherings");
  assert.equal(await text(page, btn), "Print roster");
  assert.ok(await page.isHidden(btn));
  await importLink(page);
  assert.equal(await text(page, btn), "Print roster");
  assert.ok(await page.isVisible(btn));
  await page.click('[data-act="view"][data-view="campaign"]');
  assert.equal(await text(page, btn), "Print roster");
  // Queue the cards, then Cards says how many.
  await page.click('[data-act="view"][data-view="gathering"]');
  await sheetCards(page, true);
  const n = await page.textContent("#queue-count");
  await go(page, "cards");
  await page.waitForTimeout(150);
  assert.equal(await text(page, btn), `Print ${n} cards`);
  assert.ok(await page.isVisible(btn));
  // Only one primary action in the header.
  assert.equal(await page.locator("header.app :is(.primary, .print-btn)").count(), 1);
  // Spanish.
  await page.click("#nav-settings");
  await page.selectOption("#lang-select", "es");
  await page.keyboard.press("Escape");
  assert.equal(await text(page, btn), `Imprimir ${n} cartas`);
  await go(page, "gatherings");
  assert.equal(await text(page, btn), "Imprimir lista");
});

test("the Settings sheet works from the keyboard", async () => {
  const { page } = await open();
  const isOpen = () => page.evaluate(() => document.getElementById("settings-sheet").open);
  await page.focus("#nav-settings");
  await page.keyboard.press("Enter");
  assert.equal(await isOpen(), true);
  // Language is a themed dropdown: focus lands on its trigger.
  const focusedSelect = () => page.evaluate(() => document.activeElement.closest(".nc-select")?.querySelector("select")?.id);
  await page.focus("#settings-sheet .nc-select button, #settings-sheet .nc-select [role=combobox]");
  assert.equal(await focusedSelect(), "lang-select");
  // Choosing from the list (portalled into the sheet) keeps Settings open.
  await page.keyboard.press("ArrowDown");
  await page.click('.nc-select-pop .nc-select-option:has-text("Español")');
  assert.equal(await isOpen(), true);
  await page.selectOption("#lang-select", "en");
  await page.keyboard.press("Escape");
  assert.equal(await isOpen(), false);
  assert.ok(await page.evaluate(() => document.activeElement.matches("#nav-settings")));
  await page.keyboard.press("Space");
  assert.equal(await isOpen(), true);
  // Language sets the card language, the header follows it, and the sheet stays open with focus kept.
  await page.selectOption("#lang-select", "es");
  assert.equal(await isOpen(), true);
  assert.equal(await text(page, 'nav.tabs a[data-dest="gatherings"]'), "Séquitos");
  assert.equal(await page.evaluate(() => localStorage.getItem("necropolis-card-printer-lang-v1")), "es");
  assert.equal(await page.getAttribute("#nav-settings", "aria-label"), "Ajustes");
  assert.equal(await page.getAttribute("#settings-close", "aria-label"), "Cerrar");
  assert.equal(await text(page, "#settings-title"), "Ajustes");
  // There is no theme control: Vellum is the only theme.
  assert.equal(await page.locator("#nc-theme-select").count(), 0);
  assert.equal(await isOpen(), true);
  // The close button closes it and focus returns to the trigger.
  await page.click("#settings-close");
  assert.equal(await isOpen(), false);
  assert.ok(await page.evaluate(() => document.activeElement.matches("#nav-settings")));
  // A tap on the backdrop closes it on wide layouts.
  await page.click("#nav-settings");
  await page.mouse.click(100, 600);
  assert.equal(await isOpen(), false);
});

/* ---- the "+ Add" picker, the gear stash, treasures and ambitions -------- */

/** The working copy (draft, or the saved gathering) from the browser. */
const working = (page) => page.evaluate(() => {
  const saved = JSON.parse(localStorage.getItem("necropolis-builder-gatherings-v1"));
  const id = saved.current;
  const drafts = JSON.parse(localStorage.getItem("necropolis-builder-drafts-v1") || "{}");
  return drafts[id] || saved.items?.[id] || saved.gatherings?.[id] || Object.values(saved).find(v => v?.id === id);
});
const modelOf = async (page, uid) => (await working(page)).models.find(m => m.uid === uid);

test("each list has its own Add button, and the picker explains what breaks a rule", async () => {
  const { page, errors } = await open();
  await importLink(page);
  const lists = (uid) => page.$$eval(`#bd-model-${uid} [data-act="m-pick"]`, bs => bs.map(b => b.dataset.list));
  assert.deepEqual(await lists("m1"), ["traits", "spells", "weapons", "armour", "equipment"]);   // the leader
  assert.deepEqual(await lists("m3"), ["traits", "weapons", "armour", "equipment"]);             // a minion
  assert.equal(await page.locator('#bd-model-m3 .bd-none').count(), 3);                          // traits, armour, equipment

  // Search, arrows and Enter add; the dialog stays open for more.
  await page.click('[data-act="m-pick"][data-uid="m3"][data-list="armour"]');
  assert.equal(await text(page, "#bd-picker-title"), "Add armour to Aberrant Husk");
  assert.ok(await page.evaluate(() => document.activeElement.matches(".bd-picker-search")));
  await page.keyboard.type("HEAVY");
  assert.deepEqual(await page.locator(".bd-picker-row .bd-pk-name").allTextContents(), ["Heavy Armour"]);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  assert.match(await text(page, ".bd-picker-status"), /Added Heavy Armour/);
  assert.ok(await page.isVisible("dialog.bd-picker[open]"));
  // A second suit of armour breaks a rule: the row says why, and still adds.
  await page.fill(".bd-picker-search", "");
  // Said once above the list; the suits keep a mark, the shield has none.
  assert.equal((await text(page, ".bd-picker-limit")), "Only one suit of armour.");
  assert.equal(await page.locator('.bd-picker-row[data-value="armour|armours/light-armour"] .bd-pk-mark').count(), 1);
  assert.equal(await page.locator('.bd-picker-row[data-value="armour|armours/shield"] .bd-pk-mark').count(), 0);
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible("dialog.bd-picker[open]"), false);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.fid), "m3-add-armour");   // focus back
  assert.deepEqual((await modelOf(page, "m3")).armour, ["armours/heavy-armour"]);

  // Weapons are grouped, with chips to show one kind.
  await page.click('[data-act="m-pick"][data-uid="m3"][data-list="weapons"]');
  await page.click('[data-pk="chip"][data-chip="ranged-weapons"]');
  const names = await page.locator(".bd-picker-row .bd-pk-name").allTextContents();
  assert.deepEqual(names, ["Sling", "Bow", "Crossbow"]);
  await page.click('dialog.bd-picker [data-pk="close"].primary');

  // Search: name and kind win over rules text; rules-only words still find spells.
  await page.click('[data-act="m-pick"][data-uid="m1"][data-list="spells"]');
  const rowNames = () => page.locator(".bd-picker-row .bd-pk-name").allTextContents();
  const total = (await rowNames()).length;
  await page.click(".bd-picker-search");
  await page.keyboard.type("With");
  assert.deepEqual(await rowNames(), ["Wither"]);
  await page.keyboard.type("e");                      // one more character, narrowed per keystroke
  assert.deepEqual(await rowNames(), ["Wither"]);
  await page.keyboard.type("x");                      // no name hit: falls back to rules, finds none
  assert.equal(await page.locator(".bd-picker-row").count(), 0);
  await page.fill(".bd-picker-search", "within");     // rules-only word
  assert.ok((await rowNames()).length > 1);
  await page.fill(".bd-picker-search", "");
  assert.equal((await rowNames()).length, total);
  // Android composition: filtering fires per keystroke and keeps every character.
  await page.evaluate(() => {
    const i = document.querySelector(".bd-picker-search");
    i.dispatchEvent(new CompositionEvent("compositionstart"));
    for (const v of ["W", "Wi", "Wit", "With"]) {
      i.value = v;
      i.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true, data: v }));
    }
  });
  assert.deepEqual(await rowNames(), ["Wither"]);
  assert.equal(await page.inputValue(".bd-picker-search"), "With");
  await page.click('dialog.bd-picker [data-pk="close"].primary');
  assert.deepEqual(errors, []);
});

test("campaign gear: buy, keep in the stash, take back free, sell for half", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.fill('[data-act="treasury"]', "100");
  await page.press('[data-act="treasury"]', "Tab");
  await page.click('[data-act="view"][data-view="gathering"]');
  const treasury = async () => Number((await working(page)).treasury);

  // Buying from the Markets costs its price.
  await page.click('[data-act="m-pick"][data-uid="m3"][data-list="weapons"]');
  assert.equal(await text(page, ".bd-picker-sec-title"), "Buy at the Bazaar");
  await page.click('.bd-picker-row[data-value="weapons|melee-weapons/axe"]');
  await page.waitForTimeout(150);
  await page.click('dialog.bd-picker [data-pk="close"].primary');
  assert.equal(await treasury(), 90);

  // Taking the Blade off asks: sell, or keep it in the stash.
  const blade = (await modelOf(page, "m3")).weapons.indexOf("melee-weapons/blade");
  await page.click(`#bd-model-m3 [data-act="m-del-item"][data-list="weapons"][data-i="${blade}"]`);
  assert.match(await text(page, "#bd-picker-title"), /Remove Blade from Aberrant Husk/);
  await page.click('[data-pk="rm"][data-how="stash"]');
  await page.waitForTimeout(150);
  assert.equal(await treasury(), 90);
  assert.deepEqual((await working(page)).gearStash, [{ key: "melee-weapons/blade", list: "weapons" }]);

  // Another model takes it from the stash, free.
  await page.click('[data-act="m-pick"][data-uid="m4"][data-list="weapons"]');
  assert.deepEqual(await page.locator(".bd-picker-sec-title").allTextContents(), ["From the stash (free)", "Buy at the Bazaar"]);
  await page.click('.bd-picker-row[data-value="stash|0"]');
  await page.waitForTimeout(150);
  await page.click('dialog.bd-picker [data-pk="close"].primary');
  assert.ok((await modelOf(page, "m4")).weapons.includes("melee-weapons/blade"));
  assert.deepEqual((await working(page)).gearStash, []);
  assert.equal(await treasury(), 90);

  // Selling the Axe brings back half its price (p.72).
  const axe = (await modelOf(page, "m3")).weapons.indexOf("melee-weapons/axe");
  await page.click(`#bd-model-m3 [data-act="m-del-item"][data-list="weapons"][data-i="${axe}"]`);
  await page.click('[data-pk="rm"][data-how="sell"]');
  await page.waitForTimeout(150);
  assert.equal(await treasury(), 95);
  assert.deepEqual(errors, []);
});

test("the stash shows in the Gathering view and gives items to a model", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  assert.equal(await page.locator(".bd-stash").count(), 0, "hidden while empty");
  const blade = (await modelOf(page, "m3")).weapons.indexOf("melee-weapons/blade");
  await page.click(`#bd-model-m3 [data-act="m-del-item"][data-list="weapons"][data-i="${blade}"]`);
  await page.click('[data-pk="rm"][data-how="stash"]');
  await page.waitForTimeout(150);
  const stash = page.locator("#bd-body .bd-stash");
  assert.ok(await stash.isVisible(), "stash section visible in the Gathering view");
  assert.equal(await stash.locator("h3").textContent(), "Stash");
  assert.match(await stash.textContent(), /Blade/);
  await choose(page, '.bd-stash select[data-act="g-give"]', "m4");
  assert.equal(await page.locator(".bd-stash").count(), 0, "gone once empty");
  assert.ok((await modelOf(page, "m4")).weapons.includes("melee-weapons/blade"));
  assert.deepEqual(errors, []);
});

test("a greater treasure rolled by hand doesn't use up one owed from ambitions", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  const claimed = async () => (await working(page)).ambitions?.greaterClaimed || 0;
  const before = await claimed();
  await page.click('[data-act="t-roll"][data-kind="greater"][data-manual]');
  await page.selectOption("#t-to-0", "m1");                      // give it to the leader
  const key = await page.getAttribute('[data-act="t-take"][data-take="0"]', "data-key");
  assert.match(key, /^greater-treasures\//);
  await page.click('[data-act="t-take"][data-take="0"]');
  await page.waitForTimeout(150);
  assert.ok((await modelOf(page, "m1")).treasures.includes(key));
  assert.equal(await claimed(), before);
  assert.equal(await page.locator(".bd-owed").count(), 0);       // nothing owed, nothing claimed
  assert.deepEqual(errors, []);
});

test("Master Abyssal Artillery gives a chosen spell +1 channelling", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  const key = "ambitions/master-abyssal-artillery";
  await page.selectOption('[data-act="amb-add"]', key);
  for (let i = 0; i < 3; i++) await page.click(`[data-act="amb-tick"][data-key="${key}"][data-step="1"]`);
  assert.ok(await page.isDisabled(`[data-act="amb-complete"][data-key="${key}"]`));     // a spell first
  const spells = await page.$$eval(`[data-act="amb-target"][data-key="${key}"] option`, os => os.map(o => o.value).filter(Boolean));
  assert.ok(spells.includes("spells/wither"));
  await page.selectOption(`[data-act="amb-target"][data-key="${key}"]`, "spells/wither");
  await page.click(`[data-act="amb-complete"][data-key="${key}"]`);
  await page.click('[data-act="view"][data-view="gathering"]');
  const chip = page.locator('#bd-model-m1 .bd-item', { hasText: "Wither" });
  assert.match(await chip.textContent(), /\+1 channelling/);
  assert.deepEqual(errors, []);
});

test("the app's own interface uses icons, not emoji", async () => {
  const { page } = await open();
  await importLink(page);
  const scan = () => page.evaluate(() => {
    // Pictographs and dingbats; typographic arrows in prose (→) are fine,
    // and the cards and the roster sheet keep their own glyphs.
    const re = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}\u{2191}\u{2193}-\u{21FF}\u{25A0}-\u{25FF}]/u;
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (n.parentElement.closest(".sheet, .wb-page, svg, script, style")) continue;
      if (re.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0, 40));
    }
    return out;
  });
  assert.deepEqual(await scan(), []);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  assert.deepEqual(await scan(), []);
  await page.click('[data-act="ab-open"]');
  for (let i = 0; i <= 5; i++) {
    assert.deepEqual(await scan(), [], `after-battle step ${i}`);
    if (i < 5) await page.click('[data-act="ab-step"][data-by="1"]');
  }
  await go(page, "cards");
  assert.deepEqual(await scan(), []);
});

/* ---- focus, checks before applying, and what the audit found ---------------- */

/** The focused control, described by what it acts on. */
const focusOf = (page) => page.evaluate(() => {
  const a = document.activeElement;
  const s = a?.closest?.(".nc-select")?.querySelector(":scope > select") || a;
  return { tag: s?.tagName, act: s?.dataset?.act || null, uid: s?.dataset?.uid || null, card: s?.closest?.(".bd-model")?.id || null };
});
/** Press a button with the pointer held a moment, as a person does. */
/** Open a model's head menu (the card actions live in it). */
const openMenu = (page, uid) => page.click(`[data-act="m-menu"][data-uid="${uid}"]`);

async function slowPress(page, selector) {
  await page.locator(selector).scrollIntoViewIfNeeded();
  const box = await page.locator(selector).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(80);
  await page.mouse.up();
  await page.waitForTimeout(150);
}
/** Into the after-battle sequence, on step `n`. */
async function afterBattle(page, n = 0) {
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.click('[data-act="ab-open"]');
  for (let i = 0; i < n; i++) { await page.click('.bd-wizard-nav [data-act="ab-step"][data-by="1"]'); await page.waitForTimeout(100); }   // the redraw follows the click on the next tick
}

/** Open a Campaign view fold (it starts closed unless the player opened it). */
async function openFold(page, id) {
  const open = await page.getAttribute(`details[data-fold="${id}"]`, "open");
  if (open === null) await page.click(`details[data-fold="${id}"] > summary`);
}
/** Into the Campaign view with no sequence open, the Bazaar and Next scenario folds open. */
async function campaignView(page) {
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await openFold(page, "bazaar");
  await openFold(page, "scenario");
}

test("focus returns to a model's menu button when it moves", async () => {
  const { page, errors } = await open();
  await importLink(page);
  const order = async () => (await working(page)).models.map(m => m.uid);
  const before = await order();
  await openMenu(page, "m5");
  await page.click('[data-act="m-up"][data-uid="m5"]');
  await page.waitForTimeout(150);
  assert.notDeepEqual(await order(), before);                    // it did move
  assert.deepEqual(await focusOf(page), { tag: "BUTTON", act: "m-menu", uid: "m5", card: "bd-model-m5" });
  assert.equal(await page.getAttribute('[data-act="m-menu"][data-uid="m5"]', "aria-expanded"), "false");
  // Keyboard: Enter opens, Escape closes and keeps focus on the button.
  await page.keyboard.press("Enter");
  assert.equal(await page.getAttribute('[data-act="m-menu"][data-uid="m5"]', "aria-expanded"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await page.getAttribute('[data-act="m-menu"][data-uid="m5"]', "aria-expanded"), "false");
  assert.equal((await focusOf(page)).act, "m-menu");
  assert.deepEqual(errors, []);
});

test("focus stays near a control that goes away", async () => {
  const { page, errors } = await open();
  await importLink(page);
  // Moved to the top, its up button is disabled: focus stays on that card.
  await openMenu(page, "m2");
  await page.click('[data-act="m-up"][data-uid="m2"]');
  await page.waitForTimeout(150);
  await openMenu(page, "m2");
  assert.ok(await page.isDisabled('[data-act="m-up"][data-uid="m2"]'));
  assert.equal((await focusOf(page)).card, "bd-model-m2");
  // A removed chip: focus stays in its card.
  await page.focus('#bd-model-m4 [data-act="m-del-item"][data-list="armour"]');
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  assert.equal((await focusOf(page)).card, "bd-model-m4");
  // A removed model: focus moves to a neighbouring card, not the page top.
  await openMenu(page, "m5");
  await page.click('[data-act="m-remove"][data-uid="m5"]');
  await confirmOk(page);
  await page.waitForTimeout(150);
  const after = await page.evaluate(() => document.activeElement.closest(".bd-model")?.id);
  assert.match(after, /^bd-model-m/);
  assert.notEqual(after, "bd-model-m5");
  assert.deepEqual(errors, []);
});

test("focus survives a redraw on campaign and after-battle controls", async () => {
  const { page, errors } = await open();
  await campaignView(page);
  // A roll button, then a themed dropdown found again by its id.
  await page.focus('[data-act="ab-roll-scn"][data-part="missions"]');
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  assert.equal((await focusOf(page)).act, "ab-roll-scn");
  await page.focus('#ab-next-environments + .nc-select-trigger');
  await page.selectOption("#ab-next-environments", { index: 1 });
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => document.activeElement.closest(".nc-select")?.querySelector("select")?.id), "ab-next-environments");
  // The step buttons keep it too.
  await page.click('[data-act="ab-open"]');
  await page.click('.bd-wizard-nav [data-act="ab-step"][data-by="1"]');
  await page.click('.bd-wizard-nav [data-act="ab-step"][data-by="1"]');
  await page.focus('.bd-wizard-nav [data-act="ab-step"][data-by="-1"]');
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  assert.equal((await focusOf(page)).act, "ab-step");
  assert.deepEqual(errors, []);
});

test("a click isn't lost to the redraw a blur causes", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await page.fill('[data-act="m-name"][data-uid="m4"]', "Bob");  // still focused
  await openMenu(page, "m5");
  await slowPress(page, '[data-act="m-remove"][data-uid="m5"]');
  await confirmOk(page);
  await page.waitForTimeout(150);
  const g = await working(page);
  assert.equal(g.models.some(m => m.uid === "m5"), false, "the Remove click landed");
  assert.equal(g.models.find(m => m.uid === "m4").name, "Bob");
  // In the print queue: leaving a name unchanged redraws nothing.
  await sheetCards(page, true);
  await page.goto(`${URL_}#cards/queue`);
  await page.waitForFunction(() => document.querySelectorAll("#queue-list .queue-item").length > 1);
  const count = () => page.locator("#queue-list .queue-item").count();
  const n = await count();
  await page.focus("#queue-list .queue-item:nth-child(1) .name");
  await page.locator("#queue-list .queue-item-wrap").nth(0).locator(".name").focus();
  await slowPress(page, '#queue-list .queue-item-wrap:nth-child(2) button[aria-label="Remove"]');
  assert.equal(await count(), n - 1, "unchanged name: the Remove click landed");
  // A real rename still applies, and the click that ended it still lands.
  const name = page.locator("#queue-list .queue-item-wrap").nth(0).locator(".name");
  await name.fill("Renamed");
  await slowPress(page, '#queue-list .queue-item-wrap:nth-child(2) button[aria-label="Remove"]');
  assert.equal(await count(), n - 2, "rename: the Remove click landed");
  assert.equal(await text(page, "#queue-list .queue-item-wrap:nth-child(1) .name"), "Renamed");
  assert.deepEqual(errors, []);
});

test("dice: Apply waits for whole numbers from 1 to 10", async () => {
  const { page, errors } = await open();
  await afterBattle(page, 2);
  const apply = '[data-act="ab-apply-rewards"]';
  assert.ok(await page.isDisabled(apply));                       // blank
  await page.fill("#ab-d1", "3");
  assert.ok(await page.isDisabled(apply));                       // one die
  for (const bad of ["0", "11", "2.5", "-1"]) {
    await page.fill("#ab-d2", bad);
    assert.ok(await page.isDisabled(apply), `die ${bad}`);
  }
  await page.fill("#ab-d2", "10");
  assert.ok(await page.isEnabled(apply));
  await page.fill("#ab-d2", "");
  assert.ok(await page.isDisabled(apply));                       // and back
  // The Roll button fills them in, so Apply is ready.
  await page.click('[data-act="ab-roll-rewards"]');
  await page.waitForTimeout(150);
  assert.ok(await page.isEnabled(apply));
  await page.click(apply);
  await page.waitForTimeout(150);
  assert.ok((await working(page)).campaign.afterBattle.done.rewards.dice.every(n => n >= 1 && n <= 10));
  assert.deepEqual(errors, []);
});

test("an action that fails says why, and changes nothing", async () => {
  const { page, errors } = await open();
  await afterBattle(page, 2);
  // Past the disabled button (a stale page, a script): the check still holds.
  await page.evaluate(() => {
    const b = document.querySelector('[data-act="ab-apply-rewards"]');
    b.disabled = false;
    b.click();
  });
  await page.waitForTimeout(150);
  assert.match(await text(page, ".bd-step .bd-notice"), /whole number from 1 to 10/);
  assert.equal((await working(page)).campaign.afterBattle.done.rewards, undefined);
  assert.equal(await page.getAttribute(".bd-notice", "role"), "alert");
  // The next action that works clears it.
  await page.fill("#ab-d1", "3");
  await page.fill("#ab-d2", "4");
  await page.click('[data-act="ab-apply-rewards"]');
  await page.waitForTimeout(150);
  assert.equal(await page.locator(".bd-notice").count(), 0);
  assert.equal((await working(page)).campaign.afterBattle.done.rewards.obols, 37);
  assert.deepEqual(errors, []);
});

test("an error from the rules engine reads in the player's words", async () => {
  const { page } = await open();
  const words = (act, err) => page.evaluate(([a, e]) =>
    import("/js/builder-campaign.js").then(m => m.failText(a, e)), [act, err]);
  // An error code with a label uses the label: any label, so this holds
  // whichever codes the engine has.
  assert.match(await words("ab-income", { code: "invalidDie" }), /whole number from 1 to 10/);
  // A code with no label falls back on what the action was.
  assert.match(await words("ab-income", { code: "no-such-code" }), /whole number from 1 to 10/);
  assert.match(await words("other", { code: "no-such-code", message: "boom" }), /could not be done/);
});

test("a malady that asks for a stat can't be applied without one", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.click('[data-act="ab-open"]');
  await page.check('[data-field="leaderShattered"]');
  await page.waitForTimeout(100);
  await page.click('.bd-wizard-nav [data-act="ab-step"][data-by="1"]');
  await page.fill('[data-act="ab-malady-roll"]', "2");           // Cursed Form
  await page.press('[data-act="ab-malady-roll"]', "Tab");
  await page.waitForTimeout(150);
  const apply = '[data-act="ab-apply-malady"]';
  assert.ok(await page.isDisabled(apply));
  await page.selectOption("#ab-mal-stat", "move");
  assert.ok(await page.isEnabled(apply));                        // no redraw needed
  await page.click(apply);
  await page.waitForTimeout(150);
  assert.equal((await working(page)).campaign.afterBattle.done.maladies.stat, "move");
  assert.deepEqual(errors, []);
});

test("withdrawing agreement on the omen withdraws the omen", async () => {
  const { page, errors } = await open();
  await campaignView(page);
  await page.check('[data-act="ab-omen-agree"]');
  await page.waitForTimeout(100);
  await page.click('[data-act="ab-roll-scn"][data-part="dread-omens"]');
  await page.waitForTimeout(100);
  assert.ok((await working(page)).campaign.nextScenario.omen);
  await page.uncheck('[data-act="ab-omen-agree"]');
  await page.waitForTimeout(100);
  assert.equal((await working(page)).campaign.nextScenario.omen, null);
  await page.click('[data-act="ab-open"]');
  assert.equal(await page.inputValue("#ab-omen"), "");           // nothing carried into the battle
  assert.deepEqual(errors, []);
});

test("an agreed omen still carries over", async () => {
  const { page, errors } = await open();
  await campaignView(page);
  await page.check('[data-act="ab-omen-agree"]');
  await page.waitForTimeout(100);
  await page.click('[data-act="ab-roll-scn"][data-part="dread-omens"]');
  await page.waitForTimeout(100);
  const omen = (await working(page)).campaign.nextScenario.omen;
  assert.ok(omen);
  await page.click('[data-act="ab-open"]');
  await page.click('[data-act="ab-step"][data-by="1"]');         // writes the sequence
  assert.equal((await working(page)).campaign.afterBattle.battle.omen, omen);
  assert.deepEqual(errors, []);
});

test("a reward's pick stops counting when the model is gone", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  const key = "ambitions/a-favoured-familiar";
  const complete = `[data-act="amb-complete"][data-key="${key}"]`;
  await page.selectOption('[data-act="amb-add"]', key);
  await page.click(`[data-act="amb-tick"][data-key="${key}"][data-step="1"]`);
  assert.ok(await page.isDisabled(complete));
  await page.selectOption(`[data-act="amb-target"][data-key="${key}"]`, "m2");
  await page.waitForTimeout(100);
  assert.ok(await page.isEnabled(complete));
  await page.click('[data-act="view"][data-view="gathering"]');
  await openMenu(page, "m2");
  await page.click('[data-act="m-remove"][data-uid="m2"]');
  await confirmOk(page);
  await page.waitForTimeout(100);
  await page.click('[data-act="view"][data-view="campaign"]');
  assert.ok(await page.isDisabled(complete));
  assert.deepEqual(errors, []);
});

test("a treasure waiting to be given out stays with its gathering", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  const first = (await working(page)).id;
  await page.click('[data-act="t-roll"][data-kind="greater"][data-manual]');
  await page.waitForTimeout(100);
  assert.ok(await page.locator('[data-act="t-take"]').count() > 0);
  // A second gathering, its campaign started, has nothing waiting.
  await page.click("#bd-new");
  await page.waitForTimeout(100);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.click('[data-act="start"]');
  await page.waitForTimeout(100);
  assert.notEqual((await working(page)).id, first);
  assert.equal(await page.locator('[data-act="t-take"]').count(), 0);
  // Back on the first, it's still there.
  await page.selectOption("#bd-pick", first);
  await page.waitForTimeout(100);
  assert.ok(await page.locator('[data-act="t-take"]').count() > 0);
  assert.deepEqual(errors, []);
});

test("restoring a backup replaces that gathering's unsaved draft", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await page.fill(".bd-gname", "Saved name");
  await page.press(".bd-gname", "Tab");
  await page.waitForTimeout(100);
  await page.click('[data-act="save"]');
  await page.waitForTimeout(100);
  const backup = JSON.stringify(await working(page));
  await page.fill(".bd-gname", "Unsaved name");
  await page.press(".bd-gname", "Tab");
  await page.waitForTimeout(100);
  await openImport(page);
  await page.fill("#json-in", backup);
  await page.click("#load-warband-btn");
  await page.click('dialog.nc-dialog[open] [data-nd="alt"]');   // Replace (not Import as a copy)
  await page.waitForTimeout(300);
  assert.equal(await page.inputValue(".bd-gname"), "Saved name");
  assert.equal(await page.isVisible(".bd-draft"), false);
  assert.match(await text(page, "#match-list"), /unsaved changes on this device were replaced/);
  assert.deepEqual(errors, []);
});

test("the importer turns away JSON that isn't an object", async () => {
  await lastContext?.close();
  lastContext = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await lastContext.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("dialog", d => { nativeDialogs.push(d.message()); d.accept(); });
  await page.goto(URL_);
  await ready(page);
  await openImport(page);
  for (const bad of ["null", "3", '"text"', "[]"]) {
    await page.fill("#json-in", bad);
    await page.click("#load-warband-btn");
    await page.waitForTimeout(100);
    assert.match(await page.textContent("dialog.nc-dialog[open] p"), /isn't a gathering/);
    await page.click('dialog.nc-dialog[open] [data-nd="ok"]');
  }
  assert.deepEqual(nativeDialogs, []);
  assert.deepEqual(errors, []);
});

test("closing Import with no gathering open keeps focus on Import", async () => {
  const { page } = await open();
  await openImport(page);
  await page.click("#bd-import-close");
  await page.waitForTimeout(100);
  assert.equal(await page.isHidden("#bd-import-panel"), true);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.act), "import");
});

test("Print is absent while there is nothing to print, and appears when there is", async () => {
  const { page } = await open();
  await page.evaluate(() => { window.printed = 0; window.print = () => { window.printed++; }; });
  assert.equal(await page.isHidden("#global-print-btn"), true);
  assert.equal(await page.isHidden("#print-reason"), true);
  assert.equal(await page.getAttribute("#global-print-btn", "aria-disabled"), null);
  await importLink(page);
  assert.equal(await page.isVisible("#global-print-btn"), true);
  await page.click("#global-print-btn");
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.printed), 1);
});

test("the empty Gatherings page has no blank picker, and its buttons work", async () => {
  for (const width of [1360, 390]) {
    await lastContext?.close();
    lastContext = await browser.newContext({ viewport: { width, height: 860 } });
    const page = await lastContext.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(`${URL_}#gatherings`);
    await page.waitForSelector(".bd-empty");
    assert.equal(await page.locator('section[data-tab="builder"] .bd-toolbar select:visible, section[data-tab="builder"] .bd-toolbar .nc-select-trigger:visible').count(), 0);
    assert.equal(await page.isVisible(".bd-toolbar"), false);
    // Import opens its panel with the ⋯ menu closed; the menu is back in the toolbar.
    await page.click('#bd-body [data-act="import"]');
    assert.ok(await page.isVisible("#bd-import-panel"));
    assert.ok(await page.isVisible("#bd-more"));
    assert.equal(await page.evaluate(() => document.getElementById("bd-more").open), false);
    await page.click("#bd-import-close");
    assert.equal(await page.isVisible(".bd-toolbar"), false);
    // New gathering opens one; with only one there's still no picker.
    await page.click('#bd-body [data-act="start-first"]');
    await page.waitForSelector(".bd-ghead");
    // Start opens the leader list straight away; close it.
    await page.waitForSelector(".nc-select-pop:visible, .nc-select-sheet:visible, [role=listbox]:visible");
    await page.keyboard.press("Escape");
    assert.ok(await page.isVisible("#bd-new"));
    assert.equal(await page.locator(".bd-toolbar .nc-select-trigger:visible").count(), 0);
    // A second one brings the picker.
    await page.click("#bd-new");
    await page.waitForTimeout(150);
    const picker = page.locator(".bd-toolbar .nc-select-trigger:visible");
    assert.equal(await picker.count(), 1);
    assert.deepEqual(errors, []);
  }
});

test("a dropdown's filter text follows the language", async () => {
  const { page } = await open();
  await go(page, "cards");
  // A select the page keeps across a language switch: redrawn ones start over.
  const trigger = "#lib-category + .nc-select-trigger";
  await page.click(trigger);
  assert.equal(await page.getAttribute(".nc-select-filter-input", "placeholder"), "Type to filter…");
  await page.fill(".nc-select-filter-input", "zzzz");
  assert.equal(await text(page, ".nc-select-empty"), "No matches");
  await page.keyboard.press("Escape");
  await page.click("#nav-settings");
  await page.selectOption("#lang-select", "es");
  await page.waitForTimeout(150);
  await page.keyboard.press("Escape");
  await page.click(trigger);
  assert.equal(await page.getAttribute(".nc-select-filter-input", "placeholder"), "Escribe para filtrar…");
  await page.fill(".nc-select-filter-input", "zzzz");
  assert.equal(await text(page, ".nc-select-empty"), "Sin resultados");
});

test("every after-battle and campaign field has a name", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  const unnamed = () => page.evaluate(() =>
    [...document.querySelectorAll(".bd-campaign select, .bd-campaign input:not([type=hidden])")]
      .filter(f => !f.getAttribute("aria-label") && !f.labels?.length)
      .map(f => f.id || f.dataset.act || f.outerHTML.slice(0, 60)));
  await page.evaluate(() => document.querySelectorAll("details.bd-fold").forEach(d => { d.open = true; }));
  await page.click('[data-act="t-roll"][data-kind="minor"][data-manual]');
  await page.waitForTimeout(100);
  assert.deepEqual(await unnamed(), []);
  await page.click('[data-act="t-cancel"]');
  await page.waitForTimeout(100);
  // The Bazaar and Next scenario folds: the Tomb Robber's second dropdown, the omen's.
  await page.click('[data-act="ab-tomb-roll"]');
  await page.waitForTimeout(100);
  await page.check('[data-act="ab-omen-agree"]');
  await page.waitForTimeout(100);
  assert.deepEqual(await unnamed(), []);
  await page.click('[data-act="ab-open"]');
  await page.check('[data-field="leaderShattered"]');
  for (let step = 0; step <= 5; step++) {
    assert.deepEqual(await unnamed(), [], `step ${step}`);
    if (step === 5) break;
    await page.click('.bd-wizard-nav [data-act="ab-step"][data-by="1"]');
    await page.waitForTimeout(50);
  }
  assert.deepEqual(errors, []);
});

test("one primary action per area", async () => {
  const { page } = await open();
  await importLink(page);
  // Print leads in the header; the gathering's own buttons are secondary.
  // Add cards to queue is always secondary: Print is the one primary on screen.
  assert.equal(await page.locator(".bd-ghead .primary").count(), 0);
  assert.equal(await sheetCards(page), "Add cards to queue");
  assert.equal(await page.locator("header.app :is(.primary, .print-btn):visible").count(), 1);
  // An unsaved draft has Save as the header card's one primary.
  await page.fill(".bd-gname", "Changed");
  await page.press(".bd-gname", "Tab");
  await page.waitForTimeout(100);
  assert.equal(await page.locator("#bd-body .primary, #bd-draft-slot .primary").count(), 1);
  assert.equal(await page.locator('.bd-draft [data-act="save"].primary').count(), 1);
  // The wizard: Next on the way, Finish on the last step, never both.
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.click('[data-act="ab-open"]');
  for (let step = 0; step <= 5; step++) {
    assert.equal(await page.locator(".bd-wizard .primary").count(), 1, `step ${step}`);
    if (step < 5) { await page.click('.bd-wizard-nav [data-act="ab-step"][data-by="1"]'); await page.waitForTimeout(100); }
  }
});

test("the roster sheet is scaled to the column on a phone and printed at full size", async () => {
  const { page } = await open();
  await page.setViewportSize({ width: 390, height: 844 });
  await importLink(page);
  await page.click('[data-act="view"][data-view="roster"]');
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const wrap = document.getElementById("wb-pages"), p = wrap.querySelector(".wb-page");
    return { wrap: wrap.clientWidth, page: p.getBoundingClientRect().width, zoom: getComputedStyle(p).zoom,
      doc: document.documentElement.scrollWidth - innerWidth };
  });
  assert.ok(m.page <= m.wrap + 1, `sheet ${m.page} fits ${m.wrap}`);
  assert.ok(Number(m.zoom) < 1);
  assert.equal(m.doc, 0);
  await page.emulateMedia({ media: "print" });
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".wb-page")).zoom), "1");
});

test("the step line says where you are, and moves between steps", async () => {
  const { page, errors } = await open();
  await afterBattle(page);
  const now = () => text(page, ".bd-stepper-now");
  assert.equal(await now(), "Battle");
  const prev = '.bd-wizard-nav [data-by="-1"]', next = '.bd-wizard-nav [data-by="1"]';
  assert.equal(await page.locator(".bd-stepper button").count(), 0);   // one set of Back and Next, below the step
  assert.ok(await page.isDisabled(prev));
  await page.locator(next).click();
  await page.waitForTimeout(100);
  assert.equal(await now(), "Step 1 of 5: Reconstitution Maladies");
  for (let i = 0; i < 4; i++) { await page.locator(next).click(); await page.waitForTimeout(50); }
  assert.match(await now(), /^Step 5 of 5: /);
  assert.equal(await page.locator(next).count(), 0);   // the last step has no Next
  await page.locator(prev).click();
  await page.waitForTimeout(100);
  assert.match(await now(), /^Step 4 of 5: /);
  assert.equal(await page.locator(".bd-crumbs li button").count(), 6);  // the full list is still there
  assert.deepEqual(errors, []);
});

test("the picker's cursor stays in place after taking from the stash", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  // Two weapons in the stash, from m3 and m4.
  for (const uid of ["m3", "m4"]) {
    await page.click(`#bd-model-${uid} [data-act="m-del-item"][data-list="weapons"]`);
    await page.click('[data-pk="rm"][data-how="stash"]');
    await page.waitForTimeout(150);
  }
  assert.equal((await working(page)).gearStash.length, 2);
  const active = () => page.getAttribute(".bd-picker-row.is-active", "data-value");
  await page.click('[data-act="m-pick"][data-uid="m5"][data-list="weapons"]');
  // Take the second (last) stash row: the row now in its place is next.
  await page.click('.bd-picker-row[data-value="stash|1"]');
  await page.waitForTimeout(150);
  assert.equal((await working(page)).gearStash.length, 1);
  const rows = await page.$$eval(".bd-picker-row", rs => rs.map(r => r.dataset.value));
  assert.equal(await active(), rows[1]);
  assert.notEqual(await active(), rows[0]);
  assert.deepEqual(errors, []);
});

/* ---- the user's rules decisions (beasts' weapons, selling, sellswords, traits) --- */

/** Set a dropdown (themed or not) the way a player's choice does. */
const choose = (page, sel, value) => page.$eval(sel, (el, v) => {
  el.value = v;
  el.dispatchEvent(new Event("change", { bubbles: true }));
}, value).then(() => page.waitForTimeout(150));
const CLAWS = "melee-weapons/claws-and-fangs";

/** The example gathering in a campaign with 200 obols, on the Campaign view. */
async function inCampaign(page) {
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.fill('[data-act="treasury"]', "200");
  await page.press('[data-act="treasury"]', "Tab");
  await page.waitForTimeout(150);
}
/** Hire a sellsword and field it for the next battle. */
async function fieldSellsword(page, key = "sellswords/blightblade-beast-hunter") {
  await choose(page, '[data-act="hire"]', key);
  const uid = (await working(page)).models.at(-1).uid;
  await page.click(`[data-act="field"][data-uid="${uid}"]`);
  await page.waitForTimeout(150);
  return uid;
}

test("a new beast starts with Claws and Fangs, keeps them, and swaps them when its type changes", async () => {
  const { page, errors } = await open();
  await go(page, "gatherings");
  await page.click('#bd-body [data-act="start-first"]');
  await page.waitForTimeout(150);
  await choose(page, '[data-act="add-model"]', "leaders/lich");
  await choose(page, '[data-act="add-model"]', "minions/small-beast");
  const { uid, weapons } = (await working(page)).models.at(-1);
  assert.deepEqual(weapons, [CLAWS]);
  const card = `#bd-model-${uid}`;
  assert.match(await text(page, `${card} .bd-model-cost`), /^65/);       // 60 + 5
  // The dropdown shows that total before it's picked.
  assert.match(await text(page, '[data-act="add-model"] option[value="minions/small-beast"]'), /\(65\)/);
  // Its only allowed weapon has no ✕.
  assert.equal(await page.locator(`${card} [data-act="m-del-item"][data-list="weapons"]`).count(), 0);
  assert.equal(await page.locator(`${card} .bd-item[title]`).count(), 1);
  // No warning about the weapon, unlike a linked beast on the free one.
  assert.ok(!(await text(page, card)).includes("can't use"));
  // A type with a free weapon takes that instead, and back again.
  await choose(page, `${card} [data-act="m-profile"]`, "minions/corpse-husk");
  assert.deepEqual((await modelOf(page, uid)).weapons, ["melee-weapons/improvised-weapon"]);
  await choose(page, `${card} [data-act="m-profile"]`, "minions/large-beast");
  assert.deepEqual((await modelOf(page, uid)).weapons, [CLAWS]);
  // A second weapon brings the ✕ back, so Large Claws can replace them.
  await pick(page, uid, "weapons", "weapons|melee-weapons/large-claws");
  await page.click(`${card} [data-act="m-del-item"][data-list="weapons"][data-i="0"]`);
  await page.waitForTimeout(150);
  assert.deepEqual((await modelOf(page, uid)).weapons, ["melee-weapons/large-claws"]);
  assert.equal(await page.locator(`${card} [data-act="m-del-item"][data-list="weapons"]`).count(), 0);
  assert.deepEqual(errors, []);
});

test("in a campaign a recruited beast pays for its weapon and can't sell or stash it", async () => {
  const { page, errors } = await open();
  await inCampaign(page);
  await openFold(page, "bazaar");                                // no sequence open
  assert.match(await text(page, '#ab-recruit-key option[value="minions/small-beast"]'), /· 65$/);
  assert.match(await text(page, '#ab-recruit-key option[value="minions/corpse-husk"]'), /· 50$/);
  await choose(page, "#ab-recruit-key", "minions/small-beast");
  await page.click('[data-act="ab-recruit"]');
  await page.waitForTimeout(150);
  let g = await working(page);
  assert.equal(g.treasury, 135);
  const { uid, weapons } = g.models.at(-1);
  assert.deepEqual(weapons, [CLAWS]);
  // Not on offer in the Markets' sell list.
  assert.equal(await page.locator(`[data-act="ab-sell"][data-uid="${uid}"]`).count(), 0);
  // Nor on the card.
  await page.click('[data-act="view"][data-view="gathering"]');
  assert.equal(await page.locator(`#bd-model-${uid} [data-act="m-del-item"][data-list="weapons"]`).count(), 0);
  // A model on the free weapon that becomes a beast buys its Claws and Fangs.
  await choose(page, '[data-act="add-model"]', "minions/corpse-husk");
  g = await working(page);
  assert.equal(g.treasury, 85);
  const husk = g.models.at(-1).uid;
  await choose(page, `#bd-model-${husk} [data-act="m-profile"]`, "minions/familiar");
  assert.deepEqual((await modelOf(page, husk)).weapons, [CLAWS]);
  assert.equal((await working(page)).treasury, 80);
  assert.deepEqual(errors, []);
});

test("equipment and thrown weapons sell for half, from a model or the stash", async () => {
  const { page, errors } = await open();
  await inCampaign(page);
  await page.click('[data-act="view"][data-view="gathering"]');
  await pick(page, "m3", "equipment", "equipment|miscellaneous-equipment/banner");
  const treasury = async () => Number((await working(page)).treasury);
  assert.equal(await treasury(), 180);
  // The prompt offers the sale and the stash, and no discard for something with a cost.
  await page.click('#bd-model-m3 [data-act="m-del-item"][data-list="equipment"]');
  assert.match(await text(page, '[data-pk="rm"][data-how="sell"]'), /Sell for 10 obols/);
  assert.ok(await page.isVisible('[data-pk="rm"][data-how="stash"]'));
  assert.equal(await page.locator('[data-pk="rm"][data-how="discard"]').count(), 0);
  assert.match(await text(page, ".bd-picker-note"), /house rule/);
  await page.click('dialog.bd-picker [data-pk="close"]');   // Cancel changes nothing
  assert.deepEqual((await modelOf(page, "m3")).equipment, ["miscellaneous-equipment/banner"]);
  await page.click('#bd-model-m3 [data-act="m-del-item"][data-list="equipment"]');
  await page.click('[data-pk="rm"][data-how="sell"]');
  await page.waitForTimeout(150);
  assert.equal(await treasury(), 190);
  assert.deepEqual((await modelOf(page, "m3")).equipment, []);
  // A thrown weapon: kept in the stash, then sold from there (half of 5).
  await pick(page, "m3", "equipment", "equipment|thrown-weapons/wardart");
  assert.equal(await treasury(), 185);
  await page.click('#bd-model-m3 [data-act="m-del-item"][data-list="equipment"]');
  await page.click('[data-pk="rm"][data-how="stash"]');
  await page.waitForTimeout(150);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.click('[data-act="g-sell"][data-i="0"]');
  await page.waitForTimeout(150);
  assert.equal(await treasury(), 187);
  assert.deepEqual((await working(page)).gearStash, []);
  assert.deepEqual(errors, []);
});

test("removing a trait asks once the campaign has started (p.17), and not before", async () => {
  const { page, errors } = await open();
  await importLink(page);
  const traits = async () => (await modelOf(page, "m1")).traits;
  const before = await traits();
  // Before the campaign: straight off, no question.
  await page.click('#bd-model-m1 [data-act="m-del-item"][data-list="traits"][data-i="1"]');
  await page.waitForTimeout(150);
  assert.equal(await page.locator("dialog.bd-picker[open]").count(), 0);
  assert.equal((await traits()).length, before.length - 1);
  // Started: it cites p.17, Cancel keeps it, the other choice removes it.
  await startBuilt(page);
  await page.waitForTimeout(150);
  await page.click('#bd-model-m1 [data-act="m-del-item"][data-list="traits"][data-i="0"]');
  assert.match(await text(page, ".bd-picker-note"), /cannot be removed or sold \(p\. 17\)/);
  await page.click('dialog.bd-picker [data-pk="close"]');
  assert.equal((await traits()).length, before.length - 1);
  await page.click('#bd-model-m1 [data-act="m-del-item"][data-list="traits"][data-i="0"]');
  await page.click('[data-pk="choice"][data-how="remove"]');
  await page.waitForTimeout(150);
  assert.equal((await traits()).length, before.length - 2);
  assert.deepEqual(errors, []);
});

test("logging a battle asks whether to pay for a deployed sellsword (p.74)", async () => {
  const { page, errors } = await open();
  await inCampaign(page);
  const uid = await fieldSellsword(page);                         // 30 to the roster: 170
  const g0 = await working(page);
  assert.equal(g0.treasury, 170);
  assert.match(await text(page, ".bd-log-form ~ .bd-deploy-note"), /20 obols to deploy/);

  // Cancel: nothing logged, nothing charged.
  await page.click('[data-act="battle-add"]');
  assert.match(await text(page, '[data-pk="choice"][data-how="pay"]'), /Pay 20 obols to deploy/);
  await page.click('dialog.bd-picker [data-pk="close"]');
  await page.waitForTimeout(150);
  assert.equal((await working(page)).history.length, 0);
  assert.equal((await working(page)).treasury, 170);

  // Log without paying: logged, not charged.
  await page.click('[data-act="battle-add"]');
  await page.click('[data-pk="choice"][data-how="skip"]');
  await page.waitForTimeout(150);
  let g = await working(page);
  assert.equal(g.history.length, 1);
  assert.equal(g.treasury, 170);
  assert.ok(!g.history[0].transactions.some(t => t.type === "deploy"));

  // Pay: charged, and the transaction is in the battle's entry.
  await page.fill("#bl-obols", "7");
  await page.click('[data-act="battle-add"]');
  await page.click('[data-pk="choice"][data-how="pay"]');
  await page.waitForTimeout(150);
  g = await working(page);
  assert.equal(g.history.length, 2);
  assert.equal(g.treasury, 170 - 20 + 7);                         // the form's fields survived the prompt
  assert.deepEqual(g.history[1].transactions.map(t => [t.type, t.uid, t.obols]), [["deploy", uid, -20]]);

  // Waived by the opponent's limit: says so and doesn't ask.
  await page.click('[data-act="opp-higher"]');
  await page.waitForTimeout(150);
  assert.match(await text(page, ".bd-log-form ~ .bd-deploy-note"), /no cost to deploy.*100\+ higher \(p\. 74\)/);
  await page.click('[data-act="battle-add"]');
  await page.waitForTimeout(150);
  assert.equal(await page.locator("dialog.bd-picker[open]").count(), 0);
  g = await working(page);
  assert.equal(g.history.length, 3);
  assert.equal(g.treasury, 157);
  assert.deepEqual(errors, []);
});

test("finishing the after-battle sequence asks the same, in Spanish too", async () => {
  const { page, errors } = await open();
  await choose(page, "#lang-select", "es");
  await page.waitForTimeout(200);
  await inCampaign(page);
  await fieldSellsword(page);
  await page.click('[data-act="ab-open"]');
  assert.match(await text(page, ".bd-step .bd-deploy-note"), /20 óbolos por desplegar/);
  await page.click('[data-act="ab-goto"][data-step="5"]');
  assert.match(await text(page, ".bd-step .bd-deploy-note"), /20 óbolos por desplegar/);
  await page.click('[data-act="ab-finish"]');
  assert.match(await text(page, '[data-pk="choice"][data-how="pay"]'), /Pagar 20 óbolos por desplegar/);
  await page.click('[data-pk="choice"][data-how="pay"]');
  await page.waitForTimeout(150);
  const g = await working(page);
  assert.equal(g.campaign.afterBattle, undefined);
  assert.equal(g.history.length, 1);
  assert.equal(g.treasury, 150);
  assert.deepEqual(g.history[0].transactions.map(t => t.type), ["manual", "hire", "deploy"]);
  assert.deepEqual(errors, []);
});

test("a keyword the covenant forces is plain text, and changing type keeps it", async () => {
  const { page, errors } = await open();
  await importLink(page);           // Cairn-born: everything is Bone, a Ghast Plasm
  assert.equal(await page.locator(".bd-affinity-control input[type=radio]").count(), 0);
  assert.match(await text(page, "#bd-model-m2 .bd-affinity-forced"), /Bone/);
  assert.equal(await page.locator("#bd-model-m2 .bd-affinity-forced .aff-bone").count(), 1);
  // The leader's mana starts in the locked keyword, and stays editable.
  const mana = (a) => page.textContent(`#bd-model-m1 .bd-mana-n[data-aff="${a}"]`);
  const step = (a, by) => page.click(`#bd-model-m1 [data-act="m-mana"][data-aff="${a}"][data-by="${by}"]`);
  assert.equal(await mana("bone"), "4");
  assert.match(await text(page, "#bd-model-m1 .bd-mana-left"), /0 of 4 left/);
  await step("bone", -1); await step("bone", -1);
  await page.waitForTimeout(100);   // the redraw follows the click on the next tick
  assert.equal(await mana("bone"), "2");
  assert.match(await text(page, "#bd-model-m1 .bd-mana-left"), /2 of 4 left/);
  await step("plasm", 1); await step("plasm", 1);
  assert.equal(await mana("bone"), "2");
  assert.equal(await mana("plasm"), "2");
  // Focus survives the redraw, and the label names the keyword.
  assert.equal(await page.evaluate(() => document.activeElement.dataset.fid), "m1-mana-plasm-inc");
  assert.equal(await page.getAttribute('#bd-model-m1 [data-fid="m1-mana-plasm-inc"]', "aria-label"), "More Plasm mana");
  // Changing a minion's type keeps the forced keyword; a Ghast Husk is Plasm.
  await choose(page, '#bd-model-m2 [data-act="m-profile"]', "minions/skeletal-husk");
  assert.match(await text(page, "#bd-model-m2 .bd-affinity-forced"), /Bone/);
  await choose(page, '#bd-model-m2 [data-act="m-profile"]', "minions/ghast-husk");
  assert.match(await text(page, "#bd-model-m2 .bd-affinity-forced"), /Plasm/);
  assert.match(await text(page, "#bd-model-m2"), /only allows models with Bone/);
  assert.deepEqual(errors, []);
});

/** The queue button lives in the Edit gathering sheet: open it, read or press it. */
async function sheetCards(page, press) {
  await page.click('[data-act="sheet-open"]');
  const b = 'dialog.bd-gsheet [data-act="cards"]';
  const label = await page.textContent(b);
  if (press) await page.click(b); else await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  return label.trim();
}
test("cards queue once, unqueue, and leave other queue rows alone", async () => {
  const { page, errors } = await open();
  await importLink(page);
  const count = () => page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /queue/.test(k)))).length);
  assert.equal(await sheetCards(page), "Add cards to queue");
  await sheetCards(page, true);
  const n = await count();
  assert.ok(n > 0);
  // All queued: the button removes, and is secondary.
  assert.equal(await sheetCards(page), "Remove cards from queue");
  // Tapping twice never duplicates: a second add (state changed by hand) adds only the gap.
  await page.evaluate(() => { const k = Object.keys(localStorage).find(x => /queue/.test(x)); const q = JSON.parse(localStorage.getItem(k)); q.pop(); localStorage.setItem(k, JSON.stringify(q)); });
  await page.reload(); await ready(page);
  await sheetCards(page, true);
  assert.equal(await count(), n);
  // A card also queued by hand keeps its other copy; unrelated rows stay.
  await page.evaluate(() => { const k = Object.keys(localStorage).find(x => /queue/.test(x)); const q = JSON.parse(localStorage.getItem(k));
    q.push({ ...q[0] }, { key: "x/unrelated", row: { name: "Unrelated" } }); localStorage.setItem(k, JSON.stringify(q)); });
  await page.reload(); await ready(page);
  assert.equal(await sheetCards(page), "Remove cards from queue");
  await sheetCards(page, true);
  assert.equal(await count(), 2);
  assert.match(await text(page, ".bd-ghead .bd-status, .nc-toast"), /cards removed/);
  assert.deepEqual(errors, []);
});

test("draft bar: sticky at 390px after scrolling, nav marker on and off, focus not hidden, no draft without an edit", async () => {
  const { page } = await open();
  await page.setViewportSize({ width: 390, height: 800 });
  await importLink(page);
  // Loading a saved gathering and looking at it makes no draft and no marker.
  assert.equal(await page.isVisible(".bd-draft"), false);
  assert.equal(await page.locator("nav.tabs .nav-dot").count(), 0);

  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  assert.ok(await page.isVisible(".bd-draft"));
  assert.match(await text(page, ".bd-draft"), /Unsaved draft/);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  await page.waitForTimeout(100);
  const box = await page.locator(".bd-draft").boundingBox();
  assert.ok(box.y >= 0 && box.y + box.height <= 801, "bar is in view");
  assert.ok(box.y + box.height >= 790 - 60, "draft row sits in the band at the foot");
  const btns = await page.locator(".bd-draft button:visible").evaluateAll(b => b.map(x => x.getBoundingClientRect().height));
  assert.equal(btns.length, 3, "Undo, Save, Discard");
  for (const h of btns) assert.ok(h >= 43.5);
  assert.ok(box.height < 80, "one compact row");
  const band = await page.locator(".bd-bar").boundingBox();
  assert.ok(band.y <= box.y + 1 && band.y + band.height >= box.y + box.height - 1, "the draft row is inside the totals band");

  // A focused field is never behind the bar.
  await page.evaluate(() => window.scrollTo(0, 0));
  const hidden = await page.evaluate(() => {
    const fields = [...document.querySelectorAll("#bd-body input:not([type=hidden]), #bd-body select")].filter(e => e.offsetParent && !e.closest(".bd-draft"));
    const last = fields[fields.length - 1];
    last.focus();
    const bar = document.querySelector(".bd-draft").getBoundingClientRect();
    return last.getBoundingClientRect().bottom > bar.top + 0.5;
  });
  assert.equal(hidden, false, "focused field is above the bar");

  // The marker shows on Cards too, with an accessible name; Discard clears it.
  assert.equal(await page.locator("nav.tabs .nav-dot").count(), 1);
  await go(page, "cards");
  assert.equal(await page.locator("nav.tabs .nav-dot").getAttribute("aria-label"), "Unsaved draft");
  await go(page, "gatherings");
  await page.click('[data-act="discard"]');
  await confirmOk(page);
  await page.waitForTimeout(100);
  assert.equal(await page.locator("nav.tabs .nav-dot").count(), 0);
  assert.equal(await page.isVisible(".bd-draft"), false);
});

test("summary bar: sticks at 390px after scrolling, follows edits, warning count jumps, hidden in print", async () => {
  const { page, errors } = await open();
  await page.setViewportSize({ width: 390, height: 844 });
  await importLink(page);
  await page.evaluate(() => window.scrollTo(0, 1500));
  await page.waitForTimeout(150);
  const bar = page.locator(".bd-bar");
  const box = await bar.boundingBox();
  assert.ok(Math.abs(box.y + box.height - 844) <= 1, "the band is the only thing at the foot");
  assert.ok(box.height <= 100, "one compact row (cells wrap rather than overlapping)");
  const text = await text_(bar);
  assert.match(text, /345\/300 obols/);
  assert.match(await text_(bar.locator(".bd-bar-over")), /^Over$/);       // not colour alone
  // The total follows an edit (Skeletal Husk is 50).
  await choose(page, '[data-act="add-model"]', "minions/skeletal-husk");
  assert.match(await text_(bar), /395\/300 obols.*7 Models/);
  // The warning count is a 44px button that lands on the first warning, clear of the bar.
  const btn = bar.locator('[data-act="bar-warn"]');
  const bb = await btn.boundingBox();
  assert.ok(bb.height >= 43.5 && bb.width >= 43.5);
  await page.evaluate(() => window.scrollTo(0, 0));
  await btn.click();
  await page.waitForTimeout(200);
  const at = await page.evaluate(() => {
    const a = document.activeElement, r = a.getBoundingClientRect();
    return { warn: !!a.closest(".bd-warn, .bd-sum"), top: r.top, bar: 0 };
  });
  assert.ok(at.warn, "focus is on the warnings");
  assert.ok(at.top >= at.bar - 1 && at.top < 844 - 100, "the warning is on screen, clear of the bottom band");
  // Print: no bar.
  await page.emulateMedia({ media: "print" });
  assert.equal(await bar.isVisible(), false);
  assert.deepEqual(errors, []);
});
const text_ = async (loc) => ((await loc.textContent()) || "").replace(/\s+/g, " ").trim();

test("types the covenant rules out are disabled with a reason, and the current type stays selectable", async () => {
  const { page, errors } = await open();
  await importLink(page);                                  // Cairn-born: Bone models only
  const opt = (sel, v) => page.locator(`${sel} option[value="${v}"]`);
  const add = '[data-act="add-model"]';
  assert.equal(await opt(add, "minions/corpse-husk").isDisabled(), true);
  assert.equal(await opt(add, "minions/corpse-husk").getAttribute("data-reason"), "Cairn-born only allows Bone models");
  assert.equal(await opt(add, "minions/skeletal-husk").isDisabled(), false);
  // The themed popup shows the reason and marks the option unavailable.
  await page.click(`${add} + .nc-select-trigger`);
  const row = page.locator('.nc-select-option[aria-disabled="true"]', { hasText: "Corpse Husk" });
  assert.equal(await row.count(), 1);                      // still listed, still dimmed
  assert.match(await page.locator(".nc-select-note").textContent(), /only allows Bone models/);   // said once
  assert.equal(await page.locator(".nc-select-pop .nc-select-reason").count(), 0);
  await page.keyboard.press("Escape");
  // A model's own type select: same rule, but its current type is never disabled.
  const uid = (await working(page)).models.find(m => m.profile === "minions/skeletal-husk").uid;
  const sel = `[data-act="m-profile"][data-uid="${uid}"]`;
  assert.equal(await opt(sel, "minions/corpse-husk").isDisabled(), true);
  assert.equal(await opt(sel, "minions/skeletal-husk").isDisabled(), false);
  assert.deepEqual(errors, []);
});
const FOLD_KEY = "necropolis-builder-fold-v1";
const stored = (page, key) => page.evaluate(k => localStorage.getItem(k), key);

test("a model card and a list fold and unfold; the state survives an edit and a reload; no draft, nothing in the data", async () => {
  const { page, errors } = await open();
  await importLink(page);
  const card = page.locator("#bd-model-m1");
  const toggle = card.locator('[data-act="fold"][data-sec="model"]');
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.ok((await toggle.boundingBox()).height >= 43.5, "44px target");

  // A list: fold Traits.
  const sec = card.locator('[data-act="fold"][data-sec="traits"]');
  const count = await card.locator('#bd-sec-m1-traits .bd-item').count();
  assert.match(await sec.getAttribute("aria-label"), /^Collapse Traits of /);
  await sec.click();
  assert.equal(await sec.getAttribute("aria-expanded"), "false");
  assert.equal(await card.locator("#bd-sec-m1-traits").isHidden(), true);
  assert.match(await text(page, '#bd-model-m1 [data-sec="traits"]'), new RegExp(`Traits\\W*${count}`));
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.fid), "m1-fold-traits", "focus stays on the toggle");

  // Fold the card: one row with the name, obols and the toggle; the name input is not inside it.
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert.match(await toggle.getAttribute("aria-label"), /^Expand /);
  assert.equal(await card.locator("#bd-mbody-m1").isHidden(), true);
  assert.equal(await card.locator(".bd-model-name").isHidden(), true);
  assert.equal(await toggle.locator("input, select, button").count(), 0);
  assert.match(await toggle.textContent(), /obols/);
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.fid), "m1-fold-model");

  // Folding makes no draft and writes nothing into the gathering or the drafts.
  assert.equal(await page.isVisible(".bd-draft"), false);
  assert.equal(await stored(page, "necropolis-builder-drafts-v1") || "{}", "{}");
  assert.ok(!(await stored(page, "necropolis-builder-gatherings-v1")).includes("fold"));
  assert.ok((await stored(page, FOLD_KEY)).includes("m1"));

  // An edit elsewhere keeps both folds; so does a reload.
  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  await page.reload();
  await ready(page);
  await go(page, "gatherings");
  assert.equal(await page.locator('#bd-model-m1 [data-sec="model"]').getAttribute("aria-expanded"), "false");
  await page.click('[data-act="fold"][data-uid="m1"][data-sec="model"]');
  assert.equal(await page.locator('#bd-model-m1 [data-sec="traits"]').getAttribute("aria-expanded"), "false");
  await page.click('[data-act="fold"][data-uid="m1"][data-sec="traits"]');
  assert.ok(!((await stored(page, FOLD_KEY)) || "").includes("traits"), "empty section entries are cleaned up");

  // Export and backup have no fold data (folds are set again first).
  await page.click('[data-act="fold"][data-uid="m1"][data-sec="model"]');
  const fs = await import("node:fs/promises");
  for (const act of ["export", "backup"]) {
    await page.click('[data-act="sheet-open"]');
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click(`dialog.bd-gsheet [data-act="${act}"]`)]);
    assert.ok(!/fold|collaps/i.test(await fs.readFile(await dl.path(), "utf8")), act);
  }
  assert.deepEqual(errors, []);
});

test("a folded card and list still show their warnings; a list jump unfolds the card; adding unfolds the list", async () => {
  const { page } = await open();
  await page.setViewportSize({ width: 390, height: 800 });
  await importLink(page);
  // Two armours break a rule on m3; the models list shows the count on it.
  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  const nav = page.locator(".bd-nav-model:has(.bd-nav-warn)").first();
  const uid = await nav.getAttribute("data-uid");
  const n = (await text(page, `.bd-nav-model[data-uid="${uid}"] .bd-nav-n`));
  await page.click(`[data-act="fold"][data-uid="${uid}"][data-sec="model"]`);
  const t = page.locator(`#bd-model-${uid} [data-sec="model"]`);
  assert.equal(await t.locator(".bd-fold-warn .nc-icon").count(), 1);
  assert.equal(await text(page, `#bd-model-${uid} .bd-fold-warn .bd-nav-n`), n);

  // Tapping it in the models list unfolds it and scrolls to it.
  await nav.click();
  assert.equal(await t.getAttribute("aria-expanded"), "true");
  assert.equal(await page.locator(`#bd-model-${uid} .bd-model-body`).isVisible(), true);

  // A list with a warning shows its count when folded.
  const warnSec = await page.locator(`#bd-model-${uid} .bd-list:has(.bd-warn-inline) [data-act="fold"]`).first();
  if (await warnSec.count()) {
    await warnSec.click();
    assert.equal(await page.locator(`#bd-model-${uid} .bd-list.folded .bd-fold-warn`).count(), 1);
    await warnSec.click();
  }

  // Adding to a folded list opens it.
  await expandAll(page);                                   // opening a card folded the others
  await page.click(`[data-act="fold"][data-uid="m3"][data-sec="armour"]`);
  assert.equal(await page.locator("#bd-sec-m3-armour").isHidden(), true);
  assert.equal(await page.locator("#bd-model-m3 .bd-list.folded .bd-fold-warn").count(), 1, "folded list keeps its warning");
  await page.evaluate(() => document.getElementById("bd-sec-m3-armour").hidden = false);   // the picker button lives in the body
  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  assert.equal(await page.locator('#bd-model-m3 [data-sec="armour"]').getAttribute("aria-expanded"), "true");
});

test("campaign: a completed ambition moves to Completed with a mark, and can be added again", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  const key = "ambitions/build-a-sanctuary";
  const goal = Number(await page.locator(`[data-act="amb-add"] option[value="${key}"]`).textContent().then(t => /\((\d+)\)/.exec(t)[1]));
  await page.selectOption('[data-act="amb-add"]', key);
  for (let i = 0; i < goal; i++) await page.click(`[data-act="amb-tick"][data-key="${key}"][data-step="1"]`);
  await page.click('[data-act="amb-complete"]');
  await page.waitForTimeout(150);
  const panel = page.locator('details[data-fold="ambitions"]');
  assert.equal(await panel.locator('[data-act="amb-tick"]').count(), 0);
  assert.match(await panel.locator(".bd-amb-completed").textContent(), /Completed/);
  assert.match(await panel.locator(".bd-hint").first().textContent(), /0 of 4 active, 1 completed/);
  assert.match(await page.locator(`[data-act="amb-add"] option[value="${key}"]`).textContent(), /✓ ×1/);
  await page.selectOption('[data-act="amb-add"]', key);
  assert.match(await panel.locator(".bd-amb:not(.bd-amb-completed)").textContent(), /Completed.*0 \/|0 \/.*Completed/s);
  assert.deepEqual(errors, []);
});

/* ---- treasure rows: equal selects, rules inline ------------------------- */

async function treasuresOpen(page) {
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  for (const k of ["minor-treasures/mana-bottle", "greater-treasures/sigils-of-abnegation", "minor-treasures/mana-bottle"]) {
    await page.selectOption('[data-act="t-add"]', k);
    await page.waitForTimeout(100);
  }
}

test("treasure rows: every Move to menu has the same width at 390", async () => {
  const { page, errors } = await open();
  await page.setViewportSize({ width: 390, height: 900 });
  await treasuresOpen(page);
  const boxes = await page.$$eval('details[data-fold="treasures"] .bd-tr-act > :is(select:not(.nc-select-src),.nc-select)',
    els => els.map(e => Math.round(e.getBoundingClientRect().width)));
  assert.ok(boxes.length >= 3, `${boxes}`);
  assert.equal(new Set(boxes).size, 1, `widths ${boxes}`);
  const add = await page.$$eval('.bd-tr-add > :is(.nc-select,select:not(.nc-select-src),button)', els => els.map(e => Math.round(e.getBoundingClientRect().width)));
  assert.equal(new Set(add).size, 1, `add widths ${add}`);
  assert.deepEqual(errors, []);
});

test("treasure rows: rules open on the name, survive an edit, make no draft", async () => {
  const { page, errors } = await open();
  await page.setViewportSize({ width: 390, height: 900 });
  await treasuresOpen(page);
  const tog = page.locator('details[data-fold="treasures"] .bd-tr-toggle');
  assert.equal(await tog.first().getAttribute("aria-expanded"), "false");
  assert.equal(await page.locator(".bd-tr-rules:visible").count(), 0);
  const draftOf = () => page.evaluate(() => localStorage.getItem("necropolis-builder-drafts-v1"));
  const before = await draftOf();
  await tog.nth(1).click();                                   // the greater treasure
  assert.equal(await tog.nth(1).getAttribute("aria-expanded"), "true");
  assert.ok((await page.locator(".bd-tr-rules:visible").first().innerText()).length > 20);
  assert.equal(await page.locator(".bd-tr-rules:visible").count(), 1);
  assert.equal(await draftOf(), before);               // expanding wrote nothing
  assert.equal(await page.evaluate(() => document.activeElement.dataset.fid?.startsWith("tr-")), true);
  // The two identical treasures open on their own.
  await tog.first().click();
  assert.equal(await page.locator(".bd-tr-rules:visible").count(), 2);
  assert.equal(await tog.nth(2).getAttribute("aria-expanded"), "false");
  // An edit elsewhere (adding another) keeps them open.
  await page.selectOption('[data-act="t-add"]', "minor-treasures/binding-pact");
  await page.waitForTimeout(100);
  assert.equal(await page.locator(".bd-tr-rules:visible").count(), 2);
  assert.deepEqual(errors, []);
});

test("a no-op change on a gathering that needs a keyword correction makes no draft", async () => {
  const { page, errors } = await open();
  await importLink(page);
  // Store it as an old save would have it: Cairn-born (keyword locked to Bone) with a model's keyword unset.
  await page.evaluate(() => {
    const k = "necropolis-builder-gatherings-v1";
    const d = JSON.parse(localStorage.getItem(k));
    const g = d.gatherings[d.current];
    g.covenant = "covenants/cairn-born";
    for (const m of g.models) if (m.affinity) m.affinity = null;
    localStorage.setItem(k, JSON.stringify(d));
    localStorage.removeItem("necropolis-builder-drafts-v1");
  });
  await page.reload();
  await ready(page);
  const draftOf = () => page.evaluate(() => localStorage.getItem("necropolis-builder-drafts-v1"));
  // The player sees the corrected keyword already, and no Unsaved marker.
  assert.ok((await page.locator(".bd-affinity-forced").count()) > 0);
  assert.equal(await page.isVisible(".bd-draft"), false);
  // A change event that changes nothing: the name field re-committed as it is.
  await page.locator(".bd-model-name").first().dispatchEvent("change");
  await page.waitForTimeout(200);
  assert.equal(await page.isVisible(".bd-draft"), false);
  assert.ok(!(await draftOf()) || (await draftOf()) === "{}", `draft written: ${await draftOf()}`);
  // A real edit still makes one.
  await page.fill(".bd-model-name >> nth=0", "Renamed");
  await page.press(".bd-model-name >> nth=0", "Tab");
  await page.waitForTimeout(200);
  assert.equal(await page.isVisible(".bd-draft"), true);
  assert.deepEqual(errors, []);
});

test("picker: a limit every row would repeat is said once above the list; row reasons stay on rows", async () => {
  const { page, errors } = await open();
  await importLink(page);
  // The Lich holds 5 spells: adding any other makes 6, for every row alike.
  await page.click('[data-act="m-pick"][data-uid="m1"][data-list="spells"]');
  const note = page.locator(".bd-picker-list .bd-picker-limit");
  assert.equal(await note.count(), 1);
  assert.match(await note.textContent(), /6 spells.*5/);
  assert.equal(await page.locator(".bd-picker-row .bd-pk-why").count(), 0, "no row repeats it");
  assert.ok((await page.locator(".bd-picker-row").count()) > 5);
  // The note comes before the first row, and rows point to it for assistive tech.
  assert.equal(await page.evaluate(() => document.querySelector(".bd-picker-list").firstElementChild.className), "bd-picker-limit");
  assert.equal(await page.locator(".bd-picker-row").first().getAttribute("aria-describedby"), "bd-pk-limit");
  // Filtering to one row keeps it said once too (a single row has nothing to share).
  await page.fill(".bd-picker-search", "zzzz");
  assert.equal(await page.locator(".bd-picker-limit").count(), 0);
  await page.click('dialog.bd-picker [data-pk="close"].primary');
  // A reason only some rows share (second suit of armour) is said once too; those rows keep a mark.
  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  await page.click('[data-act="m-pick"][data-uid="m3"][data-list="armour"]');
  assert.equal(await page.locator(".bd-picker-limit").count(), 1);
  assert.equal(await page.locator(".bd-picker-row .bd-pk-why").count(), 0);
  assert.ok((await page.locator(".bd-picker-row .bd-pk-mark").count()) >= 2);
  assert.deepEqual(errors, []);
});

test("campaign: no sideways overflow at 390, and sections keep their panel surface at 1280", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.waitForSelector("details.bd-fold");
  const wide = await page.locator("details.bd-fold").first().evaluate(el => {
    const s = getComputedStyle(el);
    return { display: s.display, bg: s.backgroundImage, border: s.borderTopWidth };
  });
  assert.equal(wide.display, "block");
  assert.notEqual(wide.bg, "none"); // Epitaph: the chamfered plaque is drawn as a background, not a border
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  await page.evaluate(() => document.querySelectorAll("details.bd-fold").forEach(d => { d.open = true; }));
  const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
  assert.equal(w.s, w.c, "page does not scroll sideways");
  assert.deepEqual(errors, []);
});

test("Move to and Give to have the same width at 390, even when a stash row also has Sell", async () => {
  const { page, errors } = await open();
  await page.setViewportSize({ width: 390, height: 900 });
  await treasuresOpen(page);
  await page.click('.bd-draft [data-act="save"]');
  await page.evaluate(() => {
    const k = "necropolis-builder-gatherings-v1";
    const d = JSON.parse(localStorage.getItem(k));
    d.gatherings[d.current].gearStash = [{ list: "weapons", key: "melee-weapons/axe" }];
    localStorage.setItem(k, JSON.stringify(d));
  });
  await page.reload();
  await ready(page);
  await page.click('[data-act="view"][data-view="campaign"]');
  const sel = ':is(select:not(.nc-select-src),.nc-select)';
  const move = await page.$$eval(`details[data-fold="treasures"] .bd-tr-act:not(.bd-tr-gear) > ${sel}`, els => els.map(e => Math.round(e.getBoundingClientRect().width)));
  const give = await page.$$eval(`.bd-tr-gear > ${sel}`, els => els.map(e => Math.round(e.getBoundingClientRect().width)));
  assert.ok(move.length >= 3 && give.length >= 1, `${move} / ${give}`);
  assert.equal(new Set([...move, ...give]).size, 1, `widths ${move} / ${give}`);
  assert.deepEqual(errors, []);
});

test("After the battle: opening it makes no draft, the first action in it does, Discard sequence leaves nothing", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('.bd-draft [data-act="save"]');
  await page.click('[data-act="view"][data-view="campaign"]');
  await page.click('[data-act="ab-open"]');
  await page.waitForTimeout(100);
  assert.ok(await page.isVisible(".bd-wizard"));
  assert.equal(await page.isVisible(".bd-draft"), false);
  assert.equal(await page.locator("nav.tabs .nav-dot").count(), 0);
  await page.click('[data-act="ab-discard"]');   // a preview, nothing stored: no question
  assert.equal(await page.isVisible(".bd-wizard"), false);
  assert.equal(await page.isVisible(".bd-draft"), false);
  await page.click('[data-act="ab-open"]');
  await page.click('.bd-wizard-nav [data-act="ab-step"][data-by="1"]');
  assert.ok(await page.isVisible(".bd-draft"));
  assert.ok(await page.isVisible(".bd-wizard"));
  assert.deepEqual(errors, []);
});

test("picker: spells and traits have no Markets heading or price; gear does", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await startBuilt(page);
  await page.click('[data-act="m-pick"][data-uid="m1"][data-list="spells"]');
  assert.equal(await page.locator("dialog.bd-picker[open] .bd-picker-sec-title").count(), 0);
  assert.equal(await page.locator("dialog.bd-picker[open] .bd-pk-cost").filter({ hasText: /free/i }).count(), 0);
  await page.click('dialog.bd-picker [data-pk="close"].primary');
  await page.click('[data-act="m-pick"][data-uid="m3"][data-list="weapons"]');
  assert.equal(await text(page, ".bd-picker-sec-title"), "Buy at the Bazaar");
  assert.deepEqual(errors, []);
});

test("picker: on a touch phone the search is not focused on open; on desktop it is", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await page.click('[data-act="m-pick"][data-uid="m3"][data-list="weapons"]');
  assert.equal(await page.evaluate(() => document.activeElement.className), "bd-picker-search");
  await page.click('dialog.bd-picker [data-pk="close"].primary');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('[data-act="m-pick"][data-uid="m3"][data-list="weapons"]');
  assert.notEqual(await page.evaluate(() => document.activeElement.className), "bd-picker-search");
  assert.deepEqual(errors, []);
});

test("go to a problem unfolds a folded model and focuses the warning; the head keeps a problems entry", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  await pick(page, "m3", "armour", "armour|armours/light-armour");
  await page.click('[data-act="fold-all"]');                       // collapse every model
  assert.ok(await page.locator("#bd-mbody-m3").isHidden(), "m3 folded");
  assert.ok(await page.locator('.bd-ghead [data-act="summary"]').isVisible(), "head problems entry stays while rows are folded");
  const onM3 = () => page.evaluate(() => !!document.activeElement.closest("#bd-model-m3 .bd-warn"));
  let inside = false;
  for (let i = 0; i < 5 && !inside; i++) { await page.click(".bd-bar-warn"); inside = await onM3(); }
  assert.ok(await page.locator("#bd-mbody-m3").isVisible(), "m3 unfolded");
  assert.ok(inside, "focus reaches the warning inside m3");
  assert.ok(await page.locator("#bd-model-m3 .bd-warn li").first().isVisible(), "the warning is on screen");
  assert.deepEqual(errors, []);
});

test("the summary bar's warning button moves on through the warnings and wraps", async () => {
  const { page, errors } = await open();
  await importLink(page);
  await pick(page, "m3", "armour", "armour|armours/heavy-armour");
  await pick(page, "m3", "armour", "armour|armours/light-armour");
  const n = await page.locator(".bd-bar-warn b").textContent();
  assert.ok(Number(n) >= 2, `warnings ${n}`);
  const at = async () => page.evaluate(() => {
    const all = [...document.querySelectorAll(".bd-warn li, .bd-sum-group ul li")];
    return all.indexOf(document.activeElement);
  });
  const seen = [];
  for (let i = 0; i < Number(n) + 1; i++) { await page.click(".bd-bar-warn"); seen.push(await at()); }
  assert.ok(seen[0] >= 0 && seen[1] === seen[0] + 1, `${seen}`);
  assert.equal(seen[Number(n)], seen[0], `wraps: ${seen}`);
  assert.deepEqual(errors, []);
});

const askOpen = (page) => page.isVisible("dialog.nc-dialog[open]");

test("themed confirm: Delete cancels on Cancel, Esc and backdrop, deletes on the danger button", async () => {
  const { page, errors } = await open();
  await importLink(page);
  const count = () => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("necropolis-builder-gatherings-v1")).gatherings).length);
  const before = await count();
  await page.click("#bd-more > summary").catch(() => {});
  await page.click("#bd-del");
  assert.ok(await askOpen(page));
  assert.match(await page.textContent('dialog.nc-dialog[open] [data-nd="ok"]'), /^Delete /);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.nd), "cancel", "destructive: Cancel has focus");
  const ratio = await page.$eval('dialog.nc-dialog[open] [data-nd="ok"]', (el) => {
    const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).map(n => { n /= 255; return n <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const st = getComputedStyle(el), [hi, lo] = [lum(st.color), lum(st.backgroundColor)].sort((x, y) => y - x);
    return (hi + .05) / (lo + .05);
  });
  assert.ok(ratio >= 4.5, `danger button contrast ${ratio}`);
  await page.click('[data-nd="cancel"]');
  assert.equal(await count(), before);
  await page.click("#bd-more > summary").catch(() => {});
  await page.click("#bd-del");
  await page.keyboard.press("Escape");
  assert.equal(await askOpen(page), false);
  assert.equal(await count(), before);
  await page.click("#bd-more > summary").catch(() => {});
  await page.click("#bd-del");
  await page.mouse.click(2, 2);
  assert.equal(await askOpen(page), false);
  assert.equal(await count(), before);
  await page.click("#bd-more > summary").catch(() => {});
  await page.click("#bd-del");
  await confirmOk(page);
  assert.equal(await count(), before - 1);
  assert.deepEqual(errors, []);
});

test("every visible select on Gatherings, Cards and Settings is the themed stand-in", async () => {
  for (const width of [1360, 390]) {
    const { page, errors } = await open();
    await page.setViewportSize({ width, height: 900 });
    await importLink(page);
    await startBuilt(page);
    await page.click('.bd-draft [data-act="save"]');
    const bare = () => page.$$eval("select", els => els.filter(e => e.offsetParent !== null
      && !e.classList.contains("nc-select-src") && !e.classList.contains("nc-select") && getComputedStyle(e).visibility !== "hidden")
      .map(e => e.id || e.name || e.outerHTML.slice(0, 80)));
    const openFolds = async () => { for (let i = 0; i < 12; i++) {
      const f = page.locator('[data-act="fold"][aria-expanded="false"]').first();
      if (!(await f.count())) break;
      await f.click();
    } };
    const where = [];
    for (const view of ["gathering", "roster", "campaign"]) {
      await page.click(`[data-act="view"][data-view="${view}"]`);
      await openFolds();
      where.push([view, await bare()]);
    }
    await page.click('[data-act="ab-open"]').catch(() => {});
    for (let i = 0; i < 8; i++) {
      where.push([`wizard ${i}`, await bare()]);
      await page.waitForTimeout(100);
      const next = page.locator('.bd-wizard-nav [data-act="ab-step"][data-by="1"]');
      if (!(await next.count()) || await next.isDisabled()) break;
      await next.click();
    }
    await go(page, "cards");
    where.push(["cards", await bare()]);
    await page.goto(URL_ + "#cards/queue");
    await page.waitForTimeout(300);
    where.push(["queue", await bare()]);
    await page.click("#nav-settings");
    where.push(["settings", await bare()]);
    assert.deepEqual(where.filter(([, b]) => b.length), [], `bare selects at ${width}px`);
    assert.deepEqual(errors, []);
  }
});

test("the Bazaar buys and sells with no after-battle sequence, and the next scenario prefills the next battle", async () => {
  const { page, errors } = await open();
  await inCampaign(page);
  await openFold(page, "bazaar");
  await openFold(page, "scenario");
  assert.equal(await page.locator(".bd-wizard").count(), 0);
  assert.equal((await working(page)).campaign.afterBattle, undefined);
  // Recruit, then sell a treasure-free piece of gear back.
  await choose(page, "#ab-recruit-key", "minions/corpse-husk");
  await page.click('[data-act="ab-recruit"]');
  await page.waitForTimeout(150);
  let g = await working(page);
  assert.equal(g.treasury, 150);
  assert.equal(g.campaign.afterBattle, undefined);               // still no sequence
  const uid = g.models.at(-1).uid;
  assert.deepEqual(g.campaign.transactions.map(t => t.type), ["manual", "recruit"]);
  assert.ok(await page.locator("[data-act='ab-sell']").count() > 0);
  // A scenario picked here is kept on the campaign and fills the next battle.
  await page.click('[data-act="ab-roll-scn"][data-part="missions"]');
  await page.waitForTimeout(150);
  g = await working(page);
  const mission = g.campaign.nextScenario.mission;
  assert.match(mission, /^missions\//);
  await page.click('[data-act="ab-open"]');
  await page.waitForTimeout(100);
  assert.equal(await page.inputValue("#ab-mission"), mission);
  await page.click('[data-act="ab-goto"][data-step="5"]');
  await page.click('[data-act="ab-finish"]');
  await page.waitForTimeout(150);
  g = await working(page);
  assert.equal(g.history.at(-1).mission, mission);
  assert.deepEqual(g.history.at(-1).transactions.map(t => t.type).slice(1, 2), ["recruit"]);   // the purchase went with the battle
  assert.equal(g.campaign.nextScenario, null);                   // consumed
  assert.ok(uid);
  assert.deepEqual(errors, []);
});

test("a saved sequence left on a step that no longer exists opens on the last one", async () => {
  const { page, errors } = await open();
  await afterBattle(page, 1);
  await page.evaluate(() => {
    const k = "necropolis-builder-drafts-v1", d = JSON.parse(localStorage.getItem(k) || "{}");
    for (const g of Object.values(d)) if (g.campaign?.afterBattle) g.campaign.afterBattle.step = 7;
    localStorage.setItem(k, JSON.stringify(d));
  });
  await page.reload();
  await page.waitForTimeout(500);
  await page.click('[data-act="view"][data-view="campaign"]');
  assert.match(await text(page, ".bd-stepper-now"), /^Step 5 of 5: /);
  assert.deepEqual(errors, []);
});

test("a good load closes the Import panel; a bad one leaves it open", async () => {
  const { page, errors } = await open();
  await openImport(page);
  await page.fill("#json-in", "not json at all");
  await page.click("#load-warband-btn");
  await page.waitForTimeout(200);
  if (await page.isVisible("dialog.nc-dialog[open]")) await confirmOk(page);
  assert.ok(await page.isVisible("#bd-import-panel"), "a failed load keeps the panel");
  await page.fill("#json-in", LINK);
  await page.click("#load-warband-btn");
  await page.waitForTimeout(300);
  assert.equal(await page.isHidden("#bd-import-panel"), true, "a good load closes it");
  assert.deepEqual(errors, []);
});

test("Remove asks first, names the model, and Cancel keeps it", async () => {
  const { page, errors } = await open();
  await importLink(page);
  const count = async () => (await working(page)).models.length;
  const n = await count();
  await openMenu(page, "m5");
  await page.click('[data-act="m-remove"][data-uid="m5"]');
  assert.match(await page.textContent("dialog.nc-dialog[open] p"), /^Remove .+ from this gathering\?$/);
  assert.equal(await page.textContent('dialog.nc-dialog[open] [data-nd="ok"]'), "Remove");
  await page.click('dialog.nc-dialog[open] [data-nd="cancel"]');
  await page.waitForTimeout(100);
  assert.equal(await count(), n);
  await openMenu(page, "m5");
  await page.click('[data-act="m-remove"][data-uid="m5"]');
  await confirmOk(page);
  await page.waitForTimeout(150);
  assert.equal(await count(), n - 1);
  assert.deepEqual(nativeDialogs, []);
  assert.deepEqual(errors, []);
});

test("counts of one read in the singular, in both languages", async () => {
  const { page, errors } = await open();
  await importLink(page);
  while ((await working(page)).models.length > 1) {
    const uid = (await working(page)).models.at(-1).uid;
    await openMenu(page, uid);
    await page.click(`[data-act="m-remove"][data-uid="${uid}"]`);
    await confirmOk(page);
    await page.waitForTimeout(100);
  }
  assert.match(await text(page, ".bd-bar-models"), /^1\s+Model$/);
  await page.click("#nav-settings");
  await page.selectOption("#lang-select", "es");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  assert.match(await text(page, ".bd-bar-models"), /^1\s+Miniatura$/);
  assert.deepEqual(errors, []);
});

test("Spanish stat strips say M over Move and fit 390; the status line translates, and goes on a view change", async () => {
  const { page, errors } = await open();
  await page.setViewportSize({ width: 390, height: 844 });
  await importLink(page);
  await page.click('[data-act="fold-all"]');
  await page.waitForTimeout(100);
  const labels = () => page.$$eval(".bd-model-fold.folded .bd-fold-stat i", ns => ns.map(n => ({ t: n.textContent, clip: n.scrollWidth > n.clientWidth + 1 })));
  assert.equal((await labels())[1].t, "Move");
  await choose(page, "#lang-select", "es");
  await page.waitForTimeout(200);
  const es = await labels();
  assert.ok(es.length >= 5);
  assert.deepEqual([...new Set(es.map(l => l.t))], ["PA", "M", "Violencia", "A Distancia", "HP"]);
  assert.deepEqual(es.filter(l => l.clip), [], "a stat label is clipped at 390");
  // The status line: English, then Spanish after a language switch, then gone on another view.
  await sheetCards(page, true);
  assert.match(await text(page, ".bd-status[role=status]"), /Cartas|cartas|tarjetas/);
  await choose(page, "#lang-select", "en");
  await page.waitForTimeout(200);
  assert.match(await text(page, ".bd-status[role=status]"), /added to the print queue/);
  await choose(page, "#lang-select", "es");
  await page.waitForTimeout(200);
  assert.doesNotMatch(await text(page, ".bd-status[role=status]"), /added to the print queue/);
  await page.click('[data-act="view"][data-view="roster"]');
  assert.equal(await page.locator(".bd-status[role=status]").count(), 0, "status stays after a view change");
  assert.deepEqual(errors, []);
});

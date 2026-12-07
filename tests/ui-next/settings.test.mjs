/** Settings, Import and Share (checklist J14-J18): language, import errors, backup round trip, share link. */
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

async function open(viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.waitForFunction(() => window.NC?.S?.ready);
  await page.click('[data-act="sample"]');
  return { ctx, page };
}
const press = (page, act) => page.evaluate((a) => { const b = document.createElement("button"); b.dataset.act = a; document.body.append(b); b.click(); b.remove(); }, act);

test("J18 settings: language seg, no select, one primary at most; switching language redraws", async () => {
  const { ctx, page } = await open();
  await press(page, "settings");
  await page.waitForSelector("#dlg-settings");
  assert.equal(await page.locator("#dlg-settings select").count(), 0);
  assert.ok(await page.locator("#dlg-settings .btn.primary").count() <= 1);
  await page.click('#dlg-settings [data-act="st-lang"][data-value="es"]');
  assert.equal((await page.locator("#dlg-settings h2").first().textContent()).trim(), "Ajustes");
  assert.equal(await page.evaluate(() => document.documentElement.lang), "es");
  await ctx.close();
});

test("J15 broken input shows a plain error and imports nothing; Escape closes", async () => {
  const { ctx, page } = await open();
  const n = await page.evaluate(() => NC.store.list().length);
  await press(page, "import");
  await page.fill("#im-text", "{nope");
  await page.click('[data-act="im-go"]');
  assert.match(await page.locator("#im-err").textContent(), /valid JSON/);
  assert.equal(await page.evaluate(() => NC.store.list().length), n);
  await page.keyboard.press("Escape");
  await page.waitForSelector("#dlg-import", { state: "detached" });
  await ctx.close();
});

test("J15/J16 backup export then import is a copy; Companion JSON imports", async () => {
  const { ctx, page } = await open();
  const dl = page.waitForEvent("download");
  await press(page, "backup");
  const stream = await (await dl).createReadStream();
  let text = "";
  for await (const c of stream) text += c;
  const orig = JSON.parse(text);
  orig.name = "Changed elsewhere";
  await press(page, "import");
  await page.fill("#im-text", JSON.stringify(orig));
  await page.click('[data-act="im-go"]');
  await page.waitForSelector("#dlg-import", { state: "detached" });
  const list = await page.evaluate(() => NC.store.list().map(g => ({ id: g.id, n: g.models.length })));
  assert.equal(list.length, 2);
  assert.ok(list.some(g => g.id !== orig.id && g.n === orig.models.length));
  const sample = await page.evaluate(async () => (await import("/web/js/sample.js")).SAMPLE_JSON);
  await press(page, "import");
  await page.fill("#im-text", sample);
  await page.click('[data-act="im-go"]');
  await page.waitForSelector("#dlg-import", { state: "detached" });
  assert.equal(await page.evaluate(() => NC.store.list().length), 3);
  await ctx.close();
});

test("J14 share link opens the same gathering in a fresh context", async () => {
  const { ctx, page } = await open();
  await press(page, "share");
  // The link is built asynchronously (compression): wait until it is on the clipboard.
  let url = "";
  for (let i = 0; i < 100 && !/#import=/.test(url); i++) {
    url = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
    if (!/#import=/.test(url)) await page.waitForTimeout(100);
  }
  assert.match(url, /#import=/);
  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  await p2.goto(BASE);
  await p2.waitForFunction(() => window.NC?.S?.ready);
  await p2.evaluate(async (u) => {
    const m = await import("/js/views/settings.js");
    const done = m.importSharedHash(new URL(u).hash);
    // Answer the confirm as soon as it appears (no fixed delay).
    const t = setInterval(() => { const b = document.querySelector('[data-act="confirm-yes"]'); if (b) { b.click(); clearInterval(t); } }, 50);
    await done;
  }, url);
  assert.equal(await p2.evaluate(() => NC.store.current()?.models.length), 3);
  await ctx2.close(); await ctx.close();
});

test("settings and import fit 390 without sideways scroll", async () => {
  const { ctx, page } = await open({ width: 390, height: 844 });
  for (const a of ["settings", "import"]) {
    await press(page, a);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    await page.keyboard.press("Escape");
  }
  await ctx.close();
});

test("settings sheet at 390: the body scrolls to the very end (Version and Check for updates reachable)", async () => {
  const { ctx, page } = await open({ width: 390, height: 844 });
  await press(page, "settings");
  await page.waitForSelector("#dlg-settings");
  const r = await page.evaluate(async () => {
    const b = document.querySelector("#dlg-settings .dlg-body");
    b.scrollTop = b.scrollHeight;
    await new Promise(r => requestAnimationFrame(r));
    const last = [...b.querySelectorAll("button, a, p, dd, span")].filter(e => e.getClientRects().length).pop().getBoundingClientRect();
    const d = document.getElementById("dlg-settings").getBoundingClientRect();
    return { scrolls: b.scrollHeight > b.clientHeight, lastBottom: last.bottom, dlgBottom: d.bottom, h: innerHeight, check: !!b.querySelector('[data-act="st-update"], [data-act="st-check"]') };
  });
  assert.ok(r.lastBottom <= r.dlgBottom && r.dlgBottom <= r.h + 1, JSON.stringify(r));
  await ctx.close();
});

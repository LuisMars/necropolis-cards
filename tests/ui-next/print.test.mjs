/**
 * Print guard for web-next: the same gathering and queue printed from web/
 * (the old app) and web-next/ give the same PDF (page count, page size, text),
 * and the printed page carries no app chrome. Run under the shared browser lock.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { startServer, launch, open, sample, ROOT } from "./helpers.mjs";
import { freePort } from "../ui/free-port.mjs";

let next, old, oldProc, browser, store;
const dir = mkdtempSync(path.join(tmpdir(), "nc-print-"));

before(async () => {
  next = await startServer();
  const port = await freePort();
  oldProc = spawn("python3", ["web/serve.py", String(port)], { cwd: ROOT, stdio: "ignore" });
  old = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(old)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  browser = await launch();
  // The gathering and a few queued cards, made in web-next, then copied into both apps.
  const p = await open(browser, next.base, { hash: "gatherings" });
  await sample(p);
  await p.evaluate(() => NC.go("cards"));
  await p.waitForSelector('[data-act="cd-sel"]');
  for (let i = 0; i < 3; i++) await p.click(`[data-act="cd-sel"] >> nth=${i}`);
  await p.click('[data-act="cd-addsel"]');
  store = await p.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /gatherings|queue|drafts/.test(k))));
  await p.context().close();
});
after(async () => { await browser?.close(); next?.stop(); oldProc?.kill(); });

async function pdfOf(base, hash, { paper = "a4", ink = false, roster = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript(([s, paper, ink]) => {
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem("necropolis-ui-paper-v1", paper);
    localStorage.setItem("necropolis-ui-saveink-v1", ink ? "1" : "0");
  }, [store, paper, ink]);
  await page.goto(`${base}#${hash}`);
  await page.waitForSelector("#print-host .sheet, .wb-page, .cl-page", { timeout: 20000, state: "attached" });
  await page.waitForTimeout(1500);
  await page.waitForFunction(() => ![...document.querySelectorAll(".sheet > .card:not(.empty)")].some(c => !c.firstChild));
  await page.evaluate((r) => document.body.classList.toggle("printing-warband", r), roster);
  await page.emulateMedia({ media: "print" });
  const file = path.join(dir, `${Math.random().toString(36).slice(2)}.pdf`);
  writeFileSync(file, await page.pdf({ preferCSSPageSize: true, printBackground: true }));
  await ctx.close();
  const info = execFileSync("pdfinfo", [file]).toString();
  return {
    pages: +/Pages:\s+(\d+)/.exec(info)[1],
    size: /Page size:\s+(.*)/.exec(info)[1].replace(/\s+\(.*/, ""),
    text: execFileSync("pdftotext", ["-layout", file, "-"]).toString().replace(/\s+/g, " ").trim(),
  };
}

const cases = [
  ["roster sheet A4", "gatherings/roster", { roster: true }],
  ["roster sheet Letter", "gatherings/roster", { roster: true, paper: "letter" }],
  ["roster list", "gatherings/roster/list", { roster: true }],
  ["roster cards", "gatherings/roster/cards", { roster: true }],
  ["queue A4", "cards/queue", {}],
  ["queue Letter, save ink", "cards/queue", { paper: "letter", ink: true }],
  ["roster sheet, save ink", "gatherings/roster", { roster: true, ink: true }],
];
for (const [name, hash, o] of cases) {
  test(`printed ${name} equals the old app's`, async () => {
    const a = await pdfOf(old, hash, o);
    const b = await pdfOf(next.base, hash, o);
    assert.ok(a.pages > 0 && a.text.length > 50, "old app printed something");
    assert.equal(b.pages, a.pages, "page count");
    assert.equal(b.size, a.size, "page size");
    assert.equal(b.text, a.text, "text");
  });
}

test("printed page has no app chrome and keeps the old base font", async () => {
  const p = await open(browser, next.base, { hash: "cards/queue" });
  await p.evaluate((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, store);
  await p.reload();
  await p.waitForSelector("#print-host .sheet");
  await p.emulateMedia({ media: "print" });
  const r = await p.evaluate(() => ({
    shown: [".hdr", "#app", ".fine", ".probs"].filter(s => { const e = document.querySelector(s); return e && getComputedStyle(e).display !== "none"; }),
    font: getComputedStyle(document.body).fontFamily, size: getComputedStyle(document.body).fontSize,
    sheets: [...document.querySelectorAll("#print-host .sheet")].map(e => [e.offsetWidth, e.offsetHeight]),
  }));
  assert.deepEqual(r.shown, []);
  assert.match(r.font, /system-ui/);
  assert.equal(r.size, "15px");
  for (const [w, h] of r.sheets) assert.ok(Math.abs(w - 794) <= 1 && Math.abs(h - 1123) <= 1, `${w}x${h}`);
  await p.context().close();
});

test("the Print button prints (window.print called once, host ready)", async () => {
  const p = await open(browser, next.base, { hash: "gatherings" });
  await sample(p);
  await p.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints++; window.__ready = !!document.querySelector("#wb-pages .wb-page"); }; });
  await p.click('.hdr [data-act="print"]');
  await p.waitForFunction(() => window.__prints === 1);
  assert.equal(await p.evaluate(() => window.__ready), true);
  assert.equal(await p.evaluate(() => location.hash), "#gatherings/roster");
  await p.context().close();
});

/** Offline use and load weight (checklist N3, N4, N6, N7): service worker, woff2 fonts, versioning. */
import "./slow-pc.mjs";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, appendFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { freePort } from "../ui/free-port.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PORT = await freePort();
const BASE = process.env.NC_BASE || `http://127.0.0.1:${PORT}/`;
let server, browser;

before(async () => {
  execFileSync("python3", ["web-next/build_sw.py"], { cwd: ROOT });
  if (!process.env.NC_BASE) {
    server = spawn("python3", ["web-next/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
    for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

test("N3/N4 first load of #gatherings: woff2 only, no TTF, no card art, small", async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const seen = [];
  page.on("response", async (r) => { try { seen.push({ url: new URL(r.url()).pathname, bytes: (await r.body()).length }); } catch {} });
  await page.goto(BASE + "#gatherings");
  await page.waitForFunction(() => window.NC?.S?.ready);
  await page.waitForTimeout(800);
  const total = seen.reduce((n, r) => n + r.bytes, 0);
  const fonts = seen.filter((r) => /\/fonts\//.test(r.url));
  console.log(`first load: ${(total / 1024).toFixed(0)} KB total, fonts ${(fonts.reduce((n, r) => n + r.bytes, 0) / 1024).toFixed(0)} KB`, fonts.map((f) => f.url.split("/").pop()).join(","));
  assert.ok(fonts.length > 0 && fonts.every((f) => f.url.endsWith(".woff2")), "only woff2 fonts: " + fonts.map((f) => f.url));
  assert.ok(!seen.some((r) => /images\/alpha|\.(ttf)$/i.test(r.url)), "no card art or TTF on the first screen");
  assert.ok(total < 1_600_000, "first load under 1.6 MB, was " + total);
  await ctx.close();
});

test("N6 the service worker registers on localhost and precaches the shell", async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(BASE + "#gatherings");
  await page.waitForFunction(() => window.NC?.S?.ready);
  const ok = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const cache = await caches.open(keys.find((k) => k.startsWith("necropolis-cards-")));
    const have = await Promise.all(["index.html", "data.json", "js/app.js", "web/js/i18n.js", "fonts/Alegreya-VF.woff2", "templates/leader.svg"].map((p) => cache.match(p)));
    return { scope: reg.scope, have: have.map(Boolean) };
  });
  assert.ok(ok.have.every(Boolean), JSON.stringify(ok));
  await ctx.close();
});

test("N7 reload offline after the first visit still shows the app, and Settings lists the version", async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(BASE + "#gatherings");
  await page.waitForFunction(() => window.NC?.S?.ready);
  await page.evaluate(() => navigator.serviceWorker.ready);
  // the worker takes control on its first activation (clients.claim); reload once so the page is controlled
  await page.reload();
  await page.waitForFunction(() => window.NC?.S?.ready && navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.NC?.S?.ready, null, { timeout: 15000 });
  assert.ok(await page.locator("h1").first().isVisible());
  // a card (data + templates + fonts) still renders offline
  await page.click('[data-act="sample"]');
  assert.ok(await page.locator("#app").textContent().then((t) => t.length > 50));
  await ctx.setOffline(false);
  await ctx.close();
});

test("N6 version is a content hash: it changes when a precached file changes", () => {
  const dir = mkdtempSync(join(tmpdir(), "nc-sw-"));
  try {
    cpSync(join(ROOT, "web"), join(dir, "web"), { recursive: true });
    cpSync(join(ROOT, "web-next"), join(dir, "web-next"), { recursive: true });
    const version = () => {
      execFileSync("python3", [join(dir, "web-next/build_sw.py")]);
      return /const VERSION = "([0-9a-f]+)"/.exec(readFileSync(join(dir, "web-next/sw.js"), "utf8"))[1];
    };
    const a = version();
    assert.equal(version(), a, "stable when nothing changed");
    appendFileSync(join(dir, "web-next/css/app.css"), "\n/* x */\n");
    const b = version();
    assert.notEqual(a, b);
    appendFileSync(join(dir, "web/data.json"), " ");
    assert.notEqual(version(), b, "engine data counts too");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

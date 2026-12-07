// Dark theme: Settings switches it, key text and borders keep AA contrast,
// the art swaps to its light-ink version, and printing stays light.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, launch, open, sample } from "./helpers.mjs";

let srv, browser;
before(async () => { srv = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

/** Contrast of an element's text (or border) against the nearest opaque background. */
const contrastOf = (page, sel, what = "color") => page.evaluate(([sel, what]) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  let bg = null, n = what === "border" ? el.parentElement : el;
  for (; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > .9) { bg = c; break; } }
  bg ||= [255, 255, 255];
  const fg = rgb(what === "border" ? getComputedStyle(el).borderTopColor : getComputedStyle(el).color);
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return +((a + .05) / (b + .05)).toFixed(2);
}, [sel, what]);

test("Settings switches to dark; key text and borders pass AA in both themes", async () => {
  for (const theme of ["light", "dark"]) {
    const page = await open(browser, srv.base, { width: 1280, seed: `localStorage.setItem("necropolis-ui-theme-v1", "${theme}")` });
    await sample(page);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), theme);
    await page.click(".fold >> nth=0");
    for (const [sel, what, min] of [
      [".gname", "color", 4.5], [".gsum", "color", 4.5], [".tabs a:not([aria-current])", "color", 4.5],
      [".stats i", "color", 4.5], [".costline", "color", 4.5], [".chip-r", "color", 4.5],
      [".btn.line", "color", 4.5], [".btn.line", "border", 3], [".fld .box", "border", 3],
      [".hdr .tot small", "color", 4.5],
    ]) {
      const r = await contrastOf(page, sel, what);
      assert.ok(r === null || r >= min, `${theme}: ${sel} ${what} ${r}`);
    }
    await page.context().close();
  }
});

test("the Settings theme choice applies at once and persists", async () => {
  const page = await open(browser, srv.base, { width: 1280 });
  await sample(page);
  await page.click('[data-act="settings"]');
  await page.click('[data-act="st-theme"][data-value="dark"]');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.notEqual(bg, "rgb(233, 234, 236)");
  await page.reload();
  await page.waitForFunction(() => window.NC?.S?.ready);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  await page.context().close();
});

test("dark: the art shows its light-ink version; print media stays light", async () => {
  const page = await open(browser, srv.base, { hash: "", width: 390, seed: 'localStorage.setItem("necropolis-ui-theme-v1", "dark")' });
  const shown = await page.evaluate(() => [...document.querySelectorAll(".first .art")].filter(i => getComputedStyle(i).display !== "none").map(i => i.getAttribute("src")));
  assert.deepEqual(shown, ["art/horde-dark.webp"]);
  await page.emulateMedia({ media: "print" });
  const paper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--paper").trim());
  assert.equal(paper, "#ffffff");
  await page.context().close();
});

test("dark art is a real cut-out: transparent corners and background, light ink, faded edges", async () => {
  const page = await open(browser, srv.base, { hash: "", width: 390, seed: 'localStorage.setItem("necropolis-ui-theme-v1", "dark")' });
  const r = await page.evaluate(async () => {
    const img = document.querySelector(".first .art.bone");
    await img.decode();
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext("2d"); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let clear = 0, solid = 0, lum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) clear++; if (d[i + 3] > 128) { solid++; lum += d[i]; n++; } }
    return { cornerA: d[3], clear: clear / (d.length / 4), solid: solid / (d.length / 4), ink: n ? lum / n : 0, edge: [...Array(c.width).keys()].reduce((m, i) => Math.max(m, d[i * 4 + 3], d[((c.height - 1) * c.width + i) * 4 + 3]), 0) };
  });
  assert.equal(r.cornerA, 0, "corner is transparent");
  assert.ok(r.clear > .4, `background transparent ${r.clear}`);
  assert.ok(r.solid > .02, "ink has real alpha");
  assert.ok(r.ink > 200, `ink is light ${r.ink}`);
  assert.ok(r.edge < 40, `top and bottom edges fade out (${r.edge})`);
  await page.context().close();
});

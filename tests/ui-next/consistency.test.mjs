// Consistency across screens: one border per control role, same type per
// button role, and text visually centred in every input and stepper value.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, launch, open, sample } from "./helpers.mjs";
import { readPng, inkRows } from "./png.mjs";

let srv, browser;
before(async () => { srv = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

const SCREENS = {
  build: async () => {},
  open: async (p) => { await p.click(".fold >> nth=0"); },
  picker: async (p) => { await p.click(".fold >> nth=0"); await p.click('[data-act="m-pick"][data-list="weapons"]'); },
  edit: async (p) => { await p.click('[data-act="edit-g"]'); },
  campaign: async (p) => { await p.evaluate(() => window.NC.go("gatherings/campaign")); await p.locator(".btn.primary").first().click(); },
  play: async (p) => { await p.evaluate(() => window.NC.go("gatherings/play")); },
  roster: async (p) => { await p.evaluate(() => window.NC.go("gatherings/roster")); },
  queue: async (p) => { await p.evaluate(() => window.NC.go("cards/queue")); },
};

/** Per role: the set of computed frame and type styles seen. */
const probe = () => [...document.querySelectorAll("button, a.btn, [role=radio]")].filter(el => el.getClientRects().length && document.activeElement !== el).map(el => {
  const cs = getComputedStyle(el);
  const on = el.matches('[aria-checked="true"], [aria-expanded="true"].pl-chip, .now, .on');
  const role = el.matches("[role=radio]") ? "seg" : el.matches(".btn") ? "btn." + ["primary", "line", "quiet", "danger"].find(k => el.classList.contains(k))
    : el.matches(".fr") ? "fr:" + el.className.split(" ")[0] : null;
  if (!role) return null;
  const label = [...el.querySelectorAll("span, b")].find(s => s.textContent.trim()) || el;
  const ls = getComputedStyle(label);
  const frame = role === "btn.quiet" ? "none" : `${cs.borderTopWidth} ${cs.borderTopStyle} ${el.disabled ? "(disabled)" : cs.borderTopColor} ${on ? "on:" + cs.outlineWidth + " " + cs.outlineOffset : ""}`;
  return { role: role + (on ? "[on]" : ""), frame, type: `${ls.fontFamily.split(",")[0]} ${ls.fontWeight} ${ls.fontSize}`, where: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 20) };
}).filter(Boolean);

test("one border and one type per control role, on every screen (390 and 1280, EN and ES)", async () => {
  const seen = new Map();
  for (const lang of ["en", "es"]) for (const width of [390, 1280]) for (const [name, go] of Object.entries(SCREENS)) {
    const page = await open(browser, srv.base, { lang, width });
    await sample(page);
    await go(page);
    await page.waitForTimeout(250);
    for (const r of await page.evaluate(probe)) {
      if (!seen.has(r.role)) seen.set(r.role, { frame: new Map(), type: new Map() });
      const s = seen.get(r.role);
      if (!s.frame.has(r.frame)) s.frame.set(r.frame, `${name}/${width}/${lang} "${r.where}"`);
      if (!s.type.has(r.type)) s.type.set(r.type, `${name}/${width}/${lang} "${r.where}"`);
    }
    await page.context().close();
  }
  const bad = [];
  for (const [role, s] of seen) {
    const frames = [...s.frame.keys()].filter(k => !k.includes("(disabled)"));
    if (frames.length > 1) bad.push(`${role} borders: ${[...s.frame].map(([k, v]) => `${k} @ ${v}`).join(" | ")}`);
    if (s.type.size > 1) bad.push(`${role} type: ${[...s.type].map(([k, v]) => `${k} @ ${v}`).join(" | ")}`);
  }
  // Every framed role uses the same line.
  const lines = new Set([...seen].filter(([r]) => r !== "btn.quiet" && !r.startsWith("btn.primary") && !r.startsWith("btn.danger"))
    .flatMap(([, s]) => [...s.frame.keys()].filter(k => !k.includes("(disabled)")).map(k => k.replace(/ on:.*/, "").trim())));
  if (lines.size > 1) bad.push(`framed roles differ: ${[...lines].join(" | ")}`);
  assert.deepEqual(bad, []);
});

/** Ink midline vs box midline for every visible text input and stepper value. */
async function centring(page) {
  const out = [];
  const items = page.locator(".fld .box:visible, .step output:visible");
  const n = await items.count();
  for (let i = 0; i < n; i++) {
    const box = items.nth(i);
    const input = box.locator("input");
    if (await input.count()) {
      const type = await input.getAttribute("type");
      if (type === "search" || type === "date") continue;
      await input.evaluate((el) => { el.dataset.was = el.value; el.value = el.type === "number" ? "150" : "HEM 150"; el.style.caretColor = "transparent"; }).catch(() => {});
      await input.evaluate((el) => el.blur());
    }
    const b = await box.boundingBox();
    if (!b || b.height < 20) continue;
    const img = readPng(await box.screenshot());
    const pad = 3;
    const [top, bottom] = inkRows(img, { x0: pad, x1: Math.min(img.w - pad, 140), y0: pad, y1: img.h - pad });
    if (top < 0) continue;
    const ink = (top + bottom) / 2, mid = (img.h - 1) / 2;
    out.push({ i, off: +(ink - mid).toFixed(1), h: img.h, what: await box.evaluate(el => el.closest(".fld")?.querySelector(".lbl")?.textContent || el.getAttribute("aria-label") || el.parentElement.getAttribute("aria-label") || el.className) });
  }
  return out;
}

for (const width of [390, 1280]) test(`text in inputs and stepper values is centred within 1px (${width})`, async () => {
  const off = [];
  for (const [name, go] of Object.entries({ edit: SCREENS.edit, campaign: SCREENS.campaign, play: SCREENS.play, open: SCREENS.open })) {
    const page = await open(browser, srv.base, { width });
    await sample(page);
    await go(page);
    await page.waitForTimeout(300);
    for (const r of await centring(page)) if (Math.abs(r.off) > 1) off.push(`${name}: ${r.what} off ${r.off}px (box ${r.h}px)`);
    await page.context().close();
  }
  assert.deepEqual(off, []);
});

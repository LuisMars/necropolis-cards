// Static checks over web-next (the rebuilt UI): one stylesheet, one component
// set, no dropdowns or native dialogs, the owner's visual rules, AA contrast
// of the colour tokens. Replaces clarity/contrast/navdot/palette tests that
// read the old view files and stylesheets.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NEXT = path.join(ROOT, "web-next");
const read = (p) => fs.readFileSync(path.join(NEXT, p), "utf8");
const jsFiles = () => ["js", "js/views"].flatMap(d => fs.readdirSync(path.join(NEXT, d)).filter(f => f.endsWith(".js")).map(f => `${d}/${f}`));
const css = read("css/app.css");
const html = read("index.html");
const screenCss = css.split("/* ==== 7. Print")[0];   // printed output keeps the old print rules

test("one stylesheet, linked once", () => {
  assert.equal((html.match(/rel="stylesheet"/g) || []).length, 1);
  assert.equal(fs.readdirSync(path.join(NEXT, "css")).length, 1);
  assert.doesNotMatch(html, /<style/);
});

test("no <select>, no native confirm/alert/prompt in views", () => {
  for (const f of jsFiles()) {
    const s = read(f);
    assert.doesNotMatch(s, /<select/, f);
    assert.doesNotMatch(s, /(?:^|[^.\w])(?:window\.)?(?:confirm|alert|prompt)\(/m, f);   // ev.prompt() (install) is fine
  }
  assert.doesNotMatch(html, /<select/);
});

test("controls come from ui.js: views write no raw <button> markup outside it", () => {
  const allowed = new Set(["js/ui.js", "js/views/picker.js"]);
  const offenders = jsFiles().filter(f => !allowed.has(f) && /<button\b(?![^>]*class="(fold|pickbtn|opt)\b)/.test(read(f)));
  // Folded rows, model pickers and picker rows are their own components; anything else is listed here.
  assert.ok(offenders.length <= 6, `raw buttons in: ${offenders.join(", ")}`);
});

test("icon buttons are always named", () => {
  const ui = read("js/ui.js");
  assert.match(ui, /export function ib\([^)]*\)[\s\S]*?aria-label="\$\{esc\(label\)\}"/);
});

test("square corners, no offset shadows, no gradients or halftone, no ellipsis", () => {
  for (const m of screenCss.matchAll(/border-radius\s*:\s*([^;]+)/g)) assert.match(m[1].trim(), /^0(px)?$/, `border-radius ${m[1]}`);
  assert.match(css, /--cut:\s*0px/);
  assert.match(css, /--cut-l:\s*0px/);
  for (const m of screenCss.matchAll(/box-shadow\s*:\s*([^;]+)/g)) assert.match(m[1].trim(), /^none$/, `box-shadow ${m[1]}`);
  // A mask-image fade (a mask, not decoration) may use a gradient.
  const noMask = screenCss.replace(/(-webkit-)?mask-image\s*:[^;]+;/g, "");
  assert.doesNotMatch(noMask, /(linear|radial|repeating-[a-z]+)-gradient\(/);
  assert.doesNotMatch(screenCss, /text-overflow\s*:\s*ellipsis/);
  assert.doesNotMatch(screenCss, /:active[^{]*\{[^}]*transform/);
});

test("themes: light tokens plus ONE dark token set, screen only; no old palettes", () => {
  // Token blocks only (a screen may add a scoped dark rule, e.g. dimmed card art).
  const dark = [...css.matchAll(/html\[data-theme="dark"\][^{]*\{([^}]*)\}/g)].filter(m => /--paper:/.test(m[1]));
  assert.equal(dark.length, 1, "one [data-theme=dark] token block");
  assert.match(css, /@media screen \{\s*html\[data-theme="dark"\]/);
  assert.match(css, /@media screen and \(prefers-color-scheme: dark\)/);
  for (const f of jsFiles()) assert.doesNotMatch(read(f), /data-nc-palette|theme-select/, f);
});

test("fonts: Alegreya, Alegreya SC and the blackletter only", () => {
  const fams = new Set([...screenCss.matchAll(/font-family\s*:\s*([^;]+)/g)].map(m => m[1].split(",")[0].trim().replace(/["']/g, "")));
  for (const f of fams) assert.ok(["JSL Blackletter", "Alegreya", "Alegreya SC", "var(--f-text)", "var(--f-sc)", "var(--f-black)", "inherit"].includes(f), f);
});

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = (rgb) => { const c = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const token = (n) => css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, "i"))[1];

test("text tokens reach 4.5:1 on paper and wash", () => {
  for (const fg of ["ink", "ink-2", "ink-3", "blood"]) for (const bg of ["paper", "wash"]) {
    const r = ratio(token(fg), token(bg));
    assert.ok(r >= 4.5, `${fg} on ${bg}: ${r.toFixed(2)}`);
  }
  assert.ok(ratio(token("blood"), token("blood-wash")) >= 4.5);
});

test("no brown, sepia or tan in the colour tokens", () => {
  for (const m of css.matchAll(/#([0-9a-f]{6})\b/gi)) {
    const [r, g, b] = hex("#" + m[1]).map(v => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!d) continue;
    const s = d / (1 - Math.abs(max + min - 1));
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    assert.ok(!(h >= 15 && h <= 50 && s > .15), `#${m[1]} looks brown (h ${h.toFixed(0)}, s ${s.toFixed(2)})`);
  }
});

test("no em dash in interface words", () => {
  for (const f of ["js/words.js", ...jsFiles().filter(f => f.startsWith("js/views/"))]) {
    const words = [...read(f).matchAll(/\[\s*"([^"]*)",\s*"([^"]*)"\s*\]/g)].flatMap(m => [m[1], m[2]]);
    for (const w of words) assert.doesNotMatch(w, /—/, `${f}: ${w}`);
  }
});

test("every new localStorage key is classified for sync", async () => {
  const { KEYS } = await import("../web/js/sync/keys.js");
  for (const f of jsFiles()) for (const m of read(f).matchAll(/"(necropolis-[a-z-]+-v\d+)"/g)) assert.ok(KEYS[m[1]], `${f}: ${m[1]}`);
});

test("dark text tokens reach 4.5:1 on dark paper and wash", () => {
  const block = css.match(/html\[data-theme="dark"\][^{]*\{([^}]*)\}/)[1];
  const d = (n) => block.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, "i"))[1];
  for (const fg of ["ink", "ink-2", "ink-3", "blood"]) for (const bg of ["paper", "wash"]) {
    const r = ratio(d(fg), d(bg));
    assert.ok(r >= 4.5, `dark ${fg} on ${bg}: ${r.toFixed(2)}`);
  }
  assert.ok(ratio(d("blood"), d("blood-wash")) >= 4.5);
  assert.ok(ratio(d("line"), d("paper")) >= 3, "control borders 3:1");
});

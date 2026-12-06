import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const palettes = read("design-palettes.css");
const styles = read("styles.css");
const v5 = read("design-v5.css");

// palette name -> { --var: value }
const PAL = {};
for (const chunk of palettes.split('data-nc-palette="').slice(1)) {
  const name = chunk.slice(0, chunk.indexOf('"'));
  const body = chunk.slice(0, chunk.search(/color-scheme:(?:dark|light);/));
  const vars = {};
  for (const v of body.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) vars[v[1]] = v[2];
  if (!PAL[name]) PAL[name] = vars;
}
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rule = (css, sel) => {
  const m = css.match(new RegExp(`(?:^|\\n)\\s*${sel.replace(/[.]/g, "\\.")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `rule ${sel}`);
  return m[1];
};
const prop = (body, p) => body.match(new RegExp(`(?:^|[;\\s])${p}:\\s*var\\((--[\\w-]+)`))?.[1];

test("five palettes were parsed", () => {
  assert.deepEqual(Object.keys(PAL).sort(), ["ink-bone", "obsidian", "slate", "soft-ash", "vellum"]);
});

// [label, css, selector, background selector]
const SURFACES = [
  ["toast", styles, ".nc-toast", ".nc-toast"],
  ["toast button", styles, ".nc-toast button", ".nc-toast"],
  ["bd-notice", v5, ".bd-notice", ".bd-notice"],
  ["update notice", v5, ".nc-update", ".nc-update"],
];
// Legacy aliases some rules still use, mapped to their --nc-* twins.
const alias = { "--text": "--nc-bone", "--panel": "--nc-surface" };

// Ink-filled selected cells (ink on --nc-bone) and filled buttons, every palette.
// [label, text var, fill var]
const FILLED = [
  ["selected view / model-nav cell, active bottom-bar cell, covenant choice", "--nc-bg", "--nc-bone"],
  ["primary button", "--nc-on-primary", "--nc-primary"],
  ["danger dialog button", "--nc-on-primary", "--nc-error"],
  ["secondary button text on the page", "--nc-bone", "--nc-bg"],
  ["secondary text on a raised cell", "--nc-secondary", "--nc-raised"],
  ["outlined active nav item", "--nc-bone", "--nc-bg"],
];

test("ink-filled cells and filled buttons meet WCAG AA in every palette", () => {
  for (const [label, fgVar, bgVar] of FILLED) {
    for (const [name, vars] of Object.entries(PAL)) {
      const fg = vars[fgVar], bg = vars[bgVar];
      assert.ok(fg && bg, `${label}/${name}: unresolved ${fgVar} ${bgVar}`);
      const r = ratio(fg, bg);
      assert.ok(r >= 4.5, `${label} in ${name}: ${r.toFixed(2)}:1`);
    }
  }
});

test("the CSS really pairs those variables", () => {
  assert.match(v5, /\.bd-views button\[aria-pressed="true"\]\{\s*background:var\(--nc-bone\);color:var\(--nc-bg\)/);
  assert.match(v5, /\.bd-nav-model\[aria-current="true"\]\{background:var\(--nc-bone\);border-color:var\(--nc-bone\);color:var\(--nc-bg\)/);
  assert.match(v5, /button\.danger:hover\{background:var\(--nc-error\);color:var\(--nc-on-primary\)/);
  assert.match(palettes, /nav\.tabs \.nav-item\.active a\{color:var\(--nc-bg\)\}/);
});

test("toast, notice and update notice meet WCAG AA in every palette", () => {
  for (const [label, css, sel, bgSel] of SURFACES) {
    const fgVar = prop(rule(css, sel), "color");
    const bgVar = prop(rule(css, bgSel), "background");
    assert.ok(fgVar && bgVar, `${label} must use palette vars (got ${fgVar}, ${bgVar})`);
    for (const [name, vars] of Object.entries(PAL)) {
      const fg = vars[alias[fgVar] || fgVar], bg = vars[alias[bgVar] || bgVar];
      assert.ok(fg && bg, `${label}/${name}: unresolved ${fgVar} ${bgVar}`);
      const r = ratio(fg, bg);
      assert.ok(r >= 4.5, `${label} in ${name}: ${r.toFixed(2)}:1`);
    }
  }
});

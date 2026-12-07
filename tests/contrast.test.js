import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const palettes = read("design-palettes.css");
const styles = read("styles.css");
const v5 = read("design-v5.css");

// Vellum, the only theme: { --var: value }
const vellum = palettes.slice(palettes.indexOf(":root {"));
const VEL = {};
for (const v of vellum.slice(0, vellum.search(/color-scheme:light;/)).matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) VEL[v[1]] = v[2];
const PAL = { vellum: VEL };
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

test("Vellum was parsed and is the only palette", () => {
  assert.ok(VEL["--nc-bg"] && VEL["--nc-bone"]);
  assert.doesNotMatch(palettes, /obsidian|prefers-color-scheme|color-scheme:dark/);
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

test("ink-filled cells and filled buttons meet WCAG AA in Vellum", () => {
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

// Every tab-level selected state (CLARITY-RULES C8: header nav, view tabs, switches,
// steps, chips, models list, covenant choice, play toggle): no rule may pair a text
// colour with a fill it cannot read on.
const SELECTED = /aria-pressed="true"|aria-current|\.nav-item\.active|\.bd-bar-play\.on|\.now\b|:is\(:hover,:focus-visible\)/;
test("every selected-state rule keeps text readable on its own fill", () => {
  const seen = [];
  for (const [file, css] of [["design-v5.css", v5], ["design-palettes.css", palettes], ["styles.css", styles]]) {
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim(), body = m[2];
      if (!SELECTED.test(sel)) continue;
      const fg = body.match(/(?:^|[;\s])color:\s*var\((--nc-[\w-]+)\)/)?.[1];
      const fill = body.match(/(?:^|[;\s])background(?:-color)?:\s*var\((--nc-[\w-]+)\)/)?.[1];
      if (!fg || !fill) continue;
      const a = VEL[fg], b = VEL[fill];
      assert.ok(a && b, `${file}: ${sel} uses unresolved ${fg}/${fill}`);
      seen.push(sel);
      assert.ok(ratio(a, b) >= 4.5, `${file}: "${sel}" ${fg} on ${fill} = ${ratio(a, b).toFixed(2)}:1`);
    }
  }
  assert.ok(seen.length >= 3, `expected selected-state rules, got ${seen.length}`);
});

test("selected states: Vellum overrides exist and are not scoped to a removed attribute", () => {
  assert.doesNotMatch(palettes, /\[data-nc-palette\]/);
  for (const sel of ['.bd-views:not(.nav-local) button[aria-pressed="true"]', '.bd-views.nav-local button[aria-pressed="true"]',
    '.bd-crumbs button[aria-current="step"]', '.bd-picker-chips button[aria-pressed="true"]',
    '.bd-nav-model[aria-current="true"]', '.bd-cov-choice[aria-pressed="true"]', 'nav.tabs .nav-item.active a']) {
    assert.ok(palettes.includes(sel), `Vellum override for ${sel}`);
  }
  // text on a transparent selected state sits on page / surface / raised / chrome
  for (const bgv of ["--nc-bg", "--nc-surface", "--nc-raised", "--nc-chrome"]) {
    for (const fgv of ["--nc-bone", "--nc-secondary"]) assert.ok(ratio(VEL[fgv], VEL[bgv]) >= 4.5, `${fgv} on ${bgv}`);
  }
});

test("toast, notice and update notice meet WCAG AA in Vellum", () => {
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

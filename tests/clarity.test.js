/**
 * Static checks that keep docs/builder/CLARITY-RULES.md true (ticket K16).
 * No browser: strings and stylesheets are read as text. A check whose rule is
 * still being built is `test.todo` with the rule id; a real violation that
 * needs more than a one-line fix runs with `{ todo }`, so it is reported but
 * does not fail the suite. Flip either to a plain `test` when the rule lands.
 * Browser-only checks (first model offset, folded row height, sideways
 * scroll at 360/390/1280 px, EN and ES) are listed in tests/ui/CLARITY-BROWSER.md.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROSTER } from "../web/js/i18n.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const msgSrc = read("../web/js/builder/messages.js");

// messages.js keeps its table private: evaluate just the object literal.
const start = msgSrc.indexOf("const UI = {") + "const UI = ".length;
const UI = new Function(`return ${msgSrc.slice(start, msgSrc.indexOf("\n};", start) + 2)}`)();
const keys = Object.keys(UI);

/** Every visible string: [where, text]. */
const strings = [];
for (const k of keys) UI[k].forEach((s, i) => s && strings.push([`UI.${k}[${["en", "es"][i]}]`, s]));
for (const [k, e] of Object.entries(ROSTER)) for (const l of ["en", "es"]) if (e[l]) strings.push([`ROSTER.${k}.${l}`, e[l]]);

const holes = (re) => strings.filter(([, s]) => re.test(s)).map(([w, s]) => `${w}: ${s}`);

// ---- Words (W1, owner decisions) ----
test("W1: glossary words are gone from visible strings", () => {
  assert.deepEqual(holes(/\bwarnings?\b|\bfielded\b|\bAFF\b|\bAFIN\b|\baviso/i), []);
});

test("W1: Keyword, not affinity, in visible strings", () => {
  assert.deepEqual(holes(/\baffinit(y|ies)\b|\bafinidad/i), []);
});

// ---- Twins ----
test("every EN string has an ES twin with the same placeholders", () => {
  const bad = [];
  for (const k of keys) {
    const [en, es] = UI[k];
    if (!es) { bad.push(`${k}: no Spanish`); continue; }
    const ph = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join();
    if (ph(en) !== ph(es)) bad.push(`${k}: placeholders differ`);
    // Spanish may split one English form by gender or number ("falta|faltan"); the reverse loses it.
    if (en.split("|").length > es.split("|").length) bad.push(`${k}: English has plural forms Spanish lacks`);
  }
  assert.deepEqual(bad, []);
});

test("every roster label has both languages", () => {
  assert.deepEqual(Object.entries(ROSTER).filter(([, e]) => !e.en || !e.es).map(([k]) => k), []);
});

// ---- Numbers carry units (N1) ----
test("N1: no string is a bare count placeholder", () => {
  const bare = strings.filter(([, s]) => /^\{(n|count|total|budget|limit)\}\s*$/.test(s.trim()));
  assert.deepEqual(bare.map(([w]) => w), []);
});

// ---- Stylesheets (L13, D2, U1) ----
const screenCss = ["styles.css", "design-v5.css", "design-palettes.css", "select.css"]
  .map(f => [f, read(`../web/${f}`).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ""))]);
const cssLines = (re, skip) => screenCss.flatMap(([f, css]) =>
  css.split("\n").map((l, i) => [`${f}:${i + 1}`, l]).filter(([, l]) => re.test(l) && !(skip && skip.test(l)))
    .map(([w, l]) => `${w} ${l.trim().slice(0, 90)}`));

test("L13: no text-overflow: ellipsis in any stylesheet", () => {
  assert.deepEqual(cssLines(/text-overflow\s*:\s*ellipsis/), []);
});

test("L13: no line-clamp", () => {
  assert.deepEqual(cssLines(/line-clamp/), []);
});

test("D2: no rounded corners or pills", () => {
  assert.deepEqual(cssLines(/border-radius\s*:\s*(?!0\s*[;}!]|0\s*$|inherit|none)(?=\S)/), []);
});

test("D2: no blurred shadows or blur filters", () => {
  const len = String.raw`-?\d*\.?\d+(?:px|rem|em)`;
  const blurred = new RegExp(`(?:box|text)-shadow\\s*:[^;]*?${len}\\s+${len}\\s+0*[1-9]\\d*(?:\\.\\d+)?(?:px|rem|em)`);
  assert.deepEqual(cssLines(blurred), []);
  assert.deepEqual(cssLines(/\bfilter\s*:\s*blur|backdrop-filter/), []);
});

test("D2: no hard offset shadows (non-zero offset, 0 blur) in screen CSS", () => {
  const isLen = (t) => t !== undefined && /^[-+]?\d*\.?\d+(px|rem|em)?$/.test(t);
  const hardLayers = (value) => value.replace(/\([^()]*\)/g, "()").split(",")
    .map((l) => l.trim().split(/\s+/).filter((t) => t && t !== "inset"))
    .filter((t) => t.length && isLen(t[0]) && isLen(t[1]))
    .filter((t) => (parseFloat(t[0]) !== 0 || parseFloat(t[1]) !== 0) && (!isLen(t[2]) || parseFloat(t[2]) === 0))
    .map((t) => t.join(" "));
  const bad = [];
  for (const [f, css] of screenCss) {
    // Declarations and custom-property tokens (--nc-shadow, --nc-shadow-lg, ...).
    for (const m of css.matchAll(/(?:box-shadow|--[\w-]*shadow[\w-]*)\s*:\s*([^;}]*)/g)) {
      for (const layer of hardLayers(m[1])) bad.push(`${f}: ${layer}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("U1: font sizes use the --fs tokens, not raw px", () => {
  assert.deepEqual(cssLines(/font-size\s*:\s*\d+(\.\d+)?px/, /^\s*--/), []);
});

// ---- Templates (accessible names) ----
test("icon-only buttons carry an aria-label or title", () => {
  const files = ["builder-tab", "builder-campaign", "builder-play", "builder-picker", "builder-afterbattle", "builder-bazaar", "warband", "library", "gatherings"];
  const bad = [];
  for (const f of files) {
    const s = read(`../web/js/${f}.js`);
    for (const m of s.matchAll(/<button\b([^>]*)>\s*\$\{icon\([^)]*\)\}\s*<\/button>/g)) {
      if (!/aria-label|title=/.test(m[1])) bad.push(`${f}: ${m[0].slice(0, 80)}`);
    }
  }
  assert.deepEqual(bad, []);
});

// ---- Rules still being built: flip to test() when they land ----
test("K1/L4,L5 the gathering head has no 'Obols spent' or 'Models' figure", () => {
  const src = read("../web/js/builder-tab.js");
  const head = src.slice(src.indexOf("function gatheringHeadHtml"), src.indexOf("/* ---- the Edit gathering sheet"));
  assert.ok(!/obolsSpent|modelsLabel|bd-figs/.test(head));
});
test("K2/L6 a model with no stored fold state is folded; opening one folds the other", () => {
  const src = read("../web/js/builder-fold.js");
  assert.ok(/sec === "model" \? !load\(\)\[uid\]\?\.includes\(OPEN\)/.test(src));
  assert.ok(/export function openOnly/.test(src));
});
test("K9/N3 the model cost shows its sum and every figure has its unit", () => {
  const tab = read("../web/js/builder-tab.js");
  assert.ok(/export function costSumHtml/.test(tab));
  assert.ok(!/costSumHtml\(m, e, typeName, "bd-fold-sum"\)/.test(tab), "the folded row is one short row: the sum waits for the open editor");
  assert.ok(/costSumHtml\(m, e, typeName, "bd-cost-sum"\)/.test(tab), "open editor shows the sum");
  assert.ok(/<small>\$\{cost\} \$\{esc\(L\("obols"\)\)\}<\/small>/.test(tab), "chip cost has its unit");
  assert.ok(/bd-nav-cost">\$\{e\.cost\} \$\{esc\(L\("obols"\)\)\}/.test(tab), "jump row cost has its unit");
  assert.match(UI.costSumLine[0], /\{sum\} = \{total\} obols/);
  assert.match(UI.costSumLine[1], /\{sum\} = \{total\} óbolos/);
  assert.equal(UI.none[0], "None");
});
test.todo("K13/M4 an error string names what happened, what is safe, and the next step; every code has a sentence");
test.todo("K14/M5 confirm strings name the thing and what is lost; the button names the action");
test.todo("K15/W6 no '(s)' and no ternary plurals; page references in one form '(p. 72)', '(pp. 74-76)'");
test.todo("K15/W5 no typed capitals of 4 letters or more outside LABELS");
test.todo("K15/D1 no em dash in interface text");
test.todo("K15/S4 no glyph status marks in strings or templates");
test("K8/L2 one structural breakpoint: every screen width query is 860 px", () => {
  const widths = new Set();
  for (const f of ["../web/design-v5.css", "../web/design-palettes.css", "../web/select.css", "../web/styles.css"]) {
    for (const m of read(f).matchAll(/\((max|min)-width:\s*(\d+)px\)/g)) widths.add(m[1] === "min" ? +m[2] - 1 : +m[2]);
  }
  assert.deepEqual([...widths], [860]);
});
test("K5/L3 totals live in the header; no fixed bottom band; draft actions sit in the page flow", () => {
  const css = read("../web/design-v5.css"), tab = read("../web/js/builder-tab.js");
  assert.doesNotMatch(css, /\.bd-bar\{[^}]*position:fixed/);
  assert.doesNotMatch(css, /\.bd-bar\{[^}]*white-space:nowrap/);
  assert.doesNotMatch(css + tab, /nc-bar-h|nc-stack-h|nc-botbar-h|measureBar/);
  assert.match(tab, /\$sum\.innerHTML = summaryBarHtml/);
  assert.match(tab, /const bar = draftHtml\(g\)/);
});
test.todo("N5 every label on the printed roster is the screen's label for that figure");

// ---- C1: one filled (primary) action per view ----
// Counts "primary" button literals per template source. A cap is the number of
// DIFFERENT views, dialogs or steps in the file that each own one; a new primary
// must raise a cap on purpose. Navigation entries are never primary.
const PRIMARY_CAPS = {
  "../web/index.html": 3,                 // sign in (dialog), Load gathering (import), roster Print
  "../web/js/builder-tab.js": 3,          // start-first (empty), Save changes (draft bar), sheet Done
  "../web/js/builder-campaign.js": 1,     // Start campaign
  "../web/js/builder-afterbattle.js": 2,  // Begin/Next and Finish: one per step
  "../web/js/builder-picker.js": 4,       // remove choice, other choices, Done: one per sheet
  "../web/js/builder-play.js": 0,
  "../web/js/builder-bazaar.js": 0,
  "../web/js/library.js": 0,
  "../web/js/print.js": 0,
  "../web/js/dialog.js": 1,               // the confirm button
};
for (const [file, cap] of Object.entries(PRIMARY_CAPS)) {
  test(`C1: ${file.split("/").pop()} has at most ${cap} primary button literal(s)`, () => {
    const n = (read(file).match(/class="primary"|"secondary" : "primary"|"primary" : "secondary"/g) || []).length;
    assert.ok(n <= cap, `${file}: ${n} primary literals, cap ${cap}`);
  });
}
test("C1: navigation entries are not primary", () => {
  const all = ["builder-campaign.js", "builder-tab.js", "builder-afterbattle.js"].map((f) => read(`../web/js/${f}`)).join("\n");
  for (const act of ["ab-open", "sheet-open", "load-sample", "import", "view"]) {
    assert.ok(!new RegExp(`class="primary"[^>]*data-act="${act}"`).test(all), `${act} must not be primary`);
  }
});
test("C1: the header Print is outlined except in the print queue", () => {
  assert.match(read("../web/js/main.js"), /toggle\("quiet", current !== "cards\/queue"\)/);
});
test("C1: selected states are lines, not fills", () => {
  const css = read("../web/design-palettes.css");
  // One look per menu level (CLARITY-RULES C8), none of them a fill.
  // Epitaph: the open section tab is an ink outline cut at its top corners, no fill.
  assert.match(css, /html header\.app nav\.tabs \.nav-item\.active\{background:transparent;border-color:var\(--nc-bone\)/);
  assert.match(css, /html header\.app nav\.tabs \.nav-item\.active::before\{[^}]*linear-gradient\(to bottom right/);
  // The open view tab is an ink cut-corner cell (a state, C8 level 2), white words.
  assert.match(css, /\.bd-views:not\(\.nav-local\) button\[aria-pressed="true"\]\{\s*background:linear-gradient[^}]*color:var\(--nc-on-primary\);font-weight:700/);
  assert.match(css, /\.bd-views\.nav-local button\[aria-pressed="true"\]\{\s*background:transparent;[^}]*text-decoration:underline/);
  assert.match(css, /\.bd-crumbs li\.now button,[\s\S]*?background:transparent;[^}]*border-top-color:var\(--nc-bone\)/);
  assert.match(css, /\.bd-picker-chips button\[aria-pressed="true"\]\{\s*background:transparent;[^}]*--ep-line:var\(--nc-bone\)/, "a chosen filter is an ink plaque line, not a fill");
  assert.match(css, /\.bd-nav-model\[aria-current="true"\]\{border-left-color:var\(--nc-bone\)/, "the models list marks the current card with a left bar, not the outline of a tab");
  const tab = read("../web/js/builder-tab.js");
  assert.match(tab, /\$\{gatheringHeadHtml\(g, ev\)\}\$\{viewTabsHtml\(\)\}/, "view tabs sit under the gathering head, inside it");
  assert.match(css, /html \.bd-nav-model\[aria-current="true"\]\{background:transparent/);
});

// ---- Epitaph (docs/design-system/EPITAPH.md) ----
test("Epitaph: one button size, so buttons in a row line up", () => {
  const css = read("../web/design-v5.css");
  const m = css.match(/html :is\(button\.primary,button\.secondary[^{]*button\.quiet[^{]*\)\{([^}]*)\}/);
  assert.ok(m, "the one-size button rule exists");
  for (const p of [/min-height:var\(--nc-target\) !important/, /padding:0 var\(--s4\) !important/, /font-size:var\(--fs-s\) !important/, /line-height:1\.2 !important/]) assert.match(m[1], p);
});
test("Epitaph: plaques are drawn by background layers, never by border-radius or shadows", () => {
  const css = read("../web/design-v5.css");
  assert.match(css, /--ep-w:1.5px;--ep-w1:1px;--ep-b:var\(--ep-w\);--ep-b-strong:2\.5px;--ep-c-ctl:8px;--ep-c-chip:5px;--ep-c-card:14px/);
  assert.match(css, /linear-gradient\(to bottom right,transparent calc\(50% - \.4px\),var\(--ep-line\)/);
});

// ---- No dropdowns (choice controls) ----
// Every <select> in the app is only the hidden source of truth for a choice
// control (web/js/choice.js): a radio row for short fixed choices (data-seg),
// a full-list dialog for the rest. A native select stays visible only where
// listed in NATIVE below, with the reason. This pins how many <select>
// templates each file may hold; a new one needs a place here.
import { readdirSync } from "node:fs";
const SELECT_ALLOW = {
  "index.html": 5,                 // gathering switcher, language, 2 paper sizes, library category
  "js/builder-bazaar.js": 2,       // the select() helper (scenario, Bazaar, after the battle) and its doc line
  "js/builder-campaign.js": 16,    // campaign view: stash Give to (2), hire, treasures, ambitions, give/move, model improvements, battle log
  "js/builder-tab.js": 3,          // add-model, model type, lair table
};
const NATIVE = {};                 // visible native selects: none

test("SEL1: <select> templates stay within the allow-list; none is left native", () => {
  const files = ["index.html", ...readdirSync(new URL("../web/js/", import.meta.url)).filter(f => f.endsWith(".js") && f !== "choice.js").map(f => `js/${f}`)];
  const found = Object.fromEntries(files.map(f => [f, (read(`../web/${f}`).match(/<select\b/g) || []).length]).filter(([, n]) => n));
  assert.deepEqual(found, SELECT_ALLOW);
  assert.deepEqual(NATIVE, {});
  for (const f of files) assert.ok(!/<select[^>]*data-native/.test(read(`../web/${f}`)), `${f}: data-native select`);
});

test("SEL2: short fixed choices are radio rows (data-seg)", () => {
  const src = ["index.html", "js/builder-campaign.js"].map(f => read(`../web/${f}`)).join("\n");
  for (const id of ["lang-select", "roster-paper", "paper-select", "led-stat", "bl-result"]) {
    assert.match(src, new RegExp(`<select id="${id}"[^>]*data-seg`), id);
  }
  const ab = read("../web/js/builder-afterbattle.js");
  assert.match(ab, /"ab-result"[^\n]*seg: true/);
  assert.match(ab, /"ab-mal-stat"[^\n]*seg: true/);
});

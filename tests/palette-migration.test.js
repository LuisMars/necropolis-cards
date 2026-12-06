// Removed palettes migrate to the closest kept one (all were dark -> Obsidian).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "../web/js/design-palettes.js"), "utf8");
function load(stored) {
  const store = { "necropolis-ui-palette-v56": stored };
  const meta = { content: "#101011" };
  const root = { lang: "en", dataset: {} };
  const ctx = {
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    document: { documentElement: root, readyState: "complete", addEventListener() {}, dispatchEvent() {},
      querySelector: s => s.includes("theme-color") ? meta : null, querySelectorAll: () => [] },
    window: { addEventListener() {} }, matchMedia: () => ({ matches: false, addEventListener() {} }),
    MutationObserver: class { observe() {} }, CustomEvent: class {},
  };
  vm.runInNewContext(src, ctx);
  return { store, meta, root };
}

test("removed palettes load as Obsidian and the stored value is rewritten", () => {
  for (const old of ["ink-bone", "soft-ash", "slate"]) {
    const { store, root, meta } = load(old);
    assert.equal(store["necropolis-ui-palette-v56"], "obsidian");
    assert.equal(root.dataset.ncPalette, "obsidian");
    assert.equal(meta.content, "#0c0c0d");
  }
});

test("kept palettes are untouched; theme-color follows Vellum", () => {
  const v = load("vellum");
  assert.equal(v.store["necropolis-ui-palette-v56"], "vellum");
  assert.equal(v.meta.content, "#dcd6ca");
});

test("sync prefs migrate too", async () => {
  const { migratePalette, PALETTES } = await import("../web/js/sync/local.js");
  assert.deepEqual(PALETTES, ["auto", "obsidian", "vellum"]);
  assert.equal(migratePalette("slate"), "obsidian");
  assert.equal(migratePalette("vellum"), "vellum");
});

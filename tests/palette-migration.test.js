// Vellum is the only theme: any stored or synced palette value is ignored and deleted.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const KEY = "necropolis-ui-palette-v56";
const src = fs.readFileSync(path.join(__dirname, "../web/js/design-palettes.js"), "utf8");
function load(stored) {
  const store = { [KEY]: stored };
  const ctx = { localStorage: { getItem: k => store[k] ?? null, removeItem: k => { delete store[k]; } } };
  vm.runInNewContext(src, ctx);
  return store;
}

test("any stored palette value is deleted on load", () => {
  for (const old of ["obsidian", "vellum", "auto", "ink-bone", "soft-ash", "slate", "junk"]) {
    assert.equal(KEY in load(old), false, old);
  }
});

test("the page script sets no theme attribute and the markup has no theme control", () => {
  assert.doesNotMatch(src, /dataset|matchMedia/);
  const html = fs.readFileSync(path.join(__dirname, "../web/index.html"), "utf8");
  assert.doesNotMatch(html, /nc-theme-select|data-nc-palette/);
  assert.match(html, /name="theme-color" content="#ffffff"/);
});

test("sync no longer knows palettes", async () => {
  const local = await import("../web/js/sync/local.js");
  assert.equal(local.PALETTES, undefined);
  assert.equal(local.migratePalette, undefined);
});

// The unsaved-draft dot beside Gatherings is one solid square: no border or ring (it read as nested squares).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
test("nav-dot is a single solid square", () => {
  const css = fs.readFileSync(new URL("../web/design-v5.css", import.meta.url), "utf8");
  const rule = css.match(/\.nav-dot\{[^}]*\}/)[0];
  assert.doesNotMatch(rule, /border:|box-shadow/);
  assert.match(rule, /background:var\(--nc-bone\)/);
});

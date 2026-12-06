import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { lightInk } from "../web/js/lightink.js";
import { label } from "../web/js/builder/messages.js";

const dir = new URL("../templates/", import.meta.url);

test("light ink drops banner, watermark and splotch art on every template", () => {
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".svg"))) {
    const out = lightInk(readFileSync(new URL(f, dir), "utf8"));
    assert.doesNotMatch(out, /img-029-048|img-014-024|img-032-056|img-058-098/, f);
    assert.doesNotMatch(out, /-rgba\.png/, f);
  }
});

test("light ink keeps text, rules and the stat frame, and turns the banner title black", () => {
  const src = readFileSync(new URL("leader.svg", dir), "utf8");
  const out = lightInk(src);
  assert.match(out, /img-029-049/);
  assert.equal((out.match(/<text\b/g) || []).length, (src.match(/<text\b/g) || []).length);
  assert.equal((out.match(/<line\b/g) || []).length, (src.match(/<line\b/g) || []).length);
  assert.match(out, /\.banner-title\s*\{[^}]*fill:\s*#000000/);
  assert.match(out, /JSL Blackletter/);
});

test("a splotch injected at render time is dropped too", () => {
  const svg = '<svg><image xlink:href="images/alpha/img-010-013-rgba.png" opacity="0.2"/><text>x</text></svg>';
  assert.equal(lightInk(svg), "<svg><text>x</text></svg>");
});

test("Spanish strings exist", () => {
  assert.match(label("inkToggle", "es"), /tinta/);
  assert.match(label("optInk", "es"), /tinta/);
});

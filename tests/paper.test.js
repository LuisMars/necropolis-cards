import { test } from "node:test";
import assert from "node:assert/strict";
import { PAPERS, normPaper, gridMargins, gridFits, pageRule } from "../web/js/paper.js";
import { label, fill } from "../web/js/builder/messages.js";

test("both grids fit both papers, centred", () => {
  for (const p of ["a4", "letter"]) for (const gap of [false, true]) {
    assert.ok(gridFits(p, gap), `${p} gap=${gap}`);
  }
  const m = gridMargins("letter", true);
  assert.ok(Math.abs(m.x - 9.45) < 1e-9 && Math.abs(m.y - 3.7) < 1e-9);
});

test("unknown paper falls back to A4", () => {
  assert.equal(normPaper("legal"), "a4");
  assert.equal(normPaper(null), "a4");
  assert.match(pageRule("letter"), /size: letter portrait/);
  assert.match(pageRule("x"), /size: A4 portrait/);
  assert.equal(PAPERS.letter.h, 279.4);
});

test("the checklist is worded in both languages and names the paper", () => {
  for (const l of ["en", "es"]) {
    assert.match(fill(label("checkText", l), { paper: "Letter" }), /Letter/);
    assert.ok(label("checkTitle", l) && label("paperLabel", l));
  }
});

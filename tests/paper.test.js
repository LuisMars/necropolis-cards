import { test } from "node:test";
import assert from "node:assert/strict";
import { PAPERS, pageMm, normPaper, gridMargins, gridFits, pageRule } from "../web/js/paper.js";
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

test("roster page geometry: A4 keeps 297 / 268 / 250, Letter shrinks with the paper", () => {
  assert.deepEqual(pageMm("a4"), { w: 210, h: 297, body: 268, list: 250 });
  assert.deepEqual(pageMm("nonsense"), pageMm("a4"));
  const l = pageMm("letter");
  assert.equal(l.h, 279.4);
  assert.equal(l.body, 250.4);
  assert.equal(l.list, 232.4);
});

test("the List fits fewer lines on Letter, never more than on A4", async () => {
  const { fitFontPt } = await import("../web/js/rosterlist.js");
  const rows = Array.from({ length: 10 }, (_, i) => ({ name: "M" + i, gear: [{ label: "Arms", text: "x ".repeat(60) }] }));
  assert.ok(fitFontPt(rows, { pageMm: pageMm("letter").list }) <= fitFontPt(rows, { pageMm: pageMm("a4").list }));
});

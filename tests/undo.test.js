import { test } from "node:test";
import assert from "node:assert/strict";
import { pushUndo, popUndo, canUndo, clearUndo, rebaseUndo, UNDO_LIMIT } from "../web/js/builder/undo.js";
import { label } from "../web/js/builder/messages.js";

const saved = { id: "a", models: [] };

test("undo steps back through edits, newest first, and empties", () => {
  clearUndo("a");
  const one = { id: "a", models: [1] };
  assert.equal(canUndo("a", saved), false);
  pushUndo("a", saved, saved);
  pushUndo("a", one, saved);
  assert.equal(canUndo("a", saved), true);
  assert.deepEqual(popUndo("a", saved), one);
  assert.deepEqual(popUndo("a", saved), saved);
  assert.equal(popUndo("a", saved), null);
  assert.equal(canUndo("a", saved), false);
});

test("a snapshot is a copy, so later edits to the original don't leak in", () => {
  clearUndo("a");
  const g = { id: "a", models: [1] };
  pushUndo("a", g, saved);
  g.models.push(2);
  assert.deepEqual(popUndo("a", saved).models, [1]);
});

test("the stack is capped, and dropped when the saved copy changes", () => {
  clearUndo("a");
  for (let i = 0; i < UNDO_LIMIT + 10; i++) pushUndo("a", { id: "a", n: i }, saved);
  let n = 0;
  while (popUndo("a", saved)) n++;
  assert.equal(n, UNDO_LIMIT);
  pushUndo("a", saved, saved);
  assert.equal(canUndo("a", { id: "a", models: [9] }), false);
  assert.equal(popUndo("a", { id: "a", models: [9] }), null);
});

test("undo wording exists in both languages", () => {
  assert.equal(label("undone", "es"), "Deshecho");
  assert.equal(label("undo", "en"), "Undo");
});

test("save keeps the stack: rebase re-keys it to the new saved copy", () => {
  clearUndo("a");
  const edited = { id: "a", models: [1] };
  pushUndo("a", saved, saved);
  rebaseUndo("a", saved, edited);
  assert.equal(canUndo("a", saved), false);
  assert.equal(canUndo("a", edited), true);
  assert.deepEqual(popUndo("a", edited), saved);
});

test("rebase ignores a stack recorded against another saved copy", () => {
  clearUndo("a");
  pushUndo("a", saved, saved);
  rebaseUndo("a", { id: "a", models: [7] }, { id: "a", models: [8] });
  assert.equal(canUndo("a", saved), true);
});

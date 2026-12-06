/** Undo for edits to a gathering: a capped stack of earlier working copies,
 *  one stack per gathering. Pure data, no page. A stack is only good while
 *  the saved copy is the one it was recorded against; once that changes
 *  (an import, a save elsewhere) it is dropped. */

export const UNDO_LIMIT = 50;
const stacks = new Map();   // gathering id -> { saved: json of the saved copy, snaps: [gathering] }

/** Remember `before` (the copy about to be changed). `saved` is the stored copy or undefined. */
export function pushUndo(id, before, saved) {
  const key = JSON.stringify(saved ?? null);
  let s = stacks.get(id);
  if (!s || s.saved !== key) { s = { saved: key, snaps: [] }; stacks.set(id, s); }
  s.snaps.push(structuredClone(before));
  if (s.snaps.length > UNDO_LIMIT) s.snaps.shift();
}

/** Take the latest snapshot back, or null when there is none. */
export function popUndo(id, saved) {
  const s = stacks.get(id);
  if (!s || s.saved !== JSON.stringify(saved ?? null)) { stacks.delete(id); return null; }
  return s.snaps.pop() ?? null;
}

export const canUndo = (id, saved) => {
  const s = stacks.get(id);
  return !!s && s.saved === JSON.stringify(saved ?? null) && s.snaps.length > 0;
};
export const clearUndo = (id) => { stacks.delete(id); };

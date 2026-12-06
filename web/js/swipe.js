/**
 * Swipe down to put a dialog away, on touch screens. A pull of SWIPE_MIN px
 * or more, more down than sideways, from the top of the dialog's scroll (so
 * scrolling a list still works) and not from a text field, closes it the
 * way Escape does.
 */
export const SWIPE_MIN = 60;

/** Whether a drag from (x0,y0) to (x1,y1) is a swipe down. */
export const isSwipeDown = (x0, y0, x1, y1) => y1 - y0 >= SWIPE_MIN && Math.abs(x1 - x0) < y1 - y0;

/** The nearest scrollable ancestor of `el` inside `dlg`, or `dlg` itself. */
function scroller(el, dlg) {
  for (let n = el; n && n !== dlg; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1 && getComputedStyle(n).overflowY !== "visible") return n;
  }
  return dlg;
}

export function initSwipe(doc = document) {
  let start = null;
  doc.addEventListener("touchstart", (e) => {
    start = null;
    const el = e.target, dlg = el.closest?.("dialog[open]");
    if (!dlg || e.touches.length !== 1 || el.closest("input,textarea,select,[contenteditable]")) return;
    if (scroller(el, dlg).scrollTop > 0) return;
    start = { dlg, x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  doc.addEventListener("touchend", (e) => {
    const s = start;
    start = null;
    const t = e.changedTouches[0];
    if (s && s.dlg.open && isSwipeDown(s.x, s.y, t.clientX, t.clientY)) s.dlg.close("cancel");
  }, { passive: true });
}

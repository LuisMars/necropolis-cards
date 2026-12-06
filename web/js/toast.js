/** One transient message with an optional action button (Undo). The player
 *  has `ms` to act; a newer toast replaces the one on screen. */
let current = null;

export function showToast(text, { action = "", onAction = null, ms = 10000 } = {}) {
  hideToast();
  const el = document.createElement("div");
  el.className = "nc-toast";
  el.setAttribute("role", "status");
  const span = document.createElement("span");
  span.textContent = text;
  el.append(span);
  if (action) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "secondary"; b.textContent = action;
    b.addEventListener("click", () => { hideToast(); onAction?.(); });
    el.append(b);
  }
  document.body.append(el);
  current = { el, timer: setTimeout(hideToast, ms) };
}

export function hideToast() {
  if (!current) return;
  clearTimeout(current.timer);
  current.el.remove();
  current = null;
}

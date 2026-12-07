/**
 * THE component set. Views build HTML strings from these and nothing else
 * draws a control. Every interactive element carries `data-act` (handled by
 * the one action table in app.js) and `data-fk` (a stable focus key, so a
 * full re-render puts focus back where it was).
 *
 * Plus the three runtime pieces: dialogs, the toast and menus.
 */
import { escapeHtml as esc } from "../../web/js/util.js";
import { icon } from "./icons.js";
import { t, lang } from "./words.js";
import { initSwipe } from "../../web/js/swipe.js";

export { esc, icon };

/** data-act, data-<arg> and data-fk for an action with arguments. */
export function act(name, args = {}) {
  if (!name) return "";
  const parts = [`data-act="${esc(name)}"`];
  for (const [k, v] of Object.entries(args)) if (v !== undefined && v !== null) parts.push(`data-${k}="${esc(v)}"`);
  const fk = [name, ...Object.values(args).filter(v => v !== undefined && v !== null)].join(":");
  parts.push(`data-fk="${esc(fk)}"`);
  return parts.join(" ");
}

/** A button. kind: quiet (text) | line (framed) | primary (ink, one per view) | danger. */
export function btn(name, label, { kind = "line", ic, args, attrs = "", cls = "", disabled = false, type = "button" } = {}) {
  const fr = kind === "quiet" ? "" : " fr";
  return `<button type="${type}" class="btn ${kind}${fr}${cls ? " " + cls : ""}" ${act(name, args)} ${attrs}${disabled ? " disabled" : ""}>` +
    `${ic ? icon(ic) : ""}<span>${esc(label)}</span></button>`;
}

/** A 44 px icon button; always named (aria-label + title). */
export function ib(name, ic, label, { args, attrs = "", disabled = false, cls = "", show = false } = {}) {
  return `<button type="button" class="ib${show ? " labelled" : ""}${cls ? " " + cls : ""}" ${act(name, args)} aria-label="${esc(label)}" title="${esc(label)}" ${attrs}${disabled ? " disabled" : ""}>` +
    `${icon(ic)}${show ? `<span>${esc(label)}</span>` : ""}</button>`;
}

/** Any other control: a real button with a class, optional action and raw attributes. inner is HTML. */
export function ctl(name, inner, { cls = "", args, attrs = "", role = "" } = {}) {
  return `<button type="button"${role ? ` role="${role}"` : ""} class="${cls}" ${act(name, args)} ${attrs}>${inner}</button>`;
}

/** The two-line picker button: small label over a bold value (opens a dialog). */
export function pickBtn(name, label, value, { args, disabled = false, ic = "" } = {}) {
  return ctl(name, `<small>${esc(label)}</small><b>${esc(value)}${ic ? icon(ic) : ""}</b>`,
    { cls: "pickbtn fr", args, attrs: `aria-haspopup="dialog"${disabled ? " disabled" : ""}` });
}

/** Tabs that navigate: [{href, label, current}]. */
export function tabs(items, { label, cls = "" } = {}) {
  return `<nav class="tabs ${cls}" aria-label="${esc(label || "")}">` + items.map(it =>
    `<a href="${esc(it.href)}"${it.current ? ' aria-current="page"' : ""} data-fk="tab:${esc(it.href)}">${esc(it.label)}</a>`).join("") + `</nav>`;
}

/**
 * A segmented choice: [{value, label, note, disabled, reason}].
 * `name` is the action; the chosen value goes in data-value.
 */
export function seg(name, options, value, { label, args = {}, cls = "", cols } = {}) {
  const n = cols || options.length;
  const why = options.filter(o => o.disabled && o.reason);
  return `<div class="seg ${cls}" role="radiogroup" aria-label="${esc(label || "")}" data-n="${n}">` +
    options.map(o => `<button type="button" role="radio" class="fr" aria-checked="${o.value === value}" ${act(name, { ...args, value: o.value })}` +
      `${o.disabled ? " disabled" : ""}${o.reason ? ` title="${esc(o.reason)}"` : ""}>` +
      `<b>${esc(o.label)}</b>${o.note ? `<small>${esc(o.note)}</small>` : ""}</button>`).join("") +
    `</div>` + (why.length ? `<p class="seg-why">${why.map(o => esc(o.reason)).filter((x, i, a) => a.indexOf(x) === i).join(" ")}</p>` : "");
}

/** − value +. */
export function stepper(name, value, { label, min = 0, max = Infinity, args = {}, unit = "" } = {}) {
  return `<span class="step" role="group" aria-label="${esc(label)}">` +
    ib(name, "minus", `${label}: −1`, { args: { ...args, by: -1 }, disabled: value <= min }) +
    `<output aria-live="polite">${esc(value)}${unit ? `<span class="vh"> ${esc(unit)}</span>` : ""}</output>` +
    ib(name, "plus", `${label}: +1`, { args: { ...args, by: 1 }, disabled: value >= max }) + `</span>`;
}

/** A themed checkbox row. */
export function check(name, label, on, { args = {}, disabled = false } = {}) {
  return `<label class="chk"><input type="checkbox" ${act(name, args)}${on ? " checked" : ""}${disabled ? " disabled" : ""}><span>${esc(label)}</span></label>`;
}

/** A text field. `name` is the input action (fires on change). */
export function field(name, label, value, { args = {}, ph = "", type = "text", cls = "", hideLabel = false, unit = "", attrs = "" } = {}) {
  const id = `f-${name}-${Object.values(args).join("-")}`.replace(/[^\w-]/g, "_");
  return `<div class="fld ${cls}"><label class="lbl${hideLabel ? " vh" : ""}" for="${id}">${esc(label)}</label>` +
    `<span class="box fr"><input id="${id}" type="${type}" value="${esc(value ?? "")}" ${act(name, args)}` +
    `${ph ? ` placeholder="${esc(ph)}"` : ""} autocomplete="off" ${attrs}>${unit ? `<span class="unit">${esc(unit)}</span>` : ""}</span></div>`;
}

/** An info or problem line: icon + words. */
export function note(text, kind = "info", { html = false, id = "" } = {}) {
  return `<p class="note ${kind === "prob" ? "prob" : "info"}"${id ? ` id="${esc(id)}"` : ""}>${icon(kind === "prob" ? "triangle-alert" : "info")}<span>${html ? text : esc(text)}</span></p>`;
}

/** Stat labels as the book prints them in the stat block. */
const STAT_LABELS = {
  en: { ap: "AP", move: "Move", violence: "Violence", ranged: "Ranged", hp: "HP" },
  es: { ap: "PA", move: "M", violence: "Violencia", ranged: "A Distancia", hp: "HP" },   // the Spanish book's stat block (i18n-es.md)
};
export const STATS = ["ap", "move", "violence", "ranged", "hp"];
export const statLabel = (k) => (STAT_LABELS[lang()] || STAT_LABELS.en)[k];
/** "6″" for move, the number otherwise; "none" for an empty Ranged. */
export function statValue(k, v) {
  if (v === null || v === undefined || v === "" || v === "—" || v === "-") return t("noneShort");
  if (k === "move") return `${v}″`;
  if (k === "violence" || k === "ranged") return `${v}+`;
  return String(v);
}

/**
 * The stat strip. `old` (same shape) strikes changed values. With `tap`
 * (args for the action "stat-term") every cell is a button that opens the
 * stat's term box; never use it inside another button.
 */
export function stats(s, { old = null, cls = "", tap = null, only = null } = {}) {
  const keys = only ? STATS.filter(k => only.includes(k)) : STATS;
  return `<div class="stats${keys.length !== STATS.length ? " n" + keys.length : ""} ${cls}" role="group" aria-label="${esc(t("statsChange"))}">` + keys.map(k => {
    const v = statValue(k, s?.[k]);
    const o = old ? statValue(k, old[k]) : v;
    const changed = old && o !== v;
    const inner = `<i>${esc(statLabel(k))}</i><b>${changed ? `<s>${esc(o)}</s>` : ""}${esc(v)}</b>`;
    return tap
      ? `<button type="button" class="cell${changed ? " chg" : ""}" ${act("stat-term", { ...tap, stat: k })} aria-haspopup="dialog">${inner}</button>`
      : `<span${changed ? ' class="chg"' : ""}>${inner}</span>`;
  }).join("") + `</div>`;
}

/* ---- dialogs -------------------------------------------------------------- */

let openers = [];
let swipeOn = false;
/**
 * Open a dialog. `body` and `foot` are HTML. Returns the <dialog>; it is
 * removed on close and focus goes back to the opener.
 */
export function openDialog({ id, title, body, foot = "", cls = "", onClose, opener = document.activeElement, label, setup }) {
  document.getElementById(id)?.remove();
  const d = document.createElement("dialog");
  d.id = id;
  d.className = `dlg fr l ${cls}`;
  d.setAttribute("aria-labelledby", `${id}-t`);
  d.innerHTML = `<div class="dlg-in"><header class="dlg-head"><h2 id="${id}-t" tabindex="-1">${esc(title)}</h2>` +
    ib("dlg-close", "x", label || t("close"), { args: { dlg: id } }) + `</header>` +
    `<div class="dlg-body">${body}</div>${foot ? `<footer class="dlg-foot">${foot}</footer>` : ""}</div>`;
  document.body.append(d);
  openers.push(opener);
  d.addEventListener("close", () => {
    d.remove();
    const back = openers.pop();
    onClose?.(d.returnValue);
    if (back?.isConnected) back.focus();
    else document.querySelector(`[data-fk="${CSS.escape(back?.dataset?.fk || "")}"]`)?.focus();
  });
  // A click on the backdrop (outside the frame) closes, like Esc.
  d.addEventListener("click", (e) => {
    const r = d.getBoundingClientRect();
    if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close("cancel");
  });
  setup?.(d);   // fill the dialog before it is shown
  d.showModal();
  d.querySelector(`#${id}-t`).focus();
  if (!swipeOn) { swipeOn = true; initSwipe(document); }   // swipe down closes any open dialog
  return d;
}
export const closeDialog = (id, value = "") => document.getElementById(id)?.close(value);

/** Yes/no in the app's own dialog. Resolves true when confirmed. */
export function confirmBox(text, { ok, danger = false, title } = {}) {
  return new Promise((resolve) => {
    let yes = false;
    const d = openDialog({
      id: "dlg-confirm", title: title || ok, cls: "small",
      body: `<p>${esc(text)}</p>`,
      foot: btn("dlg-close", t("cancel"), { kind: "line", args: { dlg: "dlg-confirm" } }) +
        btn("confirm-yes", ok, { kind: danger ? "danger" : "primary" }),
      onClose: () => resolve(yes),
    });
    d.querySelector('[data-act="confirm-yes"]').addEventListener("click", () => { yes = true; d.close("ok"); });
    if (danger) d.querySelector(".dlg-foot [data-act='dlg-close']")?.focus();   // a destructive question starts on Cancel
  });
}

/* ---- toast ---------------------------------------------------------------- */

let toastTimer = 0;
/** One line at the bottom; optional Undo. Replaces any earlier toast. */
export function toast(text, { action, onAction, ms = 10000 } = {}) {
  document.querySelector(".toast")?.remove();
  clearTimeout(toastTimer);
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.innerHTML = `<span>${esc(text)}</span>` + (action ? `<button type="button" class="btn quiet">${icon("undo-2")}<span>${esc(action)}</span></button>` : "");
  if (action) el.querySelector("button").addEventListener("click", () => { el.remove(); onAction?.(); });
  document.body.append(el);
  toastTimer = setTimeout(() => el.remove(), ms);
}
export const hideToast = () => document.querySelector(".toast")?.remove();

/* ---- menus ---------------------------------------------------------------- */

/** A popover menu under `anchor`: [{act, args, label, ic, bad}]. */
export function openMenu(anchor, items) {
  closeMenu();
  const m = document.createElement("div");
  m.className = "menu fr";
  m.setAttribute("role", "menu");
  m.innerHTML = items.map(it => `<button type="button" role="menuitem" class="${it.bad ? "bad" : ""}" ${act(it.act, it.args)}>${it.ic ? icon(it.ic) : ""}<span>${esc(it.label)}</span></button>`).join("");
  document.body.append(m);
  const r = anchor.getBoundingClientRect();
  const w = m.offsetWidth;
  m.style.top = `${r.bottom + scrollY + 2}px`;
  m.style.left = `${Math.max(8, Math.min(r.right + scrollX - w, innerWidth - w - 8))}px`;
  anchor.setAttribute("aria-expanded", "true");
  m._anchor = anchor;
  m.querySelector("button")?.focus();
  m.addEventListener("keydown", (e) => {
    const bs = [...m.querySelectorAll("button")];
    const i = bs.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); bs[(i + 1) % bs.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
    if (e.key === "Escape") { e.preventDefault(); closeMenu(true); }
  });
}
export function closeMenu(refocus = false) {
  const m = document.querySelector(".menu");
  if (!m) return false;
  m._anchor?.setAttribute("aria-expanded", "false");
  if (refocus) m._anchor?.focus();
  m.remove();
  return true;
}

/** "45 obols left", or "15 obols over" in red with an icon. */
export function leftHtml(left, cls = "left-obols") {
  if (left == null) return "";
  return left < 0 ? `<span class="${cls} bad">${icon("triangle-alert")}${esc(t("obolsOverN", { n: -left }))}</span>` : `<span class="${cls}">${esc(t("obolsLeftN", { n: left }))}</span>`;
}

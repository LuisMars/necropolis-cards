/**
 * Settings dialog (language, sync, app, printed inventory backup), the Import
 * dialog and the share actions. Not a route: opened by the "settings" action.
 * The words, the importer and the share functions live in settings-io.js; the
 * update/install logic in settings-pwa.js.
 *
 * Boot: this module starts sync (resume), the service worker and the online
 * listeners by itself once loaded. The lead calls importSharedHash(location.hash)
 * after the data bundle is loaded.
 */
import { state, saveLang } from "../../../web/js/state.js";
import { storage } from "../../../web/js/gatherings.js";
import { createSync } from "../../../web/js/sync/sync.js";
import { createCouchClient, configuredUrl, normalizeName } from "../../../web/js/sync/couch.js";
import { label, fill, plural } from "../../../web/js/builder/messages.js";
import { esc, btn, seg, field, note, openDialog, confirmBox, toast } from "../ui.js";
import { t, addWords, lang } from "../words.js";
import { render as rerender } from "../app.js";
import { pwa, startPwa, checkUpdate, applyUpdate, install } from "./settings-pwa.js";
import * as io from "./settings-io.js";

export { shareLink, companionLink, exportJson, backupJson, importSharedHash, importText } from "./settings-io.js";

addWords({
  stTheme:      ["Theme", "Tema"],
  stThemeAuto:  ["Auto", "Automático"],
  stThemeLight: ["Light", "Claro"],
  stThemeDark:  ["Dark", "Oscuro"],
  stThemeHelp:  ["Auto follows this device's setting. Printing is always on white paper.", "Automático sigue el ajuste de este dispositivo. Siempre se imprime sobre papel blanco."],
  stLanguage:      ["Language", "Idioma"],
  stImportIntro:   ["Paste a Companion App export or link, a share link or a backup made here, or choose a file. It is saved as a new gathering and nothing else changes.",
                    "Pega una exportación o enlace de la Companion App, un enlace para compartir o una copia hecha aquí, o elige un archivo. Se guarda como un Séquito nuevo y nada más cambia."],
  stImportBox:     ["JSON or link", "JSON o enlace"],
  stImportPh:      ["Paste here", "Pega aquí"],
  stImportGo:      ["Import", "Importar"],
  stImportEmpty:   ["Paste something first, or choose a file.", "Pega algo primero, o elige un archivo."],
  stChooseFile:    ["Choose a file", "Elegir un archivo"],
  stSharedCopyAsk: ["This gathering is already saved here as \"{name}\" and differs from the shared one. Save the shared one as a copy? The saved one is not changed.",
                    "Este Séquito ya está guardado aquí como «{name}» y es distinto del compartido. ¿Guardar el compartido como copia? El guardado no cambia."],
  stClipBlocked:   ["The browser blocked the clipboard. Copy it from the box below.", "El navegador ha bloqueado el portapapeles. Cópialo desde el cuadro de abajo."],
  stLinkLabel:     ["Link", "Enlace"],
  stShareTitle:    ["Share link", "Enlace para compartir"],
  stCompanionTitle:["Companion App link", "Enlace de la Companion App"],
  stInvTitle:      ["Printed inventory backup", "Copia del inventario de impresas"],
  stDownloaded:    ["Saved {name}", "Guardado {name}"],
  stInvReplaceAsk: ["This file has {n} cards. Your printed counts on this device ({was} cards) will be replaced by it.",
                    "Este archivo tiene {n} cartas. Tus cuentas de impresas en este dispositivo ({was} cartas) se sustituirán por él."],
  stInvIntro:      ["Which cards you have already printed. Save it as a file or copy it, and bring it back on another device.",
                    "Qué cartas ya has impreso. Guárdalo como archivo o cópialo, y recupéralo en otro dispositivo."],
  stInstallHelp:   ["Install it to open it like an app and use it offline.", "Instálala para abrirla como una app y usarla sin conexión."],
});

const L = (k, vars) => fill(label(k, lang()), vars);
const ID = "dlg-settings";

/* ---- sync (driven directly; no fixed DOM ids) ------------------------------ */
const baseUrl = configuredUrl();
let host = "";
try { host = new URL(baseUrl).host; } catch {}
let sync = null, syncState = { phase: "off", user: null, conflicts: [], lastSyncAt: 0 };
let formError = "", email = "", busy = false, pulls = 0, announced = 0;

function startSync() {
  if (sync || !host) return;
  sync = createSync({ storage, client: createCouchClient({ baseUrl }), copyName: (n) => `${n} ${L("syncCopySuffix")}`.trim() });
  syncState = { ...sync.state };
  sync.subscribe((s) => {
    syncState = s;
    if (s.pulls !== pulls) { pulls = s.pulls; try { rerender(); } catch {} }
    if (s.phase === "conflicts" && s.conflicts.length !== announced && !document.getElementById(ID)) setTimeout(() => actions.settings(), 0);
    announced = s.phase === "conflicts" ? s.conflicts.length : 0;
    redraw("st-sync");
  });
  addEventListener("online", () => sync.sync());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync.sync(); });
  sync.resume();
}

const time = (ms) => { if (!ms) return L("syncUnknownTime"); try { return new Date(ms).toLocaleString(lang() === "es" ? "es" : "en"); } catch { return String(ms); } };
const ERRORS = { offline: "syncErrOffline", unauthorized: "syncErrUnauthorized", forbidden: "syncErrForbidden", notReady: "syncErrNotReady", tooLarge: "syncErrTooLarge" };
const errText = (code) => L(ERRORS[code] || "syncErrOther");

function syncStatus(s) {
  if (!s.user) return formError ? "" : L("syncOff");
  if (busy || s.phase === "syncing") return L("syncWorking");
  if (s.phase === "conflicts") return plural("syncConflictCount", s.conflicts.length, lang());
  if (s.phase === "ok") return L("syncDone") + (s.ignored ? ` ${plural("syncIgnored", s.ignored, lang())}` : "");
  if (s.phase === "error") return errText(s.error);
  return "";
}

const side = (x) => x.deleted ? L("syncDetailDeleted", { time: time(x.at) }) : L("syncDetail", { models: x.models, time: time(x.at) });

function syncSection() {
  if (!host) return "";
  const s = syncState, on = !!s.user;
  const conflicts = (s.conflicts || []).map(c => `<fieldset class="st-conf"><legend>${esc(L("syncConflictTitle", { name: c.local.name || c.server.name || L("untitled") }))}</legend>
    <p>${esc(L("syncConflictIntro"))}</p>
    <dl><dt>${esc(L("syncThisDevice"))}</dt><dd>${esc(side(c.local))}</dd><dt>${esc(L("syncServer"))}</dt><dd>${esc(side(c.server))}</dd></dl>
    <div class="row">${[["mine", "syncKeepThis"], ["server", "syncKeepServer"], ["both", "syncKeepBoth"]].map(([ch, k]) => btn("st-resolve", L(k), { args: { name: c.name, choice: ch } })).join("")}</div></fieldset>`).join("");
  const status = syncStatus(s);
  return `<section class="sec st-sec" id="st-sync"><h2>${esc(L("syncTitle"))}</h2>
    <p class="st-help">${esc(t("stSyncNote", { server: host }))}</p>` +
    (on
      ? `<p><b>${esc(L("syncSignedInAs", { user: s.user }))}</b></p><p class="st-help">${esc(s.lastSyncAt ? L("syncLast", { time: time(s.lastSyncAt) }) : L("syncNever"))}</p>` +
        (s.phase === "error" && s.error ? note(errText(s.error), "prob") : "") +
        `<div class="row">${btn("st-sync-now", L("syncNow"), { disabled: s.phase === "syncing" })}${btn("st-signout", L("syncSignOut"), { kind: "line", disabled: s.phase === "syncing" })}</div>`
      : `<div class="st-form">${field("st-email", L("syncEmail"), email, { type: "email", attrs: 'autocomplete="username" inputmode="email"' })}
         ${field("st-pass", L("syncPassword"), "", { type: "password", attrs: 'autocomplete="current-password"' })}</div>` +
        (formError ? note(formError, "prob") : "") +
        `<div class="row">${btn("st-signin", L("syncSignIn"), { kind: "primary", disabled: busy })}${btn("st-signup", L("syncSignUp"), { kind: "line", disabled: busy })}</div>`) +
    (status ? `<p class="st-status" role="status" aria-live="polite">${esc(status)}</p>` : `<p class="st-status vh" role="status" aria-live="polite"></p>`) +
    conflicts + `</section>`;
}

/* ---- the dialog ------------------------------------------------------------ */

function appSection() {
  const inst = pwa.canInstall ? btn("st-install", L("pwaInstall"), { kind: "line" }) : "";
  const ios = pwa.ios && !pwa.canInstall ? `<p class="st-help">${esc(L("pwaIosHint"))}</p>` : "";
  const res = { checking: "pwaChecking", uptodate: "pwaUpToDate", available: "pwaAvailable", offline: "pwaOffline", unsupported: "pwaUnsupported" }[pwa.result];
  return `<section class="sec st-sec" id="st-app"><h2>${esc(L("pwaTitle"))}</h2>
    <p class="st-help">${esc(t("stInstallHelp"))}</p>${ios}
    <p>${esc(pwa.version ? L("pwaVersion", { v: pwa.version }) : L("pwaNoVersion"))}</p>
    <div class="row">${inst}${btn("st-check", L("pwaCheck"), { kind: "line", disabled: pwa.result === "checking" })}
    ${pwa.waiting ? btn("st-update", L("pwaUpdate"), { kind: "line" }) : ""}</div>
    ${res ? `<p class="st-status" role="status" aria-live="polite">${esc(L(res))}</p>` : ""}</section>`;
}

/** Screen theme: light, dark or auto (follows the device); set before paint by index.html. */
const THEME_KEY = "necropolis-ui-theme-v1";
const theme = () => document.documentElement.dataset.theme || "auto";

function body() {
  return `<section class="sec st-sec"><h2>${esc(t("stLanguage"))}</h2>` +
    seg("st-lang", [{ value: "en", label: "English" }, { value: "es", label: "Español" }], lang(), { label: t("stLanguage") }) + `</section>` +
    `<section class="sec st-sec"><h2>${esc(t("stTheme"))}</h2>` +
    seg("st-theme", [{ value: "auto", label: t("stThemeAuto") }, { value: "light", label: t("stThemeLight") }, { value: "dark", label: t("stThemeDark") }], theme(), { label: t("stTheme") }) +
    `<p class="st-help">${esc(t("stThemeHelp"))}</p></section>` +
    syncSection() + appSection() +
    `<section class="sec st-sec" id="st-inv"><h2>${esc(t("stInvTitle"))}</h2><p class="st-help">${esc(t("stInvIntro"))}</p>
      <div class="row">${btn("st-inv-export", L("invExportFile"), { kind: "line", ic: "download" })}${btn("st-inv-copy", L("invCopy"), { kind: "line", ic: "copy" })}${btn("st-inv-import", L("invImportFile"), { kind: "line", ic: "upload" })}</div></section>`;
}

/** Re-draw one section of the open dialog (or all of it with no id). */
function redraw(id) {
  const d = document.getElementById(ID);
  if (!d) return;
  const el = id && d.querySelector(`#${id}`);
  const keepFocus = document.activeElement?.dataset?.fk;
  if (id === "st-sync" || id === "st-app") {
    if (!el) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = id === "st-sync" ? syncSection() : appSection();
    if (el.contains(document.activeElement) && document.activeElement.matches("input")) return;   // never rebuild a field being typed in
    el.replaceWith(tmp.firstElementChild);
  } else {
    d.querySelector(".dlg-body").innerHTML = body();
    d.querySelector(`#${ID}-t`).textContent = t("settings");
    d.querySelector('[data-act="dlg-close"]').setAttribute("aria-label", t("close"));
  }
  if (keepFocus) document.querySelector(`#${ID} [data-fk="${CSS.escape(keepFocus)}"]`)?.focus({ preventScroll: true });
}

async function submit(signingUp) {
  const d = document.getElementById(ID);
  const e = d.querySelector('[data-act="st-email"]'), p = d.querySelector('[data-act="st-pass"]');
  email = e.value;
  const name = normalizeName(email);
  formError = "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(name)) formError = L("syncErrNeedEmail");
  else if (!p.value) formError = L("syncErrNeedPassword");
  else if (signingUp && p.value.length < 8) formError = L("syncErrShortPassword");
  if (formError) { redraw("st-sync"); d.querySelector(`[data-act="${!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(name) ? "st-email" : "st-pass"}"]`)?.focus(); return; }
  const pw = p.value;
  busy = true; redraw("st-sync");
  const r = await (signingUp ? sync.signUp : sync.signIn)(name, pw);
  busy = false;
  if (r.status !== "ok") {
    formError = r.status === "unauthorized" ? L("syncErrBadLogin") : r.status === "conflict" ? L("syncErrTaken") : errText(r.status);
  } else { email = ""; }
  redraw("st-sync");
  if (r.status !== "ok") document.getElementById(ID)?.querySelector('[data-act="st-email"]')?.focus();
}

export const actions = {
  settings: (d, el) => {
    startSync();
    const dlg = openDialog({ id: ID, title: t("settings"), cls: "sheetlike", body: body(), opener: el || document.activeElement });
    dlg.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches('[data-act="st-pass"]')) { e.preventDefault(); submit(false); } });
  },
  import: (d, el) => { document.getElementById("dlg-g")?.close(); document.getElementById("dlg-menu")?.close(); io.openImport(el); },
  "im-go": () => io.importGo(),
  "im-file": () => io.pickImportFile(),
  share: () => io.shareLink(),
  "companion-link": () => io.companionLink(),
  export: () => io.exportJson(),
  backup: () => io.backupJson(),
  "st-theme": (d) => {
    const v = ["light", "dark"].includes(d.value) ? d.value : "auto";
    try { localStorage.setItem(THEME_KEY, v); } catch {}
    document.documentElement.dataset.theme = v;
    redraw();
  },
  "st-lang": (d) => {
    state.lang = d.value === "es" ? "es" : "en";
    saveLang();
    rerender();
    redraw();
  },
  "st-signin": () => submit(false),
  "st-signup": () => submit(true),
  "st-sync-now": () => sync?.sync(),
  "st-signout": async () => { await sync?.signOut(); formError = ""; redraw("st-sync"); document.getElementById(ID)?.querySelector('[data-act="st-email"]')?.focus(); },
  "st-resolve": (d) => sync?.resolve(d.name, d.choice),
  "st-check": () => checkUpdate().then(() => redraw("st-app")),
  "st-update": () => applyUpdate(),
  "st-install": () => install(),
  "st-inv-export": () => io.exportInventory(),
  "st-inv-copy": () => io.copyInventory(),
  "st-inv-import": () => io.pickInventoryFile(),
};

export const inputs = {
  "st-email": (v) => { email = v; },
  "st-pass": () => {},
  "im-text": () => {},
};

/* ---- start the services (once, no screen needed) -------------------------- */
if (typeof document !== "undefined") {
  let told = false;
  startPwa((p) => {
    redraw("st-app");
    if (p.waiting && !told) { told = true; toast(L("pwaNewVersion"), { action: L("pwaUpdate"), onAction: applyUpdate, ms: 30000 }); }
    if (!p.waiting) told = false;
  });
  setTimeout(startSync, 0);
}

export const render = () => "";

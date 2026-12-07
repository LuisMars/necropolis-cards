/**
 * Moving gatherings in and out: the Import dialog's parser (Companion JSON,
 * Companion link, share link, builder backup), the share/export functions the
 * Edit gathering flow offers, the startup #import=... link, and the printed
 * inventory backup. Nothing here overwrites a saved gathering without asking:
 * a backup or share whose id is already saved becomes a copy.
 */
import { state, savePrinted, cardId } from "../../../web/js/state.js";
import { store } from "../../../web/js/gatherings.js";
import { slug } from "../../../web/js/builder/catalog.js";
import { isLink, decodeLink, linkUrl } from "../../../web/js/builder/codec.js";
import { fromAppJson, toAppJson } from "../../../web/js/builder/appjson.js";
import { FORMAT, copyGathering } from "../../../web/js/builder/gathering.js";
import { isShare, decodeShare, shareUrl } from "../../../web/js/builder/share.js";
import { label, plural, fill } from "../../../web/js/builder/messages.js";
import { toast, confirmBox, openDialog, field, btn } from "../ui.js";
import { t, lang } from "../words.js";
import { S, cat, go, render as rerender, working } from "../app.js";

const L = (k, vars) => fill(label(k, lang()), vars);

/* ---- the importer --------------------------------------------------------- */

/** Save a gathering that came from a backup or a share link; never overwrite. */
function keep(g, notes) {
  const name = g.name || L("untitled");
  const existing = store.get(g.id);
  if (!existing) { store.save(g); notes.push(L("backupRestored", { name })); return g; }
  if (JSON.stringify(existing) === JSON.stringify(g)) { store.save(existing); notes.push(L("alreadySaved", { name })); return existing; }
  const copy = copyGathering(g, L("copyOfName", { name }));
  store.save(copy);
  notes.push(L("backupCopied", { name }));
  return copy;
}

/**
 * Turn pasted text into a saved gathering. Returns { g, notes } or throws an
 * Error whose message is the plain sentence to show (nothing was changed).
 */
export async function importText(text) {
  text = String(text || "").trim();
  if (!text) throw new Error(t("stImportEmpty"));
  const notes = [];
  if (isShare(text)) {
    const g = await decodeShare(text);
    if (!g) throw new Error(L("sharedBad"));
    return { g: keep(g, notes), notes };
  }
  let made;
  if (isLink(text)) {
    const { gathering, unknown } = decodeLink(text, cat());
    if (!gathering.models.length) throw new Error(L("linkNoModels"));
    for (const id of unknown) notes.push(L("unknownAppId", { id }));
    made = gathering;
  } else {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error(L("badJson", { error: e.message })); }
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(L("notAGathering"));
    if (data.format === FORMAT) {
      if (!data.id || !Array.isArray(data.models)) throw new Error(L("notAGathering"));
      return { g: keep(data, notes), notes };
    }
    const { gathering, unmatched } = fromAppJson(data, cat());
    for (const u of unmatched) notes.push(L("noBuilderMatch", { where: u.where, name: u.name }));
    if (!gathering.models.length) throw new Error(L("notAGathering"));
    made = gathering;
  }
  store.save(made);
  notes.unshift(plural("savedGathering", made.models.length, lang()));
  return { g: made, notes };
}

/** Run an import from the dialog: errors stay in the dialog, success goes to the gathering. */
async function runImport(text) {
  const err = document.getElementById("im-err");
  const show = (msg) => { if (err) { err.hidden = !msg; err.textContent = msg || ""; } };
  show("");
  try {
    const { notes } = await importText(text);
    S.open.clear(); S.newForm = false;
    document.getElementById("dlg-import")?.close("ok");
    go("gatherings");
    rerender();
    toast(notes.join(" "));
  } catch (e) { show(e.message || L("actionFailed")); }
}

export function openImport(opener) {
  openDialog({
    id: "dlg-import", title: t("importLink"), cls: "", opener,
    body: `<p>${t("stImportIntro")}</p>
      <div class="fld"><label class="lbl" for="im-text">${t("stImportBox")}</label>
      <span class="box fr"><textarea id="im-text" data-act="im-text" data-fk="im-text" rows="6" spellcheck="false" autocomplete="off" placeholder="${t("stImportPh").replace(/"/g, "&quot;")}"></textarea></span></div>
      <p class="note prob st-err" id="im-err" role="alert" hidden></p>
      <div class="row">${btn("im-file", t("stChooseFile"), { kind: "line", ic: "file-input" })}</div>`,
    foot: btn("dlg-close", t("cancel"), { kind: "line", args: { dlg: "dlg-import" } }) + btn("im-go", t("stImportGo"), { kind: "primary", ic: "upload" }),
  });
}

export function pickImportFile() {
  const i = document.createElement("input");
  i.type = "file"; i.accept = ".json,application/json,text/plain";
  i.onchange = async () => {
    const f = i.files?.[0];
    if (!f) return;
    let text;
    try { text = await f.text(); } catch { const e = document.getElementById("im-err"); if (e) { e.hidden = false; e.textContent = L("invReadFailed"); } return; }
    const box = document.getElementById("im-text");
    if (box) box.value = text;
    runImport(text);
  };
  i.click();
}
export const importGo = () => runImport(document.getElementById("im-text")?.value);

/* ---- startup share link (#import=...) ------------------------------------- */

/** Offer a shared gathering from the address bar. Call once the data is loaded. */
export async function importSharedHash(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (!isShare(h)) return false;
  const clear = () => history.replaceState(null, "", location.pathname + location.search + `#${S.route || "gatherings"}`);
  const g = await decodeShare(h);
  if (!g) { clear(); toast(L("sharedBad")); return false; }
  const name = g.name || L("untitled");
  const existing = store.get(g.id);
  let saved = null;
  if (existing && JSON.stringify(existing) === JSON.stringify(g)) {
    store.save(existing); saved = existing;
  } else {
    const ask = existing
      ? t("stSharedCopyAsk", { name: existing.name || L("untitled") })
      : L("sharedOpenAsk", { name, n: (g.models || []).length });
    if (await confirmBox(ask, { ok: existing ? L("importCopyBtn") : L("sharedSaveBtn"), title: name })) {
      const copy = existing ? copyGathering(g, L("copyOfName", { name })) : g;
      store.save(copy); saved = copy;
    }
  }
  clear();
  if (saved) { S.open.clear(); S.newForm = false; go("gatherings"); rerender(); toast(L("backupRestored", { name: saved.name || name })); }
  return !!saved;
}

/* ---- share and export (the Edit gathering flow adds the buttons) ---------- */

const stem = (g) => slug(g.name) || "gathering";

function download(name, data) {
  const blob = new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copy `text`; when the browser blocks the clipboard, show it in a dialog to copy by hand. */
async function copyOrShow(text, doneKey, title) {
  try { await navigator.clipboard.writeText(text); toast(L(doneKey)); return true; }
  catch {
    openDialog({
      id: "dlg-link", title,
      body: `<p>${t("stClipBlocked")}</p>` +
        field("st-link", t("stLinkLabel"), text, { attrs: "readonly" }),
      foot: btn("dlg-close", t("close"), { kind: "line", args: { dlg: "dlg-link" } }),
    });
    document.querySelector('#dlg-link input')?.select();
    return false;
  }
}

/** The full link: the whole gathering (names, campaign) in the address-bar hash. */
export async function shareLink(g = working()) {
  const url = await shareUrl(g, location.origin + location.pathname);
  return copyOrShow(url, "shareCopied", t("stShareTitle"));
}
/** The Companion App link (ids only). */
export function companionLink(g = working()) {
  return copyOrShow(linkUrl(g, cat()), "linkCopied", t("stCompanionTitle"));
}
/** The Companion App JSON, as a file. */
export function exportJson(g = working()) {
  download(`${stem(g)}.json`, toAppJson(g, cat()));
  toast(t("stDownloaded", { name: `${stem(g)}.json` }));
}
/** The full builder backup (restores as it was), as a file. */
export function backupJson(g = working()) {
  download(`${stem(g)}-backup.json`, g);
  toast(t("stDownloaded", { name: `${stem(g)}-backup.json` }));
}

/* ---- printed inventory ---------------------------------------------------- */

export function inventoryObject() {
  const printed = Object.entries(state.printed || {})
    .filter(([, n]) => n > 0)
    .map(([id, n]) => { const sp = id.indexOf(" "); return { key: id.slice(0, sp), name: id.slice(sp + 1), printed: n }; })
    .sort((a, b) => (a.key + a.name).localeCompare(b.key + b.name));
  return { app: "necropolis-card-printer", kind: "printed-inventory", version: 1, printed };
}

export function exportInventory() {
  const o = inventoryObject();
  download("necropolis-printed-inventory.json", o);
  toast(plural("invExported", o.printed.length, lang()));
}
export async function copyInventory() {
  const text = JSON.stringify(inventoryObject(), null, 2);
  await copyOrShow(text, "invCopied", t("stInvTitle"));
}

/** Parse an exported inventory: our shape, a bare list, or a { "<key> <name>": n } map. Throws a plain sentence. */
export function parseInventory(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(L("invBadJson")); }
  let entries;
  if (Array.isArray(data)) entries = data;
  else if (data && Array.isArray(data.printed)) entries = data.printed;
  else if (data && typeof data === "object") {
    entries = Object.entries(data).map(([id, n]) => { const sp = String(id).indexOf(" "); return sp < 0 ? null : { key: id.slice(0, sp), name: id.slice(sp + 1), printed: n }; }).filter(Boolean);
  } else throw new Error(L("invBadFormat"));
  const next = {};
  for (const e of entries) {
    if (!e || !e.key || !e.name) continue;
    const n = Math.max(0, Math.floor(Number(e.printed) || 0));
    if (n > 0) next[cardId(e.key, e.name)] = n;
  }
  return next;
}

export function pickInventoryFile() {
  const i = document.createElement("input");
  i.type = "file"; i.accept = ".json,application/json,text/plain";
  i.onchange = async () => {
    const f = i.files?.[0];
    if (!f) return;
    let next;
    try { next = parseInventory(await f.text()); } catch (e) { toast(e.message || L("invReadFailed")); return; }
    const n = Object.keys(next).length;
    const was = Object.keys(state.printed || {}).length;
    if (!(await confirmBox(t("stInvReplaceAsk", { n, was }), { ok: L("invImportFile"), title: L("invImportFile") }))) return;
    state.printed = next;
    savePrinted();
    rerender();
    toast(plural("invImported", n, lang()));
  };
  i.click();
}

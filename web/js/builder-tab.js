/**
 * Builder tab — create and edit gatherings (rulebook pp.17-42).
 *
 * Laid out as a gathering sheet: the models on the left, and beside them a
 * ledger that stays in view — who the gathering is, what it costs, what is
 * wrong with it, and what to do with it.
 *
 * Edits go into a draft (web/js/gatherings.js), not the saved gathering:
 * every change clones the working copy, changes the clone and redraws, with
 * costs, stats and warnings recomputed by builder/rules.js. "Save changes"
 * commits the draft, "Discard" drops it, so options and gear can be tried
 * out freely. Nothing is blocked; a broken rule shows on its model.
 *
 * Hand-off to the rest of the app goes through the Companion App JSON the
 * gathering exports (builder/appjson.js): the roster view renders it and
 * the importer's card matching queues its cards.
 *
 * The page is the Gatherings destination. Its view switch (Gathering /
 * Campaign / Roster) is driven by the address (main.js routes
 * #gatherings, #gatherings/campaign and #gatherings/roster to `setView`);
 * the buttons only ask for a new address.
 */

import { enhanceSelects } from "./select.js";
import { icon } from "./lucide.js";
import { state, saveQueue } from "./state.js";
import { $, escapeHtml, whenPointerFree } from "./util.js";
import { pickField } from "./i18n.js";
import { playHtml, playAction, toggleRule as togglePlayRule, toggleReserve as togglePlayReserve, keepAwake, undoPlay } from "./builder-play.js";
import { confirmDialog, numberDialog } from "./dialog.js";
import { store, drafts } from "./gatherings.js";
import { showToast } from "./toast.js";
import { pushUndo, popUndo, canUndo, clearUndo, rebaseUndo } from "./builder/undo.js";
import { applyPayload, payloadCards } from "./import.js";
import { evaluate, campaignStarted, AFFINITIES, allowedAffinities as allowedFor, forcedAffinity, covenantAllows, applyForcedAffinities, lockMana, switchCovenantAffinities } from "./builder/rules.js";
import { newGathering, newModel } from "./builder/gathering.js";
import { toAppJson } from "./builder/appjson.js";
import { linkUrl, defaultWeapon } from "./builder/codec.js";
import { shareUrl } from "./builder/share.js";
import { categoryOf, slug } from "./builder/catalog.js";
import { describe, describeAffinityChanges, covenantReason, label, itemName, plural, fill } from "./builder/messages.js";
import {
  ensureCampaign, buyGear, sellGear, discardGear, recruitPrice, recruit, retype, record, stashGear, takeGear, channelBonuses, startingWeapon,
  weaponLocked, carriedBy, dismissModel, buyPrice, deployCosts, payDeployment, startAfterBattle,
} from "./builder/campaign.js";
import { loadSample } from "./import.js";
import { isFolded, setFolded, forgetFolds, openOnly } from "./builder-fold.js";
import { ruleLines, openKey, headLine, damageTerm, STAT_TERMS } from "./builder/rulehelp.js";
import { initPicker, openPicker, openRemove, openChoice, refreshPicker, stashable } from "./builder-picker.js";
import { stashHtml, campaignHtml, campaignChange, campaignClick, setFold, toggleTreasure, setNotice, failText } from "./builder-campaign.js";
import { bazaarChange, bazaarClick } from "./builder-bazaar.js";
import { afterBattleHtml, afterBattleChange, afterBattleClick, syncRequired } from "./builder-afterbattle.js";

const $pick   = $("bd-pick");
const $body   = $("bd-body");
const $draft  = $("bd-draft-slot");   // after every tab, so its bar sticks on the Roster too
const $newBtn = $("bd-new");
/** The covenant picked on the first-visit screen, until the gathering starts. */
let firstCov = null;
/** Start just made a gathering: draw it, then open the leader list. */
let openLeaderNext = false;
const $dupBtn = $("bd-dup");
const $delBtn = $("bd-del");
const $importBtn = $("bd-import");

let hooks = {};
let retypeNote = 0;       // obols the last type change took from the treasury
let statusFn = null;      // one line of feedback from the last action: a function that gives its HTML in the current language
let statusTimer = 0, statusView = "";
const statusHtml = () => {
  if (statusFn && statusView !== view) { statusFn = null; clearTimeout(statusTimer); }   // another view: it no longer applies
  return statusFn ? statusFn() : "";
};
/** Show a line of feedback until the player leaves the view or ~8 s pass; null clears it. */
function setStatus(fn) {
  statusFn = fn; statusView = view;
  clearTimeout(statusTimer);
  if (fn) statusTimer = setTimeout(() => { statusFn = null; document.querySelectorAll(".bd-status").forEach(n => n.remove()); }, 8000);
}
let ownOpen = false;      // the gathering's own problems, listed under their count
let summaryOpen = false;  // every warning listed, opened from the ledger
/* Opening "After the battle" only shows the wizard. The sequence is written to
 * the gathering (and so makes a draft) with the player's first action in it. */
let abPreview = null;   // id of the gathering whose wizard is open but not yet written
const abOpenIn = (g) => abPreview === g?.id && !g.campaign?.afterBattle;
const abBegin = (g) => { if (abOpenIn(g)) startAfterBattle(g, {}); };
/** A copy of the gathering with the sequence started, to draw the wizard from. */
const abPreviewOf = (g) => { const c = structuredClone(g); startAfterBattle(c, {}); return c; };

let view = "gathering";   // "gathering" (build), "campaign" or "roster"
let observer = null;      // marks the model card in view in the models list

const esc = escapeHtml;
const lang = () => state.lang || "en";
const L = (k) => label(k, lang());
const catalog = () => state.catalog;

/* ---- the working copy ------------------------------------------------------ */

/** The gathering as the player sees it: its draft if there is one. */
function working() {
  const cur = store.current();
  const g = cur ? drafts.get(cur.id) || cur : null;
  // A stored model whose keyword is forced but unset or wrong is shown
  // corrected (on a copy: nothing stored changes until the player edits).
  if (g && catalog()) {
    const fixed = structuredClone(g);
    const a = applyForcedAffinities(fixed, catalog());
    const b = lockMana(fixed, catalog());
    if (a || b) return fixed;
  }
  return g;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Equal once both are in the current save format (an edit upgrades old saves as it goes). */
const sameForPlayer = (a, b) => same(ensureCampaign(structuredClone(a), catalog()), ensureCampaign(structuredClone(b), catalog()));
/** Does this gathering have changes that aren't saved? */
const dirty = (g) => !!g && !!drafts.get(g.id) && !same(drafts.get(g.id), store.get(g.id));

/** Does the gathering on screen have unsaved changes? (main.js: Print yields to Save.) */
export const hasDraft = () => dirty(store.current());

/** Step back one edit: the copy as it was before the latest change. */
function undo() {
  const cur = store.current();
  if (!cur) return;
  const prev = popUndo(cur.id, store.get(cur.id));
  if (!prev) return;
  keep(prev);
  setStatus(() => esc(L("undone")));
  renderBuilder();
}

function keep(g) {
  setStatus(null);   // "Changes saved", a copied link… no longer describe it
  // Back to exactly what is saved: no draft needed.
  if (same(g, store.get(g.id))) drafts.remove(g.id);
  else drafts.set(g);
}

/** The roster sheet's data: the gathering on screen (its draft, if any) as
 *  the Companion App JSON the roster renders, or null with none open. */
export function rosterPayload() {
  const g = catalog() ? working() : null;
  return g ? toAppJson(g, catalog()) : null;
}

/** The view the address asks for; main.js renders afterwards. */
export function setView(v) {
  view = ["gathering", "campaign", "roster", "play"].includes(v) ? v : "gathering";
}

/** Ask for a view: through the address when main.js routes, else directly. */
function goView(v) {
  if (hooks.navigate) hooks.navigate(v === "gathering" ? "gatherings" : `gatherings/${v}`);
  else { view = v; renderBuilder(); }
}

/** One line of feedback after cards were queued, with a way to the queue. */
const queuedHtml = (n) => `${esc(plural("cardsAddedN", n, lang()))} ` +
  `<button type="button" class="link" data-act="open-queue">${esc(L("openQueue"))}</button>`;

export function initBuilder({ onChange, navigate, onRender, rosterInfo, setRosterSkip, setRosterBoxes }) {
  hooks = { onChange, navigate, onRender, rosterInfo, setRosterSkip, setRosterBoxes };
  $newBtn.addEventListener("click", () => { store.save(newGathering()); setStatus(null); goView("gathering"); renderBuilder(); });
  $dupBtn.addEventListener("click", () => {
    const g = working();
    if (!g) return;
    store.save({ ...structuredClone(g), id: newGathering().id, name: `${g.name || L("untitled")} ${L("copySuffix")}` });
    renderBuilder();
  });
  $delBtn.addEventListener("click", async () => {
    const g = store.current();
    if (!g || !await confirmDialog(plural("confirmDelete", (g.models || []).length, lang(), { name: g.name || L("untitled") }), { okLabel: fill(L("deleteNamed"), { name: g.name || L("untitled") }), danger: true }) || store.current()?.id !== g.id) return;
    // Confirm first; the toast's Undo is a second safety net that puts the gathering (and its draft) back.
    const saved = store.get(g.id), draft = drafts.get(g.id);
    clearUndo(g.id); drafts.remove(g.id); store.remove(g.id); setStatus(null); renderBuilder();
    showToast(L("gatheringDeleted"), { action: L("undo"), onAction: () => {
      if (saved) store.save(saved);
      if (draft) drafts.set(draft);
      renderBuilder();
    } });
  });
  // The ⋯ menu closes on a choice, on Escape and on a tap outside it.
  const $more = document.getElementById("bd-more");
  $more.querySelector(".lib-more-panel").addEventListener("click", (e) => {
    if (e.target.closest("button")) $more.open = false;
  });
  // Ctrl/Cmd+Z undoes the last edit, unless the player is typing (native undo wins there).
  document.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() !== "z" || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable], dialog[open]")) return;
    const cur = store.current();
    if (!cur || !canUndo(cur.id, store.get(cur.id))) return;
    e.preventDefault();
    undo();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !$more.open) return;
    $more.open = false;
    $more.querySelector("summary").focus();
  });
  $body.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && e.target.closest?.(".bd-model-menu")) { e.stopPropagation(); closeModelMenus(true); }
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest?.(".bd-model-menu")) closeModelMenus();
    if ($more.open && !$more.contains(e.target)) $more.open = false;
  });
  $pick.addEventListener("change", () => {
    const g = store.get($pick.value);
    if (g) store.save(g);   // saving makes it current; its draft, if any, stays
    setStatus(null);
    renderBuilder();
  });
  $body.addEventListener("change", onChange_);
  initPicker({
    working,
    reasons: (uid, values) => new Map([...addEffects(uid, values)].filter(([, f]) => f.reason).map(([v, f]) => [v, f.reason])),
    effects: addEffects,
    add: (uid, value) => { setFolded(uid, value.split("|")[0], false); edit(g => pickerAdd(g, uid, value)); },
    remove: (uid, list, i, how) => edit(g => {
      if (how === "sell") sellGear(g, catalog(), uid, list, i);
      else if (how === "stash") stashGear(g, catalog(), uid, list, i);
      else discardGear(g, catalog(), uid, list, i);
    }),
  });
  initSheet();
  $body.addEventListener("click", onClick);
  $draft.addEventListener("click", onClick);
  // A die typed or a choice made (no redraw) can enable an Apply button.
  for (const t of ["input", "change"]) $body.addEventListener(t, () => syncRequired($body));
  // Folding sections remember whether they're open ("toggle" doesn't bubble).
  $body.addEventListener("toggle", (e) => { if (e.target.dataset?.fold) setFold(e.target.dataset.fold, e.target.open); }, true);
}

/* ---- editing --------------------------------------------------------------- */

/** Clone the working copy, let `fn` change it, keep it as the draft and
 *  redraw. The redraw waits a tick so a Tab key press lands its focus
 *  first, and waits for a pressed pointer to be released, so the button
 *  being clicked isn't replaced under it. A change that throws is dropped
 *  and says why. */
function edit(fn, act = "") {
  const cur = working();
  if (!cur) return;
  const g = structuredClone(cur);
  affinityNote = null;
  retypeNote = 0;
  try {
    const before = manaAllowances(g);
    fn(g);
    // Covenant-locked mana follows the allowance, except while the player sets it.
    if (act !== "m-mana") lockMana(g, catalog(), { topUp: manaAllowances(g) !== before });
  } catch (err) {
    setNotice(cur, failText(act, err));
    redraw();
    return;
  }
  setNotice(null);
  // Nothing the player sees changed (a change event with the same value): no draft.
  // `cur` already shows the forced keywords, so a stored copy that needs correcting
  // doesn't turn into a draft by itself.
  if (sameForPlayer(g, cur)) { redraw(); return; }
  pushUndo(cur.id, cur, store.get(cur.id));
  keep(g);
  if (affinityNote?.length) showToast(describeAffinityChanges(affinityNote, catalog(), lang()), { action: L("undo"), onAction: undo });
  affinityNote = null;
  if (retypeNote) setStatus(() => esc(L("retypeCharged").replace("{n}", retypeNote)));
  redraw();
}
let affinityNote = null;   // models whose keyword the last covenant change moved
/** Each leader's mana allowance, as a string to compare before and after an edit. */
const manaAllowances = (g) => evaluate(g, catalog()).models.map(e => e.isLeader ? e.mana : "").join();
const redraw = () => whenPointerFree(renderBuilder);

const findModel = (g, uid) => g.models.find(m => m.uid === uid);
const isLeaderKey = (key) => categoryOf(key) === "leaders";

const allowedAffinities = (key) => allowedFor(catalog(), key);
const forced = (g, key) => forcedAffinity(g, key, catalog());

/** ` disabled data-reason="…"` for a type the covenant rules out, else "". `keep` stays selectable. */
function covenantAttrs(g, key, keep) {
  const code = key === keep ? null : covenantAllows(g, key, catalog());
  return code ? ` disabled data-reason="${esc(covenantReason(code, catalog().covenant(g.covenant), catalog(), lang()))}"` : "";
}

/** A new model of type `key`, set up the way the rulebook starts it. */
function addModel(g, key) {
  const m = newModel(g, {
    profile: key,
    affinity: forced(g, key),
    weapons: [startingWeapon(catalog(), key)],
  });
  if (isLeaderKey(key)) {
    // Every leader gains Summon, and its covenant's leader trait.
    m.spells = ["spells/summon"];
    const cov = catalog().covenant(g.covenant);
    if (cov?.leader_trait) m.traits = [cov.leader_trait];
    g.models.unshift(m);
  } else {
    g.models.push(m);
  }
}

function setCovenant(g, key) {
  const old = catalog().covenant(g.covenant);
  const cov = catalog().covenant(key);
  g.covenant = key || null;
  const leader = g.models.find(m => isLeaderKey(m.profile));
  if (leader) {
    leader.traits = leader.traits.filter(t => t !== old?.leader_trait);
    if (cov?.leader_trait && !leader.traits.includes(cov.leader_trait)) leader.traits.unshift(cov.leader_trait);
  }
  // A covenant that locks the affinity sets it wherever the model allows it;
  // never silently: edit() shows which models changed.
  affinityNote = switchCovenantAffinities(g, catalog());
}

function changeProfile(g, m, key) {
  if (campaignStarted(g) && key !== m.profile) {
    const cost = retype(g, catalog(), m.uid, key);
    if (cost) retypeNote = cost;
  }
  const wasLeader = isLeaderKey(m.profile);
  const started = m.weapons.length === 1 ? startingWeapon(catalog(), m.profile) : null;
  m.profile = key;
  const allowed = allowedAffinities(key);
  const force = forced(g, key);
  if (force) m.affinity = force;
  else if (!allowed.includes(m.affinity)) m.affinity = null;
  if (isLeaderKey(key) && !wasLeader) {
    if (!m.spells.includes("spells/summon")) m.spells.unshift("spells/summon");
    const cov = catalog().covenant(g.covenant);
    if (cov?.leader_trait && !m.traits.includes(cov.leader_trait)) m.traits.unshift(cov.leader_trait);
  }
  // A model still on the weapon it started with gets the new type's (colossal,
  // a beast's Claws and Fangs, or the free Improvised one). In a campaign only
  // the free one is swapped: a paid weapon stays, and a weapon that costs is bought.
  if (m.weapons.length !== 1) return;
  const next = startingWeapon(catalog(), key);
  const free = /improvised-weapon$/.test(m.weapons[0]);
  const inCampaign = campaignStarted(g);
  if (m.weapons[0] === next || !(free || (!inCampaign && m.weapons[0] === started))) return;
  if (inCampaign && buyPrice(g, catalog(), next)) buyGear(g, catalog(), m.uid, "weapons", next);
  else m.weapons = [next];
}

const GEAR = ["weapons", "armour", "equipment"];

function addItem(g, m, list, key) {
  // In a campaign gear is bought at the Bazaar price (p.72); traits and
  // spells come from rewards, not the treasury.
  if (campaignStarted(g) && GEAR.includes(list)) return buyGear(g, catalog(), m.uid, list, key);
  // The free Improvised Weapon is only there because a model needs a
  // weapon: a real one takes its place.
  const lone = list === "weapons" && m.weapons.length === 1 &&
    /improvised-weapon$/.test(m.weapons[0]) && !/improvised-weapon$/.test(key);
  if (lone && categoryOf(key) !== "thrown-weapons") m.weapons = [];
  m[list].push(key);
}

function onChange_(e) {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const { act, uid, aff } = el.dataset;
  const v = el.value;
  if (act === "roster-boxes") { hooks.setRosterBoxes?.(el.checked); return; }
  if (act === "roster-skip") { hooks.setRosterSkip?.(el.checked); return; }
  edit(g => {
    const was = new Set(g.models.map(x => x.uid));
    if (act.startsWith("ab-")) { abBegin(g); abPreview = null; }
    if (afterBattleChange(act, el, g) || bazaarChange(act, el, g) || campaignChange(act, el, g)) return;
    const m = uid ? findModel(g, uid) : null;
    switch (act) {
      case "name":       g.name = v.trim(); break;
      case "covenant":   setCovenant(g, v); break;
      case "lair-name":  g.lair = { ...g.lair, name: v.trim() }; break;
      case "lair-pick":  if (v) g.lair = { ...g.lair, name: lairName(Number(v)) }; break;
      case "add-model":
        if (!v) break;
        // In a campaign a new minion is recruited at the Bazaar price (p.72).
        if (campaignStarted(g) && categoryOf(v) === "minions") recruit(g, catalog(), v);
        else addModel(g, v);
        // The model just added is the one open card.
        openOnly(g.models.find(x => !was.has(x.uid))?.uid, g.models.map(x => x.uid));
        break;
      case "m-name":     m.name = v.trim(); break;
      case "m-profile":  changeProfile(g, m, v); break;
      case "m-aff":      m.affinity = v || null; break;
      case "m-mana":     m.mana = { ...m.mana, [aff]: Math.max(0, parseInt(v, 10) || 0) }; break;
    }
  }, act);
}

/**
 * Campaign and after-battle actions change a clone; only a handled one is
 * kept. One that throws (a die left blank, a reward with no model) keeps
 * nothing and says why where it was pressed. `before` runs on the clone first.
 * @returns {boolean} true when the action was theirs
 */
function campaignAct(act, el, g, before = null) {
  const clone = g ? structuredClone(g) : null;
  let handled = false;
  try {
    if (act.startsWith("ab-") && act !== "ab-open") abBegin(clone);
    before?.(clone);
    handled = !!clone && (afterBattleClick(act, el, clone) || bazaarClick(act, el, clone) || campaignClick(act, el, clone));
  } catch (err) {
    setNotice(g, failText(act, err));
    redraw();
    return true;
  }
  if (handled) {
    setNotice(null);
    abPreview = null;
    pushUndo(g.id, g, store.get(g.id));
    keep(clone);
    redraw();
  }
  return handled;
}

/** The prompt before a battle is logged: pay for the sellsword, or don't. */
function askDeployment(g, act, el) {
  const { due, total } = deployCosts(g, catalog());
  const names = due.map(x => { const m = findModel(g, x.uid); return m.name || itemName(catalog(), x.key, lang()); }).join(", ");
  openChoice({
    title: L("deployPayTitle"),
    note: fill(L("deployPayNote"), { names }),
    choices: [{ how: "pay", text: fill(L("deployPay"), { n: total }) }, { how: "skip", text: L("deployNoPay") }],
    fid: el.dataset.fid,
    onPick: (how) => campaignAct(act, el, working(), how === "pay" ? (c) => payDeployment(c, catalog()) : null),
  }, act);
}

/** The head "..." menu: one button with aria-expanded, a panel of card actions. */
function setModelMenu(btn, open) {
  if (open) closeModelMenus();
  btn.setAttribute("aria-expanded", String(open));
  document.getElementById(btn.getAttribute("aria-controls")).hidden = !open;
  if (open) document.getElementById(btn.getAttribute("aria-controls")).querySelector("button:not([disabled])")?.focus();
}
function closeModelMenus(refocus = false) {
  for (const b of $body.querySelectorAll('[data-act="m-menu"][aria-expanded="true"]')) {
    setModelMenu(b, false);
    if (refocus) b.focus();
  }
}

function onClick(e) {
  const el = e.target.closest("button[data-act]");
  if (!el) return;
  const { act, uid, list, i } = el.dataset;
  const g = working();
  if (el.closest(".bd-gsheet") && SHEET_CLOSES.has(act)) sheet.close();
  if (act === "m-menu") { setModelMenu(el, el.getAttribute("aria-expanded") !== "true"); return; }
  if (el.closest(".bd-menu-panel")) closeModelMenus();
  switch (act) {
    case "new":     $newBtn.click(); return;
    case "sheet-open": openSheet(); return;
    case "sheet-close": sheet.close(); return;
    case "sheet-cov": edit(g => setCovenant(g, g.covenant === el.dataset.cov ? "" : el.dataset.cov), act); return;
    case "first-cov": firstCov = el.dataset.cov === firstCov ? null : el.dataset.cov; renderBuilder(); return;
    case "start-first": {
      const g0 = newGathering();
      if (firstCov) { setCovenant(g0, firstCov); firstCov = null; }
      store.save(g0); setStatus(null); openLeaderNext = true; goView("gathering"); renderBuilder(); return;
    }
    case "load-sample": loadSample(); return;
    case "pl-reset":
      if (g) confirmDialog(L("confirmPlayReset"), { okLabel: L("playReset"), danger: true }).then((ok) => {
        if (ok && working()?.id === g.id && playAction(g, evaluate(g, catalog()), act)) renderBuilder();
      });
      return;
    case "pl-reserve": togglePlayReserve(); renderBuilder(); return;
    case "pl-rule": togglePlayRule(el.dataset.rk); renderBuilder(); return;
    case "pl-undo": if (g && undoPlay(g)) renderBuilder(); return;
    case "pl-hp-set": {
      if (!g) return;
      const max = Number(el.dataset.max) || 0;
      numberDialog(L("playHpPrompt").replace("{max}", max), { max }).then((v) => {
        if (v === null || String(v).trim() === "" || !Number.isFinite(Number(v))) return;
        if (working()?.id === g.id && playAction(g, evaluate(g, catalog()), act, uid, Number(v))) renderBuilder();
      });
      return;
    }
    case "pl-next":
      if (g && playAction(g, evaluate(g, catalog()), act, uid)) {
        renderBuilder();
        showToast(L("playTurnToast"), { action: L("playUndo"), onAction: () => { if (working()?.id === g.id && undoPlay(g)) renderBuilder(); } });
      }
      return;
    case "pl-hp-": case "pl-hp+": case "pl-mana-": case "pl-mana+": case "pl-ap-": case "pl-ap+": case "pl-act":
      if (g && playAction(g, evaluate(g, catalog()), act, uid)) renderBuilder();
      return;
    case "view":    goView(el.dataset.view); return;
    case "rule":    { const k = el.dataset.rk; if (openRules.has(k)) openRules.delete(k); else openRules.add(k); renderBuilder(); return; }
    case "fold": {
      const opening = el.getAttribute("aria-expanded") !== "true";
      if (el.dataset.sec === "model" && opening && g) openOnly(uid, g.models.map(m => m.uid));
      else setFolded(uid, el.dataset.sec, !opening);
      renderBuilder(); return;
    }
    case "fold-all": {
      const some = g.models.some(m => isFolded(m.uid, "model"));
      for (const m of g.models) setFolded(m.uid, "model", !some);
      renderBuilder(); return;
    }
    case "t-open":  toggleTreasure(el.dataset.tid); renderBuilder(); return;
    case "import":  $importBtn.click(); return;
    case "open-queue": hooks.navigate?.("cards/queue"); return;
    case "undo":    undo(); return;
    case "save":    { const before = store.get(g.id); store.save(drafts.get(g.id)); rebaseUndo(g.id, before, store.get(g.id)); }  drafts.remove(g.id); setStatus(() => esc(L("saved"))); renderBuilder(); return;
    case "discard":
      confirmDialog(L("confirmDiscardDraft"), { okLabel: L("discard"), danger: true }).then((ok) => {
        if (ok && working()?.id === g.id) { clearUndo(g.id); drafts.remove(g.id); setStatus(null); renderBuilder(); }
      });
      return;
  }
  // Logging a battle with a sellsword deployed asks whether to pay for it
  // first (p.74). Nothing is charged unless the player chooses to.
  if (g && (act === "battle-add" || act === "ab-finish") && deployCosts(g, catalog()).total) {
    askDeployment(g, act, el);
    return;
  }
  if (act === "ab-open" && g) { abPreview = g.id; setNotice(null); redraw(); return; }
  if (act === "ab-discard" && abOpenIn(g)) { abPreview = null; redraw(); return; }
  if (act === "ab-discard" && g) {   // ask first, then run the discard through the draft flow
    confirmDialog(L("confirmDiscard"), { okLabel: L("discard"), danger: true }).then((ok) => {
      const now = working();
      if (ok && now?.id === g.id) campaignAct(act, el, now);
    });
    return;
  }
  if (campaignAct(act, el, g)) return;
  switch (act) {
    case "m-pick":     openPicker(uid, list, el.dataset.fid); break;
    case "m-mana": {   // the − / + steppers: 0 to 9, a click at the end changes nothing
      const { aff, by } = el.dataset;
      edit(g => {
        const m = findModel(g, uid);
        const n = Math.min(9, Math.max(0, (Number(m.mana?.[aff]) || 0) + Number(by)));
        m.mana = { ...m.mana, [aff]: n };
      }, act);
      break;
    }
    case "m-del-item": {
      const m = findModel(g, uid);
      // A beast's last weapon stays (its ✕ isn't drawn).
      if (weaponLocked(catalog(), m, list, i)) break;
      // In a campaign, gear coming off a model is sold or kept in the stash:
      // ask which (the free Improvised Weapon just goes).
      if (campaignStarted(g) && GEAR.includes(list) && stashable(m[list][Number(i)])) {
        openRemove(uid, list, i, `${uid}-add-${list}`);
        break;
      }
      const remove = () => edit(g => {
        const m = findModel(g, uid);
        m[list].splice(Number(i), 1);
        // A model always has a weapon: the free Improvised one comes back (as in the engine).
        if (list === "weapons" && !m.weapons.length) m.weapons.push(defaultWeapon(catalog(), m.profile));
      });
      // p.17: traits can't be removed once taken, but a campaign can have a
      // mistake to fix, so it asks rather than refuses. Before it, try freely.
      if (list === "traits" && campaignStarted(g)) {
        openChoice({
          title: fill(L("removeTitle"), { item: itemName(catalog(), m.traits[Number(i)], lang()), model: m.name || itemName(catalog(), m.profile, lang()) }),
          note: L("removeTraitNote"),
          choices: [{ how: "remove", text: L("removeAnyway") }],
          fid: `${uid}-add-traits`,
          onPick: remove,
        });
        break;
      }
      remove();
      break;
    }
    case "m-remove": {
      const m = g && findModel(g, uid);
      if (!m) break;
      const who = m.name || itemName(catalog(), m.profile, lang());
      const carried = campaignStarted(g) ? carriedBy(m) : { treasures: [], gear: [] };
      const moved = [...carried.treasures, ...carried.gear.map(e => e.key)].map(k => itemName(catalog(), k, lang()));
      const text = fill(L("confirmRemoveModel"), { name: who }) +
        (moved.length ? " " + fill(L("confirmRemoveCarried"), { items: moved.join(", ") }) : "");
      confirmDialog(text, { okLabel: L("removeModel"), danger: true }).then((ok) => {
        if (!ok || working()?.id !== g.id || !findModel(working(), uid)) return;
        const before = [...$body.querySelectorAll(".bd-model")].map(c => c.id);
        const at = before.indexOf(`bd-model-${uid}`);
        edit(g => {
          const m = findModel(g, uid);
          if (campaignStarted(g)) dismissModel(g, catalog(), uid);
          else g.models = g.models.filter(x => x.uid !== uid);
        });
        forgetFolds(uid);
        // The dialog took focus away: land on the neighbouring card.
        const cards = [...$body.querySelectorAll(".bd-model")];
        (cards[at] || cards[at - 1] || cards[0])?.focus();
      });
      break;
    }
    case "m-up":
    case "m-down":     edit(g => {
                         const k = g.models.findIndex(m => m.uid === uid);
                         const j = act === "m-up" ? k - 1 : k + 1;
                         if (j >= 0 && j < g.models.length) [g.models[k], g.models[j]] = [g.models[j], g.models[k]];
                       });
                       $body.querySelector(`[data-act="m-menu"][data-uid="${CSS.escape(uid)}"]`)?.focus(); break;
    case "lair-roll":  edit(g => { g.lair = { ...g.lair, name: lairName(rollLair()) }; }); break;
    case "cards":      queueCards(g); break;
    case "link":       copyLink(g); break;
    case "share":      copyShare(g); break;
    case "export":     download(`${fileStem(g)}.json`, toAppJson(g, catalog())); break;
    case "backup":     download(`${fileStem(g)}-backup.json`, g); break;
    case "summary":    summaryOpen = !summaryOpen; renderBuilder(); break;
    case "own-warn":   ownOpen = !ownOpen; renderBuilder(); break;
    case "goto":       gotoModel(uid); break;
    case "bar-warn":   jumpToWarning(g); break;
  }
}

/** The summary bar's warning count: open the warnings summary (away from the
 *  Gathering view) and put focus on a warning. Each press moves on to the
 *  next one, and after the last comes the first. */
let warnAt = -1;   // the warning the summary bar's button last went to
function jumpToWarning(g) {
  const evw = evaluate(g, catalog());
  // On the Gathering view, open every model with a problem, and the lists
  // holding it, so the warning is on screen and can take focus.
  if (view === "gathering") {
    let opened = false;
    g.models.forEach((m, i) => {
      const ws = evw.models[i].warnings;
      if (!ws.length) return;
      if (isFolded(m.uid, "model")) { setFolded(m.uid, "model", false); opened = true; }
      for (const w of ws) { const f = warnField(m, w); if (f && isFolded(m.uid, f)) { setFolded(m.uid, f, false); opened = true; } }
    });
    if (opened) renderBuilder();
  }
  if (hiddenWarnings(evw) && !summaryOpen) { summaryOpen = true; renderBuilder(); }
  else if (!hiddenWarnings(evw) && evw.warnings.some(w => !w.model) && !ownOpen) { ownOpen = true; renderBuilder(); }
  const all = [...$body.querySelectorAll(".bd-warn li, .bd-sum-group ul li")];
  if (!all.length) return;
  // Pressing the button moves focus to it first, so remember where we were.
  const here = all.findIndex(x => x === document.activeElement);
  const t = all[((here >= 0 ? here : warnAt) + 1) % all.length];
  warnAt = all.indexOf(t);
  t.tabIndex = -1;
  t.focus();
  t.scrollIntoView({ block: "center" });
}

/* ---- lair names (p.42) ----------------------------------------------------- */

/** D5 for the tens, D10 for the ones: 11-60. */
function rollLair() {
  const d5 = 1 + Math.floor(Math.random() * 5);
  const d10 = 1 + Math.floor(Math.random() * 10);
  return d5 * 10 + d10;
}

function lairName(roll) {
  const e = (catalog().rules.lair_names || []).find(x => x.roll === roll);
  return e ? pickField(e, "name", lang()) : "";
}

/* ---- hand-off --------------------------------------------------------------- */

/** A queue entry as a multiset key: the card and the row it prints. */
const queueKey = (e) => `${e.key}|${e.row?.name ?? ""}`;

/** The gathering's generated cards against the queue: which copies are
 *  missing from it (add only these), and whether all of them are queued. */
function queueStatus(g) {
  const cards = payloadCards(toAppJson(g, catalog()));
  const have = new Map();
  for (const e of state.queue) have.set(queueKey(e), (have.get(queueKey(e)) || 0) + 1);
  const missing = [];
  for (const c of cards) {
    const k = queueKey(c), n = have.get(k) || 0;
    if (n) have.set(k, n - 1); else missing.push(c);
  }
  return { cards, missing, all: cards.length > 0 && !missing.length };
}

/** The "Add / Remove cards to queue" button: always secondary (Print leads). */
function queueButtonHtml(g) {
  const all = queueStatus(g).all;
  return `<button type="button" class="secondary" data-act="cards">${esc(L(all ? "removeCards" : "addCards"))}</button>`;
}

function queueCards(g) {
  const q = queueStatus(g);
  applyPayload(toAppJson(g, catalog()), { queue: false });   // the roster follows this gathering
  if (q.all) {
    // One matching copy per generated card; other queue entries stay.
    for (const c of q.cards) {
      const i = state.queue.findIndex(e => queueKey(e) === queueKey(c));
      if (i >= 0) state.queue.splice(i, 1);
    }
    saveQueue();
    hooks.onChange?.();
    setStatus(() => `${esc(plural("cardsRemovedN", q.cards.length, lang()))} <button type="button" class="link" data-act="open-queue">${esc(L("openQueue"))}</button>`);
  } else {
    state.queue.push(...q.missing);
    saveQueue();
    hooks.onChange?.();
    { const n = q.missing.length; setStatus(() => queuedHtml(n)); }
  }
  renderBuilder();
}

/** The full link: the whole gathering (names, campaign) in the address-bar hash. */
async function copyShare(g) {
  const url = await shareUrl(g, location.origin + location.pathname);
  const shown = `<input class="bd-link" readonly value="${esc(url)}">`;
  setStatus(() => shown);
  renderBuilder();
  navigator.clipboard?.writeText(url).then(() => {
    setStatus(() => `${esc(L("shareCopied"))} ${shown}`);
    renderBuilder();
  }, () => {});
}

function copyLink(g) {
  const url = linkUrl(g, catalog());
  // Always show the link too, in case the clipboard is unavailable.
  const shown = `<input class="bd-link" readonly value="${esc(url)}">`;
  setStatus(() => shown);
  renderBuilder();
  navigator.clipboard?.writeText(url).then(() => {
    setStatus(() => `${esc(L("linkCopied"))} ${shown}`);
    renderBuilder();
  }, () => {});
}

const fileStem = (g) => slug(g.name) || "gathering";

function download(name, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---- rendering --------------------------------------------------------------- */

export function renderBuilder() {
  if (!catalog()) return;
  draw();
  // main.js keeps the roster sheet and the header in step with what's drawn.
  hooks.onRender?.();
}

/* ---- focus across a redraw ---------------------------------------------------
 * A redraw replaces every control, so the focused one is found again: by its
 * data-fid, else its id, else its action and the data it acts on (the ↑ of
 * model m3 is still the ↑ of m3 after it moved). When it's gone (a removed
 * chip, a model moved to the top), focus goes to the control now in its
 * place in the same model card, else to the next card, else to the control
 * at the same position on the page — never back to the top of the page. */

const CONTROLS = "button, input, select, textarea, summary";
const KEY_DATA = ["act", "uid", "list", "i", "key", "step", "by", "part", "from", "view", "take", "id", "kind", "field", "aff", "dest"];
const usable = (el) => el && !el.disabled && !el.closest("[hidden], details:not([open]) > :not(summary)");
/** The controls a player can reach, in order; a themed dropdown counts as its select. */
const controlsIn = (root) => [...root.querySelectorAll(CONTROLS)].filter(usable);
const sourceOf = (el) => el?.closest?.(".nc-select")?.querySelector(":scope > select") || el;

function focusMark() {
  const el = sourceOf(document.activeElement);
  if (!el || el === document.body || !$body.contains(el)) return null;
  const d = el.dataset || {};
  let sel = null;
  if (d.fid) sel = `[data-fid="${CSS.escape(d.fid)}"]`;
  else if (el.id) sel = `#${CSS.escape(el.id)}`;
  else if (d.act) sel = el.tagName.toLowerCase() + KEY_DATA.filter(k => d[k] != null)
    .map(k => `[data-${k}="${CSS.escape(d[k])}"]`).join("");
  const card = el.closest(".bd-model");
  const cards = [...$body.querySelectorAll(".bd-model")];
  return {
    sel,
    card: card?.id || null,
    cardIndex: card ? cards.indexOf(card) : -1,
    inCard: card ? controlsIn(card).indexOf(el) : -1,
    index: controlsIn($body).indexOf(el),
    isCard: el.classList?.contains("bd-model"),
  };
}

function restoreFocus(mark) {
  if (!mark) return;
  const exact = mark.sel && [...$body.querySelectorAll(mark.sel)].find(usable);
  if (exact) { exact.focus(); return; }
  if (mark.card) {
    const card = document.getElementById(mark.card);
    if (card && !mark.isCard) {
      const list = controlsIn(card);
      const el = list[Math.min(Math.max(mark.inCard, 0), list.length - 1)];
      (el || card).focus();
      return;
    }
    const cards = [...$body.querySelectorAll(".bd-model")];
    const next = card || cards[Math.min(mark.cardIndex, cards.length - 1)];
    if (next) { next.focus(); return; }
  }
  const list = controlsIn($body);
  list[Math.min(Math.max(mark.index, 0), list.length - 1)]?.focus();
}

/** The toolbar (New gathering, the picker, the more menu) sits in the
 *  gathering head's slot while one is drawn, so it costs no row of its own;
 *  it goes home before each redraw, since the redraw replaces the head. */
const $toolbar = $pick.closest(".bd-toolbar");
const toolbarHome = $toolbar.parentElement;
function draw() {
  // Keep focus on the same control across the redraw.
  const focused = focusMark();
  const menuUid = $body.querySelector('[data-act="m-menu"][aria-expanded="true"]')?.dataset.uid;
  if ($toolbar.parentElement !== toolbarHome) toolbarHome.prepend($toolbar);

  const all = store.list();
  const g = working();
  keepAwake(view === "play" && !!g);
  $newBtn.textContent = L("newGathering");
  $importBtn.textContent = L("import");
  $dupBtn.textContent = L("duplicate");
  $delBtn.textContent = L("delete");
  // The empty state has its own buttons.
  $dupBtn.hidden = $delBtn.hidden = $newBtn.hidden = !g;
  $importBtn.hidden = !g && $importBtn.getAttribute("aria-expanded") !== "true";
  document.getElementById("bd-more").hidden = $dupBtn.hidden && $importBtn.hidden;
  $pick.hidden = all.length < 2;
  // Nothing left in the toolbar (the empty state): no gap above the message.
  // Inline, since .bd-toolbar's display beats [hidden].
  $pick.closest(".bd-toolbar").style.display = !g && $importBtn.hidden ? "none" : "";
  $pick.innerHTML = all.map(x =>
    `<option value="${esc(x.id)}"${x.id === g?.id ? " selected" : ""}>${esc((drafts.get(x.id) || x).name || L("untitled"))}` +
    `${dirty(x) ? ` (${esc(L("unsavedShort"))})` : ""}</option>`).join("");

  if (!g) {
    $draft.innerHTML = "";
    const covs = covenantChoicesHtml(firstCov, "first-cov");
    $body.innerHTML = `<div class="bd-empty"><h2 class="bd-first-title">${esc(L("newGathering"))}</h2>
      <p class="bd-cov-prompt" id="bd-cov-prompt">${esc(L("pickCovenantFirst"))}</p>
      <div class="bd-cov-choices" role="group" aria-labelledby="bd-cov-prompt">${covs}</div>
      <button type="button" class="primary" data-act="start-first">${esc(L("startGathering"))}</button>
      <p class="bd-first-quiet"><button type="button" class="link" data-act="load-sample">${esc(L("loadSample"))}</button>
      <button type="button" class="link" data-act="import">${esc(L("import"))}</button></p></div>`;
    restoreFocus(focused);
    return;
  }
  const ev = evaluate(g, catalog());
  const bar = summaryBarHtml(g, ev);
  const head = `${gatheringHeadHtml(g, ev)}${viewTabsHtml()}${summaryOpen && hiddenWarnings(ev) ? warningSummaryHtml(g, ev) : ""}`;
  if (view === "roster") {
    $body.innerHTML = `${bar}<div class="bd-roster-head">${head}${rosterBarHtml(g)}</div>`;
  } else if (view === "play") {
    $body.innerHTML = `${bar}${head}${playHtml(g, ev, lang(), (m) => m.name || itemName(catalog(), m.profile, lang()), catalog())}`;
  } else if (view === "campaign") {
    // The Campaign view has its own lists: no models sidebar.
    $body.innerHTML = `${bar}${head}<div class="bd-main bd-campaign">${g.campaign?.afterBattle ? afterBattleHtml(g, ev) : abOpenIn(g) ? afterBattleHtml(abPreviewOf(g), evaluate(abPreviewOf(g), catalog())) : campaignHtml(g, ev)}</div>`;
  } else {
    $body.innerHTML = `${bar}${head}
      <div class="bd-layout${g.models.every(m => isFolded(m.uid, "model")) ? " all-folded" : ""}">
        <div class="bd-main">
          ${campaignStarted(g) ? `<p class="bd-hint">${esc(L("campaignShop"))}</p>` : ""}
          ${g.models.length ? g.models.map((m, i) => modelHtml(g, m, ev.models[i], i)).join("") : `<p class="bd-hint">${esc(L("noModels"))}</p>`}
          ${stashHtml(g)}
        </div>
        <aside class="bd-side">${modelsNavHtml(g, ev)}</aside>
      </div>`;
  }
  $draft.innerHTML = "";
  $body.querySelector(".bd-tools-slot")?.append($toolbar);
  watchModels();
  syncRequired($body);

  // A redraw keeps an open "..." menu open.
  const mb = menuUid && $body.querySelector(`[data-act="m-menu"][data-uid="${CSS.escape(menuUid)}"]`);
  if (mb) { mb.setAttribute("aria-expanded", "true"); document.getElementById(mb.getAttribute("aria-controls")).hidden = false; }
  restoreFocus(focused);
  if (openLeaderNext) {
    openLeaderNext = false;
    // Build the custom select now (idempotent); its first sync is queued as a
    // microtask, so a microtask queued after it runs once the trigger is shown.
    enhanceSelects($body);
    Promise.resolve().then(() => $body.querySelector('.nc-select-trigger[data-fid="add-model"]')?.click());
  }
  refreshPicker();
  drawSheet();
  measureBar();
}

/* The summary bar wraps on a phone, so the jump row sticks under its real height. */
function measureBar() {
  const bar = document.querySelector(".bd-bar");
  document.documentElement.style.setProperty("--nc-bar-h", `${bar ? bar.offsetHeight : 0}px`);
}
window.addEventListener("resize", measureBar);

/**
 * The bar fixed to the bottom of the sheet (merged with the draft actions) in every view: the same
 * figures the header opens with (spend against the first build's budget, or
 * the treasury once the campaign has started), the model count and the
 * warning count. Only the warning count is a button. It has no live region:
 * the whole body is redrawn on every edit, so one would announce on each
 * keystroke.
 */
function summaryBarHtml(g, ev) {
  const first = ev.budget != null;
  const over = first ? ev.total > ev.budget : Number(g.treasury) < 0;
  const pct = first ? Math.min(100, Math.round(ev.total / ev.budget * 100)) : 0;
  const cost = first
    ? `<span class="bd-bar-fig"><b>${ev.total}</b>/${ev.budget} <span class="bd-bar-lbl">${esc(L("obols"))}</span></span>${over ? "" : `<span class="bd-meter" aria-hidden="true"><span style="width:${pct}%"></span></span>`}`
    : `<b>${Number(g.treasury) || 0} ${esc(L("obols"))}</b> <span class="bd-bar-lbl">${esc(L("treasury"))}</span>`;
  const n = ev.warnings.length;
  return `
    <section class="bd-bar" aria-label="${esc(L("summary"))}">
      ${draftHtml(g)}
      <div class="bd-bar-row">
        <span class="bd-bar-cost${over ? " over" : ""}">${cost}${over ? `<strong class="bd-bar-over">${esc(L("overShort"))}</strong>` : ""}</span>
        <span class="bd-bar-models"><b>${g.models.length}</b> <span class="bd-bar-lbl">${esc(plural("modelsBar", g.models.length, lang()))}</span></span>
        ${n
          ? `<button type="button" class="bd-bar-warn" data-act="bar-warn" aria-label="${esc(plural("warningsGo", n, lang()))}"><span class="bd-bar-num">${icon("triangle-alert")}<b>${n}</b></span><span class="bd-bar-lbl">${esc(plural("problemsBar", n, lang()))}</span></button>`
          : `<span class="bd-bar-ok"><span class="bd-bar-num">${icon("check")}</span><span class="bd-bar-lbl">${esc(L("validBar"))}</span><span class="visually-hidden">${esc(L("noWarnings"))}</span></span>`}
        <button type="button" class="bd-bar-play${view === "play" ? " on" : ""}" data-act="view" data-view="play" aria-pressed="${view === "play"}">${esc(L("playOpen"))}</button>
      </div>
    </section>`;
}

function viewTabsHtml() {
  const b = (v, k) => `<button type="button" class="secondary" data-act="view" data-view="${v}" aria-pressed="${view === v}">${esc(L(k))}</button>`;
  return `<div class="bd-views" role="group" aria-label="${esc(L("workspace"))}">` +
    `${b("gathering", "viewGathering")}${b("campaign", "viewCampaign")}${b("roster", "viewRosterTab")}${b("play", "viewPlay")}</div>`;
}

/** Above the roster: the Sheet / Cards switch (the A4 roster, or the
 *  gathering's own card sheets), and for the cards, skipping those already
 *  printed, how many there are, and queueing them to print with others. */
function rosterBarHtml(g) {
  const info = hooks.rosterInfo?.() || { part: "sheet", skip: false, cards: 0, sheets: 0 };
  const b = (part, route, k) => `<button type="button" class="secondary" data-route="${route}" aria-pressed="${info.part === part}">${esc(L(k))}</button>`;
  const boxes = info.part === "sheet" ? `
        <label class="bd-check"><input type="checkbox" data-act="roster-boxes" data-fid="roster-boxes"${info.boxes ? " checked" : ""}> ${esc(L("trackBoxes"))}</label>` : "";
  const cards = info.part === "cards" ? `
        <label class="bd-check"><input type="checkbox" data-act="roster-skip" data-fid="roster-skip"${info.skip ? " checked" : ""}> ${esc(L("skipOwned"))}</label>
        <span class="bd-roster-count">${esc(L("cardsSheets").replace("{cards}", info.cards).replace("{sheets}", info.sheets))}</span>` : "";
  // One strip: the switch, then the options of the chosen part. Paper, Save
  // ink, the print button and the "Before you print" box are static nodes that
  // main.js moves into the slot after each redraw (they keep their listeners).
  return `
    <div class="bd-roster-bar roster-strip" role="group" aria-label="${esc(L("rosterPart"))}">
      <div class="bd-roster-actions">
        <div class="bd-views nav-local" role="group" aria-label="${esc(L("rosterPart"))}">${b("sheet", "gatherings/roster", "rosterSheet")}${b("list", "gatherings/roster/list", "rosterList")}${b("cards", "gatherings/roster/cards", "rosterCards")}</div>
        ${boxes}${cards}
        ${queueButtonHtml(g)}
        <span class="roster-slot" id="roster-slot"></span>
        ${statusHtml() ? `<div class="bd-status" role="status">${statusHtml()}</div>` : ""}
      </div>
    </div>`;
}

function draftHtml(g) {
  return dirty(g) ? `
      <div class="bd-draft" role="status">
        <p>${esc(L("unsaved"))}</p>
        ${canUndo(g.id, store.get(g.id)) ? `<button type="button" class="secondary" data-act="undo" aria-label="${esc(L("undo"))}">${icon("undo-2")}<span class="long">${esc(L("undo"))}</span></button>` : ""}
        <button type="button" class="primary" data-act="save" aria-label="${esc(L("saveChanges"))}"><span class="long">${esc(L("saveChanges"))}</span><span class="short" aria-hidden="true">${esc(L("saveShort"))}</span></button>
        <button type="button" class="secondary" data-act="discard" aria-label="${esc(L("discardChanges"))}"><span class="long">${esc(L("discardChanges"))}</span><span class="short" aria-hidden="true">${esc(L("discardShort"))}</span></button>
      </div>` : "";
}

/** Rule warnings: amber, with a sign and the text, never colour alone. */
const warnList = (ws, cls = "") => ws.length
  ? `<ul class="bd-warn${cls}" aria-label="${esc(L("ruleWarnings"))}">${ws.map(w => `<li>${icon("triangle-alert")}<span>${esc(describe(w, catalog(), lang()))}</span></li>`).join("")}</ul>`
  : "";

/** A model named like its type ("Lich" the Lich) has no name of its own:
 *  the type is shown as the placeholder, and the stored name is untouched. */
const sameAsType = (name, type) => !!name && name.trim().toLowerCase() === String(type).trim().toLowerCase();

/** The field a model warning is about: shown inside that list or control. */
const WARN_FIELD = {
  "affinity-missing": "affinity", "affinity-not-allowed": "affinity", "covenant-keyword": "affinity",
  "duplicate-trait": "traits", "trait-requirement": "traits", "too-many-traits": "traits", "basic-trait-count": "traits",
  "covenant-leader-trait-missing": "traits", "foreign-covenant-trait": "traits", "unique-trait": "traits", "covenant-traits": "traits",
  "spell-count": "spells", "summon-missing": "spells", "spells-on-minion": "spells", "apprentice-spell": "spells", "covenant-spell-school": "spells",
  "mana-split": "mana",
  "weapon-not-allowed": "weapons", "too-many-hands": "weapons", "too-many-weapons": "weapons",
  "multiple-armour": "armour", "multiple-shields": "armour", "too-much-equipment": "equipment",
};
const ITEM_LISTS = ["traits", "spells", "weapons", "armour", "equipment"];
const warnField = (m, w) => WARN_FIELD[w.code] || (w.item && ITEM_LISTS.find(l => (m[l] || []).includes(w.item))) || null;

/** How many warnings are not already beside what they are about: all of
 *  them away from the Gathering view's cards. Zero means the summary has
 *  nothing to add. */
const hiddenWarnings = (ev) => (view === "gathering"
  ? ev.models.reduce((n, e) => n + (isFolded(e.uid, "model") ? e.warnings.length : 0), 0)
  : ev.warnings.length);

/** The covenant buttons (T4): the first-visit form and the Edit gathering
 *  sheet are one control. `act` is the data-act each button carries. */
function covenantChoicesHtml(selected, act) {
  return (catalog().rules.covenants || []).map(c => {
    const kw = (c.keywords_any || []).map(k => { const l = L(k.toLowerCase()); return l === k.toLowerCase() ? k : l; }).join(" · ");
    return `<button type="button" class="bd-cov-choice" data-act="${act}" data-cov="${esc(c.key)}" data-fid="g-cov-${esc(slug(c.key))}" aria-pressed="${c.key === selected}">` +
      `<span>${esc(itemName(catalog(), c.key, lang()))}</span>${kw ? `<i>${esc(kw)}</i>` : ""}</button>`;
  }).join("");
}

/**
 * The gathering's header, above every view: two lines. The name (with the
 * "Edit gathering" button), then one summary line (covenant, lair,
 * deployment limit). Everything else about the gathering (covenant, lair,
 * share, export, queue) is in the Edit gathering sheet; totals live in the
 * bar. The gathering's own problems and the last action's message follow.
 */
function gatheringHeadHtml(g, ev) {
  const full = view === "gathering";
  const over = ev.budget != null && ev.total > ev.budget;
  const lairText = g.lair?.name ? `${L("lair").toLowerCase()} ${g.lair.name}` : "";
  const summary = [g.covenant ? itemName(catalog(), g.covenant, lang()) : L("noCovenant"), lairText,
    `${L("deployment")} ${ev.deploymentLimit}`].filter(Boolean).join(" · ");

  const own = ev.warnings.filter(w => !w.model);
  const n = ev.warnings.length;
  // One line with the count; the list opens under it (the bar's count opens it too).
  const ownN = full ? own.length : 0;
  const warnings = n ? `
      <div class="bd-ledger-warn">
        ${ownN ? `<button type="button" class="link bd-warn-toggle" data-act="own-warn" aria-expanded="${ownOpen}">
          ${icon("triangle-alert")}<span class="bd-t-long">${esc(plural("problemsN", ownN, lang()))}</span><span class="bd-t-short" aria-hidden="true">${ownN}</span>${icon(ownOpen ? "chevron-up" : "chevron-down")}</button>` : ""}
        ${ownN && ownOpen ? warnList(own) : ""}
        ${hiddenWarnings(ev) ? `<button type="button" class="link bd-warn-toggle" data-act="summary" aria-expanded="${summaryOpen}">
          ${icon("triangle-alert")}<span>${esc(summaryOpen ? L("hideWarnings") : plural("warningsAll", n, lang()))}</span></button>` : ""}
      </div>` : "";
  const foldAll = full && g.models.length > 1
    ? (() => { const some = g.models.some(m => isFolded(m.uid, "model"));
        return `<button type="button" class="link bd-foldall" data-act="fold-all" data-fid="fold-all">${icon(some ? "chevrons-up-down" : "chevrons-down-up")}<span class="bd-t-long">${esc(L(some ? "expandAll" : "collapseAll"))}</span></button>`; })() : "";

  return `
    <section class="bd-ghead compact" aria-label="${esc(L("gathering"))}">
      <input type="text" class="bd-gname" data-act="name" data-fid="g-name" value="${esc(g.name)}"
             placeholder="${esc(L("untitled"))}" aria-label="${esc(L("name"))}">
      <button type="button" class="secondary bd-gedit" data-act="sheet-open" data-fid="g-edit" aria-haspopup="dialog">${icon("pencil")}<span class="bd-gedit-lbl">${esc(L("editGathering"))}</span></button>
      <span class="bd-tools-slot"></span><span class="bd-brk" aria-hidden="true"></span>
      <p class="bd-gsum">${esc(summary)}</p>${foldAll}
      ${warnings}
      ${statusHtml() && view !== "roster" ? `<div class="bd-status" role="status">${statusHtml()}</div>` : ""}
    </section>`;
}

/* ---- the Edit gathering sheet -------------------------------------------------
 * One themed dialog (swipe down closes it, via swipe.js; Escape and the
 * backdrop too). It follows the working copy: every edit redraws it. */

let sheet = null;
const SHEET_CLOSES = new Set(["link", "export", "backup", "cards", "start-built"]);

function initSheet() {
  const host = document.querySelector('section.tab[data-tab="builder"]') || document.body;
  sheet = document.createElement("dialog");
  sheet.className = "bd-picker bd-picker-small bd-gsheet";
  sheet.setAttribute("aria-labelledby", "bd-gsheet-title");
  host.append(sheet);
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); else onClick(e); });
  sheet.addEventListener("change", onChange_);
  sheet.addEventListener("close", () => {
    sheet.innerHTML = "";
    document.querySelector('[data-fid="g-edit"]')?.focus();
  });
}

function openSheet() {
  if (!sheet || !working()) return;
  drawSheet(true);
  sheet.showModal();
  (sheet.querySelector('.bd-cov-choice[aria-pressed="true"]') || sheet.querySelector("button, input"))?.focus();
}

/** After every Builder redraw: an open sheet follows the working copy. */
function drawSheet(force = false) {
  if (!sheet || !(force || sheet.open)) return;
  const g = working();
  if (!g) { sheet.close(); return; }
  const ev = evaluate(g, catalog());
  const fid = sheet.contains(document.activeElement) ? sourceOf(document.activeElement)?.dataset?.fid : null;
  const first = ev.budget != null;
  const lairs = (catalog().rules.lair_names || []).map(e =>
    `<option value="${e.roll}">${e.roll}. ${esc(pickField(e, "name", lang()))}</option>`).join("");
  sheet.innerHTML = `
    <div class="bd-picker-box">
      <header class="bd-picker-head"><h2 id="bd-gsheet-title">${esc(L("editGathering"))}</h2>
        <button type="button" class="quiet" data-act="sheet-close" data-fid="g-sheet-close" aria-label="${esc(L("close"))}">${icon("x")}</button></header>
      <fieldset class="bd-gsheet-cov"><legend>${esc(L("covenant"))}</legend>
        <div class="bd-cov-choices">${covenantChoicesHtml(g.covenant, "sheet-cov")}</div></fieldset>
      <div class="bd-fields">
        <label class="bd-gfield">${esc(L("lair"))}
          <input type="text" data-act="lair-name" data-fid="g-lair" value="${esc(g.lair?.name || "")}" placeholder="${esc(L("lairPlaceholder"))}"></label>
        <div class="bd-lair-tools">
          <button type="button" class="link" data-act="lair-roll" data-fid="g-roll">${icon("dices")} ${esc(L("rollLair"))}</button>
          <select data-act="lair-pick" data-fid="g-lair-pick" aria-label="${esc(L("pickLair"))}"><option value="">${esc(L("pickLairShort"))}</option>${lairs}</select>
        </div>
      </div>
      ${first ? `<p class="bd-hint">${esc(L("firstBuildNote"))} <button type="button" class="link" data-act="start-built">${esc(L("alreadyBuilt"))}</button></p>` : ""}
      <div class="bd-gsheet-actions">
        ${queueButtonHtml(g)}
        <button type="button" class="link" data-act="share">${esc(L("copyShare"))}</button>
        <button type="button" class="link" data-act="link">${esc(L("copyLink"))}</button>
        <button type="button" class="link" data-act="export">${esc(L("exportJson"))}</button>
        <button type="button" class="link" data-act="backup">${esc(L("backup"))}</button>
      </div>
      <div class="bd-picker-choices"><button type="button" class="primary" data-act="sheet-close">${esc(L("done"))}</button></div>
    </div>`;
  enhanceSelects(sheet);
  if (fid) sheet.querySelector(`[data-fid="${CSS.escape(fid)}"]`)?.focus();
}

/**
 * The models list beside the cards (Gathering view): one row per model in
 * the gathering's order, leader first, each a jump to its card; the one in
 * view is marked (aria-current). "Add model" sits at the end.
 */
/** "Skeletal Husk 80 + weapons 10 + armour 20 = 110 obols": the parts of a
 *  model's cost (N3). Parts at 0 are left out; a model with only its base
 *  cost has nothing to add up, so no line. */
export function costSumHtml(m, e, typeName, cls) {
  const price = (k) => Number(catalog().row(k)?.obols) || 0;
  const parts = [[typeName, Number(catalog().row(m.profile)?.obols) || 0]];
  for (const [list, lab] of [["weapons", "costWeapons"], ["armour", "costArmour"], ["equipment", "costEquipment"]])
    parts.push([L(lab), (m[list] || []).reduce((n, k) => n + price(k), 0)]);
  const used = parts.filter(([, n], i) => i === 0 || n);
  if (used.length < 2) return "";
  const sum = used.map(([t, n]) => `${t} ${n}`).join(" + ");
  return `<span class="${cls}">${esc(fill(L("costSumLine"), { sum, total: e.cost }))}</span>`;
}

function modelsNavHtml(g, ev) {
  const rows = g.models.map((m, i) => {
    const e = ev.models[i];
    const type = itemName(catalog(), m.profile, lang());
    const w = e.warnings.length;
    return `<li><button type="button" class="bd-nav-model${e.isLeader ? " leader" : ""}" data-act="goto" data-uid="${esc(m.uid)}">
        <span class="bd-nav-name">${esc(m.name || type)}</span>
        <span class="bd-nav-cost">${e.cost} ${esc(L("obols"))}</span>
        ${w ? `<span class="bd-nav-warn" title="${esc(`${w} ${L(w === 1 ? "warning" : "warnings")}`)}">${icon("triangle-alert")}<span class="bd-nav-n">${w}</span>` +
              `<span class="visually-hidden"> ${esc(L(w === 1 ? "warning" : "warnings"))}</span></span>` : ""}
      </button></li>`;
  }).join("");
  return `
    <nav class="bd-nav" aria-label="${esc(L("modelsLabel"))}">
      <h2 class="bd-nav-title">${esc(L("modelsLabel"))}</h2>
      ${rows ? `<ul class="bd-nav-list">${rows}</ul>` : ""}
      ${addModelHtml(g)}
    </nav>`;
}

/** Mark the model card in view in the models list: the last card whose top
 *  has passed the reading line under the sticky header (IntersectionObserver
 *  says when cards cross it; the geometry decides which one is current). */
function watchModels() {
  observer?.disconnect();
  onScrollModels = null;
  const cards = [...$body.querySelectorAll(".bd-model")];
  if (!cards.length || typeof IntersectionObserver !== "function") return;
  // The reading line: under the sticky header, about a third down the view.
  const line = () => Math.max((parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 40,
                              innerHeight * 0.3);
  const mark = (uid) => $body.querySelectorAll(".bd-nav-model").forEach(b => {
    if (b.dataset.uid === uid) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
  });
  const update = () => {
    const y = line();
    const current = cards.filter(c => c.getBoundingClientRect().top <= y).pop() || cards[0];
    mark(current.id.replace(/^bd-model-/, ""));
  };
  observer = new IntersectionObserver(update, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  cards.forEach(c => observer.observe(c));
  onScrollModels = update;
  update();
}
// Between threshold crossings (a long card, a smooth scroll that ends
// mid-card) the scroll position still decides: once per frame.
let onScrollModels = null, scrollQueued = false;
addEventListener("scroll", () => {
  if (scrollQueued || !onScrollModels) return;
  scrollQueued = true;
  requestAnimationFrame(() => { scrollQueued = false; if ($body.querySelector(".bd-nav")) onScrollModels?.(); });
}, { passive: true });

/**
 * Every warning in one list: the gathering's own first, then each model's
 * under its name. A model's entries jump to its card.
 */
function warningSummaryHtml(g, ev) {
  const line = (w) => esc(describe(w, catalog(), lang()));
  const own = ev.warnings.filter(w => !w.model);
  const groups = [];
  if (own.length) {
    groups.push(`<li class="bd-sum-group"><h4>${esc(L("gathering"))}</h4><ul>` +
      own.map(w => `<li>${line(w)}</li>`).join("") + `</ul></li>`);
  }
  g.models.forEach((m, i) => {
    const ws = ev.models[i].warnings;
    if (!ws.length) return;
    const type = itemName(catalog(), m.profile, lang());
    groups.push(`<li class="bd-sum-group"><h4>${esc(m.name ? `${m.name} (${type})` : type)}</h4><ul>` +
      ws.map(w => `<li><button type="button" data-act="goto" data-uid="${esc(m.uid)}">${line(w)}</button></li>`).join("") +
      `</ul></li>`);
  });
  return `<ul class="bd-sum">${groups.join("")}</ul>`;
}

/** Scroll a model's card into view, move focus to it and mark it briefly.
 *  From the Campaign or Roster view, back to the Gathering view first. */
function gotoModel(uid) {
  if (view !== "gathering") { goView("gathering"); renderBuilder(); }
  const card = document.getElementById(`bd-model-${uid}`);
  if (!card) return;
  if (isFolded(uid, "model")) { openOnly(uid, working().models.map(m => m.uid)); renderBuilder(); return gotoModel(uid); }
  const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  card.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  card.focus({ preventScroll: true });
  $body.querySelectorAll(".bd-nav-model").forEach(b => {
    if (b.dataset.uid === uid) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
  });
  card.classList.remove("flash");
  void card.offsetWidth;   // restart the animation
  card.classList.add("flash");
}

/** "7+" for target numbers, "—" when the model has none. */
const target = (n) => (n == null ? "—" : `${n}+`);

/** The five stats as ruled cells for the folded model row. */
/** A stat strip label: the book prints "M" over the Move value (Spanish); the other four are written out. */
const statLabel = (k) => L(k === "move" ? "moveShort" : k);

function foldStatsHtml(e) {
  return [["ap", e.stats.ap], ["move", e.stats.move], ["violence", target(e.stats.violence)],
    ["ranged", target(e.stats.ranged)], ["hp", e.stats.hp]]
    .map(([k, v]) => `<span class="bd-fold-stat"><i>${esc(statLabel(k))}</i><b>${esc(String(v ?? "—"))}</b></span>`).join("");
}

/**
 * One model on the sheet: its name in blackletter as on its card, type and
 * keyword, cost, the stat strip, any problems, what it carries, and one
 * menu to add to it.
 */
function modelHtml(g, m, e, idx) {
  const leader = e.isLeader;
  const sw = e.isSellsword;
  const uid = esc(m.uid);
  const typeName = itemName(catalog(), m.profile, lang());
  const profiles = (cat) => (catalog().bundle.categories[cat]?.rows || []).map(r => {
    const key = `${cat}/${slug(r.name)}`;
    return `<option value="${esc(key)}"${key === m.profile ? " selected" : ""}${covenantAttrs(g, key, m.profile)}>${esc(pickField(r, "name", lang()))}</option>`;
  }).join("");
  // Short choices are visible radios, not a dropdown (PR #6). The options
  // still come from the model's rules, and the inputs keep the existing
  // data-act=m-aff change handler; arrow keys move between them natively.
  const force = forced(g, m.profile);
  const affChoices = [null, ...allowedAffinities(m.profile)];
  const shown = new Set();
  const inline = (field) => { shown.add(field); return warnList(e.warnings.filter(w => warnField(m, w) === field), " bd-warn-inline"); };
  const affinityHtml = force
    ? `<div class="bd-affinity-control bd-affinity-forced"><span class="bd-affinity-label">${esc(L("affinity"))}</span> ` +
      `<span class="bd-affinity-option aff-${force}"><span>${esc(L(force))}</span></span></div>`
    : `<fieldset class="bd-affinity-control"><legend>${esc(L("affinity"))}</legend>` +
    affChoices.map(a => {
      const val = a || "";
      const title = a ? L(a) : L("noAffinity");
      return `<label class="bd-affinity-option${a ? ` aff-${a}` : ""}">` +
        `<input type="radio" name="aff-${uid}" value="${esc(val)}" data-act="m-aff" data-uid="${uid}" ` +
        `data-fid="${uid}-aff-${esc(val || "none")}"${(m.affinity || "") === val ? " checked" : ""}` +
        `${a ? "" : ` aria-label="${esc(title)}"`}>` +
        `<span>${a ? esc(title) : "—"}</span></label>`;
    }).join("") + `</fieldset>`;
  const affinityWarn = inline("affinity");
  const stats = [
    ["ap", e.stats.ap], ["move", e.stats.move], ["violence", target(e.stats.violence)],
    ["ranged", target(e.stats.ranged)], ["hp", e.stats.hp],
    ...(leader ? [["mana", e.mana], ["spells", e.spellsAllowed]] : []),
  ].map(([k, v]) => `<div class="bd-stat"><dt>${STAT_TERMS.includes(k) ? statTerm(m, k) : esc(statLabel(k))}</dt><dd>${esc(String(v ?? "—"))}</dd></div>`).join("");
  const statBoxes = STAT_TERMS.filter(k => openRules.has(openKey(m.uid, "stat", k)))
    .map(k => `<p class="bd-term-box" id="bd-stat-${uid}-${k}">${esc(L("term" + k[0].toUpperCase() + k.slice(1)))}</p>`).join("");

  // What it carries: every list the model can have, in the card's order,
  // each with its own add menu under its chips. Sellswords come armed.
  const swRow = sw ? catalog().row(m.profile) || {} : null;
  const name = m.name && !sameAsType(m.name, typeName) ? m.name : typeName;
  // A list folds under its heading, which then shows how many it holds and
  // how many rule warnings are inside; the body stays in the page, hidden.
  const list = (sec, title, body, extra = "", count = "", empty = false) => {
    const folded = isFolded(m.uid, sec);
    const warns = e.warnings.filter(w => warnField(m, w) === sec).length;
    return `<div class="bd-list${folded ? " folded" : ""}${empty ? " empty" : ""}"><h4>` +
      foldButton({ uid, sec, folded, label: fill(L(folded ? "expandList" : "collapseList"), { section: title, name }),
        text: esc(title), summary: folded ? `<span class="bd-fold-n">${esc(count)}</span>${warnBadge(warns)}` : "" }) + `</h4>` +
      `<div class="bd-list-body" id="bd-sec-${uid}-${sec}"${folded ? " hidden" : ""}><div class="bd-items">${body}</div>${extra}</div></div>`;
  };
  let lists;
  if (sw) {
    lists = [`<div class="bd-list"><h4>${esc(L("armaments"))}</h4><div class="bd-items"><span class="bd-prose">${esc(String(pickField(swRow, "armaments", lang()) || "—"))}</span></div></div>`];
  } else {
    lists = ADD_LISTS.filter(l => leader || !l.leader).map(l => l.list === "mana"
      ? list("mana", L("mana"), manaHtml(m, e.mana), inline("mana"),
          fill(L("countOf"), { n: AFFINITIES.reduce((n, a) => n + (Number(m.mana?.[a]) || 0), 0), total: e.mana }))
      : list(l.list, L(l.list), chipsHtml(m, l.list, g), inline(l.list) + addButtonHtml(m, l), String((m[l.list] || []).length), !(m[l.list] || []).length));
  }
  const folded = isFolded(m.uid, "model");
  const wn = e.warnings.length;
  const modelToggle = foldButton({
    uid, sec: "model", folded, cls: "bd-model-fold",
    label: fill(L(folded ? "expandModel" : "collapseModel"), { name }),
    text: folded ? `<span class="bd-fold-name" data-len="${name.length > 20 ? "l" : name.length > 13 ? "m" : "s"}">${esc(name)}</span>${name !== typeName ? `<span class="bd-fold-type">${esc(typeName)}</span>` : ""}` : "",
    summary: folded ? `<span class="bd-fold-strip"><span class="bd-fold-stats">${foldStatsHtml(e)}</span>` +
      `<span class="bd-fold-cost"><b>${e.cost}</b> ${esc(L("obols"))}</span></span>${warnBadge(wn)}` : "",
  });

  return `
    <section class="bd-model${leader ? " leader" : ""}${m.affinity ? ` aff-${m.affinity}` : ""}" id="bd-model-${uid}" tabindex="-1" aria-label="${esc(m.name || typeName)}">
      <header class="bd-model-head">
        ${modelToggle}
        <div class="bd-model-title"${folded ? " hidden" : ""}>
          <input type="text" class="bd-model-name" data-act="m-name" data-uid="${uid}" data-fid="${uid}-name"
                 value="${esc(sameAsType(m.name, typeName) ? "" : m.name || "")}" placeholder="${esc(typeName)}" aria-label="${esc(L("modelName"))}">
          <div class="bd-model-type">
            ${sw ? "" : `<span class="bd-type-h">${esc(L("modelType"))}</span>`}
            ${sw ? `<span class="bd-type">${esc(typeName)}, ${esc(L("sellsword").toLowerCase())}</span>`
                 : `<select data-act="m-profile" data-uid="${uid}" data-fid="${uid}-profile" aria-label="${esc(L("modelType"))}">
                      <optgroup label="${esc(L("leaders"))}">${profiles("leaders")}</optgroup>
                      <optgroup label="${esc(L("minions"))}">${profiles("minions")}</optgroup>
                    </select>`}
            ${affinityHtml}
          </div>
        </div>
        <div class="bd-model-cost"${folded ? " hidden" : ""}><b>${e.cost}</b> ${esc(L("obols"))}${costSumHtml(m, e, typeName, "bd-cost-sum")}${sw
          ? `<small>${esc(L("deployCost"))} ${Number(swRow.deploy_obols) || 0}</small>` : ""}</div>
        <div class="bd-model-menu">
          <button type="button" class="quiet bd-menu-btn" data-act="m-menu" data-uid="${uid}" data-fid="${uid}-menu" aria-haspopup="true" aria-expanded="false" aria-controls="bd-mmenu-${uid}" aria-label="${esc(L("modelActions"))}" title="${esc(L("modelActions"))}">${icon("ellipsis")}</button>
          <div class="bd-menu-panel" id="bd-mmenu-${uid}" role="group" aria-label="${esc(L("modelActions"))}" hidden>
            <button type="button" data-act="m-up" data-uid="${uid}"${idx === 0 ? " disabled" : ""}>${icon("arrow-up")} ${esc(L("moveUp"))}</button>
            <button type="button" data-act="m-down" data-uid="${uid}"${idx === g.models.length - 1 ? " disabled" : ""}>${icon("arrow-down")} ${esc(L("moveDown"))}</button>
            <button type="button" class="danger" data-act="m-remove" data-uid="${uid}">${esc(L("removeModel"))}</button>
          </div>
        </div>
      </header>
      <div class="bd-model-body" id="bd-mbody-${uid}"${folded ? " hidden" : ""}>
      ${affinityWarn}
      <dl class="bd-stats">${stats}</dl>${statBoxes}
      ${warnList(e.warnings.filter(w => !shown.has(warnField(m, w))))}
      <div class="bd-lists">${lists.join("")}</div>
      </div>
    </section>`;
}

/** "N warnings" with the triangle: shown on a folded card or list, so a
 *  rule problem never disappears with the fold. Nothing when there are none. */
const warnBadge = (n) => n
  ? `<span class="bd-fold-warn">${icon("triangle-alert")}<span class="bd-nav-n">${n}</span>` +
    `<span class="visually-hidden"> ${esc(L(n === 1 ? "warning" : "warnings"))}</span></span>`
  : "";

/** The toggle on a model card or a list heading: a real button with a chevron.
 *  Its data-fid lets a redraw put focus back on it. `uid` is already escaped. */
function foldButton({ uid, sec, folded, label, text, summary = "", cls = "" }) {
  const controls = sec === "model" ? `bd-mbody-${uid}` : `bd-sec-${uid}-${sec}`;
  return `<button type="button" class="bd-fold ${cls}${folded ? " folded" : ""}" data-act="fold" data-uid="${uid}" data-sec="${sec}" ` +
    `data-fid="${uid}-fold-${sec}" aria-expanded="${!folded}" aria-controls="${controls}" aria-label="${esc(label)}">` +
    `${icon(folded ? "chevron-right" : "chevron-down")}<span class="bd-fold-text">${text}</span>${summary}</button>`;
}

/** Chips whose rule text is unfolded: in memory only, never saved. */
const openRules = new Set();

/** The Damage label inside a weapon's box: a button that names both numbers. */
function damageHtml(m, key, row, rid) {
  const text = damageTerm(row, L);
  if (!text) return "";
  const rk = openKey(m.uid, "dmg", key), open = openRules.has(rk), id = `${rid}-dmg`, name = L("damageShort");
  return `<button type="button" class="bd-term bd-dmg-term" data-act="rule" data-rk="${esc(rk)}" data-fid="${esc(m.uid)}-dmg-${esc(key)}" aria-expanded="${open}" aria-controls="${id}" ` +
    `aria-label="${esc(fill(L(open ? "hideTerm" : "showTerm"), { name }))}">${esc(name)} ${esc(String(row.damage).replace(/\s+/g, " "))}</button>` +
    `<span class="bd-term-box" id="${id}"${open ? "" : " hidden"}>${esc(text)}</span>`;
}

/** A stat label as a term button: opens the rulebook's one-line meaning under the stat strip. */
function statTerm(m, k) {
  const uid = esc(m.uid), rk = openKey(m.uid, "stat", k), open = openRules.has(rk), name = L(k);
  return `<button type="button" class="bd-term bd-stat-term" data-act="rule" data-rk="${esc(rk)}" data-fid="${uid}-stat-${k}" aria-expanded="${open}" ` +
    `aria-controls="bd-stat-${uid}-${k}" aria-label="${esc(fill(L(open ? "hideTerm" : "showTerm"), { name }))}">${esc(statLabel(k))}</button>`;
}

function chipsHtml(m, list, g) {
  const uid = esc(m.uid);
  // Master Abyssal Artillery (p.67): +1 to channel the spell it was given to.
  const channel = list === "spells" ? channelBonuses(g) : {};
  if (!(m[list] || []).length) return `<span class="bd-none">${esc(L(({ traits: "noneTraits", spells: "noneSpells", weapons: "noneWeapons", armour: "noneArmour", equipment: "noneEquipment" })[list] || "noneYet"))}</span>`;
  return m[list].map((key, i) => {
    const name = itemName(catalog(), key, lang());
    const cost = Number(catalog().row(key)?.obols) || 0;
    const bonus = channel[key] ? `<small class="bd-bonus">${esc(L("channelBonus").replace("{n}", channel[key]))}</small>` : "";
    // A beast's last weapon has no ✕: it needs one, and no free one replaces it.
    const locked = weaponLocked(catalog(), m, list, i);
    const row = catalog().row(key);
    const lines = ruleLines(row, lang(), L);
    const rk = openKey(m.uid, list, key);
    const open = lines.length > 0 && openRules.has(rk);
    const text = `${esc(name)}${cost ? `<small>${cost} ${esc(L("obols"))}</small>` : ""}${bonus}`;
    const del = locked ? "" : `<button type="button" data-act="m-del-item" data-uid="${uid}" data-list="${list}" data-i="${i}" aria-label="${esc(L("remove"))} ${esc(name)}">${icon("x")}</button>`;
    const tip = locked ? ` title="${esc(L("weaponLocked"))}"` : "";
    if (!lines.length) return `<span class="bd-item"${tip}>${text}${del}</span>`;
    const rid = `bd-rule-${uid}-${list}-${i}`;
    return `<span class="bd-item has-rule${open ? " open" : ""}"${tip}>` +
      `<button type="button" class="bd-term" data-act="rule" data-rk="${esc(rk)}" data-fid="${uid}-rule-${list}-${i}" aria-expanded="${open}" aria-controls="${rid}" ` +
      `aria-label="${esc(fill(L(open ? "hideRule" : "showRule"), { name }))}">${text}</button>${del}` +
      `<span class="bd-rule" id="${rid}"${open ? "" : " hidden"}><strong class="bd-rule-head">${esc(headLine(row, key, lang(), L))}</strong>${lines.map(t => `<span>${esc(t)}</span>`).join("")}${damageHtml(m, key, row, rid)}</span></span>`;
  }).join("");
}

/** The lists on a model card, in the card's order. `leader`: leaders only. */
const ADD_LISTS = [
  { list: "traits",    add: "addTrait" },
  { list: "spells",    add: "addSpell", leader: true },
  { list: "mana",      leader: true },
  { list: "weapons",   add: "addWeapon" },
  { list: "armour",    add: "addArmour" },
  { list: "equipment", add: "addEquipment" },
];

/** A list's "+ Add …" button: opens the picker (builder-picker.js). */
const addButtonHtml = (m, { list, add }) =>
  `<button type="button" class="secondary bd-add-btn" data-act="m-pick" data-uid="${esc(m.uid)}" data-list="${list}" ` +
  `data-fid="${esc(m.uid)}-add-${list}" aria-haspopup="dialog">${icon("plus")}${esc(L(add))}</button>`;

/** Rule warnings as comparable keys: which rule and what, not the counts. */
const warnKeys = (ws) => ws.map(w => `${w.code}|${w.model || ""}|${w.item || ""}`);

/**
 * What each picker row would do: value → { reason, delta, total }: the text
 * of the first warning it would add ("" if none) and the cost change. Each is tried on a copy of the gathering through
 * the path the picker takes (addItem, so a campaign buys it; takeGear for
 * the stash), evaluated by the rules engine, and compared with now.
 */
function addEffects(uid, values) {
  const g = working();
  const out = new Map();
  if (!g || !findModel(g, uid)) return out;
  const now = evaluate(g, catalog()).total;
  const before = new Map();
  for (const k of warnKeys(evaluate(g, catalog()).warnings)) before.set(k, (before.get(k) || 0) + 1);
  for (const value of values) {
    const trial = structuredClone(g);
    pickerAdd(trial, uid, value);
    const left = new Map(before);
    const after = evaluate(trial, catalog());
    const fresh = after.warnings.filter(w => {
      const k = warnKeys([w])[0];
      const n = left.get(k) || 0;
      if (n) left.set(k, n - 1);
      return !n;
    });
    // The model's own rule first (hands, armour…), then the gathering's.
    const added = fresh.find(w => w.model === uid) || fresh[0];
    out.set(value, { reason: added ? describe(added, catalog(), lang()) : "", delta: after.total - now, total: after.total });
  }
  return out;
}

/** What the picker adds: "list|key" through addItem, or
 *  "stash|i" from the campaign's gear stash, free. */
function pickerAdd(g, uid, value) {
  const [list, key] = value.split("|");
  if (list === "stash") takeGear(g, uid, Number(key));
  else if (list && key) addItem(g, findModel(g, uid), list, key);
}

function manaHtml(m, allowed) {
  const uid = esc(m.uid);
  const split = AFFINITIES.reduce((n, a) => n + (Number(m.mana?.[a]) || 0), 0);
  const left = allowed - split;
  const step = (a, by, v) => {
    const off = by < 0 ? v <= 0 : v >= 9;
    return `<button type="button" class="bd-step" data-act="m-mana" data-uid="${uid}" data-aff="${a}" data-by="${by}" ` +
      `data-fid="${uid}-mana-${a}${by < 0 ? "-dec" : "-inc"}" aria-label="${esc(L(by < 0 ? "manaLess" : "manaMore").replace("{k}", L(a)))}"` +
      `${off ? ' aria-disabled="true"' : ""}>${icon(by < 0 ? "minus" : "plus")}</button>`;
  };
  return `<span class="bd-mana">` + AFFINITIES.map(a => {
    const v = Number(m.mana?.[a]) || 0;
    return `<span class="bd-mana-row aff-${a}"><span class="bd-mana-name">${esc(L(a))}</span>` +
      `${step(a, -1, v)}<output class="bd-mana-n" data-aff="${a}">${v}</output>${step(a, 1, v)}</span>`;
  }).join("") +
    `<span class="bd-mana-left${left ? " off" : ""}" role="status">${esc(L(left >= 0 ? "manaLeft" : "manaOver").replace("{n}", Math.abs(left)).replace("{total}", allowed))}</span></span>`;
}

function addModelHtml(g) {
  const hasLeader = g.models.some(m => isLeaderKey(m.profile));
  // The price includes the weapon a new model starts with (a beast's Claws and Fangs).
  const opts = (cat) => (catalog().bundle.categories[cat]?.rows || []).map(r => {
    const key = `${cat}/${slug(r.name)}`;
    return `<option value="${esc(key)}"${covenantAttrs(g, key)}>${esc(pickField(r, "name", lang()))} (${recruitPrice(campaignStarted(g) ? g : {}, catalog(), key)})</option>`;
  }).join("");
  return `
    <div class="bd-add-model">
      <select data-act="add-model" data-fid="add-model" class="bd-add" aria-label="${esc(L(hasLeader ? "addModel" : "addLeader"))}">
        <option value="">${esc(L(hasLeader ? "addModel" : "addLeader"))}</option>
        ${hasLeader ? "" : `<optgroup label="${esc(L("leaders"))}">${opts("leaders")}</optgroup>`}
        <optgroup label="${esc(L("minions"))}">${opts("minions")}</optgroup>
      </select>
    </div>`;
}

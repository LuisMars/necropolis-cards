# Necropolis web app: rebuild brief

Status: the brief for the clean rebuild of the UI layer, 2026-12-07.
The new app lives in `web-next/` beside `web/` until it passes
`docs/rebuild/CHECKLIST.md`, then it replaces `web/`.

Sources: Sword Weirdos builder (research, directions, checklist, DESIGN.md,
app.js, app.css; digest in the session scratchpad), the owner asks of
December 2026, `visual-taste`, `docs/builder/CLARITY-RULES.md`, the two old
checklists and the final gate review of the Epitaph skin (31 findings).

## 1. Why a rebuild

The UI grew feature by feature. Four stylesheets of overrides (styles.css,
design-v5.css, design-palettes.css, select.css, plus appended blocks) fight
each other: hidden selects, `!important` chains, two filled buttons per view,
a second fixed band. Every fix exposed a new mismatch. The engine is sound;
the view layer is not. So: one stylesheet, one component set, views written
from scratch against a written brief and a pass/fail checklist.

## 2. Users and jobs

| User | Job | Where |
|---|---|---|
| New player | Build a first legal gathering fast, learn the rules while picking | Builder, picker |
| Regular player | Tweak a gathering, see every cost and rule, fix problems | Builder |
| Campaign player | Run the after-battle steps, spend obols in the Bazaar, hire sellswords, keep a battle log | Campaign |
| At the table (phone) | Track HP, AP, activations, mana and turn; read a rule fast | Play |
| Printer | Print the roster (sheet, list or cards) and reference cards | Roster, Library, Print queue |
| Two devices | Sync, share a link, import from the Companion App | Settings, Share |

Phone first (390 px, one hand), desktop second (1280 px).

## 3. Information architecture (4 levels)

| Level | What | Control | Look |
|---|---|---|---|
| L1 Destination | Gatherings, Cards | header links (wide); menu sheet (phone) | Alegreya SC 1.05rem, 3 px ink bar under the current one |
| L2 Gathering | which gathering, its name and summary | gathering head: name button (opens Edit), Gatherings list | blackletter name, one summary line |
| L3 View | Build, Campaign, Play, Roster | view tabs under the head | Alegreya SC .95rem, 2 px ink bar under the current one, hairline under the row |
| L4 Local part | Roster: Sheet, List, Cards. Cards: Library, Print queue | segmented control | square 1 px cells, chosen = 2 px ink outline + bold + check |

Routes (hash, kept from the old app so links still work): `#gatherings`,
`#gatherings/campaign`, `#gatherings/play`, `#gatherings/roster[/list|/cards]`,
`#cards`, `#cards/queue`. First visit with no gathering lands on the New
gathering form (not Cards).

## 4. Screens and layout

Breakpoint: one structural breakpoint at 860 px. Page = white sheet, max
72rem, on a cool light-grey ground (wide); the sheet fills the phone.

### 4.1 Header (the ONLY fixed bar)
- Phone, one row 52 px: brand mark (blackletter "N", link to Gatherings, 44 px)
  | status cluster | Undo icon button | Menu button (icon + "Menu").
  Status cluster on gathering screens: `295 / 300` obols (bold) over `obols`,
  `7 models`, and the problems button (triangle + count, or a check "Valid").
  On Cards screens: the section name and the queue count.
- Wide, one row 60 px: wordmark "Necropolis" | L1 links (Gatherings, Cards with
  queue count) | status cluster (same cells, labelled) | Undo | Print | Settings.
- Totals always visible = the status cluster. It is `aria-live=polite`.
- The problems button opens the Problems panel as a sheet under the header.
- No second sticky row, no bottom band, no jump row.

### 4.2 Builder (Gathering → Build)
- Gathering head: name (blackletter, 1.9rem phone / 2.4rem wide; it wraps,
  never clips), then ONE summary line: covenant · lair · deployment limit
  (campaign: treasury). Right side (wide) / under (phone): quiet buttons
  "Edit gathering" and "Gatherings". No status text here.
- View tabs (L3).
- Model list: folded rows by default. A folded row is a row of one grid:
  name (Alegreya SC bold) + type and keyword (italic) on line 1, then the
  stat table AP · M · Violence · Ranged · HP (labels small, values bold,
  columns aligned down the list) and the cost cell anchored right. A problem
  adds a red triangle + count on line 1, never a third line. Row ≤ 72 px.
  Wide: two columns of rows; phone: one.
- Open model: the row unfolds in place into a framed card that spans the full
  width. Card: name field (blackletter), type and keyword (picker buttons
  showing the current value), stat strip with sources on tap, cost sum line
  ("Revenant 45 + Blade 5 + Armour 10 = 60 obols"), then the rulebook-order
  lists: Traits, Spells, Mana (leader), Weapons, Armour, Equipment,
  Treasures. Each list: chips with full rule text, a remove icon button
  "Remove X", and "+ Add weapon" (line button) that opens the picker.
  Problems appear at the list they concern. One quiet "…" menu: Move up,
  Move down, Duplicate, Remove. Phone: opening a model folds the others.
  Wide: the open card has two columns (identity + stats left, lists right).
- "+ Add model" (line button) at the end of the list opens the picker over
  profiles (leaders, minions, sellswords) with costs.
- Stash: a section under the list when the gathering has stashed gear.
- First model's top edge: ≤ 240 px at 390, ≤ 260 px at 1280.

### 4.3 Picker (one dialog, used for every choice)
- Phone: full-height dialog. Wide: list left, preview right (minmax(19rem,25rem)).
- Head: title "Add a weapon to Kael" (blackletter), close X.
- Tools: search (name and rule text), kind segmented filter when the list has
  kinds, count "12 of 27".
- Rows: name, signed cost ("+5 obols", "free"), kind, FULL rule text; nothing
  truncated. Legal rows first (A to Z by the language), then a heading
  "Would break a rule" and those rows dimmed with ONE reason each. A reason
  shared by every row is lifted above the list once.
- Selecting a row shows the preview: total old → new with the signed delta,
  the model's stats old → new (struck old values), "If you add it: …" new
  problems and "This fixes: …". Confirm = the one filled button (sticky at
  the bottom of the preview). Rule-breakers can still be taken (the old app
  warns, never blocks); Confirm then reads "Add anyway".
- Compare: pin up to 3 weapons, "Compare (2)", side-by-side table, Use per
  column.

### 4.4 Edit gathering (dialog) and Gatherings (dialog)
- Edit: name, covenant (segmented, 5 cells with one-line rule), lair name
  (field + Roll), deployment limit / treasury once the campaign started,
  "I already built this" (start campaign), Share link, Companion link,
  Export, Backup, Add cards to queue. Done = primary, centred.
- Gatherings: list of saved gatherings (name, covenant, total, updated),
  Open, Duplicate, Delete (confirm names what is lost, toast with Undo);
  New gathering = primary; Import.

### 4.5 Campaign
- Not started: one explanation line + "Start the campaign" (primary).
- Started: "After the battle" (primary, opens the wizard), then sections.
  Wide: two explicit columns — left Treasury and next battle, Treasures and
  stash, Ambitions; right Bazaar, Lair upgrades, Model improvements, Battle
  log, Next scenario, History. Phone: one column, same order. Sections are
  headed blocks with a rule (Alegreya SC heading + count right), collapsible,
  not boxed cards.
- Treasury: stepper-like obols field + hand edit; deployment checklist of
  models with cost column head "Deploy cost".
- Bazaar: segmented Buy gear | Recruit | Sell | Services; every list is a
  picker (never a select); recruits/hires obey the covenant with reasons.
- After-battle wizard: full dialog with a step line "Step 2 of 6: Maladies",
  Back / Next; the step's own action (Roll and apply) is primary, Next is
  secondary until applied; Finish in the same row; Discard asks first.

### 4.6 Play
- Header status: Turn N and mana left; "Next turn" is the one filled action
  (owner question open; easy to swap).
- Cards (wide: two columns) with big stat strip, HP and AP steppers
  (− value +, 44 px each, on one line), Activated checkbox, leader mana dice
  steppers, rule chips that open the rule. Reserve models in a folded list.
  Rabble counts as 3 figures and the count says "figures". Undo in header.
  No horizontal scroll at 390.

### 4.7 Roster (print the gathering)
- L4 segmented Sheet | List | Cards, then options in one row: paper A4 |
  Letter (segmented), Save ink, Tracking boxes (sheet), Skip owned (cards);
  live preview of real pages; Print (primary). Print output is the old
  renderer's (warband.js, rosterlist.js, print.js) and must stay identical.

### 4.8 Cards: Library and Print queue
- Library: search, category picker button, tile grid of cards; per tile
  "Add to queue" and an owned stepper; "Add all in view".
- Print queue: list (name, copies stepper, owned, edit, remove), options
  (paper, save ink, cut gap, backs, only what I still need), sheet preview,
  "Mark this run as printed", Clear queue (confirm), Print (primary).

### 4.9 Settings, Import, Share, dialogs, first visit
- Settings dialog: Language (segmented English | Español), Sync (email,
  password, Sign in = primary), App (install, version, check for updates),
  Printed inventory backup. No theme switch (light only).
- Import dialog: paste or file; accepts Companion JSON, Companion link, share
  link, backup; result as a new gathering; clear error loses nothing.
- Dialogs: native `<dialog>`, square 1 px frame, title, centred actions, close
  on Esc / backdrop / swipe down, focus returns to the opener. Confirms name
  what is lost; destructive confirm = red primary.
- Toast: one place for confirmations ("Saved", "Added to queue") with Undo
  when it undoes; auto-hide; never a sticky status line.
- First visit: "New gathering" form with one line saying what the app is,
  covenant choice (segmented with rules), "Add your leader" primary.

## 5. Component inventory (web-next/js/ui.js + one section each in app.css)

| Component | Function | Notes |
|---|---|---|
| Button | `btn(act,label,{icon,kind,args})` | kinds: quiet (text), line (square 1 px frame), primary (ink fill, ONE per view), danger (red, confirm only). min 44 px; label optically centred (Alegreya SC baseline nudge token) |
| Icon button | `ibtn(act,icon,name,args)` | 44×44, aria-label + title, icon 20 px |
| Tabs | `tabs(items,current)` | L1/L3: text + ink bar under the current one, `aria-current` |
| Segmented | `seg(name,options,value)` | role=radiogroup, equal cells, chosen = 2 px ink outline + bold + check, disabled with a reason line |
| Stepper | `stepper(act,value,{min,max,label})` | − value +, 44 px cells, value aria-live |
| Check | `check(act,label,on)` | themed square box, 44 px row |
| Field | `field(name,label,value)` | square 1 px frame, label above in SC |
| Stat strip | `stats(model, {old})` | aligned cells, labels from the book (PA · M · Violencia · A Distancia · HP in Spanish) |
| Folded row | `foldRow(m,ev)` | grid row, stat table, cost cell |
| Chip | `chip(item)` | name + cost + full rule, remove button |
| Problem | `prob(w)` | red triangle + sentence + "Go to it" |
| Note | `note(text,kind)` | info (ink) or problem (red), icon + words |
| Section | `section(title,count,body,{open})` | SC heading + rule, collapsible |
| Dialog | `openDialog(html,opener)` | native dialog shell |
| Picker | `openPicker(spec)` | own mini render loop |
| Toast | `toast(text,{undo})` | |
| Menu | `menu(items)` | popover list of 44 px rows |

## 6. Tokens

Colour (light only; no brown; one accent):
| Token | Value | Use |
|---|---|---|
| --ground | #e9eaec | page behind the sheet (wide) |
| --paper | #ffffff | the sheet, fields, dialogs |
| --ink | #17181a | text, rules, primary fill |
| --ink-2 | #4d5156 | secondary text (7.9:1 on white) |
| --ink-3 | #6b7076 | disabled text, labels (4.9:1) |
| --line | #17181a | control frames |
| --hair | #c8cbcf | hairlines between rows |
| --wash | #f1f2f3 | hover, the term box, search field |
| --blood | #9e1b1b | problems, danger only (7.4:1) |
| --blood-wash | #fbeeee | problem note ground |
| --veil | rgba(23,24,26,.55) | dialog backdrop |

Type: `--f-text` Alegreya (body 1.0625rem/1.45), `--f-sc` Alegreya SC
(labels, buttons, tabs, stat labels), `--f-black` JSL Blackletter (gathering
name ≥1.9rem, open model name, dialog titles, brand). Scale (rem): .8 · .9 ·
1 · 1.0625 · 1.25 · 1.5 · 1.9 · 2.4. Lining numbers in stats and costs.

Space (rem): .25 · .5 · .75 · 1 · 1.5 · 2. Target `--tap` 2.75rem (44 px).
Frames: 1 px ink lines, square corners: no chamfers, no cut corners, no
radius (owner, 2026-12-07: "maybe the octagons are not a good idea"); the
`--cut` tokens stay at 0. A 3 px radius was offered as an option; the
designer chose square: it matches the printed rulebook's ruled boxes and the
earlier "no curves" ask, and one rule (no corner treatment at all) is easier
to keep consistent across every screen. No shadows except none; depth = rule > frame > wash. Focus: 2 px ink
outline offset 2 px (paper colour on ink).

## 7. Interaction patterns borrowed from Sword Weirdos
- One state object `S`, full re-render of `#app` from pure view functions
  returning HTML strings, focus restored by `data-fk`; the picker has its own
  render loop so typing never rebuilds the page.
- One delegated click/change/input handler over a `data-act` action table.
- Every edit = `commit(fn)`: clone, apply engine call, push undo, autosave,
  render. Undo everywhere (header button, Ctrl/Cmd+Z, toast Undo). Play has
  its own undo (play.js history). Autosave replaces the old Save / Discard
  draft bar (one less band, one less filled button); undo covers mistakes.
- Pickers instead of dropdowns; segmented choices; steppers for counts.
- Problems never block; they show at the field, in the row, and in the
  Problems panel with "Go to it" that unfolds the model and focuses the field.
- Esc closes one layer; swipe down closes sheets.
- Language switch re-renders everything; all text through `label()`.

## 8. What is kept from the engine (imported from `web/js`, not copied)
builder/*.js (rules, campaign, catalog, gathering, ledger, appjson, codec,
share, store, undo, messages, compare, pick-order, rulehelp, play),
gatherings.js, state.js, data.js, i18n.js, matching.js, templates.js,
lightink.js, paper.js, printfit.js, rosterlist.js, icons.js, lucide.js,
sample.js, sync/*, warband.js and print.js for printing (fed the element ids
they expect in a static print host that the re-render never touches),
import.js payload helpers, pwa/sw, bundle.py, data.json. Logic trapped in old
view files (draft/edit pipeline, campaign act mapping, picker effects) is
re-implemented in `web-next/js/` as small DOM-free functions.

## 9. Files
```
web-next/index.html      shell: header, #app, static print host, dialogs
web-next/css/app.css     THE stylesheet (tokens, base, components, screens, print)
web-next/js/ui.js        components (HTML-string builders) + dialog/toast/menu
web-next/js/app.js       boot, state, commit/undo, routing, event table
web-next/js/views/*.js   build, picker, campaign, wizard, play, roster, cards, settings
web-next/serve.py        dev server (falls back to web/ for data, fonts, art)
```
Dev: `python3 web/bundle.py && python3 web-next/serve.py 8789`.

## 10. References (design research)
- Sword Weirdos builder (`/home/luismars/sword-weirdos/builder/`): the UX model:
  picker with full rules and signed costs, legal first, folded stat rows,
  always-visible totals, undo, play and print modes. Its brutalist skin
  (offset shadows, press-translate, dot backdrop) is not copied.
- "inkline" editorial/print design-system proposal
  (https://github.com/ajustinjames/ajj-design/issues/48): flat, hairline
  rules, serif display plus readable text face, small caps for labels,
  hierarchy from type instead of colour or elevation. Taken: the whole
  approach; it is the closest match to the rulebook's printed page.
- Stripe Press site (https://pageproofer.com/inspiration/warm-editorial/stripe-press/):
  editorial serif, hairline rules, zero radius, stacked ledger rows. Taken:
  square corners and ledger-like rows (folded models, picker rows).
- Editorial web design notes (https://freedesignmd.com/lexicon/editorial-web-design):
  hairline section dividers, small-caps eyebrow labels, no gradients,
  shadows or rounded cards. Taken: sections are a heading on a rule, never
  boxed cards.
- BattleScribe (https://files.battlescribe.net/) and GrimSlate
  (https://grimslate.com/): list builders that total points live and mark
  the unit in error with an explanation. Taken: the problem count in the
  header that jumps to the field at fault.
- deslop-ui review: no single-side accent bars on rows (picker selection is
  a full inset ring), no decorative separators, no pills, no em dashes.

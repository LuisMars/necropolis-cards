# Epitaph: the Necropolis component language

Chosen by the owner on 2026-12-07 from the style tile (`docs/design-system/style-tile.html`, direction C). It replaces the "brutalist" Vellum look: thick rules, double rules, filled selected states, square boxes everywhere and a warm beige paper.

The idea: brass labels on a crypt door. Controls and cards are plaques with cut corners, names are centred like inscriptions, stats sit in a row of small cut-corner labels, and the open section tab is a cut-corner label standing on the header rule. Sword Weirdos' colours: ink on white paper, tone greys, rubric red (owner, 2026-12-07: "borrow even the Weirdos theme colors"). One weight of line. Nothing is curved: no arches, no rounded corners, no pills (owner, 2026-12-07). No shadows, no fills except the one main action.

This file is the spec. The code is in `web/design-palettes.css` (colour tokens), `web/design-v5.css` (the Epitaph layer at the end: shape tokens and base components) and `web/select.css` (the dropdown). Everything is inside `@media screen`. Print, the card SVGs and the A4 roster never change.

## 1. Tokens

### Colour (`web/design-palettes.css`, `:root`)

The old `--nc-*` names are kept, so every existing rule picks up the new values. The values are Sword Weirdos' default screen theme (`sword-weirdos/builder/design/css/app.css`: `--ink`, `--ink-hi`, `--ink-soft`, `--paper`, `--wash`, `--tone`, `--rubric`, `--blush`, `--veil`), without its dot screen and its offset shadows. Contrast ratios are against Paper (`--nc-bg`, `--nc-surface`) and Wash (`--nc-raised`).

| Token | Value | Sword Weirdos | Role | On Paper | On Wash |
|---|---|---|---|---|---|
| `--nc-bg`, `--nc-chrome`, `--nc-surface`, `--nc-control-bg` | `#ffffff` | `--paper` | the page, the header, plaque faces | | |
| `--nc-raised` | `#e7e7e3` | `--wash` | a quieter surface (stash rows, upgrades, desk) | | |
| `--nc-hover` | `#efefec` | | hover wash, menus only | | |
| `--nc-bone`, `--nc-primary` | `#111111` | `--ink` | text, the line of anything you press, the one filled action | 18.9 | 15.2 |
| `--nc-secondary` | `#333330` | `--ink-hi` | secondary text | 12.7 | 10.2 |
| `--nc-muted`, `--nc-line`, `--nc-control-line` | `#4a4a47` | `--ink-soft` | notes, labels, the line of fields | 8.9 | 7.2 |
| `--nc-line-soft` | `#bcbcb6` | `--tone` | structure only: dividers, stat cells, chips at rest | 1.9 | 1.5 |
| `--nc-disabled` | `#6b6b66` | | disabled words | 5.4 | 4.3 |
| `--nc-on-primary` | `#ffffff` | `--paper` | words on ink (18.9:1) | | |
| `--nc-success` / `-bg` | `#1c6140` / `#e3f0e7` | | "valid", owned | 7.4 | 6.0 |
| `--nc-warning` / `-bg` | `#8a4a00` / `#fbf0dc` | | problems: the sign beside the words | 6.9 | 5.5 |
| `--nc-error` / `-bg` | `#b3261e` / `#fbe6e2` | `--rubric` / `--blush` | over a limit, remove, danger (white on it: 6.5) | 6.5 | 5.3 |
| `--nc-scrim` | `rgba(17,17,17,.62)` | `--veil` | dialog backdrop | | |

Selected tab states, checked: section tab, ink `#111` words on paper (18.9:1); view tab, white words on the ink cell (18.9:1); switches, ink on paper (18.9:1); chosen filter, ink on paper (18.9:1). Disabled words stay above 4.3:1 even on wash.

No brown, no beige, no sepia, no dot screen. The only warm colours are the warning sign and the rubric.

### Type

Unchanged fonts, fixed roles:

- **JSL Blackletter**: the brand, the gathering name, model names, dialog titles. Title Case, never all capitals.
- **Alegreya SC**: section headings, labels, tabs, buttons. Write them in sentence case; the small capitals come from the font.
- **Alegreya**: prose, numbers (lining, tabular), field values.

Sizes and spacing stay the `--fs-*` and `--s*` tokens in `web/design-v5.css`.

### Shape (`web/design-v5.css`, Epitaph layer)

| Token | Value | Use |
|---|---|---|
| `--ep-b` | 1.5px | the one line weight of a plaque |
| `--ep-b-strong` | 2.5px | a plaque under the pointer or with focus inside |
| `--ep-c` | 8px | cut corner: buttons, fields, selects, toast |
| `--ep-c-chip` | 5px | cut corner: chips, filters, stat cells (4px on the small header count) |
| `--ep-c-card` | 14px | cut corner: model cards, folded rows, panels, the band, dialogs |
| `--ep-c-tab` | 10px | cut corners of the open section tab (top corners only) |
| `--ep-line`, `--ep-face` | per element | the plaque's line and face colours (set these, never `background`) |

### The cut-corner plaque

A plaque is drawn by the element's own `background` (ten gradient layers: four corner triangles, four edges, two face bands), so it needs no pseudo-elements, never clips its children (menus, popups) and keeps the focus ring. The Epitaph layer owns `background` and `border` on every plaque (`!important`), so a component changes its look only through custom properties:

```css
.thing { --ep-line: var(--nc-bone); --ep-face: var(--nc-surface); --ep-c: var(--ep-c-card); }
.thing:hover { --ep-b: var(--ep-b-strong); }
```

New components join by adding their selector to the plaque list in the Epitaph layer, or by taking the utility class `.ep-plaque` (and `.ep-plaque.card` for the card corner). Selects take the same plaque with the chevron as an extra layer (`.ep-select` list).

### Stat cells and the open tab (straight shapes only)

- **Stat strip** (open card `.bd-stats`, folded row `.bd-fold-strip`, Play `.bd-play-stats`): one cut-corner plaque (ink line, chip corner) clipped to its corners. An ink band of small-caps labels (white on ink, 18.9:1) runs over bold lining figures; cells are divided by a stone rule in the band and a tone hairline below, like the printed card's stat row and Sword Weirdos' ruled strip. Equal columns (CLARITY-RULES L8); a leader's 7 stats are 4 + 3 with the last cell doubled. The label band is a heading, not a fill for state or action.
- **Section tab, open**: a tab plaque with only its two top corners cut (`--ep-c-tab`), a 1.5px ink line on left, top and right, open at the bottom, standing on the header's 1.5px ink rule.
- **View tab, open**: an ink cut-corner cell (`--ep-c-ctl`) with plaque-white bold words. It is a state, not an action, so it does not count against the one filled action (owner, 2026-12-07: a rule over the word was not enough).

There are no rounded corners in the app. `tests/clarity.test.js` (D2) keeps rejecting any `border-radius` other than 0.

## 2. Components

### Buttons, by weight (CLARITY-RULES C1)

| Weight | Class | Look |
|---|---|---|
| Primary | `button.primary` | the only filled plaque: ink face, plaque-white words. One per view, dialog or step. |
| Secondary | `button.secondary`, header Print (outlined) | ink line, no face. Hover: the line thickens to 2.5px. |
| Quiet | `button.quiet`, `button.link` | words only; underline on hover and focus. |
| Danger | `button.danger`, `.secondary.danger` | error-red line and words. Filled red only as the confirm button of a destructive dialog. |
| Disabled | `:disabled`, `[aria-disabled="true"]` | soft line, disabled words, no face. |

**Buttons in a row** (owner, 2026-12-07): every text button, whatever its weight, is the same box: 44px high (`--nc-target`), `0 var(--s4)` padding, Alegreya SC 700 at `--fs-s`, line height 1.2, words centred on one baseline. Icon-only buttons are 44 x 44. The Epitaph layer owns these properties (`!important`), so buttons that share a row (the gathering head, the band, dialog footers, the roster strip, the picker foot, Play, Campaign) always line up. `tests/clarity.test.js` checks the rule exists.

**Icon buttons** (the open card's fold chevron, the ⋯ menus, a row's remove ✕, close, pin): a 44px square plaque whose line is invisible at rest. Hover shows a stone line and ink icon; an open menu or a pinned row shows an ink line; disabled is the grey disabled colour; focus is the 2px ring. **Text toggles** (a list heading, Expand all, Settings) are quiet words: no box, underline on hover. **Steppers** (mana − / +): small secondary plaques; the end that cannot move goes soft.

### Fields

- **Text, number, date, search, textarea**: plaque with `--nc-line` line and plaque face; focus turns the line ink and 2.5px, plus the 2px focus ring. Placeholder in `--nc-muted`.
- **Select** (native fallback and the themed trigger): the same plaque, the chevron in ink on the right, 44px end cap. The popup is a plaque-coloured panel with a 1px ink line (menus are not plaques: they must not look pressable as a whole).
- **Stepper** (`button.bd-step`, Library queue - N +): each button is a small secondary plaque; the number sits between them in bold figures.
- **Checkboxes and radios**: still real inputs (keyboard, forms), drawn as a 22px cut-corner box (4px cut, `--nc-line` line) inside a 44px label. Checked: ink line, an ink square-ended check (checkbox) or an ink square (radio). Hover and focus: 2.5px ink line plus the 2px focus ring. No circles. See 2c.

### Chips and tags

`.bd-tag`, `.bd-choice`, `.wb-chip`, picker filters: plaque with the chip corner, soft line at rest, Alegreya SC at `--fs-s`. A chosen chip (`aria-pressed="true"`) has an ink line and bold words, never a fill. A chip with a remove button keeps a 44px hit area on the button.

### Menu levels (CLARITY-RULES C8, as Epitaph draws them)

1. **Section nav** (header: Gatherings / Cards): large Alegreya SC words. The open one is a **cut-corner tab** (top corners cut, open at the bottom) standing on the header rule. Hover: ink words.
2. **View tabs** (Gathering / Campaign / Roster / Play, under the gathering head): a row of words over a soft rule, no box. The open one is an **ink cut-corner cell** with plaque-white bold words; the others are muted words that underline on hover.
3. **Switches** (Sheet / List / Cards, Library / Print queue): small words divided by slashes; the open one underlined as text. No box, no rule above.
4. **Filters** (picker kinds): separate cut-corner chips; the chosen one has an ink line and bold words.

Contents (the models list beside the cards) stay a left rule with a thick left mark on the current model. Steps (after the battle) stay numbered with a rule on top. None of them use a fill.

### Cards and folded rows

- **Model card** (`section.bd-model`, open): a plaque with the card corner, ink line, plaque face. The head is centred: the fold toggle on the left, the menu on the right, the **name centred between two short rules** (blackletter), the type and keyword under it, the cost centred under those. Then the row of stat cells, then the lists, each with a centred Alegreya SC heading between two short soft rules.
- **Folded row** (`section.bd-model` with `.bd-model-fold.folded`), the showpiece: a plaque with the card corner. Line 1: chevron, name (blackletter), type, problem count, ⋯ menu. Line 2: the stat strip with the five stats and a cost cell (bold figure and "obols") behind an ink rule, in fixed columns, so the strips line up as a table down the list. 88px high (L6). Hover: the line thickens.
- **Panels** (`.bd-panel`, `.bd-upgrade`, `.bd-play-row`, `.lib-tile`): plaques with a `--nc-line` line (later phases).

### Dialogs and sheets

`dialog.nc-dialog`, `dialog.bd-picker`, `dialog.settings-sheet`: plaque face, card corner on centred dialogs, title in blackletter centred, actions centred under the text. Full-screen sheets on a phone keep a 1.5px ink top rule instead of corners. Backdrop `--nc-scrim`. (Applied in the next phase; the tokens and `.ep-plaque` are ready.)

### Toast and update notice

`.nc-toast`, `.nc-update`: a plaque with the control corner, ink line, plaque face, ink words; the action is a quiet button. They rise above the band.

### The bottom band

`.bd-bar`: a plaque with the card corner, ink line and plaque face, fixed to the foot of the sheet (CLARITY-RULES L3). Cells are a bold figure over an Alegreya SC label. Problems use the warning sign plus words. The draft row's Save changes is the view's one filled action.

### The gathering head

Name in blackletter, left-aligned on wide screens; the summary line in `--nc-secondary`; Edit gathering is a secondary plaque. A single soft rule under the head (no double rules).

## 2c. Controls, counts, callouts, centring (owner, 2026-12-07)

- **Frame weights are whole device pixels.** `--ep-w` (1.5px), `--ep-w1` (1px) and `--ep-b-strong` (2.5px) are re-set on `:root` by `snapFrameLines()` in `web/js/main.js` to the nearest whole number of device pixels (2, 1, 3 at 1x; 1.6px, 0.8px, 2.4px at 125%). A bar that is a fraction of a device pixel painted thinner on one side (Edit gathering's right edge at a fractional width and 125% zoom). Set `--ep-b:var(--ep-w)`, never a literal `1.5px`.
- **Segmented choice** (replaces a select): `<fieldset class="ep-segment"><label><input type="radio" name=".."><span>Word</span></label>...</fieldset>`. The radio is a real, invisible input over the plaque; the chosen span has an ink line and bold words, others a stone line. 44px high, chip corner.
- **Counts**: ink figures (Alegreya, lining, tabular, bold) in a small chip-corner tag (`.in-queue`, `.printed-n`, `.queue-n`, nav count, `.bd-mana-n`); no pill, no circle. Nudged 1px up for optical centring.
- **Callouts** (one family, chip corner, even padding `--s3`/`--s4`, a 18px square marker):
  - Info (`.print-check`, `.bd-term-box`, `.bd-deploy-note`, `.bd-owed`, `.nc-sync-note`, `.ep-callout`): ink line, marker "i".
  - Problem (`.bd-warn`, `.bd-notice`, `.bd-sum`, `.ep-callout.problem`): rubric (`--nc-error`) line, the warning icon or marker "!". Words stay ink. The old amber is no longer used for problems.
  - Good (`.ep-callout.good`): success line, marker check.
  - Plain hints (`.bd-hint`) stay unboxed secondary text.
- **Problem list** (`.bd-sum`): one callout; each model is a small Alegreya SC heading; each problem is a full-width 44px text button with a 7px rubric square marker, underlined on hover and focus, no button chrome.
- **Optical centring**: Alegreya SC rides about 0.5px high, Alegreya figures 0.5px low, lowercase in fields about 1px low. Buttons get `padding-top:1px`; text fields `padding-top: s2 - .5px`, `padding-bottom: s2 + 1px`; number fields and count tags `padding-bottom:1px`. Placeholders use `--nc-muted` at full opacity (4.5:1).
- Number inputs lose the native spin buttons; the page scrollbar is thin in `--nc-line`.

## 2b. Layout (after Sword Weirdos)

The owner asked for Sword Weirdos' page structure (`sword-weirdos/builder/design/css/app.css`, CLARITY-RULES L1 to L11), dressed in Epitaph.

- **Sheet**: the Builder is one sheet, at most 72rem wide and centred, with tone side rules and `--s6` side padding from 861px; one structural breakpoint at 860px.
- **Header**: wide, brand, the section tabs on the rule, Settings and Print (icon and words). Phone: one 52px line, brand, the two section tabs, and two 44px icon buttons (Settings, Print); Print's words stay for screen readers.
- **Head**: the gathering name (blackletter, `--fs-title`) with Edit gathering, New gathering and ⋯, all one button size; the summary line; then the view tabs. First model at 214px at 1280 (L5 ≤ 260).
- **Models** (wide): folded rows in two equal columns; the open model spans the sheet as a card (name, type, cost, stat strip) in a 23rem column at the left and its lists at the right. No side rail: the rows are the list. Add a model follows the rows. Phone: one column; the jump row returns only while a model is open.
- **Totals band**: a plaque fixed to the foot of the sheet, as wide as the sheet.

**Campaign, Play and Roster should follow the same layout**: the same sheet and head; content in the sheet's two columns on wide screens (Campaign: ledger and treasury left, stash and next battle right; Play: models as stat-strip rows in two columns with their controls under the strip; Roster: the control strip, then the page preview across the sheet); one column on a phone; the totals band at the foot. Their rows reuse the folded-row plaque and the stat strip.

## 3. Do and don't

Do:

- Light only. One palette; `color-scheme: light`.
- Change a plaque through `--ep-line`, `--ep-face`, `--ep-b`, `--ep-c`, never by setting `background` or `border`.
- Keep 44px targets, visible 2px focus rings, 4.5:1 text contrast and 3:1 for control edges.
- Centre inscriptions (model names, card and dialog titles, section headings inside a card); keep forms and prose left-aligned.
- Show a selected or current state with an ink line, a cut-corner tab or bold words.

Don't:

- No brown, beige or sepia. No halftone or dot screens. No textures behind text.
- No shadows of any kind: no hard offset shadows, no blurred shadows. (`tests/clarity.test.js` D2.)
- No filled backgrounds except the one primary action per view, the confirm button of a destructive dialog, and the open view tab's ink cell (a state; C1, C8).
- No double rules, no 2px or 3px decorative rules, no dashed outlines.
- No curves: no rounded corners, no arches, no pills, no circles around counts.
- No blackletter in ALL CAPS; no typed capitals for labels.

## 4. Hooks for the next phases

Campaign, Play, Roster, Library, Settings and dialogs still wear the old shapes where they have their own rules. To move one over:

1. Add its selector to the plaque list (or `.ep-select` list for selects) in the Epitaph layer at the end of `web/design-v5.css`, or give the element the `ep-plaque` class.
2. Set its colours with `--ep-line` and `--ep-face`, and its corner with `--ep-c`.
3. Delete the old `border`, `background` and `border-radius` rules it had, in `design-v5.css`, `design-palettes.css` and `styles.css`.
4. For a stat strip, reuse the stat-cell rules (`.bd-stats`); for a tab row, use the level it belongs to (section 2).

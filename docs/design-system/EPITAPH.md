# Epitaph: the Necropolis component language

Chosen by the owner on 2026-12-07 from the style tile (`web/style-tile.html`, direction C). It replaces the "brutalist" Vellum look: thick rules, double rules, filled selected states, square boxes everywhere and a warm beige paper.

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

- **Stat cell**: each stat is a small plaque with the chip corner and a soft line (`--nc-line-soft`), label (Alegreya SC) over value (Alegreya bold), centred, in equal columns (CLARITY-RULES L8).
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

All buttons are at least 44px high (`--nc-target`). Labels are Alegreya SC, sentence case.

### Fields

- **Text, number, date, search, textarea**: plaque with `--nc-line` line and plaque face; focus turns the line ink and 2.5px, plus the 2px focus ring. Placeholder in `--nc-muted`.
- **Select** (native fallback and the themed trigger): the same plaque, the chevron in ink on the right, 44px end cap. The popup is a plaque-coloured panel with a 1px ink line (menus are not plaques: they must not look pressable as a whole).
- **Stepper** (`button.bd-step`, Library queue - N +): each button is a small secondary plaque; the number sits between them in bold figures.
- **Checkboxes**: native, `accent-color: var(--nc-primary)`, 20px, inside a 44px label.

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
- **Folded row** (`section.bd-model` with `.bd-model-fold.folded`): a plaque with the card corner, one line: chevron, name (blackletter), type, the five stats as small ruled cells, cost (bold figure and "obols"), problem count. At most 88px high (L6). Hover: the line thickens.
- **Panels** (`.bd-panel`, `.bd-upgrade`, `.bd-play-row`, `.lib-tile`): plaques with a `--nc-line` line (later phases).

### Dialogs and sheets

`dialog.nc-dialog`, `dialog.bd-picker`, `dialog.settings-sheet`: plaque face, card corner on centred dialogs, title in blackletter centred, actions centred under the text. Full-screen sheets on a phone keep a 1.5px ink top rule instead of corners. Backdrop `--nc-scrim`. (Applied in the next phase; the tokens and `.ep-plaque` are ready.)

### Toast and update notice

`.nc-toast`, `.nc-update`: a plaque with the control corner, ink line, plaque face, ink words; the action is a quiet button. They rise above the band.

### The bottom band

`.bd-bar`: a plaque with the card corner, ink line and plaque face, fixed to the foot of the sheet (CLARITY-RULES L3). Cells are a bold figure over an Alegreya SC label. Problems use the warning sign plus words. The draft row's Save changes is the view's one filled action.

### The gathering head

Name in blackletter, left-aligned on wide screens; the summary line in `--nc-secondary`; Edit gathering is a secondary plaque. A single soft rule under the head (no double rules).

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

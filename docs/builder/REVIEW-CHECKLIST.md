# Gathering builder review checklist

Use this on every design or build pass of the Builder tab (`web/`). Each item is pass/fail with a concrete check. Page numbers are the printed pages of `WIP Necropolis Rules 0.9.pdf`; the Spanish book uses the same numbers. Research behind it: `research/rules-constraints.md`, `existing-builders.md`, `ux-best-practices.md`, `i18n-es.md`.

The sample values in sections 2 and 3 were computed with `evaluate()` from `web/js/builder/rules.js` on main, 2026-12-06. Items marked **(known gap)** fail today or wait for an owner decision; record them as such, not as new findings.

**Browser walk 2026-12-06 (v5):** the phone layout (320-860 px) and 861-1000 px show no sideways overflow in the builder, picker, campaign, wizard, Play or roster, in English and Spanish (360); the picker name column is not cut at 950 px; the roster prints with tracking boxes and a paginated battle log; the pay-the-sellsword sheet fits at 360. Items below stay unticked until the owner signs them off.

## Sample gatherings

**A. The Black Cairn** (legal, exactly 300). Covenant Cairn-born.

| Model | Type / keyword | Traits | Gear | Cost | AP / M / Viol / Rngd / HP |
|---|---|---|---|---|---|
| Ealdor | Revenant / Bone | Combatant, Osseous Sacrifice | Blade 10, Light Armour 20, Shield 10, Banner 20 | **60** | 2 / 3 / 4+ / 7+ / 17 |
| Tall | Aberrant Husk / Bone | Adamant Structure | Heavy Polearm 20 | **110** | 2 / 3 / 5+ / 7+ / 12 |
| Archer | Skeletal Husk | – | Bow 30, Wardart 5 | **85** | 2 / 3 / 6+ / 7+ / 10 |
| Scrap | Necromantic Remnant / Bone | – | Blade 10 | **45** | 2 / 3 / 9+ / 9+ / 6 |

Ealdor: mana 3 Bone; spells Summon + Vigour. Total **300 of 300**, model value 300 of 350, **0 warnings**.

**B. The Tainted Faithful** (the book's example, p. 18). Covenant Embalmed Hands. Lich / Blood "The Mire Walker" with Sorcerous Talent, Chosen of the Hands, Heavy Polearm, mana 3 Blood + 2 Plasm, spells Summon, Vigour, Congealed Blast, Blink; four Corpse Husks: Dual Hand Weapons + Light Armour; Bow + March of the Hands; Improvised Weapon; Improvised Weapon.
Per model **20 / 105 / 80 / 50 / 50 = 305**. The book prints 15 / 100 / 80 / 50 / 50 = 295; its first two figures do not match its own price lists.

## 1. Game data matches the book
- [ ] Budgets (pp. 17, 65): 300 obols to build, deployment limit 350, cap 500.
- [ ] 3 leaders (pp. 29–30). Spot-check: Lich 0 obols, 2/3/7+/7+/15, 4 mana, Summon + 3; Revenant 0, 2/3/6+/7+/17, 3 mana, Summon + 1; Ascended Undead 225, 3/3/5+/6+/25, 5 mana, Summon + 3.
- [ ] 10 minion rows (pp. 32–35; Husk is split in three). Spot-check: Corpse Husk 50, HP 12; Skeletal Husk 50, Violence 6+; Ghast Husk 50, HP 8, Fly; Familiar 40, M 4, 9+, no Ranged, HP 6; Aberrant Husk 90; Necromantic Remnant 35; Small Beast 60; Flying Beast 70; Large Beast 80, HP 15; Gigantic Horror 190, AP 3, HP 25.
- [ ] 10 melee, 3 ranged, 6 colossal weapons (pp. 36–39). Spot-check: Claws and Fangs 5 obols, 2 hands; Great Weapon 35, 2 hands, 2 attacks, 2/6; Crossbow 40, range 10, 1/6; **Dual Massive Weapons 40, 4 attacks, 2/4** (the app says 30 and 1/4).
- [ ] 4 armours (p. 40): Light 20 (1), Heavy 50 (2), Shield 10 (1), Great Shield 20 (1). 5 misc items (p. 41): Wardart 5, Throwing Axe or Mallet 5, Rope and Hook 5, Banner 20, Musical Instrument 20.
- [ ] 10 basic leader traits (p. 31), 13 Wretched Undead traits (pp. 24–26), 5 covenant leader traits and 5 covenant traits (pp. 19–23), 19 spells.
- [ ] 4 sellswords for hire (pp. 74–76): Desperate Rabble 10 / 20 to deploy; Blightblade 30 / 20; Threefold Hunter 30 / 20; Neoteric Arcuballista 30 / 30. The Peddler is never offered as a hire.
- [ ] 10 lair upgrades at 50 obols (p. 71); 50 lair names, rolls 11–60 (p. 42); roll 23 is "The Sealed Haven of the Mother".
- [ ] The other rulebook-over-app values hold: Sluglike or Fleshy Amalgam *half*; Fulminate 3″ / 3; Necromantic Remnant has Beast; Gigantic Horror is Colossal only.

## 2. Costs and validation
- [ ] **Gathering A loads and totals exactly 300**: 60, 110, 85, 45. No warnings.
- [ ] **Gathering B totals 305** (20, 105, 80, 50, 50) and shows one warning: over the 300 budget by 5. Nothing else warns (5 mana with Sorcerous Talent and 4 spells are legal).
- [ ] Warns, does not block. Each warning names the model and the item, cites nothing false, and jumps to it. On A:
  - Archer's Bow → Crossbow: total 310, over budget.
  - a second Familiar, Large Beast or Gigantic Horror: unique model (pp. 33–35).
  - Scrap takes Claws and Fangs + Shield: too many hands (p. 40).
  - Scrap takes a Bow: forbidden, two-handed (p. 33).
  - Tall takes Gnarled as well: 2 traits on a minion (max 1) and 2 covenant-slot traits (1 allowed).
  - Archer takes Balefire Body: trait needs Plasm.
  - Ealdor's keyword → Plasm with Heavy Armour: forbidden item, covenant needs Bone, Osseous Sacrifice needs Bone.
  - a second leader; no leader; no covenant.
- [ ] Leader counts: Ealdor with Studious shows "2 spells; should have 3"; with Sorcerous Talent "3 mana of 4". A Revenant never gets past 4 spells or 4 mana (p. 30).
- [ ] Miserly: budget reads 350, deployment limit stays 350 (p. 31).
- [ ] Lich with a Shield or Heavy Armour warns; Ascended Undead with a Blade warns (Colossal weapons only).
- [ ] Sellswords do not count toward the deployment limit; two active sellswords warn (p. 74).
- [ ] Recusant Maleficar: a Revenant leader warns; a non-Necromancy spell warns before the campaign starts and not after (p. 22).
- [ ] Wretched Undead: 2 traits allowed in total, both on one model only if its own limit allows (p. 24).
- [ ] Deployment: models set inactive leave the fielded value; over 350 warns; limit never shows above 500.
- [x] Leader with Great Weapon + Blade does not warn about hands (p. 36); a shield with only two-handed weapons does.
- [x] A leader with basic + covenant leader trait + 2 more traits warns (p. 17: 3 including the basic trait).
- [ ] **(owner decision)** Sellswords under a keyword covenant; Crawling-Dark barring Aberrant Husk and Gigantic Horror; repeating a completed ambition.

## 3. Cascades
- [ ] **Covenant change.** On A, switch Cairn-born → The Crescent of Mourn. Expected today: Ealdor, Tall and Scrap become Plasm (Ealdor 5+ and HP 15, Tall 6+ and HP 10, Scrap HP 5, all gain Fly); Archer stays Bone and warns; Osseous Sacrifice and Adamant Structure warn as another covenant's trait; Moonlight Flit is reported missing; Ealdor's mana stays 3 Bone. Now the status line says which models changed keyword and a leader's mana moves with it (needs a browser check). Pass only if the screen **says which models changed keyword**, nothing is deleted, and one Undo restores A exactly.
- [ ] Switch A to Crawling-Dark: Tall and Archer warn (need Leader, Beast or Remnant); no keyword changes.
- [ ] Switch A to Wretched Undead: only the two covenant traits warn.
- [ ] Change Ealdor from Revenant to Lich: Shield warns, "2 spells; should have 4", "3 mana of 4"; gear and traits are kept.
- [ ] Remove Combatant from Ealdor: Violence shows 5+, and the missing basic trait warns.
- [ ] Start the campaign: the 300 budget gives way to the treasury; adding gear now costs obols at Bazaar prices and the screen says so before the tap (p. 72).

## 4. Rules are never hidden
- [ ] No bare `<select>` for model type, trait, spell, weapon, armour or equipment.
- [ ] **Picker order:** rows that break no rule come first; the rest sit under one heading. A reason every row shares is shown once above the list, not on each row.
- [ ] **Effect line:** the highlighted row shows cost change, new total and the rule it would break, in the form "+20 obols. Total 320. Breaks a rule: …" or "No change in cost. Total 300. Breaks no rule." Add the row and confirm the total and warning are the ones the line promised (try Light Armour on Tall in A: +20, total 320, over budget).
- [ ] Every row shows name, cost and full rule text. Nothing is cut with an ellipsis, in the picker or the Library.
- [ ] **Compare:** pin up to 3 rows; a 4th pin is refused with a message; the table shows hands, attacks, damage, range, special (weapons) or school, AP, channel, effect (spells); "Use this one" adds it; a swipe cue shows when the table is wider than the screen.
- [ ] **Chip rules unfold:** each trait, spell and gear chip on a model card is a 44 px button with `aria-expanded`; it opens the rule text in place by tap, Enter or Space; a weapon shows Range · Attacks · Damage, then Special. Open chips survive a redraw.
- [ ] Options the covenant forbids are visible, disabled, with one plain reason.
- [ ] Each stat can show its sources (base, keyword, trait, lair, campaign).
- [ ] Violence and Ranged always show the resulting target ("6+"), never only "+1".

## 5. Always visible
- [ ] Summary bar stays on screen while scrolling, on desktop and phone: obols spent / budget (or treasury), model value / deployment limit, models, warning count. "1 Model", "1 warning: show it".
- [ ] The 300 budget is never labelled "deployment limit". **(known gap: roster chip, `warband.js:394`)**
- [ ] **Folded stat rows:** a folded model card shows the five stat cells and the cost cell; the Models rail has no type line; on phones the jump row sticks as one scrolling line.
- [ ] **Bottom bar (phones):** labelled tabs at the bottom, above the draft bar; neither covers the last card or the Add button.
- [ ] Draft bar: stays visible, shows Unsaved, Save, Discard and Undo; a no-op edit creates no draft.

## 6. First visit, undo and deletes
- [ ] **First visit** with empty storage: the screen says what the app is, offers the covenant choices as buttons and exactly one primary Start button; at 390 px the first build action is above the fold.
- [ ] **Undo:** every edit can be undone with the Undo button and Ctrl/Cmd+Z; Ctrl+Z inside a text field undoes typing only; 50 steps are kept; the stack is dropped after an import or a save made elsewhere; Undo is disabled when empty.
- [ ] **Remove model** asks first in the themed dialog, names the model, and Undo brings it back with its gear.
- [ ] **Delete gathering** asks first in the themed dialog, then shows an Undo toast for about 10 s; Undo restores the gathering and its campaign (note whether its Play state comes back too).
- [ ] No `window.confirm` or `alert` anywhere; the danger button is filled and readable in every palette.
- [ ] Small edits never ask.
- [ ] Removing a trait after the campaign starts warns that traits cannot be removed (p. 17).

## 7. Dialogs and sheets
- [ ] Every dialog and sheet closes on Escape, an outside click and, on touch, a **swipe down** of 60 px or more from the top of its scroll. Scrolling a list or dragging in a text field does not close it.
- [ ] Closing discards the pending choice and returns focus to the control that opened it.
- [ ] The share menu closes on Escape too (audit UX-018).

## 8. Saving, sharing, sync
- [ ] Reload: the gathering and its draft are still there.
- [ ] Share link opened in a private window gives the same gathering; made in English, opened in Spanish.
- [ ] Backup export then import is a round trip with no change. A broken file gives a clear message in the themed dialog (no raw parser text, no doubled bracket) and loses nothing.
- [ ] Companion App import: `tests/fixtures/companion-export.json` loads 6 models under Cairn-born; values the 0.9 book overrides are reported.
- [ ] Saves and links hold row keys only (no item names in the JSON).
- [ ] Sync: sign in on two browsers; an edit saved on one appears on the other; an unsaved draft is not overwritten; signing out keeps local data. Service workers blocked: the app still loads.
- [ ] Offline after first load.

## 9. Print
- [ ] **Paper:** A4 and Letter are both offered. On Letter the 3 × 3 grid of 63 × 88 mm cards is centred with margins of 13.45 mm (sides) and 7.7 mm (top and bottom); with the cut gap 9.45 and 3.7 mm. On A4: 10.5 and 16.5 mm; with the gap 6.5 and 12.5 mm. Measure a printed card: 63 × 88 mm.
- [ ] **Print box:** "Before you print" is visible without opening anything and names the chosen paper: "Choose Letter paper, margins None, scale 100% (not Fit to page)."
- [ ] **Save ink:** cards print with no banner splash, watermark or splotches, and the banner title is black; frames and text unchanged; the setting survives a reload.
- [ ] **Roster formats:** Sheet, Cards and **List**. List puts gathering A on one page, one row per model with PA/AP, M, Violence, Ranged, HP, cost and gear; type size steps down from 9 pt to no less than 6 pt; text wraps and is never cut; a long roster runs to a second page.
- [ ] Printed output has selectable text and no app chrome; a card prints the same alone or in a mixed queue.
- [ ] A gathering with warnings still prints and says it is not legal. **(check; not confirmed)**
- [ ] Cards and roster printed on paper once at 100%. **(open: never tested on paper)**

## 10. Play tab (pp. 7–8, 10)
- [ ] Opens from the Play button on the summary bar and from the view switch.
- [ ] Per model: HP down and up, AP spend and give back, Activated toggle. HP stops at 0 and at max; AP at 0 and at the model's AP.
- [ ] Gathering A: Ealdor starts at HP 17 and AP 2; 17 taps leave HP 0 and the row reads Shattered in words.
- [ ] **Next turn:** turn number +1, every AP back, nobody activated, HP lost unchanged.
- [ ] "{n} of {total} activated" counts correctly.
- [ ] **Mana dice:** one shared counter per type, starting at the leader's mana points (A: Bone 3, Blood 0, Plasm 0); use and gain a die; never below 0; unchanged by Next turn.
- [ ] Rules open on tap from a row.
- [ ] **Wake lock:** the screen stays on while Play is shown, is released on leaving Play or hiding the tab, and is taken again on return. No error where Wake Lock is missing.
- [ ] Reset game asks, then returns to turn 1 with full HP, AP and mana.
- [ ] Play changes never create a draft, never change the share link, and survive a reload.
- [ ] A model removed from the gathering leaves no ghost row.

## 11. Languages
- [ ] EN/ES switch changes all text; `<html lang>` updates; state is kept.
- [ ] Every Spanish game term matches `research/i18n-es.md` section 1.
- [ ] **(known gap)** Roster List stat headers are the book's: PA, M, Violencia, A Distancia, HP. Today: Mov, Viol, Dist.
- [ ] **(known gap)** Minion is "Secuaz", not "Esbirro"; Shattered is "Hecho añicos" in Play, not "Destrozado"; Fly has one spelling on cards and in the builder; compare shows "PA" and "Canalización".
- [ ] Spanish at 390 px: nothing clipped (Library search placeholder, List view headers, picker rows, bottom bar labels). á é í ó ú ñ ¿ ¡ render in all three fonts.
- [ ] Every English label has a Spanish one; counts use singular for 1 in both languages.

## 12. Phone, accessibility, quality
- [ ] At 390 px and 320 px: no sideways scroll outside print previews; every target ≥ 44 px (Add weapon/armour/trait, Remove, share-menu links, import links).
- [ ] Whole Builder by keyboard with a visible focus ring; skip-to-content link works; the brand links home.
- [ ] Library tiles can be added by keyboard (audit UX-001); roster and queue regions scroll by keyboard and are not clipped on phones (UX-004).
- [ ] Mana controls: change Bone 3 → 2 → 3 by keyboard; the stored split is never "20" (UX-002).
- [ ] Totals and warnings are announced (live region not rebuilt each redraw, UX-014).
- [ ] Status never by colour alone; a locked chip has a glyph. **(open, review 4 Low)**
- [ ] Contrast ≥ 4.5:1 for text in all 5 palettes, including Vellum footer note and paper meta text (UX-013).
- [ ] Model names are readable: "Vorgrim" is not read as "Uorgrim" (UX-017).
- [ ] No console errors. `npm test` passes.
- [ ] `prefers-reduced-motion` stops the toast and sheet motion.

## 13. Open items carried from the UI ledger and audit
Check each one and tick it only when seen fixed or decided.
- [ ] Review 4 Mediums: Next scenario rows ragged; Bazaar wraps at 390; duplicate sell chips cannot be told apart; weak Bazaar subheads; Purloiner row at 390; Models rail long name wraps five lines (do not ellipsise without asking).
- [ ] Review 4 Lows: bad-import message; locked chip glyph.
- [ ] Never viewed: Alchemy Workshop owned; delete-gathering confirm; Spanish at 390; date input popup on a dark palette; roster banner, locked chip and tile head after the Low fixes.
- [ ] After-battle Finish applies rewards or says it did not (UX-006). Queueing the same gathering twice does not double the cards (UX-010). Refund shows the amount; treasury cannot go negative without a warning (UX-026).
- [ ] Sub-navigation uses links with `aria-current`, and one selected-state style (UX-015). Each view has a heading (UX-024).
- [ ] Mana prefill under a keyword covenant: owner to confirm prefill against hiding the control. Changing covenant leaves mana in the old keyword (rulebook allows it).
- [ ] Green border on a Library tile is the printed count, not a stuck hover (unconfirmed).
- [ ] Print preview cards are small on phones after scale-to-fit.
- [ ] Install prompt tried on real Chrome and iOS.
- [ ] Housekeeping: `output/` PDFs rebuilt when the owner wants prints; stray `Done.` file in the repo root; `docs/ui-audit/` committed or not.

## 14. Hand-off
- [ ] Each failed item names the screen, the step and what was seen.
- [ ] Screenshots at 1280 and 390 px, in English and Spanish, for the Builder, picker, compare, Play, roster List and print queue.
- [ ] Known gaps and owner decisions are listed, not silently skipped.
- [ ] Deployed to sitekeeper only when the owner asks; a green GitHub Pages run does not update the live site.

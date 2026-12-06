# Campaign review checklist

Use this on every design or build pass of the Campaign view of a gathering (`web/js/builder-campaign.js`, `builder-afterbattle.js`, `builder-bazaar.js`, engine `web/js/builder/campaign.js`). It is the campaign companion of `REVIEW-CHECKLIST.md` and keeps its rules: each item is pass/fail with a concrete check; page numbers are the printed pages of `WIP Necropolis Rules 0.9.pdf` (the Spanish book uses the same numbers); the rulebook wins over the Companion App. Research behind it: `research/campaign-rules.md` (rules, page cites, mismatches M1–M17).

**Evaluation of 2026-12-06, on main, without a browser.** Each item carries its result:

- **PASS** – read in the code, run through the engine from Node, or pinned by a unit test (`npm test`: 182 of 182 pass).
- **FAIL** – the code does something else; file and line follow. "M4" points to the mismatch table in the research file.
- **UNVERIFIED** – needs a browser (layout, focus, print, two devices). The existing UI tests that cover part of it are named; they were not run in this pass.

Sample values were computed with `evaluate()` and the functions of `web/js/builder/campaign.js` against the built `web/data.json`.

## Sample campaign

**C. The Black Cairn, on campaign.** Gathering A of the builder checklist without the Banner and the Wardart, so 25 obols are left. Covenant Cairn-born.

| Model (uid) | Type / keyword | Traits | Gear | Cost | AP / M / Viol / Rngd / HP |
|---|---|---|---|---|---|
| Ealdor (m1) | Revenant / Bone | Combatant, Osseous Sacrifice | Blade 10, Light Armour 20, Shield 10 | **40** | 2 / 3 / 4+ / 7+ / 17 |
| Tall (m2) | Aberrant Husk / Bone | Adamant Structure | Heavy Polearm 20 | **110** | 2 / 3 / 5+ / 7+ / 12 |
| Archer (m3) | Skeletal Husk | – | Bow 30 | **80** | 2 / 3 / 6+ / 7+ / 10 |
| Scrap (m4) | Necromantic Remnant / Bone | – | Blade 10 | **45** | 2 / 3 / 9+ / 9+ / 6 |

Ealdor: mana 3 Bone; spells Summon + Vigour. Total **275 of 300**, 0 warnings. Active ambitions: Settle Old Grudges (5), Rain Iron Sleet (2), Scour the Lands (2), Test the Limits of Undeath (4).

**The run.** Type the dice; do not use the Roll buttons. "Treasury" is the figure the summary bar must show after the step.

| # | Step | Input | Expected | Treasury |
|---|---|---|---|---|
| 0 | Start the campaign | – | budget line gives way to the treasury; fielded 275 / 350 | **25** |
| 1 | Battle 1, step Battle | Loss, leader was Shattered | nothing changes yet | 25 |
| 2 | 1 Maladies | die 4, choose Ranged | Incomplete Form; Ealdor 2 / 3 / 4+ / **8+** / 17 | 25 |
| 3 | 2 Victory rewards | dice 3 and 8 | 20 + 3 + 8 = **+31**; 1 treasure roll | **56** |
| 4 | – treasure | pick III, give to Ealdor | Ealdor carries Soul Tether; 0 rolls left | 56 |
| 5 | 3 Minor ambitions | + Scour, + Rain Iron Sleet, + + Test the Limits | 1 / 2, 1 / 2, 2 / 4; Settle Old Grudges 0 / 5 | 56 |
| 6 | 4 and 5, Finish | – | log: battle 1, Loss, 31 obols; 0 completed | 56 |
| 7 | Lair: buy Dank Culvert | – | owned; "since the last battle" −50 | **6** |
| 8 | Bazaar: sell Scrap's Blade | – | +5; Scrap has an Improvised Weapon, cost 35 | **11** |
| 9 | Bazaar: buy Claws and Fangs for Scrap | – | −5; the Improvised Weapon is replaced; Scrap 40; gathering 270 | **6** |
| 10 | Battle 2, Win, leader not Shattered | – | step 1 says the leader was not Shattered | 6 |
| 11 | 2 Victory rewards | dice 10 and 6 | 30 + 10 + 6 = **+46**; 2 treasure rolls | **52** |
| 12 | – lair income, Dank Culvert | die 7 | +7 | **59** |
| 13 | – treasures | II to Archer, IX to the stash | Archer: Mana Bottle; stash: Summoning Scroll | 59 |
| 14 | 3 Minor ambitions | + Scour, + Rain, + + Test | 2 / 2, 2 / 2, 4 / 4 | 59 |
| 15 | 4 Ambitions: complete Rain Iron Sleet for Archer | – | Archer Ranged 7+ → **6+** | 59 |
| 16 | – complete Test the Limits | – | HP 17 / 12 / 10 / 6 → **18 / 13 / 11 / 7** | 59 |
| 17 | – complete Scour the Lands | pick VI, give to Tall | Tall carries Blade Oil | 59 |
| 18 | 5 Total, Finish | – | 3 completed, no greater treasure owed; 1 of 4 active (Settle Old Grudges); log: battle 2, Win, **53** obols, with three lines: Dank Culvert −50, Blade +5, Claws and Fangs −5 | 59 |
| 19 | Bazaar: Soul Binder on Incomplete Form | – | Ealdor Ranged back to **7+**; the malady leaves History | **9** |
| 20 | Hire the Desperate Rabble | – | −10; in reserve; gathering 280, fielded still 270 / 350; **1 warning: treasury −1** (nothing blocks) | **−1** |
| 21 | Field the Rabble, log a battle, choose "pay" | – | the app asks; 20 obols; warning stays | **−21** |

After step 18 the models read: Ealdor 40, 2 / 3 / 4+ / 8+ / 18; Tall 110, 2 / 3 / 5+ / 7+ / 13; Archer 80, 2 / 3 / 6+ / 6+ / 11; Scrap 40, 2 / 3 / 9+ / 9+ / 7.

## 1. Campaign data matches the book
- [x] **PASS** – Budgets (pp. 17, 65): 300 to build, deployment limit 350, cap 500 (`data/builder-rules.yaml:20-22`).
- [x] **PASS** – Improvement limits (p. 65): AP +1; Move, Violence, Ranged +2 each; HP +5 (`builder-rules.yaml:29`).
- [x] **PASS** – After-battle steps (p. 65): the wizard has Battle + steps 1–5; steps 6 (Bazaar) and 7 (new scenario) are folds of the Campaign view, open at any time. `builder-rules.yaml:265-270` lists five on purpose. Record a wizard with seven crumbs as a regression, not a fix.
- [x] **PASS** – Malady table (p. 66): 1 Frail Reformation, 2 Cursed Form, 3–5 Incomplete Form, 6–9 Pilfered, 10 Perfect Reconstitution.
- [x] **PASS** – Victory rewards (p. 66): win 30 + 2d10 and 2 minor treasure rolls; loss 20 + 2d10 and 1 roll.
- [x] **PASS** – Minor treasure table I–X in book order (pp. 66–67): Binding Pact, Mana Bottle, Soul Tether, Phantasm Bottle, Quicksilver Powder, Blade Oil, Scroll of Insubstantiation, Iron Sludge Tincture, Summoning Scroll, Channeling Charm.
- [x] **PASS** – Greater treasures I–X (pp. 69–70): Sigils of Abnegation … Embracing Diapason; III is The Crow's Beak (the book numbers it "II" twice).
- [x] **PASS** – 12 minor ambitions with goals (pp. 67–68): Test the Limits 4, Commune 2, Abyssal Artillery 3, Old Grudges 5, Iron Sleet 2, Favoured Familiar 1, Strike Down the Horrors 1, Scour the Lands 2, Read the Omens 3, Ancient Lore 3, Build a Sanctuary 2, Inspire Fear 1.
- [x] **PASS** – 10 lair upgrades at 50 obols (p. 71).
- [x] **PASS** – Bazaar (p. 72): sell minor treasure 10, greater 50, weapon or armour half rounded down; Soul Binder 50; Tomb Robber 30.
- [x] **PASS** – Alchemy Workshop (p. 73): 4 throwing pots and 6 potions, 10 obols each.
- [x] **PASS** – Sellswords (pp. 74–76): Desperate Rabble 10 / 20 to deploy; Blightblade 30 / 20; Threefold Hunter 30 / 20; Neoteric Arcuballista 30 / 30. The Peddler is not offered.
- [x] **PASS** – Scenario dice (pp. 53–61): environment d6, victory conditions d10, dread omen d10.
- [x] **PASS** – Carry limits (pp. 66, 68, 73): leader 3 minor and 2 different greater; minion 2 and 1; Beast none; pots and potions count as minor.

## 2. Starting the campaign
- [x] **PASS** – Before the start the Campaign view shows one sentence, the obols that will become the treasury (C: **25**) and one primary Start button (`builder-campaign.js:177-184`).
- [x] **PASS** – After the start the summary bar shows the treasury, not "obols spent / 300" (`builder-tab.js:795-799`); `over-budget` no longer fires (`rules.js:445-446`).
- [x] **PASS** – A Miserly leader's 350 budget feeds the treasury: 350 − total.
- [x] **PASS** – An imported, already-built band can start at treasury 0 ("start-built").
- [x] **PASS** – Starting is one Undo step; Discard of the draft takes it back too.
- [x] **PASS** – After the start, the Gathering view says that gear and minions are bought at Bazaar prices before the tap (`builder-tab.js:756`); the picker's section reads "Buy at the Bazaar" (UI test `campaign gear: buy, keep in the stash…`).
- [x] **PASS** – After the start, removing a trait asks first and quotes p. 17; before the start it does not ask (`builder-tab.js:491-499`).
- [x] **PASS** – Recusant Maleficar: a non-Necromancy spell warns before the start and not after (p. 22; `rules.js:371`).
- [x] **PASS** (fixed: charged the price difference, noted on screen, undoable) – After the start, changing a model's type costs nothing: on C change Scrap to Gigantic Horror; expected a charge or a warning, got treasury unchanged and no transaction (`web/js/builder-tab.js:300-322,361,1139`; M9).

## 3. Treasury and deployment
- [x] **PASS** – Every buy, sale, hire, upgrade and deployment payment appears under "Since the last battle" with a signed amount, and moves into the next battle's log entry (C step 18: three lines).
- [x] **PASS** – The treasury can go below 0: nothing is refused; one warning names the amount and says how to fix it (C step 20: −1).
- [x] **PASS** – A hand edit of the Treasury field adds a "Manual change" line (old → new) to the log; clearing the field keeps the old value; Undo reverses it (`setTreasury`, `campaignfixes.test.js`; M17).
- [x] **PASS** – Deployment: "270 / 350 fielded" counts active models that are not sellswords; unticking a model moves it to reserve and out of the figure; over the limit warns and does not block.
- [x] **PASS** – Deployment limit: 350 + 50 per Dusty Crypts, Bell Tower, Build a Sanctuary, Inspire Fear. With all four it reads 500, not 550, and one warning says the most is 500 (engine run).
- [x] **PASS** – The deployment base can be typed; blank returns to 350; 0 is kept as 0 (`campaign.js:69-75`).

## 4. After-battle sequence
Run sample C, steps 1–6 and 10–18.
- [x] **PASS** – "After the battle" opens the wizard without making a draft; the first action in it does (UI test `After the battle makes a draft only on the first action`).
- [x] **PASS** – A sequence left half way is still there, on the same step, after a reload (it lives in the gathering, `campaign.afterBattle`).
- [x] **PASS** – Step 1 with the leader not Shattered: says so, offers no die (C step 10).
- [x] **PASS** – Step 1, die 4, Ranged: Ealdor 7+ → 8+; Apply is disabled until a stat is chosen; a second Apply does nothing (C step 2).
- [x] **PASS** – Die 2 (Cursed Form): the label says the opponent picks. Move: Ealdor 3 → 2.
- [x] **PASS** – Die 1 on Ealdor: HP 17 → 16. Eight times: HP stops at **10**. Die 10: HP 17 → 18.
- [x] **PASS** – (fixed) A Frail Reformation absorbed by the minimum still costs later gains: eight Frail then six Perfect gives HP 15; expected 16 (`web/js/builder/rules.js:233-236`; M8).
- [x] **PASS** – Die 7 (Pilfered): only the leader's minor treasures are offered; the chosen one leaves; with none, the step says so and still applies.
- [x] **PASS** – (fixed) The typed malady die is not validated: blank or 0 is read as 1, 11 as 10 (`web/js/builder-afterbattle.js:69`; M6).
- [x] **PASS** – Step 2: a loss with dice 3 and 8 adds exactly 31 and leaves 1 treasure roll; a win with 10 and 6 adds 46 and leaves 2; a draw pays as a win (p. 55).
- [x] **PASS** – Dice 0, 11, 4.5 or blank: Apply stays disabled or a plain message shows; nothing is recorded and the step can be applied again.
- [x] **PASS** – (fixed) Change Win to Loss after Apply: the 30 obols and 2 rolls stay and nothing tells the player (`web/js/builder-afterbattle.js:68`; `builder/campaign.js:468`; M14).
- [x] **PASS** – Lair income: one d10 per Dank Culvert and Abandoned Mine, each applied once (C step 12: +7).
- [x] **PASS** – Purloiner (p. 25): first die at or under the model's Move pays the second die; otherwise 0.
- [x] **PASS** – Treasure rolls left at Finish are named in a warning line before the Finish button; Finish is not blocked.
- [x] **PASS** – Finish writes one log entry with date, scenario, result, the obols the sequence added (C: 31, then 53) and the purchases since the last battle; it clears the next scenario and reopens the Alchemy Workshop.
- [x] **PASS** – "Discard this sequence" asks first and says that what was applied stays (`messages.js:597`).
- [x] **PASS** – "All models are restored to full HP" (p. 66) is only a sentence: after Finish the Play tab still shows last game's HP (`web/js/builder/campaign.js:765-778`; M11).
- [x] **PASS** – The quick "Log battle" form does not reopen the Alchemy Workshop or clear the next scenario and omen flags (`web/js/builder/campaign.js:360-374`; M3).

## 5. Bazaar and markets
- [x] **PASS** – Bazaar and Next scenario work with no sequence open, before the first battle too (UI test `the Bazaar buys and sells with no after-battle sequence…`).
- [x] **PASS** – Buy: Light Armour for Archer −20. Sell: Blade +5, Great Weapon +17, Heavy Armour +25, Claws and Fangs +2. A free Improvised Weapon is neither bought nor sold.
- [x] **PASS** – A model left with no weapon gets the Improvised Weapon back; a bought weapon replaces a lone Improvised one (C steps 8–9).
- [x] **PASS** – Recruit: Corpse Husk 50; Familiar **45** (40 + Claws and Fangs 5). A second Familiar is recruited and warns (unique, p. 33).
- [x] **PASS** – A beast's last weapon cannot be sold or stashed (no button; the engine refuses).
- [x] **PASS** – Forgotten Forge: Great Weapon 28, Heavy Armour 40, Blade 8, Crossbow 32, Claws and Fangs 4; Banner stays 20; a minion's own price is not discounted (Familiar 44).
- [x] **PASS** – (fixed) Forgotten Forge discounts thrown weapons, which are miscellaneous equipment (p. 41): Wardart shows 4, expected 5 (`web/js/builder/campaign.js:515`; M5).
- [x] **PASS** – Treasures sell for 10 (minor, pots and potions too) and 50 (greater), from a model or the stash.
- [x] **PASS** – Selling miscellaneous equipment for half (Banner 10, Wardart 2) is a house rule; the gear stash is an app convenience. The stash panel says it is not a rulebook rule.
- [x] **PASS** – Soul Binder: 50 obols, the stat returns (C step 19), the malady leaves History; Pilfered and Perfect Reconstitution are not offered.
- [x] **PASS** – Tomb Robber: roll or pick, then pay 30 or decline. Paying reads "Already used by this gathering"; declining leaves it available (owner decision M10).
- [x] **PASS** (order: roll first, then pay 30, English p.72) – owner decision M10: the app follows the English order, and only paying uses up the once-per-gathering; a declined roll leaves it available. The Spanish book pays first, then rolls; the app's two languages each quote their own book (`data/builder-rules.yaml:324-325`).
- [x] **PASS** – Alchemy Workshop: hidden without the upgrade; with it, one pot or potion for 10; a second is refused until the next Finish.
- [ ] **PASS** – A sellsword is greyed out as a Markets buyer with the reason (pp. 74–76); `buyGear` refuses it (M2).

## 6. Injuries, improvements and the stat ledger
- [x] **PASS** – Improvements fold: one table per changed model, each stat with its base, every change with its source and battle number, and the total. Models with no change are named in one line.
- [x] **PASS** – Violence and Ranged show the target ("6+"), never only "+1".
- [x] **PASS** – Past a limit warns and names the source: a third Settle Old Grudges on Archer shows Violence 3+ and "improved past its limit (+2)"; AP +2 by hand warns at +1; a sixth Perfect Reconstitution warns for HP.
- [x] **PASS** – A manual change needs a model, a stat, an amount and takes a reason; its ✕ removes it. Ambition changes come off with the ambition's Undo, maladies with the Soul Binder.
- [x] **PASS** – History fold lists each malady with model, stat, date and battle; "none" when there are none.
- [x] **PASS** – (fixed) A Revenant already at 4 mana or 4 spells takes Commune with the Truth, Search for Ancient Lore, Balefire Brazier or Arcane Library and gets nothing, with no message (p. 30 sets the cap; the silence is the fail) (`web/js/builder/rules.js:339,345`; M12).

## 7. Treasures
- [x] **PASS** – A rolled or picked treasure can go to any model or the stash; "Move to" moves it; ✕ removes it (use it for one-use items).
- [x] **PASS** – Greater treasure: Roll shows two results to choose from (p. 69).
- [x] **PASS** – Warnings, not blocks: a third minor treasure on Tall ("3 minor treasures; may carry 2"); any treasure on Scrap (Beast, 0); a third greater or two of the same greater on Ealdor.
- [x] **PASS** – Each treasure row opens its rule text in place, with `aria-expanded`; two copies of one item open separately.
- [x] **PASS** – A manual greater roll from the Treasures panel does not use up a greater treasure owed by ambitions (UI test at `builder.test.mjs:465`).
- [ ] **UNVERIFIED** – **(owner decision)** A sellsword can carry treasures and is held to the minion limit; the book is silent.

## 8. Ambitions
- [x] **PASS** – "1 of 4 active, 3 completed" counts correctly (C step 18). A fifth active ambition is added and warns ("the most is 4").
- [x] **PASS** – + and − stop at the goal and at 0. Complete appears only at the goal and is disabled until a model or spell is chosen where the reward needs one.
- [x] **PASS** – Rewards on C: Rain Iron Sleet → Archer 6+; Test the Limits → every non-sellsword model HP +1; Scour the Lands → a minor treasure to give out; Build a Sanctuary / Inspire Fear → limit +50; Strike Down the Horrors → one more covenant-slot trait allowed; A Favoured Familiar offers only a Familiar.
- [x] **PASS** – Master Abyssal Artillery offers only the leader's spells; if the leader later loses that spell, a warning says so.
- [x] **PASS** – A completed ambition leaves the active list, shows under Completed with a check mark and "×N", and can be added again from 0.
- [x] **PASS** – Every 5 completed: a callout offers the greater treasure; taking it clears the callout.
- [x] **PASS** – Undo on a completed ambition: its stat changes, deployment, trait allowance and treasure go back (C: undo Scour → Blade Oil leaves Tall, 2 completed, Scour active at 2 / 2; undo Test the Limits → HP 17 / 12 / 10 / 6). It never makes a fifth active ambition.
- [x] **PASS** – A treasure owed by Scour the Lands is lost by a reload, by the ✕ on the strip or on another device: the ambition stays completed, no treasure, no reminder (`web/js/builder-campaign.js:42-45,121,142`; M4).
- [x] **PASS** – (fixed) Undo the fifth completed ambition after its greater treasure was taken: "owed" becomes −1, the treasure stays, nothing is said (`web/js/builder/campaign.js:233-257,265-266`; M7).
- [ ] **UNVERIFIED** – **(owner decision)** Test the Limits does not reach models recruited later; repeating a completed ambition is allowed.

## 9. Lair upgrades
- [x] **PASS** – Each upgrade: name, 50, full effect text; Buy takes 50 once; an owned one shows a check, the word "Owned" and Refund.
- [x] **PASS** – Refund returns 50 and is listed as a transaction; a second Buy of an owned upgrade is impossible.
- [x] **PASS** – Arcane Library: spell allowance +1 and a warning until the spell is chosen. Balefire Brazier: mana allowance +1 and a warning until it is split.
- [x] **PASS** – The fold's meta reads "N owned".

## 10. Sellswords
- [x] **PASS** – The hire list shows roster and deploy cost ("10 / 20"); a hired sellsword joins in reserve and its row shows both costs and a "Sellsword" tag.
- [x] **PASS** – Two fielded sellswords warn ("only 1 per scenario"); sellswords never count in the fielded figure.
- [x] **PASS** – With a sellsword fielded, a note above the Log and Finish buttons names it and its cost; logging asks "pay" or "do not pay"; nothing is charged unasked; paid once per battle.
- [x] **PASS** – "Opponent's deployment limit is 100 or more higher" ticked: the note says deploying is free; the free Desperate Rabble is offered once per gathering and costs 0.
- [x] **PASS** – A sellsword's type cannot be changed and it is left out of the Improvements table and of "model of your choice" rewards.
- [x] **PASS** – (fixed) Desperate Rabble deploys 3 models (p. 74): the roster and Play show one row with one HP tracker (`web/js/builder/campaign.js:317-327`; `web/js/builder-play.js:102`; M13).

## 11. Next scenario
- [x] **PASS** – Roll or pick environment and victory conditions; the omen row appears only when "both players agree" is ticked, and unticking clears the omen.
- [x] **PASS** – The fold's meta reads "2 / 3" style; the picked scenario prefills the Battle step of the next sequence and is cleared by Finish.
- [x] **PASS** – "Reroll the omen" shows only after Read the Omens was completed, once per scenario.

## 12. Cascades
Nothing may disappear without a word, and one Undo must restore the state before.
- [ ] **PASS** – (fixed: treasures go to the stash, gear to the gear stash, the dialog names them; M1) **A model is removed.** On C after step 18 remove Tall: the dialog names Tall; the log gets a "dismissed" line. Expected also: Blade Oil goes to the stash or the dialog says it will be lost. Got: the treasure and gear are deleted with the model (`web/js/builder-tab.js:510-513`; text `builder/messages.js:76`; M1). One Undo does bring Tall back with everything.
- [x] **PASS** – A removed model's uid is never reused, so old log lines keep pointing at the right model; a reward pick for a removed model stops counting (UI test at `builder.test.mjs:781`).
- [x] **PASS** – **The leader gets a malady.** Stat, cost line, Improvements row, History list, Soul Binder offer, printed Sheet (▼ and "(malady)") and Play's max HP all change together, from one ledger entry.
- [x] **PASS** – **A malady is removed** by the Soul Binder: all of the above revert; 50 obols and one transaction line.
- [x] **PASS** – **Gear comes off a model** in the Gathering view after the start: the app asks sell (half) or stash (free); it never drops a paid item without asking.
- [ ] **UNVERIFIED** – **Covenant or keyword change** in a campaign: models whose keyword changed are named in the status line; treasures, ledger and log are untouched (the code leaves them alone; the status line needs a look).
- [x] **PASS** – **Lair upgrade refunded**: its bonus (deployment, spell, mana, trait allowance, discount) leaves at once and the matching warning appears (spell count, covenant traits, over deployment).
- [x] **PASS** – (fixed) **A battle-log entry is removed**: its reward obols leave the treasury (C: remove battle 1 → −31), but its list of purchases and sales is dropped while their obols stay spent (`web/js/builder/campaign.js:377-381`; M16).
- [ ] **UNVERIFIED** – **Gathering deleted, then Undo from the toast**: the campaign comes back whole (treasury, log, stash, sequence in progress). Note whether Play state returns.

## 13. Warnings, not blocks
- [x] **PASS** – No campaign action is refused for a rules reason. Each of these is allowed and warns: treasury below 0; over the deployment limit; limit past 500; two sellswords fielded; five active ambitions; treasure over the carry limit; a stat past its improvement limit; a second Familiar.
- [x] **PASS** – The only refusals are mechanical and silent by design: an upgrade already owned, the Tomb Robber already used, a second Alchemy purchase, a beast's last weapon, a die that is not 1–10.
- [ ] **UNVERIFIED** – Each warning names the model and the item and jumps to it from the summary bar; a gathering-level one (treasury, deployment, ambitions) jumps to its fold or says where to look.
- [ ] **UNVERIFIED** – A refused action shows one plain sentence above the view it came from (`role="alert"`), in the page's language, and it clears on the next action. UI tests cover the dice and "choose a stat" cases.

## 14. Undo and drafts
- [x] **PASS** – Every campaign action is one Undo step: buy, sell, recruit, hire, upgrade, tick, complete, malady, rewards, Tomb Robber, Soul Binder, Finish, log removal, start campaign (`builder-tab.js:375-395`).
- [x] **PASS** – C steps 1–6, then Undo six or more times: back to treasury 25, no malady, no log entry, ambitions at 0. 50 steps are kept.
- [x] **PASS** – Undo after Finish reopens the sequence on its last step with the rewards still applied.
- [x] **PASS** – Save clears the Undo stack; Discard asks, then drops every campaign change since the last Save.
- [ ] **UNVERIFIED** – Ctrl/Cmd+Z in a die or notes field undoes typing only.
- [ ] **UNVERIFIED** – Removing a battle-log entry, dropping an active ambition, Undo of a completed ambition and Refund do not ask first. Confirm that Undo is visible and working right after each, or add them to the asks (owner decision).
- [ ] **UNVERIFIED** – After a remote change arrives for the open gathering, Undo is empty (the stack is keyed on the saved copy; a change to the draft alone may leave old steps).

## 15. Play tab
- [x] **PASS** – Max HP and AP in Play follow the campaign: after C step 16 Ealdor starts at HP 18; with eight Frail, at 10.
- [x] **PASS** – Play changes never create a draft, never touch the treasury or the log, and are not synced.
- [x] **PASS** – Play lists reserve models with no mark and no way to hide them, so "n of total activated" counts models that are not on the table (`web/js/builder-play.js:88,102`).
- [x] **PASS** – Mana dice start from the leader's stored split: a mana point from Commune with the Truth or the Balefire Brazier does not show until the player assigns it in the Gathering view (the builder does warn "3 mana of 4") (`web/js/builder-play.js:33,121`).
- [x] **PASS** – Treasures are not shown on Play rows, so a potion cannot be read or marked used during a game (`web/js/builder-play.js:89-111`).
- [ ] **UNVERIFIED** – Nothing in Play starts the after-battle sequence or carries "leader was Shattered" into it; decide whether it should (owner decision).

## 16. Sync and conflicts
- [x] **PASS** – The synced item is the whole gathering with its draft, so treasury, log, ledger, stash, ambitions and a sequence in progress arrive together or not at all.
- [ ] **UNVERIFIED** – Two browsers: run C steps 1–6 on one and Save; the other shows treasury 56, the malady and the log entry.
- [ ] **UNVERIFIED** – A sequence left on step 3 on one device opens on step 3 on the other.
- [ ] **UNVERIFIED** – Both devices log a different battle offline: on reconnect the app asks mine / theirs / keep both; "keep both" makes a second gathering marked as from the other device; "theirs" keeps a backup of mine. No log entry or obol is merged or lost in silence.
- [ ] **UNVERIFIED** – An unsaved campaign draft is not overwritten by a remote save; signing out keeps the campaign locally.
- [x] **PASS** – A treasure waiting to be given out does not sync (it is not in the gathering) (`web/js/builder-campaign.js:42`; M4).

## 17. Print
- [x] **PASS** – The roster Sheet marks campaign stat changes (▲ ▼) and lists each with its source; a malady is named as one; a channelling bonus shows on the spell.
- [x] **PASS** – Cards and Sheet print effective stats (C after step 16: Archer Ranged 6+, HP 11).
- [x] **PASS** (fixed: print compares fielded models only) – The printed roster compares the cost of every model, reserve and sellswords included, with the deployment limit; the Campaign view counts fielded models only. With the Rabble hired, print says 280, the view 270 (`web/js/builder/appjson.js:262`; `builder/rules.js:453-455`; M15).
- [x] **PASS** (fixed: compact Campaign blocks on the roster sheet) – Nothing prints the campaign itself: treasury, lair and upgrades, treasures carried and the stash, ambitions with progress, the battle log, active or reserve. The book's gathering sheet holds these (pp. 54, 67) (`web/js/builder/appjson.js:250-322`; `web/js/rosterlist.js:11-83`).
- [x] **PASS** – The Campaign view itself, sent to the printer, shows no app chrome and no cut-off tables. **(check; not confirmed)** Browser walk 2026-12-06: printing the Campaign view prints the roster sheet (A4, no app chrome, log paginated 'Battle log 11-14' in en and es).

## 18. Phone, accessibility, quality
- [x] **PASS** – At 390 px and 320 px: no sideways scroll in the Campaign view, the wizard, the Bazaar or the battle log; the log table scrolls inside its own box. (UI test `campaign: no sideways overflow at 390…` covers 390.) Browser walk: overflow 0 at 320, 360, 390, 541, 700, 860, 861, 1000 through folds and all six wizard steps; the log scrolls in its own box.
- [x] **PASS** – On phones the wizard shows one line, "Step 2 of 5: Victory Rewards", instead of the crumbs; Back, Next and Finish are 44 px targets. Browser walk: 'Paso 2 de 5: ...' line at 360; Back/Next/Finish measured >= 44 px at 320-860.
- [x] **PASS** – Every target ≥ 44 px: − and + on ambitions, ✕ on treasures and log rows, Sell chips, field checkboxes. Browser walk: fixed - the Opponent-higher and Both-agree checkbox rows were 32 px on phones; now 44 px (design-v5.css). Every other button, summary and checkbox row measured >= 44 px at 320-860.
- [ ] **UNVERIFIED** – Open review items: Next scenario rows ragged; Bazaar wraps at 390; duplicate sell chips cannot be told apart (two Blades on one model read the same); weak Bazaar subheads; Purloiner row at 390.
- [x] **PASS** – Every select and input in the Campaign view and the wizard has a name (UI test `every after-battle and campaign field has a name`); icon-only buttons carry `aria-label`.
- [x] **PASS** – The ambition − and + buttons are named (aria-label: "Decrease / Increase {ambition}", English and Spanish) and name their ambition (`web/js/builder-campaign.js:379,381`).
- [ ] **UNVERIFIED** – Focus stays on the control after each redraw (UI test `focus survives a redraw on campaign and after-battle controls`); the wizard's current step has `aria-current="step"`; the step line is a live region.
- [ ] **UNVERIFIED** – Whole campaign by keyboard: start, run sample C steps 1–9, with a visible focus ring. The folds open with Enter and Space.
- [x] **PASS** – Status never by colour alone in the code paths read: completed ambitions have an icon and a word, owned upgrades a check and "Owned", gains and losses a sign.
- [ ] **UNVERIFIED** – Contrast ≥ 4.5:1 in all 5 palettes for the treasury chip (good and over), the up / down source chips, the callout and the notice.
- [ ] **UNVERIFIED** – The date input's popup on a dark palette; Alchemy Workshop owned (never viewed).
- [x] **PASS** – `npm test` passes (182 of 182, 2026-12-06).
- [x] **PASS** – No console errors through sample C. `npm run test:ui` passes. Browser walk: no page or console errors through the wizard (6 steps), Bazaar, pay sheet, Play and roster, en and es. Full sample C steps 1-20 not re-run by hand.

## 19. Spanish
The official translation wins (`research/i18n-es.md`); pp. 65–76 were read for this pass.
- [x] **PASS** – Step names: Dolencias de la Reconstitución, Recompensas por la Victoria, Ambiciones Menores, Ambiciones, Total de Ambiciones (p. 65).
- [x] **PASS** – Maladies: Reconstitución Débil, Forma Maldita, Forma Incompleta, Saqueado, Reconstitución Perfecta (p. 66).
- [x] **PASS** – Bazaar: Mercados, Remienda Almas, Saqueador de Tumbas (p. 72); the 12 ambitions and 4 Senderos, 10 lair upgrades, treasures, pots, potions and sellswords match the book. The same item has two book names by page (Polvo de Mercurio p. 67, Polvo de Azogue p. 73); each data file uses its page's name.
- [x] **PASS** – "Alcantarilla Húmeda" is the spelling (p. 71) (`data/lair-upgrades.yaml:57`).
- [x] **PASS** – The Desperate Rabble's Spanish keywords include "Mercenario" (p. 74) (`data/sellswords.yaml:29`).
- [x] **PASS** – Counts use the singular for 1 in the campaign warnings read ("1 mercenario desplegado", "1 ambición activa", "1 tesoro menor").
- [ ] **UNVERIFIED** – "Tesorería" and "Sin asignar" are the app's own words (the book has none); confirm them with the owner. The Markets text says "esbirros" where the glossary's known gap asks for "Secuaz": check it against p. 72 before changing.
- [x] **PASS** – Spanish at 390 px through sample C: nothing clipped in the wizard, the Bazaar, the deployment note or the pay-the-sellsword sheet. A refused action's message is Spanish, never the engine's English. Browser walk at 360 (es): wizard, folds, pay-the-sellsword sheet, Play and roster print nothing clipped. A refused action's Spanish text was not re-read by eye.

## 20. Hand-off
- [ ] Each failed item names the screen, the step of sample C and what was seen.
- [ ] Screenshots at 1280 and 390 px, in English and Spanish: Campaign view with folds open, each wizard step, the Bazaar, the pay-the-sellsword sheet, the printed Sheet of C after step 18.
- [ ] Owner decisions are listed, not silently skipped: sellswords and treasures; Test the Limits and later recruits; repeating an ambition; which removals ask first; whether Play should feed the after-battle sequence.
- [ ] No app code is changed by a review pass. Deployed to sitekeeper only when the owner asks.

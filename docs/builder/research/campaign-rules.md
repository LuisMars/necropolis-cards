# Campaign rules the app must enforce or support

Sources: `WIP Necropolis Rules 0.9.pdf` (English, `pdftotext`; PDF page = printed page) and `Necropolis español v1_1.pdf` (pages 54, 65–76 read as images). The Spanish book has the same page numbers and, with one exception (Tomb Robber, section 9), the same numbers. The rulebook wins over the Companion App.

Code read on main, 2026-12-06: `web/js/builder/campaign.js` (engine), `rules.js`, `ledger.js`, `web/js/builder-campaign.js`, `builder-afterbattle.js`, `builder-bazaar.js`, `builder-tab.js`, `builder-play.js`, `builder/appjson.js`, `data/builder-rules.yaml`. Values marked "engine run" were computed by calling the engine from Node with the built `web/data.json`; no browser was used.

Each rule has a status: **OK** (the code does it), **Player** (the app leaves it to the player, by design or by silence), **Mismatch** (listed again in section 14).

## 1. Starting a campaign (pp. 17, 65)

| Rule | Page | Code | Status |
|---|---|---|---|
| A gathering is built with 300 obols; what is left is kept | 17 | `startCampaign` sets treasury = budget − total (`campaign.js:57-62`); Miserly's +50 is in the budget (`rules.js:441-446`) | OK |
| Deployment limit starts at 350 | 17 | `builder-rules.yaml:21`, `rules.js:449` | OK |
| Maximum deployment limit 500 | 65 | clamped, with a `deployment-cap` warning (`rules.js:448-452`) | OK |
| Players choose which models to field; the roster may be worth more or less than the limit | 17 | `status` active / reserve per model (`builder-campaign.js:92`), `fielded` counts active non-sellswords (`rules.js:453-455`) | OK |
| Traits cannot be removed or sold once taken | 17 | asks before removing once the campaign has started, does not refuse (`builder-tab.js:491-499`) | OK (warns, by design) |
| Recusant Maleficar: Necromancy only for the *initial* spells | 22 | the school check stops once the campaign has started (`rules.js:371`) | OK |
| The campaign has started when the treasury is set or a battle is logged | – | `campaignStarted` (`rules.js:125`); nothing sets it back except Undo or Discard | OK |

An imported, already-built band can start with treasury 0 (`start-built`, `campaign.js:57-62`).

## 2. Improvement limits (p. 65)

AP +1 at most; Move, Violence and Ranged +2 each; HP +5.

- Data: `builder-rules.yaml:29`. Check: `rules.js:241-253`, warning `improvement-cap`, names the entry that went past the limit. Only positive ledger entries count (ambitions, Perfect Reconstitution, manual entries); maladies never offset an improvement. Stats are not clamped: the value shows and the warning says it is past the limit. **OK** (warn, not block).
- Lair upgrades are not ledger entries and do not count toward the limits (they change mana, spells and deployment only). **OK**.

## 3. After-battle sequence (p. 65)

The book lists seven steps: 1 Reconstitution Maladies, 2 Victory rewards, 3 Minor ambitions, 4 Ambitions, 5 Total ambitions, 6 The Bazaar, 7 Roll new scenario.

`data/builder-rules.yaml:265-270` has **five** (steps 1–5). This is deliberate: the Bazaar and the next scenario are folds of the Campaign view, open at any time (`builder-afterbattle.js:1-6`, `builder-bazaar.js:1-12`), so a gathering can shop before its first battle. The wizard shows "Battle" + five steps (six crumbs). Consequences to keep in mind:

- "Once per after-battle sequence" rules (Alchemy Workshop) are reset by **Finish**, not by a step 6 (`campaign.js:773-776`).
- The quick "Log battle" form (`addBattle`, `campaign.js:360-374`) does not reset them. **Mismatch M3.**
- The order of steps is not enforced (`ab-goto`, `builder-afterbattle.js:82`). **Player.**

## 4. Reconstitution Maladies (p. 66)

When the leader was Shattered, roll a D10 and apply the result to the leader.

| Roll | Result | Code | Status |
|---|---|---|---|
| 1 | Frail Reformation: −1 max HP, minimum 10 | ledger entry hp −1 (`ledger.js:45-51`), floor in `rules.js:233-236` | OK, but see M8 |
| 2 | Cursed Form: the opponent picks Move, Violence or Ranged, −1 | `stat_by: opponent`; the label says the opponent picks (`builder-afterbattle.js:185`) | OK |
| 3–5 | Incomplete Form: you pick Move, Violence or Ranged, −1 | `stat_by: you`; Apply is disabled until a stat is chosen (`builder-afterbattle.js:88,197`) | OK |
| 6–9 | Pilfered: the opponent picks one minor treasure the leader carries; you lose it | `applyMalady` removes it (`campaign.js:442-443`); only the leader's minor treasures are offered (`builder-afterbattle.js:188`) | OK |
| 10 | Perfect Reconstitution: +1 max HP | ledger entry hp +1; counts toward the HP +5 limit (`rules.js:246`) | OK |

- "6+ becomes 7+, Move goes from 3 to 2": Violence and Ranged are target numbers, so −1 raises the target (`rules.js:225-228`). **OK.**
- One malady per sequence (`campaign.js:433`). **OK.**
- "All models are restored to full HP": the wizard shows the sentence (`builder-afterbattle.js:173`); Play's HP trackers are not reset by Finish (`campaign.js:765-778` never touches Play state). **Mismatch M11** (low).
- A typed die is clamped, not validated (`builder-afterbattle.js:69`). **Mismatch M6.**

## 5. Victory rewards (pp. 55, 66)

- Winner 30 + 2d10 obols and 2 rolls on the minor treasure table; loser 20 + 2d10 and 1 roll (`builder-rules.yaml:308-310`, `applyVictoryRewards`, `campaign.js:466-477`). **OK.**
- A draw counts as a win for both players (p. 55): `result === "loss" ? "loss" : "win"` (`campaign.js:469`). **OK.**
- Dice typed in must be whole numbers 1–10 (`d10`, `campaign.js:454-463`); applied once (`:468`). **OK.**
- Unused treasure rolls are flagged before Finish ("…or they are lost", `builder-afterbattle.js:246`). **OK.**
- Changing the result after Apply does not change what was applied (`builder-afterbattle.js:68`, `campaign.js:468`). **Mismatch M14** (low).
- Also applied here: lair income +d10 per Dank Culvert / Abandoned Mine (p. 71, `campaign.js:479-491`), Purloiner (p. 25, `:497-505`), Scattered Treasures' 1d10 per relic (p. 61) is **Player** (type it into the treasury).

## 6. Treasures (pp. 66–70, 73)

- Minor treasure table I–X in book order (`data/minor-treasures.yaml`; `treasureTable`, `campaign.js:271-274`). One d10. **OK.**
- Greater treasures: roll 2d10 and choose (p. 69): `rollTreasure` returns two (`campaign.js:277-281`). **OK.**
- Carry limits: leader 3 minor and 2 *different* greater; minion 2 and 1; Beast minions none (`builder-rules.yaml:32-35`; warnings `too-many-treasures`, `duplicate-greater`, `rules.js:318-328`). **OK.**
- Potions and throwing pots count as minor treasures (p. 73): `builder-rules.yaml:194`. **OK.**
- Treasures no model carries wait in the stash (`g.stash`). The book has no word for it. **OK** (app convenience).
- One-use treasures ("discard to…"): removed with the ✕ in the Treasures panel (`t-del`, `builder-campaign.js:145-149`); no control in Play. **Player.**
- Removing a model deletes the treasures it carries (`builder-tab.js:510-513`). **Mismatch M1.**
- A sellsword can be given treasures and is held to the minion limit; the book is silent. **Owner decision.**

## 7. Ambitions (pp. 54, 67–68)

- Twelve minor ambitions on four paths, each with a goal number (`data/ambitions.yaml`): Curse Path – Test the Limits of Undeath (4), Commune with the Truth (2), Master Abyssal Artillery (3); Shattered Path – Settle Old Grudges (5), Rain Iron Sleet (2), A Favoured Familiar (1), Strike Down the Horrors (1); Path of Eyes – Scour the Lands (2), Read the Omens (3), Search for Ancient Lore (3); Gilt Path – Build a Sanctuary (2), Inspire Fear (1). **OK.**
- Four active before each battle; progress carries over; the active set may change before each battle (`too-many-ambitions`, `rules.js:464-465`; the add control does not refuse a fifth, `builder-campaign.js:94`). **OK** (warn, not block).
- At the goal: reward, +1 completed (`completeAmbition`, `campaign.js:171-224`). Rewards:

| Ambition | Reward | Code |
|---|---|---|
| Test the Limits of Undeath | +1 max HP for the whole gathering | every non-sellsword model now in the gathering (`:183-185`); later recruits get nothing (owner decision) |
| Commune with the Truth | +1 mana point of any type | leader ledger `mana +1`; the player splits it |
| Master Abyssal Artillery | +1 to channel one spell of your choice | recorded on the log entry (`:198-204`), shown on roster and cards |
| Settle Old Grudges / Rain Iron Sleet | Violence / Ranged +1 for a model of your choice | Complete is disabled until a model is chosen (`builder-campaign.js:373`) |
| A Favoured Familiar | Violence +1 and +1 max HP for that familiar | only a Familiar is offered (`ambitions.yaml:85`) |
| Strike Down the Horrors | one model may take a covenant or Wretched Undead trait | `bonusTraits +1` (`:211-214`), allowance in `rules.js:431` |
| Scour the Lands | roll on the (minor) treasure table | pending treasure (`builder-campaign.js:121`) – see M4 |
| Read the Omens | may reroll the dread omen once per scenario | `canRerollOmen`, `campaign.js:749` |
| Search for Ancient Lore | a spell of any type | leader ledger `spells +1` |
| Build a Sanctuary / Inspire Fear | +50 deployment limit | added to `g.deploymentLimit` (`:206-210`) |

- A completed ambition leaves the active list and can be added again from 0 (repeat allowed: owner decision carried from the builder checklist).
- Total ambitions: one greater treasure per 5 completed (`greaterOwed`, `campaign.js:265-266`). **OK**, but see M7.
- A Revenant never has more than 4 spells or 4 mana (p. 30): the reward is clamped without a word (`rules.js:339,345`). **Mismatch M12** (low).

## 8. Lairs (pp. 42, 71)

Ten upgrades, 50 obols each, each bought once (`data/lair-upgrades.yaml`; `buyUpgrade`, `campaign.js:79-87`; `duplicate-upgrade`, `rules.js:461-463`).

| Upgrade | Effect | Code |
|---|---|---|
| Arcane Library | +1 spell | `spells: 1`, counted in `rules.js:338` |
| Balefire Brazier | +1 mana point | `mana: 1`, `rules.js:344` |
| Forgotten Forge | weapons and armour cost −20 %, rounding down | `gear_discount: 20`, `campaign.js:510-517` – see M5 |
| Dank Culvert, Abandoned Mine | +d10 obols at the end of each scenario | `income`, rewards step |
| Dusty Crypts, Bell Tower | deployment limit +50 | `deployment: 50`, `rules.js:449-450` |
| Dark Tunnels | deploy one model within 2″ of the centre | text only |
| Alchemy Workshop | buy 1 pot or potion each after-battle sequence | `shop: alchemy`, `campaign.js:733-744` |
| Gloomy Hall | one model may take a covenant or Wretched Undead trait | `bonus_traits: 1` |

"Refund" on an owned upgrade gives the 50 back (a mis-click undo, `campaign.js:90-99`); it is not a rule.

## 9. The Bazaar (p. 72) and the Alchemy Workshop (p. 73)

- **Markets.** Buy any number of new minions, weapons, armour and equipment; sell a weapon or armour for half its value, rounding down; sell a minor treasure for 10 and a greater for 50.
  - Buying: `buyGear`, `recruit` (`campaign.js:535-594`). Adding gear or a minion in the Gathering view after the start goes through the same functions (`builder-tab.js:330,357`) and the screen says so (`campaignShop`, `builder-tab.js:756`). **OK.**
  - A recruit pays for the weapon it starts with (a beast's Claws and Fangs: Familiar 40 + 5). **OK.**
  - Selling: `sellValue` = half the list price, rounding down (`campaign.js:602`). The app also sells miscellaneous equipment and thrown weapons for half: a house rule, noted in the code (`:596-601`). Treasures: `sellTreasure` (`:696-705`). **OK.**
  - Nothing refuses a purchase the treasury cannot pay; the treasury goes negative and `treasury-negative` warns (`rules.js:460`). **OK** (warn, not block).
  - Sellswords are offered as buyers (`builder-bazaar.js:105,152`). **Mismatch M2.**
  - Changing a model's type in the Gathering view costs nothing (`builder-tab.js:300-322,361`). **Mismatch M9.**
- **Soul Binder.** 50 obols: remove a malady and reverse its effect (`soulBinder`, `campaign.js:708-717`). Pilfered and Perfect Reconstitution are not listed (nothing to reverse / not a harm). **OK.**
- **Tomb Robber.** English: roll on the treasure table, then you may pay 30 obols for the item, once only per gathering. Spanish v1.1: *pay* 30 obols to roll, once per Séquito. **Owner decision M10:** the app follows the English order, and only paying uses up the once-per-gathering. A declined roll leaves Tomb Robber available for a later after-battle (`tombRobber`, `campaign.js:794-`). `builder-rules.yaml:324-325` carries each book's own wording, so the two languages still describe different orders.
- **Alchemy Workshop.** With the upgrade: 1 pot or potion (10 obols each; 4 pots, 6 potions) each after-battle sequence (`buyAlchemy`, `campaign.js:735-744`). **OK**, but see M3.
- **Gear stash.** Not a rule: gear taken off a model can wait in `g.gearStash` (`campaign.js:627-693`); the panel says so (`gearStashHint`).

## 10. Next scenario (pp. 53–55, 61)

Environment d6 (I–VI), victory conditions d10 (I–X), dread omen d10 only if both players agree (`builder-rules.yaml:329`; `rollScenarioPart`, `campaign.js:751-755`; the omen is cleared when "both agree" is unticked, `builder-bazaar.js:64`). Players may simply choose. The picked scenario prefills the next after-battle sequence (`campaign.js:397-404`) and is cleared by Finish. **OK.**

## 11. Sellswords (pp. 65, 74–76)

| Rule | Code | Status |
|---|---|---|
| Roster cost: Desperate Rabble 10, the other three 30 | `hireSellsword`, `campaign.js:317-327` | OK |
| Deploy cost each time: 20 / 20 / 20 / 30 (Arcuballista) | `deployCosts`, `payDeployment` (`:337-355`); asked when a battle is logged, never charged unasked (`builder-tab.js:448-451`) | OK |
| Free to deploy when the opponent's deployment limit is 100+ higher | a tick box the player sets (`opponentHigher`) | OK (Player) |
| First such game: add the Desperate Rabble for free | offered once per gathering (`freeRabbleUsed`) | OK |
| One sellsword deployed per scenario | `too-many-sellswords` (`rules.js:456-457`) | OK |
| Sellswords do not count toward the deployment limit | `rules.js:454` | OK |
| Fixed armaments | the Bazaar lets them buy gear; no warning | Mismatch M2 |
| Rabble: deploy 3 models | one roster row; Play shows one row | Mismatch M13 (low) |
| The Peddler is not for hire | rows without `obols` are skipped (`builder-campaign.js:261`) | OK |

## 12. Play, print and sync (what the campaign needs from them)

- **Play** (`builder-play.js`): max HP and AP come from the rules engine, so maladies and improvements show. All models are listed, reserve ones and sellswords too, with no mark (`:102`). Mana dice start from the leader's stored split, so a reward's mana point counts only after the player assigns it (`:33,121`). Play is not synced (this device only) and is not reset by Finish.
- **Print** (`builder/appjson.js:250-322`, `warband.js:526-593`, `rosterlist.js`): the Sheet marks changed stats and lists each change with its source (maladies named). Not printed anywhere: treasury, lair name and upgrades, treasures carried, the stash, ambitions and their progress, the battle log, active / reserve, sellsword deploy cost. The roster's total counts every model, reserve and sellswords included, against the deployment limit (`appjson.js:262`), while the Campaign view counts fielded models only. **Mismatch M15.**
- **Sync** (`web/js/sync/`): one item per gathering, `{gathering, draft, deleted}`, so the whole campaign state and an after-battle sequence in progress travel together. Only one side changed: adopted. Both changed: the player chooses mine / server / both; nothing is merged field by field (two devices that each logged a battle cannot be combined).
- **Undo**: every campaign action goes through `campaignAct` or `edit` (`builder-tab.js:220-250,375-395`) and makes one undo step (a copy of the whole gathering; 50 kept; dropped on Save). Per-action reversals: Refund on a lair upgrade, Undo on a completed ambition, ✕ on a battle-log entry, ✕ on a manual stat change.

## 13. Rulebook over Companion App

No campaign value in the code comes from the app where the book differs. The known app-versus-book list (Dual Massive Weapons, Sluglike, Fulminate, Remnant keyword, Gigantic Horror keyword) has no campaign entry.

## 14. Mismatches with the code

Ranked by harm to a campaign in progress.

| # | What | Rule | Where |
|---|---|---|---|
| M1 | Removing a model in a campaign deletes its treasures and gear with it. They do not go to the stash, the confirm text does not say so, and a treasure an ambition gave is then lost to that ambition's Undo. | pp. 66–68: treasures belong to the gathering | `web/js/builder-tab.js:510-513`; text `builder/messages.js:76` |
| M2 | A sellsword can be bought weapons, armour and equipment at the Markets (engine run: Blightblade + Great Weapon, treasury −35, no warning, its cost reads 65). | pp. 74–76: armaments are fixed | `web/js/builder-bazaar.js:105,152`; `builder/campaign.js:535-543`; no check in `builder/rules.js` |
| M3 | The quick "Log battle" form does not reset the Alchemy Workshop purchase, the next scenario or the omen flags; only Finish does. A player who logs with the form can buy from the Workshop once, ever. | p. 73: one each after-battle sequence | `web/js/builder/campaign.js:360-374` against `:773-776` |
| M4 | A treasure owed by an ambition (Scour the Lands) waits in memory only. A reload, another device or the ✕ on the strip loses it: the ambition stays completed with no treasure and no reminder. | p. 68 | `web/js/builder-campaign.js:42-45,121,142` |
| M9 | Changing a model's type after the campaign has started is free (Corpse Husk 50 → Gigantic Horror 190) and makes no transaction. | p. 72: new minions are bought | `web/js/builder-tab.js:300-322,361,1139` |
| M15 | Printed roster and List compare *all* models (reserve and sellswords too) with the deployment limit; the Campaign view compares fielded models. The two can disagree on "over". | pp. 17, 74 | `web/js/builder/appjson.js:262` against `builder/rules.js:453-455` |
| M5 | Forgotten Forge also discounts thrown weapons (Wardart 5 → 4), which p. 41 lists as miscellaneous equipment. | p. 71: weapons and armour | `web/js/builder/campaign.js:515` |
| M6 | A typed malady die is clamped: blank or 0 becomes 1 (Frail), 11 becomes 10 (Perfect). Reward dice are validated instead. | p. 66 | `web/js/builder-afterbattle.js:69` |
| M7 | Undoing a completed ambition after its fifth earned a greater treasure leaves "owed" at −1; the treasure stays and nothing says so. | p. 68 | `web/js/builder/campaign.js:233-257,265-266` |
| M8 | A Frail Reformation that the minimum of 10 absorbed still counts against later HP gains (engine run: Revenant 17, eight Frail = 10, then six Perfect = 15, not 16). | p. 66 | `web/js/builder/rules.js:233-236` |
| M11 | "All models are restored to full HP" is a sentence in the wizard; Play's trackers keep the last game's HP after Finish. | p. 66 | `web/js/builder/campaign.js:765-778`; `web/js/builder-afterbattle.js:173` |
| M12 | A Revenant's fifth spell or mana point from a reward or upgrade is dropped without a message. | p. 30 (the cap is right; the silence is the gap) | `web/js/builder/rules.js:339,345` |
| M13 | Desperate Rabble is one row in the roster and in Play; the three models share one HP tracker. | p. 74 | `web/js/builder/campaign.js:317-327`; `web/js/builder-play.js:102` |
| M14 | Changing Win ↔ Loss after the rewards were applied keeps the old obols and treasure rolls, with no notice. | p. 66 | `web/js/builder-afterbattle.js:68`; `builder/campaign.js:468` |
| M16 | Removing a battle-log entry takes back its reward obols but drops its list of purchases and sales; their obols stay spent and can no longer be traced. | – (traceability) | `web/js/builder/campaign.js:377-381` |
| M17 | Typing in the Treasury field makes no transaction; clearing it sets 0. | – (traceability) | `web/js/builder-campaign.js:89` |
| M10 | Tomb Robber: the English and Spanish books order pay and roll differently. Owner decision: the app follows English, and only paying uses up the once-per-gathering; a declined roll stays available. | p. 72 | `web/js/builder/campaign.js:794-`; `data/builder-rules.yaml:324-325`; `tests/afterbattle.test.js` |

Spanish wording gaps found while reading the book (not rule mismatches): `data/lair-upgrades.yaml:57` "Alcantarilla Humeda" should be "Alcantarilla Húmeda" (p. 71); `data/sellswords.yaml:29` the Desperate Rabble's Spanish keywords omit "Mercenario" (p. 74). "Tesorería" and "Sin asignar" are the app's own words; the book has none for treasury or stash.

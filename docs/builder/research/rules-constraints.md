# What the Necropolis gathering builder must enforce and show

Source: `WIP Necropolis Rules 0.9.pdf` (English, read with `pdftotext -layout`), pp. 17–41 (creation), 45 (spellcasting), 65–76 (campaign, bazaar, sellswords). Page numbers are the printed ones; they match the PDF page index. The Spanish book (`Necropolis español v1_1.pdf`) uses the same page numbers but has no text layer, so it was read as page images.

The rulebook wins over the Companion App. The builder warns and never blocks (`rules.js` header), so every rule below is a warning, not a lock.

Checked against `data/builder-rules.yaml` and `web/js/builder/rules.js` on 2026-12-06 by running `evaluate()` in node on test gatherings. Mismatches are in the last section.

## 1. Gathering level

| Rule | Value | Page | In the builder |
|---|---|---|---|
| Starting obols | 300 | 17 | `gathering.starting_obols`; warning `over-budget` |
| Miserly (basic leader trait X) | +50 obols; "does not increase your initial deployment limit" | 31 | budget 350, limit stays 350 |
| Deployment limit | 350 at the start; the most value of models fielded in one battle. The roster may be worth more or less | 17 | `deployment_limit`; `over-deployment` counts active models only |
| Deployment limit cap | 500 | 65 | `max_deployment_limit`; `deployment-cap` |
| Covenant | choose one of 5, or be Wretched Undead | 17 | `no-covenant` |
| Leader | one leader is bought (step 3 says "a Leader") | 17 | `no-leader`, `multiple-leaders` |
| Lair | every leader starts with a lair; choose or roll D5 (tens) + D10 (ones), 11–60 | 42 | `lair_names`, 50 names |
| Unique models | 1 Familiar, 1 Large Beast, 1 Gigantic Horror | 33, 34, 35 | `unique: true`; `unique-model` |
| Sellswords | bought for the roster cost; one deployed per scenario; a deploy fee each time; free to deploy when the opponent's limit is 100+ higher; do not count toward the deployment limit | 74 | `too-many-sellswords`; left out of `fielded` |
| Free Desperate Rabble | first game against an opponent with 100+ more deployment limit | 65 | `campaign.freeRabbleUsed` |

## 2. Covenants (pp. 17, 19–24)

Each covenant gives the leader one extra trait "in addition to any others", and lets **1 model** take the covenant's trait **or** one Wretched Undead trait.

| Covenant | Restriction | Leader trait (needs) | Model trait (needs) | Page |
|---|---|---|---|---|
| Embalmed Hands | only models with Blood | Chosen of the Hands (Leader, Blood) | March of the Hands (Blood) | 19 |
| Cairn-born | only models with Bone | Osseous Sacrifice (Leader, Bone) | Adamant Structure (Bone) | 20 |
| The Crescent of Mourn | only models with Plasm | Moonlight Flit (Leader, Plasm) | Mournful Curse (Plasm) | 21 |
| Recusant Maleficar | leader must be a Lich; initial spells only from the Necromancy list (other schools later, in a campaign) | Erudite (Leader) | Apprentice (Husk; not a leader; one per gathering) | 22 |
| Crawling-Dark | only models with Leader, Beast or Remnant | Crawling Lord (Leader) | Eternal Loyalty (Remnant/Beast) | 23 |
| Wretched Undead | none | none | 2 traits from the Wretched Undead list, on one model or two | 24 |

What follows from the keyword locks:
- Embalmed Hands bars Skeletal Husk, Ghast Husk. Cairn-born bars Corpse Husk, Ghast Husk. Crescent of Mourn bars Corpse and Skeletal Husk, Flying Beast and Large Beast (Blood/Bone only), and every sellsword but Desperate Rabble.
- Crawling-Dark allows the leader, Familiar, Necromantic Remnant, Small/Flying/Large Beast. It bars every Husk variant, Aberrant Husk and Gigantic Horror (Colossal only). The owner has not confirmed this literal reading (UI ledger, open).

## 3. Traits (p. 17, pp. 24–26, p. 31)

- A leader has at most **3 traits, including the basic leader trait**. A minion has at most 1.
- A leader chooses exactly 1 Basic Leader Trait (pp. 29–31).
- No trait twice on one model. Traits cannot be removed or sold once taken.
- Trait keyword needs (Blood/Bone/Plasm, sometimes Husk/Beast/Leader) must be met.
- Wretched Undead traits cannot push a model past its own trait limit (p. 24).
- Basic leader traits that change the build: Unyielding Will +2 max HP; Combatant Violence −1 (7+ → 6+); Perceptive Ranged −1; Celerity Move +1; Sorcerous Talent +1 mana point; Studious +1 spell; Miserly +50 obols.

## 4. Leaders (pp. 29–30)

The leader picks Blood, Bone or Plasm: **Bone** improves Violence by 1; **Blood** +2 max HP; **Plasm** gains Fly, −2 HP and cannot wear heavy armour.

| Leader | Obols | AP / M / Viol / Rngd / HP | Mana points | Spells | Gear rules |
|---|---|---|---|---|---|
| Lich | 0 | 2 / 3 / 7+ / 7+ / 15 | 4 | Summon + 3 | no heavy armour, no shield |
| Revenant | 0 | 2 / 3 / 6+ / 7+ / 17 | 3 | Summon + 1 | never more than 4 spells (with Summon) or 4 mana points |
| Ascended Undead | 225 | 3 / 3 / 5+ / 6+ / 25 | 5 | Summon + 3 | Colossal: weapons only from the Colossal lists |

Mana points are split freely between Blood, Bone and Plasm. Mana dice only cast spells of their own lore; any die casts Necromancy (p. 45). The builder should show a spell the leader has no mana for, but the book does not forbid knowing it.

## 5. Minions (pp. 32–35)

| Minion | Obols | AP / M / Viol / Rngd / HP | Keywords | Rules that limit the build |
|---|---|---|---|---|
| Husk | 50 | 2 / 3 / 7+ / 7+ / 10 | Husk + Blood/Bone/Plasm | Bone: Violence −1. Blood: +2 HP. Plasm: Fly, −2 HP, no heavy armour |
| Aberrant Husk | 90 | 2 / 3 / 6+ / 7+ / 12 | Husk + Blood/Bone/Plasm | same keyword skills as Husk; Brutal |
| Familiar | 40 | 2 / 4 / 9+ / – / 6 | Fly, Beast, Familiar + any | only Claws and Fangs; no armour, no shield; unique |
| Necromantic Remnant | 35 | 2 / 3 / 9+ / 9+ / 6 | Beast, Husk, Remnant + any | no two-handed weapon except Claws and Fangs; Plasm: Fly, −1 HP |
| Small Beast | 60 | 2 / 4 / 7+ / – / 10 | Beast + any | only Claws and Fangs; no shield, no heavy armour; Plasm: Fly, −2 HP |
| Large Beast | 80 | 2 / 3 / 7+ / – / 15 | Beast + Blood/Bone | only Claws and Fangs or Large Claws; no shield; unique |
| Flying Beast | 70 | 2 / 4 / 7+ / – / 10 | Beast, Fly + Blood/Bone | only Claws and Fangs; no armour, no shield |
| Gigantic Horror | 190 | 3 / 3 / 7+ / 7+ / 25 | Colossal + any | Colossal weapons only; unique; Plasm: Fly, −2 HP, no heavy armour |

The data splits Husk into Corpse (Blood, HP 12), Skeletal (Bone, Viol 6+) and Ghast (Plasm, Fly, HP 8) with the keyword skill already applied.

## 6. Armaments (pp. 36–41)

- **Weapons:** a leader may have 2 and swaps freely at the start of an activation; a minion 1. A model with no weapon has an Improvised Weapon (free).
- **Handedness** "does not change the amount of weapons a model can have but interacts with their ability to carry shields" (p. 36). A shield can only be *used* while the model is not using a two-handed weapon (p. 40).
- **Colossal weapons** only where the model's entry says so (pp. 38–39).
- **Armour:** 1 type of armour and 1 shield. Armour never goes above 4 (p. 40).
- **Miscellaneous equipment:** 1 piece per model; Wardart and Throwing Axe or Mallet are printed under this heading (p. 41).

| Item | Obols | Hands | Item | Obols | Hands |
|---|---|---|---|---|---|
| Improvised Weapon | – | 1 | Sling | 10 | 2 |
| Blade / Axe / Bludgeon / Light Polearm | 10 | 1 | Bow | 30 | 2 |
| Heavy Polearm | 20 | 2 | Crossbow | 40 | 2 |
| Great Weapon | 35 | 2 | Colossal Improvised Weapon | – | 1 |
| Dual Hand Weapons | 35 | 2 | Massive Hand Weapon | 10 | 1 |
| Claws and Fangs | 5 | 2 | Colossal Weapon / Dual Massive Weapons / Massive Claws | 40 | 2 |
| Large Claws | 35 | 2 | Massive Ranged Weapon | 40 | 2 |
| Light Armour (1) | 20 | – | Wardart / Throwing Axe or Mallet / Rope and Hook | 5 | – |
| Heavy Armour (2) | 50 | – | Banner / Musical Instrument | 20 | – |
| Shield (1) | 10 | – | Great Shield (1, +1 vs ranged) | 20 | – |

Dual Massive Weapons is 2/4 damage at 40 obols in the book (the app says 1/4 at 30).

## 7. Campaign rules that change a saved gathering (pp. 65–76)

- **Improvement limits per model** (p. 65): AP +1; Move, Violence, Ranged +2 each; HP +5.
- **Reconstitution maladies** (p. 66), D10 when the leader was Shattered: 1 Frail (−1 max HP, never below 10); 2 Cursed Form (opponent picks Move, Violence or Ranged, −1); 3–5 Incomplete Form (you pick); 6–9 Pilfered (lose a minor treasure the leader carries); 10 Perfect (+1 max HP).
- **Victory rewards** (p. 66): winner 30 + 2d10 obols and 2 minor-treasure rolls; loser 20 + 2d10 and 1 roll.
- **Treasures:** leader carries 3 minor and 2 *different* greater; minion 2 and 1; Beast minions none (pp. 66, 68). Potions and throwing pots count as minor treasures, 10 obols each, one bought per after-battle sequence with an Alchemy Workshop (pp. 71, 73).
- **Ambitions** (pp. 67–68): at most 4 minor ambitions active; every 5 completed give a greater treasure.
- **Bazaar** (p. 72): buy any minions, weapons, armour, equipment; sell a weapon or armour for half, rounded down; minor treasure 10, greater 50; Soul Binder 50 removes a malady; Tomb Robber 30, once per gathering.
- **Lair upgrades** (p. 71): 50 obols, each once. Arcane Library +1 spell; Balefire Brazier +1 mana point; Forgotten Forge −20% on weapons and armour, rounded down; Dusty Crypts and Bell Tower +50 deployment limit each; Gloomy Hall +1 covenant or Wretched Undead trait.
- **Sellswords** (pp. 74–76): Desperate Rabble 10 / 20 to deploy (any keyword); Blightblade 30 / 20, Threefold Hunter 30 / 20, Neoteric Arcuballista 30 / 30 (Blood/Bone). Armaments are fixed.

## 8. Derived values to show on each model

- Effective stats after keyword, traits, lair and campaign changes, with the sources (e.g. Revenant + Bone + Combatant = Violence 4+).
- Keywords gained (Fly from Plasm).
- Model cost = type + weapons + armour + equipment. Traits, spells and treasures cost nothing.
- Leader: spells allowed and mana points allowed, against what is chosen.

## 9. Mismatches found

Most important first. "Engine" is `web/js/builder/rules.js`.

1. **Hands are summed over every weapon, so a leader's legal second weapon warns.** p. 36: handedness "does not change the amount of weapons a model can have"; p. 40: a shield is unusable only *while using* a two-handed weapon. Engine: Revenant with Great Weapon + Blade gives `too-many-hands` (3); Great Weapon + Bow gives 4; Great Weapon + Blade + Shield gives 4. All three are legal by the book. Minions (one weapon) are right: two-handed weapon + shield warns.
2. **A leader can hold 4 or more traits with no warning.** p. 17: "a maximum of 3 traits, including their basic leader trait". Engine leaves the covenant's own leader trait out of the count (comment cites "in addition to any others", p. 19), so basic + covenant leader trait + 2 more passes. It cannot happen at creation (a covenant grants one free slot), only after Strike down the Horrors or Gloomy Hall. Needs the owner's reading.
3. **The rulebook's own example gathering does not add up (p. 18, both languages).** "The Tainted Faithful" says 295 obols: Lich + 2h polearm "15" (Heavy Polearm is 20) and Corpse Husk + Dual Hand Weapons + Light Armour "100" (50 + 35 + 20 = 105). The engine gives 20 + 105 + 80 + 50 + 50 = **305** and warns `over-budget`. The engine is right by the price lists; the example is a book erratum to report upstream.
4. **Changing covenant rewrites keywords without a notice.** `applyForcedAffinities` (builder-tab.js:288) moves every model that may take the covenant's keyword. Cairn-born → Crescent of Mourn turns a Bone Revenant into Plasm (Violence 4+ → 5+, HP 17 → 15, gains Fly) and leaves its mana in Bone. The book only restricts; it never converts. The change is legal, but the player should be told what changed.
5. **Sellswords fall under the covenant keyword lock.** p. 19: the gathering "may only contain models with the Blood keyword"; p. 74 does not say whether a hired sellsword is "in" the gathering. Engine applies the lock with no exemption, so under Crescent of Mourn or Crawling-Dark only Desperate Rabble passes. Open owner decision (UI ledger).
6. **Recusant Maleficar and Studious.** p. 22 limits *initial* spells to Necromancy; p. 31 Studious gives a spell "of any type". Engine warns `covenant-spell-school` on any non-Necromancy spell before the campaign starts, the Studious pick included. Defensible; note it in the warning text or ask the owner.
7. **A model that may only take Claws and Fangs gets no warning with no weapon.** p. 36 arms it with an Improvised Weapon, which pp. 33–35 do not allow it. The book is unclear whether Claws and Fangs (5 obols) must be bought. Engine is silent; the Familiar costs 40 bare, 45 with claws.
8. **`after_battle` in builder-rules.yaml lists 5 steps; p. 65 lists 7** (6 The Bazaar, 7 Roll new scenario). The app moved both to Campaign folds on purpose (commit 1e70522); the YAML comment should say so.
9. **Armour cap of 4 (p. 40) is not in the data.** It cannot be reached by buying gear (Heavy 2 + shield 1), only in play (Gnarled, Plasmic Shield), so no build check is needed; the Play view does not track it.
10. **`data/sellswords.yaml` holds a Peddler row the builder rules do not list.** Right: the Peddler is a scenario model (p. 60), not a hire, and the hire list drops it because it has no `obols` (builder-campaign.js:261). Not a fault; keep a check for it.

Checked and matching: 300 / 350 / 500; Miserly; every leader and minion cost, stat line, keyword set and gear rule in sections 4–5; Plasm −1 HP for the Remnant against −2 elsewhere; Large and Flying Beast without Plasm; uniques; Apprentice (Husk, not leader, one per gathering); covenant slot of 1 (2 for Wretched Undead) plus campaign bonus; one armour, one shield, one misc item with thrown weapons counted; leader 2 weapons and minion 1, Improvised and thrown not counted; Revenant caps of 4; carry limits; improvement caps; Frail floor of 10; victory rewards; bazaar prices; sellsword costs; lair names. The five Companion App discrepancies in `CLAUDE.md` are all kept rulebook-side in the data.

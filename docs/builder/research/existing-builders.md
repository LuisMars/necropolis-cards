# Existing Necropolis builders and comparable skirmish builders (2026-12-06)

How this was read: the Companion App's landing page was fetched once (it is server-rendered). Its `/gathering-creation` page was **not** opened: no browser run was allowed in this pass, so what the builder screen does is taken from this repo's import code (`web/js/builder/appjson.js`, `tests/fixtures/companion-export.json`, the share-link IDs in `data/builder-rules.yaml`) and from the app's own changelog. Treat those lines as second-hand. Comparable builders are summarised from the Sword Weirdos research (`sword-weirdos/builder/research/`), not re-fetched.

## 1. Necropolis Companion App (https://necropolis28.vercel.app/)

The official-adjacent tool and the only hosted Necropolis builder. Its landing page links two more fan tools, `necropolis.colorful-grey.de` and `flames-of-orion.vercel.app`; neither was opened.

What it has:
- A "Create Gathering" page and a Reference Guide: covenants, leaders, basic leader traits, Wretched Undead traits, spells, minions, melee, colossal and ranged weapons, armours, miscellaneous equipment.
- Export as text or JSON (since 0.6, 2023) and a share link made of short position IDs (`c1;pl0,a1,tc2,…`).
- A stated aim: build a gathering "with basic knowledge of the game".

What it does well:
- One covenant-first flow that mirrors p. 17.
- Reference pages beside the builder, so rules can be read without the PDF.
- A share link short enough to paste in chat.

What it does badly, or not at all:
- **It follows a newer ruleset than the PDF we hold.** The changelog says rules 0.96 (May 2025); this repo and its cards follow the 0.9 PDF. Five known differences are listed in `CLAUDE.md` (Dual Massive Weapons 1/4 at 30, Sluglike movement, Fulminate, two keyword sets). A player moving between the two tools will see different numbers with no explanation. Our import should say which book each value comes from.
- **Share-link IDs are list positions.** `data/builder-rules.yaml` notes a new release may renumber them, so old links can silently mean another item. Our codec stores row keys.
- **No campaign.** No treasury, maladies, ambitions, lair upgrades, sellswords or treasures (none of these exist in its ID tables, `tests/helpers.js` `APP_IDS`). The book's campaign is half the game.
- **No names, no mana split.** Its export has no model names and no Blood/Bone/Plasm split (`gathering.js` header lists what our format adds).
- **English only**, as far as the landing page shows. A Spanish rulebook exists.
- **No printed cards** that the landing page or changelog mention: export is text or JSON.
- Bugs it has shipped and fixed, which are the ones to guard against: heavy-armour selection (0.8), Wretched Undead trait counts and Apprentice (0.6), colossal ranged weapons listed with melee ones (0.92), Plasm offered to Large and Flying Beasts (0.9).

Not known without opening the builder page: whether it warns or blocks, whether costs show on options, how it behaves on a phone, whether it works offline.

## 2. Comparable skirmish builders

| Builder | Does well | Does badly |
|---|---|---|
| CapRat Sword Weirdos builder (Vue) | fully data-driven rules file; JSON in and out | flat error list; costs hidden in modal pickers; illegal options hidden; no autosave, share link or undo; class change leaves stale gear |
| OPR Army Forge | share by link; ready-to-play lists for new players | unverified points and print behaviour (not readable last time) |
| New Recruit | validity checks; PDF with list and rules on one sheet; optional account sync | "finnicky" UI; print view hard to find; weak text export; data lost between phone and web |
| BattleScribe + PrettyScribe | validity checks players trust | print output poor enough that a second tool exists to fix it; slow on big lists |
| Trench Companion | filters equipment by what each model may take; local or server save | alpha |
| Frostgrave warband apps | offline PWA; campaign tracking between games | unexplained notation ("10/12"); developers tell users to export often because storage is lost |

## 3. What this means for our builder

1. Keep the things no Necropolis tool has: campaign state, printed cards, Spanish, model names, mana split, undo.
2. Import from the Companion App must stay, and must report every value the 0.9 book changes.
3. Say the rules version on screen and on the printed roster ("Rules 0.9"), because the other tool is on 0.96.
4. Never hide an option the covenant forbids; show it disabled with the reason (the app's past bugs were all "wrong list offered").
5. Label every number. Violence and Ranged are target numbers where lower is better; "+1 Violence" must not read as worse.
6. A table view matters more here than in list-only builders: the book expects 1–8 models and HP, AP and mana tracked in play.

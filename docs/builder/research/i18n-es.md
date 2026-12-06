# Spanish glossary for the builder, checked against the Spanish rulebook

Source: `Necropolis español v1_1.pdf` (78 pages, A4, made in Canva). **It has no text layer** (`pdftotext` returns nothing, `pdffonts` lists no fonts) and no OCR tool is installed, so pages were rendered with `pdftoppm -r 80` and read by eye. Pages read: 7, 10, 17–24, 29–33, 35, 36, 40, 41, 47, 50, 65, 72, 74–76. Page numbers match the English book. Not read: 8–9 (actions), 25–26 (rest of the Wretched Undead traits), 34, 37–39 (weapon names), 42–46, 48–49, 51–64, 66–71, 73, 77–78. Terms from unread pages are marked "not checked".

Compared with `web/js/i18n.js` (`LABELS`, `ROSTER`), `web/js/builder/messages.js` and the `_es` fields in `data/*.yaml`, at main on 2026-12-06.

Rule (same as Sword Weirdos): where the Spanish book has a term, use it word for word. Where the book disagrees with itself, the owner picks one and the app uses it everywhere.

## 1. Glossary

### Stats and the stat block

| English | Spanish book | Page | App today |
|---|---|---|---|
| AP (Action Points) | **PA** (Puntos de Acción) | 7, 29 | PA ✓ (but `cmpAp` is "AP") |
| M / Move | **M** in the stat block; **Movimiento** in text | 29, 31, 65 | "Mov" (guessed) |
| Violence | **Violencia**, never shortened | 29, 65 | "Violencia" ✓; "Viol" in the List view (guessed) |
| Ranged | **A Distancia**, never shortened | 29, 65 | "A Dist." and "Dist" (both guessed) |
| HP | **HP** (text also says "puntos de vida") | 29, 47 | HP ✓ |
| max HP | HP máximo | 29, 31 | "HP máximos" in maladies: fine |
| Obol cost | Coste en Óbolos | 29, 36 | COSTE ✓ |
| Base size | Tamaño de Base | 29 | not used |
| Keyword | Palabra clave | 17, 29 | ✓; card label "AFIN" is guessed |
| Special Rules | Reglas Especiales | 29 | ✓ |
| Mana Points | Puntos de Maná | 29 | Maná ✓ |
| mana dice / mana pool | dados de maná / **reserva de maná** (p. 33 once says "pozo de maná") | 7, 19, 33 | ✓ |

### Gathering and covenants

| English | Spanish book | Page | App today |
|---|---|---|---|
| Gathering | **Séquito** (capital S) | 17 | ✓ |
| model / miniature | **miniatura** | 17 | ✓ |
| Leader / Minion | Líder / **Secuaz, Secuaces** (chapter title, pp. 17, 18, 32, 36); "esbirros" appears once (p. 72) | 32 | **"Esbirro(s)" everywhere** ✗ |
| Sellsword | Mercenario | 74 | ✓ |
| Covenant | Pacto | 17 | ✓ |
| Lair | Guarida | 17 | ✓ |
| trait / Basic Leader Trait | rasgo / Rasgo de Líder Básico (list title: Rasgos Básicos de Líder) | 17, 29, 31 | ✓ |
| deployment limit | límite de despliegue | 17 | ✓ |
| roster / gathering sheet | lista / hoja de Séquito | 65, 72 | ✓ |
| obols | óbolos | 17 | ✓ |
| Embalmed Hands | Manos Embalsamadas | 19 | ✓ |
| Cairn-born | Nacidos del Túmulo | 20 | ✓ |
| The Crescent of Mourn | El lamento de la luna creciente | 21 | ✓ (data capitalises it) |
| Recusant Maleficar | Recusantes Malignos | 22 | ✓ |
| Crawling-Dark | Oscuridad Reptante | 23 | ✓ |
| Wretched Undead | **No muertos miserables** (chapter, p. 24, and every covenant page); p. 17 also says "No Muerto Desdichado" | 24 | ✓ |
| covenant traits | Elegido de las Manos, Marcha de las Manos, Sacrificio Óseo, Estructura Recia, Revoloteo bajo la luz de la luna, Maldición Lúgubre, Erudito, Aprendiz, Señor de la Oscuridad Reptante, Lealtad Eterna | 19–23 | ✓ all ten |
| basic leader traits I–X | Voluntad Inquebrantable, Combatiente, Perspicaz, Celeridad, Firme, Talento hechicero, Estudioso, Alma regenerativa, Sifón de espíritus, Miserable | 31 | ✓ all ten |

### Keywords and model types

| English | Spanish book | Page | App today |
|---|---|---|---|
| Blood / Bone / Plasm | Sangre / Hueso / Plasma | 29 | ✓ |
| Husk | Cáscara (often printed "Cascara") | 17, 32 | ✓ |
| Beast / Remnant / Familiar / Colossal | Bestia / Remanente / Familiar / Colosal | 33, 35 | ✓ |
| Fly | **decided: Volar**. The rule is "Volar" and "palabra clave Volar" (pp. 10, 50); the profiles used "palabra clave Vuelo" (pp. 29, 32, 33, 35), now changed to "Volar" | 10, 29 | **done**: cards (`data/*.yaml`, `tests/specials.test.js`) and builder chips (`messages.js:733`) all say "Volar" |
| Lich / Revenant / Ascended Undead | Liche / Renacido / No muerto Ascendido | 29, 30 | ✓ |
| Husk, Aberrant Husk | Cáscara, Cáscara Aberrante | 32 | ✓ (Corpse/Skeletal/Ghast names are ours: the book has one Husk) |
| Familiar / Necromantic Remnant | Familiar / Remanente Nigromántico | 33 | ✓ |
| Gigantic Horror / Flying Beast | Horror Colosal (text: "Horror Gigantesco") / Bestia Voladora | 35 | ✓ |
| Caster / Fighter / Ancient Skill / Threatening Aura / Unique / Soul Link / Brutal | Hechicero / Guerrero / Habilidad Ancestral / Aura Amenazante / Único / Vínculo de Almas / Brutal | 29–33 | ✓ where present |
| Shattered | **Hecho añicos** (rule title); "Hecha añicos" for a miniatura | 10, 21, 23 | "Hecho añicos" in Campaign ✓; **"Destrozado" in Play** ✗ |
| Desperate Rabble / Blightblade, Beast Hunter / Threefold Hunter of the Waste / Neoteric Arcuballista | Chusma Desesperada / Hojanegra, el Cazador de Bestias / Tríada Cazadora del Yermo / Arcubalista Espectral | 74–76 | ✓ |

### Armaments

| English | Spanish book | Page | App today |
|---|---|---|---|
| Armaments (chapter) / Equipment (roster line) | Equipamiento / Equipo; sellsword line "Armamento" | 18, 36, 74 | Equipo, ARMAMENTO ✓ |
| Handed: 1 / 2 | **Manejo: 1 mano / 2 manos** | 36, 76 | "Manos" in compare, " mano(s)" suffix |
| Range / Attacks / Damage Glance/Hit / Special | Alcance / Ataques / Daño Roce/Acierto / Especial | 36 | ✓; List view "Alc / Atq / Dñ" are our abbreviations |
| Melee weapons | Armas Cuerpo a cuerpo | 36 | ✓ |
| Improvised Weapon / Blade | Arma Improvisada / Espada | 36 | ✓ |
| Armour / Light / Heavy / Shield / Great Shield | Armadura / Armadura Ligera / Armadura Pesada / Escudo / Escudo grande | 40 | ✓ |
| Miscellaneous Equipment | Equipo Miscelaneo (no accent in the book) | 41 | ✓ |
| Wardart / Throwing Axe or Mallet / Rope and Hook / Banner / Musical Instrument | Dardo de Guerra / Hacha Arrojadiza / Cuerda y Gancho / Estandarte / Instrumento Musical | 41 | ✓ |
| AP cost / Channel | Coste de PA / Canalización | 41, 47 | cards "COSTE PA"; compare "Canalizar" ✗ |
| Summon / Blink | **Invocación** / **Translocar** on the spell pages; pp. 18, 29, 30 call them "Invocar" and "Teletransporte" | 47, 50 | spell cards ✓; Peddler rule text says "Invocar" |

### Campaign

| English | Spanish book | Page | App today |
|---|---|---|---|
| Campaign | Campaña | 65 | ✓ |
| improvement limits | Límites de mejora: PA +1; Movimiento/Violencia/A Distancia +2; HP +5 | 65 | hint says "Mov/Violencia/A Dist." |
| after-battle sequence | Dolencias de la Reconstitución, Recompensas por la victoria, Ambiciones Menores, Ambiciones, Total de Ambiciones, El Bazar, Tirar para un nuevo escenario | 65 | ✓ |
| Markets / Soul Binder / Tomb Robber | Mercados / Remienda Almas / Saqueador de Tumbas | 72 | ✓ |
| minor / greater treasure | tesoro menor / tesoro mayor | 72 | ✓ |
| Treasury | not a book term | – | **"Tesoro"**, which reads as "treasure" ✗ |

## 2. Problems found

Wrong against the book, or guessed where the book has a term. Most important first.

1. **Stat abbreviations in the roster List view are invented**: `moveAbbr` "Mov", `violAbbr` "Viol", `rngdAbbr` "Dist" (`i18n.js` ROSTER). The book's stat block prints **PA · M · Violencia · A Distancia · HP** and never shortens the two words. Use those five headers; if the column is too narrow, shrink the type, do not abbreviate. The same applies to "Mov" and "A Dist." in `LABELS` (cards), `messages.js` `field-m`, `field-rngd`, `move`, `ranged` and the `improvementsHint` line: the book says "M" in the block and "Movimiento" / "A Distancia" in text.
2. **"Esbirro" for Minion.** The book's word is **Secuaz / Secuaces** (chapter title p. 32, and pp. 17, 18, 36); "esbirros" appears once, on p. 72. Affects `LABELS.Minion`, `minions`, `cat-minions`, `campaignShop`, `minionToRecruit`, the `messages.js` header comment, and `effect_es` of the Markets in `builder-rules.yaml` (that one quotes p. 72 and may stay).
3. **Shattered has two translations.** Play says "Destrozado" (`playShattered`); Campaign says "Hecho añicos" (`leaderShattered`, `notShattered`), which is the book's term (p. 10). Use "Hecho añicos" / "Hecha añicos".
4. **Fly is "Vuelo" on cards and "Volar" in the builder.** The book uses both. Pick one (the owner decides; "Volar" is the name of the rule on p. 10) and use it in `data/minions.yaml`, `special-rules.yaml`, `spells.yaml`, `minor-treasures.yaml`, `missions.yaml` and `messages.js:733`.
5. **Gender on Play labels.** They describe a *miniatura* (feminine): "Activado", "Destrozado", "{n} de {total} activados" should be "Activada", "Hecha añicos", "activadas". "El líder fue Hecho añicos" is correct as it stands.
6. **`cmpAp` is "AP" in Spanish**; every other place says PA.
7. **`cmpChannel` "Canalizar"** and roster `channelAbbr` "Can" / `channelling` "a canalizar": the book's label is **Canalización** (p. 47).
8. **`treasury` "Tesoro"** sits beside "tesoros" (treasures) on the same Campaign screen. Not a book term; "Óbolos" or "Tesorería" would not collide. Owner's choice.
9. **`rosterList` "Resumen"** is also the label of `summary`, and the tab that holds it is `viewRosterTab` "Lista". So in Spanish the *Lista* tab offers Hoja, Cartas and Resumen, while in English Roster offers Sheet, Cards and List. Works, but check it reads right to a Spanish player.
10. **Summon is "Invocación" on the spell card and "Invocar" in the Peddler's rule text** (`data/sellswords.yaml`). The book does the same (pp. 29–30 against p. 47). Use the spell-page name in rule text.
11. **Card label `AFF` → "AFIN"** and roster `stats` → "ATRIBUTOS" / `stat` → "Atributo" are our own words. The book says "Palabra clave" and gives the stat line no name (it calls handedness "el atributo Manejo", p. 36). Low priority; keep if the owner likes them.
12. **Hands.** The book's label is "Manejo: 1 mano". The compare column "Manos" and the " mano(s)" suffix are understandable but not the book's wording; "(s)" in running text looks unfinished.
13. **"COSTE PA"** on cards; the book prints "Coste de PA" (p. 41).

Book inconsistencies the app has inherited or resolved (no action unless the owner wants one): "No Muerto Desdichado" (p. 17) against "No muertos miserables"; "Talento Sobrenatural" (p. 18) against "Talento hechicero" (p. 31); "Teletransporte" (p. 18) against "Translocar" (p. 50); "Horror Gigantesco" in the text of "Horror Colosal"; "pozo de maná" (p. 33); "Rango" printed once for "Alcance" (p. 36); "Mejora Violencia by 1" left in English (p. 32). The app uses the form from the item's own page in each case.

Not checked against the book (pages not read): the 13 Wretched Undead trait names beyond the first three, weapon names on pp. 37–39, lair-upgrade names (p. 71; "Brasero de Fuego Fatuo" uses a different word for balefire than "Fuego Fúnebre" on p. 24), treasures, potions, ambitions, maladies, and "Mercader" for the Peddler (p. 60). `builder-rules.yaml` says its lair, malady and bazaar text was taken from pp. 42, 66 and 72; p. 72 was read here and matches.

## 3. Checks to add to tests

- Key parity: every `messages.js`, `ROSTER` and `LABELS` entry has a Spanish string (check what `tests/messages.test.js` already covers; it was not read here).
- A glossary test: for each row above marked ✓, the Spanish string contains the book's term; none contains "Esbirro", "Destrozad", "Viol", "Dist" once fixed.
- One Fly spelling across `data/*.yaml` and `messages.js`.
- Overflow: Spanish List view at 390 px with full "Violencia" and "A Distancia" headers; nothing cut.

## 4. Fixed (2026-12-06)

Problems 1 (List/cards/messages: M, Violencia, A Distancia, Movimiento in text; no "Mov", "Viol", "Dist", "A Dist."), 2 (Secuaz/Secuaces; Markets `effect_es` left as p. 72), 3 (Play: "Hecha añicos"), 5 (Play: "Activada", "activadas"), 6 (`cmpAp` "PA"), 7 (Canalización everywhere in `web/js`), 8 (`treasury` is now "Tesorería").
Item 4 (Fly) decided: Volar, applied to `data/*.yaml` and tests. Open: 9-13 unchanged.

## 5. Glossary pass K11 (2026-12-06)

Owner decisions applied in UI, cards and roster:

| Concept | English | Spanish | Note |
|---|---|---|---|
| Blood / Bone / Plasm choice | Keyword | Palabra clave | the card label "AFF" / "AFIN" is gone; the value prints alone |
| Rule break | problem(s) | problema(s) | never "warning" / "aviso" |
| Putting a model on the table | deploy / deployed | desplegar / desplegados | never "field" / "fielded" |
| Things no model carries (gear and treasure) | stash | almacén | replaces "Unassigned" / "Sin asignar" |
| Completed ambition | completed | completada(s), Completar | replaces "cumplida" in the app |
| Roster screen tab | Roster | Hoja de Séquito | the List print format is "Lista"; "Resumen" is only the Summary |
| Unpin | Unpin | Desfijar | "Quitar" is Remove only; "Vaciar" is Clear |
| Sellsword cost kinds | hire / deploy | contratación / despliegue | was "roster" |
| 300 to build vs deployment limit | Obols to spend / Deployment limit | Óbolos para gastar / Límite de despliegue | the roster names the figure it prints |

"Markets" stays: it is the rulebook's name for the first Bazaar stall (p. 72), under "The Bazaar".

## 6. Wording check against the book, pp. 7-9, 25-26, 36, 40-41, 65, 71 (2026-12-06)

Changed: `nextScenarioT` "Próximo escenario" -> "Tirar para un nuevo escenario" (step 7 of the after-battle sequence, p. 65). Everything else already matched the book:

- (a) "reserva de maná" (p. 7) is `manaPool`; the Play tag "En reserva" is about models held back, not mana, so there is no clash.
- (b) No "Sin asignar" is left; `unassignedLbl` / `stash` say "Almacén". "sin repartir" appears once (`playManaLoose`, mana not split by type); the book says the pool is "no asignada a miniaturas individuales" but has no term for it, so it stays.
- (c) Part names Armas / Armadura / Equipo match pp. 36, 40, 41 (chapter "Equipamiento").
- (d) K12 term boxes use the book's Puntos de Acción, Moverse, Acechar, impacto, roce, Violencia, A Distancia (pp. 7-9). Fine as is.
- (e) "retype" is the model-type change (`retypeCharged`, `tx-retype`), not typing a word to confirm; no book term, app-only.
- (f) Print labels (Tesorería, Registro de batallas, Ambiciones, Almacén) are app-only; after-battle step names and the ten lair upgrades match pp. 65 and 71. Wretched traits on pp. 25-26 match `data/wretched-undead-traits.yaml`.

App-only terms (no book word): Tesorería, Almacén, Registro de batallas, Hoja de Séquito tab / Lista / Resumen, "sin repartir", "En reserva" (models), retype wording, Corpse/Skeletal/Ghast names.

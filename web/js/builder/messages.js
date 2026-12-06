/**
 * The app's interface text in English and Spanish: the problems rules.js
 * reports, the Builder's labels and the rest of the app's chrome (header,
 * Library, Import, print queue, roster screen, footer).
 *
 * All of it follows the Language setting. Spanish game terms follow the
 * official Spanish rulebook, as transcribed in the `_es` fields of data/*.yaml
 * (Séquito, secuaz, óbolos, Guarida, Mejora de la Guarida…). Item names come
 * from the card rows (`name_es`), so they always match the printed cards.
 *
 * A label written "one|other" is a count: read it with `plural()`.
 */

import { pickField, LABELS, ROSTER } from "../i18n.js";

/** One label in the given language, English when there is no Spanish. */
export function label(key, lang) {
  const e = UI[key];
  if (!e) return key;
  return (lang === "es" && e[1]) || e[0];
}

/** Put `{name}` values into a label; unknown names are left as they are. */
export const fill = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

/** A count: the label holds "one|other" forms, and `{n}` (plus any other
 *  `{name}` in `vars`) is filled in. Both languages use the singular for 1
 *  only. */
export function plural(key, n, lang, vars = {}) {
  const [one, other = one] = label(key, lang).split("|");
  return fill(n === 1 ? one : other, { n, ...vars });
}

/** A Library category ("cat", by key) or group ("group", by English title)
 *  in the given language; `fallback` (the bundle's title) when unknown. */
export function categoryTitle(kind, id, fallback, lang) {
  return UI[`${kind}-${id}`] ? label(`${kind}-${id}`, lang) : fallback;
}

const UI = {
  builder:        ["Builder", "Constructor"],
  gathering:      ["Gathering", "Séquito"],
  newGathering:   ["New gathering", "Nuevo Séquito"],
  workspace:      ["Builder workspace", "Espacio del constructor"],
  ruleWarnings:   ["Rule problems", "Problemas de reglas"],
  noAffinity:     ["No keyword chosen", "Sin palabra clave"],
  // Drafts
  unsaved:        ["Unsaved draft", "Borrador sin guardar"],
  saveShort:      ["Save", "Guardar"],
  discardShort:   ["Discard", "Descartar"],
  unsavedShort:   ["unsaved", "sin guardar"],
  saveChanges:    ["Save changes", "Guardar cambios"],
  discardChanges: ["Discard changes", "Descartar cambios"],
  confirmDiscardDraft: ["Discard the unsaved changes to this gathering?", "¿Descartar los cambios sin guardar de este Séquito?"],
  saved:          ["Changes saved.", "Cambios guardados."],
  // Ledger
  obolsSpent:     ["Obols spent", "Óbolos gastados"],
  rosterValue:    ["Model value", "Valor de las miniaturas"],
  deploymentLimit:["Deployment limit", "Límite de despliegue"],
  modelsLabel:    ["Models", "Miniaturas"],
  problemsBar:    ["Problem|Problems", "Problema|Problemas"],
  validBar:       ["Valid list", "Lista válida"],
  modelsBar:      ["Model|Models", "Miniatura|Miniaturas"],
  problemsN:      ["{n} problem|{n} problems", "{n} problema|{n} problemas"],
  warningsAll:    ["{n} problem: show it|{n} problems: show them all", "{n} problema: verlo|{n} problemas: verlos todos"],
  warningsGo:     ["{n} problem: go to it|{n} problems: go to the first one", "{n} problema: ir a él|{n} problemas: ir al primero"],
  firstBuildNote: ["A new gathering has 300 obols to spend.", "Un Séquito nuevo tiene 300 óbolos para gastar."],
  hideWarnings:   ["Hide the problems", "Ocultar los problemas"],
  showAll:        ["show them all", "verlos todos"],
  shareExport:    ["Share or export", "Compartir o exportar"],
  lairPlaceholder:["Name it, roll it or pick one", "Escríbelo, tíralo o elige uno"],
  summary:        ["Summary", "Resumen"],
  overShort:      ["Over", "Excedido"],
  goFirstWarning: ["go to the first one", "ir al primero"],
  modelType:      ["Model type", "Tipo de miniatura"],
  modelActions:   ["Model actions", "Acciones de la miniatura"],
  moveUp:         ["Move up", "Subir"],
  moveDown:       ["Move down", "Bajar"],
  removeModel:    ["Remove", "Quitar"],
  confirmRemoveModel: ["Remove {name} from this gathering?", "¿Quitar a {name} de este Séquito?"],
  confirmRemoveCarried: ["Its treasures and gear ({items}) go to the stash.", "Sus tesoros y su equipo ({items}) pasan al almacén."],
  sellswordFixed: ["A sellsword's armaments are fixed (pp. 74-76).", "Los armamentos de un mercenario son fijos (pp. 74-76)."],
  addTrait:       ["Add trait", "Añadir rasgo"],
  addSpell:       ["Add spell", "Añadir hechizo"],
  addWeapon:      ["Add weapon", "Añadir arma"],
  addArmour:      ["Add armour", "Añadir armadura"],
  addEquipment:   ["Add equipment", "Añadir equipo"],
  rosterPart:     ["Roster", "Hoja de Séquito"],
  rosterSheet:    ["Sheet", "Hoja"],
  rosterCards:    ["Cards", "Cartas"],
  rosterList:     ["List", "Lista"],
  trackBoxes:     ["Tracking boxes (HP, mana)", "Casillas de seguimiento (HP, maná)"],
  skipOwned:      ["Skip cards I already have", "Omitir las cartas que ya tengo"],
  cardsSheets:    ["Cards: {cards} · Sheets: {sheets}", "Cartas: {cards} · Hojas: {sheets}"],
  allOwned:       ["Every card of this gathering is already printed.", "Todas las cartas de este Séquito ya están impresas."],
  collapseModel:  ["Collapse {name}", "Contraer {name}"],
  expandModel:    ["Expand {name}", "Expandir {name}"],
  collapseList:   ["Collapse {section} of {name}", "Contraer {section} de {name}"],
  showRule:       ["Show rule: {name}", "Ver regla: {name}"],
  hideRule:       ["Hide rule: {name}", "Ocultar regla: {name}"],
  range:          ["Range", "Alcance"],
  attacks:        ["Attacks", "Ataques"],
  damage:         ["Damage", "Daño"],
  expandList:     ["Expand {section} of {name}", "Expandir {section} de {name}"],
  countOf:        ["{n} of {total}", "{n} de {total}"],
  expandAll:    ["Expand all", "Expandir todo"],
  collapseAll:  ["Collapse all", "Contraer todo"],
  noneYet:      ["None yet", "Ninguno aún"],
  filterOptions:  ["Type to filter…", "Escribe para filtrar…"],
  pick_traits:    ["Add a trait to {model}", "Añadir un rasgo a {model}"],
  pick_spells:    ["Add a spell to {model}", "Añadir un hechizo a {model}"],
  pick_weapons:   ["Add a weapon to {model}", "Añadir un arma a {model}"],
  pick_armour:    ["Add armour to {model}", "Añadir armadura a {model}"],
  pick_equipment: ["Add equipment to {model}", "Añadir equipo a {model}"],
  pickerSearch:   ["Search by name, kind or rules", "Busca por nombre, tipo o reglas"],
  pickerNone:     ["No matches", "Sin resultados"],
  filterByKind:   ["Show only", "Mostrar solo"],
  allKinds:       ["All", "Todo"],
  fromStash:      ["From the stash (free)", "Del almacén (gratis)"],
  buyAtMarkets:   ["Buy at the Bazaar", "Comprar en el Bazar"],
  addedItem:      ["Added {item}.", "Añadido: {item}."],
  breaksRuleHead: ["Would break a rule", "Rompería una regla"],
  effectPlus:     ["+{n} obols.", "+{n} óbolos."],
  effectMinus:    ["-{n} obols.", "-{n} óbolos."],
  effectNoCost:   ["No change in cost.", "Sin cambio de coste."],
  effectTotal:    ["Total {total}.", "Total {total}."],
  effectBreaks:   ["Breaks a rule: {why}", "Rompe una regla: {why}"],
  effectLegal:    ["Breaks no rule.", "No rompe ninguna regla."],
  pin:            ["Pin to compare", "Fijar para comparar"],
  unpin:          ["Unpin", "Desfijar"],
  pinMax:         ["You can compare up to 3 at once. Unpin one first.", "Se comparan hasta 3 a la vez. Desfija una antes."],
  compareBtn:     ["Compare ({n})", "Comparar ({n})"],
  compareTitle:   ["Compare", "Comparar"],
  compareBack:    ["Back to list", "Volver a la lista"],
  compareUse:     ["Use this one", "Usar esta"],
  compareScroll:  ["Swipe sideways to see more", "Desliza hacia los lados para ver más"],
  cmpCost:        ["Cost", "Coste"],
  cmpChange:      ["Cost change", "Cambio de coste"],
  cmpStatus:      ["Rules", "Reglas"],
  cmpCategory:    ["Kind", "Tipo"],
  cmpHands:       ["Hands", "Manos"],
  cmpAttacks:     ["Attacks", "Ataques"],
  cmpDamage:      ["Damage", "Daño"],
  cmpRange:       ["Range", "Alcance"],
  cmpSpecial:     ["Special", "Especial"],
  cmpArmour:      ["Armour", "Armadura"],
  cmpEffect:      ["Effect", "Efecto"],
  cmpSchool:      ["School", "Escuela"],
  cmpAp:          ["AP", "PA"],
  cmpChannel:     ["Channel", "Canalización"],
  cmpRestrictions:["Restrictions", "Restricciones"],
  done:           ["Done", "Hecho"],
  attacksShort:   ["Attacks", "Ataques"],
  damageShort:    ["Damage", "Daño"],
  rangeShort:     ["Range", "Alcance"],
  handsShort:     ["{n}-handed|{n}-handed", "{n} mano|{n} manos"],
  handsLabel:     ["Hands", "Manos"],
  armourShort:    ["Armour", "Armadura"],
  apShort:        ["AP", "PA"],
  channelShort:   ["Channel", "Canalización"],
  removeTitle:    ["Remove {item} from {model}", "Quitar {item} a {model}"],
  ambDecrease:    ["Decrease {ambition}", "Reducir {ambition}"],
  ambIncrease:    ["Increase {ambition}", "Aumentar {ambition}"],
  removeHint:     ["Anything with a cost sells for half its price, or the gathering can keep it in its equipment stash for another model. The rulebook (p. 72) only names weapons and armour; selling the rest is a house rule.",
                   "Todo lo que tiene coste se vende por la mitad de su precio, o el Séquito puede guardarlo en su almacén para otra miniatura. El reglamento (p. 72) solo menciona armas y armaduras; vender lo demás es una regla de la casa."],
  removeHintFree: ["This has no cost, so it can't be sold. Keep it in the equipment stash for another model, or discard it.",
                   "No tiene coste, así que no se puede vender. Guárdalo en el almacén para otra miniatura, o descártalo."],
  sellFor:        ["Sell for {n} obols", "Vender por {n} óbolos"],
  keepInStash:    ["Keep in the stash", "Guardar en el almacén"],
  gearStash:      ["Equipment stash", "Almacén de equipo"],
  gearStashHint:  ["Not a rulebook rule: the app keeps equipment here between models. Moving it in or out is free; anything with a cost sells for half its price.",
                   "No es una regla del reglamento: la app guarda aquí el equipo entre miniaturas. Meterlo o sacarlo es gratis; todo lo que tiene coste se vende por la mitad de su precio."],
  gearStashEmpty: ["Nothing kept. Taking equipment off a model offers to keep it here.", "Nada guardado. Al quitar equipo a una miniatura se ofrece guardarlo aquí."],
  chooseSpell:    ["Choose a spell…", "Elige un hechizo…"],
  rollGreaterTreasure: ["Roll a greater treasure", "Tirar un tesoro mayor"],
  greaterOwedNote: ["Greater treasures owed from ambitions: {n}. Claim them rather than rolling here.",
                    "Tesoros mayores pendientes por ambiciones: {n}. Reclámalos en vez de tirar aquí."],
  claimIt:        ["Claim it", "Reclamarlo"],
  channelBonus:   ["+{n} channelling", "+{n} de canalización"],
  addLeader:      ["Add a leader…", "Añadir un líder…"],
  duplicate:      ["Duplicate", "Duplicar"],
  delete:         ["Delete", "Borrar"],
  confirmDelete:  ['Delete "{name}" ({n} model)? You can undo this.|Delete "{name}" ({n} models)? You can undo this.', '¿Borrar "{name}" ({n} miniatura)? Se puede deshacer.|¿Borrar "{name}" ({n} miniaturas)? Se puede deshacer.'],
  deleteNamed:    ["Delete {name}", "Borrar {name}"],
  confirmPlayReset: ["Reset the game? HP, AP, mana dice and the turn go back to the start.", "¿Reiniciar la partida? Los PV, los PA, los dados de maná y el turno vuelven al principio."],
  noneTraits:     ["No traits yet. Add one.", "Aún no hay rasgos. Añade uno."],
  noneSpells:     ["No spells yet. Add one.", "Aún no hay hechizos. Añade uno."],
  noneWeapons:    ["No weapons yet. Add one.", "Aún no hay armas. Añade una."],
  noneArmour:     ["No armour yet. Add some.", "Aún no hay armadura. Añade alguna."],
  noneEquipment:  ["No equipment yet. Add some.", "Aún no hay equipo. Añade algo."],
  name:           ["Name", "Nombre"],
  untitled:       ["Untitled gathering", "Séquito sin nombre"],
  copySuffix:     ["(copy)", "(copia)"],
  covenant:       ["Covenant", "Pacto"],
  editGathering:  ["Edit gathering", "Editar Séquito"],
  noCovenant:     ["No covenant", "Sin pacto"],
  chooseCovenant: ["Choose a covenant…", "Elige un pacto…"],
  lair:           ["Lair", "Guarida"],
  rollLair:       ["Roll on the lair table", "Tirar en la tabla de guaridas"],
  pickLair:       ["Pick from the table…", "Elegir de la tabla…"],
  pickLairShort:  ["Pick one…", "Elegir…"],
  obols:          ["obols", "óbolos"],
  costWeapons:    ["weapons", "armas"],
  costArmour:     ["armour", "armadura"],
  costEquipment:  ["equipment", "equipo"],
  costSumLine:    ["{sum} = {total} obols", "{sum} = {total} óbolos"],
  of:             ["of", "de"],
  deployment:     ["deployment limit", "límite de despliegue"],
  model:          ["model", "miniatura"],
  models:         ["models", "miniaturas"],
  warning:        ["problem", "problema"],
  warnings:       ["problems", "problemas"],
  noWarnings:     ["No rule problems", "Sin problemas"],
  addCards:       ["Add cards to queue", "Añadir cartas a la cola"],
  copyLink:       ["Copy Companion App link", "Copiar enlace de la Companion App"],
  exportJson:     ["Export JSON", "Exportar JSON"],
  backup:         ["Download backup", "Descargar copia de seguridad"],
  linkCopied:     ["Companion App link copied.", "Enlace de la Companion App copiado."],
  addModel:       ["Add a model…", "Añadir una miniatura…"],
  leaders:        ["Leaders", "Líderes"],
  minions:        ["Minions", "Secuaces"],
  remove:         ["Remove", "Quitar"],
  modelName:      ["Model name", "Nombre de la miniatura"],
  affinity:       ["Keyword", "Palabra clave"],
  chooseAffinity: ["Choose…", "Elige…"],
  traits:         ["Traits", "Rasgos"],
  spells:         ["Spells", "Hechizos"],
  weapons:        ["Weapons", "Armas"],
  armour:         ["Armour", "Armadura"],
  equipment:      ["Equipment", "Equipo"],
  mana:           ["Mana", "Maná"],
  manaLess:       ["Less {k} mana", "Menos maná de {k}"],
  manaMore:       ["More {k} mana", "Más maná de {k}"],
  manaLeft:       ["{n} of {total} left", "Quedan {n} de {total}"],
  manaOver:       ["{n} over the {total} allowed", "{n} de más sobre los {total} permitidos"],
  add:            ["Add…", "Añadir…"],
  free:           ["free", "gratis"],
  empty:          ["No gatherings yet. Start a new one, or bring one in from the Companion App with Import.",
                   "Aún no hay Séquitos. Crea uno nuevo o trae uno de la Companion App con Importar."],
  startGathering: ["Start gathering", "Empezar Séquito"],
  pickCovenantFirst: ["Choose your covenant to begin.", "Elige tu pacto para empezar."],
  noModels:       ["Add a leader to start.", "Añade un líder para empezar."],
  blood:          ["Blood", "Sangre"],
  bone:           ["Bone", "Hueso"],
  plasm:          ["Plasm", "Plasma"],
  // Campaign view
  viewGathering:  ["Gathering", "Séquito"],
  viewCampaign:   ["Campaign", "Campaña"],
  viewRosterTab:  ["Roster", "Hoja de Séquito"],
  // Play view (rulebook p.7-8, p.10)
  viewPlay:       ["Play", "Partida"],
  playTurn:       ["Turn", "Turno"],
  playNext:       ["Next turn", "Siguiente turno"],
  playUndo:       ["Undo", "Deshacer"],
  playHpSet:      ["Set HP of", "Fijar PV de"],
  playHpPrompt:   ["HP left (0 to {max})", "PV restantes (0 a {max})"],
  playTurnToast:  ["Next turn started.", "Turno siguiente."],
  playReset:      ["Reset game", "Reiniciar partida"],
  playHp:         ["HP", "HP"],
  playAp:         ["AP", "PA"],
  playActivated:  ["Activated", "Activada"],
  playShattered:  ["Shattered", "Hecha añicos"],
  playHpLose:     ["Lose 1 HP:", "Perder 1 HP:"],
  playHpRestore:  ["Restore 1 HP:", "Recuperar 1 HP:"],
  playApSpend:    ["Spend 1 AP:", "Gastar 1 PA:"],
  playApBack:     ["Give back 1 AP:", "Devolver 1 PA:"],
  playMana:       ["Mana dice", "Dados de maná"],
  playManaBid:    ["Use 1 die:", "Usar 1 dado:"],
  playManaGain:   ["Gain 1 die:", "Ganar 1 dado:"],
  playOpen:       ["Play", "Jugar"],
  playReserve:    ["Reserve", "En reserva"],
  playShowReserve: ["Show {n} in reserve", "Mostrar {n} en reserva"],
  playHideReserve: ["Hide {n} in reserve", "Ocultar {n} en reserva"],
  playManaLoose:  ["{n} mana point not split by type yet: assign it in the Gathering view.|{n} mana points not split by type yet: assign them in the Gathering view.", "{n} punto de maná sin repartir por tipo: asígnalo en la vista del Séquito.|{n} puntos de maná sin repartir por tipo: asígnalos en la vista del Séquito."],
  playRules:      ["Special rules", "Reglas especiales"],
  playActivatedN: ["{n} of {total} activated", "{n} de {total} activadas"],
  // Header and navigation
  mainNav:        ["Main", "Principal"],
  navGatherings:  ["Gatherings", "Séquitos"],
  navCards:       ["Cards", "Cartas"],
  cardsView:      ["Cards", "Cartas"],
  library:        ["Library", "Biblioteca"],
  printQueue:     ["Print queue", "Cola de impresión"],
  queueCount:     ["{n} card in the print queue|{n} cards in the print queue", "{n} carta en la cola de impresión|{n} cartas en la cola de impresión"],
  openQueue:      ["Open the print queue", "Abrir la cola de impresión"],
  settings:       ["Settings", "Ajustes"],
  language:       ["Language", "Idioma"],
  languageHint:   ["Language of the app and of the printed cards and roster", "Idioma de la app y de las cartas y la lista impresas"],
  theme:          ["Theme", "Tema"],
  syncTitle:      ["Sync", "Sincronizar"],
  syncNote:       ["Sign in to keep your gatherings, drafts, printed counts, print queue, warband and preferences in step across devices. Your email and password are sent to {server}; the app never stores your password. Until you sign in, nothing leaves this device.", "Inicia sesión para mantener tus Séquitos, borradores, cantidades impresas, cola de impresión, banda y preferencias al día en todos tus dispositivos. Tu correo y contraseña se envían a {server}; la app nunca guarda tu contraseña. Hasta que inicies sesión, nada sale de este dispositivo."],
  syncEmail:      ["Email", "Correo electrónico"],
  syncPassword:   ["Password", "Contraseña"],
  syncSignIn:     ["Sign in", "Iniciar sesión"],
  syncSignUp:     ["Create account", "Crear cuenta"],
  syncSignOut:    ["Sign out", "Cerrar sesión"],
  syncNow:        ["Sync now", "Sincronizar ahora"],
  syncSignedInAs: ["Signed in as {user}", "Sesión iniciada como {user}"],
  syncLast:       ["Last synced: {time}", "Última sincronización: {time}"],
  syncNever:      ["Not synced yet.", "Aún sin sincronizar."],
  syncWorking:    ["Syncing…", "Sincronizando…"],
  syncDone:       ["Synced.", "Sincronizado."],
  syncOff:        ["Sync is off. Sign in to turn it on.", "La sincronización está desactivada. Inicia sesión para activarla."],
  syncErrOffline: ["Can't reach the sync server. Your data is safe on this device; try again later.", "No se puede conectar con el servidor de sincronización. Tus datos están a salvo en este dispositivo; inténtalo más tarde."],
  syncErrUnauthorized:["Your sign-in has expired. Sign in again.", "Tu sesión ha caducado. Inicia sesión de nuevo."],
  syncErrBadLogin:["Wrong email or password.", "Correo o contraseña incorrectos."],
  syncErrTaken:   ["That email already has an account. Sign in instead.", "Ese correo ya tiene una cuenta. Inicia sesión."],
  syncErrForbidden:["The server refused this request.", "El servidor ha rechazado esta petición."],
  syncErrNotReady:["Your account is still being set up. Try again in a moment.", "Tu cuenta aún se está preparando. Inténtalo de nuevo en un momento."],
  syncErrTooLarge:["Some data is too large for the server to accept.", "Algunos datos son demasiado grandes para el servidor."],
  syncErrOther:   ["Sync failed. Your data on this device is unchanged.", "La sincronización ha fallado. Tus datos en este dispositivo no han cambiado."],
  pwaTitle:       ["App", "Aplicación"],
  prefsTitle:     ["Preferences", "Preferencias"],
  pwaInstall:     ["Install app", "Instalar la app"],
  pwaIosHint:     ["Share, then Add to Home Screen", "Compartir y después Añadir a pantalla de inicio"],
  pwaVersion:     ["Version {v}", "Versión {v}"],
  pwaNoVersion:   ["Version unknown (offline use is not active yet)", "Versión desconocida (el uso sin conexión aún no está activo)"],
  pwaCheck:       ["Check for updates", "Buscar actualizaciones"],
  pwaChecking:    ["Checking for updates…", "Buscando actualizaciones…"],
  pwaUpToDate:    ["You have the latest version.", "Tienes la última versión."],
  pwaAvailable:   ["A new version is available. Press Update to switch to it.", "Hay una versión nueva. Pulsa Actualizar para cambiar a ella."],
  pwaOffline:     ["Could not check. You may be offline; try again later.", "No se pudo comprobar. Quizá no tengas conexión; inténtalo más tarde."],
  pwaUnsupported: ["Updates cannot be checked here: offline use is not active in this browser.", "No se pueden buscar actualizaciones: el uso sin conexión no está activo en este navegador."],
  pwaNewVersion:  ["A new version is available.", "Hay una versión nueva disponible."],
  pwaUpdate:      ["Update", "Actualizar"],
  syncErrNeedEmail:["Enter a valid email address.", "Escribe un correo válido."],
  syncErrNeedPassword:["Enter your password.", "Escribe tu contraseña."],
  syncErrShortPassword:["Use at least 8 characters.", "Usa al menos 8 caracteres."],
  syncIgnored:    ["One server document was ignored because it looked invalid.|{n} server documents were ignored because they looked invalid.", "Se ignoró un documento del servidor por parecer no válido.|Se ignoraron {n} documentos del servidor por parecer no válidos."],
  syncConflictCount:["One gathering needs your decision.|{n} gatherings need your decision.", "Un Séquito necesita tu decisión.|{n} Séquitos necesitan tu decisión."],
  syncConflictTitle:["Two versions of “{name}”", "Dos versiones de «{name}»"],
  syncConflictIntro:["It changed on this device and on the server. Nothing is lost until you choose.", "Cambió en este dispositivo y en el servidor. No se pierde nada hasta que elijas."],
  syncThisDevice: ["This device", "Este dispositivo"],
  syncServer:     ["Server", "Servidor"],
  syncKeepThis:   ["Keep this device's version", "Conservar la de este dispositivo"],
  syncKeepServer: ["Keep the server's version", "Conservar la del servidor"],
  syncKeepBoth:   ["Keep both", "Conservar ambas"],
  syncDetail:     ["{models} models, saved {time}", "{models} miniaturas, guardado {time}"],
  syncDetailDeleted:["deleted {time}", "eliminado {time}"],
  syncCopySuffix: ["(other device)", "(otro dispositivo)"],
  syncUnknownTime:["an unknown time ago", "hace un tiempo desconocido"],
  printVerb:      ["Print", "Imprimir"],
  printRoster:    ["roster", "lista"],
  printCardsN:    ["{n} card|{n} cards", "{n} carta|{n} cartas"],
  noGatheringToPrint: ["Nothing to print: no gathering is open.", "Nada que imprimir: no hay ningún Séquito abierto."],
  noModelsToPrint:    ["Nothing to print: this gathering has no models yet.", "Nada que imprimir: este Séquito aún no tiene miniaturas."],
  queueEmpty:     ["Nothing to print: the print queue is empty.", "Nada que imprimir: la cola de impresión está vacía."],
  allPrinted:     ["Nothing to print: every queued card is already printed.", "Nada que imprimir: ya están impresas todas las cartas de la cola."],
  import:         ["Import", "Importar"],
  close:          ["Close", "Cerrar"],
  // App chrome: page title, settings, Library, Import, print queue, footer.
  appTitle:       ["Necropolis Cards & Gatherings", "Necropolis: Cartas y Séquitos"],
  themeObsidian:  ["Obsidian", "Obsidiana"],
  themeInkBone:   ["Ink & Bone", "Tinta y hueso"],
  themeSoftAsh:   ["Soft Ash", "Ceniza suave"],
  themeSlate:     ["Slate", "Pizarra"],
  themeVellum:    ["Vellum", "Vitela"],
  loadFailed:     ["Couldn't load the card data. Reload the page; if it keeps failing, try again later.",
                   "No se han podido cargar los datos de las cartas. Recarga la página; si sigue fallando, inténtalo más tarde."],
  loadFailedTech: ["Technical detail: {error}. Running the app from a copy of the project? Build data.json with python3 web/bundle.py.",
                   "Detalle técnico: {error}. ¿Usas la app desde una copia del proyecto? Genera data.json con python3 web/bundle.py."],
  footerCredit:   ['A fan-made print companion for <strong>Necropolis: A Diorama Skirmish Game</strong> by Peter Vigors, <a href="https://linktr.ee/owlshield" target="_blank" rel="noopener">linktr.ee/owlshield</a>. Card art and rules text are taken from the WIP v0.9 rulebook for personal reference only; please support the author.',
                   'Una herramienta hecha por fans para imprimir las cartas de <strong>Necropolis: A Diorama Skirmish Game</strong>, de Peter Vigors, <a href="https://linktr.ee/owlshield" target="_blank" rel="noopener">linktr.ee/owlshield</a>. Las ilustraciones y el texto de reglas de las cartas proceden del reglamento WIP v0.9, solo como referencia personal; apoya al autor.'],
  footerNotice:   ["Not affiliated with or endorsed by Owl Shield Games. No commercial use. Card layouts and rules may change as the rulebook is finalised.",
                   "Sin relación ni respaldo de Owl Shield Games. Sin uso comercial. El diseño de las cartas y las reglas pueden cambiar hasta la versión final del reglamento."],
  // Library
  libFilter:      ["Filter by name…", "Filtrar…"],
  libAllCats:     ["All categories", "Todas las categorías"],
  libCount:       ["{n} card|{n} cards", "{n} carta|{n} cartas"],
  libInQueue:     ["{n} in the queue", "{n} en la cola"],
  libMore:        ["More", "Más"],
  gatheringMore:  ["More gathering actions", "Más acciones del séquito"],
  libAddAll:      ["Add all in view ({n})", "Añadir todas las visibles ({n})"],
  libQueueLess:   ["One fewer {name} in the queue", "Una {name} menos en la cola"],
  libQueueMore:   ["One more {name} in the queue", "Una {name} más en la cola"],
  libQueued:      ["{n} queued", "{n} en la cola"],
  libAdd:         ["+ Add", "+ Añadir"],
  libPrintedTitle:["How many you've already printed", "Cuántas has impreso ya"],
  libPrintedLess: ["One fewer printed", "Una impresa menos"],
  libPrintedMore: ["One more printed", "Una impresa más"],
  libPrintedN:    ["{n} printed", "{n} impresa|{n} impresas"],
  libNeed:        ["need {n}", "falta {n}|faltan {n}"],
  libAllPrinted:  ["all printed", "ya impresa|ya impresas"],
  unnamed:        ["(unnamed)", "(sin nombre)"],
  invLabel:       ["Printed inventory:", "Inventario de impresas:"],
  invExportFile:  ["Export backup", "Exportar copia de seguridad"],
  invCopy:        ["Copy backup", "Copiar copia de seguridad"],
  invImportFile:  ["Import backup", "Importar copia de seguridad"],
  invPickFile:    ["Choose a backup file…", "Elegir un archivo de copia…"],
  invPastePh:     ["Or paste a backup here, then choose Apply…", "O pega aquí una copia y pulsa Aplicar…"],
  invExported:    ["Exported {n} card.|Exported {n} cards.", "{n} carta exportada.|{n} cartas exportadas."],
  invImported:    ["Imported {n} card.|Imported {n} cards.", "{n} carta importada.|{n} cartas importadas."],
  invCopied:      ["Backup copied to the clipboard.", "Copia copiada al portapapeles."],
  invClipBlocked: ["The browser blocked the clipboard. The backup is in the box below: copy it from there.",
                   "El navegador ha bloqueado el portapapeles. La copia está en el cuadro de abajo: cópiala desde ahí."],
  invReadFailed:  ["That file couldn't be read. Choose an exported backup file and try again.",
                   "No se ha podido leer el archivo. Elige un archivo de copia exportado y vuelve a intentarlo."],
  invBadJson:     ["That backup can't be read, so nothing was imported. Paste the whole backup text and try again.",
                   "No se puede leer esa copia, así que no se ha importado nada. Pega el texto completo de la copia y vuelve a intentarlo."],
  invBadFormat:   ["That isn't a printed-inventory export, so nothing was imported. Make one with Export backup or Copy backup.",
                   "Eso no es un inventario de impresas exportado, así que no se ha importado nada. Créala con Exportar copia de seguridad o Copiar copia de seguridad."],
  // Import
  importIntro:    ['Paste a JSON export or a share link from the <a href="https://necropolis28.vercel.app/" target="_blank" rel="noopener">Necropolis Companion App</a>, or a Builder backup. <strong>Load gathering</strong> opens it here; <strong>Load and add cards to queue</strong> also queues every card it matched.',
                   'Pega una exportación JSON o un enlace para compartir de la <a href="https://necropolis28.vercel.app/" target="_blank" rel="noopener">Necropolis Companion App</a>, o una copia de seguridad del constructor. <strong>Cargar Séquito</strong> lo abre aquí; <strong>Cargar y añadir cartas a la cola</strong> además añade a la cola cada carta reconocida.'],
  importInput:    ["Companion App JSON or share link", "JSON o enlace de la Companion App"],
  importPh:       ['{"covenant": "…", "gathering": [...]}  or  https://necropolis28.vercel.app/gathering-creation?id=…',
                   '{"covenant": "…", "gathering": [...]}  o  https://necropolis28.vercel.app/gathering-creation?id=…'],
  loadGathering:  ["Load gathering", "Cargar Séquito"],
  loadAndQueue:   ["Load and add cards to queue", "Cargar y añadir cartas a la cola"],
  loadSample:     ["Load sample", "Cargar ejemplo"],
  cardsAddedN:    ["{n} card added to the print queue.|{n} cards added to the print queue.",
                   "{n} carta añadida a la cola de impresión.|{n} cartas añadidas a la cola de impresión."],
  removeCards:    ["Remove cards from queue", "Quitar cartas de la cola"],
  cardsRemovedN:  ["{n} card removed from the print queue.|{n} cards removed from the print queue.",
                   "{n} carta quitada de la cola de impresión.|{n} cartas quitadas de la cola de impresión."],
  linkNoModels:   ["That link has no models. Copy the full share link from the Companion App and try again.",
                   "Ese enlace no tiene miniaturas. Copia el enlace completo de la Companion App y vuelve a intentarlo."],
  badJson:        ["That isn't valid JSON or a share link ({error}). Paste the whole export, from the first { to the last }.",
                   "Eso no es un JSON válido ni un enlace ({error}). Pega la exportación completa, desde la primera { hasta la última }."],
  unknownAppId:   ["Companion App ID {id} isn't in the card library, so it was skipped.",
                   "El ID {id} de la Companion App no está en la biblioteca de cartas, así que se ha omitido."],
  backupRestored: ['Restored the Builder backup "{name}".', "Copia de seguridad «{name}» restaurada."],
  noBuilderMatch: ["Couldn't match {name} ({where}), so it wasn't added. Add it by hand in the Builder.",
                   "No se ha reconocido {name} ({where}), así que no se ha añadido. Añádelo a mano en el constructor."],
  alreadySaved:   ['Already saved as "{name}"; opened it.', "Ya estaba guardado como «{name}»; se ha abierto."],
  savedGathering: ["Saved as a gathering ({n} model).|Saved as a gathering ({n} models).",
                   "Guardado como Séquito ({n} miniatura).|Guardado como Séquito ({n} miniaturas)."],
  badgeBuilder:   ["BUILDER", "CONSTRUCTOR"],
  badgeSummary:   ["SUMMARY", "RESUMEN"],
  "src-covenant": ["COVENANT", "PACTO"],
  "src-profile":  ["PROFILE", "PERFIL"],
  "src-special":  ["SPECIAL", "ESPECIAL"],
  "src-trait":    ["TRAIT", "RASGO"],
  "src-spell":    ["SPELL", "HECHIZO"],
  "src-weapon":   ["WEAPON", "ARMA"],
  "src-armour":   ["ARMOUR", "ARMADURA"],
  "src-equipment":["EQUIPMENT", "EQUIPO"],
  matchCounts:    ["{matched} matched · {close} close · {none} not found", "{matched} reconocidas · {close} aproximadas · {none} sin encontrar"],
  showMatches:    ["Show each card's match ({n})", "Ver con qué carta se reconoció cada una ({n})"],
  notInLibrary:   ["not in the card library", "no está en la biblioteca de cartas"],
  closeMatch:     ["close match", "aproximada"],
  empty_:         ["(empty)", "(vacío)"],
  // Print queue
  paperLabel:     ["Paper", "Papel"],
  checkTitle:     ["Before you print", "Antes de imprimir"],
  checkText:      ["Choose {paper} paper, margins None, scale 100% (not Fit to page).",
                   "Elige papel {paper}, márgenes Ninguno, escala 100% (no Ajustar a la página)."],
  gapToggle:      ["Add gap between cards", "Añadir separación entre cartas"],
  backsToggle:    ["Print card backs", "Imprimir los reversos"],
  needToggle:     ["Only what I still need", "Solo lo que me falta"],
  needToggleTitle:["Skip cards you've already printed enough of (queued minus printed)",
                   "Omite las cartas de las que ya tienes suficientes impresas (en cola menos impresas)"],
  markPrinted:    ["Mark this run as printed", "Marcar estas cartas como impresas"],
  markPrintedTitle:["Add this run's cards to your printed inventory", "Añade las cartas de esta impresión a tu inventario de impresas"],
  printOptions:   ["Options:", "Opciones:"],
  optGap:         ["Gap between cards", "Separación"],
  optBacks:       ["Card backs", "Reversos"],
  inkShort:       ["Save ink", "Ahorrar tinta"],
  rosterPrint:    ["Print", "Imprimir"],
  inkToggle:      ["Save ink (no banner, watermark or splotches)", "Ahorrar tinta (sin banner, marca de agua ni manchas)"],
  optInk:         ["Save ink", "Ahorrar tinta"],
  optNeed:        ["Only what I still need", "Solo lo que falta"],
  clearQueue:     ["Clear queue", "Vaciar la cola"],
  confirmClear:   ["Clear {n} card from the queue?|Clear all {n} cards from the queue?",
                   "¿Vaciar la cola de {n} carta?|¿Vaciar la cola de las {n} cartas?"],
  queueIsEmpty:   ["The queue is empty. Add cards from the Library, or with Add cards to queue on a gathering.",
                   "La cola está vacía. Añade cartas desde la Biblioteca o con «Añadir cartas a la cola» en un Séquito."],
  clickRename:    ["Click to rename", "Haz clic para renombrar"],
  editFields:     ["Edit fields", "Editar campos"],
  bannerField:    ["banner", "cabecera"],
  // The queue's field editor: one label per card-template field.
  "field-affinity":     ["Keyword", "Palabra clave"],
  "field-ap":           ["AP", "PA"],
  "field-armaments":    ["Armaments", "Armamento"],
  "field-armour_tag":   ["Armour tag", "Etiqueta de armadura"],
  "field-attacks":      ["Attacks", "Ataques"],
  "field-base":         ["Base", "Base"],
  "field-category":     ["Category", "Categoría"],
  "field-channel":      ["Channel", "Canalización"],
  "field-condition":    ["Condition", "Condición"],
  "field-cost":         ["Cost", "Coste"],
  "field-damage":       ["Damage", "Daño"],
  "field-deployment":   ["Deployment", "Despliegue"],
  "field-effect":       ["Effect", "Efecto"],
  "field-flavor":       ["Flavour text", "Texto de ambientación"],
  "field-header":       ["Header", "Cabecera"],
  "field-hp":           ["HP", "HP"],
  "field-keyword":      ["Keyword", "Palabra clave"],
  "field-m":            ["Move", "Movimiento"],
  "field-mana":         ["Mana", "Maná"],
  "field-name":         ["Name", "Nombre"],
  "field-objectives":   ["Objectives", "Objetivos"],
  "field-range":        ["Range", "Alcance"],
  "field-restrictions": ["Restrictions", "Restricciones"],
  "field-reward":       ["Reward", "Recompensa"],
  "field-rngd":         ["Ranged", "A Distancia"],
  "field-school":       ["School", "Escuela"],
  "field-special":      ["Special", "Especial"],
  "field-special_rules":["Special rules", "Reglas especiales"],
  "field-type_keyword": ["Type and keywords", "Tipo y palabras clave"],
  "field-victory":      ["Victory", "Victoria"],
  "field-viol":         ["Violence", "Violencia"],
  bannerDefault:  ["(uses the default banner)", "(usa la cabecera por defecto)"],
  sheetsN:        ["{n} sheet|{n} sheets", "{n} hoja|{n} hojas"],
  cardsN:         ["{n} card|{n} cards", "{n} carta|{n} cartas"],
  stillNeededOf:  ["still needed (of {q} queued)", "pendiente (de {q} en la cola)|pendientes (de {q} en la cola)"],
  frontsBacks:    ["(fronts + backs)", "(anversos y reversos)"],
  previewEmpty:   ["The print preview appears here once you queue cards.", "La vista previa aparecerá aquí cuando añadas cartas a la cola."],
  nothingLeft:    ["Nothing left to print: every queued card is already in your printed inventory.",
                   "No queda nada por imprimir: todas las cartas de la cola ya están en tu inventario de impresas."],
  // Library categories, by key and by group title (data/_categories.yaml).
  "cat-covenants":               ["Covenants", "Pactos"],
  "cat-covenant-leader-traits":  ["Covenant Leader Traits", "Rasgos de líder de pacto"],
  "cat-covenant-wretched-traits":["Covenant Wretched Traits", "Rasgos de pacto"],
  "cat-leaders":                 ["Leaders", "Líderes"],
  "cat-basic-leader-traits":     ["Basic Leader Traits", "Rasgos básicos de líder"],
  "cat-wretched-undead-traits":  ["Wretched Undead Traits", "Rasgos de No Muertos Miserables"],
  "cat-spells":                  ["Spells", "Hechizos"],
  "cat-minions":                 ["Minions", "Secuaces"],
  "cat-melee-weapons":           ["Melee Weapons", "Armas cuerpo a cuerpo"],
  "cat-colossal-weapons":        ["Colossal Weapons", "Armas colosales"],
  "cat-ranged-weapons":          ["Ranged Weapons", "Armas a distancia"],
  "cat-armours":                 ["Armours", "Armaduras"],
  "cat-thrown-weapons":          ["Thrown Weapons", "Armas arrojadizas"],
  "cat-miscellaneous-equipment": ["Miscellaneous Equipment", "Equipo misceláneo"],
  "cat-sellswords":              ["Sellswords", "Mercenarios"],
  "cat-minor-treasures":         ["Minor Treasures", "Tesoros menores"],
  "cat-greater-treasures":       ["Greater Treasures", "Tesoros mayores"],
  "cat-throwing-pots":           ["Throwing Pots", "Frascos arrojadizos"],
  "cat-potions":                 ["Potions", "Pociones"],
  "cat-lair-upgrades":           ["Lair Upgrades", "Mejoras de la Guarida"],
  "cat-ambitions":               ["Minor Ambitions", "Ambiciones menores"],
  "cat-special-rules":           ["Special Rules", "Reglas especiales"],
  "cat-environments":            ["Environments", "Entornos"],
  "cat-missions":                ["Missions", "Misiones"],
  "cat-dread-omens":             ["Dread Omens", "Augurios siniestros"],
  "cat-scenario-tables":         ["Scenario Tables", "Tablas de escenario"],
  "group-Reference Guide":       ["Reference Guide", "Guía de referencia"],
  "group-Sellswords":            ["Sellswords", "Mercenarios"],
  "group-Campaign Items":        ["Campaign Items", "Objetos de campaña"],
  "group-Campaign":              ["Campaign", "Campaña"],
  "group-Reference":             ["Reference", "Referencia"],
  "group-Scenarios":             ["Scenarios", "Escenarios"],
  notStarted:     ["The campaign hasn't started. Starting it turns the obols left from the 300 into your treasury:",
                   "La campaña no ha empezado. Al empezarla, los óbolos que sobran de los 300 pasan a tu tesorería:"],
  startCampaign:  ["Start campaign", "Empezar campaña"],
  alreadyBuilt:   ["Already built? Start its campaign", "¿Ya está creado? Empieza su campaña"],
  treasury:       ["Treasury", "Tesorería"],
  deployBase:     ["Base deployment limit", "Límite de despliegue base"],
  lairBonus:      ["from the lair", "por la Guarida"],
  fielded:        ["deployed", "desplegados"],
  nextBattle:     ["Next battle", "Próxima batalla"],
  oppHigher:      ["The opponent's deployment limit is 100 or more higher", "El límite de despliegue del rival supera al tuyo en 100 o más"],
  sinceLastBattle:["Since the last battle", "Desde la última batalla"],
  campaignShop:   ["Campaign started: equipment and minions added here are bought at Bazaar prices, and weapons or armour removed are sold for half (p. 72).",
                   "Campaña empezada: el equipo y los secuaces que añadas aquí se compran a precio del Bazar, y las armas o armaduras que quites se venden por la mitad (p. 72)."],
  "tx-buy":       ["Bought", "Comprado"],
  "tx-manual":   ["Manual change", "Cambio manual"],
  "tx-sell":      ["Sold", "Vendido"],
  "tx-recruit":   ["Recruited", "Reclutado"],
  "tx-retype":   ["Changed type", "Tipo cambiado"],
  retypeCharged: ["Changing type is a new purchase (p. 72): {n} obols taken from the treasury. Undo reverses it.",
                  "Cambiar de tipo es una compra nueva (p. 72): {n} óbolos descontados de la Tesorería. Deshacer lo revierte."],
  "tx-hire":      ["Hired", "Contratado"],
  "tx-hire-free": ["Hired (free)", "Contratado (gratis)"],
  "tx-upgrade":   ["Lair upgrade", "Mejora de la Guarida"],
  "tx-upgrade-undo": ["Lair upgrade refunded", "Mejora de la Guarida reembolsada"],
  "tx-soul-binder": ["Malady removed (Soul Binder)", "Dolencia eliminada (Remienda Almas)"],
  "tx-tomb-robber": ["Tomb Robber used", "Saqueador de Tumbas usado"],
  "tx-alchemy":   ["Alchemy Workshop used", "Taller de Alquimia usado"],
  "tx-discard":   ["Discarded", "Descartado"],
  "tx-stash":     ["Stashed", "Guardado"],
  "tx-take":      ["Taken from the stash", "Sacado del almacén"],
  freeSellsword:  ["You may deploy a sellsword from your gathering for no cost (p. 74).",
                   "Puedes desplegar un mercenario de tu Séquito sin coste (p. 74)."],
  freeRabble:     ["Add the Desperate Rabble for free (first game against such an opponent)",
                   "Añadir la Chusma Desesperada gratis (primera partida contra un rival así)"],
  field:          ["Deploy", "Desplegar"],
  hire:           ["Hire a sellsword…", "Contratar un mercenario…"],
  sellsword:      ["Sellsword", "Mercenario"],
  rosterCost:     ["hire", "contratación"],
  deployCost:     ["deploy", "despliegue"],
  armaments:      ["Armaments", "Armamento"],
  lairUpgrades:   ["Lair upgrades", "Mejoras de la Guarida"],
  buy:            ["Buy", "Comprar"],
  owned:          ["Owned", "Comprada"],
  ambitions:      ["Ambitions", "Ambiciones"],
  active:         ["active", "activas"],
  addAmbition:    ["Add an ambition…", "Añadir una ambición…"],
  complete:       ["Complete", "Completar"],
  chooseModel_:   ["Choose a model…", "Elige una miniatura…"],
  completed:      ["completed", "completadas"],
  completedMark:  ["Completed", "Completada"],
  greaterOwed:    ["greater treasure earned (1 per 5 ambitions)", "tesoro mayor ganado (1 por cada 5 ambiciones)"],
  treasureToTake: ["Treasure to take", "Tesoro por recibir"],
  rollMinor:      ["Roll a minor treasure", "Tirar un tesoro menor"],
  rollGreater:    ["Roll 2d10, keep one", "Tirar 2D10 y quedarse con uno"],
  pickTreasure:   ["…or pick one", "…o elige uno"],
  giveTo:         ["Give to", "Dar a"],
  stash:          ["Stash", "Almacén"],
  treasures:      ["Treasures", "Tesoros"],
  minorT:         ["minor", "menor"],
  greaterT:       ["greater", "mayor"],
  moveTo:         ["Move to…", "Mover a…"],
  addTreasure:    ["Add a treasure…", "Añadir un tesoro…"],
  improvements:   ["Model improvements", "Mejoras de las miniaturas"],
  improvementsHint: ["Every number with the changes behind it. Ambition changes are undone in the history below; malady changes with the Soul Binder. Campaign limits: AP +1, Move/Violence/Ranged +2, HP +5.",
                   "Cada valor con los cambios que lo forman. Las ambiciones se deshacen en el historial de abajo; las dolencias, con el Remienda Almas. Límites de campaña: PA +1, Movimiento/Violencia/A Distancia +2, HP +5."],
  battleLog:      ["Battle log", "Registro de batallas"],
  date:           ["Date", "Fecha"],
  environment:    ["Environment", "Entorno"],
  mission:        ["Mission", "Misión"],
  omen:           ["Omen", "Augurio"],
  result:         ["Result", "Resultado"],
  win:            ["Win", "Victoria"],
  loss:           ["Loss", "Derrota"],
  draw:           ["Draw", "Empate"],
  obolsGained:    ["Obols gained", "Óbolos ganados"],
  notes:          ["Notes", "Notas"],
  logBattle:      ["Log battle", "Registrar batalla"],
  none:           ["None", "Ninguno"],
  noBattles:      ["No battles yet.", "Aún no hay batallas."],
  // After-battle sequence
  afterBattle:    ["After the battle…", "Tras la batalla…"],
  afterBattleT:   ["After-battle sequence", "Secuencia tras la batalla"],
  battle:         ["Battle", "Batalla"],
  leaderShattered:["The leader was Shattered", "El líder fue Hecho añicos"],
  begin:          ["Begin", "Empezar"],
  back:           ["Back", "Atrás"],
  next:           ["Next", "Siguiente"],
  discard:        ["Discard", "Descartar"],
  discardSequence:["Discard sequence", "Descartar secuencia"],
  confirmDiscard: ["Discard this after-battle sequence? What it already applied stays.",
                   "¿Descartar esta secuencia? Lo que ya se aplicó se mantiene."],
  finish:         ["Finish and log the battle", "Terminar y registrar la batalla"],
  notShattered:   ["The leader wasn't Shattered: nothing to roll.", "El líder no fue Hecho añicos: no hay que tirar."],
  fullHp:         ["All models are restored to full HP.", "Todas las miniaturas recuperan todos sus HP."],
  roll:           ["Roll", "Tirar"],
  orType:         ["or type the die", "o escribe el dado"],
  die:            ["Die", "Dado"],
  cancel:         ["Cancel", "Cancelar"],
  ok:             ["OK", "Aceptar"],
  clear:          ["Clear", "Vaciar"],
  logNew:         ["Log a battle", "Registrar una batalla"],
  apply:          ["Apply", "Aplicar"],
  applied:        ["Applied", "Aplicado"],
  opponentPicks:  ["your opponent picks", "tu rival elige"],
  youPick:        ["you pick", "eliges tú"],
  noMinorOnLeader:["Your leader carries no minor treasure.", "Tu líder no lleva ningún tesoro menor."],
  obolsAdded:     ["obols added", "óbolos añadidos"],
  treasureRolls:  ["minor treasure rolls left", "tiradas de tesoro menor pendientes"],
  rollsLost:      ["take them in step 2 before finishing, or they are lost.", "tómalas en el paso 2 antes de terminar o se perderán."],
  lairIncome:     ["Lair income", "Ingresos de la Guarida"],
  purloiner:      ["Purloiner", "Hurtador"],
  ifUnderMove:    ["if the first die is equal to or lower than its Move", "si el primer dado es igual o menor que su Movimiento"],
  stepMinor:      ["Tick each ambition this battle met.", "Marca cada ambición que se cumplió en esta batalla."],
  stepAmbitions:  ["Complete the ambitions that reached their goal, and apply their rewards.",
                   "Completa las ambiciones que alcanzaron su objetivo y aplica sus recompensas."],
  stepTotal:      ["Every 5 completed ambitions earn a greater treasure.", "Cada 5 ambiciones completadas dan un tesoro mayor."],
  noneOwed:       ["No greater treasure owed.", "No se debe ningún tesoro mayor."],
  markets:        ["Markets", "Mercados"],
  bazaarT:        ["The Bazaar", "El Bazar"],
  nextScenarioT:  ["Next scenario", "Tirar para un nuevo escenario"],
  nextScenarioHint: ["Roll or pick the next battle's environment and mission. The after-battle steps use them.", "Tira o elige el entorno y la misión de la próxima batalla. Los pasos tras la batalla los usan."],
  buyGear:        ["Buy", "Comprar"],
  forModel:       ["for", "para"],
  recruit:        ["Recruit", "Reclutar"],
  sell:           ["Sell", "Vender"],
  soulBinder:     ["Soul Binder", "Remienda Almas"],
  noMaladies:     ["No maladies to remove.", "No hay dolencias que eliminar."],
  tombRobber:     ["Tomb Robber", "Saqueador de Tumbas"],
  tombUsed:       ["Already used by this gathering.", "Este Séquito ya lo ha usado."],
  payTake:        ["Pay and take", "Pagar y quedárselo"],
  decline:        ["Decline", "Rechazar"],
  alchemy:        ["Alchemy Workshop", "Taller de Alquimia"],
  alchemyDone:    ["Bought this time.", "Ya comprado esta vez."],
  maladies:       ["Maladies", "Dolencias"],
  bothAgree:      ["Both players agree to a dread omen", "Ambos jugadores acuerdan un augurio siniestro"],
  rerollOmen:     ["Reroll (Read the Omens)", "Repetir (Leer los Augurios)"],
  afterBattleLead:["When a game ends, run the after-battle steps here. The Bazaar and the next scenario are below, open any time.", "Cuando acabe una partida, sigue aquí los pasos tras la batalla. El Bazar y el próximo escenario están abajo, siempre disponibles."],
  treasuryAndBattle: ["Treasury and next battle", "Tesorería y próxima batalla"],
  ownedCount:     ["owned", "compradas"],
  changesCount:   ["{n} change|{n} changes", "{n} cambio|{n} cambios"],
  battleCount:    ["{n} battle|{n} battles", "{n} batalla|{n} batallas"],
  ofFourActive:   ["of 4 active", "de 4 activas"],
  noTreasures:    ["No treasures yet. Victory rewards and completed ambitions bring them; you can also add or roll one here.",
                   "Aún no hay tesoros. Llegan con las recompensas por la victoria y las ambiciones completadas; también puedes añadir o tirar uno aquí."],
  refundUpgrade:  ["Refund", "Reembolsar"],
  undo:           ["Undo", "Deshacer"],
  undone:         ["Undone", "Deshecho"],
  gatheringDeleted: ["Gathering deleted", "Séquito borrado"],
  skipToContent:  ["Skip to content", "Saltar al contenido"],
  brandHome:      ["Necropolis, home", "Necropolis, inicio"],
  noChangesYet:   ["No campaign changes yet:", "Aún sin cambios de campaña:"],
  stat:           ["Stat", "Atributo"],
  amount:         ["Amount", "Cantidad"],
  // Improvements ledger and history
  manualEntry:    ["Manual change", "Cambio manual"],
  base:           ["Base", "Base"],
  changes:        ["Changes", "Cambios"],
  total:          ["Total", "Total"],
  reason:         ["Reason", "Motivo"],
  addChange:      ["Add change", "Añadir cambio"],
  history:        ["History", "Historial"],
  completedAmbitions: ["Completed ambitions", "Ambiciones completadas"],
  allModels:      ["every model", "todas las miniaturas"],
  bonusTrait:     ["+1 trait", "+1 rasgo"],
  makeActive:     ["Make active", "Activar"],
  inactiveProgress: ["Progress on inactive ambitions", "Progreso de ambiciones inactivas"],
  // Term boxes (K12): the rulebook's one-line meaning of a stat. EN: WIP rules 0.9; ES: official Spanish book.
  termAp:         ["Action Points: what a model spends on its activation to take actions (Move, Attack, Lurk). Each action can be taken several times (p.7).",
                   "Puntos de Acción: lo que una miniatura gasta al activarse para realizar acciones (Moverse, Atacar, Acechar). Cada acción puede realizarse varias veces (p.7)."],
  termMove:       ["Move: the inches a model can move with one Move action. It cannot move through other models (p.8).",
                   "Movimiento: las pulgadas que una miniatura puede moverse con una acción de Moverse. No puede moverse a través de otras miniaturas (p.8)."],
  termViolence:   ["Violence: the number a melee attack die must equal or beat to be a hit. A lower die is a glance (p.9).",
                   "Violencia: el número que debe igualar o superar un dado de ataque cuerpo a cuerpo para ser un impacto. Un dado menor es un roce (p.9)."],
  termRanged:     ["Ranged: the number a ranged attack die must equal or beat to be a hit. A lower die is a glance (p.9).",
                   "A Distancia: el número que debe igualar o superar un dado de ataque a distancia para ser un impacto. Un dado menor es un roce (p.9)."],
  termHp:         ["HP: the damage a model can take. Each attack subtracts its total damage, after armour, from the target's HP (p.9).",
                   "HP: el daño que una miniatura puede recibir. Cada ataque resta su daño total, tras la armadura, de los HP del objetivo (p.9)."],
  termDamage:     ["Damage {g} / {h}: a glance deals {g}, a hit deals {h}. Add the damage of every die, then subtract the target's armour, to a minimum of 1 (p.9).",
                   "Daño {g} / {h}: un roce causa {g}, un impacto causa {h}. Suma el daño de todos los dados y resta la armadura del objetivo, hasta un mínimo de 1 (p.9)."],
  showTerm:       ["What is {name}?", "¿Qué es {name}?"],
  hideTerm:       ["Hide: {name}", "Ocultar: {name}"],
  kindCost:       ["{name} · {kind}, {n} obols", "{name} · {kind}, {n} óbolos"],
  kindFree:       ["{name} · {kind}", "{name} · {kind}"],
  ap:             ["AP", "PA"],
  move:           ["Move", "Movimiento"],
  violence:       ["Violence", "Violencia"],
  ranged:         ["Ranged", "A Distancia"],
  hp:             ["HP", "HP"],
  // Errors campaign.js throws (`err.code`), for the UI to show.
  invalidDie:     ["Enter each die as a whole number from 1 to 10.", "Introduce cada dado como un número entero del 1 al 10."],
  weaponLocked:   ["This model must keep this weapon: it can't take a free one instead. Add another weapon to replace it.",
                   "Esta miniatura debe conservar esta arma: no puede llevar una gratuita en su lugar. Añade otra arma para sustituirla."],
  // Removing a trait once the campaign has started (p. 17).
  removeTraitNote: ["Once traits are taken they cannot be removed or sold (p. 17). Remove it anyway?",
                    "Una vez elegidos, los rasgos no se pueden quitar ni vender (p. 17). ¿Quitarlo de todos modos?"],
  removeAnyway:   ["Remove anyway", "Quitar de todos modos"],
  // Deploying a sellsword (p. 74).
  deployPayTitle: ["Pay to deploy your sellsword?", "¿Pagar para desplegar a tu mercenario?"],
  deployPayNote:  ["{names}: each time a sellsword is deployed an additional cost must be paid (p. 74). Nothing is charged unless you choose to pay.",
                   "{names}: cada vez que se despliega un mercenario debe pagarse un coste adicional (p. 74). No se cobra nada si no eliges pagar."],
  deployPay:      ["Pay {n} obols to deploy", "Pagar {n} óbolos por desplegar"],
  deployNoPay:    ["Log without paying", "Registrar sin pagar"],
  deployDueNote:  ["{names}: {n} obols to deploy (p. 74). You'll be asked whether to pay when the battle is logged.",
                   "{names}: {n} óbolos por desplegar (p. 74). Se te preguntará si quieres pagar al registrar la batalla."],
  deployWaived:   ["{names}: no cost to deploy, because your opponent's deployment limit is 100+ higher (p. 74).",
                   "{names}: desplegar no cuesta nada, porque el límite de despliegue de tu rival es 100+ mayor (p. 74)."],
  "tx-deploy":    ["Deployed", "Desplegado"],
  // Checks before an action, and why one didn't happen
  chooseStatFirst:["Choose Move, Violence or Ranged first.", "Elige primero Movimiento, Violencia o A Distancia."],
  chooseRewardFirst: ["Choose who gets the reward first.", "Elige primero quién recibe la recompensa."],
  actionFailed:   ["That could not be done. Nothing was changed; try again.", "No se ha podido hacer. No se ha cambiado nada; inténtalo de nuevo."],
  // After-battle steps on a phone
  stepOf:         ["Step {n} of {total}: {name}", "Paso {n} de {total}: {name}"],
  afterBattleSteps: ["After-battle steps", "Pasos tras la batalla"],
  // Names for fields that show no label
  itemToBuy:      ["Item to buy", "Objeto a comprar"],
  buyFor:         ["Buy for", "Comprar para"],
  minionToRecruit:["Minion to recruit", "Secuaz a reclutar"],
  treasureFor:    ["Give {item} to", "Dar {item} a"],
  // Import
  backupReplacedDraft: ["Its unsaved changes on this device were replaced by the backup.",
                        "Sus cambios sin guardar en este dispositivo se han sustituido por la copia."],
  replaceSavedAsk: ['"{name}" is already saved on this device with its campaign (battles, treasury). Replace it with this one, or import this one as a copy?',
                    "«{name}» ya está guardado en este dispositivo con su campaña (batallas, tesoro). ¿Sustituirlo por este o importar este como copia?"],
  replaceBtn:     ["Replace", "Sustituir"],
  importCopyBtn:  ["Import as a copy", "Importar como copia"],
  copyOfName:     ["{name} (copy)", "{name} (copia)"],
  sharedOpenAsk:  ['Someone shared the gathering "{name}" ({n} models). Save a copy on this device?',
                   "Han compartido el Séquito «{name}» ({n} miniaturas). ¿Guardar una copia en este dispositivo?"],
  sharedSaveBtn:  ["Save a copy", "Guardar una copia"],
  sharedBad:      ["That share link is damaged or not a gathering.", "Ese enlace está dañado o no es un Séquito."],
  backupCopied:   ['Imported the backup "{name}" as a copy.', "Copia de seguridad «{name}» importada como copia."],
  copyShare:      ["Copy share link", "Copiar enlace para compartir"],
  shareCopied:    ["Share link copied: it carries names and campaign.", "Enlace copiado: lleva los nombres y la campaña."],
  notAGathering:  ["That JSON isn't a gathering: expected an object with a covenant and models.",
                   "Ese JSON no es un Séquito: se esperaba un objeto con un Pacto y miniaturas."],
};

/** A row key's card name in the given language. */
/** One line telling the player which models changed keyword after a covenant change. */
export function describeAffinityChanges(changes, catalog, lang = "en") {
  const es = lang === "es";
  const cap = (a) => a ? (ROSTER[a]?.[lang] ?? a.charAt(0).toUpperCase() + a.slice(1)) : (es ? "ninguna" : "none");
  const parts = changes.map(c => {
    const stats = Object.entries(c.stats || {}).map(([k, [x, y]]) => `${label(k, lang)} ${x} → ${y}`).join(", ");
    return `${itemName(catalog, c.profile, lang)}: ${cap(c.from)} → ${cap(c.to)}` +
      (stats ? ` (${stats})` : "") + (c.manaMoved ? (es ? ", maná movido" : ", mana moved") : "");
  });
  return `${es ? "El pacto cambió la palabra clave de" : "The covenant changed the keyword of"} ${parts.join("; ")}. ${es ? "Puedes deshacerlo." : "You can undo it."}`;
}

export function itemName(catalog, key, lang) {
  const row = catalog.row(key);
  if (!row) return key || "?";
  return pickField(row, "name", lang) || row.name || key;
}

/** A keyword ("Blood", "Beast") in the given language. */
export function keyword(k, lang) {
  if (lang !== "es") return k;
  const aff = String(k).toLowerCase();
  if (UI[aff]) return UI[aff][1];
  return LABELS[k] || { Beast: "Bestia", Husk: "Cáscara", Remnant: "Remanente", Fly: "Volar",
                        Colossal: "Colosal", Familiar: "Familiar" }[k] || k;
}

const list = (xs, lang) => xs.join(lang === "es" ? " o " : " or ");

/** Why `covenantAllows` refused a type, as a short line for a disabled option. */
export function covenantReason(code, cov, catalog, lang = "en") {
  const es = lang === "es";
  const or = es ? " o " : " or ";
  const all = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")}${or}${xs.at(-1)}` : xs[0]);
  if (code === "covenant-leader-type") {
    const t = all((cov.leader_types || []).map(k => itemName(catalog, k, lang)));
    return es ? `Este pacto requiere un líder: ${t}` : `${itemName(catalog, cov.key, lang)} needs a ${t} leader`;
  }
  const k = all((cov.keywords_any || []).map(x => keyword(x, lang)));
  return es ? `Este pacto solo admite miniaturas con ${k}` : `${itemName(catalog, cov.key, lang)} only allows ${k} models`;
}

/**
 * A rule problem from rules.js as one sentence.
 * @param {{code, item?, params?}} w
 */
/** The requirement of a trait the model fails, in words. */
function need(p, lang) {
  const es = lang === "es", out = [], arr = (x) => [].concat(x || []);
  if (arr(p.keywords).length) out.push(list(arr(p.keywords).map(k => keyword(k, lang)), lang));
  if (arr(p.affinity).length) out.push(list(arr(p.affinity).map(k => keyword(k, lang)), lang));
  if (p.notLeader) out.push(es ? "no ser un líder" : "a model that is not a leader");
  return out.join(es ? " y " : " and ") || (es ? "otro requisito" : "another requirement");
}

export function describe(w, catalog, lang = "en") {
  const es = lang === "es";
  const p = w.params || {};
  const item = w.item ? itemName(catalog, w.item, lang) : "";
  const stat = p.stat ? label(p.stat, lang) : "";
  switch (w.code) {
    case "unknown-item":        return es ? `${item} no está en la biblioteca de cartas. Revisa el nombre o quítalo.` : `${item} isn't in the card library. Check the spelling or remove it.`;
    case "no-covenant":         return es ? "Elige un pacto." : "Choose a covenant.";
    case "no-leader":           return es ? "El Séquito necesita un líder." : "The gathering needs a leader.";
    case "multiple-leaders":    return es ? `Solo puede haber un líder (hay ${p.count}).` : `Only one leader allowed (there are ${p.count}).`;
    case "affinity-missing":    return es ? "Elige una palabra clave: Sangre, Hueso o Plasma." : "Choose a keyword: Blood, Bone or Plasm.";
    case "affinity-not-allowed":return es ? `Esta miniatura no puede elegir ${label(p.affinity, lang)}.` : `This model can't choose ${label(p.affinity, lang)}.`;
    case "duplicate-trait":     return es ? `${item} está repetido.` : `${item} is taken twice.`;
    case "trait-requirement":   return es ? `${item} requiere ${need(p, lang)}, y esta miniatura no lo cumple.` : `${item} needs ${need(p, lang)}, and this model doesn't meet that.`;
    case "improvement-cap":     return es ? `${stat} supera su límite de mejora (+${p.max}).` : `${stat} is improved past its limit (+${p.max}).`;
    case "forbidden-item":      return es ? `Esta miniatura no puede llevar ${item}.` : `This model can't take ${item}.`;
    case "weapon-not-allowed":  return es ? `Esta miniatura no puede usar ${item}.` : `This model can't use ${item}.`;
    case "too-many-hands":      return es ? `Necesita ${p.hands} manos; una miniatura tiene 2.` : `Needs ${p.hands} hands; a model has 2.`;
    case "multiple-armour":     return es ? "Solo puede llevar una armadura." : "Only one suit of armour.";
    case "multiple-shields":    return es ? "Solo puede llevar un escudo." : "Only one shield.";
    case "too-much-equipment":  return es ? `Solo ${p.max} ${p.max === 1 ? "pieza" : "piezas"} de equipo misceláneo.` : `Only ${p.max} ${p.max === 1 ? "piece" : "pieces"} of miscellaneous equipment.`;
    case "too-many-traits":     return es ? `${p.count} ${p.count === 1 ? "rasgo" : "rasgos"}; el máximo es ${p.max}.` : `${p.count} ${p.count === 1 ? "trait" : "traits"}; the most is ${p.max}.`;
    case "basic-trait-count":   return es ? `El líder tiene ${p.count} ${p.count === 1 ? "rasgo básico" : "rasgos básicos"} de líder; debe tener exactamente 1.` : `The leader has ${p.count} basic leader ${p.count === 1 ? "trait" : "traits"}; it needs exactly 1.`;
    case "spell-count":         return es ? `${p.count} ${p.count === 1 ? "hechizo" : "hechizos"}; le ${p.allowed === 1 ? "corresponde" : "corresponden"} ${p.allowed}.`
                                          : `${p.count} ${p.count === 1 ? "spell" : "spells"}; it should have ${p.allowed}.`;
    case "stat-capped":         return es ? `Este tipo de líder no puede pasar de ${p.max} ${p.what === "mana" ? "puntos de maná" : "hechizos"}: lo que sobra se pierde.`
                                          : `This leader type is capped at ${p.max} ${p.what === "mana" ? "mana points" : "spells"}; the extra is lost.`;
    case "summon-missing":      return es ? "Este líder no conoce Invocación. Añádela." : "This leader doesn't know Summon. Add it.";
    case "mana-split":          return es ? (p.count < p.allowed ? `${p.count} de ${p.allowed} puntos de maná asignados. Asigna ${p.allowed - p.count} más.` : `${p.count} de ${p.allowed} puntos de maná asignados. Quita ${p.count - p.allowed}.`) : (p.count < p.allowed ? `${p.count} of ${p.allowed} mana points assigned. Assign ${p.allowed - p.count} more.` : `${p.count} of ${p.allowed} mana points assigned. Remove ${p.count - p.allowed}.`);
    case "spells-on-minion":    return es ? "Solo los líderes conocen hechizos." : "Only leaders know spells.";
    case "covenant-keyword":    return es ? `Este pacto solo admite miniaturas con ${list((p.needs || []).map(k => keyword(k, lang)), lang)}.`
                                          : `This covenant only allows models with ${list(p.needs || [], lang)}.`;
    case "covenant-leader-type":return es ? `El líder de este pacto debe ser ${list((p.types || []).map(k => itemName(catalog, k, lang)), lang)}.`
                                          : `This covenant's leader must be a ${list((p.types || []).map(k => itemName(catalog, k, lang)), lang)}.`;
    case "covenant-spell-school": return es ? `${item}: este pacto empieza solo con hechizos de Nigromancia.` : `${item}: this covenant starts with Necromancy spells only.`;
    case "covenant-leader-trait-missing": return es ? `Al líder le falta el rasgo del pacto, ${item}.` : `The leader is missing the covenant's trait, ${item}.`;
    case "unique-model":        return es ? `Solo puede haber 1 ${item} por Séquito.` : `Only 1 ${item} per gathering.`;
    case "unique-trait":        return es ? `Solo una miniatura puede tener ${item}.` : `Only one model may take ${item}.`;
    case "covenant-traits":     return es ? `${p.count} ${p.count === 1 ? "rasgo" : "rasgos"} de pacto o de No Muertos Miserables; ${p.allowed === 1 ? "se permite" : "se permiten"} ${p.allowed}.`
                                          : `${p.count} covenant or Wretched Undead ${p.count === 1 ? "trait" : "traits"}; ${p.allowed} allowed.`;
    case "over-budget":         return es ? `${p.total} óbolos gastados de los ${p.budget} de la primera creación. Si el Séquito ya está creado, empieza su campaña.`
                                          : `${p.total} obols spent of the ${p.budget} for the first build. If the gathering is already built, start its campaign.`;
    case "over-deployment":     return es ? `${p.total} óbolos desplegados; el límite es ${p.limit}.` : `${p.total} obols deployed; the deployment limit is ${p.limit}.`;
    case "too-many-treasures":  return es ? `${p.count} ${p.count === 1 ? "tesoro" : "tesoros"} ${p.kind === "greater" ? (p.count === 1 ? "mayor" : "mayores") : (p.count === 1 ? "menor" : "menores")}; puede llevar ${p.max}.`
                                          : `${p.count} ${p.kind} ${p.count === 1 ? "treasure" : "treasures"}; it can carry ${p.max}.`;
    case "duplicate-greater":   return es ? "Los tesoros mayores que lleve un líder deben ser distintos." : "A leader's greater treasures must be different.";
    case "deployment-cap":      return es ? `Límite de despliegue ${p.limit}; el máximo es ${p.max}.` : `Deployment limit ${p.limit}; the most it can reach is ${p.max}.`;
    case "too-many-sellswords": return es ? `${p.count} ${p.count === 1 ? "mercenario desplegado" : "mercenarios desplegados"}; solo se permite 1 por escenario.` : `${p.count} ${p.count === 1 ? "sellsword" : "sellswords"} deployed; only 1 per scenario.`;
    case "treasury-negative":   return es ? `La tesorería está en ${p.treasury} óbolos. Vende algo o deshaz una compra para volver a 0 o más.`
                                          : `The treasury is at ${p.treasury} obols. Sell something or undo a purchase to get back to 0 or more.`;
    case "duplicate-upgrade":   return es ? `${item} solo puede comprarse una vez.` : `${item} can only be bought once.`;
    case "channel-spell-missing": return es ? `El líder ya no conoce ${item}, el hechizo con +1 a canalizar.`
                                          : `The leader no longer knows ${item}, the spell with +1 to channel.`;
    case "too-many-ambitions":  return es ? `${p.count} ${p.count === 1 ? "ambición activa" : "ambiciones activas"}; el máximo es 4.` : `${p.count} active ${p.count === 1 ? "ambition" : "ambitions"}; the most is 4.`;
    case "too-many-weapons":    return es ? `${p.count} ${p.count === 1 ? "arma" : "armas"}; puede llevar ${p.max}.` : `${p.count} ${p.count === 1 ? "weapon" : "weapons"}; it can have ${p.max}.`;
    case "apprentice-spell":    return es ? `${item}: un Aprendiz solo conoce un hechizo que también conozca el líder.`
                                          : `${item}: an Apprentice only knows a spell the leader also knows.`;
    case "foreign-covenant-trait": return es ? `${item} no pertenece al Pacto de este Séquito.` : `${item} isn't this gathering's covenant trait.`;
    default:
      // A code with no sentence yet: say something useful, keep the code for debugging.
      console.warn(`No message for problem "${w.code}"`);
      return es ? "Algo de esta miniatura no cumple las reglas." : "Something about this model breaks the rules.";
  }
}

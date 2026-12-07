/**
 * Interface words that are new in web-next, in English and Spanish. Every
 * other word comes from the engine's builder/messages.js through `t()`, so
 * game terms stay the official book terms in both languages.
 *
 * A value written "one|other" is a count: read it with `tn()`.
 */
import { label, fill } from "../../web/js/builder/messages.js";
import { state } from "../../web/js/state.js";

const W = {
  brand:          ["Necropolis", "Necropolis"],
  gatherings:     ["Gatherings", "Séquitos"],
  cards:          ["Cards", "Cartas"],
  menu:           ["Menu", "Menú"],
  build:          ["Build", "Construir"],
  campaign:       ["Campaign", "Campaña"],
  play:           ["Play", "Jugar"],
  roster:         ["Roster", "Hoja"],
  fineprint:      ["A fan-made companion for <b>Necropolis: A Diorama Skirmish Game</b> by Peter Vigors. Card art and rules text from the WIP v0.9 rulebook, for personal reference only. Not affiliated with Owl Shield Games.", "Un acompañante hecho por aficionados para <b>Necropolis: A Diorama Skirmish Game</b>, de Peter Vigors. Arte y reglas de la versión WIP v0.9 del libro, solo para consulta personal. Sin afiliación con Owl Shield Games."],
  viewsLabel:     ["Gathering views", "Vistas del Séquito"],
  mainNav:        ["Main", "Principal"],
  deployedOfLimit:["deployed", "desplegado"],
  treasuryUnit:   ["treasury", "tesorería"],
  statBase:       ["Base", "Base"],
  statNoSources:  ["Nothing changes it.", "Nada la cambia."],
  lockedWeapon:   ["Locked: the model keeps this weapon", "Fijo: la miniatura conserva esta arma"],
  lockedLeaderTrait: ["Locked: the covenant's leader trait", "Fijo: el rasgo de líder del pacto"],
  removeTraitTitle: ["Remove {item}?", "¿Quitar {item}?"],
  pinHere:        ["Pin to compare", "Fijar para comparar"],
  pinned:         ["Pinned", "Fijada"],
  obolsLeft:      ["{n} left", "quedan {n}"],
  obolsOver:      ["{n} over", "{n} de más"],
  obolsLeftN:     ["{n} obols left", "quedan {n} óbolos"],
  obolsOverN:     ["{n} obols over", "{n} óbolos de más"],
  obolsOverBudget:["Over the build limit by {n} obols. Remove something or start the campaign.", "Te pasas del límite en {n} óbolos. Quita algo o empieza la campaña."],
  modelsN:        ["1 model|{n} models", "1 miniatura|{n} miniaturas"],
  anyKeyword:     ["Any keyword, two traits", "Cualquier palabra clave, dos rasgos"],
  overNote:       ["Rows in red go past the {n}-obol limit.", "Las filas en rojo pasan del límite de {n} óbolos."],
  rowOver:        ["Over the limit", "Pasa del límite"],
  problemsN:      ["1 problem|{n} problems", "1 problema|{n} problemas"],
  valid:          ["Valid", "Válido"],
  goTo:           ["Go to it", "Ir"],
  noUndo:         ["Nothing to undo", "Nada que deshacer"],
  undoneWhat:     ["Undone.", "Deshecho."],
  editGathering:  ["Edit gathering", "Editar Séquito"],
  openGatherings: ["Gatherings", "Séquitos"],
  unnamed:        ["Untitled gathering", "Séquito sin nombre"],
  nameLabel:      ["Name", "Nombre"],
  namePh:         ["Name your gathering", "Pon nombre a tu Séquito"],
  noCovenant:     ["No covenant", "Sin pacto"],
  addModelBtn:    ["Add a model", "Añadir una miniatura"],
  addLeaderBtn:   ["Add your leader", "Añadir tu líder"],
  addTo:          ["Add {what} to {model}", "Añadir {what} a {model}"],
  chooseType:     ["Type of {model}", "Tipo de {model}"],
  chooseKeyword:  ["Keyword of {model}", "Palabra clave de {model}"],
  chooseModel:    ["Add a model", "Añadir una miniatura"],
  chooseLeader:   ["Choose your leader", "Elige tu líder"],
  wTrait:         ["a trait", "un rasgo"],
  wSpell:         ["a spell", "un hechizo"],
  wWeapon:        ["a weapon", "un arma"],
  wArmour:        ["armour", "armadura"],
  wEquipment:     ["equipment", "equipo"],
  addTraitBtn:    ["Add trait", "Añadir rasgo"],
  addSpellBtn:    ["Add spell", "Añadir hechizo"],
  addWeaponBtn:   ["Add weapon", "Añadir arma"],
  addArmourBtn:   ["Add armour", "Añadir armadura"],
  addEquipBtn:    ["Add equipment", "Añadir equipo"],
  typeLabel:      ["Type", "Tipo"],
  keywordLabel:   ["Keyword", "Palabra clave"],
  noKeyword:      ["None", "Ninguna"],
  obolsN:         ["{n}\u00a0obols", "{n}\u00a0óbolos"],
  plusObols:      ["+{n} obols", "+{n} óbolos"],
  minusObols:     ["−{n} obols", "−{n} óbolos"],
  pickRowShort:   ["Choose a row", "Elige una fila"],
  overBy:         ["over the limit by {n} obols", "supera el límite en {n} óbolos"],
  nowLabel:       ["{name} now", "{name} ahora"],
  noCost:         ["no change", "sin cambio"],
  modelMenu:      ["More for {model}", "Más para {model}"],
  expand:         ["Open {model}", "Abrir {model}"],
  collapse:       ["Fold {model}", "Plegar {model}"],
  foldAll:        ["Fold all", "Plegar todo"],
  openAll:        ["Open all", "Abrir todo"],
  removeItem:     ["Remove {item}", "Quitar {item}"],
  searchPh:       ["Search names and rules", "Buscar nombres y reglas"],
  countOf:        ["{n} of {total}", "{n} de {total}"],
  all:            ["All", "Todo"],
  wouldBreak:     ["Would break a rule", "Rompería una regla"],
  previewOf:      ["If you add {name}", "Si añades {name}"],
  totalNow:       ["Total", "Total"],
  newProblems:    ["New problem", "Problema nuevo"],
  fixes:          ["This fixes", "Esto arregla"],
  confirmAdd:     ["Add {name}", "Añadir {name}"],
  addAnyway:      ["Add anyway", "Añadir igualmente"],
  confirmUse:     ["Use {name}", "Usar {name}"],
  pickRow:        ["Choose a row to see what it changes.", "Elige una fila para ver qué cambia."],
  current:        ["current", "actual"],
  statsChange:    ["Stats", "Atributos"],
  firstLine:      ["Build, campaign and print gatherings for Necropolis, the diorama skirmish game.",
                   "Crea, lleva en campaña e imprime Séquitos para Necropolis, el juego de escaramuzas en diorama."],
  newTitle:       ["New gathering", "Nuevo Séquito"],
  chooseCovenant: ["Covenant", "Pacto"],
  optional:       ["optional", "opcional"],
  orSample:       ["Or open the sample gathering", "O abre el Séquito de ejemplo"],
  importLink:     ["Import a file or link", "Importar un archivo o enlace"],
  emptyList:      ["No models yet. Start with your leader.", "Aún no hay miniaturas. Empieza por tu líder."],
  saved:          ["Saved", "Guardado"],
  stashTitle:     ["Stash", "Almacén"],
  givenTo:        ["Give to…", "Dar a…"],
  sources:        ["Where it comes from", "De dónde sale"],
  base:           ["base", "base"],
  noneShort:      ["none", "no"],
  openG:          ["Open", "Abrir"],
  deletedG:       ["Deleted {name}", "Borrado {name}"],
  reserve:        ["in reserve", "en reserva"],
  kind:           ["Kind", "Tipo"],
  print:          ["Print", "Imprimir"],
  budgetN:        ["{n} obols to build with", "{n} óbolos para construir"],
  sampleName:     ["The Cairn Sample", "El Séquito de ejemplo"],
  shareFiles:     ["Share and files", "Compartir y archivos"],
  shareLinkBtn:   ["Copy share link", "Copiar enlace para compartir"],
  companionBtn:   ["Copy Companion App link", "Copiar enlace de la Companion App"],
  exportBtn:      ["Export Companion JSON", "Exportar JSON de la Companion App"],
  backupBtn:      ["Download backup", "Descargar copia de seguridad"],
  queueCardsBtn:  ["Add its cards to the print queue", "Añadir sus cartas a la cola de impresión"],
  stSyncNote:     ["Sign in to keep your gatherings, printed counts, print queue and preferences in step across devices. Your email and password are sent to {server}; the app never stores your password. Until you sign in, nothing leaves this device.",
                   "Inicia sesión para mantener tus Séquitos, cantidades impresas, cola de impresión y preferencias al día en todos tus dispositivos. Tu correo y contraseña se envían a {server}; la app nunca guarda tu contraseña. Hasta que inicies sesión, nada sale de este dispositivo."],
  later:          ["Coming in the next step of the rebuild.", "Llega en el siguiente paso de la reconstrucción."],
  skip:           ["Skip to content", "Saltar al contenido"],
  keepOpen:       ["Keep the gathering", "Mantener el Séquito"],
};

export const lang = () => state.lang || "en";

/** A screen adds its own words here (one call at the top of its module), so
 *  screens never edit each other's entries. Keys must be new. */
export function addWords(more) {
  for (const k of Object.keys(more)) if (k in W) console.warn(`word ${k} defined twice`);
  Object.assign(W, more);
}

/** One interface word: web-next's own first, then the engine's labels. */
export function t(key, vars) {
  const e = W[key];
  const s = e ? ((lang() === "es" && e[1]) || e[0]) : label(key, lang());
  return vars ? fill(s, vars) : s;
}

/** A count ("one|other"). */
export function tn(key, n, vars = {}) {
  const [one, other = one] = t(key).split("|");
  return fill(n === 1 ? one : other, { n, ...vars });
}

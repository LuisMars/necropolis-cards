/**
 * Every localStorage key the app owns, and whether device sync carries it.
 *
 * tests/sync-keys.test.js scans the sources for "necropolis-...-v<N>" key
 * literals and fails when one is missing here, so a new key has to be
 * classified: synced (name the sync item) or excluded (say why).
 */
export const KEYS = {
  "necropolis-builder-gatherings-v1":   { sync: "gatherings", note: "one doc per gathering; order and current stay per device" },
  "necropolis-builder-drafts-v1":       { sync: "gatherings", note: "the draft rides in its gathering's doc" },
  "necropolis-card-printer-printed-v1": { sync: "printed" },
  "necropolis-card-printer-queue-v1":   { sync: "queue" },
  "necropolis-card-printer-warband-v1": { sync: "warband" },
  "necropolis-card-printer-lang-v1":    { sync: "prefs" },
  "necropolis-ui-theme-v1":            { sync: false, note: "web-next screen theme: light, dark or auto (device)" },
  "necropolis-ui-palette-v56":          { sync: false, note: "retired theme choice; design-palettes.js deletes it on load" },
  "necropolis-ui-roster-skip-v1":       { sync: "prefs" },
  "necropolis-ui-paper-v1":            { sync: false, note: "paper of this device's printer (A4 or Letter)" },
  "necropolis-ui-boxes-v1":            { sync: false, note: "tracking boxes on the printed roster of this device" },
  "necropolis-ui-saveink-v1":          { sync: false, note: "light-ink card printing on this device" },
  "necropolis-ui-route-v1":             { sync: false, note: "which tab this device last showed" },
  "necropolis-builder-fold-v1":         { sync: false, note: "which model cards and lists are folded: interface state of this device, per model uid; never in a gathering, export or link" },
  "necropolis-builder-play-v1":         { sync: false, note: "play mode tally (turn, HP lost, AP spent, activated) per gathering id and model uid: this device only, never in a gathering" },
  "necropolis-sync-v1":                 { sync: false, note: "sync's own bookkeeping (user name, revisions)" },
  "necropolis-sync-backups-v1":         { sync: false, note: "local copies of data a sync replaced" },
};

export const LS = {
  gatherings: "necropolis-builder-gatherings-v1",
  drafts: "necropolis-builder-drafts-v1",
  printed: "necropolis-card-printer-printed-v1",
  queue: "necropolis-card-printer-queue-v1",
  warband: "necropolis-card-printer-warband-v1",
  lang: "necropolis-card-printer-lang-v1",
  paper: "necropolis-ui-paper-v1",
  rosterBoxes: "necropolis-ui-boxes-v1",
  saveInk: "necropolis-ui-saveink-v1",
  palette: "necropolis-ui-palette-v56",
  rosterSkip: "necropolis-ui-roster-skip-v1",
  fold: "necropolis-builder-fold-v1",
  play: "necropolis-builder-play-v1",
  meta: "necropolis-sync-v1",
  backups: "necropolis-sync-backups-v1",
};

/* Necropolis has one theme, Vellum (light). The old theme choice is gone:
 * delete whatever an earlier version stored. Runs in <head>. */
(() => {
  "use strict";
  try { localStorage.removeItem("necropolis-ui-palette-v56"); } catch (_) {}
})();

/** campaign screen: see docs/rebuild/BRIEF.md. Exports render(c), actions, inputs (and optionally head(c), after(c)). */
import { esc } from "../ui.js";
import { t } from "../words.js";

export function render(c) {
  return `<p class="muted">${esc(t("later"))}</p>`;
}
export const actions = {};
export const inputs = {};

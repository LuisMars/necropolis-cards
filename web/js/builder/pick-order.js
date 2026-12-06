/**
 * Picker helpers with no DOM: which rows come first, and the one line that
 * says what adding the highlighted row would change.
 */

import { label, fill } from "./messages.js";

/** Split rows into those that break no rule (first) and those that would. */
export function splitByRule(rows, valueOf, why) {
  const legal = [], breaking = [];
  for (const r of rows) (why.get(valueOf(r)) ? breaking : legal).push(r);
  return { legal, breaking };
}

/**
 * "+20 obols. Total 120. Breaks a rule: …" for a trial result
 * { delta, total, reason }; "" when there is none.
 */
export function effectLine(fx, lang = "en") {
  if (!fx) return "";
  const L = (k) => label(k, lang);
  const d = Number(fx.delta) || 0;
  const cost = d === 0 ? L("effectNoCost")
    : fill(L(d > 0 ? "effectPlus" : "effectMinus"), { n: Math.abs(d) });
  const tail = fx.reason ? fill(L("effectBreaks"), { why: fx.reason }) : L("effectLegal");
  return `${cost} ${fill(L("effectTotal"), { total: fx.total })} ${tail}`;
}

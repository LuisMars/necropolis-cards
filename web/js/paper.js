/**
 * Paper for the card sheets (pure, no DOM): A4 or US Letter.
 * The 3 x 3 grid of 63 x 88 mm cards is 189 x 264 mm butted and 197 x 272 mm
 * with the 4 mm cut gap, so both layouts fit Letter (215.9 x 279.4 mm) and
 * nothing has to be forced off. The grid is centred on the sheet.
 */
export const PAPERS = {
  a4:     { w: 210,   h: 297,   css: "A4 portrait" },
  letter: { w: 215.9, h: 279.4, css: "letter portrait" },
};
export const CARD = { w: 63, h: 88, gap: 4 };

/** Roster Sheet and List page heights in mm: the page, the Sheet's text body
 *  (page minus 29 mm of margin and page number) and the List's usable height
 *  (page minus 47 mm). A4 gives the long-standing 297 / 268 / 250. */
export function pageMm(paper) {
  const p = PAPERS[normPaper(paper)];
  return { w: p.w, h: p.h, body: Math.round((p.h - 29) * 10) / 10, list: Math.round((p.h - 47) * 10) / 10 };
}

export const normPaper = (p) => (p in PAPERS ? p : "a4");

/** Margin left on each side of the card grid, in mm. */
export function gridMargins(paper, cutGap) {
  const p = PAPERS[normPaper(paper)], g = cutGap ? CARD.gap : 0;
  return {
    x: (p.w - (3 * CARD.w + 2 * g)) / 2,
    y: (p.h - (3 * CARD.h + 2 * g)) / 2,
  };
}

/** True when the grid fits the paper (no negative margin). */
export function gridFits(paper, cutGap) {
  const m = gridMargins(paper, cutGap);
  return m.x >= 0 && m.y >= 0;
}

/** The @page rule for the paper. */
export const pageRule = (paper) => `@page { size: ${PAPERS[normPaper(paper)].css}; margin: 0; }`;

/**
 * Light-ink card (pure, no DOM): the same card without the ink-heavy art for
 * home printing. Drops the splotches, the faded watermark and the banner
 * splash; the title turns black so it still reads on white paper. Text, thin
 * rules and the stat frame stay, and the gothic title font is kept.
 */
const BANNER_IMG = /<image\b[^>]*img-029-048[^>]*\/>/g;
const WATERMARK_IMG = /<image\b[^>]*img-(?:014-024|032-056|058-098)[^>]*\/>/g;
const SPLOTCH_IMG = /<image\b[^>]*-rgba\.png[^>]*\/>/g;

export function lightInk(svg) {
  return svg
    .replace(BANNER_IMG, "")
    .replace(WATERMARK_IMG, "")
    .replace(SPLOTCH_IMG, "")
    // White-on-splash banner title becomes black-on-paper.
    .replace(/(\.banner-title\s*\{[^}]*?fill:\s*)#fff(?:fff)?/i, "$1#000000");
}

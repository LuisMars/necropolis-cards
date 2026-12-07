/**
 * Load the bundled woff2 subsets before the first card renders (replaces web/js/fonts.js,
 * which fetched the full 2.5 MB of TTFs). Same family names as css/app.css section 2, so
 * inline card SVG and the UI share one set of faces; build_fonts.py makes the files.
 */
const FONTS = [
  ["JSL Blackletter", "JBLACK", {}],
  ["Alegreya", "Alegreya-VF", { weight: "400 900" }],
  ["Alegreya", "Alegreya-Italic-VF", { style: "italic", weight: "400 900" }],
  ["Alegreya SC", "AlegreyaSC-Regular", {}],
  ["Alegreya SC", "AlegreyaSC-Bold", { weight: "bold" }],
  ["Alegreya SC", "AlegreyaSC-Italic", { style: "italic" }],
  ["Alegreya SC", "AlegreyaSC-BoldItalic", { style: "italic", weight: "bold" }],
];

export async function loadFonts() {
  if (!("fonts" in document)) return;
  await Promise.all(FONTS.map(async ([family, file, desc]) => {
    try {
      const ff = new FontFace(family, `url(fonts/${file}.woff2) format("woff2")`, desc);
      document.fonts.add(await ff.load());
    } catch (e) { console.warn("Font failed to load: " + family, e); }
  }));
}

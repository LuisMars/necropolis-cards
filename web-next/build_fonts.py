#!/usr/bin/env python3
"""Subset web/fonts/*.ttf into web-next/fonts/*.woff2 (same family names, see css/app.css s.2).

Coverage: Basic Latin, Latin-1, Latin Extended-A/B, Latin Extended Additional, spacing
modifiers, general punctuation (quotes, dashes, ellipsis, primes), super/subscripts,
currency, letterlike, arrows, math operators, geometric shapes, dingbats (check marks),
so the printed cards (inline SVG, same families) keep every glyph they use.
Layout features are kept, variable axes are kept.

    python3 web-next/build_fonts.py        # needs: pip install --user fonttools brotli
"""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
SRC = HERE.parent / "web" / "fonts"
OUT = HERE / "fonts"
RANGES = [(0x20, 0x24F), (0x2B0, 0x36F), (0x1E00, 0x1EFF), (0x2000, 0x206F), (0x2070, 0x209F),
          (0x20A0, 0x20CF), (0x2100, 0x214F), (0x2190, 0x21FF), (0x2200, 0x22FF),
          (0x25A0, 0x25FF), (0x2600, 0x26FF), (0x2700, 0x27BF), (0xFB00, 0xFB06), (0xFEFF, 0xFEFF)]
UNICODES = [c for a, b in RANGES for c in range(a, b + 1)]

def main():
    OUT.mkdir(exist_ok=True)
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.notdef_outline = True
    opts.name_IDs = ["*"]
    opts.hinting = False
    for src in sorted(SRC.glob("*.[tT][tT][fF]")):
        font = TTFont(src)
        s = subset.Subsetter(opts)
        s.populate(unicodes=UNICODES)
        s.subset(font)
        dst = OUT / (src.stem + ".woff2")
        font.flavor = "woff2"
        font.save(dst)
        print(f"{dst.name}: {src.stat().st_size // 1024} KB -> {dst.stat().st_size // 1024} KB")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Write web-next/sw.js from web-next/sw.template.js (version = content hash of every precached file).

    python3 web-next/build_sw.py

Precache list (URL paths relative to the scope root, as the page requests them):
  - every file in web-next/ (except *.py, sw files, dotfiles);
  - the web/ files the page reads at root URLs through serve.py's fallback
    (data.json, templates/, images/, icons/, favicons, manifest);
  - the web/js engine modules web-next imports, found by following import statements,
    served under "web/js/...".
The old full TTFs are NOT precached (the worker answers them with the woff2 subsets).

CUT-OVER: when web-next replaces web/, fold this into web/bundle.py's
build_service_worker(): precache_files() already walks the whole directory, so the
only changes are (1) drop the "web/" prefix mapping and the import crawl (everything
is one tree), (2) skip fonts/*.ttf|TTF, (3) keep this template's /fonts/*.ttf -> woff2
remap, and (4) call build_fonts.py first so fonts/*.woff2 exist.
"""
import hashlib
import json
import re
from pathlib import Path

NEXT = Path(__file__).resolve().parent
WEB = NEXT.parent / "web"
SKIP_NAMES = {"sw.js", "sw.template.js", "README.md", "serve.py", "CNAME"}
WEB_ROOT_SKIP = SKIP_NAMES | {"index.html", "styles.css", "select.css", "design-palettes.css", "design-v5.css",
                              "design-reference.html", "select-demo.html", "style-tile.html", "sw-kill.template.js",
                              "bundle.py", "watch.py"}
IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)["']([^"']+\.js)["']""")


def walk(base: Path, skip):
    for p in sorted(base.rglob("*")):
        rel = p.relative_to(base)
        if not p.is_file() or any(x.startswith(".") or x == "__pycache__" for x in rel.parts):
            continue
        if p.suffix == ".py" or p.name in skip:
            continue
        yield rel


def engine_modules() -> list[str]:
    """web/js files reachable from web-next/js through relative imports (paths relative to web/)."""
    seen: set[Path] = set()
    todo = list((NEXT / "js").rglob("*.js"))
    while todo:
        f = todo.pop()
        for spec in IMPORT.findall(f.read_text(encoding="utf-8", errors="ignore")):
            if not spec.startswith("."):
                continue
            t = (f.parent / spec).resolve()
            if t.exists() and t not in seen:
                seen.add(t)
                todo.append(t)
    root = WEB.resolve()
    return sorted(t.relative_to(root).as_posix() for t in seen if root in t.parents)


def precache() -> dict[str, Path]:
    files: dict[str, Path] = {}
    for rel in walk(NEXT, SKIP_NAMES):
        files[rel.as_posix()] = NEXT / rel
    for rel in walk(WEB, WEB_ROOT_SKIP):
        r = rel.as_posix()
        if r.startswith("js/") or r.startswith("fonts/") or r in files:
            continue
        files[r] = WEB / rel
    for r in engine_modules():
        files["web/" + r] = WEB / r
    return dict(sorted(files.items()))


def main():
    files = precache()
    h = hashlib.sha256()
    for name, path in files.items():
        h.update(name.encode() + b"\0" + hashlib.sha256(path.read_bytes()).digest())
    version = h.hexdigest()[:12]
    tpl = (NEXT / "sw.template.js").read_text(encoding="utf-8")
    out = tpl.replace("__VERSION__", version).replace("__PRECACHE__", json.dumps(list(files), indent=2))
    (NEXT / "sw.js").write_text(out, encoding="utf-8")
    size = sum(p.stat().st_size for p in files.values()) / 1e6
    print(f"web-next/sw.js: version {version}, {len(files)} files, {size:.1f} MB")


if __name__ == "__main__":
    main()

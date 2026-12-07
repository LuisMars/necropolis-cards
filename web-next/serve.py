#!/usr/bin/env python3
"""Dev server for web-next.

Serves web-next/ at the root. Anything not found there falls back to web/
(data.json, templates, images, fonts, icons), and /web/... maps to web/ so
the kept engine modules import as "../../web/js/x.js" both on disk and by URL.

    python3 web-next/serve.py [port]   # default 8799
"""
from __future__ import annotations

import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

NEXT = Path(__file__).resolve().parent
WEB = NEXT.parent / "web"
CACHE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".woff", ".woff2", ".ttf", ".otf"}


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def translate_path(self, path):
        p = path.split("?", 1)[0].split("#", 1)[0]
        if p.startswith("/web/"):
            return str(WEB / p[len("/web/"):])
        own = Path(super().translate_path(path))
        if own.exists():
            return str(own)
        return str(WEB / p.lstrip("/"))

    def end_headers(self):
        ext = Path(self.path.split("?", 1)[0]).suffix.lower()
        self.send_header("Cache-Control", "public, max-age=300" if ext in CACHE_EXT else "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8799
    ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(NEXT))).serve_forever()

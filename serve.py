#!/usr/bin/env python3
"""Serve Puffkin locally.

    python3 serve.py            -> http://localhost:8000
    python3 serve.py --port 9000

This is a plain static file server. Puffkin never sends your entries
to it: they are stored in your browser's localStorage. The server only
delivers the website's own files (HTML, CSS, JS, fonts).
"""
import argparse
import functools
import http.server
import os
import posixpath
import socketserver
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))

# Only the website's own files are public. Tests, scripts, docs and dotfiles are not.
PUBLIC_FILES = {"/", "/index.html", "/manifest.webmanifest", "/sw.js"}
PUBLIC_DIRS = ("/css/", "/js/", "/assets/")

SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
        "script-src 'self'; connect-src 'self'; font-src 'self'; manifest-src 'self'; "
        "worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'"
    ),
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "geolocation=(), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cache-Control": "no-cache",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".webmanifest": "application/manifest+json",
        ".woff2": "font/woff2",
        ".svg": "image/svg+xml",
    }

    server_version = "Puffkin"
    sys_version = ""

    def _allowed(self):
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        norm = posixpath.normpath(path)
        if path.endswith("/") and norm != "/":
            return False  # no directory listings
        if norm == "/" or norm in PUBLIC_FILES:
            return True
        parts = norm.split("/")
        if any(p.startswith(".") for p in parts if p):
            return False  # no dotfiles
        return norm.startswith(PUBLIC_DIRS) and ".." not in parts

    def do_GET(self):
        if not self._allowed():
            self.send_error(404, "Not found")
            return
        super().do_GET()

    def do_HEAD(self):
        if not self._allowed():
            self.send_error(404, "Not found")
            return
        super().do_HEAD()

    def list_directory(self, path):
        self.send_error(404, "Not found")
        return None

    def end_headers(self):
        for k, v in SECURITY_HEADERS.items():
            self.send_header(k, v)
        super().end_headers()


def main():
    ap = argparse.ArgumentParser(description="Serve Puffkin locally")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--dir", default=None, help="folder to serve (default: this folder; use dist for the app bundle)")
    args = ap.parse_args()
    folder = ROOT if not args.dir else os.path.realpath(os.path.join(ROOT, args.dir))
    if not folder.startswith(os.path.realpath(ROOT)) or not os.path.isfile(os.path.join(folder, "index.html")):
        sys.exit(f"Can't serve {args.dir!r}: it must be a folder inside the project with an index.html (run npm run build:web first).")
    handler = functools.partial(Handler, directory=folder)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer((args.host, args.port), handler) as httpd:
        print(f"Puffkin is running at http://{'localhost' if args.host == '127.0.0.1' else args.host}:{args.port}")
        print("Your entries stay in your browser — this server only serves the site files.")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nBye!")


if __name__ == "__main__":
    main()

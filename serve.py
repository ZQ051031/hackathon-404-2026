#!/usr/bin/env python3
"""Local preview that behaves like GitHub Pages.

Serves this folder under /hackathon-404-2026/ (the Pages project path) and
answers any missing address with 404.html and a real HTTP 404 status.

    python3 serve.py            # http://localhost:8404/hackathon-404-2026/
    python3 serve.py --port 9000
"""
import argparse
import http.server
import os
from io import BytesIO
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PREFIX = "/hackathon-404-2026"


class PagesHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        if path in ("", "/", PREFIX):
            self.send_response(301)
            self.send_header("Location", PREFIX + "/")
            self.end_headers()
            return None
        if not path.startswith(PREFIX + "/"):
            return self.not_found()
        rel = path[len(PREFIX):]
        fs_path = Path(self.translate_path(rel))
        if fs_path.is_dir():
            fs_path = fs_path / "index.html"
        if not fs_path.is_file() or ROOT not in fs_path.resolve().parents:
            return self.not_found()
        self.path = rel
        return super().send_head()

    def not_found(self):
        body = (ROOT / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return BytesIO(body)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", 8404)))
    args = parser.parse_args()
    server = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), PagesHandler)
    print(f"Lost & Found Department open at http://localhost:{args.port}{PREFIX}/")
    print(f"Try a missing page: http://localhost:{args.port}{PREFIX}/abuot")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

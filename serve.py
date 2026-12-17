"""Local preview: automatically regenerate galleries on refresh, no dependencies."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from urllib.parse import urlsplit, unquote
from threading import Lock
import argparse
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
BUILD_LOCK = Lock()
last_signature = None


def signature():
    """Detect additions, replacements, renames and deletions without reading image bytes."""
    files = [ROOT / 'build.py', ROOT / 'content.json']
    for folder in ('weddings', 'awards'):
        files.extend(p for p in (ROOT / 'images' / folder).rglob('*')
                     if p.is_file() and not p.is_symlink())
    return tuple(sorted((str(p.relative_to(ROOT)), p.stat().st_size, p.stat().st_mtime_ns)
                        for p in files if p.is_file()))


def rebuild(force=False):
    global last_signature
    with BUILD_LOCK:
        current = signature()
        if force or current != last_signature:
            subprocess.run([sys.executable, str(ROOT / 'build.py')], cwd=ROOT, check=True)
            last_signature = current


class PreviewHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path in ('/', '/index.html', '/portfolio.html', '/about.html', '/prices.html', '/contact.html') or (path.startswith('/story-') and path.endswith('.html') and '/' not in path[1:]):
            try:
                rebuild()
            except (OSError, subprocess.CalledProcessError) as exc:
                self.send_error(500, 'Gallery rebuild failed. Check the terminal for details.')
                print(exc, file=sys.stderr)
                return
        super().do_GET()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('port', nargs='?', type=int, default=8000)
    args = parser.parse_args()
    rebuild(force=True)
    handler = partial(PreviewHandler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', args.port), handler) as server:
        print(f'Aunim preview: http://localhost:{args.port}/ (refresh to update albums; Ctrl+C to stop)', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

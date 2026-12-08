"""GAMBIT V7 standalone review live launcher. Serves only localhost; no repo edits."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
import argparse, hashlib, json, os, webbrowser, threading

URL = "https://raw.githubusercontent.com/Iniwura/Gambit/review/live-interface/review-live/update.js"
CACHE = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "GAMBIT-live-review"
PORT = 58920

def valid(p):
    try:
        return (p / "local-squad.mjs").is_file() and (p / "arena.mjs").is_file() and (p / "assets/characters/aether-02.glb").is_file() and "planningoverlay" in (p / "index.html").read_text(encoding="utf-8")
    except OSError:
        return False

def select_root(explicit=None):
    if explicit:
        p = Path(explicit).expanduser().resolve()
        if not valid(p):
            raise SystemExit("Choose the extracted V7 standalone review directory, not the GitHub repository.")
        return p
    config = CACHE / "folder.json"
    if config.is_file():
        try:
            p = Path(json.loads(config.read_text(encoding="utf-8"))["root"])
            if valid(p):
                return p
        except (OSError, ValueError, KeyError):
            pass
    print("Select the extracted V7 folder containing index.html, arena.mjs and assets.", flush=True)
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        chosen = filedialog.askdirectory(title="Select extracted GAMBIT V7 folder", initialdir=str(Path.home() / "Downloads"))
        root.destroy()
    except Exception:
        chosen = input("Full path to extracted V7 folder: ").strip().strip('"')
    if not chosen:
        raise SystemExit("No folder selected.")
    p = Path(chosen).resolve()
    if not valid(p):
        raise SystemExit("This is not a valid V7 folder. Run again and select the folder containing index.html.")
    return p

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", help="Extracted GAMBIT V7 directory")
    args = ap.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    root = select_root(args.root)
    (CACHE / "folder.json").write_text(json.dumps({"root": str(root)}), encoding="utf-8")
    patch = CACHE / "update.js"
    lock = threading.Lock()
    current = {"data": b"", "hash": "", "message": "V7 baseline; no update downloaded"}

    def update():
        with lock:
            try:
                req = Request(URL, headers={"User-Agent": "GAMBIT-review-launcher", "Cache-Control": "no-cache"})
                with urlopen(req, timeout=8) as r:
                    data = r.read(512001)
                if len(data) > 512000 or not data.startswith(b"/* GAMBIT standalone V7 review overlay"):
                    raise ValueError("Unexpected update file")
                data.decode("utf-8")
                if not patch.exists() or patch.read_bytes() != data:
                    tmp = CACHE / "update.tmp"
                    tmp.write_bytes(data)
                    tmp.replace(patch)
                current["message"] = "GitHub review update retrieved"
            except Exception as e:
                current["message"] = "GitHub unavailable; using cached update if present: " + str(e)
            data = patch.read_bytes() if patch.exists() else b""
            current["data"] = data
            current["hash"] = hashlib.sha256(data).hexdigest()[:12] if data else ""
            print(current["message"], current["hash"], flush=True)
            return current.copy()

    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(root), **kw)

        def send_data(self, data, mime):
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            path = urlsplit(self.path).path
            if path in ("/", "/index.html"):
                state = update()
                html = (root / "index.html").read_text(encoding="utf-8")
                if state["data"]:
                    # Classic script is executed before V7's deferred modules.
                    marker = '<script type="module" src="./arena.mjs">'
                    if marker not in html:
                        self.send_error(500, "Unexpected V7 markup")
                        return
                    tag = '<script src="/__gambit_live_update.js?v=' + state["hash"] + '"></script>'
                    html = html.replace(marker, tag + marker, 1)
                else:
                    html = html.replace("</body>", '<div style="position:fixed;bottom:40px;right:12px;z-index:99;background:#15202b;color:white;padding:10px">No live update available; showing original V7.</div></body>', 1)
                return self.send_data(html.encode("utf-8"), "text/html; charset=utf-8")
            if path == "/__gambit_live_update.js":
                with lock:
                    data = current["data"]
                return self.send_data(data, "text/javascript; charset=utf-8")
            return super().do_GET()

    with ThreadingHTTPServer(("127.0.0.1", PORT), Handler) as server:
        url = f"http://127.0.0.1:{PORT}/"
        print("GAMBIT live review:", url, flush=True)
        print("Refresh the same URL to get new interface updates. Keep this window open.", flush=True)
        print("Serving:", root, flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()

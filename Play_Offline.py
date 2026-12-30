"""Open the bundled Heaven Hostel game in a local browser using only Python 3."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

class GameFiles(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".js":"text/javascript",".webmanifest":"application/manifest+json",
                      ".glb":"model/gltf-binary",".webp":"image/webp"}
    def log_message(self,format,*args):
        pass

if __name__=="__main__":
    root=Path(__file__).resolve().parent / "frontend"
    if not (root/"index.html").exists():
        raise SystemExit("Extract the whole game folder first.")
    handler=partial(GameFiles,directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1",8787),handler) as server:
        url="http://127.0.0.1:8787/index.html?local=1"
        print("Heaven Hostel v89",url,flush=True)
        print("Keep this window open while playing. Press Ctrl+C to stop.",flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

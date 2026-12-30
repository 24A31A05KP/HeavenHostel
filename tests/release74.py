"""Validate the Android asset selection and run its local-only entry in Chromium."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import shutil
import tempfile
import threading
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "frontend"
ANDROID = ROOT / "android" / "app"


def verify(dest):
    app = ANDROID / "src/main"
    manifest = ET.parse(app / "AndroidManifest.xml")
    ns = "{http://schemas.android.com/apk/res/android}"
    assert {p.get(ns+"name") for p in manifest.findall("uses-permission")} == {
        "android.permission.INTERNET", "android.permission.ACCESS_NETWORK_STATE"}
    assert any(m.get(ns+"name") == "com.google.android.gms.ads.APPLICATION_ID"
               for m in manifest.findall("application/meta-data"))
    assert (app / "res/drawable-nodpi/hostel.png").read_bytes() == (GAME / "assets/icon-512.png").read_bytes()
    gradle = (ANDROID / "build.gradle").read_text()
    excluded = set(re.findall(r'"([^"]+)"', next(line for line in gradle.splitlines() if 'exclude "' in line)))
    assert excluded == {"js/sw.js"}
    saved = 0
    for f in GAME.rglob("*"):
        if not f.is_file():
            continue
        if f.relative_to(GAME).as_posix() in excluded:
            saved += f.stat().st_size
            continue
        out = dest / f.relative_to(GAME)
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(f, out)
    for f in dest.rglob("*.js"):
        for path in re.findall(r'''(?:from\s*|import\s*\(?\s*)["'](\.{1,2}/[^'"]+\.js)["']''', f.read_text()):
            assert (f.parent / path).is_file(), (f, path)
    web = json.loads((dest / 'manifest.webmanifest').read_text())
    for icon in web['icons']:
        data = (dest / icon['src']).read_bytes()
        assert icon["sizes"] == "x".join(str(int.from_bytes(data[n:n+4], "big")) for n in (16, 20))
    assert (dest / web['start_url']).is_file()
    for model in ("scary_ghost", "ramu_v68"):
        assert (dest / "assets/models" / (model + ".glb")).read_bytes().startswith(b"glTF")
    print("PASS release resources", len(list(f for f in dest.rglob("*") if f.is_file())), "files,", saved, "bytes excluded")


def exercise(dest, executable):
    from playwright.sync_api import sync_playwright
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = functools.partial(Handler, directory=str(dest))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = "http://127.0.0.1:%d" % server.server_port
        browser = pw.chromium.launch(executable_path=executable, args=["--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-accelerated-2d-canvas"])
        page = browser.new_page(viewport={"width": 800, "height": 360}, is_mobile=True, has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda r: errors.append(str(r.status)+" "+r.url) if r.status >= 400 else None)
        def only_local(route):
            if route.request.url.startswith(origin+"/"):
                route.continue_()
            else:
                errors.append(route.request.url)
                route.abort()
        page.route("**/*",only_local)
        try:
            page.goto(origin + "/index.html?touch=1&local=1&native=1", wait_until="domcontentloaded", timeout=120000)
            page.wait_for_function("!!window.__game", polling=250,timeout=120000)
            page.evaluate("""async () => {
                const {menu}=await import('/js/menu.js');
                menu.hooks.onNew();
                window.testFrame=__game.renderer.info.render.frame;
            }""")
            page.wait_for_function("__game.renderer.info.render.frame>testFrame", polling=250, timeout=120000)
            result=page.evaluate("""async () => {
                const {menu}=await import('/js/menu.js');
                const g=__game;
                const ok=document.body.classList.contains("touch") && g.state.mode==="playing";
                window.dispatchEvent(new Event("hh-device-pause"));
                const saved=menu.loadSave();
                const paused=g.state.mode==="paused" && saved && Number.isFinite(saved.x);
                menu.hooks.onResume();
                return [ok,paused,g.state.mode==="playing",g.THREE.REVISION];
            }""")
            assert result == [True,True,True,"180"],result
            assert not errors,errors
            print("PASS local-only launch, WebGL frame, native pause event, checkpoint and resume")
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--chromium")
    parser.add_argument("--assets-only",action="store_true")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        verify(Path(tmp))
        if not args.assets_only:
            exercise(Path(tmp),args.chromium)

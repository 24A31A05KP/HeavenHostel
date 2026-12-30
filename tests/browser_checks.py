"""Run deterministic checks on a disposable browser profile with a local game server."""
import argparse
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

TESTS = Path(__file__).resolve().parent
GAME = TESTS.parent / "frontend"
CASES = ["atrium95","atrium95_touch", "hints94_touch", "verify66", "check66", "story66", "pickup66", "more65", "perf66", "resume67", "drawer67", "drawer67_touch", "ramu68", "encounters69", "graphics70", "graphics70_touch", "sound71", "sound71_touch", "mobile72", "mobile72_touch", "play73", "play73_touch", "progress73", "progress73_touch", "escape74", "escape74_touch", "sound75", "sound75_touch", "lives76", "lives76_touch", "polish77", "polish77_touch", "coordinates81", "coordinates81_touch", "hunter85", "hunter85_touch", "furniture86", "furniture86_touch", "pursuit87", "pursuit87_touch", "night88", "night88_touch","flight89","flight89_touch","final89","final89_touch","routes90","routes90_touch","sprint91","sprint91_touch"]


def check(browser, origin, name):
    touch = name not in ("atrium95", "story66", "pickup66", "resume67", "drawer67", "graphics70", "sound71", "play73", "progress73", "escape74", "sound75", "lives76", "polish77", "coordinates81", "hunter85", "furniture86", "pursuit87", "night88","flight89","final89","routes90","sprint91")
    scale = 3 if name in ("mobile72","mobile72_touch","lives76_touch") else 1
    page = browser.new_page(viewport={"width": 480, "height": 270}, has_touch=touch, is_mobile=touch, device_scale_factor=scale, service_workers="block")
    if name in ("mobile72", "mobile72_touch"):
        cores = 4 if name.endswith("_touch") else 8
        page.add_init_script(f"""
            Object.defineProperty(navigator, "hardwareConcurrency", {{value:{cores}}});
            Object.defineProperty(navigator, "deviceMemory", {{value:{cores}}});
        """)
    if name == "hints94_touch":
        page.add_init_script("""
          window.requests94=[];
          window.HostelAds={postMessage:m=>requests94.push(m)};
        """)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: print(msg.text[:170]) if msg.type == "log" else None)
    # Stepping is driven by each test, keeping the render loop from racing the assertions.
    page.add_init_script("""
        let seed=127;
        Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
        window.requestAnimationFrame=(f)=>{window.nextFrame=f;return 4};
    """)
    main = (GAME / "js" / "main.js").read_text(encoding="utf-8")
    main = main.replace("\nanimate();", "\nwindow.runFrame=animate;")
    page.route("**/js/main.js", lambda req: req.fulfill(body=main, content_type="text/javascript"))
    try:
        page.goto(origin + ("/?touch=1" if touch else "/?touch=0"), wait_until="domcontentloaded")
        page.wait_for_function("!!window.__game", polling=200, timeout=120000)
        page.wait_for_timeout(1950)
        source = (TESTS / "browser" / (name.removesuffix("_touch") + ".js")).read_text(encoding="utf-8")
        if name.startswith(("sound75", "furniture86", "pursuit87", "night88","flight89","final89","routes90","sprint91")):
            # Exercise the first gesture arriving after New Game.
            page.evaluate("""async()=>{document.body.requestPointerLock=()=>{};
                (await import('/js/menu.js')).menu.hooks.onNew()}""")
            if touch:
                page.touchscreen.tap(238, 120)
            else:
                page.keyboard.press("Shift")
        result = page.evaluate(source)
        if name.startswith("lives76"):
            for _ in range(2):
                assert result == "reload"
                page.reload(wait_until="domcontentloaded")
                page.wait_for_function("!!window.__game", polling=200, timeout=120000)
                result = page.evaluate(source)
            assert result == "lives passed"
        if name.startswith("escape74"):
            assert result == "reload after swing"
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("!!window.__game", polling=200, timeout=120000)
            page.wait_for_timeout(1950)
            result = page.evaluate(source)
            assert result == "escape passed"
        if errors:
            raise RuntimeError(errors)
        print(name, result)
    finally:
        page.context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", choices=CASES)
    parser.add_argument("--chromium")
    args = parser.parse_args()
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(GAME))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=args.chromium,args=["--enable-unsafe-swiftshader"])
        try:
            for name in [args.only] if args.only else CASES:
                check(browser, "http://127.0.0.1:" + str(server.server_port), name)
        finally:
            browser.close()
            server.shutdown()

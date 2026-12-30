"""Load from localhost once. Disable networking, reload the page and decode all game sounds."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import threading,functools,argparse
root=Path(__file__).resolve().parents[1]/"frontend"
arg=argparse.ArgumentParser()
arg.add_argument("--chromium")
args=arg.parse_args()
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
with ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(root))) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=args.chromium,args=["--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-accelerated-2d-canvas"])
    page=browser.new_page(viewport={"width":568,"height":320},has_touch=True,is_mobile=True)
    page.set_default_timeout(180000)
    page.on("console",lambda m:print(m.type,m.text[:165]) if m.type in ("error","warning") and "WebGL" not in m.text else None)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("requestfailed",lambda r:print("FAILED",r.url,r.failure))
    page.add_init_script("""window.requestAnimationFrame=()=>1;""")
    origin=f"http://127.0.0.1:{server.server_port}/index.html?local=1&touch=1"
    try:
        page.goto(origin,wait_until="domcontentloaded")
        page.wait_for_function("!!window.__game",polling=200)
        print("Game initialized")
        page.wait_for_function('document.documentElement.dataset.offline==="ready" && !!navigator.serviceWorker.controller',polling=250)
        print("Ready",page.evaluate("async()=>{const c=await caches.open((await caches.keys())[0]);return (await c.keys()).length}"))
        page.context.set_offline(True)
        # The browser's online indicator can remain true in a headless shell.
        # Physically close the local origin and demand a service worker response.
        server.shutdown()
        server.server_close()
        response=page.reload(wait_until="domcontentloaded")
        assert response and response.ok and response.from_service_worker
        page.wait_for_function("!!window.__game",polling=200)
        assert page.evaluate("""async()=>{try{
            await fetch("/uncached-offline-probe",{cache:"no-store"});return false
        }catch{return true}}""")
        print("PASS reload offline")
        page.evaluate("""async()=>{(await import('./js/menu.js')).menu.hooks.onNew()}""")
        page.touchscreen.tap(245,95)
        report=page.evaluate("""async()=>{
            const {audio:a,scene,ghosts:g,state,renderer,drawWorld,perfGov}=__game;
            const {soundBank}=await import("./js/audio.js");
            if(!a.ready)a.init();
            await a.samplesLoaded;
            const missing=[],zero=[];
            for(const name in soundBank){
                const b=a.sample(name);
                if(!b){missing.push(name);continue}
                if(!b.getChannelData(0).some(v=>Math.abs(v)>.0002))zero.push(name);
            }
            for(const key of ["creak_1","creak_2","creak_3"])if(!a.sample(key))missing.push(key);
            drawWorld();
            return {missing,zero,mode:state.mode,count:Object.keys(soundBank).length,
                draws:renderer.info.render.calls,sharp:!perfGov.auto,skulls:__game.graves.slots.length};
        }""")
        print(report)
        assert report["mode"]=="playing" and report["sharp"] and report["draws"]>0 and report["skulls"]==3
        assert not report["missing"] and not report["zero"] and not errors,errors
        print("PASS offline startup, WebGL and sound bank")
    finally:
        browser.close()
        server.shutdown()

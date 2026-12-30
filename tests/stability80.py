"""Test with Playwright, temporary browser profiles and a disposable Flask service."""
import argparse
import logging
import os
from pathlib import Path
import secrets
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright
from werkzeug.serving import make_server

ROOT = Path(__file__).resolve().parents[1]


def check_scores(app):
    with app.test_client() as client:
        def player(name):
            r = client.post("/api/auth/guest", json={"name": name})
            return {"Authorization": "Bearer " + r.json["token"]}
        one, two = player("TestOne"), player("TestTwo")
        for headers, seconds, deaths, rank in [(one,300,2,1), (one,450,0,1), (two,500,1,2)]:
            r = client.post("/api/game/score", headers=headers, json={"seconds": seconds,"deaths": deaths})
            assert r.json["rank"] == rank
        rows = client.get("/api/game/leaderboard").json["board"]
        assert [(r["rank"], r["seconds"], r["deaths"]) for r in rows] == [(1,300,2),(2,500,1)]
        print("PASS one real run per player and consistent ranks")


def check_browser(browser, url):
    errors = []

    def ready(p):
        p.wait_for_function("!!window.__game",polling=200,timeout=120000)
        p.evaluate("""async()=>{
          document.body.requestPointerLock=()=>{};
          window.menu=(await import('/js/menu.js')).menu;
        }""")

    def start(block=False, cloud=False):
        p = browser.new_page(viewport={"width":740,"height":360},has_touch=True,is_mobile=True)
        p.on("pageerror", lambda error: errors.append(str(error)))
        # Drive physics with explicit steps.
        p.add_init_script("window.requestAnimationFrame=()=>5")
        if block:
            p.add_init_script("""Object.defineProperty(window,"localStorage",{
                get(){throw new DOMException("Storage disabled","SecurityError")}
            })""")
        if cloud:
            with p.expect_response("**/api/health"):
                p.goto(url+"?touch=1",wait_until="domcontentloaded")
        else:
            p.goto(url+"?touch=1&local=1",wait_until="domcontentloaded")
        ready(p)
        return p

    p=start(block=True)
    assert p.evaluate("""()=>{menu.hooks.onNew();return menu.hasSave()&&menu.loadSave().x===38}""")
    print("PASS blocked local storage still supports session checkpoints")
    p.context.close()

    p=start()
    before=p.evaluate("""()=>{
        menu.hooks.onNew();
        const {player:p,placePlayer}=__game;
        placePlayer(0,9.7,0,0);
        for(let i=0;i<60;i++)p.updateVertical(.02);
        const reference=p.fatalFall;
        placePlayer(0,9.7,0,0);
        for(let i=0;i<30;i++)p.updateVertical(.02);
        window.dispatchEvent(new Event('hh-device-pause'));
        return [reference,p.pos.y,p.verticalVelocity]
    }""")
    p.reload(wait_until="domcontentloaded")
    ready(p)
    after=p.evaluate("""()=>{
        menu.hooks.onContinue(menu.loadSave());
        const {player:p}=__game;
        const y=p.pos.y,v=p.verticalVelocity;
        for(let i=0;i<60;i++)p.updateVertical(.02);
        return [p.fatalFall,y,v]
    }""")
    assert before[0]>6 and before==after,(before,after)
    print("PASS fatal fall restored with original height and velocity")
    states=p.evaluate("""()=>{
        const {player:p,audio:a}=__game;
        menu.hooks.onNew();
        const read=()=>[p.hidden,a.hidden,!document.querySelector("#gameVignette").hidden];
        const resume=()=>{
            window.dispatchEvent(new Event('hh-device-pause'));
            menu.hooks.onQuitToMenu();menu.show("menu");menu.hooks.onResume()
        };
        const spot={pos:p.pos.clone(),exit:p.pos.clone(),yaw:p.yaw,leaf:{}};
        p.enterHide(spot);
        const results=[read()];resume();results.push(read());
        p.exitHide();results.push(read());
        p.enterHide({...spot,rest:true});resume();results.push(read());
        return results;
    }""")
    assert states==[[True]*3,[True]*3,[False]*3,[True,False,False]],states
    print("PASS cover audio, dark edges, exit and bed rest")
    p.context.close()

    p=start(cloud=True)
    credentials=["LocalDemo",secrets.token_hex(12)]
    p.evaluate("args=>hhRegister(...args)",credentials)
    with p.expect_response("**/api/progress") as resp:
        p.evaluate("""async()=>{
            const {ALL}=await import('/js/story.js'),{events}=await import('/js/events.js');
            menu.hooks.onNew();
            const {inventory,placePlayer,player}=__game;
            placePlayer(11,1.7,4,0);menu.save(player);
            for(const id of ALL)inventory.flags.add("pz_"+id);
            inventory.flags.add("life_lost_1");inventory.items.add("cellar_key");
            inventory.save();events.emit("puzzle-solved","candles")
        }""")
    payload=resp.value.request.post_data_json
    assert resp.value.ok and payload["puzzles"]==10
    p.context.close()
    p=start(cloud=True)
    p.evaluate("args=>hhLogin(...args)",credentials)
    with p.expect_navigation(wait_until="domcontentloaded"):
        p.evaluate("()=>{void hhLoad()}")
    ready(p)
    state=p.evaluate("""()=>{
        menu.updateContinue();
        const {theCase,inventory}=__game;
        return [!document.querySelector('#btn-continue').disabled,menu.loadSave(),theCase(),
          inventory.keySpot,inventory.lives,inventory.has('cellar_key'),
          [...inventory.flags].filter(k=>k.startsWith('pz_')).length]
    }""")
    data=payload['data']
    assert state==[True,data['checkpoint'],data['caseData'],data['keySpot'],2,True,10],state[:2]
    print("PASS fresh profile cloud restore with ten puzzles, case, key, lives, inventory and Continue")
    p.context.close()
    assert not errors,errors


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--chromium")
    args=parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        os.environ.update(HH_DATABASE=str(Path(folder)/"test.db"),HH_SECRET_KEY=secrets.token_hex())
        sys.path.insert(0,str(ROOT/"backend"))
        from app import app
        logging.getLogger("werkzeug").setLevel(logging.ERROR)
        check_scores(app)
        with make_server("127.0.0.1",0,app,threaded=True) as srv, sync_playwright() as pw:
            threading.Thread(target=srv.serve_forever,daemon=True).start()
            browser=pw.chromium.launch(executable_path=args.chromium,args=["--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-accelerated-2d-canvas"])
            try:
                check_browser(browser,f"http://127.0.0.1:{srv.server_port}/")
            finally:
                browser.close()
                srv.shutdown()


if __name__=="__main__":
    main()

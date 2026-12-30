"""Exercise browser key and touch events against the game at native CSS sizes.
Pass --chromium /path/to/chromium to use a local executable."""
from browser_checks import GAME, sync_playwright, functools, http, threading
import argparse
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('--chromium')
parser.add_argument('--shots',type=Path)
args=parser.parse_args()
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def test(browser,origin,mobile):
    device='phone' if mobile else 'laptop'
    size={'width':844,'height':390} if mobile else {'width':1366,'height':768}
    page=browser.new_page(viewport=size,has_touch=mobile,is_mobile=mobile,device_scale_factor=2 if mobile else 1)
    page.set_default_timeout(120000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    # Control the clock so slow rendering cannot change the measured route.
    page.add_init_script('window.requestAnimationFrame=f=>{window.runFrame=f;return 1}')
    main=(GAME/'js/main.js').read_text().replace('\nanimate();','\nwindow.runFrame=animate;')
    page.route('**/js/main.js',lambda req:req.fulfill(body=main,content_type='text/javascript'))
    page.goto(origin+'/?local=1&touch='+str(int(mobile)),wait_until='domcontentloaded')
    page.wait_for_function('!!window.__game && document.querySelector("#loading.gone")',polling=200)
    page.evaluate('window.runFrame();document.body.requestPointerLock=()=>{}')
    ev=page.evaluate
    def snap(screen):
        if args.shots:
            page.screenshot(path=args.shots/(device+'_'+screen+'.jpg'),quality=93)
    def press(action):
        b=page.locator('.active [data-act="'+action+'"]').bounding_box()
        (page.touchscreen.tap if mobile else page.mouse.click)(b['x']+b['width']/2,b['y']+b['height']/2)
        page.wait_for_timeout(800)
    page.wait_for_timeout(1250)
    assert ev('''[...document.querySelectorAll(".screen.active .menu-list .btn")].every(b=>
      getComputedStyle(b,":before").backgroundImage.includes("torn-") && getComputedStyle(b).textAlign==="center")''')
    snap('title')
    press('play')
    snap('menu')
    press('new')
    press('story-skip')
    ev('''window.runFrame();window.p=__game.player;window.steps=n=>{for(let i=0;i<n;i++)p.update(1/30)};
       __game.placePlayer(8,5.7,-7.875,Math.PI/2);steps(3);''')
    assert ev('!document.querySelector("#stamina").hidden&&__game.state.mode==="playing"')
    if mobile:
        client=page.context.new_cdp_session(page)
        box=page.locator('#hh-touch .stick').bounding_box()
        assert not page.locator('#hh-touch .run').count()
        def pull(dist,kind='touchMove'):
            points=[] if dist is None else [dict(x=box['x']+box['width']/2,y=box['y']+box['height']*(1-dist)/2,id=1)]
            client.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
            page.wait_for_timeout(90)
        pull(0,'touchStart')
        pull(.85)
    else: page.keyboard.down('w')
    ev('steps(12)')
    assert ev('p.pos.x<7.55&&!p.running&&p.stamina.level===1'),ev('[p.pos.toArray(),p.keys]')
    if mobile: pull(1.24)
    else: page.keyboard.down('Shift')
    ev('window.x0=p.pos.x;steps(24);runFrame()')
    print(device,'corridor metres and energy',ev('[x0-p.pos.x,p.stamina.level,p.running]'))
    assert ev('p.running&&x0-p.pos.x>5&&Math.abs(1-(x0-p.pos.x)/57.75-p.stamina.level)<.0001')
    assert ev('document.querySelector("#stamina").dataset.mode==="run"')
    page.wait_for_timeout(550)
    snap('sprint')
    if mobile: pull(.80)
    else: page.keyboard.up('Shift')
    ev('window.before=p.stamina.level;steps(6)')
    assert ev('!p.running&&p.stamina.level===before')
    if mobile: pull(1.3)
    else: page.keyboard.down('Shift')
    ev('p.stamina.reset({level:.007});steps(6);runFrame()')
    assert ev('p.stamina.tired&&!p.running&&document.querySelector("#stamina").dataset.mode==="tired"')
    if mobile: pull(None,'touchEnd')
    else:
        page.keyboard.up('w')
        page.keyboard.up('Shift')
    assert ev('!p.keys.run&&!p.keys.forward&&!p.stick')
    ev('steps(15);window.saved=p.stamina.snapshot();dispatchEvent(new Event("hh-device-pause"));runFrame()')
    assert ev('__game.state.mode==="paused"&&document.querySelector("#stamina").hidden')
    ev('''async()=>{const {menu}=await import("/js/menu.js");
      const s=menu.loadSave();if(!s?.stamina?.tired)throw Error("missing checkpoint");menu.hooks.onContinue(s)}''')
    assert ev('p.stamina.tired&&p.stamina.level===saved.level&&p.stamina.rest===saved.rest')
    ev('steps(60)')
    assert ev('!p.stamina.tired&&p.stamina.level>.3')
    ev('steps(90)')
    assert ev('p.stamina.level===1')
    assert not errors,errors
    print('PASS',device,'walk, sprint, ease back, exhaust, release, pause, saved energy, recover')
    page.close()

with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(GAME))) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=args.chromium,args=['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas'])
    for mobile in [True,False]:
        test(browser,'http://127.0.0.1:'+str(server.server_port),mobile)
    browser.close()

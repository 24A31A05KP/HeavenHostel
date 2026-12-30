import { inventory } from "./inventory.js";
import { events } from "./events.js";
import { story } from "./story.js";

// ======================================================
// TOUCH CONTROLS  -  play Heaven Hostel on a phone or tablet
//
//   left thumb   : the round stick (pull beyond the rim to run)
//   right thumb  : drag anywhere on the right side to look round
//   buttons      : ACT (= E: open, pick up, hide, use)   SIT (= C)
//                  JUMP   LIGHT (= F torch)   BAG   pause
//   notes/pickups: real buttons KEEP IN BAG / PUT BACK / CLOSE (no E or Q)
//   puzzles:       a SMALL keypad in the bottom-right corner, only the keys that
//                  puzzle needs (digits, letters or arrows), so the game stays visible
//   the ACT button changes its name (OPEN, TAKE, SEARCH, HIDE ...) to match what you aim at
//
// It switches on by itself on phones/tablets (coarse pointer).
// Add  ?touch=1  to the address to try it on a computer, ?touch=0 to switch it off.
// ======================================================

import { FingerLook,touchMode } from "./mobile72.js";
export const IS_TOUCH=touchMode();

const CSS = `
body.touch { touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; overscroll-behavior: none; -webkit-tap-highlight-color: transparent; }
body.touch canvas { touch-action: none; }
body.touch #gameHint { display: none !important; }
#hh-touch { position: fixed; inset: 0; z-index: 800; pointer-events: none; display: none; font-family: var(--text-font, monospace); -webkit-tap-highlight-color: transparent; }
#hh-touch.on { display: block; }
/* the look-round area is INVISIBLE: no pad, no circle, you just drag the right side */
#hh-touch .zone-look { position: absolute; top: 0; right: 0; width: 60%; height: 100%; pointer-events: auto; touch-action: none; background: none; border: 0; outline: 0; }
#hh-touch .stick { position: absolute; left: max(4vmin, env(safe-area-inset-left)); bottom: max(5vmin, env(safe-area-inset-bottom)); width: 28vmin; height: 28vmin; max-width: 170px; max-height: 170px; min-width: 112px; min-height: 112px;
    border-radius: 50%; background: rgba(255,255,255,.06); border: 2px solid rgba(255,255,255,.22); pointer-events: auto; touch-action: none; }
#hh-touch .knob { position: absolute; left: 50%; top: 50%; width: 42%; height: 42%; margin: -21% 0 0 -21%; border-radius: 50%; background: rgba(224,27,36,.5); border: 2px solid rgba(255,255,255,.45); }
#hh-touch .btn { position: absolute; pointer-events: auto; touch-action: none; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    color: #fff; background: rgba(18,18,18,.5); border: 2px solid rgba(255,255,255,.32); border-radius: 50%; font-size: 12px; font-weight: 700; line-height: 1.05; letter-spacing: .5px; }
#hh-touch .btn small { display: block; font-size: 9px; font-weight: 600; opacity: .8; letter-spacing: .5px; margin-top: 1px; }
#hh-touch .btn:active, #hh-touch .btn.hold { background: rgba(224,27,36,.75); }
/* Reserve actual button diameters, including on short landscape screens. */
#hh-touch {
    --edge:max(12px,4vmin,env(safe-area-inset-right));
    --base:max(10px,4vmin,env(safe-area-inset-bottom));
    --top:max(8px,2vmin,env(safe-area-inset-top));
    --gap:clamp(7px,2vmin,14px);
    --main:clamp(78px,23vmin,118px);
    --key:clamp(50px,14vmin,76px);
    --mini:clamp(46px,11.5vmin,58px);
}
#hh-touch .zone-move {position:absolute;left:0;bottom:0;width:40%;height:72%;touch-action:none;pointer-events:auto}
#hh-touch .btn {box-sizing:border-box;user-select:none;line-height:1.1;padding:0;letter-spacing:0;font-family:system-ui,sans-serif}
#hh-touch .btn::before {display:none}
#hh-touch .mini svg {width:45%;height:45%;stroke:#f1d6a5;fill:none;stroke-width:1.85;stroke-linejoin:round;stroke-linecap:round}
body.touch #hh-touch .btn {color:#f6e9d1;box-shadow:inset 0 0 12px #02060880,0 1px 6px #0004}
body.touch #hh-touch .btn:active {background:#813827d9;border-color:#ffdbac}
body.touch #hh-touch .knob {background:#8e3026c2;border-color:#edc18fbd}
body.touch #hh-touch .mini small {font-size:9px;opacity:1;font-weight:650}
#hh-touch .act {right:var(--edge);bottom:var(--base);width:var(--main);height:var(--main);font-size:clamp(13px,3.6vmin,17px)}
body.touch #hh-touch .act:not(.idle) {border-color:#ffe1a9;background:#7c291ee6;box-shadow:0 0 0 3px #f7d19326}
#hh-touch .act.idle {opacity:.76}
#hh-touch :is(.jump,.sit) {width:var(--key);height:var(--key)}
#hh-touch .jump {bottom:var(--base);right:calc(var(--edge) + var(--main) + var(--gap))}
#hh-touch .sit {right:calc(var(--edge) + var(--main) + var(--gap));bottom:calc(var(--base) + var(--key) + var(--gap))}
#hh-touch .mini {top:var(--top);width:var(--mini);height:var(--mini);font-size:17px}
#hh-touch .pause {right:var(--edge)}
#hh-touch .bag {right:calc(var(--edge) + var(--mini) + var(--gap))}
#hh-touch .light {right:calc(var(--edge) + 2 * (var(--mini) + var(--gap)))}
#hh-touch .stick {box-sizing:border-box;bottom:var(--base);left:max(14px,4vmin,env(safe-area-inset-left))}
#hh-touch .knob {box-sizing:border-box;pointer-events:none}
/* the small keypad: bottom-right corner, see-through, only the keys that are needed */
#hh-pad { position: fixed; right: max(6px, env(safe-area-inset-right)); bottom: max(6px, env(safe-area-inset-bottom)); width: min(300px, 46vw); z-index: 810; display: none; padding: 5px; background: rgba(8,8,8,.62); border: 1px solid rgba(165,15,24,.8); border-radius: 10px; touch-action: none; }
#hh-pad.on { display: block; }
#hh-pad .r { display: flex; justify-content: center; gap: 3px; margin: 2px 0; }
#hh-pad .r:empty, #hh-pad .r.off { display: none; }
#hh-pad button { flex: 1 1 0; min-width: 22px; height: 34px; border: 1px solid #666; border-radius: 6px; background: rgba(30,30,30,.9); color: #eee; font: 700 14px var(--text-font, monospace); touch-action: manipulation; padding: 0; }
#hh-pad button.w { flex: 2 1 0; font-size: 12px; }
#hh-pad button.big { height: 46px; font-size: 14px; flex: 1 1 0; }
#hh-pad button.go { background: #a50f18; border-color: #e01b24; }
#hh-pad button.keep { background: #1f5a2a; border-color: #3fbf5a; }
#hh-pad button:active { background: #e01b24; }
/* puzzle panels become a small card in the top-left so the room stays visible */
body.touch #hh-puz { background: none; align-items: flex-start; justify-content: flex-start; pointer-events: none; }
body.touch #hh-puz .pn { pointer-events: auto; min-width: 0; width: min(330px, 46vw); max-width: 46vw; margin: 6px; padding: 9px 12px; background: rgba(14,10,8,.84); box-shadow: 0 0 18px #000; }
body.touch #hh-puz h2 { font-size: 13px; margin-bottom: 4px; }
body.touch #hh-puz .ds { font-size: 11.5px; line-height: 1.4; margin-bottom: 8px; max-height: 34vh; overflow: auto; }
body.touch #hh-puz .row { margin: 6px 0; gap: 5px; }
body.touch #hh-puz .cell { width: 34px; height: 42px; font-size: 22px; line-height: 42px; }
body.touch #hh-puz .sw { width: 44px; padding: 4px 0; font-size: 10px; }
body.touch #hh-puz .sw b { font-size: 16px; margin-bottom: 2px; }
body.touch #hh-puz .big { font-size: 24px; }
body.touch #hh-puz .dial { height: 44px; margin: 8px 0; }
body.touch #hh-puz .cd { margin: 3px; padding: 5px 8px; font-size: 11px; min-width: 56px; }
body.touch #hh-puz .ft { margin-top: 6px; font-size: 9.5px; letter-spacing: .06em; }
body.touch #hh-puz .msg { font-size: 11.5px; min-height: 14px; }
/* notes, pickups, bag: an old paper on the left, the buttons on the right (never on top of each other) */
body.touch #hh-reader { align-items: center; justify-content: flex-start; padding: 8px 0 8px 3vw; background: radial-gradient(ellipse at 34% 50%, rgba(0,0,0,.3), rgba(0,0,0,.82)); }
body.touch #hh-reader .paper { width: min(580px, 64vw); max-height: calc(100vh - 20px); padding: 24px 24px 74px; touch-action: pan-y; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
body.touch #hh-reader h2 { font-size: 19px; margin-bottom: 8px; }
body.touch #hh-reader .body { font-size: 15.5px; line-height: 1.5; }
body.touch #hh-reader .body .whisper { font-size: 14px; }
body.touch #hh-reader .foot { margin-top: 12px; padding-top: 8px; font-size: 12px; }
body.touch #hh-reader .paper .ring { width: 64px; height: 64px; border-width: 5px; }
body.touch #hh-reader .paper .seal { width: 46px; height: 46px; font-size: 22px; bottom: 14px; }
body.touch #hh-reader .paper .tape { width: 58px; height: 20px; }
/* (v24) a key (or any 3D thing) held in your hand: only a small caption bar on a phone too, never a paper page */
body.touch #hh-reader.bare { align-items: flex-end; justify-content: center; padding: 0 0 78px; background: none; }
body.touch #hh-reader.bare .paper { clip-path: none; width: min(420px, 70vw); max-height: none; padding: 10px 16px; background: rgba(14,10,7,.88); color: #e6dcc0; box-shadow: 0 0 0 1px #6a5a3a; transform: none; animation: none; }
body.touch #hh-reader.bare .paper::before, body.touch #hh-reader.bare .paper::after, body.touch #hh-reader.bare .paper .tape, body.touch #hh-reader.bare .paper .ring, body.touch #hh-reader.bare .paper .seal, body.touch #hh-reader.bare .paper .burn { display: none; }
body.touch #hh-reader.bare h2 { color: #e8c875; font-size: 17px; animation: none; text-shadow: none; margin-bottom: 4px; }
body.touch #hh-reader.bare .body { font-size: 14px; }
/* the lines of text on the HUD, made for a small screen */
body.touch #hh-story { top: 6px; left: 8px; right: auto; text-align: left; max-width: 34vw; font-size: 11px; line-height: 1.35; background: rgba(0,0,0,.35); padding: 4px 8px; border-left: 2px solid #9b3a3a; }
body.touch #hh-story .ch { font-size: 9px; }
body.touch #hh-story .ht { font-size: 10px; }
body.touch #hh-inv { left: 8px; bottom: auto; top: 118px; max-width: 34vw; gap: 4px; }
body.touch #hh-inv .it { padding: 3px 7px; font-size: 11px; }
body.touch #hh-inv .ic { font-size: 14px; }
body.touch #hh-say { bottom: 36%; max-width: 54%; font-size: 14px; padding: 7px 12px; }
body.touch #interactionMessage { bottom: 38%; font-size: 12px; padding: 6px 12px; letter-spacing: .06em; max-width: 56vw; text-align: center; }
body.touch #hh-screen .ttl { font-size: clamp(24px, 7vw, 40px); }
body.touch #hh-screen .cap { font-size: clamp(13px, 3.1vw, 19px); bottom: 17%; width: 84vw; }
#hh-rotate { position: fixed; inset: 0; z-index: 2000; display: none; align-items: center; justify-content: center; text-align: center; background: #000; color: #d9d0b6; font: 22px var(--text-font, monospace); padding: 30px; }
@media (orientation: portrait) { body.touch.playing #hh-rotate, body.touch[data-screen="pause"] #hh-rotate { display: flex; } }
`;

const LETTERS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

function press(code, key) {

    const o = { code, key: key || code, bubbles: true, cancelable: true };

    document.body.dispatchEvent(new KeyboardEvent("keydown", o));

    setTimeout(() => document.body.dispatchEvent(new KeyboardEvent("keyup", o)), 40);
}

export function initTouch(api) {

    // api: { player, interaction, pause }
    if (!IS_TOUCH) return;

    document.body.classList.add("touch");

    const st = document.createElement("style");

    st.textContent = CSS;

    document.head.appendChild(st);

    // meta: full screen, no zoom
    const vp = document.querySelector('meta[name="viewport"]');

    if (vp) vp.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover");

    const root = document.createElement("div");

    root.id = "hh-touch";

    root.innerHTML = `
        <div class="zone-look"></div>
        <div class="zone-move"></div>
        <div class="stick"><div class="knob"></div></div>
        <div class="btn act idle"><span class="lbl">ACT</span></div>
        <div class="btn jump">JUMP</div>
        <div class="btn sit">SIT</div>
        <div class="btn mini pause"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3.5"/></svg><small>MENU</small></div>
        <div class="btn mini bag"><svg viewBox="0 0 24 24"><path d="M9 5V3h6v2M4 11a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Zm4 10v-7h8v7m-5-7v2M9 9h6"/></svg><small>BAG</small></div>
        <div class="btn mini light"><svg viewBox="0 0 24 24"><path d="m3 18 8-8 3 3-8 8H3Zm8-8 1-4 6 6-4 1m2-8 2-3m1 6 3-2m-1 5h2M8 15l1-1"/></svg><small>LIGHT</small></div>
`;

    // Outline symbols stay legible at small sizes. Keep the live action verb.
    const symbols={
        act:"M7 12V6a1.5 1.5 0 0 1 3 0v4-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5l-5-6a1.7 1.7 0 0 1 2.5-2.3L7 14Z",
        jump:"M12 17V3M5 10l7-7 7 7M4 20h16",
        sit:"M16 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM12 9l-5 6h8l2 6M11 10l4 2h5M4 16h3v5",
    };
    for(const [name,d] of Object.entries(symbols)){
        const btn=root.querySelector("."+name);
        btn.insertAdjacentHTML("afterbegin",'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>');
    }
    for(const btn of root.querySelectorAll(".btn")){
        btn.setAttribute("role","button");
        btn.tabIndex=0;
    }
    document.body.appendChild(root);

    const rot = document.createElement("div");

    rot.id = "hh-rotate";

    rot.innerHTML = "Turn your phone sideways<br>to play Heaven Hostel";

    document.body.appendChild(rot);

    const q = (s) => root.querySelector(s);

    // a phone thumb is not a keyboard: walk and run at a calm, normal pace
    api.player.speedScale = 0.82;

    // ------------------------------------------------ the stick
    const stick = q(".stick"), knob = q(".knob");

    let stickId = null, extended = false, base=null, jumpTimer=0;
    const zone=q(".zone-move");
    const active=()=>api.enabled()&&!inventory.reading&&!story.busy;
    const capture=(el,e)=>{
        if(el.setPointerCapture)try{el.setPointerCapture(e.pointerId)}catch{}
        e.preventDefault();
    };

    const setMove = (x, y) => {

        const k = api.player.keys;

        const m=Math.hypot(x,y), active=m>.16;
        api.player.stick=active?{forward:-y/m,right:x/m,amount:Math.min(1,(m-.16)/.84)}:null;
        k.forward=active && y/m<-.15;
        k.back=active && y/m>.15;
        k.left=active && x/m<-.15;
        k.right=active && x/m>.15;
        // Measure the original pull, before clamping the walk vector.
        // Two thresholds stop a shaky thumb switching pace at the rim.
        extended=active && m>=(extended ? .94:1.08);
        k.run=extended;
        stick.classList.toggle("extended",extended);
    };

    const stickMove = (e) => {

        const r = base;

        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;

        let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);

        const m = Math.hypot(dx, dy);

        setMove(dx,dy);
        const reach=(extended ? .42:.30)/Math.max(1,m);
        knob.style.transform="translate("+dx*r.width*reach+"px,"+dy*r.height*reach+"px)";
    };

    const endMove=()=>{
        stickId=null;base=null;
        stick.style.transform=knob.style.transform="";
        setMove(0,0);
    };
    for(const el of [stick,zone]){
        el.addEventListener("pointerdown",e=>{
            if(stickId!==null||!active())return;
            stickId=e.pointerId;
            const r=stick.getBoundingClientRect();
            base=r;
            if(el===zone){
                const right=api.settings.moveSide==="right";
                const dx=right?Math.min(0,Math.max(innerWidth*.6-r.left,e.clientX-r.left-r.width/2))
                    :Math.max(0,Math.min(innerWidth*.4-r.right,e.clientX-r.left-r.width/2));
                const dy=Math.min(0,Math.max(-r.top+8,e.clientY-r.top-r.height/2));
                stick.style.transform="translate("+dx+"px,"+dy+"px)";
                // The movement origin stays under the thumb even at a safe-area edge.
                base={left:e.clientX-r.width/2,top:e.clientY-r.height/2,width:r.width,height:r.height};
            }
            capture(el,e);stickMove(e);
        });
        el.addEventListener("pointermove",e=>{
            if(e.pointerId===stickId&&active())stickMove(e);
        });
        for(const type of ["pointerup","pointercancel","lostpointercapture"]){
            el.addEventListener(type,e=>{
                if(e.pointerId!==stickId)return;
                endMove();
            });
        }
    }

    const look=q(".zone-look");
    const finger=new FingerLook((x,y)=>api.player.lookBy(x,y));
    let lookId=null,lx=0,ly=0,scale=1;
    look.addEventListener("pointerdown",e=>{
        if(lookId!==null||!active())return;
        lookId=e.pointerId;lx=e.clientX;ly=e.clientY;
        scale=Math.max(1.05,Math.min(2.15,1390/innerWidth));
        capture(look,e);
    });
    look.addEventListener("pointermove",e=>{
        if(e.pointerId!==lookId||!active())return;
        finger.add((e.clientX-lx)*scale,(e.clientY-ly)*scale);
        lx=e.clientX;ly=e.clientY;
    });
    for(const type of ["pointerup","pointercancel","lostpointercapture"]){
        look.addEventListener(type,e=>{
            if(e.pointerId!==lookId)return;
            lookId=null;
            if(type!=="pointerup")finger.reset();
        });
    }

    // ------------------------------------------------ buttons
    const tap = (sel, fn) => {

        const el = q(sel);

        const fire=()=>{if(sel===".pause"||active())fn(el)};
        el.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();fire()});
        el.addEventListener("keydown",e=>{
            if(e.key!=="Enter"&&e.key!==" ")return;
            e.preventDefault();e.stopPropagation();
            if(!e.repeat)fire();
        });
        el.addEventListener("click",e=>{if(e.detail===0)fire()});
    };

    const release=()=>{
        lookId=null;finger.reset();
        clearTimeout(jumpTimer);jumpTimer=0;api.player.keys.jump=false;
        endMove();
    };
    const tick=dt=>{
        if(!active()){
            if(stickId!==null||lookId!==null||extended||jumpTimer||finger.x||finger.y)release();
            return;
        }
        stick.classList.toggle("recovering",extended && api.player.stamina.tired);
        finger.tick(dt,api.settings.touchLook==="smooth");
    };
    window.addEventListener("blur",release);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)release()});
    window.addEventListener("orientationchange",release);
    window.addEventListener("resize",()=>{if(innerHeight>innerWidth)release()});

    // Sample the current aim on touch-down. A thumb can arrive between two renders.
    tap(".act", () => {
        api.interaction.update();
        if(!api.interaction.currentObject)return;
        const code=api.interaction.currentObject.userData.key||"E";
        api.interaction.interact(code==="C"?"C":"E");
        actBtn.classList.remove("pressed87");
        void actBtn.offsetWidth;
        actBtn.classList.add("pressed87");
    });

    tap(".sit", () => {api.interaction.update();api.interaction.interact("C");});

    tap(".jump",()=>{
        if(!active())return;
        clearTimeout(jumpTimer);api.player.keys.jump=true;
        jumpTimer=setTimeout(()=>{api.player.keys.jump=false;jumpTimer=0},140);
    });


    const light=q(".light");
    light.setAttribute("aria-pressed","true");
    events.on("flashlight",on=>light.setAttribute("aria-pressed",String(on)));
    tap(".light", () => press("KeyF", "f"));

    tap(".bag", () => press("KeyB", "b"));


    tap(".pause", () => api.pause());

    // ------------------------------------------------ the small keypad
    // (it only shows the keys the open note / pickup / puzzle needs)
    const pad = document.createElement("div");

    pad.id = "hh-pad";

    const btns = [];

    const row = () => { const r = document.createElement("div"); r.className = "r"; pad.appendChild(r); return r; };

    const key = (r, label, code, k, cls, grp) => {

        const b = document.createElement("button");

        b.textContent = label;

        if (cls) b.className = cls;

        b.dataset.g = grp;

        b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); press(code, k); });

        r.appendChild(b);

        btns.push(b);

        return b;
    };

    const rBig = row();      // KEEP IN BAG / PUT BACK / CLOSE
    key(rBig, "KEEP IN BAG", "KeyE", "e", "big keep", "keep");
    key(rBig, "PUT BACK", "KeyQ", "q", "big", "put");
    key(rBig, "CLOSE", "KeyQ", "q", "big", "close");

    const r0 = row();
    for (let i = 1; i <= 9; i++) key(r0, String(i), "Digit" + i, String(i), "", "d");
    key(r0, "0", "Digit0", "0", "", "d");

    const rl = LETTERS.map((ln) => {
        const r = row();
        for (const ch of ln) key(r, ch, "Key" + ch, ch.toLowerCase(), "", "l");
        return r;
    });

    const r4 = row();
    key(r4, "\u25C0", "ArrowLeft", "ArrowLeft", "", "arrows");
    key(r4, "\u25B6", "ArrowRight", "ArrowRight", "", "arrows");
    key(r4, "\u25B2", "ArrowUp", "ArrowUp", "", "arrows");
    key(r4, "\u25BC", "ArrowDown", "ArrowDown", "", "arrows");
    key(r4, "DEL", "Backspace", "Backspace", "w", "del");
    key(r4, "OK", "Enter", "Enter", "w go", "go");
    key(r4, "X", "KeyQ", "q", "w", "pclose");

    document.body.appendChild(pad);

    const rows = [...pad.querySelectorAll(".r")];

    let lastSig = "";

    const setPad = (groups) => {

        const sig = groups.join(",");

        if (sig === lastSig) return;

        lastSig = sig;
        pad.classList.toggle("reader-keys",groups.includes("keep")||groups.includes("close"));

        for (const b of btns) b.style.display = groups.includes(b.dataset.g) ? "" : "none";

        for (const r of rows) r.classList.toggle("off", ![...r.children].some((b) => b.style.display !== "none"));
    };

    const padGroups = () => {

        const m = inventory.mode;

        if (m === "pickup") return ["keep", "put"];

        if (m === "view") return ["close"];

        if (m === "bag") return ["d", "arrows", "close"];

        const p = document.body.dataset.puz || "";

        if (p === "digits") return ["d", "del", "go", "pclose"];

        if (p === "letters" || p === "switch") return ["l", "del", "go", "pclose"];

        if (p === "arrows") return ["arrows", "go", "pclose"];

        return ["d", "l", "arrows", "del", "go", "pclose"];
    };

    // ------------------------------------------------ first tap: full screen + landscape
    let fsTried = false;

    document.addEventListener("pointerdown", () => {

        if (fsTried || !document.body.classList.contains("playing")) return;

        fsTried = true;

        try {

            const el = document.documentElement;

            const go = el.requestFullscreen || el.webkitRequestFullscreen;

            if (go) {

                const p = go.call(el);

                if (p && p.then) p.then(() => { try { screen.orientation.lock("landscape").catch(() => {}); } catch (e) { /* ignore */ } }).catch(() => {});
            }
        }
        catch (e) { /* ignore */ }
    }, true);

    // ------------------------------------------------ show / hide + the ACT button's name
    const actBtn = q(".act"), actLbl = q(".act .lbl");

    const NAMES = [
        [/knock book/i, "KNOCK"], [/^play\b/i,"PLAY"], [/^(?:look|read|examine)\b/i,"LOOK"],
        [/^cut\b/i,"CUT"], [/^pull\b/i,"PULL"], [/^(?:put|place|lay|fit)\b/i,"PUT"],
        [/open/i, "OPEN"], [/close|shut/i, "CLOSE"], [/climb|ladder|stairs/i, "CLIMB"], [/hide|enter the/i, "HIDE"],
        [/search/i, "SEARCH"], [/pick|take|grab/i, "TAKE"], [/unlock/i, "UNLOCK"], [/put|place|lay|fit/i, "PUT"],
        [/pull|lever|switch/i, "PULL"], [/light|candle/i, "LIGHT"], [/read|look|examine/i, "LOOK"], [/ring|bell/i, "RING"],
        [/go through|go in|go back|leave/i, "GO"], [/smash|break/i, "SMASH"], [/swing|ride/i, "RIDE"], [/cut/i, "CUT"], [/tune|radio/i, "TUNE"]
    ];

    const nameFor = (t) => { for (const [re, n] of NAMES) if (re.test(t)) return n; return "USE"; };

    const sit=q(".sit");
    // One synchronous label for the hint and button, including a turn
    // immediately before touch-down. The separate rest button never hides.
    api.interaction.touchLabel=(text,obj)=>{
        const raw=String(text).replace(/^Press [EC](?: to| -)? */i,"");
        const label=!obj ? "ACT" : obj.userData.key==="C" ? "SIT" : nameFor(raw);
        const secondary=obj?.userData.restAction?"SLEEP":"SIT";
        if(sit.textContent!==secondary)sit.textContent=secondary;
        if(actLbl.textContent!==label)actLbl.textContent=label;
        actBtn.classList.toggle("idle",!obj);
        return label;
    };

    setInterval(() => {

        const playing = document.body.classList.contains("playing");

        const reading = !!inventory.reading;

        root.classList.toggle("on", playing && !reading && api.enabled());

        // (the story screens are tapped, they do not need the keypad)
        const showPad = playing && reading && inventory.mode!=="bag" && !story.busy;

        if (showPad) setPad(padGroups());

        pad.classList.toggle("on", showPad);

        // letting go of everything when a note/puzzle opens
        if((!playing||reading)&&(stickId!==null||lookId!==null||extended))release();
        if (reading) { const k = api.player.keys; for (const n in k) k[n] = false; knob.style.transform = ""; }
    }, 100);
    return {tick,release};
}
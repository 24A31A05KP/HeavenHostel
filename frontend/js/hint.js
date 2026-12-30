import { inventory } from "./inventory.js";
import { story, ALL } from "./story.js";
import { theCase } from "./gen.js";
import { deduce } from "./deductions.js";

function current() {
    const kept = k => {
        if (k === "cheese") return inventory.has(k) || inventory.flag("used_cheese");
        if (k === "handle") return inventory.has(k) || inventory.flag("lever_fitted");
        const slot = theCase().rooms[k];
        return slot ? inventory.has("pz_" + slot) : inventory.has(k);
    };
    return deduce(story.next(), kept, f => inventory.flag(f));
}
export function hintLines() { return current().lines; }

const lobe = '<path d="M16 6C16 1 9 1 8 6Q3 7 4 12Q0 16 4 20Q3 25 8 26C9 31 16 31 16 26Z"/>' +
    '<path d="M8 6Q8 10 11 10M4 12Q10 12 9 17M4 20Q6 18 8 19M16 14Q12 14 12 18M8 26Q7 22 12 22"/>';
const brain = '<svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'+lobe+'<g transform="translate(32 0) scale(-1 1)">'+lobe+'</g></svg>';
let cb, btn, box, bridge, native, entry, pending, privacy, serial=0;
const field = selector => box.querySelector(selector);
const stamp = n => "hint94_" + entry.id + "_" + n;
function count() {
    let n=0;
    while(n<entry.lines.length && inventory.flag(stamp(n))) n++;
    return n;
}
function render(message="") {
    const n=count(), done=n===entry.lines.length;
    field(".step").textContent=n+" of "+entry.lines.length+" hints";
    field(".known").textContent=entry.known;
    field(".solved").textContent=ALL.filter(id=>story.solved(id)).length+" / "+ALL.length+" solved";
    field(".out").replaceChildren(...entry.lines.slice(0,n).map(line=>{
        const li=document.createElement("li");
        li.textContent=line;
        return li;
    }));
    field(".info").textContent=message || (done ? "All hints for this clue are yours." :
        native ? "Finish one optional ad to unlock one new hint. You can reread it for free." : "Each hint builds on the last.");
    const go=field(".go");
    go.hidden=done;
    go.disabled=!!pending || !bridge && native;
    go.textContent=pending ? "Please wait…" : native ? "Watch ad for 1 hint" : "Another hint";
    field(".x").textContent=pending ? "Cancel" : native && !n ? "No thanks" : "Return to game";
    if (native && !bridge) field(".info").textContent="Ads unavailable. Update Android System WebView and try again.";
}
function send(command, id) {
    try { bridge.postMessage(command+":"+id); return true; } catch { return false; }
}
function cancel() {
    const old=pending;
    pending=null;
    if(old) { clearTimeout(old.timer); send("cancel",old.id); }
}
function request() {
    if (!entry || pending || count()>=entry.lines.length) return;
    if (!native) { inventory.setFlag(stamp(count())); render(); return; }
    if (!bridge || !navigator.onLine) { render("You’re offline. Reconnect to unlock a new hint."); return; }
    const id=String(++serial);
    pending={id,run:inventory.runId,key:entry.id,index:count(),timer:setTimeout(()=>{
        if (pending?.id===id) { cancel(); render("The ad took too long to load. Try again when connected."); }
    },45000)};
    render("Loading an ad… You can cancel and keep playing.");
    if (!send("ad",id)) { cancel(); render("Couldn’t load an ad. Try again later."); }
}
function receive(event) {
    const [id,result]=String(event.data).split(":");
    if (privacy && id===privacy.id) {
        if (result==="showing") { clearTimeout(privacy.timer); return; }
        clearTimeout(privacy.timer);
        privacy=null;
        document.querySelector("#ads-privacy").disabled=false;
        document.querySelector("#ads-info").textContent=result==="optional" ? "No privacy form is required right now." :
            result==="closed" ? "" : "Privacy options unavailable. Check your connection and retry.";
        return;
    }
    if (!entry || !pending || id!==pending.id) return;
    clearTimeout(pending.timer);
    if (result==="consent") { render("Review your privacy choices to continue."); return; }
    if (result==="showing") { render("The game is paused."); return; }
    const req=pending;
    pending=null;
    if (req.run!==inventory.runId || req.key!==current().id || req.index!==count()) {
        entry=current(); render("Your evidence changed. Review the new clue."); return;
    }
    if (result==="earned") {
        inventory.setFlag(stamp(req.index));
        render("Hint unlocked. You can reread it here.");
        field(".out").lastChild?.scrollIntoView({block:"nearest"});
    } else render(result==="skipped" ? "Ad closed early. No new hint unlocked." :
        "No ad is available right now. Try again later or keep playing.");
}
export function open() {
    if (entry || !cb?.canOpen() || !cb.onOpen()) return;
    entry=current();
    box.classList.add("on");
    btn.classList.remove("ok");
    if (!native && !count()) request();
    else render();
    field(".body").scrollTop=0;
    field(".x").focus({preventScroll:true});
}
export function close() {
    if (!entry) return;
    cancel();
    entry=null;
    box.classList.remove("on");
    cb.onClose();
}
export function initHint(callbacks) {
    cb=callbacks;
    if (btn) return;
    bridge=window.HostelAds;
    native=!!bridge || new URLSearchParams(location.search).get("native")==="1";
    if (bridge) {
        bridge.onmessage=receive;
        const button=document.querySelector("#ads-privacy");
        document.querySelector("#ads-tab").hidden=false;
        button.hidden=false;
        button.onclick=()=>{
            if(privacy || pending) return;
            const id=String(++serial);
            button.disabled=true;
            document.querySelector("#ads-info").textContent="Checking privacy options…";
            const failed=()=>receive({data:id+":failed"});
            privacy={id,timer:setTimeout(failed,45000)};
            if (!send("privacy",id)) failed();
        };
    }
    btn=document.createElement("button");
    btn.id="hh-hintbtn";
    btn.setAttribute("aria-label","Hint");
    btn.innerHTML=brain+" HINT <small>H</small>";
    btn.onclick=e=>{e.preventDefault();e.stopPropagation();open();};
    btn.addEventListener("touchend",e=>{e.preventDefault();e.stopPropagation();open();},{passive:false});
    document.body.appendChild(btn);
    box=document.createElement("div");
    box.id="hh-hint";
    box.setAttribute("role","dialog");
    box.setAttribute("aria-modal","true");
    box.setAttribute("aria-labelledby","hint-title");
    box.innerHTML='<section class="ask"><header>'+brain+'<h2 id="hint-title">A train of thought</h2><span class="solved"></span></header>'+
        '<div class="body"><div class="meta">What you know</div><p class="known"></p><ol class="out" aria-live="polite"></ol></div>'+
        '<footer><div class="step"></div><div class="info" role="status"></div><div class="actions"><button class="x"></button><button class="go"></button></div></footer></section>';
    document.body.appendChild(box);
    field(".x").onclick=close;
    field(".go").onclick=request;
    window.addEventListener("hh-hint-close",close);
    document.addEventListener("keydown",e=>{
        if (entry && e.key==="Escape") { e.preventDefault();e.stopImmediatePropagation();close(); }
        else if (entry && e.key==="Tab") {
            e.preventDefault();
            const go=field(".go");
            (document.activeElement===field(".x") && !go.hidden && !go.disabled ? go : field(".x")).focus();
        } else if (e.code==="KeyH" && !e.repeat && !entry && !/^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) open();
    },true);
    setInterval(()=>btn.classList.toggle("ok",!entry && cb.canOpen()),350);
}

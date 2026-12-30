import { store, loadSave, validSave, SAVE_KEY } from "./checkpoint.js";
import { ALL } from "./story.js";
import { theCase } from "./gen.js";
import { inventory, KEY_SPOTS } from "./inventory.js";
import { events } from "./events.js";

// ======================================================
// ONLINE  (optional)  -  works only when the Flask server in /backend serves the game
//
//   - a guest account is made for you automatically (no password needed)
//   - your progress is saved to the server after every puzzle  (cloud save)
//   - when you finish the game your time goes on the LEADERBOARD
//
// Console commands (F12):
//   hhLeaderboard()            show the fastest escapes
//   hhRegister("name","pass")  make a real account        hhLogin("name","pass")  log in
//   hhLoad()                   load your cloud save into this browser (then reload the page)
//
// On a static host (no backend) everything here quietly does nothing.
// To use a server on another address:  <meta name="hh-api" content="https://your-server.onrender.com">
// ======================================================

const meta = document.querySelector('meta[name="hh-api"]');

const API = ((meta && meta.content) || "").replace(/\/$/, "");

let online = false, restoring = false;

let token = store.getItem("hh_token") || "";

let deaths = Number(store.getItem("hh_deaths") || 0);

async function call(method, path, body) {

    const r = await fetch(API + path, {
        method,
        headers: Object.assign({ "Content-Type": "application/json" }, token ? { Authorization: "Bearer " + token } : {}),
        body: body ? JSON.stringify(body) : undefined
    });

    let j = null;

    try { j = await r.json(); } catch (e) { /* no body */ }

    if (!r.ok) throw new Error((j && j.error) || ("HTTP " + r.status));

    return j;
}

async function ensureLogin() {

    if (!online) return false;

    if (token) {

        try { await call("GET", "/api/auth/me"); return true; } catch { return false; }
    }

    try {

        const r = await call("POST", "/api/auth/guest", { name: store.getItem("hh_name") || "" });

        token = r.token;

        store.setItem("hh_token", token);

        store.setItem("hh_name", r.username);

        return true;
    }
    catch (e) { return false; }
}

const fmt = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");

function panel(title, rows, foot) {

    let el = document.getElementById("hh-board");

    if (!el) {

        el = document.createElement("div");

        el.id = "hh-board";

        el.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1500;min-width:300px;max-width:92vw;padding:20px 26px;" +
            "background:rgba(8,6,6,.94);border:2px solid #a50f18;border-radius:10px;color:#e6dfcc;font:16px Georgia,serif;text-align:center;box-shadow:0 0 40px #000;";

        el.addEventListener("click", () => el.remove());

        document.body.appendChild(el);
    }

    el.innerHTML = "<div style='font-size:22px;color:#e01b24;letter-spacing:.12em;margin-bottom:10px'>" + title + "</div>" +
        rows.map((r) => "<div style='display:flex;justify-content:space-between;gap:24px;padding:3px 0;border-bottom:1px solid #2a2222'><span>" + r[0] + "</span><span>" + r[1] + "</span></div>").join("") +
        "<div style='margin-top:12px;font-size:12px;color:#8a8470'>" + (foot || "") + "  (tap to close)</div>";

    setTimeout(() => el.remove(), 20000);
}

async function board() {

    const j = await call("GET", "/api/game/leaderboard");

    panel("FASTEST ESCAPES", j.board.length ? j.board.map((b) => [b.rank + ".  " + b.name, fmt(b.seconds) + (b.deaths ? "  (" + b.deaths + " deaths)" : "")]) : [["Nobody has escaped yet", ""]], "");

    return j.board;
}

// Serialize writes so that a slow previous request cannot roll back a retry.
let pending=Promise.resolve();
function count(flags){return ALL.filter(id=>flags.includes("pz_"+id)).length}
function pushProgress(){
    if(restoring || !online)return pending;
    const data={version:80, flags:[...inventory.flags], items:[...inventory.items],
        checkpoint:loadSave(), caseData:theCase(), keySpot:inventory.keySpot,
        deaths, started:Number(store.getItem("hh_t0")||0)};
    const account=token;
    pending=pending.then(async()=>{
        if(restoring || (account && token!==account) || !await ensureLogin())return;
        await call("PUT","/api/progress",{data,puzzles:count(data.flags)});
    }).catch(()=>{});
    return pending;
}

// ---------------------------------------------------- the game tells us what happens
events.on("game-begin", () => {

    store.setItem("hh_t0", String(Date.now()));

    deaths = 0;

    store.setItem("hh_deaths", "0");
});

events.on("player-died", () => { deaths++; store.setItem("hh_deaths", String(deaths)); });

for(const event of ["puzzle-solved","player-died","checkpoint","gameover-story"]){
    events.on(event,()=>queueMicrotask(pushProgress));
}

events.on("gameover-story", async () => {

    if (!online || !(await ensureLogin())) return;

    const t0 = Number(store.getItem("hh_t0") || 0);

    const seconds = t0 ? Math.round((Date.now() - t0) / 1000) : 0;

    try {

        const r = await call("POST", "/api/game/score", { seconds, deaths });

        const b = await call("GET", "/api/game/leaderboard");

        panel("YOU ESCAPED", [["Your time", fmt(seconds)], ["Deaths", String(deaths)], ["Rank", "#" + r.rank]].concat(b.board.slice(0, 5).map((x) => [x.rank + ". " + x.name, fmt(x.seconds)])), "Heaven Hostel leaderboard");
    }
    catch (e) { /* too fast / offline: no score */ }
});

// ---------------------------------------------------- console helpers
window.hhLeaderboard = async () => { try { return await board(); } catch (e) { return "no server: " + e.message; } };

window.hhRegister = async (name, pass) => {

    const r = await call("POST", "/api/auth/register", { username: name, password: pass });

    token = r.token; store.setItem("hh_token", token); store.setItem("hh_name", r.username);

    online=true;
    await pushProgress();

    return "welcome, " + r.username;
};

window.hhLogin = async (name, pass) => {

    const r = await call("POST", "/api/auth/login", { username: name, password: pass });

    token = r.token; store.setItem("hh_token", token); store.setItem("hh_name", r.username);

    online=true;
    return "logged in as " + r.username + "  (hhLoad() brings your cloud save here)";
};

window.hhLoad = async () => {

    if(!store.persistent)return "Allow browser storage before loading across a reload.";
    await pending;
    const {data}=await call("GET","/api/progress");
    if(!data)return "no cloud save yet";
    if(![data.flags,data.items].every(a=>Array.isArray(a)&&a.every(v=>typeof v==="string")))
        return "Invalid cloud save.";
    const c=data.caseData;
    if(data.version>=80 && !(c?.v===6 && c.rooms && c.keys && c.book && c.radio &&
        c.candles && c.fuse && c.cellar && KEY_SPOTS.includes(data.keySpot)))
        return "Incomplete puzzle data. Your local game has been kept.";
    const inside=data.flags.some(f=>["gate_broken","gate_locked_in","main_unlocked"].includes(f));
    const point=validSave(data.checkpoint)||{x:inside?21:38,y:1.7,z:0,yaw:Math.PI/2};
    const values={
        hh_items:JSON.stringify({items:data.items,flags:data.flags}),
        [SAVE_KEY]:JSON.stringify(point),
        hh_deaths:String(data.deaths||0),hh_t0:String(data.started||Date.now())
    };
    if(data.version>=80){
        values.hh_case=JSON.stringify(c);
        values.hh_keyspot=data.keySpot;
    }
    const previous=Object.keys(values).map(k=>[k,store.getItem(k)]);
    for(const [k,v] of Object.entries(values))store.setItem(k,v);
    if(!store.persistent){
        for(const [k,v] of previous)store.setItem(k,v);
        return "Unable to restore. Check free storage.";
    }
    // During pagehide the old player must not overwrite the restored point.
    restoring=true;
    window.__game?.touchControls?.release();
    window.hhRestoring=true;
    location.reload();
    return "Cloud save loaded ("+count(data.flags)+" puzzles).";
};

// is there a server?
if(navigator.onLine!==false && new URLSearchParams(location.search).get("local")!=="1")fetch(API + "/api/health").then((r) => r.ok ? r.json() : null).then((j) => { online = !!(j && j.ok); }).catch(() => { online = false; });

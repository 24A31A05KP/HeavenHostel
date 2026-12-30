import { store } from "./checkpoint.js";
import { audio } from "./audio.js";
import { events } from "./events.js";
import { inventory } from "./inventory.js";

// ======================================================
// RAMU'S VOICE
//
//   - speak(text, {x,y,z, vol})   a low, slow, creepy voice (the browser's speech voice pushed
//                                 down and slowed) plus a subtitle, so it also works when the
//                                 phone has no speech voice.  The position decides how LOUD it is
//                                 (the Web Speech API cannot be panned), and a breath + laugh are
//                                 added through the game's own spatial audio.
//   - the scene at the main door:  you open the door -> a pause -> the voice from inside the dark
//                                 hostel -> a laugh -> steps going away.  The ghost MODEL is NOT
//                                 shown: he only starts walking later (ghosts.js listens to
//                                 "ghost-door-voice-done").
//   - taunt(pos)                  what he says when he stands near your hiding place (ghosts.js)
//
// Want a real recorded voice?  Put your own .mp3 files in  frontend/audio/  and call
// playClip("name") - see CLIPS below.
// ======================================================

const rnd = (a, b) => a + Math.random() * (b - a);

let sub = null, subTimer = 0;

function subtitle(text, ms) {

    if (!sub) {

        sub = document.createElement("div");

        sub.id = "hh-ghost-sub";

        sub.style.cssText = "position:fixed;left:50%;bottom:17%;transform:translateX(-50%);max-width:82vw;z-index:56;" +
            "pointer-events:none;text-align:center;font:italic 21px Georgia,serif;letter-spacing:.04em;color:#d8b8b0;" +
            "text-shadow:0 0 8px #000,0 0 18px #5a0000;opacity:0;transition:opacity .35s ease";

        document.body.appendChild(sub);
    }

    sub.textContent = text;

    sub.style.opacity = "1";

    clearTimeout(subTimer);

    subTimer = setTimeout(() => { sub.style.opacity = "0"; }, ms);
}

let voicePick = null;

function pickVoice() {

    if (voicePick || typeof speechSynthesis === "undefined") return voicePick;

    const vs = speechSynthesis.getVoices() || [];

    const en = vs.filter((v) => /^en/i.test(v.lang));

    voicePick = en.find((v) => /male|david|daniel|alex|fred|george|mark|james|guy/i.test(v.name) && !/female/i.test(v.name))
        || en.find((v) => !/female|zira|samantha|susan/i.test(v.name))
        || en[0] || vs[0] || null;

    return voicePick;
}

if (typeof speechSynthesis !== "undefined") {

    try { speechSynthesis.onvoiceschanged = () => { voicePick = null; pickVoice(); }; } catch (e) { /* ignore */ }
}

// how loud, from where he stands (0 .. 1)
function loudness(x, z, base) {

    const c = audio.cam;

    if (!c || x === undefined) return base === undefined ? 0.9 : base;

    const d = Math.hypot(x - c.position.x, z - c.position.z);

    return Math.max(0.25, Math.min(1, (base === undefined ? 1 : base) * (1.15 - d * 0.045)));
}

export function speak(text, o) {

    o = o || {};

    const ms = Math.max(1600, text.length * 85);

    subtitle(text, ms + 500);

    if (typeof speechSynthesis !== "undefined" && !o.silent) {

        // (v25) the speech engine of some phones / PCs can hold the game for a moment when it starts:
        // it is started a little later, never on the same frame, and an old queue never piles up
        setTimeout(() => { try { speakNow(text, o); } catch (e) { /* no speech */ } }, 60);
    }
    return new Promise((res) => setTimeout(res, ms));
}
function speakNow(text, o) {
    if(audio.mode!=="game"||audio.paused||audio.gameMuted||audio.ramu?.active("line")||
       !audio.vol.master||!audio.vol.sfx)return;
    {
        try {
            try { if (speechSynthesis.pending) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
            const u = new SpeechSynthesisUtterance(text);
            const v = pickVoice();

            if (v) u.voice = v;

            u.pitch = 0;
            u.rate = o.rate || 0.5;                       // (v23) slower and deeper: a scarier voice
            u.volume = Math.min(1,loudness(o.x, o.z, o.vol)*audio.vol.master*audio.vol.sfx);
            speechSynthesis.speak(u);
            // a hollow echo of the last words, even slower and quieter, like a second voice behind the first
            const e2 = new SpeechSynthesisUtterance(text.replace(/[.!?]+/g, "").split(/\s+/).slice(-2).join("... ") + "...");
            if (v) e2.voice = v;
            e2.pitch = 0; e2.rate = 0.32; e2.volume = u.volume * 0.55;
            speechSynthesis.speak(e2);
            try { audio.ghostSfx("breath", o.x === undefined ? 12.6 : o.x, 1.5, o.z === undefined ? 0 : o.z, 0.6); } catch (err) { /* ignore */ }
        }
        catch (e) { /* no speech on this device: the subtitle still shows */ }
    }
}
const wait = (ms) => new Promise((res) => setTimeout(res, ms));

// ---------- the scene at the main hostel door ----------
const DOOR_IN = { x: 12.6, y: 1.6, z: 0 };

let doorBusy = false, doorEpoch = 0;
inventory.resetHooks.push(() => { doorBusy = false; ++doorEpoch; });

async function doorScene() {

    if (doorBusy || inventory.flag("door_voiced") || inventory.flag("game_finished")) return;

    doorBusy = true;
    const epoch = doorEpoch;

    inventory.setFlag("door_voiced");

    // nothing at first: the door is open and the hostel is quiet
    await wait(rnd(1500, 3200));
    if (epoch !== doorEpoch) return;

    audio.ghostSfx("breath", DOOR_IN.x, DOOR_IN.y, DOOR_IN.z, 0.7,true);

    await wait(rnd(900, 1500));
    if (epoch !== doorEpoch) return;

    // (v58) his recorded warning from the dark hostel; the old speech-engine lines only play if the file is missing
    const warnLen = audio.ghostVoice("door_warning", DOOR_IN.x - 1, DOOR_IN.y, DOOR_IN.z, 1.0);
    if (warnLen > 0) {
        await wait(warnLen * 1000 + 500);
        if (epoch !== doorEpoch) return;
    }
    else if(!audio.sample("gv_door_warning")) {
        await speak("You came inside...", { x: DOOR_IN.x, z: DOOR_IN.z });
        if (epoch !== doorEpoch) return;
        await wait(rnd(500, 900));
        if (epoch !== doorEpoch) return;
        await speak("Now you are dead!", { x: DOOR_IN.x, z: DOOR_IN.z, rate: 0.55 });
        if (epoch !== doorEpoch) return;
        await wait(rnd(700, 1200));
        if (epoch !== doorEpoch) return;
        await speak("Come inside... You will be dead!", { x: DOOR_IN.x - 1, z: DOOR_IN.z });
        if (epoch !== doorEpoch) return;
        await wait(300);
        if (epoch !== doorEpoch) return;
    }

    // (v24) a much scarier laugh: three of them, louder, from different places in the dark, the last one low and slow
    audio.ghostLaugh(DOOR_IN.x - 2, DOOR_IN.y, DOOR_IN.z, 1.0);
    await wait(900);
    if (epoch !== doorEpoch) return;
    audio.ghostLaugh(DOOR_IN.x - 5, DOOR_IN.y, DOOR_IN.z + 2.5, 1.0);
    await wait(1100);
    if (epoch !== doorEpoch) return;
    if (warnLen <= 0&&!audio.sample("gv_door_warning")) await speak("You... will... die.", { x: DOOR_IN.x - 3, z: DOOR_IN.z, rate: 0.4, vol: 1.0 });
    if (epoch !== doorEpoch) return;
    audio.ghostLaugh(DOOR_IN.x - 3, DOOR_IN.y, DOOR_IN.z - 2, 1.0);

    // The chain recedes toward the far door.
    await wait(1800);
    if (epoch !== doorEpoch) return;

    audio.chainHit(DOOR_IN.x-6,.16,DOOR_IN.z+2,.39,false,{rate:.94});

    await wait(1400);
    if (epoch !== doorEpoch) return;

    audio.knock(DOOR_IN.x - 7, 1.4, DOOR_IN.z + 2, 0.4);

    // only now may he start walking (ghosts.js)
    events.emit("ghost-door-voice-done");

    doorBusy = false;
}

events.on("door", (kind) => { if (kind === "main") doorScene(); });

// ---------- when he stands near your hiding place ----------
function playerName() {

    let n = "";

    try { n = (store.getItem("hh_player_name") || store.getItem("hh_name") || "").trim(); } catch (e) { /* ignore */ }

    return n || "friend";
}

const TAUNTS = [
    (n) => "Where are you, " + n + "?",
    () => "Come out! Let's play a game!",
    () => "I know you are hiding somewhere!",
    () => "Come on... I can see you!",
    (n) => n + "... I can hear you breathing...",
    () => "Hide and seek... my favourite game."
];

let lastTaunt = -1, tauntAt = 0;

// (v58) his recorded lines: what he says in each moment (the text is only the subtitle)
const LINES = {
    where: "Where are you?", hear: "I can hear you...", find: "I'll find you...", behind: "I'm behind you...",
    run: "Run... before I find you...", there: "There you are...", escape: "You cannot escape..."
};
let lineEnd = -1e9, lastClip = "";

// he says one of the recorded lines from (x,z); never two at once and not too often. returns true if it played
export function talking() { return performance.now()<lineEnd; }

export function voiceLine(key, x, z, vol, gap, y=1.5) {
    const now = performance.now();
    if (now < lineEnd + (gap === undefined ? 7000 : gap)) return false;
    const len = audio.ghostVoice(key, x, y, z, vol === undefined ? 1 : vol);
    if (!len) return false;
    lastClip = key;
    lineEnd = now + len * 1000;
    subtitle(LINES[key] || "", len * 1000 + 300);
    return true;
}

// x,z = where he stands. returns true if he spoke
// Use only the existing recordings. The next cue depends on what Ramu
// actually heard or saw. All gameplay lines share the same cooldown.
const responses = {
    above:["there","find"], below:["run","there"], found:["there","escape"],
    tunnel:["hear","find"], latch:["hear","where"], impact:["where","hear"],
    noise:["hear","where"], lost:["where","find"], witness:["escape","there"],
    chase:["there","run"], repeated:["escape","find"], return:["find","where"]
};
export function respond(event, pos) {
    const choices=responses[event];
    if (!choices || doorBusy) return false;
    const key=choices[0]===lastClip ? choices[1] : choices[0];
    return voiceLine(key,pos.x,pos.z,0.94,6500,pos.y+1.52);
}

export function taunt(x, z, y=1.5) {
    const now = performance.now();
    if (doorBusy || now < lineEnd+3000 || now - tauntAt < 14000) return false;
    // (v58) a recorded line when he stands near your hiding place
    const keys = ["where", "hear", "find", "escape"].filter((k) => k !== lastClip);
    const pick = keys[Math.floor(Math.random() * keys.length)];
    if (voiceLine(pick, x, z, 0.95, 0, y)) {
        tauntAt = now;
        lastClip = pick;
        setTimeout(() => audio.ghostLaugh(x, 1.4, z, 0.5), 3200);
        return true;
    }
    if(audio.sample("gv_"+pick))return false;
    tauntAt = now;
    let i;

    do { i = Math.floor(Math.random() * TAUNTS.length); } while (i === lastTaunt && TAUNTS.length > 1);

    lastTaunt = i;

    const line = TAUNTS[i](playerName());

    speak(line, { x, z, vol: 0.9 });

    setTimeout(() => audio.ghostLaugh(x, 1.4, z, 0.55), 1200 + line.length * 40);

    return true;
}

// the game is paused / reset: stop talking
events.on("outro-start", () => { audio.stopHunter(); try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } });

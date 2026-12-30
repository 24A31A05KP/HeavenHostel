// ======================================================
// CONTROLS HINT (v23)
// A small strip that tells the player the keys, on a computer and on a phone.
// It shows when you start / resume the game, and fades after a few seconds.
// ======================================================
import { IS_TOUCH } from "./touch.js";

let box = null, timer = 0;

function make() {
    const st = document.createElement("style");
    st.textContent = "#hh-keys{position:fixed;left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom));z-index:760;" +
        "background:rgba(8,8,8,.7);border:1px solid rgba(160,130,80,.55);border-radius:8px;padding:7px 14px;color:#d9d0b6;" +
        "font:13px/1.5 var(--text-font,monospace);letter-spacing:.04em;text-align:center;pointer-events:none;opacity:0;transition:opacity .6s;max-width:94vw}" +
        "#hh-keys b{color:#e8c36a;font-weight:700}#hh-keys.on{opacity:1}";
    st.textContent+="#hh-keys{box-sizing:border-box}body.touch #hh-keys{max-width:min(350px,calc(100vw - 323px));font:13px/1.35 system-ui,sans-serif;padding:7px 9px;background:#071416cf;letter-spacing:0}body:not(.playing) #hh-keys{display:none}";
    document.head.appendChild(st);
    box = document.createElement("div");
    box.id = "hh-keys";
    document.body.appendChild(box);
}

export function showControlsHint(ms) {
    if (!box) make();
    box.innerHTML = IS_TOUCH
        ? (document.body.classList.contains("stick-right")
            ? "<b>Right thumb</b> to move<br><b>Left thumb</b> to look"
            : "<b>Left thumb</b> to move<br><b>Right thumb</b> to look")+"<br>Pull past the ring to run"
        : "<b>E</b> open / take &nbsp; <b>C</b> sit &nbsp; <b>B</b> bag &nbsp; <b>Q</b> close a panel &nbsp; <b>F</b> light &nbsp; <b>Esc</b> pause";
    box.classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(() => box.classList.remove("on"), ms || 9000);
}

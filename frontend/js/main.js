import { staminaDisplay } from "./stamina.js";
import { restoreAir } from "./checkpoint.js";
import { freezeTimers, dropFrozenTimers } from "./timefreeze.js";
import * as THREE from
"./vendor/three.module.js";

import { createFloor1 } from "./world.js";

import { Player, FEEL } from "./player.js";

import { CollisionSystem } from "./collision.js";

import { RoomSystem } from "./room.js";

import {
    attachFlashlight, updateHaunted, bindPlayer, setMenuMode,
    setBrightness, resetWorld, zoneOf
} from "./haunted.js";

import { InteractionSystem } from "./interaction.js";

import { audio } from "./audio.js";

import { graveLives } from "./graveLives.js";
import { facade } from "./facade87.js";
import { inventory } from "./inventory.js";
import { closePuzzle } from "./puzzles.js";
import { showControlsHint } from "./controlshint.js";
import { initHint } from "./hint.js";
import { story } from "./story.js";
import { locks } from "./locks.js";
import { ensureKeySpot } from "./yard.js";

import { menu, settings } from "./menu.js";
import { GhostSystem } from "./ghosts.js";
import "./ghostvoice.js";
import { events } from "./events.js";
import { constrained, Resolution } from "./mobile72.js";
import { initTouch, IS_TOUCH } from "./touch.js";
import "./bell.js";   // (only tidies the old bell out of old saves now)
import "./ambience.js";
import "./online.js";


// =========================================
// SCENE, CAMERA, RENDERER
// =========================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x111111);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

// START: outside the gate, on the dirt road, looking at the hostel
const START = { x: 38, y: 1.7, z: 0, yaw: Math.PI / 2 };

inventory.camera = camera;   // (the things you pick up fly to the camera)

// RETRY after a death: inside the compound, a few steps in from the gate
const RETRY = { x: 21, y: 1.7, z: 0, yaw: Math.PI / 2 };

camera.position.set(START.x, START.y, START.z);

const perfGov = new Resolution(IS_TOUCH,constrained(navigator));
const renderer = new THREE.WebGLRenderer({ antialias: !perfGov.limited });
let touchControls=null, contextLost=false, dirty=true, background=false;
let lastWidth=0,lastHeight=0;

document.body.appendChild(renderer.domElement);


// =========================================
// GAME SYSTEMS
// =========================================

const collisionSystem = new CollisionSystem();

const interactionSystem = new InteractionSystem(camera, scene);

// using things makes a small noise that the ghost can hear
interactionSystem.onInteract = object => {
    if (!object.userData.ownNoise) events.emit("interact", object);
};

const roomSystem = new RoomSystem();

createFloor1(scene, collisionSystem, interactionSystem);

import { applyFixes } from "./fixes.js";
applyFixes(scene);
const graves=graveLives(scene,collisionSystem);

// Keep oblique floor, wall and wood textures readable down the hall.
const detail=Math.min(renderer.capabilities.getMaxAnisotropy(),perfGov.limited?4:8);
scene.traverse(o=>{
    if(!o.isMesh)return;
    const tex=o.material?.map;
    if(tex?.generateMipmaps && (o.userData.isFloor || tex.wrapS===THREE.RepeatWrapping ||
        tex.wrapT===THREE.RepeatWrapping) && tex.anisotropy<detail){
        tex.anisotropy=detail;
        tex.needsUpdate=true;
    }
});

import { worldRenderer } from "./visibility.js";
const drawWorld = worldRenderer(scene, camera, renderer);
const drawFront=facade(scene,camera,drawWorld);

collisionSystem.indexStatic();
const player = new Player(camera, collisionSystem);
const showStamina=staminaDisplay();

attachFlashlight(camera);

bindPlayer(player);

setMenuMode(true);

interactionSystem.setOccluders(collisionSystem.objects);
// the ghost of the hostel (ghosts.js + ghostmodel.js)
const ghosts = new GhostSystem({
    scene, camera, player, collisionSystem, interactionSystem
});


// =========================================
// GAME STATE
//   loading -> title/menu -> playing <-> paused
// =========================================

const state = {
    mode: "menu",          // "menu" | "playing" | "paused"
    session: false         // a game is running (can be resumed)
};

function placePlayer(x, y, z, yaw) {
    player.stamina.reset();player.running=false;

    player.gaitSpeed=player.stride=player.bobTime=player._stepPhase=0;
    player.shakeAmt=player.shakeT=0;
    player._spDir=player._stuck=player._safeT=player._trapT=0;
    player.stick=player._safe=player._trapPos=player.onSpiral=player._groundSpiral=null;
    player.onStairs=player._groundIsStair=false;
    player.ignoreDoors.clear();
    player.camY = y;

    player.yaw = yaw;

    player.pitch = 0;

    if(player.hidden)player.exitHide();
    player.pos.set(x,y,z);
    player.hidden = false;

    player.hideSpot = null;

    player.anim = null;

    player.verticalVelocity = 0;

    player.grounded = true;

    player.roofFlight=player.onProp=player.jumpHeld=false;
    player._airTop = null;

    player.fatalFall = 0;

    player.fallDrop = 0;
    player.dropSaved=false;

    for (const k in player.keys) player.keys[k] = false;

    camera.position.copy(player.pos);
    camera.rotation.set(0,yaw,0,"YXZ");
    camera.updateMatrixWorld(true);
    interactionSystem.hide();
}


// =========================================
// SETTINGS (quality, sensitivity, brightness, shake)
// =========================================

function syncDisplay() {
    const width=Math.max(1,window.innerWidth),height=Math.max(1,window.innerHeight);
    perfGov.configure(settings.quality,settings.resolution,window.devicePixelRatio,width,height);
    if(contextLost)return;
    const resized=width!==lastWidth||height!==lastHeight;
    if(resized){
        lastWidth=width;lastHeight=height;
        camera.aspect=width/height;
        camera.updateProjectionMatrix();
        perfGov.reset();
    }
    if(resized||renderer.getPixelRatio()!==perfGov.ratio){
        // Resize the drawing buffer once, even if both size and scale changed.
        renderer.setDrawingBufferSize(width,height,perfGov.ratio);
        renderer.domElement.style.width=width+"px";
        renderer.domElement.style.height=height+"px";
        document.getElementById("render-size").textContent=
            "Rendering at "+renderer.domElement.width+" × "+renderer.domElement.height+".";
        dirty=true;
    }
}
function applyQuality(q) {
    syncDisplay();
    dirty=true;
    const fx = scene.userData;

    for (const m of fx.forest || []) m.visible = q !== "low";

    for (const m of fx.grass || []) m.visible = q !== "low";

    for (const m of fx.mist || []) m.visible = q === "high";
}

function applySettings(s) {

    player.sensitivity = 0.002 * s.sens;

    FEEL.roughness = s.shake;

    setBrightness(s.bright);

    applyQuality(s.quality);
}


// =========================================
// START / PAUSE / RESUME
// =========================================

function lockPointer() {

    // a phone has no mouse to lock: the finger drags the view (touch.js)
    if (IS_TOUCH) return;

    document.body.requestPointerLock();
}

function closeAllPanels() {
    // Resolve the current reader before a pause freezes any timers.
    inventory.interruptReader();
    closePuzzle();
}
// nothing may be opened or clicked while the ghost is killing or dragging you
inventory.blocked = () => !!(ghosts && (ghosts.kill || ghosts.dead));

// the pause menu (Esc / leaving pointer lock on a computer, the II button on a phone)
function pauseGame() {

    if (state.mode !== "playing") return;

    state.mode = "paused";
    touchControls?.release();
    dirty=true;

    closeAllPanels();   // (v23) a puzzle / letter / bag never stays open on top of the pause menu

    for (const k in player.keys) player.keys[k] = false;

    interactionSystem.hide();

    menu.save(player);
    if(!menu.practice)events.emit("checkpoint");

    menu.showPause();

    audio.setPaused(true);

    // everything stands still: sounds silent, scenes and timers frozen (until Resume)
    audio.setGameMute(true);

    freezeTimers(true);
}

ghosts.graves=graves;
// A grab is lethal. A reload during the animation must not undo the cost.
events.on("ghost-kill",()=>{
    if(state.mode!=="playing"||menu.practice)return;
    inventory.loseLife();
    if(!inventory.lives)menu.clearCheckpoint();
});

function startPlaying() {
    graves.sync(inventory.lives);
    resetFrameTime();
    killSince=0;
    lastGood=player.pos.clone();
    if(!menu.practice)story.restoreProgress();

    state.mode = "playing";

    state.session = true;

    dropFrozenTimers();

    audio.setGameMute(false);

    menu.sessionActive = true;

    menu.hideAll();
    setMenuMode(false);
    ghosts.suspend(false);
    ghosts.showDifficulty(false);
    audio.setPaused(false);
    audio.setMode("game");
    showControlsHint(9000);   // (v23) the keys, on a computer and on a phone

    menu.lastPos = null;

    lockPointer();
}

function enterMenuMode() {
    touchControls?.release();

    state.mode = "menu";
    setMenuMode(true);
    ghosts.suspend(true);
    interactionSystem.hide();
    audio.setMode("menu");
    // a running game stays frozen behind the menu (no sound, no timers) until Resume
    audio.setGameMute(true);
    if (state.session) freezeTimers(true);
}

// (v29) the HINT button / H key: an advertisement, then you can ask the game questions (hint.js)
initHint({
    canOpen: () => state.mode === "playing" && !ghosts.cinematic && !ghosts.kill && !ghosts.dead && !inventory.reading,
    onOpen: () => {
        state.mode = "hint";
        touchControls?.release();
        for (const k in player.keys) player.keys[k] = false;
        interactionSystem.hide();
        audio.setGameMute(true);
        freezeTimers(true);
        try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignore */ }
        return true;
    },
    onClose: () => {
        state.mode = "playing";
        for (const k in player.keys) player.keys[k] = false;
        audio.setGameMute(false);
        freezeTimers(false);
        lockPointer();
    }
});
// Save only once when pagehide and visibilitychange arrive together.
// Returning leaves the pause menu in charge until the player taps Resume.
const portrait=()=>IS_TOUCH&&window.innerHeight>window.innerWidth;
function leavePage(){
    if(background)return;
    background=true;
    touchControls?.release();
    if(state.mode==="playing")pauseGame();
    if(audio.ctx?.state==="running")audio.ctx.suspend().catch(()=>{});
}
function returnPage(){
    if(document.hidden||!background)return;
    background=false;
    resetFrameTime();
    syncDisplay();dirty=true;
    audio.resume();
}
document.addEventListener("visibilitychange",()=>document.hidden?leavePage():returnPage());
window.addEventListener("pagehide",leavePage);
window.addEventListener("hh-device-pause",()=>{if(state.mode==="playing")pauseGame()});
window.addEventListener("pageshow",returnPage);
renderer.domElement.addEventListener("webglcontextlost",e=>{
    e.preventDefault();contextLost=true;
    if(state.mode==="playing")pauseGame();
});
renderer.domElement.addEventListener("webglcontextrestored",()=>{
    contextLost=false;lastWidth=0;resetFrameTime();applyQuality(settings.quality);
});

document.addEventListener("pointerlockchange", () => {

    if (IS_TOUCH) return;

    const locked = document.pointerLockElement === document.body;

    if (!locked && state.mode === "playing") pauseGame();
});

document.addEventListener("pointerlockerror", () => {

    if (IS_TOUCH) return;

    // A failed mouse capture is a normal pause, including paper cleanup.
    pauseGame();
});

document.addEventListener("keydown", (event) => {

    if (state.mode !== "playing" || ghosts.cinematic || ghosts.kill || ghosts.dead) return;

    // Practice Mode: G = Ghost 3D Model View
    if (event.key.toLowerCase() === "g" && menu.practice) { menu.openGhostViewInPractice(); return; }

    if (event.key.toLowerCase() === "e" && !event.repeat) {

        interactionSystem.interact("E");
    }

    // C = sit / sleep / swing  (E stays for opening, hiding and picking up)
    if (event.key.toLowerCase() === "c") {

        interactionSystem.interact("C");
    }
});


// ======================================================
// WHEN THE GHOST HAS KILLED YOU
// ======================================================
function retryGame() {
    if(!ghosts.dead)return;
    closeAllPanels();
    touchControls?.release();
    if(menu.practice){
        ghosts.reset(false);
        resetWorld();
        placePlayer(0,1.7,2.4,0);
        startPlaying();
        return;
    }
    if(!inventory.lives){
        menu.hooks.onNew();
        return;
    }
    returnToGate();
}

function returnToGate(){
    ghosts.reset(true);
    resetWorld();
    // the clues, locks and items you found stay as they were
    ensureKeySpot();
    locks.refresh();
    story.refresh();
    menu.stopPractice();
    // after a death you come back INSIDE the gate (the gate stays shut behind you)
    inventory.setFlag("gate_broken");
    inventory.setFlag("gate_locked_in");
    locks.refresh();
    placePlayer(RETRY.x, RETRY.y, RETRY.z, RETRY.yaw);
    menu.save(player);
    inventory.finishRetry();
    events.emit("checkpoint");
    startPlaying();
}
ghosts.hooks.retry = retryGame;
// the hidden room at the end: the ghost can not follow you there
events.on("hidden-room", () => { ghosts.suspended = true; });
events.on("hostel-again", () => { ghosts.suspended = false; ghosts.cool = 3; });
story.onEnd = () => ghosts.hooks.menu();
ghosts.hooks.menu = () => {
    ghosts.reset(false);
    state.session = false;
    menu.sessionActive = false;
    enterMenuMode();
    menu.show("title");
};
ghosts.onDeathScreen = () => {
    if(!menu.practice&&!inventory.lives)menu.clearCheckpoint();
    // nothing may react to the mouse / pointer lock any more
    state.mode = "menu";
    state.session = false;
    menu.sessionActive = false;
    setMenuMode(true);
    interactionSystem.hide();
    audio.setMode("off");
    document.body.classList.remove("playing");
    if(!menu.practice)graves.start(ghosts,inventory.lives);
    if (document.pointerLockElement) document.exitPointerLock();
};
menu.init({

    onSettings(s) {

        applySettings(s);
    },

    onNew() {
        ghosts.reset(true);
        resetWorld();

        // empty the bag, put the items back, relock the cellar
        inventory.reset();
        events.emit("game-begin");

        story.refresh();

        menu.stopPractice();

        placePlayer(START.x, START.y, START.z, START.yaw);
        menu.save(player);

        startPlaying();
    },

    onContinue(save) {
        if(!inventory.lives){menu.show("menu");return;}
        if(inventory.flag("gate_retry_pending")){returnToGate();return;}
        // A completed run can replay the ending. Never strand a returning
        // player in the empty yard after the escape walk has finished.
        if(inventory.flag("game_finished")){
            menu.stopPractice();
            ghosts.reset(false);
            startPlaying();
            story.outroPictures(true);
            return;
        }
        ghosts.reset(true);
        resetWorld();

        menu.stopPractice();

        ensureKeySpot();

        locks.refresh();

        story.refresh();

        if (save) {

            placePlayer(save.x, save.y, save.z, save.yaw);
            restoreAir(player,save);
            player.stamina.reset(save.stamina);
        }
        else {

            placePlayer(START.x, START.y, START.z, START.yaw);
        }

        startPlaying();
    },

    onPractice() {
        ghosts.reset(false);
        resetWorld();

        // inside the ground-floor hall
        placePlayer(0, 1.7, 2.4, 0);

        menu.startPractice();

        startPlaying();
    },

    onResume() {
        if(background||document.hidden||contextLost||portrait()) {menu.showPause();return}
        resetFrameTime();
        audio.resume();

        state.mode = "playing";

        menu.hideAll();

        setMenuMode(false);

        ghosts.suspend(false);

        audio.setPaused(false);

        audio.setMode("game");

        // Restore cover acoustics without re-triggering the door or AI.
        audio.restoreCover(player);
        // sounds and timers carry on from the very moment the game was stopped
        audio.setGameMute(false);

        freezeTimers(false);

        lockPointer();
    },

    onQuitToMenu() {

        menu.save(player);

        enterMenuMode();
    },

    onMenuShown(name) {
        ghosts.showDifficulty(name === "title" || name === "menu" || name === "choice");

        // title / menus use the slow camera drift and the menu music
        if (name === "title" || name === "menu" || name === "choice") {

            if (state.mode === "playing" || state.mode === "paused") {

                // came back from the game: keep session so it can be resumed
                enterMenuMode();
            }

            if (audio.ready && audio.mode !== "menu" && state.mode === "menu") {

                audio.setMode("menu");
            }
        }
    },

    onAudioReady() {

        audio.setVolumes(settings);
    }
});

// footsteps follow the head bob
player.onStep = (running) => {

    audio.footstep(audio.surface(player.pos, player.onStairs), running);
    if (!player.hidden && player.stride>.04 && !player.swing)
        events.emit("world-sound",{kind:"step",at:player.pos,radius:running?16:player.stride<.58?3:7});
};

touchControls=initTouch({player,interaction:interactionSystem,pause:pauseGame,settings,
    enabled:()=>state.mode==="playing"&&!ghosts.cinematic&&!ghosts.dead&&!ghosts.kill});

const loading = document.getElementById("loading");

loading.classList.add("gone");


// =========================================
// GAME LOOP
// =========================================

const clock = new THREE.Clock();
// (v25) SAFETY: one failing system must never freeze the whole game.  Every step of the frame is run
// guarded; a failure is logged (first few times only) and the frame carries on and is still drawn.
const hhFails = {};
function safe(name, fn) {
    try { fn(); return true; }
    catch (e) {
        hhFails[name] = (hhFails[name] || 0) + 1;
        if (hhFails[name] <= 3) console.error("[hh] " + name + " failed (game carries on):", e);
        return false;
    }
}
let lastGood = null, killSince = 0;
let lastReal = performance.now() / 1000;

let pausedTotal = 0;
function resetFrameTime(){
    const now=performance.now()/1000;
    pausedTotal+=now-lastReal;lastReal=now;
    clock.getDelta();perfGov.reset();
}

// Limit GPU submissions only. Input, timers, audio and collision use the real clock.
let nextDraw=0;
function animate() {

    requestAnimationFrame(animate);

    if(background||document.hidden||contextLost)return;
    if(state.mode==="playing"&&portrait())pauseGame();
    const rawDelta = clock.getDelta();

    const delta = Math.min(rawDelta, 0.1);

    const real = performance.now() / 1000;

    if(perfGov.tick(rawDelta,state.mode==="playing"&&!inventory.reading&&!ghosts.cinematic)){
        syncDisplay();
    }
    touchControls?.tick(delta);
    // GAME CLOCK: does not run while the pause menu / menu is open, so the ghost's timers,
    // cooldowns and searches stand still too and carry on exactly where they stopped
    showStamina(player,state.mode==="playing" && !inventory.reading && !story.busy && !ghosts.cinematic && !ghosts.kill && !ghosts.dead && !graves.active && !inventory.flag("game_finished"));
    const covered = story.busy && inventory.reading && state.mode==="playing" && !ghosts.cinematic;
    if (state.mode !== "playing" || covered) pausedTotal += real - lastReal;

    lastReal = real;

    const t = real - pausedTotal;

    if(ghosts.dead){
        if(graves.active){
            const changed=graves.step(delta);
            if(changed||dirty){
                // Hold the underlying frame while the captured pieces fall.
                if(!graves.frozen||dirty)drawWorld();
                graves.afterDraw(renderer.domElement);dirty=false;
            }
        }
        return;
    }
    const screen=document.body.dataset.screen;
    if(state.mode!=="playing" && ["title","menu","settings","choice","ach","pause"].includes(screen)){
        audio.updateMenu(delta);
        drawFront(real,screen,dirty);dirty=false;
        return;
    }
    // Chapter cards fill the viewport. Their DOM, keyboard and touch handlers
    // keep running while WebGL and the world clock take a break.

    if(covered){
        for(const key in player.keys)player.keys[key]=false;
        return;
    }
    if (state.mode==="paused"&&!dirty)return;
    if (state.mode === "playing") {

        // (v23) the ghost is killing / dragging you: every panel closes and nothing can be opened
        if ((ghosts.kill || ghosts.dead) && (inventory.reading || inventory.mode || inventory.readerFlights.size)) closeAllPanels();

        safe("reader-watch", () => inventory.watchdog(delta));

        // the game stands still while a letter / book / the bag is open
        if (inventory.reading) {

            for (const k in player.keys) {
                player.keys[k] = false;
            }
        }

        // (the ghost takes the camera while he is killing you)
if (!ghosts.cinematic) {
            safe("player", () => player.update(delta,inventory.reading));
            // a bad number in the position (NaN) would freeze everything: go back to the last good spot
            const pp = player.pos;
            if (!isFinite(pp.x + pp.y + pp.z)) {
                if (lastGood) { player.pos.set(lastGood.x, lastGood.y, lastGood.z); player.camY = lastGood.y; }
                else placePlayer(START.x, START.y, START.z, START.yaw);
            }
            else lastGood = { x: pp.x, y: pp.y, z: pp.z };
        }

        // Write once on crossing the fatal threshold, even between autosaves.
        if(!player.grounded && player.fallDrop>player.deadlyFall && !player.dropSaved){
            menu.save(player);
            player.dropSaved=true;
        }
        if(player.grounded)player.dropSaved=false;
        // a fall from the roof (more than 6 m) kills
        if (player.fatalFall && !ghosts.dead) {

            const drop = player.fatalFall;

            player.fatalFall = 0;

safe("fall", () => ghosts.fallDeath(drop));
        }
if (!inventory.reading) {
            const ok = safe("ghost", () => ghosts.update(delta, t));
            if (!ok && (hhFails.ghost || 0) % 20 === 0) safe("ghost-reset", () => ghosts.reset(true));   // keeps failing: start him afresh
        }
        // a ghost scene (kill / drag) that never ends would leave you with nothing working: after 40 s it is cleared
        if (ghosts.kill && !ghosts.dead) {
            killSince += delta;
            if (killSince > 40) { killSince = 0; safe("kill-clear", () => { ghosts.reset(true); }); }
        }
        else killSince = 0;
        safe("haunted", () => updateHaunted(t, delta, camera, true));
        safe("rooms", () => roomSystem.update(camera.position));
        if (ghosts.cinematic) safe("hide", () => interactionSystem.hide());
        else safe("interact", () => interactionSystem.update());
        safe("menu", () => menu.tick(player, delta));
    }
    else if (state.mode === "paused") {

        updateHaunted(t, delta, camera, false);
    }
    else if (state.session) {

        // a running game is behind the menu: it stands still exactly where you stopped
        // (no jump to the gate); Resume carries on from here
        updateHaunted(t, delta, camera, false);

        audio.updateMenu(delta);        // (the menu sound, as before)
    }
    else {

        // title / menus: the camera slowly drifts in front of the gate
        camera.position.set(
            36 + Math.sin(real * 0.1) * 0.7,
            1.95 + Math.sin(real * 0.23) * 0.05,
            Math.sin(real * 0.07) * 1.4
        );

        camera.rotation.set(
            0.05 + Math.sin(real * 0.13) * 0.012,
            Math.PI / 2 + Math.sin(real * 0.08) * 0.05,
            Math.sin(real * 0.11) * 0.004,
            "YXZ"
        );

        updateHaunted(real, delta, camera, false);

        audio.updateMenu(delta);
    }

    if(settings.frameLimit==="save"&&state.mode==="playing"){
        const now=performance.now();
        const step=1000/30;
        if(!dirty&&now+1<nextDraw)return;
        nextDraw=dirty||now-nextDraw>step?now+step:nextDraw+step;
    }else nextDraw=0;
    if(safe("render", () => drawWorld()))dirty=false;
}
animate();

// small hook for testing / tweaking from the browser console
import { theCase } from "./gen.js";
window.__game = { graves,drawFront, theCase, THREE, scene, camera, renderer, player, ghosts, inventory, audio, interactionSystem, collisionSystem, drawWorld, state, placePlayer, startPlaying, perfGov, touchControls };


// =========================================
// WINDOW RESIZE
// =========================================

window.addEventListener("resize", () => {
    if(portrait()&&state.mode==="playing")pauseGame();
    if(!background)syncDisplay();
});

import {prepareOffline} from "./offline.js";
prepareOffline();

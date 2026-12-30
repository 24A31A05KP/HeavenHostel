import { Stamina } from "./stamina.js";
import * as THREE from
"./vendor/three.module.js";

import { BUILDING_Z0, BUILDING_Z1, ROOF_STEPS, inVoid } from "./layout.js";


// ======================================================
// FEEL SETTINGS  (change these to tune the game)
// ======================================================

// 0 = smooth camera, 1 = rough (default), 2 = very rough
export const FEEL = { roughness: 1 };

const WALK_BOB_HEIGHT = 0.05;

const RUN_BOB_HEIGHT = 0.09;

const WALK_BOB_SPEED = 9;

const RUN_BOB_SPEED = 14;


// ======================================================
// PLAYER
// ======================================================

export class Player {

    constructor(camera, collisionSystem) {

        this.camera = camera;

        this.collisionSystem = collisionSystem;


        // ----- body -----
        this.playerHeight = 1.7;

        this.playerRadius = 0.4;

        this.stepUp = 0.3;        // highest step he can climb

        this.stairRadius = 0.2;   // thinner body against stair blocks

        this.snapDown = 0.4;      // sticks to ground going down stairs


        // ----- speed -----
        this.speedScale = 1;       // touch.js sets this lower on phones

        this.walkSpeed = 5;
        this.gaitSpeed=0;

        this.runSpeed = 9;
        this.stamina=new Stamina();
        this.running=false;

        this.gravity = 20;

        // jump: Space.  5.2 m/s with gravity 20 = about 0.68 m high
        this.jumpSpeed = 5.2;
        this.roofFlight=false;
        this.landingProbe=new THREE.Vector3();
        this.onProp=false;
        this.jumpHeld=false;

        this.verticalVelocity = 0;

        this.grounded = true;

        this.onSpiral = null;      // the round stair tower we stand on (or null)

        this._groundSpiral = null;

        // ----- falling (a drop of more than this many metres kills) -----
        this.deadlyFall = 6;

        this._airTop = null;       // highest point of the current fall / jump

        this.fatalFall = 0;        // set to the drop (m) when a fall killed him

        this.fallDrop = 0;         // how far he has fallen right now


        // ----- floors -----
        this.floorHeights = [0, 4, 8, 12];

        // the whole yard around the hostel
        this.worldMin = -75;

        this.worldMax = 75;

        // doors that are touching the player (they never trap him)
        this.ignoreDoors = new Set();

        this.onStairs = false;

        this.camY = camera.position.y;

        // hiding / climbing
        this.hidden = false;

        this.hideSpot = null;

        this.onHideChange = null;

        this.anim = null;

        // mouse sensitivity (menu changes it) and footstep callback
        this.sensitivity = 0.002;

        this.onStep = null;

        this._stepPhase = 0;


        // ----- real position (without camera shake) -----
        this.pos = camera.position.clone();

        // ----- look -----
        this.yaw = 0;

        this.pitch = 0;

        camera.rotation.order = "YXZ";


        // ----- camera feel -----
        this.bobTime = 0;

        this.idleTime = 0;


        // ----- keys -----
        this.keys = {
            forward: false,
            back: false,
            left: false,
            right: false,
            run: false,
            jump: false
        };

        this.setupKeyboard();

        this.setupMouseLook();
    }


    // ==================================================
    // KEYBOARD
    //   W / Arrow Up    -> front
    //   S / Arrow Down  -> back
    //   A / Arrow Left  -> left
    //   D / Arrow Right -> right
    //   Shift           -> run
    // ==================================================

    setKey(code, value) {

        switch (code) {

            case "KeyW":
            case "ArrowUp":
                this.keys.forward = value;
                return true;

            case "KeyS":
            case "ArrowDown":
                this.keys.back = value;
                return true;

            case "KeyA":
            case "ArrowLeft":
                this.keys.left = value;
                return true;

            case "KeyD":
            case "ArrowRight":
                this.keys.right = value;
                return true;

            case "ShiftLeft":
            case "ShiftRight":
                this.keys.run = value;
                return true;

            case "Space":
                this.keys.jump = value;
                return true;
        }

        return false;
    }

    setupKeyboard() {

        document.addEventListener(
            "keydown",
            (event) => {

                if (this.setKey(event.code, true)) {
                    event.preventDefault();
                }
            }
        );

        document.addEventListener(
            "keyup",
            (event) => {

                if (this.setKey(event.code, false)) {
                    event.preventDefault();
                }
            }
        );

        // stop "stuck key" when window loses focus
        window.addEventListener(
            "blur",
            () => {

                for (const k in this.keys) {
                    this.keys[k] = false;
                }
            }
        );
    }


    // ==================================================
    // MOUSE LOOK
    // ==================================================

    // turn the head by (mx, my) pixels: the mouse (locked pointer) and the finger (touch.js)
    lookBy(mx, my) {

                const sensitivity = this.sensitivity;

                this.yaw -=
                    mx * sensitivity;

                this.pitch -=
                    my * sensitivity;

                const maxLook =
                    Math.PI / 2 - 0.1;

                this.pitch =
                    Math.max(
                        -maxLook,
                        Math.min(maxLook, this.pitch)
                    );

                if (this.hidden && this.hideSpot) {

                    const dy = this.yaw - this.hideSpot.yaw;

                                        // a spot may allow a wider view (the swing: look
                    // down at your hands and legs)
                    const yr = this.hideSpot.yawRange || 0.7;
                    const pLo = this.hideSpot.pitchMin !== undefined
                        ? this.hideSpot.pitchMin : -0.35;
                    const pHi = this.hideSpot.pitchMax !== undefined
                        ? this.hideSpot.pitchMax : 0.35;
                    this.yaw =
                        this.hideSpot.yaw +
                        Math.max(-yr, Math.min(yr, dy));
                    this.pitch =
                        Math.max(pLo, Math.min(pHi, this.pitch));
                }
    }

    setupMouseLook() {

        document.addEventListener(
            "mousemove",
            (event) => {

                if (
                    document.pointerLockElement
                    !== document.body
                ) {
                    return;
                }

                this.lookBy(event.movementX, event.movementY);
            }
        );
    }


    // ==================================================
    // MAIN UPDATE
    // ==================================================

    update(delta, freezeEnergy=false) {

        delta = Math.min(delta, 0.05);
        this.running=false;
        if((this.hidden||this.anim)&&!freezeEnergy)this.stamina.step(delta,0,false,false);

        // ----- hiding inside a cabinet: no walking -----
        if (this.hidden) {

            this.updateCamera(delta, false);

            return;
        }

        // ----- ladder climbing -----
        if (this.anim) {

            this.updateAnim(delta);

            this.updateCamera(delta, false);

            return;
        }

        // ----- input -> direction (flat, ignores looking up/down) -----
        let forward = 0;
        let right = 0;

        if (this.keys.forward) forward += 1;
        if (this.keys.back) forward -= 1;
        if (this.keys.right) right += 1;
        if (this.keys.left) right -= 1;

        const length =
            Math.hypot(forward, right);

        if (length > 0) {
            forward /= length;
            right /= length;
        }

        const sin = Math.sin(this.yaw);
        const cos = Math.cos(this.yaw);

        // forward = (-sin, -cos)   right = (cos, -sin)
        const dirX = -sin * (this.stick?.forward ?? forward) + cos * (this.stick?.right ?? right);
        const dirZ = -cos * (this.stick?.forward ?? forward) - sin * (this.stick?.right ?? right);

        // slower on the stairs (walking or running)
        const stairMul = this.onStairs ? 0.55 : 1;

        const sprint=this.keys.run && length>0 && !this.stamina.tired && !freezeEnergy;
        const targetSpeed =
            (sprint
                ? this.runSpeed
                : this.walkSpeed) * stairMul * this.speedScale;

        // Accelerate into a stride. Release stops at once for narrow ledges.
        const stick=this.stick;
        const throttle=stick?stick.amount:1;
        const requested=targetSpeed*throttle;
        this.gaitSpeed=length>0 ? this.gaitSpeed+(requested-this.gaitSpeed)*
            (1-Math.exp(-delta*(requested>this.gaitSpeed?12:19))) : 0;
        const speed=Math.min(this.gaitSpeed,requested*1.15);
        // ----- jump (Space) -----
        if (!this.keys.jump)this.jumpHeld=false;
        if (this.keys.jump && !this.jumpHeld && this.grounded && !this.onStairs) {
            this.jumpHeld=true;
            const foot=this.pos.y-this.playerHeight;
            this.roofFlight=this.collisionSystem.platforms.some(pl=>pl.landingY===12&&
                foot>=pl.y-.04&&this.pos.x>=pl.x0-.64&&this.pos.x<=pl.x1+.64&&
                this.pos.z>=pl.z0-.64&&this.pos.z<=pl.z1+.64);

            this.verticalVelocity = this.roofFlight ? 6.65 : this.jumpSpeed;

            this.grounded = false;
        }

        // never get trapped by a swinging door
        this.ignoreDoors.clear();

        for (const d of this.collisionSystem.overlappingDoors(
            this.pos, this.playerRadius, this.playerHeight
        )) {
            this.ignoreDoors.add(d);
        }

        const moving = length > 0;

        let mx = dirX * speed * delta;

        let mz = dirZ * speed * delta;

        // ----- the round iron stairs (spiral.js): walking on them follows the curve.
        // W climbs, S goes down, it does not matter where you look; you can not
        // jam against the pole or the rail.  Near the bottom and the top it is off,
        // so you can step on and off freely.
        const sp = this.onSpiral;

        if (sp && moving && this.grounded) {

            const feet = this.pos.y - this.playerHeight;

            const top = sp.y0 + sp.n * sp.rise;

            const dx = this.pos.x - sp.cx, dz = this.pos.z - sp.cz;

            const r = Math.hypot(dx, dz) || 1;

            const rx = dx / r, rz = dz / r;          // outwards

            const tx = -rz, tz = rx;                  // the way UP the stairs

            const len = Math.hypot(mx, mz);

            const along = mx * tx + mz * tz;

            const rad = mx * rx + mz * rz;

            // the very first step: walking straight OUT lets you step off again
            const leaving = feet < 0.4 && rad > len * 0.6 && (this._spDir===-1 || this.keys.back || !this.keys.forward);

            // coming from the terrace: stepping IN onto the top tread starts the way DOWN
            const fromTop = feet >= top - 0.01 && rad < -len * 0.25 && r < sp.r1 - 0.15;

            const midway = feet > 0.05 && feet < top - 0.01 && !leaving;

            if (midway || fromTop) {

                // Lock the direction of entry, independent of the camera. Holding
                // backwards always reverses that same direction on the next frame.
                if(!this._spDir)this._spDir=fromTop||feet>top-1 ? -1:1;
                const longitudinal=stick?.forward??forward;
                let dir=this._spDir;
                if(Math.abs(longitudinal)>.2)dir*=Math.sign(longitudinal);
                else if(Math.abs(along)>len*.2)dir=Math.sign(along);

                const mid = (sp.r0 + sp.r1) / 2 + 0.05;

                const pull = Math.max(-0.5, Math.min(0.5, (mid - r) * 0.6)) * len;

                mx = tx * dir * len + rx * (rad * 0.15 + pull);

                mz = tz * dir * len + rz * (rad * 0.15 + pull);
            }
        }
        else if (!sp) {

            this._spDir = 0;
        }

        const x0=this.pos.x,z0=this.pos.z;
        this.move(mx, mz);
        const travelled=Math.hypot(this.pos.x-x0,this.pos.z-z0);
        this.stride=Math.min(1,travelled/Math.max(.00001,targetSpeed*delta));
        this.running=!!sprint && travelled>1e-6;
        if(!freezeEnergy)this.stamina.step(delta,travelled,this.running,this.onStairs);

        this.antiStuck(moving, delta);

        this.trapCheck(moving, delta);

        this.updateVertical(delta);

        this.updateCamera(delta, moving);
    }

    // ==================================================
    // ANTI-STUCK  -  the player can never stay stuck.
    //   If the body is INSIDE something (a door that closed, a collider that grew, a spawn point
    //   in furniture ...) and you keep trying to walk for 0.3 s, you are slid out to the nearest
    //   free place, and if there is none, put back on the last place you stood safely.
    //   Normal walking is never touched: bumping into a wall does not count.
    // ==================================================
    antiStuck(moving, delta) {

        if (!this.isBlocked()) {

            this._stuck = 0;

            this._safeT = (this._safeT || 0) + delta;

            if (moving && this.grounded && this._safeT > 0.5) {

                this._safeT = 0;

                this._safe = { x: this.pos.x, y: this.pos.y, z: this.pos.z };
            }

            return;
        }

        if (!moving) { this._stuck = 0; return; }

        this._stuck = (this._stuck || 0) + delta;

        if (this._stuck < 0.3) return;

        this._stuck = 0;

        const ox = this.pos.x, oz = this.pos.z;

        for (let r = 0.15; r <= 2.0; r += 0.15) {

            for (let k = 0; k < 16; k++) {

                const a = k * Math.PI / 8;

                this.pos.x = ox + Math.cos(a) * r;

                this.pos.z = oz + Math.sin(a) * r;

                if (!this.isBlocked()) return;
            }
        }

        this.pos.x = ox;

        this.pos.z = oz;

        if (this._safe) {

            this.pos.x = this._safe.x;

            this.pos.y = this._safe.y;

            this.pos.z = this._safe.z;

            this.verticalVelocity = 0;
        }
    }


    // ==================================================
    // (v58) BOXED IN WITHOUT OVERLAPPING ANYTHING
    //   antiStuck() above only helps when the body is INSIDE something.  A player can also be wedged in a gap
    //   where nothing overlaps but every direction is shut (two pieces of furniture, a door and a wall ...).
    //   Pushing for 1.2 s without moving AND all 8 directions shut = lifted to the nearest open spot.
    //   Just leaning on a wall never counts (some direction is always open then).
    // ==================================================
    trapCheck(moving, delta) {

        if (!moving || !this.grounded || this.onStairs || this.onSpiral || this.hidden || this.anim) {

            this._trapT = 0;

            this._trapPos = null;

            return;
        }

        if (!this._trapPos) {

            this._trapPos = { x: this.pos.x, z: this.pos.z };

            this._trapT = 0;

            return;
        }

        if (Math.hypot(this.pos.x - this._trapPos.x, this.pos.z - this._trapPos.z) > 0.08) {

            this._trapPos = { x: this.pos.x, z: this.pos.z };

            this._trapT = 0;

            return;
        }

        this._trapT = (this._trapT || 0) + delta;

        if (this._trapT < 1.2) return;

        this._trapT = 0;

        const ox = this.pos.x, oz = this.pos.z;

        let open = false;

        for (let k = 0; k < 8 && !open; k++) {

            const a = k * Math.PI / 4;

            this.pos.x = ox + Math.cos(a) * 0.12;

            this.pos.z = oz + Math.sin(a) * 0.12;

            if (!this.isBlocked()) open = true;
        }

        this.pos.x = ox;

        this.pos.z = oz;

        if (open) return;

        for (let r = 0.2; r <= 2.6; r += 0.2) {

            for (let k = 0; k < 24; k++) {

                const a = k * Math.PI / 12;

                this.pos.x = ox + Math.cos(a) * r;

                this.pos.z = oz + Math.sin(a) * r;

                if (!this.isBlocked()) { this._trapPos = null; return; }
            }
        }

        this.pos.x = ox;

        this.pos.z = oz;

        if (this._safe) {

            this.pos.x = this._safe.x;

            this.pos.y = this._safe.y;

            this.pos.z = this._safe.z;

            this.verticalVelocity = 0;

            this._trapPos = null;
        }
    }


    // ==================================================
    // HORIZONTAL MOVE  (small steps, slides along walls)
    // ==================================================

    move(dx, dz) {

        const distance = Math.hypot(dx, dz);

        if (distance === 0) {
            return;
        }

        const steps =
            Math.ceil(distance / 0.15);

        // Ease into the opening from either landing. Once between the rails,
        // absorb small joystick drift while walking along the flight.
        const s=ROOF_STEPS, offset=this.pos.z-s.z, foot=s.xTop+s.count*s.run;
        if(this.grounded && this.pos.y-this.playerHeight>=s.base-.01 &&
           Math.abs(dx)>Math.abs(dz) && Math.abs(offset)<s.width*.5 &&
           this.pos.x>=s.xTop-(dx>0?1.1:0) && this.pos.x<=foot+(dx<0?1.1:0)){
            dz=-Math.sign(offset)*Math.min(Math.abs(offset),Math.abs(dx)*.78);
        }
        const sx = dx / steps;
        const sz = dz / steps;

        for (let i = 0; i < steps; i++) {

            this.tryMove(sx, 0);
            this.tryMove(0, sz);
        }
    }

    tryMove(dx, dz) {

        if (dx === 0 && dz === 0) {
            return;
        }

        const oldX = this.pos.x;
        const oldZ = this.pos.z;

        this.pos.x += dx;
        this.pos.z += dz;

        // building edge
        this.pos.x = Math.max(
            this.worldMin + this.playerRadius,
            Math.min(
                this.worldMax - this.playerRadius,
                this.pos.x
            )
        );

        this.pos.z = Math.max(
            this.worldMin + this.playerRadius,
            Math.min(
                this.worldMax - this.playerRadius,
                this.pos.z
            )
        );

        // When a moving leaf touches the player, allow retreat and sliding
        // along it. Never let an ignored door become a shortcut through it.
        let deeper=false;
        for(const door of this.ignoreDoors){
            if(this.collisionSystem.deeperIntoDoor(door,oldX,oldZ,this.pos.x,this.pos.z)){
                deeper=true;break;
            }
        }
        if (deeper||this.isBlocked()) {
            this.pos.x = oldX;
            this.pos.z = oldZ;
        }
    }

    isBlocked() {

        const feet =
            this.pos.y - this.playerHeight;

        // A jump off the small roof ends on the terrace. Stop only the
        // unsafe component of motion so the player can slide along the rail.
        if(this.roofFlight && !this.grounded){
            const {x,z}=this.pos;
            if(inVoid(x,z,this.playerRadius+.32)||!this.hasFloor(x,z,12)||
                Math.abs(z)>BUILDING_Z1-this.playerRadius-.52||Math.abs(x)>14.44)return true;
            // Outside the overhang, reserve space for the landing as well as
            // the airborne body. In particular, don't strand a running jumper
            // on top of the tanks to the east or the cupboards to the west.
            const r=this.playerRadius;
            for(const pl of this.collisionSystem.platforms){
                if(pl.landingY!==12)continue;
                if(x>=pl.x0-r && x<=pl.x1+r && z>=pl.z0-r && z<=pl.z1+r)continue;
                this.landingProbe.set(x,pl.landingY+this.playerHeight,z);
                if(this.collisionSystem.check(this.landingProbe,r,this.playerHeight))return true;
            }
        }

        // walls, tables, counters, doors
        if (
            this.collisionSystem.check(
                this.pos,
                this.playerRadius,
                this.playerHeight,
                this.ignoreDoors
            )
        ) {
            return true;
        }

        // stair steps that are too tall to climb
        if (this.blockedByStairs(feet)) {
            return true;
        }

        // do not walk off into the stair hole
        if (this.grounded) {

            const ground =
                this.getGroundHeight(
                    this.pos.x,
                    this.pos.z,
                    feet
                );

            if (ground < feet - this.snapDown - 0.05 && !(this.onProp && ground>=feet-1.55)) {
                return true;
            }
        }

        return false;
    }


    // ==================================================
    // STAIRS ARE SOLID  (can only climb 1 step at a time)
    // ==================================================

    blockedByStairs(feet) {

        const r = this.stairRadius;

        const x = this.pos.x;
        const z = this.pos.z;

        for (const stair of this.collisionSystem.stairs) {

            const box =
                this.collisionSystem.getBox(stair);

            if (
                x + r <= box.min.x ||
                x - r >= box.max.x ||
                z + r <= box.min.z ||
                z - r >= box.max.z
            ) {
                continue;
            }

            const head =
                feet + this.playerHeight;

            if (
                box.max.y > feet + this.stepUp &&
                box.min.y < head
            ) {
                return true;
            }
        }

        return false;
    }


    // ==================================================
    // DOES A FLOOR EXIST HERE?   (stair shafts have holes)
    //
    // left shaft : 2nd floor -> top landing (north)
    //              3rd floor -> bottom landing (south)
    //              terrace   -> top landing (north)
    // right shaft: 2nd floor -> bottom landing (south)
    //              3rd floor -> solid stair block
    //              terrace   -> safety net (walkable)
    // ==================================================

    hasFloor(x, z, h) {

        // a hole in the ground floor (the stairs down in the graveyard)
        if (h === 0 && this.collisionSystem.holes) {

            for (const hl of this.collisionSystem.holes) {

                if (hl.on && x >= hl.x0 && x <= hl.x1 && z >= hl.z0 && z <= hl.z1) return false;
            }
        }

        // the upper floors and the terrace end at the outer walls:
        // step over the edge and you fall (down to the yard)
        if (h > 0 && (x < -15.3 || x > 15.3 || z < BUILDING_Z0 - 0.3 || z > BUILDING_Z1 + 0.3)) {
            return false;
        }

        // (v54) the open garden in the middle of the building: no floor above it
        if (h > 0 && inVoid(x, z, 0)) {
            return false;
        }

        const inLeft = x >= -14.5 && x <= -11.5;

        const inRight = x >= 11.5 && x <= 14.5;

        if (!(inLeft || inRight) || z < -3.75 || z > 4) {
            return true;
        }

        if (h === 0) return true;

        if (inLeft) {

            if (h === 4) return z <= -2.5;

            if (h === 8) return z >= 2.5;

            if (h === 12) return z <= -2.5;
        }
        else {

            if (h === 4) return z >= 2.5;

            if (h === 8) return false;

            if (h === 12) return true;
        }

        return true;
    }


    // ==================================================
    // WHAT IS UNDER HIS FEET?
    // ==================================================

    getGroundHeight(x, z, feet) {

        const limit = feet + this.stepUp;

        let best = -Infinity;

        let fromStair = false;

        let spiralRef = null;

        let spiralH = -Infinity;

        // floors
        for (const h of this.floorHeights) {

            if (h > limit) continue;

            if (!this.hasFloor(x, z, h)) continue;

            if (h > best) best = h;
        }

        // flat roofs / platforms
        for (const pl of this.collisionSystem.platforms) {

            if (
                pl.y <= limit &&
                pl.y > best &&
                x >= pl.x0 - 0.1 && x <= pl.x1 + 0.1 &&
                z >= pl.z0 - 0.1 && z <= pl.z1 + 0.1
            ) {
                best = pl.y;
            }
        }

        // round stair towers (spiral.js): every tread is a wedge of 2*PI/per
        for (const sp of this.collisionSystem.spirals) {

            const dx = x - sp.cx, dz = z - sp.cz;

            const r = Math.hypot(dx, dz);

            if (r < sp.r0 || r > sp.r1) continue;

            let a = Math.atan2(dz, dx) - sp.a0;

            a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

            const slice = Math.min(sp.per - 1, Math.floor(a / sp.dA));

            for (let idx = slice; idx < sp.n; idx += sp.per) {

                const h = sp.y0 + (idx + 1) * sp.rise;

                if (h <= limit && h > best) {

                    best = h;

                    fromStair = true;

                    spiralRef = sp;

                    spiralH = h;
                }
            }
        }

        // stair steps
        const m = 0.15;

        for (const stair of this.collisionSystem.stairs) {

            const box =
                this.collisionSystem.getBox(stair);

            if (
                x < box.min.x - m ||
                x > box.max.x + m ||
                z < box.min.z - m ||
                z > box.max.z + m
            ) {
                continue;
            }

            if (
                box.max.y <= limit &&
                box.max.y > best
            ) {
                best = box.max.y;

                fromStair = true;
            }
        }

        this._groundIsStair = fromStair;

        // (only if the round stairs really are what he stands on)
        this._groundSpiral = (spiralRef && Math.abs(best - spiralH) < 1e-6) ? spiralRef : null;

        return best;
    }


    // ==================================================
    // VERTICAL  (floors, stairs, falling)
    // ==================================================

    updateVertical(delta) {

        let feet =
            this.pos.y - this.playerHeight;

        const ground =
            this.getGroundHeight(
                this.pos.x,
                this.pos.z,
                feet
            );

        const surface=this.verticalVelocity<=0 ?
            this.collisionSystem.verticalLimit(this.pos,this.playerRadius,feet,ground) : ground;
        const land = () => {
            this.onProp=surface>ground+.001;
            this.roofFlight=false;

            if (this._airTop !== null) {

                const drop = this._airTop - feet;

                if (drop > this.deadlyFall && !this.fatalFall) this.fatalFall = drop;

                this._airTop = null;
            }

            this.fallDrop = 0;
        };

        if (
            this.verticalVelocity <= 0 &&
            feet - surface <= (surface>ground+.001 ? .01 : this.snapDown)
        ) {

            // standing / walking on something
            feet = surface;

            this.onStairs = !!this._groundIsStair;

            this.onSpiral = this._groundSpiral;

            this.verticalVelocity = 0;

            this.grounded = true;

            land();
        }
        else {

            // in the air: jumping, or falling off an edge / into a hole
            this.grounded = false;

            this.onStairs = false;

            this.onSpiral = null;

            if (this._airTop === null) this._airTop = feet;

            this.verticalVelocity -=
                this.gravity * delta;

            const prev=feet;
            feet += this.verticalVelocity*delta;
            if(this.verticalVelocity>0){
                const head=this.playerHeight+.101;
                const stop=this.collisionSystem.verticalLimit(this.pos,this.playerRadius,prev+head,feet+head);
                if(stop<feet+head-.00001){feet=stop-head;this.verticalVelocity=0;}
            }

            if (feet > this._airTop) this._airTop = feet;

            this.fallDrop = Math.max(0, this._airTop - feet);

            if (feet <= surface) {

                feet = surface;

                this.verticalVelocity = 0;

                this.grounded = true;
                this.onStairs=!!this._groundIsStair;
                this.onSpiral=this._groundSpiral;
                land();
            }
        }

        this.pos.y =
            feet + this.playerHeight;
    }


    // ==================================================
    // HIDING  (called by the cabinets)
    // ==================================================

    enterHide(spot) {

        this.hidden = true;

        this.hideSpot = spot;
        const entry = this.pos.clone();

        this.pos.copy(spot.pos);

        this.yaw = spot.yaw;

        this.pitch = spot.pitch || 0;

        this.verticalVelocity = 0;

        if (this.onHideChange) this.onHideChange(true, entry);
    }

    exitHide() {

        if (!this.hidden) return;

        this.hidden = false;

        if (this.hideSpot) {
            this.pos.copy(this.hideSpot.exit);
        }

        this.hideSpot = null;

        this.verticalVelocity = 0;

        if (this.onHideChange) this.onHideChange(false);
    }


    // ==================================================
    // SCRIPTED MOVEMENT  (ladder)
    // points = [{ x, y, z, t }]  (y is EYE height)
    // ==================================================

    startPath(points, yaw) {

        if (this.anim || this.hidden) return;

        this.anim = {
            points,
            i: 0,
            t: 0,
            from: this.pos.clone()
        };

        if (yaw !== undefined) this.yaw = yaw;

        this.verticalVelocity = 0;
    }

    updateAnim(delta) {

        const a = this.anim;

        const target = a.points[a.i];

        a.t += delta;

        const k = Math.min(1, a.t / target.t);

        const e = k * k * (3 - 2 * k);

        this.pos.set(
            a.from.x + (target.x - a.from.x) * e,
            a.from.y + (target.y - a.from.y) * e,
            a.from.z + (target.z - a.from.z) * e
        );

        if (k >= 1) {

            a.from.set(target.x, target.y, target.z);

            a.i++;

            a.t = 0;

            if (a.i >= a.points.length) {

                this.anim = null;

                this.grounded = true;

                this.verticalVelocity = 0;
            }
        }
    }


    // ==================================================
    // CAMERA  (head bob + rough shake)
    // ==================================================

    updateCamera(delta, moving) {

        const camera = this.camera;

        // smooth the up/down jumps of single steps (no earthquake)
        const stairs = this.onStairs && this.grounded;

        if (
            this.hidden ||
            this.anim ||
            Math.abs(this.pos.y - this.camY) > 0.8
        ) {
            this.camY = this.pos.y;
        }
        else {

            this.camY +=
                (this.pos.y - this.camY) *
                (1-Math.exp(-(stairs ? 9 : 24)*delta));
        }

        let bobY = 0;
        let swayX = 0;
        let roll = 0;
        let shakePitch = 0;
        let shakeYaw = 0;

        // a strong but smooth camera shake that fades out by itself:
        // player.shakeAmt = 1 is a big hit (gate slam, death, the ground opening)
        if (this.shakeAmt > 0) {

            const s = this.shakeAmt;

            this.shakeT = (this.shakeT || 0) + delta * 38;

            shakePitch += Math.sin(this.shakeT) * 0.045 * s;
            shakeYaw += Math.cos(this.shakeT * 0.83) * 0.045 * s;
            roll += Math.sin(this.shakeT * 1.31) * 0.03 * s;

            this.shakeAmt = Math.max(0, this.shakeAmt - delta * 1.1);
        }

        this.idleTime += delta;

        if (FEEL.roughness > 0) {

            // slow breathing when standing
            bobY += Math.sin(this.idleTime * 1.4) * 0.006;

            shakePitch +=
                Math.sin(this.idleTime * 0.9) * 0.0015;
        }

        if (moving && this.grounded && this.stride>.04) {

            const running = this.running;

            this.bobTime +=
                delta *
                (running ? RUN_BOB_SPEED : WALK_BOB_SPEED) * this.stride;

            // one footstep every time the head bob bottoms out
            const phase = Math.floor(this.bobTime / Math.PI);

            if (phase !== this._stepPhase) {

                this._stepPhase = phase;

                if (this.onStep) this.onStep(running);
            }

            const amp =
                (running
                    ? RUN_BOB_HEIGHT
                    : WALK_BOB_HEIGHT) * FEEL.roughness *
                (stairs ? 0.25 : 1);

            const weight=amp*Math.min(1,this.stride)*.72;
            bobY += (Math.cos(2*this.bobTime)-1)*weight*.42;
            swayX = Math.sin(this.bobTime)*weight*.38;
            roll += Math.sin(this.bobTime)*.004*FEEL.roughness*this.stride;
            shakePitch += Math.sin(2*this.bobTime)*weight*.035;
        }

        // sideways sway follows where the player is facing
        const rightX = Math.cos(this.yaw);
        const rightZ = -Math.sin(this.yaw);

        camera.position.set(
            this.pos.x + rightX * swayX,
            this.camY + bobY,
            this.pos.z + rightZ * swayX
        );

        camera.rotation.set(
            this.pitch + shakePitch,
            this.yaw + shakeYaw,
            roll,
            "YXZ"
        );
    }
}
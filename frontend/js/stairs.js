import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

import {
    newBuilder, U, M, canvasTexture, applyBoxUV, getRustIronMaterial
} from "./haunted.js";

import {
    STAIR_LIST, stairBlocks, stepBox, landingBox, STEPS, TREAD, RISE, LAND, STAIR_LEN, RAIL_T
} from "./layout.js";


// ======================================================
// THE THREE U-SHAPED STAIRCASES  (numbers: layout.js)
//
//  * every step is a solid concrete block that stands on its floor
//    (no floating steps); the player walks on the invisible
//    "isStair" collision twins, the visible parts are merged meshes.
//  * rusty iron handrails with balusters follow both flights; the
//    landing is fenced on its open sides.  Rails also block the player.
//  * dark steel stringers and posts under the open edges.
// ======================================================

let _conc = null;

export function concreteMat() {

    if (_conc) return _conc;

    const tex = canvasTexture(256, 256, (g, w, h) => {

        g.fillStyle = "#6a6a64";
        g.fillRect(0, 0, w, h);

        for (let i = 0; i < 1400; i++) {

            const v = 70 + Math.floor(Math.random() * 60);

            g.fillStyle = "rgba(" + v + "," + v + "," + (v - 4) + ",0.35)";

            g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
        }

        // stains and a few hairline cracks
        for (let i = 0; i < 7; i++) {

            const gr = g.createRadialGradient(0, 0, 2, 0, 0, 30 + Math.random() * 40);

            gr.addColorStop(0, "rgba(30,26,20,0.28)");
            gr.addColorStop(1, "rgba(30,26,20,0)");

            g.save();
            g.translate(Math.random() * w, Math.random() * h);
            g.fillStyle = gr;
            g.fillRect(-80, -80, 160, 160);
            g.restore();
        }

        g.strokeStyle = "rgba(25,25,22,0.55)";
        g.lineWidth = 1;

        for (let i = 0; i < 4; i++) {

            let x = Math.random() * w, y = Math.random() * h;

            g.beginPath();
            g.moveTo(x, y);

            for (let k = 0; k < 6; k++) {

                x += (Math.random() - 0.5) * 30;
                y += 8 + Math.random() * 14;
                g.lineTo(x, y);
            }

            g.stroke();
        }

    }, true);

    _conc = new THREE.MeshStandardMaterial({
        color: tex ? 0xffffff : 0x6a6a64, map: tex || null, roughness: 0.96
    });

    return _conc;
}

let _edge = null;

function edgeMat() {

    return _edge || (_edge = new THREE.MeshStandardMaterial({ color: 0x3e3d39, roughness: 1 }));
}

let _steel = null;

function steelMat() {

    return _steel || (_steel = new THREE.MeshStandardMaterial({
        color: 0x1d1f22, roughness: 0.6, metalness: 0.5
    }));
}


// an invisible block that the player walks on / bumps into
function stairBlock(scene, cs, b, fill, extra) {

    const h = b.top - fill;

    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.x1 - b.x0, h, b.z1 - b.z0),
        edgeMat()
    );

    mesh.position.set((b.x0 + b.x1) / 2, fill + h / 2, (b.z0 + b.z1) / 2);

    mesh.visible = false;

    mesh.userData.isStair = true;

    Object.assign(mesh.userData, extra || {});

    scene.add(mesh);

    cs.add(mesh);

    return mesh;
}

// an invisible thin wall (a railing): blocks the player, but is lower than 0.9 m
// so the ghost can still SEE over it (ghosts.js: line-of-sight lists)
export function railCollider(scene, cs, x0, y0, z0, x1, y1, z1) {

    // (v52) a run is as thin as the rail you see: RAIL_T (0.08) instead of 0.1
    const w = Math.max(RAIL_T, Math.abs(x1 - x0)), d = Math.max(RAIL_T, Math.abs(z1 - z0));

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, d), edgeMat());

    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

    mesh.visible = false;

    mesh.userData.isRail = true;

    scene.add(mesh);

    cs.add(mesh);

    return mesh;
}

export const RAIL_H = 1.0;       // what you SEE
export const RAIL_COL = 0.86;    // what stops you (below the ghost's eye-line test)


// one straight, level railing run (x0,z0) -> (x1,z1) at floor level y
export function flatRail(R, scene, cs, x0, z0, x1, z1, y, collide = true) {

    const iron = getRustIronMaterial();

    const len = Math.hypot(x1 - x0, z1 - z0);

    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;

    const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0);

    // top rail, mid rail
    for (const [hy, th] of [[RAIL_H, 0.06], [0.5, 0.035], [0.12, 0.05]]) {

        if (alongX) R.box(iron, len, th, th, cx, y + hy - th / 2, cz);
        else R.box(iron, th, th, len, cx, y + hy - th / 2, cz);
    }

    // balusters
    const n = Math.max(1, Math.round(len / 0.2));

    for (let i = 0; i <= n; i++) {

        const t = i / n;

        R.box(iron, 0.025, RAIL_H, 0.025, x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t);
    }

    if (collide) {

        const t = RAIL_T / 2;

        railCollider(scene, cs, Math.min(x0, x1) - t, y + 0.02, Math.min(z0, z1) - t,
            Math.max(x0, x1) + t, y + RAIL_COL, Math.max(z0, z1) + t);
    }
}


// a handrail that follows a flight (sloping) on the line x, from step 1 to step 10
function slopeRail(R, scene, cs, st, flight, x, collide) {

    const iron = getRustIronMaterial();

    const steel = steelMat();

    const first = stepBox(st, flight, 1), last = stepBox(st, flight, STEPS);

    // (z, y) of the middle of step 1 and step 10
    const za = (first.z0 + first.z1) / 2, zb = (last.z0 + last.z1) / 2;

    const ya = first.top + RAIL_H, yb = last.top + RAIL_H;

    const len = Math.hypot(zb - za, yb - ya);

    const ang = Math.atan2(yb - ya, Math.abs(zb - za));

    const dirZ = Math.sign(zb - za);             // the way UP along z

    R._m(U.box, iron, 0.06, 0.06, len + 0.1, x, (ya + yb) / 2, (za + zb) / 2, { rx: -dirZ * ang });

    R._m(U.box, iron, 0.035, 0.035, len + 0.1, x, (ya + yb) / 2 - 0.45, (za + zb) / 2, { rx: -dirZ * ang });

    // a dark steel stringer plate along the edge, just under the steps
    R._m(U.box, steel, 0.06, 0.16, len, x, (first.top + last.top) / 2 - 0.12, (za + zb) / 2, { rx: -dirZ * ang });

    for (let n = 1; n <= STEPS; n++) {

        const b = stepBox(st, flight, n);

        const z = (b.z0 + b.z1) / 2;

        R.box(iron, 0.025, RAIL_H, 0.025, x, b.top, z);

        if (collide) railCollider(scene, cs, x - 0.05, b.top + 0.02, b.z0, x + 0.05, b.top + RAIL_COL, b.z1);
    }
}


export function buildStairs(scene, cs) {

    const conc = concreteMat();

    const edge = edgeMat();

    const steel = steelMat();

    for (const st of STAIR_LIST) {

        const R = newBuilder({
            scene, cs, floorNumber: 1, floorHeight: 0, interaction: null
        }, 0, 0, 0);

        // ---------- collision twins + visible concrete ----------
        for (const b of stairBlocks(st)) {

            stairBlock(scene, cs, b, st.fill, { stair: st.id, flight: b.flight, step: b.n });

            const h = b.top - st.fill;

            const g = new THREE.BoxGeometry(b.x1 - b.x0, h, b.z1 - b.z0);

            applyBoxUV(g, b.x1 - b.x0, h, b.z1 - b.z0, 2);

            const m = new THREE.Mesh(g, conc);

            m.position.set((b.x0 + b.x1) / 2, st.fill + h / 2, (b.z0 + b.z1) / 2);

            scene.add(m);

            // worn, darker nosing on the front edge of every tread
            if (b.flight) {

                const front = b.flight === 1 ? (st.entry > 0 ? b.z1 : b.z0) : (st.entry > 0 ? b.z0 : b.z1);

                const zf = front + (front === b.z1 ? -0.02 : 0.02);

                R.box(edge, b.x1 - b.x0, 0.025, 0.045, (b.x0 + b.x1) / 2, b.top - 0.012, zf);
            }
        }

        // ---------- handrails ----------
        slopeRail(R, scene, cs, st, 1, st.xHall - Math.sign(st.xHall) * 0.06, true);

        slopeRail(R, scene, cs, st, 2, st.xWell + Math.sign(st.xHall) * 0.0, true);

        // the landing: open on the hall side and on the far end
        const L = landingBox(st);

        const y = st.base + 2;

        const xh = st.xHall - Math.sign(st.xHall) * 0.06;

        const farZ = st.entry > 0 ? L.z0 + 0.06 : L.z1 - 0.06;

        const zNear = st.entry > 0 ? L.z1 : L.z0;

        flatRail(R, scene, cs, xh, zNear, xh, farZ, y);

        flatRail(R, scene, cs, L.x0 + 0.06, farZ, L.x1 - 0.06, farZ, y);

        // dark steel posts at the landing corners + a worn concrete kerb along the landing edge
        for (const [px, pz] of [[xh, farZ], [L.x0 + 0.1, farZ]]) {

            R.box(steel, 0.12, 2.0, 0.12, px, st.fill, pz);
        }

        R.finish();
    }

    // the handrail runs on the hall side of the two flights stop at the entry zone: nothing else to do
    return true;
}

export { STAIR_LEN, TREAD, RISE, LAND };

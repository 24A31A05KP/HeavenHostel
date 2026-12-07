import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

import {
    newBuilder, M, canvasTexture, getRustIronMaterial, mulberry32
} from "./haunted.js";

import {
    ATRIUM, STAIRS, HOLES, RAIL_EDGE, RAIL_PILLAR, PILLAR_X,
    atriumRailRuns, stairHoleRailRuns
} from "./layout.js";

import { concreteMat, flatRail, railCollider, RAIL_COL } from "./stairs.js";


// ======================================================
// THE CENTRAL ATRIUM  (numbers: layout.js)
//
// The hole itself is made by world.js (the floor slabs leave it out) and
// by player.js (no floor there).  This file adds what you SEE and BUMP INTO:
//   * iron balcony railings round the opening on floors 1, 2 and the terrace
//     (and round the holes the stairs rise through),
//   * concrete pillars and beams that frame the opening on every floor,
//   * a raised kerb + railing round the roof opening (moonlight comes in),
//   * worn / cracked / stained concrete and a patch of moonlight on the
//     ground floor, a few fallen bits of plaster,
//   * a faint moon-shaft (no real light: cheap).
// ======================================================

// pillars: on the edge of the opening, outer face flush with the rail collider (layout.js)
const PX = PILLAR_X;

const PZ = ATRIUM.z1;

let _moon = null, _stain = null;

function moonTex() {

    return _moon || (_moon = canvasTexture(128, 128, (g, w, h) => {

        const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);

        gr.addColorStop(0, "rgba(190,205,235,0.55)");
        gr.addColorStop(0.6, "rgba(150,170,205,0.18)");
        gr.addColorStop(1, "rgba(120,140,180,0)");

        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);

    }, false));
}

function stainTex() {

    return _stain || (_stain = canvasTexture(512, 128, (g, w, h) => {

        g.clearRect(0, 0, w, h);

        let seed = 7;

        const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

        for (let i = 0; i < 14; i++) {

            const x = r() * w, y = r() * h, rad = 14 + r() * 38;

            const gr = g.createRadialGradient(x, y, 1, x, y, rad);

            gr.addColorStop(0, "rgba(18,16,12," + (0.18 + r() * 0.22) + ")");
            gr.addColorStop(1, "rgba(18,16,12,0)");

            g.fillStyle = gr;
            g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }

        g.strokeStyle = "rgba(10,10,8,0.6)";

        for (let i = 0; i < 9; i++) {

            let x = r() * w, y = r() * h;

            g.lineWidth = 0.8 + r();
            g.beginPath();
            g.moveTo(x, y);

            for (let k = 0; k < 9; k++) {

                x += (r() - 0.3) * 40;
                y += (r() - 0.5) * 22;
                g.lineTo(x, y);
            }

            g.stroke();
        }

    }, false));
}


export function buildAtrium(scene, cs) {

    const A = ATRIUM;

    const conc = concreteMat();

    const R = newBuilder({
        scene, cs, floorNumber: 1, floorHeight: 0, interaction: null
    }, 0, 0, 0);

    // ---------- railings round the opening and round the stair holes ----------
    // (the runs come from layout.js: the walk test reads the very same numbers)
    for (const h of [4, 8, 12]) {

        // on the terrace the railing stands on a low kerb (a parapet round the roof opening)
        const y = h === 12 ? 12.25 : h;

        if (h === 12) {

            // the kerb is centred under the rail line, as wide as the rail collider plus a little
            const k = 0.16, c = RAIL_EDGE;

            R.box(conc, A.x1 - A.x0 + 2 * c + k, 0.25, k, 0, 12, A.z0 - c);
            R.box(conc, A.x1 - A.x0 + 2 * c + k, 0.25, k, 0, 12, A.z1 + c);
            R.box(conc, k, 0.25, A.z1 - A.z0, A.x0 - c, 12, 0);
            R.box(conc, k, 0.25, A.z1 - A.z0, A.x1 + c, 12, 0);
        }

        for (const r of atriumRailRuns()) flatRail(R, scene, cs, r.x0, r.z0, r.x1, r.z1, y);

        // the openings the stairs rise through on this level
        for (const q of HOLES[h]) {

            const st = STAIRS[q.name.slice(-1)];

            if (!st || q.name === "atrium" || q.name === "eastNet") continue;

            for (const r of stairHoleRailRuns(st)) flatRail(R, scene, cs, r.x0, r.z0, r.x1, r.z1, y);
        }
    }

    // ---------- pillars and beams on every floor ----------
    // (the pillar's collider starts ABOVE the rail collider (0.86 m) and has the same footprint
    //  as the rail collider's outer face, so the two never overlap and the player glides past a
    //  pillar instead of catching on a corner.  Up there it still stops the ghost's sight, as before.)
    const P = RAIL_PILLAR;

    for (const h of [0, 4, 8]) {

        for (const sz of [-1, 1]) {

            for (const x of PX) {

                R.box(conc, P, 4.0, P, x, h, sz * PZ);

                const c = railCollider(scene, cs, x - P / 2, h + RAIL_COL + 0.02, sz * PZ - P / 2,
                    x + P / 2, h + 3.9, sz * PZ + P / 2);

                c.userData.isRail = false;

                // darker base band, the dirty part of the pillar
                R.box(M().dark, P + 0.03, 0.35, P + 0.03, x, h, sz * PZ);
            }

            // beam between the pillars, under the slab
            R.box(conc, A.x1 - A.x0 + P, 0.3, P, 0, h + 3.7, sz * PZ);
        }

        for (const sx of [-1, 1]) R.box(conc, P, 0.3, 2 * PZ, sx * A.x1, h + 3.7, 0);
    }

    // ---------- the roof opening: nothing may walk over it (ghost cells, etc.) ----------
    const lid = new THREE.Mesh(
        new THREE.BoxGeometry(A.x1 - A.x0, 1.6, A.z1 - A.z0),
        M().dark
    );

    lid.position.set(0, 12.8, 0);

    lid.visible = false;

    scene.add(lid);

    cs.add(lid);

    // ---------- the ground floor: worn concrete, cracks, stains, plaster, moonlight ----------
    const st = stainTex();

    if (st) {

        const mat = new THREE.MeshStandardMaterial({
            map: st, transparent: true, depthWrite: false, roughness: 1,
            polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
        });

        const p = new THREE.Mesh(new THREE.PlaneGeometry(A.x1 - A.x0 + 1.5, A.z1 - A.z0 + 1.5), mat);

        p.rotation.x = -Math.PI / 2;

        p.position.set(0, 0.014, 0);

        scene.add(p);
    }

    const mt = moonTex();

    if (mt) {

        const mm = new THREE.MeshBasicMaterial({
            map: mt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            opacity: 0.8, fog: false,
            polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
        });

        const patch = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.6), mm);

        patch.rotation.x = -Math.PI / 2;

        patch.position.set(-0.8, 0.02, 0.2);

        scene.add(patch);

        // faint beams of moonlight falling through the roof opening
        const beamMat = new THREE.MeshBasicMaterial({
            map: mt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            opacity: 0.16, side: THREE.DoubleSide, fog: false
        });

        for (const [bx, rz, ry] of [[-2.5, 0.16, 0.0], [2.2, 0.12, 0.0], [-0.2, 0.14, Math.PI / 2]]) {

            const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 12.4), beamMat);

            beam.position.set(bx, 6.1, 0.1);

            beam.rotation.set(0, ry, rz);

            scene.add(beam);
        }
    }

    // a few fallen bits of plaster and a dry stain of water under the opening
    const rng = mulberry32(5150);

    for (let i = 0; i < 9; i++) {

        const sx = 0.08 + rng() * 0.2;

        R.box(M().plaster, sx, 0.05 + rng() * 0.05, sx * (0.6 + rng()),
            -6.5 + rng() * 13, 0, -1.4 + rng() * 2.8, { ry: rng() * 6 });
    }

    R.finish();
}

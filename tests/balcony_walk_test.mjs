// ======================================================================
// BALCONY WALK TEST  -  can the player walk all the way round the atrium on every upper floor?
//
//   node --import ./tests/_stubs/register.mjs tests/balcony_walk_test.mjs
//   SRC=/path/to/other/js node --import ./tests/_stubs/register.mjs tests/balcony_walk_test.mjs   (compare an old copy)
//
// What is REAL: layout.js, atrium.js, stairs.js and collision.js are loaded as they are (three.js and the
// visual builder are replaced by tiny stubs, see tests/_stubs), and the player's own rules
// (isBlocked / blockedByStairs / hasFloor / getGroundHeight) are cut out of player.js and run unchanged.
// What is MIRRORED by hand: the room walls, the hiding cabinets and the hall furniture
// (world.js / hall.js), because those files need the whole game to load.
//
// The player is flood-filled over a 0.1 m grid in 3 dimensions (x, z, feet), so the stairs are walked
// for real: every step the game would allow is a move, every step it would refuse is not.
// ======================================================================
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.SRC || path.join(HERE, "..", "frontend", "js");
const imp = (f) => import(pathToFileURL(path.join(SRC, f)).href);

const THREE = await import(pathToFileURL(path.join(HERE, "_stubs", "three_stub.mjs")).href);
const L = Object.assign({}, await imp("layout.js"));
const { CollisionSystem } = await imp("collision.js");
const { buildAtrium } = await imp("atrium.js");
const { buildStairs } = await imp("stairs.js");

const A = L.ATRIUM;
if (!L.atriumRailRuns) {
    // an OLD copy (v51): rebuild the rail runs it drew, so the same checks can be run on it for comparison
    L.RAIL_EDGE = 0.06; L.RAIL_PILLAR = 0.3; L.PILLAR_X = [-7.5, -2.5, 2.5, 7.5];
    L.atriumRailRuns = () => { const e = 0.06; const x0 = A.x0 - e, x1 = A.x1 + e, z0 = A.z0 - e, z1 = A.z1 + e;
        return [{ x0, z0, x1, z1: z0 }, { x0, z0: z1, x1, z1 }, { x0, z0, x1: x0, z1 }, { x0: x1, z0, x1, z1 }]; };
    L.stairHoleRailRuns = (st) => { const fp = L.footprint(st), e = 0.06, hall = st.xHall + Math.sign(st.xHall) * e;
        const far = st.entry > 0 ? fp.z0 - e : fp.z1 + e, entry = st.entry > 0 ? fp.z1 + e : fp.z0 - e;
        return [{ x0: hall, z0: fp.z0, x1: hall, z1: fp.z1 }, { x0: fp.x0, z0: far, x1: fp.x1, z1: far },
            { x0: st.inner[0], z0: entry, x1: st.inner[1], z1: entry }]; };
}
const NEW = A.z1 < 1.5;                         // v52 layout (narrow opening) or the old one

// ---------------------------------------------------------------- the world
const scene = { add() {} };
const cs = new CollisionSystem();

function solid(x0, x1, z0, z1, y0, y1, tag) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), {});
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.userData.tag = tag; m.visible = false;
    cs.add(m);
    return m;
}
const box = (cx, cz, w, d, tag) => ({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, tag });

buildStairs(scene, cs);
buildAtrium(scene, cs);

// visible furniture / structure per floor (mirrors world.js + hall.js); [{x0,x1,z0,z1}]
const FURN = {
    4: [
        box(-12.3, -2.6, 0.9, 2.0), box(-13.3, -2.6, 0.5, 1.0), box(-10.9, 0, 0.9, 2.0),
        box(NEW ? 10.55 : 10.0, 0, 1.52, 2.74), box(13.1, 2.2, 1.0, 1.0)
    ],
    8: [
        box(-13.1, -2.6, 2.2, 0.9), box(13.1, 2.6, 2.2, 0.9),
        NEW ? box(10.5, 0, 0.9, 2.2) : box(10.2, 0, 2.2, 0.9),
        box(-11.15, -1.0, 0.35, 1.6), box(-11.15, 0.7, 0.35, 1.6), box(14.5, 1.95, 0.35, 1.6), box(14.5, 3.3, 0.35, 1.6)
    ],
    12: []
};
const CABINETS = [-7, 0, 7].flatMap((x) => [box(x, -3.4, 1.1, 0.62), box(x, 3.4, 1.1, 0.62)]);

for (const h of [4, 8, 12]) {
    if (h < 12) {
        solid(-15, 15, -4.25, -3.75, h, h + 4, "wall");              // room walls (door gaps filled by closed doors)
        solid(-15, 15, 3.75, 4.25, h, h + 4, "wall");
        solid(-15.25, -14.75, -15, 15, h, h + 4, "wall");
        solid(14.75, 15.25, -15, 15, h, h + 4, "wall");
        for (const c of CABINETS) solid(c.x0, c.x1, c.z0, c.z1, h, h + 2, "cabinet");
    }
    for (const f of FURN[h]) solid(f.x0, f.x1, f.z0, f.z1, h, h + 0.9, "furniture");
}

// ---------------------------------------------------------------- the player's own rules, from player.js
const psrc = fs.readFileSync(path.join(SRC, "player.js"), "utf8");
const a = psrc.indexOf("    isBlocked() {");
const b = psrc.indexOf("    // VERTICAL");
const chunk = psrc.slice(a, psrc.lastIndexOf("    // ====", b));
const PlayerRules = new Function("isVoid", "return class {" + chunk + "}")(L.isVoid);
const P = new PlayerRules();
Object.assign(P, {
    pos: { x: 0, y: 0, z: 0 }, playerRadius: 0.4, playerHeight: 1.7, stepUp: 0.3, stairRadius: 0.2, snapDown: 0.4,
    collisionSystem: cs, ignoreDoors: new Set(), grounded: true, floorHeights: [0, 4, 8, 12]
});

// ---------------------------------------------------------------- flood fill
const STEP = 0.1, XMIN = -15, XMAX = 15, ZLIM = 3.9;
const NX = Math.round((XMAX - XMIN) / STEP) + 1, NZ = Math.round(2 * ZLIM / STEP) + 1;
const px = (i) => XMIN + i * STEP, pz = (j) => -ZLIM + j * STEP;
const ix = (x) => Math.round((x - XMIN) / STEP), iz = (z) => Math.round((z + ZLIM) / STEP);
const key = (i, j, k) => (k * NZ + j) * NX + i;                // k = feet / 0.2
const feetK = (f) => Math.round(f / 0.2);

function walk(start, { guard = true, allow = null } = {}) {
    // returns { seen: Set(key), fall: [..] }.  guard=false: the "do not walk into a hole" safety of the game is
    // switched off, so that only the railings and walls keep the player out (they must do it on their own).
    const seen = new Set(), fall = [];
    const q = [start];
    seen.add(key(start.i, start.j, start.k));
    while (q.length) {
        const s = q.pop();
        const feet = s.k * 0.2;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const i = s.i + di, j = s.j + dj;
            if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
            if (allow && !allow(px(i), pz(j))) continue;
            P.pos.x = px(i); P.pos.z = pz(j); P.pos.y = feet + 1.7;
            let blocked;
            if (guard) blocked = P.isBlocked();
            else blocked = cs.check(P.pos, 0.4, 1.7, P.ignoreDoors) || P.blockedByStairs(feet);
            if (blocked) continue;
            const g = P.getGroundHeight(px(i), pz(j), feet);
            if (feet - g > 0.4) { fall.push({ x: px(i), z: pz(j), feet, ground: g }); continue; }   // he would fall here
            const k = feetK(Math.max(g, feet - 0.4) === g ? g : feet);
            const kk = key(i, j, k);
            if (seen.has(kk)) continue;
            seen.add(kk); q.push({ i, j, k });
        }
    }
    return { seen, fall };
}

const startAt = (x, z, feet) => ({ i: ix(x), j: iz(z), k: feetK(feet) });
const has = (res, x, z, feet) => res.seen.has(key(ix(x), iz(z), feetK(feet)));

// ---------------------------------------------------------------- the checks
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  PASS  " : "  FAIL  ") + msg); if (!c) fails++; };
const section = (t) => console.log("\n" + t);

console.log("source:", SRC, "| layout:", NEW ? "v52 (opening z +-" + A.z1 + ")" : "old (opening z +-" + A.z1 + ")");
console.log("atrium opening x " + A.x0 + ".." + A.x1 + ", z " + A.z0 + ".." + A.z1 + "; hall walls at z +-3.75");

const home = startAt(-9.5, 2.4, 4);
const full = walk(home);

// widest and narrowest free corridor (player centres) at a few cut lines
function span(res, feet, fixed, axis, lo, hi) {
    const k = feetK(feet); let min = Infinity, max = -Infinity;
    for (let t = lo; t <= hi + 1e-9; t += STEP) {
        const [x, z] = axis === "z" ? [fixed, t] : [t, fixed];
        if (res.seen.has(key(ix(x), iz(z), k))) { min = Math.min(min, t); max = Math.max(max, t); }
    }
    return max < min ? 0 : max - min + 0.8;                // + the body (0.4 each side) = free walking width
}

for (const [h, name] of [[4, "FLOOR 2 (y=4)"], [8, "FLOOR 3 (y=8)"], [12, "TERRACE (y=12)"]]) {

    section(name);

    const inBand = (x, z) => Math.abs(z) <= 3.9 && Math.abs(x) <= 11.6;
    const res = walk(startAt(-9.5, 2.4, h), { allow: inBand });
    const R = (x, z) => has(res, x, z, h);

    // 1. all four sides
    ok(R(-5, -2.4), "north walkway reachable (-5,-2.4)");
    ok(R(5, 2.4), "south walkway reachable (5,2.4)");
    ok(R(-9.5, 0), "west section reachable (-9.5,0)");
    ok(R(h === 4 ? 8.6 : 8.9, 0), "east section reachable (8.6..8.9,0)");

    // 2. a real loop: with the east side shut, north and south still meet via the west - and the other way round
    const noE = walk(startAt(-5, -2.4, h), { allow: (x, z) => inBand(x, z) && !(x > 7.6) });
    const noW = walk(startAt(-5, -2.4, h), { allow: (x, z) => inBand(x, z) && !(x < -7.6) });
    ok(has(noE, 5, 2.4, h), "north -> south going round the WEST side only");
    ok(has(noW, 5, 2.4, h), "north -> south going round the EAST side only");

    // 3. width of the walkways
    const wN = span(res, h, -5, "z", -3.9, -1.0), wS = span(res, h, 5, "z", 1.0, 3.9);
    const wW = span(res, h, 0, "x", -11.6, -7.5), wE = span(res, h, 9.0, "z", -3.9, 3.9);
    console.log("        free width: north " + wN.toFixed(2) + " m, south " + wS.toFixed(2) + " m, west (x) " + wW.toFixed(2) + " m");
    if (NEW) {
        ok(wN >= 2.4 && wS >= 2.4, "north / south walkway >= 2.4 m of free width");
        ok(wW >= 2.5, "west section >= 2.5 m of free width");
    }

    // 4. nobody stands in the opening, with the game's own hole-guard switched OFF (rails alone must hold)
    const raw = walk(startAt(-9.5, 2.4, h), { guard: false, allow: inBand });
    let inHole = 0;
    for (const kk of raw.seen) {
        const k = Math.floor(kk / (NZ * NX)), j = Math.floor((kk % (NZ * NX)) / NX), i = kk % NX;
        if (Math.abs(k * 0.2 - h) < 1e-6 && L.isVoid(px(i), pz(j), h)) inHole++;
    }
    ok(inHole === 0, "railings alone keep every player position out of the opening (" + inHole + " cells inside)");
    ok(raw.fall.length === 0, "no unsupported position can be entered (" + raw.fall.length + ")");

    // 5. no invisible walls: every spot where a 0.8 m body clears every VISIBLE solid must be reachable
    const vis = [];
    for (const f of FURN[h]) vis.push(f);
    if (h < 12) { for (const c of CABINETS) vis.push(c); vis.push({ x0: -15, x1: 15, z0: 3.75, z1: 5 }, { x0: -15, x1: 15, z0: -5, z1: -3.75 }); }
    // visible rails (top rail 0.06 thick) and pillars (0.2 square on the opening edge)
    const e = L.RAIL_EDGE;
    for (const r of L.atriumRailRuns()) vis.push({ x0: Math.min(r.x0, r.x1) - 0.03, x1: Math.max(r.x0, r.x1) + 0.03, z0: Math.min(r.z0, r.z1) - 0.03, z1: Math.max(r.z0, r.z1) + 0.03 });
    for (const q of L.HOLES[h]) {
        const st = L.STAIRS[q.name.slice(-1)];
        if (!st || q.name === "atrium" || q.name === "eastNet") continue;
        for (const r of L.stairHoleRailRuns(st)) vis.push({ x0: Math.min(r.x0, r.x1) - 0.03, x1: Math.max(r.x0, r.x1) + 0.03, z0: Math.min(r.z0, r.z1) - 0.03, z1: Math.max(r.z0, r.z1) + 0.03 });
    }
    // a stair that STARTS on this floor is a solid block of concrete (with its hall-side handrail)
    for (const st2 of L.STAIR_LIST) if (st2.base === h) {
        const fp = L.footprint(st2), hx = st2.xHall - Math.sign(st2.xHall) * 0.06;
        vis.push({ x0: fp.x0, x1: fp.x1, z0: fp.z0, z1: fp.z1 }, { x0: hx - 0.04, x1: hx + 0.04, z0: fp.z0, z1: fp.z1 });
    }
    if (h < 12) for (const sz of [-1, 1]) for (const x of L.PILLAR_X) { const pz2 = sz * (NEW ? A.z1 : 1.8), w = L.RAIL_PILLAR / 2; vis.push({ x0: x - w, x1: x + w, z0: pz2 - w, z1: pz2 + w }); }
    if (!NEW && h < 12) { vis.length = vis.length; }                 // (old layout: pillars sat at z +-1.8 and were solid)
    const fits = (x, z) => {
        if (L.isVoid(x, z, h) || L.isVoid(x - 0.4, z - 0.4, h) || L.isVoid(x + 0.4, z + 0.4, h) || L.isVoid(x - 0.4, z + 0.4, h) || L.isVoid(x + 0.4, z - 0.4, h)) return false;
        for (const o of vis) if (x + 0.43 > o.x0 && x - 0.43 < o.x1 && z + 0.43 > o.z0 && z - 0.43 < o.z1) return false;
        return true;
    };
    // the visually free floor that is connected to where we stand (flood on the "expected" mask)
    const expected = new Set(); const st = [[ix(-9.5), iz(2.4)]]; expected.add(st[0][0] * 10000 + st[0][1]);
    while (st.length) {
        const [i, j] = st.pop();
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const i2 = i + di, j2 = j + dj;
            if (i2 < 0 || j2 < 0 || i2 >= NX || j2 >= NZ) continue;
            const x = px(i2), z = pz(j2);
            if (!inBand(x, z) || expected.has(i2 * 10000 + j2) || !fits(x, z)) continue;
            expected.add(i2 * 10000 + j2); st.push([i2, j2]);
        }
    }
    let invisibleWall = 0, ghostSolid = 0; const ex = [];
    for (const c of expected) { const i = Math.floor(c / 10000), j = c % 10000; if (!res.seen.has(key(i, j, feetK(h)))) { invisibleWall++; if (ex.length < 4) ex.push("(" + px(i).toFixed(1) + "," + pz(j).toFixed(1) + ")"); } }
    for (const kk of res.seen) { const k = Math.floor(kk / (NZ * NX)), j = Math.floor((kk % (NZ * NX)) / NX), i = kk % NX; if (Math.abs(k * 0.2 - h) < 1e-6 && inBand(px(i), pz(j)) && !fits(px(i), pz(j))) ghostSolid++; }
    if (process.env.MAP && Number(process.env.MAP) === h) {
        for (let j = 0; j < NZ; j++) { let row = ""; for (let i = 0; i < NX; i++) { const r = res.seen.has(key(i, j, feetK(h))), e2 = expected.has(i * 10000 + j); row += r && e2 ? "." : r ? "+" : e2 ? "X" : "#"; } console.log(row); }
    }
    ok(invisibleWall === 0, "no invisible barriers: " + invisibleWall + " visually free spots the player cannot reach" + (ex.length ? " e.g. " + ex.join(" ") : ""));
    console.log("        (info) " + ghostSolid + " reachable spots overlap a visible solid by < one grid cell (rail / pillar skin)");
}

// 6. stairs: walk from the balcony onto every flight, up and down
section("STAIRCASES (3-D walk: x, z and height)");
const everywhere = full;
const spots = [
    ["A foot, ground floor", -12.25, 3.15, 0], ["A arrives on floor 2 (outer column)", -13.9, 3.15, 4],
    ["B foot, floor 2", 12.25, -3.15, 4], ["B arrives on floor 3 (outer column)", 13.9, -3.15, 8],
    ["C foot, floor 3", -12.25, 3.15, 8], ["C arrives on the terrace (outer column)", -13.9, 3.15, 12],
    ["A landing", -13.9, -0.75, 2], ["B landing", 13.9, 0.5, 6], ["C landing", -13.9, -0.75, 10]
];
const AROUND = (x, z, f) => { for (let dx = -0.2; dx <= 0.21; dx += 0.1) for (let dz = -0.2; dz <= 0.21; dz += 0.1) if (has(everywhere, x + dx, z + dz, f)) return true; return false; };
for (const [name, x, z, f] of spots) ok(AROUND(x, z, f), "reachable on foot from the floor-2 balcony: " + name);

// and back: from the top of each flight to the balcony it started from
for (const [name, sx, sz, sf, tx, tz, tf] of [
    ["terrace -> floor 3 (C down)", -13.9, 3.15, 12, -9.5, 2.4, 8],
    ["floor 3 -> floor 2 (B down)", 13.9, -3.15, 8, 9.0, -2.4, 4],
    ["floor 2 -> ground floor (A down)", -13.9, 3.15, 4, -12.25, 3.15, 0]
]) {
    const r = walk(startAt(sx, sz, sf));
    ok(AROUND(tx, tz, tf) ? has(r, tx, tz, tf) || [-0.1, 0, 0.1].some((d) => has(r, tx + d, tz, tf)) : false, "walk back down: " + name);
}

// entrance clearance: narrowest corridor between the entry rail and the wall (player centres)
{
    const k = feetK(4); let n = 0;
    for (let z = 2.4; z <= 3.9; z += 0.05) {
        P.pos.x = -12.25; P.pos.z = z; P.pos.y = 4 + 1.7;
        if (!P.isBlocked()) n++;
    }
    console.log("        stair-A entry corridor (x=-12.25): " + (n * 0.05 + 0.8).toFixed(2) + " m of free width for the body");
}

section(fails ? "RESULT: " + fails + " check(s) FAILED" : "RESULT: all checks passed");
process.exit(fails ? 1 : 0);

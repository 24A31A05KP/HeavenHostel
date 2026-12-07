// ======================================================
// LAYOUT  -  where the central atrium and the three U-shaped
// staircases are.  PURE DATA + MATHS (no three.js), so that the
// world builder, the player, the ghost and the tests all read the
// SAME numbers.
//
//   THE ATRIUM  : a big rectangular opening in the middle of the
//                 central hall, open from the ground floor to the
//                 sky (floors y = 4, 8 and the terrace y = 12 have a
//                 hole there).  What is left of the hall floor on
//                 each side is the balcony walkway:
//                     north / south : z +-1.1 .. 3.75  (2.65 m, 2.55 m clear
//                                     of the railing; the nav "lanes" at
//                                     z = +-2.4 run right along it)
//                     west / east   : x +-7.5 .. 11.5  (4 m)
//                 (v52: the opening used to be z +-1.75, which left a 2.0 m
//                 strip that the pillars and railings shrank to ~1.7 m.)
//
//   THE STAIRS  : the old straight flights were replaced by U-shaped
//                 ones in the SAME shafts and the SAME zig-zag:
//                     A  ground  -> 1st floor   west (left) shaft
//                     B  1st     -> 2nd floor   east (right) shaft
//                     C  2nd     -> terrace     west (left) shaft
//                 (the ground floor of the east shaft is the entrance
//                 room, so B starts on the 1st floor, as before)
//
//   A U-stair: two flights side by side joined by a landing.
//
//        entry zone (floor)            s = 0 ........ 10T ... 10T+LAND
//        ---------------------------------------------------------------
//        inner column : flight 1  (up)   --->  [ LANDING ]
//        outer column : flight 2  (up)   <---  [ LANDING ]
//
//   s runs from the entry edge into the stair.  Step n of flight 1
//   is at  s = (n-1)T .. nT  and has its top at  base + 0.2 n.
//   Step n of flight 2 is at  s = 10T-nT .. 10T-(n-1)T  and has its
//   top at  base + 2 + 0.2 n  (step 10 of flight 2 = the next floor).
// ======================================================

export const FLOORS = [0, 4, 8, 12];

// the opening (x/z of the hole in the floors above the ground floor)
export const ATRIUM = { x0: -7.5, x1: 7.5, z0: -1.1, z1: 1.1 };

// the hall between the room rows (inner faces of the room walls)
export const HALL_Z = 3.75;

export const SHAFT_X = 11.5;        // the shafts: |x| 11.5 .. 14.75
export const SHAFT_OUT = 14.75;

export const RISE = 0.2;            // height of one step
export const TREAD = 0.26;          // depth of one step
export const STEPS = 10;            // steps per flight (two flights = 4 m)
export const LAND = 1.4;            // depth of the landing
export const ENTRY_Z = 2.55;        // |z| of the foot / head of the flights
export const STAIR_LEN = STEPS * TREAD + LAND;      // 4.0

// the column that is next to the hall ("inner") and the one at the outer wall
const INNER_W = 1.5;

function mk(id, side, base, entry) {

    const e = entry;                       // +1 : entry zone in the SOUTH (z > 0), -1 : in the NORTH

    const zE = e * ENTRY_Z;

    const inner = side < 0 ? [-SHAFT_X - INNER_W, -SHAFT_X] : [SHAFT_X, SHAFT_X + INNER_W];

    const outer = side < 0 ? [-SHAFT_OUT, -SHAFT_X - INNER_W] : [SHAFT_X + INNER_W, SHAFT_OUT];

    // x of the middle of each column (where people walk) and of the hall-side edge
    const xi = (inner[0] + inner[1]) / 2;

    const xo = (outer[0] + outer[1]) / 2;

    const xHall = side < 0 ? -SHAFT_X : SHAFT_X;

    const xWell = side < 0 ? -SHAFT_X - INNER_W : SHAFT_X + INNER_W;     // the edge between the columns

    return {
        id, side, base, fill: base, entry: e, zE, inner, outer, xi, xo, xHall, xWell,
        zAt: (s) => zE - e * s,
        top: base + 4
    };
}

export const STAIRS = {
    A: mk("A", -1, 0, +1),
    B: mk("B", +1, 4, -1),
    C: mk("C", -1, 8, +1)
};

export const STAIR_LIST = [STAIRS.A, STAIRS.B, STAIRS.C];

// z range of an s range
function zr(st, s0, s1) {

    const a = st.zAt(s0), b = st.zAt(s1);

    return a < b ? [a, b] : [b, a];
}

// one step: flight 1 or 2, n = 1..10  ->  { x0, x1, z0, z1, top }
export function stepBox(st, flight, n) {

    const T = TREAD;

    if (flight === 1) {

        const [z0, z1] = zr(st, (n - 1) * T, n * T);

        return { x0: st.inner[0], x1: st.inner[1], z0, z1, top: st.base + RISE * n };
    }

    const [z0, z1] = zr(st, STEPS * T - n * T, STEPS * T - (n - 1) * T);

    return { x0: st.outer[0], x1: st.outer[1], z0, z1, top: st.base + 2 + RISE * n };
}

export function landingBox(st) {

    const [z0, z1] = zr(st, STEPS * TREAD, STAIR_LEN);

    return {
        x0: Math.min(st.inner[0], st.outer[0]), x1: Math.max(st.inner[1], st.outer[1]),
        z0, z1, top: st.base + 2
    };
}

// the whole footprint of a stair (floor holes, walls)
export function footprint(st) {

    const [z0, z1] = zr(st, 0, STAIR_LEN);

    return {
        x0: Math.min(st.inner[0], st.outer[0]), x1: Math.max(st.inner[1], st.outer[1]), z0, z1
    };
}

// every solid block of a stair: the player walks on / is stopped by these
export function stairBlocks(st) {

    const out = [];

    for (let n = 1; n <= STEPS; n++) out.push(Object.assign({ flight: 1, n }, stepBox(st, 1, n)));

    for (let n = 1; n <= STEPS; n++) out.push(Object.assign({ flight: 2, n }, stepBox(st, 2, n)));

    out.push(Object.assign({ flight: 0, n: 0 }, landingBox(st)));

    return out;
}

// ------------------------------------------------------
// BALCONY RAILINGS AND PILLARS  (shared by atrium.js and the walk test)
//
// Every rail run stands RAIL_EDGE outside the edge of a hole, ON the slab, and
// its invisible collider is RAIL_T thick (the visible top rail is 0.06).
// The pillars are RAIL_PILLAR square, centred on the edge of the opening: their
// outer face is exactly the outer face of the rail collider, so a pillar never
// sticks out into the walkway and nothing needs a collider of its own.
// ------------------------------------------------------
export const RAIL_EDGE = 0.06;

export const RAIL_T = 0.08;

export const RAIL_PILLAR = 0.2;

export const PILLAR_X = [-7.5, -2.5, 2.5, 7.5];

// the four rails round the atrium  [{ x0, z0, x1, z1 }]  (a run goes corner to corner)
export function atriumRailRuns() {

    const A = ATRIUM, e = RAIL_EDGE;

    const x0 = A.x0 - e, x1 = A.x1 + e, z0 = A.z0 - e, z1 = A.z1 + e;

    return [
        { x0, z0, x1, z1: z0 },
        { x0, z0: z1, x1, z1 },
        { x0, z0, x1: x0, z1 },
        { x0: x1, z0, x1, z1 }
    ];
}

// the rails round the hole a U-stair rises through (one level up from its base)
export function stairHoleRailRuns(st) {

    const fp = footprint(st), e = RAIL_EDGE;

    const hall = st.xHall - Math.sign(st.xHall) * e;       // on the slab, on the hall side

    const far = st.entry > 0 ? fp.z0 - e : fp.z1 + e;

    const entry = st.entry > 0 ? fp.z1 + e : fp.z0 - e;

    const outerX = st.side < 0 ? fp.x0 : fp.x1;

    return [
        // hall side
        { x0: hall, z0: Math.min(far, entry), x1: hall, z1: Math.max(far, entry) },
        // far end
        { x0: Math.min(outerX, hall), z0: far, x1: Math.max(outerX, hall), z1: far },
        // entry end: fenced over the inner column, open over the outer one (the way onto the stairs)
        { x0: st.side < 0 ? st.inner[0] : hall, z0: entry, x1: st.side < 0 ? hall : st.inner[1], z1: entry }
    ];
}

// ------------------------------------------------------
// HOLES in the floor slabs  (walk: true = you can walk there, only the
// slab is missing - the terrace safety net over the east shaft)
// ------------------------------------------------------
const fpA = footprint(STAIRS.A);

const fpB = footprint(STAIRS.B);

const fpC = footprint(STAIRS.C);

export const HOLES = {
    4: [
        { name: "atrium", ...ATRIUM },
        { name: "stairA", ...fpA }
    ],
    8: [
        { name: "atrium", ...ATRIUM },
        { name: "stairB", ...fpB }
    ],
    12: [
        { name: "atrium", ...ATRIUM },
        { name: "stairC", ...fpC },
        { name: "eastNet", x0: 11.5, x1: 14.5, z0: -4, z1: 4, walk: true }
    ]
};

export function holeAt(x, z, h, margin = 0) {

    const list = HOLES[h];

    if (!list) return null;

    for (const q of list) {

        if (x >= q.x0 - margin && x <= q.x1 + margin && z >= q.z0 - margin && z <= q.z1 + margin) return q;
    }

    return null;
}

// is there NO floor to stand on at (x, z) on level h ?   (the net over the east shaft counts as floor)
export function isVoid(x, z, h) {

    const q = holeAt(x, z, h);

    return !!(q && !q.walk);
}

// ------------------------------------------------------
// Cut a rectangle into pieces that leave the holes out
// (used for the floor slabs: one box per piece)
// ------------------------------------------------------
export function slabPieces(rect, holes) {

    const xs = new Set([rect.x0, rect.x1]);

    const zs = new Set([rect.z0, rect.z1]);

    for (const q of holes) {

        for (const x of [q.x0, q.x1]) if (x > rect.x0 && x < rect.x1) xs.add(x);

        for (const z of [q.z0, q.z1]) if (z > rect.z0 && z < rect.z1) zs.add(z);
    }

    const X = [...xs].sort((a, b) => a - b);

    const Z = [...zs].sort((a, b) => a - b);

    const inHole = (x, z) => holes.some((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);

    // one row of cells per z band, merged along x
    const rows = [];

    for (let j = 0; j + 1 < Z.length; j++) {

        const zc = (Z[j] + Z[j + 1]) / 2;

        let run = null;

        for (let i = 0; i + 1 < X.length; i++) {

            const xc = (X[i] + X[i + 1]) / 2;

            if (inHole(xc, zc)) {

                if (run) { rows.push(run); run = null; }
            }
            else if (run) run.x1 = X[i + 1];
            else run = { x0: X[i], x1: X[i + 1], z0: Z[j], z1: Z[j + 1] };
        }

        if (run) rows.push(run);
    }

    // merge identical x-runs of neighbouring rows (fewer boxes)
    const merged = [];

    for (const r of rows) {

        const m = merged.find((q) => q.x0 === r.x0 && q.x1 === r.x1 && Math.abs(q.z1 - r.z0) < 1e-9);

        if (m) m.z1 = r.z1;
        else merged.push(Object.assign({}, r));
    }

    return merged;
}

// ------------------------------------------------------
// GHOST PATH over a U-stair: the corner points the ghost walks through
// (x, z, y).  The first and last are on the flat floor of the entry zone.
// ------------------------------------------------------
export function stairPath(st) {

    const T = TREAD;

    const yb = st.base;

    const zE = st.zE, e = st.entry;

    const zEntry = e * 3.15;                 // in the middle of the entry zone

    const zFoot = st.zAt(0);

    const zHead = st.zAt(STEPS * T);

    const zMid = st.zAt(STEPS * T + LAND / 2);

    return [
        { key: "in", x: st.xi, z: zEntry, y: yb, stair: false },
        { key: "foot", x: st.xi, z: zFoot, y: yb, stair: false },
        { key: "head1", x: st.xi, z: zHead, y: yb + 2, stair: true },
        { key: "land1", x: st.xi, z: zMid, y: yb + 2, stair: true },
        { key: "land2", x: st.xo, z: zMid, y: yb + 2, stair: true },
        { key: "foot2", x: st.xo, z: zHead, y: yb + 2, stair: true },
        { key: "head2", x: st.xo, z: zFoot, y: yb + 4, stair: true },
        { key: "out", x: st.xo, z: zEntry, y: yb + 4, stair: false }
    ];
}

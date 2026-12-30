// ======================================================
// THE PLAN OF THE HOSTEL  (v55)  -  numbers shared by world.js, courtyard.js, haunted.js, ghosts.js ...
//
//   The building is SYMMETRIC about z = 0 (and about x = 0):
//
//        north wing (rooms 101-104)       z -20.5 .. -9.5
//        north walkway  (3 m)             z  -9.25 .. -6.25
//        the GARDEN  (sunken, open sky)   z  -6.25 ..  6.25     <- where the old hall was
//        south walkway  (3 m)             z   6.25 ..  9.25
//        south wing (rooms 105-108)       z   9.5  .. 20.5
//
//   x -15 .. 15.  The stair blocks (x +-11.4 .. 15, z +-4) and the entrance room stay where they were,
//   so the main door in the middle of the east wall, the stairs at both ends and the walk from the lobby
//   straight through the garden to the west end are all on the centre line.
// ======================================================
export const DZ = 5.5;                      // how far each wing moved away from the middle

export const DOOR_Z = 4 + DZ;               // 9.5: the room doors (north: -9.5, south: +9.5)
export const SOUTH_DOOR_Z = DOOR_Z;
export const NORTH_DOOR_Z = -DOOR_Z;
export const BUILDING_Z0 = -(15 + DZ);      // -20.5: north outer wall
export const BUILDING_Z1 = 15 + DZ;         //  20.5: south outer wall
export const BUILDING_X = 15;               // west / east outer walls (+-)

// the open garden (a hole in every floor above it, the sky above it)
export const VOID = { x0: -9.4, x1: 9.4, z0: -6.25, z1: 6.25 };
export const WALK = 3.0;                    // width of the walkway north and south of the garden
export const PIT = 0.6;                     // the garden lies this much below the ground floor (2 feet)

// is (x, z) inside the building footprint?
export function inBuilding(x, z, margin) {
    const m = margin || 0;
    return x > -BUILDING_X - m && x < BUILDING_X + m && z > BUILDING_Z0 - m && z < BUILDING_Z1 + m;
}
// is (x, z) over the open garden?
export function inVoid(x, z, margin) {
    const m = margin || 0;
    return x > VOID.x0 - m && x < VOID.x1 + m && z > VOID.z0 - m && z < VOID.z1 + m;
}

// The garden is part of level zero. Each entrance has two stone treads
// between the lawn and the surrounding walkway (three equal rises).
export const COURT_STEPS = {halfWidth:1.2, run:.5, rise:PIT/3};
export const COURT_EXITS = ["x","z"].flatMap(axis=>[-1,1].map(sign=>({
    axis, sign, edge:VOID[axis+(sign>0?"1":"0")],
    cross:axis==="x"?"z":"x"
})));

export function courtyardFlight(x,z,yaw) {
    for(const exit of COURT_EXITS) {
        const {axis,edge,sign}=exit;
        const along=axis==="x"?x:z, across=axis==="x"?z:x;
        const depth=sign*(edge-along);
        if(Math.abs(across)>COURT_STEPS.halfWidth || depth<-.25 || depth>2*COURT_STEPS.run+.3)continue;
        const forward=axis==="x"?Math.sin(yaw):Math.cos(yaw);
        return {kind:"courtyard",axis,origin:edge-2*sign*COURT_STEPS.run,
            run:sign*COURT_STEPS.run,rise:COURT_STEPS.rise,n:3,base:-PIT,
            direction:Math.sign(forward)||sign};
    }
    return null;
}

// Body and lens ease across each riser. Foot and chain contact still use
// the individual stone tops. The small overlap follows the player collider.
export function courtyardY(x,z) {
    const {halfWidth,run,rise}=COURT_STEPS;
    const dx=Math.min(x-VOID.x0,VOID.x1-x), dz=Math.min(z-VOID.z0,VOID.z1-z);
    const depth=Math.min(dx,dz);
    if(depth<-.18)return 0;
    const ease=d=>{const t=Math.max(0,Math.min(1,.5-d/.34));return t*t*(3-2*t)};
    const across=dx<dz?Math.abs(z):Math.abs(x);
    if(across>halfWidth+.1)return -PIT*(1-ease(depth));
    return -PIT+rise*(ease(depth-2*run-.05)+ease(depth-run-.05)+ease(depth));
}

// The iron stairs climb west from the terrace to the small roof.
export const ROOF_STEPS = { xTop: 4.3, z: -13.4, base: 12, height: 3.4, count: 17, run: .27, width: 1.46 };
export function roofTreadY(x) {
    const s=ROOF_STEPS;
    const index=Math.ceil((s.xTop+s.count*s.run-x)/s.run);
    return s.base + Math.max(0,Math.min(s.count,index))*s.height/s.count;
}

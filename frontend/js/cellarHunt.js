// All portal centres are taken from the same layout used to build the meshes.
import { SPINE, JUNC, DOOR_A, DOOR_B, LINK, CORR, ROOM_A, ROOM_B } from "./cellarlayout.js";

export const mouth=SPINE[0];
const centre=SPINE[2];
export const east={x:ROOM_A.cx-1.4,z:LINK.z};
export const south={x:CORR.x,z:ROOM_B.z0+1.1};
const eastLip={x:LINK.x1+.7,z:LINK.z}, southLip={x:CORR.x,z:CORR.z1+.55};
const gates=[{...DOOR_A,id:"A",axis:"x"},{...DOOR_B,id:"B",axis:"z"}];
export function approachingDoor(p,t) {
    for (const gate of gates) {
        const k=gate.axis;
        if ((p[k]-gate[k])*(t[k]-gate[k])<=0 && p[k]!==t[k] &&
            Math.hypot(p.x-gate.x,p.z-gate.z)<1.45) return gate;
    }
    return null;
}

// The junction connects three branches. When backing out, pass through the
// inner room opening first. Stop steering to a portal once it is behind us.
const branch=p=>p.z>JUNC.z1 ? "south" : p.x>JUNC.x1 ? "east" : p.x<JUNC.x0 ? "west" : "centre";
export function guide(p,t) {
    const a=branch(p), b=branch(t);
    if (p.x>eastLip.x && t.x<LINK.x1) return eastLip;
    if (p.z>southLip.z && t.z<CORR.z1) return southLip;
    if (a!==b && b!=="centre" && Math.hypot(p.x-centre.x,p.z-centre.z)>.2 &&
        (a!=="centre" || (b==="south" ? Math.abs(p.x-centre.x)>.2 : Math.abs(p.z-centre.z)>.2))) return centre;
    if (t.x>eastLip.x && p.x<LINK.x1) return eastLip;
    if (t.z>southLip.z && p.z<CORR.z1) return southLip;
    return t;
}

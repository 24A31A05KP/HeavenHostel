import {inVoid,BUILDING_X,BUILDING_Z0,BUILDING_Z1} from "./layout.js";

// Trace the top AND underside of every crossed slab. A corner near the edge
// can graze the tile even when the ray through the top passes through air.
function openAt(x,z,y) {
    if (Math.abs(x)>BUILDING_X || z<BUILDING_Z0 || z>BUILDING_Z1) return true;
    if (inVoid(x,z,-.035)) return true;
    const shaft=Math.abs(x);
    if (shaft<11.54 || shaft>14.46 || Math.abs(z)>3.96) return false;
    if (x<0 && (y===4 || y===12)) return z> -2.46;
    if (y===4 && x>0 || y===8 && x<0) return z<2.46;
    return y===8 && x>0 && z> -2.46;
}
export function slabCount(a,b) {
    const low=Math.min(a.y,b.y), high=Math.max(a.y,b.y);
    if(high-low<.001)return 0;
    let count=0;
    for(let y=0;y<=12;y+=4){
        if(high<y-.2 || low>y)continue;
        for(const plane of [y,y-.2]){
            const t=Math.max(0,Math.min(1,(plane-a.y)/(b.y-a.y)));
            const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
            if(y===0 || !openAt(x,z,y)){count++;break}
        }
    }
    return count;
}
export function withinView(yaw,dx,dy,dz,near,cone,range) {
    const flat=Math.hypot(dx,dz);
    if(Math.hypot(flat,dy)>range || Math.abs(dy)>8.45)return false;
    if(flat<=near && Math.abs(dy)<1.8)return true;
    if(Math.abs(dy)>Math.max(2.35,flat*1.35))return false;
    return dx*Math.sin(yaw)+dz*Math.cos(yaw)>=flat*Math.cos(cone*Math.PI/360);
}
export function soundReach(radius,hearing,walls,doors,slabs) {
    return radius*hearing*Math.pow(.67,Math.min(3,walls))*
        Math.pow(.56,Math.min(2,doors))*Math.pow(.44,slabs);
}

// Predict from recent observations only. First look for a real landing or
// corridor junction along the escape vector. The caller compares path costs.
export function escapePoint(nodes,p,fl,trail,memory,now) {
    if(now-trail.time>.65)return null;
    const prior=memory.bias(p,fl,now);
    const dx=trail.vx+prior.vx*.85,dz=trail.vz+prior.vz*.85;
    const speed=Math.hypot(dx,dz);
    if(speed<1.65)return null;
    let best=null,score=0;
    for(const n of nodes){
        if(n.fl!==fl||n.locked||n.spiral||n.yard||!["hall","stair"].includes(n.type))continue;
        const x=n.x-p.x,z=n.z-p.z,d=Math.hypot(x,z);
        if(d<1.3||d>7)continue;
        const dot=(x*dx+z*dz)/(d*speed);
        if(dot<.84)continue;
        const rank=dot*4-Math.abs(d-3.5)*.22+(n.type==="stair"?1.5:0);
        if(rank>score){score=rank;best=n}
    }
    return best;
}

export function outdoorRoute(center,nodes,trail,free) {
    const options=[];
    for(const n of nodes){
        if(!n.yard || n.locked || n.fl!==0)continue;
        const dx=n.x-center.x,dz=n.z-center.z,d=Math.hypot(dx,dz);
        if(d<1.2||d>14||!free(n.x,n.z))continue;
        const dot=trail?(dx*trail.vx+dz*trail.vz)/(d*Math.max(1,Math.hypot(trail.vx,trail.vz))):0;
        options.push({kind:"point",x:n.x,z:n.z,fl:0,score:d-3*dot});
    }
    return options.sort((a,b)=>a.score-b.score).slice(0,3);
}

// Physical distances match the three straight flights in stairs.js.
const limit = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const smooth = (a,b,rate,dt) => a + (b-a) * (1-Math.exp(-rate*dt));
export function tread(base,z) {
    return base + 0.2 * limit(Math.ceil((2.5-z)*4),0,20);
}

// One foot plants at a tread centre while the other swings over the next edge.
// Solve the hip and knee in the forward plane using the rig's two leg lengths.
export function stairLeg(index, base, z, direction, hipY) {
    const stride = (2.5 + direction*z)*4;
    const cycle = Math.floor((stride-index)/2)*2+index;
    const t = limit(stride-cycle-1,0,1);
    const s = t*t*(3-2*t);
    const back = (cycle+0.5)*0.25-2.5;
    const fwd = back + s*0.5 - direction*z;
    const target = tread(base, direction*back)*(1-s) + tread(base,direction*(back+0.5))*s
        + Math.sin(Math.PI*t)*0.16;
    const drop = limit(hipY-target-0.085,0.31,0.935);
    const length = limit(Math.hypot(fwd,drop),0.32,0.938);
    const a = 0.466, b = 0.474;
    const knee = Math.acos(limit((length*length-a*a-b*b)/(2*a*b),-1,1));
    const hip = -Math.atan2(fwd,drop)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee));
    return {hip,knee,ankle:-hip-knee+0.12*Math.sin(Math.PI*t),target};
}

export function personality(state, checking, frustration) {
    if (state === "chase" || state === "kill") return "angry";
    if (checking) return "intent";
    if (frustration > 0 && (state === "search" || state === "feint")) return "frustrated";
    if (["suspicious","search","knock","stalk","feint"].includes(state)) return "alert";
    return "calm";
}

// Memory is scoped to one attempt. Only observed entries and lost sightings count.
export class EncounterMemory {
    constructor() {
        this.entries = new Map();
        this.routes = [];
    }
    witness(key, time) {
        this.entries.set(key, {weight:Math.min(3,this.weight(key,time)+1),time});
    }
    weight(key,time) {
        const past=this.entries.get(key);
        return past ? past.weight*Math.max(0,1-(time-past.time)/180) : 0;
    }
    lost(p,fl,trail,time) {
        const speed=Math.hypot(trail.vx,trail.vz);
        if (speed<1 || time-trail.time>2.5) return;
        this.routes.push({x:p.x,z:p.z,fl,dx:trail.vx/speed,dz:trail.vz/speed,time});
        if (this.routes.length>8) this.routes.shift();
    }
    bias(p,fl,time) {
        let vx=0,vz=0;
        for (const r of this.routes) {
            if (r.fl!==fl || time-r.time>150 || Math.hypot(r.x-p.x,r.z-p.z)>6) continue;
            vx+=r.dx; vz+=r.dz;
        }
        return {vx,vz};
    }
}

// Coordinate along a flight in units of one tread, ascending in index order.
function progress(f,x,z) {
    if(f.kind!=="spiral")return ((f.axis==="z"?z:x)-f.origin)/f.run;
    const a=Math.atan2(z-12,x+20.5),da=Math.PI/8;
    // Step 44 points east. Select the revolution closest to the feet.
    const near=44+a/da;
    return near+16*Math.round((f.index-near)/16)-.5;
}
function topAt(f,u){
    const index=limit(Math.floor(u)+1,0,f.n);
    return (f.base||0)+index*f.rise;
}
export function flightHeight(f,x,z){
    return !f.kind?tread(f.base,z):topAt(f,progress(f,x,z));
}
export function plantLeg(i,f,pos,hipY) {
    if(!f.kind)return stairLeg(i,f.base,pos.z,f.direction,hipY);
    const sign=f.direction*Math.sign(f.run),u=progress(f,pos.x,pos.z);
    // Alternate support. Keep one foot planted while the other clears a riser.
    const s=u*sign, cycle=Math.floor((s-i)/2)*2+i;
    const t=limit(s-cycle-1,0,1),w=t*t*(3-2*t),lift=Math.sin(Math.PI*t);
    const start=cycle+.5;
    const target=topAt(f,start*sign)*(1-w)+topAt(f,(start+2)*sign)*w+.17*lift;
    const reach=limit((start+2*w-s)*Math.abs(f.run),-.39,.4);
    const drop=limit(hipY-target-.085,.31,.935);
    const a=.466,b=.474,len=limit(Math.hypot(reach,drop),.32,.938);
    const knee=Math.acos(limit((len*len-a*a-b*b)/(2*a*b),-1,1));
    const hip=-Math.atan2(reach,drop)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee));
    return {hip,knee,ankle:-hip-knee+.12*lift,target};
}

// Evidence for one chase. Only successful sight checks feed this tracker.
export class Trail {
    constructor() {
        this.time = -Infinity;
        this.vx = this.vz = 0;
    }

    observe(p, time) {
        const dt = time - this.time;
        const vx = (p.x - this.x) / dt, vz = (p.z - this.z) / dt;
        // Drop discontinuities, including floor changes and reappearances.
        if (dt >= 0.04 && dt <= 0.36 && Math.abs(p.y - this.y) < 1 && Math.hypot(vx, vz) <= 11) {
            this.vx = 0.3 * this.vx + 0.7 * vx;
            this.vz = 0.3 * this.vz + 0.7 * vz;
        } else {
            this.vx = this.vz = 0;
        }
        this.x = p.x;
        this.y = p.y;
        this.z = p.z;
        this.time = time;
    }

    // Cut across a runner's path a little. At arm's reach aim directly.
    lead(last, distance, difficulty) {
        const limit = difficulty === "easy" ? 0.65 : difficulty === "nightmare" ? 1.65 : 1.15;
        const speed = Math.hypot(this.vx, this.vz);
        if (speed < 1 || distance <= 3) return last;
        const t = Math.min(0.22, (distance - 3) * 0.035, limit / speed);
        return {x:last.x + t * this.vx, z:last.z + t * this.vz};
    }
}

// Rank nearby routes once per search. This never receives the player's current location.
export function searchRoute(center, fl, trail, spots, rooms, chance, visits, random = Math.random, memory=null, time=0) {
    const options = [];
    const past = memory?.bias(center,fl,time);
    const vx=(trail?.vx||0)+1.3*(past?.vx||0);
    const vz=(trail?.vz||0)+1.3*(past?.vz||0);
    const speed = Math.hypot(vx,vz);
    function offer(target, point, penalty) {
        const dx = point.x - center.x, dz = point.z - center.z;
        const d = Math.hypot(dx, dz);
        if (d > 14 || (d < 1.4 && target.kind === "point")) return;
        const ahead = speed > 1 && d > 0 ? (dx * vx + dz * vz) / (speed * d) : 0;
        options.push({target, score:d - 3.3 * ahead + penalty + random() * 3});
    }
    for (const s of spots) {
        if (s.fl !== fl || s.anchor?.locked) continue;
        const known = memory?.weight(spotId(s),time) || 0;
        if (random() >= Math.min(1,chance + known*0.12)) continue;
        offer({kind:"spot", spot:s}, s.exit, Math.min(3, visits(s) * 1.5) - 2.2*known);
    }
    for (const n of rooms) {
        if (n.fl !== fl || n.type !== "room" || n.locked || n.yard || n.spiral) continue;
        offer({kind:"point", x:n.x, z:n.z, fl}, n, 1);
    }
    options.sort((a,b) => a.score - b.score);
    return [{kind:"point", x:center.x, z:center.z, fl}, ...options.slice(0, 4).map(o => o.target)];
}

export function spotId(s) {
    return s.fl + "_" + Math.round(s.pos.x*10) + "_" + Math.round(s.pos.z*10);
}

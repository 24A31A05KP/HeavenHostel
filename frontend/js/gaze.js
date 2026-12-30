// Timing uses the simulation clock so pausing freezes the gaze.
// A blink closes quickly, holds briefly, then releases more slowly.
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const ease = t => { t=clamp(t,0,1); return t*t*(3-2*t); };
export function eyelid(t) {
    return ease(t/0.066) * (1-ease((t-0.104)/0.125));
}
export class Gaze {
    constructor(random=Math.random) {
        this.random=random;
        this.reset();
    }
    reset() {
        this.next=1.4+this.random()*2;
        this.elapsed=1;
        this.jitter=0;
        this.dx=this.dy=0;
        this.left={yaw:0,pitch:0,blink:0};
        this.right={yaw:0,pitch:0,blink:0};
    }
    step(dt,local,angry=false) {
        this.next-=dt;
        if (this.next<=0) {
            this.elapsed=0;
            this.next=(angry?4.7:2.6)+this.random()*3.1;
        }
        this.elapsed+=dt;
        this.jitter-=dt;
        if(this.jitter<=0) {
            this.jitter=0.21+this.random()*0.52;
            this.dx=(this.random()-0.5)*(local?0.039:0.48);
            this.dy=(this.random()-0.5)*(local?0.026:0.19);
        }
        const z=local?Math.max(0.17,local.z):1;
        for(const eye of [this.left,this.right]) {
            const side=eye===this.left?-1:1;
            // Resolve each eye from its own origin for close-range convergence.
            const x=local?local.x-side*0.031:0;
            const pitch=local?-Math.atan2(local.y,Math.hypot(x,z)):0;
            const yaw=local?Math.atan2(x,z):0;
            const rate=local?(side<0?24:28):10;
            const k=1-Math.exp(-dt*rate);
            eye.yaw+=(clamp(yaw+this.dx,-0.46,0.46)-eye.yaw)*k;
            eye.pitch+=(clamp(pitch+this.dy,-0.32,0.33)-eye.pitch)*k;
            eye.blink=eyelid(this.elapsed-(side<0?0:0.009));
        }
    }
}

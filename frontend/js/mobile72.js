// Pure policies shared by the renderer, menus and input tests.
export function constrained(device) {
    return (device.deviceMemory > 0 && device.deviceMemory <= 3) ||
        (device.hardwareConcurrency > 0 && device.hardwareConcurrency <= 4);
}
export function touchMode() {
    if (typeof window === "undefined") return false;
    const q = new URLSearchParams(location.search).get("touch");
    if (q === "0" || q === "1") return q === "1";
    return !!window.matchMedia?.("(pointer: coarse)").matches ||
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

// Auto uses a bounded share of native pixels. Reduce resolution after a
// sustained slowdown, then recover slowly. Ignore interruptions and warmup.
export class Resolution {
    constructor(touch,limited) {
        this.touch=touch;
        this.limited=touch&&limited;
        this.reset();
    }
    reset(){
        this.warm=.8;
        this.slow=this.fast=this.elapsed=this.frames=0;
    }
    configure(quality,mode,dpr,width,height){
        // CSS dimensions alone under-sample high density phone screens.
        // Auto keeps a clear baseline. Sharp locks a higher target even
        // with Low scenery. Cap both modes on very large displays.
        const native=Math.max(1,dpr||1);
        const auto=mode!=="fixed";
        const cap=this.touch ? (quality==="low"?1.5:quality==="medium"?2:2.4)
            : (quality==="low"?1.25:quality==="medium"?1.6:2);
        const target=auto?Math.min(native,cap):
            (this.touch?Math.min(native,3):Math.min(Math.max(1.2,native),2.5));
        const budget=this.limited?(auto?850000:1500000):
            this.touch?(auto?1650000:2600000):(auto?4300000:6000000);
        const ceiling=Math.min(target,Math.sqrt(budget/Math.max(1,width*height)));
        const id=[quality,mode,ceiling].join("/");
        if(this.id===id)return;
        this.id=id;this.auto=auto;
        this.ceiling=ceiling;
        this.floor=auto?Math.min(ceiling,Math.max(1,ceiling*(this.touch ? .72 : .85))):ceiling;
        this.ratio=ceiling;
        this.reset();
    }
    tick(dt,active){
        if(!active||!this.auto||dt<=0||dt>.25){
            if(this.warm!==.8)this.reset();
            return false;
        }
        if(this.warm>0){this.warm-=dt;return false}
        this.frames++;this.elapsed+=dt;
        if(this.elapsed<.5)return false;
        const ms=this.elapsed*1000/this.frames;
        this.slow=ms>35?this.slow+this.elapsed:0;
        this.fast=ms<22?this.fast+this.elapsed:0;
        this.elapsed=this.frames=0;
        const target=this.slow>=2 ? Math.max(this.floor,this.ratio-.125) :
            this.fast>=6 ? Math.min(this.ceiling,this.ratio+.0625) : this.ratio;
        if(Math.abs(target-this.ratio)<.0001)return false;
        this.ratio=target;this.reset();
        return true;
    }
}

// Accumulate every touch delta and consume it at render time. The remaining
// fraction is independent of frame rate. A cancelled gesture drops its tail.
export class FingerLook {
    constructor(rotate){this.rotate=rotate;this.reset()}
    reset(){this.x=this.y=0}
    add(x,y){this.x+=x;this.y+=y}
    tick(dt,smooth=true){
        if(!this.x&&!this.y)return;
        const fraction=smooth&&Math.abs(this.x)+Math.abs(this.y)>.15 ?
            1-Math.exp(-Math.max(0,dt)/.026):1;
        const x=this.x*fraction,y=this.y*fraction;
        this.x-=x;this.y-=y;
        this.rotate(x,y);
    }
}

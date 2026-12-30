// Ramu's live mix. The game supplies position and obstacles, never the other
// way round. Updating a cue changes its Web Audio parameters, not its sample.
const limit=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const ease=n=>{const u=limit(n,0,1);return u*u*(3-2*u)};
const ranges={breath:9, line:24, warning:20, growl:16, slam:18};
const balance={
    gv_door_warning:.71,gv_pray:.65,gv_there:.63,gv_where:.86,gv_behind:.84,
    gv_escape:.77,gv_find:.82,gv_run:.95,gv_hear:.83,
    breath:.78,growl:.34,ghostNear:.90,ghostKill:.98,slam:.59,thud:.71
};

export function voiceField(kind,source,listener,barrier={},mobile=false,chase=false){
    const dx=source.x-listener.x,dy=source.y-listener.y,dz=source.z-listener.z;
    const flat=Math.hypot(dx,dz),d=Math.hypot(flat,dy);
    const span=Math.max(flat,.45,Math.abs(dy)*.78);
    const pan=limit((dx*listener.rx+dz*listener.rz)/span,-1,1)*(mobile ? .68:.91);
    const behind=limit((dz*listener.rx-dx*listener.rz)/span,0,1);
    const level=(source.floor??source.y-1.5)-listener.feet;
    const vertical=ease((Math.abs(level)-2.25)/1.45);
    const floors=barrier.slabs===0 ? .12*vertical:vertical;
    const elevation=1+Math.sign(level)*.12*vertical;
    const walls=limit(barrier.walls||0,0,4),door=limit(barrier.door||0,0,2);
    const breath=kind==="breath",range=breath&&chase?12:ranges[kind]||20;
    const close=1-ease((d-1.2)/(range-1.2));
    const air=close/(1+Math.max(0,d-1.2)*(breath ? .175:.079));
    const transmission=Math.pow(.66,walls)*Math.pow(.71,door)*(1-.64*floors);
    const hiding=listener.hidden?1:0;
    const gain=air*transmission*(1-.12*hiding)*(1-.12*behind);
    const cutoff=limit((3200+11600*close)*elevation*Math.pow(.50,walls)*Math.pow(.38,door)*
        (1-.72*floors)*(1-.38*behind)*(1-hiding*(.76-.24*close)),520,15500);
    return {d,pan,gain,cutoff,floors};
}

// Mobile speakers have limited bass and stereo separation. The same effects
// slider controls dry and reflected cues. Music and menu UI stay untouched.
export function phoneTone(ctx,input,output){
    const cut=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter();
    cut.type="highpass";cut.frequency.value=106;cut.Q.value=.63;
    mid.type="peaking";mid.frequency.value=2150;mid.gain.value=2.25;mid.Q.value=.84;
    input.connect(cut);cut.connect(mid);mid.connect(output);
    return {cut,mid};
}

export class RamuAudio {
    constructor(host,mobile){
        this.host=host;
        this.mobile=mobile;
        this.cues=new Map();
        this.clear();
    }
    stop(kind,fade=.06){
        const cue=this.cues.get(kind);
        if(!cue)return;
        this.cues.delete(kind);
        const now=this.host.ctx.currentTime;
        cue.level.gain.cancelScheduledValues(now);
        cue.level.gain.setTargetAtTime(0,now,fade/5);
        try{cue.src.stop(now+fade)}catch{}
    }
    clear(){
        for(const kind of this.cues.keys())this.stop(kind);
        this.actor=null;
        this.nextBreath=0;
        this.chase=false;
    }
    follow(x,y,z,floor,occ,chase){
        this.actor={x,y,z,floor,occ,t:this.host.ctx.currentTime};
        this.chase=chase;
    }
    listener(){
        const a=this.host,cam=a.cam;
        if(!cam)return null;
        const pl=a.pl,hidden=!!(a.hidden && pl?.hidden && pl.pos);
        const p=hidden?pl.pos:cam.position;
        const e=cam.matrixWorld?.elements;
        const yaw=cam.rotation?.y||0;
        const x=e?e[0]:Math.cos(yaw),z=e?e[2]:-Math.sin(yaw),n=Math.hypot(x,z)||1;
        return {x:p.x,y:p.y,z:p.z,hidden,rx:x/n,rz:z/n,
            feet:(hidden?(pl.hideSpot?.exit?.y??p.y):p.y)-1.7};
    }
    active(kind){
        const cue=this.cues.get(kind);
        return !!cue&&cue.end>this.host.ctx.currentTime;
    }
    field(cue,ears,now){
        if(cue.center||!ears)return {gain:1,pan:0,cutoff:15500,d:0};
        const moving=cue.follow&&this.actor&&now-this.actor.t<.6;
        const point=moving?this.actor:cue.source;
        return voiceField(cue.kind,point,ears,moving?point.occ:{},this.mobile,this.chase);
    }
    tune(cue,ears,now,initial=false){
        const f=this.field(cue,ears,now);
        const quiet=this.active("line")&&cue.kind!=="line";
        const duck=quiet?({warning:.18,breath:.22,growl:.26,slam:.48,grab:.79,spotted:.70,pursuit:.58,drag:.66}[cue.kind]??1):1;
        const value=cue.gain*f.gain*duck;
        const set=(param,v,t)=>initial?param.setValueAtTime(v,now):param.setTargetAtTime(v,now,t);
        set(cue.level.gain,value,.055);
        set(cue.filter.frequency,f.cutoff,.103);
        if(cue.pan)set(cue.pan.pan,f.pan,.038);
        cue.field=f;
        cue.target=value;
    }
    update(){
        if(!this.cues.size)return;
        const now=this.host.ctx.currentTime,ears=this.listener();
        for(const cue of this.cues.values()){
            if(now>=cue.end)this.cues.delete(cue.kind);
            else this.tune(cue,ears,now);
        }
    }
    play(kind,key,point,amount=1,opt={}){
        const a=this.host,ctx=a.ctx,buf=a.sample(key);
        if(!buf||!a.ready||a.mode!=="game"||a.paused||a.gameMuted||this.active(kind))return 0;
        const now=ctx.currentTime;
        if(kind==="breath"&&now<this.nextBreath)return 0;
        const rate=opt.rate||1;
        const duration=Math.min(buf.duration/rate,opt.length??Infinity);
        const cue={key,kind,source:point,follow:opt.follow!==false,center:!!opt.center,
            gain:Math.max(0,amount)*(balance[key]??1),end:opt.loop?Infinity:now+duration};
        const ears=this.listener();
        if(!this.field(cue,ears,now).gain)return 0;
        const src=cue.src=ctx.createBufferSource();
        src.buffer=buf;src.playbackRate.value=rate;src.loop=!!opt.loop;
        if(src.loop && opt.loopStart)src.loopStart=opt.loopStart;
        const filter=cue.filter=ctx.createBiquadFilter();
        filter.type="lowpass";filter.Q.value=.55;
        const level=cue.level=ctx.createGain(),fade=ctx.createGain();
        fade.gain.setValueAtTime(0,now);
        fade.gain.linearRampToValueAtTime(1,now+Math.min(.012,duration/4));
        if(!src.loop){
            fade.gain.setValueAtTime(1,cue.end-Math.min(.11,duration/3));
            fade.gain.linearRampToValueAtTime(0,cue.end);
        }
        src.connect(fade);fade.connect(filter);filter.connect(level);
        let out=level;
        if(ctx.createStereoPanner&&!cue.center){
            cue.pan=ctx.createStereoPanner();
            level.connect(cue.pan);out=cue.pan;
        }
        out.connect(a.cOut);
        const send=ctx.createGain();
        send.gain.value=(kind==="line" ? .105:.16)*(this.mobile ? .62:1);
        out.connect(send);send.connect(a.revSend);
        this.cues.set(kind,cue);
        this.tune(cue,ears,now,true);
        if(kind==="breath")this.nextBreath=cue.end+(this.chase ? .18:1.15);
        src.onended=()=>{
            if(this.cues.get(kind)===cue)this.cues.delete(kind);
            for(const node of [src,fade,filter,level,cue.pan,send])node?.disconnect();
        };
        src.start(now);if(!src.loop)src.stop(cue.end);
        return duration;
    }
}

async()=>{
    const {audio:a,placePlayer,player:p,camera:c,ghosts:g,graves:y,inventory:bag,scene,THREE:T}=__game;
    const ok=(v,msg)=>{if(!v)throw Error(msg);console.log("PASS",msg)};
    await a.samplesLoaded;
    const model=g.model;
    const {events:bus}=await import("/js/events.js");
    g.reset(true);bag.flags.add("main_unlocked");
    placePlayer(14,1.7,0,0);c.position.copy(p.pos);
    bus.emit("main-door-unlocking");
    for(let i=0;i<50;i++)g.update(1/30,g.clock);
    ok(!g.visible,"waits for the gate warning");
    bus.emit("ghost-door-voice-done");
    for(let i=0;i<140&&!g.visible;i++)g.update(1/30,g.clock);
    ok(g.visible&&[4,8].includes(model.root.position.y),"actual gate event starts upstairs");
    g.reset(true);
    g.spawnPlan={node:{fl:0,y:0}};g.finishSpawn();
    ok(!g.visible&&!g.spawnPlan,"rejects a ground floor plan");
    g.summon();
    ok(g.visible&&[4,8].includes(model.root.position.y),"early bell starts upstairs");
    g.reset(true);
    // Render the same portion of the real chain in a closed room at three distances.
    // Use the actual panner, filter and limiter. Isolate the drag from random clanks.
    placePlayer(-10.5,1.7,-18,0);c.position.copy(p.pos);c.updateMatrixWorld(true);
    async function render(x,height){
        const ctx=new OfflineAudioContext(2,64000,32000);
        const layer=Object.assign(Object.create(a),{ctx,cs:null,cbus:null,chainP:null,
            cOut:ctx.destination,sfxBus:ctx.destination,revSend:null,pl:p,cam:c,chainClanks(){}});
        const random=Math.random;
        try{
            Math.random=()=>.16;
            layer.chainUpdate(x,height+.15,-7.87,{speed:1.5,occ:{walls:1,door:1,slabs:1}});
        }finally{Math.random=random}
        const buf=await ctx.startRendering();
        let total=0;
        for(let i=0;i<2;i++)for(const v of buf.getChannelData(i).subarray(9600))total+=v*v;
        return 10*Math.log10(total/108800+1e-12);
    }
    const far=await render(10.5,0),mid=await render(-3.5,0),near=await render(-10.5,0);
    console.log("room recording (dBFS)",far,mid,near);
    ok(near>mid&&mid>far&&near>far+8&&far>-65,"chain gets louder approaching the room");
    const events=[],play=a.play;
    a.play=function(key,opts){
        const clip=play.call(this,key,opts);
        if(clip)events.push({key,opts,clip,started:y.active,dead:g.dead});
        return clip;
    };
    const hits=k=>events.filter(e=>e.key===k);
    const lifts=[];
    for(const left of [2,1,0]){
        events.length=0;
        g.reset(true);bag.flags.add("main_unlocked");g.fl=g.gy=0;g.visible=true;model.setVisible(true);
        model.root.position.set(22,0,-1);model.root.rotation.y=g.yaw=0;model.floorY=0;
        model.chain.reset(model.handPos(g.hand));model.eyePos(g.eye);
        g.state="patrol";g.mercy=g.pause=g.speed=0;g.clock=10;
        placePlayer(22,1.7,0,0);c.position.copy(p.pos);scene.updateMatrixWorld(true);
        g.startChase();g.startKill(false);
        let black=0;
        for(let i=0;i<700&&!g.dead;i++){
            g.updateKill(1/30);
            if(g.kill?.phase===6)black++;
        }
        const kill=hits('ghostKill');
        ok(kill.length===1&&!kill[0].started&&!kill[0].dead&&black>=29&&
            kill[0].clip.src.buffer===a.sample('ghostKill'),"single recorded kill before graveyard");
        ok(y.active&&bag.lives===left&&hits('graveScore89').length===1&&
            hits('graveScore89')[0].opts.music,"graveyard score on music bus");
        const chain=model.chain;
        let peak=0,min=1,swung=false,confirmed=false;
        while(!y.ended){
            y.step(1/30);
            const tip=chain.p[chain.N-1];
            peak=Math.max(peak,chain.stretch);min=Math.min(min,chain.stretch);
            if(y.time>=2.5&&!swung){
                lifts.push(chain.p[0].clone().sub(model.root.position));swung=true;
            }
            if(y.hit&&!confirmed){
                confirmed=true;
                const crown=y.slots[left].slot.localToWorld(new T.Vector3(0,.495,0));
                ok(tip.distanceTo(crown)<.01&&y.slots.filter(o=>o.skull.visible).length===left,"link hits correct skull "+left);
            }
            if(!left&&y.time>=4.25&&y.time<4.29){
                const face=model.faceCenter(new T.Vector3()).project(c);
                ok(Math.abs(face.x)<.09&&Math.abs(face.y)<.2,"face aligned inside central shard");
            }
        }
        console.log("stretch",min,peak);
        ok(confirmed&&peak<1.07&&min>.94&&hits("chain").length>=3,"chain length and metallic cues");
        document.querySelector("#ghost-retry").click();
        ok(!y.active&&!g.dead,"clean retry");
    }
    ok(lifts[0].distanceTo(lifts[1])>.45&&lifts[1].distanceTo(lifts[2])>.45&&
       lifts[0].distanceTo(lifts[2])>.09,"separate swing paths");
    a.play=play;
    return "three kills and recorded audio passed";
}

async()=>{
    const {audio:a,player:p,camera:c,ghosts:g,placePlayer,inventory:bag,scene}=__game;
    const {RamuAudio,phoneTone}=await import("/js/ramuAudio.js");
    const {TUNNEL}=await import("/js/cellarlayout.js");
    const check=(ok,label)=>{if(!ok)throw Error(label);console.log("PASS",label)};
    const keys=["spotted75","grab75","drag75","impact75","ghostNear","chain","growl","ghostKill","thud","heartbeat"];
    const touch=document.body.classList.contains("touch");
    check(a.ready&&a.mode==="game"&&!a.paused&&!a.gameMuted,"first gesture keeps game audio enabled");
    for(let i=0;i<200&&(a.ctx.state!=="running"||keys.some(k=>!a.sample(k)));i++)
        await new Promise(ok=>setTimeout(ok,100));
    check(a.ctx.state==="running"&&keys.every(k=>a.sample(k)),"running context and decoded encounter effects");
    const r=a.ramu;
    a.cam=c;a.pl=p;
    // Render just the encounter layers, including the phone filter and compression.
    const ctx=new OfflineAudioContext(2,32000*12,32000);
    const mix=Object.create(a);
    Object.assign(mix,{ctx,cOut:ctx.createGain(),revSend:ctx.createGain(),inPursuit:false,
        stopMove(){},stopStairs(){},stopChain(){}});
    mix.sfxBus=mix.cOut;mix.ramu=new RamuAudio(mix,touch);
    const comp=ctx.createDynamicsCompressor(),master=ctx.createGain();
    for(const param of ["threshold","knee","ratio","attack","release"])comp[param].value=a.comp[param].value;
    if(touch)phoneTone(ctx,mix.cOut,comp);else mix.cOut.connect(comp);
    mix.cOut.gain.value=.9;master.gain.value=.85;comp.connect(master);master.connect(ctx.destination);
    const changes=[
        [2.2,()=>mix.pursuit(true,1)],
        [4.6,()=>mix.captureWindup(false)],
        [5.33,()=>mix.captureContact("lunge")],
        [6.85,()=>mix.captureDrag(true)],
        [9.36,()=>mix.captureDrag(false)],
        [9.70,()=>mix.captureStrike()],
        [9.78,()=>mix.captureImpact()]
    ];
    const events=changes.map(([t,fn])=>ctx.suspend(t).then(()=>{fn();mix.ramu.update();return ctx.resume()}));
    mix.pursuit(true,0);
    const pcm=await ctx.startRendering();
    await Promise.all(events);
    for(let channel=0;channel<2;channel++){
        const samples=pcm.getChannelData(channel);
        const power=(x,y)=>{
            const span=samples.subarray(Math.round(x*32000),Math.round(y*32000));
            return 10*Math.log10(1e-12+span.reduce((s,v)=>s+v*v,0)/span.length);
        };
        for(const [name,x,y] of [["spot",.01,.28],["far",1.3,2.1],["close",3.2,4.3],
            ["grab",5.34,5.9],["drag",7.55,9.3],["strike",9.79,10.45]]){
            const db=power(x,y);
            console.log("LEVEL",name,channel,db.toFixed(1));
            check(db> -36&&db< -6,name+" audible on channel "+channel);
        }
        check(power(4.91,5.26)<-70&&power(11.5,11.99)<-70,"pursuit stops and final blow decays");
        check(samples.every(v=>Math.abs(v)<1),"no clipped samples");
    }
    window.encounterPreview=pcm;
    // Live game actions and the cellar use the same audio engine.
    const model=g.model;
    const init=(x,y,z)=>{
        g.reset(true);g.fl=0;g.gy=y;g.visible=true;model.setVisible(true);
        model.root.position.set(x,y,z);model.root.rotation.y=g.yaw=0;model.floorY=y;
        model.chain.reset(model.handPos(g.hand));model.eyePos(g.eye);
        g.state="patrol";g.mercy=g.pause=g.speed=0;g.clock=10;
        placePlayer(22,y+1.7,0,0);c.position.copy(p.pos);scene.updateMatrixWorld(true);
    };
    bag.flags.add("main_unlocked");
    init(-8,0,0);
    g.startChase();
    const session=a.classic;
    check(session?.voices.size===3&&r.active("spotted"),"alert and continuous pursuit at 30 metres");
    for(let i=0;i<15;i++)g.effects(.033);
    check(a.classic===session,"one chase session");
    model.root.position.x=20;
    g.effects(.033);r.update();
    check(a.classic===session&&session.air?.src.loop&&session.air===a.classic.air,"continuous breathing loop");
    p.hidden=true;p.hideSpot={exit:p.pos.clone()};a.setHidden(true);
    g.effects(.033);
    check(!a.classic&&!!a.cs?.src,"hiding drops pulse but keeps chain");
    p.hidden=false;p.hideSpot=null;a.setHidden(false);
    g.effects(.033);a.setPaused(true);a.setGameMute(true);
    check(!a.classic&&!r.active("spotted"),"pause stops loop");
    a.setPaused(false);a.setGameMute(false);g.effects(.033);
    check(a.classic,"pursuit returns on resume");
    g.beginSearch(p.pos.clone(),0,true);check(!a.classic,"losing player ends loop");
    for(const type of ["lunge","hook","pull","cellar"]){
        if(type==="cellar"){
            init(9,-4,TUNNEL.z);placePlayer(12,-2.3,TUNNEL.z,0);c.position.copy(p.pos);
            g.cellarV={phase:"come",i:2,t:0};
            g.cellarVisit(.033);check(a.classic,"cellar chase");
            for(let i=0;i<60&&!g.kill;i++)g.cellarVisit(.033);
            check(g.kill?.cellar&&g.kill.stay&&!g.dead,"cellar contact preserves impact time");
        }else{
            init(22,0,-1);g.startChase();g.chaseT=type==="hook"?2:0;
            g.startKill(type==="pull");
        }
        check(!a.classic,type+" removes chase at grab");
        for(let i=0;i<32;i++)g.updateKill(1/30);
        check(r.cues.get("grab")?.key==="grab75",type+" grab");
        for(let i=0;i<51;i++)g.updateKill(1/30);
        check(r.active("drag"),type+" chain tightening");
        for(let i=0;i<130&&!g.kill.thud;i++)g.updateKill(1/30);
        check(!r.active("drag")&&r.cues.get("impact")?.key==="impact75"&&!g.dead,type+" impact before black");
    }
    for(let i=0;i<90&&!g.dead;i++)g.updateKill(1/30);
    check(g.dead&&a.mode==="off"&&!r.cues.size,"death screen clears effects");
    document.querySelector("#ghost-retry").click();
    check(!g.dead&&!r.cues.size&&a.mode==="game","clean retry");
    for(const k of keys.slice(0,4))delete a.samples[k];
    a.pursuit(true,1);
    check(a.classic?.voices.size===3&&r.cues.get("spotted")?.key==="growl","legacy chase fallback");
    a.captureWindup(false);a.captureContact("pull");a.captureImpact();
    check(r.cues.get("grab")?.key==="ghostKill"&&r.cues.get("impact")?.key==="thud","legacy capture fallback");
    a.setMode("menu");check(!r.cues.size,"menu cleanup");
    return "encounter audio passed";
}

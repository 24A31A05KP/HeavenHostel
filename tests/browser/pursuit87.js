async()=>{
    const {audio,ghosts:g,player:p,camera:c,inventory:a,scene,placePlayer,graves,interactionSystem:use,THREE:T}=__game;
    const ok=(v,l)=>{if(!v)throw Error(l);console.log("PASS",l)};
    const {ENTRANCE}=await import("/js/mystery.js");
    const {soundBank}=await import("/js/audio.js");
    await audio.samplesLoaded;
    ok(Object.keys(soundBank).every(k=>audio.sample(k)?.duration>0),"all registered sounds decode");
    const b=new T.Box3().setFromObject(graves.base);
    ok(b.min.x>ENTRANCE.x1+.45&&b.max.x< -19.45,"stand and shards clear of stair cover");
    const m=g.model,at=m.root.position;
    a.flags.add("main_unlocked");
    const place=(x,y,z)=>{placePlayer(x,y+1.7,z,0);c.position.copy(p.pos)};
    const init=(x,y,z)=>{
        g.reset(true);p.hidden=false;p.hideSpot=null;a.flags.add("main_unlocked");
        g.visible=true;m.setVisible(true);g.fl=0;g.gy=m.floorY=y;
        at.set(x,y,z);m.root.rotation.y=g.yaw=Math.PI/2;
        m.chain.reset(m.handPos(g.hand));m.eyePos(g.eye);
        g.mercy=g.losT=g.pause=g.speed=0;g.clock=10;g.curNode=null;
        scene.updateMatrixWorld(true);
    };
    for(const from of ["watch","stalk","statue","patrol"]){
        init(-2,0,-7.08);place(3,0,-7.08);g.state=from;
        if(from==="watch")g.watch={seenT:0,t:0,dur:10};
        if(from==="stalk")g.stalk={kind:"follow",t:0,dur:10};
        if(from==="patrol")g.recovery={x:-3.4,z:at.z,left:1.4};
        ok(g.canSee(15),"visible corridor from "+from);
        for(let i=0;i<24&&!g.kill;i++)g.update(1/30,g.clock);
        ok((g.state==="chase"||g.kill)&&at.x> -1.45,"advances on sight from "+from);
    }
    init(-2,0,-7.08);place(3,0,-7.08);g.state="patrol";g.update(.034,g.clock);
    g.progressProbe={x:at.x,z:at.z,t:g.clock-1,d:5,misses:1,tx:3,tz:-7.08};
    g.chaseRepath=5;g.dest={x:-3,z:at.z,fl:0};g.aggroDelay=0;g.update(.034,g.clock);
    ok(g.directUntil>g.clock&&g.dest?.x>0,"replans a stalled chase from current feet");
    init(9,-4,16);place(15,-4,16);g.state="patrol";g.cellarV={phase:"come"};
    g.cellarVisit(.033);
    const loop=audio.classic;
    ok(g.cellarV.visible&&audio.ramu.active("spotted")&&loop?.voices.size>=3,"cellar alert and pursuit");
    const sight=g.cellarSight;g.cellarSight=()=>false;
    for(let i=0;i<9;i++)g.cellarVisit(1/30);
    ok(!g.cellarV.visible&&g.cellarV.target.x===15&&loop===audio.classic,"brief occlusion keeps original chase source");
    p.hidden=true;p.hideSpot={exit:p.pos.clone()};g.cellarVisit(.033);
    ok(!audio.classic&&!g.kill,"cover ends the chase");
    g.cellarSight=sight;
    if(document.body.classList.contains("touch")){
        const act=document.querySelector("#hh-touch .act");
        p.hidden=false;p.hideSpot=null;
        await new Promise(done=>setTimeout(done,200));
        ok(act.getBoundingClientRect().width>=78,"larger ACT target");
        const drawer=use.interactableObjects.find(o=>o.userData.aimTarget?.userData.directAim).userData.aimTarget;
        c.position.copy(drawer.parent.localToWorld(new T.Vector3(0,1.24,-1.32)));
        c.lookAt(drawer.getWorldPosition(new T.Vector3()));c.updateMatrixWorld(true);
        use.hide();act.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerType:"touch",pointerId:3}));
        ok(/Close the drawer/i.test(drawer.userData.getPrompt()),"touch-down refreshes aim and opens the drawer");
    }
    return "v87 pursuit passed";
}

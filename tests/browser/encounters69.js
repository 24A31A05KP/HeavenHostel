async ()=>{
    const {scene,ghosts:g,player,camera,THREE:T,inventory,placePlayer,interactionSystem:use}=__game;
    const {resetWorld,updateHaunted,setMenuMode}=await import("/js/haunted.js");
    const {events}=await import("/js/events.js");
    const {attackPose,passBy}=await import("/js/encounters.js");
    const {FEEL}=await import("/js/player.js");
    const check=(v,label)=>{if(!v)throw Error(label);console.log("PASS",label)};
    for(let i=0;i<80&&!g.model.faceCenter;i++)await new Promise(ok=>setTimeout(ok,150));
    setMenuMode(false);
    inventory.flags.add("main_unlocked");
    const m=g.model;
    const pos=m.root.position;
    const steps=n=>{for(let i=0;i<n;i++)g.update(1/30,g.clock)};
    const init=(x,z,yaw=Math.PI/2,fl=1)=>{
        g.reset(true);
        placePlayer(38,1.7,0,0);
        g.fl=fl; g.gy=fl*4; g.visible=true;m.setVisible(true);
        pos.set(x,g.gy,z);m.root.rotation.y=g.yaw=yaw;m.floorY=g.gy;
        m.chain.reset(m.handPos(g.hand));m.eyePos(g.eye);
        g.state="patrol";g.mercy=0;g.pause=0;g.speed=0;g.clock=10;
        g.losT=g.loseT=g.blocked=0;g.curNode=null;
        scene.updateMatrixWorld(true);
    };
    const d=g.doors.find(q=>q.fl===1 && q.x>7 && q.z<0);
    init(d.x,-7.875);
    g.openDoor(d,true);
    check(g.state==="patrol","Ramu ignores his own door movement");
    d.d.pivot.rotation.y=d.d.open;
    scene.updateMatrixWorld(true);
    steps(4);
    check(g.glance?.kind==="door" && g.speed===0,"looks through a real open doorway");
    const before=g.yaw;
    steps(12);
    check(g.yaw!==before && Math.abs(m.motion.headYaw)>.1,"turns to the doorway");
    d.d.setOpen(false);
    check(g.state==="suspicious" && g.noiseKind==="door" && !g.glance,"player closing a door interrupts a glance");
    d.d.pivot.rotation.y=d.d.closed;
    scene.updateMatrixWorld(true);
    init(4,-7.875);
    steps(12);
    check(g.glance?.kind==="rail" && m.motion.headPitch>.1,"looks down from the upper walkway");
    const shadow=g.corridorShadow.mesh;
    check(shadow.visible && shadow.parent===m.root && shadow.scale.z>1,"shadow follows his feet");
    g.stairing={};g.corridorShadow.update(g);
    check(!shadow.visible,"shadow disabled on stairs");
    init(8,-7.875);
    d.mesh.userData.interact();
    check(g.noiseAt.distanceTo(new T.Vector3(d.x,5.7,d.z))<.02,"sound stays at door centre");
    const start=pos.clone();
    steps(8);
    check(g.state==="suspicious" && pos.equals(start) && g.speed===0,"stops to listen");
    const books=use.interactableObjects.filter(b=>b.name.startsWith("LooseBook_"));
    const book=books.find(b=>b.name==="LooseBook_f2r4");
    check(book,"Room 204 has a loose book");
    resetWorld();
    let count=0,impact=null;
    events.on("world-sound",e=>{if(e.kind==="book"){count++;impact=e.at.clone()}});
    for(const b of books){
        camera.position.copy(b.parent.localToWorld(b.position.clone().add(new T.Vector3(0,.87,-1.34))));
        camera.lookAt(b.getWorldPosition(new T.Vector3()));camera.updateMatrixWorld(true);
        use.update();
        check(use.currentObject===b,"aim "+b.name);
    }
    init(10.5,-12,0);
    const {menu}=await import("/js/menu.js");
    __game.state.mode="playing";__game.state.session=true;
    menu.sessionActive=true;menu.hideAll();
    camera.position.copy(book.parent.localToWorld(book.position.clone().add(new T.Vector3(0,.87,-1.34))));
    camera.lookAt(book.getWorldPosition(new T.Vector3()));camera.updateMatrixWorld(true);
    use.update();
    await new Promise(ok=>setTimeout(ok,240));
    const action=document.querySelector("#hh-touch .act");
    check(use.currentObject===book && action.offsetHeight>0 && action.querySelector(".lbl").textContent==="KNOCK","touch action identifies book");
    action.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));
    const tick=(dt,playing=true)=>updateHaunted(10,dt,camera,playing);
    tick(.08);
    const paused=book.position.clone();
    tick(.2,false);
    check(paused.equals(book.position) && count===0 && g.state==="patrol","no noise before impact or while paused");
    for(let i=0;i<32;i++)tick(1/30);
    check(count===1 && Math.abs(impact.y-4.032)<.002 && !book.userData.enabled(),"one floor impact");
    check(g.noiseKind==="book" && g.state==="suspicious" && g.dest &&
        Math.hypot(g.dest.x-impact.x,g.dest.z-impact.z)<.001,"investigates impact instead of camera position");
    resetWorld();
    check(book.userData.enabled() && book.position.y>.8,"book returns on reset");
    init(-11,-7.875);
    g.hearObject({kind:"book",at:impact,radius:8});
    check(g.state==="patrol","distant book is inaudible");
    init(10.5,-12);
    g.state="chase";g.lastKnown.set(10,5.7,-12);
    g.hearObject({kind:"book",at:impact,radius:14});
    check(g.lastKnown.x===10 && g.state==="chase","a distraction cannot erase a sighting");
    g.trail.observe(new T.Vector3(9.5,5.7,-12),9.88);
    g.trail.observe(g.lastKnown,10);
    g.beginSearch(g.lastKnown,1,true);
    check(g.trailFocus?.x>10 && g.trailFocus.z===-12,"looks along the last observed direction");
    check(!g.targets.some(t=>t.spot?.leaf),"no cupboard inspections on a lost trail");
    const cupboard=g.getSpots().find(s=>s.leaf&&s.fl===1&&s.pos.x>12&&s.pos.z< -9);
    const near=cupboard.exit.clone();near.x-=1.1;
    const point=passBy(g,near,1,[cupboard]);
    check(point?.pass && !point.spot && point.kind==="point","cupboard pass has no inspection permission");
    const bed=g.getSpots().find(s=>!s.leaf && s.fl===1 && s.pos.y<4.5);
    init(bed.exit.x,bed.exit.z);
    g.state="search";g.checking={kind:"spot",spot:bed};g.searchT=10;g.startCheckStyle(bed);
    steps(29);
    check(m.motion.low>.9 && g.leftTarget.y<4.26 && g.lookTarget.y<4.3,"checks at floor level");
    const previous=g.diffName;
    for(const mode of ["easy","normal","nightmare"]){
        g.setDifficulty(mode);
        init(4,-7.875);
        placePlayer(5,5.7,-7.875,0);
        g.state="chase";g.chaseT=0;g.seen=true;g.aggroDelay=0;
        g.lastKnown.copy(camera.position);
        steps(1);
        if(mode==="easy"){
            check(!g.kill,"Easy allows a reaction before a grab");
            for(let i=0;i<18&&!g.kill;i++)steps(1);
        }
        check(!!g.kill,mode+" can catch a stationary player in reach");
    }
    g.setDifficulty(previous);
    const heights=new Set();
    for(const kind of ["lunge","hook","pull"]){
        init(22,-1,0,0);
        placePlayer(22,1.7,0,0);
        g.chaseT=kind==="hook"?2:0;
        g.startKill(kind==="pull");
        check(g.kill.attack===kind,"attack "+kind);
        FEEL.roughness=0;
        for(let i=0;i<14;i++)g.updateKill(1/30);
        heights.add(camera.position.y.toFixed(3));
        check(Math.abs(attackPose(kind,1.3).distance-.6)<.001,"continuous grab transition");
        check(camera.position.x===22 && Number.isFinite(camera.fov),"camera shake disabled");
    }
    check(heights.size===2,"pull has a lower camera");
    for(let i=0;i<100 && g.kill.phase!==5;i++)g.updateKill(1/30);
    const eye=new T.Vector3();
    for(let i=0;i<65;i++){
        g.updateKill(1/30);
        camera.updateMatrixWorld(true);
        m.faceCenter(eye).project(camera);
        if(i>26 && (Math.abs(eye.x)>.05||Math.abs(eye.y)>.3 || !m.root.getObjectByName("EyeL").visible))
            throw Error("final gaze missed at frame "+i);
    }
    check(g.kill.finalSound && g.kill.thud && g.kill.phase===5,"eye contact and timed sound cues");
    FEEL.roughness=1;
    g.reset(true);
    check(!shadow.visible && !g.trailFocus && !g.kill && !g.glance,"retry clears encounter");
    return "encounters passed";
}

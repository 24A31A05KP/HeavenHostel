async ()=>{
    const {scene,ghosts:g,player,camera,THREE:T,inventory,placePlayer,interactionSystem:use}=__game;
    const {setMenuMode}=await import("/js/haunted.js");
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
    const {NAV}= (await import("/js/ghosts.js"))._nav;
    const put=(x,y,z)=>{placePlayer(x,y,z,0);camera.position.copy(player.pos)};
    const {slabCount,soundReach,escapePoint}=await import("/js/awareness.js");
    const {events}=await import("/js/events.js");
    const {attackPose}=await import("/js/encounters.js");
    for(const fl of [0,1]) {
        const sign=fl===0?1:-1;
        init(2.2,-sign*6.92,fl===0?0:Math.PI,fl);
        put(2.2,(1-fl)*4+1.7,sign*6.92);
        g.mercy=12;
        console.log("ATRIUM",fl,g.eye.toArray().join(","),g.canSee(33),g.los(g.eye,camera.position,fl));
        steps(2);
        check(!g.seen&&!g.kill,"a brief glimpse does not trigger pursuit");
        let confirmed=false;for(let i=0;i<18;i++){steps(1);if(g.seen&&g.state==="chase")confirmed=true}
        console.log("after",fl,g.state,g.seen,g.eye.toArray().join(","),g.path.length);
        check(confirmed&&g.state==="chase"&&!g.kill,"atrium detection "+(fl?"down":"up"));
        steps(20);
        check(g.path.some(i=>NAV.nodes[i].type==="stair")&&!g.kill,"routes via the staircase");
    }
    for(const floor of [0,1,2]){
        const sx=floor===1?13:-13;
        for(const up of [false,true]){
            init(sx,up?2.9:-2.9,up?Math.PI:0,up?floor:floor+1);
            put(sx,(up?floor+1:floor)*4+1.7,up?-2.9:2.9);
            check(g.canSee(22),"open stairwell "+floor+(up?" ascending":" descending"));
        }
    }
    init(-3.5,11,0,0);put(-3.5,5.7,14);
    check(!g.canSee(34)&&slabCount(g.eye,camera.position)===1,"a bedroom ceiling blocks sight");
    init(4,-7.875,Math.PI/2,1);put(-3,5.7,-7.875);g.state="chase";
    check(!g.canSee(25),"no rear vision in chase");
    put(3,5.7,-7.875);
    check(g.canSee(25),"close awareness");
    init(1,-7.875,Math.PI/2,1);put(5,5.7,-7.875);
    g.mercy=30;g.yaw=-Math.PI/2;
    player.keys.forward=true;g.senses(.15);player.keys.forward=false;
    check(g.state==="patrol","input alone makes no noise");
    player.stride=1;player.onStep(true);
    check(g.state==="suspicious","grounded footfall attracts attention");
    const before=pos.clone();
    g.unstick("test");
    check(pos.equals(before)&&g.recovery,"recovery leaves the starting transform intact");
    steps(1);check(pos.distanceTo(before)<.08,"retreat is a walking step");
    init(12,16,Math.PI/2,0);pos.y=g.gy=-4; m.eyePos(g.eye);
    g.cellarV={phase:"come",visible:false};
    put(14,-2.3,16);
    events.emit("world-sound",{kind:"door",at:new T.Vector3(15,-2.5,16),radius:10});
    check(g.cellarV.clue?.x===15,"underground impact keeps its source position");
    init(-19.3,-5,0,0);g.beginSearch(new T.Vector3(-19,1.7,-5),0,true);
    check(g.outdoorCover.length>=14&&g.targets.some(t=>t.cover),"search checks a grave marker from the side");
    check(g.targets.some(t=>t.x< -15&&t.kind==="point"&&t.z!==-5),"outdoor search stays beyond the hostel");
    const c=new T.Vector3(-10.5,1.7,3.05);
    const exit=escapePoint(NAV.nodes,c,0,{vx:-4,vz:0,time:g.clock},g.memory,g.clock);
    check(exit?.type==="stair","visible runner predicts the left stair landing");
    check(!escapePoint(NAV.nodes,c,0,{vx:-4,vz:0,time:g.clock-2},g.memory,g.clock),"stale motion expires");
    for(const zone of ["cellar","roof","graveyard","room","corridor"]) {
        const a=attackPose("hook",.43,zone);
        check(a.contact<1.3&&Number.isFinite(a.lift)&&a.arc>0,"chain wind-up "+zone);
    }
    check(soundReach(16,1,0,1,1)<soundReach(16,1,0,1,0),"floor and door reduce hearing");
    check(soundReach(16,1,1,0,0)<16,"wall reduces hearing");
    init(2.2,-6.92,0,0);
    put(2.2,5.7,6.92);g.mercy=20;
    let climb=false;
    for(let i=0;i<840 && !g.kill && g.fl===0;i++){
        steps(1);if(g.stairing)climb=true;
        if(i%100===0)console.log("approach",i,g.state,pos.x,pos.y,pos.z,g.fl,g.stuckCount);
    }
    check(climb&&g.fl===1&&!g.kill,"continues to the upper landing after losing the balcony sightline");
    return "hunter checks passed";
}

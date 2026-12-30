async ()=>{
    const {scene,ghosts:g,player,camera,THREE:T,inventory,placePlayer,interactionSystem:use}=__game;
    const {setMenuMode}=await import("/js/haunted.js");
    const check=(v,label)=>{if(!v)throw Error(label);console.log("PASS",label)};
    for(let i=0;i<80&&!g.model.faceCenter;i++)await new Promise(ok=>setTimeout(ok,150));
    setMenuMode(false);
    inventory.flags.delete("main_unlocked");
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
    const {NAV,findPath}= (await import("/js/ghosts.js"))._nav;
    const {roofTreadY,inVoid}=await import("/js/layout.js");
    const {mouth,east,south}=await import("/js/cellarHunt.js");
    const {treadY}=await import("/js/cellarlayout.js");
    const put=(x,y,z)=>{placePlayer(x,y,z,0);camera.position.copy(player.pos)};
    g.reset(true);
    inventory.add("main_key");
    const main=use.interactableObjects.find(o=>/Unlock the main door/.test(o.userData.getPrompt?.()||""));
    main.userData.interact();
    check(g.waitingForVoice&&inventory.flag("main_unlocked"),"key arms the entrance before the door swings");
    steps(55);
    check(g.state==="unplaced"&&!g.visible,"no early appearance during unlock");
    for(let j=0;j<480&&g.waitingForVoice;j++){
        await new Promise(resolve=>setTimeout(resolve,100));
        if(g.waitingForVoice)steps(3);
    }
    check(!g.waitingForVoice&&inventory.flag("door_voiced")&&!g.visible,"main door plays the full warning");
    check(g.cool>=2&&g.cool<=4,"warning finishes before the appearance delay");
    put(13.9,1.7,0);
    g.beginSpawn();
    const spawn=m.root.position;
    check(g.visible && [4,8].includes(spawn.y) && Math.hypot(spawn.x-13.9,spawn.z,spawn.y)>2.49,"no spawn on player");
    init(-3.5,8.8,Math.PI/2,0);
    const dorm=g.doors.find(d=>d.fl===0&&Math.abs(d.x+3.5)<.12&&Math.abs(d.z-9.5)<.12);
    g.doorsAhead(3.5,8.8,true,1/30);
    check(dorm&&!dorm.d.isOpen,"passing a side door leaves it closed");
    inventory.flags.add("cellar_unlocked");
    init(-3.5,7.875,0,0);
    put(12,-2.3,16);g.mercy=30;
    for(let j=0;j<520&&pos.y> -3.9;j++){
        if(dorm.d.isOpen) {
            dorm.d.pivot.rotation.y=dorm.d.open;
            dorm.d.pivot.updateMatrixWorld(true);
        }
        steps(1);
    }
    check(dorm.d.isOpen&&g.cellarV&&pos.y===-4&&!g.stuckCount,"corridor through Room 106 to the cellar");
    const resetCell=(x,z)=>{
        player.hidden=false;player.hideSpot=null;init(x,z,Math.PI/2,0); pos.y=g.gy=m.floorY=-4;
        g.cellarV={phase:"come"}; player.hidden=false;player.hideSpot=null;
    };
    const dt=1/30;
    const tick=()=>g.cellarVisit(dt);
    const doors=g.doors.filter(d=>d.y<0);

    resetCell(30.45,16);put(31.24,-2.3,16);
    tick();
    check(!g.kill&&!g.cellarV.target,"no contact or sight through a closed cellar door");
    resetCell(9,16);put(12,-2.3,16);tick();
    check(g.cellarV.target?.x===12,"sees player in open tunnel");
    put(9.5,-2.3,16);player.hidden=true;player.hideSpot={exit:player.pos.clone()};
    tick();
    check(!g.kill&&!g.cellarV.visible&&g.cellarV.target.x===12,"last visible location stays fixed while hidden");
    resetCell(9,16);put(9.3,1.7,16);tick();
    check(!g.kill&&g.cellarV.phase==="return","same X/Z on another floor is safe");
    init(mouth.x-.28,mouth.z,Math.PI/2,0);put(27.4,-2.3,18);
    player.hidden=true;player.hideSpot={exit:player.pos.clone()};inventory.flags.add("cellar_unlocked");
    const visited=new Set();
    const moveDoors=()=>{
        for(const d of doors) {
            const o=d.d;
            if(o.isOpen&&o.pivot.rotation.y!==o.open){
                const a=o.open-o.pivot.rotation.y;
                o.pivot.rotation.y+=Math.sign(a)*Math.min(.09,Math.abs(a));
                o.pivot.updateMatrixWorld(true);
            }
        }
    };
    const prev=pos.clone();
    let maxJump=0,maxHeight=0;
    for(let i=0;i<1900;i++){
        prev.copy(pos);tick();moveDoors();
        maxJump=Math.max(maxJump,Math.hypot(pos.x-prev.x,pos.z-prev.z));
        maxHeight=Math.max(maxHeight,Math.abs(pos.y-treadY(pos.x)));
        if(pos.x>east.x-.26)visited.add("A");
        if(pos.z>south.z-.26)visited.add("B");
        if(visited.size===2)break;
    }
    console.log("cellar",Array.from(visited).join(","),pos.x,pos.y,pos.z);
    check(!g.kill&&visited.size===2,"patrol reaches both rooms without finding a hidden player");
    check(maxJump<.19&&maxHeight<.001,"continuous movement down the real treads");
    player.hidden=false;player.hideSpot=null;put(-7,1.7,16);
    for(let i=0;i<1150&&g.cellarV;i++){
        prev.copy(pos);tick();moveDoors();
        maxJump=Math.max(maxJump,Math.hypot(pos.x-prev.x,pos.z-prev.z));
    }
    check(!g.cellarV&&pos.y===0&&maxJump<.19,"returns to Room 106 on foot");
    const [bottom,top]=NAV.nodes.filter(n=>n.roof&&n.type==="stair").sort((a,b)=>a.y-b.y);
    for(const [a,b] of [[bottom,top],[top,bottom]]) {
        init(a.x,a.z,a===top?Math.PI/2:-Math.PI/2,3);
        pos.y=m.floorY=g.gy=a.y;
        g.path=findPath(a.i,b.i);g.pathI=1;
        const levels=new Set();
        for(let j=0;j<220&&g.pathI<g.path.length;j++) {
            g.advance(dt,2,4);
            levels.add(pos.y.toFixed(2));
            if(Math.abs(pos.y-roofTreadY(pos.x))>.01)throw Error("roof height mismatch");
        }
        check(levels.size===18&&Math.abs(pos.y-b.y)<.01,"all 17 roof treads "+(a===top?"down":"up"));
    }
    const at=(x,z)=>NAV.nodes.find(n=>n.yard&&n.x===x&&n.z===z);
    const sample=new T.Vector3();
    for(const [x,z] of [[-21,-18.8],[-21,8.2],[-16.35,-5],[-23.45,-8]]){
        const path=findPath(at(x,z).i,at(-19.3,-5).i);
        for(let i=1;i<path.length;i++){
            const a=NAV.nodes[path[i-1]],b=NAV.nodes[path[i]];
            for(let k=0;k<=100;k++) {
                sample.lerpVectors(a,b,k/100);sample.y=1.7;
                if(g.cs.check(sample,.3,1.7))throw Error("blocked graveyard edge "+sample.toArray());
            }
        }
        check(true,"clear graveyard route from "+x+","+z);
    }
    for(const a of NAV.nodes)if(a.fl>0&&!a.spiral&&a.type==="hall"){
        for(const e of NAV.adj[a.i]){
            const b=NAV.nodes[e.to];
            if(b.type!=="hall"||b.fl!==a.fl)continue;
            for(let i=0;i<=20;i++){
                sample.lerpVectors(a,b,i/20);
                if(inVoid(sample.x,sample.z,.15))throw Error("unsupported path "+sample.toArray());
            }
        }
    }
    init(-19.3,-5,0,0);
    check(!g.free(-21.8,-6.3),"crypt stair opening excluded");
    return "coordinates passed";
}

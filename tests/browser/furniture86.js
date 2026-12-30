async()=>{
    const {audio:a,ghosts:g,inventory:bag,camera,player,scene,placePlayer,interactionSystem:use}=__game;
    const {events}=await import("/js/events.js");
    const {RamuAudio}=await import("/js/ramuAudio.js");
    const check=(v,what)=>{if(!v)throw Error(what);console.log("PASS",what)};
    const keys=["drawer","spotted75","ghostNear","trunkOpen","trunkClose"];
    for(let n=0;n<240&&keys.some(k=>!a.sample(k));n++)await new Promise(r=>setTimeout(r,100));
    check(keys.every(k=>a.sample(k))&&a.sample("spotted75").duration>6.8&&
        a.sample("ghostNear").duration>5,"decoded alert, v59 warning and furniture");

    // Observe the normal sight ray separately from the change to chase.
    a.stopHunter();a.cam=camera;a.pl=player;
    bag.flags.add("main_unlocked");
    g.reset(true);g.visible=true;g.model.setVisible(true);g.fl=1;g.gy=4;
    g.model.root.position.set(2.2,4,6.92);g.model.root.rotation.y=g.yaw=Math.PI;
    g.model.floorY=4;g.model.eyePos(g.eye);g.clock=10;g.losT=0;g.state="patrol";
    placePlayer(2.2,1.7,-6.92,0);camera.position.copy(player.pos);scene.updateMatrixWorld(true);
    g.senses(.02);
    check(!a.ramu.active("spotted")&&!g.seen,"unconfirmed glimpse stays silent");
    g.clock+=.32;g.senses(.32);
    const alert=a.ramu.cues.get("spotted");
    check(g.seen&&alert?.src.buffer===a.sample("spotted75")&&!alert.src.loop&&!a.classic,"immediate sight sound before pursuit");
    g.startChase();
    const chase=a.classic;
    for(let i=0;i<30;i++)g.effects(.033);
    check(chase===a.classic&&a.ramu.cues.get("spotted")===alert&&
        [...chase.voices].some(v=>v.src.buffer===a.sample("ghostNear")&&!v.src.loop&&Math.abs(v.src.playbackRate.value-1.06)<.001),"one alert and original chase warning");
    a.setPaused(true);a.setPaused(false);g.effects(.033);
    check(!a.ramu.active("spotted")&&a.classic?.voices.size===1,"resume with breath and no second alert");
    g.beginSearch(player.pos.clone(),1,true);
    check(!a.classic,"search stops chase");
    const ctx=new OfflineAudioContext(2,16000*18,16000);
    const host=Object.assign(Object.create(a),{ctx,revSend:ctx.createGain(),cOut:ctx.createGain(),inPursuit:false});
    host.sfxBus=host.cOut;host.ramu=new RamuAudio(host,false);host.cOut.connect(ctx.destination);host.pursuit(true);
    const breaths=Array.from({length:33},(_,i)=>ctx.suspend(.5*(i+1)).then(()=>{host.pursuit(true,.65);return ctx.resume()}));
    const stopped=ctx.suspend(17).then(()=>{host.pursuit(false);return ctx.resume()});
    const pcm=await ctx.startRendering();await Promise.all([...breaths,stopped]);
    for(let i=0;i<2;i++){
        const samples=pcm.getChannelData(i);
        const power=t=>samples.subarray(Math.round(t*16000),Math.round((t+.12)*16000)).reduce((v,x)=>v+x*x,0)/1920;
        check([6.55,11.35,16.15].every(t=>power(t)>.000001)&&power(17.2)<1e-9,"sustained chase breathing and silence at stop "+i);
    }

    const list=use.interactableObjects;
    const drawers=list.filter(o=>o.userData.aimTarget?.userData.directAim).map(o=>o.userData.aimTarget);
    const boxes=list.filter(o=>o.userData.containerId?.endsWith("_trunk"));
    check(new Set(drawers).size===24&&boxes.length===24,"24 desks and 24 trunks");
    let queue=[],now=performance.now();
    const frame=window.requestAnimationFrame;
    window.requestAnimationFrame=cb=>queue.push(cb);
    Object.defineProperty(performance,"now",{configurable:true,value:()=>now});
    const advance=()=>{now+=720;const q=queue;queue=[];q.forEach(f=>f(now))};
    for(const d of drawers){
        for(const rate of [1,1.09]){
            d.userData.interact();advance();
            const src=a.lastFurniture.drawer.src;
            if(src.buffer!==a.sample("drawer")||Math.abs(src.playbackRate.value-rate)>.001)throw Error("wrong drawer sound");
        }
    }
    check(true,"48 drawer actions use drawer.mp3");
    const special=boxes.find(o=>o.userData.puzzleId==="cipher");
    bag.keySpot="f2r4_trunk";
    special.userData.openLid();advance();
    check(/locked trunk/i.test(special.userData.getPrompt())&&scene.getObjectByName("Lid_204").rotation.z===0,"cipher lock respected");
    bag.flags.add("pz_cipher");events.emit("puzzle-solved","cipher");advance();
    check(/take the cellar key/i.test(special.userData.getPrompt()),"key is reachable after cipher");
    bag.keySpot="stairs";special.userData.interact();advance();
    const directions=new Set();
    const play=a.play;
    let requested;
    a.play=function(key,options){
        if(key==="trunkOpen"||key==="trunkClose")requested={key,vol:options.vol};
        return play.call(this,key,options);
    };
    for(const b of boxes){
        const id=b.userData.containerId,number=id[1]*100+Number(id[3]);
        const pivot=scene.getObjectByName("Lid_"+number);
        for(const key of ["trunkOpen","trunkClose"]){
            b.userData.interact();advance();
            const sound=a.lastFurniture.trunk;
            if(sound.src.buffer!==a.sample(key)||requested?.key!==key||!(requested.vol>0&&requested.vol<.4))
                throw Error("wrong trunk sound "+id+" "+key+" "+JSON.stringify(requested));
            requested=null;
            if(key==="trunkOpen"){
                directions.add(Math.sign(pivot.rotation.z));
                if(Math.abs(pivot.rotation.z)<1.5)throw Error("stuck lid "+id);
            }else if(Math.abs(pivot.rotation.z)>1e-6)throw Error("stuck lid "+id);
        }
    }
    a.play=play;
    check(directions.size===2,"48 quiet trunk actions and both hinge directions");
    special.userData.interact();bag.reset();advance();
    check(scene.getObjectByName("Lid_204").rotation.z===0&&!bag.flag("pz_cipher"),"reset cancels unfinished animation and restores lock");
    delete performance.now;window.requestAnimationFrame=frame;
    return "furniture and encounter cues passed";
}

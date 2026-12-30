async()=>{
    const {interactionSystem:use,inventory:a}=__game;
    const {ALL,story}=await import("/js/story.js");
    const {theCase}=await import("/js/gen.js");
    const {menu}=await import("/js/menu.js");
    const check=(v,name)=>{if(!v)throw Error(name);console.log("PASS",name)};
    const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
    const touch=document.body.classList.contains("touch");
    document.body.requestPointerLock=()=>{};
    const resume=a.flag("letter_found");
    if(resume)menu.hooks.onContinue(menu.loadSave());
    else menu.hooks.onNew();
    const {scene,camera,collisionSystem:cs,placePlayer,player,THREE:T,state}=__game;
    const {frameHooks,updateHaunted}=await import("/js/haunted.js");
    const {events}=await import("/js/events.js");
    let elapsed=0;
    function step(n,walk=false){
        for(let i=0;i<n;i++){
            const dt=1/30; elapsed+=dt;
            if(walk){
                player.update(dt);
                updateHaunted(elapsed,dt,camera,true);
            }else for(const f of frameHooks)f(elapsed,dt);
        }
    }
    // Travel between locations is scripted. Use the real crosshair from
    // unblocked standing positions, never add items or set puzzle flags.
    const act=(obj,floor)=>{
        if(!obj)throw Error("no interactive object");
        scene.updateMatrixWorld(true);
        const at=obj.getWorldPosition(new T.Vector3());
        const y=(floor??(at.y< -2?-4:Math.max(0,4*Math.floor((at.y+.08)/4))))+1.7;
        const title=obj.userData.getPrompt?.()||obj.userData.puzzleId;
        for(const r of [1.5,1,2,2.45,.68])for(let i=0;i<24;i++){
            const t=i*Math.PI/12,x=at.x+r*Math.cos(t),z=at.z+r*Math.sin(t);
            if(cs.check(new T.Vector3(x,y,z),player.playerRadius))continue;
            placePlayer(x,y,z,0);camera.position.copy(player.pos);
            camera.lookAt(at);use.update();
            if(use.currentObject!==obj)continue;
            console.log("USE",title);use.interact("E");return;
        }
        throw Error("cannot aim at "+title+" "+at.toArray());
    };
    const by=(name,id)=>use.interactableObjects.find(o=>o.userData[name]===id);
    const until=async(test,label,ms=2500)=>{
        for(let i=0;i<ms&&!test();i+=50)await wait(50);
        check(test(),label);
    };
    const take=async(id,floor)=>{
        act(by("pickupId",id),floor);
        await until(()=>a.has(id),"collected "+id);
    };
    const c=theCase();
    const station=id=>use.interactableObjects.find(o=>o.userData.puzzleId===id);
    const press=code=>{
        const key=code.replace(/^(Digit|Key)/,"").toLowerCase();
        for(const type of ["keydown","keyup"])document.body.dispatchEvent(new KeyboardEvent(type,{key,code,bubbles:true,cancelable:true}));
    };
    const enter=code=>{
        if(!touch)return press(code);
        const text={Enter:"OK",ArrowLeft:"◀",ArrowRight:"▶",Backspace:"DEL"}[code]||code.replace(/^(Key|Digit)/,"");
        const btn=[...document.querySelectorAll("#hh-pad button")].find(b=>b.offsetHeight>0&&b.textContent===text);
        if(!btn)throw Error("missing touch key "+text);
        btn.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));
    };
    const open=async id=>{
        const o=station(id);check(!!o,id+" station present");
        act(o);if(touch)await wait(145);
        check(a.mode==="puzzle"&&!story.busy,id+" accepting input");
    };
    const close=id=>{
        check(a.mode==="view"&&story.solved(id)&&a.has("clue_"+id),id+" reward");
        press("KeyQ");check(!a.reading,id+" reader closes");
    };
    const advance=flag=>{
        story.tick();
        for(let k=0;k<60&&story.busy;k++)press("Enter");
        check(a.flag(flag)&&!story.busy&&!a.reading,"transition "+flag);
    };
    const find=re=>use.interactableObjects.find(o=>re.test(o.userData.getPrompt?.()||""));
    const world=async(id,re,ms)=>{
        const o=find(re);check(o,id+" object present");
        act(o);
        for(let t=0;t<ms+1000&&!story.solved(id);t+=100)await wait(100);
        close(id);
    };
    const locked=id=>{station(id).userData.interact();check(!a.reading&&!story.solved(id),id+" locked early")};
    if(!resume){
    await take("gate_stone");
    for(let i=0;i<3;i++)act(find(/Smash the lock/));
    check(a.flag("gate_broken")&&!a.has("gate_stone"),"three blows break the lock");
    act(find(/Open the gate$/));placePlayer(21,1.7,0,0);
    step(420);
    check(a.flag("gate_locked_in"),"gate shuts behind player");
    const spot=[...a.flags].find(id=>id.startsWith("mk_")).slice(3);
    act(by("searchSpot",spot));press("KeyE");
    check(a.has("main_key"),"main door key kept");
    act(find(/Unlock the main door/));
    check(a.flag("main_unlocked"),"hostel unlocked");
    for(const n of [104,101]){
        await take("key"+n,n===104?12:15.5);
        act(find(new RegExp("Unlock .*"+n)));
        check(a.flag("unlocked_"+n),"room unlocked "+n);
    }
    locked("fuse");locked("cellar");locked("candles");
    await open("drawer");enter("Digit9");enter("Enter");
    check(a.mode==="puzzle"&&!story.solved("drawer"),"wrong answer gives another try");
    enter("Digit"+c.code.at(-1));enter("Enter");close("drawer");
    await open("cipher");for(const ch of c.word)enter("Key"+ch);enter("Enter");close("cipher");
    await world("book",new RegExp("Pull out the "+c.book.color+" book","i"),1800);
    advance("story_shown");
    await open("fuse");c.fuse.sol.forEach((v,i)=>{if(v)enter("Key"+"ABCDEF"[i])});enter("Enter");close("fuse");
    await open("radio");const n=Math.round((c.radio.answer-91)*10);
    for(let i=0;i<Math.abs(n);i++)enter(n<0?"ArrowLeft":"ArrowRight");
    enter("Enter");close("radio");
    await open("keys");for(const n of c.keys.room)enter("Digit"+n);enter("Enter");close("keys");
    advance("story3_shown");
    await take("cheese");await world("rat",/Put the cheese down/i,3700);
    await take("handle");act(find(/Fit the handle on/i));
    check(a.flag("lever_fitted")&&!a.has("handle"),"lever fitted once");
    await world("lever",/Pull the lever$/i,1900);
    const trunk=by("containerId",a.keySpot);
    if(trunk){
        // The cipher can leave Room 204 already open before the key pickup.
        if(/Open the trunk/i.test(trunk.userData.getPrompt()))act(trunk);
        if(/Take the cellar key/i.test(trunk.userData.getPrompt()))act(trunk);
        await until(()=>a.reading,"read cellar key tag");press("KeyE");
    }else await take("cellar_key",a.keySpot==="roof"?15.5:undefined);
    check(a.has("cellar_key"),"cellar key kept");
    act(find(/Unlock the cellar hatch/),0);
    check(a.flag("cellar_unlocked"),"cellar unlocked");
    locked("candles");await open("cellar");
    for(const n of c.cellar.code)enter("Digit"+n);enter("Enter");close("cellar");
    advance("story4_shown");await open("candles");
    for(const nm of c.candles.order)enter("Digit"+(1+c.candles.shown.indexOf(nm)));
    enter("Enter");close("candles");advance("wish_known");
    check(ALL.every(id=>story.solved(id))&&a.has("blade")&&!story.next(),"ten puzzles unlock blade");
    act(find(/Cut open the swing/));check(a.has("ramu_letter"),"found letter");press("KeyQ");
    menu.save(player);
    return "reload after swing";
    }
    check(ALL.every(id=>story.solved(id))&&a.has("ramu_letter"),"ten puzzles and letter survived browser reload");
    check(!["gate_stone","key101","key104","handle","cheese","cellar_key"].some(id=>by("pickupId",id)),"spent items stay gone");
    let dawnFrames=0;
    const lights=()=>scene.children.filter(o=>o.isDirectionalLight).length;
    const count=lights();
    check(a.readable("ramu_letter"),"letter restored");
    step(140);
    act(find(/Open the old cellar door/),0);
    check(a.flag("grave_gate_open"),"graveyard tomb opened");
    await wait(1200);
    let complete=0,started=0;
    events.on("gameover-story",()=>complete++);
    events.on("outro-start",()=>started++);
    act(find(/Lay VIKRAAL/),-6);
    check(a.flag("game_finished"),"letter laid on bed");
    step(460);
    for(let i=0;i<600&&!story.busy;i++){
        await wait(100);step(4,true);
        if(scene.userData.hhDawn){
            if(scene.background.getHex()!==0xc89a72||scene.fog.color.getHex()!==0xb88f6e)
                throw Error("night update overwrote dawn");
            dawnFrames++;
        }
    }
    check(dawnFrames>10&&player.pos.x>30,"sunrise lasts through the gate walk");
    console.log("EXIT",player.pos.x,player.pos.z);
    check(started===1&&story.busy,"outro reached");
    for(let i=0;i<12&&story.busy;i++)press("Enter");
    check(complete===1&&!story.busy&&state.mode==="menu","one ending and return to menu");
    check(!scene.userData.hhDawn&&scene.background.r<.1&&scene.fog.color.r<.1&&scene.fog.density>0&&lights()===count,"night restored after dawn");
    menu.updateContinue();
    check(document.querySelector("#btn-continue").textContent==="Replay ending","completed checkpoint label");
    menu.hooks.onContinue(menu.loadSave());
    const before=__game.renderer.info.render.frame;
    for(let i=0;i<20;i++)window.runFrame();
    check(story.busy&&before===__game.renderer.info.render.frame,"20 covered frames without WebGL redraw");
    for(let i=0;i<12&&story.busy;i++)press("Enter");
    check(complete===1&&state.mode==="menu","replay does not duplicate completion");
    menu.hooks.onNew();
    check(!a.has("ramu_letter")&&!a.flag("game_finished")&&menu.loadSave().x===38,"new case has fresh checkpoint");
    act(by("pickupId","gate_stone"));
    menu.hooks.onNew();
    await wait(1450);
    check(!a.has("gate_stone")&&by("pickupId","gate_stone"),"old pickup cannot carry over");
    return "escape passed";
}

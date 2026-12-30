async()=>{
    const {inventory:a,ghosts:g,state,player:p,placePlayer,renderer,perfGov}=__game;
    const {menu}=await import("/js/menu.js");
    const ok=(condition,label)=>{if(!condition)throw Error(label);console.log("PASS",label)};
    const el=id=>document.getElementById(id);
    const tap=id=>el(id).click();
    const yard=__game.graves;
    const intact=id=>id?el(id).querySelectorAll(".life-mark:not(.spent)").length:yard.slots.filter(s=>s.skull.visible).length;
    const checkLoss=n=>{
        const screen=el("ghost-death");
        ok(yard.active&&!yard.hit&&intact()===n+1&&!screen.classList.contains("show"),"cut opens on previous life count");
        for(let i=0;i<110&&!yard.ended;i++){yard.step(.064);if(!n&&yard.time>4.23)yard.afterDraw(renderer.domElement);}
        ok(yard.hit&&yard.ended&&intact()===n&&screen.dataset.left===String(n),"only one skull breaks");
        ok(yard.slots[n].pieces.visible&&yard.slots[n].pieces.children.length===20,"physical fragments");
        ok(el("last-fracture").classList.contains("break")===(n===0),"glass breaks only after last impact");
        ok(screen.scrollHeight<=screen.clientHeight+1&&screen.scrollWidth<=screen.clientWidth+1,"death layout fits");
        ok(el("ghost-retry").offsetHeight>=44&&el("ghost-menu").offsetHeight>=44,"tap targets");
    };
    document.body.requestPointerLock=()=>{};
    const stage=Number(sessionStorage.getItem("testStage")||0);
    const checkpoint=()=>{sessionStorage.setItem("testStage",String(stage+1));return "reload"};
    if(stage===0){
        menu.showSettings();
        const auto=renderer.getPixelRatio();
        document.querySelector('#set-resolution [data-choice="fixed"]').click();
        const sharp=renderer.getPixelRatio();
        ok(!perfGov.auto && sharp>=auto && el("render-size").textContent.includes(renderer.domElement.width),"Sharp locked and live resolution reported");
        const touch=document.body.classList.contains("touch");
        ok(touch?sharp===3:sharp===1.2,"Sharp scale at test size");
        menu.hooks.onNew();
        ok(a.lives===3&&intact()===3&&!el("life-bar"),"three intact skulls");
        a.setFlag("pz_drawer");a.add("cellar_key");
        placePlayer(22,1.7,0,0);
        g.model.root.position.set(22,0,-1);
        g.startKill(false);
        ok(a.lives===2&&a.flag("gate_retry_pending"),"capture costs one life immediately");
        return checkpoint();
    }
    if(stage===1){
        ok(!perfGov.auto,"Sharp survives reload");
        menu.show("menu");
        ok(a.lives===2&&!el("btn-continue").disabled,"retry available after interrupted capture");
        tap("btn-continue");
        ok(state.mode==="playing"&&p.pos.x===21&&a.lives===2&&intact()===2&&a.has("cellar_key")&&a.flag("pz_drawer"),"gate return keeps puzzle progress and two lives");
        window.dispatchEvent(new Event("hh-device-pause"));
        ok(intact("pause-skulls")===2&&el("pause-status").textContent==="2 lives left","pause shows two lives");
        menu.hooks.onResume();
        g.fallDeath(8);g.showDeath(204);checkLoss(1);
        ok(a.lives===1&&el("death-record").textContent.includes("1 LIFE LEFT"),"fall consumes one life even with a second death callback");
        tap("ghost-menu");menu.show("menu");tap("btn-continue");
        ok(state.mode==="playing"&&intact()===1&&p.pos.x===21,"main menu cannot refund a life");
        menu.hooks.onPractice();g.fallDeath(7);ok(!yard.active,"no loss in practice");tap("ghost-retry");
        ok(menu.practice&&a.lives===1&&!el("life-bar"),"practice is separate");
        menu.hooks.onContinue(menu.loadSave());
        ok(!menu.practice&&a.lives===1,"continue on last life");
        g.showDeath(204);
        ok(g.dead&&a.lives===0&&el("ghost-death").querySelector("h1").textContent==="GAME OVER","third death ends the case");
        ok(!menu.hasSave()&&!menu.loadSave()&&el("ghost-retry").textContent==="START NEW GAME","no remaining checkpoint");
        return checkpoint();
    }
    menu.show("menu");
    ok(!a.lives&&el("btn-continue").disabled,"game over survives reload");
    menu.hooks.onContinue({x:21,y:1.7,z:0,yaw:0});
    ok(state.mode==="menu"&&!menu.sessionActive,"old checkpoint rejected");
    menu.hooks.onNew();
    ok(intact()===3&&a.lives===3&&!a.flag("pz_drawer")&&!a.has("cellar_key")&&p.pos.x===38,"new case resets items, lives and spawn");
    for(const n of [2,1,0]){
        g.fallDeath(9);checkLoss(n);
        ok(a.lives===n,"death leaves "+n);
        tap("ghost-retry");
        if(n)ok(intact()===n&&a.lives===n&&p.pos.x===21,"retry from gate");
    }
    ok(a.lives===3&&intact()===3&&p.pos.x===38&&!a.flag("gate_broken")&&!a.flag("gate_locked_in")&&menu.loadSave().x===38,"game-over button restarts outside locked gate");
    return "lives passed";
}

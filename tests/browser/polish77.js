async()=>{
    const {menu,settings}=await import("/js/menu.js");
    const {renderer:r,player:p,touchControls:pad}=__game;
    const touch=document.body.classList.contains("touch");
    const el=s=>document.querySelector(s);
    const click=s=>el(s).click();
    const box=s=>el(s).getBoundingClientRect();
    const ok=(v,label)=>{if(!v)throw Error(label);console.log("PASS",label)};
    const wait=ms=>new Promise(res=>setTimeout(res,ms));
    document.body.requestPointerLock=()=>{};
    document.documentElement.requestFullscreen=()=>Promise.resolve();
    menu.showSettings();
    for(const section of ["audio","controls","display"]){
        click('[aria-controls="pref-'+section+'"]');
        const page=el("#pref-"+section);
        ok(page.clientWidth>0&&page.scrollWidth<=page.clientWidth+1&&page.getBoundingClientRect().top>=box(".pref-back").bottom,"accessible "+section);
        ok(el("#screen-settings .panel").scrollHeight<=el("#screen-settings .panel").clientHeight+1,"back and nav visible");
        page.scrollTop=page.scrollHeight;
        ok(page.lastElementChild.getBoundingClientRect().bottom<=page.getBoundingClientRect().bottom+1,"last setting reachable");
    }
    click('#set-frameLimit [data-choice="save"]');
    click('[aria-controls="pref-controls"]');
    ok((el("#set-moveSide").clientWidth>0)===touch,"platform detection");
    if(touch){
        click('#set-moveSide [data-choice="right"]');
        const alpha=el("#set-padAlpha");
        alpha.value=".65";alpha.dispatchEvent(new Event("input"));
        const cfg=JSON.parse(localStorage.getItem("haven_settings_v1"));
        ok(cfg.moveSide==="right"&&cfg.padAlpha===.65&&cfg.frameLimit==="save","saved phone controls");
    }
    menu.hooks.onPractice();await wait(180);
    if(touch){
        const stick=box("#hh-touch .stick"),act=box("#hh-touch .act");
        ok(stick.left>innerWidth/2&&act.right<innerWidth/2&&getComputedStyle(el("#hh-touch .stick")).opacity==="0.65","mirrored controls and opacity");
        const zone=box(".zone-move"),look=box(".zone-look");
        ok(zone.right===innerWidth&&look.left===0&&look.right<=zone.left+1,"mirrored input zones");
        const ev=(s,t,id,x,y)=>el(s).dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true,pointerType:"touch"}));
        const yaw=p.yaw;
        ev(".zone-move","pointerdown",1,350,180);ev(".zone-move","pointermove",1,350,120);
        ev(".zone-look","pointerdown",2,180,95);ev(".zone-look","pointermove",2,229,95);
        pad.tick(.016);
        ok(p.keys.forward&&p.yaw<yaw,"right thumb moves while left looks");
        pad.release();
        const step=el("#practice-list .current");
        ok(step&&!step.textContent.includes("mouse"),"touch coaching");
        menu.practiceTick("ladder");
        ok(!menu.practiceDone.ladder,"unlisted actions cannot complete practice");
        menu.practiceTick("look");
        ok(!step.classList.contains("current")&&el("#practice-list .current"),"practice advances");
        ev(".light","pointerdown",7,365,20);
        ok(el(".mini.light").getAttribute("aria-pressed")==="false","flashlight status");
    }
    // Count render submissions against a simulated 60 Hz clock.
    const orig=performance.now.bind(performance);
    const render=r.render;
    let draws=0,now=orig();
    try{
        performance.now=()=>now;
        r.render=()=>{draws++};
        for(let i=0;i<60;i++){window.runFrame();now+=1000/60}
        ok(draws===30,"30 draws in 60 ticks, got "+draws);
        settings.frameLimit="free";menu.apply();
        for(let i=0;i<10;i++){window.runFrame();now+=1000/60}
        ok(draws===40,"uncapped immediately");
    }finally{performance.now=orig;r.render=render}
    window.dispatchEvent(new Event("hh-device-pause"));
    const list=el("#screen-pause .menu-list");
    ok(list.clientWidth>0&&list.scrollWidth<=list.clientWidth+1&&list.getBoundingClientRect().bottom<=innerHeight,"pause buttons fit");
    click('[data-act="settings-pause"]');click(".pref-back");
    ok(menu.current==="pause","return to pause");
    return "polish passed";
}

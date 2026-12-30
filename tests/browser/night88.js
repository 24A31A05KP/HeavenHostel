async()=>{
    const {ghosts:g,player:p,placePlayer,camera:c,inventory,graves,renderer,drawWorld,audio:a}=__game;
    const ok=(v,l)=>{if(!v)throw Error(l);console.log("PASS",l)};
    await a.samplesLoaded;
    const place=(x,y,z)=>{placePlayer(x,y+1.7,z,0);c.position.copy(p.pos);c.updateMatrixWorld(true)};
    const floors=new Set();
    for(let i=0;i<24;i++){
        g.reset(true);inventory.flags.add("main_unlocked");
        place(i%2?13.9:21,0,0);g.beginSpawn();floors.add(g.fl);
        if(!g.visible||g.gy!==g.fl*4||g.gy<4||g.gy>8)throw Error("ground spawn "+i);
    }
    ok(floors.size===2,"upper hall starts across 24 resets");
    a.cam=c;a.pl=p;
    const strength=(x,y,z)=>{
        a.chainUpdate(x,y+.15,z,{speed:1.45,occ:{walls:1,door:1,slabs:1}});
        return a.chainLast.g*a.cs.mv;
    };
    for(const sign of [-1,1])for(const y of [0,4,8]){
        place(-10.5,y,sign*18);
        const levels=[10.5,3.5,-3.5,-7,-10.5].map(x=>strength(x,y,sign*7.87));
        ok(levels.every((v,i)=>v>0&&(!i||v>levels[i-1]))&&levels[4]>levels[0]*3,
            "door approach "+sign+" floor "+y+" "+levels.map(v=>v.toFixed(3)));
        ok(strength(-10.5,y,sign*11)>levels[4],"no dropout on entry");
        ok(strength(-10.5,y-4,sign*7.87)<levels[4]*.5,"lower floor stays quieter");
    }
    place(0,-4,16);
    ok(strength(5,-4,16)>strength(5,0,16)&&a.chainLast.same===0,"cellar is its own acoustic floor");
    place(0,0,0);a.stopHunter();
    const keys=[],play=a.play;
    a.play=function(k,o){keys.push([k,graves.time]);return play.call(this,k,o)};
    for(const n of [2,1,0]){
        keys.length=0;
        graves.start(g,n);
        let first=false,fall=false;
        for(let i=0;i<200&&!graves.ended;i++){
            graves.step(.046);
            if(!n&&graves.time>4.25&&(!first||(!fall&&graves.time>4.94))){
                drawWorld();graves.afterDraw(renderer.domElement);
                const pane=document.getElementById("last-fracture");
                const pixels=pane.getContext("2d").getImageData(0,0,pane.width,pane.height).data;
                const score=pixels.reduce((sum,v,i)=>sum+(i%4===3?0:v),0);
                if(!first)first=score;
                else fall=score!==first;
                ok(!graves.ended&&!g.deathEl.classList.contains("show"),"glass before Game Over");
            }
        }
        const at=k=>keys.filter(([v])=>v===k);
        ok(at("skullHit88").length===1&&at("skullHit88")[0][1]===3.34&&
            at("chainSweep88")[0][1]<3.34&&at("boneFall88")[0][1]>3.34,"single timed contact "+n);
        ok(n?at("glass").length===0:fall&&at("glass").length===1&&at("glassFall88").length===2&&graves.shards===10,"final shatter only "+n);
        graves.clear();g.deathEl.classList.remove("show");
    }
    a.play=play;
    return "v88 passed";
}

async()=>{
 const {ghosts:g,player:p,scene,collisionSystem:cs,placePlayer,inventory:a,THREE:T,state,startPlaying}=__game;
 const {menu}=await import("/js/menu.js");
 const {CollisionSystem}=await import("/js/collision.js");
 const {InteractionSystem}=await import("/js/interaction.js");
 const check=(v,k)=>{if(!v)throw Error(k);console.log("PASS",k)};
 document.body.requestPointerLock=()=>{};
 scene.updateMatrixWorld(true);
 const sp=cs.spirals[0];
 for(const fps of [20,30,60])for(const up of [true,false]){
    const i=up?0:sp.n-1,ang=sp.a0+(i+.5)*sp.dA;
    placePlayer(sp.cx+1.48*Math.cos(ang),1.7+(i+1)*sp.rise,sp.cz+1.48*Math.sin(ang),up?0:Math.PI/2);
    p.updateVertical(1/fps);p.keys.forward=true;
    let ended=false;
    for(let t=0;t<fps*18;t++){
        const prev=p.pos.y;
        p.update(1/fps);
        if(Math.abs(p.pos.y-prev)>.31)throw Error("skipped vertical step");
        if(up?p.pos.y>=13.699:p.pos.y<1.71){ended=true;break}
    }
    check(ended,"spiral "+(up?"up ":"down ")+fps);
 }
 for(const [x,h] of [[-13,0],[13,4],[-13,8]])for(const up of [true,false]){
    placePlayer(x,h+1.7+(up?0:4),up?3.05:-3.1,up?0:Math.PI);
    p.updateVertical(.033);p.keys.forward=true;
    let end=false;
    for(let i=0;i<180;i++){
       p.update(1/30);
       if(up?p.pos.z< -2.72:p.pos.z>2.86){end=true;break}
    }
    check(end&&Math.abs(p.pos.y-h-1.7-(up?4:0))<.02,"interior flight "+h+" "+up+" height "+p.pos.y);
 }
 const local=new T.Scene(),coll=new CollisionSystem(),pivot=new T.Group();
 const d=new T.Mesh(new T.BoxGeometry(2,3,.1),new T.MeshBasicMaterial());
 d.userData.pivot=pivot;d.position.set(1,1.5,0);pivot.add(d);local.add(pivot);
 coll.add(d);coll.indexStatic();pivot.rotation.y=Math.PI/4;
 const v=new T.Vector3(1.3,1.7,-.12);
 check(!coll.check(v,.4)&&!coll.overlappingDoors(v,.4).length,"pass through empty corner of rotating bounds");
 v.set(.72,1.7,-.72);check(coll.check(v,.3),"leaf remains solid to Ramu");
 pivot.rotation.y=0;v.set(1,1.7,.28);
 check(coll.overlappingDoors(v,.4).length&&coll.deeperIntoDoor(d,1,.28,1,.16)&&!coll.deeperIntoDoor(d,1,.28,1,.42),"retreat from a closing door");
 const view=new T.PerspectiveCamera(70,1,.1,100);
 const use=new InteractionSystem(view,local);use.setOccluders([d]);
 view.position.set(1,1.5,1);view.lookAt(1,1.5,-1);
 const note=new T.Mesh(new T.BoxGeometry(.15,.2,.1),new T.MeshBasicMaterial());
 note.position.set(1.2,1.5,-.18);note.userData.outline=true;let picked=0;
 note.userData.interact=()=>picked++;note.userData.getPrompt=()=>"Press E - Take";
 local.add(note);local.updateMatrixWorld(true);use.add(note);use.add(d);
 check(!use.near(),"no grabbing a nearby paper through a door");
 pivot.rotation.y=Math.PI/2;note.position.x=1;local.updateMatrixWorld(true);use.update();
 check(use.currentObject===note,"open doorway gives access");
 view.lookAt(1,1.5,3);use.interact("E");check(picked===0,"turning away cancels stale prompt");
 view.lookAt(1,1.5,-1);use.update();use.interact("E");check(picked===1,"one deliberate pickup");
 g.reset(false);menu.startPractice();startPlaying();
 const before=[...a.flags].sort().join();
 g.fallDeath(8);document.querySelector("#ghost-retry").click();
 check(menu.practice&&!g.enabled&&state.mode==="playing"&&before===[...a.flags].sort().join(),"practice retry stays separate");
 menu.stopPractice();g.reset(true);a.flags.add("main_unlocked");a.flags.add("pz_drawer");a.items.add("cellar_key");
 p._safe={x:99,y:80,z:66};p.shakeAmt=1;p.onSpiral=sp;p.stick={forward:1,right:0,amount:1};
 g.needUnstick=true;g.cellarV={phase:"come"};g.waitLeaf={};g.wd={};g.showDeath(204);
 const retry=document.querySelector("#ghost-retry");
 check(retry.offsetHeight>=40&&document.querySelector("#death-record").textContent.includes("1 OF 10"),"retry and progress visible");
 retry.click();
 check(a.has("cellar_key")&&a.flag("pz_drawer")&&g.enabled&&!g.dead&&!g.kill,"keep clues through retry");
 check(!g.wd&&!g.cellarV&&!g.waitLeaf&&!g.needUnstick&&!p.onSpiral&&!p.stick&&!p.shakeAmt&&!p._safe,"clear stale state");
 check(p.pos.x===21&&menu.loadSave()?.x===21&&!cs.check(p.pos,p.playerRadius),"gate checkpoint saved in clear space");
 p.pos.x=20;retry.click();check(p.pos.x===20,"ignore repeat retry");
 return "play passed";
}

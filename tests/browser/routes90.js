async()=>{
 const {scene,ghosts:g,inventory:a,interactionSystem:u,camera:c,player:p,placePlayer,THREE:T,audio}=__game;
 const touch=document.body.classList.contains("touch");
 const check=(v,s)=>{if(!v)throw Error(s);console.log("PASS",s)};
 const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
 const q=p.pos,o=u.interactableObjects, title=b=>b?.userData.getPrompt?.()||"";
 const {setMenuMode,frameHooks}=await import("/js/haunted.js");
 setMenuMode(false);
 const {NAV}= (await import("/js/ghosts.js"))._nav;
 for(let i=0;i<100&&!g.model.faceCenter;i++)await wait(100);
 scene.updateMatrixWorld(true);
 const found=o.find(b=>b.userData.searchSpot&&a.flag("mk_"+b.userData.searchSpot));
 found.userData.interact();
 for(const f of frameHooks)f(1,.03);
 for(const f of frameHooks)f(2,.03);
 c.updateMatrixWorld(true);
 const key=scene.getObjectByName("Main door key in hand");
 const pt=key.position.clone().project(c);
 check(a.mode==="pickup"&&key.visible&&Math.abs(pt.x)<.42&&pt.y>0&&pt.y<.4,"3D key above caption");
 a.closeReader(false);
 check(!a.has('main_key')&&!key.visible,"put back key");
 let cues=[];
 const play=audio.play;
 try{
  audio.play=(id)=>cues.push(id);
  for(const id of ["main_key","handle","ramu_letter"])a.add(id);
  check(cues.includes("key_unlock")&&cues.includes("puz_thunk")&&cues.some(v=>v.startsWith("paper_")),"three collection sounds");
 }finally{audio.play=play}
 const aim=(x,y,z,point)=>{placePlayer(x,y,z,0);c.position.copy(q);c.lookAt(point);u.update();return u.currentObject};
 const books=o.filter(b=>b.userData.bookIndex!=null);
 check(books.length===6,"six unique spines");
 for(const b of books){
  const v=b.getWorldPosition(new T.Vector3());
  for(const dx of [-1.2,-.55,0,.55,1.2]){
   const obj=aim(v.x+dx,1.7,7.56,v);
   if(obj!==b)throw Error('book '+title(b)+' from '+dx+' selected '+title(obj));
  }
 }
 check(true,"30 book targets at different angles");
 const bed=o.find(b=>b.userData.restAction&&b.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(-5.7,.25,11.65))<.2);
 const v=bed.getWorldPosition(new T.Vector3());
 for(const action of ['C','E']){
   const obj=aim(-4.28,1.7,12.36,v);
   check(obj===bed,"one bed target "+title(obj));
   if(touch){
     const label=document.querySelector('#hh-touch .act .lbl').textContent;
     check(label==='HIDE'&&document.querySelector('#hh-touch .sit').textContent==='SLEEP',"separate touch actions");
     document.querySelector(action==='C'?'#hh-touch .sit':'#hh-touch .act').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));
   }else u.interact(action);
   check(p.hidden&&!!p.hideSpot.rest===(action==='C'),"bed action "+action);
   p.exitHide();
 }
 const bedEnd=o.find(b=>/Lay VIKRAAL/.test(title(b)));
 aim(-22.1,-4.3,1.1,bedEnd.getWorldPosition(new T.Vector3()));
 check(u.currentObject===bedEnd&&(!touch||(u.interactionMessage.textContent.startsWith("Tap PUT")&&document.querySelector("#hh-touch .act .lbl").textContent==="PUT")),"letter placement label");
 const saveRandom=Math.random;
 try{
   Math.random=()=>.45;
   a.openReader({mode:"view",title:"VIKRAAL",text:"A letter from VIKRAAL.\n".repeat(24)});
 }finally{Math.random=saveRandom}
 const body=document.querySelector("#hh-reader .body"),seal=document.querySelector("#hh-reader .seal");
 check(seal&&body.offsetTop+body.offsetHeight<=seal.offsetTop,"wax below text");
 a.closeReader(false);
 a.flags.add("cellar_unlocked");
 o.find(b=>/Open the cellar hatch/.test(title(b))).userData.interact();
 const walk=(x,y,z,goal,dt,run,offset=0)=>{
   placePlayer(x,y,z,(x>goal?1:-1)*Math.PI/2+offset);
   p.keys.forward=true;p.keys.run=run;
   let n=0;
   for(;n<520 && (x>goal?q.x>goal:q.x<goal);n++)p.update(dt);
   p.keys.forward=p.keys.run=false;
   if(n===520||p.fatalFall||p.isBlocked())throw Error('blocked '+[x,z,goal,dt,run,offset]+' at '+q.toArray());
 };
 let count=0;
 for(const dt of [1/60,1/30,1/20])for(const run of [false,true]){
   for(const dz of [-.16,0,.16]){
     walk(-6.1,1.7,16+dz,2.3,dt,run);
     walk(2.3,-2.3,16+dz,-6.1,dt,run);
     if(Math.abs(q.y-1.7)>.01)throw Error("not in room");
     count+=2;
   }
   for(const dz of [-.4,-.15,0,.15,.4]){
     walk(9.75,13.7,-13.4+dz,3.73,dt,run,.12);
     walk(3.6,17.1,-13.4+dz,9.64,dt,run,-.12);
     count+=2;
   }
 }
 check(true,count+' cellar and rooftop traversals');
 const root=g.model.root.position;
 function init(x,z,fl,yaw){
    g.reset(true);g.fl=fl;g.gy=g.model.floorY=fl*4;g.visible=true;g.model.setVisible(true);
    root.set(x,g.gy,z);g.model.root.rotation.y=g.yaw=yaw;
    g.model.chain.reset(g.model.handPos(g.hand));g.model.eyePos(g.eye);
    g.state="patrol";g.mercy=0;g.pause=0;g.speed=0;g.clock=10;
    g.losT=g.loseT=g.blocked=0;g.curNode=null;
 }
 a.flags.add("main_unlocked");
 let trips=0;
 for(const f of [0,1,2])for(const up of [true,false])for(const dt of [1/60,1/30,1/15]){
    const x=f===1?13:-13;
    const bottom=NAV.nodes.find(n=>n.x===x&&n.fl===f&&n.type==="stair"&&n.z>2.9);
    const top=NAV.nodes.find(n=>n.x===x&&n.fl===f+1&&n.type==="stair"&&n.z<-3);
    const [A,B]=up?[bottom,top]:[top,bottom];
    init(A.x,A.z,A.fl,up?Math.PI:0);
    g.path=[A.i,B.i];g.pathI=1;
    let prev=root.y;
    for(let j=0;j<640&&g.fl!==B.fl;j++){
      if(j>0&&j%13===0)g.goTo(B.x,B.z,B.fl,B.y);
      if(j===26){g.path=[];g.pathI=0;g.dest=null}
      g.advance(dt,4,6);
      if((root.y-prev)*(up?1:-1)<-.001||Math.abs(root.y-prev)>.21||Math.abs(root.x-x)>.31)throw Error("flight jump "+root.toArray());
      prev=root.y;
    }
    if(g.fl!==B.fl||g.stairing||Math.abs(root.y-B.y)>.01||g.flightPose())throw Error("stale flight "+f);
    trips++;
 }
 check(true,trips+" interrupted stair paths end on the right floor");
 init(2.2,-6.92,1,0);placePlayer(2.2,9.7,6.92,0);c.position.copy(q);scene.updateMatrixWorld(true);
 let asc=false;
 for(let i=0;i<1120&&g.fl===1&&!g.kill;i++){
    g.update(1/30,g.clock);
    if(g.stairing)asc=true;
    if(root.y<3.98||root.y>8.02)throw Error("lost floor "+root.toArray());
 }
 check(asc&&g.fl===2&&!g.stairing&&Math.abs(root.y-8)<.02,"second to third after seeing player");
 init(-3.5,8.9,0,0);placePlayer(-3.5,1.7,9.23,0);c.position.copy(q);g.update(1/30,g.clock);
 check(!g.kill&&g.squeezeUntil>g.clock,"brief warning in single-file exit");
 const first=g.squeezeUntil;
 g.clock+=1.2;g.update(1/30,g.clock);
 check(first===g.squeezeUntil&&g.clock>g.squeezeUntil,"no repeated escape grace");
 return "routes90 passed";
}

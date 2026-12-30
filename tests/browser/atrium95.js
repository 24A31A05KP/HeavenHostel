async () => {
 const {ghosts:g,player,inventory,placePlayer,camera,scene}=__game;
 const {setMenuMode}=await import('/js/haunted.js');
 const {FEEL}=await import('/js/player.js');
 const {VOID,PIT}=await import('/js/layout.js');
 const check=(b,msg)=>{if(!b)throw Error(msg)};
 for(let i=0;i<80&&!g.model.faceCenter;i++)await new Promise(ok=>setTimeout(ok,150));
 setMenuMode(false);
 inventory.flags.add('main_unlocked');
 FEEL.roughness=0;
 const m=g.model.root.position;
 function init(x,z,dx,dz,fl=0) {
   g.reset(true);g.visible=true;g.model.setVisible(true);
   g.fl=fl;g.state="chase";g.clock=12;g.chaseT=2;
   const y=player.getGroundHeight(x,z,fl*4);
   placePlayer(x,y+1.7,z,0);
   g.gy=g.model.floorY=y;
   m.set(x+dx,y,z+dz);
   g.model.root.rotation.y=g.yaw=Math.atan2(-dx,-dz);
   g.model.chain.reset(g.model.handPos(g.hand));
   scene.updateMatrixWorld(true);
   g.startKill(false);
   check(g.kill && !g.kill.stay,"expected drag");
 }
 const exits=new Set();
 function simulate(x,z,dx,dz,fl=0,hz=30) {
   init(x,z,dx,dz,fl);
   let frames=0,walk=false,room=false,steps=new Set(),badHeight=0,camError=0;
   let trace=[],prev=m.y;
   while(g.kill.phase!==5 && ++frames<33*hz) {
     const k=g.kill,phase=k.phase;
     g.updateKill(1/hz);
     const floor=player.getGroundHeight(m.x,m.z,fl*4);
     const err=Math.abs(m.y-floor);
     check(Number.isFinite(err),"no floor");
     check(Math.abs(g.gy-m.y)<.001 && Math.abs(g.model.floorY-m.y)<.001,"feet and chain share support");
     check(Math.abs(m.y-prev)<.16,"sudden height jump");
     prev=m.y;
     if(phase!==3)continue;
     if(Math.abs(m.z)>9.8)room=true;
     if(floor===0 && Math.abs(m.z)<9.3)walk=true;
     if(floor<-.01&&floor>-.59) {
       steps.add(floor.toFixed(1));
       exits.add(Math.abs(m.x)>7?(m.x<0?"west":"east"):(m.z<0?"north":"south"));
     }
     if(!trace.length||trace.at(-1)[2]!==floor.toFixed(1))trace.push([m.x.toFixed(1),m.z.toFixed(1),floor.toFixed(1),m.y.toFixed(1)]);
     if(err>.15)badHeight++;
     const c=camera.position;
     if(k.t>.43)camError=Math.max(camError,Math.abs(c.y-player.getGroundHeight(c.x,c.z,fl*4)-.85-.04*Math.sin(k.t*3.2)));
   }
   console.log('drag',x,z,JSON.stringify(trace),badHeight,camError.toFixed(2),g.kill.slammed);
   check(badHeight===0 && camError<.16,"drag must follow actual steps");
   check(room && g.kill.phase===5 && g.kill.slammed && Math.abs(m.y-fl*4)<.001,"room arrival");
   if(!fl)check(walk&&steps.size===2,"stair route to raised walkway");
 }
 for(const [x,z,dx,dz] of [[0,0,1,0],[2.9,-4,0,-1],[-4.8,4.2,1,0],[7.3,.15,1,0],[-7.2,0,-1,0],[-7.97,0,-1,0],[4.8,-4.9,-1,0],[4.1,5.98,0,1],[-9.1,3.8,-1,0]]) {
   simulate(x,z,dx,dz,0,document.body.classList.contains('touch')?24:60);
 }
 check(exits.size===4,"all four stair exits");
 simulate(3.5,-7.875,0,-1,1);
 simulate(-3.5,7.875,0,1,2);
 // Walk the four entrances in both directions using the normal floor guard.
 g.reset(true);g.fl=0;g.gy=0;
 for(const axis of ["x","z"])for(const sign of [-1,1])for(const dir of [-1,1]){
   const edge=VOID[axis+(sign>0?"1":"0")];
   for(let i=0;i<=40;i++){
     const v=edge-sign*(dir===1?i:40-i)*.05;
     m.set(axis==="x"?v:0,g.gy,axis==="z"?v:0);
     const real=player.getGroundHeight(m.x,m.z,0);
     g.groundSnap(1/30);
     check(Math.abs(real-g.gy)<.16,"normal walk "+axis+" at "+v);
   }
 }
 m.set(0,0,0);g.groundSnap(1/60);
 check(Math.abs(g.gy+PIT)<.001,"normal atrium support");
 for(const fl of [1,2,3]){
   g.fl=fl;g.gy=fl*4;m.set(0,g.gy,0);g.groundSnap(1/30);
   check(g.gy===fl*4,"upper floor fall guard");
 }
 return 'ok';
}

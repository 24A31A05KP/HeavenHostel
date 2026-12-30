async ()=>{await (async ()=>{const {ghosts:g,scene,player:p,camera:c,inventory:inv,THREE:T,placePlayer}=__game;
const check=(label,ok)=>{console.log('TEST',label,!!ok);if(!ok) throw Error(label)};
scene.updateMatrixWorld(true);
inv.flags.add('main_unlocked');
const bed=g.getSpots().find(s=>s.fl===1 && Math.abs(s.exit.x-10.05)<0.01 && Math.abs(s.exit.z+11.65)<0.01);
const door=g.doors.find(d=>d.fl===1 && d.x>7 && d.z<0);
function init(x,z,yaw=Math.PI,fl=1){
 if(p.hidden)p.exitHide();
 g.reset(true);g.fl=fl;g.gy=fl*4;g.visible=true;g.model.setVisible(true);g.model.root.position.set(x,fl*4,z);
 g.model.root.rotation.y=g.yaw=yaw;g.model.floorY=g.gy;
 g.model.chain.reset(g.model.handPos(g.hand));g.model.eyePos(g.eye);
 g.state='patrol';g.mercy=60;g.clock=10;g.lastKnown.set(10.5,5.7,-7.8);
 g.seenAt=9.95;g.losT=0;g.loseT=0;g.speed=0;g.blocked=0;g.curNode=null;
}
function put(x,z,y=5.7){placePlayer(x,y,z,0);c.position.copy(p.pos)}
function hide(){p.enterHide({...bed,yaw:0});c.position.copy(p.pos)}
function steps(n){for(let i=0;i<n&&!g.kill;i++)g.update(1/30,g.clock)}
const status=()=>console.log('state',g.state,g.model.root.position.toArray(),g.eye.toArray(),g.witness?.fl,g.dest,!!g.checking);
const m=g.model;
for(let i=0;i<50&&!m.root.getObjectByName('Head_08');i++)await new Promise(ok=>setTimeout(ok,180));
const head=m.root.getObjectByName("Head");
check("morphs",head?.morphTargetDictionary?.mouthOpen===0&&head.morphTargetDictionary.smile>0);
const a=g.getSpots().find(s=>s.leaf&&s.fl===1&&s.pos.x>12&&s.pos.z< -9);
check('cupboard handle',!!a?.handle);
check("body layers",!!m.root.getObjectByName("InnerBody")&&["Shirt","Undershirt","Trousers","UniformTrim"].every(k=>!m.root.getObjectByName(k).material.alphaTest));
for(const k of ["Shirt","Undershirt"]){const mesh=m.root.getObjectByName(k);check(k+" textured and opaque",mesh.isSkinnedMesh && mesh.material.map?.image?.width>0 && !mesh.material.transparent && mesh.material.opacity===1);}
m.gaze.next=0;const track=()=>m.update(.04,{speed:0,look:new T.Vector3(0,1.75,2)});track();track();check("blink",head.morphTargetInfluences[head.morphTargetDictionary.blinkR]>.9);
for(let k=0;k<12;k++)track();check("eyes reopen",head.morphTargetInfluences[head.morphTargetDictionary.blinkR]===0);
init(a.exit.x,a.exit.z,Math.PI/2);put(38,0,1.7);
g.state="search";g.searchT=14;g.cur={kind:"spot",spot:a};g.targets=[g.cur];g.tIdx=1;
steps(36);check("unwitnessed cupboard stays closed",a.leaf.rotation.y===0&&!g.checking);
init(10.5,-7.875);put(a.exit.x,a.exit.z);g.state='chase';p.enterHide({...a,yaw:0});c.position.copy(p.pos);check("shut door prevented witnessing",!g.witness);
g.memory.witness(g.spotKey(a),g.clock);
steps(68);status();check("lost search excludes known cupboard",g.state==='search'&&a.leaf.rotation.y===0&& !g.targets.some(t=>t.spot?.leaf));
g.resolveCheck(a,false);check('no closed cupboard capture',!g.kill);
g.forceSearch=true;g.beginSearch(a.exit,1,false);check('noise excludes cupboards',g.targets.length>0&&!g.targets.some(t=>t.spot?.leaf));
init(11.4,-10.5,Math.PI/2);put(a.exit.x,a.exit.z);p.enterHide({...a,yaw:0});c.position.copy(p.pos);
check('witnessed entry',g.witness?.leaf===a.leaf);
g.model.root.position.copy(a.exit);g.model.root.position.y=g.gy;g.path=[];g.dest=null;steps(34);status();
check('witness opens current cupboard',a.leaf.rotation.y>0.35&&g.checking);
p.exitHide();check('leaving cancels opening',!g.witness&&!g.checking&&a.leaf.rotation.y===0);
init(10.5,-7.875);put(a.exit.x,a.exit.z);p.enterHide({...a,yaw:0});c.position.copy(p.pos);
steps(36);check("re-entry out of sight stays safe",!g.witness&&!g.checking&&!g.kill&&a.leaf.rotation.y===0);
init(11.4,-10.5,Math.PI/2);put(a.exit.x,a.exit.z);p.enterHide({...a,yaw:0});c.position.copy(p.pos);
steps(215);status(); console.log("at215",g.linger,g.searchT,g.checking?.sure);steps(155);status();check("witnessed cupboard can still capture",!!g.kill);
init(10.5,-8.76);put(38,0,1.7);
door.d.pivot.rotation.y=0;door.d.isOpen=false;door.d.target=0;scene.updateMatrixWorld(true);
g.state='search';g.searchT=12;g.cur={kind:'point',x:10.5,z:-12,fl:1};g.targets=[g.cur];g.tIdx=1;g.goTo(10.5,-12,1);
let reach=false,contact=Infinity,opened=false;
for(let i=0;i<130;i++){
 const d=door.d;let dy=d.target-d.pivot.rotation.y;d.pivot.rotation.y+=Math.sign(dy)*Math.min(Math.abs(dy),d.speed/30);d.pivot.updateMatrixWorld(true);
 steps(1);
 if (g.doorReach>0) {
   if(!d.isOpen)reach=true;
   const v=m.root.getObjectByName("RightHand_043").getWorldPosition(new T.Vector3());
   contact=Math.min(contact,v.distanceTo(door.handle.getWorldPosition(new T.Vector3())));
 }
 if (d.isOpen)opened=true;
}
status();console.log("CONTACT",contact,opened,reach);
check("reaches before opening",reach&&opened);
check("crosses doorway",m.root.position.z< -10);
init(-10.5,-8.74,Math.PI,0);put(38,0,1.7);const locked=g.doors.find(d=>d.mesh.userData.roomNumber==="101");
for(let i=0;i<30;i++)g.doorsAhead(-10.5,-12,false,1/30);
check("locked room",!locked.d.isOpen);
const stairs = g.debugNav.nodes.filter(n=>n.type==="stair"&&n.x===-13);
for(const dir of [-1,1]) {
const first=stairs.find(n=>n.fl===(dir===-1?0:1)&&Math.sign(n.z)===-dir),second=stairs.find(n=>n.fl===(dir===-1?1:0)&&Math.sign(n.z)===dir);
init(first.x,first.z,dir<0?Math.PI:0,first.fl);put(38,0,1.7);g.path=[first.i,second.i];g.pathI=1;g.dest={x:second.x,z:second.z,fl:second.fl};
let min=99,bend=0;
for(let i=0;i<210;i++){steps(1);if(g.stairing){
 const chain=m.chain;for(const link of chain.p.slice(1))min=Math.min(min,link.y-0.2*Math.max(0,Math.min(20,Math.ceil((2.5-link.z)*4))));
 bend=Math.max(bend,Math.abs(m.legs[0].knee.rotation.x-m.legs[1].knee.rotation.x));
} else if(i>3)break;}
status();console.log("STAIR",dir,min,bend,g.fl);check("stair travel "+dir,g.fl===second.fl && bend>0.25&&min>=0);
}
init(1,-7.875,Math.PI/2);put(2,-7.875);steps(3);check("capture triggered",!!g.kill);
for(let i=0;i<28;i++)g.update(1/30,g.clock);
console.log('JAW',head.morphTargetInfluences);
check("grab and camera",g.kill.phase===1 && c.fov<75&&head.morphTargetInfluences[0]>0.2);
check("bone matrices finite",m.root.getObjectByName("LeftHand_017").matrixWorld.elements.every(Number.isFinite));
init(1,-7.875,Math.PI/2);put(38,0,1.7);g.state="search";g.model.motion.headYaw=-1.2;
const lookPoint=new T.Vector3(1,5.7,-3);
const sight=g.los;g.los=()=>true;
check('scan shifts vision cone',g.canSeePoint(lookPoint,15));
g.model.motion.headYaw=1.2;check('scan turns away',!g.canSeePoint(lookPoint,15));g.los=sight;
init(1,-7.875,Math.PI/2);put(38,0,1.7);
const {respond}=await import('/js/ghostvoice.js');
let clip=null;
__game.audio.ghostVoice=(...a)=>{clip=a;return 1};
const spoke=respond('noise',m.root.position);
check('noise dialogue and floor height',spoke && clip[0]==="hear" && clip[2]===5.52);
check('speech cooldown',!respond('chase',m.root.position));
door.d.isOpen=false;door.d.pivot.rotation.y=0;door.d.target=0;scene.updateMatrixWorld(true);
return 'PASSED'}
)();return (()=>{const {ghosts:g,scene,player:p,camera:c,inventory:inv,THREE:T,placePlayer}=__game;
const check=(label,ok)=>{console.log('TEST',label,!!ok);if(!ok) throw Error(label)};
scene.updateMatrixWorld(true);
inv.flags.add('main_unlocked');
const bed=g.getSpots().find(s=>s.fl===1 && Math.abs(s.exit.x-10.05)<0.01 && Math.abs(s.exit.z+11.65)<0.01);
const door=g.doors.find(d=>d.fl===1 && d.x>7 && d.z<0);
function init(x,z,yaw=Math.PI,fl=1){
 if(p.hidden)p.exitHide();
 g.reset(true);g.fl=fl;g.gy=fl*4;g.visible=true;g.model.setVisible(true);g.model.root.position.set(x,fl*4,z);
 g.model.root.rotation.y=g.yaw=yaw;g.model.floorY=g.gy;
 g.model.chain.reset(g.model.handPos(g.hand));g.model.eyePos(g.eye);
 g.state='patrol';g.mercy=60;g.clock=10;g.lastKnown.set(10.5,5.7,-7.8);
 g.seenAt=9.95;g.losT=0;g.loseT=0;g.speed=0;g.blocked=0;g.curNode=null;
}
function put(x,z,y=5.7){placePlayer(x,y,z,0);c.position.copy(p.pos)}
function hide(){p.enterHide({...bed,yaw:0});c.position.copy(p.pos)}
function steps(n){for(let i=0;i<n&&!g.kill;i++)g.update(1/30,g.clock)}
const status=()=>console.log('state',g.state,g.model.root.position.toArray(),g.eye.toArray(),g.witness?.fl,g.dest,!!g.checking);
init(10.5,-7.875); put(10.5,-11.65);g.state='chase';hide();status();
check('shut door blocks witnessing even during chase',!g.witness&&g.state==='chase');
steps(68);status();check('lost target search after failed vision',g.state==='search'&&!g.kill&&g.searchKind==='lost');
init(10.5,-7.875);door.d.pivot.rotation.y=1.5;door.d.isOpen=true;scene.updateMatrixWorld(true);
put(10.5,-11.65);hide();status();check('sees entry through open door',g.witness&&g.cur.sure);
steps(100);status();check('reaches spot before capture',g.checking&&g.atSpot(bed)&&!g.kill);
steps(150);status();check('witnessed hide resolved',!!g.kill);
init(10.5,-14,0,0);put(10.5,-11.65);hide();check('other floor cannot witness',!g.witness);
init(10.5,-16,0);put(10.5,-11.65);hide();check('same room sight',!!g.witness);
g.path=[];g.dest=null;steps(1);check('failed path cannot catch',!g.kill&&!g.checking&&!g.witness);
init(1,-7.875,Math.PI/2);put(9,-7.875);steps(1);status();check('starts chasing in hall',g.state==='chase');
put(9.8,-7.875);steps(5);status();check('learns direction',g.trail.vx>0);
steps(2);status();check('leads runner',g.dest?.x>9.8);
init(1,-7.875,Math.PI/2);put(8,-7.875);g.state='search';g.searchKind='lost';g.lastKnown.set(1,5.7,-7.875);
check('double back available',g.beginFeint()&&g.returnAfter>g.clock);
steps(1);check('return interrupted by sight',g.state==='chase'&&!g.feint);
init(1,-7.875,Math.PI/2);put(10.5,-11.65);hide();g.state='search';g.lastKnown.set(1,5.7,-7.875);
const rng=Math.random; Math.random=()=>0.01; check('double back begins',g.beginFeint()); Math.random=rng;console.log('route',g.dest);let phases=new Set();
for(let i=0;i<920&&g.state==='feint';i++){phases.add(g.feint.phase);steps(1)}
status();check('double back and resume patrol',phases.size===3&&g.state==='patrol');
init(10.5,-7.875); put(10.5,-11.65);hide();check('witness before escape',!!g.witness);
p.exitHide();put(10.5,-11.65);steps(7);check('reacquisition clears old witness',g.state==='chase'&&!g.witness);
init(1,-7.875,Math.PI/2);put(8,-7.875);g.state='search';g.lastKnown.set(1,5.7,-7.875);
g.beginFeint();g.onHeard(p.pos);check('sound interrupts return',g.state==='suspicious'&&!g.feint);
init(1,-7.875,Math.PI/2);put(8,-7.875);g.state='chase';g.lastKnown.set(8,5.7,-7.875);g.seen=true;
g.model.root.position.set(8,4,-7.875);p.hidden=true;p.hideSpot={pos:p.pos.clone(),exit:p.pos.clone(),yaw:0};steps(2);
check('no proximity grab while hidden',!g.kill);
init(1,-7.875,Math.PI/2);check('retry clears pursuit memory',!g.witness&&g.trail.time===-Infinity&&g.returnAfter===0);
return 'ALL PASSED'}
)()}
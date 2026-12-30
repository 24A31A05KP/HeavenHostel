async ()=>{
const {scene,ghosts:g,player:p,camera:c,renderer:r,drawWorld,THREE:T,inventory:inv,interactionSystem:I,placePlayer,collisionSystem:cs}=__game;
const {updateHaunted:tick,setMenuMode}=await import('/js/haunted.js');
for(let i=0;i<40&&!g.model.faceCenter;i++)await new Promise(ok=>setTimeout(ok,250));
setMenuMode(false);inv.flags.add('main_unlocked');scene.updateMatrixWorld(true);
const check=(a,msg)=>{if(!a)throw Error(msg)};
console.log("Raycast",// Paste this expression into the browser console on a fresh title screen.
// It casts real view rays through each room's desk and restores the camera.
(() => {
    const {scene, camera, interactionSystem: use} = window.__game;
    const start = camera.position.clone(), facing = camera.quaternion.clone();
    const targets = use.interactableObjects.filter(o => o.userData.aimTarget && !o.userData.aimTarget.userData.restAction);
    const aim = (o, x, y, z) => {
        camera.lookAt(o.localToWorld(start.clone().set(x,y,z)));
        camera.updateMatrixWorld(true);
        use.update();
        return use.currentObject;
    };
    scene.updateMatrixWorld(true);
    const check = (ok, label, n) => {
        if (!ok) throw new Error("Desk " + n + " failed " + label);
    };
    try {
        check(targets.length === 24, "room count", "all");
        targets.forEach((top,i) => {
            const drawer = top.userData.aimTarget;
            camera.position.copy(drawer.parent.localToWorld(start.clone().set(0,1.24,-1.32)));
            check(aim(drawer,0,0,0)===drawer, "front", i);
            check(aim(top,.22,0,0)===drawer, "top", i);
            check(use.crosshair.classList.contains("drawer-aim"), "reticle", i);
            check(aim(top,0,2.3,1.6)!==drawer, "wall", i);
            check(!use.crosshair.classList.contains("drawer-aim"), "clear reticle", i);
            check(aim(top,-.18,-6,0)!==drawer, "under desk", i);
            camera.position.copy(drawer.parent.localToWorld(start.clone().set(0,1.24,1.22)));
            check(aim(drawer,0,0,0)!==drawer, "through wall", i);
        });
        return targets.length + " desks passed";
    } finally {
        camera.position.copy(start);
        camera.quaternion.copy(facing);
        camera.updateMatrixWorld(true);
        use.hide();
    }
})()
);
const drawer=I.interactableObjects.filter(q=>q.userData.directAim&&!q.userData.aimTarget);
const cross=document.getElementById('crosshair');
const v=new T.Vector3(),target=new T.Vector3();
function aim(obj,x,y,z){target.set(x,y,z);obj.localToWorld(target); c.lookAt(target);c.updateMatrixWorld(true);I.update();return I.currentObject}
let passed=0;let missed=[];
for(const q of drawer){
 const top=I.interactableObjects.find(f=>f.userData.aimTarget===q);
 v.set(.0,1.24,-1.32);q.parent.localToWorld(v);c.position.copy(v);
 let ok=aim(q,0,0,0)===q&&cross.classList.contains("drawer-aim"),ok2=aim(top,.22,0,0)===q,wall=aim(top,0,2.3,1.6)!==q&&!cross.classList.contains("drawer-aim");
 let under=aim(top,-.18,-6,0)!==q;
 if(ok&&ok2&&wall&&under)passed++;else missed.push([ok,ok2,wall,under]);
}
console.log("desks",passed,drawer.length,JSON.stringify(missed));
const q=drawer[0];
v.set(.0,1.24,-1.32);q.parent.localToWorld(v);c.position.copy(v);aim(q,0,0,0);console.log("prompt",I.interactionMessage.textContent)
check(I.currentObject===q,"no drawer");const base=q.parent.position.z;
I.interact('E');await new Promise(ok=>setTimeout(ok,580));window.nextFrame();scene.updateMatrixWorld(true);
check(Math.abs(base-q.parent.position.z-.4)<.001,"opening failed");check(aim(q,0,0,0)===q,"lost drawer");console.log("prompt",I.interactionMessage.textContent)
I.interact('E');await new Promise(ok=>setTimeout(ok,580));window.nextFrame();check(Math.abs(base-q.parent.position.z)<.001,"closing failed");
const old=c.position.clone();v.set(.0,1.24,1.22);q.parent.localToWorld(v);c.position.copy(v);console.log("behind wall",aim(q,0,0,0)===q);c.position.copy(old);
I.hide();
window.hhRoom();inv.setFlag('letter_found');const door=I.interactableObjects.find(o=>o.userData.getPrompt?.()?.includes("Open the old cellar door"));
door.userData.interact();await new Promise(ok=>setTimeout(ok,550));scene.updateMatrixWorld(true);
const path=[[-21.8,-4.11],[-21.8,-9.2],[-20,-9.2],[-20,-3.4],[-20,-1.6]];
function walk(points,h){
 for(let k=1;k<points.length;k++){
 let [x,z]=points[k-1],[X,Z]=points[k];
 for(let i=1;i<=130;i++){
 const t=i/130,xx=x+t*(X-x),zz=z+t*(Z-z),y=p.getGroundHeight(xx,zz,h);
 check(Number.isFinite(y)&&Math.abs(h-y)<.22,'drop '+[xx,zz,h,y]);h=y;
 }
 console.log("walk",X,Z,h)
 }
 return h;
}
check(Math.abs(walk(path,0)+6)<.01,'room height');
check(Math.abs(walk([...path].reverse(),-6))<.01,'return');
const hole=cs.holes.find(o=>o.x0===-5.5);hole.on=true;
const basement=[[-5.55,16],[2.1,16],[28.6,16],[42,16]];
check(Math.abs(walk(basement,0)+4)<.01,'cellar');check(Math.abs(walk([...basement].reverse(),-4))<.01,'return cellar');
console.log('GROUND PASS');
const note=I.interactableObjects.find(o=>o.userData.enabled&&o.userData.outline&&Math.abs(o.position.z-9.65)<.01);
if (note) {
const dq=drawer.find(o=>o.parent.parent===note.parent);
console.log('clue exists',!!dq);
dq.userData.interact();await new Promise(ok=>setTimeout(ok,580));window.nextFrame();scene.updateMatrixWorld(true);
v.set(.0,1.24,-.94);dq.parent.localToWorld(v);c.position.copy(v);
check(aim(note,0,0,0)===note,'clue not reachable');console.log('clue prompt',I.interactionMessage.textContent);
}

function init(x,z,y=1.7){
 if(p.hidden)p.exitHide();g.reset(true);placePlayer(x,y,z,0);c.position.copy(p.pos);
 g.fl=Math.round((y-1.7)/4);g.gy=g.fl*4;g.visible=true;g.model.setVisible(true);g.model.root.position.set(x,g.gy,z-1);
 g.model.root.rotation.y=g.yaw=0;g.model.floorY=g.gy;g.model.chain.reset(g.model.handPos(g.hand));g.model.eyePos(g.eye);
 g.state='chase';g.clock=10;g.startKill(false)
}
function step(n){for(let i=0;i<n;i++){g.updateKill(1/30);tick(i/30,1/30,c,false)}}
function shot(lab){
 c.updateMatrixWorld(true);g.model.faceCenter(v);console.log("EYES",lab,v.distanceTo(c.position),v.project(c).toArray(),c.fov);
 check(Math.abs(v.x)<.1&&Math.abs(v.y)<.36,"framing")
}
c.aspect=.55;init(22,0);step(75);shot('grab');step(60);shot('yard');step(30);shot('hit');
c.aspect=16/9;init(3,-7.875,5.7);let i=0;while(g.kill.phase!==5&&i++<1010)step(1);console.log("end",g.kill.phase,i);step(36);shot('roomkill');
return "done"}

async()=>{
 const {player:p,collisionSystem:cs,placePlayer,ghosts:g,inventory:a,THREE:T}=__game;
 const check=(v,s)=>{if(!v)throw Error(s);console.log("PASS",s)};
 const {checkpoint,restoreAir}=await import('/js/checkpoint.js');
 const {inVoid}=await import('/js/layout.js');
 const pos=p.pos, feet=()=>pos.y-p.playerHeight;
 let runs=0,bugs=[];
 const run=(x,z,yaw,dt,walk,save)=>{
  placePlayer(x,17.1,z,yaw);
  p.keys.forward=true;p.keys.run=!walk;p.keys.jump=true;
  let airborne=false;
  for(let j=0;j<180;j++){
   p.update(dt);
   if(j>2)p.keys.jump=false;
   if(save&&j===Math.ceil(.42/dt)&&!p.grounded){
     const snap=checkpoint(p);
     placePlayer(snap.x,snap.y,snap.z,snap.yaw);restoreAir(p,snap);p.keys.forward=true;p.keys.run=!walk;
   }
   if(!p.grounded)airborne=true;
   if(inVoid(pos.x,pos.z,0)||p.fatalFall)throw Error('unsafe '+pos.toArray());
   if(airborne&&p.grounded)break;
  }
  if(Math.abs(feet()-12)>.01||p.isBlocked())bugs.push([x,z,yaw,dt,walk,save,...pos.toArray(),p.isBlocked()]);
  runs++;
 };
 for(const dt of [1/60,1/30,1/20])for(const walk of [true,false])for(const save of [false,true]){
   run(0,-11.28,Math.PI,dt,walk,save);
   run(.6,-11.28,Math.PI+.31,dt,walk,save);
   run(.5,-15.55,0,dt,walk,save);
   run(-3.65,-12.1,Math.PI/2,dt,walk,save);
   run(3.65,-15.3,-Math.PI/2,dt,walk,save);
   run(3.65,-11.55,-Math.PI/2,dt,walk,save);
 }
 for(const b of bugs.slice(0,12))console.log('landing',JSON.stringify(b));
 check(!bugs.length,runs+' rooftop jumps '+bugs.length+' incorrect');
 placePlayer(9.5,13.7,-13.4,Math.PI/2);
 p.keys.forward=true;
 for(let j=0;j<230&&pos.x>3.8;j++)p.update(1/30);
 check(feet()>15.38&&pos.x<=3.8&&!p.isBlocked(),"walk up between the two rails");
 p.yaw=-Math.PI/2;
 for(let j=0;j<230&&pos.x<9.2;j++)p.update(1/30);
 check(Math.abs(feet()-12)<.02&&pos.x>=9.2&&!p.isBlocked(),"walk back down to terrace");
 const types={};let parts=0;
 for(const o of cs.objects){
    if(o.userData?.isStair||o.userData?.isFloor)continue;
    const b=cs.getBox(o),mid=b.getCenter(new T.Vector3());
    if(b.isEmpty()||!Number.isFinite(mid.x+mid.z+mid.y))throw Error('invalid shape '+o.name);
    if(!cs.nearby(mid,.4).includes(o))throw Error('index miss '+o.name);
    const others=new Set(cs.nearby(mid,.4));others.delete(o);
    if(!cs.check(mid,.4,1.7,others))throw Error('missed '+o.name+JSON.stringify(mid));
    const k=o.name||'unnamed';types[k]=1+(types[k]||0);
    const joint=o.userData?.movingPart;
    if(joint){
        const z=joint.position.z,r=joint.rotation.z;
        if(k==="Trunk lid")joint.rotation.z=Math.sign(o.position.x)*1.52;
        else joint.position.z-=.4;
        const opened=cs.getBox(o),center=opened.getCenter(new T.Vector3());
        if(center.distanceTo(mid)<.35||!cs.nearby(center,.4).includes(o)||
            !cs.overlappingDoors(center,.4).includes(o))throw Error("moving collider "+k);
        joint.rotation.z=r;joint.position.z=z;
        if(!cs.getBox(o).equals(b))throw Error("closing collider "+k);
        parts++;
    }
 }
 console.log("objects",JSON.stringify(types));
 check(parts===48,"all drawer and lid shapes follow opening and closing");
 check(types.Basin===24&&types['Trunk lid']===24&&types['Sliding drawer']===24,'all bedroom contacts');
 placePlayer(21,11,0,0);p.grounded=false;
 for(let i=0;i<99&&!p.grounded;i++)p.update(1/30);
 check(p.fatalFall>6,'unrelated fatal falls preserved');
 return 'landing and collision checks passed';
}

async ()=>{
const {THREE:T,collisionSystem:cs,scene,player:p,inventory:inv}=__game;
scene.updateMatrixWorld(true);
const assert=(v,m)=>{if(!v)throw Error(m)};
const v=new T.Vector3(),map=cs.cells;
assert(map&&map.size,'collision grid active');
let n=0, hits=0;
function compare(x,y,z,r,h){
 v.set(x,y,z);
 const a=cs.check(v,r,h);
 cs.cells=null;
 const b=cs.check(v,r,h);
 cs.cells=map;
 assert(!!a===!!b,JSON.stringify([x,y,z,r,h,a,b]));
 n++; if(a)hits++;
}
for(let i=0;i<6800;i++)compare(27*Math.sin(i*.071),1.7+[-4,0,4,8,12,15.4,0,0,4][i%9],24*Math.cos(i*.937),[.32,.38,.4,.9][i%4],i%2?1.7:1.8);
console.log("BASE",n,hits,cs.dynamic.length);
for(const o of cs.dynamic){
 const pivot=o.userData.pivot, orig=pivot.rotation.y;
 for(const a of [0,1.35]){
  pivot.rotation.y=orig+a;pivot.updateWorldMatrix(true,true);
  const position=o.getWorldPosition(new T.Vector3());
  for(let i=-4;i<=4;i++)compare(position.x+i*.33,position.y+.32,position.z-i*.18,.38,1.7);
 }
 pivot.rotation.y=orig;pivot.updateWorldMatrix(true,true);
}
console.log("COMPARE",n,hits);
return n;
}

async()=>{
 const {THREE:T,camera,scene,inventory,interactionSystem:use,player:p,placePlayer,ghosts}=__game;
 const {addReadable}=await import('/js/inventory.js');
 const parent=new T.Group();parent.rotation.y=.6;parent.position.set(12,0,-9);scene.add(parent);
 const mesh=new T.Mesh(new T.BoxGeometry(.3,.02,.2),new T.MeshBasicMaterial());parent.add(mesh);
 mesh.position.set(.25,1.2,.31);
 camera.position.set(11,1.7,-8);camera.lookAt(12,1,-9);scene.updateMatrixWorld(true);
 const orig=mesh.position.clone(),q=mesh.quaternion.clone();
 const o={id:'synthetic_note',title:'Folded page',text:'Pickup check',mesh,x:.25,y:1.2,z:.31};
 addReadable(use,parent,o);const trig=use.interactableObjects.at(-1);
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 async function fly(){
  for(let i=0;i<18&&mesh.userData.hhFlying;i++){
   await new Promise(ok=>setTimeout(ok,42));window.nextFrame();
   assert(isFinite(mesh.position.lengthSq()+mesh.quaternion.lengthSq()),'nonfinite interpolation');
  }
  assert(!mesh.userData.hhFlying&&mesh.position.distanceTo(orig)<.001&&mesh.quaternion.angleTo(q)<.001,'bad exit pose');
 }
 document.body.classList.add('playing');
 for (const code of ['KeyQ','KeyE']){
  trig.userData.interact();
  assert(mesh.userData.hhFlying,'no flight');
  await fly();
  assert(inventory.reading&&inventory.mode==='pickup','pickup dialog');
  document.body.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));
  if(code==='KeyQ')await new Promise(ok=>setTimeout(ok,70));
  await fly();
  if(code==='KeyQ')assert(mesh.visible&&use.interactableObjects.includes(trig),'return');
  else assert(inventory.has(o.id)&&!mesh.visible&&!use.interactableObjects.includes(trig),'keep');
 }
 console.log('PICKUP OK');
 placePlayer(30,1.7,0,0);
 const steps=()=>{p.update(1/60);return p.gaitSpeed};
 p.keys.forward=true;const first=steps();for(let i=0;i<24;i++)steps();
 const walk=steps();p.keys.run=true;for(let i=0;i<23;i++)steps();
 const run=steps();p.keys.forward=false;
 assert(first>0&&walk>first&&run>walk&&steps()===0,'movement');
 console.log('PACE',first,walk,run);
 return 'ok';
}

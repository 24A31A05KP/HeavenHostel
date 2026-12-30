async () => {
  const {ghosts, THREE:T}=window.__game;
  const assert=(value, message)=>{ if(!value) throw Error(message); console.log('PASS',message) };
  async function ready(model){
    for(let i=0;i<100 && !model.root.getObjectByName("Nails");i++) await new Promise(ok=>setTimeout(ok,100));
    assert(model.root.getObjectByName("Nails")?.isSkinnedMesh,"v68 mesh loaded");
  }
  const hunter=ghosts.model;
  await ready(hunter);
  const head=hunter.root.getObjectByName("Head");
  const pose=(mood,speed,turn,open)=>{
    const p={mood,speed,run:speed>4,turn,open,calm:speed>4?0:1,look:new T.Vector3(0,1.74,3)};
    for(let i=0;i<46;i++)hunter.update(1/30,p);
  };
  hunter.root.position.set(0,0,0);
  hunter.floorY=0;
  hunter.root.rotation.y=0;
  pose("calm",0,0,.08);
  const eye=hunter.root.getObjectByName("EyeR");
  const dim=eye.material.emissiveIntensity;
  pose("angry",5.1,2.3,.95);
  assert(head.morphTargetInfluences[head.morphTargetDictionary.snarl]>.7,"chase expression");
  assert(eye.material.emissiveIntensity>dim && eye.material.emissiveIntensity<1,"subtle eye change");
  assert(hunter.motion.hem>.25 && Math.abs(hunter.motion.sweep)>.02,"coat moves during pursuit");
  assert(hunter.chain.p.every(p=>Number.isFinite(p.length())),"finite chain simulation");
  pose("calm",0,0,.045);
  assert(hunter.motion.hem<.01 && Math.abs(hunter.motion.sweep)<.01,"coat settles after stopping");
  assert(hunter.motion.snarl<.01,"face relaxes");
  const {openGhostView,closeGhostView}=await import('/js/ghostview.js');
  const v=openGhostView();
  await ready(v.model);
  assert(v.model!==hunter,"independent practice model");
  const wrap=document.getElementById('ghostview');
  const frame=()=>window.nextFrame(performance.now()+20);
  for(const mode of ["patrol","search","chase","still"]){
    const button=wrap.querySelector('[data-pose="'+mode+'"]');
    button.click();frame();
    assert(v.st.pose===mode && button.getAttribute('aria-pressed')==="true","preview "+mode);
  }
  const face=wrap.querySelector('.gv-face');
  face.click();frame();
  assert(v.st.dist<1 && face.textContent==="Body","face zoom");
  face.click();frame();
  assert(v.st.dist>4 && face.textContent==="Face","full figure");
  const bar=wrap.querySelector('.gv-bar').getBoundingClientRect();
  assert(bar.left>=0 && bar.right<=innerWidth && bar.bottom<=innerHeight,"pose controls fit viewport");
  assert(v.renderer.getContext().getError()===0,"WebGL preview rendered");
  closeGhostView();
  assert(!v.open && wrap.style.display==="none","close viewer");
  return "PASS";
}

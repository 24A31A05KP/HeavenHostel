async () => {
 const {state,inventory:a,scene,camera,interactionSystem:use,THREE:T}=__game;
 const {menu}=await import('/js/menu.js');
 const {openPuzzle}=await import('/js/puzzles.js');
 const hints=await import('/js/hint.js');
 const {setMenuMode}=await import('/js/haunted.js');
 const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
 const check=(x,m)=>{if(!x)throw Error(m);console.log('PASS',m)};
 document.body.requestPointerLock=()=>{};
 state.mode='playing';state.session=true;menu.sessionActive=true;menu.hideAll();setMenuMode(false);
 a.flags.add("main_unlocked");a.flags.add("gate_broken");
 const mobile=document.body.classList.contains('touch');
 const press=k=>{for(const t of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(t,{code:'Key'+k,key:k.toLowerCase(),bubbles:true,cancelable:true}))};
 const pause=()=>{
   if(mobile)document.querySelector('#hh-touch .pause').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
   else document.dispatchEvent(new Event('pointerlockchange'));
   check(state.mode==='paused','pause');
 };
 const restart=()=>document.querySelector('#screen-pause [data-act=resume]').click();
 const key=k=>{
  if(!mobile||!a.reading)return press(k);
  const btn=document.querySelector('#hh-pad button[data-g="'+(k==='E'?'keep':'put')+'"]');
  check(btn.offsetHeight>0,'touch action visible');
  btn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
 };
 const advance=async()=>{await wait(620);window.nextFrame();await wait(160);scene.updateMatrixWorld(true)};
 scene.updateMatrixWorld(true);
 const note=use.interactableObjects.find(o=>o.userData.enabled&&o.userData.outline&&Math.abs(o.position.z-9.65)<.01);
 const drawer=use.interactableObjects.find(o=>o.userData.aimTarget?.parent.parent===note.parent).userData.aimTarget;
 const aim=o=>{camera.lookAt(o.getWorldPosition(new T.Vector3()));camera.updateMatrixWorld(true);use.update();check(use.currentObject===o,'aim at '+(o===drawer?'drawer':'note'))};
 camera.position.copy(drawer.parent.localToWorld(new T.Vector3(0,1.24,-1.32)));
 aim(drawer);press('E');await advance();
 camera.position.copy(drawer.parent.localToWorld(new T.Vector3(0,1.24,-.94)));
 aim(note);press('E');pause();restart();await wait(1400);
 check(!a.reading&&!a.readerFlights.size&&use.interactableObjects.includes(note),'pause during pickup returns the original paper');
 for(let cycle=0;cycle<4;cycle++){
  aim(note);press('E');await advance();check(a.mode==='pickup'&&a.reading,'reopen note '+cycle);
  if(cycle===0){pause();restart();await wait(2000)}
  if(cycle===1){key('Q');await advance();pause();restart();await wait(1250)}
  if(cycle===2){pause();document.querySelector('#screen-pause [data-act=to-menu-save]').click();document.querySelector('#btn-continue').click();await wait(200)}
  if(cycle===3)key('E');
  check(!a.reading&&!a.readerBox.classList.contains('on')&&state.mode==='playing','reader dismissed '+cycle);
  check(use.interactableObjects.filter(o=>o===note).length===(cycle===3?0:1),'no missing or duplicate trigger '+cycle);
 }
 check([...a.items].some(i=>i.startsWith('pz_f')),'paper stored');
 openPuzzle('drawer');check(a.mode==='puzzle','puzzle opens');pause();restart();
 check(!a.reading&&!document.getElementById('hh-puz').classList.contains('on'),'puzzle closes independently');
 hints.open();check(document.querySelector('#hh-hint .ask').offsetHeight>0,'hint visible');
 document.querySelector('#hh-hint .go').click();document.querySelector('#hh-hint .go').click();
 check(document.querySelector('#hh-hint .step').textContent.includes('3 of 3'),'advance hints');hints.close();
 return 'DRAWER PASSED'
}

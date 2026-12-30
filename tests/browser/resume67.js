async () => {
 const {state, inventory:a, interactionSystem:use, scene, THREE:T, camera}=window.__game;
 const {addReadable}=await import('/js/inventory.js');
 const {menu}=await import('/js/menu.js');
 const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
 const check=(pass,name)=>{if(!pass)throw Error(name);console.log('PASS',name)};
 document.body.requestPointerLock=()=>{};
 state.mode='playing';state.session=true;menu.sessionActive=true;menu.hideAll();
 const node=new T.Mesh(new T.BoxGeometry(.24,.01,.3),new T.MeshBasicMaterial());
 scene.add(node);node.position.copy(camera.position);node.position.z-=1;
 const id='test_resume_paper';
 addReadable(use,scene,{mesh:node,id,title:'Hostel register',text:'Read again',x:node.position.x,y:node.position.y,z:node.position.z});
 const paper=use.interactableObjects.at(-1);
 const press=k=>{for(const type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code:'Key'+k,key:k.toLowerCase(),bubbles:true,cancelable:true}))};
 const visible=()=>a.readerBox.classList.contains('on');
 const finish=async()=>{await wait(525);if(node.userData.hhFlying&&window.nextFrame)window.nextFrame();await wait(20)};
 const take=async()=>{check(use.interactableObjects.includes(paper),'paper available');use.currentObject=paper;press('E');await finish();check(a.reading&&a.mode==='pickup'&&visible(),'E opens note')};
 const pause=(event='pointerlockchange')=>document.dispatchEvent(new Event(event));
 const resume=()=>document.querySelector('#screen-pause [data-act=resume]').click();
 const closed=()=>!visible()&&!a.reading&&!a.current&&!a.mode;
 await take();pause();resume();await wait(110);
 console.log('RESUME',state.mode,a.mode,a.reading,visible(),a.current?.title);
 if(visible()){press('Q');console.log('AFTER Q',visible());press('E');console.log('AFTER E',visible())}
 check(state.mode==='playing'&&closed(),'pause and resume dismiss the unkept paper');
 await finish();check(!a.has(id)&&node.visible,'pause returns paper without adding it');
 await take();press('Q');pause();resume();await finish();check(closed()&&!a.has(id)&&node.visible,'Q followed by immediate pause restores the paper');
 await take();pause('pointerlockerror');resume();await finish();check(closed()&&node.visible,'pointer lock failure returns the paper');
 await take();press('E');check(a.has(id)&&closed()&&!node.visible,'E keeps paper after multiple resumes');
 press('B');document.querySelector('#hh-reader .files button').click();check(a.mode==='view','read saved paper');
 pause();resume();check(closed()&&a.has(id),'pause while rereading closes the bag without losing the paper');
 press('B');document.querySelector('#hh-reader .files button').click();press('Q');check(a.mode==='bag','Q returns to bag');press('Q');check(closed(),'Q closes bag');
 return 'RESUME PASSED'
}

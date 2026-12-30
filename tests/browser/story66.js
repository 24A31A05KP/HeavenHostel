async()=>{
const {inventory:a,scene,player,renderer,camera}=window.__game;
const {theCase,newCase,roomName}=await import('/js/gen.js');
const {ALL,story}=await import('/js/story.js');
const {hintLines}=await import('/js/hint.js');
const {frameHooks,updateHaunted,setMenuMode}=await import('/js/haunted.js');
const assert=(b,m)=>{if(!b)throw Error(m)};
const items=[['names'],['cipher','postcard'],['bookNote'],['card1','card2'],['stations','draft'],['k1','k2'],['cheese'],['handle'],['cellarNote'],['d1','d2','d3']];
let checks=0;
for(let i=0;i<30;i++){
 newCase();const c=theCase();a.flags.clear();a.items.clear();
 a.flags.add('main_unlocked');a.flags.add('gate_broken');a.items.add('cellar_key');
 const find=k=>{
  const room=roomName(c.rooms[k]),h=hintLines();
  assert(h.length===3&&h.every(t=>!t.includes(room)&&!/(floor|room [0-9]|north|south|east|west|terrace|reception)/i.test(t)),[k,room,h].join(' '));
  assert(new Set(h).size===3,'distinct hints');
  a.items.add(['cheese','handle'].includes(k)?k:'pz_'+c.rooms[k]); checks++;
 };
 find('ramuNote');
 for(const [j,id] of ALL.entries()){
   assert(story.next()===id,id);
   for(const k of items[j])find(k);
   assert(!hintLines()[2].includes('desk drawer'),id);
   a.flags.add('pz_'+id);
 }
 assert(hintLines()[0].includes('ten puzzles'),'letter');
}
console.log('HINTS',checks);
assert(!performance.getEntriesByType("resource").some(e=>e.name.includes('scary_ghost.glb')),'premature finale');
setMenuMode(false);
a.flags.add("letter_found");
for(let i=0;i<3;i++)updateHaunted(i*.03,.03,camera,true);
for(let i=0;i<60&&!performance.getEntriesByType("resource").some(e=>e.name.includes('scary_ghost.glb'));i++)await new Promise(ok=>setTimeout(ok,200));
assert(performance.getEntriesByType("resource").filter(e=>e.name.includes('scary_ghost.glb')).length===1,'ending load');
console.log('FINALE READY');
return 'ok'
}

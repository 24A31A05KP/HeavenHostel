import assert from 'node:assert/strict';
import {localTurn} from '../frontend/js/route66.js';
assert.equal(localTurn(0,0,3,0,()=>false),null);
assert.equal(localTurn(0,0,0,0,()=>true),null);
for(const s of [-1,1]){
    const clear=(x,z)=>!(s*x>.5&&s*x<1.55&&Math.abs(z)<.87);
    let x=0,z=0;
    for(let n=0;n<15&&Math.hypot(2.8*s-x,z)>.32;n++){
        const q=localTurn(x,z,2.8*s,0,clear);
        assert.ok(q);
        for(let k=0;k<=100;k++)assert.ok(clear(x+(q.x-x)*k/100,z+(q.z-z)*k/100));
        ({x,z}=q);
    }
    assert.ok(Math.hypot(2.8*s-x,z)<.32);
}
console.log("Passed blocked, stationary and mirrored furniture routes");
// A narrow rail sits between adjacent walkable cells.
const clear=(x,z)=>!(x>.07&&x<.28&&Math.abs(z)<.5);
const turn=localTurn(0,0,1.75,0,clear);
assert.ok(turn && Math.abs(turn.z)>=.5);
const end=localTurn(turn.x,turn.z,1.75,0,clear);
assert.ok(end && Math.hypot(end.x-1.75,end.z)<.01);
for(const [from,to] of [[{x:0,z:0},turn],[turn,end]]){
    for(let i=0;i<=100;i++)assert.ok(clear(from.x+(to.x-from.x)*i/100,from.z+(to.z-from.z)*i/100));
}
console.log("Passed route around a thin rail");

import assert from "node:assert/strict";
import {voiceField} from "../frontend/js/ramuAudio.js";
const ear={x:0,y:1.7,z:0,rx:1,rz:0,feet:0};
const at=(x,z,floor=0)=>({x,z,floor,y:1.7+floor});
const point=at(-3,-1);
const line=(barrier={},listener=ear,phone=false)=>voiceField("line",point,listener,barrier,phone);
const clear=line(),door=line({door:1}),wall=line({walls:1});
assert.ok(clear.pan<-.8&&line({},{...ear,rx:-1}).pan>.8);
assert.ok(Math.abs(line({},ear,true).pan)<Math.abs(clear.pan));
assert.ok(wall.gain<door.gain&&door.gain<clear.gain&&door.cutoff<clear.cutoff);
assert.ok(line({walls:1,door:1}).cutoff<wall.cutoff);
assert.ok(line({},{...ear,hidden:true}).cutoff<clear.cutoff);
assert.ok(voiceField("line",at(0,3),ear).cutoff<voiceField("line",at(0,-3),ear).cutoff);
assert.ok(voiceField("line",at(0,0,4),ear).gain<voiceField("line",at(0,-4),ear).gain);
assert.equal(voiceField("breath",at(0,-9),ear).gain,0);
assert.ok(voiceField("breath",at(0,-9),ear,{},false,true).gain>0);
for(const kind of ["line","breath","growl","warning"]){
    let last=1;
    for(let d=0;d<=28;d+=.05){
        const f=voiceField(kind,at(0,-d),ear);
        assert.ok(f.gain<=last&&f.gain>=0&&Number.isFinite(f.pan));
        last=f.gain;
    }
    assert.equal(last,0);
}
console.log("PASS voice direction, distance, barriers, hiding and phone mix");

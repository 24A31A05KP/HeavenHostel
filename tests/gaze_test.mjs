import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Gaze, eyelid} from "../frontend/js/gaze.js";

assert.equal(eyelid(0),0);
assert.equal(eyelid(.08),1);
assert.equal(eyelid(.25),0);
const g=new Gaze(()=>.5);
const look=(target,n=20)=>{ for(let i=0;i<n;i++) g.step(1/60,target); };
look({x:0,y:0,z:.3});
assert.ok(g.left.yaw>0 && g.right.yaw<0);
const closeAngle=g.left.yaw;
look({x:0,y:0,z:3});
assert.ok(g.left.yaw<closeAngle/5);
look({x:3,y:4,z:1});
for(const e of [g.left,g.right]) {
    assert.ok(e.yaw>.45 && e.yaw<=.46);
    assert.ok(e.pitch>=-.32 && e.pitch<-.31);
}
look({x:-3,y:-4,z:1});
assert.ok(g.left.yaw<-.45 && g.right.yaw<-.45);
g.next=0;
g.step(.04,null);
assert.ok(g.left.blink>g.right.blink);
g.step(.04,null);
assert.equal(g.left.blink,1);
assert.equal(g.right.blink,1);
const paused=JSON.stringify(g);
g.step(0,null);
assert.equal(JSON.stringify(g),paused);
look(null,60);
assert.equal(g.left.blink,0);
assert.equal(g.right.blink,0);
assert.ok(Math.abs(g.right.yaw)<.001);

const glb=readFileSync(new URL("../frontend/assets/models/ramu_v68.glb",import.meta.url));
assert.equal(glb.readUInt32LE(8),glb.length);
const model=JSON.parse(glb.toString("utf8",20,20+glb.readUInt32LE(12)));
for(const name of ["InnerBody","Hair","Shirt","Undershirt","UniformTrim","Trousers","EyeL","EyeR"]) {
    const node=model.nodes.find(n=>n.name===name);
    assert.ok(node && node.skin!=null,name);
    for(const p of model.meshes[node.mesh].primitives) {
        const m=model.materials[p.material];
        assert.equal(m.alphaMode??"OPAQUE","OPAQUE",name);
        assert.ok(p.attributes.JOINTS_0!=null && p.attributes.WEIGHTS_0!=null,name);
    }
}
console.log("Eye motion, blinking and opaque skinned geometry passed.");
for (const name of ["Undershirt","Shirt"]) {
    const prim=model.meshes.find(mesh=>mesh.name===name).primitives[0];
    const mat=model.materials[prim.material];
    const tex=model.textures[mat.pbrMetallicRoughness.baseColorTexture.index];
    assert.ok(model.images[tex.source].bufferView!=null);
    for (const key of ["TEXCOORD_0","NORMAL","WEIGHTS_0","JOINTS_0"]) {
        assert.equal(model.accessors[prim.attributes[key]].count,model.accessors[prim.attributes.POSITION].count);
    }
}
console.log("Both Midnight Roll Call layers have embedded textures and matching vertex counts.");

const nails=model.nodes.find(n=>n.name==="Nails");
assert.equal(nails.skin,0);
const head=model.meshes.find(m=>m.name==="Head").primitives[0];
const delta=model.accessors[head.targets[0].POSITION];
const view=model.bufferViews[delta.bufferView];
const start=28+glb.readUInt32LE(12)+(view.byteOffset||0)+(delta.byteOffset||0);
const drop=i=>glb.readFloatLE(start+i*(view.byteStride||12)+4);
// Centre vertices either side of the v68 mouth seam, in metres.
assert.ok(drop(2648)>-.001 && drop(2351)<-.02,"upper lip stays above the moving jaw");
console.log("Fingernail skin and lip separation passed.");

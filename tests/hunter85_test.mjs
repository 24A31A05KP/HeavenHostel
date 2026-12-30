import assert from "node:assert/strict";
import {slabCount,withinView,soundReach} from "../frontend/js/awareness.js";
import {plantLeg,flightHeight} from "../frontend/js/ramuMotion.js";
import {guardLinks} from "../frontend/js/chainContact.js";
import {voiceField} from "../frontend/js/ramuAudio.js";
import {CHAIN_SURFACES} from "../frontend/js/audio.js";
import {treadY} from "../frontend/js/cellarlayout.js";
import {roofTreadY} from "../frontend/js/layout.js";
const point=(x,y,z)=>({x,y,z});
for(const sign of [-1,1]){
    const a=point(2,1.7,sign*6.85),b=point(2,5.7,-sign*6.85);
    assert.equal(slabCount(a,b),0);assert.equal(slabCount(b,a),0);
    assert.equal(slabCount(a,point(2,9.7,sign*9)),2);
}
assert.equal(slabCount(point(1,1.6,-7),point(1,5.7,-7)),1);
assert(!withinView(0,0,0,-8,2,165,25));
assert(withinView(Math.PI,0,0,-8,2,165,25));
assert(!withinView(0,0,8,1,2,165,25));
assert(soundReach(16,1,1,1,1)<soundReach(16,1,1,1,0));
for(const f of [
    {kind:"roof",origin:8.89,run:-.27,rise:.2,n:17,base:12},
    {kind:"cellar",origin:-5.5,run:.3,rise:-4/24,n:24,base:0},
    {kind:"spiral",radius:1.5,run:Math.PI*1.5/8,rise:12/44,n:44,base:0}
]){
    for(let j=0;j<f.n;j++){
        const a=(j-43)*Math.PI/8;
        f.index=j+1;
        const x=f.kind==="spiral"?-20.5+1.5*Math.cos(a):f.origin+f.run*(j+.5);
        const z=f.kind==="spiral"?12+1.5*Math.sin(a):0;
        const goal=f.kind==="roof"?roofTreadY(x):f.kind==="cellar"?treadY(x):(j+1)*12/44;
        assert(Math.abs(flightHeight(f,x,z)-goal)<1e-5);
        for(const direction of [-1,1])for(const side of [0,1]){
            const step=plantLeg(side,{...f,direction},{x,z},goal+.86);
            assert(Object.values(step).every(Number.isFinite));
            assert(step.knee>0&&step.knee<Math.PI);
        }
    }
}
const box={min:point(-.1,0,-1),max:point(.1,2,1)};
const obstacle={userData:{}},list=[obstacle];
const cs={cells:true,nearby:()=>list,getBox:()=>box,leaf:()=>null};
for(const sign of [-1,1]){
    const anchor=point(sign*.15,.2,0);
    const links=[anchor,point(sign*.05,.2,0)],old=links.map(p=>({...p}));
    guardLinks(cs,links,old,anchor,[]);
    assert(links[1].x*sign>=.125);assert.equal(old[1].x,links[1].x);
}
const source={x:0,y:5.7,z:2,floor:4},listener={x:0,y:1.7,z:0,rx:1,rz:0,feet:0};
const field=barrier=>voiceField("line",source,listener,barrier);
assert(field({slabs:0}).gain>field({slabs:1}).gain);
assert(field({door:2}).cutoff<field({door:1}).cutoff);
assert.equal(new Set(Object.values(CHAIN_SURFACES).map(s=>s.rate)).size,5);
console.log("PASS sight, 85 tread centres, bidirectional leg poses, chain contacts and sound filtering");

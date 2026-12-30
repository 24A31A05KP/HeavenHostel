import assert from "node:assert/strict";
import { EncounterMemory, personality, smooth, stairLeg, tread } from "../frontend/js/ramuMotion.js";
import { searchRoute, spotId } from "../frontend/js/pursuit.js";

const EPS = 1e-6;
for (const base of [0,4,8]) {
    assert.equal(tread(base,3),base);
    assert.equal(tread(base,-3),base+4);
    for (let i=0;i<20;i++) {
        const z=2.375-0.25*i;
        assert.ok(Math.abs(tread(base,z)-base-0.2*(i+1))<EPS);
        for (const dir of [-1,1]) {
            const stance=dir<0?i%2:(19-i)%2;
            const hip=base+(2.5-z)*0.8+0.86;
            const a=stairLeg(stance,base,z,dir,hip);
            assert.ok(Math.abs(a.target-tread(base,z))<EPS);
            assert.ok(Math.abs(a.hip+a.knee+a.ankle)<EPS);
            assert.ok(a.knee>0 && a.knee<Math.PI);
            const b=stairLeg(1-stance,base,z,dir,hip);
            assert.ok(b.target>a.target);
        }
    }
}
assert.equal(personality("chase",null,0),"angry");
assert.equal(personality("search",null,3),"frustrated");
assert.equal(personality("search",{},0),"intent");
assert.equal(personality("patrol",null,0),"calm");
assert.equal(personality("suspicious",null,0),"alert");
assert.ok(Math.abs(smooth(smooth(0,1,5,1/60),1,5,1/60)-smooth(0,1,5,1/30))<EPS);

const mem=new EncounterMemory();
const c={x:0,z:0}, spot=x=>({fl:0,exit:{x,z:0},pos:{x,z:1}});
const known=spot(5), fresh=spot(3);
const route = t => searchRoute(c,0,null,[fresh,known],[],1,()=>0,()=>0.5,mem,t);
assert.equal(route(1)[1].spot,fresh);
mem.witness(spotId(known),2);
mem.witness(spotId(known),5);
assert.equal(route(7)[1].spot,known);
assert.equal(route(200)[1].spot,fresh);
assert.equal(mem.weight(spotId({...known,fl:1}),5),0);
const trail={vx:5,vz:0,time:70};
mem.lost(c,0,trail,71);
assert.equal(mem.bias(c,0,72).vx,1);
assert.equal(mem.bias(c,1,72).vx,0);
assert.equal(mem.bias(c,0,225).vx,0);
assert.equal(new EncounterMemory().weight(spotId(known),6),0);
console.log("Ramu movement, tread placement, moods and memory passed");

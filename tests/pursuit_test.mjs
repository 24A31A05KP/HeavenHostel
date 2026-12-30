import assert from "node:assert/strict";
import { Trail, searchRoute } from "../frontend/js/pursuit.js";

const start = {x:0, y:5.7, z:-8};
const here = {...start, x:0.9};
const trail = new Trail();
trail.observe(start, 0);
assert.equal(trail.lead(start, 9, "normal"), start);
trail.observe(here, 0.1);
assert.equal(trail.lead(here, 2.5, "nightmare"), here);
for (const [level, max] of [["easy",0.65], ["normal",1.15], ["nightmare",1.65]]) {
    const target = trail.lead(here, 15, level);
    assert.ok(target.x > here.x && target.x <= here.x + max);
    assert.equal(target.z, here.z);
}

const spot = x => ({exit:{x, z:-8}, fl:1});
const ahead = spot(6), behind = spot(-3), locked = {...spot(2), anchor:{locked:true}};
const rooms = [{type:"room", x:1, z:-10, fl:1, locked:true}, {type:"room", x:2, z:-11, fl:2}];
const route = searchRoute(here, 1, trail, [behind,ahead,locked,spot(20),{...spot(1),fl:2}],
    rooms, 1, () => 0, () => 0.5);
assert.deepEqual(route[0], {kind:"point",x:0.9,z:-8,fl:1});
assert.deepEqual(route.slice(1).map(t => t.spot), [ahead, behind]);
locked.anchor.locked = false;
assert.equal(searchRoute(here,1,null,[locked],[],1,()=>0)[1].spot,locked);
assert.equal(searchRoute(here,1,null,[ahead],[],0,()=>0).length,1);
assert.equal(searchRoute(here,1,null,Array.from({length:10},(_,i)=>spot(i)),[],1,()=>0).length,5);
const repeated = spot(2);
assert.equal(searchRoute(here,1,null,[repeated,spot(3)],[],1,s=>s===repeated?2:0,()=>0)[1].spot.exit.x,3);
trail.observe(start, 1);
assert.equal(trail.vx,0);
trail.observe({...start,x:5},1.1);
assert.equal(trail.vx,0);
trail.observe({...start,x:5.8,y:9.7},1.2);
assert.equal(trail.vx,0);
console.log("Pursuit and search tests passed");

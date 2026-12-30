import assert from 'node:assert/strict';
import {Stamina,SPRINT_METRES,RESTART} from '../frontend/js/stamina.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+" != "+b);
close(SPRINT_METRES,57.75);
for (const fps of [30,60,120])for(const speed of [9,9*.82])for(const stairs of [true,false]){
    const s=new Stamina();
    const dt=1/fps;
    for(let i=0;i<fps;i++)s.step(dt,0,true,stairs);
    close(s.level,1);
    let travelled=0;
    while(!s.tired&&travelled<70){
        s.step(dt,speed*dt,true,stairs);
        travelled+=speed*dt;
    }
    close(s.level,0);
    assert.ok(Math.abs(travelled-SPRINT_METRES/(stairs?1.35:1))<speed*dt+1e-5);
    for(let i=0;i<fps*2;i++)s.step(dt,5*dt,false,false);
    close(s.level,.23);
    assert.ok(s.tired);
    const loaded=new Stamina();
    loaded.reset(JSON.parse(JSON.stringify(s.snapshot())));
    assert.deepEqual(loaded.snapshot(),s.snapshot());
    for(let i=0;i<fps/2;i++)loaded.step(dt,5*dt,false,false);
    assert.ok(loaded.level>=RESTART&&!loaded.tired);
    for(let i=0;i<fps*3;i++)loaded.step(dt,0,false,false);
    close(loaded.level,1);
    loaded.reset({level:.1,rest:.2});loaded.reset(undefined);
    close(loaded.level,1);
}
console.log('PASS distance, blocked movement, stairs, walking and idle recovery, reload and legacy saves');

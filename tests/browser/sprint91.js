async()=>{
    const {player:p,ghosts:g,scene,placePlayer,inventory,camera}=__game;
    const at=g.model.root.position;
    for(const difficulty of ['easy','normal','nightmare']){
        g.setDifficulty(difficulty);
        g.reset(true);
        inventory.flags.add('main_unlocked');
        placePlayer(-5,1.7,-7.08,-Math.PI/2);
        camera.position.copy(p.pos);
        g.visible=true;g.model.setVisible(true);g.fl=0;g.gy=g.model.floorY=0;
        at.set(-10,0,-7.08);g.model.root.rotation.y=g.yaw=Math.PI/2;
        g.model.chain.reset(g.model.handPos(g.hand));g.model.eyePos(g.eye);
        g.mercy=g.losT=g.pause=g.speed=0;g.clock=10;g.curNode=null;
        g.state="patrol";
        scene.updateMatrixWorld(true);
        p.stamina.reset({level:.13});
        p.keys.forward=p.keys.run=true;
        let sprint=false,exhausted=false,walk=false;
        for(let i=0;i<45;i++){
            const x=p.pos.x;
            p.update(1/30);
            g.update(1/30,g.clock);
            if(g.kill)throw Error('unexpected early grab on '+difficulty);
            if(g.state==='chase'&&p.running)sprint=true;
            if(p.stamina.tired){
                exhausted=true;
                if(!p.running&&p.pos.x>x)walk=true;
            }
        }
        p.keys.forward=p.keys.run=false;
        if(!sprint||!exhausted||!walk||at.x<=-9.9||g.state!=='chase')throw Error(JSON.stringify({difficulty,sprint,exhausted,walk,at,state:g.state}));
        console.log('PASS',difficulty,'chase continues while player changes to walk');
    }
    return 'sprint in pursuit passed';
}

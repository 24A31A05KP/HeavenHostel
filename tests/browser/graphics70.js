async () => {
    const {scene,THREE:T,camera,renderer,drawWorld,placePlayer,inventory,collisionSystem:cs}=window.__game;
    const {zoneOf,updateHaunted,setMenuMode,_internal}=await import("/js/haunted.js");
    const {floorLight}=await import("/js/night70.js");
    const {ENTRANCE:E}=await import("/js/mystery.js");
    const {settings}=await import("/js/menu.js");
    const {TUNNEL,JUNC,ROOM_A,ROOM_B}=await import("/js/cellarlayout.js");
    const check=(v,label)=>{if(!v)throw Error(label);console.log("PASS",label)};
    setMenuMode(false);
    inventory.flags.add("main_unlocked");
    const mobile=document.body.classList.contains("touch");
    const shrubs=scene.getObjectByName("Understory");
    check(scene.userData.forest.includes(shrubs),"foliage follows quality");
    check(shrubs.geometry.attributes.position.count/3 < (mobile?3200:9300),"foliage triangle budget");
    const light=floorLight(mobile);
    check(light.userData.rooms===24 && light.userData.beds>48,"24 furnished rooms in atlas");
    check(light.image.width===(mobile?256:384) && light.image.height===(mobile?1008:1512),"atlas resolution");
    check(scene.getObjectByName("Moonlit sky") && !renderer.shadowMap.enabled,"sky and static shading");
    for(const [x,z] of [[1,TUNNEL.z],[14.5,TUNNEL.z],[19,TUNNEL.z],[JUNC.x0+1,TUNNEL.z],
        [ROOM_A.cx,ROOM_A.cz],[ROOM_B.x0+1,ROOM_B.z0+1]]){
        check(zoneOf(new T.Vector3(x,-2.3,z))==="U","cellar light "+x);
    }
    check(zoneOf(new T.Vector3(19,1.7,TUNNEL.z))==="Y","daylight side of cellar ceiling");
    check(zoneOf(new T.Vector3(-20,-4.3,0))==="M","secret room");
    check(!_internal.anim.bulbs.some(b=>b.pos && b.pos.y>0 && b.pos.x>E.x0 && b.pos.x<E.x1 &&
        b.pos.z>E.z0 && b.pos.z<E.z1),"no light floating above the closed hatch");
    const hole=cs.holes.find(h=>h.x0===E.x0 && h.z1===E.z1);
    check(hole && !hole.on,"hidden entrance covered");
    const gl=renderer.getContext();
    const shot=(lab,x,y,z,u,v,w)=>{
        placePlayer(x,y,z,0);camera.position.set(x,y,z);camera.lookAt(u,v,w);
        camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
        for(let i=0;i<56;i++)updateHaunted(i*.04,.04,camera,true);
        drawWorld();
        const n=renderer.info.render.calls;
        console.log("DRAW",lab,n,renderer.info.render.triangles);
        check(n>8 && renderer.info.programs.every(p=>p.diagnostics?.runnable!==false) &&
            gl.getError()===gl.NO_ERROR,"WebGL "+lab);
        return n;
    };
    const quality=q=>document.querySelector('#set-quality [data-q="'+q+'"]').click();
    const before=settings.quality;
    quality("low");
    check(!shrubs.visible && renderer.getPixelRatio()>=1 && renderer.getPixelRatio()<=1.5,"low quality");
    shot("room",10.8,1.7,-11.7,14.2,1.35,-16);
    quality("medium");check(shrubs.visible,"medium quality");
    shot("gate",-15.7,1.7,-5,-18.9,1.55,-5);
    shot("cellar",27.1,-2.3,15.1,30.3,-2.27,18.1);
    quality("high");check(shrubs.visible,"high quality");
    check(shot("secret",-20,-4.3,-2.52,-20,-4.88,1.4)<200,"surface culling below graveyard");
    shot("corridor",-6.6,5.67,-7.45,2.3,4.98,-8.42);
    check(floorLight(mobile)===light,"atlas reused across settings");
    quality(before);
    return "graphics passed";
}

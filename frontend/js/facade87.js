// Borrow the renderer only during the draw. The player view, time and controls stay frozen.
import * as T from "./vendor/three.module.js";
export function facade(scene,camera,drawWorld){
    const moon=new T.DirectionalLight(0x91bedd,1.24), porch=new T.PointLight(0xff602f,35,14);
    moon.position.set(14,12,-18);porch.position.set(19,4,.4);
    scene.add(moon,porch);moon.visible=porch.visible=false;
    const pos=new T.Vector3(),quat=new T.Quaternion();
    let last=-1,view="";
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    return (t,screen,dirty)=>{
        if(!dirty&&screen===view&&(screen==="pause"||t-last<(reduced.matches?1:.06)))return;
        last=t;view=screen;
        const s=reduced.matches?0:t*.155;
        const fov=camera.fov, fog=scene.fog?.density;
        pos.copy(camera.position);quat.copy(camera.quaternion);
        const lamps=[];
        for(const child of camera.children)if(child.isLight&&child.visible){lamps.push(child);child.visible=false}
        try{
            moon.visible=porch.visible=true;
            porch.intensity=30+3*Math.sin(3*s)+1.5*Math.sin(8*s);
            if(fog)scene.fog.density=.022;
            const wide=camera.aspect>1.15;
            camera.position.set(35.5+1.4*Math.cos(s),5.05+.48*Math.sin(.7*s),-2.3+2.4*Math.sin(s));
            camera.fov=wide?51:65;
            camera.lookAt(15,wide?5.6:4.3,wide?5.7:0);camera.updateProjectionMatrix();
            drawWorld();
        }finally{
            moon.visible=porch.visible=false;
            for(const light of lamps)light.visible=true;
            camera.position.copy(pos);camera.quaternion.copy(quat);camera.fov=fov;
            camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
            if(fog)scene.fog.density=fog;
        }
    };
}

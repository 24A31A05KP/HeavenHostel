// Paste this expression into the browser console on a fresh title screen.
// It casts real view rays through each room's desk and restores the camera.
(() => {
    const {scene, camera, interactionSystem: use} = window.__game;
    const start = camera.position.clone(), facing = camera.quaternion.clone();
    const targets = use.interactableObjects.filter(o => o.userData.aimTarget && !o.userData.aimTarget.userData.restAction);
    const aim = (o, x, y, z) => {
        camera.lookAt(o.localToWorld(start.clone().set(x,y,z)));
        camera.updateMatrixWorld(true);
        use.update();
        return use.currentObject;
    };
    scene.updateMatrixWorld(true);
    const check = (ok, label, n) => {
        if (!ok) throw new Error("Desk " + n + " failed " + label);
    };
    try {
        check(targets.length === 24, "room count", "all");
        targets.forEach((top,i) => {
            const drawer = top.userData.aimTarget;
            camera.position.copy(drawer.parent.localToWorld(start.clone().set(0,1.24,-1.32)));
            check(aim(drawer,0,0,0)===drawer, "front", i);
            check(aim(top,.22,0,0)===drawer, "top", i);
            check(use.crosshair.classList.contains("drawer-aim"), "reticle", i);
            check(aim(top,0,2.3,1.6)!==drawer, "wall", i);
            check(!use.crosshair.classList.contains("drawer-aim"), "clear reticle", i);
            check(aim(top,-.18,-6,0)!==drawer, "under desk", i);
            camera.position.copy(drawer.parent.localToWorld(start.clone().set(0,1.24,1.22)));
            check(aim(drawer,0,0,0)!==drawer, "through wall", i);
        });
        return targets.length + " desks passed";
    } finally {
        camera.position.copy(start);
        camera.quaternion.copy(facing);
        camera.updateMatrixWorld(true);
        use.hide();
    }
})()

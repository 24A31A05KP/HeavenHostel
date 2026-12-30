// Run in the browser console on a freshly loaded v59 or v60 title screen.
(() => {
    const {scene, camera, renderer, drawWorld, interactionSystem, state} = window.__game;
    if (state.session || state.mode !== "menu") throw Error("Reload and stay on the title screen.");
    const position = camera.position.clone(), rotation = camera.rotation.clone();
    const doors = interactionSystem.interactableObjects
        .filter(o => o.userData.pivot && /^(?:\d{3}|the main door)$/.test(o.userData.roomNumber))
        .map(o => [o.parent, o.parent.rotation.y]);
    const draw = drawWorld || (() => renderer.render(scene, camera));
    const results = [];
    function check(view, x, y, z, yaw, pitch=0) {
        camera.position.set(x, y, z);
        camera.rotation.set(pitch, yaw, 0, "YXZ");
        draw();
        const {calls, triangles} = renderer.info.render;
        if (view) results.push({view, calls, triangles});
    }
    try {
        const halfPi = Math.PI / 2;
        check(null, 38, 1.7, 0, halfPi);
        check("Gate", 38, 1.7, 0, halfPi);
        check("Yard", 20, 1.7, 0, halfPi);
        check("Garden", 0, 1.7, 1, 0);
        check("Hall", 9, 5.7, -7, halfPi);
        check("Room 204", 10.5, 5.7, -12, 0);
        check("Roof", -12, 13.7, 0, -1.57, -0.45);
        check("Cellar", 3, -2.3, 16, -halfPi);
        for (const [pivot] of doors) pivot.rotation.y = 1.5;
        check("Entrance with doors open", 18, 1.7, 0, halfPi);
        check("Open room", 10.5, 5.7, -7, 0);
    } finally {
        for (const [pivot, angle] of doors) pivot.rotation.y = angle;
        camera.position.copy(position);
        camera.rotation.copy(rotation);
        draw();
    }
    console.table(results);
    return results;
})();

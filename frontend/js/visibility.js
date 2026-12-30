// v60. Project a mesh's world bounds onto solid wall and floor planes.
// Only skip a draw if the whole projection fits, missing every opening.
// This pass runs after Three updates matrices and before building its render list.
import * as THREE from "./vendor/three.module.js";

import { HOLE } from "./cellarlayout.js";
import { updateForest } from "./forest.js";

const axes = ["x", "y", "z"];
const margin = 0.015;

// Coplanar boxes form a rectangle with holes. Compute the uncovered strips
// once at startup, then only when a door leaves or reaches its closed pose.
function rebuild(plane) {
    const rects = plane.parts.filter(p => !p.door || p.closed);
    plane.active = rects.length > 0;
    if (!plane.active) return;
    const cuts = [...new Set(rects.flatMap(r => [r.left, r.right]))].sort((a,b) => a-b);
    plane.left = cuts[0];
    plane.right = cuts[cuts.length - 1];
    plane.bottom = Math.min(...rects.map(r => r.bottom));
    plane.top = Math.max(...rects.map(r => r.top));
    plane.holes = [];
    for (let i = 1; i < cuts.length; i++) {
        const left = cuts[i-1], right = cuts[i];
        const spans = rects.filter(r => r.left <= left && r.right >= right)
            .sort((a,b) => a.bottom - b.bottom);
        let y = plane.bottom;
        for (const r of spans) {
            if (r.bottom > y + 1e-7) plane.holes.push({left,right,bottom:y,top:r.bottom});
            y = Math.max(y, r.top);
        }
        if (plane.top > y + 1e-7) plane.holes.push({left,right,bottom:y,top:plane.top});
    }
}

function covered(p, b, eye) {
    const a = p.axis, d = p.at - eye[a];
    // The box must be entirely on the far side.
    if (d > 0 ? b.min[a] <= p.at + margin : b.max[a] >= p.at - margin) return false;
    const s = d / (b.min[a] - eye[a]), t = d / (b.max[a] - eye[a]);
    const u = p.u, v = p.v;
    const x0 = b.min[u] - eye[u], x1 = b.max[u] - eye[u];
    const left = eye[u] + Math.min(x0*s, x0*t) - margin;
    const right = eye[u] + Math.max(x1*s, x1*t) + margin;
    if (left < p.left || right > p.right) return false;
    const y0 = b.min[v] - eye[v], y1 = b.max[v] - eye[v];
    const bottom = eye[v] + Math.min(y0*s, y0*t) - margin;
    const top = eye[v] + Math.max(y1*s, y1*t) + margin;
    if (bottom < p.bottom || top > p.top) return false;
    for (const hole of p.holes) {
        if (right >= hole.left && left <= hole.right && top >= hole.bottom && bottom <= hole.top) return false;
    }
    return true;
}

export function worldRenderer(scene, camera, renderer) {
    const planes = new Map(), doors = [], entries = [], hidden = [], active = [];
    const eye = new THREE.Vector3(), frustum = new THREE.Frustum(), matrix = new THREE.Matrix4();
    scene.updateMatrixWorld(true);
    // The outdoor surface is one-sided. It can hide cellar geometry only
    // from above. The garden and graveyard gaps are absent from its quads.
    const terrain = {axis:"y", at:0, u:"x", v:"z", half:0, parts:[]};
    scene.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled ||
            !o.geometry.attributes.position || o.material.depthTest === false || o.material.isShaderMaterial) return;
        const g = o.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        const box = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
        entries.push({o, box, transform:o.matrixWorld.clone(), g, version:g.attributes.position.version});
        if (o.userData.terrain) {
            terrain.at = box.max.y;
            terrain.parts.push({left:box.min.x, right:box.max.x, bottom:box.min.z, top:box.max.z});
        }
        const axis = o.userData.solidAxis || (o.userData.isFloor ? 'y' : null);
        if (!axis || !o.visible || g.type !== 'BoxGeometry') return;
        const at = (box.min[axis] + box.max[axis]) / 2;
        const key = axis + at.toFixed(5);
        const [u, v] = axes.filter(x => x !== axis);
        if (!planes.has(key)) planes.set(key, {axis, at, u, v, parts:[], half:0});
        const plane = planes.get(key);
        plane.half = Math.max(plane.half, (box.max[axis] - box.min[axis]) / 2);
        const part = {left:box.min[u], right:box.max[u], bottom:box.min[v], top:box.max[v],
            door:o.userData.pivot ? o : null, closed:false};
        if (part.door) doors.push({part,plane});
        plane.parts.push(part);
    });
    rebuild(terrain);
    if (terrain.active) {
        // The Room 106 opening is a fragment-shader cut in the terrain.
        terrain.holes.push({left:HOLE.x0, right:HOLE.x1, bottom:HOLE.z0, top:HOLE.z1});
    }
    for (const p of planes.values()) rebuild(p);
    const previous = scene.onBeforeRender;
    function prepare() {
        for (const {part,plane} of doors) {
            const door = part.door;
            const closed = door.visible && door.parent.visible && Math.abs(door.parent.rotation.y) < 1e-7;
            if (part.closed !== closed) { part.closed = closed; rebuild(plane); }
        }
        eye.setFromMatrixPosition(camera.matrixWorld);
        // The grave passage has a switchback. From inside the bottom room
        // neither flight has a sightline to the surface. The cellar junction
        // is also beyond the low tunnel, clear of the hatch at x=-5.5.
        // Stay conservative at both stairways and during camera transitions.
        const enclosed=(eye.y < -3.45 && eye.x < -15.5 && eye.z > -2.82 && eye.z < 4.5)
            || (eye.y < -1.52 && eye.x > 9 && eye.z > 10.2 && eye.z < 31);
        if(!enclosed)updateForest(scene.userData.forest, eye);
        const proj = camera.projectionMatrix;
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(proj, camera.matrixWorldInverse));
        const near = camera.near * Math.hypot(1, 1/proj.elements[0], 1/proj.elements[5]);
        active.length = 0;
        if (terrain.active && eye.y > terrain.at + near + margin) active.push(terrain);
        for (const p of planes.values()) {
            if (p.active && Math.abs(eye[p.axis]-p.at) > near + p.half + margin) active.push(p);
        }
        active.sort((a,b)=>Math.abs(eye[a.axis]-a.at)-Math.abs(eye[b.axis]-b.at));
        for (const e of entries) {
            const {o, box, transform} = e;
            if (!o.visible || !o.parent || o.layers.mask !== 1) continue;
            const g = o.geometry;
            if (g !== e.g || g.attributes.position.version !== e.version) {
                if (g === e.g || !g.boundingBox) g.computeBoundingBox();
                e.g = g;
                e.version = g.attributes.position.version;
                transform.copy(o.matrixWorld);
                box.copy(g.boundingBox).applyMatrix4(transform);
            } else if (!transform.equals(o.matrixWorld)) {
                transform.copy(o.matrixWorld);
                box.copy(g.boundingBox).applyMatrix4(transform);
            }
            let skip = (enclosed && box.min.y > -.48) || !frustum.intersectsBox(box);
            if (!skip) {
                for (let i = 0; i < active.length; i++) {
                    if (covered(active[i], box, eye)) { skip = true; break; }
                }
            }
            // Mask only this mesh, never its children, light sources or gameplay visibility.
            if (skip) { hidden.push(o); o.layers.mask = 0; }
        }
    }
    function before(...args) {
        previous.apply(scene,args);
        prepare();
    }
    return function drawWorld() {
        scene.onBeforeRender = before;
        try { renderer.render(scene, camera); }
        finally {
            scene.onBeforeRender = previous;
            for (const o of hidden) o.layers.mask = 1;
            hidden.length = 0;
        }
    };
}

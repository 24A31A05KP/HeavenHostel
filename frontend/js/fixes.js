// v59 fixes: black layer at the back-stairs gate, and a stone lid over the way down to Ramu's room
import * as THREE from "./vendor/three.module.js";

export function applyFixes(scene) {
    scene.updateMatrixWorld(true);
    cutGateOpening(scene);

    // seen only from BELOW (it faces down), so the graves no longer show in the air from the stairs
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 6.7), new THREE.MeshStandardMaterial({ color: 0x4a4740, roughness: 1 }));
    lid.rotation.x = Math.PI / 2;
    lid.position.set(-21.8, -0.11, -6.75);
    scene.add(lid);
}

// one long sheet (x = -15.3, y 10.7..13.3) ran straight across the terrace gate: leave the doorway open
function cutGateOpening(scene) {
    const Z0 = 11.48, Z1 = 12.52, FLOOR = 12, v = new THREE.Vector3();
    const found = [], bounds = new THREE.Box3();
    scene.traverse((o) => {
        if (!o.isMesh || !o.geometry.attributes.position) return;
        const g = o.geometry, p = g.attributes.position, idx = g.index;
        // Reject geometry outside the opening before inspecting any triangles.
        if (!g.boundingBox) g.computeBoundingBox();
        bounds.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
        if (bounds.min.x > -15.28 || bounds.max.x < -15.32 || bounds.min.z >= Z0 - 1 ||
            bounds.max.z <= Z1 + 1 || bounds.max.y <= FLOOR + 0.5 || bounds.min.y >= FLOOR) return;
        const n = idx ? idx.count : p.count;
        for (let t = 0; t < n; t += 3) {
            const ids = [0, 1, 2].map((k) => (idx ? idx.getX(t + k) : t + k));
            const w = ids.map((i) => v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone());
            const zs = w.map((q) => q.z), ys = w.map((q) => q.y);
            if (w.every((q) => Math.abs(q.x + 15.3) < 0.02) && Math.min(...zs) < Z0 - 1 && Math.max(...zs) > Z1 + 1 &&
                Math.max(...ys) > FLOOR + 0.5 && Math.min(...ys) < FLOOR) found.push({ o, ids, w });
        }
    });
    if (!found.length) return;

    const all = found.flatMap((f) => f.w);
    const lo = (k) => Math.min(...all.map((q) => q[k])), hi = (k) => Math.max(...all.map((q) => q[k]));
    const y0 = lo("y"), y1 = hi("y"), z0 = lo("z"), z1 = hi("z");
    const mesh = found[0].o, mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;

    for (const f of found) {                       // collapse the old triangles to nothing
        const p = f.o.geometry.attributes.position;
        for (const i of f.ids) p.setXYZ(i, p.getX(f.ids[0]), p.getY(f.ids[0]), p.getZ(f.ids[0]));
        p.needsUpdate = true;
    }
    for (const [a, b, c, d] of [[z0, Z0, y0, y1], [Z1, z1, y0, y1], [Z0, Z1, y0, FLOOR]]) {
        const geo = new THREE.PlaneGeometry(b - a, d - c), uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (b - a) / 0.4, uv.getY(i) * (d - c) / 0.4);
        const piece = new THREE.Mesh(geo, mat);
        piece.position.set(-15.3, (c + d) / 2, (a + b) / 2);
        piece.rotation.y = -Math.PI / 2;
        scene.add(piece);
    }
}

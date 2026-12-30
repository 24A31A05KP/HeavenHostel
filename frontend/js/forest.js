// One indexed bark mesh per tree. The three resolutions share all vertex
// attributes, only the triangle lists change. Colliders stay in the builder.
import * as THREE from "./vendor/three.module.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";

const levels = new WeakMap();

function reduced(full, parts, step) {
    const g = new THREE.BufferGeometry();
    for (const name of ["position","normal","uv"]) g.setAttribute(name, full.getAttribute(name));
    const indices = [];
    let offset = 0;
    for (const {geometry, radial} of parts) {
        const stride = radial + 1;
        const end = geometry.attributes.position.count / stride - 1;
        const sides = step === 2 ? Math.min(5, radial) : 3;
        for (let row = 0; row < end; row += step) {
            const lo = offset + stride * row;
            const hi = offset + stride * Math.min(end, row + step);
            for (let j = 0; j < sides; j++) {
                const a = Math.round(j * radial / sides);
                const b = Math.round((j + 1) * radial / sides);
                indices.push(lo+a, hi+a, lo+b, hi+a, hi+b, lo+b);
            }
        }
        offset += geometry.attributes.position.count;
    }
    g.setIndex(indices);
    g.boundingBox = full.boundingBox;
    g.boundingSphere = full.boundingSphere;
    return g;
}

export function finishTree(builder, material, x, z) {
    const parts = builder.treeParts;
    if (!parts.length) return;
    const full = mergeGeometries(parts.map(p => p.geometry));
    full.computeBoundingBox();
    full.computeBoundingSphere();
    const tree = new THREE.Mesh(full, material);
    levels.set(tree, {x,z, detail:0, meshes:[full,reduced(full,parts,2),reduced(full,parts,4)]});
    builder.scene.add(tree);
    parts.length = 0;
}

export function updateForest(trees, eye) {
    for (const tree of trees) {
        if (!tree.visible) continue;
        const info = levels.get(tree);
        if (!info) continue;
        const d2 = (eye.x-info.x)**2 + (eye.z-info.z)**2;
        // Small hysteresis band prevents flickering at the transition.
        const near = info.detail === 0 ? 20 : 18;
        const far = info.detail === 2 ? 34 : 37;
        info.detail = d2 < near*near ? 0 : d2 < far*far ? 1 : 2;
        tree.geometry = info.meshes[info.detail];
    }
}

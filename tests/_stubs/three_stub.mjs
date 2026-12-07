// The part of three.js that collision.js, atrium.js and stairs.js touch.
// Meshes are added straight to the scene, so world position = mesh.position.
export const AdditiveBlending = 2, DoubleSide = 2;

class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }

export const Vector3 = V;

export class BoxGeometry { constructor(w, h, d) { this.parameters = { width: w, height: h, depth: d }; this.attributes = {}; } }

export class PlaneGeometry { constructor(w, h) { this.parameters = { width: w, height: h }; } }

class Mat { constructor(o) { Object.assign(this, o || {}); } }

export class MeshStandardMaterial extends Mat {}
export class MeshBasicMaterial extends Mat {}

export class Mesh {
    constructor(geometry, material) {
        this.geometry = geometry; this.material = material;
        this.position = new V(); this.rotation = new V(); this.scale = new V(1, 1, 1);
        this.visible = true; this.userData = {};
    }
    updateWorldMatrix() {}
}

export class Box3 {
    constructor() { this.min = new V(Infinity, Infinity, Infinity); this.max = new V(-Infinity, -Infinity, -Infinity); }
    intersectsBox(b) {
        return !(b.max.x < this.min.x || b.min.x > this.max.x || b.max.y < this.min.y ||
            b.min.y > this.max.y || b.max.z < this.min.z || b.min.z > this.max.z);
    }
    setFromObject(o) {
        const p = o.geometry.parameters, s = o.scale, q = o.position;
        const hw = p.width * s.x / 2, hh = p.height * s.y / 2, hd = (p.depth || 0) * s.z / 2;
        this.min.set(q.x - hw, q.y - hh, q.z - hd); this.max.set(q.x + hw, q.y + hh, q.z + hd);
        return this;
    }
}

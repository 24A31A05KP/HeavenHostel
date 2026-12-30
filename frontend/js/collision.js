import * as THREE from
"./vendor/three.module.js";


// ======================================================
// COLLISION SYSTEM
//
// - Normal objects (walls, tables, counters) use a
//   cached bounding box (fast).
// - Doors (they have userData.pivot) are re-measured
//   every check because they swing open/closed.
// - Stairs are stored separately; the Player handles
//   them (climbing + blocking).
// ======================================================

export class CollisionSystem {

    constructor() {

        this.objects = [];

        this.stairs = [];

        // swinging doors (their boxes move)
        this.doors = [];

        // flat walkable areas above the floors (e.g. terrace-room roof)
        // { x0, x1, z0, z1, y }
        this.platforms = [];

        // round stair towers: { cx, cz, r0, r1, a0, dA, per, n, y0, rise }
        // (the Player reads them in getGroundHeight; see spiral.js)
        this.spirals = [];

        // openings in the ground floor (the graveyard stairs go down through one):
        // { x0, x1, z0, z1, on }  -  while "on" there is no ground floor inside the rectangle
        this.holes = [];

        this._boxCache =
            new Map();

        this._dynCache =
            new Map();

        this._playerBox =
            new THREE.Box3();
    }


    // ==================================================
    // ADD OBJECT
    // ==================================================

    add(object) {

        this.objects.push(object);
        this.lastCount=-1;

        if (
            object.userData &&
            object.userData.isStair
        ) {
            this.stairs.push(object);
        }

        if (
            object.userData &&
            object.userData.pivot
        ) {
            this.doors.push(object);
        }
    }


    // ==================================================
    // GET BOX  (cached unless object moves)
    // ==================================================

    getBox(object) {

        // Sliding fronts and hinged lids stay in the local grid. Their full
        // travel is shorter than the one-metre margin around their home cell.
        const moving=object.userData?.movingPart;
        if(moving){
            const z=moving.position.z,angle=moving.rotation.z;
            const cache=this._dynCache.get(object);
            if(cache?.z===z&&cache.angle===angle)return cache.box;
            object.updateWorldMatrix(true,false);
            const box=new THREE.Box3().setFromObject(object);
            this._dynCache.set(object,{z,angle,box});
            return box;
        }
        const isDynamic =
            object.userData &&
            object.userData.pivot;

        if (!isDynamic) {

            let cached =
                this._boxCache.get(object);

            if (cached) {
                return cached;
            }

            object.updateWorldMatrix(
                true,
                true
            );

            cached =
                new THREE.Box3()
                    .setFromObject(object);

            this._boxCache.set(
                object,
                cached
            );

            return cached;
        }

        // (v58) a swinging door's box is only measured again when the door (or its hinge) has really moved:
        // every collision check used to re-measure all ~56 doors, which cost a lot of time on every frame
        const pv = object.userData.pivot;

        const rot = pv && pv.rotation ? pv.rotation : null;

        if (rot) {

            const p = pv.position, o = object.rotation, op = object.position;

            let c = this._dynCache.get(object);

            if (c &&
                c.k0 === rot.x && c.k1 === rot.y && c.k2 === rot.z &&
                c.k3 === p.x && c.k4 === p.y && c.k5 === p.z &&
                c.k6 === o.y && c.k7 === op.x && c.k8 === op.z) {

                return c.box;
            }

            object.updateWorldMatrix(true, true);

            const box = new THREE.Box3().setFromObject(object);

            this._dynCache.set(object, {
                k0: rot.x, k1: rot.y, k2: rot.z, k3: p.x, k4: p.y, k5: p.z, k6: o.y, k7: op.x, k8: op.z, box
            });

            return box;
        }

        object.updateWorldMatrix(
            true,
            true
        );

        return new THREE.Box3()
            .setFromObject(object);
    }


    // ==================================================
    // CHECK PLAYER COLLISION  (walls, tables, doors)
    // ==================================================

    // Static bounds are indexed only after the world transforms are final.
    // A 1 m overlap covers the player and ghost even across cell boundaries.
    indexStatic() {
        this._boxCache.clear();
        this._dynCache.clear();
        this.cells=new Map();
        this.dynamic=[];
        this.lastCount=this.objects.length;
        for(const o of this.objects){
            if(o.userData?.isStair || o.userData?.isFloor)continue;
            if(o.userData?.pivot){this.dynamic.push(o);continue;}
            const b=this.getBox(o),pad=o.userData?.movingPart?1.75:1;
            for(let i=Math.floor((b.min.x-pad)/4);i<=Math.floor((b.max.x+pad)/4);i++)
                for(let j=Math.floor((b.min.z-pad)/4);j<=Math.floor((b.max.z+pad)/4);j++){
                    const key=i*65536+j;
                    if(!this.cells.has(key))this.cells.set(key,[]);
                    this.cells.get(key).push(o);
                }
        }
        for(const list of this.cells.values()) list.push(...this.dynamic);
    }

    nearby(position,radius) {
        if(!this.cells || radius>1)return this.objects;
        if(this.objects.length!==this.lastCount)this.indexStatic();
        const key=Math.floor(position.x/4)*65536+Math.floor(position.z/4);
        return this.cells.get(key) || this.dynamic;
    }

    // A turned door occupies a thin strip inside its world bounding box.
    // Use its two horizontal axes for a second, precise circle/box test.
    // Non-vertical hatches and irregular meshes keep the conservative bounds.
    leaf(door){
        if(door.userData?.movingPart){
            // The lid rotates vertically, the drawer slides horizontally.
            // Match their current footprint so a player touching one can
            // back away immediately without walking through the furniture.
            const record=this._dynCache.get(door);
            if(!record)return null;
            const {min,max}=record.box;
            return record.leaf??={x:(min.x+max.x)/2,z:(min.z+max.z)/2,
                ax:1,az:0,bx:0,bz:1,w:(max.x-min.x)/2,d:(max.z-min.z)/2};
        }
        if(!door.userData?.pivot||door.geometry?.type!=="BoxGeometry")return null;
        const entry=this._dynCache.get(door);
        if(!entry)return null;
        if(entry.leaf!==undefined)return entry.leaf;
        const m=door.matrixWorld.elements;
        if(Math.abs(m[1])+Math.abs(m[9])+Math.abs(m[4])+Math.abs(m[6])>1e-5)return entry.leaf=null;
        const sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10]);
        if(!sx||!sz)return entry.leaf=null;
        const geo=door.geometry;
        if(!geo.boundingBox)geo.computeBoundingBox();
        const {min,max}=geo.boundingBox;
        const w=(max.x-min.x)*sx/2,d=(max.z-min.z)*sz/2;
        if(Math.max(w,d)<.25||Math.min(w,d)>.26)return entry.leaf=null;
        const cx=(max.x+min.x)/2,cz=(max.z+min.z)/2;
        return entry.leaf={x:m[12]+m[0]*cx+m[8]*cz,z:m[14]+m[2]*cx+m[10]*cz,
            ax:m[0]/sx,az:m[2]/sx,bx:m[8]/sz,bz:m[10]/sz,w,d};
    }

    // Signed distance to the leaf. Outside the footprint, the nearest
    // point can be a corner, even when the door is not axis aligned.
    leafGap(o,x,z){
        const dx=x-o.x,dz=z-o.z;
        const a=Math.abs(dx*o.ax+dz*o.az)-o.w,b=Math.abs(dx*o.bx+dz*o.bz)-o.d;
        return a>0&&b>0 ? Math.hypot(a,b):Math.max(a,b);
    }

    deeperIntoDoor(door,x,z,nx,nz){
        const o=this.leaf(door);
        if(!o)return false;
        const before=this.leafGap(o,x,z);
        if(this.leafGap(o,nx,nz)<before-1e-6)return true;
        // A substep could cross the centre of an exceptionally thin leaf.
        const ax=o.w<o.d?o.ax:o.bx,az=o.w<o.d?o.az:o.bz;
        return before<=0&&((x-o.x)*ax+(z-o.z)*az)*((nx-o.x)*ax+(nz-o.z)*az)<0;
    }

    // Sweep the feet/head against solid objects as well as the horizontal
    // axes. Do not snap onto walls or include non-solid trigger volumes.
    verticalLimit(pos,radius,from,to){
        if(to===from)return to;
        const down=from>to;
        for(const o of this.nearby(pos,radius)){
            if(o.userData?.isStair||o.userData?.isFloor)continue;
            const b=this.getBox(o);
            const h=down?b.max.y:b.min.y;
            if(down?(h>from+.001||h<=to):(h<from-.001||h>=to))continue;
            const dx=Math.max(b.min.x-pos.x,0,pos.x-b.max.x);
            const dz=Math.max(b.min.z-pos.z,0,pos.z-b.max.z);
            if(dx*dx+dz*dz>radius*radius)continue;
            const leaf=this.leaf(o);
            if(leaf&&this.leafGap(leaf,pos.x,pos.z)>radius)continue;
            to=h;
        }
        return to;
    }

    check(
        position,
        radius,
        playerHeight = 1.7,
        ignore = null,
        escapeFrom = null
    ) {

        const playerBox =
            this._playerBox;

        const playerFeet =
            position.y -
            playerHeight +
            0.05;

        const playerHead =
            position.y +
            0.1;

        playerBox.min.set(
            position.x - radius,
            playerFeet,
            position.z - radius
        );

        playerBox.max.set(
            position.x + radius,
            playerHead,
            position.z + radius
        );

        for (const object of this.nearby(position,radius)) {

            if (
                object.userData &&
                (
                    object.userData.isStair ||
                    object.userData.isFloor
                )
            ) {
                continue;
            }

            if (ignore && ignore.has(object)) {
                continue;
            }

            if (
                playerBox.intersectsBox(
                    this.getBox(object)
                )
            ) {
                const o=this.leaf(object);
                if(!o){
                    const b=this.getBox(object);
                    // The player and Ramu have circular footprints. Resolve
                    // corners against the nearest point instead of a square.
                    const dx=Math.max(b.min.x-position.x,0,position.x-b.max.x);
                    const dz=Math.max(b.min.z-position.z,0,position.z-b.max.z);
                    if(dx*dx+dz*dz>radius*radius)continue;
                    return true;
                }
                if(this.leafGap(o,position.x,position.z)>radius)continue;
                if(escapeFrom&&this.leafGap(o,escapeFrom.x,escapeFrom.z)<=radius&&
                    !this.deeperIntoDoor(object,escapeFrom.x,escapeFrom.z,position.x,position.z))continue;
                return true;
            }
        }

        return false;
    }


    // ==================================================
    // DOORS THAT ARE TOUCHING THE PLAYER RIGHT NOW
    // (used so a door never traps the player)
    // ==================================================

    overlappingDoors(
        position,
        radius,
        playerHeight = 1.7
    ) {

        const result = [];

        const box = this._playerBox;

        // exactly the same box as check(): a door is only ignored
        // when it is REALLY inside the player (it swung onto him)
        box.min.set(
            position.x - radius,
            position.y - playerHeight + 0.05,
            position.z - radius
        );

        box.max.set(
            position.x + radius,
            position.y + 0.1,
            position.z + radius
        );

        for (const door of this.nearby(position,radius)) {
            if (!door.userData?.pivot && !door.userData?.movingPart)continue;
            if (box.intersectsBox(this.getBox(door))) {
                const o=this.leaf(door);
                if(!o||this.leafGap(o,position.x,position.z)<=radius)result.push(door);
            }
        }

        return result;
    }
}
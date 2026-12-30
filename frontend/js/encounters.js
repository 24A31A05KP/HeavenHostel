// Small, deterministic beats layered on top of navigation. Inspection targets come
// from the level and his last sighting, never from the hidden player's transform.
import * as T from "./vendor/three.module.js";
import { VOID, DOOR_Z } from "./layout.js";

const ease = (t,a,b)=>T.MathUtils.smoothstep(t,a,b);

export function patrolGlance(g) {
    const p=g.model.root.position;
    if (g.stairing || g.gait==="crawl" || g.push || g.doorReach>0 ||
        Math.abs(p.z)<6.55 || Math.abs(p.z)>9.15 || g.fl>2) return null;
    // Only a sufficiently open, unobstructed room gets a look inside.
    for (const door of g.doors) {
        if (door.fl!==g.fl || door.d.kind!=="room" || !door.d.isOpen ||
            Math.abs(door.d.pivot.rotation.y-door.d.closed)<1.08 ||
            Math.abs(door.x-p.x)>.78 || Math.abs(door.z-p.z)>2.4) continue;
        const sign=Math.sign(door.z);
        const target=new T.Vector3(door.x,g.gy+1.48,door.z+sign*1.55);
        if (g.los(g.eye,target,g.fl)) return {kind:"door",target,door,elapsed:0,duration:1.68};
    }
    // Stand on the ring, looking over the rail toward the garden.
    if (g.fl>0 && Math.abs(p.x)<VOID.x1-1 && Math.abs(p.z)<8.2) {
        return {kind:"rail",target:new T.Vector3(p.x,g.gy-2.35,Math.sign(p.z)*2.5),
            elapsed:0,duration:1.34};
    }
    return null;
}

export function glanceFrame(g,dt) {
    const a=g.glance;
    if (!a) return;
    if (g.seen || g.state!=="patrol" || (a.door && !a.door.d.isOpen)) {
        g.glance=null;
        return;
    }
    a.elapsed+=dt;
    const t=a.elapsed/a.duration;
    const p=a.target;
    if(t>.19) g.turnTo(p.x,p.z,2.35,dt);
    g.bp.look=g.lookTarget.copy(p);
    if(a.kind==="door"){
        // A still stare, followed by a short sweep at the far jamb.
        const side=Math.sign(p.x-g.model.root.position.x)||1;
        g.bp.look.x+=side*(.46*ease(t,.28,.49)-.92*ease(t,.68,.94));
        g.bp.look.y-=.34*ease(t,.48,.82);
        g.bp.headSnap=t>.65&&t<.82;
    }else g.bp.look.x+=Math.sin(t*4.9)*.46;
    g.bp.tilt=.16*Math.sin(Math.PI*t);
    g.speed=0;
    if (t>=1) g.glance=null;
}

// A walk past a cupboard is a point on the route, never a search of its contents.
export function passBy(g,center,floor,spots) {
    let best=null,distance=5.6;
    for(const s of spots) {
        if(!s.leaf || s.fl!==floor || s.anchor?.locked)continue;
        const d=Math.hypot(center.x-s.exit.x,center.z-s.exit.z);
        if(d<1 || d>=distance || !g.los(center,s.exit,floor))continue;
        best={kind:"point",x:s.exit.x,z:s.exit.z,fl:floor,pass:true};
        distance=d;
    }
    return best;
}

// The direction comes from successive confirmed sightings. A noise can replace
// a destination, but cannot rewrite this direction or grant an inspection.
export function trailLook(g) {
    const trail=g.trail;
    const length=Math.hypot(trail.vx,trail.vz);
    if(g.clock-trail.time>3.8 || length<.85)return null;
    return new T.Vector3(trail.x+trail.vx*2/length,trail.y-.15,trail.z+trail.vz*2/length);
}

export function inspectLow(g,spot) {
    const dip=ease(g.checkT,0,.72)*(1-ease(.5-g.linger,0,.5));
    const sweep=Math.sin((g.checkT-.68)*3.1)*dip;
    const dir=Math.atan2(spot.pos.x-spot.exit.x,spot.pos.z-spot.exit.z);
    g.lookTarget.x+=Math.cos(dir)*sweep*.45;
    g.lookTarget.z-=Math.sin(dir)*sweep*.45;
    g.lookTarget.y=g.gy+.23;
    g.leftTarget.lerp(spot.pos,.25*dip);
    g.leftTarget.y=g.gy+.42-.24*dip;
    g.bp.tilt=.22*sweep;
}

// Different windups share the same contact point, so phase two always starts
// at arm's reach. The side is chosen once, never redrawn while the camera moves.
export function attackPose(kind,t,zone="corridor") {
    const pull=kind==="pull", hook=kind==="hook";
    const low=zone==="cellar" || zone==="stairs";
    const wide=zone==="graveyard" || zone==="yard" || zone==="roof";
    const contact = pull ? .56 : low ? .65 : hook ? .86 : .73;
    const thrust=ease(t, pull ? .08 : hook ? .24 : .15, contact);
    const impact=Math.exp(-(((t-contact)/.135)**2));
    const wind=Math.sin(Math.PI*ease(t,0,1.3));
    return {
        contact, distance:.95-.35*thrust+(hook ? .075 : .028)*wind,
        arc:(wide ? .43:low ? .12:zone==="room" ? .18:.29)*Math.sin(Math.PI*ease(t,0,contact)),
        lift:(low?-.12:wide ? .38:.21)*Math.sin(Math.PI*ease(t,.05,contact+.23)),
        impact, tilt:(pull ? -.23 : low ? -.16 : hook ? .27 : .055)*wind,
        dip:pull ? .29*(1-ease(t,0,.72)) : (low ? .15 : zone==="graveyard" ? .08 : .03)*wind,
        reach:hook ? .33*wind : 0, grip:ease(thrust,.23,.95),
        jaw:.12+.83*ease(thrust,.03,.73)-.35*ease(t,.96,1.3)
    };
}

// A soft floor silhouette attached to Ramu. Keep it within the two level
// corridor strips so it cannot project through a door, over the void or down stairs.
export function makeShadow(root) {
    const canvas=document.createElement("canvas");
    canvas.width=96;canvas.height=256;
    const c=canvas.getContext("2d");
    c.lineCap="round";c.lineJoin="round";c.strokeStyle=c.fillStyle="#000";
    c.shadowColor="black";c.shadowBlur=5;
    function limb(w,...points){
        c.beginPath();c.lineWidth=w;
        for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
        c.stroke();
    }
    limb(12,34,248,39,190,44,139);
    limb(12,61,237,58,187,52,139);
    limb(34,48,143,48,77);
    limb(12,35,77,23,113,16,149);
    limb(12,61,77,76,108,81,141);
    limb(4,81,141,76,185,85,227);
    limb(15,48,81,45,51);
    c.beginPath();c.ellipse(44,36,15,21,-.17,0,Math.PI*2);c.fill();
    const tex=new T.CanvasTexture(canvas);
    tex.flipY=false; // v=1 at the pivot, where the painted heels meet his feet.
    const geo=new T.PlaneGeometry(1,1);
    geo.translate(0,-.5,0);geo.rotateX(-Math.PI/2);
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.47,depthWrite:false});
    const mesh=new T.Mesh(geo,mat);
    mesh.name="RamuCorridorShadow";mesh.visible=false;mesh.position.y=.023;
    root.add(mesh);
    return {mesh, update(g) {
        const p=root.position, z=Math.abs(p.z);
        mesh.visible=false;
        if (g.kill || g.stairing || g.fl>2 || Math.abs(p.y-4*g.fl)>.03 ||
            z<VOID.z1+.56 || z>DOOR_Z-.61 || Math.abs(p.x)>13.5) return;
        const xdir=Math.sin(g.yaw),zdir=Math.cos(g.yaw)*Math.sign(p.z);
        const limitX=(13.9-Math.sign(xdir)*p.x)/Math.max(.001,Math.abs(xdir));
        const limitZ=(zdir>0 ? DOOR_Z-.53-z : z-VOID.z1-.49)/Math.max(.001,Math.abs(zdir));
        const d=Math.min(limitX,limitZ,2.86-.68*g.model.motion.low-1.5*g.model.motion.crawl);
        if(d<.5)return;
        mesh.visible=true;
        mesh.scale.set(.94,1,d);
        mat.opacity=.48*ease(d,.5,1.45);
        mesh.rotation.y=.028*Math.sin(g.model.motion.phase);
    }};
}

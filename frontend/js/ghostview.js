// Practice turntable. Each pose drives the live hunter rig without starting the AI.
import * as THREE from "./vendor/three.module.js";
import { createGhostModel } from "./ghostmodel.js";

let view = null;

function build() {

    const wrap = document.createElement("div");

    wrap.id = "ghostview";

    wrap.innerHTML = `
        <style>
          #ghostview { position:fixed; inset:0; z-index:99999; display:none; background:#101419; touch-action:none; user-select:none; color:#e0d7c9 }
          #ghostview canvas { position:absolute; inset:0; width:100%; height:100%; cursor:grab }
          #ghostview .gv-bar { position:absolute; display:flex; gap:5px; align-items:center; left:50%; transform:translateX(-50%); bottom:max(9px,env(safe-area-inset-bottom)); padding:4px; background:#0f1318eb; border:1px solid #514940; border-radius:8px; }
          #ghostview button { font:500 clamp(11px,1.45vw,15px) Georgia,serif; color:#e5daca; background:transparent; min-height:38px; border:1px solid transparent; border-radius:5px; padding:5px clamp(7px,1.55vw,23px); cursor:pointer; }
          #ghostview button[aria-pressed=true] { color:#fff1e1; background:#662b2c; border-color:#af6550 }
          #ghostview button:focus-visible, #ghostview button:hover { border-color:#c09873 }
          #ghostview .gv-close { position:absolute; right:3vw; top:3vh; border-color:#716456; background:#11151ae0 }
          #ghostview .gv-label { position:absolute; top:4vh; left:3vw; font:clamp(16px,2vw,26px) Georgia,serif; letter-spacing:.2em; pointer-events:none }
          #ghostview small { display:block; font:12px Georgia,serif; color:#baa998; letter-spacing:.05em; margin-top:5px }
          @media(max-width:420px){#ghostview .gv-bar { gap:0 } #ghostview button { padding:4px 6px } }
        </style>
        <canvas aria-label="VIKRAAL in 3D"></canvas>
        <div class="gv-label">VIKRAAL<small>Drag to turn · Pinch or scroll to zoom</small></div>
        <button type="button" class="gv-close">Close</button>
        <div class="gv-bar" role="group" aria-label="VIKRAAL preview">
            <button type="button" data-pose="still" aria-pressed="true">Stand</button>
            <button type="button" data-pose="patrol" class="gv-walk" aria-pressed="false">Patrol</button>
            <button type="button" data-pose="search" aria-pressed="false">Search</button>
            <button type="button" data-pose="chase" aria-pressed="false">Chase</button>
            <button type="button" class="gv-face" aria-pressed="false">Face</button>
        </div>`;

    document.body.appendChild(wrap);

    const canvas = wrap.querySelector("canvas");

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0x141b22);
    scene.fog = new THREE.Fog(0x141b22, 6, 14);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);

    // lights: a cold key from the front-left, a blood-red rim from behind, a little fill
    scene.add(new THREE.AmbientLight(0xcbd0e0, .88));

    const key = new THREE.DirectionalLight(0xfff2e8, 2.55);

    key.position.set(-2.5, 3.2, 3.2);

    scene.add(key);

    const rim = new THREE.DirectionalLight(0xfa5b45, 2.45);

    rim.position.set(2.8, 2.2, -3.0);

    scene.add(rim);
    const edge=new THREE.DirectionalLight(0x92cafa,2.15);
    edge.position.set(-2,2.7,-2);
    scene.add(edge);

    const under = new THREE.PointLight(0xff5a3a, 0.8, 6, 2);

    under.position.set(0, 0.2, 1.6);

    scene.add(under);

    // floor
    const floor = new THREE.Mesh(
        new THREE.CircleGeometry(3.2, 48),
        new THREE.MeshStandardMaterial({ color: 0x191b1e, roughness: 1 })
    );

    floor.rotation.x = -Math.PI / 2;

    scene.add(floor);

    const model = createGhostModel(scene);

    scene.add(model.root);

    if (model.setVisible) model.setVisible(true);

    model.root.position.set(0, 0, 0);

    model.floorY = 0;

    const look = new THREE.Vector3(), focus=new THREE.Vector3(), centre=new THREE.Vector3();
    const st = { az:.14, dist:4.55, pose:"still", t:0, drag:null, pinch:0, last:0, spin:true };
    const face = wrap.querySelector(".gv-face");
    function zoom(value) {
        st.dist=THREE.MathUtils.clamp(value,.72,8);
        const near=st.dist<2;
        face.setAttribute("aria-pressed",String(near));
        face.textContent=near ? "Body" : "Face";
    }
    function size() {

        const w = wrap.clientWidth || window.innerWidth, h = wrap.clientHeight || window.innerHeight;

        renderer.setSize(w, h, false);

        camera.aspect = w / h;

        camera.updateProjectionMatrix();
    }

    function frame(now) {

        if (!view || !view.open) return;

        view.raf = requestAnimationFrame(frame);

        const dt = Math.min(0.05, (now - st.last) / 1000 || 0.016);

        st.last = now;

        st.t += dt;

        if (!st.drag && st.spin && st.pose==="still") st.az+=dt*.09;
        const chasing=st.pose==="chase", searching=st.pose==="search", walking=st.pose==="patrol";
        const close=1-THREE.MathUtils.smoothstep(st.dist,.85,4.55);
        // Look at a point in front of the model while the viewer rotates around it.
        look.set(searching ? Math.sin(st.t*1.7)*2.25 : 0,searching ? 1.19+.39*Math.cos(st.t*2) : 1.74,3);
        model.update(dt,{
            speed:chasing ? 5.2 : walking ? 1.25 : 0,
            mood:chasing ? "angry" : searching ? "alert" : "calm",
            run:chasing, look:walking ? null : look,
            open:chasing ? .78+.12*Math.sin(st.t*4) : searching ? .17 : .045,
            calm:chasing||searching ? 0 : 1
        },null,false);
        (model.faceCenter || model.eyePos)(centre);
        focus.set(0,1,0).lerp(centre,close);
        focus.y-=.045*close;
        // Widen the framing on a narrow display so the arms stay visible.
        const margin=1+(1-close)*THREE.MathUtils.clamp((400-wrap.clientHeight)/700,0,.25);
        const d=st.dist*Math.max(1,.74/camera.aspect)*margin;
        camera.position.set(Math.sin(st.az)*d,.065*d,Math.cos(st.az)*d).add(focus);
        camera.lookAt(focus);
        renderer.render(scene, camera);
    }

    // --- controls ---
    const down = (x) => { st.spin=false; st.drag = { x, az: st.az }; canvas.style.cursor = "grabbing"; };

    canvas.addEventListener("mousedown", (e) => down(e.clientX));

    window.addEventListener("mousemove", (e) => { if (st.drag) { st.az = st.drag.az - (e.clientX - st.drag.x) * 0.008; } });

    window.addEventListener("mouseup", () => { st.drag = null; canvas.style.cursor = "grab"; });

    canvas.addEventListener("wheel", (e) => { e.preventDefault(); zoom(st.dist*Math.exp(e.deltaY*.0013)); }, { passive: false });

    canvas.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2) st.pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        else down(e.touches[0].clientX);
    }, { passive: true });

    canvas.addEventListener("touchmove", (e) => {
        if (e.touches.length === 2) {
            const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
            if (st.pinch) zoom(st.dist*st.pinch/Math.max(1,d));
            st.pinch = d;
        }
        else if (st.drag) st.az = st.drag.az - (e.touches[0].clientX - st.drag.x) * 0.008;
        e.preventDefault();
    }, { passive: false });

    canvas.addEventListener("touchend", () => { st.drag = null; st.pinch = 0; });

    const poses=wrap.querySelectorAll("[data-pose]");
    for (const button of poses) button.addEventListener("click",()=>{
        st.pose=button.dataset.pose;
        for(const other of poses) other.setAttribute("aria-pressed",String(button===other));
        st.spin=st.pose==="still";
        st.az=0;
    });
    face.addEventListener("click",()=>{
        zoom(st.dist<2 ? 4.55 : .82);
        st.spin=false;
        st.az=0;
    });

    wrap.querySelector(".gv-close").addEventListener("click", () => close());

    window.addEventListener("keydown", (e) => { if (view && view.open && (e.key === "Escape" || e.key === "g" || e.key === "G")) { e.stopPropagation(); close(); } }, true);

    window.addEventListener("resize", () => { if (view && view.open) size(); });

    function close() {

        if (!view.open) return;

        view.open = false;
        st.drag=null; st.pinch=0;

        cancelAnimationFrame(view.raf);

        wrap.style.display = "none";

        if (view.onClose) view.onClose();
    }

    return {
        open: false, raf: 0, onClose: null, st, model, camera, renderer,
        show(onClose) {
            this.onClose = onClose || null;
            this.open = true;
            wrap.style.display = "block";
            size();
            wrap.querySelector(".gv-close").focus();
            st.last = performance.now();
            this.raf = requestAnimationFrame(frame);
        },
        close
    };
}

export function openGhostView(onClose) {

    if (!view) view = build();

    if (view.open) return;

    view.show(onClose);

    return view;
}

export function closeGhostView() { if (view && view.open) view.close(); }

export function ghostViewDebug() { return view; }

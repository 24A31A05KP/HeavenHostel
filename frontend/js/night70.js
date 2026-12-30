import {weather} from "./patina80.js";
// Static footprints are collected from the same room builder that placed the furniture.
// The atlas holds three 32 x 42 m slices. One lookup in the floor material, no
// transparent polygons over the trapdoor, extra light sources or shadow passes.
import * as T from "./vendor/three.module.js";
import { VOID, DOOR_Z } from "./layout.js";
import {atriumLight} from "./finish77.js";
const footprints=[];
let atlas;
export function roomFootprints(R,beds,desk,trunk,windowX) {
    const sides=[R.lx0,R.lx1];
    const objects=[[desk,10.1,1.5,.72],[trunk,8,.65,.99],[desk-.31,9.2,.44,.46]];
    for(const {cx,z} of beds)objects.push([cx,z,2.06,1]);
    for(const s of [0,1])objects.push([sides[s]+(s?-.31:.31),.75,.64,1.08]);
    footprints.push({level:R.floorNumber-1,sign:R.rowN?-1:1,origin:R.group.position.z,
        sides,objects,windowX});
}
export function floorLight(phone) {
    if(atlas)return atlas;
    const canvas=document.createElement("canvas");
    const px=phone?8:12;
    canvas.width=32*px;canvas.height=126*px;
    const g=canvas.getContext("2d");
    g.fillStyle="#b5b5b5";g.fillRect(0,0,canvas.width,canvas.height);
    const origin=level=>g.setTransform(px,0,0,px,16*px,(21+42*level)*px);
    for(let f=0;f<3;f++){
        origin(f);
        for(const side of [-1,1]){
            g.save();g.scale(1,side);
            const wash=g.createLinearGradient(0,VOID.z1,0,DOOR_Z);
            wash.addColorStop(0,"#b6d4e9");wash.addColorStop(.6,"#a4aab0");
            wash.addColorStop(.87,"#93928f");wash.addColorStop(1,"#333539");
            g.fillStyle=wash;g.fillRect(-9.4,VOID.z1,18.8,DOOR_Z-VOID.z1);
            atriumLight(g,VOID.z1,DOOR_Z,f,side);
            if(f>0){
                g.transform(1,0,.36,1,-.36*VOID.z1,0);
                const stripe=g.createLinearGradient(0,VOID.z1,0,VOID.z1+1.47);
                stripe.addColorStop(0,"#131c278c");stripe.addColorStop(.88,"#202b354f");stripe.addColorStop(1,"#202b3500");
                g.fillStyle=stripe;
                for(let x=-9.35;x<9.34;x+=.29)g.fillRect(x,VOID.z1,.082,1.42);
                g.fillRect(-9.35,VOID.z1+1.15,18.7,.084);
            }
            g.restore();
        }
    }
    for(const room of footprints) {
        const {level,sign,origin:z,sides,objects,windowX:x}=room;
        origin(level);g.translate(0,z);g.scale(sign,sign);
        g.save();g.beginPath();g.rect(sides[0],0,sides[1]-sides[0],10.5);g.clip();
        // Cool light through a barred window. The south side receives weaker sky bounce.
        g.save();g.translate(x,9.92);g.transform(1,0,.25,1,0,0);
        const fade=g.createLinearGradient(0,0,0,-4.6);
        fade.addColorStop(0,"#9ed7ff17");fade.addColorStop(.32,"#c1eaffea");
        fade.addColorStop(.83,"#a4d7f9ac");fade.addColorStop(1,"#92c4e900");
        g.globalAlpha=sign<0 ? .96 : .43;g.fillStyle=fade;
        for(let i=-3;i<3;i++)for(let j=0;j<2;j++)g.fillRect(i*.366+.044,-.35-j*2.1,.28,-1.93);
        g.restore();
        for(let k=1;k<=6;k++){
            g.strokeStyle="#080e161e";g.lineWidth=k*.16;
            g.strokeRect(sides[0],0,sides[1]-sides[0],10.5);
        }
        for(const [ox,oz,w,d] of objects){
            // Light from the window projects the furniture shadow inward.
            const reach=d>.9?.72:.44;
            for(let step=1;step<=5;step++){
                const t=step/5;
                g.fillStyle="#0c122113";
                g.fillRect(ox-w/2+(ox-x)*.067*t,oz-d/2-reach*t,w,d);
            }
            for(let k=6;k>=0;k--){
                const pad=.069*k;
                g.fillStyle=k===0?"#13121964":"#0c0e191b";
                g.fillRect(ox-w/2-pad,oz-d/2-pad,w+pad*2,d+pad*2);
            }
        }
        g.restore();
    }
    atlas=new T.CanvasTexture(canvas);
    atlas.flipY=false;
    atlas.name="Hostel floor light";
    atlas.userData.rooms=footprints.length;
    atlas.userData.beds=footprints.reduce((n,r)=>n+r.objects.length-5,0);
    return atlas;
}

// Sky behind the existing moon and stars, drawn last among opaque objects.
export function addSky(scene,moon) {
    const mat=new T.ShaderMaterial({
        uniforms:{pole:{value:moon.position.clone().normalize()}},
        side:T.BackSide,depthWrite:false,
        vertexShader:`
        varying vec3 ray;
        void main(){
            ray=position;
            vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
            gl_Position=clip.xyww;
        }`,
        fragmentShader:`
        varying vec3 ray;
        uniform vec3 pole;
        void main(){
            vec3 dir=normalize(ray);
            float h=clamp(dir.y,0.,1.);
            float d=max(0.,1.-dot(dir,pole));
            vec3 sky=mix(vec3(.029,.049,.076),vec3(.0018,.004,.014),smoothstep(.0,.69,h));
            sky+=vec3(.16,.23,.32)*(.25/(1.+d*71.)+.78/(1.+d*950.));
            gl_FragColor=vec4(sky,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
        }`
    });
    const dome=new T.Mesh(new T.SphereGeometry(1,24,12),mat);
    dome.name="Moonlit sky";dome.frustumCulled=false;dome.renderOrder=2000;
    scene.add(dome);
}

// Only one small textile texture is shared across colourways. Borders run around
// the UV island of the folded blanket, including its visible short end.
let weave;
export function fabric(canvasTexture) {
    if(weave)return weave;
    weave=canvasTexture(128,128,g=>{
        g.fillStyle="#dedad3";g.fillRect(0,0,128,128);
        for(let i=0;i<128;i+=2){
            g.fillStyle=i%4?"#3c313012":"#fff8e520";
            g.fillRect(i,0,1,128);g.fillRect(0,i,128,1);
        }
        weather(g,null,128,128,"quilt");
        for(const y of [7,10,117,120]){
            g.fillStyle="#fff9e3da";g.fillRect(0,y,128,1);
            g.fillStyle="#472e2e66";g.fillRect(0,y+1,128,1);
        }
        for(let i=0;i<128;i+=4){g.fillStyle="#4735269a";g.fillRect(i,2,2,1);g.fillRect(i,125,2,1)}
    },false);
    return weave;
}

// Folded lance-shaped leaves, stems and fallen leaves. Static vertex colours
// keep all the planting in one draw. Use a local seed, independent of puzzles.
export function thicket(R,trees,phone) {
    const pos=[],rgb=[];
    let seed=37001;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const colors=[0x63723d,0x47613f,0x84905c,0x365543,0x887047,0x957141,0x65422c].map(h=>new T.Color(h));
    function face(a,b,c,col,k){
        pos.push(...a,...b,...c);
        for(const f of [.38,.93,.72])rgb.push(col.r*k*f,col.g*k*f,col.b*k*f);
    }
    function clump(x,z,size){
        for(let j=0;j<(phone?7:12);j++){
            const a=j*2.4+rand()*.4,s=Math.sin(a),c=Math.cos(a);
            const h=size*(.68+rand()*.4),d=size*(.49+rand()*.45),w=h*(.048+rand()*.11);
            const col=colors[Math.floor(rand()*5)];
            const at=(t,dy,off)=>[x+t*s*d+c*off,dy*h+.021,z+t*c*d-s*off];
            const root=at(0,0,0),tip=at(1,rand()*.78+.24,0),mid=at(.5,.72,0);
            for(const k of [-1,1]){
                const side=at(.45,.62,k*w);
                face(root,mid,side,col,1);face(mid,tip,side,col,1.25);
            }
        }
    }
    for(const [x,z] of trees){
        if(x===20&&z===-22)continue;
        for(let j=0;j<(phone?4:7);j++){
            const a=j*.9+rand()*.6,r=.76+rand()*.85;
            clump(x+r*Math.sin(a),z+r*Math.cos(a),.24+.53*rand());
        }
        for(let i=0;i<(phone?15:48);i++){
            const a=6.28*rand(),r=.7+rand()*2.4,dx=x+Math.cos(a)*r,dz=z+Math.sin(a)*r;
            const l=.056+.092*rand(),t=rand()*6.28,u=Math.sin(t)*l,v=Math.cos(t)*l;
            const col=colors[4+i%3];
            for(const k of [-.34,.34])face([dx-u,.023,dz-v],[dx+u,.026,dz+v],[dx+k*v,.039,dz-k*u],col,1.17);
        }
    }
    for(let j=0;j<(phone?23:36);j++)clump(-25.27+rand()*.45,-16.8+rand()*23,.33+rand()*.55);
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    geo.computeVertexNormals();
    const bed=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    bed.name="Understory";R.scene.add(bed);
}

// Additional shading on a single, pre-existing plane, such as the lawn.
// We use vertex colours so the pixel shader needs no extra maps.
export function lawnShade(mesh) {
    const p=mesh.geometry.attributes.position,colors=[];
    for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getY(i);
        const edge=Math.min(VOID.x1-Math.abs(x),VOID.z1-Math.abs(z));
        const mottling=.06*Math.sin(3*x+z)*Math.cos(z*2)+.06*Math.sin(x-z*3.5);
        const k=.36+.55*T.MathUtils.smoothstep(edge,.05,2.85)+mottling;
        colors.push(.86*k,.96*k,k);
    }
    mesh.geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    mesh.material.vertexColors=true;
}

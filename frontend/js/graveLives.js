import {shatter} from "./shatter88.js";
import * as T from "./vendor/three.module.js";
import {audio} from "./audio.js";
import {ENTRANCE} from "./mystery.js";

const V=T.Vector3, TAU=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
const X=ENTRANCE.x1+.89, Z=-5.04, Y=.315, HIT=3.34, space=.57;
const stone=(color,roughness=.91,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});

// Sculpt the cranium, cheek bones, sockets and jaw around the original relic.
// Adjacent fracture cells share every edge until the moment of impact.
function boneKit(){
    const canvas=document.createElement("canvas");canvas.width=canvas.height=512;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#98775b";ctx.fillRect(0,0,512,512);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const img=new Image();
    img.onload=()=>{ctx.drawImage(img,0,0,512,512);tex.needsUpdate=true};
    img.src=new URL("../assets/night/skull.webp",import.meta.url).href;
    const mat=new T.MeshStandardMaterial({map:tex,roughness:.81,vertexColors:true,side:T.DoubleSide,
        emissiveMap:tex,emissive:0x493829});
    const radii=[.025,.156,.214,.235,.258,.316,.335,.317,.34,.336,.314,.268,.196,.018];
    const depths=[.05,.18,.22,.24,.27,.298,.317,.334,.34,.33,.298,.254,.192,.02];
    function point(i,j){
        const a=i*TAU/32;
        const y=(j+(j===0||j===13?0:.18*Math.sin(5*a+2*j)))/13;
        const x=Math.sin(a)*radii[j], front=Math.cos(a);
        const dip=(u,v,w,h)=>Math.exp(-((Math.abs(x)-u)**2/w+(y-v)**2/h));
        const z=depths[j]*front+(1-y)*.09+Math.max(0,front)*(.067*dip(0,.48,.0016,.006)-.071*dip(.151,.565,.0048,.0044)+.03*dip(.17,.67,.006,.002));
        const shade=.47+.53*clamp(front*2);
        return {p:[x*.50,y*.50,z*.50],uv:front>-.08?[.5+x,y]:[.50+.15*Math.sin(a),.81+.12*y],c:[shade,shade,shade]};
    }
    const full={p:[],uv:[],c:[]},parts=[];
    function tri(buf,...pts){for(const k of ["p","uv","c"])for(const v of pts)buf[k].push(...v[k])}
    function geo(buf){
        const g=new T.BufferGeometry();
        for(const [attr,k,n] of [["position","p",3],["uv","uv",2],["color","c",3]])
            g.setAttribute(attr,new T.Float32BufferAttribute(buf[k],n));
        g.computeVertexNormals();
        return g;
    }
    for(let row=0;row<4;row++)for(let col=0;col<5;col++){
        const buf={p:[],uv:[],c:[]},i0=Math.floor(col*32/5),i1=Math.floor((col+1)*32/5);
        const j0=[0,3,6,10][row],j1=[3,6,10,13][row];
        const core={p:[0,(j0+j1)/52,.018],uv:[.52,.91],c:[.43,.34,.29]};
        for(let i=i0;i<i1;i++)for(let j=j0;j<j1;j++){
            const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
            for(const out of [buf,full]){tri(out,a,b,c);tri(out,c,d,a)}
            if(i===i0)tri(buf,a,d,core);
            if(i===i1-1)tri(buf,c,b,core);
            if(j===j0)tri(buf,b,a,core);
            if(j===j1-1)tri(buf,d,c,core);
        }
        const g=geo(buf);g.computeBoundingBox();
        const center=g.boundingBox.getCenter(new V());g.translate(-center.x,-center.y,-center.z);
        parts.push({g,center});
    }
    return {whole:geo(full),parts,mat};
}

export function graveLives(scene,cs){
    const base=new T.Group();base.name="Graveyard lives";base.position.set(X,0,Z);base.rotation.y=Math.PI/2;scene.add(base);
    const kit=boneKit(),ash=stone(0x423c39),edge=stone(0x62584f),iron=stone(0x221816,.52,.61),gold=stone(0xa17a47,.51,.5);
    function box(mat,x,y,z,w,h,d){
        const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);base.add(mesh);return mesh;
    }
    box(ash,0,.063,0,1.82,.126,.55);
    box(iron,0,.13,0,1.73,.025,.49);
    box(edge,0,.18,0,1.69,.084,.455);
    box(ash,0,.25,0,1.79,.065,.52);
    box(edge,0,.298,0,1.825,.034,.55);
    const slots=[];
    for(let i=0;i<3;i++){
        const x=(i-1)*space,slot=new T.Group();slot.position.set(x,Y,0);base.add(slot);
        const skull=new T.Mesh(kit.whole,kit.mat);slot.add(skull);
        const shade=new T.Mesh(new T.CircleGeometry(.178,24),new T.MeshBasicMaterial({color:0x100707}));
        shade.rotation.x=-Math.PI/2;shade.position.y=.001;slot.add(shade);
        box(iron,x,.183,.234,.32,.073,.018);
        for(let j=0;j<=i;j++)box(gold,x+(j-i*.5)*.031,.183,.245,.012,.051,.01);
        const pieces=new T.Group();slot.add(pieces);
        kit.parts.forEach(({g})=>pieces.add(new T.Mesh(g,kit.mat)));
        slots.push({slot,skull,pieces});
    }
    // One solid obstruction, east of the moving hatch. Leave both approaches open.
    const block=new T.Mesh(new T.BoxGeometry(1.82,.74,.54),iron);block.position.y=.37;block.visible=false;
    base.add(block);base.updateMatrixWorld(true);cs.add(block);
    const key=new T.PointLight(0xffc9a1,0,5),rim=new T.PointLight(0xa5120b,0,5);
    key.position.set(X+1.45,2.25,Z+.85);rim.position.set(X-1.32,1.65,Z-1.3);
    const ember=new T.PointLight(0xff8e63,.55,2.2);ember.position.set(X+.85,.94,Z);
    scene.add(key,rim,ember);key.visible=rim.visible=false;
    const crack=shatter(),reduced=matchMedia("(prefers-reduced-motion: reduce)");
    // The powder rises from the struck crown, then falls and fades.
    const dustPositions=new T.BufferAttribute(new Float32Array(54*3),3);
    const dustGeo=new T.BufferGeometry();dustGeo.setAttribute("position",dustPositions);
    const dust=new T.Points(dustGeo,new T.PointsMaterial({size:.024,color:0xffcb96,transparent:true,depthWrite:false}));
    dust.frustumCulled=false;dust.visible=false;scene.add(dust);
    let active=false,time=0,left=3,hit=false,ended=false,voices=[],saved=null,ghost=null;
    function scatter(i,age){
        const {pieces}=slots[i];
        pieces.children.forEach((part,k)=>{
            const c=kit.parts[k].center, side=Math.sin(k*8.1+i*2),v=.38+.86*Math.abs(side);
            // The left and right blows scatter outwards. The centre breaks
            // from the rim inward and the final crown collapses vertically.
            const delay=i===2 ? .065*(1-side):i===1 ? .085*(1+side):.13*(1-2*c.y);
            const t=Math.max(0,age-delay);
            const stop=(v+Math.sqrt(v*v+19.62*Math.max(0,c.y-.04)))/9.81;
            const u=Math.min(stop,t),p=u/stop,b=Math.max(0,t-stop);
            part.position.set(c.x*(1-p)+(.162*side+.048*(i-1))*p,
                Math.max(.047,c.y+v*u-4.905*u*u+.075*Math.sin(p*Math.PI)*(i===1?1:.15))+.036*Math.abs(Math.sin(25*b))*Math.exp(-10*b),
                c.z*(1-p)+.165*Math.cos(k*3.45+i)*p);
            part.rotation.set((1.35+side*2.7)*p,side*(i===0?5:3.7)*p,(k%5-2)*1.42*p);
            part.scale.set(1-.15*p,1-.54*p,1-.18*p);
        });
    }
    function sync(n){
        slots.forEach(({skull,pieces},i)=>{
            skull.visible=i<n;pieces.visible=i>=n;if(pieces.visible)scatter(i,3);
        });
    }
    function sound(k,vol,rate=1,fadeAt){
        const o=audio.play(k,{vol,rate,fadeAt,fadeLen:.14,ui:true});
        if(o)voices.push(o);
    }
    function clear(){
        if(!active)return;
        active=false;dust.visible=false;
        for(const node of voices)try{node.src.stop()}catch{}
        voices=[];key.visible=rim.visible=false;crack.clear();
        document.body.classList.remove("burial","loss-menu");
        ghost.darkEl.style.removeProperty("transition");ghost.dark(0);
        ghost.model.setVisible(false);
        ghost.model.chain.mesh.material=saved.chain;
        ghost.camera.fov=saved.fov;ghost.camera.updateProjectionMatrix();
        sync(left);
    }
    function start(g,count){
        clear();ghost=g;active=true;time=0;hit=ended=false;left=count;
        const m=g.model;
        // Music follows the music slider, including when effects are muted.
        const score=audio.play("graveScore89",{music:true,vol:1.07,fadeAt:left?3.69:5.22,fadeLen:.87});
        if(score)voices.push(score);
        saved={fov:g.camera.fov,chain:m.chain.mesh.material};
        m.chain.mesh.material=litChain??=saved.chain.clone();
        litChain.emissive.setHex(0x50362b);litChain.metalness=.25;
        sync(left+1);g.darkEl.style.transition="none";g.dark(1);
        document.body.classList.add("burial");key.visible=rim.visible=true;
        m.setVisible(true);m.setFade(1);m.floorY=0;
        m.root.position.set(X-.62,0,Z-(left-1)*space-.18);
        m.root.rotation.y=Math.PI/2;m.chain.reset(m.handPos(new V()));
        g.nooseMesh&&(g.nooseMesh.visible=false);
    }
    let litChain;
    const aim=new V(),hand=new V(),tip=new V(),claw=new V(),face=new V();
    const curve=Array.from({length:65},()=>new V()),arc=new Float32Array(65);
    // The fist drives a wave towards the tip, then the reflected wave
    // runs back after contact. Fit slack to the real 48-link length and
    // redistribute the simulation nodes by arc length to avoid elastic links.
    function swing(chain,t,q,at,high,whip,recover){
        const final=left===0,side=left===1;
        const sweep=ease(side?2.73:final?3.01:2.89,HIT,t);
        const a=Math.PI*sweep,k=Math.sin(a),pre=1-sweep;
        const recoil=q>0?Math.sin(Math.min(1,q/.23)*Math.PI)*Math.exp(-q*4):0;
        const settle=ease(.07,.54,q);
        const cast=side?1:-1;
        tip.set(X-.18*pre+.31*k+.18*settle,
            Y+.495+pre*(.24+high*(final?1.07:side ? .48:.83))+k*(side ? .28:.67)+.29*recoil-.44*settle+.34*recover,
            at+cast*(pre*(.8+.25*high)+k*(side ? .45:.17)+.23*settle)-.42*recover);
        const wind=ease(1,2.6,t),bounce=q>0?Math.exp(-q*4):0;
        const fwd=.16+.39*high+.4*k+.42*settle;
        const sway=cast*(.48+.21*high+.24*k);
        const up=-.64+high*1.06+k*.68+.81*(whip-recover)-.36*settle;
        function length(scale){
            let sum=0;
            for(let i=0;i<65;i++){
                const f=i/64,mid=Math.sin(Math.PI*f),v=curve[i];
                const wave=.115*Math.sin(8*f-6*t)*(.32+wind*pre)+
                  .19*bounce*Math.sin(11*f+17*q);
                v.lerpVectors(hand,tip,f);
                v.x+=scale*mid*(fwd+.32*Math.cos(4.6*f)+wave);
                v.y+=scale*mid*(up+.38*Math.sin(f*6.28-1.5*k)+wave);
                v.z+=scale*mid*(sway+.33*Math.cos(5*f-1.8*t)+wave);
                v.y=Math.max(.345,v.y);
                if(i)sum+=v.distanceTo(curve[i-1]);
                arc[i]=sum;
            }
            return sum;
        }
        const target=(chain.N-1)*chain.seg;
        let lo=0,hi=2.7;
        for(let i=0;i<10;i++){
            const mid=(lo+hi)/2;
            if(length(mid)<target)lo=mid;else hi=mid;
        }
        const total=length((lo+hi)/2);
        for(let j=0,k=1;j<chain.N;j++){
            const dist=total*j/(chain.N-1);
            while(k<64&&arc[k]<dist)k++;
            const v=chain.p[j];
            v.lerpVectors(curve[k-1],curve[k],clamp((dist-arc[k-1])/Math.max(.00001,arc[k]-arc[k-1])));
            chain.o[j].copy(v);
        }
        chain.draw();
    }
    function step(dt){
        if(!active||ended)return false;
        const old=time;
        time+=Math.min(.075,dt);
        if(old<HIT&&time>HIT)time=HIT;
        const t=time,q=t-HIT,m=ghost.model,cam=ghost.camera;
        const at=Z-(left-1)*space;
        const side=left===1,final=left===0;
        const lift=side?ease(.8,2.05,t):final?ease(.61,2.16,t):ease(1.04,2.53,t);
        const whip=ease(side?2.61:final?2.96:2.77,HIT,t),recover=ease(.17,final ? .91:1.43,q);
        const turn=(side?-1:1)*(lift-whip);
        const high=turn*(side?-.46:1),lean=whip-recover;
        const focus=final?ease(.19,.895,q):0;
        const recoil=Math.sin(Math.PI*ease(0,.34,q))*.16;
        const zoom=ease(.4,3.24,t)-.8*ease(.1,1.7,q);
        const shake=q>=0&&!reduced.matches ? .055*Math.exp(-q*9)*Math.sin(q*83) : 0;
        cam.fov=Math.max(42+(final?13:9)*high-9*focus,2*Math.atan(.46/Math.max(.34,cam.aspect))*180/Math.PI);
        cam.updateProjectionMatrix();
        cam.position.set(X+3.38-.34*zoom,1.19+.18*zoom+shake,Z+.47-.62*ease(0,4.9,t)+turn*.38);
        aim.set(X-.22,1.06+(final ? .33 : .23)*high-.11*lean+shake,Z+(at-Z)*.34);
        cam.lookAt(aim);cam.updateMatrixWorld(true);
        ghost.dark(1-ease(0,1.13,t));
        const flash=q>=0?Math.exp(-q*12):0;
        key.intensity=7.6+flash*18;rim.intensity=15+4*high;
        const root=m.root.position;
        root.x=X-.62+.12*lean;root.y=-.065*lean;root.z=at-.18+.07*high;
        m.root.rotation.y=Math.PI/2+turn*(side ? .79:.22)-lean*.12;
        if(side)root.z+=.18*Math.sin(whip*Math.PI);
        if(final)root.x+=.12*focus;
        hand.set(root.x+.22+.23*lean-.32*high,1.03+1.18*high-.11*lean,at-.6-.22*high+.46*lean);
        if(side){
            hand.z+=1.51*(lift-whip)-.36*lean;
            hand.x+=.46*(lift-whip);
            hand.y+=.11*Math.sin(7*t)*lift;
        }
        if(final)hand.z+=.42*high;
        hand.y+=recoil;
        claw.set(root.x+.42+.18*high,1.02+.41*high-.12*lean,root.z+.42+.22*lean);
        if(final)claw.lerp(hand,.89*high);
        if(side)claw.z-=.68*(lift-whip);

        m.update(dt,{speed:0,run:false,mood:"angry",open:1,grip:1,calm:0,lockEyes:true,
            headTilt:-.14*high+.12*lean,look:cam.position,
            rightTo:hand,leftTo:claw,ritual:{high,lean}},null,false);
        // The same interlocked links as in gameplay. Anchor one end to the
        // skinned fist and drive the free end through a delayed overhead sweep.
        m.handPos(hand);
        swing(m.chain,t,q,at,high,whip,recover);
        if(focus){
            if(m.faceCenter)m.faceCenter(face);else m.eyePos(face);
            face.y-=.034;
            cam.position.lerp(claw.set(face.x+1.02,face.y+.008,face.z+.02),focus);
            aim.lerp(face,focus);
            cam.lookAt(aim);cam.updateMatrixWorld(true);
            key.position.lerpVectors(hand.set(X+1.45,2.25,Z+.85),claw.set(face.x+.86,face.y+.12,face.z-.4),focus);
            key.intensity*=1-.77*focus;
        }else key.position.set(X+1.45,2.25,Z+.85);
        const liftAt=[.66,.92,1.18][left],windAt=[.36,.60,.46][left];
        if(old<liftAt&&t>=liftAt)sound("chain",1.68,1.03+.08*left,1.48);
        if(old<2.28&&t>=2.28)sound("growl",.54,.88+.05*left,.98);
        if(old<HIT-windAt&&t>=HIT-windAt){
            sound("chainSweep88",.64,.36/windAt);
            sound("chain",1.81,1.32,.61);
        }
        if(q>=0&&!hit){
            hit=true;slots[left].skull.visible=false;slots[left].pieces.visible=true;
            sound("skullHit88",.97,[.83,1.12,.98][left]);
            sound("chain",2.01,.85+left*.12,.65);
            if(final)sound("thud",.61,.79,.57);
        }
        if(old<HIT+.18&&t>=HIT+.18)sound("boneFall88",.58,1.05-left*.045);
        if(hit)scatter(left,q);
        dust.visible=hit&&q<.65;
        if(dust.visible){
            dust.material.opacity=.87*(1-ease(.11,.65,q));
            for(let k=0;k<dustPositions.count;k++){
                const radius=q*(.3+1.12*Math.abs(Math.sin(k*7.5)));
                dustPositions.setXYZ(k,X+radius*Math.cos(k*13),Math.max(Y,.73+q*(.53+1.4*Math.sin(k))-4.905*q*q),at+radius*Math.sin(k*13));
            }
            dustPositions.needsUpdate=true;
        }
        if(!left&&old<HIT+.91&&t>=HIT+.91){
            sound("glass",1.07,.81);sound("thud",.58,.68,.57);
        }
        if(!left&&old<HIT+1.22&&t>=HIT+1.22)sound("glassFall88",.33,1.24);
        if(!left&&old<HIT+1.56&&t>=HIT+1.56)sound("glassFall88",.56,.77);
        if(q>(left?1.42:3.32)){
            ended=true;document.body.classList.add("loss-menu");
            ghost.deathEl.inert=false;
            ghost.deathEl.classList.add("show");
        }
        return true;
    }
    sync(3);
    function afterDraw(canvas){
        if(active&&!left)crack.draw(canvas,time-HIT-.91);
    }
    return {start,clear,step,afterDraw,sync,slots,base,get shards(){return crack.count},get frozen(){return crack.captured},get active(){return active},get time(){return time},get hit(){return hit},get ended(){return ended}};
}

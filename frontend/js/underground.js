// Static finishes for the two underground areas. Decorations are batched by
// the existing room builder and do not change the game's walkable surfaces.
import * as T from "./vendor/three.module.js";
import { canvasTexture } from "./haunted.js";

const paint=(color,emissive=0)=>new T.MeshStandardMaterial({color,emissive,roughness:.8});
const lit=color=>new T.MeshBasicMaterial({color});
function randomStream(seed) {
    return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

// Keep mortar joints at the same scale in a short room and a long tunnel.
export function tileBox(o, tile) {
    const {x:w,y:h,z:d}=o.scale;
    o.geometry=o.geometry.clone();
    const uv=o.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
        const face=Math.floor(i/8);
        uv.setXY(i,uv.getX(i)*(face===0?d:w)/tile,uv.getY(i)*(face===1?d:h)/tile);
    }
    return o;
}

export function slate(warm=false) {
    const rand=randomStream(108);
    const map=canvasTexture(512,512,g=>{
        g.fillStyle=warm?"#48403c":"#1b2124";
        g.fillRect(0,0,512,512);
        for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
            const x=col*128+64*(row%2), y=row*128;
            const tone=Math.floor(rand()*15);
            g.fillStyle=warm?'rgb('+(117+tone)+','+(106+tone)+','+(94+tone)+')':
                'rgb('+(60+tone)+','+(69+tone)+','+(72+tone)+')';
            g.fillRect(x+2,y+2,124,124);
            g.fillStyle='#d6e6df35';g.fillRect(x+3,y+2,121,2);
            g.fillStyle='#05070855';g.fillRect(x+3,y+123,121,3);
            for(let k=0;k<11;k++){
                g.fillStyle=k%2?'#abbcb610':'#10171b13';
                g.beginPath();g.ellipse(x+12+rand()*100,y+12+rand()*100,rand()*42,rand()*17,rand()*2,0,Math.PI*2);g.fill();
            }
        }
        for(let k=0;k<26000;k++){
            g.fillStyle=k%2?'#17181427':'#c9c9be22';
            g.fillRect(rand()*512,rand()*512,1+rand()*2,1+rand()*2);
        }
    },true);
    return new T.MeshStandardMaterial({map,color:map?0xffffff:0x575a58,roughness:warm?.73:.61,bumpMap:map,bumpScale:.017});
}

export function parquet() {
    const rand=randomStream(204);
    const tex=canvasTexture(512,512,g=>{
        g.fillStyle='#503625';g.fillRect(0,0,512,512);
        for(let i=0;i<4;i++)for(let j=0;j<4;j++){
            g.save();g.translate(i*128+64,j*128+64);
            if((i+j)%2)g.rotate(Math.PI/2);
            for(let k=-2;k<2;k++){
                const y=k*32;
                g.fillStyle=['#98623e','#ad7650','#aa7049','#b37e54','#8b5c40'][Math.floor(rand()*5)];
                g.fillRect(-63,y+1,126,30);
                for(let q=0;q<38;q++){
                    const dy=y+3+rand()*26;
                    g.strokeStyle=q%3?'#391e0e1d':'#ffcf922e';
                    g.lineWidth=.4+rand();
                    g.beginPath();g.moveTo(-63,dy);
                    g.bezierCurveTo(-10,dy+rand()*4,23,dy-rand()*4,63,dy+rand()*2);g.stroke();
                }
                g.fillStyle='#ffe3af5c';g.fillRect(-63,y+1,126,1);
            }
            g.restore();
        }
    },true);
    if(tex)tex.repeat.set(4,3.4);
    return new T.MeshStandardMaterial({map:tex,color:tex?0xffffff:0x95613f,roughness:.71});
}

export function roomTrim(R,hx,hz) {
    const walnut=paint(0x563828), brass=paint(0xd4a459,0x291a0a);
    for(const s of [-1,1]){
        for(const [inset,width,m] of [[.34,.17,walnut],[.46,.026,brass],[.23,.022,brass]]){
            R.box(m,width,.005,2*(hz-inset)+width,s*(hx-inset),.001,0);
            R.box(m,2*(hx-inset)-width,.005,width,0,.001,s*(hz-inset));
        }
        for(const [y,h,m] of [[.02,.12,walnut],[.86,.075,walnut],[.94,.014,brass]]){
            R.box(m,.075,h,hz*2,s*(hx-.04),y,0);
            R.box(m,hx*2,h,.075,0,y,hz-.04);
            R.box(m,hx-.72,h,.075,s*(hx+.72)*.5,y,-hz+.04);
        }
        for(let z=-3.5;z<3.7;z+=.88)R.box(walnut,.059,.73,.036,s*(hx-.03),.135,z);
    }
    for(let x=-4;x<=4;x+=.8){
        R.box(walnut,.036,.73,.059,x,.135,hz-.03);
        if(Math.abs(x)>.7)R.box(walnut,.036,.73,.059,x,.135,-hz+.03);
    }
}

export function graveStairs(R,ax,bx) {
    const brass=paint(0xd8af60,0x553415), rail=paint(0x71422a,0x140a03);
    const pane=lit(0xffdc94),rim=paint(0x2d4144,0x0e1416);
    for(const [x,start,sign,y] of [[ax,-4.2,-1,0],[bx,-8.4,1,-3]]){
        for(let i=0;i<15;i++){
            const top=y-.2*(i+1), z=start+sign*(i+1)*.28;
            R.box(brass,1.56,.013,.038,x,top+.002,z-sign*.027);
            // A flush amber guide lights every third tread.
            if(i%3===1)for(const side of [-1,1]){
                const xx=x+side*.783;
                R.box(rim,.034,.14,.2,xx,top+.16,z-sign*.13);
                R.box(pane,.042,.042,.115,xx,top+.205,z-sign*.13);
            }
        }
        for(const side of [-1,1]){
            // The top flight is concealed by earth at y=-.04. Start its
            // handrail five treads down so the rail never pierces the cover.
            const first=sign<0?5:0, mid=(15+first)*.5;
            const xx=x+side*.714, z=start+sign*mid*.28;
            R.box(rail,.065,.063,Math.hypot(.28,.2)*(14.5-first),xx,y-mid*.2+.78,z,{rx:sign*Math.atan2(3,4.2)});
            for(const i of [1,5,9,13]){
                if(i<first)continue;
                const zz=start+sign*(i+.5)*.28;
                R.box(brass,.122,.038,.04,x+side*.737,y-.2*(i+1)+.84,zz);
            }
        }
    }
    // On the landing, a warm inset and a framed tile point to the second flight.
    R.box(rim,2.84,1.55,.055,-20.9,-2.58,-9.96);
    for(const y of [-2.54,-1.11])R.box(brass,2.75,.026,.065,-20.9,y,-9.947);
    for(const x of [ax,bx]){
        R.box(rail,.18,.62,.09,x,-2.13,-9.90);
        R.box(pane,.102,.44,.105,x,-2.04,-9.88);
        for(const y of [-2.08,-1.60])R.box(brass,.22,.043,.18,x,y,-9.85);
    }
    for(const s of [-1,1]){
        R.box(brass,2.96,.008,.024,-20.9,-2.999,-9.2+s*.59);
        R.box(brass,.024,.008,1.2,-20.9+s*1.48,-2.999,-9.2);
        R.box(brass,.024,.008,1.3,bx+s*.59,-5.999,-3.55);
    }
}

function plaque(words,tint) {
    const rand=randomStream(58);
    const map=canvasTexture(512,128,(g,w,h)=>{
        g.fillStyle=tint;g.fillRect(0,0,w,h);
        g.lineWidth=4;g.strokeStyle='#dbc99f';g.strokeRect(8,8,w-16,h-16);
        g.fillStyle='#f6e7c3';g.font='bold 56px sans-serif';g.textAlign='center';g.textBaseline='middle';
        g.fillText(words,w/2,h/2+3,w-74);
        for(const x of [23,w-23])for(const y of [24,h-24]){
            g.fillStyle='#181e20';g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();
        }
        for(let i=0;i<850;i++){
            g.fillStyle='#0e111445';g.fillRect(rand()*w,rand()*h,rand()*6,rand()*2);
        }
    });
    return new T.MeshBasicMaterial({map,color:0xd9c8ab});
}

export function cellarDetails(R,hx,hz) {
    const iron=paint(0x372f2a),pipe=paint(0x815033);
    for(const z of [-2.5,-.8,.8,2.5]){
        R.box(iron,hx*2,.18,.16,0,3.42,z);
        for(const s of [-1,1])R.box(iron,.12,.56,.14,s*(hx-.18),3.04,z,{rz:-s*.67});
    }
    for(const x of [-1.75,-1.49]){
        R.box(pipe,.103,.105,2*hz,x,3.245,0);
        for(let z=-2.5;z<3;z+=1.65)R.box(iron,.14,.17,.07,x,3.2,z);
    }
    // A drain set into the walking surface without adding collision obstacles.
    R.box(iron,.82,.009,.43,.54,.001,.1);
    for(let i=0;i<14;i++)R.box(pipe,.024,.008,.38,.164+i*.058,.01,.1);
}

export function junctionDetails(P,J,A,B) {
    const rust=paint(0x875437), frame=paint(0x352920),guide=paint(0xc79958,0x39250d);
    for(const [x,z,ry,words,color] of [[J.x1-.03,A.z,-Math.PI/2,'STORE ROOM','#244749'],[B.x,J.z1-.03,Math.PI,'BOX ROOM','#68372a']]){
        const u=Math.cos(ry),v=-Math.sin(ry);
        for(const side of [-1,1]){
            P.box(frame,.108,3.05,.105,x+side*.759*u,0,z+side*.759*v,{ry});
            for(const y of [.15,2.68])P.box(rust,.13,.12,.13,x+side*.759*u,y,z+side*.759*v,{ry});
        }
        P.box(frame,1.67,.285,.10,x,3.005,z,{ry});
        P.pln(plaque(words,color),1.41,.246,x+Math.sin(ry)*.056,3.15,z+Math.cos(ry)*.056,{ry});
        for(let i=0;i<3;i++)P.box(guide,1.35,.006,.032,x+Math.sin(ry)*(.20+i*.092),.001,z+Math.cos(ry)*(.20+i*.092),{ry});
    }
}

// Drain, risers and stopcock stay on the narrow pier between the two doors.
export function pumpCorner(P,J) {
    const copper=paint(0x977158),oxide=paint(0x663527),iron=paint(0x334344);
    const x=J.x1-.158,z=J.z1-.29;
    for(const d of [0,.29]){
        P.cyl(d?iron:copper,.092,J.h,x,0,z-d);
        for(const h of [.18,.42,1.88,2.05,3.05])P.cyl(oxide,.135,.055,x,h,z-d);
    }
    P.cyl(iron,.155,.21,x-.09,1.18,z-.29,{rz:Math.PI/2});
    const wheel=new T.TorusGeometry(.174,.021,6,16);
    P._m(wheel,oxide,1,1,1,x-.21,1.25,z-.29,{ry:Math.PI/2});
    for(const a of [0,Math.PI/3,-Math.PI/3])P.box(oxide,.028,.027,.35,x-.21,1.237,z-.29,{rx:a});
    const dx=J.x1-.56,dz=J.z1-.53;
    P.box(iron,.48,.01,.39,dx,.006,dz);
    for(let k=-4;k<=4;k++)P.box(copper,.019,.008,.34,dx+.05*k,.017,dz);
    P.box(iron,1.17,.117,.038,J.x1-.585,.025,J.z1-.022);
    P.box(iron,.038,.117,1.425,J.x1-.022,.025,J.z1-.712);
}

// Soft contact shadows in the hidden room, in a single batch.
export function roomShadows(R,hx,hz){
    const map=canvasTexture(64,64,g=>{
        const fade=g.createRadialGradient(32,32,0,32,32,32);
        fade.addColorStop(0,"#000000ea");fade.addColorStop(.57,"#000000b9");fade.addColorStop(1,"#00000000");
        g.fillStyle=fade;g.fillRect(0,0,64,64);
    },false);
    if(!map)return;
    const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.64,depthWrite:false});
    for(const [x,z,w,l] of [[-hx+.75,.3,1.48,2.8],[hx-.8,-1.3,1.15,2.21],[0,hz-.6,2.94,1.2],
        [-2.5,hz-.8,1.56,1.44],[2.5,hz-.8,1.56,1.44],[hx-1.65,-1.2,.82,.88]]){
        R.pln(mat,w,l,x,.013,z,{rx:-Math.PI/2});
    }
}

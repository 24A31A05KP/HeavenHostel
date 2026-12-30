// A single shared shell and a single shared lid for the whole hostel.
// Local +X faces the player. Mirror the hardware for rooms on the other side.
import * as THREE from "./vendor/three.module.js";

let kit;
function buildKit(){
    const steel=0x484846, rim=0x777469, brass=0xc59851, patina=0x735838;
    const cloth=0x522b28, leather=0x743a22, shadow=0x211a18;
    const cube=new THREE.BoxGeometry(), barrel=new THREE.CylinderGeometry(.5,.5,1,10);
    function batch(){
        const positions=[],normals=[],colors=[],indices=[];
        function part(tint,x,y,z,w,h,d,shape=cube,rz=0,rx=0){
            const geo=shape.clone().scale(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z);
            const offset=positions.length/3, color=new THREE.Color(tint);
            positions.push(...geo.attributes.position.array);
            normals.push(...geo.attributes.normal.array);
            for(let i=0;i<geo.attributes.position.count;i++)colors.push(color.r,color.g,color.b);
            for(const i of geo.index.array)indices.push(i+offset);
            geo.dispose();
        }
        function finish(){
            const g=new THREE.BufferGeometry();
            for(const [key,list] of Object.entries({position:positions,normal:normals,color:colors}))
                g.setAttribute(key,new THREE.Float32BufferAttribute(list,3));
            g.setIndex(indices);
            return g;
        }
        return {part,finish};
    }
    const body=batch(), lid=batch(), b=body.part, l=lid.part;
    b(shadow,0,.022,0,.6,.036,.95);
    l(steel,0,.028,0,.6,.056,.95);
    l(cloth,0,-.003,0,.49,.007,.84);
    l(leather,0,-.009,0,.036,.009,.81);
    for(const s of [-1,1]){
        // Lining, rolled lips, end panels and folded corner guards.
        b(cloth,s*.28,.243,0,.04,.406,.95);
        b(cloth,0,.243,s*.455,.52,.406,.04);
        b(rim,s*.281,.437,0,.048,.023,.962);
        b(rim,0,.437,s*.456,.526,.023,.05);
        b(steel,s*.299,.036,0,.012,.048,.95);
        b(steel,0,.036,s*.474,.6,.048,.012);
        l(rim,s*.299,.019,0,.016,.021,.966);
        l(rim,0,.019,s*.475,.598,.021,.016);
        l(steel,s*.289,.058,0,.026,.009,.954);
        l(steel,0,.058,s*.465,.56,.009,.022);
        for(const end of [-1,1]){
            b(steel,end*.301,.237,s*.455,.012,.406,.045);
            b(steel,end*.28,.237,s*.476,.044,.406,.012);
            b(shadow,end*.253,.01,s*.424,.08,.02,.079);
            for(const y of [.07,.40])b(rim,end*.308,y,s*.453,.014,.008,.014,barrel,Math.PI/2);
            l(rim,end*.271,.06,s*.443,.064,.012,.067);
            l(brass,end*.271,.067,s*.443,.014,.006,.014,barrel);
        }
        // Rear hinge pins, front hasps and matching bands travel with the lid.
        const z=s*.335;
        b(rim,-.303,.45,z,.025,.126,.025,barrel,0,Math.PI/2);
        b(steel,.303,.251,z,.012,.377,.037);
        b(patina,.314,.392,z,.017,.108,.07);
        b(brass,.325,.365,z,.012,.028,.045);
        l(rim,0,.06,z,.602,.01,.036);
        l(brass,.311,.021,z,.023,.084,.056);
        l(brass,.324,-.008,z,.019,.055,.035);
        l(shadow,.335,-.016,z,.005,.018,.013);
        l(rim,0,-.011,z,.45,.014,.023);
        // Forged rings and leather drop handle.
        b(patina,.31,.358,s*.109,.02,.058,.043);
        b(brass,.327,.359,s*.109,.032,.024,.032,barrel,0,Math.PI/2);
        b(rim,.335,.324,s*.109,.015,.067,.016);
        b(brass,.335,.294,s*.094,.024,.024,.04);
    }
    b(leather,.335,.294,0,.027,.029,.164);
    cube.dispose();barrel.dispose();
    return {body:body.finish(),lid:lid.finish(),skin:new THREE.PlaneGeometry(),
        mat:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.24})};
}

export function fitTrunk(parent,x,dir,art,number){
    const k=kit??=buildKit();
    const body=new THREE.Mesh(k.body,k.mat);
    body.position.set(x,0,8);
    body.scale.x=dir;
    body.name="Trunk_"+number;
    parent.add(body);
    const pivot=new THREE.Group();
    pivot.name="Lid_"+number;
    pivot.position.set(x-.30*dir,.45,8);
    parent.add(pivot);
    const lid=new THREE.Mesh(k.lid,k.mat);
    lid.scale.x=dir;
    lid.position.x=.30*dir;
    pivot.add(lid);
    // Keep stencils readable on both sides without stretching them over thin edges.
    function panel(target,material,x,y,z,w,h,ry,rx=0){
        const m=new THREE.Mesh(k.skin,material);
        m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.set(rx,ry,0);
        target.add(m);
    }
    panel(parent,art[dir>0?0:1],x+.301*dir,.24,8,.94,.41,dir*Math.PI/2);
    for(const s of [-1,1])panel(parent,art[s>0?4:5],x,.24,8+s*.476,.587,.41,s>0?0:Math.PI);
    panel(pivot,art[2],.30*dir,.057,0,.596,.944,0,-Math.PI/2);
    return pivot;
}

import * as T from "./vendor/three.module.js";

// Plaster, salt stains and the enamel mess signs are drawn locally.
function paint(label,tiles=false){
    const c=document.createElement("canvas");c.width=512;c.height=256;
    const g=c.getContext("2d");
    let seed=17;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    g.fillStyle=tiles?"#34372f":"#1a3835";g.fillRect(0,0,512,256);
    if(tiles){
        for(let j=0;j<4;j++)for(let i=0;i<8;i++){
            g.fillStyle=j===2?"#426b65":rnd()<.6?"#b9b395":"#aba994";
            g.fillRect(i*64+1,j*64+1,62,62);
            g.fillStyle="#ffffff33";g.fillRect(i*64+1,j*64+1,62,2);
        }
    }else{
        g.strokeStyle="#c89e62";g.lineWidth=6;g.strokeRect(8,8,496,240);
        g.fillStyle="#efe1b0";g.textAlign="center";g.font="bold 34px Georgia";g.fillText("HEAVEN HOSTEL",256,68);
        g.font="bold 77px Georgia";g.fillText(label,256,158,448);
        g.font="24px monospace";g.fillText("DINNER   7 PM – 9 PM",256,211);
    }
    for(let i=0;i<2800;i++){
        g.fillStyle=i%2?"#341e0e24":"#120c0626";
        g.fillRect(rnd()*512,rnd()*256,rnd()*5,rnd()**7*23+1);
    }
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    return new T.MeshStandardMaterial({map:t,roughness:.74});
}
let stock;
function supplies(){
    const mat=(color,metalness=.13)=>new T.MeshStandardMaterial({color,metalness,roughness:.69});
    return stock??={steel:mat(0x969997,.52),enamel:mat(0xc8bf99),bronze:mat(0xb07e40,.4),
        dark:mat(0x241f1c),oak:mat(0x60412e),paint:mat(0x285458),red:mat(0x72251b),
        tile:paint("",true),sign:paint("KITCHEN"),mess:paint("MESS"),lamp:new T.MeshBasicMaterial({color:0xffd297})};
}
function vessel(R,x,y,z,d,h,mat){
    const {steel,dark}=supplies();
    R.cyl(mat,d,h,x,y,z);R.cyl(steel,d+.016,.018,x,y+h,z);
    R.cyl(dark,d*.86,.006,x,y+h+.018,z);
    R.cyl(mat,d*.9,.022,x,y+h+.024,z);
    R.cyl(dark,.045,.042,x,y+h+.045,z);
    for(const a of [-1,1])R.box(dark,.084,.026,.05,x+a*d*.56,y+h*.69,z);
}
export function messCounter(R){
    // Reuse the corridor water station. Keep the room door and the hiding spot clear.
    const {steel,enamel,bronze,paint,dark,mess,tile}=supplies();
    R.box(paint,1.58,.82,.46,8.59,.03,-3.46);
    R.collider(1.58,.91,.46,8.59,0,-3.46);
    R.box(steel,1.66,.044,.53,8.59,.85,-3.44);
    for(const x of [8.2,8.97]){
        R.box(dark,.73,.7,.024,x,.08,-3.22);
        R.box(paint,.68,.65,.024,x,.102,-3.202);
        R.box(bronze,.14,.026,.038,x,.63,-3.175);
    }
    R.box(tile,1.64,.82,.02,8.59,.9,-3.707);
    R.box(mess,1.06,.53,.05,8.59,1.82,-3.671);
    vessel(R,8.1,.895,-3.45,.31,.26,steel);
    for(let i=0;i<6;i++)R.cyl(i%2?steel:enamel,.23,.019,8.46,.895+i*.019,-3.38);
    R.cyl(steel,.435,.04,8.7,1.444,-3.3);
    R.box(bronze,.052,.048,.13,8.7,1.02,-3.07);
    R.cyl(steel,.033,.056,8.7,.978,-3.016);
    for(const x of [9.05,9.2])R.cyl(steel,.093,.156,x,.896,-3.34);
}

export function kitchenDetails(R){
    const {steel,enamel,bronze,dark,oak,paint,red,tile,sign,lamp}=supplies();
    R.box(sign,1.42,.59,.058,12.47,1.29,17.313);
    R.box(dark,1.49,.08,.32,12.47,1.93,17.21);
    R.box(lamp,1.19,.03,.069,12.47,1.897,17.194);
    for(const x of [13.82,15.18])R.box(oak,.085,2.23,.104,x,0,17.339);
    R.box(oak,1.45,.107,.11,14.5,2.13,17.339);
    // Smoke hood, draft pipe and old hinged stove doors.
    R.box(dark,.85,.16,1.55,11.6,1.79,20);
    R.box(steel,.88,.038,1.58,11.6,1.78,20);
    R.box(steel,.34,1.18,.45,11.45,1.91,20);
    for(const z of [19.65,20.35]){
        R.box(dark,.06,.32,.55,12.15,.2,z);
        R.box(red,.036,.23,.44,12.19,.24,z);
        for(let i=0;i<4;i++)R.box(dark,.016,.026,.31,12.216,.27+i*.05,z);
        R.box(steel,.08,.024,.1,12.2,.47,z);
        for(const a of [-1,1])R.box(dark,.074,.032,.13,11.7,.85,z+.235*a);
    }
    R.cyl(dark,.09,.047,11.7,1.011,19.65);
    // Grouted backsplash. All doors face into the kitchen.
    for(const bx of [12.2,16.5]){
        R.box(tile,1.94,.73,.026,bx,.89,22.31);
        R.box(dark,1.94,.043,.065,bx,.921,22.28);
        for(const a of [-1,1]){
            const x=bx+.47*a;
            for(const y of [.075,1.58]){
                const z=y<1?21.802:22.099;
                R.box(dark,.907,.64,.037,x,y,z);
                R.box(paint,.87,.604,.027,x,y+.018,z-.024);
                R.box(bronze,.027,.176,.047,x-.32*a,y+.25,z-.051);
            }
        }
        R.box(steel,1.4,.028,.028,bx,1.48,22.096);
        for(let i=0;i<5;i++){
            const x=bx-.57+i*.28;
            R.cyl(steel,.016,.26,x,1.21,22.09);
            R.sph(i%2?bronze:steel,.093,x,1.2,22.09);
        }
    }
    // Deep sink with a bent tap, drain board and exposed trap.
    R.box(steel,2.36,.049,.57,14.35,.86,22.088);
    R.box(dark,.76,.163,.43,14.5,.699,22.08);
    R.cyl(steel,.08,.69,14.5,.029,22.08);
    for(let i=0;i<9;i++)R.box(steel,.023,.008,.34,13.36+i*.061,.91,22.09);
    R.cyl(steel,.044,.319,14.43,.908,22.28);
    R.box(steel,.045,.041,.23,14.43,1.201,22.18);
    R.cyl(steel,.05,.095,14.43,1.13,22.078);
    R.box(red,.136,.025,.04,14.43,1.066,22.28);
    vessel(R,12.06,.913,22.08,.336,.238,steel);
    vessel(R,15.94,.913,22.07,.29,.29,bronze);
    for(let i=0;i<4;i++){
        const x=16.34+i*.19,h=.19+.06*(i%2);
        R.cyl(i%2?enamel:red,.149,h,x,.91,22.16);
        R.cyl(bronze,.161,.023,x,.91+h,22.16);
    }
    for(let i=0;i<6;i++)R.cyl(steel,.32,.027,14.6,.307+.027*i,19.89);
    for(let i=0;i<3;i++)R.box(oak,.42,.04,.36,15.37,.304+i*.045,19.84);
    for(const x of [14.5,14.9,15.3]){
        R.cyl(dark,.21,.008,x,.947,x===14.9?19.98:19.78);
        R.cyl(enamel,.2,.009,x,.956,x===14.9?19.98:19.78);
        R.box(steel,.018,.009,.176,x+.152,.922,19.79);
        R.sph(steel,.045,x+.152,.94,19.695);
    }
    R.box(dark,1.18,.06,.32,14.9,2.39,19.97);
    R.box(lamp,1.08,.032,.18,14.9,2.356,19.97);
    for(const x of [14.46,15.34])R.cyl(dark,.018,.72,x,2.44,19.97);
}

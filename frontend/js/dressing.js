// Static dressing is merged by the existing room builder. Never consume the puzzle RNG.
import * as T from "./vendor/three.module.js";
import {canvasTexture, M, U} from "./haunted.js";
const half=Math.PI/2;
import { fabric } from "./night70.js";
const palette=["#365053","#80513b","#565840","#49415b","#764345","#405573"];
const clubs=["NIGHT SKY","CROSS COUNTRY","BOTANY","READING ROOM","ATHLETICS","FIELD SURVEY"];
const stock=new Map();
function paint(color){
    if(!stock.has(color))stock.set(color,new T.MeshStandardMaterial({color,roughness:.87}));
    return stock.get(color);
}
const brass=()=>paint("#ac8451"), iron=()=>M().iron;
let atlas;
function prints(){
    if(atlas)return atlas;
    const tex=canvasTexture(1024,1024,g=>{
        for(let i=0;i<32;i++){
            const k=i%6, number=(1+Math.floor(i/8))*100+i%8+1;
            g.save();g.translate(i%4*256,Math.floor(i/4)*128);
            g.fillStyle="#cabc95";g.fillRect(0,0,256,128);
            g.fillStyle=i<24?palette[k]:"#203535";g.fillRect(4,4,248,120);
            g.fillStyle="#dfc99c";g.strokeStyle=g.fillStyle;g.lineWidth=2;g.textAlign="center";
            if(i>=24){
                g.font="bold 29px Georgia";g.fillText(["RECEPTION","BURIAL GROUND","WATER WORKS","NORTH"][i-24]||"",128,74,225);
            }else{
                const title=number===104?"WARDEN   /   RECORDS":number===204?"HOMEWARD":clubs[k];
                g.font="bold 17px Georgia";g.fillText(title,128,111);
                g.font="11px monospace";g.fillText("HH   "+number,44,22);
                const dot=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
                const line=(...pts)=>{g.beginPath();for(const p of pts)g.lineTo(...p);g.stroke()};
                const a=Math.floor(i/6);
                if(k===0){
                    for(let j=0;j<16;j++)dot(77+(j*73+i*7)%152,15+(j*17+i*5)%67,1.4);
                    dot(104+a*19,54,21);g.fillStyle=palette[k];dot(115+a*19,49,19);
                }else if(k===1||number===204){
                    dot(154+a*9,33,13);
                    line([19,82],[72,39],[103,62],[130,28],[200,83],[232,83]);
                    line([66,82],[120,63],[160,78],[210,50],[232,62]);
                }else if(k===2){
                    for(let j=-3;j<=3;j++){g.save();g.translate(128,85);g.rotate(j*.35);
                        g.beginPath();g.ellipse(0,-30,6,27+3*a,0,0,7);g.fill();g.restore()}
                }else if(k===3){
                    for(let j=0;j<10;j++)g.strokeRect(68+j*12,82-(j*29+i)%40-24,9,24+(j*29+i)%40);
                }else if(k===4){
                    for(let j=0;j<4;j++)line([30+j*22,79],[83+j*22,29],[178+j*13,29]);
                    g.font="bold italic 36px Georgia";g.fillText("XI",180,77);
                }else{
                    g.save();g.translate(128,53);g.rotate(a*.42);
                    g.beginPath();g.arc(0,0,33,0,7);g.stroke();
                    line([0,-40],[10,0],[0,40],[-10,0],[0,-40],[0,40]);g.restore();
                }
            }
            g.fillStyle="#100e0a33";
            for(let j=0;j<225;j++)g.fillRect((j*151)%256,(j*j*71+19*j+i)%127,1+j%5,1);
            g.restore();
        }
    },false);
    return atlas=new T.MeshStandardMaterial({map:tex,roughness:1});
}
function plaque(R,i,w,h,x,y,z,ry){
    const p=R.pln(prints(),w,h,x,y,z,{ry});
    p.geometry=p.geometry.clone();
    const uv=p.geometry.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,(i%4+.01+uv.getX(j)*.98)/4,
        (7-Math.floor(i/4)+.015+uv.getY(j)*.97)/8);
}
export function dorm(R,f,n,s,door){
    const i=(f-1)*8+n-1, id=f*100+n, m=M();
    const x=s<0?R.lx0:R.lx1, z=2.65+i%3*1.45;
    const tint=R.linen=paint(palette[i%6]);
    // Keep a single batch for the room's matching cloth and trim.
    if(!tint.map)tint.map=fabric(canvasTexture);
    R.bedding=tint;
    const timber=m.wood;
    // Leave a clear passage through the door and around both cupboards.
    for(const sign of [-1,1]){
        R.box(timber,.092,3.05,.08,door+sign*.765,0,.157);
        R.box(iron(),.11,.21,.1,door+sign*.765,0,.17);
    }
    R.box(timber,1.69,.12,.11,door,3,.165);
    R.box(brass(),1.74,.024,.13,door,3.1,.17);
    const cx=(R.lx0+R.lx1)/2;
    const len=1.55+.38*(n%4);
    R.box(tint,1.06,.004,len,cx,.004,4.4);
    for(const sign of [-1,1])for(let j=0;j<1+f;j++)
        R.box(m.cloth,.99,.002,.022,cx,.008,4.4+sign*(len*.5-.08-j*.056));
    R.box(timber,.085,.89,1.72,x-s*.06,2.47,z);
    plaque(R,i,1.61,.8,x-s*.11,2.915,z,-s*half);
    // Room 104 gets a full filing rack. Other shelves display items for the resident club.
    const rows=id===104?3:1;
    for(let r=0;r<rows;r++){
        const y=2.12-.41*r, pos=id===104?7.33:6.56;
        R.box(timber,.23,.045,1.22,x-s*.16,y,pos);
        for(const d of [-.48,.48])R.box(iron(),.16,.13,.025,x-s*.145,y-.09,pos+d);
        if(i%6===4){
            for(const j of [-1,0,1]){
                const a=pos+j*.32;
                R.cyl(iron(),.13,.05,x-s*.16,y+.045,a);
                R.cyl(brass(),.035,.14,x-s*.16,y+.095,a);
                R.sph(brass(),.14,x-s*.16,y+.24,a);
            }
        }else if(i%6===2){
            for(const j of [-1,1]){
                R.cyl(tint,.17,.14,x-s*.16,y+.045,pos+j*.32);
                fern(R,x-s*.16,pos+j*.32,.37,y+.18);
            }
        }else{
            for(let b=0;b<(id===104?10:4+i%5);b++){
                const h=.19+.025*((i+3*b+r)%5),a=pos-.48+b*.105;
                R.box(b%3===0?m.cloth:tint,.165,h,.096,x-s*.18,y+.045,a);
                R.box(m.note,.012,.044,.06,x-s*.266,y+.14,a);
            }
        }
    }
}
export function bath(R,x,d,inner){
    const m=M(),a=R.linen;
    for(const wall of [x+d*.055,inner-d*.109]){
        R.box(a,.042,.098,2.16,wall,1.45,9.35);
        R.box(m.porcelain,.046,.021,2.16,wall,1.56,9.35);
    }
    R.box(a,2.57,.098,.06,x+d*1.32,1.45,10.44);
    R.box(m.steel,.06,.82,.62,x+d*.102,1.15,8.95);
    R.box(paint("#496169"),.028,.746,.55,x+d*.145,1.19,8.95);
    R.box(m.porcelain,.195,.036,.68,x+d*.15,1.134,8.95);
    R.cyl(m.steel,.034,.123,x+d*.116,.96,8.95);
    R.box(m.steel,.17,.03,.03,x+d*.19,1.06,8.95);
    R.box(iron(),.03,.03,.82,inner-d*.186,1.38,9.63);
    R.box(m.cloth,.04,.64,.45,inner-d*.203,.777,9.62);
    R.box(a,.045,.03,.455,inner-d*.207,.81,9.62);
    R.box(iron(),.24,.009,.24,x+d*1.94,.018,9.9);
    for(let j=-2;j<=2;j++)R.box(m.steel,.02,.004,.21,x+d*1.94+j*.043,.027,9.9);
    for(const pos of [1.386,2.648])R.box(m.wood,.06,2.22,.21,x+d*pos,0,8.2);
    R.box(m.wood,1.34,.07,.21,x+d*2.019,2.19,8.2);
    for(const y of [.23,1.86])R.cyl(brass(),.039,.13,x+d*1.428,y,8.14);
}
export function sash(R,x){
    const m=M();
    R.box(m.wood,.063,1.736,.09,x,1.05,10.33);
    R.box(m.wood,1.66,.07,.094,x,1.87,10.33);
    R.box(brass(),.146,.032,.043,x,1.89,10.265);
    for(const d of [-.67,.67])R.box(m.wood,.073,.18,.145,x+d,.803,10.36,{rx:-.46});
}
export function reception(R){
    const m=M();
    for(let j=-7;j<8;j++)R.box(m.wood,.047,.54,.067,13.332,.05,-2.6+j*.129);
    R.box(brass(),.05,.03,2.01,13.3,.61,-2.6);
    plaque(R,24,.86,.364,13.286,.367,-2.6,-half);
    R.cyl(iron(),.186,.03,13.62,1,-2.41);
    R._m(U.sph,brass(),.154,.118,.154,13.62,1.057,-2.41);
    R.cyl(brass(),.042,.044,13.62,1.11,-2.41);
    R.cyl(iron(),.225,.033,14.1,1,-3.27);
    R.cyl(brass(),.03,.425,14.1,1,-3.27);
    R.cyl(paint("#345952"),.317,.173,14.1,1.37,-3.27);
}
export function rooftop(R,RR,y){
    for(const h of [.47,.79,1.34,1.61])RR.cyl(iron(),1.531,.044,-1.8,y+h,-10.6);
    RR.cyl(iron(),.56,.09,-1.8,y+1.7,-10.6);
    RR.cyl(brass(),.061,1.33,-1.18,y,-10.05);
    RR.box(iron(),.17,.024,.024,-1.18,y+.49,-10.05);
    for(const z of [-12.7,-7.3])RR.box(iron(),8.52,.048,.19,0,y+.5,z);
    for(const x of [-4.2,4.2])for(const z of [-11.68,-8.32])
        RR.box(iron(),.185,.048,2.08,x,y+.5,z);
    for(let j=0;j<7;j++)RR.box(brass(),.36,.012,.082,3.92-j*.59,y+.012,-9.4);
    RR.box(iron(),1.29,.42,.08,1.84,2.44,-7.336);
    plaque(RR,26,1.23,.38,1.84,2.65,-7.29,0);
    // Weather vane above the back parapet, clear of the tank hiding spot.
    RR.cyl(iron(),.054,2.57,3.76,y+.02,-12.67);
    RR.box(brass(),1.42,.049,.055,3.76,y+2.12,-12.67);
    for(const a of [-1,1])RR.box(brass(),.32,.043,.048,4.345,y+2.12+a*.089,-12.67,{rz:-a*.57});
    RR.box(iron(),.31,.34,.047,3.14,y+1.98,-12.67);
    for(const s of [-1,1])for(let j=0;j<8;j++)
        R.box(brass(),.096,.01,.44,11.33+s*1.81,.084,-3.45+j*.99);
}
let blade;
function fern(R,x,z,size,y=.025){
    if(!blade){
        blade=new T.BufferGeometry();
        blade.setAttribute("position",new T.Float32BufferAttribute([0,0,0,-.102,.53,.29,0,1,.88,.102,.53,.29],3));
        blade.setAttribute("uv",new T.Float32BufferAttribute([0,0,0,.5,.5,1,1,.5],2));
        blade.setIndex([0,1,2,0,2,3]); blade.computeVertexNormals();
    }
    for(let j=0;j<11;j++){
        const mat=paint(j%3?"#425336":"#797344");
        mat.side=T.DoubleSide;
        R._m(blade,mat,size,size*(.48+.28*Math.cos(j*4)),size*(.56+.26*Math.sin(j*7)),x,y,z,{ry:j*2.4+x});
    }
}
export function roots(R,x,z,s,detail){
    for(let j=0;j<(detail>1?4:1);j++){
        const a=j*2.4+z;
        fern(R,x+Math.cos(a)*s*.61,z+Math.sin(a)*s*.61,s*(.47+.087*j));
    }
}
export function memorial(R,x,z){
    const stone=paint("#77756b");
    for(const d of [-1,1])R.box(stone,.073,.077,1.82,x+d*.459,.113,z+1);
    R.box(stone,.99,.079,.079,x,.116,z+1.91);
    if(Math.sin(x*3+z)>0){
        fern(R,x+.26,z+.44,.31,.14);
        for(let j=0;j<4;j++)R.sph(j%2?brass():M().cloth,.073,x+.26+.065*Math.sin(j*4),.273+j*.015,z+.44+j*.04);
    }
}
export function burialGate(R){
    const stone=paint("#77756b");
    R.box(iron(),.115,.52,2.64,-17.5,2.12,-5);
    plaque(R,25,2.48,.46,-17.434,2.39,-5,half);
    for(const z of [-6.5,-3.5]){
        fern(R,-17.1,z,.73);fern(R,-18.13,z,.49);
        R.box(iron(),.312,.064,.312,-17.5,1.945,z);
        R.box(brass(),.238,.41,.238,-17.5,2.01,z);
        if(!stock.has("lamp"))stock.set("lamp",new T.MeshBasicMaterial({color:0xffc783}));
        R.box(stock.get("lamp"),.25,.329,.153,-17.5,2.056,z);
        for(const h of [2.131,2.289])R.box(iron(),.271,.018,.196,-17.5,h,z);
        for(const d of [-1,1])R.box(iron(),.254,.42,.024,-17.5,2.01,z+d*.095);
        R.box(iron(),.332,.069,.332,-17.5,2.42,z);
    }
    // End the paving before the eastern grave. Bend south into the open aisle.
    const path=[[-16.35,-5],[-17,-5],[-17.65,-5],[-17.65,-4.35],[-17.65,-3.7],
        [-18.3,-3.7],[-18.95,-3.7],[-19.6,-3.7],[-20.25,-3.7]];
    path.forEach(([x,z],i)=>R.box(i%3?stone:paint("#565953"),.608,.029,.605,
        x,.003,z,{ry:.037*Math.sin(i*5)}));
}

// The memorial stays inside the pedestal of the existing non-interactive statue.
export function mourner(R,e){
    const x=-21,z=1;
    const arch=new T.LatheGeometry([[.344,0],[.328,.1],[.236,.68],[.25,1.08],[.318,1.24],[.194,1.38],[.156,1.43]]
        .map(([r,h])=>new T.Vector2(r,h)),10);
    R.cyl(e.stone,.83,.37,x,0,z);
    R.cyl(e.stone,.87,.083,x,.37,z);
    R.cyl(e.band,.73,.08,x,.453,z);
    R._m(arch,e.stone,1,1,.9,x,.53,z);
    // Shoulders, a bowed hood and the two hands gathered in front.
    R._m(U.sph,e.stone,.58,.61,.56,x,2.04,z-.04,{rx:-.35});
    R._m(U.sph,e.blackIron,.329,.38,.173,x,1.99,z-.222,{rx:-.32});
    const rim=new T.TorusGeometry(.18,.046,5,13);
    R._m(rim,e.stone,1,1.13,.84,x,1.996,z-.237,{rx:-.32});
    R._m(U.sph,e.stone,.192,.248,.122,x,1.942,z-.276,{rx:-.43});
    for(const k of [-1,1])
        R._m(U.sph,e.blackIron,.043,.019,.018,x+.042*k,1.946,z-.33,{rz:k*.28});
    for(const s of [-1,1]){
        R._m(U.cyl,e.stone,.204,.55,.211,x+.196*s,1.566,z-.173,{rx:-.55,rz:-s*.52});
        R._m(U.sph,e.stone,.105,.207,.119,x+.046*s,1.56,z-.351,{rx:-.16,rz:s*.31});
        for(let j=0;j<3;j++)R._m(U.cone,e.stone,.093,1.06,.096,x+s*(.045+.089*j),1.056,z-.259+.022*j*j,{rx:.05});
    }
    R.decal(e.shadeDisc,1.95,1.75,x,z,0);
}
let epitaph;
export function headstone(R,e,x,z,cross){
    R.decal(e.shadeDisc,1.68,1.02,x,z-.12,0);
    R.box(e.stone,.69,.182,.295,x,.133,z);
    R.box(e.stone,.61,.048,.238,x,.316,z);
    if(cross){
        R.cyl(e.stone,.305,.175,x,.713,z,{rx:Math.PI/2});
        return;
    }
    if(!epitaph){
        const map=canvasTexture(256,256,g=>{
            g.fillStyle="#454846";g.fillRect(0,0,256,256);
            g.strokeStyle="#978c74";g.lineWidth=4;g.strokeRect(6,6,244,244);
            g.fillStyle="#c6b696";g.textAlign="center";g.font="bold 36px Georgia";
            g.fillText("AT REST",128,141);
            g.fillRect(65,172,126,3);
            for(let i=-2;i<=2;i++){
                g.save();g.translate(128,87);g.rotate(i*.61);
                g.beginPath();g.ellipse(0,-22,6,19,0,0,7);g.fill();g.restore();
            }
            for(let i=0;i<300;i++){g.fillStyle="#23242142";g.fillRect((i*43)%256,(i*97)%243,i%14,3);}
        },false);
        epitaph=new T.MeshStandardMaterial({map,roughness:.93});
    }
    for(const s of [-1,1])R.pln(epitaph,.435,.405,x,.701,z+s*.074,{ry:s<0?Math.PI:0});
}

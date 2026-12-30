// Surface details are baked into existing canvases once, before normal map
// construction and tile encoding. This generator never advances the case seed.
export function weather(g,n,w,h,kind){
    let seed=8027;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    g.save();n?.save();
    function chip(x,y,r,depth){
        const p=new Path2D();
        for(let i=0;i<10;i++){
            const a=i*.6283,s=r*(.53+.66*rand());
            p.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s*.72);
        }
        p.closePath();
        g.save();g.translate(0,1);g.fillStyle="#fff6d576";g.fill(p);g.restore();
        g.fillStyle=depth;g.fill(p);
        if(n){n.fillStyle="#424242ad";n.fill(p)}
    }
    function pin(x,y,r){
        g.beginPath();g.arc(x,y,r,0,7);g.fillStyle="#100d08eb";g.fill();
        g.beginPath();g.arc(x,y-.7,r*.72,0,7);g.fillStyle="#b49a67";g.fill();
        g.fillStyle="#473020";g.fillRect(x-r*.58,y-1,r,1.3);
        if(n){n.fillStyle="#dcdcdc";n.fill()}
    }
    if(kind==="plaster"){
        // Rising damp, salt deposits and flakes above the skirting.
        const wet=g.createLinearGradient(0,h-126,0,h);
        wet.addColorStop(0,"#473f2500");wet.addColorStop(.82,"#34403643");wet.addColorStop(1,"#15161588");
        g.fillStyle=wet;g.fillRect(0,h-126,w,126);
        for(let i=0;i<18;i++){
            const x=22+rand()*(w-44),y=i<13?h-12-rand()*72:50+rand()*280;
            for(let j=0;j<34;j++){
                const r=1+rand()**4*6;
                chip(x+(rand()-.5)*36,y+(rand()-.5)*20,r,j%3?"#463a2e58":"#958469a4");
            }
        }
    }else if(kind==="stone"){
        for(let i=0;i<16;i++){
            const x=(i%4)*128+6,y=Math.floor(i/4)*128+6;
            const edge=g.createLinearGradient(x,y,x+13,y+7);
            edge.addColorStop(0,"#201b1666");edge.addColorStop(1,"#44342600");
            g.fillStyle=edge;g.fillRect(x,y,19,26);
            for(let j=0;j<6;j++)chip(x+rand()*11,y+rand()*9,.6+rand()*2.7,"#4239308c");
            if(i%3===1){
                g.save();g.translate(x+60,y+60);g.rotate(rand()*3);g.scale(1,.48);
                for(let k=0;k<8;k++){
                    g.beginPath();g.arc(0,0,27+k,1.2+rand(),3+rand());g.strokeStyle="#281d1228";g.stroke();
                }
                g.restore();
            }
        }
    }else if(kind==="wood"||kind==="wardrobe"){
        // Exposed timber and tarnished hinge plates.
        for(let i=0;i<126;i++){
            const x=i%2?12+rand()*9:w-12-rand()*9,y=13+rand()*(h-26);
            g.fillStyle="#ecb67748";g.fillRect(x,y,rand()*2,1+rand()**3*21);
        }
        for(const x of kind==="wood"?[8]:[8,w-34]){
            for(const y of [h*.14,h*.82]){
                const band=g.createLinearGradient(0,y,0,y+18);
                for(const [p,c] of [[0,"#ae956e"],[.1,"#604936"],[.8,"#362720"],[1,"#140e0b"]])band.addColorStop(p,c);
                g.fillStyle=band;g.fillRect(x,y,26,18);
                if(n){n.fillStyle="#aaa";n.fillRect(x,y,26,18)}
                pin(x+6,y+9,3);pin(x+19,y+9,3);
            }
        }
    }else if(kind==="quilt"){
        for(let i=0;i<9;i++){
            const x=i*16-4,fold=g.createLinearGradient(x,0,x+14,0);
            fold.addColorStop(0,"#140e203e");fold.addColorStop(.41,"#fffbe916");fold.addColorStop(1,"#261d1300");
            g.fillStyle=fold;g.beginPath();g.moveTo(x,4);g.lineTo(x+14,4);
            g.quadraticCurveTo(x+3,55,x+17,124);g.lineTo(x+5,124);
            g.quadraticCurveTo(x-9,55,x,4);g.fill();
        }
        g.strokeStyle="#2a1e187a";g.setLineDash([2,2]);g.strokeRect(3,3,w-6,h-6);
    }
    n?.restore();g.restore();
}

// Shared low-poly cloth forms. Shape tucked edges and a depressed pillow
// centre before the room builder batches each material.
export function clothForm(T,pillow){
    const geo=new T.BoxGeometry(1,1,1,pillow?5:7,1,4);
    const v=geo.attributes.position;
    for(let i=0;i<v.count;i++){
        const x=v.getX(i),z=v.getZ(i),y=v.getY(i);
        const u=(1-4*x*x)*(1-4*z*z);
        const crown=pillow?.56*Math.sqrt(u)-.26*u**5:.12*Math.sin(x*18+z*2)*(.6+z*.8);
        v.setXYZ(i,x*(1-.29*z*z),y>0?(pillow?.19:.46)+crown:-.49+(pillow?.26:.06)*(1-u),z*(1-.23*x*x));
    }
    geo.computeVertexNormals();
    return geo;
}

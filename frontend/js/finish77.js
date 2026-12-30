// Paint only the existing, shared colour maps. Tile red is encoded later.
// Noise wraps at the canvas boundaries and never consumes the puzzle RNG.
export function finishSurface(ctx,w,h,kind){
    let seed=77217;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const image=ctx.getImageData(0,0,w,h),d=image.data;
    const stone=kind==="stone",wood=kind==="wood";
    const values=new Float32Array(w*h);
    for(const size of [32,8,2]){
        const nx=w/size,ny=h/size;
        const grid=Float32Array.from({length:nx*ny},()=>random()-.5);
        const strength=wood?12:stone?18:27;
        for(let y=0;y<h;y++){
            const row=Math.floor(y/size)*nx,below=(row+nx)%grid.length,t=y%size/size;
            for(let x=0;x<w;x++){
                const l=Math.floor(x/size),r=(l+1)%nx,u=x%size/size;
                const a=grid[row+l]*(1-u)+grid[row+r]*u;
                const b=grid[below+l]*(1-u)+grid[below+r]*u;
                values[y*w+x]+=strength*(a+(b-a)*t);
            }
        }
    }
    for(let i=0;i<values.length;i++){
        const j=i*4,grain=random()-.5;
        let v=values[i]+grain*(wood?11:stone?16:26);
        if(stone&&grain>.477)v+=random()>.5?28:-46;
        if(wood){
            const x=i%w,y=Math.floor(i/w);
            const bend=4*Math.sin(y*.021+x*.075)+2*Math.sin(y*.031);
            v+=7*Math.sin(x*.86+bend)+3*Math.cos(x*2.31+bend);
        }
        d[j]+=v;d[j+1]+=v;d[j+2]+=v*.94;
    }
    ctx.putImageData(image,0,0);
    if(!wood)return;
    ctx.save();
    for(const x of [10,w-11]){
        ctx.fillStyle="#100906ad";ctx.fillRect(x,0,4,h);
        ctx.fillStyle="#d290565c";ctx.fillRect(x+4,0,2,h);
    }
    for(const y of [18,218,h-22]){
        const strip=ctx.createLinearGradient(0,y-6,0,y+7);
        strip.addColorStop(0,"#cd965d80");strip.addColorStop(.24,"#644330a0");
        strip.addColorStop(1,"#0c0805df");ctx.fillStyle=strip;ctx.fillRect(16,y-6,w-29,13);
        for(const x of [23,w-21]){
            ctx.fillStyle="#170d08";ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill();
            ctx.fillStyle="#bd965c";ctx.fillRect(x-2,y-2,3,2);
        }
    }
    ctx.restore();
}

// Broad bands of moonlight cross the open atrium between groups of pillars.
// Painting into the existing floor atlas keeps the same draw and sampler counts.
export function atriumLight(g,edge,door,floor,side){
    g.save();
    g.beginPath();g.rect(-9.4,edge,18.8,door-edge);g.clip();
    g.transform(1,0,.36,1,-.36*edge,0);
    const fade=g.createLinearGradient(0,edge,0,door);
    fade.addColorStop(0,"#d7efffca");fade.addColorStop(.63,"#a8d6ff80");fade.addColorStop(1,"#a3d0ff00");
    g.globalAlpha=(side===1?.6:.88)*(.72+.14*floor);
    g.fillStyle=fade;
    for(let i=-2;i<=2;i++)g.fillRect(4.2*i-1.46,edge,2.92,door-edge);
    g.globalAlpha=.88;
    const shade=g.createLinearGradient(0,edge,0,door);
    shade.addColorStop(0,"#101722a0");shade.addColorStop(1,"#121b2800");g.fillStyle=shade;
    for(let i=-2;i<2;i++)g.fillRect(4.2*i+1.7,edge,.74,door-edge);
    g.restore();
}

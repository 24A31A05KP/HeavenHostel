// Bounded local routing between graph nodes. Four-way expansion prevents
// diagonal shortcuts through a door jamb. Only a verified straight run is used.
export function localTurn(x,z,tx,tz,clear) {
    const step=.35, side=19, mid=9;
    const start=mid*side+mid, cells=side*side;
    const distance=i=>Math.hypot(x+(i%side-mid)*step-tx,z+(Math.floor(i/side)-mid)*step-tz);
    const open=[start],parent=new Int16Array(cells).fill(-1),cost=new Float32Array(cells);
    const state=new Uint8Array(cells);
    let best=start,score=distance(start);
    state[start]=1;
    for(let limit=0;open.length && limit<125;limit++) {
        let slot=0,low=Infinity;
        for(let i=0;i<open.length;i++){
            const id=open[i], k=distance(id)+cost[id];
            if(k<low){slot=i;low=k;}
        }
        const node=open.splice(slot,1)[0];
        state[node]=2;
        const d=distance(node);
        if(d<score){best=node;score=d;}
        if(d<.32)break;
        const col=node%side;
        for(const shift of [1,-1,side,-side]){
            if((shift===1&&col===side-1)||(shift===-1&&!col))continue;
            const n=node+shift;
            if(n<0||n>=cells||state[n]===2)continue;
            const nx=x+(n%side-mid)*step,nz=z+(Math.floor(n/side)-mid)*step;
            if(!state[n]&&!clear(nx,nz)){state[n]=2;continue;}
            // A free cell beyond a thin rail can still have an impassable
            // edge. Reject just that edge so another approach can use it.
            if(state[n]&&cost[n]<=cost[node]+step+.001)continue;
            const ex=x+(node%side-mid)*step,ez=z+(Math.floor(node/side)-mid)*step;
            if(!clear((ex+nx)/2,(ez+nz)/2))continue;
            if(!state[n])open.push(n);
            cost[n]=cost[node]+step;state[n]=1;parent[n]=node;
        }
    }
    while(best!==start){
        const dx=(best%side-mid)*step,dz=(Math.floor(best/side)-mid)*step;
        const n=Math.ceil(Math.hypot(dx,dz)/.14);
        let valid=true;
        for(let i=1;i<=n;i++)if(!clear(x+dx*i/n,z+dz*i/n)){valid=false;break;}
        if(valid)return {x:x+dx,z:z+dz};
        best=parent[best];
    }
    return null;
}

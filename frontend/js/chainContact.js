// Resolve free links against nearby solid boxes. Moving leaves use their local
// axes so a half-open door does not block its entire world bounding rectangle.
export function guardLinks(cs,links,old,anchor,cache) {
    if(!cs.cells)cs.indexStatic();
    cache.length=0;
    const seen=new Set();
    for(let i=0;i<links.length;i++){
        const list=cs.nearby(links[i],.1);
        if(seen.has(list))continue;
        seen.add(list);
        for(const obj of list){
            if(seen.has(obj)||obj.userData?.isFloor||obj.userData?.isStair)continue;
            seen.add(obj);
            const box=cs.getBox(obj);
            if(box.min.y>anchor.y+.55||box.max.y<anchor.y-2.85||
               box.min.x>anchor.x+2.45||box.max.x<anchor.x-2.45||
               box.min.z>anchor.z+2.45||box.max.z<anchor.z-2.45)continue;
            cache.push({box,leaf:cs.leaf(obj)});
        }
    }
    for(let i=1;i<links.length;i++){
        const p=links[i],prev=links[i-1],o=old[i];
        for(const {box:b,leaf} of cache) {
            if(p.y<b.min.y-.02||p.y>b.max.y+.02||p.x<b.min.x-.04||
                p.x>b.max.x+.04||p.z<b.min.z-.04||p.z>b.max.z+.04)continue;
            const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2;
            let ax=1,az=0,hx=(b.max.x-b.min.x)/2+.025,hz=(b.max.z-b.min.z)/2+.025;
            if(leaf){ax=leaf.ax;az=leaf.az;hx=leaf.w+.025;hz=leaf.d+.025}
            const x=(p.x-cx)*ax+(p.z-cz)*az,z=(p.z-cz)*ax-(p.x-cx)*az;
            if(Math.abs(x)>=hx||Math.abs(z)>=hz)continue;
            let dx=0,dz=0;
            if(hx-Math.abs(x)<hz-Math.abs(z)){
                const side=Math.sign((prev.x-cx)*ax+(prev.z-cz)*az)||Math.sign(x)||1;
                const shift=side*hx-x;
                dx=shift*ax;dz=shift*az;
            }else{
                const side=Math.sign((prev.z-cz)*ax-(prev.x-cx)*az)||Math.sign(z)||1;
                const shift=side*hz-z;
                dx=-shift*az;dz=shift*ax;
            }
            p.x+=dx;p.z+=dz;o.x=p.x;o.z=p.z;
        }
    }
}

// Ten connected sections of the actual final rendered frame. The camera puts
// Ramu's eyes in the central keystone. Neighbours share the same broken edges.
export function shatter(){
    const el=document.createElement("canvas"),still=document.createElement("canvas");
    el.id="last-fracture";el.setAttribute("aria-hidden","true");document.body.append(el);
    const ctx=el.getContext("2d",{alpha:false});
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let parts=[],w,h,open=false,back;
    function clear(){
        open=false;parts=[];back=null;el.classList.remove("break");
        el.width=still.width=el.height=still.height=1;
    }
    function split(){
        let seed=891;
        const rand=()=>((seed=seed*16807%2147483647)/2147483647);
        const ring=[[.407,.19],[.541,.103],[.619,.294],[.609,.57],[.562,.758],
                    [.473,.873],[.393,.706],[.36,.491],[.374,.332]];
        const rim=[[0,0],[.604,0],[1,0],[1,.67],[1,1],[.38,1],[0,1],[0,.48],[0,.26]];
        // Keep the central pane wide enough on tall displays.
        const inner=ring.map(([x,y])=>[w*.5+(x-.493)*Math.min(w*2.65,Math.max(w,h*1.57)),y*h]);
        const outer=rim.map(([x,y])=>[x*w,y*h]);
        function edge(a,b){
            const dx=b[0]-a[0],dy=b[1]-a[1],points=[a];
            for(let k=1;k<=6;k++){
                const t=(k+rand()*.53-.24)/7,offset=(rand()-.5)*.055;
                points.push([a[0]+t*dx-dy*offset,a[1]+t*dy+dx*offset]);
            }
            return points.concat([b]);
        }
        const side=inner.map((v,i)=>edge(v,inner[(i+1)%9]));
        const cut=inner.map((v,i)=>edge(v,outer[i]));
        function add(points,i){
            const face=i===9,drop=[0,2,3,4,5,6,7].includes(i);
            const xx=points.map(v=>v[0]),yy=points.map(v=>v[1]);
            const l=Math.floor(Math.min(...xx)),r=Math.ceil(Math.max(...xx));
            const t=Math.floor(Math.min(...yy)),b=Math.ceil(Math.max(...yy));
            const x=(l+r)/2,y=(t+b)/2;
            const path=new Path2D();
            points.forEach(([a,b],k)=>k?path.lineTo(a-x,b-y):path.moveTo(a-x,b-y));
            path.closePath();
            parts.push({path,x,y,face,drop,l,t,width:r-l,height:b-t,
                delay:[.41,0,.61,.38,.16,.28,.08,.52,0,0][i],
                vx:(x-w*.5)*(.21+.26*rand()),vy:-h*(.08+.23*rand()),
                spin:(rand()>.5?1:-1)*(.8+rand()*1.45),roll:1.35+rand()*2.9,
                gravity:h*(1.24+.67*rand()),glint:rand()*Math.PI});
        }
        for(let i=0;i<9;i++){
            const j=(i+1)%9;
            add([...cut[i],...cut[j].slice().reverse(),...side[i].slice().reverse()],i);
        }
        add(side.flat(),9);
        back=ctx.createRadialGradient(w*.5,h*.43,0,w*.5,h*.43,Math.hypot(w,h)*.53);
        back.addColorStop(0,"#47120f");back.addColorStop(.58,"#140407");back.addColorStop(1,"#020306");
    }
    function draw(source,t){
        if(t<0)return;
        if(!open){
            const s=Math.min(1,1600/Math.max(source.width,source.height));
            w=el.width=still.width=Math.max(1,Math.round(source.width*s));
            h=el.height=still.height=Math.max(1,Math.round(source.height*s));
            still.getContext("2d").drawImage(source,0,0,w,h);
            split();open=true;el.classList.add("break");
        }
        ctx.fillStyle=back;ctx.fillRect(0,0,w,h);
        ctx.lineJoin="bevel";
        const motion=reduced.matches?0:t;
        for(const p of parts){
            const u=p.drop?Math.max(0,motion-p.delay):0;
            const drift=1-Math.exp(-motion*3);
            const kick=motion?Math.min(1,t*12)*.036:.012;
            const x=p.x+(p.x-w*.5)*kick+p.vx*u;
            const y=p.y+(p.y-h*.5)*kick+p.vy*u+p.gravity*u*u;
            if(y>h+Math.hypot(p.width,p.height)*.7)continue;
            ctx.save();
            ctx.translate(x,y);
            ctx.rotate(p.spin*u+(p.face?-.045:.016)*drift);
            const zoom=p.face?1+.12*drift:1+u*.17;
            ctx.transform(Math.cos(p.roll*u)*zoom,0,Math.sin(u*3)*.19,zoom,0,0);
            const d=Math.max(.8,h/500);
            // Dark thickness and two fine, lit bevels.
            ctx.lineWidth=4.6*d;ctx.strokeStyle="#020205";ctx.stroke(p.path);
            ctx.save();ctx.clip(p.path);
            ctx.drawImage(still,p.l,p.t,p.width,p.height,p.l-p.x,p.t-p.y,p.width,p.height);
            const offset=(motion*.94+p.glint)%2.3-1.15;
            const sheen=ctx.createLinearGradient(-p.width*.5,-p.height*.25,p.width*.5,p.height*.25);
            const shine=(p.face ? .028 : .07)+.22*Math.abs(Math.sin(p.roll*u));
            for(const [s,v] of [[0,.3],[.29,0],[.41,1],[.47,.2],[.68,0],[1,.25]]){
                sheen.addColorStop(Math.max(0,Math.min(1,s+offset)),'rgba(205,232,255,'+(v*shine)+')');
            }
            ctx.fillStyle=sheen;ctx.fillRect(-p.width,-p.height,2*p.width,2*p.height);
            ctx.restore();
            ctx.lineWidth=2*d;ctx.strokeStyle='#455865';ctx.stroke(p.path);
            ctx.translate(-.75*d,-.9*d);ctx.lineWidth=.86*d;
            ctx.strokeStyle='rgba(224,245,255,'+(.52+.44*Math.abs(Math.sin(u*5+p.glint)))+')';
            ctx.stroke(p.path);ctx.restore();
        }
        if(!reduced.matches&&t<.14){
            ctx.fillStyle='rgba(252,230,211,'+(.32*(1-t/.14))+')';ctx.fillRect(0,0,w,h);
        }
    }
    return {draw,clear,get captured(){return open},get count(){return parts.length}};
}

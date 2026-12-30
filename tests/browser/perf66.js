async()=>{const {scene,collisionSystem:cs,THREE:T,drawWorld,renderer:r,camera:c}=__game;scene.updateMatrixWorld(true);const v=new T.Vector3();const times=[];
for(let k=0;k<4;k++){let count=0;const t=performance.now();
for(let i=0;i<4500;i++){v.set(13*Math.sin(i*.055),1.7+4*Math.floor((i%600)/200),18*Math.cos(i*.055));if(cs.check(v,.32,1.7))count++}
times.push([performance.now()-t,count]);}
console.log("PERF",cs.objects.length,JSON.stringify(times));return "done"}

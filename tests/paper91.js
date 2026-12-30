// Generate the game UI art at build time. Run in a browser, once per variant.
// The game only loads the resulting local WebP strips.
variant=>{
 let seed=1367+variant*801;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const W=832,H=144,canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const g=canvas.getContext('2d');
 const tint=(col,a)=>{g.globalAlpha=a;g.fillStyle=col};
 const oval=(x,y,w,h,r=0)=>{g.beginPath();g.ellipse(x,y,w,h,r,0,Math.PI*2);g.fill()};
 function edge(x,y,X,Y,amp){
  const dx=X-x,dy=Y-y,n=Math.hypot(dx,dy);
  if(n<2){g.lineTo(X,Y);return}
  const m=(rand()-.5)*amp;
  const ax=x+dx/2+dy/n*m,ay=y+dy/2-dx/n*m;
  edge(x,y,ax,ay,amp*.69);edge(ax,ay,X,Y,amp*.69);
 }
 g.beginPath();g.moveTo(22,9);
 for(let i=0;i<8;i++)edge(22+i*98,9,120+i*98,9,8);
 edge(806,9,819,40,13);
 edge(819,40,805,49,9);
 edge(805,49,819,51,4);
 edge(819,51,803,132,24);
 for(let i=0;i<8;i++)edge(806-i*98,132,708-i*98,132,10);
 edge(22,132,15,94,15);
 edge(15,94,31,86,7);edge(31,86,16,85,5);edge(16,85,22,9,19);
 g.closePath();g.save();g.clip();
 const grad=g.createLinearGradient(0,0,W,H);
 for(const [f,c] of [[0,'#855e3b'],[.12,'#c6a379'],[.38,'#e5cca4'],[.68,'#d3b88e'],[.93,'#b79266'],[1,'#704124']])grad.addColorStop(f,c);
 g.fillStyle=grad;g.fillRect(0,0,W,H);
 for(let i=0;i<110;i++){
    const x=rand()*W,y=rand()*H,r=4+rand()*85;
    const t=g.createRadialGradient(x,y,0,x,y,r);
    t.addColorStop(0,i%2?'#ffebbe26':'#5128071a');t.addColorStop(1,'#91552800');
    g.fillStyle=t;g.fillRect(x-r,y-r,r*2,r*2);
 }
 for(let i=0;i<3100;i++){
    tint(i%3?'#6a381b':'#e5d8af',.04+rand()*.18);
    oval(rand()*W,rand()*H,.3+rand()*4,.18+rand()*.47,rand()*.65-.32);
 }
 for(const y of [32,83,123]){tint('#584830',.16);g.fillRect(0,y,W,1)}
 tint('#8d4132',.36);g.fillRect(89,0,1.75,H);g.fillRect(94,0,1,H);
 // Uneven old folds across the paper.
 for(const x of [137+rand()*124,540+rand()*142]){
   g.save();g.translate(x,0);g.rotate(rand()*.48-.24);
   const line=g.createLinearGradient(-35,0,32,0);
   for(const [n,c] of [[0,'#42240d00'],[.48,'#42240d3e'],[.515,'#3f210b61'],[.53,'#fffce65a'],[1,'#fffce600']])line.addColorStop(n,c);
   g.globalAlpha=.78;g.fillStyle=line;g.fillRect(-35,-66,67,300);g.restore();
 }
 // A dried thumb drag along a tear with scattered, darker droplets.
 for(const side of [-1,1]){
   g.save();if(side<0){g.translate(W,H);g.rotate(Math.PI)}
   const wet=side===(variant%2?1:-1),cx=W-21,cy=rand()*95+26;
   const col=wet?'#590404':'#78211a';
   for(let j=0;j<136;j++){
     const x=cx-70*(rand()**3),y=cy+(rand()-.5)*86;
     tint(col,wet?.12:.047);oval(x,y,24+rand()*66,rand()*4+.4,-.33);
   }
   for(let j=0;j<(wet?103:55);j++){
      const x=cx-rand()**2*175,y=cy+(rand()-.5)*190,r=(rand()**6*7+rand()*1.6)*(.25+(x-W+210)/225);
      tint('#6f0d0a',.24+rand()*.66);oval(x,y,r*1.3,r,-.5);
      tint('#430000',.35);oval(x+1,y,r*.73,r*.81);
   }
   g.restore();
 }
 g.globalAlpha=1;
 const im=g.getImageData(0,0,W,H),p=im.data;
 for(let i=0;i<p.length;i+=4){
  const n=(rand()+rand()-1)*31;
  for(let k=0;k<3;k++)p[i+k]+=n;
 }
 g.putImageData(im,0,0);g.restore();
 g.lineWidth=3;g.strokeStyle='#f4d6a885';g.stroke();
 g.globalCompositeOperation='destination-out';tint('black',1);
 oval(53,68,10,11);
 g.globalCompositeOperation='source-over';
 g.lineWidth=3;g.strokeStyle='#4f2614a1';g.stroke();
 g.beginPath();g.arc(53,68,13,0,Math.PI);g.strokeStyle='#f0d3a67a';g.lineWidth=2;g.stroke();
 return canvas.toDataURL('image/webp',.89);
}

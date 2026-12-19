/* Only the orbit layer moves. Star fields, nebulae and the lens are cached per size. */
function OrbitSky(canvas,options,stars,ambient){
 'use strict';
 const ctx=canvas.getContext('2d',{alpha:false});
 const layer=()=>document.createElement('canvas'),field=layer(),lens=layer();
 const TAU=2*Math.PI,{cos,sin,abs,exp,pow,sqrt,max,min}=Math;
 const motion=options.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!ambient;
 const mono=options.palette==='mono',custom=options.palette==='custom';
 const scheme=orbitPalettes[options.palette]||orbitPalettes.default;
 const nebula=custom?options.nebula:mono?'#9b9b9b':options.palette==='default'?'#5361c2':scheme.stars[0];
 const shine=custom?options.star:mono?'#eeeeee':'#ffbc79';
 const secondary=custom?options.planet:mono?'#cecece':options.palette==='default'?'#9353c6':scheme.stars[1];
 const blend=(color,a)=>color+Math.round(min(1,max(0,a))*255).toString(16).padStart(2,'0');
 const shower=options.sky.includes('shower'),clouds=options.sky.includes('nebula'),power=options.glow/100;
 let W,H,dpr,R,cx,cy,rx,ry,raf=0,t=0,spin=0,paused=false,last=0,done=false,mouseX=0,mouseY=0,dx=0,dy=0,seed;
 const random=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296};
 function glow(c,x,y,r,color,alpha,squash=1){
  c.save();c.translate(x,y);c.scale(1,squash);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,blend(color,alpha));g.addColorStop(.45,blend(color,alpha*.36));g.addColorStop(1,blend(color,0));
  c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
 }
 function universe(){
  seed=8324;
  field.width=(W+48)*dpr;field.height=(H+48)*dpr;const c=field.getContext('2d');
  c.scale(dpr,dpr);c.fillStyle=mono?'#070709':shower?'#020409':'#040611';c.fillRect(0,0,W+48,H+48);
  c.globalCompositeOperation='lighter';
  if(clouds){
   for(let i=0;i<135;i++){
    const x=random()*W,y=.9*H-x*.72*H/W+(random()-.5)*H*.44+sin(x*.007)*H*.07;
    const r=(.09+random()*.34)*max(H,W);
    glow(c,x,y,r,i%3?nebula:secondary,.014+random()*.02,.26+random()*.52)
   }
   glow(c,W*.12,H*.14,W*.45,nebula,.14);
   glow(c,W*.89,H*.74,W*.43,secondary,.115);
  }
  for(let i=0;i<min(3900,W*H*.0027+360);i++){
   const x=random()*(W+48),y=random()*(H+48),z=random(),size=.37+pow(z,8)*1.3;
   const color=mono?'#ffffff':i%4===1?'#ffe4cc':i%4===2?'#b6ceff':'#eef7ff';
   c.fillStyle=blend(color,.17+.67*random());c.fillRect(x,y,size,size);
   if(z>.975){glow(c,x,y,6,color,.22);if(z>.994){c.fillStyle=blend(color,.42);c.fillRect(x-3,y+.5,8,.5);c.fillRect(x+.5,y-3,.5,8)}}
  }
  if(ambient){c.globalCompositeOperation='source-over';c.fillStyle='rgba(2,4,13,.56)';c.fillRect(0,0,W+48,H+48)}
 }
 function lensArt(){
  // Inverse-map a narrow hot disk and two deflected images around the photon ring.
  const size=Math.ceil(min(940,max(440,R*8*dpr)));
  lens.width=lens.height=size;const c=lens.getContext('2d');
  const a=c.createImageData(size,size),v=a.data;
  const heat=[1,3,5].map(i=>parseInt(shine.slice(i,i+2),16)/255);
  for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k+=4){
   const x=(i/size-.5)*8,y=(j/size-.5)*8;
   const r=sqrt(x*x+y*y),h=abs(x);
   if(r>3.99)continue;
   const bend=y<0?1.09:.88,ring=sqrt(x*x+y*y/(bend*bend));
   const l=r-.94,edge=min(1,(4-r)*.6);
   const arc=ring-1.055;
   const stretch=.066+.038*h;
   const d=(y-.009*sin(x*3.1)+.048*cos(.85*x))/stretch;
   const lines=.61+.22*sin(d*17+x*1.5)+.12*sin(d*43+2*sin(x*3))+.08*cos(d*115+x*4);
   const gas=.74+.14*sin(arc*116+4*x)+.105*sin(arc*220-5*x)+.06*cos(arc*379+7*x);
   const light=(1-.11*x)*(.92+.14*random());
   const disk=(1.2*exp(-d*d*.31)*lines+1.48*exp(-d*d*7)+.18*exp(-abs(d)*.54))*max(0,1-(h/3.96)**2)*light;
   const warp=arc>-.13?exp(-abs(arc)*5.8)*gas*(y<0?1.3:.6):0;
   const photon=exp(-abs(l)*55)*1.54+exp(-abs(l)*10)*.34;
   const mist=(.18+.36*power)*exp(-abs(l)*1.8)*edge;
   const opacity=min(1,max(0,(l+.12)*8.3));
   const lum=(disk*1.25+warp+photon+mist)*opacity;
   const alpha=min(1,max(r<.96?1:0,lum*2.8))*min(1,max(0,(3.99-r)*1.35));
   if(alpha<=0)continue;
   for(let n=0;n<3;n++){
    const f=pow(heat[n],2.05);
    const tone=1-exp(-lum*(.12+f*2.35+lum*.61));
    v[k+n]=min(255,255*tone/alpha);
   }
   v[k+3]=255*alpha
  }
  c.putImageData(a,0,0);
 }
 function draw(){
  if(done||!W)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  dx+=(mouseX-dx)*.07;dy+=(mouseY-dy)*.07;
  ctx.drawImage(field,-24+dx,-24+dy,W+48,H+48);
  if(ambient)return;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<(shower?7:1);i++){
   const p=(t*.37+i*.79)%(shower?2.4:6);if(p>1)continue;
   const x=W*((i*.63+.18)%1)+p*W*.36,y=H*((i*.28+.06)%.57)+p*H*.34;
   const g=ctx.createLinearGradient(x-84,y-53,x,y);
   g.addColorStop(0,'#ccdfff00');g.addColorStop(1,blend('#e3f4ff',sin(p*Math.PI)*.73));ctx.strokeStyle=g;ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(x-84,y-53);ctx.lineTo(x,y);ctx.stroke()
  }
  ctx.restore();
  ctx.save();ctx.translate(cx,cy);
  for(let i=0;i<2&&stars.length;i++){
   ctx.beginPath();ctx.ellipse(0,0,rx-i*9,ry-i*6,0,0,TAU);
   ctx.strokeStyle=blend(mono?'#cccaca':'#a6bde0',i?.046:.16);ctx.lineWidth=.8;ctx.stroke()
  }
  ctx.rotate(-.183+.01*sin(t*.33));
  ctx.drawImage(lens,-4*R,-4*R,8*R,8*R);
  ctx.globalCompositeOperation='lighter';
  for(let i=1;i<=185;i++){
   const u=(i*.6180339887)%1,ang=t*(.6+u*.52)+i*15.44;
   const x=cos(ang)*(1.1+u*2.16),y=sin(ang)*(.048+u*.11);
   if(abs(x)<.98)continue;
   ctx.fillStyle=blend(shine,.18*(1-u)+.09);ctx.fillRect(R*x,R*y,1.4+u*2,.72)
  }
  const flare=sin(t*.52);
  glow(ctx,-R*(1.2+flare*.7),-.04*R,R*.95,shine,power*(.16+.07*flare),.24);
  ctx.restore();
  for(let i=0;i<stars.length;i++){
   const star=stars[i],angle=spin+i*TAU/stars.length-(W>H?2.63:2.24);
   const x=cx+cos(angle)*rx,y=cy+sin(angle)*ry;
   const size=.98+sin(angle)*.12;
   const g=ctx.createLinearGradient(cx+rx*cos(angle-.73),cy+ry*sin(angle-.73),x,y);
   g.addColorStop(0,blend(star.color,0));g.addColorStop(1,blend(star.color,.84));
   ctx.strokeStyle=g;ctx.lineWidth=1.45;ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,angle-.73,angle);ctx.stroke();
   glow(ctx,x,y,58*size,star.color,(.24+.16*sin(t+i))*power+.18);
   star.el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-50%) scale('+size.toFixed(3)+')';
   star.el.classList.toggle('autohide',!options.labels||stars.length>8);
   star.el.style.setProperty('--offset',(x<86?86-x:x>W-86?W-x-86:0)+'px');
  }
 }
 function tick(now){
  raf=0;if(!motion||paused||document.hidden||done)return;
  if(now-last>=31){
   const step=min(.06,(now-last)*.001);last=now;t+=step;spin+=step*.0011*options.speed;draw()
  }
  raf=requestAnimationFrame(tick)
 }
 function resume(){
  cancelAnimationFrame(raf);raf=0;
  if(motion&&!paused&&!document.hidden&&!done){last=performance.now();raf=requestAnimationFrame(tick)}
 }
 function setup(){
  if(done)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h||W===w&&H===h)return;
  W=w;H=h;dpr=min(window.devicePixelRatio||1,1.75,max(1,1700/max(W,H)));
  canvas.width=W*dpr;canvas.height=H*dpr;
  cx=W*.5;cy=H*.47;rx=max(22,W*.405-15);ry=max(18,H*.333-21);R=max(18,min(rx*.31,ry*.41,121));
  canvas.parentElement.style.setProperty('--radius',R+'px');
  universe();if(!ambient)lensArt();draw();resume()
 }
 const move=ev=>{if(!motion)return;mouseX=(.5-ev.clientX/W)*26;mouseY=(.5-ev.clientY/H)*22};
 const observer=new ResizeObserver(setup);observer.observe(canvas);
 document.addEventListener('visibilitychange',resume);canvas.parentElement.addEventListener('pointermove',move);
 setup();
 return {hold(flag){paused=flag;resume()},destroy(){done=true;observer.disconnect();cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',resume);canvas.parentElement?.removeEventListener('pointermove',move)}}
}

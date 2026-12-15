// One opaque foreground pass for the horizon, additive passes for hot gas and dust.
// The camera and the accretion flow use a common clock at every duration.
function createOrbitEntryRenderer(canvas,source,colors){
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)throw Error('Canvas unavailable');
 const w=canvas.width,h=canvas.height,unit=Math.min(w,h);
 const {cos,sin,PI,pow,sqrt}=Math,turn=2*PI;
 const clamp=v=>Math.min(1,Math.max(0,v));
 function ease(a,b,t){
  const x=clamp((t-a)/(b-a));
  return x*x*(3-2*x);
 }
 let seed=26017;
 function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 // Reuse radial sprites rather than allocating a gradient per particle.
 const sprites=new Map();
 function glow(x,y,r,color,alpha){
  if(alpha<=0||r<.1||x+r<0||x-r>w||y+r<0||y-r>h)return;
  let tile=sprites.get(color);
  if(!tile){
   tile=document.createElement('canvas');tile.width=tile.height=192;
   const paint=tile.getContext('2d'),g=paint.createRadialGradient(96,96,0,96,96,96);
   for(const [o,a] of [[0,'ff'],[.08,'db'],[.25,'79'],[.52,'26'],[.8,'08'],[1,'00']])g.addColorStop(o,color+a);
   paint.fillStyle=g;paint.fillRect(0,0,192,192);sprites.set(color,tile);
  }
  ctx.globalAlpha=clamp(alpha);ctx.drawImage(tile,x-r,y-r,r*2,r*2);
 }
 const white='#fffdf8';
 const stars=Array.from({length:1000},()=>({
  x:(rand()-.5)*w*1.72,y:(rand()-.5)*h*1.72,z:rand(),
  tint:rand()<.7?white:colors[Math.floor(rand()*3)]
 }));
 const roots=w<h?[[.38,.24],[.63,.5],[.37,.77]]:[[.25,.42],[.75,.38],[.51,.72]];
 const particles=[];
 roots.forEach(([ux,uy],sys)=>{
  const slope=[-.44,.67,-.14][sys];
  for(let i=0;i<480;i++){
   const radius=pow(rand(),.8),arm=radius*6.5+(i%3)*turn/3+(rand()-.5)*.84;
   const x=radius*cos(arm),y=.48*radius*sin(arm)+(rand()-.5)*.092;
   particles.push({sys,x0:ux*w,y0:uy*h,dx:(x*cos(slope)-y*sin(slope))*unit*.174,
    dy:(x*sin(slope)+y*cos(slope))*unit*.174,z:sin(arm)*radius,
    wait:rand()*.082+sys*.021,spread:rand(),core:i===0,
    band:i%5===0?3:sys,bright:i%11===0});
  }
 });
 const gas=Array.from({length:256},(_,i)=>({
  radius:1.13+rand()**1.7*2.6,phase:turn*rand(),length:.16+rand()*1.52,
  lift:(rand()-.5)*.086,shade:i%3,width:.003+rand()*.011
 }));
 const rays=Array.from({length:860},()=>({
  angle:rand()*turn,z:rand(),r:.08+rand()*.55,shade:Math.floor(rand()*4),speed:.72+rand()*.44
 }));
 const tones=[...colors,white];
 // Thin-lens mapping: deflect every passing point, with a second image inside
 // the Einstein ring. Stars behind the horizon are occluded by the dark core.
 function field(t,cx,cy,r){
  const zoom=1-.41*ease(0,.34,t);
  ctx.globalCompositeOperation='source-over';
  ctx.clearRect(0,0,w,h);
  if(source&&t<.31){
   ctx.globalAlpha=1-ease(.015,.31,t);
   ctx.drawImage(source,w*(1-zoom)/2,h*(1-zoom)/2,w*zoom,h*zoom);
  }
  ctx.globalAlpha=ease(0,.52,t);ctx.fillStyle='#01020a';ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  const fade=1-ease(.49,.69,t),strength=2.25*r*r;
  for(const p of stars){
   const k=1-(1-zoom)*(.42+p.z*.56);
   const x=p.x*k+w/2-cx,y=p.y*k+h/2-cy;
   const d2=x*x+y*y+1,f=.5+.5*sqrt(1+4*strength/d2);
   const size=.6+p.z**4*1.85;
   ctx.globalAlpha=clamp(fade*(.18+.69*p.z));ctx.fillStyle=p.tint;
   ctx.fillRect(cx+x*f,cy+y*f,size,size);
   if(f>1.2){
    ctx.globalAlpha=.47*fade;ctx.fillRect(cx+x*(1-f),cy+y*(1-f),size,size);
   }
  }
 }
 function stream(p,t,cx,cy,r){
  const q=clamp((t-.145-p.wait)/.374),pull=q*q*(1.7-.7*q);
  const zoom=1-.26*ease(.02,.33,t);
  const d=1/(1+p.z*.18),spin=t*2.7;
  const x=(p.x0-w/2)*zoom+w/2+(p.dx*cos(spin)-p.dy*sin(spin))*d-cx;
  const y=(p.y0-h/2)*zoom+h/2+(p.dx*sin(spin)+p.dy*cos(spin))*d-cy;
  const angle=pull*pull*(4.9+p.spread*2.4)+.6*pull;
  const k=pow(1-pull,1.24);
  const lens=1+.72*r*r/(x*x+y*y+r*r+1);
  return [cx+(x*cos(angle)-y*sin(angle))*k*lens,cy+(x*sin(angle)+y*cos(angle))*k*lens,pull];
 }
 function galaxies(t,cx,cy,r){
  const fade=ease(.005,.12,t);
  ctx.lineCap='round';
  for(let b=0;b<4;b++){
   const tone=tones[b];
   ctx.beginPath();
   for(const p of particles){
    if(p.band!==b)continue;
    const [x,y,q]=stream(p,t,cx,cy,r);
    if(q>=1)continue;
    if(p.core){
     glow(x,y,unit*.145*(1-q),tone,fade*.86);
     glow(x,y,unit*.038*(1-q),white,fade);
    }
    const stretch=.002+q*(p.bright?.034:.015);
    ctx.moveTo(x,y);
    for(let j=1;j<=3;j++){
     const tail=stream(p,t-stretch*j/3,cx,cy,r);
     ctx.lineTo(tail[0]+.65*j/3,tail[1]);
    }
   }
   ctx.strokeStyle=tone;ctx.globalAlpha=.36*fade;ctx.lineWidth=Math.max(.85,unit*.00145);ctx.stroke();
   ctx.globalAlpha=.065*fade;ctx.lineWidth=unit*.005;ctx.stroke();
  }
 }
 function singularity(t,cx,cy,r){
  const alpha=ease(.07,.16,t)*(1-ease(.66,.735,t));
  if(!alpha||r<.5)return;
  glow(cx,cy,r*5.6,colors[1],alpha*.44);
  glow(cx,cy,r*2.7,colors[0],alpha*.68);
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-.34+.32*t+ease(.45,.75,t)*1.23);
  ctx.scale(r,r);
  // Fast inner filaments overtake cooler, outer material. Bend the back
  // half of the inclined disk around the shadow to form the lensed arch.
  function disk(front){
   for(const g of gas){
    const orbit=g.radius;
    const a=g.phase+(t*16+ease(.42,.74,t)*6)/pow(orbit,1.5);
    ctx.beginPath();let started=false;
    for(let i=0;i<=15;i++){
     const theta=a+i*g.length/15,x=cos(theta)*orbit,z=sin(theta);
     if((z>0)!==front){started=false;continue}
     const y=z*(.155*orbit+.063)+g.lift;
     const bend=sqrt(Math.max(0,1.16-x*x*.76))*Math.abs(z);
     const py=front?y:y-.9*bend;
     if(!started)ctx.moveTo(x,py);else ctx.lineTo(x,py);
     started=true;
    }
    ctx.globalAlpha=alpha*Math.min(.94,1.03/(orbit*orbit));
    ctx.strokeStyle=orbit<1.42?white:colors[g.shade];
    ctx.lineWidth=g.width;ctx.stroke();
   }
  }
  disk(false);
  for(let i=0;i<4;i++){
   ctx.globalAlpha=alpha*[.11,.22,.67,.97][i];ctx.strokeStyle=i===3?white:colors[0];
   ctx.lineWidth=[.43,.14,.042,.014][i];
   ctx.beginPath();ctx.arc(0,0,1.025,0,turn);ctx.stroke();
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=alpha;
  ctx.fillStyle='#000107';ctx.beginPath();ctx.arc(0,0,1,0,turn);ctx.fill();
  ctx.globalCompositeOperation='lighter';
  ctx.save();ctx.scale(1,.102);glow(0,1.13,3.96,colors[0],.6*alpha);ctx.restore();
  disk(true);
  ctx.globalAlpha=.93*alpha;ctx.strokeStyle=white;ctx.lineWidth=.012;
  ctx.beginPath();ctx.ellipse(0,0,1.56,.235,0,0,PI);ctx.stroke();
  ctx.restore();
 }
 function tunnel(t,cx,cy){
  const q=ease(.616,.9,t),fade=ease(.616,.72,t)*(1-ease(.862,.98,t));
  if(!fade)return;
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=ease(.62,.74,t);
  ctx.fillStyle='#01020a';ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  glow(cx,cy,unit*.45,colors[1],fade*.52);
  ctx.lineCap='round';
  for(const p of rays){
   const z=1-((p.z+2.2*q*p.speed)%1),a=p.angle+q*4.6+z*1.44;
   const near=unit*.19*p.r/(z+.025),far=unit*.19*p.r/(z+.071);
   const x=cx+cos(a)*near,y=cy+sin(a)*near;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(cx+cos(a+.078)*far,cy+sin(a+.078)*far);
   ctx.strokeStyle=tones[p.shade];ctx.lineWidth=.44+near*.004;
   ctx.globalAlpha=fade*(1-z)*.82;ctx.stroke();
  }
 }
 function nova(t,cx,cy){
  const flash=ease(.787,.894,t);
  if(!flash)return;
  const out=clamp((t-.866)/.134),size=1-(1-out)**3;
  ctx.globalCompositeOperation='lighter';
  glow(cx,cy,unit*(.08+flash*.72)+size*w*1.3,colors[0],flash);
  glow(cx,cy,unit*(.02+flash**5*.65)+size*w,white,flash);
  if(!out)return;
  const ring=Math.hypot(w,h)*.63*size;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(.37+out*1.2);
  for(const p of rays){
   const r=ring*(.18+p.r*1.55);
   ctx.strokeStyle=tones[p.shade];ctx.globalAlpha=(1-out)*.61;
   ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(r*cos(p.angle),r*sin(p.angle));
   ctx.lineTo(r*.52*cos(p.angle-.07),r*.52*sin(p.angle-.07));ctx.stroke();
  }
  ctx.beginPath();ctx.arc(0,0,ring,0,turn);ctx.strokeStyle=white;
  ctx.lineWidth=unit*.005;ctx.globalAlpha=.85*(1-out);ctx.stroke();ctx.restore();
 }
 return t=>{
  const cx=w*(1.09-.65*ease(.075,.585,t)+.06*ease(.585,.74,t));
  const cy=h*(.44+.06*ease(.1,.6,t));
  const r=unit*(.005+.166*clamp((t-.08)/.49)**3.05+1.05*clamp((t-.55)/.184)**4);
  if(t<.74){
   field(t,cx,cy,r);
   if(t<.65)galaxies(t,cx,cy,r);
   singularity(t,cx,cy,r);
  }
  tunnel(t,cx,cy);nova(t,cx,cy);
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  canvas.parentElement.style.opacity=String(1-ease(.91,1,t));
 };
}

// Orbit entry is a visual overlay. Navigation, saved progress and rendering
// still complete synchronously, even if animation is disabled or interrupted.
(() => {
 const root=document.documentElement;
 const enabled=document.getElementById('entry-enabled');
 const duration=document.getElementById('entry-duration');
 const output=document.getElementById('entry-seconds');
 const notice=document.getElementById('entry-notice');
 const pause=document.getElementById('pause-space');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const key='study-ui-orbit-entry';
 let stop=null,request=0;
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  enabled.checked=saved.enabled!==false;
  if(Number.isFinite(saved.seconds))duration.value=String(Math.min(6,Math.max(1,saved.seconds)));
 }catch{}
 function refresh(){
  const limited=reduced.matches||pause.checked;
  duration.disabled=!enabled.checked||limited;
  output.textContent=Number(duration.value).toFixed(1)+' s';
  notice.hidden=!limited||!enabled.checked;
  notice.textContent=reduced.matches?'Reduced motion is on.':'Space motion is paused.';
  if(limited||!enabled.checked)stop?.();
 }
 function save(){
  refresh();
  try{localStorage.setItem(key,JSON.stringify({enabled:enabled.checked,seconds:Number(duration.value)}))}catch{}
 }
 refresh();
 enabled.addEventListener('change',save);
 duration.addEventListener('input',save);
 pause.addEventListener('change',refresh);
 reduced.addEventListener('change',refresh);
 function allowed(){
  return root.dataset.layout==='orbit'&&enabled.checked&&!pause.checked&&!reduced.matches&&!document.hidden;
 }
 function colors(){
  const palette=root.dataset.orbitPalette;
  if(palette==='custom'){
   return ['star','planet','accent'].map(k=>{
    const color=document.querySelector('[data-custom-key="'+k+'"]')?.value;
    return /^#[a-f0-9]{6}$/i.test(color)?color:'#b9dfff';
   });
  }
  return (orbitPalettes[palette]||orbitPalettes.default).stars;
 }
 function snapshot(){
  const src=document.getElementById('star-field');
  if(!src?.width||!src.height)return null;
  const frame=document.createElement('canvas');
  const scale=Math.min(1,1728/src.width,1200/src.height);
  frame.width=Math.round(src.width*scale);frame.height=Math.round(src.height*scale);
  frame.getContext('2d').drawImage(src,0,0,frame.width,frame.height);
  return frame;
 }
 function play(source){
  const dialog=document.createElement('dialog');
  dialog.id='orbit-entry';
  dialog.setAttribute('aria-label','Entering practice questions');
  dialog.innerHTML='<canvas aria-hidden="true"></canvas><button type="button" autofocus>Skip</button>';
  const canvas=dialog.querySelector('canvas');
  const ratio=Math.min(devicePixelRatio||1,1.5,1800/innerWidth,1250/innerHeight);
  canvas.width=Math.max(1,Math.round(innerWidth*ratio));
  canvas.height=Math.max(1,Math.round(innerHeight*ratio));
  const render=createOrbitEntryRenderer(canvas,source,colors());
  const ms=Number(duration.value)*1000;
  let start,frame,timeout;
  function finish(){
   if(stop!==finish)return;
   stop=null;
   cancelAnimationFrame(frame);clearTimeout(timeout);
   document.removeEventListener('visibilitychange',finish);
   window.removeEventListener('pagehide',finish);
   if(dialog.open)dialog.close();
   dialog.remove();
  }
  function paint(now){
   if(stop!==finish)return;
   if(!allowed()||document.body.classList.contains('home-view'))return finish();
   start??=now;
   const t=(now-start)/ms;
   if(t>=1)return finish();
   try{
    render(t);
    frame=requestAnimationFrame(paint);
   }catch(error){finish();console.warn('Orbit entry ended early',error)}
  }
  stop=finish;
  dialog.addEventListener('click',finish);
  dialog.addEventListener('cancel',finish);
  document.addEventListener('visibilitychange',finish);
  window.addEventListener('pagehide',finish);
  document.body.append(dialog);
  dialog.showModal();
  render(0);
  frame=requestAnimationFrame(paint);
  timeout=setTimeout(finish,ms+1000);
 }
 // Capture the actual sky before the map is resized for reading. Waiting until
 // the end of navigation lets resume and deep links restore their final tab.
 function schedule(){
  if(!allowed())return;
  const token=++request;
  let source;
  try{source=snapshot()}catch{source=null}
  queueMicrotask(()=>{
   if(token!==request||!allowed()||document.body.classList.contains('home-view')||!['questions','saved'].includes(tab))return;
   stop?.();
   try{play(source)}catch(error){stop?.();console.warn('Orbit entry skipped',error)}
  });
 }
 const openReview=setReview;
 setReview=function(id){
  if(document.body.classList.contains('home-view')||id!==review)schedule();
  return openReview.apply(this,arguments);
 };
 // In-page filters, grading, and repeated clicks on the current tab are silent.
 document.addEventListener('click',event=>{
  const target=event.target.closest?.('[data-tab="questions"]');
  if(target&&tab!=='questions'&&!target.disabled)schedule();
 },true);
})();

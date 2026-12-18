// Pre-warmed glow sprites & deterministic tables eliminate startup delay and keep all fixed speeds smooth.
const ORBIT_ENTRY_SPRITES=new Map();
function getOrbitEntrySprite(color){
 let tile=ORBIT_ENTRY_SPRITES.get(color);
 if(!tile){
  tile=document.createElement('canvas');tile.width=tile.height=160;
  const paint=tile.getContext('2d'),g=paint.createRadialGradient(80,80,0,80,80,80);
  for(const [o,a] of [[0,'ff'],[.08,'db'],[.25,'79'],[.52,'26'],[.8,'08'],[1,'00']])g.addColorStop(o,color+a);
  paint.fillStyle=g;paint.fillRect(0,0,160,160);
  if(ORBIT_ENTRY_SPRITES.size>=24)ORBIT_ENTRY_SPRITES.delete(ORBIT_ENTRY_SPRITES.keys().next().value);
  ORBIT_ENTRY_SPRITES.set(color,tile);
 }
 return tile;
}
const ORBIT_ENTRY_SEEDS=(()=>{
 const {cos,sin,PI,pow}=Math,turn=2*PI;
 let seed=26017;
 const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const stars=Array.from({length:620},()=>({
  nx:(rand()-.5)*1.72,ny:(rand()-.5)*1.72,z:rand(),
  tintIdx:rand()<.7?3:Math.floor(rand()*3)
 }));
 const rootsNarrow=[[.38,.24],[.63,.5],[.37,.77]];
 const rootsWide=[[.25,.42],[.75,.38],[.51,.72]];
 const galaxySeed=[];
 for(let sys=0;sys<3;sys++){
  const slope=[-.44,.67,-.14][sys];
  for(let i=0;i<260;i++){
   const radius=pow(rand(),.8),arm=radius*6.5+(i%3)*turn/3+(rand()-.5)*.84;
   const x=radius*cos(arm),y=.48*radius*sin(arm)+(rand()-.5)*.092;
   galaxySeed.push({
    sys,dx:(x*cos(slope)-y*sin(slope))*.174,dy:(x*sin(slope)+y*cos(slope))*.174,
    z:sin(arm)*radius,wait:rand()*.082+sys*.021,spread:rand(),core:i===0,
    band:i%5===0?3:sys,bright:i%11===0
   });
  }
 }
 const gas=Array.from({length:210},(_,i)=>({
  radius:1.13+rand()**1.7*2.6,phase:turn*rand(),length:.16+rand()*1.52,
  lift:(rand()-.5)*.086,shade:i%3,width:.0025+rand()*.008
 }));
 const rays=Array.from({length:480},()=>({
  angle:rand()*turn,z:rand(),r:.08+rand()*.55,shade:Math.floor(rand()*4),speed:.72+rand()*.44
 }));
 return {stars,rootsNarrow,rootsWide,galaxySeed,gas,rays};
})();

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
 function glow(x,y,r,color,alpha){
  if(alpha<=0||r<.1||x+r<0||x-r>w||y+r<0||y-r>h)return;
  ctx.globalAlpha=clamp(alpha);ctx.drawImage(getOrbitEntrySprite(color),x-r,y-r,r*2,r*2);
 }
 const white='#fffdf8';
 const tones=[...colors,white];
 tones.forEach(getOrbitEntrySprite);
 const roots=w<h?ORBIT_ENTRY_SEEDS.rootsNarrow:ORBIT_ENTRY_SEEDS.rootsWide;
 const stars=ORBIT_ENTRY_SEEDS.stars;
 const particles=ORBIT_ENTRY_SEEDS.galaxySeed.map(s=>({
  x0:roots[s.sys][0]*w,y0:roots[s.sys][1]*h,dx:s.dx*unit,dy:s.dy*unit,
  z:s.z,wait:s.wait,spread:s.spread,core:s.core,band:s.band,bright:s.bright
 }));
 const gas=ORBIT_ENTRY_SEEDS.gas;
 const rays=ORBIT_ENTRY_SEEDS.rays;
 function field(t,cx,cy,r){
  const zoom=1-.41*ease(0,.34,t);
  ctx.globalCompositeOperation='source-over';
  ctx.clearRect(0,0,w,h);
  if(source&&t<.31){
   ctx.globalAlpha=1-ease(.015,.31,t);
   ctx.drawImage(source,w*(1-zoom)/2,h*(1-zoom)/2,w*zoom,h*zoom);
  }
  ctx.globalAlpha=ease(0,.52,t);ctx.fillStyle='#010204';ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  const fade=ease(0,.15,t)*(1-ease(.49,.69,t)),strength=2.25*r*r;
  for(const p of stars){
   const k=1-(1-zoom)*(.42+p.z*.56);
   const x=p.nx*w*k+w/2-cx,y=p.ny*h*k+h/2-cy;
   const d2=x*x+y*y+1,f=.5+.5*sqrt(1+4*strength/d2);
   const size=.65+p.z**4*1.95;
   ctx.globalAlpha=clamp(fade*(.2+.7*p.z));ctx.fillStyle=tones[p.tintIdx];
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
    const stretch=.003+q*(p.bright?.034:.016);
    const tail=stream(p,t-stretch,cx,cy,r);
    ctx.moveTo(x,y);ctx.lineTo(tail[0]+.6,tail[1]);
   }
   ctx.strokeStyle=tone;ctx.globalAlpha=.38*fade;ctx.lineWidth=Math.max(.9,unit*.00155);ctx.stroke();
   ctx.globalAlpha=.07*fade;ctx.lineWidth=unit*.005;ctx.stroke();
  }
 }
 function singularity(t,cx,cy,r){
  const alpha=ease(.07,.16,t)*(1-ease(.66,.735,t));
  if(!alpha||r<.5)return;
  glow(cx,cy,r*6.2,colors[1],alpha*.46);
  glow(cx,cy,r*3.1,colors[0],alpha*.72);
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-.34+.08*t);
  ctx.scale(r,r);
  // A narrow caustic at the photon ring and a fainter outer scattering halo.
  const ring=ctx.createRadialGradient(0,0,.94,0,0,2.96);
  ring.addColorStop(0,white+'00');ring.addColorStop(.047,white+'9c');
  ring.addColorStop(.08,colors[0]+'49');ring.addColorStop(.22,colors[1]+'19');
  ring.addColorStop(1,colors[0]+'00');
  ctx.globalAlpha=alpha;ctx.fillStyle=ring;ctx.fillRect(-3,-3,6,6);
  function disk(front){
   for(const g of gas){
    const orbit=g.radius*1.22;
    const a=g.phase+(t*24+ease(.28,.75,t)*16)/pow(g.radius,1.35);
    ctx.beginPath();let started=false;
    for(let i=0;i<=16;i++){
     const theta=a+i*(g.length*1.32)/16,x=cos(theta)*orbit,z=sin(theta);
     if((z>0)!==front){started=false;continue}
     const y=z*(.17*orbit+.075)+g.lift*1.15;
     const bend=sqrt(Math.max(0,1.2-x*x*.68))*Math.abs(z);
     const py=front?y:y-.92*bend;
     if(!started)ctx.moveTo(x,py);else ctx.lineTo(x,py);
     started=true;
    }
    ctx.globalAlpha=alpha*Math.min(.96,(1.15+.52*cos(a))/(g.radius*g.radius));
    ctx.strokeStyle=g.radius<1.5?white:colors[g.shade];
    ctx.lineWidth=g.width*1.65;ctx.stroke();
   }
  }
  disk(false);
  for(let i=0;i<4;i++){
   ctx.globalAlpha=alpha*[.12,.24,.7,.98][i];ctx.strokeStyle=i===3?white:colors[0];
   ctx.lineWidth=[.46,.16,.048,.016][i];
   ctx.beginPath();ctx.arc(0,0,1.03,0,turn);ctx.stroke();
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=alpha;
  ctx.fillStyle='#000107';ctx.beginPath();ctx.arc(0,0,1,0,turn);ctx.fill();
  ctx.globalCompositeOperation='lighter';
  ctx.save();ctx.scale(1,.115);glow(0,1.15,4.35,colors[0],.66*alpha);ctx.restore();
  disk(true);
  // Gas on the approaching limb is brighter. Fade the opposite side
  // instead of drawing a pair of solid ellipses over the disk.
  const arc=ctx.createLinearGradient(-2.6,0,2.6,0);
  arc.addColorStop(0,colors[1]+'00');arc.addColorStop(.38,colors[1]+'66');
  arc.addColorStop(.7,white);arc.addColorStop(1,colors[0]+'00');
  ctx.strokeStyle=arc;
  for(let j=0;j<8;j++){
   const radius=1.38+j*.17+.035*sin(6*t+j);
   ctx.lineWidth=.006+(j%3)*.004;ctx.globalAlpha=alpha*(.72-j*.055);
   ctx.beginPath();ctx.ellipse(0,0,radius,radius*.176,0,0,PI);ctx.stroke();
  }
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
   ctx.strokeStyle=tones[p.shade];ctx.lineWidth=.48+near*.004;
   ctx.globalAlpha=fade*(1-z)*.84;ctx.stroke();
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
  ctx.save();ctx.translate(cx,cy);ctx.rotate(.37);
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

// Interactive entry gets a compositor-driven head start while the page builds.
 // Programmatic navigation stays synchronous for restoration and deep links.
(() => {
 const root=document.documentElement;
 const enabled=document.getElementById('entry-enabled');
 const duration=document.getElementById('entry-duration');
 const notice=document.getElementById('entry-notice');
 const pause=document.getElementById('pause-space');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const key='study-ui-orbit-entry';
 let stop=null,request=0;
 const ALLOWED_SPEEDS=['1.6','2.2','3.0','4.0'];
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  enabled.checked=saved.enabled!==false;
  const s=Number(saved.seconds);
  if(Number.isFinite(s)){
   const pick=ALLOWED_SPEEDS.find(v=>Math.abs(Number(v)-s)<.35)||ALLOWED_SPEEDS.find(v=>Number(v)>=s)||'4.0';
   duration.value=pick;
  }
 }catch{}
 function refresh(){
  const limited=reduced.matches||(pause?pause.checked:optionsPaused);
  duration.disabled=!enabled.checked||limited;
  notice.hidden=!limited||!enabled.checked;
  notice.textContent=reduced.matches?'Reduced motion is on.':'Space motion is paused.';
  if(limited||!enabled.checked)stop?.();
 }
 let optionsPaused=false;
 try{optionsPaused=localStorage.getItem('study-ui-pause')==='true'}catch{}
 function warmSprites(){
  if(!allowed())return;
  try{for(const c of [...colors(),'#fffdf8'])getOrbitEntrySprite(c)}
  catch{} // A failed pre-load must never block opening a review.
 }
 if(typeof requestIdleCallback==='function')requestIdleCallback(warmSprites,{timeout:500});
 else setTimeout(warmSprites,60);
 let warmTimer;
 document.addEventListener('orbit-options',event=>{
  optionsPaused=!!event.detail?.paused;
  refresh();
  if(event.detail?.preview)return;
  clearTimeout(warmTimer);
  warmTimer=setTimeout(warmSprites,60);
 });
 function save(){
  refresh();
  try{localStorage.setItem(key,JSON.stringify({enabled:enabled.checked,seconds:Number(duration.value)}))}catch{}
 }
 refresh();
 enabled.addEventListener('change',save);
 duration.addEventListener('change',save);
 duration.addEventListener('input',save);
 pause?.addEventListener('change',refresh);
 reduced.addEventListener('change',refresh);
 function allowed(){
  return root.dataset.layout==='orbit'&&enabled.checked&&!(pause?pause.checked:optionsPaused)&&!reduced.matches&&!document.hidden;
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
 let opening=false;
 function play(source,navigate){
  const dialog=document.createElement('dialog');
  dialog.id='orbit-entry';
  dialog.setAttribute('aria-label','Entering practice questions');
  dialog.innerHTML='<canvas aria-hidden="true"></canvas><button type="button" autofocus>Skip</button>';
  const canvas=dialog.querySelector('canvas');
  const ratio=Math.min(devicePixelRatio||1,1.35,1600/innerWidth,1100/innerHeight);
  canvas.width=Math.max(1,Math.round(innerWidth*ratio));
  canvas.height=Math.max(1,Math.round(innerHeight*ratio));
  const render=createOrbitEntryRenderer(canvas,source,colors());
  const ms=Math.max(1600,Number(duration.value)*1000||3000);
  let start,frame,timeout,zoom,loadTimer;
  function commit(){
   if(!navigate)return;
   const open=navigate;navigate=null;
   opening=true;
   try{open()}finally{opening=false}
  }
  function finish(){
   if(stop!==finish)return;
   stop=null;
   cancelAnimationFrame(frame);clearTimeout(timeout);clearTimeout(loadTimer);
   zoom?.cancel();
   document.removeEventListener('visibilitychange',finish);
   window.removeEventListener('pagehide',finish);
   if(dialog.open)dialog.close();
   dialog.remove();
   commit();
  }
  function paint(now){
   if(stop!==finish)return;
   if(!allowed())return finish();
   if(navigate){
    start=now;
    // Yield one paint, then let the compositor zoom the captured sky
    // independently while KaTeX and the review DOM are being constructed.
    zoom=canvas.animate?.([{transform:'scale(1)'},{transform:'scale(.91)'}],
     {duration:ms*.10,fill:'forwards',easing:'ease-in'});
    loadTimer=setTimeout(()=>{
     if(stop!==finish)return;
     try{commit()}catch(error){finish();throw error}
     frame=requestAnimationFrame(paint);
    },0);
    return;
   }
   if(document.body.classList.contains('home-view')||!['questions','saved'].includes(tab))return finish();
   if(zoom){zoom.cancel();zoom=null;start=Math.max(start,now-ms*.10)}
   if(start===undefined)start=now;
   const t=(now-start)/ms;
   try{
    render(Math.min(1,t));
    frame=requestAnimationFrame(t>=1?finish:paint);
   }catch(error){finish();console.warn('Orbit entry ended early',error)}
  }
  stop=finish;
  dialog.addEventListener('click',finish);
  dialog.addEventListener('cancel',finish);
  document.addEventListener('visibilitychange',finish);
  window.addEventListener('pagehide',finish);
  document.body.append(dialog);
  dialog.showModal();
  if(source)canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
  else render(0);
  frame=requestAnimationFrame(paint);
  timeout=setTimeout(finish,ms+1200);
 }
 window.orbitEnter=(id,navigate)=>{
  if(!allowed()||opening||stop)return false;
  if(!document.body.classList.contains('home-view')&&review===id)return false;
  const destination=typeof data!=='undefined'&&data?.reviews?.find(r=>r.id===id);
  if(destination?.guidesOnly||destination?.defaultTab==='guides')return false;
  ++request;
  let source;
  try{source=snapshot()}catch{return false}
  try{play(source,navigate);return true}
  catch(error){
   if(stop){stop();return true}
   return false;
  }
 };
 function schedule(){
  if(!allowed()||opening)return;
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
  // Native clicks can flush microtasks between capture and the tab's onclick.
  // Attach after the study engine's handler so we see the new tab.
  if(target&&tab!=='questions'&&!target.disabled&&allowed()){
   target.addEventListener('click',schedule,{once:true});
  }
 },true);
})();

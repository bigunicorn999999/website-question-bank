/* Procedural assets are generated once, off the UI thread where supported. Coordinates
 * in the atlas are relative to the selected course. Only the foreground is animated. */
function skyNoise(seed) {
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const grid=Float32Array.from({length:65536},rand);
 function noise(x,y){
   let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
   u=u*u*(3-2*u);v=v*v*(3-2*v);
   const i=(a+256*b)&65535,j=(i+256)&65535;
   return (1-v)*(grid[i]*(1-u)+grid[(i+1)&65535]*u)+v*(grid[j]*(1-u)+grid[(j+1)&65535]*u)
 }
 function cloud(x,y){
   let f=0;
   for(let i=0,w=.57;i<7;i++,w*=.49){
    f+=noise(x,y)*w;[x,y]=[x*1.56-y*1.32+17,x*1.32+y*1.56+29]
   }
   return f
 }
 return {rand,noise,cloud}
}
function paintSkyArt(kind,mode,tone){
 const hole=kind==='lens',w=hole?1376:1040,h=hole?624:688;
 const image=new ImageData(w,h),data=image.data,{noise,cloud,rand}=skyNoise(hole?182:406);
 const sq=t=>t*t,cut=t=>Math.max(0,Math.min(t,1)),mono=mode==='mono';
 const custom=mode==='custom'&&/^#[0-9a-f]{6}$/i.test(tone)?tone.slice(1).match(/../g).map(t=>parseInt(t,16)/210):null;
 for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p+=4){
  let x=(i-w*.5)/w,y=(j-h*.5)/h;
  if(!hole){
   const u=x*3.6+21,v=y*2.85+16;
   const q=cloud(u,v),warp=cloud(u+2.5*q,v-1.8*q);
   const filaments=cloud(u+warp*1.6,v+q*1.95),detail=noise(u*145,v*145);
   const center=y+.36*x+.19*Math.sin(6*x+.95)+.12*(warp-.56);
   const arm=Math.exp(-sq(center*4.7)),dust=Math.exp(-sq((filaments-.54)*9.2)),shred=cloud(7*u,6*v);
   const fog=arm*(.04+sq(warp)*.72+dust*.16)+.37*sq(q);
   const l=3+fog*(25+78*sq(filaments)+22*shred)+arm*dust*(22*sq(shred)+4*detail)-4*warp+rand()*3;
   const violet=cut(.4+1.2*x+(q-.58)*1.8),rose=cut(1.2-6*Math.abs(center+.04))*sq(warp)*.64;
   data[p]=2+l*(custom?custom[0]:mono?.68:.25+violet*.45+rose);
   data[p+1]=3+l*(custom?custom[1]:mono?.68:.7-.29*violet+rose*.55);
   data[p+2]=6+l*(custom?custom[2]:mono?.68:1.21+.15*violet+rose);
   data[p+3]=255;continue
  }
  x*=9.6;y*=9.6*h/w;
  const r=Math.sqrt(x*x+y*y),az=Math.atan2(y,x);
  // The far disk wraps over the shadow. A second image runs beneath the photon ring.
  const upper=y<0,doppler=1.08-.43*x/(r+.28),edge=cut((4.8-Math.abs(x))*.8)*cut((2.15-Math.abs(y))*2.7);
  const rr=Math.sqrt(x*x+sq(y/(upper?1.04:.965))),gap=rr-1.035;
  const front=y-.101-.101*Math.sqrt(.17+x*x)+.07*sq(x/4);
  const thick=.055+.058*Math.abs(x),height=front/thick;
  const diskR=Math.sqrt(x*x+sq((y+.043)*6.6)),dist=az*2+diskR*3.7;
  const ringTex=.42+.40*noise(rr*102,az*4)+.48*noise(rr*36+.27*Math.sin(az*6+rr*41),az*5);
  const lane=1+.28*Math.sin(diskR*92+.9*Math.sin(dist))+.29*noise(diskR*47,x*4)+.48*noise(diskR*14,x*1.6+dist);
  const veil=cut((rr-.93)*25),tail=Math.exp(-Math.abs(x)*.51);
  const haze=veil*(.17*Math.exp(-Math.abs(gap)*2.6)+.36*Math.exp(-Math.abs(y)*3.2)*tail);
  const ring=(1.25*Math.exp(-Math.abs(gap)*53)+.4*Math.exp(-Math.abs(gap)*13)
    +1.08*Math.exp(-Math.abs(rr-.976)*145)+.35*Math.exp(-Math.abs(rr-.945)*145));
  const bend=veil*ringTex*(upper?1.46:.76)*(.82*Math.exp(-Math.abs(gap-.10)*9)+.31*Math.exp(-Math.abs(gap-.205)*17)+.13*Math.exp(-Math.abs(gap-.34)*8));
  const beam=tail*(.45*Math.exp(-Math.abs(height)*.48)+1.83*Math.exp(-Math.abs(height)*1.95)+.68*Math.exp(-Math.abs(height)*9));
  const rays=tail*(.19*Math.exp(-Math.abs(height+1.03)*4)+.25*Math.exp(-Math.abs(height-.89)*7));
  let brightness=(haze+doppler*(ring+bend)+(beam+rays)*lane*doppler*.88)*edge;
  const shadow=1-cut((rr-.949)*16);
  const alpha=Math.max(shadow,cut(brightness*2.55));
  const grain=1+.12*(rand()-.5);
  let t=brightness*grain,scale=255/(alpha+.00001);
  const red=1-Math.exp(-1.85*t),green=1-Math.exp(-.94*t),blue=1-Math.exp(-.53*t);
  data[p]=scale*(mono?green:red);data[p+1]=scale*green;data[p+2]=scale*(mono?green:blue);
  data[p+3]=alpha*255
 }
 return image
}
if(typeof window==='undefined'&&typeof self!=='undefined')self.onmessage=ev=>{
 const img=paintSkyArt(...ev.data);self.postMessage(img,[img.data.buffer])
};
const atlasTextures=new Map();
function skyTexture(kind,mode,tone){
 const key=kind==='lens'?kind+(mode==='mono'):[kind,mode==='custom'?tone:mode==='mono'].join('/');
 if(atlasTextures.has(key))return atlasTextures.get(key);
 const task=new Promise(resolve=>{
  function done(img){
   const el=document.createElement('canvas');el.width=img.width;el.height=img.height;
   el.getContext('2d').putImageData(img,0,0);resolve(el)
  }
  let worker;
  const fallback=()=>{worker?.terminate();setTimeout(()=>done(paintSkyArt(kind,mode,tone)),1)};
  try{
   worker=new Worker('atlas-sky.js?v=U1');
   worker.onmessage=e=>{worker.terminate();done(e.data)};
   worker.onerror=fallback;worker.postMessage([kind,mode,tone])
  }catch{fallback()}
 });
 if(atlasTextures.size>4)atlasTextures.delete(atlasTextures.keys().next().value);
 atlasTextures.set(key,task);return task
}
function sunSurface(color){
 const img=document.createElement('canvas');img.width=img.height=340;
 const g=img.getContext('2d'),{rand,noise}=skyNoise(21),tau=2*Math.PI;
 g.translate(170,170);
 function glow(r,stops){
   const gr=g.createRadialGradient(0,0,0,0,0,r);
   for(const [p,c] of stops)gr.addColorStop(p,c);
   g.fillStyle=gr;g.fillRect(-r,-r,r*2,r*2)
 }
 glow(168,[[0,'#fff'],[.21,color+'ea'],[.31,color+'61'],[.6,color+'1a'],[1,color+'00']]);
 g.globalCompositeOperation='lighter';
 for(let i=0;i<1300;i++){
   let t=i*tau/1300,v=22*noise(Math.cos(t)*7,Math.sin(t)*7)+57*rand()**5;
   g.rotate(t);g.lineWidth=rand()*1.8+.35;g.strokeStyle=i%5?color+'18':'#ffffff26';
   g.beginPath();g.moveTo(37,0);g.quadraticCurveTo(48+v*.5,rand()*13-6,38+v,rand()*15-8);g.stroke();g.rotate(-t)
 }
 g.globalCompositeOperation='source-over';
 glow(42,[[0,'#ffffff'],[.62,'#fffbea'],[.9,color],[1,'#fff']]);
 for(let i=0;i<4200;i++){
  const r=40*Math.sqrt(rand()),a=rand()*tau;
  g.fillStyle=i%2?color+'6b':'#ffffffa5';
  g.fillRect(Math.cos(a)*r,Math.sin(a)*r,rand()*2,rand()*2)
 }
 g.lineWidth=.9;g.strokeStyle='#fffde7';g.beginPath();g.arc(0,0,42,0,tau);g.stroke();
 return img
}
function OrbitSky(canvas,cfg,worlds,camera,ambient){
 const stage=canvas.parentElement.querySelector('.stage'),g=canvas.getContext('2d');
 // Keep the static layers composited behind the moving suns. Never upload the star field every tick.
 const backdrop=document.createElement('canvas'),ctx=backdrop.getContext('2d',{alpha:false});
 backdrop.className='sky';backdrop.setAttribute('aria-hidden','true');canvas.before(backdrop);
 const {rand}=skyNoise(73129),{sin,cos,PI}=Math,tau=PI*2,cap=(v,l,h)=>Math.max(l,Math.min(h,v));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),dots=Array.from({length:3200},()=>[rand(),rand(),rand(),rand()]);
 const active=worlds.findIndex(w=>w.active),focus=worlds[active],sprites=new Map();
 let w,h,unit,dpr,x0,y0,bg,lens,dead=false,held=false,last=0,raf=0,invalid=true,deadline=0;
 let phase=camera.phase||0,ms=0,small=false,dragged=false,zooming=false;
 const pointers=new Map(),events=new AbortController();
 function on(o,k,fn,opts){o.addEventListener(k,fn,{...(opts===true?{capture:true}:opts),signal:events.signal})}
 function request(dirty=false){
   if(dirty)invalid=true;
   if(!raf&&!dead&&!document.hidden)raf=requestAnimationFrame(draw)
 }
 function reset(){
   Object.assign(camera,{x:0,y:0,z:1,yaw:0,tilt:0,focus:focus?.code});
   const s=stage.parentElement.querySelector('.map-pan-slider');if(s)s.value=0;
   request(true)
 }
 if(!ambient&&camera.focus!==focus?.code)reset();
 const coords=[[0,0,0],[-3.96,-1.93,1.77],[3.55,1.42,1.04],[3.78,-2.52,2.51],[-3.78,1.48,2.65],
  [-.53,-4.56,.43],[.75,4.18,1.43],[-7.4,.15,.21],[7.2,-.13,1.5],[-6.82,-4.03,2.3],[7.78,4.3,.92]];
 worlds.forEach((v,i)=>{
  const k=(i+worlds.length-active)%worlds.length;
  v.pos=coords[k]||[(k%5-2)*4,5*Math.ceil(k/5),1.4];
  v.el.classList.toggle('active',v.active);
  for(const a of v.satellites){
    if(!sprites.has(a.color))sprites.set(a.color,sunSurface(a.color));
    a.img=sprites.get(a.color);a.el.classList.toggle('autohide',!cfg.labels)
  }
 });
 function size(){
  w=canvas.clientWidth;h=canvas.clientHeight;if(w<=0||h<=0)return;
  small=w<630;
  dpr=Math.min(devicePixelRatio||1,2.4,Math.sqrt(2650000/(w*h)));
  backdrop.width=canvas.width=Math.round(w*dpr);backdrop.height=canvas.height=Math.round(h*dpr);
  x0=w*.5-(small?0:26);y0=h*.5-(small?28:22);
  unit=Math.min(w/(small?5.84:7.8),h/(small?5.85:5.05));
  request(true)
 }
 function project(){
  const {x,y,z,yaw,tilt}=camera;
  for(const v of worlds){
   let [u,b,a]=v.pos;if(small){u*=.76;b*=1.62}
   const e=u*cos(yaw)-a*sin(yaw),f=u*sin(yaw)+a*cos(yaw);
   const c=b*cos(tilt)-f*sin(tilt),depth=b*sin(tilt)+f*cos(tilt);
   const scale=4.5/Math.max(2.35,4.5+depth);
   v.x=x0+(e*unit+x)*scale*z;v.y=y0+(c*unit+y)*scale*z;
   v.r=unit*z*(v.active?.53:.25)*scale;
   v.tilt=(v.active?-.23:.28*Math.sin(u*5+1))+.48*tilt;
   v.depth=depth
  }
 }
 function place(el,x,y,r,visible,layer){
   if(!visible){if(!el.hidden)el.hidden=true;return}
   if(el.hidden)el.hidden=false;
   const px=Math.round(2*r)+'px';
   if(el.style.width!==px){el.style.width=el.style.height=px;el.style.zIndex=layer}
   el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-50%)'
 }
 function paintBackground(){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#03050d';ctx.fillRect(0,0,w,h);
  const z=ambient?1:camera.z,X=ambient?0:camera.x*z-camera.yaw*345,Y=ambient?0:camera.y*z-camera.tilt*213;
  if(bg){
   const d=Math.max(w/bg.width,h/bg.height)*(1.28+Math.log(z)*.055);
   ctx.globalAlpha=ambient?.41:.99;
   ctx.drawImage(bg,(w-bg.width*d)*.5+cap(X*.066,-w*.083,w*.083),(h-bg.height*d)*.5+cap(Y*.066,-h*.08,h*.08),bg.width*d,bg.height*d);
   ctx.globalAlpha=1
  }
  for(let i=0,len=Math.min(dots.length,Math.round(w*h*.0027));i<len;i++){
   const [u,v,f,t]=dots[i],k=.042+.088*t,par=1+Math.log(z)*k;
   const x=(((u-.5)*w*par+X*k+w*4.5)%w+w)%w,y=(((v-.5)*h*par+Y*k+h*4.5)%h+h)%h;
   const r=.23+.66*f**5+1.02*f**115;
   ctx.globalAlpha=(ambient?.4:1)*(.21+f*.66);
   if(r>1.32){
    const glow=ctx.createRadialGradient(x,y,0,x,y,r*7);
    glow.addColorStop(0,'#dcf4ffca');glow.addColorStop(.2,'#89beff54');glow.addColorStop(1,'#89beff00');
    ctx.fillStyle=glow;ctx.fillRect(x-r*7,y-r*7,r*14,r*14);
    ctx.fillStyle='#bee1ff8f';ctx.fillRect(x-r*4,y-.25,8*r,.5);ctx.fillRect(x-.25,y-r*4,.5,8*r)
   }
   ctx.fillStyle=t<.26?'#ffdbb7':t<.57?'#9dc7fd':'#e9f6ff';
   ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
  }
  ctx.globalAlpha=1;
  if(ambient)return;
  project();
  for(const v of [...worlds].sort((a,b)=>b.depth-a.depth)){
   const {x,y,r,el}=v,near=x>-r&&x<w+r&&y>-r&&y<h+r;
   v.nameVisible=x>44&&x<w-46&&y+r<h-(small?158:122)&&y+r>38;
   el.classList.toggle('unnamed',!v.nameVisible&&!v.active);
   place(el,x,y,Math.max(21,r),near,v.active?3:1);
   v.visible=x>-r*5&&x<w+r*5&&y>-r*5&&y<h+r*5;
   if(!v.visible)continue;
   el.classList.toggle('compact',r<23||(!v.active&&(w<1150||camera.z<.85)));
   ctx.save();ctx.translate(x,y);ctx.rotate(v.tilt);
   if(lens){
     const h=r*9.6*lens.height/lens.width;
     if(!v.active&&v.pos[0]>0)ctx.scale(-1,1);
     ctx.drawImage(lens,-r*4.8,-h*.5,r*9.6,h)
   }else{
     ctx.fillStyle='#020306';ctx.shadowBlur=r*.65;ctx.shadowColor='#eead7a';ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill()
   }
   ctx.restore();
   if(v.active&&v.satellites.length){
    ctx.strokeStyle='rgba(192,218,255,.21)';ctx.lineWidth=.75;
    ctx.beginPath();ctx.ellipse(x,y,r*4.02,r*flatten(),-.22,0,tau);ctx.stroke();
   }
  }
 }
 function flatten(){return (small?3.06:2.27)+.47*camera.tilt}
 function satellites(v){
  const {x,y,r,active}=v,count=v.satellites.length;
  const display=v.visible&&(active||r>56);
  for(let i=0;i<count;i++){
   const a=v.satellites[i];
   if(!display){a.el.hidden=true;continue}
   const t=phase+tau*i/count-2.68;
   const dx=r*4.02*cos(t),dy=r*flatten()*sin(t);
   const sx=x+dx*cos(.22)+dy*sin(.22),sy=y+dy*cos(.22)-dx*sin(.22);
   const size=cap(r*(.168+.028*sin(t)+.025*cos(i*7)),6,48);
   if(active){
    const closeToLabel=Math.abs(sx-x)<(small?107:157)&&sy>y+r-6;
    a.el.classList.toggle('inside',sy>h-(small?192:153)&&!closeToLabel);
    a.el.classList.toggle('crowded',r<44||count>9||sx<34||sx>w-34);
    a.el.classList.toggle('flush-left',sx<(small?58:85));
    a.el.classList.toggle('flush-right',sx>w-(small?58:85));
    if(closeToLabel&&Math.abs(sx-x)<90&&sy-y<r+87)v.hideSub=true;
    for(const other of worlds)if(other!==v&&other.visible&&Math.abs(other.x-sx)<115&&Math.abs(other.y+other.r+35-sy)<65)other.hideSub=true
   }
   place(a.el,sx,sy,Math.max(size*1.34,23),sx>-18&&sy>-18&&sx<w+18&&sy<h+18,5);
   if(a.el.hidden)continue;
   const glow=1+cfg.glow*.0018;
   g.save();g.translate(sx,sy);g.rotate(t+ms*.00007);
   const trail=g.createLinearGradient(0,0,0,-size*5);
   trail.addColorStop(0,a.color+'a3');trail.addColorStop(1,a.color+'00');
   g.fillStyle=trail;g.fillRect(-.42,-size*5,.84,size*5);
   g.globalCompositeOperation='lighter';const rr=size*3.8*glow;
   g.drawImage(a.img,-rr,-rr,rr*2,rr*2);
   g.restore()
  }
 }
 function draw(now){
  raf=0;
  if(dead||document.hidden||!w||!h)return;
  const anim=!ambient&&!held&&!reduce.matches&&cfg.motion&&!pointers.size;
  if(canvas.parentElement?.inert&&!invalid)return;
  if(!invalid&&anim&&now-last<deadline){request();return}
  const start=performance.now(),dt=last?Math.min(75,now-last):0;last=now;
  if(anim){ms+=dt;camera.phase=phase+=dt*.00000085*cfg.speed}
  if(invalid){paintBackground();invalid=false}
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
  g.setTransform(dpr,0,0,dpr,0,0);
  if(!ambient){
   const c=worlds[active];
   if(c.visible){
    g.save();g.translate(c.x,c.y);g.rotate(c.tilt);g.globalCompositeOperation='lighter';
    for(let j=0;j<42;j++){
      const t=(j*.618+ms*(.00015+(j%5)*.000009))%1;
      const u=t*5.7-2.85,y=.11+.115*Math.abs(u)+.07*sin(j*102);
      g.globalAlpha=sin(t*PI)*.65;g.strokeStyle='#ffdea398';g.lineWidth=.4+c.r*.007;
      g.beginPath();g.moveTo(u*c.r,y*c.r);g.lineTo((u+.16)*c.r,(y+.018*Math.sign(u))*c.r);g.stroke()
    }
    g.restore()
   }
   if(cfg.sky.includes('shower'))for(let i=0;i<4;i++){
     const t=((ms/6100+i*.24)%1)*3;
     if(t>1)continue;
     const x=dots[i][0]*w+.3*w-t*.46*w,y=-h*.1+t*h*.84;
     const line=g.createLinearGradient(x,y,x+86,y-87);
     line.addColorStop(0,'#b6ecffec');line.addColorStop(1,'#85b6fd00');
     g.strokeStyle=line;g.beginPath();g.moveTo(x,y);g.lineTo(x+86,y-87);g.stroke()
   }
   for(const v of worlds)v.hideSub=false;
   for(const v of worlds)satellites(v);
   for(const v of worlds)if(v.visible)v.el.classList.toggle('overlap',!!v.hideSub)
  }
  if(anim){
   deadline=performance.now()-start>10?46:devicePixelRatio>1.65?30:21;request()
  }
 }
 function overview(){
   reset();
   camera.z=Math.min((w-(small?60:182))/(unit*14.8),(h-(small?241:190))/(unit*(small?14:9.5)));
   camera.z=cap(camera.z,.19,.89);camera.y=-.09*unit;
   request(true)
 }
 function pan(dx,dy){camera.x-=dx*unit;camera.y-=dy*unit;request(true)}
 function orient(f){camera.yaw=cap(f,-1,1)*.98;request(true)}
 function zoom(scale,px=x0,py=y0){
   if(!scale)return reset();
   const old=camera.z,z=cap(old*scale,.19,3.7);
   camera.x+=(px-x0)*(1/z-1/old);camera.y+=(py-y0)*(1/z-1/old);
   camera.z=z;request(true)
 }
 function pinch(){
   const [a,b]=pointers.values();
   return {span:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)),angle:Math.atan2(a.y-b.y,a.x-b.x),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
 }
 if(!ambient){
  on(stage,'contextmenu',e=>e.preventDefault());
  on(stage,'wheel',e=>{
   e.preventDefault();
   if(e.shiftKey)pan(e.deltaY*.004,e.deltaX*.004);
   else if(e.deltaX&&!e.ctrlKey){camera.x-=e.deltaX/camera.z;camera.y-=e.deltaY/camera.z;request(true)}
   else zoom(Math.exp(-cap(e.deltaY,-180,180)*.0019),e.clientX,e.clientY)
  },{passive:false});
  on(stage,'pointerdown',e=>{
    if(!pointers.size)dragged=false;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});zooming=pointers.size>1;
    if(zooming)dragged=true;
    e.target.setPointerCapture(e.pointerId)
  });
  on(stage,'pointermove',e=>{
    const a=pointers.get(e.pointerId);if(!a)return;
    const dx=e.clientX-a.x,dy=e.clientY-a.y;
    if(!dragged&&Math.hypot(dx,dy)<6)return;
    dragged=true;
    const old=zooming&&pinch();a.x=e.clientX;a.y=e.clientY;
    if(zooming){
     const pt=pinch();
     zoom(pt.span/old.span,pt.x,pt.y);camera.yaw+=Math.sin(pt.angle-old.angle);
     camera.x+=(pt.x-old.x)/camera.z;camera.y+=(pt.y-old.y)/camera.z
    }else if(e.buttons===2||e.shiftKey){
     camera.yaw+=dx*.003;camera.tilt=cap(camera.tilt+dy*.003,-.78,.78)
    }else{camera.x+=dx/camera.z;camera.y+=dy/camera.z}
    request(true)
  });
  const up=e=>{pointers.delete(e.pointerId);zooming=pointers.size>1;request()};
  on(stage,'pointerup',up);on(stage,'pointercancel',up);on(stage,'lostpointercapture',up);
  on(stage,'click',e=>{if(dragged&&e.detail){e.preventDefault();e.stopImmediatePropagation()}},true);
  on(stage.getRootNode(),'keydown',e=>{
    if(stage.parentElement.inert||e.target.matches('input,select,textarea'))return;
    const k=e.key,d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];
    if(d){e.preventDefault();pan(d[0],d[1])}
    else if(['+','=','-','Home'].includes(k))zoom(k==='Home'?0:k==='-'?.82:1.22)
  });
  skyTexture('lens',cfg.palette).then(img=>{if(!dead){lens=img;request(true)}})
 }
 if(cfg.sky.includes('nebula'))skyTexture('cloud',cfg.palette,cfg.nebula).then(img=>{if(!dead){bg=img;request(true)}});
 on(document,'visibilitychange',()=>{last=0;request(true)});
 on(reduce,'change',()=>request(true));
 const resize=new ResizeObserver(size);resize.observe(canvas);size();
 return {pan,orient,zoom,overview,hold(flag){held=flag;last=0;request()},destroy(){dead=true;events.abort();resize.disconnect();cancelAnimationFrame(raf);backdrop.remove();backdrop.width=backdrop.height=0}}
}

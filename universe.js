// Perspective orrery. All three levels share a world coordinate system.
// The camera locks onto a moving parent during flight, including while zooming.
function createUniverse(canvas, systems, onSelect, onLevel, signal, viewport) {
 const ctx=canvas.getContext('2d');
 const tau=Math.PI*2, cos=Math.cos, sin=Math.sin;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let seed=127;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const dust=Array.from({length:2100},()=>[rand(),rand(),rand(),rand()*tau]);
 const pebbles=Array.from({length:370},()=>[rand()*tau,rand(),rand()-.5]);
 const origin={x:0,y:0,z:0};
 const camera={...origin,yaw:0,pitch:0,zoom:1};
 const goal={...camera};
 let focus=null,width=1,height=1,scale=1,time=0,frame=0,last=0;
 let hits=[],hover=null,cursor=null,mode='map',paused=false,dirty=true,visible=true;
 let skyWidth=1,skyHeight=1,left=0,top=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const pointers=new Map();
 let gesture=null;
 const listen=(target,event,fn,opts={})=>target.addEventListener(event,fn,{...opts,signal});
 const narrow=()=>width<height*.92;
 function resize(){
  skyWidth=canvas.clientWidth||1;skyHeight=canvas.clientHeight||1;
  width=viewport?.clientWidth||skyWidth;height=viewport?.clientHeight||skyHeight;
  left=viewport?.offsetLeft||0;top=viewport?.offsetTop||0;
  const dpr=Math.min(devicePixelRatio||1,1.8);
  canvas.width=Math.round(skyWidth*dpr);canvas.height=Math.round(skyHeight*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);wake();
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);if(viewport)observer.observe(viewport);resize();
 const nodes=[];
 systems.forEach((sys,i)=>{
  sys.level=0;sys.index=i;nodes.push(sys);
  sys.children.forEach((planet,j)=>{
   Object.assign(planet,{parent:sys,level:1,phase:[3.38,5.54,1.09,4.38,.25][j]+.41*i,
    orbit:i===2?68+j*24:68+25*j,tilt:[.47,-.87,.77,-.5,.9][j],turn:[.45,-.22,.62,-.68,-.4][j],speed:(j%2?-1:1)*(1.66-j*.17),rate:1});
   nodes.push(planet);
   planet.children.forEach((moon,k)=>{
    Object.assign(moon,{parent:planet,level:2,phase:k*tau/planet.children.length+.23,orbit:7.6+(k%3)*2.25,
     turn:.12,tilt:.65+(k%3)*.14,speed:.083});
    nodes.push(moon);
   });
  });
 });
 function point(center,r,t,tilt,turn){
  const a=r*cos(t),b=r*sin(t);
  return {x:center.x+a*cos(turn)-b*sin(tilt)*sin(turn),y:center.y+a*sin(turn)+b*sin(tilt)*cos(turn),z:center.z+b*cos(tilt)};
 }
 function positions(dt){
  const roots=narrow()?[[-27,-235,0],[32,33,-34],[-30,253,10]]:[[-214,-52,20],[215,-48,-64],[12,157,22]];
  for(const n of nodes){
   if(!n.parent){[n.x,n.y,n.z]=roots[n.index];continue}
   // Integrate phase to avoid jumping when the user enters or leaves a system.
   if(n.level===1){
    const selected=focus===n.parent||focus?.parent===n.parent;
    n.rate+=((selected ? .09 : 1)-n.rate)*(1-Math.exp(-dt*8));
   }
   n.angle=((n.angle??n.phase)+n.speed*(n.rate??1)*dt)%tau;
   Object.assign(n,point(n.parent,n.orbit,n.angle,n.tilt,n.turn));
  }
 }
 function project(p){
  const x=p.x-camera.x,y=p.y-camera.y,z=p.z-camera.z;
  const side=x*cos(camera.yaw)-z*sin(camera.yaw),deep=x*sin(camera.yaw)+z*cos(camera.yaw);
  const v=y*cos(camera.pitch)-deep*sin(camera.pitch),depth=y*sin(camera.pitch)+deep*cos(camera.pitch);
  const lens=Math.max(width,height)*1.22;
  const f=lens/(lens-depth*scale);
  return {x:width*.5+side*scale*f,y:height*.5+v*scale*f,f,depth};
 }
 function fly(n,reset=true){
  focus=n||null;
  if(reset){goal.yaw=0;goal.pitch=0;goal.zoom=1;goal.x=goal.y=0}
  cursor=hover=null;dirty=true;onLevel(focus);
 }
 function halo(x,y,r,color,alpha=1){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.27,color+'66');g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.globalAlpha=alpha;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1;
 }
 function stroke(points,color,weight,alpha){
  ctx.beginPath();let pen=false;
  for(const p of points){
   if(p.f<=0||p.f>6){pen=false;continue}
   if(!pen)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);pen=true;
  }
  ctx.lineWidth=weight;ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.stroke();ctx.globalAlpha=1;
 }
 function orbit(n,alpha){
  const path=[],sign=Math.sign(n.speed);
  for(let k=0;k<=128;k++)path.push(project(point(n.parent,n.orbit,n.angle-sign*tau*k/128,n.tilt,n.turn)));
  const moon=n.level===2;
  stroke(path,n.color,.85,alpha*(moon ? .12 : .055));
  const length=moon?18:Math.round(20+24*n.rate);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(let k=0;k<length;k+=2){
   const trail=path.slice(k,k+3),strength=(1-k/length)**1.75;
   stroke(trail,n.color,3+6*strength,alpha*.13*strength);
   stroke(trail,n.color,.6+2.2*strength,alpha*.87*strength);
   if(k<8)stroke(trail,'#ffffff',1,alpha*.65*(1-k/8));
  }
  ctx.restore();
 }
 function sky(){
  const width=skyWidth,height=skyHeight;
  ctx.clearRect(0,0,width,height);
  ctx.globalCompositeOperation='lighter';
  const wrap=x=>x-Math.floor(x);
  const sparse=mode==='subtle';
  const count=Math.min(dust.length,Math.ceil(width*height/(sparse?1800:405)));
  for(let i=0;i<count;i++){
   const [a,b,z,phase]=dust[i];
   const d=.3+z*z*1.7;
   const x=wrap(a-(camera.yaw*.09+camera.x*.00022-time*.0014)*d)*width;
   const y=wrap(b-(camera.pitch*.13+camera.y*.00026-time*.00048)*d)*height;
   const r=.45+1.22*z*z;
   ctx.fillStyle=i%4===0?'#9ac7ff':i%6===0?'#c4aeff':'#edf6ff';
   ctx.globalAlpha=(.34+.24*sin(time*(.4+z)+phase)+.26*z)*(sparse?.45:1);
   ctx.fillRect(x,y,r,r);
   if(i%71===0&&!sparse){ctx.fillRect(x-3,y,7,.65);ctx.fillRect(x,y-3,.65,7);halo(x,y,7,'#a1beff',.29)}
  }
  ctx.globalAlpha=1;
  if(!sparse){
   for(let k=0;k<3;k++){
    const a=(time+k*7.1)%19;if(a>1.6)continue;
    const x=width*(.33+.28*k)-a*175,y=height*(.06+.12*k)+a*79;
    const g=ctx.createLinearGradient(x,y,x+92,y-42);g.addColorStop(0,'#ccdfff');g.addColorStop(1,'#7598ff00');
    ctx.fillStyle=g;ctx.globalAlpha=.7*sin(a/1.6*Math.PI);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+92,y-42);ctx.lineTo(x+1,y+1.5);ctx.fill();ctx.globalAlpha=1;
   }
  }
  ctx.globalCompositeOperation='source-over';
 }
 function drawBody(n,p,r,alpha){
  const star=!n.level,hot=hover===n;
  const {x,y}=p;
  ctx.save();ctx.translate(x,y);
  ctx.globalCompositeOperation='lighter';
  const pulse=star?1+.04*sin(2*time+n.index):1;
  halo(0,0,r*(star?8.5:5.8)*pulse,n.color,alpha*(hot?.94:.64));
  halo(0,0,r*3.25,n.color,alpha*.76);
  halo(0,0,r*1.85,'#ffffff',alpha*.66);
  if(star){
   for(let i=0;i<42;i++){
    const a=i*2.4+.018*time;
    ctx.rotate(a);ctx.fillStyle=n.color;ctx.globalAlpha=.04*alpha;ctx.fillRect(0,0,r*(1.6+.6*sin(i*8.76+time*.4)),1);ctx.rotate(-a);
   }
   ctx.fillStyle=n.color;ctx.globalAlpha=.27*alpha;ctx.fillRect(-r*3,0,r*6,1);
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=alpha;
  const surface=ctx.createRadialGradient(-r*.26,-r*.32,0,0,0,r);
  surface.addColorStop(0,'#ffffff');surface.addColorStop(star?.68:.38,'#fffefe');
  surface.addColorStop(.88,n.color);surface.addColorStop(1,'#ffffff');
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fillStyle=surface;ctx.fill();
  ctx.strokeStyle=n.color;ctx.lineWidth=1.2;ctx.stroke();
  if(hot||focus===n){
   ctx.beginPath();ctx.arc(0,0,r+7,0,tau);ctx.strokeStyle='#e2ecff';ctx.lineWidth=1;ctx.setLineDash([2,5]);ctx.stroke();
  }
  ctx.restore();
 }
 function label(n,p,r,occupied){
  const hot=hover===n,big=n.level===0||n===focus;
  const font=big?14:12;
  ctx.font=(big?'600 ':'500 ')+font+'px "Segoe UI",sans-serif';
  let text=n.name;
  if(n.level===2&&n.parent.children.length>4&&!hot)text='Review '+(n.parent.children.indexOf(n)+1);
  if(n.level===1&&!big&&!hot)text=n.code;
  if(n.empty&&hot)text=n.code+' · Coming soon';
  if(text.length>32)text=text.slice(0,30)+'…';
  const w=ctx.measureText(text).width+14,h=23;
  if(w>width)return;
  const x=clamp(p.x-w/2,3,width-w-3);
  for(const shift of [r+8,-r-h-8,r+34,-r-h-34]){
   const y=p.y+shift;
   if(y<1||y+h>height-1||occupied.some(b=>x<b.x+b.w+3&&x+w>b.x-3&&y<b.y+b.h+3&&y+h>b.y-3))continue;
   occupied.push({x,y,w,h});hits.push({n,x,y,w,h});
   ctx.fillStyle='rgba(4,8,20,.76)';ctx.beginPath();ctx.roundRect(x,y,w,h,5);ctx.fill();
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=hot?'white':big?'#f5f6ff':n.color;
   ctx.fillText(text,x+w/2,y+h/2);break;
  }
 }
 function scene(){
  sky();hits=[];
  if(mode==='subtle')return;
  ctx.save();ctx.translate(left,top);
  const draw=[],area=[];
  if(!focus){
   const links=systems.map(project);
   for(let i=0;i<3;i++){
    ctx.setLineDash([2,6]);
    stroke([links[i],links[(i+1)%3]],'#a0bbff',1,.33);
    ctx.setLineDash([]);
   }
  }
  for(const n of nodes){
   const p=project(n);
   const local=focus===n||focus===n.parent;
   if(n.level===2&&n.parent!==focus)continue;
   if(focus?.level===1&&!local&&camera.zoom>Math.min(width/150,height/120))continue;
   const alpha=(focus&&!local?.18:1)*(n.empty?.49:1);
   if(n.level)orbit(n,alpha);
   if(n.parent&&n===hover)stroke([project(n.parent),p],n.color,1,.6);
   if(n.level===0||n===focus&&n.level===1){
    const belt=n.level?13.9:n.index===2?107:143;
    ctx.fillStyle=n.color;
    for(const [a,b,c] of pebbles){
     const q=project(point(n,belt*(.95+b*.1),a+time*.011,.44+c*.08,-.32));
     if(q.f<0||q.f>5)continue;
     ctx.globalAlpha=alpha*(.15+b*.6);ctx.fillRect(q.x,q.y,1.23*q.f,1.23*q.f);
    }
    ctx.globalAlpha=1;
   }
   if(p.f<=0||p.f>5||p.x<-65||p.y<-65||p.x>width+65||p.y>height+65)continue;
   const r=(n.level===0?(n.index===2?12:20):n===focus?27:n.level===1?7.5:8.5)*clamp(p.f,.6,1.55)*clamp(Math.sqrt(scale),.75,1.43);
   draw.push({n,p,r,alpha});
  }
  draw.sort((a,b)=>a.p.depth-b.p.depth);
  for(const {n,p,r,alpha} of draw){
   drawBody(n,p,r,alpha);
   const d=Math.max(15,r+4);
   if(!focus||focus===n||focus===n.parent)hits.push({n,x:p.x-d,y:p.y-d,w:2*d,h:2*d});
   area.push({x:p.x-r,y:p.y-r,w:2*r,h:2*r});
  }
  if(mode==='map'){
   draw.sort((a,b)=>Number(b.n===hover)-Number(a.n===hover)||a.n.level-b.n.level);
   for(const {n,p,r} of draw)if(n===hover||n===focus||(!focus&&!n.level)||n.parent===focus)label(n,p,r,area);
   if(cursor){
    hover=at(...cursor);
    canvas.style.cursor=hover?'pointer':'grab';
   }
   if(hover){
    const title=hover.name+(hover.empty?' · Coming soon':'');
    ctx.font='600 13px "Segoe UI",sans-serif';
    const w=Math.min(ctx.measureText(title).width+28,width-12);
    ctx.fillStyle='#121f36f5';ctx.beginPath();ctx.roundRect((width-w)/2,3,w,31,8);ctx.fill();
    ctx.fillStyle=hover.color;ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(title,width/2,18,w-18);
   }
  }
  ctx.restore();
 }
 function step(stamp){
  const dt=Math.min(.06,(stamp-last)/1000||.016);
  if(dt<.014&&!dirty){frame=requestAnimationFrame(step);return}
  last=stamp;
  const motion=!paused&&!reduce.matches&&mode!=='subtle';
  const delta=motion&&!pointers.size?dt:0;
  const tracking=focus?.level===1&&Number.isFinite(focus.x)?{x:focus.x,y:focus.y,z:focus.z}:null;
  time+=delta;
  positions(delta);
  // Move with the selected planet so its motion doesn't push the moons off center.
  if(tracking)for(const axis of ['x','y','z'])camera[axis]+=focus[axis]-tracking[axis];
  const base=focus?.level===1?Math.min(width/33,height/28):focus?Math.min(width/428,height/370):narrow()?Math.min(width/425,height/735):Math.min(width/875,height/555);
  const target=focus||origin;
  const k=reduce.matches?1:1-Math.exp(-dt*6);
  let moving=false;
  for(const key of ['yaw','pitch','x','y','z','zoom']){
   const dest=key==='zoom'?base*goal.zoom:(goal[key]+(target[key]||0));
   const diff=dest-camera[key];
   if(Math.abs(diff)>.0002)moving=true;
   camera[key]+=diff*k;
  }
  scale=camera.zoom;
  if(dirty||moving||motion){scene();dirty=false}
  frame=0;
  if(visible&&mode!=='off'&&(motion||moving))frame=requestAnimationFrame(step);
 }
 function wake(){dirty=true;if(!frame&&visible&&mode!=='off'&&!signal.aborted)frame=requestAnimationFrame(step)}
 function at(x,y){return hits.slice().reverse().find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.n}
 function coords(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left-left,e.clientY-b.top-top]}
 function zoom(factor,x=width/2,y=height/2){
  goal.zoom=clamp(goal.zoom*factor,.5,4);
  if(goal.zoom<.67&&focus)fly(focus.parent);
  else if(goal.zoom>1.65&&focus?.level!==1){
   const nearest=hits.filter(b=>focus?b.n.parent===focus:!b.n.level)
    .sort((a,b)=>Math.hypot(a.x+a.w/2-x,a.y+a.h/2-y)-Math.hypot(b.x+b.w/2-x,b.y+b.h/2-y))[0];
   if(nearest&&!nearest.n.empty)fly(nearest.n);
  }
  wake();
 }
 listen(canvas,'wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*.002,-.5,.5)),...coords(e))},{passive:false});
 listen(canvas,'pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId);
  const pos=coords(e);pointers.set(e.pointerId,pos);
  gesture={start:pos,target:at(...pos),moved:pointers.size>1,pan:e.shiftKey||e.button===2};
 });
 const span=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
 listen(canvas,'pointermove',e=>{
  const [x,y]=coords(e),old=pointers.get(e.pointerId);
  if(!old){
   cursor=[x,y];hover=at(x,y);canvas.style.cursor=hover?'pointer':'grab';
  }else if(pointers.size===2){
   const before=span();pointers.set(e.pointerId,[x,y]);if(before>1)zoom(span()/before,x,y);
  }else{
   const dx=x-old[0],dy=y-old[1];
   if(Math.hypot(x-gesture.start[0],y-gesture.start[1])>5)gesture.moved=true;
   if(gesture.pan){goal.x-=dx/scale;goal.y-=dy/scale}
   else {goal.yaw-=dx*.006;goal.pitch=clamp(goal.pitch-dy*.006,-1.52,1.52)}
   pointers.set(e.pointerId,[x,y]);
  }
  wake();
 });
 listen(canvas,'pointerup',e=>{
  pointers.delete(e.pointerId);
  if(gesture&&!gesture.moved&&e.button===0&&!gesture.pan){
   if(gesture.target)onSelect(gesture.target);
   else if(focus?.level===0)onSelect(null);
  }
  if(!pointers.size)gesture=null;
  cursor=hover=null;wake();
 });
 listen(canvas,'pointercancel',()=>{pointers.clear();gesture=null;wake()});
 listen(canvas,'pointerleave',()=>{cursor=hover=null;wake()});
 listen(canvas,'contextmenu',e=>e.preventDefault());
 listen(canvas,'dblclick',e=>{if(!at(...coords(e)))fly(focus?.parent);wake()});
 listen(document,'visibilitychange',()=>{visible=!document.hidden;wake()});
 listen(reduce,'change',wake);
 signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(frame)},{once:true});
 wake();
 return {
  fly(n){fly(n);wake()},zoom,
  update(next,stop){mode=next;paused=stop;hover=null;resize();wake()},
  get current(){return focus}
 };
}

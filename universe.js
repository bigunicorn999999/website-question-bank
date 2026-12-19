// Bake spherical terrain once per body and palette. Lighting stays separate
// because the parent star moves relative to a planet on every frame.
// A custom pigment may be black. Keep its hue on the body and lift only
// the foreground ink until it clears the dark sky.
function colorLuma(color){
 if(typeof color!=='string'||color.length<7||color[0]!=='#')return .6;
 const channels=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 if(channels.some(Number.isNaN))return .6;
 return (.2126*channels[0]+.7152*channels[1]+.0722*channels[2])/255;
}
function orbitInk(color){
 const channels=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 const luma=.2126*channels[0]+.7152*channels[1]+.0722*channels[2];
 if(luma>=181)return color;
 const lift=(181-luma)/(255-luma);
 return '#'+channels.map(c=>Math.round(c+(255-c)*lift).toString(16).padStart(2,'0')).join('');
}
function orbitNoise(seed){
 const field=new Float32Array(128*128);
 for(let i=0;i<field.length;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  field[i]=seed/4294967296;
 }
 return function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
  const l=i&127,r=(i+1)&127,t=(j&127)*128,d=((j+1)&127)*128;
  return (field[t+l]*(1-u)+field[t+r]*u)*(1-v)+(field[d+l]*(1-u)+field[d+r]*u)*v;
 }
}
function orbitSurface(body,variant){
 const sun=body.level===0, gas=!sun&&variant%2===1;
 const size=sun?128:112;
 const tile=document.createElement?.('canvas');
 if(!tile)return null;
 tile.width=tile.height=size;
 const c=tile.getContext('2d'),img=c?.createImageData?.(size,size);
 if(!img)return null;
 // Store the color-independent albedo and clouds for fast live tint changes.
 const pigment=new Float32Array(size*size),light=new Uint8ClampedArray(size*size);
 const noise=orbitNoise(34812+variant*219);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(2*i+1)/size-1,y=(2*j+1)/size-1,z2=1-x*x-y*y;
  if(z2<0)continue;
  const z=Math.sqrt(z2),u=Math.atan2(x,z),v=Math.asin(y);
  const warp=noise(3*u,4*v);
  const s=u+warp*(sun?.31:.09),t=v+(sun?.21:.061)*noise(5*v,4*u);
  const fine=noise(s*44,t*44),grain=noise(s*13,t*14);
  const relief=.49*noise(s*4,t*4)+.29*grain+.16*fine+.06*noise(s*91,t*91);
  let value,cloud;
  if(sun){
   const plasma=relief*.53+grain*.18+fine*.29;
   value=.4+plasma*.96+.13*z;
   cloud=Math.max(0,(plasma-.31)*1.95)*(.48+.52*z);
  }else if(gas){
   const lat=v+warp*.065+.025*grain+.006*fine;
   const belt=noise(u*.74,lat*9),wisps=noise(u*3,lat*47);
   const storm=Math.hypot((u-.21)*4,(v-.24)*10);
   const band=.64*belt+.36*wisps+.17*Math.sin(14*storm)*Math.max(0,1.3-storm);
   value=.39+.81*band;
   cloud=.13*band+.24*wisps+.17*grain;
  }else{
   const ridge=1-Math.abs(relief-.54)*2;
   const land=relief>.49;
   value=land?.48+.45*ridge**4+.31*fine:.18+.45*grain;
   cloud=Math.min(.88,Math.max(0,noise(s*6,t*11)+grain*.44-.91)*1.6+Math.abs(y)**15);
  }
  const p=4*(j*size+i);
  pigment[p/4]=value*(1-cloud);light[p/4]=255*cloud;
  img.data[p+3]=Math.min(255,z2*size*100);
 }
 tile.tint=hex=>{
  const color=parseInt(hex.slice(1),16),red=color>>16,green=(color>>8)&255,blue=color&255;
  for(let i=0;i<pigment.length;i++){
   const p=i*4,v=pigment[i],w=light[i];
   img.data[p]=red*v+w;img.data[p+1]=green*v+w;img.data[p+2]=blue*v+w;
  }
  c.putImageData(img,0,0);
 };
 tile.tint(body.color);
 return tile;
}

// Perspective orrery. All three levels share a world coordinate system.
// The camera locks onto a moving parent during flight, including while zooming.
// Bake wispy plasma into a translucent annulus. Pair opposite pixels so the
// two independently rotating layers stay balanced, even on small stars.
function coronaDensity(size){
 const density=new Uint8ClampedArray(size*size);
 const noise=orbitNoise(2137);
 for(let i=0;i<density.length/2;i++){
  const x=(i%size+.5-size/2)/62,y=(Math.floor(i/size)+.5-size/2)/62;
  const r=Math.hypot(x,y);
  if(r<.94||r>1.75)continue;
  // Double the polar angle to remove seams where the two halves join.
  const a=Math.atan2(y,x)*2;
  const u=Math.cos(a),v=Math.sin(a),h=r-1;
  const twist=.32*noise(5*u,5*v)+h*.48;
  const s=Math.cos(a+twist),t=Math.sin(a+twist);
  const gas=.45*noise(6*s,6*t)+.3*noise(19*s+h*7,19*t-h*6)
   +.17*noise(37*s+h*16,37*t+h*21)+.08*noise(x*52,y*52);
  const falloff=Math.exp(-Math.max(h,0)/(.066+.27*gas*gas));
  const opacity=falloff*(.24+3.2*gas*gas)*Math.min(1,(1.75-r)*5);
  density[i]=density[density.length-1-i]=255*opacity;
 }
 return density;
}
function orbitCorona(){
 const size=224;
 const tile=document.createElement?.('canvas');
 if(!tile)return null;
 tile.width=tile.height=size;
 const ctx=tile.getContext('2d'),image=ctx?.createImageData?.(size,size);
 if(!image)return null;
 const density=orbitCorona.density??=coronaDensity(size);
 tile.tint=hex=>{
  const rgb=parseInt(hex.slice(1),16);
  for(let i=0;i<density.length;i++){
   const p=i*4,f=density[i]/255,w=86*f;
   image.data[p]=(rgb>>16)*.8+w;
   image.data[p+1]=((rgb>>8)&255)*.8+w;
   image.data[p+2]=(rgb&255)*.8+w;
   image.data[p+3]=density[i];
  }
  ctx.putImageData(image,0,0);
 };
 return tile;
}

function createUniverse(canvas, systems, onSelect, onLevel, signal, viewport) {
 const ctx=canvas.getContext('2d');
 const tau=Math.PI*2, cos=Math.cos, sin=Math.sin;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let seed=127;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const dust=Array.from({length:2100},()=>[rand(),rand(),rand(),rand()*tau]);
 const coreSparks=Array.from({length:16},()=>[rand()*tau,Math.sqrt(rand())*.74,.45+rand()*.75,rand()*tau,rand()]);
 const clouds=new WeakMap();
 const origin={x:0,y:0,z:0};
 const landmarks={
  week:{kind:'week',name:'This week',radius:118,z:-34},
  total:{kind:'total',name:'All time',radius:424,z:-70}
 };
 let paintHistory,counts,historyTarget=null,galaxyColors;
 let hidden=new Set(),mono=false;
 const home={x:0,y:0,z:0,span:1,rise:1};
 const systemsFrame={x:0,y:0,z:0,zoom:1};
 const rightFrame={x:0,y:0};
 let middleZoom=false,preMiddleZoom=1,panListener=null,trailBack=[],flightBlend=0,lastPlanet=null;
 // Frame the visible systems once per layout change. The outer gas and jets
 // may spill past the viewport, so their growth never pushes the camera back.
 function arrange(){
  const portrait=narrow(),mapped=!!counts;
  const roots=!mapped?(portrait?[[-10,-205,0],[14,19,-34],[-15,218,10]]:[[-190,-69,10],[190,-66,-32],[6,128,12]])
   :portrait?[[-67,-73,0],[62,140,-34],[-48,353,10]]:[[-53,-86,10],[320,-88,-32],[123,146,12]];
  systems.forEach((sys,i)=>{
   [sys.x,sys.y,sys.z]=roots[i];
   sys.hidden=hidden.has(sys.figure);
  });
  const {week,total}=landmarks;
  const totalGrowth=Math.min(1,(counts?orbitGrowth(counts.total):0)/.72);
  Object.assign(week,portrait?{x:144,y:-315,radius:94}:{x:558,y:107,radius:118});
  Object.assign(total,portrait
   ?{x:-103,y:-305-32*totalGrowth,radius:227}
   :{x:-286-310*totalGrowth,y:-8,radius:424});
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  function include(p,w,h){
   x0=Math.min(x0,p.x-w);x1=Math.max(x1,p.x+w);
   y0=Math.min(y0,p.y-h);y1=Math.max(y1,p.y+h);
  }
  let sx0=Infinity,sx1=-Infinity,sy0=Infinity,sy1=-Infinity;
  for(const sys of systems)if(!sys.hidden){
   const sw=sys.index===2?146:204,sh=137;
   include(sys,sw,sh);
   sx0=Math.min(sx0,sys.x-sw);sx1=Math.max(sx1,sys.x+sw);
   sy0=Math.min(sy0,sys.y-sh);sy1=Math.max(sy1,sys.y+sh);
  }
  let rx0=sx0,rx1=sx1,ry0=sy0,ry1=sy1;
  if(!hidden.has('week')){
   include(week,week.radius+48,week.radius+50);
   rx0=Math.min(rx0,week.x-(week.radius+48));rx1=Math.max(rx1,week.x+(week.radius+48));
   ry0=Math.min(ry0,week.y-(week.radius+50));ry1=Math.max(ry1,week.y+(week.radius+50));
  }
  if(!hidden.has('total')){
   const totalBoxW=portrait?170:Math.min(262,68+275*totalGrowth);
   include(total,totalBoxW,portrait?182:295);
  }
  if(x0===Infinity)include(origin,300,250);
  // Keep desktop overview centered on the three solar systems; keep portrait symmetric across columns.
  home.x=!portrait&&mapped&&sx0<Infinity?(sx0+sx1)/2:(x0+x1)/2;
  home.y=(y0+y1)/2;
  home.span=Math.max(portrait?490:1280,!portrait&&mapped?2*Math.max(home.x-x0,x1-home.x):x1-x0);
  if(portrait&&mapped)home.span+=52; // reserve space for the outer belt
  home.rise=Math.max(465,y1-y0);
  // Offset the shared camera target so drawing, hit tests and pan limits agree.
  if(!portrait&&mapped)home.x-=Math.min(64,home.span*.045);
  const hs=Math.min(width/home.span,height/home.rise);
  if(sx0<Infinity){
   systemsFrame.x=(sx0+sx1)/2;systemsFrame.y=(sy0+sy1)/2;
   const sysSpan=Math.max(portrait?422:620,sx1-sx0);
   const sysRise=Math.max(portrait?610:420,sy1-sy0);
   const sysScale=Math.min(width/sysSpan,height/sysRise);
   systemsFrame.zoom=hs>0?clamp(sysScale/hs,1,1.85):1.45;
  }else{
   systemsFrame.x=home.x;systemsFrame.y=home.y;systemsFrame.zoom=1;
  }
  if(rx0<Infinity){
   rightFrame.x=(rx0+rx1)/2;rightFrame.y=(ry0+ry1)/2;
  }else{
   rightFrame.x=home.x;rightFrame.y=home.y;
  }
 }

 const camera={...origin,yaw:0,pitch:0,zoom:1};
 const goal={...camera};
 let focus=null,width=1,height=1,scale=1,time=0,frame=0,last=0;
 let hits=[],hover=null,cursor=null,mode='map',paused=false,backdrop='plain-stars',dirty=true,visible=true;
 let skyWidth=1,skyHeight=1,left=0,top=0;
 const touch=matchMedia('(any-pointer: coarse)');
 let compact=false,skyMotion='',covered=false,scrolling=false,scrollTimer;
 let slowFrames=0,lightweight=false;
 function setLoadLimit(on){
  lightweight=on;slowFrames=0;
  canvas.parentElement?.classList?.toggle('limited-effects',on);
 }
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const pointers=new Map();
 let gesture=null;
 const listen=(target,event,fn,opts={})=>target.addEventListener(event,fn,{...opts,signal});
 // HUD edges animate independently. Choose the projection from the stable
 // sky and sidebar dimensions so that hiding controls never rearranges systems.
 const narrow=()=>counts&&viewport
  ?skyWidth-left<(skyHeight-top)*1.08
  :width<height*(counts?1.08:.92);
 function homeScale(){
  if(counts)return Math.min(width/home.span,height/home.rise);
  return narrow()?Math.min(width/422,height/690):Math.min(width/796,height/466);
 }
 function fitScale(){
  if(historyTarget){
   const weekly=historyTarget==='week';
   const radius=landmarks[historyTarget].radius;
   return Math.min(width/(weekly?2.75:2.12),height/(weekly?2.56:2.3))/radius;
  }
  if(focus?.level===1)return Math.min(width/33,height/28);
  if(focus)return Math.min(width/414,height/338);
  return homeScale();
 }
 function resize(){
  const previousLeft=left,previousScale=fitScale(),wasNarrow=narrow();
  skyWidth=canvas.clientWidth||1;skyHeight=canvas.clientHeight||1;
  width=viewport?.clientWidth||skyWidth;height=viewport?.clientHeight||skyHeight;
  left=viewport?.offsetLeft||0;top=viewport?.offsetTop||0;
  arrange();
  if(!last||wasNarrow!==narrow()){
   // A new projection has different world coordinates. Start in the new frame.
   const target=focus||landmarks[historyTarget]||(counts?home:origin);
   camera.zoom=fitScale()*goal.zoom;
   for(const key of ['x','y','z'])camera[key]=(target[key]||0)+goal[key];
   flightBlend=0;cursor=hover=null;
  }else if(previousLeft!==left){
   // Follow the animated sidebar directly, without a second easing delay.
   // Preserve the user's relative zoom and current focus.
   if(scale&&previousScale)camera.zoom*=fitScale()/previousScale;
   cursor=hover=null;
  }
  compact=touch.matches||skyWidth/skyHeight<=.62;
  if(!compact&&lightweight)setLoadLimit(false);
  // Bound raster memory in a high-DPI split pane. DOM text stays native.
  const dpr=compact?Math.min(devicePixelRatio||1,lightweight?1:1.35,Math.sqrt((lightweight?1200000:2100000)/(skyWidth*skyHeight))):Math.min(devicePixelRatio||1,1.35);
  // The sidebar animates the camera bounds, not the full sky buffer.
  const w=Math.round(skyWidth*dpr),h=Math.round(skyHeight*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.setTransform(dpr,0,0,dpr,0,0);wake();
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);if(viewport)observer.observe(viewport);resize();
 const nodes=[];
 systems.forEach((sys,i)=>{
  sys.level=0;sys.index=i;nodes.push(sys);
  const count=sys.children.length;
  const omega=1.95-i*.14;
  const cw=sys.children.filter((_,j)=>j%2===0);
  const ccw=sys.children.filter((_,j)=>j%2===1);
  sys.children.forEach((planet,j)=>{
   const isCCW=j%2===1;
   const group=isCCW?ccw:cw;
   const gIdx=group.indexOf(planet);
   const dir=isCCW?-1:1;
   // Pair opposite-side planets across each directional group and keep sin(tilt) positive
   // so CW vs CCW orbits stay balanced and visibly spin in opposite directions from the overview.
   const phase=count===2
    ?(isCCW?Math.PI:0)+i*.35
    :gIdx*tau/Math.max(group.length,1)+(isCCW?Math.PI/2:0)+i*.45;
   Object.assign(planet,{
    parent:sys,
    level:1,
    phase,
    orbit:i===2?78+j*30:72+25*j,
    tilt:.56+((j%3)-1)*.05,
    turn:(i-1)*.1+(j-(count-1)/2)*.05,
    speed:dir*omega,
    rate:1
   });
   nodes.push(planet);
   planet.children.forEach((moon,k)=>{
    Object.assign(moon,{
     parent:planet,
     level:2,
     phase:k*tau/planet.children.length+.23,
     orbit:7.6+(k%3)*2.25,
     turn:.12,
     tilt:.65+(k%3)*.14,
     speed:(k%2?-1:1)*.11,
     rate:22
    });
    nodes.push(moon);
   });
  });
 });
 function point(center,r,t,tilt,turn){
  const a=r*cos(t),b=r*sin(t);
  return {x:center.x+a*cos(turn)-b*sin(tilt)*sin(turn),y:center.y+a*sin(turn)+b*sin(tilt)*cos(turn),z:center.z+b*cos(tilt)};
 }
 function positions(dt){
  for(const n of nodes){
   if(!n.parent)continue;
   // Integrate phase to avoid jumping when the user enters or leaves a system.
   if(n.level===1){
    const selected=focus===n.parent||focus?.parent===n.parent;
    n.rate+=((selected ? .09 : 1)-n.rate)*(1-Math.exp(-dt*8));
   }else if(n.level===2){
    const targetRate=focus!==n.parent?(20+(n.parent.children.indexOf(n)%3)*3):1;
    n.rate+=(targetRate-(n.rate??1))*(1-Math.exp(-dt*8));
   }
   const orbitRadius=n.level===2
    ?n.orbit*(1+.98*(1-clamp((scale-1.2)/10,0,1)))
    :n.orbit;
   n.angle=((n.angle??n.phase)+n.speed*(n.rate??1)*dt)%tau;
   Object.assign(n,point(n.parent,orbitRadius,n.angle,n.tilt,n.turn));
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
 function panSpans(){
  if(focus||historyTarget){
   const s=195/Math.max(.75,goal.zoom);
   return [s,s];
  }
  const l=!hidden.has('total')&&counts&&!narrow()
   ?Math.max(360,home.x-landmarks.total.x)
   :Math.max(360,Math.abs(home.span)*.36);
  const r=!hidden.has('week')&&counts&&!narrow()
   ?Math.max(360,landmarks.week.x-home.x)
   :Math.max(360,Math.abs(home.span)*.36);
  return [l,r];
 }
 function panSpan(dir=0){
  const [l,r]=panSpans();
  return dir<0?l:dir>0?r:Math.max(l,r);
 }
 function getPan(){
  const [l,r]=panSpans();
  const span=goal.x<0?l:r;
  return span?clamp(goal.x/span,-1,1):0;
 }
 const sameLayer=(a,b)=>(a?.n||null)===(b?.n||null)&&(a?.view||null)===(b?.view||null);
 function notifyPan(){
  panListener?.(getPan());
 }
 function fly(n,reset=true,view=null,record=true){
  if(n?.hidden||n?.parent?.hidden)n=null;
  const nextView=landmarks[view]&&!hidden.has(view)?view:null;
  const nextFocus=n||null;
  const prev={n:focus,view:historyTarget};
  const next={n:nextFocus,view:nextView};
  if(nextFocus||nextView){
   if(record&&!sameLayer(prev,next)){
    let backIdx=-1;
    for(let i=trailBack.length-1;i>=0;i--)if(sameLayer(trailBack[i],next)){backIdx=i;break}
    if(backIdx>=0)trailBack.length=backIdx;
    else if(!(prev.n?.parent===nextFocus&&!prev.view&&!nextView))trailBack.push(prev);
   }
  }else trailBack.length=0;
  historyTarget=nextView;
  focus=nextFocus;
  if(focus?.level===1)lastPlanet=focus;
  if(reset){
   middleZoom=false;preMiddleZoom=1;goal.yaw=0;goal.pitch=0;goal.zoom=1;goal.x=goal.y=0;
   if(!sameLayer(prev,next))flightBlend=reduce.matches?0:1;
   notifyPan();
  }
  cursor=hover=null;dirty=true;onLevel(focus);
 }
 function back(){
  let entry=null;
  while(trailBack.length){
   const candidate=trailBack.pop();
   if(candidate.n&&(candidate.n.hidden||candidate.n.parent?.hidden))continue;
   if(candidate.view&&(!landmarks[candidate.view]||hidden.has(candidate.view)))continue;
   if(sameLayer(candidate,{n:focus,view:historyTarget}))continue;
   entry=candidate;break;
  }
  if(entry)fly(entry.n,true,entry.view,false);
  else if(focus||historyTarget)fly(null,true,null,false);
  wake();
 }
 function visit(view){
  if(!counts)return;
  fly(null,true,view);wake();
 }
 const haloSprites=new Map();
 function haloSprite(color){
  if(haloSprites.has(color))return haloSprites.get(color);
  const c=typeof document!=='undefined'?document.createElement?.('canvas'):null;
  const gCtx=c?.getContext?.('2d');
  if(!gCtx?.createRadialGradient){haloSprites.set(color,null);return null}
  c.width=c.height=96;
  const g=gCtx.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,color);g.addColorStop(.27,color+'66');g.addColorStop(1,color+'00');
  gCtx.fillStyle=g;gCtx.fillRect(0,0,96,96);
  if(haloSprites.size>=48)haloSprites.delete(haloSprites.keys().next().value);
  haloSprites.set(color,c);
  return c;
 }
 function halo(x,y,r,color,alpha=1){
  if(alpha<=0||r<=0)return;
  const sprite=haloSprite(color);
  if(sprite){ctx.globalAlpha=Math.min(1,alpha);ctx.drawImage(sprite,x-r,y-r,r*2,r*2);ctx.globalAlpha=1;return}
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
 const fadeStops=Array.from({length:27},(_,n)=>Array.from({length:n+1},(_,k)=>
  Math.round(255*(1-k/(n||1))**1.75).toString(16).padStart(2,'0')));
 function orbit(n,alpha){
  const path=[],sign=Math.sign(n.speed);
  for(let k=0;k<=72;k++)path.push(project(point(n.parent,n.orbit,n.angle-sign*tau*k/72,n.tilt,n.turn)));
  const moon=n.level===2;
  stroke(path,n.color,.85,alpha*(moon ? .12 : .055));
  const length=moon?11:Math.round(12+14*n.rate);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='butt';
  // Share a ramp across a short arc. Split at projected reversals so that
  // even an edge-on orbit fades in the direction the planet travelled.
  for(let k=0;k<length;){
   const a=path[k],v=path[k+1];
   if(a.f<=0||a.f>6||v.f<=0||v.f>6){k++;continue}
   let end=k+1;
   const limit=Math.min(length,k+5,k<6?6:length);
   while(end<limit){
    const b=path[end],c=path[end+1];
    if(c.f<=0||c.f>6||(c.x-b.x)*(v.x-a.x)+(c.y-b.y)*(v.y-a.y)<=0)break;
    end++;
   }
   const b=path[end];
   const ramp=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
   ramp.addColorStop(0,n.color+fadeStops[length][k]);
   ramp.addColorStop(1,n.color+fadeStops[length][end]);
   const strength=1-(k+end)*.5/length;
   ctx.beginPath();ctx.moveTo(a.x,a.y);
   for(let j=k+1;j<=end;j++)ctx.lineTo(path[j].x,path[j].y);
   ctx.strokeStyle=ramp;ctx.lineWidth=3+6*strength;ctx.globalAlpha=alpha*.14;ctx.stroke();
   ctx.lineWidth=.65+2*strength;ctx.globalAlpha=alpha*.88;ctx.stroke();
   if(k<6){
    const core=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
    core.addColorStop(0,'#ffffff'+fadeStops[6][k]);
    core.addColorStop(1,'#ffffff'+fadeStops[6][end]);
    ctx.strokeStyle=core;ctx.lineWidth=1;ctx.globalAlpha=alpha*.68;ctx.stroke();
   }
   k=end;
  }
  ctx.restore();
 }
 function bodyAlpha(n){
  if(n.level===1){
   const luma=colorLuma(n.color);
   if(focus===n)return luma<.15?.56:.66+.18*luma;
   return luma<.15?.34:.44+.38*luma;
  }
  if(n.level===2){
   const luma=colorLuma(n.color);
   return .54+.22*luma;
  }
  return 1;
 }
 function miniatureOrbit(n,p){
  const path=[];
  for(let k=0;k<=36;k++){
   path.push(project(point(n.parent,n.orbit,n.angle-Math.sign(n.speed)*tau*k/36,n.tilt,n.turn)));
  }
  const size=clamp(scale*6,1,4),orbAlpha=bodyAlpha(n);
  stroke(path,n.color,.7,.23);
  stroke(path.slice(0,5),n.color,1.1,.68);
  halo(p.x,p.y,size*2.6,n.color,.66*orbAlpha);
  ctx.save();ctx.globalAlpha=orbAlpha;
  ctx.fillStyle=orbitInk(n.color);ctx.beginPath();ctx.arc(p.x,p.y,size,0,tau);ctx.fill();
  ctx.restore();
 }
 // Stagger the arrivals and vary their radiant slightly. Each pass gets a
 // different track, with a safe launch point even in portrait orientation.
 function meteors(width,height,shower){
  const count=shower?Math.round(clamp(width*height/32000,19,42)):3;
  const cycle=shower?8:19;
  const span=Math.min(1.3,Math.min(width,height)/650);
  const fract=x=>x-Math.floor(x);
  for(let i=0;i<count;i++){
   const stamp=time/cycle+(i+.35*sin(i*37))/count;
   const id=i+Math.floor(stamp)*count;
   const bright=shower&&id%19===7;
   const depth=bright?1:fract(.31+id*.618034);
   const age=fract(stamp)*cycle/(1.52-.68*depth);
   if(age>=1)continue;
   const slope=.39+.18*fract(id*.4142);
   const travel=Math.min(width*.62,height*.69,span*(145+260*depth));
   const x=travel+(width-travel)*fract(.54+id*.754877)-travel*age;
   const y=(height-travel*slope)*fract(.13+id*.56984)+travel*age*slope;
   const length=travel*Math.min(bright?.78:.13+.18*depth,age);
   if(length<1)continue;
   const tail=ctx.createLinearGradient(x,y,x+length,y-length*slope);
   tail.addColorStop(0,'#fffef8');tail.addColorStop(.16,'#dce8f5aa');tail.addColorStop(1,'#cdd8ed00');
   const alpha=(.26+.63*depth)*sin(age*Math.PI);
   ctx.globalAlpha=alpha;ctx.fillStyle=tail;
   const r=bright?1.65:.23+.55*depth;
   ctx.beginPath();ctx.moveTo(x-r*slope,y-r);ctx.lineTo(x+length,y-length*slope);
   ctx.lineTo(x+r*slope,y+r);ctx.fill();
   halo(x,y,r*5.8,'#f0f6ff',alpha*.48);
   ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle='#fff';ctx.fill();
  }
  ctx.globalAlpha=1;
 }
 function sky(){
  const width=skyWidth,height=skyHeight;
  ctx.clearRect(0,0,width,height);
  ctx.globalCompositeOperation='lighter';
  const wrap=x=>x-Math.floor(x);
  const sparse=mode==='subtle';
  const plain=backdrop!=='nebula'&&backdrop!=='nebula-shower';
  const shower=backdrop==='meteor-shower'||backdrop==='nebula-shower';
  if(!plain&&canvas.parentElement?.style&&!reduce.matches){
   const dx=-.093*Math.tanh(camera.yaw*.68+camera.x*.00135);
   const dy=-.087*Math.tanh(camera.pitch*.9+camera.y*.0017);
   const zoom=1.22+.07*Math.tanh(Math.log(Math.max(.01,camera.zoom/homeScale())));
   const transform='translate3d('+(dx*width).toFixed(2)+'px,'+(dy*height).toFixed(2)+'px,0) scale('+zoom.toFixed(4)+')';
   if(transform!==skyMotion){
    skyMotion=transform;canvas.parentElement.style.setProperty('--sky-motion',transform);
   }
  }
  if(!plain&&!sparse){
   // Keep nebula dust dark enough that buttons, cards, and math stay crisp.
   for(let pass=0;pass<2;pass++){
    ctx.fillStyle=mono?'#676767':pass?'#4b6194':'#5a457c';
    for(let i=pass;i<(compact?Math.min(dust.length,Math.ceil(width*height/510)):dust.length);i+=2){
     const [u,v,z,phase]=dust[i];
     if(!mono&&(z>.48)!==Boolean(pass))continue;
     const a=u+.008*sin(time*.036+phase);
     const b=1-a+.12*sin(a*9+z)+.38*(v-.5);
     ctx.globalAlpha=.024+.082*z*z;
     const d=.46+z*.55;
     if(height>width)ctx.fillRect((1-b)*width,a*height,d,d);
     else ctx.fillRect(a*width,b*height,d,d);
    }
   }
  }
  const count=Math.min(dust.length,Math.ceil(width*height/(sparse?2200:shower?540:640)));
  let lastFill='';
  for(let i=0;i<count;i++){
   const [a,b,z,phase]=dust[i];
   const d=.3+z*z*1.7;
   const x=wrap(a-(camera.yaw*.09+camera.x*.00022-time*.0014)*d)*width;
   const y=wrap(b-(camera.pitch*.13+camera.y*.00026-time*.00048)*d)*height;
   const r=.45+1.0*z**3;
   const tone=mono?'#eeeeee':plain
    ?(i<count*.72?'#ffffff':i<count*.87?'#dbe2ee':'#fff8eb')
    :(i<count*.5?'#dce7f7':i<count*.78?'#89afe0':'#a28edb');
   if(tone!==lastFill){ctx.fillStyle=lastFill=tone}
   ctx.globalAlpha=(.13+.09*sin(time*(.4+z)+phase)+.42*z**3)*(sparse?.42:1);
   ctx.fillRect(x,y,r,r);
   if(i%71===0&&!sparse){
    const ray=1.3+3.6*z*z;
    ctx.fillRect(x-ray,y,2*ray,.5);ctx.fillRect(x,y-ray,.5,2*ray);
    halo(x,y,ray*1.9,mono?'#ffffff':plain?'#f7f9ff':'#8da7e6',.11+.15*z);
    lastFill='';
   }
  }
  ctx.globalAlpha=1;
  if(!sparse&&!reduce.matches)meteors(width,height,shower);
  ctx.globalCompositeOperation='source-over';
 }
 const textures=new WeakMap();
 function drawCorona(n,r,alpha){
  if(!clouds.has(n))clouds.set(n,{tile:orbitCorona()});
  const cloud=clouds.get(n);
  if(cloud.color!==n.color){
   cloud.color=n.color;cloud.ink=orbitInk(n.color);cloud.tile?.tint(cloud.ink);
  }
  if(cloud.tile){
   for(let layer=0;layer<2;layer++){
    const extent=r*(112/62)*(1+.027*sin(time*1.28+layer+n.index));
    ctx.save();ctx.rotate(n.index*1.9+time*(layer?-.097:.134)+layer);
    ctx.globalAlpha=alpha*(layer?.54:.86);
    ctx.drawImage(cloud.tile,-extent,-extent,extent*2,extent*2);
    ctx.restore();
   }
  }
  // A brief, soft eruption at a different longitude each cycle.
  const cycle=(time+3.7*n.index)/12,age=cycle-Math.floor(cycle);
  if(age<.8)return;
  const t=(age-.8)*5,burst=sin(t*Math.PI)**2;
  ctx.save();ctx.rotate(Math.floor(cycle)*2.4+n.index*1.71);
  for(let i=0;i<12;i++){
   const h=i/11;
   halo(r*(1+h*(.1+.59*burst)),r*(.13*sin(i*2.4+t*4)+.13*h),
    r*(.48-.22*h),cloud.ink,alpha*burst*(.38-.22*h));
  }
  ctx.restore();
 }
 // The miniature moons share one luminous sprite. Full-size moons still
 // use their own terrain, edge light and shadow.
 let miniSprite;
 function smallMoon(){
  const tile=document.createElement?.('canvas');
  if(!tile)return null;
  tile.width=tile.height=48;
  const g=tile.getContext('2d'),light=g.createRadialGradient(24,24,0,24,24,24);
  for(const [offset,color] of [[0,'#ffffff'],[.24,'#eef6ffed'],[.28,'#ffffff66'],[.52,'#ffffff20'],[1,'#ffffff00']])light.addColorStop(offset,color);
  g.fillStyle=light;g.fillRect(0,0,48,48);return tile;
 }
 function drawBody(n,p,r,alpha,miniMoon=false){
  if(miniMoon){
   if(compact&&(miniSprite??=smallMoon())){
    const size=r*3.8;
    ctx.globalAlpha=alpha;ctx.drawImage(miniSprite,p.x-size,p.y-size,2*size,2*size);ctx.globalAlpha=1;
    return;
   }
   ctx.save();ctx.translate(p.x,p.y);
   ctx.globalCompositeOperation='lighter';
   halo(0,0,r*3.8,'#ffffff',alpha*.46);
   halo(0,0,r*1.95,'#ffffff',alpha*.72);
   ctx.globalCompositeOperation='source-over';
   ctx.globalAlpha=alpha*.54;
   const w=ctx.createRadialGradient(-r*.2,-r*.2,0,0,0,r);
   w.addColorStop(0,'#ffffff');w.addColorStop(.55,'#eef6ff');w.addColorStop(1,'#dbeafe');
   ctx.fillStyle=w;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
   ctx.restore();
   return;
  }
  const star=n.level===0,planet=n.level===1,moon=n.level===2,clickedPlanet=planet&&focus===n,hot=hover===n&&!clickedPlanet;
  const variant=star?n.index:n.parent.children.indexOf(n)+(n.parent.index||0);
  const surfaceAlpha=alpha*bodyAlpha(n);
  ctx.save();ctx.translate(p.x,p.y);
  ctx.globalCompositeOperation='lighter';
  const pulse=1+.034*sin(2.1*time+variant);
  halo(0,0,r*(star?6.7:planet?(clickedPlanet?7.4:6.1):5.1)*pulse,n.color,alpha*(hot?.86:star?.55:planet?(clickedPlanet?.82:.46):.74));
  halo(0,0,r*(star?2.5:planet?(clickedPlanet?3.05:2.4):2.65),n.color,alpha*(star?.84:planet?(clickedPlanet?1:.68):.94));
  if(moon)halo(0,0,r*1.7,orbitInk(n.color),alpha*.54);
  if(star)drawCorona(n,r,alpha);
  if(planet)halo(0,0,r*(clickedPlanet?1.95:1.45),orbitInk(n.color),clickedPlanet?alpha*.72:surfaceAlpha*.32);
  if(hot&&!star){
   // Illuminate the atmosphere outside the globe while keeping planets mostly solid.
   const ink=orbitInk(n.color);
   halo(0,0,r*4.9,ink,.72);
   halo(0,0,r*2.15,'#ffffff',.82);
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=surfaceAlpha;
  // Preserve the silhouette where the planet passes over its star.
  if(planet){
   const sun=project(n.parent);
   const near=clamp((72-Math.hypot(p.x-sun.x,p.y-sun.y))/38,0,1);
   if(near>0){
    ctx.fillStyle='rgba(4,10,22,'+(.78*near)+')';
    ctx.beginPath();ctx.arc(0,0,r+1.65,0,tau);ctx.fill();
   }
  }
  ctx.save();
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.clip();
  if(star){
   if(!textures.has(n))textures.set(n,{color:n.color,tile:orbitSurface(n,variant)});
   const cached=textures.get(n),tile=cached.tile;
   if(cached.color!==n.color){tile?.tint(n.color);cached.color=n.color}
   if(tile){
    ctx.save();ctx.rotate(time*.053+variant);
    ctx.drawImage(tile,-r,-r,2*r,2*r);ctx.restore();
   }else{ctx.fillStyle=n.color;ctx.fill()}
  }else if(planet){
   const orb=ctx.createRadialGradient(-r*.22,-r*.22,0,0,0,r*1.08);
   orb.addColorStop(0,'#fffdf9');
   orb.addColorStop(.16,orbitInk(n.color));
   orb.addColorStop(.62,n.color);
   orb.addColorStop(1,n.color);
   ctx.fillStyle=orb;ctx.fill();
  }else{
   const gem=ctx.createRadialGradient(-r*.26,-r*.26,0,0,0,r*1.05);
   gem.addColorStop(0,'#ffffff');gem.addColorStop(.28,orbitInk(n.color));gem.addColorStop(.68,n.color);gem.addColorStop(1,n.color);
   ctx.fillStyle=gem;ctx.fill();
  }
  if(star){
   ctx.globalCompositeOperation='lighter';
   halo(-r*.18,-r*.12,r*1.24,'#fff7eb',alpha*.46);
   for(const [a,d,s,phase] of coreSparks){
    const angle=a+time*.075;
    halo(cos(angle)*d*r,sin(angle)*d*r,r*.15*s,'#fffdf3',alpha*(.47+.4*sin(time*1.7+phase)));
   }
  }
  ctx.restore();
  ctx.globalCompositeOperation='lighter';
  if(clickedPlanet)halo(0,0,r*1.18,orbitInk(n.color),alpha*.28);
  ctx.globalAlpha=clickedPlanet?Math.max(surfaceAlpha*.92,.84):surfaceAlpha*(star?.78:moon?.88:.74);
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.strokeStyle=planet||moon?orbitInk(n.color):n.color;
  ctx.lineWidth=star?1.45:clickedPlanet?1.85:planet?1.35:1.2;
  if((planet||moon)&&(!compact||r>=10||hot)){ctx.shadowColor=n.color;ctx.shadowBlur=moon?13:clickedPlanet?19:10}
  ctx.stroke();
  if(hot&&!star){
   ctx.strokeStyle='#fff';ctx.globalAlpha=.9;ctx.lineWidth=1.3;
   ctx.shadowColor=orbitInk(n.color);ctx.shadowBlur=8;ctx.stroke();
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
  const centered=clamp(p.x-w/2,3,width-w-3);
  const extent=n.children?.at(-1)?.orbit||0;
  const compact=counts&&narrow()&&!focus;
  const clearance=Math.max(r+12,Math.min(height*.195,extent*scale*(compact?.46:.6)+(compact?6:12)));
  // In the vertical arrangement keep the first label above its star,
  // even when there isn't room for a full orbit's worth of clearance.
  const above=!focus&&narrow()?Math.max(r+6,Math.min(clearance,p.y-h-5)):clearance;
  const choices=n.level?[[centered,r+8],[centered,-r-h-8],[centered,r+34],[centered,-r-h-34]]
    :[[centered,-above-h],[centered,clearance]];
  // At conjunction, the star and its label can block both vertical slots.
  if(n.level===1||hot){
   for(const dy of [-h/2,r+5,-r-h-5])choices.push([p.x+r+8,dy],[p.x-r-w-8,dy]);
  }
  for(const [x,dy] of choices){
   const y=p.y+dy;
   if(x<1||x+w>width-1||y<1||y+h>height-1)continue;
   if(n.level&&occupied.some(b=>x<b.x+b.w+3&&x+w>b.x-3&&y<b.y+b.h+3&&y+h>b.y-3))continue;
   occupied.push({x,y,w,h});hits.push({n,x,y,w,h});
   ctx.save();
   const ink=orbitInk(n.color),cx=x+w/2,cy=y+h/2;
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='rgba(1,3,8,.8)';
   ctx.shadowColor='#010208';ctx.shadowBlur=5;
   ctx.strokeText(text,cx,cy);
   ctx.globalAlpha=1;
   ctx.fillStyle=n.level===2&&!hot?ink:'#ffffff';
   if(hot){
    ctx.shadowColor=ink;ctx.shadowBlur=10;ctx.fillText(text,cx,cy);ctx.shadowBlur=4;
   }
   ctx.fillText(text,cx,cy);
   ctx.restore();break;
  }
 }
 // Three families of particles share an inclined orbital plane. Precompute
 // local positions so only the three basis vectors rotate each frame.
 const belts=new WeakMap();
 function makeBelt(n){
  const radius=n.level?13.3:n.index===2?101:146;
  const baseCount=n.level?1300:n.index===2?1200:1650;
  const count=n.level?baseCount:n.index===2?3900:5400;
  const bands=[
   {radius:.83,width:.034,rate:.043},
   {radius:1,width:.095,rate:.032},
   {radius:1.13,width:.029,rate:.026}
  ];
  const lights=[.24,.42,.60,.80];
  const rocks=Array.from({length:count},(_,i)=>{
   const dense=!n.level&&i>=baseCount;
   const lane=i%7===0?0:i%5===0?2:1;
   const band=bands[lane],angle=rand()*tau;
   const r=radius*(band.radius+band.width*(dense?.85:1)*(rand()+rand()-1));
   const grit=rand();
   const lum=dense?.16+rand()*.62:.18+rand()*.56;
   const alphaIdx=Math.min(3,(lum*4)|0);
   return {lane,u:r*cos(angle),v:r*sin(angle),w:(rand()-.5)*radius*(dense?.034:.043),
    size:dense?.4+grit**3*.92:.46+grit**3*1.02,light:lights[alphaIdx],alphaIdx,
    spin:3.4+rand()*2.5,vel:0,ring:.11+rand()*.16,dx:0,dy:0,phase:0,caught:false};
  });
  return {rocks,bands,baseCount};
 }
 function drawBelt(n,alpha,dt){
  if(!belts.has(n))belts.set(n,makeBelt(n));
  const belt=belts.get(n),turn=-.32,tilt=.44;
  const ct=cos(turn),st=sin(turn),si=sin(tilt),ci=cos(tilt);
  const yaw=cos(camera.yaw),sy=sin(camera.yaw),pitch=cos(camera.pitch),sp=sin(camera.pitch);
  const lens=Math.max(width,height)*1.22;
  // Projection is linear until perspective division. Transform the axes,
  // then project the whole belt without allocating a point per asteroid.
  function axis(x,y,z){
   const depth=x*sy+z*yaw;
   return [(x*yaw-z*sy)*scale,(y*pitch-depth*sp)*scale,(y*sp+depth*pitch)*scale];
  }
  const center=axis(n.x-camera.x,n.y-camera.y,n.z-camera.z);
  const normal=axis(st*ci,-ct*ci,si);
  for(const lane of belt.bands){
   const a=time*lane.rate,c=cos(a),s=sin(a);
   lane.x=axis(c*ct-s*si*st,c*st+s*si*ct,s*ci);
   lane.y=axis(-s*ct-c*si*st,-s*st+c*si*ct,c*ci);
  }
  const interaction=mode==='map'&&!paused&&!reduce.matches;
  const pointer=interaction&&!pointers.size&&alpha===1?cursor:null;
  // Scoop nearby belt grains: smaller radius when zoomed out, full vortex radius when zoomed into a star.
  const reach=focus
   ?clamp(Math.min(width,height)*.126,54,88)
   :clamp(Math.min(width,height)*.058,28,44);
  const grab=1-Math.exp(-dt*24),release=Math.exp(-dt*6);
  const zoomBelt=!n.level&&alpha>.25
   ?(focus===n?1:clamp((scale-homeScale()*1.18)/(homeScale()*.85),0,1))
   :0;
  const pool=n.level?belt.rocks.length:Math.round(belt.baseCount+(belt.rocks.length-belt.baseCount)*zoomBelt);
  const count=Math.min(belt.rocks.length,Math.round(pool*clamp(width*height/340000,.68,1)));
  const ink=orbitInk(n.color);
  ctx.fillStyle=ink;
  let lastRockAlpha=-1;
  for(let i=0;i<count;i++){
   const p=belt.rocks[i],lane=belt.bands[p.lane],a=lane.x,b=lane.y;
   const f=lens/(lens-center[2]-p.u*a[2]-p.v*b[2]-p.w*normal[2]);
   if(f<=0||f>5)continue;
   const x=width*.5+(center[0]+p.u*a[0]+p.v*b[0]+p.w*normal[0])*f;
   const y=height*.5+(center[1]+p.u*a[1]+p.v*b[1]+p.w*normal[1])*f;
   const ox=pointer?x-pointer[0]:0,oy=pointer?y-pointer[1]:0;
   const distance2=ox*ox+oy*oy;
   // The moving orbital anchor controls capture. Released grains ease back
   // to their original trajectories even if the camera or cursor moves.
   if(pointer&&distance2<reach*reach){
    if(!p.caught)p.phase=Math.atan2(oy,ox);
    p.caught=true;
    const weight=Math.min(1,5.5*(1-distance2/(reach*reach)));
    // Microsoft-loader style asymmetric oscillation: rapid pulsing cycle with fast accelerating whip.
    const osc=Math.pow(.5+.5*sin(time*7.2+p.ring*1.4),2.0);
    const targetSpin=p.spin*(2.8+13.2*osc);
    p.vel=(p.vel||p.spin*2.8)+(targetSpin-(p.vel||p.spin*2.8))*Math.min(1,(10+30*osc)*dt);
    p.phase+=dt*p.vel;
    const r=(focus?clamp(reach*(.2+p.ring*.88),12,35):clamp(reach*(.12+p.ring*.58),5.5,16))*(.9+.18*osc);
    p.dx+=(weight*(r*cos(p.phase)-ox)-p.dx)*grab;
    p.dy+=(weight*(r*sin(p.phase)-oy)-p.dy)*grab;
   }else{
    p.caught=false;
    p.vel=0;
    p.dx=interaction&&Math.abs(p.dx)>.05?p.dx*release:0;
    p.dy=interaction&&Math.abs(p.dy)>.05?p.dy*release:0;
   }
   const px=x+p.dx,py=y+p.dy;
   if(px< -left||px>skyWidth-left||py< -top||py>skyHeight-top)continue;
   const size=p.size*clamp(f,.68,1.53)*(p.caught?1.24:1);
   const rockAlpha=alpha*Math.min(1,p.light+(p.caught?.4:0));
   if(Math.abs(rockAlpha-lastRockAlpha)>.015){ctx.globalAlpha=lastRockAlpha=rockAlpha}
   ctx.fillRect(px-size*.5,py-size*.5,size,size);
  }
  ctx.globalAlpha=1;
 }
 function renderHistory(){
  if(!counts||mode!=='map'||focus)return;
  for(const point of Object.values(landmarks)){
   const {kind,name}=point,selected=historyTarget===kind;
   if(hidden.has(kind)||historyTarget&&!selected)continue;
   const p=project(point),r=point.radius*scale*p.f;
   const reach=kind==='total'?r*2.8:r*1.2;
   if(p.f<=0||p.f>4||p.x+reach< -left||p.x-reach>skyWidth-left||p.y+reach< -top||p.y-reach>skyHeight-top)continue;
   const count=counts[kind],hot=point===hover;
   paintHistory(kind,p.x,p.y,r,time,count,camera.pitch,paused||reduce.matches?null:cursor,hot,galaxyColors);
   const growth=orbitGrowth(count);
   const hit=Math.max(24,r*(kind==='week'?1.08:.18+.99*growth));
   const halfHeight=kind==='week'?hit:Math.max(20,hit*.54);
   hits.push({n:point,x:p.x-hit,y:p.y-halfHeight,w:hit*2,h:halfHeight*2});
   if(p.x<0||p.x>width||p.y<0||p.y>height)continue;
   // In portrait, keep the two counts above the history row. Semester
   // titles use the space below it, even when the cloud is at full size.
   const above=narrow()&&!selected;
   const gap=r*(kind==='week'?1.06:.16+.55*growth)+15;
   const y=clamp(p.y+(above?-gap:gap),14,height-16);
   const text=name+'  ·  '+count.toLocaleString();
   ctx.save();ctx.font='600 13px "Segoe UI",sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
   const w=ctx.measureText(text).width+14,x=clamp(p.x,w/2,width-w/2);
   ctx.shadowColor='#010208';ctx.shadowBlur=5;ctx.lineWidth=3;ctx.strokeStyle='#010208c9';
   ctx.strokeText(text,x,y);ctx.fillStyle='#fff';
   if(hot){ctx.shadowColor='#def2ff';ctx.shadowBlur=10}
   ctx.fillText(text,x,y);ctx.restore();hits.push({n:point,x:x-w/2,y:y-12,w,h:24});
  }
 }
 function scene(dt){
  sky();hits=[];
  if(mode==='subtle')return;
  ctx.save();ctx.translate(left,top);
  renderHistory();
  const closeUp=historyTarget&&mode==='map';
  const homeFit=Math.max(1e-3,homeScale());
  const starFit=Math.max(homeFit*1.08,Math.min(width/414,height/338));
  const planetFit=Math.max(starFit*1.2,Math.min(width/33,height/28));
  const starT=clamp(Math.log(Math.max(1e-3,scale/homeFit))/Math.log(starFit/homeFit),0,1);
  const zoomT=clamp(Math.log(Math.max(1e-3,scale/(starFit*1.08)))/Math.log((planetFit*.72)/(starFit*1.08)),0,1);
  if(zoomT<=.02&&focus?.level!==1)lastPlanet=null;
  const distant=counts&&!focus&&mode==='map'&&scale<homeScale()*.56;
  const draw=[],area=[];
  for(const n of nodes){
   if(closeUp||n.hidden||n.parent?.hidden||n.parent?.parent?.hidden)continue;
   const p=project(n);
   if(distant&&n.level){
    if(n.level===1&&scale>.17&&p.f>0&&p.f<3)miniatureOrbit(n,p);
    continue;
   }
   const local=focus===n||focus===n.parent;
   const zoomedMoon=n.level===2&&(n.parent===focus||(zoomT>.08&&n.parent===lastPlanet));
   const miniMoon=n.level===2&&(!zoomedMoon||zoomT<=.08);
   if(miniMoon&&(distant||n.parent.empty||n.parent.hidden||n.parent.parent?.hidden))continue;
   if(focus?.level===1&&!local&&camera.zoom>Math.min(width/150,height/120))continue;
   const alpha=(focus&&!local?.18:1)*(n.empty&&hover!==n?.49:1);
   if(n.level&&!miniMoon)orbit(n,n.level===2?alpha*zoomT:alpha);
   if(!distant&&(!n.level||n===focus&&n.level===1))drawBelt(n,alpha,dt);
   if(p.f<=0||p.f>5||p.x<-65||p.y<-65||p.x>width+65||p.y>height+65)continue;
   const depthFactor=n.level?1+(clamp(p.f,.6,1.55)-1)*.18:clamp(p.f,.6,1.55);
   const sizeZoom=depthFactor*clamp(Math.sqrt(scale),.75,1.43);
   let r;
   if(miniMoon){
    r=clamp((focus?2.35:1.65)*depthFactor,1.25,2.7);
   }else if(n.level===0){
    r=(n.index===2?17:25)*sizeZoom;
   }else if(n.level===1){
    const centeredPlanet=n===focus||(zoomT>.05&&n===lastPlanet);
    r=(9+3*starT+(centeredPlanet?19*zoomT:0))*sizeZoom;
   }else{
    const miniR=clamp((focus?2.35:1.65)*depthFactor,1.25,2.7);
    r=miniR+(8.5*sizeZoom-miniR)*zoomT;
   }
   draw.push({n,p,r:distant?Math.max(2,scale*(n.index===2?18:24)):r,alpha,miniMoon});
  }
  draw.sort((a,b)=>a.p.depth-b.p.depth);
  for(const {n,p,r,alpha,miniMoon} of draw){
   drawBody(n,p,r,alpha,miniMoon);
   if(miniMoon)continue;
   const d=Math.max(compact?21:15,r+4);
   if(!focus||focus===n||focus===n.parent)hits.push({n,x:p.x-d,y:p.y-d,w:2*d,h:2*d});
   area.push({x:p.x-r,y:p.y-r,w:2*r,h:2*r});
  }
  if(mode==='map'){
   draw.sort((a,b)=>a.n.level-b.n.level||Number(b.n===hover)-Number(a.n===hover));
   for(const {n,p,r,miniMoon} of draw)if(!miniMoon&&(n.level!==2||zoomT>.18)&&(n===hover||n===focus||(!focus&&!n.level&&(!distant||scale>.42))||n.parent===focus))label(n,p,r,area);
   if(cursor){
    const raw=at(...cursor);
    hover=raw;
    canvas.style.cursor=raw?'pointer':'grab';
   }
   if(hover&&hover.name.length>32){
    ctx.save();ctx.font='600 13px "Segoe UI",sans-serif';
    ctx.shadowColor=orbitInk(hover.color);ctx.shadowBlur=8;
    ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(hover.name,width/2,18,width-18);
    ctx.restore();
   }
  }
  ctx.restore();
 }
 function step(stamp){
  if(!visible||covered||scrolling||mode==='off'||signal.aborted){frame=0;return}
  const dt=Math.min(.06,(stamp-last)/1000||.016);
  // 12.5ms admits every other refresh on 144Hz; 14ms dropped to 48fps.
  const interval=compact&&mode==='full' ? .026 : .0125;
  if(dt<interval&&!dirty){frame=requestAnimationFrame(step);return}
  // Sustained missed frames: shed live blur and extra device pixels before
  // removing any interactive objects. Ignore cold start and single long tasks.
  if(compact&&!lightweight&&mode==='map'&&!paused&&!reduce.matches&&last){
   slowFrames=dt>.027?slowFrames+1:Math.max(0,slowFrames-2);
   if(slowFrames>=18){setLoadLimit(true);resize()}
  }
  last=stamp;
  const motion=!paused&&!reduce.matches&&mode!=='subtle';
  const delta=motion?dt:0;
  const tracking=focus?.level===1&&Number.isFinite(focus.x)?{x:focus.x,y:focus.y,z:focus.z}:null;
  time+=delta;
  positions(delta);
  // Move with the selected planet so its motion doesn't push the moons off center.
  if(tracking)for(const axis of ['x','y','z'])camera[axis]+=focus[axis]-tracking[axis];
  const base=fitScale();
  const target=focus||landmarks[historyTarget]||(counts?home:origin);
  if(flightBlend>0)flightBlend=reduce.matches?0:Math.max(0,flightBlend*Math.exp(-dt*4.5));
  const kRot=reduce.matches?1:1-Math.exp(-dt*6);
  const kPos=reduce.matches?1:1-Math.exp(-dt*(flightBlend>0?5.4-2.0*flightBlend:7.5));
  const kZoom=reduce.matches?1:1-Math.exp(-dt*(flightBlend>0?4.6-2.4*flightBlend:8.5));
  let moving=false;
  for(const key of ['yaw','pitch']){
   const diff=goal[key]-camera[key];
   if(Math.abs(diff)>.0002)moving=true;
   camera[key]+=diff*kRot;
  }
  for(const key of ['x','y','z']){
   const dest=goal[key]+(target[key]||0);
   const diff=dest-camera[key];
   if(Math.abs(diff)>.0002)moving=true;
   camera[key]+=diff*kPos;
  }
  const zDest=base*goal.zoom;
  const logCur=Math.log(Math.max(1e-4,camera.zoom));
  const logDest=Math.log(Math.max(1e-4,zDest));
  const logDiff=logDest-logCur;
  if(Math.abs(zDest-camera.zoom)>.0002||Math.abs(logDiff)>.0003)moving=true;
  camera.zoom=reduce.matches||Math.abs(logDiff)<.0001?zDest:Math.exp(logCur+logDiff*kZoom);
  if(!moving)flightBlend=0;
  scale=camera.zoom;
  if(dirty||moving||motion){scene(delta);dirty=false}
  frame=0;
  if(visible&&mode!=='off'&&(motion||moving))frame=requestAnimationFrame(step);
 }
 function wake(){dirty=true;if(!frame&&!covered&&!scrolling&&visible&&mode!=='off'&&!signal.aborted)frame=requestAnimationFrame(step)}
 function at(x,y){return hits.slice().reverse().find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.n}
 function coords(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left-left,e.clientY-b.top-top]}
 function zoom(factor,x=width/2,y=height/2){
  const maxZoom=focus?.level===1||historyTarget?1.55:1.85;
  const minZoom=(focus||historyTarget)?0.58:0.65;
  goal.zoom=clamp(goal.zoom*factor,minZoom,maxZoom);
  if(historyTarget){
   if(goal.zoom<.62)fly(null);
   wake();return;
  }
  if(goal.zoom<.67&&focus)fly(focus.parent);
  else if(factor>1&&!focus){
   const pointed=at(x,y);
   if(pointed?.kind&&goal.zoom>1.22){visit(pointed.kind);wake();return}
   if(goal.zoom>1.65){
    const nearest=hits.filter(b=>b.n.level===0||b.n.kind)
     .sort((a,b)=>Math.hypot(a.x+a.w/2-x,a.y+a.h/2-y)-Math.hypot(b.x+b.w/2-x,b.y+b.h/2-y))[0];
    if(nearest?.n?.kind)visit(nearest.n.kind);
    else if(nearest&&!nearest.n.empty)fly(nearest.n);
   }
  }else if(goal.zoom>1.65&&focus?.level===0){
   const nearest=hits.filter(b=>b.n.parent===focus)
    .sort((a,b)=>Math.hypot(a.x+a.w/2-x,a.y+a.h/2-y)-Math.hypot(b.x+b.w/2-x,b.y+b.h/2-y))[0];
   if(nearest&&!nearest.n.empty)fly(nearest.n);
  }
  wake();
 }
 const googleWrap=()=>document.querySelector?.('.header-google-wrap');
 const googleMenuActive=()=>{
  const wrap=googleWrap();
  if(!wrap)return false;
  if(wrap.classList?.contains?.('dropdown-open')||wrap.classList?.contains?.('hover-open'))return true;
  const closedAt=Number(wrap.dataset?.justClosed||0);
  return closedAt>0&&(Date.now()-closedAt)<600;
 };
 listen(canvas,'wheel',e=>{
  if(googleWrap()?.classList?.contains?.('dropdown-open'))return;
  e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*.002,-.5,.5)),...coords(e));
 },{passive:false});
 listen(canvas,'pointerdown',e=>{
  if(googleMenuActive()){
   gesture={blocked:true};
   cursor=hover=null;
   return;
  }
  if(e.button===0){
   try{typeof getSelection==='function'&&getSelection()?.removeAllRanges?.()}catch{}
   e.preventDefault?.();
  }
  cursor=hover=null;
  canvas.setPointerCapture(e.pointerId);
  const pos=coords(e);pointers.set(e.pointerId,pos);
  const target=at(...pos),pan=e.shiftKey||e.button===2;
  // A drag starting in the cloud stirs it. Empty space still turns the map,
  // and a tap on the galaxy still toggles its close-up.
  const stir=!pan&&pointers.size===1&&target?.kind==='total'&&counts.total>0&&!paused&&!reduce.matches;
  gesture={start:pos,target,moved:pointers.size>1,pan,stir};
  if(stir){cursor=pos;wake()}
 });
 const span=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
 listen(canvas,'pointermove',e=>{
  if(gesture?.blocked)return;
  const [x,y]=coords(e),old=pointers.get(e.pointerId);
  if(!old){
   cursor=[x,y];
   const raw=at(x,y);
   hover=raw;
   canvas.style.cursor=raw?'pointer':'grab';
  }else if(pointers.size===2){
   const before=span();pointers.set(e.pointerId,[x,y]);if(before>1)zoom(span()/before,x,y);
  }else{
   const dx=x-old[0],dy=y-old[1];
   if(Math.hypot(x-gesture.start[0],y-gesture.start[1])>5)gesture.moved=true;
   if(gesture.stir)cursor=[x,y];
   else if(gesture.pan){goal.x-=dx/scale;goal.y-=dy/scale;notifyPan()}
   else {goal.yaw-=dx*.006;goal.pitch=clamp(goal.pitch-dy*.006,-1.52,1.52)}
   pointers.set(e.pointerId,[x,y]);
  }
  wake();
 });
 listen(canvas,'pointerup',e=>{
  pointers.delete(e.pointerId);
  if(gesture?.blocked||googleMenuActive()){
   const wrap=googleWrap();
   if(wrap?.dataset)delete wrap.dataset.justClosed;
   if(!pointers.size)gesture=null;
   cursor=hover=null;wake();
   return;
  }
  if(gesture&&!gesture.moved&&e.button===0&&!gesture.pan){
   if(gesture.target){
    if(gesture.target.kind)visit(historyTarget===gesture.target.kind?null:gesture.target.kind);
    else if(!focus&&gesture.target.level>0&&gesture.target.parent)onSelect(gesture.target.parent);
    else if(focus&&gesture.target===focus&&focus.level===1)onSelect(focus.parent||null);
    else onSelect(gesture.target);
   }
   else if(historyTarget)visit(null);
   else if(focus?.level===0)onSelect(null);
   else if(!focus&&counts&&mode==='map'){
    const u=coords(e)[0]/Math.max(1,width);
    if(u<.29){
     if(middleZoom){goal.zoom=preMiddleZoom;middleZoom=false}
     goal.x=!hidden.has('total')?landmarks.total.x-home.x:-panSpan(-1);
     goal.y=!hidden.has('total')?(landmarks.total.y-home.y)*.45:0;
    }else if(u>=.82){
     if(middleZoom){goal.zoom=preMiddleZoom;middleZoom=false}
     goal.x=!hidden.has('week')?landmarks.week.x-home.x:rightFrame.x-home.x;
     goal.y=!hidden.has('week')?(landmarks.week.y-home.y)*.45:(rightFrame.y-home.y)*.35;
    }else if(u>=.64){
     if(middleZoom){goal.zoom=preMiddleZoom;middleZoom=false}
     goal.x=rightFrame.x-home.x;
     goal.y=(rightFrame.y-home.y)*.35;
    }else{
     if(!middleZoom)preMiddleZoom=goal.zoom;
     middleZoom=true;
     goal.x=systemsFrame.x-home.x;
     goal.y=systemsFrame.y-home.y;
     goal.zoom=systemsFrame.zoom;
    }
    notifyPan();
   }
  }
  if(!pointers.size)gesture=null;
  cursor=hover=null;wake();
 });
 listen(canvas,'pointercancel',()=>{pointers.clear();gesture=null;cursor=hover=null;wake()});
 listen(canvas,'pointerleave',()=>{cursor=hover=null;wake()});
 listen(canvas,'contextmenu',e=>e.preventDefault());
 listen(canvas,'dblclick',e=>{if(!googleMenuActive()&&!at(...coords(e)))fly(focus?.parent);wake()});
 function refreshVisibility(){
  visible=!document.hidden;
  covered=!!document.querySelector?.('#orbit-entry[open],#settings-dialog[open],#orbit-atlas[open]');
  if(!visible||covered){cancelAnimationFrame(frame);frame=0;slowFrames=0}
  else wake();
 }
 listen(document,'visibilitychange',refreshVisibility);
 listen(touch,'change',resize);
 // Pause the non-interactive sky while the user flings a long review.
 listen(document,'scroll',()=>{
  if(!compact||mode!=='full')return;
  scrolling=true;
  clearTimeout(scrollTimer);
  scrollTimer=setTimeout(()=>{scrolling=false;wake()},140);
 },{passive:true});
 if(typeof MutationObserver!=='undefined'&&document.body){
  const dialogs=new MutationObserver(refreshVisibility);
  dialogs.observe(document.body,{childList:true});
  const settings=document.querySelector('#settings-dialog');
  if(settings)dialogs.observe(settings,{attributes:true,attributeFilter:['open']});
  signal.addEventListener('abort',()=>dialogs.disconnect(),{once:true});
  refreshVisibility();
 }
 listen(reduce,'change',wake);
 signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(frame);if(scrollTimer)clearTimeout(scrollTimer)},{once:true});
 wake();
 return {
  fly(n){fly(n);wake()},back,zoom,
  get canBack(){return !!(focus||historyTarget||trailBack.length)},
  pan(norm){const v=clamp(norm,-1,1);goal.x=v*panSpan(v);notifyPan();wake()},
  getPan,
  onPan(fn){panListener=fn;notifyPan()},
  setHistory(values){
   paintHistory??=createOrbitHistory(ctx);
   const first=!counts;counts={...values};
   arrange();
   if(first&&!focus)Object.assign(camera,{x:home.x,y:home.y,zoom:homeScale()});
   notifyPan();
   wake();
  },
  setFigures(excluded,colors,grayscale=false){
   mono=grayscale;
   galaxyColors=colors;
   hidden=new Set(excluded);arrange();
   hover=cursor=null;hits=[];
   if(focus?.hidden||focus?.parent?.hidden)fly(null);
   if(historyTarget&&hidden.has(historyTarget))fly(null);
   wake();
  },
  visit,
  get historyTarget(){return historyTarget},
  update(next,stop,bg){
   if(scrolling&&next!=='full'){clearTimeout(scrollTimer);scrolling=false}
   mode=next;paused=stop;if(bg)backdrop=bg;cursor=hover=null;
   if(canvas.clientWidth!==skyWidth||canvas.clientHeight!==skyHeight||viewport&&
    (viewport.clientWidth!==width||viewport.clientHeight!==height||viewport.offsetLeft!==left||viewport.offsetTop!==top))resize();
   wake();
  },
  repaint:wake,
  get current(){return focus}
 };
}

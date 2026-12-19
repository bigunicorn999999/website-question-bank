// The stored flag is authoritative. Never infer review dates from unrelated planner actions.
function orbitReviewCounts(questions,records,weekKeys){
 const total=new Set(),week=new Set();
 for(const {id} of questions){
  const mark=records[id];
  if(!mark?.done)continue;
  total.add(id);
  if(weekKeys.has(mark.reviewedOn))week.add(id);
 }
 return {total:total.size,week:week.size};
}

function orbitGrowth(count){
 // Continuous, steep at the beginning and still expanding after thousands of reviews.
 const t=Math.log1p(count/12);
 return 1-Math.exp(-.21*t);
}

// Reconstruct real chronological history frames from dated reviews (no future look;
// undated legacy records form the initial baseline without inventing dates).
function orbitHistoryTimeline(questions,records,todayKey,weekKeysForDate){
 const isDateKey=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
 const weekSet=dateKey=>{
  if(typeof weekKeysForDate==='function')return new Set(weekKeysForDate(dateKey));
  const [y,m,d]=dateKey.split('-').map(Number);
  const base=new Date(y,m-1,d),sun=new Date(base);sun.setDate(base.getDate()-base.getDay());
  const out=new Set();
  for(let i=0;i<7;i++){
   const dt=new Date(sun);dt.setDate(sun.getDate()+i);
   out.add(`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`);
  }
  return out;
 };
 const starts=new Map();
 const weekKeyOf=d=>{
  if(!starts.has(d))starts.set(d,[...weekSet(d)].sort()[0]);
  return starts.get(d);
 };
 const live=orbitReviewCounts(questions,records,weekSet(todayKey));
 let legacy=0;
 const dated=[],seen=new Set();
 for(let i=0;i<questions.length;i++){
  const id=questions[i]?.id;
  if(!id||seen.has(id))continue;
  const mark=records[id];
  if(!mark?.done)continue;
  seen.add(id);
  const d=mark.reviewedOn;
  if(isDateKey(d)&&d<=todayKey)dated.push({id,date:d,order:i});
  else if(!isDateKey(d))legacy++;
 }
 dated.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.order-b.order);
 if(!dated.length){
  return {
   frames:[{step:0,date:todayKey,total:legacy,week:0,questionNum:legacy,isLive:true,isStart:true,weekStart:weekKeyOf(todayKey)}],
   weekIndices:[0],
   hasHistory:false,
   todayKey
  };
 }
 const maxEvents=dated.length,indices=[0];
 if(maxEvents<=220){
  for(let k=1;k<=maxEvents;k++)indices.push(k);
 }else{
  const pick=new Set([1,maxEvents]);
  for(let k=1;k<maxEvents;k++){
   if(dated[k].date!==dated[k-1].date)pick.add(k+1);
  }
  const stride=Math.ceil(maxEvents/200);
  for(let k=1;k<=maxEvents;k+=stride)pick.add(k);
  for(const k of [...pick].sort((a,b)=>a-b))indices.push(k);
 }
 const frames=[],weekMap=new Map(),byDay=new Map();
 let processed=0;
 const todayWeekStart=weekKeyOf(todayKey);
 const endsInPastWeek=weekKeyOf(dated[maxEvents-1].date)!==todayWeekStart;
 for(let s=0;s<indices.length;s++){
  const count=indices[s];
  if(count===0){
   const firstDate=dated[0].date;
   frames.push({step:s,date:firstDate,total:legacy,week:0,questionNum:legacy,isLive:false,isStart:true,weekStart:weekKeyOf(firstDate)});
   continue;
  }
  const activeDate=dated[count-1].date;
  const wkSet=weekSet(activeDate),wkStart=weekKeyOf(activeDate);
  while(processed<count){
   const date=dated[processed++].date;
   byDay.set(date,(byDay.get(date)||0)+1);
  }
  let weekCount=0;
  for(const date of wkSet)weekCount+=byDay.get(date)||0;
  weekMap.set(wkStart,s);
  const isLive=!endsInPastWeek&&s===indices.length-1;
  frames.push({
   step:s,
   date:isLive?todayKey:activeDate,
   total:legacy+count,
   week:isLive?live.week:weekCount,
   questionNum:legacy+count,
   isLive,
   isStart:false,
   weekStart:wkStart
  });
 }
 if(endsInPastWeek){
  const liveStep=frames.length;
  weekMap.set(todayWeekStart,liveStep);
  frames.push({
   step:liveStep,date:todayKey,total:live.total,week:live.week,questionNum:live.total,
   isLive:true,isStart:false,weekStart:todayWeekStart
  });
 }
 const weekIndices=[...weekMap.values()];
 return {frames,weekIndices,hasHistory:true,todayKey};
}

const orbitGalaxyPalettes={
 ember:{name:'Ember',colors:['#ff9346','#ff6932','#559dff']},
 tide:{name:'Tidal ice',colors:['#56d6ff','#51ffcb','#9175ff']},
 orchid:{name:'Orchid',colors:['#b384ff','#ff62bc','#65ceff']},
 pearl:{name:'Pearl',colors:['#dfe9ff','#ffffff','#adbed9']}
};

// Each pair shares a rotating frame. The second major axis always stays
// perpendicular to the first, even as their inclinations change.
function orbitRingFrame(t,pitch,lane){
 const angle=t*.34+.12*Math.sin(t*.43)+lane*Math.PI/2;
 const tilt=.265+.085*Math.sin(t*.53+lane*Math.PI)+.04*Math.sin(pitch);
 return {angle,tilt,dir:lane?-1:1};
}

// Low-discrepancy spacing keeps nearby milestones on different paths.
// Parameters depend only on the index so adding a light never moves the rest.
function orbitLightPath(i){
 // Use an independent angular step. The complement of the plane rotation
 // would put every light on the same side when motion is initially paused.
 const phase=(i*.73205080757+.31)%1;
 const radius=.52+.605*((i*.38196601125+.72)%1);
 const tilt=Math.max(.25/radius,.24+.61*((i*.754877666+.04)%1));
 const dir=(i*7%13)<7?1:-1;
 const speed=dir*(1.85+2.05*((i*.569840291+.13)%1))/radius**1.5;
 const angle=i*2.39996323+.09;
 return {radius,tilt,angle,phase:phase*2*Math.PI,speed,drift:.11*Math.sin(i*9.17+.3)};
}

// Deflect projected samples near the event horizon. The moving angular
// perturbation travels around the rim, leaving distant points unchanged.
function orbitRipple(a,t){
 return Math.sin(3*a-t*3.6)+.45*Math.sin(7*a+2.1*t)+.2*Math.sin(13*a-t*6.3);
}
function orbitLens(x,y,hole,t,axis){
 const d2=(x*x+y*y)/(hole*hole);
 if(d2>=7.84)return null;
 const a=Math.atan2(y,x)+axis;
 const w=(1-d2/7.84)**2;
 const wave=orbitRipple(a,t);
 const magnify=Math.sqrt((d2+w*(1.16+.16*wave))/Math.max(d2,.000001));
 const twist=w*(.18+.087*wave);
 const c=magnify*Math.cos(twist),s=magnify*Math.sin(twist);
 return {x:c*x-s*y,y:s*x+c*y};
}

// One face-on map of turbulent gas. The disk rotates in its own plane before
// projection. Neither a frame nor a count change needs to rebake the texture.
function orbitSpiral(){
 const size=704,tile=document.createElement('canvas');
 tile.width=tile.height=size;
 const c=tile.getContext('2d'),image=c.createImageData(size,size);
 const noise=orbitNoise(10461),{sin,cos,exp}=Math;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(2*i+1)/size-1,y=(2*j+1)/size-1,r=Math.hypot(x,y);
  if(r>1)continue;
  const a=Math.atan2(y,x)+3.1*Math.log(.13+r);
  const u=r*cos(a),v=r*sin(a);
  const q=noise(6*u,6*v)-.5,s=noise(22*u,22*v)-.5;
  const fine=noise(u*82+q,v*82+s)-.5;
  const warp=a+q*.83+s*.23+.097*fine;
  const grains=.32*noise(x*65,y*65)+.25*noise(u*117,v*117)+.43*noise(u*42,v*42);
  const arm=.5+.5*cos(warp*3+sin(warp*2+r*5)*.65);
  const lane=.5+.5*cos(12*warp+q*6+2*s);
  const cloud=Math.max(0,.39+q*.71+s*.73+grains*1.18+.31*fine);
  const veil=.28+.72*noise(7*x+2*q,7*y+2*s);
  const fall=Math.min(1,(1-r)**2*11);
  const heat=(.095+.83*arm**2.5+.28*lane**7)*cloud**3*(1-.72*(1-lane)**5);
  const energy=fall*(heat*(1-.54*r)+1.24*exp(-r*5.2)*cloud+1.5*exp(-r*r*115));
  const ash=fall*cloud*(1-arm)*r*veil*1.82;
  const p=(j*size+i)*4;
  // Store a brightness index so changing the palette only remaps pixels.
  image.data[p]=255*(1-exp(-energy*.94));
  image.data[p+1]=255*ash;
  image.data[p+3]=255*Math.min(1,energy*3+ash*.82);
 }
 const base=image.data.slice(),surface={tile,pixels:image.data,size};
 let last;
 return function tint(cloud,outer){
  if(last===cloud+outer)return surface;
  const rgb=hex=>hex.slice(1).match(/../g).map(pair=>parseInt(pair,16));
  const hot=rgb(cloud),cold=rgb(outer);
  const lut=new Uint8ClampedArray(256*3);
  for(let i=0;i<256;i++){
   const u=i/255;
   for(let channel=0;channel<3;channel++){
    const light=hot[channel]/255;
    lut[i*3+channel]=255*(1-(1-u)**(light*light*2.35+.16));
   }
  }
  for(let i=0;i<base.length;i+=4){
   const index=3*base[i],ash=base[i+1]/780;
   for(let j=0;j<3;j++)image.data[i+j]=lut[index+j]+cold[j]*ash;
  }
  c.putImageData(image,0,0);
  last=cloud+outer;
  return surface;
 };
}

// One transparent, turbulent accretion flow. Shearing the noise in polar
// space makes fine threads wind around the shadow without a radial seam.
function orbitPlasma(){
 const tile=document.createElement('canvas'),n=320;
 tile.width=tile.height=n;
 const c=tile.getContext('2d'),image=c.createImageData(n,n);
 const noise=orbitNoise(879),{cos,sin,exp}=Math;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(2*i+1)/n-1,y=(2*j+1)/n-1,r=2.26*Math.hypot(x,y);
  if(r<.92||r>=2.26)continue;
  const theta=Math.atan2(y,x),a=theta+5.6*Math.log(r);
  const u=r*cos(a),v=r*sin(a);
  const warp=noise(3*u,3*v)-.5;
  const knots=noise(10*u+warp,10*v-warp);
  const grit=noise(46*u,46*v);
  const d=r-1+.105*warp+.044*(knots-.5);
  const thread=.5+.5*cos(d*111+2.7*knots+1.5*grit);
  const arc=.5+.5*cos(theta*2+3*d+.8*warp);
  const density=(.19+knots*.72+grit*.42)*(.68+warp);
  const light=exp(-d*3.45)*(.22+1.37*thread**3+.5*grit)*density;
  const warm=arc**3;
  const k=4*(j*n+i);
  image.data[k]=140+115*warm+75*light;
  image.data[k+1]=186+28*warm+68*light;
  image.data[k+2]=255-109*warm+50*light;
  image.data[k+3]=255*Math.min(1,light*(.6+1.35*arc))*(1-Math.max(0,r-1.26)**2);
 }
 c.putImageData(image,0,0);
 return tile;
}

function createOrbitHistory(ctx){
 const {sin,cos,PI}=Math,tau=2*PI;
 let seed=523,gas,plasma;
 const paths=[];
 const eddy={x:0,y:0,force:0,time:-1,spin:0};
 let patch,patchCtx,patchPixels,plume,plumeColor;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const stars=Array.from({length:3540},(_,i)=>{
  const r=.025+.95*rand()**.84;
  const a=(i%3)*tau/3-3.1*Math.log(.13+r)+(rand()+rand()-1)*.81;
  return {r,a,h:(rand()+rand()-1)*(.13-.069*r),w:rand()**4,phase:rand()*tau};
 });
 const glowSprites=new Map();
 function glowSprite(color){
  if(glowSprites.has(color))return glowSprites.get(color);
  const c=typeof document!=='undefined'?document.createElement?.('canvas'):null;
  const gCtx=c?.getContext?.('2d');
  if(!gCtx?.createRadialGradient){glowSprites.set(color,null);return null}
  c.width=c.height=96;
  const g=gCtx.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,color);g.addColorStop(.22,color+'90');g.addColorStop(.57,color+'32');g.addColorStop(1,color+'00');
  gCtx.fillStyle=g;gCtx.fillRect(0,0,96,96);
  if(glowSprites.size>=32)glowSprites.delete(glowSprites.keys().next().value);
  glowSprites.set(color,c);
  return c;
 }
 function glow(x,y,r,color,alpha){
  if(r<=0||alpha<=0)return;
  const sprite=glowSprite(color);
  if(sprite){ctx.globalAlpha=Math.min(1,alpha);ctx.drawImage(sprite,x-r,y-r,2*r,2*r);return}
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.22,color+'90');g.addColorStop(.57,color+'32');g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.globalAlpha=Math.min(1,alpha);ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function line(color,alpha,width){
  ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke();
 }
 function arc(r,squash,angle,from,to,alpha,width,color='#e2efff'){
  ctx.beginPath();ctx.ellipse(0,0,r,r*squash,angle,from,to);line(color,alpha,width);
 }
 function jet(side,len,width,t,growth,color){
  ctx.save();ctx.scale(1,side);
  const beam=ctx.createLinearGradient(0,0,0,len);
  beam.addColorStop(0,'#ffffe9');beam.addColorStop(.23,color);
  beam.addColorStop(.67,color+'74');beam.addColorStop(1,color+'00');
  ctx.scale(width,len);glow(0,.13,.88,color,.19);ctx.restore();
  // A brighter turbulent knot travels along each jet. The surrounding
  // filaments spread out and cool as they leave the core.
  if(growth>0){
   for(let i=0;i<24;i++){
    const d=(i/24+t*.115)%1;
    const radius=width*(.39+d*.82)*(1+.29*sin(33*d-3*t));
    const x=width*(.24*sin(13*d-t*1.4)+.14*sin(31*d-2*t))*Math.sqrt(d);
    glow(x,side*len*d,radius,color,growth*(1-d)**1.6*(.3+.17*sin(d*27-t*3)));
   }
  }
  for(let k=0;k<14;k++){
   ctx.save();ctx.scale(1,side);
   ctx.beginPath();ctx.moveTo(0,0);
   for(let j=1;j<=56;j++){
    const f=j/56,z=k*2.4+f*12-t*1.65;
    const spread=(.28+.7*growth)*width*(.04+f**.68)*k/14;
    ctx.lineTo(spread*(sin(z)+.4*sin(2.6*z+t)+.16*sin(6*z+k)),len*f);
   }
   line(beam,k===0?.97:.22,k===0?Math.max(.8,width*.12):.44+width*.045);
   ctx.restore();
  }
  for(let i=0;i<72;i++){
   const p=stars[i],d=(p.r+t*(.06+.12*p.w))%1;
   const x=sin(p.a+d*11-t)*width*d*(.3+p.w)*1.15;
   ctx.globalAlpha=(1-d)*(.18+p.w*.6);ctx.fillStyle=color;
   ctx.fillRect(x,side*d*len,.55+p.w*.75,1+1.8*p.w);
  }
 }
 // Inverse-map only the small patch under the cursor. Sample the cached
 // pixels directly so the browser never has to read back the main canvas.
 function swirl(surface,size,tilt,angle,reach){
  const side=144;
  if(!patch){
   patch=document.createElement('canvas');
   patch.width=patch.height=side;
   patchCtx=patch.getContext('2d');
   patchPixels=patchCtx.createImageData(side,side);
  }
  const src=surface.pixels,dst=patchPixels.data,n=surface.size;
  const ca=cos(angle)*n/(2*size),sa=sin(angle)*n/(2*size);
  const step=reach*2/side,center=(n-1)/2;
  for(let j=0,p=0;j<side;j++){
   const y=(j+.5)*step-reach;
   for(let i=0;i<side;i++,p+=4){
    const x=(i+.5)*step-reach,d=(x*x+y*y)/(reach*reach);
    const w=Math.max(0,1-d)**3*eddy.force;
    const theta=(eddy.spin+.54*sin(2.6*eddy.time-d*6))*w;
    const c=cos(theta),s=sin(theta),push=1-.61*w;
    const u=eddy.x+push*(x*c+y*s),v=(eddy.y+push*(y*c-x*s))/tilt;
    const a=center+u*ca+v*sa,b=center+v*ca-u*sa;
    if(a<0||a>=n-1||b<0||b>=n-1){dst[p+3]=0;continue}
    const ix=a|0,iy=b|0,fx=a-ix,fy=b-iy;
    const q=4*(ix+n*iy),k=q+4*n;
    for(let h=0;h<4;h++){
     const top=src[q+h]*(1-fx)+src[q+h+4]*fx;
     const bottom=src[k+h]*(1-fx)+src[k+h+4]*fx;
     dst[p+h]=top*(1-fy)+bottom*fy;
    }
    dst[p+3]*=1-.72*w;
   }
  }
  patchCtx.putImageData(patchPixels,0,0);
  ctx.drawImage(patch,eddy.x-reach,eddy.y-reach,reach*2,reach*2);
 }
 // Give the gas vertical depth with ragged, translucent wisps at different
 // heights. Bake once per color and advect them along the spiral arms.
 function vapor(color){
  if(plumeColor===color)return plume;
  const n=72,noise=orbitNoise(471);
  plume=document.createElement('canvas');plume.width=plume.height=n;
  const c=plume.getContext('2d'),img=c.createImageData(n,n);
  const rgb=color.slice(1).match(/../g).map(h=>parseInt(h,16));
  for(let i=0;i<n*n;i++){
   const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
   const edge=Math.max(0,1-x*x-y*y);
   const a=noise(x*3,y*3),b=noise(x*9+a,y*9),f=noise(x*23+b,y*23+a);
   const value=Math.max(0,a*.49+b*.33+f*.31-.18);
   for(let j=0;j<3;j++)img.data[i*4+j]=rgb[j];
   img.data[i*4+3]=255*edge**1.65*value**1.9*2.4;
  }
  c.putImageData(img,0,0);plumeColor=color;
  return plume;
 }
 function galaxy(r,t,count,pitch,pointer,[cloud,north,south]){
  const growth=orbitGrowth(count),size=r*(.024+1.13*growth);
  const length=r*(.19+1.155*growth+2.35*growth**3);
  const tilt=.34+.075*sin(t*.16)+.15*sin(pitch);
  ctx.rotate(.34);ctx.globalCompositeOperation='lighter';
  jet(1,length*.95,Math.max(1.1,size*.105),t,growth,south);
  if(!count)eddy.force=0;
  if(count>0){
   gas??=orbitSpiral();
   const disk=gas(cloud,south),mist=vapor(cloud);
   const reach=Math.min(68,Math.max(12,size*.32)),angle=t*.072;
   const dt=t-eddy.time,active=pointer&&Math.abs(pointer.x)<size+reach&&Math.abs(pointer.y)<size*(tilt+.16)+reach;
   if(dt>.25||dt<=0||size<8)eddy.force=0;
   const pull=1-Math.exp(-Math.max(dt,0)*16);
   if(active){
    if(!eddy.force){eddy.x=pointer.x;eddy.y=pointer.y;eddy.spin=0}
    eddy.x+=(pointer.x-eddy.x)*pull;eddy.y+=(pointer.y-eddy.y)*pull;
    eddy.force+=(1-eddy.force)*pull;
    eddy.spin=Math.min(5.4,eddy.spin+Math.max(0,Math.min(dt,.06))*7);
   }else eddy.force*=Math.exp(-Math.max(dt,0)*7);
   eddy.time=t;
   if(eddy.force<.012)eddy.force=0;
   const stirring=eddy.force>0&&size>=8;
   glow(0,0,size*1.21,cloud,.17);
   ctx.save();ctx.globalAlpha=.94;
   if(stirring){
    swirl(disk,size,tilt,angle,reach);
    const edge=size+reach*3;
    ctx.beginPath();ctx.rect(-edge,-edge,edge*2,edge*2);
    ctx.rect(eddy.x-reach,eddy.y-reach,2*reach,2*reach);ctx.clip('evenodd');
   }
   ctx.scale(1,tilt);ctx.rotate(angle);
   ctx.drawImage(disk.tile,-size,-size,size*2,size*2);
   ctx.restore();
   ctx.save();ctx.scale(1,tilt*1.14);ctx.rotate(t*.119+.36);
   ctx.globalAlpha=.24;ctx.drawImage(disk.tile,-size*.97,-size*.97,size*1.94,size*1.94);
   ctx.restore();
   const n=Math.min(2400,Math.ceil(120+2280*growth));
   const wisps=Math.min(n,Math.ceil(64+280*growth));
   let lastGalColor='';
   for(let i=0;i<n;i++){
    const p=stars[i],a=p.a+angle+.17*sin(t*.46+p.phase);
    let x=size*p.r*cos(a),y=size*(p.r*sin(a)*tilt+p.h*(1.36+.37*sin(t*.29+p.phase)));
    if(stirring){
     const dx=x-eddy.x,dy=y-eddy.y,d=dx*dx+dy*dy;
     if(d<reach*reach){
      const w=(1-d/(reach*reach))**2*eddy.force;
      const phase=Math.atan2(dy,dx)+w*(eddy.spin+.65*sin(p.phase+t*3));
      const radius=Math.sqrt(d)*(1-.57*w)+w*reach*(.29+.18*p.w);
      x=eddy.x+cos(phase)*radius;y=eddy.y+sin(phase)*radius;
     }
    }
    if(i<wisps){
     const width=size*(.095+.19*p.w)*(.91+.16*sin(t*.41+p.phase));
     const height=width*(.44+.35*p.w);
     ctx.globalAlpha=(.055+.19*p.r)*(.7+.3*sin(p.phase+t*.5));
     ctx.drawImage(mist,x-width*.5,y-height*.5,width,height);
    }
    const grain=(.46+1.3*p.w)*Math.min(1.4,.52+size/255);
    ctx.globalAlpha=(.38+.25*sin(t*1.45+p.phase)+.29*p.w)*(1-p.r**4);
    const tint=i<n*.12?south:i<n*.82?cloud:'#fffaff';
    if(tint!==lastGalColor){ctx.fillStyle=lastGalColor=tint}
    ctx.fillRect(x,y,grain,grain);
   }
   ctx.save();ctx.scale(1,tilt);glow(0,0,size*.62,cloud,.47);ctx.restore();
  }
  jet(-1,length,Math.max(1.3,size*.11),t,growth,north);
  glow(0,0,Math.max(5,size*.23),cloud,.96);
  glow(0,0,Math.max(2.6,size*.1),'#ffffe5',1);
 }
 function singularity(r,t,count,pitch){
  const energy=orbitGrowth(count),hole=r*(.168+.032*energy);
  ctx.globalCompositeOperation='lighter';
  glow(0,0,r*1.22,'#9ccaff',.13+.1*energy);
  const rings=[orbitRingFrame(t,pitch,0),orbitRingFrame(t,pitch,1)];
  plasma??=orbitPlasma();
  const lights=Math.floor(count/15);
  while(paths.length<lights)paths.push(orbitLightPath(paths.length));
  // Orb paths use their own planes. Far-side lights pass behind the disks.
  function satellites(near){
   for(let i=0;i<lights;i++){
    const path=paths[i],a=path.phase+t*path.speed;
    const depth=sin(a);
    if((depth>=0)!==near)continue;
    const radius=r*path.radius,tilt=path.tilt;
    const x=radius*cos(a),y=radius*tilt*depth;
    const sz=Math.max(1.46,r*.017)*(1+.26*depth);
    const step=Math.sign(path.speed)*.078;
    ctx.save();ctx.rotate(path.angle+path.drift*t+.13*sin(pitch));
    arc(radius,tilt,0,0,tau,.037/Math.max(1,lights/24),.52);
    for(let k=0;k<5;k++){
     const tail=a-step*k;
     arc(radius,tilt,0,Math.min(tail,tail-step),Math.max(tail,tail-step),.52*(1-k/5)**1.85,sz*.95);
    }
    glow(x,y,sz*5,'#aed7ff',near?.84:.56);
    ctx.globalAlpha=1;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,sz,0,tau);ctx.fill();
    ctx.restore();
   }
  }
  // Split each disk along its line of nodes. A moving filament and its
  // particles disappear behind the horizon and emerge again on the near side.
  // The thumbnail needs fewer samples than the zoomed-in lens.
  const small=r<92,streams=small?18:30;
  function disk(lane,near){
   const {angle,dir,tilt}=rings[lane];
   const start=near?0:PI,end=start+PI,light=near?1:.55;
   function filament(f,from,to,alpha,width,color='#e2efff'){
    const radius=f*r,steps=Math.max(3,Math.ceil((to-from)*(r>150?30:small?10:19)));
    ctx.beginPath();
    for(let j=0;j<=steps;j++){
     const a=from+(to-from)*j/steps,x=radius*cos(a),y=radius*tilt*sin(a);
     const ray=orbitLens(x,y,hole,t,angle);
     if(!j)ctx.moveTo(ray?.x??x,ray?.y??y);
     else ctx.lineTo(ray?.x??x,ray?.y??y);
    }
    line(color,alpha,width);
   }
   ctx.save();ctx.rotate(angle);
   if(!near){
    ctx.save();ctx.scale(1,tilt);glow(0,0,r*1.12,'#accfff',.23);ctx.restore();
   }
   for(let i=0;i<streams;i++){
    const p=stars[i+lane*30],f=.4+.57*i/(streams-1);
    const a=(p.phase+dir*t*(.35+.65/f))%tau;
    const phase=a<0?a+tau:a;
    const width=Math.max(small?.73:.48,r*.0032);
    // Broader, uneven streams sit under the fine moving filaments.
    const band=.5+.5*cos(19*f+.8*sin(9*f+t*.55)+lane);
    filament(f,start,end,light*(.036+.103*band),width*(1+band*.7));
    for(const from of [phase-tau,phase]){
     const lo=Math.max(start,from),hi=Math.min(end,from+.24+p.w*1.53);
     if(hi<=lo)continue;
     if(i%3===0)filament(f,lo,hi,light*.092,width*6.4,lane?'#aacaff':'#ffe2bb');
     filament(f,lo,hi,light*(.21+.59*p.w),width*(1+1.55*p.w),'#f4faff');
    }
   }
   ctx.fillStyle='#eff7ff';
   for(let i=0;i<(small?180:320);i++){
    const p=stars[i+lane*480],f=.41+.58*p.r,a=p.a+t*dir*(.35+.65/f);
    const depth=sin(a);
    if((depth>=0)!==near)continue;
    const grain=Math.max(small?.72:.55,r*.0044)*(1+1.6*p.w);
    ctx.globalAlpha=light*(.13+p.w*.78);
    const x=r*f*cos(a),y=r*(f*depth*tilt+p.h*.22);
    const ray=orbitLens(x,y,hole,t,angle);
    ctx.fillRect(ray?.x??x,ray?.y??y,grain,grain);
   }
   ctx.restore();
  }
  satellites(false);
  disk(0,false);disk(1,false);
  // The underside is reflected in a narrow arc above the shadow.
  glow(0,0,hole*2.68,'#8ab6f7',.47);
  ctx.save();
  ctx.rotate(t*.74);
  const span=hole*2.26;
  ctx.globalAlpha=.97;ctx.drawImage(plasma,-span,-span,2*span,2*span);
  ctx.rotate(-t*1.91+.56);ctx.scale(1,-.95);
  ctx.globalAlpha=.56;ctx.drawImage(plasma,-span,-span,2*span,2*span);
  ctx.restore();

  disk(1,true);disk(0,true);
  // Narrow, rippling bands of secondary light follow the same caustic as
  // the bent disk filaments. Keep the silhouette itself dark and circular.
  arc(hole,1,0,0,tau,.87,Math.max(.75,r*.007),'#ffffff');
  for(let band=0;band<6;band++){
   const start=t*(band%2?-.84:1.2)+band*2.4;
   const len=PI*(.71+.14*band);
   ctx.beginPath();
   for(let j=0;j<=76;j++){
    const a=start+len*j/76;
    const wave=orbitRipple(a,t);
    const radius=hole*(1.053+band*.029+(.024+band*.006)*wave);
    ctx.lineTo(cos(a)*radius,sin(a)*radius);
   }
   line(band%2?'#9dc5ff':'#f5fbff',.65-band*.081,Math.max(.54,hole*.023));
   if(band%2===0)glow(hole*1.1*cos(start),hole*1.1*sin(start),hole*.47,'#c9e8ff',.78);
  }
  satellites(true);
  // The inner photon images fall off rapidly into the central shadow.
  ctx.save();ctx.rotate(t*.63+.3*sin(t*.46));
  const shadow=ctx.createRadialGradient(-hole*.08,hole*.04,hole*.46,0,0,hole);
  shadow.addColorStop(0,'#000002');shadow.addColorStop(.56,'#02050b');
  shadow.addColorStop(.79,'#0a1426');shadow.addColorStop(.94,'#253a52');
  shadow.addColorStop(1,'#7192b3');
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle=shadow;
  ctx.beginPath();ctx.arc(0,0,hole*.988,0,tau);ctx.fill();
  ctx.clip();ctx.globalCompositeOperation='lighter';
  ctx.translate(.07*hole,-.04*hole);
  ctx.scale(1,.95);
  for(let i=0;i<4;i++){
   const a=i*.6+.11*sin(t+i);
   arc(hole*(.79+.044*i),1,0,a,a+1.85,.12+i*.055,Math.max(.41,hole*.014),'#aecfff');
  }
  glow(-hole*.87,0,hole*.44,'#ffbd7a',.27);
  glow(hole*.76,-hole*.35,hole*.4,'#609fe3',.32);
  ctx.restore();
 }
 return function paint(kind,x,y,r,t,count,pitch,cursor,hot,colors=orbitGalaxyPalettes.ember.colors){
  ctx.save();ctx.translate(x,y);
  if(hot)glow(0,0,r*1.26,'#accfff',.1);
  if(kind==='week')singularity(r,t,count,pitch);
  else{
   const dx=cursor?cursor[0]-x:0,dy=cursor?cursor[1]-y:0;
   galaxy(r,t,count,pitch,cursor&&{x:dx*cos(.34)+dy*sin(.34),y:dy*cos(.34)-dx*sin(.34)},colors);
  }
  ctx.restore();
 };
}

// Run with node scripts/test-universe.cjs. No browser or network required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../universe.js'),'utf8');
function check(width,height,reduced,probe){
 let queue=new Map(),serial=0,clock=0,resize,images=0;
 const labels=[],gradient={addColorStop(){}},grains=[];
 let meteorCount=0,longestTail=0;
 const ctx=new Proxy({
  createRadialGradient:()=>gradient,
  createLinearGradient(x,y,u,v){
   if(y>v)return {addColorStop(offset,color){if(offset===0&&color==='#fffef8'){meteorCount++;longestTail=Math.max(longestTail,u-x)}}}
   return gradient;
  },
  clearRect(){labels.length=grains.length=0;images++},
  fillRect(x,y,w,h){
   if(probe&&this.fillStyle==='#e2fbda'&&w===h&&w<4)grains.push([x+w/2,y+h/2]);
  },
  measureText:s=>({width:s.length*7}),fillText:(text,x,y)=>labels.push({text,x,y}),
  arc(x,y,r){assert.ok([x,y,r].every(Number.isFinite)&&r>0)}
 },{get:(target,k)=>target[k]||(()=>{})});
 const handlers={};
 const canvas={style:{},getContext:()=>ctx,clientWidth:width,clientHeight:height,
  getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture(){},
  addEventListener(name,cb){handlers[name]=cb}};
 const scope=vm.createContext({document:{addEventListener(){}},devicePixelRatio:1,
  matchMedia:()=>({matches:reduced,addEventListener(){}}),
  ResizeObserver:class{constructor(cb){resize=cb}observe(){}disconnect(){}},
  requestAnimationFrame(cb){queue.set(++serial,cb);return serial},cancelAnimationFrame(id){queue.delete(id)}
 });
 vm.runInContext(source,scope);
 const ctl=new AbortController();
 const systems=['Semester I','Semester II','Daily Integrals'].map((name,i)=>({
  name,color:'#90caff',children:[{name:'Calculus',code:'MATH 251',color:'#88ddff',
   children:[{name:'Chapter 15',color:'#ffaaff'}]}]
 }));
 if(probe)systems[0].color='#e2fbda';
 let review;
 const viewport={offsetLeft:0,offsetTop:0,clientWidth:width,clientHeight:height};
 const galaxy=scope.createUniverse(canvas,systems,n=>n?.level===2?review=n:galaxy.fly(n),()=>{},ctl.signal,viewport);
 const advance=(count=48)=>{
  for(let n=0;n<count;n++){
   const work=Array.from(queue.values());queue.clear();clock+=33;
   work.forEach(cb=>cb(clock));
  }
 };
 function tap(text){
  const label=labels.find(l=>l.text===text);
  assert.ok(label,'Missing label '+text+' at '+width+'x'+height);
  const event={pointerId:1,clientX:label.x+viewport.offsetLeft,clientY:label.y+viewport.offsetTop,button:0};
  handlers.pointerdown(event);handlers.pointerup(event);advance();
 }
 const course=systems[0].children[0];
 function distance(){
  const angle=course.angle;
  advance(10);
  return Math.abs(Math.atan2(Math.sin(course.angle-angle),Math.cos(course.angle-angle)));
 }
 advance();
 if(probe){
  probe(grains,handlers,advance);
  ctl.abort();
  return;
 }
 if(width===1080){
  // Opening Crescent switches this viewport from a wide map to stacked
  // systems. A stale camera scale puts the first label above the viewport.
  Object.assign(viewport,{offsetLeft:282,clientWidth:430,offsetTop:62,clientHeight:590});
  resize();advance(1);
  const rows=systems.map(s=>labels.find(l=>l.text===s.name));
  assert.ok(rows.every(l=>l&&l.x>0&&l.x<430&&l.y>0&&l.y<590));
  assert.ok(rows[1].y-rows[0].y>100&&rows[2].y-rows[1].y>100);
  tap('Semester I');assert.equal(galaxy.current,systems[0],'Shifted hit targets follow Crescent');
  Object.assign(viewport,{offsetLeft:0,clientWidth:width,offsetTop:0,clientHeight:height});
  resize();advance(1);
  assert.equal(galaxy.current,systems[0],'Closing Crescent retains the semester');
  galaxy.fly(null);advance();
 }
 const fast=distance();
 if(width<height){
  const first=labels.find(l=>l.text==='Semester I'),second=labels.find(l=>l.text==='Semester II');
  assert.ok(second.y-first.y>height*.18,'Each stacked semester needs its own label space');
 }
 tap('Semester I');assert.equal(galaxy.current,systems[0]);
 const slow=distance();
 if(reduced)assert.equal(fast+slow,0);
 else {
  assert(fast>.45,'A planet should cover about half a radian in a third of a second');
  assert(slow>0&&slow<fast*.15,'The selected system slows down');
  assert(systems[1].children[0].rate>.99,'Other systems keep their speed');
 }
 const blank={pointerId:1,clientX:4,clientY:5,button:0};
 handlers.pointerdown(blank);handlers.pointermove({...blank,clientX:36});handlers.pointerup({...blank,clientX:36});
 assert.equal(galaxy.current,systems[0],'A drag must not leave the semester');
 handlers.pointerdown(blank);handlers.pointerup(blank);
 assert.equal(galaxy.current,null,'A single tap in empty space should return home');
 advance();assert(Math.abs(distance()-fast)<.01,'The overview regains its speed');
 tap('Semester I');
 tap('MATH 251');assert.equal(galaxy.current,systems[0].children[0]);
 tap('Chapter 15');assert.equal(review.name,'Chapter 15');
 galaxy.zoom(.55);advance();assert.equal(galaxy.current,systems[0]);
 galaxy.fly(null);advance();
 const point=(id,x)=>({pointerId:id,button:0,clientX:x,clientY:height/2});
 handlers.pointerdown(point(1,40));handlers.pointerdown(point(2,130));
 handlers.pointermove(point(2,235));handlers.pointerup(point(2,235));handlers.pointerup(point(1,40));
 advance();assert.equal(galaxy.current?.level,0);
 galaxy.update('full',true);advance(100);
 assert.equal(queue.size,0,'Pause should stop the animation loop');
 const before=images;resize();advance();assert.ok(images>before,'Paused resize should redraw');
 galaxy.update('subtle',false);advance(100);assert.equal(queue.size,0);
 galaxy.update('off',false);advance();assert.equal(queue.size,0);
 galaxy.update('map',false);advance(100);assert.equal(queue.size,reduced?0:1);
 if(width===1080||reduced){
  function countTrails(sky){
   meteorCount=longestTail=0;
   galaxy.update('full',false,sky);advance(260);
   return meteorCount;
  }
  const plain=countTrails('plain-stars'),shower=countTrails('meteor-shower');
  if(reduced)assert.equal(plain+shower,0);
  else{
   assert.ok(shower>5*plain,'Showers should produce more streaks than Plain');
   assert.ok(longestTail>250,'Expected an occasional long-tailed meteor');
  }
 }
 ctl.abort();assert.equal(queue.size,0,'Theme change should stop the animation loop');
}
// Compare two runs at identical timestamps so ordinary orbital motion
// cannot make a cursor effect pass by accident.
function sample(hover){
 const frames=[];
 check(1080,650,false,(grains,handlers,advance)=>{
  assert.ok(grains.length>1200);
  const [clientX,clientY]=grains[600];
  frames.push(grains.slice());
  if(hover)handlers.pointermove({clientX,clientY,pointerId:1});
  advance(6);frames.push(grains.slice());
  advance(9);frames.push(grains.slice());
  handlers.pointerleave();advance(50);frames.push(grains.slice());
 });
 return frames;
}
const baseline=sample(false),swirl=sample(true);
const [px,py]=swirl[0][600];
const angle=([x,y])=>Math.atan2(y-py,x-px);
const turn=angle(swirl[2][600])-angle(swirl[1][600]);
assert.ok(Math.sin(turn)>.35,'Captured grains orbit the pointer');
function displaced(frame){
 return swirl[frame].filter(([x,y],i)=>{
  const [a,b]=baseline[frame][i];
  return Math.hypot(x-a,y-b)>1;
 }).length;
}
assert.ok(displaced(2)>25&&displaced(2)<500,'Only nearby grains are swept up');
const inCore=frame=>frame.filter(([x,y])=>Math.hypot(x-px,y-py)<24).length;
assert.ok(inCore(swirl[2])>inCore(baseline[2])*1.4,'Hover should concentrate grains in a small core');
assert.equal(displaced(3),0,'Grains return to the moving belt on pointer exit');
check(1080,650,false);check(380,630,true);check(768,860,false);
console.log('PASS: orbital speeds, empty-space exit, drag, map, planet and review taps, pinch, zoom out, motion settings, resize, teardown');

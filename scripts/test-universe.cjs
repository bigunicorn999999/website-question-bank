// Run with node scripts/test-universe.cjs. No browser or network required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../universe.js'),'utf8');
function check(width,height,reduced){
 let queue=new Map(),serial=0,clock=0,resize,images=0;
 const labels=[],gradient={addColorStop(){}};
 const ctx=new Proxy({
  createRadialGradient:()=>gradient,createLinearGradient:()=>gradient,
  clearRect(){labels.length=0;images++},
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
 let review;
 const galaxy=scope.createUniverse(canvas,systems,n=>n?.level===2?review=n:galaxy.fly(n),()=>{},ctl.signal);
 const advance=(count=48)=>{
  for(let n=0;n<count;n++){
   const work=Array.from(queue.values());queue.clear();clock+=33;
   work.forEach(cb=>cb(clock));
  }
 };
 function tap(text){
  const label=labels.find(l=>l.text===text);
  assert.ok(label,'Missing label '+text+' at '+width+'x'+height);
  const event={pointerId:1,clientX:label.x,clientY:label.y,button:0};
  handlers.pointerdown(event);handlers.pointerup(event);advance();
 }
 const course=systems[0].children[0];
 function distance(){
  const angle=course.angle;
  advance(10);
  return Math.abs(Math.atan2(Math.sin(course.angle-angle),Math.cos(course.angle-angle)));
 }
 advance();
 const fast=distance();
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
 ctl.abort();assert.equal(queue.size,0,'Theme change should stop the animation loop');
}
check(1080,650,false);check(380,630,true);check(768,860,false);
console.log('PASS: orbital speeds, empty-space exit, drag, map, planet and review taps, pinch, zoom out, motion settings, resize, teardown');

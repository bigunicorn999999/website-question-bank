// Run the shipped renderer and navigation hooks with a deterministic frame clock.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const speeds = html.match(/<select id="entry-duration"[^>]*>(.*?)<\/select>/s)[1];
const initial = speeds.match(/value="([\d.]+)" selected/)[1];
assert.ok(Number(initial) >= 2 && Number(initial) <= 3);
const scripts = Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"/g), match => match[1]);
assert.ok(scripts.includes('themes.js'));
assert.ok(scripts.indexOf('orbit-entry.js') > scripts.indexOf('themes.js'));

function setup(saved = new Map(), portrait = false) {
 const frames = new Map(), timers = new Map(), tasks = [];
 const eventNode = () => Object.assign(new EventTarget(), {style:{}});
 const enabled = eventNode(), duration = eventNode(), pause = eventNode(), reduced = eventNode();
 duration.value = initial;
 const field = {width:1280,height:720};
 const ids = {'entry-enabled':enabled,'entry-duration':duration,'pause-space':pause,
  'entry-notice':eventNode(),'star-field':field};
 let next = 0, home = true, dialog = null, snapshots = 0;
 const dataset = {layout:'orbit',orbitPalette:'default'};
 const stats = {};
 function canvas() {
  const ctx = {
   createRadialGradient:()=>({addColorStop(){}}),
   createLinearGradient:()=>({addColorStop(){}}),
   drawImage(src){if(src===field)snapshots++},
   translate(x,y){stats.x=x;stats.y=y},
   scale(x,y){if(x===y)stats.radius=x},
   arc(x,y,r){assert.ok(Number.isFinite(r) && r>=0);stats.ring=r},
   lineTo(x,y){assert.ok(Number.isFinite(x+y));stats.lines++},
   save(){},restore(){},rotate(){},fill(){},fillRect(){},clearRect(){},
   beginPath(){},stroke(){},ellipse(){},moveTo(){}
  };
  return {getContext:()=>ctx};
 }
 const document = Object.assign(eventNode(), {
  documentElement:{dataset},getElementById:id=>ids[id],
  body:{classList:{contains:key=>key==='home-view' && home},
   append(node){assert.equal(dialog,null);dialog=node}},
  createElement(tag){
   if(tag==='canvas')return canvas();
   assert.equal(tag,'dialog');
   const node=eventNode(), screen=canvas();
   screen.parentElement=node;
   return Object.assign(node,{querySelector:()=>screen,setAttribute(){},
    showModal(){node.open=true},close(){node.open=false},remove(){dialog=null}});
  }
 });
 const env = {
  document,window:eventNode(),matchMedia:()=>reduced,devicePixelRatio:1,
  innerWidth:portrait?390:1280,innerHeight:portrait?844:720,
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
  requestAnimationFrame(fn){frames.set(++next,fn);return next},
  cancelAnimationFrame:id=>frames.delete(id),requestIdleCallback:fn=>fn(),
  setTimeout(fn,ms){timers.set(++next,{fn,ms});return next},clearTimeout:id=>timers.delete(id),
  queueMicrotask:fn=>tasks.push(fn),console:{warn:(msg,err)=>{throw err}},
  review:'easy',tab:'questions',
  setReview(id){home=false;env.review=id;env.tab=id==='notes'?'guides':'questions'}
 };
 vm.runInNewContext(read('orbit.js')+'\n'+read('orbit-entry.js'),env);
 function flush(){while(tasks.length)tasks.shift()()}
 function open(id){env.setReview(id);assert.equal(env.review,id);flush()}
 function tick(time){
  assert.equal(frames.size,1);
  const [fn]=frames.values();frames.clear();
  stats.lines=0;
  fn(time);
  return {...stats};
 }
 function clean(){
  assert.equal(dialog,null);assert.equal(frames.size,0);assert.equal(timers.size,0);
 }
 function clickTab(){
  const target=eventNode();
  target.addEventListener('click',()=>{env.tab='questions'});
  const click=new Event('click');
  Object.defineProperty(click,'target',{value:{closest:()=>target}});
  document.dispatchEvent(click);flush();
  target.dispatchEvent(new Event('click'));flush();
 }
 return {open,tick,clean,clickTab,env,dataset,enabled,pause,reduced,duration,
  loadReview(){for(const [id,{fn,ms}] of timers)if(ms===0){timers.delete(id);fn();flush()}},
  home(){home=true},get dialog(){return dialog},get snapshots(){return snapshots}};
}
const change=node=>node.dispatchEvent(new Event('change'));
// The first frame precedes the expensive review render. A skip on either
// side of that frame must commit navigation exactly once.
for(const skip of ['before','after','complete']){
 const fast=setup();let opens=0;
 assert.ok(fast.env.window.orbitEnter('chapter15',()=>{opens++;fast.env.setReview('chapter15')}));
 assert.ok(fast.dialog.open);
 assert.equal(opens,0);
 if(skip!=='before')fast.tick(0);
 if(skip==='complete'){
  fast.loadReview();fast.tick(100);fast.tick(5000);fast.tick(5016);
 }else fast.dialog.dispatchEvent(new Event('click'));
 fast.loadReview();fast.clean();
 assert.equal(opens,1);assert.equal(fast.env.review,'chapter15');
}
const saved=new Map(), app=setup(saved);
app.open('easy');
assert.ok(app.dialog.open);
assert.equal(app.snapshots,1);
const ms=Number(initial)*1000;
app.tick(0);
const a=app.tick(.15*ms),b=app.tick(.33*ms),c=app.tick(.51*ms);
assert.ok(a.x>b.x && b.x>c.x && c.x<640);
assert.ok(a.radius<b.radius && c.radius-b.radius>b.radius-a.radius);
assert.ok(app.tick(.79*ms).lines>100);
assert.ok(app.tick(.92*ms).ring>1);
app.tick(ms);assert.equal(app.dialog.style.opacity,'0');app.tick(ms+16);app.clean();
app.open('easy');app.clean();
app.open('notes');app.clean();
app.clickTab();assert.ok(app.dialog.open);
app.dialog.dispatchEvent(new Event('cancel'));app.clean();
app.clickTab();app.clean();
app.open('chapter15');app.dialog.dispatchEvent(new Event('click'));app.clean();
app.home();app.open('chapter15');app.home();app.tick(0);app.clean();
for(const layout of ['classic','shanshui']){
 app.dataset.layout=layout;app.home();app.open('easy');app.clean();
}
app.dataset.layout='orbit';
for(const [node,key] of [[app.pause,'checked'],[app.reduced,'matches'],[app.enabled,'checked']]){
 app.home();app.open('easy');assert.ok(app.dialog.open);
 node[key]=node!==app.enabled;change(node);app.clean();
 assert.ok(app.duration.disabled);
 app.home();app.open('easy');app.clean();
 node[key]=!node[key];change(node);
}
for(const [,speed] of speeds.matchAll(/value="([\d.]+)"/g)){
 app.duration.value=speed;change(app.duration);
 const mobile=setup(saved,true);
 assert.equal(mobile.duration.value,speed);
 mobile.open('chapter14');mobile.tick(0);mobile.tick(Number(speed)*500);
 assert.equal(mobile.dialog.style.opacity,'1');
 mobile.tick(Number(speed)*1000);assert.equal(mobile.dialog.style.opacity,'0');
 mobile.tick(Number(speed)*1000+16);mobile.clean();
}
console.log('PASS: Orbit entry motion, timing, persistence, tab navigation, skip, theme and motion guards.');

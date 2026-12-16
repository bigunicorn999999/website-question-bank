// Run with node scripts/test-orbit-history.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const scope=vm.createContext({});
vm.runInContext(read('orbit-history.js')+'\n'+read('universe.js'),scope);
assert.doesNotMatch(read('orbit.js')+read('orbit.css'),/simulated|lens-range/);
const library=read('library.js');
const records={a:{done:true},b:{done:true,reviewedOn:'2026-12-05'},c:{saved:true}};
scope.state=records;scope.localDateKey=()=>'2026-12-15';
vm.runInContext(library.slice(library.indexOf('function setReviewMark'),library.indexOf('function markReviewed(')),scope);
const totals=()=>Object.values(scope.orbitReviewCounts(['a','b','b','c'].map(id=>({id})),records,new Set(['2026-12-15'])));
assert.deepEqual(totals(),[2,0]);
scope.setReviewMark('b');scope.setReviewMark('b');assert.deepEqual(totals(),[2,1]);
scope.setReviewMark('c');assert.deepEqual(totals(),[3,2]);
scope.setReviewMark('c',false);assert.deepEqual(totals(),[2,1]);
assert.equal(scope.orbitGrowth(0),0);
for(let i=0;i<=5000;i++)assert.ok(scope.orbitGrowth(i+1)>scope.orbitGrowth(i));
const gradient={addColorStop(){}},handlers={},labels=[];
let lights=0,tiles=0,plasmaBakes=0,texture,frame,t=0,patchWrites=0,patch;
const ctx=new Proxy({
 createRadialGradient:()=>gradient,createLinearGradient:()=>gradient,
 clearRect(){labels.length=0;lights=0},measureText:s=>({width:s.length*7}),
 fillText(text,x,y){labels.push({text,x,y})},
 arc(x,y,r){assert.ok([x,y,r].every(Number.isFinite)&&r>0);if(this.fillStyle==='#ffffff')lights++},
 ellipse(x,y,a,b){assert.ok(a>0&&b>0)},
 drawImage(){tiles++}
},{get:(o,k)=>o[k]??(()=>{})});
for(let t=0;t<80;t+=.5){
 const a=scope.orbitRingFrame(t,0,0),b=scope.orbitRingFrame(t,0,1);
 assert.ok(Math.abs(b.angle-a.angle-Math.PI/2)<1e-10&&a.dir===-b.dir);
}
assert.ok(scope.orbitRingFrame(10,0,0).angle>3);
const tracks=Array.from({length:40},(_,i)=>scope.orbitLightPath(i));
for(const key of ['angle','radius','speed','tilt'])assert.ok(new Set(tracks.map(p=>p[key])).size>20);
assert.ok(tracks.some(p=>p.speed<0)&&tracks.some(p=>p.speed>0));
assert.ok(tracks.every(p=>p.radius*p.tilt>.21));
const quadrants=[0,0,0,0];
for(const p of tracks){
 const x=Math.cos(p.phase),y=p.tilt*Math.sin(p.phase);
 const a=Math.atan2(y,x)+p.angle+2*Math.PI;
 quadrants[Math.floor(a/(Math.PI/2))%4]++;
}
assert.ok(quadrants.every(n=>n>=5),'Initial light positions should surround the center');
assert.equal(scope.orbitLens(100,0,10,0,0),null);
const bent=scope.orbitLens(0,8,10,0,0);
assert.ok(Math.hypot(bent.x,bent.y)>10);
assert.notDeepEqual(scope.orbitLens(0,8,10,.5,0),bent);
scope.document={addEventListener(){},createElement:()=>({getContext:()=>({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 putImageData(image){
  if(image.data.length===320*320*4)plasmaBakes++;
  if(image.data.length===144*144*4){patchWrites++;patch=image.data}
  if(image.data.length>256*256*4)texture=image.data;
 }
})})};
const paint=scope.createOrbitHistory(ctx);
for(const [count,n] of [[0,0],[14,0],[15,1],[29,1],[30,2],[59,3],[60,4],[600,40]]){
 lights=0;paint('week',0,0,130,1,count,0);assert.equal(lights,n);
}
assert.equal(plasmaBakes,1);assert.ok(tiles>0);
tiles=0;paint('total',0,0,240,0,0,0);assert.equal(tiles,0);
paint('total',0,0,240,2,1,0);
assert.ok(tiles>0&&new Set(texture).size>180);
const baked=texture;
paint('total',0,0,240,4,5000,.7,[11,2]);assert.ok(texture===baked);
assert.ok(patchWrites>0&&patch.some(value=>value>0));
const patchBefore=patch.slice();
paint('total',0,0,240,4.04,5000,.7,[24,4]);
assert.ok(patch.some((value,i)=>value!==patchBefore[i]));
const lastWrite=patchWrites;
paint('total',0,0,240,5,5000,.7);
assert.equal(patchWrites,lastWrite);
const firstPalette=texture.slice();
paint('total',0,0,240,4,5000,0,null,false,['#49ffe3','#ffdc94','#47bbff']);
assert.ok(texture.some((value,i)=>value!==firstPalette[i]));
const canvas={style:{},clientWidth:1120,clientHeight:635,getContext:()=>ctx,
 addEventListener(name,fn){handlers[name]=fn},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0})};
Object.assign(scope,{devicePixelRatio:1,matchMedia:()=>({matches:true,addEventListener(){}}),
 ResizeObserver:class{observe(){}disconnect(){}},requestAnimationFrame(f){frame=f;return 1},cancelAnimationFrame(){frame=null}});
const ctl=new AbortController();
const map=scope.createUniverse(canvas,[],()=>{},()=>{},ctl.signal);
function draw(){for(let i=0;i<3&&frame;i++){const f=frame;frame=null;f(t+=32)}}
map.setHistory({week:30,total:0});draw();
assert.ok(labels.some(l=>l.text.includes('This week')));
assert.ok(labels.some(l=>l.text.includes('All time')));
const homeX=labels.find(l=>l.text.includes('All time')).x;
map.zoom(.37);draw();assert.ok(labels.some(l=>l.text.includes('All time')));
const minX=labels.find(l=>l.text.includes('All time')).x;
map.zoom(.2);draw();assert.equal(labels.find(l=>l.text.includes('All time')).x,minX);
map.fly(null);draw();
assert.equal(labels.find(l=>l.text.includes('All time')).x,homeX);
for(const {x,y} of labels)assert.ok(x>0&&x<1120&&y>0&&y<635);
const label=labels.find(l=>l.text.includes('All time'));
const event={pointerId:1,button:0,clientX:label.x,clientY:label.y};
handlers.pointerdown(event);handlers.pointerup(event);draw();
assert.equal(map.historyTarget,'total');
map.setHistory({week:60,total:332});draw();assert.ok(labels.some(l=>l.text.includes('332')));
assert.equal(frame,null);
// Leaving a close-up must never change live counts or regenerate the galaxy.
// Exercise wheel, keyboard/button zoom, hiding, recenter and paused frames.
for(const kind of ['total','week']){
 map.visit(kind);draw();
 handlers.wheel({clientX:555,clientY:300,deltaY:360,preventDefault(){}});draw();
 assert.equal(map.historyTarget,null);
 assert.ok(labels.some(l=>l.text.includes('332'))&&labels.some(l=>l.text.includes('60')));
 assert.equal(lights,4);
 map.visit(kind);draw();map.zoom(.76);draw();map.zoom(.76);draw();
 assert.equal(map.historyTarget,null);assert.equal(lights,4);
 map.zoom(.55);draw();assert.ok(labels.some(l=>l.text.includes('332')));assert.equal(lights,4);
 map.fly(null);draw();assert.equal(lights,4);
}
map.visit('total');draw();
map.setFigures(['total']);draw();
assert.equal(map.historyTarget,null);assert.ok(!labels.some(l=>l.text.includes('All time')));
map.setFigures(['total','week']);draw();assert.equal(map.historyTarget,null);assert.equal(labels.length,0);
map.setFigures([]);draw();assert.equal(labels.length,2);
map.fly(null);draw();assert.equal(map.historyTarget,null);
ctl.abort();
// Verify the real five-object home layout with zero and high review counts.
const systems=['first','second','daily'].map((figure,i)=>({
 figure,name:figure,color:'#aabbff',children:Array.from({length:i===2?2:5},(_,j)=>({
  name:'course '+j,color:'#ffeecc',children:[]
 }))
}));
const phone=new AbortController();
canvas.clientWidth=390;canvas.clientHeight=612;
const mobile=scope.createUniverse(canvas,systems,()=>{},()=>{},phone.signal);
for(const count of [0,5000]){
 mobile.setHistory({week:600,total:count});draw();
 const [week,total,first,second,daily]=['This week','All time','first','second','daily'].map(key=>labels.find(l=>l.text.startsWith(key)));
 assert.ok(first.y>Math.max(week.y,total.y)+23&&second.y>first.y&&daily.y>second.y);
}
mobile.fly(systems[0].children[1]);draw();
mobile.setFigures(['first','daily','week']);draw();
assert.equal(mobile.current,null);
assert.deepEqual(labels.map(l=>l.text.split(' ')[0]).sort(),['All','second']);
mobile.setFigures([]);draw();assert.equal(labels.length,5);
phone.abort();
// Verify real-history Time Lens timeline: chronological growth, weekly resets, legacy baseline, and no future dates.
const tlQuestions=Array.from({length:7},(_,i)=>({id:'tl'+i}));
const tlRecords={
 tl0:{done:true},
 tl1:{done:true,reviewedOn:'2026-12-02'},
 tl2:{done:true,reviewedOn:'2026-12-03'},
 tl3:{done:true,reviewedOn:'2026-12-10'},
 tl4:{done:true,reviewedOn:'2026-12-15'},
 tl5:{done:true,reviewedOn:'2099-01-01'}
};
const tl=scope.orbitHistoryTimeline(tlQuestions,tlRecords,'2026-12-15');
assert.equal(tl.hasHistory,true);
assert.equal(tl.frames[0].total,1);assert.equal(tl.frames[0].week,0);
assert.equal(tl.frames[1].total,2);assert.equal(tl.frames[1].week,1);
assert.equal(tl.frames[2].total,3);assert.equal(tl.frames[2].week,2);
assert.equal(tl.frames[3].total,4);assert.equal(tl.frames[3].week,1);
const tlLast=tl.frames[tl.frames.length-1];
assert.equal(tlLast.isLive,true);assert.equal(tlLast.date,'2026-12-15');
assert.equal(tlLast.total,5);assert.equal(tlLast.week,1);
assert.ok(tl.frames.every(f=>f.date<='2026-12-15')&&tl.weekIndices.length>=3);
console.log('PASS: unique reviews, continuous growth, weekly milestones, texture caching, home layout, visibility, palettes, zoom limits, focus and reduced motion');

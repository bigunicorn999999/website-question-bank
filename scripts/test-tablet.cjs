// Deterministic 12:25 frame scheduling and canvas workload checks.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
let frame,dialogOpen=false,modalChanged,resume,now=0,renders=0,lines=0,gradients=0;
const events={},gradient={addColorStop(){}};
const ctx=new Proxy({
 clearRect(){renders++},lineTo(){lines++},
 createLinearGradient(){gradients++;return gradient},
 createRadialGradient(){return gradient},
 measureText:s=>({width:s.length*7}),
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
},{get:(o,k)=>o[k]??(()=>{})});
const canvas={style:{},clientWidth:480,clientHeight:1000,getContext:()=>ctx,addEventListener(){}};
const scope=vm.createContext({
 document:{body:{},addEventListener(k,f){events[k]=f},querySelector:()=>dialogOpen?{}:null,
  createElement:()=>({getContext:()=>ctx})},
 devicePixelRatio:3,matchMedia:q=>({matches:q.includes('coarse'),addEventListener(){}}),
 ResizeObserver:class{observe(){}disconnect(){}},
 MutationObserver:class{constructor(f){modalChanged=f}observe(){}disconnect(){}},
 requestAnimationFrame(f){frame=f;return 1},cancelAnimationFrame(){frame=null},
 setTimeout(f){resume=f;return 1},clearTimeout(){resume=null}
});
vm.runInContext(read('orbit-history.js')+'\n'+read('universe.js'),scope);
const controller=new AbortController();
const systems=[5,5,2].map((count,i)=>({name:'Star '+i,color:'#90caff',
 children:Array.from({length:count},(_,j)=>({name:'Planet '+j,color:'#88ddff',
 children:[{name:'Review',color:'#ffaaff'}]}))}));
const map=scope.createUniverse(canvas,systems,()=>{},()=>{},controller.signal);
map.setHistory({total:0,week:0});
function tick(hz=144){now+=1000/hz;const fn=frame;frame=null;fn?.(now)}
tick();
console.log('480x1000 first frame: '+gradients+' linear gradients, '+lines+' line segments');
assert(gradients<150&&lines<7000);
const start=renders;
for(let i=0;i<144;i++)tick();
assert.equal(renders-start,72);
const fullPixels=canvas.width*canvas.height;
for(let i=0;i<24;i++)tick(24);
assert(canvas.width*canvas.height<fullPixels,'Sustained slow frames must reduce canvas load');
map.update('full',false);tick();
events.scroll();tick();assert(!frame);
resume();tick();assert(frame);
dialogOpen=true;modalChanged();assert(!frame);
dialogOpen=false;modalChanged();tick();assert(frame);
map.update('off',false);tick();assert(!frame);
controller.abort();
console.log('PASS: tablet pacing, scroll pause, dialog pause, resume and shutdown');

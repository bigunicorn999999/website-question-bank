// Run from any directory with node scripts/test-orbit-visuals.cjs.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=read('index.html'),settings=read('themes.js');
const storage=new Map([['study-ui-layout','orbit']]);
function load(){
 const controls=new Map();
 const element=()=>({
  dataset:{},parentElement:{},style:{setProperty(){}},prepend(...elements){this.children=elements},setAttribute(){},
  querySelector:()=>element(),querySelectorAll:()=>[],addEventListener(){}
 });
 function querySelector(key){
  if(!controls.has(key))controls.set(key,element());
  return controls.get(key);
 }
 const root=element();
 for(const id of ['orbit-finish','space-backdrop']){
  const select=querySelector('#'+id);
  const markup=html.split('<select id="'+id+'">')[1].split('</select>')[0];
  const values=[...markup.matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(values,id==='orbit-finish'?['instrument','glass','liquid','minimal']:['plain-stars','meteor-shower','nebula','nebula-shower']);
  let value;
  Object.defineProperty(select,'value',{set:v=>value=values.includes(v)?v:'',get:()=>value});
 }
 let mounted;
 const env={
  document:{documentElement:root,body:{classList:{contains:key=>key==='home-view'}},
   querySelector,createElement:element,getElementById:querySelector,addEventListener(){},dispatchEvent(){}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  orbitPalettes:{default:{stars:['#ffeedd']}},CustomEvent:class{},
  mountOrbit(options){mounted=options},mountShanshui(){}
 };
 vm.runInNewContext(read('orbit-history.js')+'\n'+settings,env);
 return {mounted,immersion:querySelector('#immersion'),figures:querySelector('#orbit-options').children[1],root:root.dataset,reading:querySelector('#orbit-reading'),finish:querySelector('#orbit-finish'),slider:querySelector('#glass-strength'),sky:querySelector('#space-backdrop')};
}
assert.equal(load().root.orbitFinish,'instrument');
const {figures}=load();
figures.onchange({target:{dataset:{figure:'second'},checked:false}});
figures.onchange({target:{dataset:{jet:'2'},value:'#abcdef'}});
assert.deepEqual([...load().mounted.excluded],['second']);
assert.equal(load().mounted.galaxyColors[2],'#abcdef');
figures.onclick({target:{closest:()=>({dataset:{galaxy:'orchid'}})}});
assert.equal(load().mounted.galaxyColors[0],'#b384ff');
figures.onchange({target:{dataset:{figure:'second'},checked:true}});
assert.equal(load().mounted.excluded.length,0);
for(const mode of ['light','dark']){
 const {reading,immersion}=load();
 reading.value=mode;reading.onchange();
 assert.equal(load().reading.value,mode);
 assert.equal(immersion.disabled,mode==='light');
 assert.equal(load().immersion.disabled,mode==='light');
 assert.equal(load().root.mode,'dark');
}
for(const choice of ['glass','liquid','minimal','instrument']){
 const {finish}=load();
 finish.value=choice;finish.onchange();
 const {root,slider}=load();
 assert.equal(root.orbitFinish,choice);
 assert.equal(slider.parentElement.hidden,!['glass','liquid'].includes(choice));
 assert.equal(slider.disabled,!['glass','liquid'].includes(choice));
}
for(const choice of ['pure-stars','twilight','meteor-shower','nebula','nebula-shower']){
 storage.set('study-ui-space-backdrop',choice);
 const expected=['pure-stars','twilight'].includes(choice)?'plain-stars':choice;
 assert.equal(load().sky.value,expected);
 assert.equal(storage.get('study-ui-space-backdrop'),expected);
}

// Use a real RGBA buffer so missing texture data cannot pass as a valid draw.
const renderer={document:{createElement(){
 const tile={getContext:()=>({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:image=>tile.data=image.data
 })};
 return tile;
}}};
vm.runInNewContext(read('universe.js'),renderer);
function surface(level,index){
 const {width,data}=renderer.orbitSurface({level,color:'#88bbff'},index);
 assert.equal(data[3],0);
 const center=4*(width*width/2+width/2);
 assert.equal(data[center+3],255);
 assert.ok(new Set(data.slice(center,center+width)).size>32);
 return data;
}
assert.deepEqual(surface(0,0),surface(0,0));
assert.notDeepEqual(surface(1,0),surface(1,1));
assert.equal(renderer.orbitInk('#000000'),'#b5b5b5');
const corona=renderer.orbitCorona();
corona.tint('#8ecaff');
const opacity=corona.data.filter((_,i)=>i%4===3);
assert.ok(new Set(opacity).size>100,'The corona should have smooth translucent edges');
assert.deepEqual(opacity,opacity.slice().reverse(),'Opposite sides of the quiet corona should balance');
const tile=renderer.orbitSurface({level:1,color:'#88bbff'},1);
const original=tile.data.slice();
tile.tint('#ff0000');assert.notDeepEqual(tile.data,original);
tile.tint('#88bbff');assert.deepEqual(tile.data,original);
console.log('PASS: panel defaults, saved styles, legacy sky migration and procedural textures.');

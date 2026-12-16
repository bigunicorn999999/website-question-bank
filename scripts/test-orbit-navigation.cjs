const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const context={
 escapeHtml:String,matchMedia:()=>({matches:true}),ResizeObserver:class{observe(){}disconnect(){}},
 requestAnimationFrame:()=>1,cancelAnimationFrame(){},
 document:{body:{classList:{contains:()=>false}},querySelector:()=>({options:[]})}
};
vm.runInNewContext(read('orbit.js'),context);
const charts=new Set();
for(let i=0;i<12;i++){
 const chart=context.orbitConstellation(i);
 assert.match(chart,/<polyline points=/);
 assert.doesNotMatch(chart,/NaN|undefined/);
 charts.add(chart.match(/<span>(.+)<\/span>/)[1]);
}
assert.equal(charts.size,12);
assert.doesNotMatch(read('library.js'),/data-cal-nav="0"/);

const semester={name:'Semester',level:0,key:0,children:[]};
const flat=[semester];
for(let i=0;i<8;i++){
 const course={name:'Course '+i,parent:semester,level:1,key:flat.length,children:[]};
 semester.children.push(course);flat.push(course);
 const review={name:'Review '+i,parent:course,level:2,key:flat.length};
 course.children.push(review);flat.push(review);
}
const rows=flat.map(n=>({
 dataset:{node:String(n.key)},style:{setProperty(k,v){this[k]=v}},nextElementSibling:{hidden:false},
 setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},toggleAttribute(k,v){this[k]=v}
}));
const scroll={
 clientHeight:0,parentElement:{querySelector:()=>null},addEventListener(){},querySelector:()=>null,
 querySelectorAll:selector=>selector==='.arc-item'?rows:[]
};
const controller=new AbortController();
let allClosed=false;
const nav=context.createCrescentNav(scroll,[semester],flat,controller.signal,(_,empty)=>allClosed=empty);
nav.render(null);
const phases=Array.from(scroll.innerHTML.matchAll(/<svg class="lunar".*?<\/svg>/gs),m=>m[0]);
assert.equal(phases.length,9);
assert.ok(phases.every(phase=>/^<svg [^>]+>\s*<path [^>]*fill="#fff"\/>\s*<\/svg>$/.test(phase)));
assert.equal(new Set(phases.slice(1,7)).size,6);
assert.ok(phases.slice(1).every(phase=>phase!==phases[0]));
assert.equal(phases[7],phases[1]);
assert.equal(phases[8],phases[2]);
assert.ok(rows.every(row=>row.style['--orb']==='#f7f9ff'));
nav.toggle(semester);
assert.ok(allClosed&&rows[0].nextElementSibling.inert&&rows[0].nextElementSibling.hidden);
nav.render(flat[2],true);
assert.equal(rows[2]['aria-current'],'page');
assert.equal(rows[0]['aria-expanded'],'true');
assert.equal(rows[1]['aria-expanded'],'true');
assert.equal(rows[0].nextElementSibling.inert,false);
nav.toggle(flat[1]);
assert.equal(allClosed,false);
controller.abort();
console.log('PASS: monthly charts, moon phase sequence, reading tree, folder state and collapse callback.');

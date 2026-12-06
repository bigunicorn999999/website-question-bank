const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),d=require('../data.json'),katex=require('../vendor/katex/katex.min.js');
const qs=d.questions.filter(q=>q.review==='chem-final'&&q.practiceSet==='chem-final-source'),gs=d.guides.filter(g=>g.review==='chem-final');
assert.equal(qs.length,50);assert.equal(gs.length,8);assert.equal(new Set(d.questions.map(q=>q.id)).size,d.questions.length);
const keys='A D B B A C D C B B C B A D A B A C A D C C C D B C B C B D C C A C D A C D A D B B D A D C B C C B'.split(' ');
for(let n=1;n<=50;n++){
 const q=qs.find(q=>q.sourceQuestion===n);assert(q,'missing '+n);assert(q.body.length&&q.title&&q.answer.blocks.length===2);assert.deepEqual(q.correctChoices,[keys[n-1].charCodeAt(0)-65]);assert.equal(q.choices.length,n===44?5:4);assert(q.choices.every(c=>c.trim()));assert(gs.some(g=>g.section===q.section));
 if(q.figure)assert(fs.statSync(path.join(root,q.figure)).size>1000);
 for(const m of JSON.stringify(q).replaceAll('\\\\','\\').matchAll(/\\\((.*?)\\\)/g))katex.renderToString(m[1],{throwOnError:true,strict:'ignore'});
 for(const b of q.body)if(b.math)katex.renderToString(b.math,{throwOnError:true,strict:'ignore'});
}
assert.equal(qs.filter(q=>q.figure).length,3);
const before=JSON.parse(cp.execFileSync('git',['show','HEAD:data.json'],{cwd:root,encoding:'utf8',maxBuffer:20*1024*1024}));
// Final Review EPIC reuses items by adding an `extraReviews` tag; that tag is not a content change.
const untagged=x=>{if(!x)return x;const {extraReviews,...rest}=x;return rest};
for(const q of before.questions.filter(q=>q.review!=='chem-final'))assert.deepEqual(untagged(d.questions.find(x=>x.id===q.id)),untagged(q),'changed existing '+q.id);
before.guides.forEach((g,i)=>assert.deepEqual(untagged(d.guides[i]),untagged(g),'changed existing guide '+i));
assert(Math.abs((83.7659-.4530*84.4031)/.5470-83.2382)<1e-5);
assert(Math.abs((3*.01*.3+2*.04*.1)/.05-.340)<1e-10);
assert(Math.abs(1/(1/373.15-8.314/40700*Math.log(253/760))-273.15-71.1)<.1);
assert(Math.abs((120*4.18*75-50*2.09*20-50*334)/(170*4.18)-26.5)<.01);
assert(Math.abs(4*213.8+6*188.8-2*229.2-7*205.2-93.2)<1e-9);
assert(Math.abs(Math.exp(180000/8.314*(1/350-1/380))-132)<.2);
assert(Math.abs(-8.314*298*Math.log(6.8e-4)/1000-18.1)<.1);
assert(Math.abs(.24**2/(.48*.54**3)-.76)<.01);
console.log('PASS: all 50 source questions and keys, 8 matched guides, 3 figures, math rendering, independent calculations, and preserved existing content.');


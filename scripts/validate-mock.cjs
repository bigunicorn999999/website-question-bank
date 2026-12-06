// Validate CHEM 107 · MOCK EXAM (review id chem-mock-final). Run: node scripts/validate-mock.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),d=JSON.parse(fs.readFileSync(path.join(root,'data.json'),'utf8'));
const katex=require(path.join(root,'vendor/katex/katex.min.js'));
const MOCK='chem-mock-final',review=d.reviews.find(r=>r.id===MOCK);assert(review,'MOCK EXAM review missing');
assert.equal(review.title,'MOCK EXAM');assert.equal(review.course,'CHEM 107');assert.equal(review.sortTopics,true);
const qs=d.questions.filter(q=>q.review===MOCK),byN=new Map(qs.map(q=>[q.sourceQuestion,q]));
const id=n=>'CHEM-MF-'+String(n).padStart(2,'0');

// ---- the 45 questions, in exam order
assert.equal(qs.length,45);
assert.deepEqual(review.questionOrder,Array.from({length:45},(_,i)=>id(i+1)),'exam order');
for(let n=1;n<=45;n++){const q=byN.get(n);assert(q,'Q'+n);assert.equal(q.id,id(n))}
assert.equal(d.questions.filter(q=>(q.extraReviews||[]).includes(MOCK)).length,0,'MOCK EXAM owns its questions; nothing else is tagged in');

// ---- keys: highlighted answers on the professor's mock final key
const KEY='B B A D B A B C B D B C D D B B C D B A D D C D C B C D A C C B B A C C B A B C C C C D D'.split(' ');
for(const q of qs)assert.equal(q.correctChoices.length===1&&q.correctChoices[0],KEY[q.sourceQuestion-1].charCodeAt(0)-65,'key Q'+q.sourceQuestion);

// ---- schema
const perChapter={};
for(const q of qs){
 const t=q.id;assert(/^CHEM (\d|1[0-2])$/.test(q.section)&&d.topics[q.section],t+' section');perChapter[q.section]=(perChapter[q.section]||0)+1;
 assert.equal(q.kind,'mcq');assert.equal(q.source,'Mock final exam');assert.equal(q.practiceSet,'chem-mock-source');assert.equal(q.choiceVersion,'chem-mock-2026-12-06');
 assert(typeof q.title==='string'&&q.title.trim(),t+' title');
 assert(Array.isArray(q.body)&&q.body.length&&q.body.every(b=>typeof b==='string'?b.trim():typeof b?.math==='string'),t+' body');
 assert(q.choices.length===4&&new Set(q.choices).size===4&&q.choices.every(c=>c.trim()),t+' choices');
 const ci=q.correctChoices[0],lead=String.fromCharCode(65+ci)+'. '+q.choices[ci];
 assert.equal(q.answer.blocks.length,2);assert.equal(q.answer.blocks[0],lead,t+' key line');assert(q.answer.blocks[1].length>60,t+' worked answer');
 assert.equal(q.answer.text,lead+'\n\n'+q.answer.blocks[1],t+' answer text');
 const why=Object.keys(q.choiceRationale||{}).map(Number).sort();
 assert.deepEqual(why,[0,1,2,3].filter(i=>i!==ci),t+' a reason for every wrong choice and none for the key');
 assert(Object.values(q.choiceRationale).every(s=>s.trim().length>15),t+' rationale text');
 const shown=q.body.map(b=>typeof b==='string'?b:b.math).join(' ');
 assert(!/\bWhy:|\banswer is\b|\bUIN\b|Name _/i.test(shown),t+' leak');
 assert(!/-\d/.test(q.choices.join(' ').replace(/\\\([\s\S]*?\\\)/g,'')),t+' ASCII minus in a choice (outside math)');
}
for(let c=1;c<=12;c++)assert(perChapter['CHEM '+c]>0,'chapter '+c);

// ---- figures: crops only, no PDFs or answer-sheet pages in the repo
const figs=qs.filter(q=>q.figure).map(q=>q.sourceQuestion);assert.deepEqual(figs,[2,11,39]);
for(const q of qs.filter(q=>q.figure)){const p=path.join(root,q.figure);assert(fs.existsSync(p),q.figure);assert.equal(fs.readFileSync(p).subarray(1,4).toString(),'PNG');assert(q.figureAlt.length>60,q.id+' alt')}
assert.deepEqual(fs.readdirSync(path.join(root,'figures/chem-mock')).sort(),['q02.png','q11.png','q39.png']);
const pdfs=[];const scan=dir=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.name.startsWith('.')||e.name==='node_modules')continue;const p=path.join(dir,e.name);if(e.isDirectory())scan(p);else if(/mock/i.test(e.name)&&/\.pdf$/i.test(e.name))pdfs.push(p)}};
scan(root);assert.deepEqual(pdfs,[],'mock exam PDFs must not be in the site');

// ---- math renders
let formulas=0;
const walk=v=>{if(typeof v==='string'){for(const m of v.matchAll(/\\\(([\s\S]*?)\\\)/g)){katex.renderToString(m[1],{throwOnError:true,strict:'ignore'});formulas++}}
 else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object'){if(typeof v.math==='string'){katex.renderToString(v.math,{throwOnError:true,strict:'ignore',displayMode:true});formulas++}else Object.values(v).forEach(walk)}};
walk(qs);

// ---- independent recomputation of the numerical keys (JS, separate from the Python build)
const ans=n=>{const q=byN.get(n);return q.choices[q.correctChoices[0]]},has=(n,t)=>assert(ans(n).includes(t),`Q${n}: expected "${t}" in "${ans(n)}"`);
const R=8.314,RA=0.0821,NA=6.022e23,num=s=>Number(s.replace(/−/g,'-').replace(/[^\d.eE+-]/g,''));
const near=(n,x,rel=0.005)=>{const v=num(ans(n));assert(Math.abs(v-x)<=rel*Math.abs(x),`Q${n}: ${ans(n)} vs ${x}`)};
near(1,(15*4.184*95+15*2260+15*2.03*5)/1000);
near(3,-2440/2+1184/2+234);
assert.equal(ans(8),'100 g C₂H₄');assert(24.0214/28.0532>12.0107/16.0425);
has(9,'79, 118, 78');
near(14,12.0/44*-2220);
has(15,'4.08 × 10⁻⁶');assert(Math.abs(6.63e-34*3e8/4.88e-20/1e-6-4.08)<0.005);
near(17,(53.3*.444*(85.58-19.68)-75*4.184*(19.68-16.95))/(19.68-16.95));
near(18,45/100.09*RA*800/(645/760));
near(19,13.7*.129/.135);
near(20,Math.min(29.3/208.2373*5,9.14/18.0152*5/4)*36.4606);
near(21,2*4.76/105.99/.05);
has(22,'MnS');
has(23,'2.65 × 10²³');assert.equal((19.1/(54.938049+2*15.9994)*2*NA/1e23).toFixed(2),'2.65');
has(26,'T > 979');assert.equal(Math.round(((-110.5-241.8)+393.5)*1000/((197.7+188.8)-(213.7+130.7))),979);
near(27,(24.305-.7899*23.985-.1*24.986)/.1101);
near(29,1.57/(2.5/267.21*223.2)*100);
near(33,R*Math.log(16/5.5)/(1/288.15-1/298.15)/1000,0.01);
near(34,40/3);
{const x=(200-196.3)/2;near(35,(50+x)*(50+3*x)**3/196.3**2,0.002)}
has(36,'6.35 × 10⁻⁴');assert(Math.abs(1.5*4.23e-4/1e-4-6.35)<0.006);
has(37,'1.1 × 10⁻⁷');assert(Math.abs(5.7e-6**2/2.9e-4/1e-7-1.1)<0.05);
near(40,(-587.4+38.77)/4,0.001);
has(41,'w = −64 J');assert(-32-(-64)>0&&-54-41<0&&-32-(-17)<0);
{const tf=c=>(10*c*75+100*4.184*15)/(10*c+100*4.184);assert(tf(.385)>tf(.130));has(42,'copper')}
has(44,'62 kJ');

console.log(`PASS: MOCK EXAM · ${qs.length} questions in exam order; keys match the professor's key; per chapter ${JSON.stringify(perChapter)}; `+
 `worked answer and wrong-choice reasons on every question; ${formulas} formulas render; 3 cropped figures, no PDFs; independent numerical checks.`);

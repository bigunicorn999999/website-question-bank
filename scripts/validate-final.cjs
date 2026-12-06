// Validate CHEM 107 · Final Review EPIC (review id chem-final-epic). Run: node scripts/validate-final.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),d=JSON.parse(fs.readFileSync(path.join(root,'data.json'),'utf8'));
const katex=require(path.join(root,'vendor/katex/katex.min.js'));
const EPIC='chem-final-epic',review=d.reviews.find(r=>r.id===EPIC);assert(review,'EPIC review missing');
assert.equal(review.title,'Final Review EPIC');assert.equal(review.course,'CHEM 107');
const inEpic=x=>x.review===EPIC||(x.extraReviews||[]).includes(EPIC);
const qs=d.questions.filter(inEpic),byId=new Map(d.questions.map(q=>[q.id,q]));
assert.equal(new Set(d.questions.map(q=>q.id)).size,d.questions.length,'duplicate question ids');

// ---- sets and counts
const SETS={'final-professor':q=>q.practiceSet==='chem-final-source','final-mock':q=>q.review==='chem-mock-final','final-past-exams':q=>q.review==='chem-1-5'||q.review==='chem-6-8','chem-final-notes':q=>q.practiceSet==='chem-final-notes','final-hard':q=>q.review==='chem-final-hard','final-new':q=>q.practiceSet==='final-new','final-gap':q=>q.practiceSet==='final-gap'};
const expected={'final-professor':50,'final-mock':45,'final-past-exams':40,'chem-final-notes':16,'final-hard':121,'final-new':66,'final-gap':44};
for(const [k,n] of Object.entries(expected))assert.equal(qs.filter(SETS[k]).length,n,k);
assert.equal(qs.length,382);for(const q of qs)assert.equal(Object.values(SETS).filter(f=>f(q)).length,1,'set membership '+q.id);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const [k,n] of Object.entries(expected))if(k!=='chem-final-notes')assert(new RegExp(`<option value="${k}" data-chem-epic hidden>[^<]* · ${n}</option>`).test(html),'index.html label '+k);
assert(html.includes('<select id="chem-family" aria-label="Filter by concept" multiple hidden>'));
assert(/library\.js\?v=chem-mock-exam-2026-12-06/.test(html),'library.js cache-buster');

// ---- reuse is by tag only; new items are owned by EPIC
const owned=qs.filter(q=>q.review===EPIC),tagged=d.questions.filter(q=>(q.extraReviews||[]).includes(EPIC));
assert.equal(owned.length,110);assert.equal(tagged.length,272);
assert(tagged.every(q=>['chem-final','chem-1-5','chem-6-8','chem-final-hard','chem-mock-final'].includes(q.review)));
for(const r of ['chem-final','chem-1-5','chem-6-8','chem-final-hard','chem-mock-final'])assert(d.questions.filter(q=>q.review===r).every(q=>q.extraReviews?.includes(EPIC)),r+' fully reused');

// ---- schema of the new questions
const topics=d.topics;
for(const q of owned){
 assert(/^F[NG]-\d\d[AB]?$/.test(q.id),q.id);assert.equal(q.practiceSet,q.id.startsWith('FN-')?'final-new':'final-gap',q.id);
 assert(/^CHEM (\d|1[0-2])$/.test(q.section)&&topics[q.section],q.id);
 for(const k of ['title','familyTitle','source','difficulty'])assert(typeof q[k]==='string'&&q[k].trim(),q.id+' '+k);
 assert.equal(q.kind,'mcq');assert.equal(q.multiple,false);assert.equal(q.choiceVersion,'final-2026-12');assert(/^F[FE]\d\d$/.test(q.family),q.id);
 assert(Array.isArray(q.body)&&q.body.length&&q.body.every(b=>typeof b==='string'&&b.trim()),q.id+' body');
 assert(q.choices.length>=4&&q.choices.length<=5&&new Set(q.choices).size===q.choices.length&&q.choices.every(c=>c.trim()),q.id+' choices');
 assert.equal(q.correctChoices.length,1);const ci=q.correctChoices[0];assert(Number.isInteger(ci)&&ci>=0&&ci<q.choices.length,q.id);
 assert.equal(q.answer.blocks.length,2);assert.equal(q.answer.blocks[0],String.fromCharCode(65+ci)+'. '+q.choices[ci],q.id+' key line');
 assert(q.answer.blocks[1].startsWith('Why: ')&&q.answer.blocks[1].length>30,q.id+' why');
 for(const [k,t] of Object.entries(q.choiceRationale||{})){const i=Number(k);assert(Number.isInteger(i)&&i>=0&&i<q.choices.length&&i!==ci,q.id+' rationale index');assert(t.trim())}
 // No answer leaks into what the student sees before answering.
 const shown=q.body.join(' ');assert(!/\bWhy:|\banswer is\b/i.test(shown),q.id+' leak');
 if(q.choices[ci].length>=8)assert(!shown.includes(q.choices[ci]),q.id+' correct choice text appears in the body');
}
const letters={};for(const q of owned){const l=String.fromCharCode(65+q.correctChoices[0]);letters[l]=(letters[l]||0)+1}
assert(Object.values(letters).every(n=>n>=0.15*owned.length),'answer letters skewed '+JSON.stringify(letters));

// ---- families, chapters and order
const fam=new Map();for(const f of review.families)for(const id of f.questionIds){assert(!fam.has(id),'two families '+id);fam.set(id,f.id)}
assert.equal(fam.size,qs.length);for(const q of qs)assert(fam.has(q.id),'no family '+q.id);
for(const q of owned)assert.equal(fam.get(q.id),q.family,q.id);
for(let n=1;n<=50;n++){const f=review.families.find(f=>f.id===`FF${String(n).padStart(2,'0')}`);assert(f&&f.questionIds.includes(`CHEM-F-${String(n).padStart(2,'0')}`),'FF'+n);assert(f.title.startsWith(`Q${n} · `))}
const sectionOf=q=>review.sectionOverrides[q.id]||q.section;
for(const [id,s] of Object.entries(review.sectionOverrides)){assert(byId.has(id),id);assert(/^CHEM (\d|1[0-2])$/.test(s))}
assert(qs.every(q=>/^CHEM (\d|1[0-2])$/.test(sectionOf(q))),'every EPIC question files under a chapter');
assert.deepEqual([...review.questionOrder].sort(),qs.map(q=>q.id).sort(),'questionOrder is a permutation');
const ch=q=>Number(sectionOf(q).split(' ')[1]);
for(let i=1;i<review.questionOrder.length;i++)assert(ch(byId.get(review.questionOrder[i-1]))<=ch(byId.get(review.questionOrder[i])),'order by chapter');
const perChapter={};for(const q of qs)perChapter[ch(q)]=(perChapter[ch(q)]||0)+1;
for(let c=1;c<=12;c++)assert(perChapter[c]>0,'chapter '+c);
assert(qs.filter(q=>q.review===EPIC&&ch(q)>=9).length>=0.6*44,'gap and variants weighted to Ch 9-12');

// ---- keys of the reused sources (professor key sheet; yellow highlights on the exam keys)
const prof='A D B B A C D C B B C B A D A B A C A D C C C D B C B C B D C C A C D A C D A D B B D A D C B C C B'.split(' ');
for(let n=1;n<=50;n++)assert.equal(byId.get(`CHEM-F-${String(n).padStart(2,'0')}`).correctChoices[0],prof[n-1].charCodeAt(0)-65,'professor Q'+n);
const exam1='B A C A B D C C C A D A B C A C B C D A'.split(' '),exam2='D B D C D B C B B D C C A A B B A C A C'.split(' ');
for(const [rid,key] of [['chem-1-5',exam1],['chem-6-8',exam2]])for(const q of d.questions.filter(q=>q.review===rid))assert.equal(q.correctChoices[0],key[q.sourceQuestion-1].charCodeAt(0)-65,rid+' Q'+q.sourceQuestion);

// ---- figures and math
for(const q of qs.filter(q=>q.figure)){const p=path.join(root,q.figure);assert(fs.existsSync(p),q.figure);assert(q.figureAlt&&q.figureAlt.length>20,q.id+' alt');
 const b=fs.readFileSync(p);if(q.figure.endsWith('.png'))assert.equal(b.subarray(1,4).toString(),'PNG');else assert(b.toString().includes('<svg'))}
let formulas=0;const walk=v=>{if(typeof v==='string'){for(const m of v.matchAll(/\\\(([\s\S]*?)\\\)/g)){katex.renderToString(m[1],{throwOnError:true,strict:'ignore'});formulas++}}else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')Object.values(v).forEach(walk)};
walk(owned);const guides=d.guides.filter(inEpic);walk(guides.filter(g=>g.review===EPIC));
assert.deepEqual([...new Set(guides.map(g=>g.section))].sort((a,b)=>a.split(' ')[1]-b.split(' ')[1]),Array.from({length:12},(_,i)=>`CHEM ${i+1}`),'a guide for every chapter');

// ---- independent recomputation of numerical answers (JS, separate from the Python build)
const ans=id=>{const q=byId.get(id);return q.choices[q.correctChoices[0]]},has=(id,t)=>assert(ans(id).includes(t),`${id}: expected "${t}" in "${ans(id)}"`);
const R=8.314,RA=0.0821,f=(x,n)=>x.toPrecision(n);
has('FN-02A',(27.9769*.9223+28.9765*.0467+29.9738*(1-.9223-.0467)).toFixed(2));
has('FN-04A',Math.cbrt(2.5*26.98/2.7).toFixed(2));
has('FN-08A',(0.015/0.35*1000).toFixed(1));
has('FN-10A',(2*0.5*18.02).toFixed(1));
has('FN-10B',(28-(5/2.016/3)*28.02).toFixed(2)+' g of N₂');
has('FN-11A',(25/100.09*56.08*.85).toFixed(1));
has('FN-12A',(0.25/(0.0278*0.1/2)).toFixed(1));
has('FN-13A',((1520/760)*12/(RA*298.15)*32).toFixed(1));
has('FN-14B',(0.5/((745/760)*0.25/(RA*373.15))).toFixed(1));
has('FN-15A',(10/44.1*5*RA*298).toFixed(1));
has('FN-16A',Math.sqrt(32/4.003).toFixed(2));
has('FN-29A',(760*Math.exp(-38600/R*(1/298.15-1/351.45))).toFixed(1));
has('FN-30A',((50*.449*150+100*4.184*20)/(50*.449+100*4.184)).toFixed(1));
has('FN-30B',(60*4.184*3.4/(22*72.6)).toFixed(3));
has('FN-31A',String(Math.round(200*4.18*60/334)));
has('FN-32B',((36*2.09*10+36*334+36*4.18*25)/1000).toFixed(1));
has('FN-33A','−110.5');has('FN-34A','−808');has('FN-35A',(10/32*180.6).toFixed(1)+' kJ absorbed');
has('FN-36A','−277.6');has('FN-37A','−326.6');has('FN-39A','+'+(44-298*.1189).toFixed(2));
has('FN-43A',(R*Math.log(2)/(1/300-1/310)/1000).toFixed(1));
has('FN-44A',(100*Math.exp(-.0462*40)).toFixed(1)+'%');
has('FN-47A',(100*((-1.8e-5+Math.sqrt(1.8e-5**2+4*1.8e-5*.1))/2)/.1).toFixed(1)+'%');
has('FN-48A',f(Math.exp(20000/(R*298))/1e3,3)+' × 10³');
has('FN-50A',(.78**2/(.5-.39)**2).toFixed(1));
has('FG-02',(32*1.609/3.785).toFixed(1));has('FG-06',(2*14.007/80.043*100).toFixed(1)+'%');
has('FG-07',(0.0045*143.32).toFixed(3));has('FG-08',(32/.791**2).toFixed(1));
has('FG-09',(0.5/(4/4.003+0.5)*3).toFixed(2));has('FG-14','−'+(100*4.18*6.7/.05/1000).toFixed(1));
has('FG-17',String(Math.round(10/26.98/4*3352)));has('FG-19','+'+Math.round(120000/298-250));
has('FG-23','+'+Math.round(40700/373.15));has('FG-24','−514.4');has('FG-28',String(Math.round((0.8-0.2)/0.005))+' s');
has('FG-37',(280/(RA*1000)).toFixed(2));has('FG-39',(4.73+R*298*Math.log(0.02)/1000).toFixed(2).replace('-','−'));
has('FG-42','8.8 × 10⁻¹²');has('FG-43','1.9 × 10⁻³');
// Choices that depend on a comparison
const pick=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0][0];
assert.equal(ans('FN-03A'),'17.0 g of C₂H₆');assert.equal(pick({'17.0 g of C₂H₆':6*17/30.07,'25.0 g of H₂O':2*25/18.02,'0.750 mol of NH₃':2.25,'CH4':4*4.5e23/6.022e23}),'17.0 g of C₂H₆');
assert.equal(ans('FN-16B'),'Ar at 1200 K');assert.equal(pick({'Ar at 1200 K':1200/39.95,'He':100/4.003,'N2':600/28.02,'H2':40/2.016}),'Ar at 1200 K');
assert.equal(ans('FN-14A'),'Ar');assert(Math.abs(1.78*RA*273.15-39.95)<0.2);
assert(ans('FN-45A').startsWith('Ag₂CrO₄, s ≈ 6.5'));assert(Math.cbrt(1.1e-12/4)>Math.sqrt(1.8e-10));

const sets=Object.fromEntries(Object.keys(expected).map(k=>[k,qs.filter(SETS[k]).length]));
console.log(`PASS: Final Review EPIC · ${qs.length} questions ${JSON.stringify(sets)}; per chapter ${JSON.stringify(perChapter)}; `+
 `110 new MCQs schema-checked; ${review.families.length} families; professor and exam keys; ${formulas} formulas; ${Object.keys(letters).length} answer letters ${JSON.stringify(letters)}; independent numerical checks.`);

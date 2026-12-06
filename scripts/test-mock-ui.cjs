// UI test for CHEM 107 · MOCK EXAM, using the harness from test-final-ui.cjs: runs the real
// library.js in a simulated DOM. Run: node scripts/test-mock-ui.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'data.json'),'utf8')),els=new Map(),saved={};
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const MOCK='chem-mock-final',EPIC='chem-final-epic',mockQs=data.questions.filter(q=>q.review===MOCK);
const statusOptions=[...html.match(/<select id="status"[^>]*>([\s\S]*?)<\/select>/)[1].matchAll(/<option value="([^"]*)"([^>]*)>([^<]*)<\/option>/g)]
 .map(([,value,attrs,text])=>({value,text,textContent:text,selected:value==='all',hidden:/\bhidden\b/.test(attrs),dataset:Object.fromEntries([...attrs.matchAll(/data-([a-z0-9-]+)/g)].map(m=>[m[1],'']))}));
const element=()=>{const el={textContent:'',hidden:false,style:{},dataset:{},options:[],parentElement:{hidden:false},classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},after(){},closest(){return null},matches(){return false},querySelector(){return null},querySelectorAll(){return []},add(o){this.options.push(o)},focus(){},select(){},showModal(){},close(){},remove(){}};
 let inner='';Object.defineProperty(el,'innerHTML',{get(){return inner},set(v){inner=v;if(/^<option/.test(v))el.options=[{value:'',text:'',selected:false}]}});
 Object.defineProperty(el,'selectedOptions',{get(){return this.options.filter(o=>o.selected)}});
 Object.defineProperty(el,'value',{get(){return this._value??this.options.find(o=>o.selected)?.value??''},set(v){this._value=v;for(const o of this.options)o.selected=(o.value===v)}});return el};
const get=s=>{
 const opt=s.match(/^#status option\[value="([^"]+)"\]$/);if(opt)return statusOptions.find(o=>o.value===opt[1])||element();
 if(!els.has(s)){const el=element();if(s==='#status')el.options=statusOptions;els.set(s,el)}return els.get(s)};
const nav=['questions','guides','answers','saved'].map(tab=>Object.assign(element(),{dataset:{tab}}));
// The two formula sheets in index.html: Exam 1–2 (midterm) and final.
const sheets=['midterm','final'].map(scope=>Object.assign(element(),{dataset:{formulaScope:scope},open:false}));
const all=s=>s==='[data-tab]'?nav:s==='#status option[data-chem-epic]'?statusOptions.filter(o=>'chem-epic' in o.dataset):s==='#status option[data-chemistry]'?statusOptions.filter(o=>'chemistry' in o.dataset):s==='#periodic-container .reference-sheet'?sheets:[];
const context=vm.createContext({console,URL,URLSearchParams,Option:function(text,value){this.text=text;this.textContent=text;this.value=value;this.selected=false},Blob,matchMedia:()=>({matches:false,addEventListener(){}}),requestAnimationFrame:f=>f(),window:{scrollTo(){}},
 location:{search:'?review=chem-mock-final&unit=CHEM+11',href:'http://test/',pathname:'/'},history:{replaceState(a,b,url){context.location.search=url}},navigator:{},
 localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v},document:{documentElement:{dataset:{}},addEventListener(){},querySelector:get,querySelectorAll:all,createElement:()=>element(),body:element()},
 katex:require(path.join(root,'vendor/katex/katex.min.js')),fetch:async()=>({ok:true,json:async()=>data}),setTimeout,alert:m=>{throw Error(m)}});
vm.runInContext(fs.readFileSync(path.join(root,'library.js'),'utf8'),context);const run=s=>vm.runInContext(s,context);
const count=()=>Number(get('#result-count').textContent.split(' ')[0]);
const pick=(sel,...values)=>{for(const o of get(sel).options)o.selected=values.includes(o.value)};
setImmediate(async()=>{try{
 // Deep link to a chapter of the mock exam.
 assert.equal(run('review'),MOCK);assert.equal(get('#review-title').textContent,'MOCK EXAM');assert.equal(get('#total').textContent,45);
 assert.equal(get('#topic').value,'CHEM 11');assert.equal(count(),mockQs.filter(q=>q.section==='CHEM 11').length);assert.equal(count(),7);
 assert.equal(new URLSearchParams(context.location.search).get('unit'),'CHEM 11');
 // Chapters are the topics, in order; all 45 in exam order with source labels and figures.
 assert.deepEqual(get('#topic').options.map(o=>o.value).filter(Boolean),Array.from({length:12},(_,i)=>`CHEM ${i+1}`));
 pick('#topic');run('render()');assert.equal(count(),45);
 assert.deepEqual(run('currentQuestions().map(q=>q.id)'),Array.from({length:45},(_,i)=>'CHEM-MF-'+String(i+1).padStart(2,'0')));
 const list=get('#list').innerHTML;
 assert(list.includes('Mock final exam · Q1<'));assert(list.indexOf('CHEM-MF-01')<list.indexOf('CHEM-MF-02')&&list.indexOf('CHEM-MF-44')<list.indexOf('CHEM-MF-45'));
 for(const f of ['q02','q11','q39'])assert(list.includes(`figures/chem-mock/${f}.png`),f);
 assert(list.includes('Chapter 9 · Thermochemistry'),'chapter tag on cards');
 // Reference rail with the final formula sheet; no EPIC-only controls.
 assert(!get('#periodic-container').hidden);assert(!get('#periodic-reference').hidden);assert(!get('#source-label-control').hidden);
 assert(!sheets[1].hidden&&sheets[0].hidden,'final formula sheet');
 assert(get('#chem-family').hidden,'no concept filter');for(const o of statusOptions)if('chem-epic' in o.dataset)assert(o.hidden,o.value);
 assert(get('#status option[value="chem-final-notes"]').hidden);
 pick('#status','chem-figures');run('render()');assert.equal(count(),3);pick('#status');run('render()');
 // Answer key tab with worked answers.
 assert(!run(`document.querySelector('[data-tab="answers"]').hidden`));
 run("tab='answers';render()");assert.equal(count(),45);assert.equal(get('#list-title').textContent,'Answer key · answers & explanations');
 assert(get('#list').innerHTML.includes('B. 40.0 kJ'));run("tab='questions';render()");
 // Neutral numbering follows exam order.
 run('showSourceLabels=false;render()');assert(!get('#list').innerHTML.includes('class="source-badge"'));assert(get('#list').innerHTML.includes('Question 45 · '));run('showSourceLabels=true;render()');
 // Grading: wrong choice marked and its reason shown; no reason on the key.
 const q=data.questions.find(x=>x.id==='CHEM-MF-35'),wrong=0;assert.equal(q.correctChoices[0],2);
 const span=()=>({kids:[],appendChild(c){c.parent=this;this.kids.push(c)}}),opts=q.choices.map(()=>{const s=span(),el={classes:new Set(),s,querySelector:sel=>sel==='.choice-why'?s.kids.find(c=>c.className==='choice-why')||null:sel==='span'?s:null};el.classList={toggle:(k,on)=>on?el.classes.add(k):el.classes.delete(k),remove:(...ks)=>ks.forEach(k=>el.classes.delete(k))};return el});
 run("document.createElement=()=>({className:'',textContent:'',remove(){this.parent.kids.splice(this.parent.kids.indexOf(this),1)}})");
 const card={dataset:{id:q.id},querySelectorAll:()=>opts,querySelector:s=>s==='.done input'?{}:s==='.bookmark'?{classList:{toggle(){}},setAttribute(){}}:null};
 context.card=card;context.q=q;run(`state[q.id]={choices:[${wrong}],choiceVersion:q.choiceVersion};gradeAttempt(card,q)`);
 assert(opts[wrong].classes.has('choice-wrong'));assert(opts[2].classes.has('choice-correct'));
 assert.equal(opts[wrong].s.kids.find(c=>c.className==='choice-why').textContent,'Why not: '+q.choiceRationale[wrong]);assert(!opts[2].s.kids.length);
 run('clearAttempt(card);delete state[q.id];save()');
 // Progress is shared with Final Review EPIC, where the mock is the final-mock set.
 run("state['CHEM-MF-01']={done:true,saved:true};state['CHEM-MF-45']={done:true};save();render()");
 assert.equal(get('#completed').textContent,2);assert.equal(get('#saved-count').textContent,1);
 run(`setReview('${EPIC}')`);assert.equal(get('#total').textContent,382);assert.equal(get('#completed').textContent,2);
 pick('#status','final-mock');run('render()');assert.equal(count(),45);pick('#status');
 assert(!sheets[1].hidden,'EPIC keeps the final sheet');run("setReview('chem-6-8')");assert(sheets[1].hidden&&!sheets[0].hidden,'Exam 2 uses the midterm sheet');
 // Sidebar and home page.
 run('buildFolders()');const folders=get('#subject-folders').innerHTML;assert(folders.includes('<summary>MOCK EXAM</summary>'));
 assert(folders.indexOf('<summary>Final Exam Review</summary>')<folders.indexOf('<summary>MOCK EXAM</summary>'));
 assert.deepEqual([...folders.matchAll(/data-review="chem-mock-final" data-unit="([^"]*)"/g)].map(m=>m[1]),['',...Array.from({length:12},(_,i)=>`CHEM ${i+1}`)]);
 run('showHome()');assert(get('#home-page').innerHTML.includes('<button data-home-review="chem-mock-final">MOCK EXAM</button>'));
 console.log('PASS: MOCK EXAM deep link by chapter, exam order, source labels and figures, final formula sheet, no EPIC-only filters, diagram filter, answer key, neutral numbering, grading with wrong-choice reasons, shared progress with EPIC (final-mock set), sidebar and home entries.');
}catch(e){console.error(e);process.exitCode=1}});

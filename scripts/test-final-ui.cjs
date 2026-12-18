// UI test for CHEM 107 · Final Review EPIC, modeled on test-exam2-ui.cjs: runs the real
// library.js in a simulated DOM. Run: node scripts/test-final-ui.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'data.json'),'utf8')),els=new Map(),saved={};
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const EPIC='chem-final-epic',review=data.reviews.find(r=>r.id===EPIC),inEpic=q=>q.review===EPIC||(q.extraReviews||[]).includes(EPIC);
const epicQs=data.questions.filter(inEpic),sectionOf=q=>review.sectionOverrides[q.id]||q.section;
// Status options come from the shipped index.html, with their data-* flags and hidden state.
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
const all=s=>s==='[data-tab]'?nav:s==='#status option[data-chem-epic]'?statusOptions.filter(o=>'chem-epic' in o.dataset):s==='#status option[data-chemistry]'?statusOptions.filter(o=>'chemistry' in o.dataset):[];
const context=vm.createContext({console,URL,URLSearchParams,Option:function(text,value){this.text=text;this.textContent=text;this.value=value;this.selected=false},Blob,matchMedia:()=>({matches:false,addEventListener(){}}),requestAnimationFrame:f=>f(),window:{scrollTo(){}},
 location:{search:'?review=chem-final-epic&set=final-new&family=FF30&unit=CHEM+9',href:'http://test/',pathname:'/'},history:{replaceState(a,b,url){context.location.search=url}},navigator:{},
 localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v},document:{documentElement:{dataset:{}},addEventListener(){},querySelector:get,querySelectorAll:all,createElement:()=>element(),body:element()},
 katex:require(path.join(root,'vendor/katex/katex.min.js')),fetch:async()=>({ok:true,json:async()=>data}),setTimeout,alert:m=>{throw Error(m)}});
vm.runInContext(fs.readFileSync(path.join(root,'library.js'),'utf8'),context);const run=s=>vm.runInContext(s,context);
const count=()=>Number(get('#result-count').textContent.split(' ')[0]);
const pick=(sel,...values)=>{for(const o of get(sel).options)o.selected=values.includes(o.value)};
setImmediate(async()=>{try{
 // Deep link: set + family + unit survive the initial load and stay in the URL.
 const fam30=review.families.find(f=>f.id==='FF30');
 assert.equal(run('review'),EPIC);assert.equal(get('#total').textContent,382);
 assert.deepEqual(get('#status').selectedOptions.map(o=>o.value),['final-new']);assert.deepEqual(get('#chem-family').selectedOptions.map(o=>o.value),['FF30']);assert.equal(get('#topic').value,'CHEM 9');
 assert.equal(count(),epicQs.filter(q=>q.practiceSet==='final-new'&&fam30.questionIds.includes(q.id)&&sectionOf(q)==='CHEM 9').length);assert.equal(count(),2);
 const p=new URLSearchParams(context.location.search);assert.equal(p.get('review'),EPIC);assert.equal(p.get('set'),'final-new');assert.equal(p.get('family'),'FF30');assert.equal(p.get('unit'),'CHEM 9');
 assert(get('#list').innerHTML.includes('EPIC VARIANT'));assert(get('#list').innerHTML.includes('Q30 · Thermal equilibrium when mixing'));
 // Reference rail, answer key tab, source labels and concept filter are all on for EPIC.
 assert(!get('#periodic-container').hidden);assert(!get('#periodic-reference').hidden);assert(!get('#guide-reference').hidden);
 assert(!get('#source-label-control').hidden);assert(!run(`document.querySelector('[data-tab="answers"]').hidden`));assert(!get('#chem-family').hidden);
 assert.equal(get('#chem-family').options.filter(o=>o.value).length,review.families.length);
 for(const o of statusOptions)if('chem-epic' in o.dataset)assert(!o.hidden,o.value);assert(!get('#status option[value="chem-final-notes"]').hidden);
 // Topics are the 12 chapters in order, with counts that include reused questions filed by sectionOverrides.
 assert.deepEqual(get('#topic').options.map(o=>o.value).filter(Boolean),Array.from({length:12},(_,i)=>`CHEM ${i+1}`));
 pick('#status');pick('#chem-family');pick('#topic','CHEM 9');run('render()');
 assert.equal(count(),epicQs.filter(q=>sectionOf(q)==='CHEM 9').length);
 assert(get('#list').innerHTML.includes('Thermochemistry & thermodynamics')===false,'professor questions show the chapter tag, not their topic section');
 // Every set filter, alone and combined with a concept.
 pick('#topic');const sets={'final-professor':50,'final-mock':45,'final-past-exams':40,'chem-final-notes':16,'final-hard':121,'final-new':66,'final-gap':44};
 for(const [v,n] of Object.entries(sets)){pick('#status',v);run('render()');assert.equal(count(),n,v)}
 pick('#status','final-professor','final-past-exams');run('render()');assert.equal(count(),90);
 pick('#status','final-professor');pick('#chem-family','FF10');run('render()');assert.equal(count(),1);
 pick('#status');run('render()');assert.equal(count(),review.families.find(f=>f.id==='FF10').questionIds.length);
 pick('#chem-family','FE12');run('render()');assert.equal(count(),review.families.find(f=>f.id==='FE12').questionIds.length);pick('#chem-family');
 // Checkbox menus keep the EPIC URL in sync.
 get('#multi-status').onchange({target:{matches:s=>s==='[data-filter]',value:'final-gap',checked:true}});
 assert.equal(new URLSearchParams(context.location.search).get('set'),'final-gap');assert.equal(count(),44);
 get('#multi-status').onclick({target:{closest:s=>s==='[data-clear-filter]'?{}:null}});assert.equal(new URLSearchParams(context.location.search).get('set'),null);assert.equal(count(),382);
 // Answer key tab and guides tab.
 run("tab='answers';render()");assert.equal(count(),382);assert.equal(get('#list-title').textContent,'Answer key · answers & explanations');assert(get('#list').innerHTML.includes('Why: '));
 run("tab='guides';render()");assert.equal(count(),12);assert(get('#list').innerHTML.includes('Chemical kinetics'));assert(get('#list').innerHTML.includes('Chapter 1 · Matter, density and units'));
 run("tab='questions';render()");assert(get('#guide-reference-body').innerHTML.includes('Integrated rate laws and half-lives'));
 // Neutral numbering with source labels off follows EPIC's chapter order.
 run('showSourceLabels=false;render()');assert(!get('#list').innerHTML.includes('class="source-badge"'));assert(get('#list').innerHTML.includes('Question 1 · '));
 assert.equal(run('currentQuestions()[0].id'),review.questionOrder[0]);run('showSourceLabels=true;render()');
 // Progress is shared: a reused question answered in EPIC counts in its home tab, and vice versa.
 run("state['CHEM-F-10']={done:true,saved:true};state['CHEM-FH-01A']={done:true};state['FN-10A']={done:true};save();render()");
 assert.equal(get('#completed').textContent,3);assert.equal(get('#saved-count').textContent,1);
 run("setReview('chem-final')");assert.equal(get('#completed').textContent,1);assert.equal(get('#saved-count').textContent,1);
 run("setReview('chem-final-hard')");assert.equal(get('#completed').textContent,1);
 run("state['CHEM-E2-05']={done:true};save();setReview('chem-final-epic')");assert.equal(get('#completed').textContent,4);
 // Grading an EPIC question: wrong choice marked, mistake flagged, trap rationale shown under it.
 const q=data.questions.find(x=>x.id==='FN-10A'),wrong=Number(Object.keys(q.choiceRationale)[0]);
 const span=()=>({kids:[],appendChild(c){c.parent=this;this.kids.push(c)}}),opts=q.choices.map(()=>{const s=span(),el={classes:new Set(),s,querySelector:sel=>sel==='.choice-why'?s.kids.find(c=>c.className==='choice-why')||null:sel==='span'?s:null};el.classList={toggle:(k,on)=>on?el.classes.add(k):el.classes.delete(k),remove:(...ks)=>ks.forEach(k=>el.classes.delete(k))};return el});
 run("document.createElement=()=>({className:'',textContent:'',remove(){this.parent.kids.splice(this.parent.kids.indexOf(this),1)}})");
 const card={dataset:{id:q.id},querySelectorAll:()=>opts,querySelector:s=>s==='.done input'?{}:s==='.bookmark'?{classList:{toggle(){}},setAttribute(){}}:null};
 context.card=card;context.q=q;run(`state[q.id]={choices:[${wrong}],choiceVersion:q.choiceVersion};gradeAttempt(card,q)`);
 assert(opts[wrong].classes.has('choice-wrong'));assert(opts[q.correctChoices[0]].classes.has('choice-correct'));assert(run('state[q.id].mistake&&state[q.id].saved'));
 const why=opts[wrong].s.kids.find(c=>c.className==='choice-why');assert(why&&why.textContent==='Why not: '+q.choiceRationale[wrong]);
 assert(!opts[q.correctChoices[0]].s.kids.length,'no rationale on the right answer');
 run('clearAttempt(card)');assert(!opts[wrong].s.kids.length&&!opts[wrong].classes.has('choice-wrong'));
 run(`state[q.id]={choices:[${q.correctChoices[0]}],choiceVersion:q.choiceVersion};gradeAttempt(card,q)`);assert.equal(run('state[q.id].lastResult'),'correct');assert(!opts.some(o=>o.s.kids.length));
 // Sidebar and home page list EPIC; other chemistry tabs behave as before.
 run('buildFolders()');const folders=get('#subject-folders').innerHTML;assert(folders.includes('<summary>Final Review EPIC</summary>'));
 for(const id of ['semester-1','semester-2','daily-integrals','weekly-history'])assert(folders.includes('data-folder="'+id+'"'));
 const semester=folders.split('data-folder="semester-1"')[1].split('data-folder=')[0];
 const epicUnits=[...semester.matchAll(/data-review="chem-final-epic" data-unit="([^"]*)"/g)].map(m=>m[1]);assert.deepEqual(epicUnits,['',...Array.from({length:12},(_,i)=>`CHEM ${i+1}`)]);
 run('showHome()');assert(get('#home-page').innerHTML.includes('data-home-review="chem-final-epic"'));
 for(const [rid,n] of [['chem-1-5',20],['chem-6-8',20],['chem-final',66],['chem-mock-final',45],['chem-final-hard',121]]){run(`setReview('${rid}')`);assert.equal(count(),n,rid);assert(get('#chem-family').hidden,rid+' has no concept filter');
  for(const o of statusOptions)if('chem-epic' in o.dataset)assert(o.hidden,rid+' hides '+o.value)}
 run("setReview('chem-6-8')");assert(!get('#list').innerHTML.includes('EPIC'));assert.deepEqual(get('#topic').options.map(o=>o.value).filter(Boolean),['CHEM 6','CHEM 7','CHEM 8']);
 run("setReview('chapter15')");assert(get('#periodic-reference').hidden);
 console.log('PASS: EPIC deep links (set, family, unit) and URL sync, chapter topics, set and concept filters, answer key and guides tabs, reference rail, neutral numbering, shared progress with home tabs, grading with trap rationales, sidebar/home entries, and unchanged chemistry tabs.');
}catch(e){console.error(e);process.exitCode=1}});

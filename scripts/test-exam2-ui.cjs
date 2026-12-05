const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'data.json'),'utf8')),els=new Map(),saved={};
const element=()=>{const el={value:'',textContent:'',innerHTML:'',hidden:false,style:{},dataset:{},options:[],selectedOptions:[],parentElement:{hidden:false},classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},after(){},closest(){return null},matches(){return false},querySelector(){return null},querySelectorAll(){return []},add(o){this.options.push(o)},focus(){},select(){},showModal(){},close(){}};Object.defineProperty(el,'selectedOptions',{get(){return this.options.filter(o=>o.selected)}});Object.defineProperty(el,'value',{get(){return this._value??''},set(v){this._value=v;for(const o of this.options)o.selected=(o.value===v)}});return el};
const get=s=>{if(!els.has(s)){const el=element();if(s==='#status')for(const v of ['all','chem-exam2','chem-core','chem-professor','chem-multiple','chem-figures','saved','done','todo'])el.add({value:v,textContent:v,selected:v==='all',hidden:false});els.set(s,el)}return els.get(s)},nav=['questions','guides','answers','saved'].map(tab=>Object.assign(element(),{dataset:{tab}}));
const context=vm.createContext({console,URL,URLSearchParams,Option:function(text,value){this.text=text;this.value=value;this.selected=false},Blob,matchMedia:()=>({matches:false,addEventListener(){}}),location:{search:'?review=chem-6-8&set=chem-figures',href:'http://test/'},history:{replaceState(a,b,url){context.location.search=url}},navigator:{},localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v},document:{documentElement:{dataset:{}},addEventListener(){},querySelector:get,querySelectorAll:s=>s==='[data-tab]'?nav:[],createElement:()=>element(),body:element()},katex:require(path.join(root,'vendor/katex/katex.min.js')),fetch:async()=>({ok:true,json:async()=>data}),setTimeout,alert:m=>{throw Error(m)}});
vm.runInContext(fs.readFileSync(path.join(root,'library.js'),'utf8'),context);const run=s=>vm.runInContext(s,context);
setImmediate(async()=>{try{
 const chem2=data.questions.filter(q=>q.review==='chem-6-8'),figures=chem2.filter(q=>q.figure);
 assert.equal(get('#total').textContent,20);assert.equal(get('#status').value,'chem-figures');assert.equal(get('#result-count').textContent,figures.length+(figures.length===1?' question':' questions'));
 let html=get('#list').innerHTML;assert(html.includes('class="answer chapter-body" hidden'));assert(html.includes('class="open-guide"'));assert(html.includes('<svg'));
 get('#status').value='all';run('render()');assert.equal(get('#result-count').textContent,'20 questions');
 get('#topic').value='CHEM 7';run('render()');assert.equal(get('#result-count').textContent,chem2.filter(q=>q.section==='CHEM 7').length+' questions');
 get('#topic').value='';get('#search').value='nonexistent-question-xyz';run('render()');assert.equal(get('#result-count').textContent,'0 questions');get('#search').value='';
 context.importQ=chem2[0];
 await get('#import').onchange({target:{files:[{text:async()=>JSON.stringify({[chem2[0].id]:{choices:[0,2,99,-1,0],choiceVersion:chem2[0].choiceVersion,saved:true,done:true}})}],value:'test'}});
 assert.equal(run('state[importQ.id].choices.join(",")'),'0');assert(run('state[importQ.id].saved&&state[importQ.id].done'));
 const choiceCard={dataset:{id:chem2[0].id},querySelector:()=>null,querySelectorAll:s=>s==='[data-choice]:checked'?[{dataset:{choice:'1'}}]:[]};get('#list').onchange({target:{matches:s=>s==='[data-choice]',closest:()=>choiceCard}});
 assert.equal(run('state[importQ.id].choices.join(",")'),'1');assert.equal(run('state[importQ.id].choiceVersion'),chem2[0].choiceVersion);
 run("tab='answers';render()");assert.equal(get('#result-count').textContent,'20 questions');
 run("setReview('chapter15')");assert(get('#periodic-reference').hidden);assert(!get('#guide-reference').hidden);assert.equal(run('tab'),'questions');
 run("setReview('engr-exam2')");assert(get('#periodic-reference').hidden);assert(!get('#guide-reference').hidden);assert(get('#list').innerHTML.includes('class="open-guide"'));
 run("setReview('chem-1-5')");assert(!get('#periodic-reference').hidden);assert.equal(get('#result-count').textContent,'20 questions');assert(get('#list').innerHTML.includes('class="copy-problem"'));
 run("setReview('chem-6-8')");assert.equal(get('#result-count').textContent,'20 questions');assert(get('#guide-reference-body').innerHTML.includes('guide-table'));
 run("setReview('chem-final')");assert.equal(get('#result-count').textContent,'66 questions');assert(get('#list').innerHTML.includes('NOTES PRACTICE'));assert(!get('#guide-reference').hidden);assert(!get('#periodic-reference').hidden);assert(get('#list').innerHTML.includes('Copy problem CHEM-F-01'));assert(get('#list').innerHTML.includes('Open review guide for CHEM-F-01'));run("setReview('chem-6-8')");
 run("setReview('chem-final-hard')");assert.equal(get('#result-count').textContent,'121 questions');
 assert(!get('#periodic-reference').hidden);assert(get('#list').innerHTML.includes('Inspired by Exam 1 Q13'));
 get('#topic').value='CHEM 3';run('render()');
 assert.equal(get('#result-count').textContent,'12 questions');
 assert(get('#list').innerHTML.includes('Inspired by Exam 1 · Version C · Q11'));
 assert(!get('#list').innerHTML.includes('CHEM-FH-E2B02A'));
 get('#topic').value='CHEM 6';run('render()');
 assert.equal(get('#result-count').textContent,'21 questions');
 assert(get('#list').innerHTML.includes('Inspired by Exam 2 · Version B · Q12'));
 assert(get('#list').innerHTML.includes('class="katex"'));
 assert(!get('#list').innerHTML.includes('class="katex-error"'));
 get('#topic').value='CHEM 12';run("tab='answers';render()");
 assert.equal(get('#result-count').textContent,'12 questions');assert.equal(get('#list-title').textContent,'Answer key');
 assert(get('#list').innerHTML.includes('Weak acid equilibrium'));run("setReview('chem-6-8')");get('#topic').value='';run('render()');
 // Grading compares exact sets; answer reveals with no choice do not create progress.
 function mockCard(q){
  const options=q.choices.map(()=>({classes:new Set(),classList:{toggle(){}}}));
  for(const el of options)el.classList={toggle:(k,on)=>on?el.classes.add(k):el.classes.delete(k),remove:(...ks)=>ks.forEach(k=>el.classes.delete(k))};
  const reviewed={},feedback={classList:{toggle(){}}},bookmark={classList:{toggle(){}},setAttribute(){}};
  return {dataset:{id:q.id},options,reviewed,feedback,bookmark,querySelectorAll:()=>options,querySelector:s=>s==='.done input'?reviewed:s==='.mcq-feedback'?feedback:s==='.bookmark'?bookmark:null};
 }
 const multi=data.questions.find(q=>q.choices&&q.correctChoices?.length>1);
 for(const [id,mode]of [[chem2[0].id,'empty'],[chem2[0].id,'right'],[chem2[1].id,'wrong'],[multi.id,'partial'],[multi.id,'right']]){
  const q=data.questions.find(q=>q.id===id),card=mockCard(q),correct=q.correctChoices;
  const choices=mode==='empty'?[]:mode==='wrong'?[q.choices.findIndex((_,i)=>!correct.includes(i))]:mode==='partial'?correct.slice(0,1):[...correct];
  context.testCard=card;context.testQ=q;context.testChoices=choices;run("state[testQ.id]={choices:testChoices,choiceVersion:testQ.choiceVersion};gradeAttempt(testCard,testQ)");
  const result=run('state[testQ.id]');if(mode==='empty'){assert(!result.done&&!result.saved);continue}
  assert(result.done);assert.equal(!!result.saved,['wrong','partial'].includes(mode));assert(card.reviewed.checked);
  for(const i of correct)assert(card.options[i].classes.has('choice-correct'));
  for(const i of choices.filter(i=>!correct.includes(i)))assert(card.options[i].classes.has('choice-wrong'));
 }
 run("showSourceLabels=false;render()");assert(!get('#list').innerHTML.includes('class=\"source-badge\"'));assert(get('#list').innerHTML.includes('Question 1'));
 for(const q of data.questions.filter(q=>q.choices)){context.testQ=q;assert(run('correctChoicesFor(testQ).length')>0,q.id+' grading key')}
 console.log('PASS: filtering/deep links, selections/import, cross-subject navigation, neutral labels, no-choice reveals, correct/wrong/partial grading, automatic reviewed/saved, and grading keys for every MCQ.');
 }catch(e){console.error(e);process.exitCode=1}});


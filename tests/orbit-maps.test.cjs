/* Run with node --test tests/orbit-maps.test.cjs. No network or user data. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
require('../atlas-core.js');
const {uid,Records,PREFIX,prefsID}=global.OrbitGraph;
class Storage extends Map{
  key(i){return [...this.keys()][i]}
  get length(){return this.size}
  getItem(k){return this.get(k)}
  setItem(k,v){this.set(k,v)}
  removeItem(k){this.delete(k)}
}
const item=(name='Series',kind='map',parent=null)=>({id:uid(),course:'MATH 251',name,kind,parent});
test('Separate workspaces, shared tags, recursive deletion and undo',()=>{
 const db=new Records(new Storage());
 const course=item(),tag=item('substitution','tag');
 const a=item('Unit 1','unit',course.id),b=item('Unit 4','unit',course.id);
 const t=item('Topic','topic',a.id);
 db.apply([course,a,tag,{...t,tags:[tag.id],questions:['q1','q1']},{...b,tags:[tag.id]}]);
 assert.deepEqual(db.related(db.find(t.id)).map(n=>n.id),[b.id]);
 assert.deepEqual(db.find(t.id).questions,['q1']);
 db.apply(db.descendants(a.id).map(id=>({...db.find(id),dead:true})));
 assert.equal(db.find(t.id),null);assert.ok(db.find(b.id));
 db.step(true);assert.ok(db.find(t.id));db.step(false);assert.equal(db.find(t.id),null);
 db.select('alice');assert.equal(db.all().length,0);db.apply([item()]);
 db.select('bob');assert.equal(db.all().length,0);
 db.select(null);assert.ok(db.find(course.id));
});
test('Concurrent edits to different records and newer deletions survive a stale client',()=>{
 const a=new Records(new Storage()),b=new Records(new Storage());
 const [map,user]=a.apply([item(),item('Other')]);b.merge(map);b.merge(user);
 const [local]=a.apply([{...map,name:'renamed'}]),[tombstone]=b.apply([{...user,dead:true}]);
 assert.equal(a.merge(tombstone),true);assert.equal(a.merge(user),false);b.merge(local);
 assert.equal(b.find(map.id).name,'renamed');assert.equal(a.find(user.id),null);
 assert.equal(new Records(a.storage).find(user.id),null);
 a.merge({...local,rev:local.rev+20,op:uid()});assert.throws(()=>a.step(true),/elsewhere/);
});
test('Atomic staging and bounded JPEG previews',()=>{
 const db=new Records(new Storage()),parent=item();
 const preview={kind:'preview',course:parent.course,parent:parent.id,src:'data:image/jpeg;base64,/9j/2Q=='};
 assert.throws(()=>db.apply([parent,{...preview,src:'file:///notes'}]));
 assert.throws(()=>db.apply([{...preview,src:preview.src+'a'.repeat(47000)}]));
 assert.equal(db.rows.size,0);
 db.apply([parent,preview]);assert.equal(db.children(parent.id).length,1);
 let writes=0;
 db.storage.setItem=function(k,v){if(++writes===2)throw Error();this.set(k,v)};
 assert.throws(()=>db.apply([item(),item()]),/storage full/);
 assert.equal(db.storage.size,2);
});
test('Two browser sessions exchange maps, theme, links, edits and previews via the signed-in collection',async()=>{
 const docs=new Map([['studyProgress/student/questions/existing-question',{reviewed:true}]]),listeners=[],accounts=[];
 const api={
   getFirestore:()=>({}),collection:(db,root,uid,leaf)=>[root,uid,leaf].join('/'),
   orderBy(){},documentId(){},startAt(){},endAt(){},query:c=>c,
   doc:(c,k)=>{assert.ok(k.startsWith(PREFIX));assert.doesNotMatch(k,/^__.*__$/);return c+'/'+k},
   onSnapshot(c,options,fn){
    function emit(){
     const result=[...docs.entries()].filter(([k])=>k.startsWith(c+'/')).map(([path,value])=>({id:path.split('/').pop(),data:()=>value}));
     fn({metadata:{fromCache:false},docs:result,docChanges:()=>result.map(doc=>({doc}))});
    }
    listeners.push(emit);emit();return ()=>listeners.splice(listeners.indexOf(emit),1);
   },
   async runTransaction(store,callback){
    const writes=[];
    const result=await callback({get:async key=>({exists:()=>docs.has(key),data:()=>docs.get(key)}),set:(key,value)=>writes.push([key,value])});
    writes.forEach(([key,value])=>{assert.match(key,/^studyProgress\/student\/questions\/__orbit_atlas_1__/);assert.deepEqual(Object.keys(value),['draft']);docs.set(key,value)});
    for(const emit of listeners)emit();
    return result;
   }
 };
 const auth={getAuth(){},onAuthStateChanged(a,fn){accounts.push(fn);fn({uid:'student'})}};
 const context={OrbitGraph,document:{querySelector:()=>null},navigator:{onLine:true},window:{addEventListener(){}},setTimeout,clearTimeout};
 vm.runInNewContext(read('atlas-cloud.js'),context);
 const a=new Records(new Storage()),b=new Records(new Storage());
 for(const db of [a,b])await context.orbitConnectAtlas(db,()=>{},async()=>[auth,api]);
 const map=item(),unit=item('Unit','unit',map.id),topic=item('Practice','topic',unit.id);
 const wait=()=>new Promise(resolve=>setTimeout(resolve,320));
 a.apply([map,unit,{...topic,questions:['review']},{id:prefsID,course:'*',kind:'prefs',palette:'mono',sky:'nebula',order:['MATH 304','PHYS 206','MATH 304']},
    {course:topic.course,kind:'preview',parent:topic.id,src:'data:image/jpeg;base64,/9j/2Q=='}]);
 await wait();assert.equal(b.find(prefsID).palette,'mono');assert.deepEqual(b.find(prefsID).order,['MATH 304','PHYS 206']);assert.equal(b.children(topic.id)[0].kind,'preview');
 assert.deepEqual(b.find(topic.id).questions,['review']);
 b.apply([{...unit,name:'renamed on Android'}]);await wait();assert.equal(a.find(unit.id).name,'renamed on Android');
 accounts[1](null);assert.equal(b.find(unit.id),null);
 b.apply([item('guest')]);await wait();assert.equal(docs.size,6);assert.equal(docs.get('studyProgress/student/questions/existing-question').reviewed,true);
});
test('Bank progress can still save when older rules reject the optional review date',async()=>{
 const source=read('progress-sync.mjs');
 const logic=source.slice(source.indexOf('const withoutDate'),source.indexOf('  function flush('));
 const current={};
 const compat=new Function('session',logic+';return writeQuestions')(current);
 let attempts=0;
 await compat(current,[['Q',{reviewed:true,reviewedOn:'2026-12-19'}]],async rows=>{
   if(++attempts===1)throw Object.assign(new Error(),{code:'permission-denied'});
   assert.deepEqual(rows,[['Q',{reviewed:true}]]);
 });
 assert.equal(attempts,2);
 await assert.rejects(compat(current,[['Q',{reviewed:true}]],async()=>{throw Object.assign(new Error('denied'),{code:'permission-denied'})}),/denied/);
});
test('The planner uses a permitted Firestore document ID',()=>{
 const key=read('library.js').match(/const PLANNER_SYNC_ID='([^']+)'/)[1];
 assert.doesNotMatch(key,/^__.*__$/);
});

test('Android account return requires the initiating session, one handoff and a matching payload',async()=>{
 const {challenge,seal,wellFormed}=await import('../orbit-account.mjs');
 const first=await challenge(),second=await challenge();
 assert.ok(wellFormed(first.request));
 assert.equal(wellFormed(first.request+'#next'),false);
 const message='local simulation only 123456789';
 const reply=await seal(first.request,message);
 assert.ok(!reply.includes(message));
 assert.match(reply,/^[\w-]{32}\.[\w-]{342}\.[\w-]{16}\.[\w-]{40,9600}$/);
 await assert.rejects(second.open(reply));
 assert.equal(await first.open(reply),message);
 await assert.rejects(first.open(reply));
});
test('The map view uses the bank controls and does not attach new question records',()=>{
 const code=read('atlas.js');
 assert.ok(code.includes('orbitCameraTools()'));
 assert.equal(code.includes("case 'attempt':"),false);
 assert.equal(code.includes('questions:set.map'),false);
 assert.ok(code.includes("'orbit-study://waypoint/'"));
});

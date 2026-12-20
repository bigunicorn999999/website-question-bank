const chemExams = new Set(['chem-quick-review', 'chem-1-5', 'chem-6-8', 'chem-final', 'chem-mock-final', 'chem-final-2', 'chem-final-hard', 'chem-final-epic', 'chem-most-missed']);
// Final Review EPIC aggregates the other CHEM 107 tabs without copying them.
// An item belongs to a review through `review` or its optional `extraReviews`
// list, so reused questions keep their ids, bookmarks and progress.
const EPIC='chem-final-epic';
const MATH_308_EXAM_1 = 'math-308-exam-1-first-order';
const EPIC_SETS={'final-professor':q=>q.practiceSet==='chem-final-source','final-mock':q=>q.review==='chem-mock-final','final-past-exams':q=>q.review==='chem-1-5'||q.review==='chem-6-8','final-hard':q=>q.review==='chem-final-hard','final-new':q=>q.practiceSet==='final-new','final-gap':q=>q.practiceSet==='final-gap'};
const EPIC_LINK_SETS=[...Object.keys(EPIC_SETS),'chem-figures','chem-final-notes'];
function inReview(x,id){id=id||review;return x.review===id||Array.isArray(x.extraReviews)&&x.extraReviews.includes(id)}
function reviewConfig(id){id=id||review;return data?.reviews.find(r=>r.id===id)||{}}
// A review may file a reused question under its own topic (EPIC files the
// professor's topic-based questions under chapters) without editing it.
function sectionOf(q,id){return reviewConfig(id).sectionOverrides?.[q.id]||q.section}
function chapterNumber(s){const m=String(s).match(/^CHEM (\d+)$/);return m?Number(m[1]):999}
function sortSections(list,id){return reviewConfig(id).sortTopics?[...list].sort((a,b)=>chapterNumber(a)-chapterNumber(b)):list}
let familyIndex=new Map();
function buildFamilyIndex(){familyIndex=new Map();for(const f of reviewConfig().families||[])for(const id of f.questionIds||[])familyIndex.set(id,f)}
function familyOf(q){return familyIndex.get(q.id)||null}
function familyMatch(q,fams=filterValues('#chem-family')){if(tab==='guides')return true;return !fams.length||fams.includes(familyOf(q)?.id)}
let showSourceLabels=true;try{showSourceLabels=localStorage.getItem('practice-source-labels-v1')!=='false'}catch{}
let hideQuestionLabels=false;try{hideQuestionLabels=localStorage.getItem('practice-hide-question-labels-v1')==='true'}catch{}
document.body.classList.toggle('hide-question-labels',hideQuestionLabels);
let showStrikeControls=true;try{showStrikeControls=localStorage.getItem('practice-strike-controls-v1')!=='false'}catch{}
let data,tab='questions',order=null,review='easy',finalQuestionSet='';const guestProgressKey='practice-library-progress-v1';
let progressKey=guestProgressKey;
// Double-underscore wrappers are reserved by Firestore. Local planner keys are unchanged.
const PLANNER_SYNC_ID='orbit-study-planner-v1';
const guestPlannerKey='practice-study-planner-v1';
let plannerKey=guestPlannerKey;
let plannerState={updatedAt:0,examsUpdatedAt:0,resume:null,exams:[],activity:{}};
let plannerMonth=null,plannerSelectedDay=null,plannerFormState=null,resetUndoSnapshot=null,skipNextResumeSave=false,lastListContextKey='';
function localDateKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function parseLocalDate(k){const[y,m,d]=String(k||'').split('-').map(Number);if(!y||!m||!d)return new Date();return new Date(y,m-1,d)}
function addDaysKey(k,delta){const d=parseLocalDate(k);d.setDate(d.getDate()+delta);return localDateKey(d)}
function escapeHtml(s){return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function reviewDisplayTitle(id){
 if(id==='easy')return 'Integrals · Easy';
 if(id==='medium')return 'Integrals · Medium';
 const r=data?.reviews?.find(x=>x.id===id);
 if(!r)return '';
 const t=r.title||r.course||'';
 return r.course&&t&&!t.toUpperCase().includes(r.course.toUpperCase())?`${r.course} · ${t}`:t||r.course;
}
function allLinkableReviews(){
 const list=[{id:'easy',label:'Daily Integrals · Easy'},{id:'medium',label:'Daily Integrals · Medium'}];
 for(const r of data?.reviews||[])list.push({id:r.id,label:reviewDisplayTitle(r.id)});
 return list;
}
function normalizeExam(raw){
 if(!raw||typeof raw!=='object'||!raw.title||!raw.date)return null;
 return {
  id:String(raw.id||`exam-${Date.now()}-${Math.random().toString(36).slice(2,7)}`),
  title:String(raw.title).trim().slice(0,120),
  date:String(raw.date).slice(0,10),
  time:/^\d{2}:\d{2}$/.test(String(raw.time||''))?String(raw.time):'',
  reviewId:raw.reviewId?String(raw.reviewId):'',
  notes:raw.notes?String(raw.notes).trim().slice(0,300):'',
  updatedAt:Number(raw.updatedAt)||Date.now()
 };
}
function sortExams(list){return [...list].sort((a,b)=>(a.date+(a.time||'23:59')).localeCompare(b.date+(b.time||'23:59')))}
function normalizePlannerData(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 const activity={};
 if(r.activity&&typeof r.activity==='object'){
  for(const[k,v]of Object.entries(r.activity)){
   if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number(v)>0)activity[k]=Math.floor(Number(v));
  }
 }
 const exams=sortExams((Array.isArray(r.exams)?r.exams:[]).map(normalizeExam).filter(Boolean));
 const res=r.resume&&typeof r.resume==='object'&&r.resume.review?{
  review:String(r.resume.review),
  tab:String(r.resume.tab||'questions'),
  unit:Array.isArray(r.resume.unit)?r.resume.unit.map(String):[],
  status:Array.isArray(r.resume.status)?r.resume.status.map(String):[],
  family:Array.isArray(r.resume.family)?r.resume.family.map(String):[],
  finalSet:String(r.resume.finalSet||''),
  polsDirection:String(r.resume.polsDirection||''),
  search:String(r.resume.search||''),
  testWrongOnly:!!r.resume.testWrongOnly,
  questionId:r.resume.questionId?String(r.resume.questionId):'',
  updatedAt:Number(r.resume.updatedAt)||0
 }:null;
 return {updatedAt:Number(r.updatedAt)||0,examsUpdatedAt:Number(r.examsUpdatedAt)||0,resume:res,exams,activity};
}
function hasPlannerContent(p){return !!(p&&(p.resume||p.exams?.length||Object.keys(p.activity||{}).length))}
function loadPlannerData(key=plannerKey){
 try{return normalizePlannerData(JSON.parse(localStorage.getItem(key)||'{}'))}catch{return normalizePlannerData({})}
}
function savePlannerData(sync=true){
 try{localStorage.setItem(plannerKey,JSON.stringify(plannerState))}catch{}
 if(sync)queueCloudProgress?.();
}
function mergePlannerData(localP,remoteP){
 const a=normalizePlannerData(localP),b=normalizePlannerData(remoteP);
 const activity={...a.activity};
 for(const[k,v]of Object.entries(b.activity))activity[k]=Math.max(activity[k]||0,v);
 const resume=(b.resume?.updatedAt||0)>(a.resume?.updatedAt||0)?b.resume:(a.resume||b.resume);
 const aTime=a.examsUpdatedAt||(a.exams.length?a.updatedAt:0);
 const bTime=b.examsUpdatedAt||(b.exams.length?b.updatedAt:0);
 const exams=bTime>aTime?b.exams:(aTime>bTime?a.exams:sortExams([...new Map([...a.exams,...b.exams].map(e=>[e.id,e])).values()]));
 const examsUpdatedAt=Math.max(a.examsUpdatedAt||0,b.examsUpdatedAt||0);
 return normalizePlannerData({updatedAt:Math.max(a.updatedAt||0,b.updatedAt||0),examsUpdatedAt,resume,exams,activity});
}
function recordStudyActivity(count=1){
 const key=localDateKey();
 plannerState.activity[key]=(plannerState.activity[key]||0)+count;
 plannerState.updatedAt=Date.now();
 savePlannerData(true);
}
let _streakSvgUid=0;
function streakSunSvg(streak=1,variant='planner',overrideSize=0){
 const uid=++_streakSvgUid;
 const d=Math.max(0,Number(streak)||0);
 const tier=d>=10?4:d>=6?3:d>=3?2:1;
 const isHud=variant==='hud';
 const size=overrideSize||(isHud?(d<=0?15:Math.min(36,16+d*2)):Math.min(42,26+Math.max(0,d-1)*1.6));
 const palettes={
  hud:{c0:'#fff9cf',c1:'#ffcc3b',c2:'#d94b07',ember:'#7e1602',ray:'#ff951c',corona:'#ffc948',glow:'rgba(255,168,36,.42)'},
  1:{c0:'#fff7c2',c1:'#ffc236',c2:'#d94e08',ember:'#821a03',ray:'#ff941c',corona:'#ffb838',glow:'rgba(255,165,42,.38)'},
  2:{c0:'#fff0a8',c1:'#ff9524',c2:'#c42806',ember:'#6b0e02',ray:'#ff6412',corona:'#ff7e1f',glow:'rgba(255,108,26,.46)'},
  3:{c0:'#ffe896',c1:'#ff621c',c2:'#a10f0d',ember:'#4d0508',ray:'#ff3b14',corona:'#ff3614',glow:'rgba(255,54,20,.56)'},
  4:{c0:'#fff4bd',c1:'#ff4419',c2:'#7d041d',ember:'#3a010d',ray:'#ff1e2e',corona:'#ff1a3a',glow:'rgba(255,28,58,.68)'}
 };
 const p=isHud?palettes.hud:palettes[tier];
 const flareReach=isHud?24.5:(23.5+tier*1.3);
 let beams='';
 for(let i=0;i<10;i++){
  const a=i*Math.PI*2/10;
  const x1=32+Math.cos(a-.14)*16,y1=32+Math.sin(a-.14)*16;
  const x2=32+Math.cos(a)*31.2,y2=32+Math.sin(a)*31.2;
  const x3=32+Math.cos(a+.14)*16,y3=32+Math.sin(a+.14)*16;
  beams+=`<polygon points="${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}"/>`;
 }
 // Organic asymmetric coronal flame loops for billowing solar flare rim
 const flareLoop=(count,baseR,peakR,rotDeg,wobble)=>{
  let out='';
  for(let i=0;i<count;i++){
   const a=(i*2*Math.PI/count)+(rotDeg*Math.PI/180);
   const span=Math.PI/count*(0.88+((i*37)%10)*0.025);
   const tipR=peakR-((i*53)%7)*wobble;
   const aL=a-span,aR=a+span,aM=a+(((i%2)*2-1)*span*0.24);
   const sx=32+Math.cos(aL)*baseR,sy=32+Math.sin(aL)*baseR;
   const cx1=32+Math.cos(aM-span*0.35)*(tipR*0.92),cy1=32+Math.sin(aM-span*0.35)*(tipR*0.92);
   const tx=32+Math.cos(aM)*tipR,ty=32+Math.sin(aM)*tipR;
   const cx2=32+Math.cos(aM+span*0.4)*(tipR*0.86),cy2=32+Math.sin(aM+span*0.4)*(tipR*0.86);
   const ex=32+Math.cos(aR)*baseR,ey=32+Math.sin(aR)*baseR;
   out+=`<path d="M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx1.toFixed(1)},${cy1.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} Q${cx2.toFixed(1)},${cy2.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} Z"/>`;
  }
  return out;
 };
 const cls=`sun-emblem sun-tier-${isHud?'hud':tier}${d===0&&isHud?' sun-seed':''}`;
 return `<svg class="${cls}" viewBox="0 0 64 64" width="${size}" height="${size}" style="filter:drop-shadow(0 0 ${isHud?4:5+tier}px ${p.glow})" aria-hidden="true">
  <defs>
   <clipPath id="sc-${uid}"><circle cx="32" cy="32" r="15.2"/></clipPath>
   <radialGradient id="sg-c-${uid}" cx="50%" cy="50%" r="50%"><stop offset="44%" stop-color="${p.c0}" stop-opacity=".86"/><stop offset="68%" stop-color="${p.corona}" stop-opacity=".46"/><stop offset="100%" stop-color="${p.corona}" stop-opacity="0"/></radialGradient>
   <radialGradient id="sg-o-${uid}" cx="45%" cy="44%" r="58%"><stop offset="0%" stop-color="${p.c0}"/><stop offset="42%" stop-color="${p.c1}"/><stop offset="84%" stop-color="${p.c2}"/><stop offset="100%" stop-color="${p.ember}"/></radialGradient>
   <radialGradient id="sg-l-${uid}" cx="50%" cy="50%" r="50%"><stop offset="60%" stop-color="#fff" stop-opacity="0"/><stop offset="86%" stop-color="${p.c0}" stop-opacity=".72"/><stop offset="100%" stop-color="${p.ray}" stop-opacity=".2"/></radialGradient>
  </defs>
  <g class="sun-corona-rays" fill="${p.corona}" opacity=".24">${beams}</g>
  <circle class="sun-corona-glow" cx="32" cy="32" r="${isHud?26.5:26+tier*1.2}" fill="url(#sg-c-${uid})"/>
  <g class="sun-flares-outer" fill="${p.ray}" opacity=".76">${flareLoop(9,14.2,flareReach,12,.75)}</g>
  <g class="sun-flares-inner" fill="${p.c1}" opacity=".84">${flareLoop(7,14.2,flareReach-2.6,34,.5)}</g>
  <g clip-path="url(#sc-${uid})">
   <circle cx="32" cy="32" r="15.5" fill="url(#sg-o-${uid})"/>
   <g class="sun-surface">
    <path d="M22,22 C26,18 33,20 35,25 C31,27 25,29 21,26 Z" fill="${p.ember}" opacity=".45"/>
    <path d="M36,24 C42,22 46,28 43,35 C38,34 36,29 36,24 Z" fill="${p.ember}" opacity=".42"/>
    <path d="M21,34 C26,32 32,37 30,44 C24,44 19,39 21,34 Z" fill="${p.ember}" opacity=".46"/>
    <path d="M34,37 C39,35 44,40 41,45 C36,46 33,41 34,37 Z" fill="${p.ember}" opacity=".4"/>
    <path d="M27,27 C31,24 37,26 36,32 C34,36 28,37 25,33 Z" fill="${p.c1}" opacity=".72"/>
    <path d="M20,29 C24,27 29,29 31,34 C26,35 22,33 20,29 Z" fill="${p.c0}" opacity=".62"/>
    <path d="M33,21 C38,20 42,24 39,28 C35,28 32,24 33,21 Z" fill="${p.c0}" opacity=".68"/>
    <path d="M31,34 C37,33 43,36 42,41 C37,42 32,38 31,34 Z" fill="${p.c0}" opacity=".58"/>
    <circle cx="29" cy="24" r="2.2" fill="${p.c0}" opacity=".78"/>
    <circle cx="38" cy="33" r="1.9" fill="${p.c0}" opacity=".74"/>
    <circle cx="25" cy="39" r="2.4" fill="${p.c1}" opacity=".8"/>
    <circle cx="33" cy="31" r="2.1" fill="#fffce6" opacity=".72"/>
   </g>
   <circle cx="32" cy="32" r="15.2" fill="url(#sg-l-${uid})"/>
  </g>
  <circle cx="32" cy="32" r="15.1" fill="none" stroke="${p.c0}" stroke-width=".95" stroke-opacity=".86"/>
 </svg>`;
}
function streakMoonSvg(missedDays=1,overrideSize=0){
 const uid=++_streakSvgUid;
 const p=Math.min(7,Math.max(1,Number(missedDays)||1));
 const size=overrideSize||Math.round(24+(p-1)*1.3);
 // Illuminated waxing cycle from thin crescent (1) -> quarter (4) -> gibbous (5-6) -> full (7)
 const maskHtml=p>=7?'':`<defs><mask id="mm-${uid}"><rect width="48" height="48" fill="#000"/><circle cx="24" cy="24" r="11.5" fill="#fff"/>${
  p===1?'<circle cx="19" cy="24" r="11.3" fill="#000"/>':
  p===2?'<circle cx="16" cy="24" r="11.2" fill="#000"/>':
  p===3?'<circle cx="13" cy="24" r="11.5" fill="#000"/>':
  p===4?'<rect x="0" y="0" width="24" height="48" fill="#000"/>':
  p===5?'<ellipse cx="18" cy="24" rx="5.5" ry="12" fill="#000"/>':
  '<ellipse cx="14.5" cy="24" rx="3.2" ry="12" fill="#000"/>'
 }</mask></defs>`;
 return `<svg class="moon-emblem moon-phase-${p}" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
  <defs>
   <radialGradient id="mg-h-${uid}" cx="50%" cy="50%" r="50%"><stop offset="30%" stop-color="#c9deff" stop-opacity=".35"/><stop offset="100%" stop-color="#9cbfff" stop-opacity="0"/></radialGradient>
   <radialGradient id="mg-b-${uid}" cx="38%" cy="32%" r="70%"><stop offset="0%" stop-color="#f7faff"/><stop offset="62%" stop-color="#c7d8f0"/><stop offset="100%" stop-color="#86a0c7"/></radialGradient>
  </defs>
  ${maskHtml}
  <circle cx="24" cy="24" r="20" fill="url(#mg-h-${uid})"/>
  <g${p<7?` mask="url(#mm-${uid})"`:''}>
   <circle cx="24" cy="24" r="11.5" fill="url(#mg-b-${uid})"/>
   <circle cx="27.5" cy="19.5" r="2.1" fill="#6f87ad" fill-opacity=".28"/>
   <circle cx="29.5" cy="26.5" r="1.5" fill="#6f87ad" fill-opacity=".25"/>
   <circle cx="22.5" cy="28" r="2.6" fill="#6f87ad" fill-opacity=".22"/>
  </g>
 </svg>`;
}
function streakAtDate(dateKey){
 if(!(plannerState.activity[dateKey]>0))return 0;
 let s=0,c=dateKey;
 while((plannerState.activity[c]||0)>0){s++;c=addDaysKey(c,-1);if(s>3650)break}
 return s;
}
function computeStreakStats(todayKey=localDateKey()){
 const visitKey='practice-first-visit-v1';
 let firstVisit=todayKey;
 try{
  const stored=localStorage.getItem(visitKey);
  if(stored&&/^\d{4}-\d{2}-\d{2}$/.test(stored))firstVisit=stored;
  else localStorage.setItem(visitKey,todayKey);
 }catch{}
 let streak=0,cursor=(plannerState.activity[todayKey]||0)>0?todayKey:addDaysKey(todayKey,-1);
 while((plannerState.activity[cursor]||0)>0){streak++;cursor=addDaysKey(cursor,-1);if(streak>3650)break}
 let missedDays=0;
 if(streak===0){
  const prevActive=Object.keys(plannerState.activity).filter(k=>plannerState.activity[k]>0&&k<todayKey).sort().at(-1);
  if(prevActive){
   const diff=Math.round((parseLocalDate(todayKey)-parseLocalDate(prevActive))/86400000);
   missedDays=Math.max(1,diff-1);
  }else{
   const diff=Math.round((parseLocalDate(todayKey)-parseLocalDate(firstVisit))/86400000);
   missedDays=Math.max(1,diff+1);
  }
 }
 const td=parseLocalDate(todayKey),sun=new Date(td);sun.setDate(td.getDate()-td.getDay());
 const labels=['S','M','T','W','T','F','S'],week=[];
 for(let i=0;i<7;i++){
  const dt=new Date(sun);dt.setDate(sun.getDate()+i);const k=localDateKey(dt);
  week.push({key:k,label:labels[i],count:plannerState.activity[k]||0,done:(plannerState.activity[k]||0)>0,dayStreak:streakAtDate(k),isToday:k===todayKey,isFuture:k>todayKey});
 }
 return {streak,missedDays,weekDays:week.filter(x=>x.done).length,week};
}
function getNextExam(todayKey=localDateKey()){
 const upcoming=sortExams(plannerState.exams).filter(e=>e.date>=todayKey);
 if(!upcoming.length)return null;
 const exam=upcoming[0];
 const daysLeft=Math.round((parseLocalDate(exam.date)-parseLocalDate(todayKey))/86400000);
 return {exam,daysLeft};
}
function cardStatusPillsHtml(qId,blind=false){
 if(blind)return '';
 const s=state[qId]||{};const pills=[];
 if(s.done)pills.push('<span class="status-pill status-reviewed">Reviewed</span>');
 if(s.saved)pills.push('<span class="status-pill status-saved">Saved</span>');
 if(s.mistake)pills.push('<span class="status-pill status-mistake">Mistake</span>');
 return `<div class="card-status-pills" aria-label="Question status">${pills.join('')}</div>`;
}
function syncCardStatusPills(qId){
 const card=document.querySelector(`#list .card[data-id="${qId}"]`);
 const slot=card?.querySelector?.('.card-status-pills');
 if(!slot)return;
 const s=state[qId]||{},pills=[];
 if(s.done)pills.push('<span class="status-pill status-reviewed">Reviewed</span>');
 if(s.saved)pills.push('<span class="status-pill status-saved">Saved</span>');
 if(s.mistake)pills.push('<span class="status-pill status-mistake">Mistake</span>');
 slot.innerHTML=pills.join('');
}
function cloneValue(v){return v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v}
plannerState=loadPlannerData(plannerKey);
function readLocalProgress(storageKey){
 try{
  const progress=JSON.parse(localStorage.getItem(storageKey)||'{}');
  return progress&&typeof progress==='object'&&!Array.isArray(progress)?progress:{};
 }catch{return {}}
}
let state=readLocalProgress(progressKey);
let visibleQuestionIds=[];let roundIds=null,lastFilteredIds=[],roundReviewed=new Set(),testMode=false,testSubmitted=false,testWrongIds=null,testWrongOnly=false;const isBlindTest=()=>!!(roundIds&&testMode&&!testSubmitted);const isSubmittedTest=()=>!!(roundIds&&testMode&&testSubmitted);const clearRoundState=()=>{globalThis.practiceClock?.stop();roundIds=null;testMode=false;testSubmitted=false;testWrongIds=null;testWrongOnly=false};const $=s=>document.querySelector(s);const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const katexMemo=new Map();
function renderKatexCached(latex,display){
 const key=(display?'D:':'I:')+latex;
 let html=katexMemo.get(key);
 if(html===undefined){
  html=katex.renderToString(latex,{displayMode:display,throwOnError:false,strict:'ignore'});
  if(katexMemo.size<3500)katexMemo.set(key,html);
 }
 return html;
}
const math=(latex,display=true)=>`<div class="formula${display?'':' inline'}">${renderKatexCached(latex,display)}</div>`;
function rich(text){return String(text).split(/(\\\([\s\S]*?\\\))/g).map(s=>s.startsWith('\\(')?`<span class="inline-math">${renderKatexCached(s.slice(2,-2),false)}</span>`:esc(s)).join('')}
let orderIndex=null;
function buildOrderIndex(){const o=reviewConfig().questionOrder;orderIndex=Array.isArray(o)?new Map(o.map((id,i)=>[id,i])):null}
function currentQuestions(){const qs=data.questions.filter(q=>inReview(q));return orderIndex?qs.sort((a,b)=>(orderIndex.get(a.id)??1e9)-(orderIndex.get(b.id)??1e9)):qs}
function persistProgress(){try{localStorage.setItem(progressKey,JSON.stringify(state))}catch{alert('Your browser could not save progress. Use Export progress to keep a copy.')}}
let queueCloudProgress;
function save(){persistProgress();queueCloudProgress?.();summary();syncRoundControls();if(typeof document!=='undefined'&&typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('practice:progress-changed'))}
function summary(){let qs=currentQuestions(),done=qs.filter(q=>state[q.id]?.done).length;$('#completed').textContent=done;$('#total').textContent=qs.length;$('#topic-count').textContent=new Set(qs.map(q=>sectionOf(q))).size;const visible=[...$('#list').querySelectorAll('article[data-id]')];const finished=visible.filter(c=>reviewedNow(c.dataset.id)).length;const pct=visible.length?Math.round(100*finished/visible.length):0;$('#bar').style.width=pct+'%';$('#page-progress').textContent=`${pct}% reviewed on this page (${finished} of ${visible.length})`;$('#page-progress').hidden=tab==='guides'||tab==='answers';$('#question-count').textContent=qs.length;$('#saved-count').textContent=qs.filter(q=>state[q.id]?.saved).length;let gs=data.guides.filter(q=>inReview(q));$('#guide-count').textContent=gs.length;let guidesOnly=!!data.reviews.find(r=>r.id===review)?.guidesOnly;$('#total').textContent=guidesOnly?gs.length:qs.length;$('#total-label').textContent=guidesOnly?'guides':'questions';$('#topic-count').textContent=new Set((guidesOnly?gs:qs).map(q=>sectionOf(q))).size;$('#completed').parentElement.hidden=guidesOnly;$('.progress').hidden=guidesOnly||tab==='guides'||tab==='answers';$('[data-tab="questions"]').hidden=guidesOnly;$('[data-tab="saved"]').hidden=guidesOnly;$('[data-tab="guides"]').hidden=!gs.length;$('[data-tab="answers"]').hidden=!(reviewConfig().answerKey||chemExams.has(review)||['chapter15','final-review','chem-117-lab'].includes(review))}
function questionLabelControl(){return `<div class="card-top-toggles"><label class="question-label-toggle"><input type="checkbox" data-hide-question-labels ${hideQuestionLabels?'checked':''}> Hide titles &amp; labels</label></div>`}
function setQuestionLabelsHidden(hidden){hideQuestionLabels=hidden;try{localStorage.setItem('practice-hide-question-labels-v1',String(hidden))}catch{}document.body.classList.toggle('hide-question-labels',hidden);if($('#hide-question-labels'))$('#hide-question-labels').checked=hidden;document.querySelectorAll('[data-hide-question-labels]').forEach(box=>box.checked=hidden)}
function integralCard(q,idx=0){const blind=isBlindTest(),submitted=isSubmittedTest();return `<article class="card integral" data-id="${q.id}">${questionLabelControl()}<div class="card-top"><span class="tag">${blind?'Question '+(idx+1):review.toUpperCase()+' · '+String(q.number).padStart(2,'0')}</span>${cardStatusPillsHtml(q.id,blind)}<div class="card-actions"><button class="copy-problem" title="Copy problem" aria-label="Copy problem ${esc(blind?'Question '+(idx+1):q.title)}" aria-live="polite">${COPY_ICON}</button><button class="bookmark ${state[q.id]?.saved?'on':''}" aria-pressed="${!!state[q.id]?.saved}" aria-label="Bookmark ${esc(blind?'Question '+(idx+1):q.title)}">${state[q.id]?.saved?'★ Saved':'☆ Save'}</button></div></div><div class="integral-body">${blind?'':`<h3>${esc(q.title)}</h3>`}${q.intro?`<p class="intro">${rich(q.intro)}</p>`:''}${math(q.latex)}</div>${blind?'':`<details class="disclosure hints"><summary>Hints <span>${q.hints.length}</span></summary><div class="disclosure-body">${q.hintSource==='added'?'<div class="tag hint-attribution">ADDITIONAL STUDY HINT</div>':''}${q.hints.map((h,i)=>`<div class="hint-row"><span class="hint-number">${i+1}</span><div><b>${q.hints.length>1?(i===0?'Approach':'Method'):'Hint'}</b><p>${rich(h)}</p></div></div>`).join('')}</div></details><details class="disclosure answer-panel"${submitted?' open':''}><summary>Answer & steps</summary><div class="disclosure-body">${math(q.answerLatex)}${q.note?`<p class="answer-note">${esc(q.note)}</p>`:''}<ol class="steps">${q.steps.map(s=>`<li>${math(s)}</li>`).join('')}</ol></div></details><div class="card-bottom integral-bottom"><label class="done"><input type="checkbox" ${reviewedNow(q.id)?'checked':''}> Reviewed</label></div>`}</article>`}
const paragraphs=blocks=>blocks.map(s=>typeof s==='string'?`<p>${rich(s)}</p>`:s.code!==undefined?`<pre class="python-code"><code>${esc(s.code)}</code></pre>`:s.math!==undefined?math(s.math):s.figure!==undefined?`<figure class="contour-figure"><img src="${esc(s.figure)}" alt="${esc(s.figureAlt||'')}" loading="lazy"></figure>`:s.heading?`<h4>${esc(s.heading)}</h4>`:'').join('');
function questionExtras(q){if(!['engr-module-8-9','engr-exam2',MATH_308_EXAM_1].includes(q.review))return '';return `${q.hints?q.hints.map((h,i)=>`<details class="disclosure engineering-hint"><summary>Hint ${i+1} · ${i===0?'Getting started':'Moving forward'}</summary><div class="disclosure-body"><p>${esc(h)}</p></div></details>`).join(''):''}${q.kind==='frq'||q.kind==='coding'?`<label class="response-label" for="draft-${q.id}">${q.kind==='coding'?'Your code / plan':'Your response'} <span>Saved in this browser</span></label><textarea class="response-draft" id="draft-${q.id}" data-draft spellcheck="false" aria-label="Response for ${esc(q.id)}">${esc(state[q.id]?.draft||'')}</textarea>`:''}`}

function validChoices(q, choices){const indices=Array.isArray(choices)?[...new Set(choices)].filter(i=>Number.isInteger(i)&&i>=0&&i<(q.choices?.length||0)):[];return q.multiple?indices:indices.slice(0,1)}
function selectedChoices(q){return validChoices(q,!q.choiceVersion||state[q.id]?.choiceVersion===q.choiceVersion?state[q.id]?.choices:[])}
function crossedChoices(q){return validChoices({...q,multiple:true},!q.choiceVersion||state[q.id]?.choiceVersion===q.choiceVersion?state[q.id]?.crossed:[])}
function displayQuestionId(q){return chemExams.has(q.review)&&!showSourceLabels?'Question '+(currentQuestions().findIndex(x=>x.id===q.id)+1):q.id}
function choiceContent(q, choice, index){
 const display=q.choiceDisplay?.[index];
 if(display)return `<pre class="choice-output"><code>${esc(display.text)}</code></pre><small class="choice-whitespace">${esc(display.whitespace)}</small>`;
 if(q.codeChoices)return `<pre class="python-code"><code>${esc(choice)}</code></pre>`;
 return rich(choice);
}
function choiceList(q){
 if(!q.choices)return '';
 const selected=selectedChoices(q),crossed=crossedChoices(q),formatted=q.review==='engr-exam2';
 return `<fieldset class="mcq-options${formatted?' formatted-choices':''}"><legend>${q.multiple?'Select all that apply.':'Choose one answer.'}</legend>${q.choices.map((choice,i)=>{const letter=String.fromCharCode(65+i),isCrossed=crossed.includes(i);return `<div class="mcq-row${isCrossed?' crossed':''}"><label class="mcq-option"><input type="${q.multiple?'checkbox':'radio'}" name="choice-${esc(q.id)}" data-choice="${i}" ${selected.includes(i)?'checked':''}>${formatted?`<b class="choice-letter">${letter}.</b><span class="choice-content">${choiceContent(q,choice,i)}</span>`:`<span><b>${letter}.</b> ${q.codeChoices?`<pre class="python-code"><code>${esc(choice)}</code></pre>`:rich(choice)}</span>`}</label><button type="button" class="choice-strike" data-strike="${i}" aria-pressed="${isCrossed}" title="${isCrossed?'Restore option '+letter:'Cross out option '+letter}" aria-label="${isCrossed?'Restore option '+letter:'Cross out option '+letter}">${STRIKE_ICON}</button></div>`}).join('')}</fieldset>`;
}
function chemistryLabel(q){
 if(!chemExams.has(q.review)||!showSourceLabels)return '';
 const family=review===EPIC?familyOf(q):null;
 return `<p class="chemistry-path"><span class="source-badge">${esc(q.source)}${q.sourceQuestion ? ' · Q'+esc(q.sourceQuestion) : ''}</span>${family?' · '+esc(family.title):''}</p>`;
}
function questionFigure(q){return q.figure?`<figure class="contour-figure"><img src="${q.figure}" alt="${esc(q.figureAlt||'Two contour maps with elliptical level curves labeled 1 through 4. Map A has equally spaced ellipses, and Map B has progressively closer ellipses.')}" loading="lazy"></figure>`:''}
const COPY_ICON='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const COPIED_ICON='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const GUIDE_ICON='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';
const STRIKE_ICON='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/></svg>';
function chapterCard(q,idx=0){const blind=isBlindTest(),submitted=isSubmittedTest(),hasGuides=!blind&&data.guides.some(g=>inReview(g));const tagHtml=blind?`Question ${idx+1}`:`${(chemExams.has(q.review)||q.review===MATH_308_EXAM_1)?esc(data.topics[sectionOf(q)]||sectionOf(q)):q.section+' · '+esc((data.topics[q.section]||q.section).replace(q.section+' · ',''))}${q.extension?'<span class="extension">EXTENSION</span>':''}${q.practiceSet==='engr-hard-new'?'<span class="extension">NEW HARD PRACTICE</span>':q.practiceSet==='quiz-challenge-oct12'?'<span class="extension">QUIZ CHALLENGE</span>':q.practiceSet==='exam-practice-oct13'?'<span class="extension">EXAM PRACTICE</span>':q.practiceSet==='wir56-practice'?'<span class="extension">WIR PRACTICE</span>':q.practiceSet==='level-curves'?'<span class="extension">GRAPH PRACTICE</span>':q.practiceSet==='linear-approximation'?'<span class="extension">LINEAR APPROXIMATION</span>':q.practiceSet==='final-hard-practice'?'<span class="extension">HARD PRACTICE</span>':q.practiceSet==='chem-final-notes'?'<span class="extension">NOTES PRACTICE</span>':q.practiceSet==='final-new'?'<span class="extension">EPIC VARIANT</span>':q.practiceSet==='final-gap'?'<span class="extension">EPIC GAP PRACTICE</span>':''}${q.kind==='conceptual'?'<span class="extension">CONCEPTUAL</span>':''}${q.choices?'<span class="extension">MCQ</span>':''}`;return `<article class="card chapter" data-id="${q.id}">${questionLabelControl()}<div class="card-top"><span class="tag">${tagHtml}</span>${cardStatusPillsHtml(q.id,blind)}<div class="card-actions"><button class="copy-problem" title="Copy problem" aria-label="Copy problem ${esc(blind?'Question '+(idx+1):displayQuestionId(q))}" aria-live="polite">${COPY_ICON}</button>${hasGuides?`<button class="open-guide" title="Open related review guide" aria-label="Open review guide for ${esc(displayQuestionId(q))}">${GUIDE_ICON}<span>Guide</span></button>`:''}<button class="bookmark ${state[q.id]?.saved?'on':''}" aria-pressed="${!!state[q.id]?.saved}" aria-label="Bookmark question ${esc(blind?'Question '+(idx+1):displayQuestionId(q))}">${state[q.id]?.saved?'★ Saved':'☆ Save'}</button></div></div><div class="chapter-body">${blind?'':`<h3>${esc(displayQuestionId(q))} · ${esc(q.title)}</h3>${chemistryLabel(q)}${q.review==='chem-117-lab'?`<p class="chemistry-path"><span class="source-badge">${esc(q.source)}</span></p>`:''}${(q.review==='chapter15'||q.review==='final-review')?`<p class="chemistry-path"><span class="source-badge">${esc(q.source||'Practice')}${q.sourceQuestion?' · Q'+esc(q.sourceQuestion):''}</span></p>`:''}`}${paragraphs(q.body)}${chemExams.has(q.review)?questionFigure(q):''}${choiceList(q)}${questionExtras(q)}${!chemExams.has(q.review)?questionFigure(q):''}</div>${blind?'':`<div class="card-bottom"><button class="reveal" aria-expanded="${submitted?'true':'false'}">${submitted?'Hide answer':'Reveal answer'}</button><label class="done"><input type="checkbox" ${reviewedNow(q.id)?'checked':''}> Reviewed</label></div><div class="answer chapter-body"${submitted?'':' hidden'}><span class="tag">ANSWER KEY · ${esc(displayQuestionId(q))}</span>${paragraphs(q.answer.blocks)}</div>`}</article>`}
function answerKeyCard(q){return `<article class="card key-card">${questionLabelControl()}<div class="card-top"><h3>${esc(displayQuestionId(q))} · ${esc(q.title)}</h3></div><div class="chapter-body">${['chem-117-lab','engr-exam2'].includes(q.review)&&q.choices?`<p><strong>${q.correctChoices.map(i=>String.fromCharCode(65+i)+'. '+rich(q.choices[i])).join('<br>')}</strong></p>`:''}${paragraphs(q.answer.blocks)}</div></article>`}
function guideTable({headers,rows}){
 const head=headers.map(label=>`<th scope="col">${rich(label)}</th>`).join('');
 const body=rows.map(([label,...cells])=>`<tr><th scope="row">${rich(label)}</th>${cells.map(cell=>`<td>${rich(cell)}</td>`).join('')}</tr>`).join('');
 return `<div class="guide-table-scroll" tabindex="0" role="region" aria-label="Molecular shapes and polarity table"><table class="guide-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}
function guideFigures(figures){
 if(!figures?.length)return '';
 return `<div class="guide-photos">${figures.map(f=>`<figure><img src="${esc(f.figure)}" alt="${esc(f.alt)}" loading="lazy"><figcaption><strong>${esc(f.alt)}</strong><br><a href="${esc(f.source)}">${esc(f.author)}</a> · <a href="${esc(f.licenseUrl)}">${esc(f.license)}</a></figcaption></figure>`).join('')}</div>`;
}
function blockText(blocks){return (blocks||[]).map(b=>typeof b==='string'?b:b.code??b.math??b.heading??'').join(' ')}
function searchableText(q){return [q.id,q.title,q.section,data.topics[q.section],data.topics[sectionOf(q)],q.source,q.familyTitle,q.intro,q.latex,q.hint,...(q.hints||[]),blockText(q.body),...(q.choices||[]),blockText(q.answer?.blocks),...(q.sections||[]).map(s=>s.title+' '+blockText(s.body))].filter(Boolean).join(' ').toLowerCase()}
function finalGuidePages(){return data.guides.filter(g=>inReview(g,'final-review')).sort((a,b)=>a.section==='Method Guide'?-1:b.section==='Method Guide'?1:a.section.localeCompare(b.section,undefined,{numeric:true}))}
function finalGuideNavigation(){return '<nav class="guide-drawer-nav final-guide-pages" aria-label="Final review guide units">'+finalGuidePages().map(g=>`<button type="button" class="guide-jump-btn" data-guide-unit="${esc(g.section)}" aria-current="${$('#topic').value===g.section?'page':'false'}">${esc(g.section==='Method Guide'?'Overview':g.section+' · '+(data.topics[g.section]||g.title).replace(new RegExp('^'+g.section.replace('.','\\.')+'\\s*[·–—]\\s*'),''))}</button>`).join('')+'</nav>'}
const FINAL_REVIEW_PACKET_SETS=new Set(['final-practice-exam','final-exam-review']);
const FINAL_QUESTION_SETS=new Set(['review-packets','original-practice']);
function matchesFinalQuestionSet(q){
  if(review!=='final-review'||tab==='guides'||!finalQuestionSet)return true;
  const fromPacket=FINAL_REVIEW_PACKET_SETS.has(q.practiceSet);
  return finalQuestionSet==='review-packets'?fromPacket:!fromPacket;
}
function syncFinalQuestionSets(){
  $('#final-question-sets').hidden=review!=='final-review'||tab==='guides'||!!roundIds;
  document.querySelectorAll('[data-final-set]').forEach(button=>{
    const active=button.dataset.finalSet===finalQuestionSet;
    button.classList.toggle('selected',active);
    button.setAttribute('aria-pressed',String(active));
  });
}
document.querySelectorAll('[data-final-set]').forEach(button=>{
  button.onclick=()=>{
    if(review!=='final-review'||tab==='guides'||roundIds)return;
    finalQuestionSet=button.dataset.finalSet;
    updateUnitUrl();
    render();
  };
});
let pendingSearch;
function render(){if(pendingSearch){clearTimeout(pendingSearch);pendingSearch=null}if(review==='final-review'&&tab==='guides'){const pages=finalGuidePages(),selected=filterValues('#topic').find(unit=>pages.some(g=>g.section===unit));$('#topic').value=selected||'Method Guide';updateUnitUrl()}let topic=$('#topic').value,query=$('#search').value.toLowerCase(),status=$('#status').value;const blind=isBlindTest(),submitted=isSubmittedTest();document.body.classList.toggle('test-blind',blind);if(blind&&tab==='answers')tab='questions';$('#status').hidden=tab==='guides'||tab==='answers';$('#shuffle').hidden=tab==='guides'||tab==='answers'||blind;$('#chem-family').hidden=!(reviewConfig().families||[]).length||tab==='guides';let items=tab==='guides'?data.guides:currentQuestions();const filters=readFilters(),families=filterValues('#chem-family');items=items.filter(q=>inReview(q)&&matchesFinalQuestionSet(q)&&multiMatch(q,filters)&&familyMatch(q,families)&&(!query||searchableText(q).includes(query))&&(tab!=='saved'||state[q.id]?.saved)&&(!$('#mistakes-only').checked||roundIds?.includes(q.id)||state[q.id]?.mistake===true)&&directionMatches(q));lastFilteredIds=items.map(q=>q.id);if(roundIds&&tab!=='guides'&&tab!=='answers'){items=items.filter(q=>roundIds.includes(q.id)).sort((a,b)=>roundIds.indexOf(a.id)-roundIds.indexOf(b.id));if(submitted&&testWrongOnly&&testWrongIds)items=items.filter(q=>testWrongIds.has(q.id))}visibleQuestionIds=tab==='guides'?[]:items.map(q=>q.id);const resetPageButton=$('#reset-page-progress');resetPageButton.hidden=tab==='guides';resetPageButton.disabled=!visibleQuestionIds.length;if(order&&!roundIds&&tab!=='guides'&&tab!=='answers')items.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));$('#list-title').textContent=tab==='guides'?'Review guides':tab==='saved'?'Bookmarks':tab==='answers'?(data.reviews.find(r=>r.id===review)?.answerOnly||review==='chapter15'?'Answer key':'Answer key · answers & explanations'):blind?'Test Mode':submitted&&testWrongOnly?'Test Mode · Wrong questions':submitted?'Test Mode · Results':'Questions';$('#result-count').textContent=items.length+(tab==='guides'?(items.length===1?' guide':' guides'):(items.length===1?' question':' questions'));const cardsHtml=items.map((q,i)=>tab==='guides'?`<article class="card guide"><div class="card-top"><h2>${esc(chemExams.has(q.review)?q.section.replace('CHEM ', 'Chapter '):q.section)} · ${esc(q.title)}</h2></div><div class="chapter-body">${paragraphs(q.body)}${(q.sections||[]).map(s=>`<section class="guide-section"><h3>${esc(s.title)}</h3>${s.body.map(b=>b.table?guideTable(b.table):paragraphs([b])).join('')}${guideFigures(s.figures)}</section>`).join('')}</div></article>`:tab==='answers'?answerKeyCard(q):q.latex?integralCard(q,i):chapterCard(q,i)).join('');$('#list').innerHTML=(review==='final-review'&&tab==='guides'?finalGuideNavigation():'')+(cardsHtml||'<div class="empty">'+(submitted&&testWrongOnly?'No wrong questions in this test!':'No matches. Try another filter.')+'</div>')+testFooterHtml();if(submitted&&tab!=='guides'&&tab!=='answers'){for(const card of $('#list').querySelectorAll('article[data-id]')){const q=data.questions.find(x=>x.id===card.dataset.id);if(q)applyChoiceFeedback(card,q)}}document.body.classList.toggle('hide-strike-controls',!showStrikeControls);$('#strike-control').hidden=tab==='guides'||tab==='answers'||!currentQuestions().some(q=>q.choices);summary();syncFinalQuestionSets();syncMultiFilters();syncRoundControls();syncReferenceRail();syncActiveFilters();syncTabTransition();syncControlToggles();if(!document.body?.classList?.contains?.('home-view'))recordResumeSnapshot();}
function setReview(id){if(id==='chem-9')id='chem-6-8';document.body.classList.remove('home-view');clearRoundState();$('#mistakes-only').checked=false;$('#pols-direction').value='';$('#source-label-control').hidden=!chemExams.has(id);review=data.reviews.some(r=>r.id===id)?id:'easy';setActiveFolder(folderForReview(review));buildFolders();finalQuestionSet='';let r=data.reviews.find(r=>r.id===review);buildFamilyIndex();buildOrderIndex();$('#chem-family').innerHTML='<option value="">All concepts</option>';for(const f of r.families||[])$('#chem-family').add(new Option(f.title,f.id));$('#review-title').textContent=r.title;$('#periodic-container').hidden=!chemExams.has(review);document.body.classList.toggle('periodic-open',chemExams.has(review)&&!!document.querySelector('#periodic-container details[open]'));document.querySelectorAll('#status option[data-chemistry]').forEach(o=>o.hidden=!chemExams.has(review));$('#course-label').textContent=reviewDisplayTitle(review)||r.course;document.querySelectorAll('[data-review]').forEach(b=>{b.classList.toggle('active',b.dataset.review===review);b.setAttribute('aria-pressed',String(b.dataset.review===review))});$('#topic').innerHTML='<option value="">All topics</option>';let topics=sortSections([...new Set([...currentQuestions(),...data.guides.filter(q=>inReview(q))].map(q=>sectionOf(q)))]);for(let s of topics)$('#topic').add(new Option(data.topics[s]||s,s));$('#status').value='all';$('#search').value='';document.querySelectorAll('#status option[data-exam3]').forEach(o=>o.hidden=review!=='chapter15');document.querySelectorAll('#status option[data-engr-exam2]').forEach(o=>o.hidden=review!=='engr-exam2');$('#status option[value="chem-final-notes"]').hidden=review!=='chem-final'&&review!==EPIC;document.querySelectorAll('#status option[data-chem-epic]').forEach(o=>o.hidden=review!==EPIC);$('#status option[value="extension"]').hidden=review!=='chapter14';$('#status option[value="new"]').hidden=review!=='chapter14';$('#status option[value="exam"]').hidden=review!=='chapter14';$('#status option[value="mcq"]').hidden=!currentQuestions().some(q=>q.choices);$('#status option[value="frq"]').hidden=!['engr-module-8-9','chapter15','final-review',MATH_308_EXAM_1].includes(review);$('#status option[value="coding"]').hidden=!['engr-module-8-9','engr-exam2'].includes(review);$('#engr-downloads').hidden=!['engr-module-8-9','engr-exam2'].includes(review);$('#status option[value="conceptual"]').hidden=!chemExams.has(review);$('#status option[value="wir56"]').hidden=review!=='chapter14';$('#status option[value="graphs"]').hidden=review!=='chapter14';$('#status option[value="linear"]').hidden=review!=='chapter14';tab=review==='chem-117-lab'&&document.documentElement?.dataset?.layout==='orbit'?'questions':r.defaultTab||(r.guidesOnly?'guides':'questions');$('#search').placeholder=r.guidesOnly?'Search guides, formulas, or concepts…':'Search questions or topics…';document.body.classList.toggle('guides-only',!!r.guidesOnly);order=null;document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('selected',x.dataset.tab===tab));try{localStorage.setItem('practice-selected-review',review)}catch{}history.replaceState(null,'','?review='+review);markUnit();render()}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(isBlindTest()&&b.dataset.tab==='answers')return;tab=b.dataset.tab;if(review==='final-review'&&tab!=='guides'&&filterValues('#topic').some(unit=>!currentQuestions().some(q=>sectionOf(q)===unit)))$('#topic').value='';updateUnitUrl();document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('selected',x===b));render()});$('#search').oninput=()=>{
 clearRoundState();
 if(typeof matchMedia==='function'&&matchMedia('(any-pointer: coarse), (max-aspect-ratio: 3/5)').matches&&$('#search').value){
  clearTimeout(pendingSearch);pendingSearch=setTimeout(render,110);
 }else render();
};$('#topic').onchange=()=>{updateUnitUrl();render()};$('#status').onchange=()=>{if(chemExams.has(review))updateUnitUrl();render()};function reorderVisibleCardsFast(){
 const listEl=$('#list');
 if(!listEl||typeof document.createDocumentFragment!=='function'||roundIds||tab==='guides'||tab==='answers'||isBlindTest())return false;
 const cards=Array.from(listEl.querySelectorAll('article.card[data-id]'));
 if(!cards.length||cards.length!==visibleQuestionIds.length)return false;
 const byId=new Map(cards.map(c=>[c.dataset.id,c]));
 const base=currentQuestions().filter(q=>inReview(q)&&matchesFinalQuestionSet(q)&&multiMatch(q)&&familyMatch(q)&&(!$('#search').value||searchableText(q).includes($('#search').value.toLowerCase()))&&(tab!=='saved'||state[q.id]?.saved)&&(!$('#mistakes-only').checked||state[q.id]?.mistake===true)&&directionMatches(q));
 if(order)base.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
 const nextIds=base.map(q=>q.id);
 if(nextIds.length!==cards.length||nextIds.some(id=>!byId.has(id)))return false;
 visibleQuestionIds=nextIds;
 lastFilteredIds=nextIds;
 const frag=document.createDocumentFragment();
 for(const id of nextIds)frag.appendChild(byId.get(id));
 const footer=listEl.querySelector('.test-footer');
 if(footer)footer.before(frag);else listEl.appendChild(frag);
 syncControlToggles();
 if(!document.body?.classList?.contains?.('home-view'))recordResumeSnapshot();
 return true;
}
function reshuffleQuestions(){
 order=currentQuestions().map(q=>q.id);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 if(!reorderVisibleCardsFast())render();
}
function syncReshuffleButton(){
 if(typeof document==='undefined'||typeof document.createElement!=='function')return;
 const shuf=$('#shuffle');
 if(!shuf)return;
 let btn=$('#reshuffle');
 if(!btn&&shuf.after){
  btn=document.createElement('button');
  btn.type='button';
  btn.id='reshuffle';
  btn.className='reshuffle-btn';
  btn.title='Reshuffle question order';
  btn.setAttribute('aria-label','Reshuffle question order');
  btn.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';
  shuf.after(btn);
  btn.onclick=()=>{
   btn.classList?.remove?.('spinning');
   void btn.offsetWidth;
   btn.classList?.add?.('spinning');
   reshuffleQuestions();
  };
 }
 if(btn)btn.hidden=!!shuf.hidden;
}
function syncControlToggles(){
 const shuf=$('#shuffle');
 if(shuf){
  shuf.classList?.toggle?.('active',!!order);
  shuf.setAttribute?.('aria-pressed',String(!!order));
 }
 const strikeLbl=$('#strike-control');
 if(strikeLbl){
  strikeLbl.classList?.toggle?.('active',!!showStrikeControls);
  strikeLbl.setAttribute?.('aria-pressed',String(!!showStrikeControls));
 }
 syncReshuffleButton();
}
$('#shuffle').onclick=()=>{if(order){order=null;if(!reorderVisibleCardsFast())render()}else{reshuffleQuestions()}};$('#list').onclick=async e=>{const guideUnit=e.target.closest('[data-guide-unit]');if(guideUnit){$('#topic').value=guideUnit.dataset.guideUnit;updateUnitUrl();render();window.scrollTo({top:0});return}if(e.target.closest('#test-footer-submit')){submitTest();return}if(e.target.closest('#test-footer-wrong')){toggleTestWrongOnly();return}if(e.target.closest('#test-footer-new')){$('#start-practice-round')?.click();return}if(e.target.closest('#test-footer-end')){$('#end-practice-round')?.click();return}let card=e.target.closest('[data-id]');if(!card)return;let id=card.dataset.id;const strike=e.target.closest('.choice-strike');if(strike){const idx=Number(strike.dataset.strike),q=data.questions.find(x=>x.id===id);if(q){state[id]||={};const cur=new Set(crossedChoices(q));if(cur.has(idx))cur.delete(idx);else cur.add(idx);state[id].choiceVersion=q.choiceVersion;state[id].crossed=[...cur];const on=cur.has(idx),letter=String.fromCharCode(65+idx);strike.setAttribute('aria-pressed',String(on));strike.title=on?'Restore option '+letter:'Cross out option '+letter;strike.setAttribute('aria-label',strike.title);strike.closest('.mcq-row')?.classList.toggle('crossed',on);save()}return}const copy=e.target.closest('.copy-problem');if(copy){await copyProblem(id,copy);return}if(e.target.closest('.open-guide')){openGuideForQuestion(id);return}if(e.target.closest('.bookmark')){state[id]||={};state[id].saved=!state[id].saved;save();let b=card.querySelector('.bookmark');b.classList.toggle('on',state[id].saved);b.textContent=state[id].saved?'★ Saved':'☆ Save';b.setAttribute('aria-pressed',String(state[id].saved));if(tab==='saved')render()}if(e.target.closest('.reveal')){if(isBlindTest())return;let a=card.querySelector('.answer'),b=card.querySelector('.reveal');a.hidden=!a.hidden;b.textContent=a.hidden?'Reveal answer':'Hide answer';b.setAttribute('aria-expanded',String(!a.hidden));if(!a.hidden)gradeAttempt(card,data.questions.find(q=>q.id===id))}};$('#list').oninput=e=>{if(!e.target.matches('[data-draft]'))return;let id=e.target.closest('[data-id]').dataset.id;state[id]||={};state[id].draft=e.target.value;save()};$('#list').onchange=e=>{if(e.target.matches('[data-hide-question-labels]')){setQuestionLabelsHidden(e.target.checked);return}if(e.target.matches('[data-draft]'))return;let card=e.target.closest('[data-id]');if(!card)return;state[card.dataset.id]||={};if(e.target.matches('[data-choice]')){clearAttempt(card);state[card.dataset.id].choiceVersion=data.questions.find(q=>q.id===card.dataset.id)?.choiceVersion;state[card.dataset.id].choices=[...card.querySelectorAll('[data-choice]:checked')].map(el=>Number(el.dataset.choice));save();return}if(roundIds?.includes(card.dataset.id)){if(e.target.checked)roundReviewed.add(card.dataset.id);else roundReviewed.delete(card.dataset.id)}setReviewMark(card.dataset.id,e.target.checked);save();if(filterValues('#status').some(s=>s==='done'||s==='todo'))render()};$('#export').onclick=()=>{let a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.href=url;a.download='practice-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('#import').onchange=async e=>{try{let s=JSON.parse(await e.target.files[0].text());if(!s||Array.isArray(s)||typeof s!=='object')throw Error();for(let q of data.questions)if(s[q.id]&&typeof s[q.id]==='object')state[q.id]={done:!!s[q.id].done,saved:!!s[q.id].saved,mistake:s[q.id].mistake===true,lastResult:s[q.id].lastResult,...(s[q.id].done&&typeof s[q.id].reviewedOn==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s[q.id].reviewedOn)?{reviewedOn:s[q.id].reviewedOn}:{}),...(q.kind==='frq'||q.kind==='coding'?{draft:typeof s[q.id].draft==='string'?s[q.id].draft:''}:{}),...(q.choices?{choices:validChoices(q,!q.choiceVersion||s[q.id].choiceVersion===q.choiceVersion?s[q.id].choices:[]),crossed:validChoices({...q,multiple:true},!q.choiceVersion||s[q.id].choiceVersion===q.choiceVersion?s[q.id].crossed:[]),choiceVersion:q.choiceVersion}:{})};save();render()}catch{alert('Choose a valid progress file exported from this site.')}e.target.value=''};
// The Android package includes the actual site and an offline question set.
// Give a fresh catalog a short head start. A late response is saved for next launch,
// never swapped beneath an active test, draft or open mind map.
async function readQuestionBank(){
 const parse=async r=>{
  if(!r?.ok)throw Error('Missing question bank');
  const v=await r.json();
  if(!Array.isArray(v.questions)||!Array.isArray(v.reviews)||!Array.isArray(v.guides))throw Error('Incomplete question bank');
  return v
 };
 const src='data.json?v=math-308-quick-ivps-2026-12-13';
 if(!window.orbitNative)return fetch(src).then(parse);
 const stored=async()=>{
   try{return await parse(await (await caches.open('orbit-questions-v1')).match('data.json'))}
   catch{return fetch('data.json?bundle=1').then(parse)}
 };
 if(!navigator.onLine)return stored();
 const latest=fetch('data.json',{cache:'no-cache'}).then(async response=>{
   const copy=response.clone(),next=await parse(response);
   if(window.caches)caches.open('orbit-questions-v1').then(c=>c.put('data.json',copy)).catch(()=>{});
   return next
 }).catch(()=>null);
 return (await Promise.race([latest,new Promise(resolve=>setTimeout(()=>resolve(null),850))]))||stored()
}
const questionDataReady=readQuestionBank().then(d=>{data=d;initializePolsChoiceShuffle();buildFolders();document.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>chooseUnit(b.dataset.review,b.dataset.unit||''));let saved;try{saved=localStorage.getItem('practice-selected-review')}catch{}const params=new URLSearchParams(location.search);if(!params.get('review')){showHome();return}setReview(params.get('review'));if(review==='final-review'&&FINAL_QUESTION_SETS.has(params.get('set'))){finalQuestionSet=params.get('set');updateUnitUrl();render()}if(params.get('tab')==='guides'&&data.guides.some(g=>inReview(g))){tab='guides';document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab));render()}if(review==='engr-exam2'&&params.get('set')==='everything'){$('#status').value='engr-everything';render()}if(review==='chapter15'&&['exam3-new','exam3-source'].includes(params.get('set'))){$('#status').value=params.get('set');render()}if(chemExams.has(review)&&params.get('set')==='chem-figures'){$('#status').value='chem-figures';$('#status').onchange()}if(review===EPIC){if(EPIC_LINK_SETS.includes(params.get('set')))$('#status').value=params.get('set');if([...$('#chem-family').options].some(o=>o.value&&o.value===params.get('family')))$('#chem-family').value=params.get('family');updateUnitUrl();render()}if(params.get('unit')&&[...$('#topic').options].some(o=>o.value===params.get('unit'))){$('#topic').value=params.get('unit');updateUnitUrl();render()}if(review==='chapter14'){const sets={'quiz-challenge-oct12':'new','exam-practice-oct13':'exam','wir56-practice':'wir56','level-curves':'graphs','linear-approximation':'linear'};const selectedSet=params.get('set');if(sets[selectedSet]){$('#status').value=sets[selectedSet];history.replaceState(null,'','?review=chapter14&set='+selectedSet);render()}}}).catch(()=>$('#list').innerHTML='<div class="empty">The review could not load. Please refresh to try again.</div>');
const sidebarToggle=$('#sidebar-toggle');function setSidebar(collapsed,persist=true){document.body.classList.toggle('sidebar-collapsed',collapsed);if($('#sidebar')){$('#sidebar').hidden=false;$('#sidebar').setAttribute?.('aria-hidden',String(collapsed));try{$('#sidebar').inert=collapsed}catch{}}sidebarToggle.setAttribute('aria-expanded',String(!collapsed));sidebarToggle.setAttribute('aria-label',collapsed?'Show sidebar':'Hide sidebar');if(persist){try{localStorage.setItem('practice-sidebar-collapsed',String(collapsed))}catch{}}}let isHomeInit=true;try{isHomeInit=!new URLSearchParams(typeof location!=='undefined'?location.search:'').get('review')}catch{}let sidebarCollapsed=isHomeInit;if(!isHomeInit){try{const sc=localStorage.getItem('practice-sidebar-collapsed');sidebarCollapsed=sc===null?(typeof window!=='undefined'&&window.innerWidth<=900):sc==='true'}catch{}}setSidebar(sidebarCollapsed,false);sidebarToggle.onclick=()=>setSidebar(!document.body.classList.contains('sidebar-collapsed'),!document.body.classList?.contains?.('home-view'));
if(typeof document!=='undefined'&&document.addEventListener){
 document.addEventListener('click',e=>{
  if(typeof window!=='undefined'&&window.innerWidth<=900&&!document.body.classList.contains('sidebar-collapsed')){
   if(!e.target?.closest?.('#sidebar,#sidebar-toggle'))setSidebar(true);
  }
 });
}


const activeFolderKey='practice-active-folder-v1';
let activeFolderId='semester-1';
try{const savedFolder=localStorage.getItem(activeFolderKey);if(savedFolder)activeFolderId=savedFolder}catch{}
const HOME_FOLDERS=[
 {
  id:'semester-1',
  title:'2026 First Semester',
  subjects:[
   ['Calculus · MATH 251',[['chapter14','Chapter 14','All Chapter 14'],['chapter15','Chapter 15','All Chapter 15'],['final-review','Final Review','All Final Review']]],
   ['Chemistry · CHEM 107',[['chem-quick-review','Before the Test · Quick Review','All quick-review cards'],['chem-1-5','Exam 1 · Chapters 1–5','All Chapters 1–5'],['chem-6-8','Exam 2 · Chapters 6–8','All Chapters 6–8'],['chem-final','Final Exam Review','All Final Review'],['chem-mock-final','MOCK EXAM','All MOCK EXAM'],['chem-final-2','Final Review 2','All Final Review 2'],['chem-final-hard','Final Review · Hard Practice','All Hard Practice'],['chem-most-missed','Most Missed Practice','All Most Missed Practice'],['chem-final-epic','Final Review EPIC','All Final Review EPIC']]],
   ['Chemistry Lab · CHEM 117',[['chem-117-lab',null,'All five labs']]],
   ['Engineering · ENGR 102',[['engr-module-8-9','Modules 8, 9 & 11','All Modules 8, 9 & 11'],['engr-exam2','Exam 2 review','All Exam 2 review']]],
   ['Political Science · POLS 207',[['pols-exam-2',null,'All Exam 2 vocabulary']]]
  ]
 },
 {
  id:'semester-2',
  title:'2026 Second Semester',
  subjects:[
   ['Differential Equations · MATH 308',[[MATH_308_EXAM_1,'Exam 1 · First-Order Differential Equations','All First-Order Problems']]],
   ['Linear Algebra · MATH 304',[]],
   ['Newtonian Mechanics for Engineering and Science · PHYS 206',[]],
   ['Experimental Physics and Engineering Lab II - Mechanics · PHYS/ENGR 216',[]],
   ['Principles of Statistics I · STAT 211',[]]
  ]
 },
 {
  id:'daily-integrals',
  title:'Daily Integrals',
  integrals:[['easy','Easy'],['medium','Medium']]
 },
 {
  id:'weekly-history',
  title:'Weekly History',
  weekly:true
 }
];
function folderForReview(id){
 for(const folder of HOME_FOLDERS){
  if(folder.integrals?.some(([rid])=>rid===id))return folder.id;
  if(folder.subjects?.some(([,units])=>units.some(([rid])=>rid===id)))return folder.id;
 }
 return 'semester-1';
}
function getWeeklyWorkedSubjects(dateKey=localDateKey()){
 if(!data?.questions)return [];
 const weekKeys=new Set(computeStreakStats(dateKey).week.map(d=>d.key));
 const countUnique=ids=>{
  const seen=new Set();
  for(const q of data.questions){
   if(ids.some(rid=>inReview(q,rid))&&state[q.id]?.done&&weekKeys.has(state[q.id].reviewedOn))seen.add(q.id);
  }
  return seen.size;
 };
 const results=[];
 for(const folder of HOME_FOLDERS){
  if(folder.weekly)continue;
  if(folder.integrals){
   const reviews=folder.integrals.map(([id,label])=>({id,label,allLabel:label,unitTitle:'',count:countUnique([id])})).filter(r=>r.count>0);
   if(reviews.length){
    results.push({id:'daily',name:'Daily Integrals',code:'Daily',fullName:'Daily Integrals',totalWeekly:countUnique(reviews.map(r=>r.id)),reviews});
   }
   continue;
  }
  for(const [name,units] of (folder.subjects||[])){
   if(!units?.length)continue;
   const reviews=units.map(([id,unitTitle,allLabel])=>({id,label:unitTitle||allLabel||name.split('·')[0].trim(),allLabel:allLabel||unitTitle||name,unitTitle:unitTitle||'',count:countUnique([id])})).filter(r=>r.count>0);
   if(!reviews.length)continue;
   const parts=name.split('·').map(s=>s.trim());
   results.push({id:reviews[0].id,name:parts[0]||name,code:parts[1]||parts[0]||name,fullName:name,totalWeekly:countUnique(reviews.map(r=>r.id)),reviews});
  }
 }
 return results;
}
function setActiveFolder(id){
 activeFolderId=HOME_FOLDERS.some(f=>f.id===id)?id:'semester-1';
 try{localStorage.setItem(activeFolderKey,activeFolderId)}catch{}
}
function wireSidebarClicks(){
 const container=$('#subject-folders');
 if(!container)return;
 container.onclick=e=>{
  const button=e.target?.closest?.('[data-review]');
  if(button)chooseUnit(button.dataset.review,button.dataset.unit||'');
 };
}
// Section names belong to the data bundle, independent of review progress.
const folderSections=new WeakMap();
function buildFolders(){
 const container=$('#subject-folders');
 if(!container)return;
 if(!folderSections.has(data))folderSections.set(data,new Map());
 const cache=folderSections.get(data);
 const renderFolder=folder=>{
 const unitButtons=(id,label)=>{const sections=cache.get(id)||sortSections([...new Set([...data.questions,...data.guides].filter(q=>inReview(q,id)).map(q=>sectionOf(q,id)))],id);cache.set(id,sections);return `<div class="unit-list"><button class="course" data-review="${id}" data-unit="">${esc(label)}</button>`+sections.map(s=>`<button class="course unit" data-review="${id}" data-unit="${esc(s)}">${esc(data.topics[s]||s)}</button>`).join('')+'</div>'};
 let bodyHtml='';
 if(folder.weekly){
  const worked=getWeeklyWorkedSubjects();
  bodyHtml=worked.length?worked.map(sub=>{
   const single=sub.reviews.length===1&&!sub.reviews[0].unitTitle;
   const inner=single?unitButtons(sub.reviews[0].id,sub.reviews[0].allLabel):sub.reviews.map(r=>`<details class="unit-folder"><summary>${esc(r.unitTitle||r.label)}</summary><div class="folder-body">${unitButtons(r.id,r.allLabel)}</div></details>`).join('');
   return `<details class="subject-folder" open><summary>${esc(sub.fullName)}</summary><div class="folder-body">${inner}</div></details>`;
  }).join(''):`<details class="subject-folder" open><summary>This Week</summary><div class="folder-body"><p class="sidebar-empty">No courses worked on this week yet.</p></div></details>`;
 }else if(folder.integrals){
  const keepOpen=!document.body.classList?.contains?.('home-view');
  bodyHtml=`<details class="subject-folder"${keepOpen?' open':''}><summary>Integrals Practice</summary><div class="folder-body"><div class="unit-list">${folder.integrals.map(([id,label])=>`<button class="course" data-review="${esc(id)}">${esc(label)}</button>`).join('')}</div></div></details>`;
 }else{
  bodyHtml=folder.subjects.map(([name,units])=>{
   if(!units.length)return `<details class="subject-folder"><summary>${esc(name)}</summary><div class="folder-body"><p class="sidebar-empty">No practice sets added yet.</p></div></details>`;
   const single=units.length===1&&!units[0][1];
   const inner=single?unitButtons(units[0][0],units[0][2]):units.map(([id,unitTitle,allLabel])=>`<details class="unit-folder"><summary>${esc(unitTitle)}</summary><div class="folder-body">${unitButtons(id,allLabel)}</div></details>`).join('');
   return `<details class="subject-folder"><summary>${esc(name)}</summary><div class="folder-body">${inner}</div></details>`;
  }).join('');
 }
 return bodyHtml;
 };
 const folderLink=$('#sidebar-folder-link');
 if(folderLink)folderLink.textContent='All folders';
 container.innerHTML=HOME_FOLDERS.map(folder=>'<details class="bank-folder" data-folder="'+esc(folder.id)+'"'+(folder.id===activeFolderId?' open':'')+'><summary>'+esc(folder.title)+'</summary>'+renderFolder(folder)+'</details>').join('');
 wireSidebarClicks();
}
function markUnit(){const unit=$('#topic').value;document.querySelectorAll('[data-review]').forEach(b=>{const active=b.dataset.review===review&&(b.dataset.unit||'')===unit;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));if(active){let parent=b.parentElement;while(parent){if(parent.classList?.contains?.('bank-folder')&&parent.dataset.folder!==activeFolderId)break;if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement}}})}
function updateUnitUrl(){const params=new URLSearchParams({review});if(review==='final-review'&&finalQuestionSet)params.set('set',finalQuestionSet);if(tab==='guides')params.set('tab','guides');if($('#topic').value)params.set('unit',$('#topic').value);if(chemExams.has(review)&&$('#status').value==='chem-figures')params.set('set',$('#status').value);if(review===EPIC){const sets=filterValues('#status').filter(v=>EPIC_LINK_SETS.includes(v)),fams=filterValues('#chem-family');if(sets.length===1)params.set('set',sets[0]);if(fams.length===1)params.set('family',fams[0])}if(review==='chapter15'&&$('#status').value.startsWith('exam3-'))params.set('set',$('#status').value);if(review==='engr-exam2'&&$('#status').value==='engr-everything')params.set('set','everything');history.replaceState(null,'','?'+params);markUnit()}
function chooseUnit(id,unit){
 const previous=tab,previousSet=finalQuestionSet,same=id===review;
 setReview(id);
 if(same){tab=previous;finalQuestionSet=previousSet;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab))}
 $('#topic').value=unit;updateUnitUrl();render();
 if(typeof window!=='undefined'){
  const reduced=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dest=unit?($('.controls')||$('.hero')||$('#list')):null;
  const top=dest?.getBoundingClientRect?Math.max(0,(window.scrollY||0)+dest.getBoundingClientRect().top-16):0;
  requestAnimationFrame?.(()=>{try{window.scrollTo?.({top,behavior:reduced?'auto':'smooth'})}catch{window.scrollTo?.(0,top)}});
 }
}
function problemText(q){
 const blind=isBlindTest();
 if(q.latex)return [blind?null:displayQuestionId(q)+' · '+q.title,q.intro,'\\['+q.latex+'\\]'].filter(Boolean).join('\n\n');
 const blocks=(q.body||[]).map(b=>typeof b==='string'?b:b.code!==undefined?'```python\n'+b.code+'\n```':b.math!==undefined?'\\['+b.math+'\\]':b.heading||'');
 let parts=[...(blind?[]:[displayQuestionId(q)+' · '+q.title]),...blocks];
 if(q.choices)parts.push(q.multiple?'Select all that apply.':'Choose one answer.',...q.choices.map((c,i)=>String.fromCharCode(65+i)+'. '+c));
 if(q.figure)parts.push('Figure: '+new URL(q.figure,location.href).href);
 return parts.join('\n\n');
}
function problemHtml(q){
 const blocks=(q.body||[]).map(b=>typeof b==='string'?`<p>${esc(b)}</p>`:b.code!==undefined?`<pre><code>${esc(b.code)}</code></pre>`:b.math!==undefined?`<p>${esc('\\['+b.math+'\\]')}</p>`:b.heading?`<h4>${esc(b.heading)}</h4>`:'');
 const choices=q.choices?`<p><strong>${q.multiple?'Select all that apply.':'Choose one answer.'}</strong></p><ul>${q.choices.map((c,i)=>`<li>${String.fromCharCode(65+i)}. ${esc(c)}</li>`).join('')}</ul>`:'';
 const fig=q.figure?`<p><img src="${esc(new URL(q.figure,location.href).href)}" alt="${esc(q.figureAlt||'Question figure')}"></p>`:'';
 return `<div><p><strong>${esc(displayQuestionId(q)+' · '+q.title)}</strong></p>${blocks.join('')}${choices}${fig}</div>`;
}
async function figurePngBlob(figPath){
 const res=await fetch(figPath);if(!res.ok)throw Error('Image fetch failed');
 const blob=await res.blob();
 if(blob.type==='image/png')return blob;
 const url=URL.createObjectURL(blob);
 try{
  const img=await new Promise((ok,fail)=>{const el=new Image();el.onload=()=>ok(el);el.onerror=fail;el.src=url});
  const scale=blob.type==='image/svg+xml'?2:1;
  const w=(img.naturalWidth||img.width||600)*scale,h=(img.naturalHeight||img.height||400)*scale;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);
  return await new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('Canvas encode failed')),'image/png'));
 }finally{URL.revokeObjectURL(url)}
}
async function copyProblem(id,button){
 const q=data.questions.find(q=>q.id===id);if(!q)return;
 const text=problemText(q);
 try{
  let copied=false;
  if(q.figure&&navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'){
   const textBlob=new Blob([text],{type:'text/plain'});
   const htmlBlob=new Blob([problemHtml(q)],{type:'text/html'});
   try{
    const pngBlob=await figurePngBlob(q.figure);
    await navigator.clipboard.write([new ClipboardItem({'text/plain':textBlob,'text/html':htmlBlob,'image/png':pngBlob})]);
    copied=true;
   }catch{
    try{await navigator.clipboard.write([new ClipboardItem({'text/plain':textBlob,'text/html':htmlBlob})]);copied=true}catch{}
   }
  }
  if(!copied){
   if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
   await navigator.clipboard.writeText(text);
  }
  button.innerHTML=COPIED_ICON+'<span class="action-toast">Copied</span>';button.classList.add('copied');button.setAttribute('aria-label','Copied');
  setTimeout(()=>{button.innerHTML=COPY_ICON;button.classList.remove('copied');button.setAttribute('aria-label','Copy problem '+displayQuestionId(q))},1800);
 }catch{$('#copy-text').value=text;$('#copy-dialog').showModal();$('#copy-text').focus();$('#copy-text').select()}
}
function syncReferenceRail(){
 if(!data)return;
 const isChem=chemExams.has(review);
 const guides=data.guides.filter(g=>inReview(g));
 const showGuide=guides.length>0&&tab!=='guides';
 const container=$('#periodic-container');
 if(!container)return;
 const chemTabs=[$('#periodic-reference'),...document.querySelectorAll('#periodic-container .reference-sheet')].filter(Boolean);
 const formulaScope=review==='chem-quick-review'||review==='chem-final'||review==='chem-mock-final'||review==='chem-final-2'||review==='chem-final-hard'||review===EPIC?'final':'midterm';
 for(const el of chemTabs){
  const scope=el.dataset.formulaScope;
  el.hidden=!isChem||Boolean(scope&&scope!==formulaScope);
  if(el.hidden&&el.open)el.open=false;
 }
 const guidePanel=$('#guide-reference');
 if(guidePanel){
  guidePanel.hidden=!showGuide;
  if(!showGuide&&guidePanel.open)guidePanel.open=false;
  if(showGuide&&guidePanel.dataset.review!==review)renderGuideDrawer(guides);
 }
 container.hidden=!isChem&&!showGuide;
 document.body.classList.toggle('periodic-open',!container.hidden&&!!document.querySelector('#periodic-container details[open]'));
}
function renderGuideDrawer(guides){
 const panel=$('#guide-reference'),nav=$('#guide-reference-nav'),body=$('#guide-reference-body');
 if(!panel||!nav||!body)return;
 panel.dataset.review=review;
 nav.innerHTML=guides.map((g,i)=>`<button type="button" class="guide-jump-btn" data-guide-jump="${i}">${esc(g.section)}${guides.filter(x=>x.section===g.section).length>1?' · '+esc(g.title):''}</button>`).join('');
 nav.onclick=e=>{
  const btn=e.target.closest('[data-guide-jump]');if(!btn)return;
  const target=body.querySelector(`[data-guide-idx="${btn.dataset.guideJump}"]`);
  if(target)scrollGuideTarget(target,body);
 };
 body.innerHTML=guides.map((g,i)=>`<article class="guide-drawer-card" data-guide-idx="${i}" data-guide-section="${esc(g.section)}"><h3>${esc(g.section)} · ${esc(g.title)}</h3>${paragraphs(g.body)}${(g.sections||[]).map((s,j)=>`<section class="guide-section" data-guide-sub="${j}"><h4>${esc(s.title)}</h4>${s.body.map(b=>b.table?guideTable(b.table):paragraphs([b])).join('')}${guideFigures(s.figures)}</section>`).join('')}</article>`).join('');
}
function scrollGuideTarget(target,scroller){
 scroller.querySelectorAll('.guide-highlight').forEach(el=>el.classList.remove('guide-highlight'));
 if(target.getBoundingClientRect&&scroller.getBoundingClientRect){
  const top=Math.max(0,target.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop-8);
  if(scroller.scrollTo)scroller.scrollTo({top,behavior:'smooth'});else scroller.scrollTop=top;
 }else target.scrollIntoView?.({block:'start',behavior:'smooth'});
 target.classList.add('guide-highlight');
 setTimeout(()=>target.classList.remove('guide-highlight'),2200);
}
function guideTokens(text){return String(text||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').split(/\s+/).filter(w=>w.length>2&&!['the','and','for','with','from','that','this','into','using','your','what','which','how','when','practice','problem','question','variant'].includes(w))}
function guideSourceMatches(text,refKind,num){if(!refKind||!num)return false;const re=new RegExp('\\b'+refKind+'\\b([^.;\\n]*)','gi');let m;while((m=re.exec(text))!==null){const nums=[...m[1].matchAll(/#(\d+)\b/g)].map(x=>x[1]);if(nums.includes(String(num)))return true}return false}
function openGuideForQuestion(id){
 const q=data.questions.find(x=>x.id===id);
 const guides=data.guides.filter(g=>inReview(g));
 const panel=$('#guide-reference'),body=$('#guide-reference-body');
 if(!q||!guides.length||!panel||!body)return;
 if(panel.dataset.review!==review)renderGuideDrawer(guides);
 panel.open=true;
 document.body.classList.add('periodic-open');
 const refKind=q.review==='final-review'?(/Practice Exam/i.test(q.source)?'Practice':/Final Exam Review/i.test(q.source)?'Review':''):'';
 const qTokens=new Set(guideTokens([q.familyTitle,q.title,data.topics[q.section],blockText(q.body)].join(' ')));
 let bestGuideIdx=-1,bestGuideScore=-1,bestSubIdx=-1,bestSubScore=0;
 guides.forEach((g,gi)=>{
  let gScore=g.section===sectionOf(q)?100:0;
  if((g.title&&/how to use/i.test(g.title))||g.section==='Method Guide')gScore-=10;
  let localBestSub=-1,localBestSubScore=0;
  (g.sections||[]).forEach((s,si)=>{
   const fullBody=blockText(s.body);
   const sTokens=guideTokens(s.title+' '+fullBody);
   let overlap=0;
   if(refKind&&g.section!=='Method Guide'&&guideSourceMatches(fullBody,refKind,q.sourceQuestion))overlap+=150;
   for(const t of guideTokens(s.title))if(qTokens.has(t))overlap+=3;
   for(const t of sTokens)if(qTokens.has(t))overlap+=1;
   if(overlap>localBestSubScore){localBestSubScore=overlap;localBestSub=si}
  });
  const totalScore=gScore+localBestSubScore;
  if(totalScore>bestGuideScore){bestGuideScore=totalScore;bestGuideIdx=gi;bestSubIdx=localBestSub;bestSubScore=localBestSubScore}
 });
 if(bestGuideIdx<0||bestGuideScore<=0){bestGuideIdx=0;bestSubIdx=-1}
 const guideEl=body.querySelector(`[data-guide-idx="${bestGuideIdx}"]`);
 const subEl=bestSubIdx>=0?guideEl?.querySelector(`[data-guide-sub="${bestSubIdx}"]`):null;
 const target=subEl||guideEl;
 if(target)requestAnimationFrame(()=>scrollGuideTarget(target,body));
 else body.scrollTop=0;
}
$('#copy-close').onclick=()=>$('#copy-dialog').close();


$('#sidebar-close').onclick=()=>setSidebar(true);

// Source labels may be hidden without changing stable progress IDs.
$('#show-source-labels').checked=showSourceLabels;
$('#show-source-labels').onchange=e=>{showSourceLabels=e.target.checked;try{localStorage.setItem('practice-source-labels-v1',String(showSourceLabels))}catch{}render()};
if($('#show-strike-controls')){
 $('#show-strike-controls').checked=showStrikeControls;
 if($('#strike-control')){
  const txt=$('#strike-control').lastChild;
  if(txt&&txt.nodeType===3)txt.textContent=' Cross out';
 }
 $('#show-strike-controls').onchange=e=>{
  showStrikeControls=e.target.checked;
  try{localStorage.setItem('practice-strike-controls-v1',String(showStrikeControls))}catch{}
  document.body.classList.toggle('hide-strike-controls',!showStrikeControls);
  syncControlToggles();
 };
}
function correctChoicesFor(q){
 if(!q?.choices)return [];
 if(Array.isArray(q.correctChoices))return [...q.correctChoices];
 if(Array.isArray(q.correct))return [...q.correct];
 const first=q.answer?.blocks?.find(x=>typeof x==='string')||'';
 const m=first.match(/^([A-F](?:,\s*[A-F])*)\.\s/);
 return m?m[1].split(/,\s*/).map(x=>x.charCodeAt(0)-65).filter(i=>i<q.choices.length):[];
}
function clearAttempt(card){
 card.querySelectorAll('.mcq-option').forEach(el=>{el.classList.remove('choice-correct','choice-wrong');setChoiceWhy(el,'')});
 const answer=card.querySelector('.answer'),reveal=card.querySelector('.reveal');
 if(answer)answer.hidden=true;if(reveal){reveal.textContent='Reveal answer';reveal.setAttribute('aria-expanded','false')}
}
// Why a chosen wrong option is a trap. Data only: options without one show nothing.
function choiceWhy(q,i){const r=q.choiceRationale;return r?r[i]||r[String(i)]||'':''}
function setChoiceWhy(el,text){if(!el.querySelector)return;let why=el.querySelector('.choice-why');if(!text){if(why)why.remove();return}if(!why){why=document.createElement('small');why.className='choice-why';(el.querySelector('span')||el).appendChild(why)}why.textContent='Why not: '+text}
// Use the planner's local calendar. Older completion flags have no known date.
function setReviewMark(id,done=true){
 const record=state[id]||={};
 record.done=done;
 if(done)record.reviewedOn=localDateKey();
 else delete record.reviewedOn;
}
function markReviewed(card){const id=card.dataset.id;if(roundIds?.includes(id))roundReviewed.add(id);setReviewMark(id);const box=card.querySelector('.done input');if(box)box.checked=true;save()}
$('#list').addEventListener('toggle',e=>{if(e.target.matches('details.answer-panel[open]'))markReviewed(e.target.closest('[data-id]'))},true);
function applyChoiceFeedback(card,q){if(!card||!q?.choices)return;const chosen=selectedChoices(q),correct=correctChoicesFor(q);card.querySelectorAll('.mcq-option').forEach((el,i)=>{el.classList.toggle('choice-correct',correct.includes(i));el.classList.toggle('choice-wrong',chosen.includes(i)&&!correct.includes(i));setChoiceWhy(el,chosen.includes(i)&&!correct.includes(i)?choiceWhy(q,i):'')})}
function gradeAttempt(card,q){
 if(!q?.choices){markReviewed(card);return}
 const chosen=selectedChoices(q),correct=correctChoicesFor(q);if(!chosen.length||!correct.length)return;
 markReviewed(card);
 const right=chosen.length===correct.length&&chosen.every(i=>correct.includes(i));
 setReviewMark(q.id);state[q.id].mistake=!right;state[q.id].lastResult=right?'correct':'incorrect';if(!right)state[q.id].saved=true;
 applyChoiceFeedback(card,q);
 const reviewed=card.querySelector('.done input');if(reviewed)reviewed.checked=true;
 const bookmark=card.querySelector('.bookmark');if(bookmark){bookmark.classList.toggle('on',!!state[q.id].saved);bookmark.textContent=state[q.id].saved?'★ Saved':'☆ Save';bookmark.setAttribute('aria-pressed',String(!!state[q.id].saved))}
 save();
}




function filterValues(id){return [...$(id).selectedOptions].map(o=>o.value).filter(v=>v&&v!=='all')}
function matchesStatus(q,status){return EPIC_SETS[status]?EPIC_SETS[status](q):status==='chem-final-notes'&&q.practiceSet==='chem-final-notes'||status==='engr-hard-new'&&q.practiceSet==='engr-hard-new'||status==='engr-everything'&&q.review==='engr-exam2'&&q.everythingPractice===true||status.startsWith('exam3-')&&q.practiceSet===status||status==='saved'&&!!state[q.id]?.saved||status==='hard'&&q.difficulty==='hard'||status==='all'||status==='easy'&&q.difficulty==='easy'||status==='done'&&state[q.id]?.done||status==='todo'&&!state[q.id]?.done||status==='extension'&&q.extension||status==='new'&&q.practiceSet==='quiz-challenge-oct12'||status==='exam'&&q.practiceSet==='exam-practice-oct13'||status==='conceptual'&&(q.kind==='conceptual'||q.conceptual)||status==='frq'&&q.kind==='frq'||status==='coding'&&q.kind==='coding'||status==='mcq'&&!!q.choices||status==='wir56'&&q.practiceSet==='wir56-practice'||status==='graphs'&&q.practiceSet==='level-curves'||status==='linear'&&q.practiceSet==='linear-approximation'||status==='chem-figures'&&q.figure}
function readFilters(){const topics=filterValues('#topic'),statuses=filterValues('#status'),progress=statuses.filter(s=>s==='done'||s==='todo'),kinds=statuses.filter(s=>s!=='done'&&s!=='todo'&&s!=='saved');return {topics,statuses,progress,kinds}}
function multiMatch(q,{topics,statuses,progress,kinds}=readFilters()){return (!statuses.includes('saved')||!!state[q.id]?.saved)&&(!topics.length||topics.includes(sectionOf(q)))&&(tab==='guides'||tab==='answers'||((!progress.length||progress.some(s=>matchesStatus(q,s)))&&(!kinds.length||kinds.some(s=>matchesStatus(q,s)))))}
let multiFilterListenersBound=false;
function syncMultiFilters(){
 if(!multiFilterListenersBound&&document.addEventListener){
  multiFilterListenersBound=true;
  document.addEventListener('click',e=>{if(!e.target.closest?.('.multi-filter'))document.querySelectorAll('.multi-filter[open]').forEach(d=>d.open=false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.multi-filter[open]').forEach(d=>d.open=false)});
 }
 for(const [id,label] of [['topic','Topics'],['status','Question filters'],['chem-family','Concepts']]){
  const select=$('#'+id);let menu=$('#multi-'+id);
  if(!menu){
   select.multiple=true;menu=document.createElement('details');menu.id='multi-'+id;menu.className='multi-filter';select.after(menu);
   menu.addEventListener?.('toggle',()=>{if(menu.open)document.querySelectorAll('.multi-filter[open]').forEach(d=>{if(d!==menu)d.open=false})});
  }
  menu.hidden=select.hidden;
  const selected=filterValues('#'+id),opts=[...select.options].filter(o=>o.value&&o.value!=='all'&&!o.hidden);
  const sig=opts.map(o=>o.value+':'+o.textContent).join('|');
  const summaryText=label+(selected.length?' · '+selected.length:' · All');
  if(menu.dataset.sig===sig&&menu.querySelector?.('summary')){
   menu.querySelector('summary').textContent=summaryText;
   menu.querySelectorAll('input[data-filter]').forEach(cb=>{cb.checked=selected.includes(cb.value)});
   continue;
  }
  menu.dataset.sig=sig;
  menu.innerHTML='<summary>'+summaryText+'</summary><div class="multi-menu">'+opts.map(o=>'<label><input type="checkbox" data-filter="'+id+'" value="'+esc(o.value)+'" '+(o.selected?'checked':'')+'>'+esc(o.textContent)+'</label>').join('')+'<button type="button" data-clear-filter="'+id+'">Clear selections</button></div>';
  menu.onchange=e=>{if(!e.target.matches('[data-filter]'))return;roundIds=null;for(const o of select.options)if(o.value===e.target.value)o.selected=e.target.checked;for(const o of select.options)if(!o.value||o.value==='all')o.selected=false;if(review===EPIC)updateUnitUrl();render()};
  menu.onclick=e=>{if(e.target.closest('[data-clear-filter]')){roundIds=null;for(const o of select.options)o.selected=false;if(review===EPIC)updateUnitUrl();render()}};
 }
}





function testStats(){if(!roundIds?.length)return {total:0,gradable:0,answered:0,correct:0,wrong:0};const qs=roundIds.map(id=>data.questions.find(x=>x.id===id)).filter(Boolean);const answered=qs.filter(q=>q.choices?selectedChoices(q).length>0:(state[q.id]?.draft||'').trim().length>0).length;const gradable=qs.filter(q=>q.choices&&correctChoicesFor(q).length).length;const wrong=testWrongIds?testWrongIds.size:0;return {total:qs.length,gradable,answered,correct:Math.max(0,gradable-wrong),wrong}}
function testFooterHtml(){if(tab==='guides'||tab==='answers')return '';if(isBlindTest()&&roundIds?.length){const s=testStats();return `<div id="test-footer" class="test-footer"><div class="test-footer-summary" id="test-footer-status">${s.answered} of ${s.total} answered</div><div class="test-footer-actions"><button type="button" id="test-footer-submit" class="test-footer-submit">Submit test</button><button type="button" id="test-footer-end">End test</button></div></div>`}if(isSubmittedTest()){const s=testStats(),pct=s.gradable?Math.round(100*s.correct/s.gradable):100;const summaryText=s.gradable?`Score: ${s.correct} / ${s.gradable} (${pct}%) · ${s.wrong} wrong${s.wrong?' (added to Saved)':''}`:`Submitted ${s.total} question${s.total===1?'':'s'}`;const wrongBtn=s.wrong?`<button type="button" id="test-footer-wrong" aria-pressed="${testWrongOnly}">${testWrongOnly?`View all test questions (${s.total})`:`View wrong questions (${s.wrong})`}</button>`:'';return `<div id="test-footer" class="test-footer"><div class="test-footer-summary" id="test-footer-status">${summaryText}</div><div class="test-footer-actions">${wrongBtn}<button type="button" id="test-footer-new">New test</button><button type="button" id="test-footer-end">Exit test</button></div></div>`}return ''}
function submitTest(){if(!roundIds?.length)return;globalThis.practiceClock?.stop();testMode=true;testSubmitted=true;testWrongIds=new Set();testWrongOnly=false;for(const id of roundIds){const q=data.questions.find(x=>x.id===id);roundReviewed.add(id);setReviewMark(id);if(q?.choices&&correctChoicesFor(q).length){const chosen=selectedChoices(q),correct=correctChoicesFor(q);const right=chosen.length===correct.length&&chosen.every(i=>correct.includes(i));state[id].mistake=!right;state[id].lastResult=right?'correct':'incorrect';if(!right){state[id].saved=true;testWrongIds.add(id)}}}save();render()}
function toggleTestWrongOnly(){if(!isSubmittedTest())return;testWrongOnly=!testWrongOnly;render()}
function showUndoBar(count){
 const bar=$('#reset-undo-bar'),txt=$('#reset-undo-text');
 if(!bar)return;
 if(txt)txt.textContent=`Cleared progress on ${count} question${count===1?'':'s'}.`;
 bar.hidden=false;
}
function hideUndoBar(){
 resetUndoSnapshot=null;
 const bar=$('#reset-undo-bar');
 if(bar)bar.hidden=true;
}
function resetPageProgress(){
 const ids=[...visibleQuestionIds];if(!ids.length)return;
 const items=[];
 const resetFields=['done','reviewedOn','choices','crossed','draft','mistake','lastResult'];
 for(const id of ids){
  const cur=state[id];
  const savedFields={};
  for(const field of resetFields){
   if(cur&&field in cur)savedFields[field]=cloneValue(cur[field]);
  }
  items.push([id,savedFields,roundReviewed.has(id)]);
  if(cur)for(const field of resetFields)delete cur[field];
  roundReviewed.delete(id);
 }
 resetUndoSnapshot={
  review,
  items,
  wasSubmitted:isSubmittedTest(),
  testWrongIds:testWrongIds?[...testWrongIds]:null,
  testWrongOnly:!!testWrongOnly
 };
 if(isSubmittedTest()){testSubmitted=false;testWrongIds=null;testWrongOnly=false}
 save();render();
 showUndoBar(ids.length);
}
function undoResetProgress(){
 if(!resetUndoSnapshot)return;
 const snap=resetUndoSnapshot;
 hideUndoBar();
 if(snap.review&&snap.review!==review)setReview(snap.review);
 for(const[id,savedFields,wasRoundReviewed]of snap.items){
  if(Object.keys(savedFields).length){
   state[id]=state[id]||{};
   for(const[k,v]of Object.entries(savedFields))state[id][k]=cloneValue(v);
  }
  if(wasRoundReviewed)roundReviewed.add(id);
 }
 if(snap.wasSubmitted){
  testMode=true;testSubmitted=true;
  testWrongIds=snap.testWrongIds?new Set(snap.testWrongIds):null;
  testWrongOnly=!!snap.testWrongOnly;
 }
 save();render();
}
$('#reset-page-progress').onclick=resetPageProgress;
if($('#undo-reset-progress'))$('#undo-reset-progress').onclick=undoResetProgress;
if($('#dismiss-reset-undo'))$('#dismiss-reset-undo').onclick=hideUndoBar;
function reviewedNow(id){return roundIds?.includes(id)?roundReviewed.has(id):!!state[id]?.done}
function directionMatches(q){const v=$('#pols-direction').value;if(review!=='pols-exam-2'||!v||tab==='guides')return true;return v==='application'?q.id.startsWith('pols-exam2-apply-'):v==='reverse'?q.id.endsWith('-reverse'):q.id.startsWith('pols-exam2-')&&!q.id.endsWith('-reverse')&&!q.id.startsWith('pols-exam2-apply-')}
function syncRoundControls(){if(!roundIds)globalThis.practiceClock?.stop();const active=tab!=='guides'&&tab!=='answers';$('#practice-tools').hidden=!active;$('#pols-direction-label').hidden=review!=='pols-exam-2';const wantTest=testMode||!!$('#test-mode')?.checked;$('#end-practice-round').hidden=!roundIds;$('#end-practice-round').textContent=testMode?'End test':'End round';$('#start-practice-round').textContent=roundIds?(wantTest?'New test':'New round'):(wantTest?'Start test':'Start round');const submitBtn=$('#submit-test'),wrongBtn=$('#test-wrong-only');if(submitBtn)submitBtn.hidden=!isBlindTest();const s=testStats();if(wrongBtn){wrongBtn.hidden=!(isSubmittedTest()&&s.wrong>0);wrongBtn.textContent=testWrongOnly?`View all (${s.total})`:`View wrong (${s.wrong})`;wrongBtn.setAttribute('aria-pressed',String(testWrongOnly))}if(isBlindTest()){$('#round-status').textContent=`Test Mode: ${s.answered} / ${s.total} answered (answers hidden until submit)`}else if(isSubmittedTest()){const pct=s.gradable?Math.round(100*s.correct/s.gradable):100;$('#round-status').textContent=s.gradable?`Score: ${s.correct} / ${s.gradable} (${pct}%) · ${s.wrong} wrong${s.wrong?' (added to Saved)':''}`:`Submitted ${s.total} questions`}else{$('#round-status').textContent=roundIds?'Round: '+roundIds.filter(id=>roundReviewed.has(id)).length+' / '+roundIds.length+' reviewed':''}const footerCount=$('#test-footer-status');if(footerCount&&isBlindTest())footerCount.textContent=`${s.answered} of ${s.total} answered`;const ansTab=document.querySelector('[data-tab="answers"]');if(ansTab)ansTab.setAttribute('aria-disabled',String(isBlindTest()));syncPolsChoiceControls()}
$('#start-practice-round').onclick=()=>{clearRoundState();render();let pool=[...lastFilteredIds];for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}const rawSize=$('#round-size').value,size=rawSize==='all'?pool.length:(Number(rawSize)||pool.length);roundIds=pool.slice(0,size);if(!roundIds.length){roundIds=null;$('#round-status').textContent='No matches.';return}testMode=!!$('#test-mode')?.checked;testSubmitted=false;testWrongIds=null;testWrongOnly=false;roundReviewed=new Set();for(const id of roundIds){if(state[id]){delete state[id].choices;delete state[id].crossed;delete state[id].draft}}order=null;save();render();globalThis.practiceClock?.start(roundIds)};
$('#end-practice-round').onclick=()=>{clearRoundState();render()};
if($('#submit-test'))$('#submit-test').onclick=submitTest;
if($('#test-wrong-only'))$('#test-wrong-only').onclick=toggleTestWrongOnly;
if($('#test-mode'))$('#test-mode').onchange=()=>{if(roundIds&&!testSubmitted){testMode=!!$('#test-mode').checked;render()}else syncRoundControls()};
$('#mistakes-only').onchange=$('#pols-direction').onchange=()=>{clearRoundState();render()};


const themeKey='question-bank-theme-v1';function applyTheme(theme){if(!['blue','violet','slate','rose','amber','cyan'].includes(theme))theme='blue';document.documentElement.dataset.theme=theme;document.querySelectorAll('[name="site-theme"]').forEach(r=>r.checked=r.value===theme);try{localStorage.setItem(themeKey,theme)}catch{}}
let savedTheme='blue';try{savedTheme=localStorage.getItem(themeKey)||'blue'}catch{}applyTheme(savedTheme);
const backgroundKey='question-bank-background-v1';const BG_PATTERNS=['dots','lined','graph','diag','glow','solid'];
function applyBackground(bg){if(!BG_PATTERNS.includes(bg))bg='dots';document.documentElement.dataset.bg=bg;document.querySelectorAll('[name="site-background"]').forEach(r=>r.checked=r.value===bg);try{localStorage.setItem(backgroundKey,bg)}catch{}}
let savedBackground='dots';try{savedBackground=localStorage.getItem(backgroundKey)||'dots'}catch{}applyBackground(savedBackground);
if($('#hide-question-labels')){$('#hide-question-labels').checked=hideQuestionLabels;$('#hide-question-labels').onchange=e=>setQuestionLabelsHidden(e.target.checked)}
let settingsCloseTimer=0;
function closeSettingsWithStretch(){
 const dlg=$('#settings-dialog');
 if(!dlg||!dlg.open)return;
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
  dlg.classList.remove('closing');dlg.close();return;
 }
 if(dlg.classList.contains('closing'))return;
 dlg.classList.add('closing');
 clearTimeout(settingsCloseTimer);
 const finish=()=>{
  clearTimeout(settingsCloseTimer);
  dlg.classList.remove('closing');
  if(dlg.open)dlg.close();
 };
 dlg.addEventListener('animationend',finish,{once:true});
 settingsCloseTimer=setTimeout(finish,230);
}
$('#settings-open').onclick=()=>{
 const dlg=$('#settings-dialog');
 if(!dlg)return;
 if(dlg.open&&!dlg.classList.contains('closing'))closeSettingsWithStretch();
 else{clearTimeout(settingsCloseTimer);dlg.classList.remove('closing');if(!dlg.open)dlg.showModal()}
};
$('#settings-dialog')?.addEventListener?.('click',e=>{
 const dlg=$('#settings-dialog');
 if(e.target!==dlg||!dlg.open)return;
 const r=dlg.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSettingsWithStretch();
});
$('#settings-dialog')?.addEventListener?.('cancel',e=>{
 e.preventDefault();
 closeSettingsWithStretch();
});
$('#settings-close').onclick=closeSettingsWithStretch;document.querySelectorAll('[name="site-theme"]').forEach(r=>r.onchange=()=>applyTheme(r.value));document.querySelectorAll('[name="site-background"]').forEach(r=>r.onchange=()=>applyBackground(r.value));


const firstSemesterSubjects = [
 ['Calculus · MATH 251', ['chapter14', 'chapter15', 'final-review']],
 ['Chemistry · CHEM 107', ['chem-quick-review', 'chem-1-5', 'chem-6-8', 'chem-final', 'chem-mock-final', 'chem-final-2', 'chem-final-hard', 'chem-final-epic', 'chem-most-missed']],
 ['Chemistry Lab · CHEM 117', ['chem-117-lab']],
 ['Engineering · ENGR 102', ['engr-module-8-9', 'engr-exam2']],
 ['Political Science · POLS 207', ['pols-exam-2']],
];
const secondSemesterSubjects = [
 ['Differential Equations · MATH 308', [MATH_308_EXAM_1]],
 ['Linear Algebra · MATH 304', []],
 ['Newtonian Mechanics for Engineering and Science · PHYS 206', []],
 ['Experimental Physics and Engineering Lab II - Mechanics · PHYS/ENGR 216', []],
 ['Principles of Statistics I · STAT 211', []],
];

function showHome() {
 document.body.classList.add('home-view');
 document.body.classList.remove('periodic-open');
 history.replaceState(null, '', location.pathname);
 buildFolders();

 const reviewButtons = ids => ids.map(id => {
  const {title} = reviewConfig(id);
  return title ? `<button data-home-review="${esc(id)}">${esc(title)}</button>` : '';
 }).join('');
 const subjectCards = subjects => subjects.map(([name, ids]) => `
  <section class="home-subject">
   <h2>${esc(name)}</h2>
   ${reviewButtons(ids)}
  </section>`).join('');

 const home = $('#home-page');
 home.innerHTML = `
  <h1>Home</h1>
  <details class="home-folder" data-folder="semester-1"${activeFolderId==='semester-1'?' open':''}>
   <summary>2026 First Semester</summary>
   <div class="home-folder-content home-subjects">${subjectCards(firstSemesterSubjects)}</div>
  </details>
  <details class="home-folder" data-folder="semester-2"${activeFolderId==='semester-2'?' open':''}>
   <summary>2026 Second Semester</summary>
   <div class="home-folder-content home-subjects">${subjectCards(secondSemesterSubjects)}</div>
  </details>
  <details class="home-folder" data-folder="daily-integrals"${activeFolderId==='daily-integrals'?' open':''}>
   <summary>Daily Integrals</summary>
   <div class="home-folder-content home-integrals">${reviewButtons(['easy', 'medium'])}</div>
  </details>`;
 home.onclick = event => {
  const summary = event.target?.closest?.('.home-folder > summary');
  if (summary) {
   const folderEl = summary.parentElement;
   if (folderEl && !folderEl.open && folderEl.dataset?.folder) {
    setActiveFolder(folderEl.dataset.folder);
    buildFolders();
   }
   return;
  }
  const button = event.target?.closest?.('[data-home-review]');
  if (button) chooseUnit(button.dataset.homeReview, '');
 };
 window.scrollTo({top: 0});
}
if(typeof document!=='undefined'&&typeof Element!=='undefined'&&Element.prototype.animate){
 document.addEventListener('click',e=>{
  if(typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const summary=e.target?.closest?.('summary');
  const details=summary?.parentElement;
  if(!details||details.tagName!=='DETAILS')return;
  if(details.closest('#periodic-container')||details.classList.contains('multi-filter'))return;
  const body=[...details.children].find(el=>el!==summary);
  if(!body)return;
  if(details._anim){details._anim.cancel();details._anim=null}
  const cs=typeof getComputedStyle==='function'?getComputedStyle(body):null;
  const padTop=cs?cs.paddingTop:'0px',padBot=cs?cs.paddingBottom:'0px';
  const cleanup=()=>{body.style.overflow='';body.style.boxSizing='';details._anim=null};
  if(details.open){
   e.preventDefault();
   details.dataset.closing='1';
   const startH=body.getBoundingClientRect().height;
   body.style.overflow='hidden';
   body.style.boxSizing='border-box';
   const anim=body.animate([
    {height:startH+'px',paddingTop:padTop,paddingBottom:padBot,opacity:1},
    {height:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:0}
   ],{duration:220,easing:'cubic-bezier(0.22, 1, 0.36, 1)',fill:'forwards'});
   details._anim=anim;
   anim.onfinish=()=>{
    details.open=false;
    delete details.dataset.closing;
    anim.cancel();
    cleanup();
   };
   anim.oncancel=()=>{delete details.dataset.closing;cleanup()};
  }else{
   e.preventDefault();
   details.open=true;
   const endH=body.getBoundingClientRect().height;
   body.style.overflow='hidden';
   body.style.boxSizing='border-box';
   const anim=body.animate([
    {height:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:0},
    {height:endH+'px',paddingTop:padTop,paddingBottom:padBot,opacity:1}
   ],{duration:240,easing:'cubic-bezier(0.22, 1, 0.36, 1)'});
   details._anim=anim;
   anim.onfinish=anim.oncancel=cleanup;
  }
 });
}
document.querySelectorAll('.brand,.home-link').forEach(a=>a.onclick=e=>{e.preventDefault();if(data)showHome()});



const appearanceKey='question-bank-appearance-v1',darkPreference=matchMedia('(prefers-color-scheme: dark)');
function applyAppearance(mode){if(!['light','dark','system'].includes(mode))mode='light';document.documentElement.dataset.mode=mode==='system'?(darkPreference.matches?'dark':'light'):mode;$('#appearance-mode').value=mode;try{localStorage.setItem(appearanceKey,mode)}catch{}}
let appearance='light';try{appearance=localStorage.getItem(appearanceKey)||'light'}catch{}applyAppearance(appearance);$('#appearance-mode').onchange=e=>applyAppearance(e.target.value);darkPreference.addEventListener('change',()=>{if(document.documentElement.dataset.layout!=='orbit'&&$('#appearance-mode').value==='system')applyAppearance('system')});



// Indent editable response boxes without moving focus.
document.addEventListener('keydown',event=>{const box=event.target;if(event.key!=='Tab'||event.shiftKey||event.ctrlKey||event.altKey||event.metaKey||!(box instanceof HTMLTextAreaElement)||box.readOnly||box.disabled)return;event.preventDefault();box.setRangeText('     ',box.selectionStart,box.selectionEnd,'end');box.dispatchEvent(new Event('input',{bubbles:true}));});




// BEGIN RELATED POLS CHOICES
// Small, curated comparison groups: never draw distractors from the whole bank.
const polsChoiceGroups = [
 {name:'Voting-rights amendments', ids:[1,2,3,4]},
 {name:'Voting-rights and districting cases', ids:[13,30,31,66,91]},
 {name:'Primary systems', ids:[5,8,17,29]},
 {name:'Candidate-selection and election mechanisms', ids:[6,12,22,28,32]},
 {name:'Direct-democracy mechanisms', ids:[15,25,26]},
 {name:'Campaign persuasion effects', ids:[39,41,56]},
 {name:'Campaign methods', ids:[45,48,51]},
 {name:'Party and campaign models', ids:[40,44,57]},
 {name:'Party organizations', ids:[42,50,55,60]},
 {name:'Political attitudes and perception', ids:[19,52,58]},
 {name:'Legislative committee types', ids:[70,92,94]},
 {name:'Districting and representation', ids:[72,77,83,85,90]},
 {name:'Legislative control of agencies', ids:[68,73,79,84]},
 {name:'Representation and constituent service', ids:[71,74,95]},
 {name:'Legislative sessions and timing', ids:[61,81,101,103]},
 {name:'Legislative actions', ids:[65,82,86,87,105]}
];
const polsVariantKey='pols-related-choice-variants-v1';
let polsTerms=new Map(),polsMembership=new Map(),polsChoiceBases=new Map(),polsVariants={};
function polsIdentity(q){
 if(q?.review!=='pols-exam-2'||q.multiple||q.kind!=='mcq')return null;
 const match=q.id.match(/^pols-exam2-(\d+)(-reverse)?$/);
 if(!match)return null;
 const reverse=!!match[2];
 if(q.title!==(reverse?'Term → description':'Description → term'))return null;
 const id=Number(match[1]),group=polsMembership.get(id);
 return group?{id,reverse,group}:null;
}
function polsShuffleArray(values,rng=Math.random){
 const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
}
function initializePolsChoiceShuffle(){
 polsTerms=new Map();polsMembership=new Map();polsChoiceBases=new Map();
 // Reverse cards retain the canonical term-definition pair, including when a
 // forward card has separately been rewritten into an exam-style question.
 for(const q of data.questions){
  const match=q.id.match(/^pols-exam2-(\d+)-reverse$/);
  if(q.review!=='pols-exam-2'||!match||q.title!=='Term → description')continue;
  const term=q.body[0]?.match(/^Which description matches (.+)\?$/)?.[1];
  const answer=correctChoicesFor(q);
  if(term&&answer.length===1&&typeof q.choices[answer[0]]==='string')
   polsTerms.set(Number(match[1]),{term,description:q.choices[answer[0]]});
 }
 for(const group of polsChoiceGroups){
  // If source data changes, an incomplete group safely becomes ineligible.
  if(group.ids.length<3||!group.ids.every(id=>polsTerms.has(id)))continue;
  for(const id of group.ids)polsMembership.set(id,group);
 }
 for(const q of data.questions){if(polsIdentity(q))polsChoiceBases.set(q.id,JSON.parse(JSON.stringify(q)))}
 try{const saved=JSON.parse(localStorage.getItem(polsVariantKey)||'{}');polsVariants=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{}}catch{polsVariants={}}
 for(const q of data.questions){const ids=polsVariants[q.id];if(validPolsVariant(q,ids))applyPolsVariant(q,ids)}
}
function validPolsVariant(q,ids){
 const info=polsIdentity(q);if(!info||!Array.isArray(ids))return false;
 return ids.length===Math.min(4,info.group.ids.length)&&new Set(ids).size===ids.length&&ids.includes(info.id)&&ids.every(id=>info.group.ids.includes(id));
}
function applyPolsVariant(q,ids){
 if(!validPolsVariant(q,ids))return false;
 const info=polsIdentity(q),base=polsChoiceBases.get(q.id);
 const field=info.reverse?'description':'term';
 q.choices=ids.map(id=>polsTerms.get(id)[field]);
 const correct=ids.indexOf(info.id);q.correct=[correct];q.correctChoices=[correct];
 q.choiceVersion='pols-related-v1:'+ids.join(',');
 const blocks=[String.fromCharCode(65+correct)+'. '+q.choices[correct],...base.answer.blocks.slice(1)];
 q.answer={...base.answer,blocks,text:blocks.filter(x=>typeof x==='string').join('\n\n')};
 return true;
}
function newPolsVariant(q,rng=Math.random){
 const info=polsIdentity(q);if(!info)return null;
 const field=info.reverse?'description':'term';
 let ids;
 // Retry to prevent an unchanged full option list. With a three-term pool,
 // the terms must repeat, but their answer positions still change.
 for(let attempt=0;attempt<8;attempt++){
  const others=polsShuffleArray(info.group.ids.filter(id=>id!==info.id),rng).slice(0,3);
  ids=polsShuffleArray([info.id,...others],rng);
  if(JSON.stringify(ids.map(id=>polsTerms.get(id)[field]))!==JSON.stringify(q.choices))return ids;
 }
 return [...ids.slice(1),ids[0]];
}
function visiblePolsShuffleQuestions(){
 if(review!=='pols-exam-2'||tab==='guides'||tab==='answers')return [];
 const visible=new Set([...$('#list').querySelectorAll('article[data-id]')].map(el=>el.dataset.id));
 return data.questions.filter(q=>visible.has(q.id)&&polsIdentity(q));
}
function syncPolsChoiceControls(){
 const box=$('#pols-choice-tools');if(!box)return;
 box.hidden=review!=='pols-exam-2'||tab==='guides'||tab==='answers';
 const count=visiblePolsShuffleQuestions().length;
 $('#pols-shuffle-choices').disabled=!count;
 $('#pols-shuffle-choices').title=count?'Refresh related choices for '+count+' visible vocabulary questions.':'No eligible term or description questions are visible.';
}
// END RELATED POLS CHOICES
$('#pols-shuffle-choices').onclick=()=>{
 const questions=visiblePolsShuffleQuestions();
 for(const q of questions){
  const ids=newPolsVariant(q);applyPolsVariant(q,ids);polsVariants[q.id]=ids;
  if(state[q.id])delete state[q.id].choices;
 }
 let persisted=true;try{localStorage.setItem(polsVariantKey,JSON.stringify(polsVariants))}catch{persisted=false}
 save();render();
 $('#pols-choice-status').textContent=questions.length+' vocabulary question'+(questions.length===1?'':'s')+' refreshed. '+(persisted?'':'Choices are available for this visit; browser storage is unavailable.');
};


const syncPreference='practice-google-sync-v1';
let progressSyncStarted=false;
let progressSyncInFlight=null;
async function startProgressSync(){
 if(progressSyncStarted||!$('#cloud-sync'))return;
 if(progressSyncInFlight)return progressSyncInFlight;
 progressSyncInFlight=(async()=>{
  let ready=false;
  try{
   const response=await fetch('firebase-web-config.json');
   if(!response.ok)return;
   const config=await response.json();
   if(!config?.projectId||!config.authDomain||!config.apiKey||!config.appId)return;
   const ui={signIn:$('#sync-sign-in'),signOut:$('#sync-sign-out'),status:$('#sync-status')};
   $('#cloud-sync').hidden=false;
   const {connect}=await import('./progress-sync.mjs?v=orbit-universe-U1');
   const redraw=()=>{
    if(!data)return;
    if(document.body.classList.contains('home-view')){showHome();return}
    if(document.activeElement?.matches('[data-draft]')){
     document.activeElement.addEventListener('blur',()=>setTimeout(redraw,0),{once:true});
     return;
    }
    if(roundIds){summary();return}
    render();
   };
   queueCloudProgress=connect(config,ui,{
    read:()=>hasPlannerContent(plannerState)?{...state,[PLANNER_SYNC_ID]:{draft:JSON.stringify(plannerState)}}:state,
    hasQuestion:id=>id===PLANNER_SYNC_ID||!!data?.questions.some(q=>q.id===id),
    whenReady:()=>questionDataReady,
    onSession:uid=>{
     updateHeaderGoogleButton(!!uid);
     try{localStorage.setItem(syncPreference,String(!!uid))}catch{}
     const nextKey=uid?guestProgressKey+':'+uid:guestProgressKey;
     const nextPlannerKey=uid?guestPlannerKey+':'+uid:guestPlannerKey;
     if(nextKey===progressKey&&nextPlannerKey===plannerKey)return;
     progressKey=nextKey;
     plannerKey=nextPlannerKey;
     state=readLocalProgress(progressKey);
     plannerState=loadPlannerData(plannerKey);
     clearRoundState();
     roundReviewed.clear();
     if(data){
      if(document.body.classList.contains('home-view'))showHome();
      else render();
     }
     if(typeof document!=='undefined'&&typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('practice:progress-changed'));
    },
    apply:updates=>{
     let qChanged=false,pChanged=false;
     for(const [id,value] of updates){
      if(id===PLANNER_SYNC_ID){
       if(value?.draft){
        try{
         const remoteP=JSON.parse(value.draft);
         const merged=mergePlannerData(plannerState,remoteP);
         if(JSON.stringify(merged)!==JSON.stringify(plannerState)){plannerState=merged;savePlannerData(false);pChanged=true}
         if(JSON.stringify(merged)!==value.draft)queueCloudProgress?.();
        }catch{}
       }
       continue;
      }
      state[id]=value;qChanged=true;
     }
     if(qChanged){persistProgress();redraw()}
     else if(pChanged){redraw()}
     if((qChanged||pChanged)&&typeof document!=='undefined'&&typeof CustomEvent==='function'){
      document.dispatchEvent?.(new CustomEvent('practice:progress-changed'));
     }
    }
   });
   ready=true;
   progressSyncStarted=true;
  }catch{
   $('#sync-status').textContent='Sync unavailable. Progress is saved on this device.';
  }finally{
   if(!ready)progressSyncStarted=false;
   progressSyncInFlight=null;
  }
 })();
 return progressSyncInFlight;
}
function updateHeaderGoogleButton(signedIn){
 const btn=$('#header-google-btn');
 if(!btn)return;
 btn.classList?.toggle?.('signed-in',!!signedIn);
 const title=signedIn?'Synced with Google':'Google account sync';
 btn.setAttribute?.('aria-label',title);
}
if($('.header-google-wrap')){
 const wrap=$('.header-google-wrap');
 const btn=$('#header-google-btn');
 let leaveTimer=0;
 const isMenuOpen=()=>wrap.classList?.contains?.('dropdown-open')||wrap.classList?.contains?.('hover-open');
 const syncOpenState=open=>{
  wrap.classList?.toggle?.('dropdown-open',open);
  if(!open)wrap.classList?.remove?.('hover-open');
  btn?.setAttribute?.('aria-expanded',String(open));
 };
 // Hover opens on the icon only; leaving the icon closes quickly even over the dropdown unless clicked open.
 if(btn){
  btn.addEventListener?.('mouseenter',()=>{
   clearTimeout(leaveTimer);
   startProgressSync();
   wrap.classList?.add?.('hover-open');
  });
  btn.addEventListener?.('mouseleave',()=>{
   clearTimeout(leaveTimer);
   leaveTimer=setTimeout(()=>wrap.classList?.remove?.('hover-open'),45);
  });
  btn.addEventListener?.('focus',()=>{startProgressSync()});
  btn.onclick=e=>{
   e.stopPropagation();
   startProgressSync();
   const next=!wrap.classList?.contains?.('dropdown-open');
   syncOpenState(next);
  };
 }
 const closeOutside=e=>{
  if(!e.target?.closest?.('.header-google-wrap')&&isMenuOpen()){
   clearTimeout(leaveTimer);
   if(wrap.dataset)wrap.dataset.justClosed=String(Date.now());
   syncOpenState(false);
  }
 };
 document.addEventListener?.('pointerdown',closeOutside,true);
 document.addEventListener?.('click',closeOutside);
 document.addEventListener?.('keydown',e=>{
  if(e.key==='Escape'&&isMenuOpen()){
   if(wrap.dataset)wrap.dataset.justClosed=String(Date.now());
   syncOpenState(false);
  }
 });
}
try{if(localStorage.getItem(syncPreference)==='true')startProgressSync()}catch{}

function flashControlFeedback(btn,text,cls='action-ok',ms=1400){
 if(!btn)return;
 const existing=btn.querySelector?.('.action-toast');
 if(existing)existing.remove();
 if(typeof document.createElement!=='function')return;
 const badge=document.createElement('span');
 badge.className='action-toast';
 badge.textContent=text;
 btn.appendChild?.(badge);
 btn.classList?.add?.(cls);
 clearTimeout(btn._feedbackTimer);
 btn._feedbackTimer=setTimeout(()=>{
  badge.remove?.();
  btn.classList?.remove?.(cls);
 },ms);
}
function syncTabTransition(){
 const list=$('#list');
 if(!list?.classList)return;
 const key=`${review}|${tab}|${finalQuestionSet}|${filterValues('#topic').join(',')}`;
 if(key!==lastListContextKey){
  lastListContextKey=key;
  list.classList.remove('list-switching');
  void list.offsetWidth;
  list.classList.add('list-switching');
 }
}
function selectedOptionLabels(id){
 const el=$(id);
 if(!el?.selectedOptions)return [];
 return [...el.selectedOptions].filter(o=>o.value&&o.value!=='all').map(o=>({value:o.value,label:(o.textContent||o.value).replace(/\s*\(\d+\)\s*$/,'').trim()}));
}
function syncActiveFilters(){
 const container=$('#active-filters');
 if(!container||!data)return;
 if(tab==='guides'||document.body?.classList?.contains?.('home-view')){
  container.hidden=true;container.innerHTML='';return;
 }
 const chips=[];
 for(const item of selectedOptionLabels('#topic'))chips.push({kind:'topic',value:item.value,label:`Topic: ${item.label}`});
 for(const item of selectedOptionLabels('#status'))chips.push({kind:'status',value:item.value,label:`Status: ${item.label}`});
 for(const item of selectedOptionLabels('#chem-family'))chips.push({kind:'family',value:item.value,label:`Concept: ${item.label}`});
 if($('#mistakes-only')?.checked)chips.push({kind:'mistakes',value:'',label:'Mistakes only'});
 const dirEl=$('#pols-direction');
 const defaultDir=dirEl?.options?.[0]?.value??'all';
 if(dirEl&&dirEl.value&&dirEl.value!==defaultDir&&dirEl.value!=='all'){
  const dirLabel=dirEl.selectedOptions?.[0]?.textContent?.trim()||dirEl.value;
  chips.push({kind:'direction',value:dirEl.value,label:dirLabel});
 }
 if(review==='final-review'&&finalQuestionSet){
  chips.push({kind:'finalSet',value:finalQuestionSet,label:finalQuestionSet==='review-packets'?'Review packets':'Problem sets'});
 }
 if(testWrongOnly)chips.push({kind:'testWrongOnly',value:'',label:'Missed in test'});
 const qStr=($('#search')?.value||'').trim();
 if(qStr)chips.push({kind:'search',value:qStr,label:`Search: “${qStr}”`});
 if(!chips.length){
  container.hidden=true;container.innerHTML='';return;
 }
 container.hidden=false;
 container.innerHTML=chips.map(c=>`<button type="button" class="filter-chip" data-clear-kind="${escapeHtml(c.kind)}" data-clear-val="${escapeHtml(c.value)}" title="Remove filter">${escapeHtml(c.label)}<span aria-hidden="true">×</span></button>`).join('')+(chips.length>1?'<button type="button" class="filter-chip filter-chip-clear" data-clear-kind="all" data-clear-val="">Clear all</button>':'');
}
function clearSingleFilter(kind,value){
 const unselect=(id,val)=>{
  const el=$(id);if(!el?.options)return;
  for(const o of el.options){if(!val||o.value===val)o.selected=false}
 };
 if(kind==='topic'||kind==='all')unselect('#topic',kind==='all'?'':value);
 if(kind==='status'||kind==='all')unselect('#status',kind==='all'?'':value);
 if(kind==='family'||kind==='all')unselect('#chem-family',kind==='all'?'':value);
 if((kind==='mistakes'||kind==='all')&&$('#mistakes-only'))$('#mistakes-only').checked=false;
 if((kind==='direction'||kind==='all')&&$('#pols-direction'))$('#pols-direction').value=$('#pols-direction').options?.[0]?.value??'all';
 if(kind==='finalSet'||kind==='all')finalQuestionSet='';
 if(kind==='testWrongOnly'||kind==='all')testWrongOnly=false;
 if((kind==='search'||kind==='all')&&$('#search'))$('#search').value='';
 roundIds=null;clearRoundState();render();
}
if($('#active-filters')){
 $('#active-filters').onclick=e=>{
  const chip=e.target?.closest?.('[data-clear-kind]');
  if(!chip)return;
  clearSingleFilter(chip.dataset.clearKind,chip.dataset.clearVal||'');
 };
}
function recordResumeSnapshot(explicitQuestionId=''){
 if(!data||skipNextResumeSave||document.body?.classList?.contains?.('home-view'))return;
 const prevQ=plannerState.resume?.review===review?plannerState.resume.questionId:'';
 const qId=explicitQuestionId||(visibleQuestionIds.includes(prevQ)?prevQ:(visibleQuestionIds[0]||''));
 const nextResume={
  review,
  tab,
  unit:filterValues('#topic'),
  status:filterValues('#status'),
  family:filterValues('#chem-family'),
  finalSet:finalQuestionSet||'',
  polsDirection:$('#pols-direction')?.value||'',
  mistakesOnly:!!$('#mistakes-only')?.checked,
  search:($('#search')?.value||'').trim(),
  testWrongOnly:!!testWrongOnly,
  questionId:qId||'',
  updatedAt:Date.now()
 };
 const prev=plannerState.resume;
 const sameContent=prev&&prev.review===nextResume.review&&prev.tab===nextResume.tab&&prev.finalSet===nextResume.finalSet&&prev.polsDirection===nextResume.polsDirection&&prev.mistakesOnly===nextResume.mistakesOnly&&prev.search===nextResume.search&&prev.testWrongOnly===nextResume.testWrongOnly&&prev.questionId===nextResume.questionId&&JSON.stringify(prev.unit)===JSON.stringify(nextResume.unit)&&JSON.stringify(prev.status)===JSON.stringify(nextResume.status)&&JSON.stringify(prev.family)===JSON.stringify(nextResume.family);
 if(sameContent)return;
 plannerState.resume=nextResume;
 plannerState.updatedAt=nextResume.updatedAt;
 savePlannerData(true);
}
function restoreStudySession(res){
 if(!res||!res.review)return;
 skipNextResumeSave=true;
 try{
  const validReview=res.review==='easy'||res.review==='medium'||data?.reviews?.some(r=>r.id===res.review);
  setReview(validReview?res.review:'easy');
  tab=res.tab||'questions';
  document.querySelectorAll('[data-tab]').forEach(b=>b.classList?.toggle?.('selected',b.dataset?.tab===tab));
  const setMulti=(id,vals)=>{
   const el=$(id);if(!el?.options)return;
   const set=new Set(vals||[]);
   for(const o of el.options)o.selected=set.has(o.value);
  };
  setMulti('#topic',res.unit);
  setMulti('#status',res.status);
  setMulti('#chem-family',res.family);
  if($('#search'))$('#search').value=res.search||'';
  if($('#mistakes-only'))$('#mistakes-only').checked=!!res.mistakesOnly;
  if($('#pols-direction')&&res.polsDirection){
   const ok=[...($('#pols-direction').options||[])].some(o=>o.value===res.polsDirection);
   if(ok)$('#pols-direction').value=res.polsDirection;
  }
  finalQuestionSet=res.finalSet||'';
  render();
  if(res.questionId){
   setTimeout(()=>{
    const card=document.querySelector(`#list .card[data-id="${res.questionId}"]`);
    if(card){
     card.scrollIntoView?.({behavior:'smooth',block:'center'});
     card.classList?.add?.('resume-highlight');
     setTimeout(()=>card.classList?.remove?.('resume-highlight'),2200);
    }
   },60);
  }
 }finally{
  skipNextResumeSave=false;
  recordResumeSnapshot(res.questionId||'');
 }
}
function triggerCourseWarpTransition(intense=false){
 if(typeof document==='undefined'||typeof document.createElement!=='function')return;
 if(typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const mainEl=$('main');
 if(mainEl?.classList){
  mainEl.classList.remove('course-entering');
  void mainEl.offsetWidth;
  mainEl.classList.add('course-entering');
 }
 const old=document.querySelector('.warp-veil');if(old)old.remove();
 const veil=document.createElement('div');
 veil.className='warp-veil'+(intense?' warp-singularity':'');
 veil.setAttribute('aria-hidden','true');
 document.body.appendChild?.(veil);
 setTimeout(()=>veil.remove?.(),intense?460:360);
}
const _origSetReview=setReview;
setReview=function(id){
 const wasHome=!!document.body.classList?.contains?.('home-view');
 hideUndoBar();
 _origSetReview(id);
 if(id==='easy'||id==='medium')if($('#course-label'))$('#course-label').textContent=reviewDisplayTitle(id);
 if(wasHome){
  if(document.documentElement?.dataset?.layout!=='orbit')triggerCourseWarpTransition(false);
  if(typeof window!=='undefined'&&window.innerWidth>900){
   let revCollapsed=false;
   try{revCollapsed=localStorage.getItem('practice-sidebar-collapsed')==='true'}catch{}
   setSidebar(revCollapsed,false);
  }
 }
 recordResumeSnapshot();
};
const _origSubmitTest=submitTest;
submitTest=function(){
 _origSubmitTest();
 recordStudyActivity(Math.max(1,roundIds?.length||1));
 render();
};
if($('#submit-test'))$('#submit-test').onclick=submitTest;
$('#list')?.addEventListener?.('click',e=>{
 const card=e.target?.closest?.('.card[data-id]');
 if(!card)return;
 const qId=card.dataset.id;
 recordResumeSnapshot(qId);
 const bookmarkBtn=e.target?.closest?.('.bookmark');
 if(bookmarkBtn){
  const saved=!!state[qId]?.saved;
  flashControlFeedback(bookmarkBtn,saved?'✓':'Removed',saved?'saved-pulse':'removed-pulse',1300);
  syncCardStatusPills(qId);
  return;
 }
 const revealBtn=e.target?.closest?.('.reveal,.check-btn,[data-check]');
 if(revealBtn){
  setTimeout(()=>{syncCardStatusPills(qId)},0);
 }
});
const _origMarkReviewed=markReviewed;
markReviewed=function(card){
 _origMarkReviewed(card);
 const id=card?.dataset?.id;
 if(id){recordStudyActivity(1);syncCardStatusPills(id);recordResumeSnapshot(id)}
};
$('#list')?.addEventListener?.('change',e=>{
 const card=e.target?.closest?.('.card[data-id]');
 if(!card)return;
 const qId=card.dataset.id;
 recordResumeSnapshot(qId);
 if(e.target?.matches?.('.done input')){
  if(e.target.checked)recordStudyActivity(1);
  syncCardStatusPills(qId);
  return;
 }
 if(e.target?.closest?.('.mcq-options')&&e.target?.matches?.('input[type="radio"],input[type="checkbox"]')){
  recordStudyActivity(1);
  syncCardStatusPills(qId);
  return;
 }
 if(e.target?.matches?.('[data-draft]')){
  if((e.target.value||'').trim())recordStudyActivity(1);
  syncCardStatusPills(qId);
  return;
 }
 syncCardStatusPills(qId);
});
function formatShortDate(dateKey){
 const dt=parseLocalDate(dateKey);
 return dt.toLocaleDateString('en-US',{month:'short',day:'numeric',weekday:'short'});
}
function formatExamWhen(exam){
 const base=formatShortDate(exam.date);
 if(!exam.time)return base;
 const[hh,mm]=exam.time.split(':').map(Number);
 const dt=parseLocalDate(exam.date);dt.setHours(hh,mm,0,0);
 return `${base} · ${dt.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}`;
}
function daysBadgeText(daysLeft){
 if(daysLeft<0)return `${Math.abs(daysLeft)}d ago`;
 if(daysLeft===0)return 'Today';
 if(daysLeft===1)return 'Tomorrow';
 return `${daysLeft} days left`;
}
function monthCalendarHtml(todayKey,examsByDate){
 if(!plannerMonth)plannerMonth=todayKey.slice(0,7);
 if(!plannerSelectedDay)plannerSelectedDay=todayKey;
 const[yr,mo]=plannerMonth.split('-').map(Number);
 const firstDay=new Date(yr,mo-1,1);
 const startDow=firstDay.getDay();
 const daysInMonth=new Date(yr,mo,0).getDate();
 const monthTitle=firstDay.toLocaleDateString('en-US',{month:'long',year:'numeric'});
 const cells=[];
 for(let i=0;i<startDow;i++)cells.push('<span class="cal-cell cal-pad" aria-hidden="true"></span>');
 for(let d=1;d<=daysInMonth;d++){
  const key=`${yr}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const count=plannerState.activity[key]||0;
  const dayStreak=count>0?streakAtDate(key):0;
  const lvl=count>=6?3:(count>=2?2:(count>=1?1:0));
  const dayExams=examsByDate.get(key)||[];
  const classes=['cal-cell'];
  if(lvl)classes.push('cal-active','cal-lvl-'+lvl);
  if(key===todayKey)classes.push('cal-today');
  if(key===plannerSelectedDay)classes.push('cal-selected');
  if(dayExams.length)classes.push('cal-has-exam');
  const titleParts=[formatShortDate(key)];
  if(count)titleParts.push(`${count} study action${count===1?'':'s'} (Streak: ${dayStreak}d)`);
  if(dayExams.length)titleParts.push(dayExams.map(x=>x.title).join(', '));
  cells.push(`<button type="button" class="${classes.join(' ')}" data-cal-day="${key}" title="${escapeHtml(titleParts.join(' · '))}" aria-pressed="${key===plannerSelectedDay}"><span class="cal-day-num">${d}</span>${count>0?`<span class="cal-cell-icon">${streakSunSvg(dayStreak,'cell',18)}</span>`:''}${dayExams.length?'<i class="cal-exam-dot" aria-hidden="true"></i>':''}</button>`);
 }
 const selCount=plannerState.activity[plannerSelectedDay]||0;
 const selExams=examsByDate.get(plannerSelectedDay)||[];
 const selSummary=`
  <div class="cal-day-detail">
   <div class="cal-day-detail-head">
    <strong>${escapeHtml(formatShortDate(plannerSelectedDay))}</strong>
    <span>${selCount?`${selCount} study action${selCount===1?'':'s'}`:'No study activity yet'}</span>
   </div>
   ${selExams.length?`<div class="cal-day-exams">${selExams.map(ex=>`<div class="cal-day-exam-row"><span>${escapeHtml(ex.title)}</span><div class="cal-day-exam-btns">${ex.reviewId?`<button type="button" class="mini-link-btn" data-exam-study="${escapeHtml(ex.reviewId)}">Study →</button>`:''}<button type="button" class="mini-link-btn" data-exam-edit="${escapeHtml(ex.id)}">Edit</button></div></div>`).join('')}</div>`:''}
   <button type="button" class="mini-add-on-day" data-add-on-day="${escapeHtml(plannerSelectedDay)}">+ Schedule exam on ${escapeHtml(plannerSelectedDay)}</button>
  </div>`;
 return `
  <section class="planner-card calendar-card">
   <div class="planner-card-head">
    <h3>Study Calendar</h3>
    ${typeof orbitConstellation==='function'?orbitConstellation(mo-1):''}
    <div class="cal-nav">
     <button type="button" class="cal-nav-btn" data-cal-nav="-1" aria-label="Previous month">‹</button>
     <span class="cal-month-label">${escapeHtml(monthTitle)}</span>
     <button type="button" class="cal-nav-btn" data-cal-nav="1" aria-label="Next month">›</button>

    </div>
   </div>
   <div class="cal-weekdays" aria-hidden="true"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
   <div class="cal-grid">${cells.join('')}</div>
   <div class="cal-legend"><span><i class="legend-dot study"></i>Studied</span><span><i class="legend-dot exam"></i>Exam</span></div>
   ${selSummary}
  </section>`;
}
const homeFolderOpen={'2026 First Semester':true,'2026 Second Semester':true,'Daily Integrals':true,'Weekly History':true};
function examFormHtml(){
 const f=plannerFormState||{mode:'add',title:'',date:plannerSelectedDay||localDateKey(),time:'',reviewId:'',notes:''};
 const options=['<option value="">No linked review</option>',...allLinkableReviews().map(r=>`<option value="${escapeHtml(r.id)}"${r.id===f.reviewId?' selected':''}>${escapeHtml(r.label)}</option>`)].join('');
 return `
  <form id="exam-form" class="exam-form">
   <div class="exam-form-grid">
    <label><span>Exam name</span><input type="text" id="exam-title" required maxlength="120" placeholder="e.g. CHEM 107 Final" value="${escapeHtml(f.title||'')}"></label>
    <label><span>Date</span><input type="date" id="exam-date" required value="${escapeHtml(f.date||localDateKey())}"></label>
    <label><span>Time (optional)</span><input type="time" id="exam-time" value="${escapeHtml(f.time||'')}"></label>
    <label><span>Linked review</span><select id="exam-review">${options}</select></label>
   </div>
   <label class="exam-notes-field"><span>Notes (optional)</span><input type="text" id="exam-notes" maxlength="300" placeholder="Room, chapters, or focus topics" value="${escapeHtml(f.notes||'')}"></label>
   <div class="exam-form-actions">
    <button type="submit" id="exam-submit-btn" class="primary-action">${f.mode==='edit'?'Save changes':'Save exam'}</button>
    <button type="button" class="ghost-action" data-exam-cancel="1">Cancel</button>
   </div>
  </form>`;
}
function buildHomePlannerHtml(){
 const todayKey=localDateKey();
 const streak=computeStreakStats(todayKey);
 const nextExamInfo=getNextExam(todayKey);
 const examsByDate=new Map();
 for(const ex of plannerState.exams){
  const list=examsByDate.get(ex.date)||[];list.push(ex);examsByDate.set(ex.date,list);
 }
 const streakEmblem=streak.streak>0?streakSunSvg(streak.streak,'planner'):streakMoonSvg(streak.missedDays);
 const streakStatusNote=streak.streak>0
  ?`<strong>${streak.weekDays} of 7</strong> days studied this week`
  :`<strong>${streak.weekDays} of 7</strong> this week · ${streak.missedDays} day${streak.missedDays===1?'':'s'} resting`;
 const streakCardHtml=`
  <section class="planner-card streak-card">
   <div class="planner-card-head">
    <h3>Daily Streak</h3>
    <div class="streak-head-right">${streakEmblem}<span class="streak-pill">${streak.streak} day${streak.streak===1?'':'s'}</span></div>
   </div>
   <p class="streak-summary">${streakStatusNote}</p>
   <div class="week-strip" role="list" aria-label="This week study activity">
    ${streak.week.map(d=>`<div role="listitem" class="week-day${d.done?' done':''}${d.isToday?' today':''}${d.isFuture?' future':''}" title="${escapeHtml(formatShortDate(d.key))}: ${d.count} actions"><span class="week-day-label">${d.label}</span><span class="week-day-dot">${d.done?streakSunSvg(d.dayStreak,'planner',20):''}</span></div>`).join('')}
   </div>
  </section>`;
 const nextExamStripHtml=nextExamInfo?`
  <div class="next-exam-banner">
   <div class="next-exam-banner-top">
    <span class="next-exam-eyebrow">Next Exam</span>
    <span class="countdown-badge${nextExamInfo.daysLeft<=3?' soon':''}">${escapeHtml(daysBadgeText(nextExamInfo.daysLeft))}</span>
   </div>
   <div class="next-exam-title">${escapeHtml(nextExamInfo.exam.title)}</div>
   <div class="next-exam-date">${escapeHtml(formatExamWhen(nextExamInfo.exam))}</div>
   ${nextExamInfo.exam.notes?`<p class="next-exam-notes">${escapeHtml(nextExamInfo.exam.notes)}</p>`:''}
   <div class="next-exam-actions">
    ${nextExamInfo.exam.reviewId?`<button type="button" class="primary-action" data-exam-study="${escapeHtml(nextExamInfo.exam.reviewId)}">Study ${escapeHtml(reviewDisplayTitle(nextExamInfo.exam.reviewId))} →</button>`:''}
   </div>
  </div>`:'';
 const examRowsHtml=plannerState.exams.length?plannerState.exams.map(ex=>{
  const dLeft=Math.round((parseLocalDate(ex.date)-parseLocalDate(todayKey))/86400000);
  return `
   <article class="exam-item${dLeft<0?' past':''}">
    <div class="exam-item-main">
     <div class="exam-item-top">
      <strong>${escapeHtml(ex.title)}</strong>
      <span class="exam-days-chip${dLeft>=0&&dLeft<=3?' soon':''}">${escapeHtml(daysBadgeText(dLeft))}</span>
     </div>
     <div class="exam-item-meta">${escapeHtml(formatExamWhen(ex))}${ex.reviewId?` · ${escapeHtml(reviewDisplayTitle(ex.reviewId))}`:''}</div>
    </div>
    <div class="exam-item-actions">
     ${ex.reviewId?`<button type="button" class="mini-link-btn" data-exam-study="${escapeHtml(ex.reviewId)}">Study →</button>`:''}
     <button type="button" class="mini-link-btn" data-exam-edit="${escapeHtml(ex.id)}">Edit</button>
     <button type="button" class="mini-link-btn danger" data-exam-delete="${escapeHtml(ex.id)}">Remove</button>
    </div>
   </article>`;
 }).join(''):'<p class="muted-note">No exams scheduled yet.</p>';
 return `
  ${streakCardHtml}
  ${monthCalendarHtml(todayKey,examsByDate)}
  <section class="planner-card exams-hub-card">
   <div class="planner-card-head exams-hub-head">
    <h3>Exams & Schedule</h3>
    <button type="button" id="toggle-exam-form-btn" class="mini-add-btn${plannerFormState?' is-open':''}" data-planner-toggle-form="add" aria-expanded="${!!plannerFormState}">${plannerFormState?'Close':'+ Add exam'}</button>
   </div>
   ${nextExamStripHtml}
   <div id="exam-form-collapse" class="exam-form-collapse${plannerFormState?' is-open':''}" aria-hidden="${!plannerFormState}">
    <div class="exam-form-collapse-inner">${examFormHtml()}</div>
   </div>
   <div class="exam-schedule-subhead">Scheduled exams</div>
   <div class="exam-list">${examRowsHtml}</div>
  </section>`;
}
function syncExamFormUI(focusInput=false){
 const wrap=document.getElementById('exam-form-collapse');
 const toggleBtn=document.getElementById('toggle-exam-form-btn');
 if(!wrap){refreshHomePlanner();return}
 const isOpen=!!plannerFormState;
 wrap.classList?.toggle?.('is-open',isOpen);
 wrap.setAttribute?.('aria-hidden',String(!isOpen));
 if(toggleBtn){
  toggleBtn.classList?.toggle?.('is-open',isOpen);
  toggleBtn.setAttribute?.('aria-expanded',String(isOpen));
  toggleBtn.textContent=isOpen?'Close':'+ Add exam';
 }
 if(plannerFormState){
  const f=plannerFormState;
  const setVal=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v??''};
  setVal('exam-title',f.title||'');
  setVal('exam-date',f.date||localDateKey());
  setVal('exam-time',f.time||'');
  setVal('exam-review',f.reviewId||'');
  setVal('exam-notes',f.notes||'');
  const sub=document.getElementById('exam-submit-btn');
  if(sub)sub.textContent=f.mode==='edit'?'Save changes':'Save exam';
  if(focusInput)setTimeout(()=>document.getElementById('exam-title')?.focus?.(),80);
 }
}
function bindExamFormSubmit(){
 const home=$('#home-page');if(!home)return;
 const form=home.querySelector?.('#exam-form');
 if(!form)return;
 form.onsubmit=e=>{
  e.preventDefault();
  const title=(home.querySelector('#exam-title')?.value||'').trim();
  const date=(home.querySelector('#exam-date')?.value||'').trim();
  if(!title||!date)return;
  const time=(home.querySelector('#exam-time')?.value||'').trim();
  const reviewId=(home.querySelector('#exam-review')?.value||'').trim();
  const notes=(home.querySelector('#exam-notes')?.value||'').trim();
  const now=Date.now();
  const entry=normalizeExam({
   id:plannerFormState?.mode==='edit'?plannerFormState.id:undefined,
   title,date,time,reviewId,notes,updatedAt:now
  });
  if(!entry)return;
  if(plannerFormState?.mode==='edit'){
   plannerState.exams=sortExams(plannerState.exams.map(x=>x.id===entry.id?entry:x));
  }else{
   plannerState.exams=sortExams([...plannerState.exams,entry]);
  }
  plannerState.examsUpdatedAt=now;plannerState.updatedAt=now;
  plannerSelectedDay=entry.date;
  plannerMonth=entry.date.slice(0,7);
  plannerFormState=null;
  savePlannerData(true);
  refreshHomePlanner();
 };
}
function refreshHomePlanner(){
 const col=$('#home-page')?.querySelector?.('.home-planner-col');
 if(!col){showHome();return}
 col.innerHTML=buildHomePlannerHtml();
 bindExamFormSubmit();
}
function showHome(){
 globalThis.practiceClock?.stop();
 const wasHome=!!document.body.classList?.contains?.('home-view');
 document.body.classList.add('home-view');
 if(!wasHome){
  try{if(typeof location!=='undefined'&&location.search)history.replaceState?.(null,'',location.pathname)}catch{}
  window.scrollTo?.(0,0);
  document.querySelectorAll('#sidebar [data-review]').forEach(b=>{
   b.classList?.remove?.('active');
   b.setAttribute?.('aria-pressed','false');
  });
  document.querySelectorAll('#subject-folders details[open]').forEach(d=>{d.open=false});
  setSidebar(true,false);
 }
 if($('#course-label'))$('#course-label').textContent='Study Hub';
 const home=$('#home-page');if(!home)return;
 const todayKey=localDateKey();
 const nextExamInfo=getNextExam(todayKey);
 const subjectProgress=ids=>{
  const unique=new Set();
  for(const q of data?.questions||[]){if(ids.some(rid=>inReview(q,rid)))unique.add(q.id)}
  const allIds=[...unique];
  const total=allIds.length;
  const reviewed=allIds.filter(id=>state[id]?.done).length;
  return {reviewed,total,pct:total?Math.round((reviewed/total)*100):0};
 };
 const subjectCards=subjects=>subjects.map(([name,ids])=>{
  const prog=subjectProgress(ids);
  const progressText=prog.total?`${prog.reviewed} of ${prog.total} reviewed`:'Guide & study notes';
  const buttons=ids.map(id=>{
   const r=data.reviews.find(x=>x.id===id);
   if(!r)return '';
   const label=r.id==='chem-final-epic'?'Final Review EPIC':r.title;
   return `<button data-home-review="${r.id}">${escapeHtml(label)}</button>`;
  }).join('');
  return `
   <section class="home-subject">
    <div class="home-subject-head">
     <h3>${escapeHtml(name)}</h3>
    </div>
    <div class="home-subject-progress" aria-label="${escapeHtml(progressText)}">
     <div class="home-progress-row"><span>${escapeHtml(progressText)}</span>${prog.total?`<span>${prog.pct}%</span>`:''}</div>
     <div class="home-progress-track"><div class="home-progress-fill" style="width:${prog.pct}%"></div></div>
    </div>
    <div class="home-subject-reviews">${buttons}</div>
   </section>`;
 }).join('');
 const res=plannerState.resume;
 let continueCardHtml='';
 if(res&&res.review){
  const rTitle=reviewDisplayTitle(res.review)||res.review;
  const tabLabel=res.tab==='guides'?'Study Guide':(res.tab==='notes'?'Notes':(res.tab==='answers'?'Answers':'Questions'));
  const parts=[tabLabel];
  if(res.unit?.length)parts.push(`${res.unit.length} topic${res.unit.length===1?'':'s'}`);
  if(res.questionId){
   const qObj=data?.questions?.find(x=>x.id===res.questionId);
   if(qObj)parts.push(displayQuestionId(qObj));
  }
  continueCardHtml=`
   <section class="continue-card">
    <div class="continue-meta">
     <span class="eyebrow">Continue Studying</span>
     <h2>${escapeHtml(rTitle)}</h2>
     <p>${escapeHtml(parts.join(' · '))}</p>
    </div>
    <button type="button" class="continue-btn" data-continue-study="1">Continue Studying →</button>
   </section>`;
 }else{
  const fallbackReview=nextExamInfo?.exam?.reviewId||'easy';
  const fallbackTitle=reviewDisplayTitle(fallbackReview)||'Integrals · Easy';
  continueCardHtml=`
   <section class="continue-card continue-card-empty">
    <div class="continue-meta">
     <span class="eyebrow">Ready to Practice</span>
     <h2>Start with ${escapeHtml(fallbackTitle)}</h2>
     <p>Your last review, filters, and active question will be saved here across sessions.</p>
    </div>
    <button type="button" class="continue-btn" data-home-review="${escapeHtml(fallbackReview)}">Start Studying →</button>
   </section>`;
 }
 const integralsDone=['easy','medium'].map(id=>data?.questions?.filter(q=>inReview(q,id))||[]).flat();
 const intUnique=[...new Set(integralsDone.map(q=>q.id))];
 const intReviewed=intUnique.filter(id=>state[id]?.done).length;
 const intTotal=intUnique.length;
 const intPct=intTotal?Math.round((intReviewed/intTotal)*100):0;
 const weeklyWorked=getWeeklyWorkedSubjects(todayKey);
 const weeklyCardsHtml=weeklyWorked.length?weeklyWorked.map(sub=>{
  const prog=subjectProgress(sub.reviews.map(r=>r.id));
  const labelText=`${sub.totalWeekly} reviewed this week`;
  const pct=prog.total?Math.round((sub.totalWeekly/prog.total)*100):100;
  const buttons=sub.reviews.map(r=>`<button data-home-review="${escapeHtml(r.id)}">${escapeHtml(r.label)} · ${r.count}</button>`).join('');
  return `
   <section class="home-subject">
    <div class="home-subject-head"><h3>${escapeHtml(sub.fullName)}</h3></div>
    <div class="home-subject-progress" aria-label="${escapeHtml(labelText)}">
     <div class="home-progress-row"><span>${escapeHtml(labelText)}</span><span>${sub.totalWeekly}</span></div>
     <div class="home-progress-track"><div class="home-progress-fill" style="width:${Math.min(100,pct)}%"></div></div>
    </div>
    <div class="home-subject-reviews">${buttons}</div>
   </section>`;
 }).join(''):`<section class="home-subject"><div class="home-subject-head"><h3>No courses this week yet</h3></div><p class="muted-note" style="margin:0;font-size:.86rem">Courses you review questions in this week will appear here.</p></section>`;
 home.innerHTML=`
  <div class="home-shell">
   <div class="home-header">
    <h1>Study Library</h1>
   </div>
   ${continueCardHtml}
   <div class="home-dashboard">
    <div class="home-subjects-col">
     <details class="home-folder" data-folder-key="2026 First Semester"${homeFolderOpen['2026 First Semester']?' open':''}>
      <summary>2026 First Semester</summary>
      <div class="home-folder-content home-subjects">${subjectCards(firstSemesterSubjects)}</div>
     </details>
     <details class="home-folder" data-folder-key="2026 Second Semester"${homeFolderOpen['2026 Second Semester']?' open':''}>
      <summary>2026 Second Semester</summary>
      <div class="home-folder-content home-subjects">${subjectCards(secondSemesterSubjects)}</div>
     </details>
     <details class="home-folder" data-folder-key="Daily Integrals"${homeFolderOpen['Daily Integrals']?' open':''}>
      <summary>Daily Integrals</summary>
      <div class="home-folder-content home-subjects">
       <section class="home-subject">
        <div class="home-subject-head"><h3>Integrals Practice</h3></div>
        <div class="home-subject-progress">
         <div class="home-progress-row"><span>${intTotal?`${intReviewed} of ${intTotal} reviewed`:'Practice problems'}</span>${intTotal?`<span>${intPct}%</span>`:''}</div>
         <div class="home-progress-track"><div class="home-progress-fill" style="width:${intPct}%"></div></div>
        </div>
        <div class="home-subject-reviews">
         <button data-home-review="easy">Easy</button>
         <button data-home-review="medium">Medium</button>
        </div>
       </section>
      </div>
     </details>
     <details class="home-folder" data-folder-key="Weekly History"${homeFolderOpen['Weekly History']?' open':''}>
      <summary>Weekly History</summary>
      <div class="home-folder-content home-subjects">${weeklyCardsHtml}</div>
     </details>
    </div>
    <div class="home-planner-col" role="complementary" aria-label="Study planner and calendar">
     ${buildHomePlannerHtml()}
    </div>
   </div>
  </div>`;
 home.addEventListener?.('toggle',e=>{
  const d=e.target;
  if(d?.classList?.contains?.('home-folder')&&d.dataset?.folderKey){
   homeFolderOpen[d.dataset.folderKey]=!!d.open;
  }
 },true);
 home.onclick=e=>{
  const revBtn=e.target?.closest?.('[data-home-review]');
  if(revBtn){setReview(revBtn.dataset.homeReview);return}
  if(e.target?.closest?.('[data-continue-study]')){restoreStudySession(plannerState.resume);return}
  const studyExBtn=e.target?.closest?.('[data-exam-study]');
  if(studyExBtn){
   const id=studyExBtn.dataset.examStudy,open=()=>setReview(id);
   if(!window.orbitEnter?.(id,open))open();
   return;
  }
  const navBtn=e.target?.closest?.('[data-cal-nav]');
  if(navBtn){
   const step=Number(navBtn.dataset.calNav);
   if(step===0){plannerMonth=todayKey.slice(0,7);plannerSelectedDay=todayKey}
   else{
    const[cy,cm]=(plannerMonth||todayKey.slice(0,7)).split('-').map(Number);
    const dt=new Date(cy,cm-1+step,1);
    plannerMonth=`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}`;
   }
   refreshHomePlanner();return;
  }
  const dayBtn=e.target?.closest?.('[data-cal-day]');
  if(dayBtn){plannerSelectedDay=dayBtn.dataset.calDay;refreshHomePlanner();return}
  const addOnDayBtn=e.target?.closest?.('[data-add-on-day]');
  if(addOnDayBtn){
   plannerFormState={mode:'add',title:'',date:addOnDayBtn.dataset.addOnDay,time:'',reviewId:'',notes:''};
   syncExamFormUI(true);return;
  }
  if(e.target?.closest?.('[data-planner-toggle-form]')){
   plannerFormState=plannerFormState?null:{mode:'add',title:'',date:plannerSelectedDay||todayKey,time:'',reviewId:'',notes:''};
   syncExamFormUI(!!plannerFormState);return;
  }
  if(e.target?.closest?.('[data-exam-cancel]')){plannerFormState=null;syncExamFormUI(false);return}
  const editBtn=e.target?.closest?.('[data-exam-edit]');
  if(editBtn){
   const found=plannerState.exams.find(x=>x.id===editBtn.dataset.examEdit);
   if(found){plannerFormState={mode:'edit',...found};syncExamFormUI(true)}
   return;
  }
  const delBtn=e.target?.closest?.('[data-exam-delete]');
  if(delBtn){
   const targetId=delBtn.dataset.examDelete;
   plannerState.exams=plannerState.exams.filter(x=>x.id!==targetId);
   const now=Date.now();plannerState.examsUpdatedAt=now;plannerState.updatedAt=now;
   if(plannerFormState?.id===targetId)plannerFormState=null;
   savePlannerData(true);refreshHomePlanner();return;
  }
 };
 bindExamFormSubmit();
}

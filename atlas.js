/* Shared Orbit workspace. The Question Bank is the only catalog and progress engine. */
(async function(){
'use strict';
const initial=window.orbitAtlasBoot;
await questionDataReady;
if(!data?.questions)return;
const {Records,uid,valid,clean,prefsID}=OrbitGraph;
const graph=new Records(localStorage);
const courses=[...firstSemesterSubjects,...secondSemesterSubjects,['Integrals · Daily',['easy','medium']]]
  .map(([title,ids])=>{const [label,code]=title.split(' · ');return {label,code,ids}});
const catalog=new Map(data.questions.map(q=>[q.id,q]));
const courseOf=q=>q&&courses.find(c=>c.ids.some(id=>inReview(q,id)));
const $bank=s=>document.querySelector(s);
const get=(key,fallback='')=>localStorage.getItem('study-ui-'+key)||fallback;
const embedded=/; wv\)/.test(navigator.userAgent);
let syncing=false;
function connectMaps(){
 if(!syncing&&!embedded){syncing=true;orbitConnectAtlas(graph,refresh)}
}
const initialOptions=()=>{
 let custom={};try{custom=JSON.parse(get('orbit-custom','{}'))}catch{}
 return {id:prefsID,kind:'prefs',course:'*',layout:get('layout','orbit'),palette:get('orbit-palette','default'),
  sky:get('space-backdrop','nebula'),motion:get('pause')!=='true',finish:get('orbit-finish','glass'),labels:true,
  star:custom?.star||'#98d4ff',accent:custom?.accent||'#99e2ff',planet:custom?.planet||'#c3a3ff',nebula:custom?.nebula||'#6558ce',glow:75,speed:28};
};
let cfg=graph.find(prefsID)||initialOptions(),applying=false;
let course=courses.find(c=>c.code===localStorage.getItem('orbit-active-course'))||courses.find(c=>c.code==='MATH 308')||courses[0];
let mapID='',panel=null,waiting=valid(initial)?initial:null,status='This device',folded=new Set(),back=[],attachID=null;
let frame,resize,toastTimer,refreshTimer,activeDrag=null,hoverTimer,previewData,guestCollision=false;
const cam=new Map(),getCamera=()=>{if(!cam.has(mapID))cam.set(mapID,{x:0,y:0,z:1});return cam.get(mapID)};
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 back:'M20 12H4M11 5L4 12L11 19',close:'M5 5L19 19M19 5L5 19',plus:'M12 4V20M4 12H20',minus:'M4 12H20',
 edit:'M4 16L16 4L20 8L8 20H4ZM13 7L17 11',map:'M8 12H11Q14 12 14 5H17M8 12H11Q14 12 14 19H17M7 12A2.5 2.5 0 1 1 2 12A2.5 2.5 0 1 1 7 12M22 5A2.5 2.5 0 1 1 17 5A2.5 2.5 0 1 1 22 5M22 19A2.5 2.5 0 1 1 17 19A2.5 2.5 0 1 1 22 19',
 star:'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z',note:'M5 3H15L20 8V21H5ZM15 3V9H20M9 13H16M9 17H14',
 add:'M4 15V4H15M8 8H21V21H8ZM11 14.5H18M14.5 11V18',bank:'M12 6Q6 2 2 5V19Q6 16 12 20Q18 16 22 19V5Q18 2 12 6V20',
 search:'M18 10A7 7 0 1 1 4 10A7 7 0 1 1 18 10M16 15L22 21',
 more:'M5 11V13M12 11V13M19 11V13',down:'M5 9L12 16L19 9',right:'M9 5L16 12L9 19',
 tag:'M3 3H12L22 13L13 22L3 12ZM8 8h.1',undo:'M9 5L3 11L9 17M4 11H14Q21 11 21 19',redo:'M15 5L21 11L15 17M20 11H10Q3 11 3 19',
 fit:'M3 8V3H8M16 3H21V8M3 16V21H8M16 21H21V16M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
 account:'M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8M4 21C4 12 20 12 20 21',
 settings:'M3 7H8M12 7H21M3 17H13M17 17H21M12 7A2 2 0 1 1 8 7A2 2 0 1 1 12 7M17 17A2 2 0 1 1 13 17A2 2 0 1 1 17 17',
 play:'M6 4L20 12L6 20Z',pause:'M8 5V19M16 5V19',image:'M3 4H21V20H3ZM3 17L10 10L14 14L17 11L21 15M16 8h.2',
 list:'M4 6H5M9 6H20M4 12H5M9 12H20M4 18H5M9 18H20'
};
const ico=key=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>';
const btn=(action,key,label,full=false,cl='')=>'<button type="button" class="'+cl+'" title="'+e(label)+'" aria-label="'+e(label)+'" data-action="'+e(action)+'">'+(key?ico(key):'')+(full?'<span>'+e(label)+'</span>':'')+'</button>';
const shell=document.createElement('dialog');shell.id='orbit-atlas';
const host=document.createElement('div');shell.append(host);
const root=host.attachShadow({mode:'open'}),$=s=>root.querySelector(s);
root.innerHTML='<link rel="stylesheet" href="atlas.css?v=A1"><div id="app"></div><div id="sheet"></div><output role="status"></output>';
const launcher=document.createElement('button');
launcher.id='atlas-launch';launcher.type='button';launcher.title='Course maps';launcher.setAttribute('aria-label','Course maps');launcher.innerHTML=ico('map')+'<span>Maps</span>';document.body.append(launcher);
const all=k=>graph.all(k,course.code),maps=()=>all('map'),children=(id,kind)=>graph.children(id).filter(x=>!kind||x.kind===kind);
const topics=id=>children(id,'topic'),units=id=>children(id,'unit');
const colors=()=>cfg.palette==='custom'?[cfg.star,cfg.planet,cfg.accent,'#ffd19c']:((Object.hasOwn(orbitPalettes,cfg.palette)?orbitPalettes[cfg.palette]:orbitPalettes.default)).planets;
const colorAt=i=>colors()[i%colors().length];
const toast=txt=>{const el=$('output');el.textContent=txt;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200)};
function setStatus(){const badge=$('#sync');if(badge){badge.title=status;badge.setAttribute('aria-label','Account · '+status);badge.dataset.state=graph.account?'signed':'local';badge.querySelector('span').textContent=status}}
function updatePrefs(){
 applying=true;
 try{document.dispatchEvent(new CustomEvent('atlas-appearance',{detail:cfg}))}finally{applying=false}
}
function setCourse(c){course=c;localStorage.setItem('orbit-active-course',c.code);mapID='';folded.clear();panel=null;back=[]}
function showCourse(pick){
 if(embedded){$bank('#header-google-btn')?.click();return}
 connectMaps();
 if(pick&&pick!==course)setCourse(pick);
 if(!shell.open){document.body.append(shell);shell.showModal();document.body.classList.add('atlas-cover')}
 render();
}
function closeAtlas(){
 waiting=null;
 if(!shell.open)return;
 frame?.destroy();resize?.disconnect();clearTimeout(hoverTimer);panel=null;back=[];shell.close();shell.remove();
 document.body.classList.remove('atlas-cover');
}
function openQuestion(id){
 const q=catalog.get(id);if(!q)return toast('Question unavailable');
 if(typeof isBlindTest==='function'&&isBlindTest())return toast('Finish your current test first.');
 closeAtlas();restoreStudySession({review:q.review,tab:'questions',questionId:q.id});
 setTimeout(()=>{
  const card=document.querySelector('#list .card[data-id="'+CSS.escape(q.id)+'"]');
  if(!card)return;
  const visible=$bank('#list .card:not(.orbit-hidden)');
  if(card.classList.contains('orbit-hidden')&&visible)visible.querySelector('input[data-orbit-single-view]')?.click();
  card.scrollIntoView({block:'center'});card.classList.add('resume-highlight');
 },350);
}
function goBack(){
 if(panel){panel=back.pop()||null;return sheet()}
 if(mapID){mapID='';render();return}
 closeAtlas()
}
shell.addEventListener('cancel',ev=>{ev.preventDefault();goBack()});
launcher.onclick=event=>{event?.stopPropagation();const selected=document.body.classList.contains('home-view')?courses.find(c=>c.code===window.orbitAtlasCourse):courses.find(c=>c.ids.includes(review));showCourse(selected)};

function insertLinks(){
 const pilot=$bank('#mission .pilot');
 if(pilot&&!pilot.querySelector('[data-atlas]')){
  const b=launcher.cloneNode(true);b.removeAttribute('id');b.dataset.atlas='';b.onclick=launcher.onclick;pilot.append(b)
 }
 const bankCards=document.querySelectorAll('#list .card[data-id]:not([data-has-atlas])');
 for(const card of bankCards){
  const bar=card.querySelector('.card-top')||card.querySelector('h3');
  if(!bar)continue;
  card.dataset.hasAtlas='1';const b=document.createElement('button');
  b.type='button';b.title='Attach question to a map';b.setAttribute('aria-label',b.title);b.className='atlas-pin';b.innerHTML=ico('map');
  b.onclick=ev=>{ev.stopPropagation();attachID=card.dataset.id;showCourse(courseOf(catalog.get(attachID)));openSheet('attach')};bar.append(b);
 }
}
const bankObserver=new MutationObserver(insertLinks);bankObserver.observe($bank('#list'),{childList:true});bankObserver.observe(document.body,{childList:true});insertLinks();

function bankPrefs(ev){
 if(applying||ev.detail?.preview)return;
 const fromBank=initialOptions();
 cfg={...cfg,...fromBank,glow:cfg.glow,speed:cfg.speed,labels:cfg.labels};
 try{const [saved]=graph.apply([cfg],false);livePrefs=saved.op}catch{}
}
document.addEventListener('orbit-options',bankPrefs);
document.addEventListener('atlas-bank-layout',bankPrefs);
document.addEventListener('practice:progress-changed',()=>{
 if(localStorage.getItem('practice-google-sync-v1')==='true')connectMaps();
 if(shell.open&&(!panel||panel.kind==='detail'))render()
});
function goItem(id){
 let node=graph.find(id);if(!node)return;
 const picked=courses.find(c=>c.code===node.course);if(!picked)return;
 if(course.code!==picked.code)setCourse(picked);
 let parent=node;
 let depth=0;while(parent&&parent.kind!=='map'&&depth++<5){folded.delete(parent.id);parent=graph.find(parent.parent)}
 if(!parent||parent.kind!=='map')return toast('The parent map is unavailable.');
 mapID=parent.id;panel=null;back=[];render();
 if(node.kind!=='map')openSheet('detail',node.id)
}
let currentAccount=null,livePrefs='';
const refresh=(message,dirty,sessionChanged=false)=>{
 if(message!==null)status=message;setStatus();
 if(message==='Synced'&&waiting&&!graph.find(waiting)&&shell.open){toast('Waiting for this item. Check your Google account if it does not appear.')}
 if(!dirty){
  if(!shell.open||panel?.kind!=='account')return;
  sheet();return
 }
 if(sessionChanged||graph.account!==currentAccount){
  panel=null;back=[];mapID='';cam.clear();folded.clear();previewData=null;attachID=null;
  cfg=initialOptions();currentAccount=graph.account;livePrefs='';
 }
 let p=graph.find(prefsID);
 if(!p&&graph.account&&message==='Synced'){
   try{[p]=graph.apply([cfg],false)}catch{toast('Could not save appearance.')}
 }
 if(p&&livePrefs!==p.op){livePrefs=p.op;cfg=p;updatePrefs()}
 if(waiting&&graph.find(waiting)&&shell.open){let id=waiting;waiting=null;goItem(id);return}
 if(mapID&&!graph.find(mapID))mapID='';
 if(!shell.open)return;
 if(!sessionChanged&&panel&&['edit','appearance','upload','question','tag','search','attach'].includes(panel.kind))return;
 clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(shell.open)render()},45);
};
function openSheet(kind,id='',info={},stack=false){
 if(stack&&panel)back.push(panel);else if(!stack)back=[];
 panel={kind,id,...info};sheet();
}
const qsForCourse=()=>data.questions.filter(q=>course.ids.some(id=>inReview(q,id)));
function outlines(){
 const bySection=new Map();
 for(const q of qsForCourse()){
  const s=q.section||q.topic||data.reviews.find(r=>r.id===q.review)?.title||q.review;
  if(!bySection.has(s))bySection.set(s,[]);
  bySection.get(s).push(q);
 }
 const sections=[...bySection].map(([title,qs])=>({title,qs}));
 if(course.code==='MATH 308')return [
   {name:'First order',units:sections.slice(0,4)},
   {name:'Methods',units:sections.slice(4,8)},
   {name:'Stability & practice',units:sections.slice(8)}].filter(g=>g.units.length);
 const groups=[];for(let i=0;i<sections.length;i+=5)groups.push({name:sections[i].title,units:sections.slice(i,i+5)});
 if(!groups.length)groups.push({name:'My first map',units:[]});
 return groups;
}
function createOutline(index){
 const group=outlines()[index],id=uid(),items=[{kind:'map',course:course.code,name:clean(group.name),color:colorAt(maps().length),id}];
 for(const [i,u] of group.units.entries()){
  const parent=uid(),c=colorAt(i);
  items.push({kind:'unit',course:course.code,name:clean(u.title),color:c,id:parent,parent:id,created:Date.now()+i});
  const parts=Math.min(4,Math.max(1,Math.ceil(u.qs.length/5))),step=Math.ceil(u.qs.length/parts);
  for(let j=0;j<u.qs.length;j+=step){
   const set=u.qs.slice(j,j+step);
   items.push({id:uid(),kind:'topic',parent,course:course.code,color:c,created:Date.now()+j,
     name:clean(set[0].title||set[0].section||'Practice'),questions:set.map(q=>q.id).slice(0,200)});
  }
 }
 graph.apply(items);goItem(id)
}
function render(){
 frame?.destroy();resize?.disconnect();clearTimeout(hoverTimer);
 const map=graph.find(mapID);
 const app=$('#app');
 app.style.setProperty('--accent',cfg.palette==='custom'?cfg.accent:colorAt(0));
 app.dataset.finish=cfg.finish;
 app.dataset.motion=cfg.motion?'on':'off';
 app.innerHTML='<canvas class="sky" aria-hidden="true"></canvas><div class="stage"></div>'+
 '<header><div class="row">'+btn('back','back',map?'Course universe':'Back to Question Bank')+
 '<button data-action="courses" class="course"><b>'+e(course.code)+'</b>'+ico('down')+'</button>'+
 (map?'<span class="crumb">'+e(map.name)+'</span>':'')+'</div><div class="row">'+
 btn('search','search','Find a topic')+btn('account','account',status,true,'sync').replace('<button','<button id="sync"')+btn('appearance','settings','Appearance')+'</div></header>'+
 '<nav>'+btn('bank','bank','Question Bank',true)+btn('list','list','Maps',true)+
 btn(map?'add-unit':'add-map','plus',map?'New unit':'New map',true,'primary')+
 (map?btn('edit:'+map.id,'edit','Edit map')+btn('undo','undo','Undo')+btn('redo','redo','Redo'):btn('import','add','Use question outline')+btn('motion',cfg.motion?'pause':'play','Toggle motion'))+'</nav>'+
 (map?'<div class="zoom">'+btn('minus','minus','Zoom out')+btn('fit','fit','Fit map')+btn('plus','plus','Zoom in')+'</div>':'');
 setStatus();const canvas=$('canvas');
 if(map){
   frame=OrbitSky(canvas,cfg,[],true);
   drawGraph(map)
 }else{
   const real=maps(),templates=outlines().slice(0,3);
   const nodes=real.length?real:templates.map((g,i)=>({name:g.name,color:colorAt(i),example:i}));
   const stage=$('.stage');
   stage.innerHTML='<div class="horizon">'+btn('courses',null,course.code,true,'course-name')+'<small>'+e(course.label)+'</small></div><div class="orbits"></div><div class="peek" hidden></div>';
   const skyNodes=nodes.map((v,i)=>{
     const el=document.createElement('button');el.className='sun';el.style.setProperty('--tint',v.color);
     el.setAttribute('aria-label',v.name);el.dataset.action=v.id?'go:'+v.id:'seed:'+v.example;
     el.innerHTML='<i></i><span>'+e(v.icon||'')+' '+e(v.name)+'</span>';
     $('.orbits').append(el);
     const peek=()=>{
       clearTimeout(hoverTimer);frame?.hold(true);const target=$('.peek'),rect=el.getBoundingClientRect();if(!target||!el.isConnected)return;
       const branch=v.id?units(v.id):templates[i].units;
       target.innerHTML='<b>'+e(v.name)+'</b>'+branch.slice(0,4).map(n=>'<div>'+e(n.name||n.title)+(n.id&&topics(n.id).length?'<small>'+e(topics(n.id).slice(0,2).map(t=>t.name).join(' · '))+'</small>':'')+'</div>').join('')+'<small>'+(v.id?branch.length+' units':'Create from course outline')+'</small>';
       target.hidden=false;target.style.left=Math.max(12,Math.min(innerWidth-target.offsetWidth-14,rect.x+rect.width/2+32))+'px';target.style.top=Math.max(65,Math.min(innerHeight-target.offsetHeight-85,rect.y-60))+'px';
     };
     el.onpointerenter=event=>{if(event.pointerType==='mouse'){frame?.hold(true);hoverTimer=setTimeout(peek,220)}};
     el.onfocus=()=>{if(el.matches(':focus-visible'))peek()};
     el.onblur=el.onpointerleave=()=>{clearTimeout(hoverTimer);if($('.peek'))$('.peek').hidden=true;frame?.hold(!!panel)};
     return {el,color:v.color};
   });
   frame=OrbitSky(canvas,cfg,skyNodes,false)
 }
 sheet()
}

function drawGraph(map){
 const stage=$('.stage'),points=new Map(),lines=[],camera=getCamera();
 stage.innerHTML='<div class="graph"><svg class="edges" aria-hidden="true"></svg></div>';
 const plane=$('.graph'),edges=$('.edges');
 function put(record,x,y){
  const item={record,x:stage.clientWidth<660?x:record.x??x,y:stage.clientWidth<660?y:record.y??y};
  points.set(record.id,item);if(record.parent)lines.push(item);
  const wrap=document.createElement('div');item.el=wrap;
  wrap.className='node '+record.kind;wrap.style.setProperty('--tint',record.color);
  const chips=record.tags.map(id=>graph.find(id)).filter(Boolean).slice(0,6).map(t=>'<i style="background:'+t.color+'" title="'+e(t.name)+'"></i>').join('');
  const tags=chips?'<span class="tags">'+chips+'</span>':'';
  const right=record.kind==='unit'?btn('fold:'+record.id,folded.has(record.id)?'right':'down','Toggle topics')+btn('topic:'+record.id,'plus','Add topic'):'';
  const n=record.questions.length,done=record.questions.filter(id=>state[id]?.done||state[id]?.lastResult).length;
  wrap.innerHTML='<button class="face" data-action="detail:'+record.id+'" title="'+e(record.name)+'">'+
   (record.icon?'<span>'+e(record.icon)+'</span>':ico(record.kind==='map'?'star':record.kind==='unit'?'map':'note'))+
   '<span><b>'+e(record.name)+'</b>'+tags+(n?'<small>'+done+' / '+n+'</small>':'')+'</span></button>'+right;
  wrap.dataset.node=record.id;plane.append(wrap);
  wrap.onpointerenter=()=>{
   const peers=new Set(graph.related(record).map(r=>r.id));
   for(const key of peers)points.get(key)?.el.classList.add('related')
  };
  wrap.onpointerleave=()=>{for(const point of points.values())point.el.classList.remove('related')};
 }
 put(map,0,0);
 const branches=units(map.id);
 const compact=stage.clientWidth<660;
 if(compact){
  let y=112;
  for(const u of branches){
   const kids=folded.has(u.id)?[]:topics(u.id),h=Math.max(98,86*kids.length);
   put(u,-126,y+h/2);
   kids.forEach((k,i)=>put(k,141,y+43+i*86));
   y+=h+25
  }
 }else for(const dir of [1,-1]){
  const side=branches.filter((v,i)=>i%2===(dir===1?0:1)).map(u=>{
   const kids=folded.has(u.id)?[]:topics(u.id);
   return {u,kids,h:Math.max(142,kids.length*87+36)}
  });
  let y=-side.reduce((sum,b)=>sum+b.h,0)/2;
  for(const {u,kids,h} of side){
   const mid=y+h/2;put(u,dir*310,mid);const pos=points.get(u.id);
   kids.forEach((t,i)=>put(t,pos.x+dir*305,pos.y+(i-(kids.length-1)/2)*87));
   y+=h;
  }
 }
 const clamp=n=>Math.min(2.75,Math.max(.08,n));
 function transform(){
   plane.style.transform='translate('+(stage.clientWidth/2+camera.x)+'px,'+(stage.clientHeight/2+camera.y-6)+'px) scale('+camera.z+')';
 }
 function paint(){
  for(const {x,y,el} of points.values()){el.style.left=x+'px';el.style.top=y+'px'}
  edges.innerHTML=lines.map(pt=>{
   const up=points.get(pt.record.parent),half=(up.x+pt.x)/2;
   if(compact&&up.record.kind==='map')return '<path stroke="'+pt.record.color+'" opacity=".65" d="M0 0 C-186 0 -242 0 -257 90 V'+(pt.y-15)+' Q-257 '+pt.y+' '+pt.x+' '+pt.y+'"/>';
   return '<path stroke="'+pt.record.color+'" d="M'+up.x+' '+up.y+' C'+half+' '+up.y+' '+half+' '+pt.y+' '+pt.x+' '+pt.y+'"/>';
  }).join('');
 }
 function fit(){
  let left=-110,right=110,top=-48,bottom=48;
  for(const {x,y} of points.values()){left=Math.min(left,x-138);right=Math.max(right,x+138);top=Math.min(top,y-46);bottom=Math.max(bottom,y+46)}
  camera.z=clamp(Math.min(1.18,(stage.clientWidth-36)/(right-left),(stage.clientHeight-(stage.clientWidth<=920?244:197))/(bottom-top)));
  camera.x=-(left+right)*camera.z/2;camera.y=-(top+bottom)*camera.z/2-(stage.clientWidth<=920?27:0);camera.fitted=true;transform();
 }
 function scale(factor,x=innerWidth/2,y=innerHeight/2){
  const z=clamp(camera.z*factor),a=z/camera.z;
  camera.x+=(x-innerWidth/2-camera.x)*(1-a);camera.y+=(y-innerHeight/2+6-camera.y)*(1-a);
  camera.z=z;transform()
 }
 stage.zoom=n=>n?scale(n):fit();
 paint();if(!camera.fitted)fit();else transform();
 resize=new ResizeObserver(()=>{if((stage.clientWidth<660)!==compact){render();return}if(stage.clientWidth!==camera.width||stage.clientHeight!==camera.height){camera.width=stage.clientWidth;camera.height=stage.clientHeight;fit()}});
 resize.observe(stage);
 const fingers=new Map();
 let drag=null,moved=false,span=0;
 const distance=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 stage.onwheel=ev=>{ev.preventDefault();scale(Math.exp(-Math.sign(ev.deltaY)*.13),ev.clientX,ev.clientY)};
 stage.onpointerdown=ev=>{
   if(ev.button!==0)return;
   const x=ev.clientX,y=ev.clientY;
   fingers.set(ev.pointerId,{x,y});
   if(fingers.size===1){
    const el=ev.target.closest('.face')?.parentElement,pt=points.get(el?.dataset.node);
    drag={x,y,pt:compact||pt?.record.kind==='map'?null:pt,ox:pt?.x,oy:pt?.y,cx:camera.x,cy:camera.y};moved=false
   }else if(fingers.size===2){span=distance();if(drag?.pt){drag.pt.x=drag.ox;drag.pt.y=drag.oy;paint()}drag=null;moved=true}
 };
 stage.onpointermove=ev=>{
   if(!fingers.has(ev.pointerId))return;
   const x=ev.clientX,y=ev.clientY;fingers.set(ev.pointerId,{x,y});
   if(fingers.size===2){
    const [a,b]=fingers.values(),d=distance();if(d&&span)scale(d/span,(a.x+b.x)/2,(a.y+b.y)/2);span=d;return
   }
   if(!drag)return;
   const dx=x-drag.x,dy=y-drag.y;
   if(!moved&&dx*dx+dy*dy<49)return;
   if(!moved)stage.setPointerCapture(ev.pointerId);moved=true;
   if(drag.pt){drag.pt.x=drag.ox+dx/camera.z;drag.pt.y=drag.oy+dy/camera.z;paint()}
   else{camera.x=drag.cx+dx;camera.y=drag.cy+dy;transform()}
 };
 const finish=ev=>{
   if(!fingers.delete(ev.pointerId))return;
   if(moved&&drag?.pt){
    const {record,x,y}=drag.pt;
    try{if(ev.type==='pointercancel')render();else if(graph.find(record.id))graph.apply([{...graph.find(record.id),x,y}])}catch(err){toast(err.message);render()}
   }
   drag=null;
 };
 stage.onpointerup=stage.onpointercancel=finish;
 stage.onpointerleave=ev=>{if(!stage.hasPointerCapture(ev.pointerId))finish(ev)};
 stage.addEventListener('click',ev=>{if(moved&&ev.detail){ev.preventDefault();ev.stopPropagation();moved=false}},true);
}
const kindLabel={map:'map',unit:'unit',topic:'topic',attempt:'practice canvas',tag:'tag'};
const nameFor=q=>q.title||q.section||q.id;
const progressFor=id=>{
 const a=state[id]||{};
 return [a.lastResult|| (a.done?'Reviewed':''),a.mistake?'Review':'',a.saved?'Saved':''].filter(Boolean).join(' · ')
};
const row=(action,title,sub='',icon='right',color='')=>'<button type="button" class="entry" data-action="'+e(action)+'">'+(color?'<i style="background:'+color+'"></i>':'')+'<span>'+e(title)+(sub?'<small>'+e(sub)+'</small>':'')+'</span>'+ico(icon)+'</button>';
function trail(n){
 let parts=[],p=graph.find(n.parent);while(p&&parts.length<4){parts.unshift(p.name);p=graph.find(p.parent)}
 return parts.join(' / ')
}
function results(filter=''){
 const {id,kind}=panel,s=filter.trim().toLowerCase();
 const found=(...parts)=>parts.join(' ').toLowerCase().includes(s);
 if(kind==='question'){
  const n=graph.find(id);
  return qsForCourse().filter(q=>found(q.id,q.title,q.section,q.topic)&&!n.questions.includes(q.id)).slice(0,80)
   .map(q=>row('pin:'+q.id,nameFor(q),[q.id,progressFor(q.id)].filter(Boolean).join(' · '),'plus')).join('')||'<p>No matching questions.</p>';
 }
 return graph.all(null,course.code).filter(n=>['unit','topic','map'].includes(n.kind)&&(kind!=='attach'||n.kind!=='map')&&found(n.name,n.memo,...n.tags.map(t=>graph.find(t)?.name)))
  .map(n=>row((kind==='attach'?'target:':'go:')+n.id,n.name,trail(n)||'Map','right',n.color)).join('')||'<p>No matching branches.</p>';
}
function previewFor(id){return children(id,'preview')[0]}
function detail(n){
 const isMap=n.kind==='map',isUnit=n.kind==='unit',isAttempt=n.kind==='attempt';
 const preview=previewFor(n.id);
 const ref=n.id;
 const android=/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android'||(/Linux/.test(navigator.platform)&&navigator.maxTouchPoints>1);
 const link='intent://canvas/'+ref+'#Intent;scheme=orbit-study;package=com.xnotes.orbit.debug;end';
 const entry=q=>'<div class="row">'+row('q:'+q.id,nameFor(q),[q.id,progressFor(q.id)].filter(Boolean).join(' · '),'bank')+btn('unpin:'+q.id,'minus','Unlink question')+'</div>';
 const related=graph.related(n);
 const kids=children(ref).filter(c=>c.kind!=='preview');
 return '<div class="row actions">'+btn('edit:'+ref,'edit','Edit',true)+
  (isMap?btn('add-unit','plus','Unit',true):isUnit?btn('topic:'+ref,'plus','Topic',true):!isAttempt?btn('attempt:'+ref,'plus','Practice',true):'')+
  (!isMap?btn('question:'+ref,'bank','Questions',true):'')+'</div>'+
  (n.memo?'<p class="memo">'+e(n.memo)+'</p>':'')+
  '<div class="chips">'+n.tags.map(id=>graph.find(id)).filter(Boolean).map(t=>'<button style="--tag:'+t.color+'" data-action="tag:'+t.id+'"># '+e(t.name)+'</button>').join('')+'</div>'+
  (isMap?'':'<div class="canvasbox">'+(preview?'<button class="thumb" data-action="view:'+ref+'"><img alt="Selected handwriting preview" src="'+preview.src+'"></button>':'')+
   '<div class="row actions">'+(android?'<a class="primary" href="'+link+'">'+ico('note')+'Open in Orbit</a>':btn('copy:'+ref,'note','Copy tablet link',true))+
   btn('upload:'+ref,'image',preview?'Replace preview':'Add preview',true)+(preview?btn('remove-preview:'+ref,'minus','Remove preview'):'')+'</div></div>')+
  (kids.length?'<h4>'+(isMap?'Units':isUnit?'Topics':'Practice')+'</h4>'+kids.map(k=>row('detail:'+k.id,k.name,'',k.kind==='attempt'?'note':'right',k.color)).join(''):'')+
  (n.questions.length?'<h4>Questions</h4>'+n.questions.map(i=>catalog.get(i)).filter(Boolean).map(entry).join(''):'')+
  (related.length?'<h4>Related by tag</h4>'+related.map(r=>row('go:'+r.id,r.name,trail(r),'tag',r.color)).join(''):'');
}
function editForm(n){
 const k=n.kind,parents=({topic:all('unit'),unit:maps(),attempt:all('topic')})[k];
 const field=(label,name,value,max)=>'<label>'+label+'<input name="'+name+'" maxlength="'+max+'" value="'+e(value)+'" '+(name==='name'?'required autofocus':'')+'></label>';
 return '<form id="edit">'+field('Name','name',n.name,90)+
  '<div class="row">'+field('Symbol','icon',n.icon,8)+'<label>Color<input type="color" name="color" value="'+n.color+'"></label></div>'+
  (parents?'<label>Inside<select name="parent">'+parents.map(p=>'<option value="'+p.id+'" '+(p.id===n.parent?'selected':'')+'>'+e([trail(p),p.name].filter(Boolean).join(' / '))+'</option>').join('')+'</select></label>':'')+
  (k==='tag'?'':'<label>Notes<textarea name="memo" rows="3" maxlength="1200">'+e(n.memo)+'</textarea></label>'+
  '<div class="chips">'+all('tag').map(t=>'<label style="--tag:'+t.color+'"><input type="checkbox" name="tags" value="'+t.id+'" '+(n.tags?.includes(t.id)?'checked':'')+'> '+e(t.name)+'</label>').join('')+'</div>'+
  '<label>New tags<input name="newtags" maxlength="180" placeholder="e.g. substitution, energy"></label>')+
  '<footer>'+(n.id?btn('delete:'+n.id,null,'Delete',true,'danger'):'')+'<button class="primary" type="submit">Save</button></footer></form>';
}
function appearance(){
 const select=(field,label,vals)=>'<label>'+label+'<select name="'+field+'">'+Object.entries(vals).map(([k,v])=>'<option value="'+e(k)+'" '+(cfg[field]===k?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label>';
 const toggle=(name,label)=>'<label class="line"><input type="checkbox" name="'+name+'" '+(cfg[name]?'checked':'')+'>'+label+'</label>';
 return '<form id="appearance">'+select('layout','Question Bank',{orbit:'Orbit',classic:'Original',shanshui:'Shanshui'})+
  select('palette','Palette',{...Object.fromEntries(Object.entries(orbitPalettes).map(([k,v])=>[k,v.name])),custom:'Custom'})+
  '<div class="swatches">'+['star','planet','accent','nebula'].map(k=>'<label>'+k+'<input name="'+k+'" type="color" value="'+cfg[k]+'"></label>').join('')+'</div>'+
  select('sky','Background',{'plain-stars':'Stars',nebula:'Nebula','meteor-shower':'Meteor shower','nebula-shower':'Nebula + meteors'})+
  select('finish','Surface',{instrument:'Instrument',glass:'Smoked glass',liquid:'Liquid glass',minimal:'Borderless'})+
  '<div class="row">'+toggle('motion','Motion')+toggle('labels','Always show names')+'</div>'+
  ['speed','glow'].map(k=>'<label>'+k+'<input type="range" name="'+k+'" min="0" max="100" value="'+cfg[k]+'"></label>').join('')+
  '<footer><button class="primary" type="submit">Apply</button></footer></form>';
}

function sheet(){
 const el=$('#sheet');el.hidden=!panel;$('#app').inert=!!panel;frame?.hold(!!panel);
 if(!panel){el.replaceChildren();return}
 const {kind,id}=panel,n=graph.find(id);
 let body='',title='',sub='';
 if(id&&!n){panel=null;back=[];return sheet()}
 switch(kind){
 case 'courses':
  title='Courses';body=courses.map((c,i)=>row('course:'+i,c.code,c.label,c===course?'star':'right')).join('');break;
 case 'list':
  title='Maps';sub=course.code;body=maps().map(m=>row('go:'+m.id,m.name,units(m.id).length+' units','star',m.color)).join('')+
   '<footer>'+btn('tags','tag','Tags',true)+btn('import','add','From questions',true)+btn('add-map','plus','New map',true,'primary')+'</footer>';break;
 case 'tags':
  title='Course tags';body=all('tag').map(t=>row('tag:'+t.id,t.name,'','right',t.color)).join('')+btn('new-tag','plus','Create tag',true);break;
 case 'tag':
  title='# '+n.name;body=btn('edit:'+id,'edit','Edit tag',true)+graph.all(null,course.code).filter(o=>o.tags?.includes(id)).map(o=>row('go:'+o.id,o.name,trail(o),'right',o.color)).join('');break;
 case 'import':
  title='From your Question Bank';sub=course.code;
  body=outlines().map((g,i)=>row('seed:'+i,g.name,g.units.length+' units','plus',colorAt(i))).join('');break;
 case 'seed':{
  const g=outlines()[panel.index];title=g.name;sub=course.code;
  body=g.units.map(u=>'<p>'+e(u.title)+' · '+u.qs.length+'</p>').join('')+
    '<footer>'+btn('create:'+panel.index,'plus','Create map',true,'primary')+'</footer>';break
 }
 case 'detail':title=(n.icon?n.icon+' ':'')+n.name;sub=trail(n)||course.code;body=detail(n);break;
 case 'edit':{
  const draft=n||panel.draft;title=(n?'Edit ':'New ')+kindLabel[draft.kind];sub=course.code;
  panel.base=n?.op;body=editForm(draft);break
 }
 case 'delete':
  title='Delete '+n.name+'?';body='<p>This removes the item and its branches from Maps. Your notebooks and question progress are kept.</p><footer>'+btn('confirm:'+id,null,'Delete',true,'danger')+'</footer>';break;
 case 'account':{
  title='Account';sub=status;
  body='<p>'+e($bank('#sync-status')?.textContent||'')+'</p>';
  if(graph.account){
   const guest=new Records(localStorage);
   const local=guest.all().filter(r=>r.kind!=='prefs'&&!graph.rows.has(r.id));
   body+='<p>Maps, tags, appearance, question progress and previews sync through the Question Bank. Your editable ink stays on Android.</p>'+
    (local.length?btn('guest','add','Copy '+local.length+' local items to this account',true):'')+
    '<footer>'+btn('logout',null,'Sign out',true)+'</footer>'
  }else body+='<p>Sign in on both devices with the same Google account. Local maps stay separate until you choose to copy them.</p>'+
   '<footer>'+btn('login','account','Sign in with Google',true,'primary')+'</footer>';
  break
 }
 case 'appearance':title='Appearance';body=appearance();break;
 case 'search':case 'attach':case 'question':
  title=kind==='search'?'Find in '+course.code:kind==='attach'?'Link to a unit or topic':'Link a question';
  sub=kind==='attach'?nameFor(catalog.get(attachID)):n?.name||'';
  body='<input type="search" id="filter" autofocus placeholder="'+(kind==='question'?'Question or section':'Name or tag')+'"><div id="results">'+results()+'</div>'+
   (kind==='attach'?btn('add-map','plus','New map',true):'');break;
 case 'view':title=n.name;body='<img class="large" alt="Handwriting preview" src="'+(previewFor(id)?.src||'')+'">';break;
 case 'upload':
  title='Handwriting preview';sub=n.name;previewData=null;
  body='<p>In Orbit, choose Save page preview for Maps. Select the saved image below. Only this resized copy will be shared with your account.</p>'+
   '<input id="file" type="file" accept="image/jpeg,image/png,image/webp"><div id="sample"></div><footer><button disabled class="primary" data-action="save-preview">Save preview</button></footer>';break;
 }
 el.innerHTML='<section role="dialog" aria-modal="true" aria-label="'+e(title)+'" class="'+(kind==='view'?'wide':'')+'"><div class="heading">'+(back.length?btn('dismiss','back','Back'):'')+
  '<div><small>'+e(sub)+'</small><h2>'+e(title)+'</h2></div>'+btn('close','close','Close')+'</div>'+body+'</section>';
 el.querySelector('[autofocus]')?.focus({preventScroll:true})
}
function draft(kind,parent=null){
 const color=graph.find(parent)?.color||colorAt(all(kind).length);
 openSheet('edit','',{draft:{kind,parent,color,name:'',course:course.code}},!!panel)
}
function savePrefs(p){
 [cfg]=graph.apply([p],false);livePrefs=cfg.op;updatePrefs();render()
}
function saveEdit(form){
 const n=panel.id?graph.find(panel.id):panel.draft;
 if(!n||n.op!==panel.base)throw Error('This item was edited elsewhere. Reopen it before saving.');
 const a=[],tags=new Set(form.getAll('tags')),parent=form.get('parent')||null;
 if(parent&&!graph.find(parent))throw Error('Choose a current parent.');
 for(const raw of (form.get('newtags')||'').split(',')){
   const name=clean(raw.replace(/^\s*#/,''));
   if(!name)continue;
   let tag=[...all('tag'),...a].find(t=>t.name.toLowerCase()===name.toLowerCase());
   if(!tag){tag={name,id:uid(),kind:'tag',course:course.code,color:colorAt(all('tag').length+a.length)};a.push(tag)}
   tags.add(tag.id)
 }
 const v={...n,id:n.id||uid(),name:form.get('name'),icon:form.get('icon'),color:form.get('color'),memo:form.get('memo'),parent,tags:[...tags]};
 if(parent!==n.parent){v.x=v.y=null}
 a.push(v);graph.apply(a);panel=null;back=[];
 if(v.kind==='tag'){render();openSheet('tag',v.id);return}
 if(v.kind==='map'){goItem(v.id);return}
 let m=v;for(let i=0;i<5&&m&&m.kind!=='map';i++)m=graph.find(m.parent);
 if(m){mapID=m.id;cam.delete(mapID);folded.delete(parent)}
 render();
 if(v.kind==='attempt'||(n.id&&v.kind==='topic'))openSheet('detail',v.id)
}
root.addEventListener('submit',ev=>{
 ev.preventDefault();
 const form=new FormData(ev.target);
 try{
  if(ev.target.id==='edit')return saveEdit(form);
  if(ev.target.id==='appearance'){
   const obj={...cfg,...Object.fromEntries(form),motion:form.has('motion'),labels:form.has('labels')};
   panel=null;back=[];savePrefs(obj)
  }
 }catch(err){toast(err.message)}
});
root.addEventListener('input',ev=>{
 if(ev.target.id==='filter')$('#results').innerHTML=results(ev.target.value);
 if(ev.target.type==='color'&&ev.target.form?.id==='appearance')ev.target.form.elements.palette.value='custom';
});
root.addEventListener('change',async ev=>{
 if(ev.target.id!=='file')return;
 const file=ev.target.files[0],owner=panel,save=$('[data-action="save-preview"]');
 save.disabled=true;previewData=null;$('#sample').textContent='';
 if(!file)return;
 let img;
 try{
  if(file.size>15000000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error();
  img=await createImageBitmap(file);
  if(panel!==owner)return;
  const surface=document.createElement('canvas'),ctx=surface.getContext('2d');
  for(let w=1440;w>=180;w=Math.floor(w*.78)){
   const ratio=Math.min(1,w/Math.max(img.width,img.height));
   surface.width=Math.max(1,Math.round(img.width*ratio));surface.height=Math.max(1,Math.round(img.height*ratio));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,surface.width,surface.height);
   ctx.drawImage(img,0,0,surface.width,surface.height);
   const src=surface.toDataURL('image/jpeg',.8);
   if(src.length<47000){previewData=src;break}
  }
  if(!previewData)throw Error();
  $('#sample').innerHTML='<img alt="Preview" src="'+previewData+'">';save.disabled=false;
 }catch{toast('Choose a smaller JPG, PNG or WebP image.')}finally{img?.close()}
});
function pin(n,id){
 if(!n||!catalog.has(id))return;
 if(n.questions.length>=200)throw Error('Choose another topic. This one has 200 questions.');
 graph.apply([{...n,questions:[...n.questions,id]}]);attachID=null;goItem(n.id);toast('Question linked')
}
function dispatch(action){
 const [op,...args]=action.split(':'),id=args.join(':'),n=graph.find(id);
 switch(op){
  case 'back':case 'dismiss':return goBack();
  case 'close':panel=null;back=[];return sheet();
  case 'courses':case 'account':case 'appearance':case 'search':case 'import':case 'list':case 'tags':return openSheet(op,'',{},!!panel);
  case 'course':setCourse(courses[+id]);return render();
  case 'bank':return closeAtlas();
  case 'login':{
    const el=$bank('#sync-sign-in');
    if(!el?.onclick||el.disabled){toast('Google sign-in is unavailable. Reconnect and try again.');startProgressSync().then(()=>{if(progressSyncStarted)location.reload()});return}
    el.click();return
  }
  case 'logout':return $bank('#sync-sign-out').click();
  case 'guest':{
   const items=new Records(localStorage).all().filter(r=>r.kind!=='prefs'&&!graph.rows.has(r.id));
   if(graph.account&&items.length){graph.apply(items);render();toast('Copied local maps')}return
  }
  case 'go':return goItem(id);
  case 'q':return openQuestion(id);
  case 'seed':return openSheet('seed','',{index:+id},!!panel);
  case 'create':return createOutline(+id);
  case 'add-unit':return draft('unit',mapID);
  case 'add-map':return draft('map');
  case 'new-tag':return draft('tag');
  case 'topic':case 'attempt':return draft(op,id);
  case 'edit':case 'detail':case 'delete':case 'tag':case 'question':case 'upload':case 'view':return openSheet(op,id,{},!!panel);
  case 'confirm':{
    graph.apply(graph.descendants(id).map(key=>({...graph.find(key),dead:true})));
    if(!graph.find(mapID))mapID='';panel=null;back=[];return render()
  }
  case 'fold':folded.has(id)?folded.delete(id):folded.add(id);cam.delete(mapID);return render();
  case 'undo':case 'redo':graph.step(op==='undo');if(!graph.find(mapID))mapID='';return render();
  case 'fit':case 'plus':case 'minus':return $('.stage').zoom(op==='fit'?0:op==='plus'?1.24:1/1.24);
  case 'motion':return savePrefs({...cfg,motion:!cfg.motion});
  case 'pin':return pin(graph.find(panel.id),id);
  case 'target':return pin(n,attachID);
  case 'unpin':{
   const owner=graph.find(panel.id);graph.apply([{...owner,questions:owner.questions.filter(q=>q!==id)}]);return render()
  }
  case 'copy':navigator.clipboard.writeText(location.origin+location.pathname+'?atlas='+id).then(()=>toast('Link copied. Open it on your tablet.'),()=>toast('Allow clipboard access to copy.'));return;
  case 'save-preview':{
   const parent=panel.id,old=previewFor(parent);
   if(!previewData||!graph.find(parent))return;
   graph.apply([{id:old?.id||uid(),kind:'preview',parent,course:course.code,src:previewData}]);
   previewData=null;goItem(parent);toast('Preview saved');return
  }
  case 'remove-preview':graph.apply([{...previewFor(id),dead:true}]);return render();
 }
}
root.addEventListener('click',ev=>{
 const button=ev.target.closest('[data-action]');
 try{if(button)dispatch(button.dataset.action);else if(ev.target===$('#sheet'))goBack()}catch(err){toast(err.message)}
});
if(initial&&initial!=='bank')showCourse();
if(waiting&&graph.find(waiting)){goItem(waiting);waiting=null}
if(localStorage.getItem('practice-google-sync-v1')==='true'||progressSyncStarted)connectMaps();
})();

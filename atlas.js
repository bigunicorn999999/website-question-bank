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
const native=!!window.orbitNative,cameraSky={};
let enteredBank=false;
const defaultCourses=['MATH 308','MATH 304','PHYS 206','STAT 211','MATH 251','PHYS/ENGR 216','ENGR 102','CHEM 107','CHEM 117','POLS 207','Daily'];
const $bank=s=>document.querySelector(s);
const get=(key,fallback='')=>localStorage.getItem('study-ui-'+key)||fallback;
const embedded=!native&&/; wv\)/.test(navigator.userAgent);
let syncing=false;
window.addEventListener('online',()=>{
 if(!progressSyncStarted&&shell.open)startProgressSync().then(()=>{
  if(progressSyncStarted){syncing=false;connectMaps()}
 })
});
function connectMaps(){
 if(!syncing&&!embedded){syncing=true;orbitConnectAtlas(graph,refresh)}
}
const initialOptions=()=>{
 let custom={};try{custom=JSON.parse(get('orbit-custom','{}'))}catch{}
 return {id:prefsID,kind:'prefs',course:'*',layout:get('layout','orbit'),palette:get('orbit-palette','default'),
  sky:get('space-backdrop','nebula'),motion:get('pause')!=='true',finish:get('orbit-finish','instrument'),labels:true,
  star:custom?.star||'#98d4ff',accent:custom?.accent||'#99e2ff',planet:custom?.planet||'#c3a3ff',nebula:custom?.nebula||'#6558ce',glow:75,speed:28};
};
let cfg=graph.find(prefsID)||initialOptions(),applying=false;
let course=courses.find(c=>c.code===localStorage.getItem('orbit-active-course'))||courses.find(c=>c.code==='MATH 308')||courses[0];
let mapID='',panel=null,waiting=valid(initial)?initial:null,status='This device',folded=new Set(),back=[];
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
const shell=document.createElement('dialog');shell.id='orbit-atlas';shell.setAttribute('aria-label','Orbit course universe');
const host=document.createElement('div');shell.append(host);
const root=host.attachShadow({mode:'open'}),$=s=>root.querySelector(s);
root.innerHTML='<link rel="stylesheet" href="orbit.css?v=orbit-universe-U1"><link rel="stylesheet" href="atlas.css?v=U1"><div id="app"></div><div id="sheet"></div><output role="status"></output>';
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
function setCourse(c){cameraSky.focus=null;course=c;localStorage.setItem('orbit-active-course',c.code);mapID='';folded.clear();panel=null;back=[]}
function showCourse(pick){
 if(embedded){$bank('#header-google-btn')?.click();return}
 connectMaps();
 if(pick&&pick!==course)setCourse(pick);
 if(!shell.open){document.body.append(shell);shell.showModal();document.body.classList.add('atlas-cover')}
 render();
}
function closeAtlas(){
 if(native)document.title='Orbit Question Bank';
 waiting=null;
 if(!shell.open)return;
 window.orbitDeskImport=undefined;
 frame?.destroy();resize?.disconnect();clearTimeout(hoverTimer);panel=null;back=[];shell.close();shell.remove();
 document.body.classList.remove('atlas-cover');
}
function goBack(){
 if(panel){panel=back.pop()||null;return sheet()}
 if(mapID){mapID='';render();return}
 closeAtlas()
}
shell.addEventListener('cancel',ev=>{ev.preventDefault();goBack()});
launcher.onclick=event=>{event?.stopPropagation();enteredBank=true;const selected=document.body.classList.contains('home-view')?courses.find(c=>c.code===window.orbitAtlasCourse):courses.find(c=>c.ids.includes(review));showCourse(selected)};

function insertLinks(){
 const pilot=$bank('#mission .pilot');
 if(pilot&&!pilot.querySelector('[data-atlas]')){
  const b=launcher.cloneNode(true);b.removeAttribute('id');b.dataset.atlas='';b.onclick=launcher.onclick;pilot.append(b)
 }
}
const bankObserver=new MutationObserver(insertLinks);bankObserver.observe(document.body,{childList:true});insertLinks();

function bankPrefs(ev){
 if(applying||ev.detail?.preview)return;
 const fromBank=initialOptions();
 cfg={...cfg,...fromBank,glow:cfg.glow,speed:cfg.speed,labels:cfg.labels};
 try{const [saved]=graph.apply([cfg],false);livePrefs=saved.op;if(shell.open&&!panel)render()}catch{}
}
document.addEventListener('orbit-options',bankPrefs);
document.addEventListener('atlas-bank-layout',bankPrefs);
document.addEventListener('practice:progress-changed',()=>{
 if(localStorage.getItem('practice-google-sync-v1')==='true')connectMaps();
 if(shell.open&&panel?.kind==='account')sheet()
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
  panel=null;back=[];mapID='';cam.clear();folded.clear();previewData=null;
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
 if(!sessionChanged&&panel&&['edit','appearance','upload','tag','search'].includes(panel.kind))return;
 clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(shell.open&&(!panel||!['edit','appearance','upload','search'].includes(panel.kind)))render()},45);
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
     name:clean(set[0].title||set[0].section||'Topic')});
  }
 }
 graph.apply(items);goItem(id)
}

function ordered(){
 const stored=cfg.order||[];
 return [...courses].sort((a,b)=>{
   const place=c=>stored.includes(c.code)?stored.indexOf(c.code):100+defaultCourses.indexOf(c.code);
   return place(a)-place(b)
 })
}
function reorder(id){
 const [i,dir]=id.split(',').map(Number),all=ordered().map(c=>c.code),j=i+dir;
 if(j<0||j>=all.length)return;
 [all[i],all[j]]=[all[j],all[i]];cameraSky.focus=null;savePrefs({...cfg,order:all})
}
function stats(action,label,value){
 return '<button data-action="'+action+'"><small>'+e(label)+'</small><strong>'+e(value)+'</strong></button>'
}
function render(){
 window.orbitDeskImport=undefined;
 frame?.destroy();resize?.disconnect();clearTimeout(hoverTimer);
 const map=graph.find(mapID),app=$('#app');
 app.style.setProperty('--accent',cfg.palette==='custom'?cfg.accent:colorAt(0));
 app.dataset.finish=cfg.finish;app.dataset.motion=cfg.motion?'on':'off';
 const tools=orbitCameraTools();
 if(native)document.title='Orbit Maps';
 const settings=$bank('#settings-open')?.querySelector('svg')?.outerHTML||ico('settings');
 const current=map?units(mapID):maps();
 const suggestions=!map&&!current.length?outlines().slice(0,3):null;
 const total=map?current.reduce((s,v)=>s+topics(v.id).length,0):all('topic').length;
 app.innerHTML='<canvas class="sky" aria-hidden="true"></canvas><div class="stage"></div>'+
  '<div id="mission"><div class="sky-top">'+
  (map?btn('back','back','Back to universe'):btn('overview','fit','Show all courses'))+
  btn('courses','list',course.code,true)+btn('bank','bank','Question Bank',!map)+
  (map?btn('edit:'+mapID,'edit','Edit map')+btn('undo','undo','Undo')+btn('redo','redo','Redo'):'')+
  '</div><div class="sky-top accountbar">'+btn('search','search','Search topics')+btn('account','account',status,true,'sync').replace('<button','<button id="sync"')+
  '<button data-action="settings" aria-label="Settings" title="Settings">'+settings+'</button></div>'+
  '<div class="map-hud">'+tools+'<div class="telemetrics">'+
  stats(map?'list':'courses',map?course.code:'Course',map?map.name:course.label)+
  stats(map?'detail:'+map.id:suggestions?'import':'list',map?'Units':suggestions?'Starters':'Maps',suggestions?suggestions.length:current.length)+
  stats('search','Topics',total)+
  stats(map?'add-unit':'add-map','Create',map?'+ New unit':'+ New map')+'</div></div></div>';
 setStatus();
 const rail=$('.map-actions'),toggle=rail.querySelector('[data-act="pause"]');
 toggle.innerHTML=orbitIcon(cfg.motion?'pause':'play');toggle.setAttribute('aria-label',cfg.motion?'Pause animation':'Resume animation');
 const appearance=document.createElement('button');appearance.innerHTML=ico('settings');appearance.title='Map appearance';appearance.setAttribute('aria-label',appearance.title);appearance.dataset.action='appearance';
 rail.append(appearance);
 if(map)rail.querySelector('.map-pan').hidden=true;
 if(map&&native){
   const place=document.createElement('button');place.innerHTML=ico('image');place.title='Place map on course canvas';place.setAttribute('aria-label',place.title);place.dataset.action='way:import:'+map.id;rail.append(place)
 }
 rail.onclick=evt=>{
  const k=evt.target.closest('[data-act]')?.dataset.act;
  if(!k)return;
  if(k==='pause')dispatch('motion');
  if(k==='plus'||k==='minus'||k==='reset')$('.stage').zoom(k==='reset'?0:k==='plus'?1.23:.81);
  if(k==='pan-left'||k==='pan-right')frame.pan(k==='pan-left'?-1:1,0)
 };
 const slider=rail.querySelector('input');
 slider.title='Turn the view in 3D';slider.setAttribute('aria-label',slider.title);slider.value=Math.round((cameraSky.yaw||0)*100);
 slider.oninput=()=>frame.orient?.(+slider.value/100);
 const stage=$('.stage'),canvas=$('.sky');
 if(map){
  frame=OrbitSky(canvas,cfg,[],cameraSky,true);drawGraph(map)
 }else{
  stage.innerHTML='<div class="orbits"></div><div class="peek" hidden></div>';
  const worlds=ordered().map((c,i)=>{
   const active=c===course;
   const target=document.createElement('button');target.className='world';target.dataset.action='focus:'+courses.indexOf(c);
   target.setAttribute('aria-label',c.code+' · '+c.label);
   target.innerHTML='<span>'+e(c.code)+'<small>'+e(c.label)+'</small></span>';$('.orbits').append(target);
   const real=graph.all('map',c.code),templates=active&&suggestions?suggestions:[];
   const nodes=real.length?real:templates.map((g,index)=>({name:g.name,color:colorAt(index),example:index}));
   const satellites=nodes.map((v,j)=>{
    const el=document.createElement('button');el.className='sun';el.style.setProperty('--tint',v.color);
    el.setAttribute('aria-label',v.name);el.dataset.action=v.id?'go:'+v.id:'seed:'+v.example;
    el.innerHTML='<span>'+e([v.icon,v.name].filter(Boolean).join(' '))+'</span>';$('.orbits').append(el);
    const peek=()=>{
     const target=$('.peek');if(!target||!el.isConnected)return;
     clearTimeout(hoverTimer);frame?.hold(true);
     const rect=el.getBoundingClientRect(),branch=v.id?units(v.id):templates[j].units;
     target.innerHTML='<b>'+e(v.name)+'</b>'+branch.slice(0,4).map(n=>'<div>'+e(n.name||n.title)+(n.id?'<small>'+e(topics(n.id).slice(0,2).map(t=>t.name).join(' · '))+'</small>':'')+'</div>').join('')+'<small>'+(v.id?branch.length+' units':'Start with this outline')+'</small>';
     target.hidden=false;target.style.left=Math.max(8,Math.min(innerWidth-target.offsetWidth-10,rect.x+58))+'px';
     target.style.top=Math.max(65,Math.min(innerHeight-target.offsetHeight-98,rect.y-55))+'px'
    };
    el.onpointerenter=ev=>{if(ev.pointerType==='mouse'){frame?.hold(true);hoverTimer=setTimeout(peek,210)}};
    el.onfocus=()=>{if(el.matches(':focus-visible'))peek()};
    el.onblur=el.onpointerleave=()=>{clearTimeout(hoverTimer);if($('.peek'))$('.peek').hidden=true;frame?.hold(!!panel)};
    return {el,color:v.color}
   });
   return {code:c.code,el:target,satellites,active}
  });
  frame=OrbitSky(canvas,cfg,worlds,cameraSky,false);
  stage.zoom=frame.zoom
 }
 sheet()
}
function drawGraph(map){
 const stage=$('.stage'),points=new Map(),lines=[],camera=getCamera();
 stage.innerHTML='<div class="graph"><svg class="edges" aria-hidden="true"></svg></div>';
 const plane=$('.graph'),edges=$('.edges');if(native)window.orbitDeskImport=()=>exportMap(points);
 function put(record,x,y){
  const item={record,x:stage.clientWidth<660?x:record.x??x,y:stage.clientWidth<660?y:record.y??y};
  points.set(record.id,item);if(record.parent)lines.push(item);
  const wrap=document.createElement('div');item.el=wrap;
  wrap.className='node '+record.kind;wrap.style.setProperty('--tint',record.color);
  const chips=record.tags.map(id=>graph.find(id)).filter(Boolean).slice(0,6).map(t=>'<i style="background:'+t.color+'" title="'+e(t.name)+'"></i>').join('');
  const tags=chips?'<span class="tags">'+chips+'</span>':'';
  const right=record.kind==='unit'?btn('fold:'+record.id,folded.has(record.id)?'right':'down','Toggle topics')+btn('topic:'+record.id,'plus','Add topic'):'';
  const hasPreview=previewFor(record.id);
  wrap.innerHTML='<button class="face" data-action="detail:'+record.id+'" title="'+e(record.name)+'">'+
   (record.icon?'<span>'+e(record.icon)+'</span>':ico(record.kind==='map'?'star':record.kind==='unit'?'map':'note'))+
   '<span><b>'+e(record.name)+'</b>'+tags+(hasPreview?'<small>Preview</small>':'')+'</span></button>'+right;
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
  camera.z=clamp(Math.min(1.18,(stage.clientWidth-(stage.clientWidth>630?136:30))/(right-left),(stage.clientHeight-(stage.clientWidth<=920?244:197))/(bottom-top)));
  camera.x=-(left+right)*camera.z/2-(stage.clientWidth>630?36:0);camera.y=-(top+bottom)*camera.z/2-(stage.clientWidth<=920?27:0);camera.fitted=true;transform();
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
const kindLabel={map:'map',unit:'unit',topic:'topic',tag:'tag'};
const row=(action,title,sub='',icon='right',color='')=>'<button type="button" class="entry" data-action="'+e(action)+'">'+(color?'<i style="background:'+color+'"></i>':'')+'<span>'+e(title)+(sub?'<small>'+e(sub)+'</small>':'')+'</span>'+ico(icon)+'</button>';
function trail(n){
 let parts=[],p=graph.find(n.parent);while(p&&parts.length<4){parts.unshift(p.name);p=graph.find(p.parent)}
 return parts.join(' / ')
}
function results(filter=''){
 const {id,kind}=panel,s=filter.trim().toLowerCase();
 const found=(...parts)=>parts.join(' ').toLowerCase().includes(s);
 return graph.all(null,course.code).filter(n=>['unit','topic','map'].includes(n.kind)&&found(n.name,n.memo,...n.tags.map(t=>graph.find(t)?.name)))
  .map(n=>row('go:'+n.id,n.name,trail(n)||'Map','right',n.color)).join('')||'<p>No matching branches.</p>';
}
function previewFor(id){return children(id,'preview')[0]}

function detail(n){
 const map=n.kind==='map',unit=n.kind==='unit',preview=previewFor(n.id),linked=graph.related(n);
 const kids=children(n.id).filter(v=>['unit','topic'].includes(v.kind));
 const tablet=native?btn('way:open:'+n.id,'note','Go to notes',true,'primary'):
  (/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android'?
   '<a class="primary" href="intent://canvas/'+n.id+'#Intent;scheme=orbit-study;package=com.xnotes.orbit.debug;end">'+ico('note')+'Open in Orbit</a>':btn('copy:'+n.id,'note','Copy tablet link',true));
 const branch=k=>row('detail:'+k.id,[k.icon,k.name].filter(Boolean).join(' '),k.memo?.slice(0,72),previewFor(k.id)?'image':'right',k.color);
 return '<div class="row actions">'+(!map?tablet:'')+btn('edit:'+n.id,'edit','Edit',true)+
   (map?btn('add-unit','plus','Unit',true):unit?btn('topic:'+n.id,'plus','Topic',true):'')+
   (native&&map?btn('way:import:'+n.id,'image','Place on canvas',true):'')+'</div>'+
   (n.memo?'<p class="memo">'+e(n.memo)+'</p>':'')+
   '<div class="chips">'+n.tags.map(id=>graph.find(id)).filter(Boolean).map(t=>'<button style="--tag:'+t.color+'" data-action="tag:'+t.id+'"># '+e(t.name)+'</button>').join('')+'</div>'+
   (!map?'<div class="canvasbox">'+(preview?'<button class="thumb" data-action="view:'+n.id+'"><img alt="Selected handwriting preview" src="'+preview.src+'"></button>':'')+
    '<div class="row actions">'+(native?btn('way:set:'+n.id,'fit','Set waypoint',true):'')+btn('upload:'+n.id,'image',preview?'Replace preview':'Add preview',true)+
    (preview?btn('remove-preview:'+n.id,'minus','Remove preview'):'')+(native?btn('way:choose:'+n.id,'settings','Change canvas',true):'')+'</div></div>':'')+
   (kids.length?'<h4>'+(map?'Units':'Topics')+'</h4>'+kids.map(branch).join(''):'')+
   (linked.length?'<h4>Related by tag</h4>'+linked.map(r=>row('go:'+r.id,r.name,trail(r),'tag',r.color)).join(''):'')
}
function sendWaypoint(action,id){
 const node=graph.find(id);
 if(!native||!node)return;
 const label=[node.icon,node.name].filter(Boolean).join(' ');
 location.href='orbit-study://waypoint/'+action+'/'+id+'/'+encodeURIComponent(node.course)+'/'+encodeURIComponent(label);
}
function exportMap(points){
 if(!native||!points?.size)return '';
 const nodes=[...points.values()];
 const left=Math.min(...nodes.map(n=>n.x))-147,top=Math.min(...nodes.map(n=>n.y))-73;
 const w=Math.max(...nodes.map(n=>n.x))+147-left,h=Math.max(...nodes.map(n=>n.y))+73-top;
 const z=Math.min(2.3,2240/Math.max(w,h));
 const img=document.createElement('canvas');img.width=Math.ceil(w*z);img.height=Math.ceil(h*z);
 const g=img.getContext('2d');g.scale(z,z);g.translate(-left,-top);g.lineWidth=2.4;
 for(const {record,x,y} of nodes){
   const p=points.get(record.parent);if(!p)continue;
   g.beginPath();g.moveTo(p.x,p.y);g.bezierCurveTo((x+p.x)/2,p.y,(x+p.x)/2,y,x,y);g.strokeStyle=record.color;g.stroke()
 }
 for(const {x,y,record} of nodes){
   g.fillStyle='#101622';g.strokeStyle=record.color;g.beginPath();g.roundRect(x-119,y-33,238,66,11);g.fill();g.stroke();
   g.font='500 16px sans-serif';g.fillStyle='#f3f6fd';g.textAlign='center';
   const text=[record.icon,record.name].filter(Boolean).join(' ');
   if(g.measureText(text).width<=208)g.fillText(text,x,y+5);
   else{
    let cut=text.lastIndexOf(' ',26);if(cut<4)cut=22;
    g.fillText(text.slice(0,cut),x,y-4,214);g.fillText(text.slice(cut).trim(),x,y+17,214)
   }
 }
 return img.toDataURL('image/png').split(',')[1]
}
function editForm(n){
 const k=n.kind,parents=({topic:all('unit'),unit:maps()})[k];
 const symbols=[['★','Key idea'],['◇','Concept'],['Σ','Formula'],['⚑','Review'],['✎','Notes'],['↗','Connection'],['◎','Focus'],['','Clear symbol']];
 const field=(label,name,value,max)=>'<label>'+label+'<input name="'+name+'" maxlength="'+max+'" value="'+e(value)+'" '+(name==='name'?'required autofocus':'')+'></label>';
 return '<form id="edit">'+field('Name','name',n.name,90)+
  '<div class="row">'+field('Symbol','icon',n.icon,8)+'<label>Color<input type="color" name="color" value="'+n.color+'"></label></div>'+
  '<div class="symbols" role="group" aria-label="Choose a symbol">'+symbols.map(([icon,label])=>'<button type="button" data-symbol="'+icon+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(icon===(n.icon||''))+'">'+(icon||'×')+'</button>').join('')+'</div>'+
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
 const el=$('#sheet');el.hidden=!panel;$('#app').inert=!!panel;frame?.hold(!!panel||!!$bank('#settings-dialog')?.open);
 if(!panel){el.replaceChildren();return}
 const {kind,id}=panel,n=graph.find(id);
 let body='',title='',sub='';
 if(id&&!n){panel=null;back=[];return sheet()}
 switch(kind){
 case 'courses':
  title='Courses';body=ordered().map((c,i)=>'<div class="row">'+row('course:'+courses.indexOf(c),c.code,c.label,c===course?'star':'right')+(i?btn('move:'+i+',-1','back','Move '+c.code+' earlier'):'')+(i+1<courses.length?btn('move:'+i+',1','right','Move '+c.code+' later'):'')+'</div>').join('');break;
 case 'list':
  title='Maps';sub=course.code;body=maps().map(m=>row('go:'+m.id,m.name,units(m.id).length+' units','star',m.color)).join('')+
   '<footer>'+btn('tags','tag','Tags',true)+btn('import','add','Course outline',true)+btn('add-map','plus','New map',true,'primary')+'</footer>';break;
 case 'tags':
  title='Course tags';body=all('tag').map(t=>row('tag:'+t.id,t.name,'','right',t.color)).join('')+btn('new-tag','plus','Create tag',true);break;
 case 'tag':
  title='# '+n.name;body=btn('edit:'+id,'edit','Edit tag',true)+graph.all(null,course.code).filter(o=>o.tags?.includes(id)).map(o=>row('go:'+o.id,o.name,trail(o),'right',o.color)).join('');break;
 case 'import':
  title='Course outlines';sub=course.code;
  body=outlines().map((g,i)=>row('seed:'+i,g.name,g.units.length+' units','plus',colorAt(i))).join('');break;
 case 'seed':{
  const g=outlines()[panel.index];title=g.name;sub=course.code;
  body=g.units.map(u=>'<p>'+e(u.title)+'</p>').join('')+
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
 case 'search':
  title='Find in '+course.code;
  body='<input type="search" id="filter" autofocus placeholder="Name or tag"><div id="results">'+results()+'</div>';break;
 case 'view':title=n.name;body='<img class="large" alt="Handwriting preview" src="'+(previewFor(id)?.src||'')+'">';break;
 case 'upload':
  title='Handwriting preview';sub=n.name;previewData=null;
  body=(native?btn('capture','note','Use current page',true):'')+'<p>Choose an image to sync as the topic preview.</p>'+
   '<input id="file" type="file" accept="image/jpeg,image/png,image/webp"><div id="sample"></div><footer><button disabled class="primary" data-action="save-preview">Save preview</button></footer>';break;
 }
 el.innerHTML='<section role="dialog" aria-modal="true" aria-label="'+e(title)+'" class="'+(kind==='view'?'wide':'')+'"><div class="heading">'+(back.length?btn('dismiss','back','Back'):'')+
  '<div><small>'+e(sub)+'</small><h2>'+e(title)+'</h2></div>'+btn('close','close','Close')+'</div>'+body+'</section>';
 (el.querySelector('[autofocus]')||el.querySelector('button'))?.focus({preventScroll:true})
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
 if((n.id&&v.kind==='topic'))openSheet('detail',v.id)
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
 if(ev.target.name==='icon')for(const pick of root.querySelectorAll('[data-symbol]'))pick.setAttribute('aria-pressed',pick.dataset.symbol===ev.target.value);
 if(ev.target.id==='filter')$('#results').innerHTML=results(ev.target.value);
 if(ev.target.type==='color'&&ev.target.form?.id==='appearance')ev.target.form.elements.palette.value='custom';
});
root.addEventListener('change',async ev=>{
 if(ev.target.id!=='file')return;
 prepareImage(ev.target.files[0]);
});
async function prepareImage(file){
 const owner=panel,save=$('[data-action="save-preview"]');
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
}
function dispatch(action){
 const [op,...args]=action.split(':'),id=args.join(':'),n=graph.find(id);
 switch(op){
  case 'back':case 'dismiss':return goBack();
  case 'close':panel=null;back=[];return sheet();
  case 'courses':case 'account':case 'appearance':case 'search':case 'import':case 'list':case 'tags':return openSheet(op,'',{},!!panel);
  case 'course':setCourse(courses[+id]);return render();
  case 'bank':return closeAtlas();
  case 'overview':return frame.overview();
  case 'login':{
    const el=$bank('#sync-sign-in');
    if(native&&el?.onclick&&el.disabled){
      window.dispatchEvent(new Event('orbit-login-cancel'));
      setTimeout(()=>{if(!el.disabled)el.click()},20);return
    }
    if(!el?.onclick||el.disabled){toast('Google sign-in is unavailable. Reconnect and try again.');startProgressSync().then(()=>{if(progressSyncStarted)location.reload()});return}
    el.click();return
  }
  case 'logout':return $bank('#sync-sign-out').click();
  case 'guest':{
   const items=new Records(localStorage).all().filter(r=>r.kind!=='prefs'&&!graph.rows.has(r.id));
   if(graph.account&&items.length){graph.apply(items);render();toast('Copied local maps')}return
  }
  case 'go':return goItem(id);
  case 'settings':{
    const s=$bank('#settings-dialog');frame?.hold(true);
    s.addEventListener('close',()=>{if(shell.open)frame?.hold(!!panel)},{once:true});
    return $bank('#settings-open').click()
  }
  case 'capture':if(native)location.href='orbit-study://preview/current';return;
  case 'way':return sendWaypoint(args[0],args[1]);
  case 'move':return reorder(id);
  case 'focus':if(courses[+id]===course){if(maps().length)openSheet('list');else openSheet('import');return}
    setCourse(courses[+id]);return render();
  case 'seed':return openSheet('seed','',{index:+id},!!panel);
  case 'create':return createOutline(+id);
  case 'add-unit':return draft('unit',mapID);
  case 'add-map':return draft('map');
  case 'new-tag':return draft('tag');
  case 'topic':return draft(op,id);
  case 'edit':case 'detail':case 'delete':case 'tag':case 'upload':case 'view':return openSheet(op,id,{},!!panel);
  case 'confirm':{
    graph.apply(graph.descendants(id).map(key=>({...graph.find(key),dead:true})));
    if(!graph.find(mapID))mapID='';panel=null;back=[];return render()
  }
  case 'fold':folded.has(id)?folded.delete(id):folded.add(id);cam.delete(mapID);return render();
  case 'undo':case 'redo':graph.step(op==='undo');if(!graph.find(mapID))mapID='';return render();
  case 'fit':case 'plus':case 'minus':return $('.stage').zoom(op==='fit'?0:op==='plus'?1.24:1/1.24);
  case 'motion':return savePrefs({...cfg,motion:!cfg.motion});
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
 const symbol=ev.target.closest('[data-symbol]');
 if(symbol){
   const f=$('input[name="icon"]');f.value=symbol.dataset.symbol;
   for(const pick of root.querySelectorAll('[data-symbol]'))pick.setAttribute('aria-pressed',pick===symbol);
   return
 }
 const button=ev.target.closest('[data-action]');
 try{if(button)dispatch(button.dataset.action);else if(ev.target===$('#sheet'))goBack()}catch(err){toast(err.message)}
});

function nativeCommand(cmd) {
 if(cmd==='back'){
  const settings=$bank('#settings-dialog');if(settings?.open){settings.close();return true}
  if(shell.open){
   if(panel||mapID){goBack();return true}
   if(enteredBank){enteredBank=false;closeAtlas();return true}
   return false
  }
  const modal=$bank('dialog[open]:not(#orbit-atlas)');
  if(modal){modal.close();return true}
  if(!document.body.classList.contains('home-view')&&!isBlindTest()){showHome();return true}
  return false
 }
 if(cmd==='bank'){enteredBank=false;closeAtlas();return true}
 if(cmd==='1'){
  if(!shell.open){mapID='';panel=null;back=[];enteredBank=false;showCourse()}
  else if(mapID||panel){mapID='';panel=null;back=[];render()}
  return true
 }
 if(valid(cmd)){
   if(!shell.open)showCourse();
   if(graph.find(cmd)){waiting=null;goItem(cmd)}
   else waiting=cmd;
   return true
 }
 return false
}
if(native){
 window.orbitDeskCommand=nativeCommand;
 addEventListener('message',ev=>{
  if(ev.source||typeof ev.data!=='string'||!ev.data.startsWith('orbit:preview:')||panel?.kind!=='upload')return;
  const bytes=Uint8Array.from(atob(ev.data.slice(14)),c=>c.charCodeAt(0));
  prepareImage(new Blob([bytes],{type:'image/jpeg'}))
 });
}
if(initial&&initial!=='bank')showCourse();
else if(native)document.title='Orbit Question Bank';
if(waiting&&graph.find(waiting)){goItem(waiting);waiting=null}
if(native&&window.orbitDeskNext&&window.orbitDeskNext!==initial)nativeCommand(window.orbitDeskNext);
if(localStorage.getItem('practice-google-sync-v1')==='true'||progressSyncStarted)connectMaps();
document.documentElement.classList.remove('orbit-opening');
})();

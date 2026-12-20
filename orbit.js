const orbitPalettes={
 default:{name:'Default',stars:['#79baff','#e4a0ff','#ffc880'],planets:['#69dcff','#ff996c','#6ceac9','#b8a2ff','#ff8ac7']},
 mono:{name:'Black & white',stars:['#ffffff','#dddddd','#adadad'],planets:['#e6e6e6','#a6a6a6','#ffffff','#c2c2c2','#989898']},
 aurora:{name:'Aurora',stars:['#54ffc4','#73d4ff','#c2ff7d'],planets:['#73fada','#7ac3ff','#c1ff98','#46f3fd','#93ffa5']},
 solar:{name:'Solar flare',stars:['#ff9d52','#ff6153','#ffe284'],planets:['#ffe198','#ff725b','#ffb567','#ff927d','#ffcc48']},
 violet:{name:'Ultraviolet',stars:['#c29aff','#ff88de','#9586ff'],planets:['#b294ff','#ff8dc3','#e2acff','#918bff','#ff9bff']},
 crimson:{name:'Red giant',stars:['#ff7b89','#ffb07a','#ff64aa'],planets:['#ff8a95','#ffbe7d','#ff70c8','#ffc4a0','#ff6b6b']},
 oceanic:{name:'Abyssal',stars:['#66d8ff','#5c9cff','#85fff5'],planets:['#7ae4ff','#6aaeff','#8cfbe8','#9eb8ff','#58c9ff']},
 emerald:{name:'Deep forest',stars:['#6bffb3','#b8ff72','#4ee8cf'],planets:['#7cffbe','#c7ff8c','#5ff2d6','#9bff8a','#64e5ff']},
 dusk:{name:'Supernova',stars:['#ffd56b','#ff94b8','#ffad66'],planets:['#ffe084','#ffa4c2','#ffb97c','#ffd1a3','#d9a4ff']}
};
 function mountOrbit(options){
 const rf=document.querySelector?.('#orbit-reading-fieldset');if(rf)rf.hidden=false;
 const controller=new AbortController(),{signal}=controller;
 const listen=(el,event,fn)=>el?.addEventListener?.(event,fn,{signal});
 const get=s=>document.querySelector(s);
 const body=document.body,home=get('#home-page');
 const layer=document.createElement('div');
 layer.id='cosmos';
 layer.innerHTML='<div id="map-bounds" aria-hidden="true"></div><canvas id="star-field" aria-label="Interactive universe. Choose a semester, course or review using the navigator."></canvas>';
 body.prepend(layer);
 const panel=document.createElement('div');panel.id='mission';
 const svg=orbitIcon;
 panel.innerHTML=`<div class="flight-nav" id="orbit-navigation" role="navigation" aria-label="Orbit">
   <div class="flight-head">
   <button class="orbit-brand" data-act="overview"><svg class="bh-logo" viewBox="0 0 40 40" width="36" height="36" fill="none" aria-hidden="true"><defs><radialGradient id="bh-halo" cx="50%" cy="50%" r="50%"><stop offset="35%" stop-color="currentColor" stop-opacity=".42"/><stop offset="100%" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs><circle cx="20" cy="20" r="16" fill="url(#bh-halo)"/><ellipse class="bh-disk bh-disk-outer" cx="20" cy="20" rx="18" ry="5.5" transform="rotate(-24 20 20)" stroke="currentColor" stroke-width="1.35" stroke-dasharray="16 6 24 6"/><circle cx="20" cy="20" r="7.5" fill="#03060f" stroke="#eef6ff" stroke-width="1.4"/><ellipse class="bh-disk bh-disk-inner" cx="20" cy="20" rx="13.5" ry="4" transform="rotate(-24 20 20)" stroke="#fff" stroke-width="1.15" stroke-dasharray="12 10 14 10" opacity=".88"/></svg>ORBIT</button>
   <div class="pilot"><button data-act="overview">${svg('globe')} Universe</button><button data-act="planner">${svg('date')} Planner</button></div>
   </div>
   <div class="flight-track">
    <svg class="crescent-rim" viewBox="0 0 100 1000" preserveAspectRatio="none" fill="none" aria-hidden="true">
     <defs><radialGradient id="lunar-stone" cx="32%" cy="24%" r="82%">
       <stop stop-color="#fffdf5"/><stop offset=".52" stop-color="#d2cec5"/><stop offset="1" stop-color="#888681"/>
      </radialGradient><linearGradient id="crescent-light" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="currentColor" stop-opacity="0"/><stop offset=".2" stop-color="currentColor" stop-opacity=".65"/>
      <stop offset=".5" stop-color="currentColor"/><stop offset=".8" stop-color="currentColor" stop-opacity=".65"/>
      <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
     </linearGradient></defs>
     <g stroke="url(#crescent-light)">
      <path d="M74 0 Q-30 500 74 1000" vector-effect="non-scaling-stroke"/>
      <path d="M63 0 Q-41 500 63 1000" opacity=".46" vector-effect="non-scaling-stroke"/>
      <path d="M59 0 Q-45 500 59 1000" opacity=".2" vector-effect="non-scaling-stroke"/>
      <path d="${Array.from({length:81},(_,i)=>{
       const t=i/40-1,x=22+52*t*t;
       return 'M'+(x-10)+' '+(i*12.5)+'h'+(i%5?3:8);
      }).join(' ')}" vector-effect="non-scaling-stroke" stroke-width=".85"/>
     </g>
    </svg>
    <svg class="arc-links" width="100%" height="100%" aria-hidden="true" fill="none"><path/></svg>
    <i class="arc-marker" hidden aria-hidden="true"></i>
    <div class="scroll-map" aria-label="Solar systems"></div>
   </div>
   <button class="jump-resume" data-act="resume"></button>
  </div>
  <button class="nav-control" data-act="nav" aria-label="Toggle navigation" aria-controls="orbit-navigation">${svg('list')}</button>
  <button class="nav-control universal-back" data-act="back" aria-label="Back" disabled>${svg("back")}</button>
  <div class="route-path" hidden></div>
  <div class="sky-tools">
   <button data-act="lens" title="Time Lens — replay study history" aria-label="Time Lens" aria-controls="time-lens" aria-expanded="false">${svg('lens')}</button>
   <button data-act="hud" aria-label="Hide map controls" aria-controls="map-hud" aria-expanded="true">${svg('hud')}</button>
  </div>
  <div class="map-hud" id="map-hud">
   ${orbitCameraTools()}
   <div class="telemetrics"></div>
   <div class="time-lens" id="time-lens" hidden inert role="region" aria-label="Time Lens history playback">
    <div class="lens-head">
     <div class="lens-meta">
      <strong class="lens-date">Live</strong>
      <span class="lens-sub">All time · 0 · Week · 0</span>
     </div>
     <div class="lens-actions">
      <button type="button" data-act="lens-prev-week" title="Previous week" aria-label="Previous week">‹ Week</button>
      <button type="button" data-act="lens-next-week" title="Next week" aria-label="Next week">Week ›</button>
      <button type="button" data-act="lens-play" title="Replay growth from first question" aria-label="Replay growth">${svg('play')}</button>
      <button type="button" data-act="lens-live" title="Return to live progress">Live</button>
     </div>
    </div>
    <label class="lens-track">
     <span class="lens-edge" aria-hidden="true">Start</span>
     <input type="range" class="lens-scrubber" min="0" max="0" value="0" step="1" aria-label="Replay study history from first question to today">
     <span class="lens-edge" aria-hidden="true">Today</span>
    </label>
   </div>
  </div>`;
 body.append(panel);
 const ui=s=>panel.querySelector(s);
 installGlassLenses(panel,signal);
 const canvas=get('#star-field');
 const flat=[];
 const systems=[firstSemesterSubjects,secondSemesterSubjects,[['Daily Integrals · Daily',['easy','medium']]]].map((subjects,i)=>{
  const system={figure:['first','second','daily'][i],name:['Semester I','Semester II','Daily Integrals'][i],children:[],key:flat.length};
  flat.push(system);
  for(const [j,[label,ids]] of subjects.entries()){
   const [title,code]=label.split(' · ');
   const planet={name:i===2?'Integrals':title,code,children:[],key:flat.length,empty:!ids.length};
   // Easy and Medium are separate planets in the daily system.
   if(i===2){
    ids.forEach((id,k)=>{
     const p={name:k?'Medium':'Easy',code:k?'Medium':'Easy',children:[],key:flat.length};
     system.children.push(p);flat.push(p);
     const moon={id,name:p.name+' integrals',key:flat.length};p.children.push(moon);flat.push(moon);
    });
    continue;
   }
   system.children.push(planet);flat.push(planet);
   ids.forEach(id=>{
    const moon={id,key:flat.length};
    planet.children.push(moon);flat.push(moon);
   });
  }
  return system;
 });
 const baseFlatLen=flat.length;
 const navFlat=[...flat];
 const weeklySystem={key:baseFlatLen,level:0,figure:'week',name:'Weekly History',color:'#ffd480',weekly:true,hidden:false,children:[]};
 navFlat[baseFlatLen]=weeklySystem;
 const navSystems=[...systems,weeklySystem];
 let weeklySig='',weeklyFolderOpen=true,expandedWeeklyCourse='';
 function planetForCourse(fullName,reviewId){
  for(const s of systems){
   for(const p of s.children){
    if(p.name+' · '+p.code===fullName||(fullName==='Daily Integrals'&&s.figure==='daily'))return p;
    if(reviewId&&p.children.some(m=>m.id===reviewId))return p;
   }
  }
  return null;
 }
 function rebuildWeeklyNav(){
  if(!data?.questions)return false;
  const worked=typeof getWeeklyWorkedSubjects==='function'?getWeeklyWorkedSubjects():[];
  const dayKey=typeof localDateKey==='function'?localDateKey():'';
  const nextSig=dayKey+'|'+(worked.length
   ?worked.map(w=>w.fullName+':'+w.totalWeekly+':'+w.reviews.map(r=>r.id+'='+r.count).join(',')).join('|')
   :'EMPTY');
  const paletteInk=systems[2]?.color||systems[0]?.color||'#ffd480';
  weeklySystem.color=paletteInk;
  if(nextSig===weeklySig)return false;
  weeklySig=nextSig;
  const wasCourseOpen=new Map();
  for(const oldC of weeklySystem.children){
   if(oldC.weeklyCourse)wasCourseOpen.set(oldC.weeklyCourse,crescent.hasExpanded?.(oldC.key));
  }
  crescent.clearAfter?.(baseFlatLen);
  navFlat.length=baseFlatLen+1;
  navFlat[baseFlatLen]=weeklySystem;
  if(!worked.length){
   const emptyNode={
    key:navFlat.length,level:1,empty:true,emptyName:'No courses yet',
    code:'Review a question this week',detail:'Review a question this week',
    color:'#8ea8cf',parent:weeklySystem,children:[]
   };
   navFlat.push(emptyNode);
   weeklySystem.children=[emptyNode];
  }else{
   weeklySystem.children=worked.map(sub=>{
    const planet=planetForCourse(sub.fullName,sub.id);
    const color=planet?.color||weeklySystem.color;
    const cKey=navFlat.length;
    const courseNode={
     key:cKey,level:1,name:sub.name,code:sub.code,
     detail:`${sub.code===sub.name?'Daily Integrals':sub.code} · ${sub.totalWeekly} this week`,
     weekly:true,weeklyCourse:sub.fullName,totalWeekly:sub.totalWeekly,
     color,parent:weeklySystem,children:[]
    };
    navFlat.push(courseNode);
    courseNode.children=sub.reviews.map(r=>{
     const rKey=navFlat.length;
     const rNode={
      key:rKey,level:2,name:`${r.label} · ${r.count}`,
      reviewId:r.id,color,weekly:true,weeklyReview:r.id,
      parent:courseNode,children:[]
     };
     navFlat.push(rNode);
     return rNode;
    });
    if(wasCourseOpen.get(sub.fullName))crescent.setExpanded?.(cKey,true);
    return courseNode;
   });
  }
  crescent.invalidate?.();
  return true;
 }
 const narrow=matchMedia('(max-width: 820px), (max-aspect-ratio: 3/5)');
 let plan=options.inPlanner,reading=!body.classList.contains('home-view');
 const originalSidebar=body.classList.contains('sidebar-collapsed');
 const esc=escapeHtml;
 const scroll=ui('.scroll-map');
 const crescent=createCrescentNav(scroll,navSystems,navFlat,signal,(node,allClosed)=>{
  if(reading||plan)return;
  if(allClosed)universe.fly(null);
  else if(node?.weekly&&node===weeklySystem&&universe.historyTarget==='week')universe.fly(null);
  else if(node===universe.current||node===universe.current?.parent)universe.fly(node.parent||null);
 });
 const curved=()=>body.classList.contains('home-view')&&options.sidebar==='crescent';
 const closedSystems=new Set();
 const bankBack=document.createElement('button');
 bankBack.className='bank-back';
 bankBack.type='button';
 bankBack.innerHTML=svg('back');
 bankBack.setAttribute('aria-label','Back');
 get('#sidebar-toggle')?.after?.(bankBack);
 listen(bankBack,'click',goBack);
 const visits=reading?[]:[{kind:plan?'planner':'map'}];
 let restoring=false;
 function recordPage(){
  if(restoring||(!data&&!body.classList.contains('home-view')))return;
  const page=body.classList.contains('home-view')?{kind:plan?'planner':'map'}:
   {kind:'bank',review,tab,unit:get('#topic')?.value||'',set:finalQuestionSet};
  if(JSON.stringify(visits.at(-1))!==JSON.stringify(page)){
   visits.push(page);
   if(visits.length>100)visits.shift();
  }
  updateBack();
 }
 function updateBack(){
  const disabled=visits.length<2&&(reading||plan||!universe.canBack);
  bankBack.disabled=disabled;
  const back=ui('[data-act=back]');
  if(back)back.disabled=disabled;
 }
 function goBack(){
  if(!reading&&!plan&&universe.canBack){universe.back();return}
  if(visits.length<2)return;
  visits.pop();
  const page=visits.at(-1);
  restoring=true;
  try{
   if(page.kind==='bank'){
    if(!reading||review!==page.review)setReview(page.review);
    tab=page.tab;finalQuestionSet=page.set;
    get('#topic').value=page.unit;
    document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab));
    updateUnitUrl();render();sync();
   }else{
    if(reading)showHome();
    plan=page.kind==='planner';sync();
   }
   window.scrollTo(0,0);
  }finally{restoring=false;updateBack()}
 }
 function setNav(open){
  body.classList.toggle('orbit-nav',open);
  ui('.nav-control').setAttribute('aria-expanded',String(open));
  ui('.flight-nav').inert=!open;
  if(curved()&&open){crescent.layout();requestAnimationFrame(()=>crescent.layout())}
 }
 function hud(){
  if(!data)return;
  const res=plannerState.resume;
  const next=getNextExam(localDateKey());
  const streak=computeStreakStats(localDateKey()).streak;
  const source=universe.current;
  const list=source?(source.level===1?source.children:source.children.flatMap(p=>p.children)):flat.filter(n=>n.id);
  const questions=data.questions.filter(q=>list.some(n=>inReview(q,n.id)));
  const count=questions.filter(q=>state[q.id]?.done).length;
  const saved=questions.filter(q=>state[q.id]?.saved).length;
  const ratio=questions.length?Math.round(100*count/questions.length):0;
  const sunHtml=typeof streakSunSvg==='function'?streakSunSvg(streak,'hud'):'';
  ui('.telemetrics').innerHTML=`<div><small>Reviewed</small><strong>${count} <em>/ ${questions.length}</em></strong><i><b style="width:${ratio}%"></b></i></div>
   <div><small>Saved</small><strong>${saved}</strong></div>
   <div><small>Daily streak</small><div class="streak-hud-row"><strong>${streak} <em>day${streak===1?'':'s'}</em></strong>${sunHtml}</div></div>
   <button data-act="planner"><small>Next exam</small><strong>${next?esc(next.exam.title):'Add an exam'} ${svg('arrow')}</strong>${next?'<em>'+esc(daysBadgeText(next.daysLeft))+'</em>':''}</button>`;
  ui('.jump-resume').innerHTML=`<small>${res?.review?'Continue studying':'Start practice'} ${svg('arrow')}</small><span>${esc(reviewDisplayTitle(res?.review||'easy'))}</span>`;
 }
 function directory(focus){
  if(window.orbitAtlasBoot)window.orbitAtlasCourse=focus?.code||focus?.parent?.code||'';
  if(!data)return;
  updateBack();
  for(const n of flat)if(n.id)n.name=data.reviews.find(r=>r.id===n.id)?.title||n.id;
  rebuildWeeklyNav();
  const trail=focus?.parent?[focus.parent,focus]:focus?[focus]:[];
  const crumb=(n)=>`<button data-node="${n.key}">${esc(n.name)}</button>`;
  const routeEl=ui('.route-path');
  if(plan){
   routeEl.hidden=false;
   routeEl.innerHTML=`<button data-act="overview">${svg('back')} Universe</button> / Planner`;
  }else if(trail.length){
   routeEl.hidden=false;
   routeEl.innerHTML=`<button data-act="overview">Universe</button>${trail.map(n=>' / '+crumb(n)).join('')}`;
  }else{
   routeEl.hidden=true;
   routeEl.innerHTML='';
  }
  if(curved()){
   crescent.render(focus,reading);
   hud();
   return;
  }
  if(focus)closedSystems.delete((focus.parent||focus).key);
  const oldScroll=scroll.scrollTop;
  scroll.innerHTML=navSystems.filter(s=>!s.hidden).map(s=>{
   const isWeekly=!!s.weekly;
   const expanded=isWeekly?weeklyFolderOpen:!closedSystems.has(s.key);
   const body=expanded?s.children.map(p=>{
    const activeRow=isWeekly?expandedWeeklyCourse===p.weeklyCourse:focus===p;
    const sub=p.empty?(p.detail||'Coming soon'):(p.detail||(p.code===p.name?'Daily Integrals':p.code));
    const title=p.empty?(p.emptyName||p.code):p.name;
    return `<button class="planet-row" data-node="${p.key}" aria-pressed="${activeRow}" aria-expanded="${!!activeRow}" style="--orb:${orbitInk(p.color)}" ${p.empty?'disabled':''}>
    <i></i><span>${esc(title)}<small>${esc(sub)}</small></span>
   </button>${activeRow&&p.children?.length?`<div class="moons">${p.children.map((m,j)=>`<button data-node="${m.key}"><small>${String(j+1).padStart(2,'0')}</small>${esc(m.name)}</button>`).join('')}</div>`:''}`;
   }).join(''):'';
   return `<section${isWeekly?' class="weekly-section"':''}><button class="sys-title" style="--orb:${orbitInk(s.color)}" data-node="${s.key}" aria-pressed="${isWeekly?weeklyFolderOpen:trail.includes(s)}" aria-expanded="${expanded}"><i></i>${esc(s.name)}<span>${s.children.filter(n=>!n.empty).length}</span></button>
   ${body}</section>`;
  }).join('');
  scroll.scrollTop=oldScroll;
  if(focus){
   const active=ui('.scroll-map [data-node="'+focus.key+'"]');
   if(active)scroll.scrollTop+=active.getBoundingClientRect().top-scroll.getBoundingClientRect().top-48;
  }
  hud();
 }
 const universe=createUniverse(canvas,systems,select,directory,signal,get('#map-bounds'));
 const panSlider=ui('.map-pan-slider');
 let stepSlider=()=>{};
 if(panSlider){
  let draggingPan=false;
  const fromSlider=raw=>Math.sign(raw)*Math.pow(Math.abs(raw),1.65);
  const toSlider=norm=>Math.sign(norm)*Math.pow(Math.abs(norm),1/1.65);
  universe.onPan?.(norm=>{if(!draggingPan)panSlider.value=String(Math.round(toSlider(norm)*100))});
  listen(panSlider,'pointerdown',()=>{draggingPan=true});
  const syncFromSlider=()=>{universe.pan?.(fromSlider(Number(panSlider.value)/100))};
  stepSlider=dir=>{
   const nextRaw=Math.max(-100,Math.min(100,(Number(panSlider.value)||0)+dir*3));
   panSlider.value=String(nextRaw);
   syncFromSlider();
  };
  // Discrete increments avoid rounding the range value on every animation frame.
  let holdTimer=0,activePointer=null;
  const stopHold=e=>{
   if(e?.pointerId!=null&&activePointer!==e.pointerId)return;
   clearTimeout(holdTimer);
   activePointer=null;
  };
  signal.addEventListener('abort',stopHold,{once:true});
  listen(panel,'pointerdown',e=>{
   const arrow=e.target.closest?.('.map-pan-step');
   if(!arrow||e.button!==0||activePointer!==null)return;
   activePointer=e.pointerId;
   arrow.setPointerCapture?.(activePointer);
   const dir=arrow.dataset.act==='pan-right'?1:-1;
   stepSlider(dir);
   const repeat=()=>{
    if(activePointer===null||signal.aborted||ui('.map-hud').hidden||reading||plan)return stopHold();
    stepSlider(dir/3);
    holdTimer=setTimeout(repeat,50);
   };
   holdTimer=setTimeout(repeat,300);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(panel,event,stopHold);
  if(typeof window!=='undefined')listen(window,'blur',stopHold);
  listen(panSlider,'input',syncFromSlider);
  const stopPan=()=>{draggingPan=false};
  listen(panSlider,'change',()=>{stopPan();syncFromSlider()});
  listen(panSlider,'pointerup',stopPan);
  listen(panSlider,'pointercancel',stopPan);
 }
 let lensOpen=false,timeline=null,lensStep=null,lensTimer=0;
 const lensEl=ui('#time-lens'),scrubber=ui('.lens-scrubber'),playLensBtn=ui('[data-act=lens-play]');
 function stopLensPlay(){
  if(lensTimer){clearInterval(lensTimer);lensTimer=0}
  if(playLensBtn){
   playLensBtn.innerHTML=svg('play');
   playLensBtn.setAttribute('aria-label','Replay growth');
   playLensBtn.title='Replay growth from first question';
  }
 }
 function activeHistoryFrame(){
  const todayKey=localDateKey();
  // Use the planner's Sunday boundary without rebuilding streak statistics.
  const weekFn=d=>{
   const start=addDaysKey(d,-parseLocalDate(d).getDay());
   return Array.from({length:7},(_,i)=>addDaysKey(start,i));
  };
  // Live totals don't require the historical frames. Scrubbing reuses the
  // timeline until progress or the local date changes.
  if(!lensOpen){
   timeline=null;
   return orbitReviewCounts(data.questions,state,new Set(weekFn(todayKey)));
  }
  if(!timeline||timeline.todayKey!==todayKey)timeline=typeof orbitHistoryTimeline==='function'
   ?orbitHistoryTimeline(data.questions,state,todayKey,weekFn)
   :{frames:[{step:0,date:todayKey,...orbitReviewCounts(data.questions,state,new Set(weekFn(todayKey))),questionNum:0,isLive:true,isStart:true,weekStart:todayKey}],weekIndices:[0],hasHistory:false,todayKey};
  const maxStep=Math.max(0,timeline.frames.length-1);
  if(!lensOpen||lensStep===null||lensStep>=maxStep){
   if(lensStep!==null&&lensStep>=maxStep)lensStep=null;
   return timeline.frames[maxStep];
  }
  lensStep=Math.max(0,Math.min(lensStep,maxStep));
  return timeline.frames[lensStep];
 }
 function syncLensControls(activeFrame){
  if(!lensEl)return;
  const maxStep=timeline?Math.max(0,timeline.frames.length-1):0;
  const hudVisible=!ui('.map-hud').hidden;
  const open=lensOpen&&!reading&&!plan;
  lensEl.hidden=!open;
  lensEl.inert=!open;
  const teleEl=ui('.telemetrics');
  if(teleEl){teleEl.hidden=open;teleEl.inert=open}
  ui('[data-act=lens]')?.setAttribute('aria-expanded',String(open&&hudVisible));
  if(!open)return;
  if(scrubber){
   scrubber.max=String(maxStep);
   scrubber.disabled=maxStep<=0;
   scrubber.value=String(activeFrame.step);
   scrubber.style.setProperty('--filled',(maxStep?100*activeFrame.step/maxStep:100)+'%');
  }
  const dateText=activeFrame.isLive
   ?(typeof formatShortDate==='function'?`Live · ${formatShortDate(activeFrame.date)}`:'Live')
   :activeFrame.isStart
    ?(activeFrame.total?`Baseline · ${activeFrame.total} undated`:'Start · Before 1st question')
    :(typeof formatShortDate==='function'?`${formatShortDate(activeFrame.date)} · Q${activeFrame.questionNum}`:`${activeFrame.date} · Q${activeFrame.questionNum}`);
  ui('.lens-date').textContent=dateText;
  ui('.lens-sub').textContent=`All time · ${activeFrame.total.toLocaleString()}   ·   Week · ${activeFrame.week.toLocaleString()}`;
  const liveBtn=ui('[data-act=lens-live]');
  if(liveBtn)liveBtn.disabled=!!activeFrame.isLive;
  const prevBtn=ui('[data-act=lens-prev-week]'),nextBtn=ui('[data-act=lens-next-week]');
  if(prevBtn)prevBtn.disabled=!timeline.hasHistory||activeFrame.step<=0;
  if(nextBtn)nextBtn.disabled=!timeline.hasHistory||!!activeFrame.isLive;
  if(playLensBtn)playLensBtn.disabled=!timeline.hasHistory||maxStep<=0;
 }
 function displayCounts(){
  if(!data)return;
  const frame=activeHistoryFrame();
  universe.setHistory({total:frame.total,week:frame.week});
  syncLensControls(frame);
 }
 if(scrubber){
  const onScrub=()=>{
   stopLensPlay();
   if(!timeline?.frames?.length)return;
   const maxStep=timeline.frames.length-1;
   const val=Math.max(0,Math.min(maxStep,Number(scrubber.value)||0));
   lensStep=val>=maxStep?null:val;
   displayCounts();
  };
  listen(scrubber,'input',onScrub);
  listen(scrubber,'change',onScrub);
 }
 function showHud(show){
  const hudEl=ui('.map-hud');
  hudEl.hidden=!show;
  hudEl.inert=!show;
  const toggle=ui('[data-act=hud]');
  toggle.setAttribute('aria-expanded',String(show));
  toggle.setAttribute('aria-label',show?'Hide map controls':'Show map controls');
  toggle.innerHTML=svg(show?'hud':'show');
  ui('[data-act=lens]')?.setAttribute('aria-expanded',String(show&&lensOpen));
 }
 let lastKnownDay=typeof localDateKey==='function'?localDateKey():'';
 function handleDayOrWake(fromTimer=false){
  if(!data)return;
  const nowDay=typeof localDateKey==='function'?localDateKey():lastKnownDay;
  const dayChanged=nowDay!==lastKnownDay;
  if(dayChanged)lastKnownDay=nowDay;
  if(dayChanged||fromTimer){
   weeklySig='';
   clearTimeout(rollover);
   scheduleRefresh();
  }
  displayCounts();
  if(!reading){
   directory(universe.current);
   if(dayChanged&&plan&&typeof refreshHomePlanner==='function')refreshHomePlanner();
  }
 }
 listen(document,'visibilitychange',()=>{if(!document.hidden)handleDayOrWake(false)});
 listen(window,'focus',()=>{if(!document.hidden&&typeof localDateKey==='function'&&localDateKey()!==lastKnownDay)handleDayOrWake(false)});
 // Refresh after a local day boundary even when the map remains open.
 let rollover;
 function scheduleRefresh(){
  const tomorrow=new Date();tomorrow.setHours(24,0,1,0);
  rollover=setTimeout(()=>{handleDayOrWake(true)},Math.max(1000,tomorrow-Date.now()));
 }
 scheduleRefresh();
 signal.addEventListener('abort',()=>{clearTimeout(rollover);stopLensPlay()},{once:true});
 function hexToRgb(hex){
  const m=String(hex||'').match(/^#?([0-9a-f]{6})$/i);
  if(!m)return [132,180,255];
  const n=parseInt(m[1],16);
  return [(n>>16)&255,(n>>8)&255,n&255];
 }
 function hexHueDeg(hex){
  const [r,g,b]=hexToRgb(hex).map(v=>v/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  if(!d)return 215;
  let h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;
  return Math.round(((h*60)+360)%360);
 }
 function shiftHex(hex,deltaHue){
  const [r,g,b]=hexToRgb(hex).map(v=>v/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,d=max-min;
  if(!d)return hex;
  const s=d/(1-Math.abs(2*l-1));
  let h=(max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4)*60;
  h=((h+deltaHue)%360+360)%360;
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const[r1,g1,b1]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return '#'+[r1+m,g1+m,b1+m].map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');
 }
 function clearCustomPaletteVars(){
  const style=document.documentElement.style;
  for(const k of ['--ice','--accent','--theme-accent','--tint','--sky-filter','--g-ink'])style.removeProperty(k);
 }
 function mapTooltips(){
  const borderless=document.documentElement.dataset.orbitFinish==='minimal';
  for(const button of panel.querySelectorAll('.map-actions button')){
   if(borderless)button.removeAttribute('title');
   else button.title=button.getAttribute('aria-label');
  }
 }
 listen(get('#orbit-finish'),'change',mapTooltips);
 function syncFigures(){
  const excluded=options.excluded||[];
  const changed=systems.some(s=>!!s.hidden!==excluded.includes(s.figure));
  if(changed)crescent.reset();
  universe.setFigures(excluded,options.galaxyColors,options.palette==='mono');
 }
 function sync(){
  body.classList.toggle('orbit-crescent',curved());
  body.classList.toggle('orbit-paused',options.paused);
  for(const button of panel.querySelectorAll('.pilot button')){
   button.setAttribute('aria-pressed',String(body.classList.contains('home-view')&&plan===(button.dataset.act==='planner')));
  }
  syncFigures();
  applyPalette();
  const wasReading=reading;
  reading=!body.classList.contains('home-view');
  if(reading)plan=false;
  if(wasReading!==reading)setNav(!narrow.matches);
  document.documentElement.dataset.mode=reading&&options.reading==='light'?'light':'dark';
  body.classList.toggle('orbit-plan',plan);

  if((plan||reading)&&lensOpen){lensOpen=false;lensStep=null;stopLensPlay()}
  if(!plan&&!reading)displayCounts();
  else{
   if(lensEl){lensEl.hidden=true;lensEl.inert=true}
   const teleEl=ui('.telemetrics');
   if(teleEl){teleEl.hidden=false;teleEl.inert=false}
  }
  // An offline data bundle can finish building the calendar before Orbit loads.
  if(plan&&plannerMonth&&!home.querySelector('.calendar-sky')){
   home.querySelector('.calendar-card h3')?.insertAdjacentHTML('afterend',orbitConstellation(Number(plannerMonth.slice(5,7))-1));
  }
  body.dataset.immersion=options.immersion;
  body.classList.toggle('space-off',reading&&options.immersion==='off');
  const stop=ui('[data-act=pause]');
  stop.setAttribute('aria-label',options.paused?'Resume motion':'Pause motion');
  mapTooltips();
  stop.innerHTML=svg(options.paused?'play':'pause');
  const cosmosMode=reading&&options.reading!=='dark'?'off':reading?options.immersion:plan?'subtle':'map';
  universe.update(cosmosMode,options.paused,options.backdrop||'plain-stars');
  updateReviewRoute();
  if(!reading)directory(universe.current);
 }
 function applyPalette(){
  let palette;
  if(options.palette==='custom'&&options.customColors){
   const cc=options.customColors;
   palette={
    stars:[cc.star,shiftHex(cc.star,45),shiftHex(cc.star,-45)],
    planets:[cc.planet,cc.accent,shiftHex(cc.planet,50),shiftHex(cc.accent,-45),shiftHex(cc.planet,-55)]
   };
   const style=document.documentElement.style;
   const ink=orbitInk(cc.accent);
   style.setProperty('--ice',ink);
   style.setProperty('--accent',ink);
   style.setProperty('--theme-accent',ink);
   style.setProperty('--tint',hexToRgb(ink).join(' '));
   const sky=cc.nebula||'#627dde',rgb=hexToRgb(sky);
   const saturation=(Math.max(...rgb)-Math.min(...rgb))/150;
   style.setProperty('--sky-filter',`hue-rotate(${Math.round(hexHueDeg(sky)-225)}deg) saturate(${saturation}) brightness(${.34+Math.max(...rgb)/310})`);
  }else{
   clearCustomPaletteVars();
   palette=orbitPalettes[options.palette]||orbitPalettes.default;
  }
  const style=document.documentElement.style;
  style.setProperty('--g-ink',options.palette==='mono'?'#ffffff':(palette.stars[0]||'#79baff'));
  document.documentElement.dataset.orbitPalette=options.palette||'default';
  document.documentElement.dataset.spaceBackdrop=options.backdrop||'plain-stars';
   systems.forEach((s,i)=>{
    s.color=palette.stars[i];
    s.children.forEach((planet,j)=>{
     planet.color=palette.planets[j%palette.planets.length];
     planet.children.forEach((moon,k)=>moon.color=palette.planets[k%palette.planets.length]);
    });
   });
   weeklySystem.color=palette.stars[2]||'#ffd480';
   for(const c of weeklySystem.children){
    if(c.empty)continue;
    const p=planetForCourse(c.weeklyCourse,c.children[0]?.reviewId);
    c.color=p?.color||weeklySystem.color;
    for(const r of c.children)r.color=c.color;
   }
  }

 function mapView(){
  if(reading)showHome();
  plan=false;sync();
 }
 function select(node,fromTree=false){
  if(node?.empty)return;
  if(node?.hidden||node?.parent?.hidden)node=null;
  if(node?.id){
   const open=()=>{
    setReview(node.id);setSidebar(narrow.matches,false);window.scrollTo(0,0);sync();
    if(narrow.matches)setNav(false);
   };
   if(!window.orbitEnter?.(node.id,open))open();
   return;
  }
  mapView();universe.fly(node);
  if(narrow.matches&&!fromTree)setNav(false);
 }
 function run(action,event){
  switch(action){
   case 'hud':showHud(ui('.map-hud').hidden);break;
   case 'lens':{
    lensOpen=!lensOpen;
    if(lensOpen&&ui('.map-hud').hidden)showHud(true);
    if(!lensOpen){stopLensPlay();lensStep=null}
    displayCounts();
    break;
   }
   case 'lens-live':
    stopLensPlay();lensStep=null;displayCounts();break;
   case 'lens-prev-week':
   case 'lens-next-week':{
    stopLensPlay();
    if(!timeline?.frames?.length)break;
    const maxStep=timeline.frames.length-1;
    const cur=lensStep===null?maxStep:lensStep;
    const stops=[0,...(timeline.weekIndices||[])].filter((v,i,a)=>a.indexOf(v)===i);
    if(stops[stops.length-1]!==maxStep)stops.push(maxStep);
    const targetStep=action==='lens-prev-week'
     ?[...stops].reverse().find(s=>s<cur)??0
     :stops.find(s=>s>cur)??maxStep;
    lensStep=targetStep>=maxStep?null:targetStep;
    displayCounts();
    break;
   }
   case 'lens-play':{
    if(!timeline?.frames?.length||timeline.frames.length<=1)break;
    if(lensTimer){stopLensPlay();break}
    const maxStep=timeline.frames.length-1;
    if(lensStep===null||lensStep>=maxStep)lensStep=0;
    displayCounts();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){lensStep=null;displayCounts();break}
    if(playLensBtn){
     playLensBtn.innerHTML=svg('pause');
     playLensBtn.setAttribute('aria-label','Pause playback');
     playLensBtn.title='Pause history playback';
    }
    const ms=Math.max(24,Math.min(180,Math.round(3200/Math.max(1,maxStep))));
    lensTimer=setInterval(()=>{
     if(!lensOpen||plan||reading||signal.aborted){stopLensPlay();return}
     const next=(lensStep??0)+1;
     if(next>=timeline.frames.length-1){stopLensPlay();lensStep=null;displayCounts();return}
     lensStep=next;
     displayCounts();
    },ms);
    break;
   }
   case 'overview':select(null);break;
   case 'back':goBack();break;
   case 'planner':if(reading)showHome();plan=true;sync();setNav(!narrow.matches);window.scrollTo(0,0);break;
   case 'nav':setNav(!body.classList.contains('orbit-nav'));break;
   case 'plus':universe.zoom(1.32);break;
   case 'minus':universe.zoom(.76);break;
   case 'pan-left':
   case 'pan-right':{
    if(!event?.detail)stepSlider(action==='pan-right'?1:-1);
    break;
   }
   case 'reset':if(universe.historyTarget)universe.visit(universe.historyTarget);else universe.fly(universe.current);break;
   case 'pause':{
    const p=get('#pause-space');
    if(p)p.click();
    else document.dispatchEvent?.(new CustomEvent('orbit-pause-toggle'));
    break;
   }
   case 'resume':{
    const res=plannerState.resume;
    const resume=()=>{
     if(res?.review){current=res.questionId||'';restoreStudySession(res)}
     else setReview('easy');
     setSidebar(narrow.matches,false);sync();
    };
    if(res?.tab==='guides'||res?.tab==='answers'||!window.orbitEnter?.(res?.review||'easy',resume))resume();
    break;
   }
  }
 }
 listen(panel,'click',e=>{
  const button=e.target.closest('button');if(!button||!data)return;
  if(button.dataset.unit!==undefined){
   chooseUnit(review,button.dataset.unit);
   if(narrow.matches)setNav(false);
  }else if(button.dataset.node!==undefined){
   const node=navFlat[+button.dataset.node];
   if(!node||node.empty)return;
   if(node.reviewId){
    const canonical=flat.find(x=>x.id===node.reviewId&&!x.unit);
    select(canonical||{id:node.reviewId,name:node.name,color:node.color,parent:planetForCourse('',node.reviewId)});
    return;
   }
   if(node.weekly){
    if(node===weeklySystem){
     if(curved()&&scroll.contains(button)){
      const opened=crescent.toggle(node);
      if(opened&&!reading){mapView();universe.visit('week')}
     }else{
      weeklyFolderOpen=!weeklyFolderOpen;
      directory(universe.current);
      if(!reading){
       if(weeklyFolderOpen){mapView();universe.visit('week')}
       else if(universe.historyTarget==='week')universe.fly(null);
      }
     }
     return;
    }
    if(curved()&&scroll.contains(button))crescent.toggle(node);
    else{
     expandedWeeklyCourse=expandedWeeklyCourse===node.weeklyCourse?'':node.weeklyCourse;
     directory(universe.current);
    }
    return;
   }
   if(!curved()&&scroll.contains(button)&&!node.id){
    if(!node.parent){
     if(closedSystems.has(node.key)){closedSystems.delete(node.key);select(node,true)}
     else{
      closedSystems.add(node.key);
      if(universe.current===node||universe.current?.parent===node)universe.fly(null);
      else directory(universe.current);
     }
    }else select(universe.current===node?node.parent:node,true);
    ui('.scroll-map [data-node="'+node.key+'"]')?.focus?.({preventScroll:true});
    return;
   }
   if(curved()&&scroll.contains(button)&&!node.id){
    if(crescent.toggle(node)&&!reading)select(node,true);
   }else select(node);
  }else run(button.dataset.act,e);
 });
 listen(document,'keydown',e=>{
  if(get('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'&&reading&&curved()&&narrow.matches)setNav(false);
  if(e.key==='Escape'&&!reading){
   if(narrow.matches&&body.classList.contains('orbit-nav'))setNav(false);
   else if(lensOpen&&!universe.historyTarget){lensOpen=false;lensStep=null;stopLensPlay();displayCounts()}
   else if(plan)run('overview');else select(universe.current?.parent);
  }
  if(!reading&&!plan&&['+','=','-'].includes(e.key))run(e.key==='-'?'minus':'plus');
 });
 listen(narrow,'change',()=>setNav(!narrow.matches));
 listen(panel,'pointerdown',event=>{
  if(reading&&narrow.matches&&event.target===panel)setNav(false);
 });
 listen(document,'orbit-options',e=>{
  const changed=options.sidebar!==e.detail.sidebar;
  options=e.detail;
  if(options.preview){
   syncFigures();applyPalette();universe.repaint();
   if(!curved())scroll.querySelectorAll('[data-node]').forEach(row=>{
    const n=navFlat[+row.dataset.node];if(n?.color)row.style.setProperty('--orb',orbitInk(n.color));
   });
   return;
  }
  if(changed){crescent.reset();setNav(!narrow.matches)}
  sync();
 });
 const changes=new MutationObserver(()=>{
  const active=!body.classList.contains('home-view');
  if(active!==reading){if(active)setSidebar(narrow.matches,false);sync()}
 });
 changes.observe(body,{attributes:true,attributeFilter:['class']});
 const refresh=new MutationObserver(()=>{timeline=null;if(!reading){displayCounts();directory(universe.current)}});
 refresh.observe(home,{childList:true});
 listen(document,'practice:progress-changed',()=>{
  timeline=null;
  if(!data)return;
  if(!reading){displayCounts();directory(universe.current);}
 });
 const settingsBtn=get('#settings-open');
 const origSettingsHtml=settingsBtn?.innerHTML;
 if(settingsBtn){
  settingsBtn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><ellipse cx="12" cy="12" rx="10.2" ry="3.4" transform="rotate(-28 12 12)"/><circle cx="19" cy="6.2" r="1.3" fill="currentColor" stroke="none"/></svg>';
 }
 const hero=get('.hero');
 const heroCopy=hero?.querySelector('.hero-copy');
 const progressEl=heroCopy?.querySelector('.progress');
 const resetBtn=get('#reset-page-progress');
 const undoBar=get('#reset-undo-bar');
 const heroSide=document.createElement('div');
 heroSide.className='orbit-hero-side';
 if(resetBtn)heroSide.append(resetBtn);
 if(undoBar)heroSide.append(undoBar);
 if(hero)hero.append(heroSide);
 const tools=get('#practice-tools');
 const fold=document.createElement('div');fold.className='orbit-tools';
 fold.innerHTML='<button type="button" class="orbit-tools-summary" aria-expanded="false">Practice Round</button><div class="orbit-tools-panel" inert><div class="orbit-tools-inner"></div></div>';
 if(hero)hero.append(fold);else tools.before(fold);
 const foldSummary=fold.querySelector('.orbit-tools-summary');
 const foldPanel=fold.querySelector('.orbit-tools-panel');
 fold.querySelector('.orbit-tools-inner').append(tools);
 function setFoldOpen(open){
  fold.classList.toggle('is-open',!!open);
  foldSummary.setAttribute('aria-expanded',String(!!open));
  foldPanel.inert=!open;
 }
 foldSummary.onclick=()=>setFoldOpen(!fold.classList.contains('is-open'));
 function reflect(){
  fold.hidden=tools.hidden;
  if(!get('#end-practice-round').hidden&&!fold.classList.contains('is-open'))setFoldOpen(true);
 }
 const mirror=new MutationObserver(reflect);mirror.observe(tools,{attributes:true,subtree:true,attributeFilter:['hidden']});reflect();
 const reviewRoute=document.createElement('div');
 reviewRoute.className='orbit-review-route';
 reviewRoute.setAttribute('role','navigation');
 reviewRoute.setAttribute('aria-label','Orbit navigation');
 reviewRoute.onclick=e=>{
  const btn=e.target.closest('button[data-route]');
  if(!btn)return;
  if(btn.dataset.route==='overview')select(null);
  else select(flat[Number(btn.dataset.route)]);
 };
 function updateReviewRoute(){
  const inReading=!body.classList.contains('home-view');
  recordPage();
  reviewRoute.hidden=!inReading;
  if(!inReading)return;
  const currentId=typeof review==='string'?review:'';
  const moon=flat.find(n=>n.id===currentId);

  const planet=moon?.parent;
  const star=planet?.parent;
  const crumbs=[`<button type="button" data-route="overview">Universe</button>`];
  if(star)crumbs.push(`<button type="button" data-route="${star.key}">${esc(star.name)}</button>`);
  if(planet)crumbs.push(`<button type="button" data-route="${planet.key}">${esc(planet.name)}</button>`);
  reviewRoute.innerHTML=crumbs.join('<span class="route-sep" aria-hidden="true">/</span>');
 }
 get('.hero').before(reviewRoute);
 const heading=get('.list-heading');
 const pager=document.createElement('div');pager.className='orbit-pages';
 pager.innerHTML='<output></output>';
 heading.append(pager);
 const cardNav=document.createElement('div');
 cardNav.className='orbit-card-nav';
 const cardPrev=document.createElement('button');
 cardPrev.type='button';
 cardPrev.className='orbit-card-prev';
 cardPrev.innerHTML='<span aria-hidden="true">←</span> Previous';
 const cardNext=document.createElement('button');
 cardNext.type='button';
 cardNext.className='orbit-card-next';
 cardNext.innerHTML='Next <span aria-hidden="true">→</span>';
 cardNav.append(cardPrev,cardNext);
 let focused=false,current='';
 function syncCardFocusCheckboxes(cards){
  const showToggle=tab!=='guides'&&tab!=='answers';
  for(const card of cards){
   const bar=card.querySelector('.card-top-toggles');
   if(!bar)continue;
   let lbl=bar.querySelector('.orbit-focus-toggle');
   if(showToggle&&!lbl){
    lbl=document.createElement('label');
    lbl.className='orbit-focus-toggle';
    lbl.innerHTML='<input type="checkbox" data-orbit-single-view> Single-question view';
    bar.append(lbl);
   }
   if(lbl){
    lbl.hidden=!showToggle;
    const inp=lbl.querySelector('input');
    if(inp)inp.checked=focused;
   }
  }
 }
 function pages(step=0){
  const cards=Array.from(get('#list').querySelectorAll('article.card[data-id]'));
  syncCardFocusCheckboxes(cards);
  pager.hidden=!cards.length||!focused;
  const i=Math.max(0,Math.min(cards.length-1,Math.max(0,cards.findIndex(c=>c.dataset.id===current))+step));
  current=cards[i]?.dataset.id||'';
  cards.forEach((c,j)=>c.classList.toggle('orbit-hidden',focused&&i!==j));
  const out=pager.querySelector('output');
  out.hidden=!focused;
  out.textContent=(i+1)+' / '+cards.length;
  cardNav.hidden=!focused||!cards.length;
  cardPrev.disabled=i<=0;
  cardNext.disabled=i>=cards.length-1;
  const activeCard=cards[i];
  if(focused&&activeCard){
   const slot=activeCard.querySelector('.card-bottom')||activeCard;
   if(cardNav.parentElement!==slot)slot.prepend(cardNav);
  }else if(cardNav.parentElement){
   cardNav.remove();
  }
  if(step&&current)recordResumeSnapshot(current);
  updateReviewRoute();
 }
 listen(get('#list'),'change',e=>{
  if(!e.target.matches('[data-orbit-single-view]'))return;
  const card=e.target.closest('article.card[data-id]');
  focused=!!e.target.checked;
  if(focused&&card)current=card.dataset.id;
  pages();
  if(!focused&&card)requestAnimationFrame(()=>card.scrollIntoView({block:'nearest'}));
 });
 cardPrev.onclick=()=>pages(-1);
 cardNext.onclick=()=>pages(1);
 const redraw=new MutationObserver(()=>{pages();recordPage()});redraw.observe(get('#list'),{childList:true});pages();
 setNav(!narrow.matches);if(reading)setSidebar(narrow.matches,false);sync();
 return ()=>{
  controller.abort();[changes,refresh,mirror,redraw].forEach(o=>o.disconnect());
  document.querySelectorAll('.orbit-hidden').forEach(c=>c.classList.remove('orbit-hidden'));
  document.querySelectorAll('.orbit-focus-toggle').forEach(el=>el.remove());
  clearCustomPaletteVars();
  if(settingsBtn&&origSettingsHtml)settingsBtn.innerHTML=origSettingsHtml;
  if(heroCopy&&progressEl){
   if(undoBar)progressEl.after(undoBar);
   if(resetBtn)progressEl.after(resetBtn);
  }
  if(tools)hero?.append(tools);
  [bankBack,fold,heroSide,layer,panel,reviewRoute,pager,cardNav].forEach(el=>el?.remove());
  body.classList.remove('orbit-nav','orbit-plan','space-off','orbit-crescent','orbit-paused');delete body.dataset.immersion;
  delete document.documentElement.dataset.orbitPalette;
  delete document.documentElement.dataset.spaceBackdrop;
  const rfOut=document.querySelector?.('#orbit-reading-fieldset');if(rfOut)rfOut.hidden=true;
  if(reading)setSidebar(originalSidebar,false);
 };
}

function createCrescentNav(scroll,systems,flat,signal,onCollapse){
 const expanded=new Set([systems[0].key]);
 let rows=[],lastFocus,frame=0,active=false,restoreTop=null;
 const byKey=new Map();
 const links=scroll.parentElement.querySelector?.('.arc-links path');
 const marker=scroll.parentElement.querySelector?.('.arc-marker');
 const rowFor=node=>byKey.get(node?.key);
 const nodeFor=button=>flat[Number(button.dataset.node)];
 const esc=escapeHtml;

 // Sample the same parabola as the SVG rim. Use untransformed offsets so
 // measuring the next frame never feeds the previous translation back in.
 function position(){
  frame=0;
  const height=scroll.clientHeight;
  if(!height)return;
  const start=scroll.scrollTop;
  const offsets=rows.map(row=>row.offsetHeight?row.offsetTop+row.offsetHeight/2-start:null);
  const paths=[];
  let previous;
  let selected;
  offsets.forEach((y,i)=>{
   if(y===null)return;
   const row=rows[i],n=nodeFor(row);
   const t=Math.max(-1,Math.min(1,2*y/height-1));
   const rim=22+52*t*t,x=rim+[0,13,28][n.level];
   if(n.parent&&previous&&y>=-90&&previous.y<=height+90){
    paths.push('M'+previous.x+' '+previous.y+'L'+x+' '+y);
   }
   previous={x,y};
   if(y< -90||y>height+90)return;
   row.style.setProperty('--arc-x',x.toFixed(2)+'px');
   if(n===lastFocus&&y>=4&&y<=height-4)selected={x:rim,y,color:'#fff'};
  });
  links?.setAttribute('d',paths.join(' '));
  if(marker){
   marker.hidden=!selected;
   if(selected){
    marker.style.transform='translate('+selected.x+'px,'+selected.y+'px)';
    marker.style.color=selected.color;
   }
  }
 }
 function layout(){
  if(active&&!frame&&!signal.aborted)frame=requestAnimationFrame(position);
 }
 function reset(){
  if(frame)cancelAnimationFrame(frame);
  for(const animation of animations.values())animation.cancel();
  animations.clear();
  frame=0;active=false;rows=[];lastFocus=undefined;byKey.clear();
  links?.removeAttribute?.('d');
  if(marker)marker.hidden=true;
 }
 const size=new ResizeObserver(layout);
 size.observe(scroll);
 scroll.addEventListener('scroll',layout,{passive:true,signal});
 signal.addEventListener('abort',()=>{reset();size.disconnect()},{once:true});

 function lunarIcon(n){
  if(n.level===2)return '';
  // The two semicircles meet at the poles. The inner ellipse is the terminator.
  const phase=n.level===0?0:n.parent.children.indexOf(n)%6+1;
  const inner=[0,6,0,6,6,0,6][phase];
  const side=phase===1||phase===6?0:1;
  const half=inner?`A${inner} 10 0 0 ${side} 12 2`:'L12 2';
  const shape=phase?'M12 2A10 10 0 0 1 12 22'+half+'Z':'M12 2A10 10 0 1 1 12 22A10 10 0 1 1 12 2Z';
  return `<svg class="lunar" viewBox="0 0 24 24" aria-hidden="true">
   <path d="${shape}" transform="${phase>3?'translate(24 0) scale(-1 1)':''}" fill="#fff"/>
  </svg>`;
 }
 function branch(n){
  const group=n.children?.length>0;
  const code=n.level===1&&n.name!==n.code?n.code:'';
  const detail=n.empty?(n.detail||'Coming soon'):(n.detail||code);
  const name=n.empty?(n.emptyName||n.code):n.name;
  return `<button class="arc-item depth-${n.level}" data-node="${n.key}"
    ${group?`aria-controls="arc-group-${n.key}"`:''} ${n.empty?'disabled':''}>
    <i aria-hidden="true">${lunarIcon(n)}</i>
    <span>${esc(name)}${detail?`<small>${esc(detail)}</small>`:''}</span>
    ${group?'<b aria-hidden="true"></b>':''}
    <svg viewBox="0 0 210 12" preserveAspectRatio="none" fill="none" aria-hidden="true">
     <path d="M1 1 Q72 18 209 2" stroke="currentColor" vector-effect="non-scaling-stroke"/>
    </svg>
   </button>${group?`<div id="arc-group-${n.key}" role="group" aria-label="${esc(name)}">${n.children.map(branch).join('')}</div>`:''}`;
 }
 function disclose(node){
  const row=rowFor(node);
  if(!row||!node.children?.length)return;
  const open=expanded.has(node.key);
  row.setAttribute('aria-expanded',String(open));
  const group=row.nextElementSibling;
  group.inert=!open;
  if(group.hidden===open&&!animations.has(group))group.hidden=!open;
 }
 const animations=new Map();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function animate(group,open){
  if(!group.animate||reduced.matches||document.body.classList.contains('orbit-paused'))return;
  const height=group.offsetHeight;
  animations.get(group)?.cancel();
  group.hidden=false;
  group.style.overflow='hidden';
  const effect=group.animate([{height:height+'px',opacity:open?.25:1},{height:(open?group.scrollHeight:0)+'px',opacity:open?1:0}],
   {duration:180,easing:'cubic-bezier(.25,.75,.2,1)'});
  animations.set(group,effect);
  const follow=()=>{if(animations.get(group)===effect&&!signal.aborted){layout();requestAnimationFrame(follow)}};
  follow();
  effect.onfinish=()=>{
   if(animations.get(group)!==effect)return;
   animations.delete(group);group.style.overflow='';group.hidden=!open;layout();
  };
 }
 function toggle(node){
  if(expanded.has(node.key))expanded.delete(node.key);
  else expanded.add(node.key);
  const open=expanded.has(node.key);
  animate(rowFor(node).nextElementSibling,open);
  disclose(node);
  if(!open)onCollapse(node,!systems.some(s=>!s.hidden&&expanded.has(s.key)));
  layout();
  return expanded.has(node.key);
 }
 function render(focus,inBank=false){
  let rebuilt=false;
  if(!active){
   active=true;
   rebuilt=true;
   scroll.innerHTML=systems.filter(s=>!s.hidden).map(branch).join('');
   rows=Array.from(scroll.querySelectorAll('.arc-item'));
   rows.forEach(row=>byKey.set(nodeFor(row).key,row));
   scroll.scrollTop=restoreTop??0;
   restoreTop=null;
  }
  // Reveal a destination selected on the map without reopening manually
  // collapsed branches on palette, planner or progress updates.
  const changed=focus!==lastFocus;
  if(changed&&focus){
   for(let n=focus;n;n=n.parent)if(n.children?.length)expanded.add(n.key);
  }
  lastFocus=focus;
  for(const row of rows){
   const n=nodeFor(row);
   row.style.setProperty('--orb','#f7f9ff');
   if(n.level===2){
    if(inBank&&focus===n)row.setAttribute('aria-current','page');
    else row.removeAttribute('aria-current');
   }
   row.toggleAttribute('data-current',n===focus);
   if(n.level<2)row.setAttribute('aria-pressed',String(n===focus||n===focus?.parent));
   disclose(n);
  }
  const selected=rowFor(focus);
  if(changed||rebuilt)scroll.querySelector('.arc-units')?.remove();
  if(inBank&&selected&&(changed||rebuilt)){
   const topics=Array.from(document.querySelector('#topic').options||[]);
   // Keep non-section links in their original slots, including All topics.
   const sectionKey=t=>/^\s*(\d+)\.(\d+)\b/.exec(t.textContent||t.text);
   const ordered=topics.filter(sectionKey).sort((a,b)=>{
    const x=sectionKey(a),y=sectionKey(b);
    return x[1]-y[1]||x[2]-y[2];
   });
   let nextSection=0;
   if(topics.length>1){
    const units=document.createElement('div');
    units.className='arc-units';
    units.innerHTML=topics.map(t=>sectionKey(t)?ordered[nextSection++]:t).map(t=>`<button type="button" data-unit="${esc(t.value)}">${esc(t.textContent||t.text)}</button>`).join('');
    selected.after(units);
   }
  }
  if(inBank)scroll.querySelectorAll('[data-unit]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.unit===document.querySelector('#topic').value)));
  if(changed&&selected&&scroll.clientHeight){
   const y=selected.offsetTop-scroll.scrollTop;
   if(y<0||y+selected.offsetHeight+80>scroll.clientHeight){
    scroll.scrollTop=Math.max(0,selected.offsetTop-scroll.clientHeight/2+selected.offsetHeight/2);
   }
  }
  layout();
 }
 scroll.addEventListener('keydown',e=>{
  if(!active||e.altKey||e.ctrlKey||e.metaKey)return;
  const item=e.target.closest('.arc-item');
  if(!item)return;
  const n=nodeFor(item);
  const visible=rows.filter(b=>!b.disabled&&!b.closest('[hidden]'));
  const i=visible.indexOf(item);
  let target;
  switch(e.key){
   case 'ArrowDown':target=visible[i+1];break;
   case 'ArrowUp':target=visible[i-1];break;
   case 'Home':target=visible[0];break;
   case 'End':target=visible.at(-1);break;
   case 'ArrowRight':
    if(n.children?.length){
     if(!expanded.has(n.key))toggle(n);
     else target=visible[i+1];
    }
    break;
   case 'ArrowLeft':
    if(expanded.has(n.key))toggle(n);
    else target=rowFor(n.parent);
    break;
   default:return;
  }
  e.preventDefault();
  target?.focus();
 },{signal});
 const invalidate=()=>{if(active){restoreTop=scroll.scrollTop;active=false;byKey.clear();rows=[]}};
 const hasExpanded=key=>expanded.has(key);
 const setExpanded=(key,on)=>{if(on)expanded.add(key);else expanded.delete(key)};
 const clearAfter=minKey=>{for(const k of [...expanded])if(k>minKey)expanded.delete(k)};
 return {render,toggle,layout,reset,invalidate,hasExpanded,setExpanded,clearAfter};
}

// Twelve original miniature star charts, one for each calendar page.
// Points are illustrative chart coordinates, with shared vertices for branches.
function orbitConstellation(month){
 const charts=[
  ['Orion',[[100,17],[176,25],[141,52],[126,58],[112,63],[90,105],[168,101],[140,9]],[[0,7,1,2,3,4,0],[4,5,6,2]]],
  ['Gemini',[[67,24],[91,37],[110,65],[137,102],[173,95],[176,76],[139,51],[116,17],[202,83],[67,61],[141,33]],[[0,1,2,3],[2,4],[1,9],[1,6,10],[7,6,5,8],[5,4]]],
  ['Leo',[[62,81],[104,48],[126,69],[183,90],[165,53],[147,39],[160,16],[189,13],[201,28]],[[0,1,2,0],[1,4,3,2],[4,5,6,7,8]]],
  ['Ursa Major',[[37,31],[76,24],[103,41],[135,50],[193,40],[183,85],[138,92]],[[0,1,2,3,4,5,6,3]]],
  ['Boötes',[[73,96],[126,76],[111,39],[151,13],[188,31],[179,60],[161,109]],[[0,1,2,3,4,5,1,6]]],
  ['Corona Borealis',[[57,35],[75,64],[99,82],[135,88],[166,76],[188,47],[197,18]],[[0,1,2,3,4,5,6]]],
  ['Scorpius',[[47,20],[70,38],[43,58],[108,43],[138,61],[146,92],[180,103],[212,93],[215,63],[197,59],[79,12]],[[0,1,2],[10,1,3,4,5,6,7,8,9]]],
  ['Lyra',[[85,26],[121,15],[111,44],[155,44],[188,89],[140,92]],[[0,1,2,0],[2,3,4,5,2]]],
  ['Cygnus',[[58,96],[98,74],[138,52],[191,26],[110,14],[165,84],[184,101],[90,20]],[[0,1,2,3],[7,4,2,5,6]]],
  ['Pegasus',[[38,71],[69,53],[97,74],[130,82],[130,28],[194,26],[199,88],[83,29],[66,13]],[[0,1,2,3,4,5,6,3],[4,7,8]]],
  ['Cassiopeia',[[38,32],[78,83],[123,43],[170,79],[211,17]],[[0,1,2,3,4]]],
  ['Taurus',[[32,17],[112,53],[158,82],[175,49],[104,18],[128,61],[192,92],[208,65]],[[0,1,5,2,3,4],[2,6],[3,7]]]
 ];
 const [name,stars,paths]=charts[month];
 const dust=Array.from({length:112},(_,i)=>{
  const x=(i*193+month*47)%366,y=(i*i*23+i*37+month*31)%113;
  return `<circle cx="${x}" cy="${y}" r="${i%7===0?.84:.48}" opacity="${.15+(i%11)*.047}"/>`;
 }).join('');
 const lines=paths.map(ids=>`<polyline points="${ids.map(i=>stars[i].join(',')).join(' ')}"/>`).join('');
 const lights=stars.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1.85:2.65}"/>${i%3?'':`<path d="M${x-6} ${y}h12m-6 -6v12" stroke="white" stroke-width=".64"/>`}`).join('');
 return `<div class="calendar-sky">
  <svg viewBox="0 0 366 116" fill="currentColor" aria-hidden="true">${dust}
   <g transform="translate(22 0)"><g stroke="currentColor" fill="none" opacity=".65" stroke-width=".85">${lines}</g>
   <g class="primary-stars">${lights}</g></g>
  </svg><span>${name}</span>
 </div>`;
}

// Encode a rounded pane's inward surface normals in the red and green
// channels. Only the bevel bends the sky. Text stays on the foreground.
function installGlassLenses(panel,signal){
 if(typeof ResizeObserver==='undefined'||!document.createElementNS||!globalThis.CSS?.supports?.('backdrop-filter','url(#lens)'))return;
 const svg=(tag,attrs={})=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
  return el;
 };
 const defs=svg('svg',{width:0,height:0,'aria-hidden':true});
 defs.style.position='absolute';panel.append(defs);
 const filters=new Map();
 const portable=matchMedia('(any-pointer: coarse), (max-aspect-ratio: 3/5)');
 portable.addEventListener?.('change',()=>filters.forEach((_,el)=>refresh(el)),{signal});
 function refresh(el){
  // Keep the CSS glass highlights without generating full-panel SVG maps.
  if(portable.matches)return;
  const w=el.offsetWidth,h=el.offsetHeight;
  const item=filters.get(el);
  if(!w||!h||!item||document.documentElement.dataset.orbitFinish!=='liquid')return;
  const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderRadius)||14);
  const key=[w,h,r].join('/');
  if(item.key===key)return;
  item.key=key;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d'),map=ctx.createImageData(w,h);
  const rim=Math.min(14,r);
  for(let y=0,i=0;y<h;y++){
   for(let x=0;x<w;x++,i+=4){
    const dx=x+.5-w/2,dy=y+.5-h/2;
    const ax=Math.abs(dx)-w/2+r,ay=Math.abs(dy)-h/2+r;
    const d=Math.sqrt(Math.max(0,ax)**2+Math.max(0,ay)**2);
    const depth=r-d-Math.min(0,Math.max(ax,ay));
    const bend=depth<rim?Math.sin(Math.PI*Math.max(0,depth/rim))**2*108:0;
    map.data[i]=128-bend*Math.sign(dx)*Math.max(0,ax)/(d||1);
    map.data[i+1]=128-bend*Math.sign(dy)*Math.max(0,ay)/(d||1);
    map.data[i+3]=255;
   }
  }
  ctx.putImageData(map,0,0);
  item.image.setAttribute('href',canvas.toDataURL());
  el.classList.add('refracting');
 }
 const resize=new ResizeObserver(entries=>entries.forEach(entry=>refresh(entry.target)));
 for(const el of panel.querySelectorAll('.map-actions,.telemetrics,.flight-head,.time-lens,.jump-resume')){
  const id='orbit-lens-'+filters.size;
  const filter=svg('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
  const image=svg('feImage',{result:'normals',width:'100%',height:'100%',preserveAspectRatio:'none'});
  filter.append(image,svg('feDisplacementMap',{in:'SourceGraphic',in2:'normals',scale:17,xChannelSelector:'R',yChannelSelector:'G'}));
  defs.append(filter);filters.set(el,{image});
  el.style.setProperty('--lens','url(#'+id+')');
  resize.observe(el);
 }
 const mode=new MutationObserver(()=>filters.forEach((_,el)=>refresh(el)));
 mode.observe(document.documentElement,{attributes:true,attributeFilter:['data-orbit-finish']});
 signal.addEventListener('abort',()=>{resize.disconnect();mode.disconnect()},{once:true});
}

// The bank and Maps use the same controls, icon paths and styles.
function orbitIcon(name){
 const icons={
  hud:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 16h8m1-8v5',
  show:'M8 3v5H3m13-5v5h5m-5 13v-5h5M8 21v-5H3',
  lens:'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l3.5 2',
  globe:'<circle cx="12" cy="12" r="2.7" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="3.7" transform="rotate(-28 12 12)"/><path d="M18.2 4.3v2.6M16.9 5.6h2.6M6 16.8v2.2M4.9 17.9h2.2"/>',
  date:'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2',
  list:'M3 5h18M3 12h18M3 19h18',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  aim:'M3 10.5 12 3l9 7.5M5 9v12h5v-7h4v7h5V9',
  pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8Z',
  back:'M20 12H4m7-7-7 7 7 7'
 };
 const svg=name=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]?.startsWith('<')?icons[name]:`<path d="${icons[name]}"/>`}</svg>`;
 return svg(name)
}
function orbitCameraTools(){
 const svg=orbitIcon;
 return `<div class="map-actions"><button data-act="plus" title="Zoom in" aria-label="Zoom in">+</button><button data-act="minus" title="Zoom out" aria-label="Zoom out">−</button><button data-act="reset" title="Home" aria-label="Home">${svg('aim')}</button><button data-act="pause"></button><div class="map-pan" title="Move view left or right"><div class="map-pan-axis"><button type="button" class="map-pan-step" data-act="pan-left" title="Move view left" aria-label="Move view left"><svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6H2.5M5.5 3 2.5 6l3 3"/></svg></button><button type="button" class="map-pan-step" data-act="pan-right" title="Move view right" aria-label="Move view right"><svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6h7M6.5 3l3 3-3 3"/></svg></button></div><input type="range" class="map-pan-slider" min="-100" max="100" value="0" step="0.5" aria-label="Move view left or right"></div></div>`;
}

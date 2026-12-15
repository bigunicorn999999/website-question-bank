const orbitPalettes={
 default:{name:'Default',stars:['#79baff','#e4a0ff','#ffc880'],planets:['#69dcff','#ff996c','#6ceac9','#b8a2ff','#ff8ac7']},
 mono:{name:'Black & white',stars:['#ffffff','#dddddd','#adadad'],planets:['#e6e6e6','#a6a6a6','#ffffff','#c2c2c2','#989898']},
 aurora:{name:'Aurora',stars:['#54ffc4','#73d4ff','#c2ff7d'],planets:['#73fada','#7ac3ff','#c1ff98','#46f3fd','#93ffa5']},
 solar:{name:'Solar flare',stars:['#ff9d52','#ff6153','#ffe284'],planets:['#ffe198','#ff725b','#ffb567','#ff927d','#ffcc48']},
 violet:{name:'Ultraviolet',stars:['#c29aff','#ff88de','#9586ff'],planets:['#b294ff','#ff8dc3','#e2acff','#918bff','#ff9bff']}
};
function mountOrbit(options){
 const controller=new AbortController(),{signal}=controller;
 const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal});
 const get=s=>document.querySelector(s);
 const body=document.body,home=get('#home-page');
 const layer=document.createElement('div');
 layer.id='cosmos';
 layer.innerHTML='<div id="map-bounds" aria-hidden="true"></div><canvas id="star-field" aria-label="Interactive universe. Choose a semester, course or review using the navigator."></canvas>';
 body.prepend(layer);
 const panel=document.createElement('div');panel.id='mission';
 const icons={
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20Z',
  date:'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2',
  list:'M3 5h18M3 12h18M3 19h18',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  aim:'M12 1v6m0 10v6M1 12h6m10 0h6M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8Z',
  back:'M20 12H4m7-7-7 7 7 7'
 };
 const svg=name=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
 panel.innerHTML=`<div class="flight-nav" id="orbit-navigation" role="navigation" aria-label="Orbit">
   <div class="flight-head">
   <button class="orbit-brand" data-act="overview"><svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="20" cy="20" r="11"/><ellipse cx="20" cy="20" rx="21" ry="6" transform="rotate(-38 20 20)"/><circle cx="33" cy="7" r="2.6" fill="currentColor"/></svg>ORBIT</button>
   <div class="pilot"><button data-act="overview">${svg('globe')} Universe</button><button data-act="planner">${svg('date')} Planner</button></div>
   </div>
   <div class="flight-track">
    <svg class="crescent-rim" viewBox="0 0 100 1000" preserveAspectRatio="none" fill="none" aria-hidden="true">
     <defs><linearGradient id="crescent-light" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="currentColor" stop-opacity="0"/><stop offset=".2" stop-color="currentColor" stop-opacity=".65"/>
      <stop offset=".5" stop-color="currentColor"/><stop offset=".8" stop-color="currentColor" stop-opacity=".65"/>
      <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
     </linearGradient></defs>
     <path d="M74 0 Q-30 500 74 1000" stroke="url(#crescent-light)" vector-effect="non-scaling-stroke"/>
     <path d="M74 0 Q-30 500 74 1000 Q-55 500 74 0" fill="url(#crescent-light)" opacity=".12"/>
    </svg>
    <div class="scroll-map" aria-label="Solar systems"></div>
   </div>
   <button class="jump-resume" data-act="resume"></button>
  </div>
  <button class="nav-control" data-act="nav" aria-label="Toggle navigation" aria-controls="orbit-navigation">${svg('list')}</button>
  <div class="route-path"></div>
  <div class="map-hud">
   <div class="map-actions"><button data-act="plus" title="Zoom in" aria-label="Zoom in">+</button><button data-act="minus" title="Zoom out" aria-label="Zoom out">−</button><button data-act="reset" title="Recenter" aria-label="Recenter">${svg('aim')}</button><button data-act="pause"></button></div>
   <div class="instruction">Drag to rotate · Scroll to zoom · Shift-drag to pan</div>
   <div class="telemetrics"></div>
  </div>`;
 body.append(panel);
 const ui=s=>panel.querySelector(s);
 const canvas=get('#star-field');
 const flat=[];
 const systems=[firstSemesterSubjects,secondSemesterSubjects,[['Daily Integrals · Daily',['easy','medium']]]].map((subjects,i)=>{
  const system={name:['Semester I','Semester II','Daily Integrals'][i],children:[],key:flat.length};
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
 const narrow=matchMedia('(max-width: 820px)');
 let plan=options.inPlanner,reading=!body.classList.contains('home-view');
 const originalSidebar=body.classList.contains('sidebar-collapsed');
 const esc=escapeHtml;
 const scroll=ui('.scroll-map');
 const crescent=createCrescentNav(scroll,systems,flat,signal);
 const curved=()=>options.sidebar==='crescent';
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
  ui('.telemetrics').innerHTML=`<div><small>Reviewed</small><strong>${count} <em>/ ${questions.length}</em></strong><i><b style="width:${ratio}%"></b></i></div>
   <div><small>Saved</small><strong>${saved}</strong></div>
   <div><small>Study streak</small><strong>${streak} <em>day${streak===1?'':'s'}</em></strong></div>
   <button data-act="planner"><small>Next exam</small><strong>${next?esc(next.exam.title):'Add an exam'} ${svg('arrow')}</strong>${next?'<em>'+esc(daysBadgeText(next.daysLeft))+'</em>':''}</button>`;
  ui('.jump-resume').innerHTML=`<small>${res?.review?'Continue studying':'Start practice'} ${svg('arrow')}</small><span>${esc(reviewDisplayTitle(res?.review||'easy'))}</span>`;
 }
 function directory(focus){
  if(!data)return;
  for(const n of flat)if(n.id)n.name=data.reviews.find(r=>r.id===n.id)?.title||n.id;
  const trail=focus?.parent?[focus.parent,focus]:focus?[focus]:[];
  const crumb=(n)=>`<button data-node="${n.key}">${esc(n.name)}</button>`;
  ui('.route-path').innerHTML=plan?`<button data-act="overview">${svg('back')} Universe</button> / Planner`:
   `<button data-act="overview">Universe</button>${trail.map(n=>' / '+crumb(n)).join('')}`;
  if(curved()){
   crescent.render(focus);
   hud();
   return;
  }
  const oldScroll=scroll.scrollTop;
  scroll.innerHTML=systems.map(s=>`<section><button class="sys-title" style="--orb:${s.color}" data-node="${s.key}" aria-pressed="${trail.includes(s)}"><i></i>${s.name}<span>${s.children.filter(n=>!n.empty).length}</span></button>
   ${s.children.map(p=>`<button class="planet-row" data-node="${p.key}" aria-pressed="${focus===p}" style="--orb:${p.color}" ${p.empty?'disabled':''}>
    <i></i><span>${esc(p.empty?p.code:p.name)}<small>${p.empty?'Coming soon':p.code===p.name?'Daily Integrals':esc(p.code)}</small></span>
   </button>${focus===p?`<div class="moons">${p.children.map((m,j)=>`<button data-node="${m.key}"><small>${String(j+1).padStart(2,'0')}</small>${esc(m.name)}</button>`).join('')}</div>`:''}`).join('')}</section>`).join('');
  scroll.scrollTop=oldScroll;
  if(focus){
   const active=ui('.scroll-map [data-node="'+focus.key+'"]');
   if(active)scroll.scrollTop+=active.getBoundingClientRect().top-scroll.getBoundingClientRect().top-48;
  }
  hud();
 }
 const universe=createUniverse(canvas,systems,select,directory,signal,get('#map-bounds'));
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
  for(const k of ['--ice','--theme-accent','--tint','--sky-filter'])style.removeProperty(k);
 }
 function sync(){
  body.classList.toggle('orbit-crescent',curved());
  for(const button of panel.querySelectorAll('.pilot button')){
   button.setAttribute('aria-pressed',String(plan===(button.dataset.act==='planner')));
  }
  let palette;
  if(options.palette==='custom'&&options.customColors){
   const cc=options.customColors;
   palette={
    stars:[cc.star,shiftHex(cc.star,45),shiftHex(cc.star,-45)],
    planets:[cc.planet,cc.accent,shiftHex(cc.planet,50),shiftHex(cc.accent,-45),shiftHex(cc.planet,-55)]
   };
   const style=document.documentElement.style;
   style.setProperty('--ice',cc.accent);
   style.setProperty('--theme-accent',cc.accent);
   style.setProperty('--tint',hexToRgb(cc.accent).join(' '));
   style.setProperty('--sky-filter',`hue-rotate(${Math.round(hexHueDeg(cc.accent)-215)}deg) saturate(1.3)`);
  }else{
   clearCustomPaletteVars();
   palette=orbitPalettes[options.palette]||orbitPalettes.default;
  }
  document.documentElement.dataset.orbitPalette=options.palette||'default';
  systems.forEach((s,i)=>{
   s.color=palette.stars[i];
   s.children.forEach((planet,j)=>{
    planet.color=palette.planets[j%palette.planets.length];
    planet.children.forEach((moon,k)=>moon.color=palette.planets[k%palette.planets.length]);
   });
  });
  reading=!body.classList.contains('home-view');
  if(reading)plan=false;
  body.classList.toggle('orbit-plan',plan);
  body.dataset.immersion=options.immersion;
  body.classList.toggle('space-off',reading&&options.immersion==='off');
  const stop=ui('[data-act=pause]');
  stop.title=options.paused?'Resume motion':'Pause motion';stop.setAttribute('aria-label',stop.title);
  stop.innerHTML=svg(options.paused?'play':'pause');
  universe.update(reading?options.immersion:plan?'subtle':'map',options.paused);
  if(!reading)directory(universe.current);
 }
 function mapView(){
  if(reading)showHome();
  plan=false;sync();
 }
 function select(node,fromTree=false){
  if(node?.empty)return;
  if(node?.id){
   setReview(node.id);setSidebar(true,false);window.scrollTo(0,0);sync();return;
  }
  mapView();universe.fly(node);
  if(narrow.matches&&!fromTree)setNav(false);
 }
 function run(action){
  switch(action){
   case 'overview':select(null);break;
   case 'planner':if(reading)showHome();plan=true;sync();setNav(!narrow.matches);window.scrollTo(0,0);break;
   case 'nav':setNav(!body.classList.contains('orbit-nav'));break;
   case 'plus':universe.zoom(1.32);break;
   case 'minus':universe.zoom(.76);break;
   case 'reset':universe.fly(universe.current);break;
   case 'pause':get('#pause-space').click();break;
   case 'resume':
    if(plannerState.resume?.review){
     current=plannerState.resume.questionId||'';
     restoreStudySession(plannerState.resume);
    }
    else setReview('easy');
    setSidebar(true,false);sync();break;
  }
 }
 listen(panel,'click',e=>{
  const button=e.target.closest('button');if(!button||!data)return;
  if(button.dataset.node!==undefined){
   const node=flat[+button.dataset.node];
   if(curved()&&scroll.contains(button)&&!node.id){
    if(crescent.toggle(node))select(node,true);
   }else select(node);
  }else run(button.dataset.act);
 });
 listen(document,'keydown',e=>{
  if(get('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'&&!reading){
   if(narrow.matches&&body.classList.contains('orbit-nav'))setNav(false);
   else if(plan)run('overview');else select(universe.current?.parent);
  }
  if(!reading&&!plan&&['+','=','-'].includes(e.key))run(e.key==='-'?'minus':'plus');
 });
 listen(narrow,'change',()=>setNav(!narrow.matches));
 listen(document,'orbit-options',e=>{
  const changed=options.sidebar!==e.detail.sidebar;
  options=e.detail;
  if(changed)crescent.reset();
  sync();
 });
 const changes=new MutationObserver(()=>{
  const active=!body.classList.contains('home-view');
  if(active!==reading){if(active)setSidebar(true,false);sync()}
 });
 changes.observe(body,{attributes:true,attributeFilter:['class']});
 const refresh=new MutationObserver(()=>{if(!reading)directory(universe.current)});
 refresh.observe(home,{childList:true});
 const tools=get('#practice-tools');
 const fold=document.createElement('details');fold.className='orbit-tools';
 fold.innerHTML='<summary>Session settings</summary>';tools.before(fold);fold.append(tools);
 function reflect(){fold.hidden=tools.hidden;if(!get('#end-practice-round').hidden)fold.open=true}
 const mirror=new MutationObserver(reflect);mirror.observe(tools,{attributes:true,subtree:true,attributeFilter:['hidden']});reflect();
 const back=document.createElement('button');back.className='back-space';
 back.innerHTML=svg('back')+' Return to orbit';
 back.onclick=()=>{
  const planet=flat.find(n=>n.id===review)?.parent;
  select(planet||null);
 };
 get('.hero').before(back);
 const heading=get('.list-heading');
 const controlsBar=get('.controls');
 const focusBtn=document.createElement('button');
 focusBtn.type='button';
 focusBtn.id='orbit-focus-btn';
 focusBtn.className='orbit-focus-btn';
 focusBtn.textContent='Focus';
 focusBtn.setAttribute('aria-pressed','false');
 const shuffleAnchor=get('#reshuffle')||get('#shuffle');
 if(shuffleAnchor?.after)shuffleAnchor.after(focusBtn);
 else controlsBar?.append(focusBtn);
 const pager=document.createElement('div');pager.className='orbit-pages';
 pager.innerHTML='<button type="button" aria-label="Previous question">←</button><output></output>';
 heading.append(pager);
 const cardNext=document.createElement('button');
 cardNext.type='button';
 cardNext.className='orbit-card-next';
 cardNext.innerHTML='Next question <span aria-hidden="true">→</span>';
 let focused=false,current='';
 const [prev]=pager.querySelectorAll('button');
 function pages(step=0){
  const cards=Array.from(get('#list').querySelectorAll('article.card[data-id]'));
  focusBtn.hidden=!cards.length||tab==='guides'||tab==='answers';
  pager.hidden=!cards.length||!focused;
  const i=Math.max(0,Math.min(cards.length-1,Math.max(0,cards.findIndex(c=>c.dataset.id===current))+step));
  current=cards[i]?.dataset.id||'';
  cards.forEach((c,j)=>c.classList.toggle('orbit-hidden',focused&&i!==j));
  focusBtn.setAttribute('aria-pressed',String(focused));
  focusBtn.classList.toggle('active',focused);
  const out=pager.querySelector('output');
  prev.hidden=out.hidden=!focused;
  out.textContent=(i+1)+' / '+cards.length;prev.disabled=!i;
  cardNext.hidden=!focused||!cards.length;
  cardNext.disabled=i>=cards.length-1;
  const activeCard=cards[i];
  if(focused&&activeCard){
   const slot=activeCard.querySelector('.card-bottom')||activeCard;
   if(cardNext.parentElement!==slot)slot.append(cardNext);
  }else if(cardNext.parentElement){
   cardNext.remove();
  }
  if(step&&current)recordResumeSnapshot(current);
 }
 focusBtn.onclick=()=>{focused=!focused;pages()};
 prev.onclick=()=>pages(-1);
 cardNext.onclick=()=>pages(1);
 const redraw=new MutationObserver(()=>pages());redraw.observe(get('#list'),{childList:true});pages();
 setNav(!narrow.matches);if(reading)setSidebar(true,false);sync();
 return ()=>{
  controller.abort();[changes,refresh,mirror,redraw].forEach(o=>o.disconnect());
  document.querySelectorAll('.orbit-hidden').forEach(c=>c.classList.remove('orbit-hidden'));
  clearCustomPaletteVars();
  fold.replaceWith(tools);[layer,panel,back,pager,focusBtn,cardNext].forEach(el=>el.remove());
  body.classList.remove('orbit-nav','orbit-plan','space-off','orbit-crescent');delete body.dataset.immersion;
  delete document.documentElement.dataset.orbitPalette;
  if(reading)setSidebar(originalSidebar,false);
 };
}

function createCrescentNav(scroll,systems,flat,signal){
 const expanded=new Set([systems[0].key]);
 let rows=[],lastFocus,frame=0,active=false;
 const byKey=new Map();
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
  offsets.forEach((y,i)=>{
   if(y===null||y< -80||y>height+80)return;
   const t=Math.max(-1,Math.min(1,2*y/height-1));
   rows[i].style.setProperty('--arc-x',(22+52*t*t).toFixed(2)+'px');
  });
 }
 function layout(){
  if(active&&!frame&&!signal.aborted)frame=requestAnimationFrame(position);
 }
 function reset(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;active=false;rows=[];lastFocus=undefined;byKey.clear();
 }
 const size=new ResizeObserver(layout);
 size.observe(scroll);
 scroll.addEventListener('scroll',layout,{passive:true,signal});
 signal.addEventListener('abort',()=>{reset();size.disconnect()},{once:true});

 function branch(n){
  const group=n.children?.length>0;
  const code=n.level===1&&n.name!==n.code?n.code:'';
  const detail=n.empty?'Coming soon':code;
  const name=n.empty?n.code:n.name;
  return `<button class="arc-item depth-${n.level}" data-node="${n.key}"
    ${group?`aria-controls="arc-group-${n.key}"`:''} ${n.empty?'disabled':''}>
    <i aria-hidden="true"></i>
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
  row.nextElementSibling.hidden=!open;
  row.nextElementSibling.inert=!open;
 }
 function toggle(node){
  if(expanded.has(node.key))expanded.delete(node.key);
  else expanded.add(node.key);
  disclose(node);
  layout();
  return expanded.has(node.key);
 }
 function render(focus){
  if(!active){
   active=true;
   scroll.innerHTML=systems.map(branch).join('');
   rows=Array.from(scroll.querySelectorAll('.arc-item'));
   rows.forEach(row=>byKey.set(nodeFor(row).key,row));
   scroll.scrollTop=0;
  }
  // Reveal a destination selected on the map without reopening manually
  // collapsed branches on palette, planner or progress updates.
  const changed=focus!==lastFocus;
  if(changed&&focus){
   expanded.add(focus.key);
   if(focus.parent)expanded.add(focus.parent.key);
  }
  lastFocus=focus;
  for(const row of rows){
   const n=nodeFor(row);
   row.style.setProperty('--orb',n.color);
   if(n.level<2)row.setAttribute('aria-pressed',String(n===focus||n===focus?.parent));
   disclose(n);
  }
  const selected=rowFor(focus);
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
 return {render,toggle,layout,reset};
}

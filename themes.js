// The theme owns only the presentation. The study engine and its DOM stay live.
(() => {
 const root=document.documentElement, picker=document.querySelector('#skin-options');
 const immersion=document.querySelector('#immersion'),pause=document.querySelector('#pause-space');
 const sidebar=document.querySelector('#orbit-sidebar');
 const layouts={classic:()=>()=>{},orbit:mountOrbit,shanshui:mountShanshui};
 function load(key,fallback){try{return localStorage.getItem('study-ui-'+key)||fallback}catch{return fallback}}
 function save(key,value){try{localStorage.setItem('study-ui-'+key,value)}catch{}}
 let palette=load('orbit-palette','default');
 if(!Object.hasOwn(orbitPalettes,palette))palette='default';
 const colors=document.createElement('div');
 colors.id='space-colors';
 colors.setAttribute('role','group');
 colors.setAttribute('aria-label','Orbit colors');
 colors.innerHTML='<strong>Orbit colors</strong>'+Object.entries(orbitPalettes).map(([key,p])=>
  `<button type="button" data-palette="${key}" aria-pressed="${key===palette}"><span aria-hidden="true">${p.stars.map(c=>`<i style="--sample:${c}"></i>`).join('')}</span>${p.name}</button>`
 ).join('');
 document.querySelector('#orbit-options').prepend(colors);
 sidebar.value=load('orbit-sidebar','original')==='crescent'?'crescent':'original';
 const settings=()=>({immersion:immersion.value,paused:pause.checked,palette,sidebar:sidebar.value});
 const notify=()=>document.dispatchEvent(new CustomEvent('orbit-options',{detail:settings()}));
 sidebar.onchange=()=>{
  save('orbit-sidebar',sidebar.value);
  notify();
 };
 colors.onclick=e=>{
  const target=e.target.closest('[data-palette]');
  if(!target)return;
  palette=target.dataset.palette;
  save('orbit-palette',palette);
  colors.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));
  notify();
 };
 // The planner form can move between layouts before it has been submitted.
 function keepDraft(e){
  const key={'exam-title':'title','exam-date':'date','exam-time':'time','exam-review':'reviewId','exam-notes':'notes'}[e.target.id];
  if(key&&plannerFormState)plannerFormState[key]=e.target.value;
 }
 document.addEventListener('input',keepDraft);
 document.addEventListener('change',keepDraft);
 immersion.value=load('immersion','full');if(!immersion.value)immersion.value='full';
 pause.checked=load('pause','false')==='true';
 let remove=null,layout='';
 function change(next){
  if(next===layout||!Object.hasOwn(layouts,next))return;
  const isHome=document.body.classList.contains('home-view');
  const anchor=isHome?null:Array.from(document.querySelectorAll('#list article')).find(c=>c.getBoundingClientRect().bottom>0);
  const offset=anchor?.getBoundingClientRect().top;
  const inPlanner=isHome&&(document.body.classList.contains('orbit-plan')||document.querySelector('#home-page').dataset.room==='planner');
  remove?.();
  if(layout==='orbit')applyAppearance(document.querySelector('#appearance-mode').value);
  for(const id of ['orbit','shanshui'])document.getElementById('skin-'+id).media=id===next?'all':'not all';
  root.dataset.layout=next;
  if(next==='orbit')root.dataset.mode='dark';
  picker.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.skin===next)));
  document.querySelector('#orbit-options').hidden=next!=='orbit';
  if(isHome&&layout&&data)showHome();
  layout=next;save('layout',next);
  remove=layouts[next]({...settings(),inPlanner});
  if(inPlanner&&next==='classic')requestAnimationFrame(()=>document.querySelector('.home-planner-col')?.scrollIntoView({block:'start'}));
  if(anchor)requestAnimationFrame(()=>window.scrollBy(0,anchor.getBoundingClientRect().top-offset));
 }
 picker.addEventListener('click',e=>{const b=e.target.closest('[data-skin]');if(b)change(b.dataset.skin)});
 immersion.onchange=pause.onchange=()=>{
  save('immersion',immersion.value);save('pause',String(pause.checked));
  notify();
 };
 const preferred=load('layout',document.documentElement.dataset.preview||'classic');
 change(Object.hasOwn(layouts,preferred)?preferred:'classic');
})();

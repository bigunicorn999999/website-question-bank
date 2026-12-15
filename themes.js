// The theme owns only the presentation. The study engine and its DOM stay live.
(() => {
 const root=document.documentElement, picker=document.querySelector('#skin-options');
 const immersion=document.querySelector('#immersion'),pause=document.querySelector('#pause-space');
 const layouts={classic:()=>()=>{},orbit:mountOrbit,shanshui:mountShanshui};
 function load(key,fallback){try{return localStorage.getItem('study-ui-'+key)||fallback}catch{return fallback}}
 function save(key,value){try{localStorage.setItem('study-ui-'+key,value)}catch{}}
 const settings=()=>({immersion:immersion.value,paused:pause.checked});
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
  document.dispatchEvent(new CustomEvent('orbit-options',{detail:settings()}));
 };
 const preferred=load('layout',document.documentElement.dataset.preview||'classic');
 change(Object.hasOwn(layouts,preferred)?preferred:'classic');
})();

// The theme owns only the presentation. The study engine and its DOM stay live.
(() => {
 const root=document.documentElement, picker=document.querySelector('#skin-options');
 const immersion=document.querySelector('#immersion'),pause=document.querySelector('#pause-space');
 const sidebar=document.querySelector('#orbit-sidebar');
 const layouts={classic:()=>()=>{},orbit:mountOrbit,shanshui:mountShanshui};
 function load(key,fallback){try{return localStorage.getItem('study-ui-'+key)||fallback}catch{return fallback}}
 function save(key,value){try{localStorage.setItem('study-ui-'+key,value)}catch{}}
 let palette=load('orbit-palette','default');
 if(palette!=='custom'&&!Object.hasOwn(orbitPalettes,palette))palette='default';
 const defaultCustom={star:'#7ec8ff',planet:'#c09cff',accent:'#7ee8ff'};
 let customColors={...defaultCustom};
 try{
  const parsed=JSON.parse(localStorage.getItem('study-ui-orbit-custom')||'null');
  if(parsed&&typeof parsed==='object')customColors={...defaultCustom,...parsed};
 }catch{}
 const quickHues=['#79baff','#54ffc4','#ff9d52','#ff72a6','#c29aff','#ffe284','#73d4ff','#ff6153','#a3ff7a','#e6e6e6'];
 const colors=document.createElement('div');
 colors.id='space-colors';
 colors.setAttribute('role','group');
 colors.setAttribute('aria-label','Orbit colors');
 colors.innerHTML='<strong>Orbit colors</strong>'+Object.entries(orbitPalettes).map(([key,p])=>
  `<button type="button" data-palette="${key}" aria-pressed="${key===palette}"><span aria-hidden="true">${p.stars.map(c=>`<i style="--sample:${c}"></i>`).join('')}</span>${p.name}</button>`
 ).join('')+`<button type="button" data-palette="custom" aria-pressed="${palette==='custom'}"><span aria-hidden="true"><i style="--sample:${customColors.star}"></i><i style="--sample:${customColors.planet}"></i><i style="--sample:${customColors.accent}"></i></span>Custom</button>`+
 `<div id="orbit-custom-chart"${palette==='custom'?'':' hidden'}>
  <div class="custom-color-inputs">
   <label><span>Stars</span><input type="color" data-custom-key="star" value="${customColors.star}"></label>
   <label><span>Planets</span><input type="color" data-custom-key="planet" value="${customColors.planet}"></label>
   <label><span>Accent</span><input type="color" data-custom-key="accent" value="${customColors.accent}"></label>
  </div>
  <div class="custom-hue-swatches" role="group" aria-label="Quick accent swatches">
   ${quickHues.map(c=>`<button type="button" class="hue-swatch" data-swatch="${c}" style="--sample:${c}" title="${c}" aria-label="Pick color ${c}"></button>`).join('')}
  </div>
 </div>`;
 document.querySelector('#orbit-options').prepend(colors);
 const customChart=colors.querySelector('#orbit-custom-chart');
 const syncCustomSamples=()=>{
  const btn=colors.querySelector('[data-palette="custom"] span');
  if(btn)btn.innerHTML=`<i style="--sample:${customColors.star}"></i><i style="--sample:${customColors.planet}"></i><i style="--sample:${customColors.accent}"></i>`;
 };
 sidebar.value=load('orbit-sidebar','original')==='crescent'?'crescent':'original';
 const settings=()=>({immersion:immersion.value,paused:pause.checked,palette,sidebar:sidebar.value,customColors:{...customColors}});
 const notify=()=>document.dispatchEvent(new CustomEvent('orbit-options',{detail:settings()}));
 sidebar.onchange=()=>{
  save('orbit-sidebar',sidebar.value);
  notify();
 };
 colors.onclick=e=>{
  const swatch=e.target.closest('[data-swatch]');
  if(swatch){
   const hex=swatch.dataset.swatch;
   customColors.accent=hex;customColors.star=hex;
   colors.querySelectorAll('input[type="color"]').forEach(inp=>{if(inp.dataset.customKey==='accent'||inp.dataset.customKey==='star')inp.value=hex});
   try{localStorage.setItem('study-ui-orbit-custom',JSON.stringify(customColors))}catch{}
   syncCustomSamples();
   if(palette!=='custom'){
    palette='custom';save('orbit-palette','custom');
    colors.querySelectorAll('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette==='custom')));
    customChart.hidden=false;
   }
   notify();
   return;
  }
  const target=e.target.closest('[data-palette]');
  if(!target)return;
  palette=target.dataset.palette;
  save('orbit-palette',palette);
  colors.querySelectorAll('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));
  customChart.hidden=palette!=='custom';
  notify();
 };
 customChart.oninput=e=>{
  const inp=e.target.closest('[data-custom-key]');
  if(!inp)return;
  customColors[inp.dataset.customKey]=inp.value;
  try{localStorage.setItem('study-ui-orbit-custom',JSON.stringify(customColors))}catch{}
  syncCustomSamples();
  if(palette!=='custom'){
   palette='custom';save('orbit-palette','custom');
   colors.querySelectorAll('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette==='custom')));
   customChart.hidden=false;
  }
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

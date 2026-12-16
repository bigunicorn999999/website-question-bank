// The theme owns only the presentation. The study engine and its DOM stay live.
(() => {
 const root=document.documentElement, picker=document.querySelector('#skin-options');
 const immersion=document.querySelector('#immersion'),pause=document.querySelector('#pause-space');
 const sidebar=document.querySelector('#orbit-sidebar');
 const readingMode=document.querySelector('#orbit-reading');
 const backdrop=document.querySelector('#space-backdrop');
 const finish=document.querySelector('#orbit-finish');
 const glassRange=document.querySelector('#glass-strength'),glassOut=document.querySelector('#glass-pct');
 const layouts={classic:()=>()=>{},orbit:mountOrbit,shanshui:mountShanshui};
 function load(key,fallback){try{return localStorage.getItem('study-ui-'+key)||fallback}catch{return fallback}}
 function save(key,value){try{localStorage.setItem('study-ui-'+key,value)}catch{}}
 let palette=load('orbit-palette','default');
 if(palette!=='custom'&&!Object.hasOwn(orbitPalettes,palette))palette='default';
 const defaultCustom={star:'#7ec8ff',planet:'#c09cff',accent:'#7ee8ff',nebula:'#627dde'};
 let customColors={...defaultCustom};
 try{
  const parsed=JSON.parse(localStorage.getItem('study-ui-orbit-custom')||'null');
  for(const key of Object.keys(defaultCustom))if(/^#[0-9a-f]{6}$/i.test(parsed?.[key]))customColors[key]=parsed[key];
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
   <label><span>Nebula</span><input type="color" data-custom-key="nebula" value="${customColors.nebula}"></label>
  </div>
  <div class="custom-hue-swatches" role="group" aria-label="Quick accent swatches">
   ${quickHues.map(c=>`<button type="button" class="hue-swatch" data-swatch="${c}" style="--sample:${c}" title="${c}" aria-label="Pick color ${c}"></button>`).join('')}
  </div>
 </div>`;
 const figures=document.createElement('div');
 figures.id='orbit-figures';
 const names={total:'All-time galaxy',week:'Weekly black hole',first:'Semester I',second:'Semester II',daily:'Daily Integrals'};
 let excluded=[],galaxyColors=orbitGalaxyPalettes.ember.colors.slice();
 try{
  const saved=JSON.parse(load('orbit-figures','{}'));
  if(Array.isArray(saved.hidden))excluded=Object.keys(names).filter(id=>saved.hidden.includes(id));
  if(Array.isArray(saved.colors)&&saved.colors.length===3&&saved.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c)))galaxyColors=saved.colors;
 }catch{}
 figures.innerHTML=`<div role="group" aria-label="Visible figures" class="figure-list">
  <strong>Visible figures</strong>
  ${Object.entries(names).map(([id,name])=>`<label><input type="checkbox" data-figure="${id}" ${excluded.includes(id)?'':'checked'}>${name}</label>`).join('')}
 </div>
 <div role="group" aria-label="All-time galaxy colors" class="galaxy-colors">
  <strong>All-time galaxy colors</strong>
  ${Object.entries(orbitGalaxyPalettes).map(([key,p])=>`<button type="button" data-galaxy="${key}"><i aria-hidden="true" style="--dust:${p.colors[0]};--north:${p.colors[1]};--south:${p.colors[2]}"></i>${p.name}</button>`).join('')}
  <div class="galaxy-mix">
   ${['Cloud','Upper jet','Lower jet'].map((name,i)=>`<label><input type="color" data-jet="${i}" value="${galaxyColors[i]}">${name}</label>`).join('')}
  </div>
 </div>`;
 function paintChoices(){
  figures.querySelectorAll('[data-galaxy]').forEach(b=>{
   const match=orbitGalaxyPalettes[b.dataset.galaxy].colors.every((c,i)=>c===galaxyColors[i]);
   b.setAttribute('aria-pressed',String(match));
  });
  figures.querySelectorAll('[data-jet]').forEach(input=>input.value=galaxyColors[input.dataset.jet]);
 }
 function saveFigures(){
  save('orbit-figures',JSON.stringify({hidden:excluded,colors:galaxyColors}));
  paintChoices();notify();
 }
 figures.onclick=e=>{
  const b=e.target.closest('[data-galaxy]');
  if(!b)return;
  galaxyColors=orbitGalaxyPalettes[b.dataset.galaxy].colors.slice();
  saveFigures();
 };
 figures.oninput=e=>{
  const channel=e.target.dataset.jet;
  if(channel===undefined)return;
  galaxyColors[channel]=e.target.value;
  if(!previewFrame)previewFrame=requestAnimationFrame(()=>{
   previewFrame=0;
   document.dispatchEvent(new CustomEvent('orbit-options',{detail:{...settings(),preview:true}}));
  });
 };
 figures.onchange=e=>{
  const {figure,jet}=e.target.dataset;
  if(figure)excluded=Object.keys(names).filter(id=>id===figure?!e.target.checked:excluded.includes(id));
  if(jet!==undefined)galaxyColors[jet]=e.target.value;
  saveFigures();
 };
 paintChoices();
 document.querySelector('#orbit-options').prepend(colors,figures);
 const customChart=colors.querySelector('#orbit-custom-chart');
 const syncCustomSamples=()=>{
  const btn=colors.querySelector('[data-palette="custom"] span');
  if(btn)btn.innerHTML=`<i style="--sample:${customColors.star}"></i><i style="--sample:${customColors.planet}"></i><i style="--sample:${customColors.accent}"></i>`;
 };
 sidebar.value=load('orbit-sidebar','crescent')==='original'?'original':'crescent';
 const savedBackdrop=load('space-backdrop','plain-stars');
 if(backdrop){
  backdrop.value=savedBackdrop;
  if(!backdrop.value){
   backdrop.value='plain-stars';
   save('space-backdrop',backdrop.value);
  }
 }
 readingMode.value=load('orbit-reading','dark')==='light'?'light':'dark';
 readingMode.onchange=()=>{save('orbit-reading',readingMode.value);notify()};
 const settings=()=>({excluded:[...excluded],galaxyColors:[...galaxyColors],reading:readingMode.value,immersion:immersion.value,paused:pause.checked,palette,sidebar:sidebar.value,backdrop:backdrop?.value||'plain-stars',customColors:{...customColors}});
 let previewFrame=0;
 function notify(){
  if(previewFrame)cancelAnimationFrame(previewFrame);
  previewFrame=0;
  document.dispatchEvent(new CustomEvent('orbit-options',{detail:settings()}));
 }
 sidebar.onchange=()=>{
  save('orbit-sidebar',sidebar.value);
  notify();
 };
 function applyFinish(){
  if(!finish.value)finish.value='instrument';
  root.dataset.orbitFinish=finish.value;
  const glass=finish.value==='glass';
  glassRange.disabled=!glass;
  glassRange.parentElement.hidden=!glass;
 }
 function applyGlassStrength(val){
  const parsed=val===''||val===null?NaN:Number(val);
  const clamped=Math.max(0,Math.min(100,Number.isFinite(parsed)?parsed:65));
  if(glassRange)glassRange.value=String(clamped);
  if(glassOut)glassOut.textContent=clamped+'%';
  root.style.setProperty('--glass-strength',(clamped/100).toFixed(2));
 }
 applyGlassStrength(load('glass-strength','65'));
 finish.value=load('orbit-finish','instrument');
 finish.onchange=()=>{
  applyFinish();
  save('orbit-finish',finish.value);
 };
 if(glassRange){
  glassRange.oninput=()=>{
   applyGlassStrength(glassRange.value);
   save('glass-strength',glassRange.value);
  };
 }
 function saveColors(){
  save('orbit-custom',JSON.stringify(customColors));
  syncCustomSamples();
 }
 function activate(key){
  palette=key;
  save('orbit-palette',key);
  colors.querySelectorAll('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette===key)));
  customChart.hidden=palette!=='custom';
  notify();
 }
 colors.onclick=e=>{
  const swatch=e.target.closest('[data-swatch]');
  if(swatch){
   customColors.accent=swatch.dataset.swatch;
   customChart.querySelector('[data-custom-key="accent"]').value=customColors.accent;
   saveColors();activate('custom');return;
  }
  const target=e.target.closest('[data-palette]');
  if(target)activate(target.dataset.palette);
 };
 customChart.oninput=e=>{
  const key=e.target.dataset.customKey;
  if(!Object.hasOwn(defaultCustom,key))return;
  customColors[key]=e.target.value;
  if(!previewFrame)previewFrame=requestAnimationFrame(()=>{
   previewFrame=0;
   syncCustomSamples();
   document.dispatchEvent(new CustomEvent('orbit-options',{detail:{...settings(),preview:true}}));
  });
 };
 customChart.onchange=saveColors;
 // The planner form can move between layouts before it has been submitted.
 function keepDraft(e){
  const key={'exam-title':'title','exam-date':'date','exam-time':'time','exam-review':'reviewId','exam-notes':'notes'}[e.target.id];
  if(key&&plannerFormState)plannerFormState[key]=e.target.value;
 }
 document.addEventListener('input',keepDraft);
 document.addEventListener('change',keepDraft);
 immersion.value=load('immersion','subtle');if(!immersion.value)immersion.value='subtle';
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
  if(next==='orbit')applyFinish();
  else delete root.dataset.orbitFinish;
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
 if(backdrop){
  backdrop.onchange=()=>{
   save('space-backdrop',backdrop.value);
   notify();
  };
 }
 const preferred=load('layout',document.documentElement.dataset.preview||'classic');
 change(Object.hasOwn(layouts,preferred)?preferred:'classic');
})();

// The theme owns only the presentation. The study engine and its DOM stay live.
(() => {
 const root=document.documentElement, picker=document.querySelector('#skin-options');
 const immersion=document.querySelector('#immersion'),pause=document.querySelector('#pause-space');
 const sidebar=document.querySelector('#orbit-sidebar');
 const readingMode=document.querySelector('#orbit-reading');
 const backdrop=document.querySelector('#space-backdrop');
 const finish=document.querySelector('#orbit-finish');
 const glassRange=document.querySelector('#glass-strength'),glassOut=document.querySelector('#glass-pct');
 const readingGroup=document.querySelector('#orbit-reading-fieldset');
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
 readingMode.value=load('orbit-reading','light')==='dark'?'dark':'light';
 const syncImmersion=()=>{immersion.disabled=readingMode.value==='light'};
 syncImmersion();
 readingMode.onchange=()=>{syncImmersion();save('orbit-reading',readingMode.value);notify()};
 let pausedState=load('pause','false')==='true';
 const isPaused=()=>pause?!!pause.checked:pausedState;
 const settings=()=>({excluded:[...excluded],galaxyColors:[...galaxyColors],reading:readingMode.value,immersion:immersion.value,paused:isPaused(),palette,sidebar:sidebar.value,backdrop:backdrop?.value||'plain-stars',customColors:{...customColors}});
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
  const glass=['glass','liquid'].includes(finish.value);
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
  save('orbit-finish',finish.value);notify();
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
 if(pause)pause.checked=pausedState;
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
  if(readingGroup)readingGroup.hidden=next!=='orbit';
  if(isHome&&layout&&data)showHome();
  layout=next;save('layout',next);
  if(window.orbitAtlasBoot)document.dispatchEvent(new Event('atlas-bank-layout'));
  remove=layouts[next]({...settings(),inPlanner});
  if(inPlanner&&next==='classic')requestAnimationFrame(()=>document.querySelector('.home-planner-col')?.scrollIntoView({block:'start'}));
  if(anchor)requestAnimationFrame(()=>window.scrollBy(0,anchor.getBoundingClientRect().top-offset));
 }
 picker.addEventListener('click',e=>{const b=e.target.closest('[data-skin]');if(b)change(b.dataset.skin)});
 const togglePause=()=>{
  pausedState=!isPaused();
  if(pause)pause.checked=pausedState;
  save('pause',String(pausedState));
  notify();
 };
 immersion.onchange=()=>{
  save('immersion',immersion.value);
  notify();
 };
 if(pause)pause.onchange=()=>{
  pausedState=!!pause.checked;
  save('pause',String(pausedState));
  notify();
 };
 document.addEventListener('orbit-pause-toggle',togglePause);
 if(backdrop){
  backdrop.onchange=()=>{
   save('space-backdrop',backdrop.value);
   notify();
  };
 }
 function enhanceSettingsDropdowns(){
  const dlg=document.querySelector?.('#settings-dialog');
  const selects=dlg?.querySelectorAll?.('select');
  if(!selects?.length)return;
  const openMenus=[];
  const closeAll=except=>{
   for(const item of openMenus)if(item!==except)item.setOpen(false);
  };
  for(const select of selects){
   if(typeof select.after!=='function'||!select.options?.length||select.dataset.enhanced==='1')continue;
   select.dataset.enhanced='1';
   select.classList.add('native-select-hidden');
   select.tabIndex=-1;
   select.setAttribute('aria-hidden','true');
   const wrap=document.createElement('div');
   wrap.className='ui-select';
   wrap.dataset.for=select.id||'';
   const trigger=document.createElement('button');
   trigger.type='button';
   trigger.className='ui-select-trigger';
   trigger.setAttribute('aria-haspopup','listbox');
   trigger.setAttribute('aria-expanded','false');
   const caption=select.getAttribute('aria-label')||select.labels?.[0]?.textContent.trim()||select.id;
   trigger.setAttribute('aria-controls',select.id+'-menu');
   const labelSpan=document.createElement('span');
   labelSpan.className='ui-select-label';
   const chev=document.createElement('span');
   chev.className='ui-select-chevron';
   chev.setAttribute('aria-hidden','true');
   chev.innerHTML='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>';
   trigger.append(labelSpan,chev);
   const panel=document.createElement('div');
   panel.className='ui-select-panel';
   panel.inert=true;
   const list=document.createElement('div');
   list.className='ui-select-menu';
   list.id=select.id+'-menu';
   list.setAttribute('aria-label',caption);
   list.setAttribute('role','listbox');
   const buttons=Array.from(select.options).map(opt=>{
    const item=document.createElement('button');
    item.type='button';
    item.className='ui-select-opt';
    item.setAttribute('role','option');
    item.tabIndex=-1;
    item.dataset.value=opt.value;
    item.textContent=opt.textContent;
    item.onclick=()=>{
     if(select.value!==opt.value){
      select.value=opt.value;
      select.dispatchEvent(new Event('input',{bubbles:true}));
      select.dispatchEvent(new Event('change',{bubbles:true}));
     }else sync();
     setOpen(false);
     trigger.focus();
    };
    list.append(item);
    return item;
   });
   panel.append(list);
   wrap.append(trigger,panel);
   select.after(wrap);
   const sync=()=>{
    const active=Array.from(select.options).find(o=>o.value===select.value)||select.options[0];
    labelSpan.textContent=active?active.textContent:'';
    trigger.setAttribute('aria-label',caption+', '+labelSpan.textContent);
    trigger.disabled=!!select.disabled;
    if(select.disabled)setOpen(false);
    wrap.classList.toggle('is-disabled',!!select.disabled);
    buttons.forEach(b=>b.setAttribute('aria-selected',String(b.dataset.value===select.value)));
   };
   const setOpen=open=>{
    if(open)closeAll(ctrl);
    const next=!!open&&!select.disabled;
    wrap.classList.toggle('is-open',next);
    trigger.setAttribute('aria-expanded',String(next));
    panel.inert=!next;
   };
   const ctrl={wrap,setOpen,sync};
   openMenus.push(ctrl);
   trigger.onclick=()=>setOpen(!wrap.classList.contains('is-open'));
   wrap.addEventListener('keydown',e=>{
    const open=wrap.classList.contains('is-open');
    if(e.key==='Escape'&&open){
     e.preventDefault();e.stopPropagation();setOpen(false);trigger.focus();return;
    }
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(!open)setOpen(true);
    let i=buttons.indexOf(e.target);
    if(e.key==='Home')i=0;
    else if(e.key==='End')i=buttons.length-1;
    else if(i<0)i=select.selectedIndex;
    else i+=e.key==='ArrowDown'?1:-1;
    buttons[Math.max(0,Math.min(buttons.length-1,i))].focus();
   });
   wrap.addEventListener('focusout',e=>{
    if(e.relatedTarget&&!wrap.contains(e.relatedTarget))setOpen(false);
   });
   select.addEventListener('change',sync);
   if(typeof MutationObserver==='function'){
    new MutationObserver(sync).observe(select,{attributes:true,attributeFilter:['disabled']});
   }
   if(select.id&&dlg){
    const lbl=dlg.querySelector(`label[for="${select.id}"]`);
    if(lbl)lbl.onclick=e=>{e.preventDefault();trigger.focus();setOpen(!wrap.classList.contains('is-open'))};
   }
   sync();
  }
  document.addEventListener('click',e=>{
   if(!e.target?.closest?.('.ui-select')&&!e.target?.closest?.('label[for]'))closeAll(null);
  });
  dlg?.addEventListener?.('close',()=>closeAll(null));
 }
 // Apply shared Orbit preferences through the normal theme controls in the opt-in workspace.
 if(window.orbitAtlasBoot)document.addEventListener('atlas-appearance',({detail:p})=>{
   const choice=[...backdrop.options].some(o=>o.value===p.sky);
   if(choice){backdrop.value=p.sky;save('space-backdrop',p.sky)}
   if([...finish.options].some(o=>o.value===p.finish)){finish.value=p.finish;save('orbit-finish',p.finish);applyFinish()}
   for(const field of ['accent','nebula','planet','star'])if(/^#[0-9a-f]{6}$/i.test(p[field]))customColors[field]=p[field];
   saveColors();
   for(const input of customChart.querySelectorAll('[data-custom-key]'))input.value=customColors[input.dataset.customKey];
   pausedState=!p.motion;
   if(pause)pause.checked=pausedState;
   save('pause',String(pausedState));
   activate(p.palette==='custom'||Object.hasOwn(orbitPalettes,p.palette)?p.palette:'default');
   if(Object.hasOwn(layouts,p.layout)&&layout!==p.layout)change(p.layout)
 });
 const preferred=load('layout',document.documentElement.dataset.preview||'classic');
 change(Object.hasOwn(layouts,preferred)?preferred:'classic');
 enhanceSettingsDropdowns();
})();

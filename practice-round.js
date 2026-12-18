// Keep the native selects as the source of truth for the study engine.
(()=>{
 const tools=document.getElementById('practice-tools');
 const pickers=[];
 for(const select of tools.querySelectorAll('.round-picker select')){
  const box=select.parentElement,caption=box.querySelector('label');
  const button=document.createElement('button'),panel=document.createElement('div'),menu=document.createElement('div');
  button.type='button';
  button.id=select.id+'-trigger';
  button.className='round-trigger';
  caption.htmlFor=button.id;
  panel.id=select.id+'-panel';
  panel.className='round-options';
  button.setAttribute('aria-controls',panel.id);
  panel.append(menu);
  const open=value=>{
   box.classList.toggle('expanded',value);
   button.setAttribute('aria-expanded',String(value));
   panel.inert=!value;
  };
  open(false);
  pickers.push({box,open});
  const options=document.createElement('div');
  options.className='round-presets';
  menu.append(options);
  let slider,readout;
  const sync=()=>{
   button.textContent=select.selectedOptions[0].textContent;
   button.setAttribute('aria-label',caption.textContent+', '+button.textContent);
   for(const b of options.children)b.setAttribute('aria-pressed',String(b.value===select.value));
   if(slider){
    if(+select.value)slider.value=select.value;
    readout.textContent=slider.value+'m';
    slider.setAttribute('aria-valuetext',slider.value+' minutes');
   }
  };
  for(const option of select.options){
   const b=document.createElement('button');
   b.type='button';b.textContent=option.text;b.value=option.value;
   b.onclick=()=>{
    select.value=option.value;sync();open(false);button.focus({preventScroll:true});
   };
   options.append(b);
  }
  if(select.id==='round-time'){
   const fine=document.createElement('div');
   fine.className='round-fine';
   readout=document.createElement('output');
   slider=document.createElement('input');
   slider.type='range';slider.min=1;slider.max=180;slider.value=30;
   slider.setAttribute('aria-label','Custom minutes');
   const custom=new Option('Custom','custom');
   select.add(custom);
   const choose=()=>{
    const n=slider.value;
    if(!Array.from(options.children).some(b=>b.value===n)){
     custom.value=n;custom.textContent=n+' min';
    }
    select.value=n;sync();
   };
   slider.oninput=choose;
   slider.onpointerdown=choose;
   fine.append(readout,slider);menu.append(fine);
  }
  select.hidden=true;
  box.append(button,panel);
  button.onclick=()=>{
   const next=panel.inert;
   for(const item of pickers)item.open(false);
   open(next);
  };
  box.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!panel.inert){e.stopPropagation();open(false);button.focus()}
   if(e.key==='ArrowDown'&&e.target===button){e.preventDefault();if(panel.inert)button.click();options.firstChild.focus()}
  });
  box.addEventListener('focusout',e=>{if(e.relatedTarget&&!box.contains(e.relatedTarget))open(false)});
  select.addEventListener('change',sync);sync();
 }
 document.addEventListener('pointerdown',e=>{
  for(const item of pickers)if(!item.box.contains(e.target))item.open(false);
 });
 const clock=document.createElement('button');
 clock.type='button';clock.id='round-clock';clock.hidden=true;
 clock.title='Show practice round controls';
 document.body.append(clock);
 clock.onclick=()=>{
  if(tools.hidden)return;
  document.querySelector('.orbit-tools-summary[aria-expanded=false]')?.click();
  tools.scrollIntoView({block:'center'});
 };
 let interval,deadline,ids;
 function stop(){
  clearInterval(interval);interval=null;ids=null;clock.hidden=true;
  clock.removeAttribute('data-warning');
 }
 function tick(){
  if(!ids)return;
  if(roundIds!==ids||testSubmitted||document.body.classList.contains('home-view'))return stop();
  const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  clock.hidden=tools.hidden;
  if(left<=60)clock.dataset.warning='true';
  const text=left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):"Time's up";
  if(clock.textContent!==text)clock.textContent=text;
  if(!left){
   clearInterval(interval);interval=null;
   clock.setAttribute('role','alert');
  }
 }
 globalThis.practiceClock={stop,start(active){
  stop();
  const minutes=Number(document.getElementById('round-time').value);
  if(!minutes)return;
  clock.removeAttribute('role');
  ids=active;deadline=Date.now()+minutes*60000;
  interval=setInterval(tick,500);tick();
 }};
 document.addEventListener('visibilitychange',tick);
 new MutationObserver(tick).observe(tools,{attributes:true,attributeFilter:['hidden']});
})();

// Shanshui — a reading room layered over the shared review and planner engine.
function mountShanshui({inPlanner=false}={}){
 const controller=new AbortController();
 const observers=[];
 function watch(fn){const observer=new MutationObserver(fn);observers.push(observer);return observer}
 const oldClose=document.querySelector('#sidebar-close').hidden;
 const one=(s,root=document)=>root.querySelector(s);
 const all=(s,root=document)=>Array.from(root.querySelectorAll(s));
 const home=one('#home-page');
 const paths={
  library:'M3 5q4-2 9 1 5-3 9-1v15q-4-2-9 1-5-3-9-1Z M12 6v15',
  saved:'M6 3h12v18l-6-4-6 4Z',
  planner:'M3 5h18v16H3Z M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2',
  search:'M16.5 16.5 22 22 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
  index:'M4 5h16M4 12h16M4 19h16',
  back:'M20 12H4m7-7-7 7 7 7'
 };
 const icon=key=>`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
 const rail=document.createElement('div');
 rail.id='ink-rail';rail.setAttribute('role','navigation');rail.setAttribute('aria-label','Study hall');
 rail.innerHTML=`<button class="chop" aria-label="Shanshui home" data-go="library"><span lang="zh">山<br>水</span></button>
  ${['library','saved','planner','search'].map(key=>`<button data-go="${key}">${icon(key)}${key[0].toUpperCase()+key.slice(1)}</button>`).join('')}
  <button id="balance" title="Switch paper and ink modes"><svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#f7efdc"/><path fill="#1a2320" d="M20 2a18 18 0 0 0 0 36 9 9 0 0 0 0-18 9 9 0 0 1 0-18"/><circle cx="20" cy="11" r="3.1" fill="#1a2320"/><circle cx="20" cy="29" r="3.1" fill="#f7efdc"/></svg><span></span></button>`;
 document.body.prepend(rail);
 const balance=one('#balance');
 function reflectMode(){
  const dark=document.documentElement.dataset.mode==='dark';
  one('span',balance).textContent=dark?'Paper':'Ink';
  balance.setAttribute('aria-label',dark?'Switch to paper mode':'Switch to ink mode');
 }
 watch(reflectMode).observe(document.documentElement,{attributes:true,attributeFilter:['data-mode']});
 reflectMode();balance.onclick=()=>applyAppearance(document.documentElement.dataset.mode==='dark'?'light':'dark');

 const modal=document.createElement('dialog');modal.id='scroll-dialog';
 modal.setAttribute('aria-labelledby','scroll-title');document.body.append(modal);
 modal.addEventListener('click',e=>{
  const box=modal.getBoundingClientRect();
  if(e.target.closest('[data-dismiss]')||e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();
  const link=e.target.closest('[data-open-review]');
  if(link){
   modal.close();
   const id=link.dataset.openReview;
   setReview(id);
   if(link.dataset.bookmarks)one('[data-tab="saved"]').click();
   setSidebar(true,false);window.scrollTo(0,0);
  }
 });
 const txt=escapeHtml;
 const ordinal=n=>String(n).padStart(2,'0');
 const labels=['微積分','化學','實驗','工程','政治','微分方程','積分'];
 let page=inPlanner?'planner':'library',semester=0;
 const courses=()=>[...firstSemesterSubjects,...secondSemesterSubjects,['Daily Integrals · Practice',['easy','medium']]].filter(([,ids])=>ids.length);
 const bookInfo=([name,ids])=>{
  const [title,code]=name.split(' · ');
  const questions=data.questions.filter(q=>ids.some(id=>inReview(q,id)));
  const done=questions.filter(q=>state[q.id]?.done).length;
  return {title,code,ids,done,total:questions.length};
 };
 function reviewLink(id,i,count){
  const r=data.reviews.find(r=>r.id===id);
  if(!r)return '';
  const title=id==='chem-final-epic'?'Final Review EPIC':r.title;
  const qs=data.questions.filter(q=>inReview(q,id));
  const status=count?count+' saved':qs.length?qs.filter(q=>state[q.id]?.done).length+' / '+qs.length:'Guide';
  return `<button data-open-review="${txt(id)}" ${count?'data-bookmarks="true"':''}><small>${ordinal(i+1)}</small><span>${txt(title)}</span><small>${status}</small><b aria-hidden="true">→</b></button>`;
 }
 function openScroll(title,subtitle,content){
  modal.innerHTML=`<button data-dismiss aria-label="Close">×</button><small>${txt(subtitle)}</small><h2 id="scroll-title">${txt(title)}</h2>${content}`;
  modal.showModal();modal.scrollTop=0;
 }
 function openBook(i){
  const {title,code,ids}=bookInfo(courses()[i]);
  openScroll(title,code,`<div class="chapters">${ids.map((id,j)=>reviewLink(id,j)).join('')}</div>`);
 }
 function search(){
  openScroll('Find a review','All courses',`<input type="search" autofocus placeholder="Course, code or review title" aria-label="Search reviews"><div class="chapters"></div>`);
  const input=one('input',modal);
  input.oninput=()=>{
   const words=input.value.trim().toLowerCase().split(/\s+/);
   const results=courses().map(([name,ids])=>{
    const found=ids.filter(id=>words.every(w=>(name+' '+reviewDisplayTitle(id)).toLowerCase().includes(w)));
    return found.length?`<h3>${txt(name)}</h3>${found.map((id,i)=>reviewLink(id,i)).join('')}`:'';
   }).join('');
   one('.chapters',modal).innerHTML=results||'<p>No matches. Try a course code or chapter number.</p>';
  };
  input.oninput();input.focus();
 }
 function bookmarks(){
  const groups=courses().map(([name,ids])=>{
   const set=ids.map(id=>[id,data.questions.filter(q=>inReview(q,id)&&state[q.id]?.saved).length]).filter(([,n])=>n);
   return set.length?`<h3>${txt(name)}</h3>${set.map(([id,n],i)=>reviewLink(id,i,n)).join('')}`:'';
  }).join('');
  return groups||'<p class="no-marks">Choose ☆ Save on a question to keep it here.</p>';
 }
 function binding(){
  return '<span class="binding" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
 }
 function books(){
  const shelf=one('.shelf',home);if(!shelf)return;
  const start=firstSemesterSubjects.length;
  shelf.innerHTML=courses().map((entry,i)=>{
   if((i<start?0:i===courses().length-1?2:1)!==semester)return '';
   const {title,code,ids,total,done}=bookInfo(entry);
   return `<button class="volume v${i}" data-book="${i}" aria-haspopup="dialog">
    <span class="cover">${binding()}<span class="slip" lang="zh" aria-hidden="true">${labels[i]||'書'}</span>
    <span class="volume-meta"><small>${txt(code)}</small><strong>${txt(title)}</strong></span></span>
    <span class="book-note"><span>${ids.length} ${ids.length===1?'review':'reviews'}</span><span>${total?done+' / '+total:'Guide'}</span></span>
    <span class="read-line"><i style="width:${total?100*done/total:0}%"></i></span>
   </button>`;
  }).join('');
  all('[data-term]',home).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.term===semester)));
 }
 function selectPage(){
  home.dataset.room=page;
  all('[data-go]',rail).forEach(b=>b.toggleAttribute('data-current',b.dataset.go===page&&!b.classList.contains('chop')));
  if(page==='saved')one('.kept',home).innerHTML=bookmarks();
 }
 function assemble(){
  const shell=one('.home-shell',home);
  if(!shell||one('.panorama',shell))return;
  const planner=one('.home-planner-col',shell);
  const resume=plannerState.resume;
  const next=getNextExam(localDateKey());
  const streak=computeStreakStats(localDateKey()).streak;
  const nextLine=next?txt(next.exam.title)+' · '+txt(daysBadgeText(next.daysLeft)):streak+' day'+(streak===1?'':'s')+' studied in a row';
  shell.innerHTML=`<div class="room-library">
    <section class="panorama">
     <div class="inscription">
      <div class="series"><span lang="zh">山 水</span> Shanshui</div>
      <h1>Study Hall</h1>
      ${resume?.review?`<p>${txt(reviewDisplayTitle(resume.review))}</p><button class="seal-action" data-continue-study="1">Continue studying <span>→</span></button>`:`<button class="seal-action" data-book="${courses().length-1}">Daily Integrals <span>→</span></button>`}
     </div>
    </section>
    <div class="collection">
     <div class="shelf-top"><h2>Bookshelf</h2>
     <div class="terms">${['Semester I','Semester II','Daily Integrals'].map((t,i)=>`<button data-term="${i}">${t}</button>`).join('')}</div>
     <button class="exam-line" data-planner>${icon('planner')}<span>${nextLine}</span></button></div>
     <div class="shelf"></div>
    </div>
   </div>
   <section class="room-saved"><div class="small-landscape"><h1>Saved questions</h1></div><div class="chapters kept"></div></section>
   <section class="room-planner"><div class="small-landscape"><h1>Study planner</h1></div></section>`;
  one('.room-planner',shell).append(planner);
  books();selectPage();
 }
 watch(assemble).observe(home,{childList:true});
 if(typeof data!=='undefined'&&data)assemble();
 function visit(dest){
  if(!data)return;
  if(dest==='search'){search();return}
  page=dest;
  if(!document.body.classList.contains('home-view')){showHome();assemble()}
  selectPage();window.scrollTo(0,0);
 }
 rail.onclick=e=>{const b=e.target.closest('[data-go]');if(b)visit(b.dataset.go)};
 home.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-term')){semester=+b.dataset.term;books()}
  if(b.hasAttribute('data-book'))openBook(+b.dataset.book);
  if(b.hasAttribute('data-planner'))visit('planner');
  if(b.hasAttribute('data-open-review')){
   setReview(b.dataset.openReview);one('[data-tab="saved"]').click();
   setSidebar(true,false);window.scrollTo(0,0);
  }
  if(b.matches('[data-continue-study],[data-exam-study]'))setSidebar(true,false);
 },{signal:controller.signal});
 const hero=one('.hero');
 const bar=document.createElement('div');bar.className='reading-bar';
 bar.innerHTML=`<button data-return>${icon('back')} Bookshelf</button><button data-outline>${icon('index')} Contents</button>`;
 hero.before(bar);
 one('[data-return]',bar).onclick=()=>visit('library');
 const outline=one('[data-outline]',bar);
 outline.setAttribute('aria-controls','sidebar');
 const updateOutline=()=>outline.setAttribute('aria-expanded',String(!document.body.classList.contains('sidebar-collapsed')));
 watch(updateOutline).observe(document.body,{attributes:true,attributeFilter:['class']});
 updateOutline();
 outline.onclick=e=>{e.stopPropagation();setSidebar(!document.body.classList.contains('sidebar-collapsed'),false)};
 one('#sidebar-close').hidden=false;
 const session=one('#practice-tools');
 const sessionFold=document.createElement('details');sessionFold.className='session-fold';
 sessionFold.innerHTML='<summary>Practice &amp; test options</summary>';
 session.before(sessionFold);sessionFold.append(session);
 const sessionState=()=>{
  sessionFold.hidden=session.hidden;
  if(!one('#end-practice-round').hidden)sessionFold.open=true;
 };
 watch(sessionState).observe(session,{subtree:true,attributes:true,attributeFilter:['hidden']});sessionState();
 const list=one('#list');
 const jump=document.createElement('select');jump.className='leaf-index';jump.setAttribute('aria-label','Jump to a question');
 one('.list-heading').append(jump);
 function leaves(){
  const cards=all('article[data-id]',list);jump.hidden=cards.length<2;
  jump.replaceChildren(new Option('Jump to question…',''));
  cards.forEach((card,i)=>jump.add(new Option((state[card.dataset.id]?.done?'✓ ':'')+'Question '+(i+1),String(i))));
 }
 jump.onchange=()=>{
  if(!jump.value)return;
  const card=all('article[data-id]',list)[Number(jump.value)];
  if(card){card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:'start'});recordResumeSnapshot(card.dataset.id)}
  jump.value='';
 };
 watch(leaves).observe(list,{childList:true});leaves();
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!one('dialog[open]')&&!document.body.classList.contains('sidebar-collapsed'))setSidebar(true,false);
 },{signal:controller.signal});
 return ()=>{
  controller.abort();
  observers.forEach(o=>o.disconnect());
  sessionFold.replaceWith(session);
  for(const el of [rail,modal,bar,jump])el.remove();
  delete home.dataset.room;
  one('#sidebar-close').hidden=oldClose;
 };
}

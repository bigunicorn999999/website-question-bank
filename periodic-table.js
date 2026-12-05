// Static reference cells: searching only highlights and reveals matching entries.
const periodicSearch=document.querySelector('#element-search');
const periodicCells=[...document.querySelectorAll('.periodic-cell')];
const elementDetail=document.querySelector('#element-detail');
let selectedCell=null;

function elementCategory(z){
 if([2,10,18,36,54,86,118].includes(z))return 'Noble gas';
 if([9,17,35,53,85,117].includes(z))return 'Halogen';
 if([1,6,7,8,15,16,34].includes(z))return 'Nonmetal';
 if([5,14,32,33,51,52].includes(z))return 'Metalloid';
 if([3,11,19,37,55,87].includes(z))return 'Alkali metal';
 if([4,12,20,38,56,88].includes(z))return 'Alkaline earth';
 if(z>=57&&z<=71)return 'Lanthanide';
 if(z>=89&&z<=103)return 'Actinide';
 if([13,31,49,50,81,82,83,84,113,114,115,116].includes(z))return 'Post-transition metal';
 return 'Transition metal';
}

function elementLocation(cell){
 const row=cell.closest('tr');
 const period=row?.querySelector('th')?.textContent.trim()||'';
 if(period==='La-Lu')return 'Period 6 · Lanthanide';
 if(period==='Ac-Lr')return 'Period 7 · Actinide';
 const tds=[...row.querySelectorAll('td')];
 const group=tds.indexOf(cell)+1;
 return `Period ${period} · Group ${group}`;
}

function clearElementSelection(){
 if(selectedCell){selectedCell.classList.remove('element-selected');selectedCell.setAttribute('aria-pressed','false');selectedCell=null}
 if(elementDetail){elementDetail.hidden=true;elementDetail.innerHTML=''}
}

function selectElement(cell){
 if(!elementDetail||!cell)return;
 if(selectedCell===cell){clearElementSelection();return}
 clearElementSelection();
 selectedCell=cell;
 cell.classList.add('element-selected');
 cell.setAttribute('aria-pressed','true');
 const z=Number(cell.dataset.number);
 const symbol=cell.querySelector('.element-symbol')?.textContent||'';
 const name=cell.querySelector('.element-name')?.textContent||'';
 const weight=cell.querySelector('.element-weight')?.textContent||'';
 const category=elementCategory(z);
 const location=elementLocation(cell);
 elementDetail.innerHTML=`<div class="element-detail-top"><span class="element-detail-z">Z = ${z}</span><span class="element-detail-cat">${category}</span><button type="button" class="element-detail-close" aria-label="Close element details">×</button></div><div class="element-detail-main"><div class="element-detail-symbol">${symbol}</div><div class="element-detail-meta"><strong class="element-detail-name">${name}</strong><span class="element-detail-mass">Molar mass: <b>${weight} g/mol</b></span><span class="element-detail-pos">${location}</span></div></div>`;
 elementDetail.hidden=false;
 elementDetail.querySelector('.element-detail-close')?.addEventListener('click',clearElementSelection);
}

for(const cell of periodicCells){
 cell.tabIndex=0;
 cell.setAttribute('role','button');
 cell.setAttribute('aria-pressed','false');
 cell.addEventListener('click',()=>selectElement(cell));
 cell.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectElement(cell)}});
}

periodicSearch.addEventListener('input',()=>{
 const query=periodicSearch.value.trim().toLowerCase(),cells=periodicCells;
 const exact=cells.filter(c=>c.dataset.symbol===query);
 const matches=query?cells.filter(c=>/^\d+$/.test(query)?Number(c.dataset.number)===Number(query):exact.length?c.dataset.symbol===query:c.dataset.name.includes(query)):[];
 const found=new Set(matches);for(const c of cells)c.classList.toggle('element-match',found.has(c));
 document.querySelector('#element-result').textContent=!query?'118 elements':matches.length?matches.slice(0,5).map(c=>`${c.querySelector('.element-name').textContent} (${c.querySelector('.element-symbol').textContent}, ${c.dataset.number})`).join(' · ')+(matches.length>5?` · ${matches.length} matches`:''):'No matching element';
 if(matches.length===1)matches[0].scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
});

const periodicReference=document.querySelector('#periodic-reference');
document.querySelectorAll('#periodic-container details').forEach(panel=>panel.addEventListener('toggle',()=>document.body.classList.toggle('periodic-open',!!document.querySelector('#periodic-container details[open]')&&!document.querySelector('#periodic-container').hidden)));

// Close controls and Escape return focus to the corresponding reference tab.
function closeReference(panel){panel.open=false;panel.querySelector('summary').focus()}
document.querySelectorAll('.reference-close').forEach(button=>button.addEventListener('click',()=>closeReference(button.closest('details'))));
document.addEventListener('keydown',event=>{if(event.key==='Escape'){const panel=document.querySelector('#periodic-container details[open]');if(panel){event.preventDefault();closeReference(panel)}}});

const finalFormulaPreview=document.querySelector('#final-formula-preview');
if(finalFormulaPreview&&typeof katex!=='undefined'){
 for(const formula of finalFormulaPreview.querySelectorAll('[data-formula-tex]')){
  katex.render(formula.dataset.formulaTex,formula,{displayMode:formula.tagName==='DIV',throwOnError:false});
 }
}
const formulaPages=document.querySelector('.formula-page-controls');
formulaPages?.addEventListener('click',event=>{
 const button=event.target.closest('[data-formula-page]');
 if(!button||button.getAttribute('aria-pressed')==='true')return;
 const page=button.dataset.formulaPage;
 for(const option of formulaPages.querySelectorAll('[data-formula-page]')){
  option.setAttribute('aria-pressed',String(option===button));
 }
 for(const sheet of finalFormulaPreview.querySelectorAll('[data-formula-sheet-page]')){
  sheet.hidden=sheet.dataset.formulaSheetPage!==page;
 }
 finalFormulaPreview.scrollTop=0;
});

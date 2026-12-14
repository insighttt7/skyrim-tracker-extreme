/* filters */
const QUEST_FILTERS=[{k:'all',l:'All'},{k:'done',l:'Done'},{k:'not',l:'Not done'},{k:'opt',l:'Optional'},{k:'alt',l:'Alternative line'}];
const SIMPLE_FILTERS=[{k:'all',l:'All'},{k:'done',l:'Done'},{k:'not',l:'Not done'}];
const FILTER_CONFIG={
  skyrim:QUEST_FILTERS,dawnguard:QUEST_FILTERS,
  dragonborn:QUEST_FILTERS,
  subquests:SIMPLE_FILTERS,
  bosses:SIMPLE_FILTERS,
  treasures:SIMPLE_FILTERS,
  enchanting:[{k:'all',l:'All'},{k:'done',l:'Learned'},{k:'not',l:'Not learned'}],
  collectibles:[{k:'all',l:'All'},{k:'done',l:'Obtained'},{k:'not',l:'Not obtained'}],
  spells:[{k:'all',l:'All'},{k:'done',l:'Obtained'},{k:'not',l:'Not obtained'},{k:'opt',l:'Optional'},{k:'alt',l:'Alternative line'}],
  shouts:[{k:'all',l:'All'},{k:'done',l:'Learned'},{k:'not',l:'Not learned'}],
  locations:[{k:'all',l:'All'},{k:'discovered',l:'Discovered'},{k:'notdiscovered',l:'Not discovered'},{k:'alt',l:'Alternative line'}],
  reagents:[{k:'all',l:'All'},{k:'done',l:'Discovered'},{k:'not',l:'Not discovered'}],
  perks:[{k:'all',l:'All'},{k:'done',l:'Obtained'},{k:'not',l:'Not obtained'},{k:'opt',l:'Optional'}],
  books:[{k:'all',l:'All'},{k:'done',l:'Obtained'},{k:'not',l:'Not obtained'}],
  stats:[{k:'all',l:'All'}]
};

const TAB_KEY='skyrim-tracker-tab';
// the status filter last chosen on each tab, remembered
const FILTER_KEY='skyrim-tracker-filters';
function readFilters(){try{return JSON.parse(localStorage.getItem(FILTER_KEY)||'{}')||{}}catch(e){return {}}}
function saveFilter(panel,key){const f=readFilters();if(key==='all')delete f[panel];else f[panel]=key;try{localStorage.setItem(FILTER_KEY,JSON.stringify(f))}catch(e){}}
let currentFilter='all';
let currentSearch='';
// search covers every tab; clicking a result group opens that tab with the text kept
let globalSearch=false;
/* hidden panels, opened from the Skyrim tab */
const HIDDEN_PANELS=['subquests','bosses','treasures'];
const HIDDEN_LABELS={subquests:'Townsfolk Requests',bosses:'Hidden Bosses',treasures:'Treasures'};
const SEARCH_ORDER=['dawnguard','skyrim','subquests','bosses','treasures','dragonborn','enchanting','reagents','spells','shouts','locations','perks','collectibles','books'];
const GLOBAL_FILTERS=[{k:'all',l:'All'},{k:'done',l:'Done'},{k:'not',l:'Not done'}];
const GLOBAL_DONE=['done','discovered'], GLOBAL_NOT=['not','notdiscovered','failed'];
const filtersEl=document.getElementById('filters');
const searchInput=document.getElementById('search');
const searchBox=document.getElementById('searchBox');

function filterConfig(panelName){
  if(globalSearch) return GLOBAL_FILTERS;
  const base=FILTER_CONFIG[panelName]||QUEST_FILTERS;
  if(!['skyrim','dawnguard','dragonborn'].includes(panelName)){
    const p=document.querySelector('.panel[data-panel="'+panelName+'"]');
    return !base.some(f=>f.k==='alt')&&p?.querySelector('.chip.alt')?base.concat({k:'alt',l:'Alternative line'}):base;
  }
  // Failed and Mark pills only when the tab has such rows
  const panel=document.querySelector('.panel[data-panel="'+panelName+'"]');
  const c=base.slice();
  if(panel.querySelector('.chip[data-status="failed"]')) c.push({k:'failed',l:'Failed'});
  if(panel.querySelector('.q[data-mark]')) c.push({k:'mark',l:'Mark'});
  return c;
}
function buildFilters(panelName){
  const config=filterConfig(panelName);
  // an absent preference means all, even after a filtered global search
  const want=globalSearch?currentFilter:readFilters()[panelName];
  currentFilter=config.some(f=>f.k===want)?want:'all';
  filtersEl.innerHTML='';
  config.forEach(f=>{
    const b=document.createElement('button');
    b.className='fbtn'+(f.k===currentFilter?' active':'');
    b.dataset.filter=f.k;
    b.innerHTML='<span class="lbl"></span><span class="cnt"></span>';
    b.querySelector('.lbl').textContent=f.l;
    b.addEventListener('click',()=>{
      currentFilter=f.k;
      if(!globalSearch) saveFilter(panelName,f.k);
      filtersEl.querySelectorAll('.fbtn').forEach(x=>x.classList.toggle('active',x.dataset.filter===f.k));
      applyAllFilters();
    });
    filtersEl.appendChild(b);
  });
}

function rowStatuses(q){
  const st=[...q.querySelectorAll('.chip[data-role="status"]')].map(c=>c.dataset.status);
  if(q.dataset.mark){ st.push('mark'); if(st.includes('mark')&&!isMarkDone(q)&&!st.includes('alt')) st.push('not'); }
  return st;
}
function statusMatches(statuses,key){
  if(key==='all') return true;
  if(globalSearch){
    if(key==='done') return statuses.some(s=>GLOBAL_DONE.includes(s));
    if(key==='not') return statuses.some(s=>GLOBAL_NOT.includes(s));
  }
  return statuses.includes(key);
}
const HL_ROWS=new Set();
function clearHighlight(el){
  if(el.dataset.raw!==undefined){el.innerHTML=el.dataset.raw;delete el.dataset.raw}
}
function highlight(el,v){
  if(el.dataset.raw===undefined) el.dataset.raw=el.innerHTML; else el.innerHTML=el.dataset.raw;
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  const nodes=[];let n;while((n=walker.nextNode()))nodes.push(n);
  nodes.forEach(t=>{
    const low=t.nodeValue.toLowerCase();let i=low.indexOf(v);if(i<0)return;
    const frag=document.createDocumentFragment();let last=0;
    while(i>=0){
      if(i>last) frag.appendChild(document.createTextNode(t.nodeValue.slice(last,i)));
      const m=document.createElement('mark');m.className='hl';m.textContent=t.nodeValue.slice(i,i+v.length);frag.appendChild(m);
      last=i+v.length;i=low.indexOf(v,last);
    }
    if(last<t.nodeValue.length) frag.appendChild(document.createTextNode(t.nodeValue.slice(last)));
    t.parentNode.replaceChild(frag,t);
  });
}
function applyAllFilters(){
  const activePanel=document.querySelector('.panel.active');
  if(!activePanel)return;
  const panelName=activePanel.dataset.panel;
  const v=currentSearch.trim().toLowerCase();
  document.body.classList.toggle('searching',globalSearch);
  document.querySelectorAll('.tab,.pill,.icon-pill').forEach(x=>{
    if(x.dataset.tab) x.classList.toggle('active',!globalSearch&&(x.dataset.tab===panelName||(HIDDEN_PANELS.includes(panelName)&&x.dataset.tab==='skyrim')));
  });
  const scope=globalSearch?SEARCH_ORDER.map(n=>document.querySelector('.panel[data-panel="'+n+'"]')).filter(Boolean):[activePanel];
  const config=filterConfig(panelName);
  const counts={};config.forEach(f=>counts[f.k]=0);
  let total=0,groups=0;
  HL_ROWS.forEach(el=>clearHighlight(el));HL_ROWS.clear();
  scope.forEach(panel=>{
    let n=0;
    panel.querySelectorAll('.q').forEach(q=>{
      const nameEl=q.querySelector('.q-n');
      const idEl=q.querySelector('.q-id');
      const name=nameEl?nameEl.textContent.toLowerCase():'';
      const id=idEl?idEl.textContent.toLowerCase():'';
      // with a language on, the English name is found too
      const en=(q.dataset.en||'').toLowerCase();
      const matchSearch=!v||name.includes(v)||id.includes(v)||en.includes(v);
      const statuses=rowStatuses(q);
      if(matchSearch) config.forEach(f=>{if(statusMatches(statuses,f.k))counts[f.k]++});
      const show=matchSearch&&statusMatches(statuses,currentFilter);
      q.classList.toggle('hidden',!show);
      if(show){
        n++;
        if(v){[nameEl,idEl].forEach(el=>{if(el&&el.textContent.toLowerCase().includes(v)){highlight(el,v);HL_ROWS.add(el)}})}
      }
    });
    [...panel.querySelectorAll('.cat')].reverse().forEach(cat=>{
      cat.classList.toggle('hidden',!cat.querySelector('.q:not(.hidden)'));
    });
    panel.querySelectorAll('.sec').forEach(sec=>{
      sec.classList.toggle('search-empty',globalSearch&&!sec.querySelector('.q:not(.hidden)'));
      // empty sections hide with a filter or search on (Townsfolk Requests keeps its heading)
      sec.classList.toggle('filter-empty',!globalSearch&&(currentFilter!=='all'||!!v)&&!HIDDEN_PANELS.includes(panel.dataset.panel)&&!sec.querySelector('.q:not(.hidden)'));
    });
    const badge=panel.querySelector(':scope > .res-h .n');if(badge)badge.textContent=n;
    panel.classList.toggle('search-hit',globalSearch&&n>0);
    if(n){total+=n;groups++}
  });
  filtersEl.querySelectorAll('.fbtn').forEach(b=>{const c=b.querySelector('.cnt');if(c)c.textContent=counts[b.dataset.filter]??0});
  const empty=document.getElementById('emptyState');
  if(!empty) return; // not built yet (first call during start-up)
  empty.classList.toggle('show',total===0);
  const q=currentSearch.trim();
  document.getElementById('emptyText').innerHTML=q?'No entries match <b></b>':'No entries match the selected filter';
  if(q) document.querySelector('#emptyText b').textContent='\u201c'+q+'\u201d';
  document.getElementById('emptyClear').style.display=q?'':'none';
  const sum=document.getElementById('resSum');
  sum.classList.toggle('has',globalSearch&&total>0);
  sum.innerHTML=globalSearch&&total?('Found <b>'+total+'</b> in <b>'+groups+'</b> '+(groups===1?'tab':'tabs')):'';
}


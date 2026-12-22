/* filters */
const QUEST_FILTERS=[{k:'all',l:'All'},{k:'done',l:'Done'},{k:'not',l:'Not done'},{k:'opt',l:'Optional'},{k:'alt',l:'Alternative line'}];
const SIMPLE_FILTERS=[{k:'all',l:'All'},{k:'done',l:'Done'},{k:'not',l:'Not done'}];
const FILTER_CONFIG:Dict<Filter[]>={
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
  ingredients:[{k:'all',l:'All'},{k:'done',l:'Discovered'},{k:'not',l:'Not discovered'}],
  perks:[{k:'all',l:'All'},{k:'done',l:'Obtained'},{k:'not',l:'Not obtained'},{k:'opt',l:'Optional'}],
  books:[{k:'all',l:'All'},{k:'done',l:'Obtained'},{k:'not',l:'Not obtained'}],
  stats:[{k:'all',l:'All'}]
};

const TAB_KEY='skyrim-tracker-tab';
// the status filter last chosen on each tab, remembered
const FILTER_KEY='skyrim-tracker-filters';
function readFilters(){
  try{
    const filters=JSON.parse(localStorage.getItem(FILTER_KEY)||'{}');
    if(!filters||typeof filters!=='object'||Array.isArray(filters)) return {};
    // 2.2.0 stored the ingredients filter under reagents
    if('reagents' in filters){
      filters.ingredients??=filters.reagents;
      delete filters.reagents;
    }
    return filters;
  }catch(e){return {}}
}
function saveFilter(panel:string,key:string){const f=readFilters();if(key==='all')delete f[panel];else f[panel]=key;try{localStorage.setItem(FILTER_KEY,JSON.stringify(f))}catch(e){}}
let currentFilter='all';
let currentSearch='';
// search covers every tab; clicking a result group opens that tab with the text kept
let globalSearch=false;
/* hidden panels, opened from the skyrim tab */
const HIDDEN_PANELS=['subquests','bosses','treasures'];
const HIDDEN_LABELS:Dict<string>={subquests:'Townsfolk Requests',bosses:'Hidden Bosses',treasures:'Treasures'};
const SEARCH_ORDER=['dawnguard','skyrim','subquests','bosses','treasures','dragonborn','enchanting','ingredients','spells','shouts','locations','perks','collectibles','books'];
const GLOBAL_FILTERS=[{k:'all',l:'All'},{k:'done',l:'Done'},{k:'not',l:'Not done'}];
const GLOBAL_DONE=['done','discovered'], GLOBAL_NOT=['not','notdiscovered','failed'];
const filtersEl=required(document.getElementById('filters'));
const searchInput=(document.getElementById('search') as HTMLInputElement);
const searchBox=required(document.getElementById('searchBox'));

function filterConfig(panelName:string){
  if(globalSearch) return GLOBAL_FILTERS;
  const base=FILTER_CONFIG[panelName]||QUEST_FILTERS;
  if(!['skyrim','dawnguard','dragonborn'].includes(panelName)){
    const p=document.querySelector<HTMLElement>('.panel[data-panel="'+panelName+'"]');
    return !base.some(f=>f.k==='alt')&&p?.querySelector<HTMLElement>('.chip.alt')?base.concat({k:'alt',l:'Alternative line'}):base;
  }
  // failed and mark pills only when the tab has such rows
  const panel=required(document.querySelector<HTMLElement>('.panel[data-panel="'+panelName+'"]'));
  const c=base.slice();
  if(panel.querySelector<HTMLElement>('.chip[data-status="failed"]')) c.push({k:'failed',l:'Failed'});
  if(panel.querySelector<HTMLElement>('.q[data-mark]')) c.push({k:'mark',l:'Mark'});
  return c;
}
function selectFilter(panelName:string,key:string){
  currentFilter=key;
  if(!globalSearch)saveFilter(panelName,key);
  filtersEl.querySelectorAll<HTMLElement>('.fbtn').forEach(b=>b.classList.toggle('active',attr(b,'filter')===key));
  applyAllFilters();
}
function buildFilters(panelName:string){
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
    required(b.querySelector<HTMLElement>('.lbl')).textContent=f.l;
    b.addEventListener('click',()=>selectFilter(panelName,f.k));
    filtersEl.appendChild(b);
  });
}

function rowStatuses(q:HTMLElement){
  const st=[...q.querySelectorAll<HTMLElement>('.chip[data-role="status"]')].map(c=>c.dataset.status||'');
  if(q.dataset.mark){ st.push('mark'); if(st.includes('mark')&&!isMarkDone(q)&&!st.includes('alt')) st.push('not'); }
  return st;
}
function statusMatches(statuses:string[],key:string){
  if(key==='all') return true;
  if(globalSearch){
    if(key==='done') return statuses.some(s=>GLOBAL_DONE.includes(s));
    if(key==='not') return statuses.some(s=>GLOBAL_NOT.includes(s));
  }
  return statuses.includes(key);
}
const HL_ROWS=new Set<HTMLElement>();
function clearHighlight(el:HTMLElement){
  if(el.dataset.raw!==undefined){el.innerHTML=el.dataset.raw;delete el.dataset.raw}
}
function highlight(el:HTMLElement,v:string){
  if(el.dataset.raw===undefined) el.dataset.raw=el.innerHTML; else el.innerHTML=el.dataset.raw;
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  const nodes=[];let n;while((n=walker.nextNode()))nodes.push(n);
  nodes.forEach(t=>{
    if(!t.nodeValue||!t.parentNode)return;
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
  const activePanel=document.querySelector<HTMLElement>('.panel.active');
  if(!activePanel)return;
  const panelName=attr(activePanel,'panel');
  const v=currentSearch.trim().toLowerCase();
  const matches=TrackerSearch.query(v);
  document.body.classList.toggle('searching',globalSearch);
  document.querySelectorAll<HTMLElement>('.tab,.pill,.icon-pill').forEach(x=>{
    if(x.dataset.tab) x.classList.toggle('active',!globalSearch&&(x.dataset.tab===panelName||(HIDDEN_PANELS.includes(panelName)&&x.dataset.tab==='skyrim')));
  });
  const scope=globalSearch?SEARCH_ORDER.map(n=>document.querySelector<HTMLElement>('.panel[data-panel="'+n+'"]')).filter(p=>p!==null):[activePanel];
  const config=filterConfig(panelName);
  const counts:Dict<number>={};config.forEach(f=>counts[f.k]=0);
  let total=0,groups=0;
  HL_ROWS.forEach(el=>clearHighlight(el));HL_ROWS.clear();
  scope.forEach(panel=>{
    let n=0;
    panel.querySelectorAll<HTMLElement>('.q').forEach(q=>{
      const matchSearch=matches(q);
      const statuses=rowStatuses(q);
      if(matchSearch) config.forEach(f=>{if(statusMatches(statuses,f.k))counts[f.k]++});
      const show=matchSearch&&statusMatches(statuses,currentFilter);
      q.classList.toggle('hidden',!show);
      if(show){
        n++;
        if(v){[q.querySelector<HTMLElement>('.q-n'),q.querySelector<HTMLElement>('.q-id')].forEach(el=>{if(el&&el.textContent.toLowerCase().includes(v)){highlight(el,v);HL_ROWS.add(el)}})}
      }
    });
    [...panel.querySelectorAll<HTMLElement>('.cat')].reverse().forEach(cat=>{
      cat.classList.toggle('hidden',!cat.querySelector<HTMLElement>('.q:not(.hidden)'));
    });
    panel.querySelectorAll<HTMLElement>('.sec').forEach(sec=>{
      sec.classList.toggle('search-empty',globalSearch&&!sec.querySelector<HTMLElement>('.q:not(.hidden)'));
      // empty sections hide with a filter or search on (townsfolk requests keeps its heading)
      sec.classList.toggle('filter-empty',!globalSearch&&(currentFilter!=='all'||!!v)&&!HIDDEN_PANELS.includes(attr(panel,'panel'))&&!sec.querySelector<HTMLElement>('.q:not(.hidden)'));
    });
    const badge=panel.querySelector<HTMLElement>(':scope > .res-h .n');if(badge)badge.textContent=String(n);
    panel.classList.toggle('search-hit',globalSearch&&n>0);
    if(n){total+=n;groups++}
  });
  filtersEl.querySelectorAll<HTMLElement>('.fbtn').forEach(b=>{const c=b.querySelector<HTMLElement>('.cnt');if(c)c.textContent=String(counts[attr(b,'filter')]??0)});
  const empty=document.getElementById('emptyState');
  if(!empty) return; // not built yet (first call during start-up)
  empty.classList.toggle('show',total===0);
  const q=currentSearch.trim();
  required(document.getElementById('emptyText')).innerHTML=q?'No entries match <b></b>':'No entries match the selected filter';
  if(q) required(document.querySelector<HTMLElement>('#emptyText b')).textContent='\u201c'+q+'\u201d';
  required(document.getElementById('emptyClear')).style.display=q?'':'none';
  const sum=required(document.getElementById('resSum'));
  sum.classList.toggle('has',globalSearch&&total>0);
  sum.innerHTML=globalSearch&&total?('Found <b>'+total+'</b> in <b>'+groups+'</b> '+(groups===1?'tab':'tabs')):'';
  document.dispatchEvent(new Event('filtersapplied'));
}


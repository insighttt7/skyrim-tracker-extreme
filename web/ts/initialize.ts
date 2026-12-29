/* choose .ess button: fixed width, file-loaded state */
const chooseBtn=required(document.getElementById('chooseBtn'));
const essInput=(document.getElementById('essInput') as HTMLInputElement);
// width of the button with its default label, measured on a hidden copy
function lockChooseWidth(){
  const probe=chooseBtn.cloneNode(true) as HTMLElement;
  probe.removeAttribute('id');
  probe.querySelectorAll<HTMLElement>('[id]').forEach(e=>e.removeAttribute('id'));
  probe.classList.remove('has-file');
  required(probe.querySelector<HTMLElement>('.choose-label')).textContent='Choose .ess file';
  probe.style.cssText='position:absolute;visibility:hidden;width:auto;flex:none;left:0;top:0';
  required(chooseBtn.parentNode).appendChild(probe);
  const w=Math.ceil(probe.getBoundingClientRect().width/(probe.currentCSSZoom||1));
  probe.remove();
  chooseBtn.style.setProperty('--choose-w',w+'px');
}
lockChooseWidth();
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(lockChooseWidth);
essInput.addEventListener('change',()=>{
  const f=essInput.files&&essInput.files[0];
  if(!f)return TrackerLoader.cancel();
  essInput.value=''; // allow picking the same file again
  TrackerLoader.pick(f);
});

function scrollToEdge(edge:'top'|'bottom'){
  const gap=()=>document.documentElement.scrollHeight-window.scrollY-innerHeight;
  const bottom=edge==='bottom';
  if(bottom?gap()<=2:window.scrollY<=0)return;
  const controller=new AbortController();
  const {signal}=controller;
  let timer=0,tries=0;
  function cancel(){
    controller.abort();
    clearTimeout(timer);
  }
  for(const event of ['pointerdown','keydown','click']){
    window.addEventListener(event,cancel,{capture:true,passive:true,signal});
  }
  window.addEventListener('wheel',()=>{
    cancel();
    window.scrollTo({top:window.scrollY,behavior:'instant'});
  },{capture:true,passive:true,signal});
  // offscreen blocks can change the page height as they come into view
  const go=(behavior:ScrollBehavior)=>window.scrollTo({top:bottom?document.documentElement.scrollHeight:0,behavior});
  function fix(){
    if(gap()<=2||tries++>=5)return cancel();
    go('auto');
    timer=setTimeout(fix,120);
  }
  if('onscrollend' in window){
    timer=setTimeout(cancel,3000);
    window.addEventListener('scrollend',()=>{
      if(!bottom)return cancel();
      clearTimeout(timer);
      timer=setTimeout(fix,30);
    },{once:true,signal});
  }else timer=setTimeout(bottom?fix:cancel,900);
  go(scrollBehavior());
}
required(document.getElementById('scrollTopBtn')).addEventListener('click',()=>scrollToEdge('top'));
required(document.getElementById('scrollBottomBtn')).addEventListener('click',()=>scrollToEdge('bottom'));

/* search results, sticky header and tabs */
function initializeTracker(){
  const wrap=required(required(document.querySelector<HTMLElement>('.panel')).parentElement);
  // search results in tab order (hidden panels right after skyrim)
  const firstHidden=document.createComment('panels');
  wrap.insertBefore(firstHidden,document.querySelector<HTMLElement>('.panel'));
  SEARCH_ORDER.forEach(n=>{const p=document.querySelector<HTMLElement>('.panel[data-panel="'+n+'"]');if(p)wrap.insertBefore(p,firstHidden)});
  // result-group headers
  const label=(n:string)=>{if(HIDDEN_LABELS[n])return HIDDEN_LABELS[n];const t=document.querySelector<HTMLElement>('.tab[data-tab="'+n+'"],.pill[data-tab="'+n+'"]');return t?t.textContent.trim():n};
  SEARCH_ORDER.forEach(n=>{
    const p=document.querySelector<HTMLElement>('.panel[data-panel="'+n+'"]');if(!p)return;
    const r=document.createElement('div');r.className='res-h';r.title='Open '+label(n);
    r.innerHTML='<span class="nm"></span><span class="n">0</span><span class="go">open tab \u2192</span>';
    required(r.querySelector<HTMLElement>('.nm')).textContent=label(n);
    r.addEventListener('click',()=>{activateTab(n,{keepSearch:true});window.scrollTo({top:0,behavior:scrollBehavior()})});
    p.insertBefore(r,p.firstChild);
  });
  // summary + empty state, right above the panels
  const anchor=document.querySelector<HTMLElement>('.panel[data-panel="dawnguard"]');
  const sum=document.createElement('div');sum.className='res-sum';sum.id='resSum';wrap.insertBefore(sum,anchor);
  const em=document.createElement('div');em.className='empty';em.id='emptyState';
  em.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/><path d="m8.2 8.2 4.6 4.6m0-4.6-4.6 4.6"/></svg><div class="t">Nothing found</div><div class="s" id="emptyText"></div><button class="fbtn" data-filter="all" id="emptyClear" type="button">Clear search</button>';
  wrap.insertBefore(em,anchor);
  required(document.getElementById('emptyClear')).addEventListener('click',()=>{clearSearch();searchInput.focus()});

  // block progress bars, synced from the existing counters
  document.querySelectorAll<HTMLElement>('.cat-h .cat-m').forEach(m=>{
    const w=document.createElement('span');w.className='cat-prog';
    required(m.parentElement).insertBefore(w,m);
    w.innerHTML='<span class="pbar"><i></i></span>';w.appendChild(m);
  });
  const num=(el:HTMLElement|null)=>{const x=parseInt((el&&el.textContent)||'0',10);return isNaN(x)?0:x};
  function paint(bar:HTMLElement,d:number,t:number){
    const st=t===0||d>=t?'full':(d>0?'mid':'low');
    bar.className=bar.className.replace(/\s*\b(low|mid|full)\b/g,'')+' '+st;
    required(bar.querySelector<HTMLElement>(":scope > :first-child")).style.width=(t>0?Math.min(d/t,1)*100:100)+'%';
  }
  const dirty=new Set<HTMLElement>();let raf=0;
  function flush(){raf=0;dirty.forEach(m=>{
    if(m.classList.contains('cat-m')) paint(m.previousElementSibling as HTMLElement,num(m.querySelector<HTMLElement>('.done')),num(m.querySelector<HTMLElement>('.total')));
    else { paint(required(required(m.parentElement).querySelector<HTMLElement>('.sbar')),num(m.querySelector<HTMLElement>('.done')),num(m.querySelector<HTMLElement>('.total')));
      const t=num(m.querySelector<HTMLElement>('.total'));required(m.parentElement).title=required(required(m.parentElement).querySelector<HTMLElement>('.stat-name')).textContent+': '+(t?Math.floor(num(m.querySelector<HTMLElement>('.done'))/t*100):0)+'% - open'; }
  });dirty.clear()}
  const mo=new MutationObserver(recs=>{recs.forEach(r=>{const m=(r.target instanceof Element?r.target:r.target.parentElement)?.closest<HTMLElement>('.cat-m,.stat-val');if(m)dirty.add(m)});if(!raf)raf=requestAnimationFrame(flush)});
  document.querySelectorAll<HTMLElement>('.cat-h .cat-m,.stat-val').forEach(m=>{dirty.add(m);mo.observe(m,{childList:true,subtree:true,characterData:true})});
  flush();

  // clickable stats
  document.querySelectorAll<HTMLElement>('.stat[data-go]').forEach(s=>{
    const go=()=>{activateTab(attr(s,'go'));window.scrollTo({top:0,behavior:scrollBehavior()})};
    s.addEventListener('click',go);
  });

  // collapse / expand all, per section
  const COLL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 20 5-5 5 5"/><path d="m7 4 5 5 5-5"/></svg>';
  const EXP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg>';
  document.querySelectorAll<HTMLElement>('.panel .sec').forEach(sec=>{
    if(!sec.querySelector<HTMLElement>(':scope > .sec-t')||!sec.querySelector<HTMLElement>('.cat'))return;
    const t=document.createElement('div');t.className='sec-tools';
    t.innerHTML='<button class="icon-pill" type="button" title="Collapse all" aria-label="Collapse all">'+COLL+'</button><button class="icon-pill" type="button" title="Expand all" aria-label="Expand all">'+EXP+'</button>';
    const [c,e]=t.querySelectorAll<HTMLElement>('button');
    c.addEventListener('click',()=>sec.querySelectorAll<HTMLElement>('.cat').forEach(x=>x.classList.remove('open')));
    e.addEventListener('click',()=>sec.querySelectorAll<HTMLElement>('.cat').forEach(x=>x.classList.add('open')));
    sec.insertBefore(t,sec.firstChild);
  });

  // restore the last opened tab
  try{
    const tab=localStorage.getItem(TAB_KEY);
    const saved=tab==='reagents'?'ingredients':tab;
    if(saved&&saved!=='skyrim'&&document.querySelector<HTMLElement>('.panel[data-panel="'+saved+'"]')) activateTab(saved);
    else applyAllFilters();
  }catch(e){applyAllFilters()}
}


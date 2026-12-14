/* Choose .ess button: fixed width, file-loaded state */
const chooseBtn=document.getElementById('chooseBtn');
const chooseLabel=document.getElementById('chooseLabel');
const essInput=document.getElementById('essInput');
// width of the button with its default label, measured on a hidden copy
function lockChooseWidth(){
  const probe=chooseBtn.cloneNode(true);
  probe.removeAttribute('id');
  probe.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  probe.classList.remove('has-file');
  probe.querySelector('.choose-label').textContent='Choose .ess file';
  probe.style.cssText='position:absolute;visibility:hidden;width:auto;flex:none;left:0;top:0';
  chooseBtn.parentNode.appendChild(probe);
  const w=Math.ceil(probe.getBoundingClientRect().width/(probe.currentCSSZoom||1));
  probe.remove();
  chooseBtn.style.setProperty('--choose-w',w+'px');
}
lockChooseWidth();
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(lockChooseWidth);
essInput.addEventListener('change',()=>{
  const f=essInput.files&&essInput.files[0];
  if(!f) return; // picker cancelled
  essInput.value=''; // allow picking the same file again
  TrackerLoader.pick(f);
});

/* sticky-shell scroll buttons */
document.getElementById('scrollTopBtn').addEventListener('click',()=>{
  window.scrollTo({top:0,behavior:scrollBehavior()});
});
document.getElementById('scrollBottomBtn').addEventListener('click',()=>{
  const go=b=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:b});
  go(scrollBehavior());
  // the page height may change on the way: check again at the end
  let tries=0;const fix=()=>{const gap=document.documentElement.scrollHeight-(window.scrollY+innerHeight);if(gap>2&&tries++<5){go('auto');setTimeout(fix,120)}};
  if('onscrollend' in window) window.addEventListener('scrollend',()=>setTimeout(fix,30),{once:true}); else setTimeout(fix,900);
});

/* search results, sticky header and tabs */
function initV4(){
  const wrap=document.querySelector('.panel').parentElement;
  // search results in tab order (hidden panels right after Skyrim)
  const firstHidden=document.createComment('panels');
  wrap.insertBefore(firstHidden,document.querySelector('.panel'));
  SEARCH_ORDER.forEach(n=>{const p=document.querySelector('.panel[data-panel="'+n+'"]');if(p)wrap.insertBefore(p,firstHidden)});
  // result-group headers
  const label=n=>{if(HIDDEN_LABELS[n])return HIDDEN_LABELS[n];const t=document.querySelector('.tab[data-tab="'+n+'"],.pill[data-tab="'+n+'"]');return t?t.textContent.trim():n};
  SEARCH_ORDER.forEach(n=>{
    const p=document.querySelector('.panel[data-panel="'+n+'"]');if(!p)return;
    const r=document.createElement('div');r.className='res-h';r.title='Open '+label(n);
    r.innerHTML='<span class="nm"></span><span class="n">0</span><span class="go">open tab \u2192</span>';
    r.querySelector('.nm').textContent=label(n);
    r.addEventListener('click',()=>{activateTab(n,{keepSearch:true});window.scrollTo({top:0,behavior:scrollBehavior()})});
    p.insertBefore(r,p.firstChild);
  });
  // summary + empty state, right above the panels
  const anchor=document.querySelector('.panel[data-panel="dawnguard"]');
  const sum=document.createElement('div');sum.className='res-sum';sum.id='resSum';wrap.insertBefore(sum,anchor);
  const em=document.createElement('div');em.className='empty';em.id='emptyState';
  em.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/><path d="m8.2 8.2 4.6 4.6m0-4.6-4.6 4.6"/></svg><div class="t">Nothing found</div><div class="s" id="emptyText"></div><button class="fbtn" data-filter="all" id="emptyClear" type="button">Clear search</button>';
  wrap.insertBefore(em,anchor);
  document.getElementById('emptyClear').addEventListener('click',()=>{clearSearch();searchInput.focus()});

  // block progress bars, synced from the existing counters
  document.querySelectorAll('.cat-h .cat-m').forEach(m=>{
    const w=document.createElement('span');w.className='cat-prog';
    m.parentNode.insertBefore(w,m);
    w.innerHTML='<span class="pbar"><i></i></span>';w.appendChild(m);
  });
  const num=el=>{const x=parseInt((el&&el.textContent)||'0',10);return isNaN(x)?0:x};
  function paint(bar,d,t){
    const st=t===0||d>=t?'full':(d>0?'mid':'low');
    bar.className=bar.className.replace(/\s*\b(low|mid|full)\b/g,'')+' '+st;
    bar.firstElementChild.style.width=(t>0?Math.min(d/t,1)*100:100)+'%';
  }
  const dirty=new Set();let raf=0;
  function flush(){raf=0;dirty.forEach(m=>{
    if(m.classList.contains('cat-m')) paint(m.previousElementSibling,num(m.querySelector('.done')),num(m.querySelector('.total')));
    else { paint(m.parentNode.querySelector('.sbar'),num(m.querySelector('.done')),num(m.querySelector('.total')));
      const t=num(m.querySelector('.total'));m.parentNode.title=m.parentNode.querySelector('.stat-name').textContent+': '+(t?Math.floor(num(m.querySelector('.done'))/t*100):0)+'% - open'; }
  });dirty.clear()}
  const mo=new MutationObserver(recs=>{recs.forEach(r=>{const m=(r.target.nodeType===1?r.target:r.target.parentNode).closest('.cat-m,.stat-val');if(m)dirty.add(m)});if(!raf)raf=requestAnimationFrame(flush)});
  document.querySelectorAll('.cat-h .cat-m,.stat-val').forEach(m=>{dirty.add(m);mo.observe(m,{childList:true,subtree:true,characterData:true})});
  flush();

  // clickable stats
  document.querySelectorAll('.stat[data-go]').forEach(s=>{
    const go=()=>{activateTab(s.dataset.go);window.scrollTo({top:0,behavior:scrollBehavior()})};
    s.addEventListener('click',go);
  });

  // collapse / expand all, per section
  const COLL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 20 5-5 5 5"/><path d="m7 4 5 5 5-5"/></svg>';
  const EXP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg>';
  document.querySelectorAll('.panel .sec').forEach(sec=>{
    if(!sec.querySelector(':scope > .sec-t')||!sec.querySelector('.cat'))return;
    const t=document.createElement('div');t.className='sec-tools';
    t.innerHTML='<button class="icon-pill" type="button" title="Collapse all" aria-label="Collapse all">'+COLL+'</button><button class="icon-pill" type="button" title="Expand all" aria-label="Expand all">'+EXP+'</button>';
    const [c,e]=t.querySelectorAll('button');
    c.addEventListener('click',()=>sec.querySelectorAll('.cat').forEach(x=>x.classList.remove('open')));
    e.addEventListener('click',()=>sec.querySelectorAll('.cat').forEach(x=>x.classList.add('open')));
    sec.insertBefore(t,sec.firstChild);
  });

  // restore the last opened tab
  try{
    const saved=localStorage.getItem(TAB_KEY);
    if(saved&&saved!=='skyrim'&&document.querySelector('.panel[data-panel="'+saved+'"]')) activateTab(saved);
    else applyAllFilters();
  }catch(e){applyAllFilters()}
}


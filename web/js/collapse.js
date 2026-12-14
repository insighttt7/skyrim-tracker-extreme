(function(){
  /* content height of a block, page zoom taken out */
  function contentH(c){const cs=getComputedStyle(c);
    const pad=['paddingTop','paddingBottom','borderTopWidth','borderBottomWidth'].reduce((a,k)=>a+(parseFloat(cs[k])||0),0);
    return c.getBoundingClientRect().height/(c.currentCSSZoom||1)-pad}
  /* lay out just these blocks for a moment, read, restore */
  function measure(blocks){
    if(!blocks.length) return;
    const panels=[...new Set(blocks.map(c=>c.closest('.panel')).filter(Boolean))];
    // inline !important: it must beat the loader's display:none
    panels.forEach(p=>p.style.setProperty('display','block','important'));
    blocks.forEach(c=>c.style.setProperty('content-visibility','visible','important'));
    const h=blocks.map(contentH);
    blocks.forEach(c=>c.style.removeProperty('content-visibility'));panels.forEach(p=>p.style.removeProperty('display'));
    blocks.forEach((c,i)=>{if(h[i]>0) c.style.setProperty('--est',h[i].toFixed(3)+'px')});
  }
  const blocksOf=ps=>ps.flatMap(p=>[...p.querySelectorAll(':scope > .sec > .cat')]);
  /* hidden tabs are measured in idle time, never during the theme switch or the loader */
  let queue=[],busy=false;
  const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:300}):setTimeout(()=>f({timeRemaining:()=>8}),30);
  const fading=()=>themePending!==null;
  // one tab per idle slot
  function step(){
    if(!queue.length){busy=false;return}
    if(fading()||document.body.classList.contains('app-pre')){setTimeout(()=>idle(step),300);return}
    measure(blocksOf([queue.shift()]));idle(step);
  }
  function enqueue(panels,delay){
    queue=queue.filter(p=>!panels.includes(p)).concat(panels);
    if(!busy){busy=true;setTimeout(()=>idle(step),delay||0)}
  }
  const openPanels=()=>[...document.querySelectorAll('.panel.active,.panel.search-hit')];
  // Theme changes need no block measurements.
  let pendingAll=false,pendingActive=false;
  // the open tab now, hidden tabs in idle time
  function all(){
    if(fading()){pendingAll=true;return;}
    pendingAll=false;pendingActive=false;
    const open=openPanels();measure(blocksOf(open));
    queue=[];enqueue([...document.querySelectorAll('.panel')].filter(p=>!open.includes(p)),700);
  }
  function active(){
    if(fading()){pendingActive=true;return;}
    pendingActive=false;
    measure(blocksOf(openPanels()));
  }
  const T={};const later=(fn,ms)=>{clearTimeout(T[fn.name]);T[fn.name]=setTimeout(fn,ms)};
  document.addEventListener('themechangeend',()=>{
    if(!pendingAll&&!pendingActive)return;
    clearTimeout(T.all);clearTimeout(T.active);
    later(pendingAll?all:active,150);
  });
  // filters and search change the rows shown: measure the open tab again
  if(typeof applyAllFilters==='function'){const f=applyAllFilters;applyAllFilters=function(){const r=f.apply(this,arguments);later(active,150);return r}}
  // the full measurement includes the final filter state, so no delayed pass is needed during scrolling
  document.addEventListener('savefiltersready',()=>{
    clearTimeout(T.active);
    queue=[];
    measure(blocksOf([...document.querySelectorAll('.panel')]));
  });
  // density changes every block (both themes have the same heights)
  let dense=document.body.classList.contains('dense');
  new MutationObserver(()=>{const d=document.body.classList.contains('dense');if(d!==dense){dense=d;all()}}).observe(document.body,{attributes:true,attributeFilter:['class']});
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w){w=innerWidth;later(all,250)}});
})();
/* the tabs row is lower while stuck: a bottom margin keeps the page height the same */
(function(){
  const tr=document.querySelector('.tabs-row');if(!tr||!window.ResizeObserver) return;
  let base=0,h0=null;
  const hh=()=>tr.getBoundingClientRect().height/(tr.currentCSSZoom||1);
  function fix(){
    if(!document.getElementById('stickyShell').classList.contains('stuck')){
      if(tr.style.marginBottom) tr.style.marginBottom='';
      base=parseFloat(getComputedStyle(tr).marginBottom)||0;h0=hh();return;
    }
    if(h0==null) return;
    const m=(base+Math.max(0,h0-hh())).toFixed(2)+'px';
    if(tr.style.marginBottom!==m) tr.style.marginBottom=m;
  }
  new ResizeObserver(fix).observe(tr);
  let stuck=document.getElementById('stickyShell').classList.contains('stuck');
  new MutationObserver(()=>{
    const next=document.getElementById('stickyShell').classList.contains('stuck');
    if(next!==stuck){stuck=next;fix();}
  }).observe(document.getElementById('stickyShell'),{attributes:true,attributeFilter:['class']});
  fix();
})();

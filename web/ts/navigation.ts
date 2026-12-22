function activateTab(name:string,opts?:{keepScroll?:boolean;keepSearch?:boolean}){
  opts=opts||{};
  const prev=document.querySelector<HTMLElement>('.panel.active');
  document.querySelectorAll<HTMLElement>('.tab,.pill').forEach(x=>{
    // townsfolk requests is part of the skyrim tab: skyrim stays lit
    x.classList.toggle('active',x.dataset.tab===name||(HIDDEN_PANELS.includes(name)&&x.dataset.tab==='skyrim'));
  });
  document.querySelectorAll<HTMLElement>('.icon-pill').forEach(x=>{
    x.classList.toggle('active',x.dataset.tab===name);
  });
  document.querySelectorAll<HTMLElement>('.panel').forEach(p=>{
    p.classList.toggle('active',p.dataset.panel===name);
  });
  currentFilter='all';
  globalSearch=false;
  if(!opts.keepSearch){
    currentSearch='';
    searchInput.value='';
    searchBox.classList.remove('has-query');
  }
  try{ localStorage.setItem(TAB_KEY,name); }catch(e){}
  buildFilters(name);
  applyAllFilters();
  // another tab opens at its start, with the tabs row still stuck
  if(!opts.keepScroll&&prev&&prev.dataset.panel!==name&&required(document.getElementById('stickyShell')).classList.contains('stuck')){
    const tr=required(document.querySelector<HTMLElement>('.tabs-row')),stuck=parseFloat(getComputedStyle(tr).top)+tr.offsetHeight;
    tr.style.position='static';
    const flow=tr.getBoundingClientRect().bottom+window.scrollY;
    tr.style.position='';
    window.scrollTo(0,flow-stuck);
  }
}

document.querySelectorAll<HTMLElement>('.tab,.pill,.icon-pill').forEach(el=>{
  if(el.dataset.tab){
    el.addEventListener('click',()=>activateTab(el.dataset.tab||'skyrim'));
  }
});

document.querySelectorAll<HTMLElement>('.cat-h').forEach(h=>{
  h.addEventListener('click', e=>{
    e.stopPropagation();
    required(h.parentElement).classList.toggle('open');
  });
});


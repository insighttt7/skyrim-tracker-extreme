function activateTab(name,opts){
  opts=opts||{};
  const prev=document.querySelector('.panel.active');
  document.querySelectorAll('.tab,.pill').forEach(x=>{
    // Townsfolk Requests is part of the Skyrim tab: Skyrim stays lit
    x.classList.toggle('active',x.dataset.tab===name||(HIDDEN_PANELS.includes(name)&&x.dataset.tab==='skyrim'));
  });
  document.querySelectorAll('.icon-pill').forEach(x=>{
    x.classList.toggle('active',x.dataset.tab===name);
  });
  document.querySelectorAll('.panel').forEach(p=>{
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
  if(prev&&prev.dataset.panel!==name&&document.getElementById('stickyShell').classList.contains('stuck')){
    const tr=document.querySelector('.tabs-row'),stuck=parseFloat(getComputedStyle(tr).top)+tr.offsetHeight;
    tr.style.position='static';
    const flow=tr.getBoundingClientRect().bottom+window.scrollY;
    tr.style.position='';
    window.scrollTo(0,flow-stuck);
  }
}

document.querySelectorAll('.tab,.pill,.icon-pill').forEach(el=>{
  if(el.dataset.tab){
    el.addEventListener('click',()=>activateTab(el.dataset.tab));
  }
});

document.querySelectorAll('.cat-h').forEach(h=>{
  h.addEventListener('click', e=>{
    e.stopPropagation();
    h.parentElement.classList.toggle('open');
  });
});


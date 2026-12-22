function refreshMarks(rows:HTMLElement[]){
  saveMarks();
  renderQuestChips(rows);
  if(engineView)refreshEngineMarks();
  else{
    updateCounts();
    updateTopQuestStat();
    updateStatsColors();
    window.updTownsfolk();
  }
  applyAllFilters();
}

function rebuildFiltersKeep(){
  const a=document.querySelector<HTMLElement>('.panel.active');
  if(!a) return;
  const before=new Set([...filtersEl.querySelectorAll<HTMLElement>('.fbtn')].map(b=>attr(b,'filter')));
  buildFilters(attr(a,'panel'));
  if(before.size) filtersEl.querySelectorAll<HTMLElement>('.fbtn').forEach(b=>{if(!before.has(attr(b,'filter')))UIAnimations.play(b,'f-new')});
  applyAllFilters();
}
document.addEventListener('click',e=>{if(!(e.target instanceof Element))return;
  const chip=e.target.closest<HTMLElement>('.chip.m-toggle');
  if(!chip||LoadState.busy) return;
  const q=chip.closest<HTMLElement>('.q');if(!q)return;
  const id=attr(q,'markId');
  MARK_DONE.has(id)?MARK_DONE.delete(id):MARK_DONE.add(id);
  refreshMarks([q]);
  UIAnimations.play(q,'m-flash');
});


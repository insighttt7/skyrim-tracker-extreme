function refreshMarks(rows){
  saveMarks();
  renderQuestChips(rows);
  updateCounts();
  updateTopQuestStat();
  updateStatsColors();
  window.updTownsfolk();
  applyAllFilters();
}

function rebuildFiltersKeep(){
  const a=document.querySelector('.panel.active');
  if(!a) return;
  const before=new Set([...filtersEl.querySelectorAll('.fbtn')].map(b=>b.dataset.filter));
  buildFilters(a.dataset.panel);
  if(before.size) filtersEl.querySelectorAll('.fbtn').forEach(b=>{if(!before.has(b.dataset.filter))b.classList.add('f-new')});
  applyAllFilters();
}
document.addEventListener('click',e=>{
  const chip=e.target.closest('.chip.m-toggle');
  if(!chip) return;
  const q=chip.closest('.q');
  const id=q.dataset.markId;
  MARK_DONE.has(id)?MARK_DONE.delete(id):MARK_DONE.add(id);
  refreshMarks([q]);
  q.classList.remove('m-flash');void q.offsetWidth;q.classList.add('m-flash');
});


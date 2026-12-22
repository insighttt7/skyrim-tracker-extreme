/* townsfolk requests, hidden bosses and treasures buttons: open the panel, again -> skyrim */
(function(){
  const IC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.6-.2 4.5 1.3 5 4.3"/></svg>';
  const IC_BOSS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5a8 8 0 0 1 16 0v3.6c0 .9-.6 1.6-1.4 2l-1.4.7v4.7H6.8v-4.7l-1.4-.7C4.6 15.7 4 15 4 14.1z"/><path d="M10.4 21.5v-2.4M13.6 21.5v-2.4"/><circle cx="8.8" cy="11.3" r="1.9" fill="currentColor" stroke="none"/><circle cx="15.2" cy="11.3" r="1.9" fill="currentColor" stroke="none"/></svg>';
  const IC_TREASURE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h18v11H3ZM3 9V5h18v4M7 5v15m10-15v15"/><path d="M10 9h4v5h-4z"/></svg>';
  const PILLS=[['subquests','Townsfolk Requests',IC],['bosses','Hidden Bosses',IC_BOSS],['treasures','Treasures',IC_TREASURE]];
  ['skyrim','subquests','bosses','treasures'].forEach(p=>{
    const tools=document.querySelector<HTMLElement>('.panel[data-panel="'+p+'"] > .sec > .sec-tools');
    if(!tools) return;
    PILLS.slice().reverse().forEach(([target,name,ic])=>{
      const on=p===target;
      const b=document.createElement('button');
      b.type='button';b.className='tf-btn'+(on?' active':'');
      b.title=on?'Back to Skyrim':'Open '+name;
      b.innerHTML=ic+'<span class="lbl">'+name+'</span><span class="tf-cnt" data-panel="'+target+'"><span class="d">0</span><span class="sl">/</span><span class="t">0</span></span>';
      b.addEventListener('click',()=>activateTab(on?'skyrim':target));
      tools.insertBefore(b,tools.firstChild);
    });
  });

  /* mark all: one button per townsfolk requests block; a second click unmarks */
  const DBL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12.5l4.5 4.5L15 8.5"/><path d="M11.5 16.5l.5.5L22 7"/></svg>';
  const BLOCKS=[...document.querySelectorAll<HTMLElement>('.panel[data-panel="subquests"] .cat')];
  const rowsOf=(cat:HTMLElement)=>[...cat.querySelectorAll<HTMLElement>('.q')].filter(q=>q.querySelector<HTMLElement>('.chip.m-toggle'));
  BLOCKS.forEach(cat=>{
    const h=required(cat.querySelector<HTMLElement>(':scope > .cat-h'));
    const b=document.createElement('button');
    b.type='button';b.className='ma';b.innerHTML=DBL;
    b.addEventListener('click',e=>{
      e.stopPropagation();                       // do not fold the block
      if(LoadState.busy)return;
      const rows=rowsOf(cat);
      const all=rows.length&&rows.every(isMarkDone);
      rows.forEach(q=>{
        all?MARK_DONE.delete(attr(q,'markId')):MARK_DONE.add(attr(q,'markId'));
        UIAnimations.play(q,'m-flash');
      });
      refreshMarks(rows);
    });
    h.insertBefore(b,h.querySelector<HTMLElement>(':scope > .cat-m'));
    
  });
  window.updTownsfolk=function(){
    HIDDEN_PANELS.forEach(pn=>{
      let [done,total]=engineView?.panels[pn]||[0,0];
      if(!engineView)document.querySelectorAll<HTMLElement>('.panel[data-panel="'+pn+'"] .q').forEach(q=>{if(!isQuestCounted(q))return;total++;if(isQuestDone(q))done++});
      document.querySelectorAll<HTMLElement>('.tf-cnt[data-panel="'+pn+'"]').forEach(c=>{
        required(c.querySelector<HTMLElement>('.d')).textContent=String(done);required(c.querySelector<HTMLElement>('.t')).textContent=String(total);
        c.classList.toggle('mid',done>0&&done<total);c.classList.toggle('full',total>0&&done===total);
      });
    });
    BLOCKS.forEach(cat=>{
      const rows=rowsOf(cat),all=rows.length>0&&rows.every(isMarkDone);
      const toggle=cat.querySelector<HTMLElement>('.ma');
      if(!toggle)return;
      toggle.style.visibility=rows.length?'':'hidden';
      toggle.classList.toggle('all',all);
      toggle.title=all?'Unmark all in this block':'Mark all in this block';
    });
  };
  window.updTownsfolk();
})();

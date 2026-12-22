// export all matching rows in tab order regardless of the visible filters
function notDoneCsv(){
  const csv=(v:string)=>/[;"\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;
  const lines=['Tab;Block;Name;ID;Status'];
  SEARCH_ORDER.forEach(p=>{
    const panel=document.querySelector<HTMLElement>('.panel[data-panel="'+p+'"]');if(!panel) return;
    const tab=(document.querySelector<HTMLElement>('.tab[data-tab="'+p+'"],.pill[data-tab="'+p+'"]')||{}).textContent||HIDDEN_LABELS[p]||p;
    panel.querySelectorAll<HTMLElement>('.q').forEach(q=>{
      const statuses=rowStatuses(q);
      const key=statuses.find(s=>GLOBAL_NOT.includes(s));
      if(!key)return;
      const status=key==='failed'?ST.failed.label:statuses.includes('mark')?ST.mark.label:
        FILTER_CONFIG[p].find(f=>f.k===key)?.l||'';
      const blocks=[];let c=q.parentElement?.closest<HTMLElement>('.cat');
      while(c){blocks.unshift(required(c.querySelector<HTMLElement>(':scope > .cat-h .cat-t')).textContent.replace('▶','').trim());c=c.parentElement?.closest<HTMLElement>('.cat')}
      const n=q.querySelector<HTMLElement>('.q-n'),id=q.querySelector<HTMLElement>('.q-id');
      lines.push([tab.trim(),blocks.join(' / '),n?n.textContent.trim():'',id?id.textContent.trim():q.dataset.key||'',status].map(csv).join(';'));
    });
  });
  return {text:'\ufeff'+lines.join('\r\n')+'\r\n',count:lines.length-1};
}

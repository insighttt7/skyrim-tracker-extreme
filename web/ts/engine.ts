let engineView:Engine|null=null;
let markRequest=0;

function progressRow(cat:string,q:HTMLElement){
  const rows=engineView?.rows[cat];
  return rows&&Object.hasOwn(rows,attr(q,'key'))?rows[attr(q,'key')]:null;
}

function installProgress(report:Engine){
  engineView=report;
  const sets:Dict<Set<string>>={quests:QUEST_DONE,locations:DISCOVERED_LOCATIONS,spells:LEARNED_SPELLS,
    shouts:LEARNED_SHOUT_WORDS,enchanting:LEARNED_ENCHANTMENTS,perks:OBTAINED_PERKS,
    books:OBTAINED_BOOKS,collectibles:OBTAINED_ITEMS};
  for(const [cat,rows] of Object.entries(report.rows)){
    const effects:Effects[string]=RULE_EFFECTS[cat]=Object.create(null);
    for(const [key,row] of Object.entries(rows)){
      const q=ROW_BY_KEY[cat].get(key);
      if(!q)continue;
      if(row.effect) effects[key]=row.effect;
      if(row.failed) QUEST_FAILED.add(key);
      if(row.mask!==undefined) INGREDIENT_MASKS[key]=row.mask;
      if(row.have!==undefined) COLLECTIBLE_COUNTS[key]=row.have;
      // manual ticks stay out of the save comparison
      if(row.done&&(!q.dataset.mark||row.effect?.status==='done'))
        sets[cat]?.add(cat==='perks'?attr(q,'perk'):key);
    }
  }
  if(report.errors.length)window.SteApp?.ruleErrors(report.errors);
}

function showTotal(el:HTMLElement,[done,total]:CountPair){
  required(el.querySelector<HTMLElement>('.done')).textContent=String(done);
  required(el.querySelector<HTMLElement>('.total')).textContent=String(total);
}

function showTopTotal(cat:string,counts:CountPair){
  const tab=cat==='quests'?'skyrim':cat;
  const el=document.querySelector<HTMLElement>('.stat[data-go="'+tab+'"] .stat-val');
  if(el)showTotal(el,counts);
}

function engineTop(cat:string){
  if(!engineView)return false;
  showTopTotal(cat,engineView.totals[cat]);
  return true;
}

function engineBlocks(cat:string){
  if(!engineView)return false;
  const drawn=new Set<HTMLElement>(),blocks=engineView.blocks;
  function draw(node:HTMLElement,index:number){
    if(drawn.has(node))return;
    drawn.add(node);
    const el=required(node.querySelector<HTMLElement>(':scope > .cat-h .cat-m'));
    const pair=blocks[index];
    showTotal(el,pair);
    const [done,total]=pair;
    const full=done===total&&(total>0||['quests','locations','spells'].includes(cat));
    el.classList.remove('color-low','color-mid','color-full');
    el.classList.add(full?'color-full':done?'color-mid':'color-low');
  }
  for(const q of ORDER_ROWS[cat]){
    if(!q.isConnected)continue;
    const row=progressRow(cat,q);
    if(!row)continue;
    let node=required(q.closest<HTMLElement>('.cat'));
    if(row.sub!==null){
      draw(node,row.sub);
      node=required(required(node.parentElement).closest<HTMLElement>('.cat'));
    }
    draw(node,row.block);
  }
  return true;
}

async function refreshEngineMarks(){
  const view=engineView,request=++markRequest;
  if(!view)return;
  try{
    const next=await window.__TAURI__.core.invoke('mark_progress',{session:view.session,marks:[...MARK_DONE]});
    if(request!==markRequest||view!==engineView)return;
    if(!next||next.session!==view.session)throw Error('Mark session expired');
    view.rows.quests=next.rows.quests;
    view.blocks=next.blocks;
    view.totals=next.totals;
    view.panels=next.panels;
  }catch(error){
    if(request!==markRequest||view!==engineView)return;
    console.error(error);
    engineView=null;
  }
  updateCounts();
  updateTopQuestStat();
  updateStatsColors();
  window.updTownsfolk();
}


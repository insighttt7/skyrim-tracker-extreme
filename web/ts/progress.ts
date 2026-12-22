/* counting */
/* quest tags supply the initial state; rules supply availability and fallbacks */
function rawStatusParts(key:string){
  const parts=[];
  if(QUEST_OPTIONAL.has(key)) parts.push('opt');
  const q=ROW_BY_KEY.quests.get(key);
  if(q&&rowAlternative('quests',q)) parts.push('alt');
  else if(QUEST_DONE.has(key)) parts.push('done');
  else if(!parts.length) parts.push(QUEST_FAILED.has(key)?'failed':'not');
  return parts;
}
function isQuestCounted(q:HTMLElement,inBlock?:boolean){
  const row=progressRow('quests',q);
  if(row)return inBlock?row.inBlock:row.counted;
  if(q.dataset.nocount&&!inBlock) return false;
  const key=questKey(q),done=isQuestDone(q);
  return ruleIsCounted('quests',q,!QUEST_OPTIONAL.has(key)||done);
}
function isQuestDone(q:HTMLElement){
  const row=progressRow('quests',q);
  if(row)return row.done;
  if(rowAlternative('quests',q)) return false;
  const effect=ruleEffect('quests',q);
  if(effect?.status==='done') return true;
  if(effect?.status==='failed') return false;
  return q.dataset.mark?isMarkDone(q):QUEST_DONE.has(questKey(q));
}

function reorderOptionalQuests(){
  document.querySelectorAll<HTMLElement>('.inner').forEach(inner=>{
    const qs=[...inner.querySelectorAll<HTMLElement>(':scope > .q')];
    if(qs.length<2)return;
    const optQs=qs.filter(q=>{
      const idEl=q.querySelector<HTMLElement>('.q-id');
      if(!idEl)return false;
      const key=q.dataset.key||idEl.textContent.trim();
      return rawStatusParts(key).includes('opt');
    });
    optQs.forEach(q=>inner.appendChild(q));
  });
}

/* block counters of the quest tabs; the other categories count their own blocks */
function updateCounts(){
  if(engineBlocks('quests'))return;
  const cats=[...document.querySelectorAll<HTMLElement>(QUEST_PANELS.map(n=>'.panel[data-panel="'+n+'"] .cat').join(','))].reverse();
  cats.forEach(cat=>{
    const body=cat.querySelector<HTMLElement>(':scope > .cat-b');
    if(!body)return;
    const allQs=[...body.querySelectorAll<HTMLElement>('.q')];
    if(!allQs.length)return;
    const counted=allQs.filter(q=>isQuestCounted(q,true));
    const done=counted.filter(isQuestDone).length;
    const total=counted.length;
    const meta=cat.querySelector<HTMLElement>(':scope > .cat-h .cat-m');
    if(meta){
      meta.innerHTML='<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      meta.classList.remove('color-low','color-mid','color-full');
      if(total===0) meta.classList.add('color-full');
      else if(done===total) meta.classList.add('color-full');
      else if(done>0) meta.classList.add('color-mid');
      else meta.classList.add('color-low');
    }
  });
}

function updateTopQuestStat(){
  if(engineTop('quests'))return;
  const panels=QUEST_PANELS.map(n=>document.querySelector<HTMLElement>('.panel[data-panel="'+n+'"]')).filter(p=>p!==null);
  let done=0, total=0;
  panels.forEach(panel=>{
    panel.querySelectorAll<HTMLElement>('.q').forEach(q=>{
      if(!isQuestCounted(q))return;
      total++;
      if(isQuestDone(q))done++;
    });
  });
  document.querySelectorAll<HTMLElement>('.stat').forEach(stat=>{
    const nameEl=stat.querySelector<HTMLElement>('.stat-name');
    if(nameEl&&nameEl.textContent.trim()==='Quests'){
      const val=stat.querySelector<HTMLElement>('.stat-val');
      if(val)val.innerHTML='<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
    }
  });
}

function updateStatsColors(){
  document.querySelectorAll<HTMLElement>('.stat-val[data-stat]').forEach(val=>{
    const doneEl=val.querySelector<HTMLElement>('.done');
    const totalEl=val.querySelector<HTMLElement>('.total');
    if(!doneEl||!totalEl)return;
    const done=parseInt(doneEl.textContent,10)||0;
    const total=parseInt(totalEl.textContent,10)||0;
    val.classList.remove('stat-low','stat-mid','stat-full');
    if(done===0) val.classList.add('stat-low');
    else if(done===total) val.classList.add('stat-full');
    else val.classList.add('stat-mid');
  });
}

function updateTopLocationsStat(){
  if(engineTop('locations'))return;
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="locations"]');
  if(!panel) return;
  let done=0, total=0;
  panel.querySelectorAll<HTMLElement>('.q').forEach(q=>{
    if(!locationIsCounted(q)) return;
    total++;
    if(locationIsDone(q)) done++;
  });
  document.querySelectorAll<HTMLElement>('.stat').forEach(stat=>{
    const nameEl = stat.querySelector<HTMLElement>('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Locations'){
      const val = stat.querySelector<HTMLElement>('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}


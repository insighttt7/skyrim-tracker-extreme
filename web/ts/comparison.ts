const SaveComparison=(function(){
  const order:Dict<number>={failed:0,done:1,not:2};
  let previous:{session?:number;name?:string;number?:number;rows?:Map<HTMLElement,number>}|null=null;

  function rowState(cat:string,q:HTMLElement){
    switch(cat){
      case 'quests':{const k=questKey(q);return QUEST_FAILED.has(k)?-1:QUEST_DONE.has(k)?1:0}
      case 'locations':return +locationIsDone(q);
      case 'spells':return +LEARNED_SPELLS.has(attr(q,'key'));
      case 'shouts':return +LEARNED_SHOUT_WORDS.has(attr(q,'key'));
      case 'enchanting':return +LEARNED_ENCHANTMENTS.has(attr(q,'key'));
      case 'perks':return +OBTAINED_PERKS.has(attr(q,'perk'));
      case 'books':return +OBTAINED_BOOKS.has(attr(q,'item'));
      case 'collectibles':return (OBTAINED_ITEMS.has(attr(q,'item'))?1000:0)+(COLLECTIBLE_COUNTS[attr(q,'item')]||0);
      case 'ingredients':return INGREDIENT_MASKS[attr(q,'key')]||0;
      default:return 0;
    }
  }

  function snapshot(data:SaveData){
    const rows=new Map<HTMLElement,number>();
    for(const [cat,entries] of Object.entries(ORDER_ROWS)){
      const unknown=new Set(data.categories?.[cat]?.unknown);
      for(const q of entries){
        if(!q.isConnected||q.dataset.mark)continue;
        // only a confirmed rule result can resolve missing save data
        if(unknown.has(attr(q,'key'))&&!['done','failed'].includes(ruleEffect(cat,q)?.status))continue;
        rows.set(q,rowState(cat,q));
      }
    }
    return {name:data.player?.name,number:data.save?.number,rows};
  }

  function changes(before:Map<HTMLElement,number>,after:Map<HTMLElement,number>){
    const items:Change[]=[],seen=new Set<string>();
    for(const [cat,entries] of Object.entries(ORDER_ROWS)){
      for(const q of entries){
        if(!before.has(q)||!after.has(q))continue;
        const a=before.get(q)??0,b=after.get(q)??0,id=cat+':'+attr(q,'key');
        if(a===b||seen.has(id))continue;
        seen.add(id);
        let kind=b>a?'done':'not';
        if(cat==='quests')kind=b===-1?'failed':b===1?'done':'not';
        if(cat==='ingredients')kind=(a&~b)?'not':'done';
        items.push({q,kind});
      }
    }
    return items.sort((a,b)=>order[a.kind]-order[b.kind]);
  }

  function update(data:SaveData|null,quiet?:boolean){
    const before=previous;
    if(data?.engine){
      previous={session:data.engine.session};
      if(quiet&&before)return window.ProgressChanged.render();
      const change=data.engine.comparison;
      if(!before?.session||!change)return window.ProgressChanged.clear();
      const items=change.items.map(([cat,key,kind])=>({q:required(ROW_BY_KEY[cat].get(key),key),kind}));
      return window.ProgressChanged.show(items,change.from);
    }
    previous=data?snapshot(data):null;
    // a quiet reload changes the next baseline, never the historical comparison
    if(quiet&&before&&previous){
      window.ProgressChanged.render();
    }else if(previous?.rows&&before?.rows&&before.number!==undefined&&previous.name===before.name&&previous.number!==before.number){
      window.ProgressChanged.show(changes(before.rows,previous.rows),before.number);
    }else{
      window.ProgressChanged.clear();
    }
  }
  return {update};
})();

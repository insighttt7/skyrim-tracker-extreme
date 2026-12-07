// Rules read saved facts, not earlier rule effects.
(function(root){
  'use strict';
  const TYPES={QUEST:'quests',LOCATION:'locations',SPELL:'spells',SHOUT:'shouts',
    ENCHANTMENT:'enchanting',INGREDIENT:'ingredients',PERK:'perks',BOOK:'books',COLLECTIBLE:'collectibles'};
  const FIELDS=['RuleID','TypeFB','PluginFB','EditorIDFB','LocalIDFB','KeyFB',
    'ConditionFB','StageFB','TypeRL','KeyRL','StatusRL','CountRL'];
  const lower=s=>String(s||'').trim().toLowerCase();
  const fullId=r=>r.owner?r.owner+':'+r.id:r.id;

  function compile(rows){
    const ids=new Set();
    return rows.map((row,i)=>{
      const get=k=>String(row[k]??'').trim();
      const fail=s=>{throw new Error('rules.csv line '+(i+2)+': '+s)};
      FIELDS.forEach(k=>{if(!Object.hasOwn(row,k)) fail('no column '+k)});
      const r={id:get('RuleID'),owner:get('_Addon'),source:TYPES[get('TypeFB')],
        plugin:get('PluginFB'),local:get('LocalIDFB'),key:get('KeyFB'),
        condition:get('ConditionFB'),stage:get('StageFB'),target:TYPES[get('TypeRL')],
        targets:get('KeyRL').split('~').map(s=>s.trim()),status:get('StatusRL'),count:get('CountRL')};
      if(!/^[A-Za-z0-9_-]+$/.test(r.id)) fail('bad RuleID');
      if(ids.has(fullId(r))) fail('duplicate RuleID '+r.id);
      ids.add(fullId(r));
      if(!Object.hasOwn(TYPES,get('TypeFB'))||!Object.hasOwn(TYPES,get('TypeRL'))) fail('unknown TypeFB or TypeRL');
      if(!r.plugin||/[;:|\r\n]/.test(r.plugin)) fail('PluginFB must name one plugin');
      if(!/^[0-9a-f]{1,8}$/i.test(r.local)||parseInt(r.local,16)>0xFFFFFF) fail('bad local LocalIDFB');
      if(!['done','not_done','failed','stage'].includes(r.condition)) fail('unknown ConditionFB');
      if(['stage','failed'].includes(r.condition)&&r.source!=='quests') fail('condition requires QUEST');
      if(r.condition==='stage'){
        if(!/^\d+$/.test(r.stage)||+r.stage>65535) fail('stage requires StageFB between 0 and 65535');
        r.stage=+r.stage;
      }else if(r.stage) fail('StageFB must be empty unless ConditionFB=stage');
      if(r.key.includes('~')) fail('KeyFB must contain at most one key');
      if(get('EditorIDFB').includes('|')) fail('EditorIDFB must contain at most one Editor ID');
      if(r.targets.some(k=>!k)||new Set(r.targets.map(lower)).size!==r.targets.length) fail('empty or duplicate target');
      if(r.targets.some(k=>k.includes('||'))) fail('KeyRL uses ~ between keys, not ||');
      if(!['normal','alternative','done','failed'].includes(r.status)) fail('unknown StatusRL');
      if(r.status==='failed'&&r.target!=='quests') fail('failed requires QUEST target');
      if(!['keep','include','exclude'].includes(r.count)) fail('unknown CountRL');
      return Object.freeze(r);
    });
  }

  function visibleRows(rows,data){
    const active=new Set(data?.addons?.active||[]),hidden=data?.addons?.hidden||{};
    const plugins=data?.plugins?new Set([...(data.plugins.full||[]),...(data.plugins.light||[])].map(lower)):null;
    const out={};
    for(const [cat,list] of Object.entries(rows)){
      const gone=new Set(hidden[cat]||[]);
      out[cat]=list.filter(q=>(!q.addon||active.has(q.addon))&&!gone.has(q.key)&&
        (!plugins||!q.plugin||q.plugin.split('|').some(p=>plugins.has(lower(p)))));
    }
    return out;
  }

  function resolve(list,key,owner){
    const wanted=lower(key);
    return list.find(q=>lower(q.key)===wanted)||
      (owner&&list.find(q=>q.addon===owner&&lower(q.rawKey)===wanted))||
      list.find(q=>lower(q.rawKey)===wanted);
  }

  function anchor(r,data,rows){
    if(data?.plugins&&![...(data.plugins.full||[]),...(data.plugins.light||[])].some(p=>lower(p)===lower(r.plugin))) return {};
    const raw=data?.ruleFacts;
    if(raw) return Object.hasOwn(raw,fullId(r))?raw[fullId(r)]:{};
    // Older JSON exports without rule facts.
    const q=resolve(rows[r.source]||[],r.key,r.owner),c=data?.categories?.[r.source];
    if(!q||!c||(c.unknown||[]).includes(q.key)) return {};
    // Ingredient maps omit 0/4 entries.
    const known=c.known&&typeof c.known==='object'?(Object.hasOwn(c.known,q.key)?c.known[q.key]:'NNNN'):null;
    const done=r.source==='ingredients'?(/^[YN]{4}$/.test(known||'')?known==='YYYY':null)
      :Array.isArray(c.done)?c.done.includes(q.key):null;
    return {done,failed:(c.failed||[]).includes(q.key),stage:null};
  }

  function matches(r,f){
    if(r.condition==='stage') return Number.isInteger(f.stage)&&f.stage===r.stage;
    if(r.condition==='not_done') return f.done===false;
    return f[r.condition]===true;
  }

  function evaluate(rules,data,allRows,options={}){
    const rows=visibleRows(allRows,data),active=new Set(data?.addons?.active||[]);
    const hidden=new Set(data?.addons?.hidden?.rules||[]);
    const source=new Map(rules.map(r=>[fullId(r),anchor(r,data,rows)]));
    const pending=new Map(),errors=[];
    function offer(cat,key,status,count,id){
      const slot=cat+'\u0000'+key;
      let p=pending.get(slot);
      if(!p) pending.set(slot,p={cat,key,status:new Set(),count:new Set(),rules:new Set()});
      p.status.add(status);if(count!=='keep') p.count.add(count);p.rules.add(id);
    }
    for(const r of rules){
      if(r.owner&&!active.has(r.owner)) continue;
      if(hidden.has(fullId(r))) continue;
      if(!matches(r,source.get(fullId(r)))) continue;
      for(const key of r.targets){
        const q=resolve(rows[r.target]||[],key,r.owner);
        // Skip hidden or removed targets.
        if(q) offer(r.target,q.key,r.status,r.count,fullId(r));
      }
    }
    // Add-on branch tags.
    for(const [name,branches] of Object.entries(options.branches||{})){
      const br=Object.values(branches);if(br.length<2) continue;
      const done=br.map(keys=>keys.some(k=>(data?.categories?.quests?.done||[]).includes(k)));
      br.forEach((keys,i)=>keys.forEach(key=>{
        const q=resolve(rows.quests||[],key,'');if(!q) return;
        const own=done[i],other=done.some((v,j)=>j!==i&&v),complete=(data?.categories?.quests?.done||[]).includes(key);
        offer('quests',key,complete?'normal':other||!done.some(Boolean)?'alternative':'normal',
          !own&&other?'exclude':'keep','branch:'+name);
      }));
    }
    const effects=Object.create(null);
    for(const p of pending.values()){
      // A fallback cannot open a closed path.
      if((p.status.has('normal')&&p.status.has('alternative'))||
        (p.status.has('done')&&p.status.has('failed'))||p.count.size>1){
        errors.push('Conflicting rules for '+p.cat+':'+p.key+': '+[...p.rules].sort().join(', '));
        continue;
      }
      const status=['alternative','failed','done','normal'].find(s=>p.status.has(s));
      (effects[p.cat]||=Object.create(null))[p.key]={status,count:[...p.count][0]||'keep'};
    }
    return {effects,errors};
  }
  root.SteRules={compile,evaluate,matches,anchor,fullId,TYPES};
})(typeof window==='undefined'?globalThis:window);

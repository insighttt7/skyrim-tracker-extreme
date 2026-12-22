// rules read saved facts, not earlier rule effects
(function(root){
  'use strict';
  const TYPES:Dict<string>={QUST:'quests',LCTN:'locations',SPEL:'spells',WOOP:'shouts',
    ENCH:'enchanting',INGR:'ingredients',PERK:'perks',BOOK:'books',COLL:'collectibles'};
  const FIELDS=['RuleID','SourceType','SourcePlugin','SourceEditorID','SourceLocalID','SourceKey',
    'Condition','Stage','TargetType','TargetKeys','TargetStatus','TargetCount'];
  const lower=(s:unknown)=>String(s||'').trim().toLowerCase();
  const fullId=(r:Rule)=>r.owner?r.owner+':'+r.id:r.id;

  function compile(rows:TableRow[]){
    const ids=new Set<string>();
    return rows.map((row,i)=>{
      const get=(k:string)=>String(row[k]??'').trim();
      const fail=(s:string)=>{throw new Error('rules.csv line '+(i+2)+': '+s)};
      FIELDS.forEach(k=>{if(!Object.hasOwn(row,k)) fail('no column '+k)});
      const r:Rule={id:get('RuleID'),owner:get('_Addon'),source:TYPES[get('SourceType')],
        plugin:get('SourcePlugin'),local:get('SourceLocalID'),key:get('SourceKey'),
        condition:get('Condition'),stage:get('Stage'),target:TYPES[get('TargetType')],
        targets:get('TargetKeys').split('~').map(s=>s.trim()),status:get('TargetStatus'),count:get('TargetCount')};
      if(!/^[A-Za-z0-9_-]+$/.test(r.id)) fail('bad RuleID');
      if(ids.has(fullId(r))) fail('duplicate RuleID '+r.id);
      ids.add(fullId(r));
      if(!Object.hasOwn(TYPES,get('SourceType'))||!Object.hasOwn(TYPES,get('TargetType'))) fail('unknown SourceType or TargetType');
      if(!r.plugin||/[;:|\r\n]/.test(r.plugin)) fail('SourcePlugin must name one plugin');
      if(!/^[0-9a-f]{1,8}$/i.test(r.local)||parseInt(r.local,16)>0xFFFFFF) fail('bad local SourceLocalID');
      if(!['done','not_done','failed','stage'].includes(r.condition)) fail('unknown Condition');
      if(['stage','failed'].includes(r.condition)&&r.source!=='quests') fail('condition requires QUST');
      if(r.condition==='stage'){
        if(!/^\d+$/.test(String(r.stage))||+r.stage>65535) fail('stage requires Stage between 0 and 65535');
        r.stage=+r.stage;
      }else if(r.stage) fail('Stage must be empty unless Condition=stage');
      if(r.key.includes('~')) fail('SourceKey must contain at most one key');
      if(/[|~]/.test(get('SourceEditorID'))) fail('SourceEditorID must contain at most one Editor ID');
      if(r.targets.some(k=>!k)||new Set(r.targets.map(lower)).size!==r.targets.length) fail('empty or duplicate target');
      if(r.targets.some(k=>k.includes('||'))) fail('TargetKeys uses ~ between keys, not ||');
      if(!['normal','alternative','done','failed'].includes(r.status)) fail('unknown TargetStatus');
      if(r.status==='failed'&&r.target!=='quests') fail('failed requires QUST target');
      if(!['keep','include','exclude'].includes(r.count)) fail('unknown TargetCount');
      return Object.freeze(r);
    });
  }

  function visibleRows(rows:RuleModel,data:SaveData|null){
    const active=new Set(data?.addons?.active||[]),hidden=data?.addons?.hidden||{};
    const plugins=data?.plugins?new Set([...(data.plugins.full||[]),...(data.plugins.light||[])].map(lower)):null;
    const out:RuleModel={};
    for(const [cat,list] of Object.entries(rows)){
      const gone=new Set(hidden[cat]||[]);
      out[cat]=list.filter(q=>(!q.addon||active.has(q.addon))&&!gone.has(q.key)&&
        (!plugins||!q.plugin||q.plugin.split('|').some(p=>plugins.has(lower(p)))));
    }
    return out;
  }

  function resolve(list:RuleTarget[],key:string,owner:string){
    const wanted=lower(key);
    return list.find(q=>lower(q.key)===wanted)||
      (owner&&list.find(q=>q.addon===owner&&lower(q.rawKey)===wanted))||
      list.find(q=>lower(q.rawKey)===wanted);
  }

  function anchor(r:Rule,data:SaveData|null,rows:RuleModel){
    if(data?.plugins&&![...(data.plugins.full||[]),...(data.plugins.light||[])].some(p=>lower(p)===lower(r.plugin))) return {};
    const raw=data?.ruleFacts;
    if(raw) return Object.hasOwn(raw,fullId(r))?raw[fullId(r)]:{};
    // older json exports without rule facts
    const q=resolve(rows[r.source]||[],r.key,r.owner),c=data?.categories?.[r.source];
    if(!q||!c||(c.unknown||[]).includes(q.key)) return {};
    // ingredient maps omit 0/4 entries
    const known=c.known&&typeof c.known==='object'?(Object.hasOwn(c.known,q.key)?c.known[q.key]:'NNNN'):null;
    const done=r.source==='ingredients'?(/^[YN]{4}$/.test(known||'')?known==='YYYY':null)
      :Array.isArray(c.done)?c.done.includes(q.key):null;
    return {done,failed:(c.failed||[]).includes(q.key),stage:null};
  }

  function matches(r:Rule,f:RuleFact){
    if(r.condition==='stage') return Number.isInteger(f.stage)&&f.stage===r.stage;
    if(r.condition==='not_done') return f.done===false;
    return (r.condition==='failed'?f.failed:f.done)===true;
  }

  function evaluate(rules:Rule[],data:SaveData|null,allRows:RuleModel){
    const rows=visibleRows(allRows,data),active=new Set(data?.addons?.active||[]);
    const hidden=new Set(data?.addons?.hidden?.rules||[]);
    const source=new Map(rules.map(r=>[fullId(r),anchor(r,data,rows)]));
    const pending=new Map<string,{cat:string;key:string;status:Set<string>;count:Set<string>;rules:Set<string>}>(),errors:string[]=[];
    function offer(cat:string,key:string,status:string,count:string,id:string){
      const slot=cat+'\u0000'+key;
      let p=pending.get(slot);
      if(!p) pending.set(slot,p={cat,key,status:new Set(),count:new Set(),rules:new Set()});
      p.status.add(status);if(count!=='keep') p.count.add(count);p.rules.add(id);
    }
    for(const r of rules){
      if(r.owner&&!active.has(r.owner)) continue;
      if(hidden.has(fullId(r))) continue;
      if(!matches(r,source.get(fullId(r))||{})) continue;
      for(const key of r.targets){
        const q=resolve(rows[r.target]||[],key,r.owner);
        // skip hidden or removed targets
        if(q) offer(r.target,q.key,r.status,r.count,fullId(r));
      }
    }
    const effects:Effects=Object.create(null);
    for(const p of pending.values()){
      // a fallback cannot open a closed path
      if((p.status.has('normal')&&p.status.has('alternative'))||
        (p.status.has('done')&&p.status.has('failed'))||p.count.size>1){
        errors.push('Conflicting rules for '+p.cat+':'+p.key+': '+[...p.rules].sort().join(', '));
        continue;
      }
      const status=['alternative','failed','done','normal'].find(s=>p.status.has(s));
      (effects[p.cat]||=Object.create(null))[p.key]={status:status||'normal',count:[...p.count][0]||'keep'};
    }
    return {effects,errors};
  }
  root.SteRules={compile,evaluate,matches,anchor,fullId,TYPES};
})(window);

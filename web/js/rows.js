const ST={
  done:{label:'Done',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3.5 3.5L13 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  alt:{label:'Alternative line',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><path d="M2 4h4l4 8h4M2 12h4l1.5-3M10 4h4M12 2l2 2-2 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  not:{label:'Not done',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/></svg>'},
  opt:{label:'Optional',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><path d="M8 1.5l2 4.2 4.5.6-3.3 3.2.8 4.5L8 12l-4 2 .8-4.5L1.5 6.3l4.5-.6L8 1.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>'},
  dawnguard:{label:'Dawnguard',icon:''},
  dragonborn:{label:'Dragonborn',icon:''},
  failed:{label:'Failed',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  mark:{label:'Mark',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 2.6l2.8 2.8-7.9 7.9-3.4.6.6-3.4z"/><path d="M9.1 4.1l2.8 2.8"/></svg>'}
};
/* the Optional chip always comes first: status chips go right after it */
function afterOptional(sEl){const o=sEl.querySelector(':scope > .chip.opt');return o?o.nextSibling:sEl.firstChild}
const OBTAINED_ST={
  obtained:{label:'Obtained',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3.5 3.5L13 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  notobtained:{label:'Not obtained',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/></svg>'}
};
const DISC_ST={
  discovered:{label:'Discovered',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3.5 3.5L13 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  notdiscovered:{label:'Not discovered',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/></svg>'}
};
/* quest status from the save (TrackerData.load) */
const QUEST_OPTIONAL=new Set(window.__QUEST_TAGS__.optional);
const QUEST_ALTERNATIVE=new Set(window.__QUEST_TAGS__.alternative);
const QUEST_DONE=new Set();
/* Mark rows: quests the save cannot show, ticked by hand; saved per character ('-' before a save) */
const QUEST_FAILED=new Set();
const MARK_DONE=new Set();

/* the tabs that hold quests */
const QUEST_PANELS=['skyrim','dawnguard','dragonborn','subquests','bosses','treasures'];
/* row lists in page order, taken before any script moves or hides rows */
const ORDER_ROWS={};
(function(){
  const rows=p=>[...document.querySelectorAll('.panel[data-panel="'+p+'"] .q')];
  ORDER_ROWS.quests=QUEST_PANELS.flatMap(rows);
  [['locations','locations'],['spells','spells'],['shouts','shouts'],['enchanting','enchanting'],
   ['ingredients','reagents'],['perks','perks'],['collectibles','collectibles'],['books','books']]
   .forEach(([cat,panel])=>{ORDER_ROWS[cat]=rows(panel)});
})();
/* ROW_BY_KEY[cat]: row by its key, so adding or moving rows never shifts others */
const ROW_BY_KEY={};
Object.keys(ORDER_ROWS).forEach(cat=>{
  const m=ROW_BY_KEY[cat]=new Map();
  ORDER_ROWS[cat].forEach(q=>{if(q.dataset.key) m.set(q.dataset.key,q)});
});
const questKey=q=>{const idEl=q.querySelector('.q-id');return q.dataset.key||(idEl?idEl.textContent.trim():'')};
const TABLE_RULES=window.SteRules.compile(window.__STE_RULE_ROWS__||[]);
let RULE_EFFECTS={};
const ruleEffect=(cat,q)=>RULE_EFFECTS[cat]?.[q.dataset.key];
function rowAlternative(cat,q){
  const effect=ruleEffect(cat,q);
  return effect?effect.status==='alternative':cat==='quests'?QUEST_ALTERNATIVE.has(q.dataset.key):q.dataset.alternative==='1';
}
function ruleIsCounted(cat,q,natural){
  const effect=ruleEffect(cat,q);
  if(natural===undefined){
    const done=cat==='locations'?DISCOVERED_LOCATIONS.has(q.dataset.key):cat==='shouts'?LEARNED_SHOUT_WORDS.has(q.dataset.key):
      cat==='enchanting'?LEARNED_ENCHANTMENTS.has(q.dataset.key):cat==='ingredients'?INGREDIENT_MASKS[q.dataset.key]===15:
      cat==='books'?OBTAINED_BOOKS.has(q.dataset.item):cat==='collectibles'?OBTAINED_ITEMS.has(q.dataset.item):false;
    natural=q.dataset.optional!=='1'||done;
  }
  // Learned alternative spells still count.
  if(cat==='spells'&&rowAlternative(cat,q)&&LEARNED_SPELLS.has(q.dataset.key)) return true;
  return effect?.count==='exclude'?false:effect?.count==='include'?true:natural;
}
function renderAlternative(cat,q,sEl){
  sEl.querySelectorAll('.chip.alt').forEach(c=>c.remove());
  if(!rowAlternative(cat,q)) return false;
  sEl.querySelectorAll('.chip[data-role="status"]:not(.opt)').forEach(c=>c.remove());
  q.querySelectorAll(':scope > .rt-slot').forEach(c=>c.remove());
  const chip=document.createElement('span');
  chip.className='chip alt';chip.dataset.role='status';chip.dataset.status='alt';
  chip.innerHTML=ST.alt.icon+'<span>'+ST.alt.label+'</span>';
  sEl.insertBefore(chip,afterOptional(sEl));
  return true;
}
function applyRules(d){
  const model={};
  Object.entries(ORDER_ROWS).forEach(([cat,rows])=>{
    model[cat]=rows.map(q=>({key:q.dataset.key,addon:q.dataset.addon||'',plugin:q.dataset.plugin||'',
      rawKey:q.dataset.addon?q.dataset.key.slice(q.dataset.addon.length+1):q.dataset.key}));
  });
  const result=window.SteRules.evaluate(TABLE_RULES,d,model,{branches:window.__QUEST_TAGS__.branches});
  RULE_EFFECTS=result.effects;
  if(result.errors.length&&window.SteApp?.ruleErrors) window.SteApp.ruleErrors(result.errors);
  const sets={quests:QUEST_DONE,locations:DISCOVERED_LOCATIONS,spells:LEARNED_SPELLS,
    shouts:LEARNED_SHOUT_WORDS,enchanting:LEARNED_ENCHANTMENTS,perks:OBTAINED_PERKS,
    books:OBTAINED_BOOKS,collectibles:OBTAINED_ITEMS};
  Object.entries(ORDER_ROWS).forEach(([cat,rows])=>rows.forEach(q=>{
    const effect=ruleEffect(cat,q),key=cat==='perks'?q.dataset.perk:
      cat==='books'||cat==='collectibles'?q.dataset.item:q.dataset.key;
    const completed=effect?.status==='done',failed=effect?.status==='failed';
    const unavailable=rowAlternative(cat,q)&&cat!=='spells';
    if(cat==='ingredients'){
      if(completed) INGREDIENT_MASKS[key]=15;
      else if(unavailable) INGREDIENT_MASKS[key]=0;
    }else if(sets[cat]){
      if(completed) sets[cat].add(key);
      else if(failed||unavailable) sets[cat].delete(key);
    }
    if(cat==='quests'){
      if(completed||unavailable) QUEST_FAILED.delete(key);
      if(failed) QUEST_FAILED.add(key);
    }
    if(cat==='collectibles'&&q.dataset.required){
      if(completed) COLLECTIBLE_COUNTS[key]=+q.dataset.required;
      else if(unavailable) COLLECTIBLE_COUNTS[key]=0;
    }
  }));
}

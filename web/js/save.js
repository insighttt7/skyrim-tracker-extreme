/* plugin filter: TrackerData.load passes the save's plugins; set(null) shows everything */
window.TrackerPlugins = {
  set(list){
    LOADED_PLUGINS = list ? new Set(list.map(p => String(p).trim().toLowerCase())) : null;
    applyPluginFilter();
    refreshAll();
    applyAllFilters();
    document.querySelectorAll('.panel > .sec > .cat').forEach(c => {
      const rows = c.querySelectorAll('.q').length, cats = c.querySelectorAll('.cat').length;
      c.style.setProperty('--est', (62 + rows*48 + cats*60) + 'px');
    });
  },
  hidden(){ return PLUGIN_STASH.filter(([n]) => n.classList.contains('q')).length; },
  // rows that look like CC content but have no data-plugin: must be 0
  audit(){
    return [...document.querySelectorAll('.q')].filter(q =>
      !q.dataset.plugin && q.querySelector('.chip.ae')
    ).map(q => (q.closest('.panel').dataset.panel + ' | ' + q.querySelector('.q-n').textContent));
  }
};

/* save data -> page: TrackerData.load(json) fills every tab, rows found by key */
window.TrackerData=(function(){
  const RACES={ArgonianRace:'Argonian',BretonRace:'Breton',DarkElfRace:'Dark Elf',HighElfRace:'High Elf',ImperialRace:'Imperial',
    KhajiitRace:'Khajiit',NordRace:'Nord',OrcRace:'Orc',RedguardRace:'Redguard',WoodElfRace:'Wood Elf'};
  function raceName(eid){
    if(!eid) return '-';
    const vamp=/Vampire$/.test(eid), base=eid.replace(/Vampire$/,'');
    const n=RACES[base]||base.replace(/Race$/,'').replace(/([a-z])([A-Z])/g,'$1 $2');
    return vamp?n+' (Vampire)':n;
  }
  document.querySelectorAll('.player-info .p-v').forEach(value=>{
    value.addEventListener('mouseenter',()=>{
      if(value.scrollWidth>value.clientWidth) value.title=value.textContent;
      else value.removeAttribute('title');
    });
  });
  function setPV(title,key,val){
    // value cell next to the label (p-k) or, for the save number, next to its icon
    const pair=[...document.querySelectorAll('.player-info .pair')].find(p=>{
      const k=p.querySelector('.p-k'),ic=p.querySelector('.p-icon');
      return key?(k&&k.textContent.trim()===key):(ic&&ic.title===title);
    });
    if(pair) pair.querySelector('.p-v').textContent=(val===undefined||val===null||val==='')?'-':String(val);
  }
  /* playtime: "191.37.38" -> "191 h 37 min" */
  function playtimeText(s){
    const m=/^(\d+)\.(\d+)\.(\d+)$/.exec(String(s||'').trim());
    return m?(+m[1])+' h '+(+m[2])+' min':null;
  }
  /* in-game date: month 0 = Morning Star; day 0 was a Sundas */
  const WEEKDAYS=['Sundas','Morndas','Tirdas','Middas','Turdas','Fredas','Loredas'];
  const MONTHS=['Morning Star',"Sun's Dawn",'First Seed',"Rain's Hand",'Second Seed','Midyear',"Sun's Height",'Last Seed','Hearthfire','Frostfall',"Sun's Dusk",'Evening Star'];
  function ordinal(n){const t=n%100;return n+((t>10&&t<14)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'))}
  function calendarText(c){
    if(!c||!MONTHS[c.month]||!(c.day>0)||!(c.daysPassed>=0)) return null;
    return WEEKDAYS[Math.floor(c.daysPassed)%7]+', '+ordinal(c.day)+' of '+MONTHS[c.month]+', 4E '+c.year;
  }
  /* Warn only when this save uses USSEP without its active tracker compatibility add-on. */
  const USSEP='unofficial skyrim special edition patch.esp';
  const USSEP_COMPAT_ADDON='ussep-compatibility';
  const warnEl=document.querySelector('.player-info .ste-warn');
  const warnTip=document.createElement('div');warnTip.className='x-tip wrap patch-warning';document.body.appendChild(warnTip);
  // Installed files come from the app; active IDs come from this save's parsed add-on state.
  const addonEl=document.createElement('button');
  addonEl.type='button';addonEl.className='ste-addons';
  addonEl.setAttribute('aria-label','Add-ons');addonEl.setAttribute('aria-describedby','steAddonsTip');
  addonEl.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/></svg>';
  document.querySelector('.player-info').appendChild(addonEl);
  const addonTip=document.createElement('div');addonTip.className='x-tip wrap addon-tooltip';addonTip.id='steAddonsTip';
  addonTip.setAttribute('role','tooltip');document.body.appendChild(addonTip);
  const addonEscape=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function addonSummary(d){
    const installed=new Map();
    (Array.isArray(window.__STE_ADDONS__)?window.__STE_ADDONS__:[]).forEach(a=>{
      if(a&&a.id&&!installed.has(a.id))installed.set(a.id,a);
    });
    const active=d&&d.addons&&Array.isArray(d.addons.active)?d.addons.active:[];
    return {
      installed:[...installed.values()].map(a=>a.name||a.id),
      active:[...new Set(active)].filter(id=>!installed.get(id)?.error).map(id=>installed.get(id)?.name||id),
      loaded:!!d
    };
  }
  function updateAddonTooltip(d){
    const summary=addonSummary(d);
    const list=names=>names.length?names.map(n=>'<b>'+addonEscape(n)+'</b>').join(', '):'<span class="none">None</span>';
    addonTip.innerHTML='<div class="addon-tip-row">Installed add-ons: '+list(summary.installed)+'</div>'
      +'<div class="addon-tip-row">Active add-ons: '+(summary.loaded?list(summary.active):'<span class="none">Load a save</span>')+'</div>';
  }
  function showAddonTooltip(){
    warnTip.classList.remove('show');
    const anchor=addonEl.getBoundingClientRect(),right=document.querySelector('.ste-st').getBoundingClientRect().right,z=addonTip.currentCSSZoom||1;
    addonTip.style.left=(right-addonTip.getBoundingClientRect().width)/z+'px';addonTip.style.top=(anchor.bottom+8)/z+'px';
    addonTip.classList.add('show');
  }
  const hideAddonTooltip=()=>addonTip.classList.remove('show');
  addonEl.addEventListener('mouseenter',showAddonTooltip);addonEl.addEventListener('mouseleave',hideAddonTooltip);
  addonEl.addEventListener('focus',showAddonTooltip);addonEl.addEventListener('blur',hideAddonTooltip);
  updateAddonTooltip(null);
  // the text box opens under both buttons, its right edge on the Statistics button: the counters stay visible
  warnEl.addEventListener('mouseenter',()=>{
    hideAddonTooltip();
    const b=document.querySelector('.ste-st').getBoundingClientRect(),z=warnTip.currentCSSZoom||1;
    warnTip.style.left=(b.right-warnTip.getBoundingClientRect().width)/z+'px';warnTip.style.top=(b.bottom+8)/z+'px';
    warnTip.classList.add('show');
  });
  warnEl.addEventListener('mouseleave',()=>warnTip.classList.remove('show'));
  function setPluginWarning(d){
    const plugins=d&&d.plugins?[...(d.plugins.full||[]),...(d.plugins.light||[])]:[];
    const hasUSSEP=plugins.some(p=>String(p).trim().toLowerCase()===USSEP);
    // active is recomputed by the parser on initial load and every quiet add-on reload.
    const compatible=!!(d&&d.addons&&Array.isArray(d.addons.active)&&d.addons.active.includes(USSEP_COMPAT_ADDON));
    const show=hasUSSEP&&!compatible;
    warnTip.innerHTML=show?'This save contains <b>Unofficial Skyrim Special Edition Patch</b>. Install <b>USSEP - Compatibility</b> for accurate tracking.':'';
    warnEl.classList.toggle('on',show);
    if(!show) warnTip.classList.remove('show');
  }
  function setPlayer(d){
    const p=(d&&d.player)||{},sv=(d&&d.save)||{},pl=(d&&d.plugins)||{};
    const lvl=p.level!=null?String(p.level):'-';
    const num=document.querySelector('.avatar .num');num.textContent=lvl;num.dataset.len=String(Math.max(1,Math.min(5,lvl.length)));
    setPV('','Location:',p.location);
    setPV('','Player:',p.name);
    setPV('','Race:',d?raceName(p.race):'-');
    setPV('','Playtime:',playtimeText(p.playtime));
    setPV('','Date:',calendarText(p.calendar));
    setPV('','Plugins:',d&&pl.full?pl.full.length:null);
    setPV('','Light:',d&&pl.light?pl.light.length:null);
    setPV('','Save v:',sv.version);
    setPV('Save number','',sv.number);
    setPV('','Form v:',sv.formVersion);
    for(const key of ['magicka','health','stamina']){
      const value=document.querySelector('[data-vital="'+key+'"] .p-v');
      if(!value)continue;
      const format=n=>typeof n==='number'&&Number.isFinite(n)?String(Math.trunc(n)):'—';
      const current=document.createElement('span');current.className='vital-current';current.textContent=format(p[key]);
      const separator=document.createElement('span');separator.className='vital-separator';separator.textContent=':';
      const maximum=document.createElement('span');maximum.className='vital-maximum';maximum.textContent=format(p[key+'Max']);
      value.replaceChildren(current,separator,maximum);
    }
    const lb=document.getElementById('levelBar');
    lb.dataset.level=p.level!=null?p.level:'';lb.dataset.xp=p.xp||0;lb.dataset.xpMax=p.xpMax||0;
    setPluginWarning(d);
    updateAddonTooltip(d);
  }
  function clearAll(){
    RULE_EFFECTS={};
    QUEST_DONE.clear();QUEST_FAILED.clear();DISCOVERED_LOCATIONS.clear();LEARNED_SPELLS.clear();LEARNED_SHOUT_WORDS.clear();
    LEARNED_ENCHANTMENTS.clear();OBTAINED_PERKS.clear();OBTAINED_ITEMS.clear();OBTAINED_BOOKS.clear();
    Object.keys(COLLECTIBLE_COUNTS).forEach(k=>delete COLLECTIBLE_COUNTS[k]);
    Object.keys(INGREDIENT_MASKS).forEach(k=>delete INGREDIENT_MASKS[k]);
  }
  // exclude manual marks from comparisons
  function rowState(cat,q){
    switch(cat){
      case 'quests':{const k=questKey(q);return QUEST_FAILED.has(k)?-1:QUEST_DONE.has(k)?1:0}
      case 'locations':return +locationIsDone(q);
      case 'spells':return +LEARNED_SPELLS.has(q.dataset.key);
      case 'shouts':return +LEARNED_SHOUT_WORDS.has(q.dataset.key);
      case 'enchanting':return +LEARNED_ENCHANTMENTS.has(q.dataset.key);
      case 'perks':return +OBTAINED_PERKS.has(q.dataset.perk);
      case 'books':return +OBTAINED_BOOKS.has(q.dataset.item);
      case 'collectibles':return (OBTAINED_ITEMS.has(q.dataset.item)?1000:0)+(COLLECTIBLE_COUNTS[q.dataset.item]||0);
      case 'ingredients':return INGREDIENT_MASKS[q.dataset.key]||0;
    }
  }
  function snapshot(){
    const m=new Map();
    Object.keys(ORDER_ROWS).forEach(cat=>ORDER_ROWS[cat].forEach(q=>{if(q.isConnected&&!q.dataset.mark) m.set(q,rowState(cat,q))}));
    return m;
  }
  let prev=null;   // {name, number, rows}
  function compare(d){
    const name=d&&d.player&&d.player.name,num=d&&d.save&&d.save.number;
    if(d&&prev&&prev.name===name&&prev.number!==num){
      const items=[],seen=new Set();
      Object.keys(ORDER_ROWS).forEach(cat=>ORDER_ROWS[cat].forEach(q=>{
        if(!q.isConnected||!prev.rows.has(q)) return;
        const a=prev.rows.get(q),b=rowState(cat,q),id=cat+':'+q.dataset.key;
        if(a===b||seen.has(id)) return;
        seen.add(id);
        // a quest that lost its progress shows as not done; failed only when it really failed
        const kind=cat==='quests'?(b===1?'done':b===-1?'failed':'not'):cat==='ingredients'?((a&~b)?'not':'done'):(b>a?'done':'not');
        items.push({q,kind});
      }));
      window.ProgressBox.show(items,prev.number);
    }
    else window.ProgressBox.clear();
    prev=d?{name,number:num,rows:snapshot()}:null;
  }
  function each(cat,list,fn){
    (list||[]).forEach(k=>{const q=ROW_BY_KEY[cat].get(k);if(q) fn(q,k)});
  }
  // quiet reloads keep the previous comparison
  function load(d,quiet){
    SAVE_SHOWN=!!d;
    restorePluginNodes();   // rows hidden by the previous save's plugin filter come back first
    clearAll();
    const c=(d&&d.categories)||{};
    const done=k=>(c[k]&&c[k].done)||[];
    const ad=d&&d.addons;
    ADDON_ACTIVE=new Set(ad&&ad.active||[]);
    ADDON_HIDDEN={};
    Object.keys(ad&&ad.hidden||{}).forEach(k=>{ADDON_HIDDEN[k]=new Set(ad.hidden[k])});
    each('quests',done('quests'),q=>QUEST_DONE.add(questKey(q)));
    each('quests',(c.quests&&c.quests.failed)||[],q=>QUEST_FAILED.add(questKey(q)));
    // by the row's key, not its name: names can be translated
    each('locations',done('locations'),q=>DISCOVERED_LOCATIONS.add(q.dataset.key));
    each('spells',done('spells'),q=>LEARNED_SPELLS.add(q.dataset.key));
    each('shouts',done('shouts'),q=>LEARNED_SHOUT_WORDS.add(q.dataset.key));
    each('enchanting',done('enchanting'),q=>LEARNED_ENCHANTMENTS.add(q.dataset.key));
    each('perks',done('perks'),q=>OBTAINED_PERKS.add(q.dataset.perk));
    each('books',done('books'),q=>OBTAINED_BOOKS.add(q.dataset.item));
    each('collectibles',done('collectibles'),q=>OBTAINED_ITEMS.add(q.dataset.item));
    const counts=(c.collectibles&&c.collectibles.counts)||{};
    Object.keys(counts).forEach(k=>{const q=ROW_BY_KEY.collectibles.get(k);if(q) COLLECTIBLE_COUNTS[q.dataset.item]=+counts[k]||0});
    const known=(c.ingredients&&c.ingredients.known)||{};
    Object.keys(known).forEach(k=>{
      const q=ROW_BY_KEY.ingredients.get(k);if(!q) return;
      let m=0;String(known[k]).split('').forEach((ch,n)=>{if(ch==='Y') m|=1<<n});
      INGREDIENT_MASKS[q.dataset.key]=m;
    });
    setPlayer(d);
    loadMarks(d&&d.player&&d.player.name);   // Mark ticks of this character
    applyRules(d);
    renderQuestChips();
    const pl=d&&d.plugins?[...(d.plugins.full||[]),...(d.plugins.light||[])]:null;
    window.TrackerPlugins.set(pl);
    if(quiet&&prev) prev.rows=snapshot(); else compare(d);
    rebuildFiltersKeep();
    document.dispatchEvent(new Event('savefiltersready'));
    if(window.syncMiniProfile) window.syncMiniProfile();
    if(window.AdvancedBox) window.AdvancedBox.update(d);
    if(window.SettingsBox) window.SettingsBox.refresh();   // Mark ticks and Progress Changed of this save
  }
  function clear(){ load(null); }
  return {load,clear};
})();


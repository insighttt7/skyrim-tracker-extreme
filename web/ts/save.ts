/* plugin filter: the save loader passes the save's plugins; set(null) shows everything */
window.TrackerPlugins = {
  set(list,plugins=null){
    TrackerSearch.setPlugins(plugins,engineView?.forms);
    LOADED_PLUGINS = list ? new Set(list.map(p => String(p).trim().toLowerCase())) : null;
    applyPluginFilter();
    refreshAll();
    applyAllFilters();
    document.querySelectorAll<HTMLElement>('.panel > .sec > .cat').forEach(c => {
      const rows = c.querySelectorAll<HTMLElement>('.q').length, cats = c.querySelectorAll<HTMLElement>('.cat').length;
      c.style.setProperty('--est', (62 + rows*48 + cats*60) + 'px');
    });
  },
  hidden(){ return PLUGIN_STASH.filter(([n]) => n.classList.contains('q')).length; },
  // rows that look like cc content but have no data-plugin: must be 0
  audit(){
    return [...document.querySelectorAll<HTMLElement>('.q')].filter(q =>
      !q.dataset.plugin && q.querySelector<HTMLElement>('.chip.ae')
    ).map(q => ((q.closest<HTMLElement>('.panel')?.dataset.panel||'') + ' | ' + required(q.querySelector<HTMLElement>('.q-n')).textContent));
  }
};

/* save data -> page: the save loader fills every tab, rows found by key */
window.TrackerData=(function(){
  const RACES:Dict<string>={ArgonianRace:'Argonian',BretonRace:'Breton',DarkElfRace:'Dark Elf',HighElfRace:'High Elf',ImperialRace:'Imperial',
    KhajiitRace:'Khajiit',NordRace:'Nord',OrcRace:'Orc',RedguardRace:'Redguard',WoodElfRace:'Wood Elf'};
  function raceName(eid?:string){
    if(!eid) return '-';
    const vamp=/Vampire$/.test(eid), base=eid.replace(/Vampire$/,'');
    const n=RACES[base]||base.replace(/Race$/,'').replace(/([a-z])([A-Z])/g,'$1 $2');
    return vamp?n+' (Vampire)':n;
  }
  document.querySelectorAll<HTMLElement>('.player-info .p-v').forEach(value=>{
    value.addEventListener('mouseenter',()=>{
      if(value.scrollWidth>value.clientWidth) value.title=value.textContent;
      else value.removeAttribute('title');
    });
  });
  function setPV(title:string,key:string,val:unknown){
    // value cell next to the label (p-k) or, for the save number, next to its icon
    const pair=[...document.querySelectorAll<HTMLElement>('.player-info .pair')].find(p=>{
      const k=p.querySelector<HTMLElement>('.p-k'),ic=p.querySelector<HTMLElement>('.p-icon');
      return key?(k&&k.textContent.trim()===key):(ic&&ic.title===title);
    });
    if(pair) required(pair.querySelector<HTMLElement>('.p-v')).textContent=(val===undefined||val===null||val==='')?'-':String(val);
  }
  /* playtime: "191.37.38" -> "191 h 37 min" */
  function playtimeText(s?:string){
    const m=/^(\d+)\.(\d+)\.(\d+)$/.exec(String(s||'').trim());
    return m?(+m[1])+' h '+(+m[2])+' min':null;
  }
  /* in-game date: month 0 = morning star; day 0 was a sundas */
  const WEEKDAYS=['Sundas','Morndas','Tirdas','Middas','Turdas','Fredas','Loredas'];
  const MONTHS=['Morning Star',"Sun's Dawn",'First Seed',"Rain's Hand",'Second Seed','Midyear',"Sun's Height",'Last Seed','Hearthfire','Frostfall',"Sun's Dusk",'Evening Star'];
  function ordinal(n:number){const t=n%100;return n+((t>10&&t<14)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'))}
  function calendarText(c?:Calendar|null){
    if(!c||!MONTHS[c.month]||!(c.day>0)||!(c.daysPassed>=0)) return null;
    return WEEKDAYS[Math.floor(c.daysPassed)%7]+', '+ordinal(c.day)+' of '+MONTHS[c.month]+', 4E '+c.year;
  }
  /* warn only when this save uses ussep without its active tracker compatibility add-on */
  const USSEP='unofficial skyrim special edition patch.esp';
  const USSEP_COMPAT_ADDON='ussep-compatibility';
  const warnEl=required(document.querySelector<HTMLElement>('.player-info .ste-warn'));
  const warnTip=document.createElement('div');warnTip.className='x-tip wrap patch-warning';document.body.appendChild(warnTip);
  // installed files come from the app; active ids come from this save's parsed add-on state
  const addonEl=document.createElement('button');
  addonEl.type='button';addonEl.className='ste-addons';
  addonEl.setAttribute('aria-label','Add-ons');addonEl.setAttribute('aria-describedby','steAddonsTip');
  addonEl.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/></svg>';
  required(document.querySelector<HTMLElement>('.player-info')).appendChild(addonEl);
  const addonTip=document.createElement('div');addonTip.className='x-tip wrap addon-tooltip';addonTip.id='steAddonsTip';
  addonTip.setAttribute('role','tooltip');document.body.appendChild(addonTip);
  const addonEscape=(t:unknown)=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c));
  function addonSummary(d:SaveData|null){
    const installed=new Map<string,Addon>();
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
  function updateAddonTooltip(d:SaveData|null){
    const summary=addonSummary(d);
    const list=(names:string[])=>names.length?names.map(n=>'<b>'+addonEscape(n)+'</b>').join(', '):'<span class="none">None</span>';
    addonTip.innerHTML='<div class="addon-tip-row">Installed add-ons: '+list(summary.installed)+'</div>'
      +'<div class="addon-tip-row">Active add-ons: '+(summary.loaded?list(summary.active):'<span class="none">Load a save</span>')+'</div>';
  }
  function showAddonTooltip(){
    warnTip.classList.remove('show');
    const anchor=addonEl.getBoundingClientRect(),right=required(document.querySelector<HTMLElement>('.ste-st')).getBoundingClientRect().right,z=addonTip.currentCSSZoom||1;
    addonTip.style.left=(right-addonTip.getBoundingClientRect().width)/z+'px';addonTip.style.top=(anchor.bottom+8)/z+'px';
    addonTip.classList.add('show');
  }
  const hideAddonTooltip=()=>addonTip.classList.remove('show');
  addonEl.addEventListener('mouseenter',showAddonTooltip);addonEl.addEventListener('mouseleave',hideAddonTooltip);
  addonEl.addEventListener('focus',showAddonTooltip);addonEl.addEventListener('blur',hideAddonTooltip);
  updateAddonTooltip(null);
  // the text box opens under both buttons, its right edge on the statistics button: the counters stay visible
  warnEl.addEventListener('mouseenter',()=>{
    hideAddonTooltip();
    const b=required(document.querySelector<HTMLElement>('.ste-st')).getBoundingClientRect(),z=warnTip.currentCSSZoom||1;
    warnTip.style.left=(b.right-warnTip.getBoundingClientRect().width)/z+'px';warnTip.style.top=(b.bottom+8)/z+'px';
    warnTip.classList.add('show');
  });
  warnEl.addEventListener('mouseleave',()=>warnTip.classList.remove('show'));
  function setPluginWarning(d:SaveData|null){
    const plugins=d&&d.plugins?[...(d.plugins.full||[]),...(d.plugins.light||[])]:[];
    const hasUSSEP=plugins.some(p=>String(p).trim().toLowerCase()===USSEP);
    // active is recomputed by the parser on initial load and every quiet add-on reload
    const compatible=!!(d&&d.addons&&Array.isArray(d.addons.active)&&d.addons.active.includes(USSEP_COMPAT_ADDON));
    const show=hasUSSEP&&!compatible;
    warnTip.innerHTML=show?'This save contains <b>Unofficial Skyrim Special Edition Patch</b>. Install <b>USSEP - Compatibility</b> for accurate tracking.':'';
    warnEl.classList.toggle('on',show);
    if(!show) warnTip.classList.remove('show');
  }
  function setPlayer(d:SaveData|null){
    const p:Partial<PlayerData>=d?.player||{},sv:Partial<SaveData['save']>=d?.save||{},pl:Partial<Plugins>=d?.plugins||{};
    const lvl=p.level!=null?String(p.level):'-';
    const num=required(document.querySelector<HTMLElement>('.avatar .num'));num.textContent=lvl;num.dataset.len=String(Math.max(1,Math.min(5,lvl.length)));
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
    for(const key of ['magicka','health','stamina'] as const){
      const value=document.querySelector<HTMLElement>('[data-vital="'+key+'"] .p-v');
      if(!value)continue;
      const format=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)?String(Math.trunc(n)):'—';
      const current=document.createElement('span');current.className='vital-current';current.textContent=format(p[key]);
      const separator=document.createElement('span');separator.className='vital-separator';separator.textContent=':';
      const maximum=document.createElement('span');maximum.className='vital-maximum';maximum.textContent=format(p[`${key}Max`]);
      value.replaceChildren(current,separator,maximum);
    }
    const lb=required(document.getElementById('levelBar'));
    lb.dataset.level=String(p.level??'');lb.dataset.xp=String(p.xp||0);lb.dataset.xpMax=String(p.xpMax||0);
    setPluginWarning(d);
    updateAddonTooltip(d);
  }
  function clearAll(){
    engineView=null;
    RULE_EFFECTS={};
    QUEST_DONE.clear();QUEST_FAILED.clear();DISCOVERED_LOCATIONS.clear();LEARNED_SPELLS.clear();LEARNED_SHOUT_WORDS.clear();
    LEARNED_ENCHANTMENTS.clear();OBTAINED_PERKS.clear();OBTAINED_ITEMS.clear();OBTAINED_BOOKS.clear();
    Object.keys(COLLECTIBLE_COUNTS).forEach(k=>delete COLLECTIBLE_COUNTS[k]);
    Object.keys(INGREDIENT_MASKS).forEach(k=>delete INGREDIENT_MASKS[k]);
  }
  function each(cat:string,list:string[],fn:(q:HTMLElement,key:string)=>void){
    (list||[]).forEach(k=>{const q=ROW_BY_KEY[cat].get(k);if(q) fn(q,k)});
  }
  // quiet reloads keep the previous comparison
  function load(d:SaveData|null,quiet?:boolean){
    restorePluginNodes();   // rows hidden by the previous save's plugin filter come back first
    clearAll();
    const c=(d&&d.categories)||{};
    const done=(k:string)=>(c[k]&&c[k].done)||[];
    const ad=d&&d.addons;
    ADDON_ACTIVE=new Set(ad&&ad.active||[]);
    ADDON_HIDDEN={};
    Object.keys(ad&&ad.hidden||{}).forEach(k=>{if(ADDON_HIDDEN)ADDON_HIDDEN[k]=new Set(ad?.hidden[k])});
    if(!d?.engine){
      each('quests',done('quests'),q=>QUEST_DONE.add(questKey(q)));
      each('quests',(c.quests&&c.quests.failed)||[],q=>QUEST_FAILED.add(questKey(q)));
      // by the row's key, not its name: names can be translated
      each('locations',done('locations'),q=>DISCOVERED_LOCATIONS.add(attr(q,'key')));
      each('spells',done('spells'),q=>LEARNED_SPELLS.add(attr(q,'key')));
      each('shouts',done('shouts'),q=>LEARNED_SHOUT_WORDS.add(attr(q,'key')));
      each('enchanting',done('enchanting'),q=>LEARNED_ENCHANTMENTS.add(attr(q,'key')));
      each('perks',done('perks'),q=>OBTAINED_PERKS.add(attr(q,'perk')));
      each('books',done('books'),q=>OBTAINED_BOOKS.add(attr(q,'item')));
      each('collectibles',done('collectibles'),q=>OBTAINED_ITEMS.add(attr(q,'item')));
      const counts=(c.collectibles&&c.collectibles.counts)||{};
      Object.keys(counts).forEach(k=>{const q=ROW_BY_KEY.collectibles.get(k);if(q) COLLECTIBLE_COUNTS[attr(q,'item')]=+counts[k]||0});
      const known=(c.ingredients&&c.ingredients.known)||{};
      Object.keys(known).forEach(k=>{
        const q=ROW_BY_KEY.ingredients.get(k);if(!q) return;
        let m=0;String(known[k]).split('').forEach((ch,n)=>{if(ch==='Y') m|=1<<n});
        INGREDIENT_MASKS[attr(q,'key')]=m;
      });
    }
    setPlayer(d);
    loadMarks(d?.player?.name);   // mark ticks of this character
    if(d?.engine)installProgress(d.engine);
    else applyRules(d);
    renderQuestChips();
    const pl=d&&d.plugins?[...(d.plugins.full||[]),...(d.plugins.light||[])]:null;
    window.TrackerPlugins.set(pl,d?.plugins);
    SaveComparison.update(d,quiet);
    rebuildFiltersKeep();
    document.dispatchEvent(new Event('savefiltersready'));
    if(window.syncMiniProfile) window.syncMiniProfile();
    if(window.SaveDetails) window.SaveDetails.update(d);
    LoadState.rendered(d);
    if(window.Settings) window.Settings.refresh();
    try{window.TrackerStatistics.update(d)}catch(error){console.error(error)}
  }
  function clear(){ load(null); }
  return {load,clear};
})();


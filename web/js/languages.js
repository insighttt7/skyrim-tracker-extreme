  /* languages */
  // the app passes the files from lang\ (main.rs); English is built in
  const LANG_KEY='skyrim-tracker-lang';
  const SECTION={skyrim:'quests',dawnguard:'quests',dragonborn:'quests',subquests:'quests',bosses:'quests',treasures:'quests',locations:'locations',
    spells:'spells',shouts:'shouts',enchanting:'enchanting',reagents:'ingredients',perks:'perks',books:'books',collectibles:'collectibles'};
  // lang only on translated names: JA / ZH get their system font
  const HTML_LANG={JA:'ja',ZH:'zh-Hant',RU:'ru',PL:'pl',DE:'de',ES:'es',IT:'it',FR:'fr'};
  const langs=(Array.isArray(window.__STE_LANGS__)?window.__STE_LANGS__:[]).filter(l=>l&&/^[A-Z]{2}$/.test(l.code)&&l.code!=='EN'&&l.rows)
    .sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const all=[{code:'EN',name:'English'}].concat(langs);
  let cur='EN';
  try{const v=localStorage.getItem(LANG_KEY);if(v&&all.some(l=>l.code===v)) cur=v}catch(e){}

  // shouts: the dragon word in its own span (capitals by CSS)
  function shoutWord(n){
    if(n.querySelector('.dw')) return;
    const t=n.textContent,i=t.indexOf(' - ');if(i<1) return;
    n.textContent='';const w=document.createElement('span');w.className='dw';w.textContent=t.slice(0,i);n.append(w,t.slice(i));
  }
  function applyLang(){
    const L=langs.find(l=>l.code===cur),rows=L?L.rows:{};
    restorePluginNodes();   // rows hidden by the plugin filter get the language too
    document.querySelectorAll('.panel .q').forEach(q=>{
      const n=q.querySelector('.q-n'),sec=SECTION[q.closest('.panel').dataset.panel];
      if(!n||!sec) return;
      if(q.dataset.en===undefined) q.dataset.en=n.textContent;
      const t=translatedRowName(rows[sec],q.dataset.key,q.dataset.en,q.dataset.translationKey);
      // a search highlight keeps the old text: drop it, the filters draw it again
      delete n.dataset.raw;
      if(n.textContent!==t) n.textContent=t;
      if(sec==='shouts') shoutWord(n);
      const counter=q.dataset.required&&q.querySelector('.gem-widget');
      if(counter){
        const have=COLLECTIBLE_COUNTS[q.dataset.item]||0;
        counter.title=t+': '+have+' of '+q.dataset.required;
        counter.setAttribute('aria-label',counter.title);
      }
      if(t!==q.dataset.en&&HTML_LANG[cur]) n.lang=HTML_LANG[cur]; else n.removeAttribute('lang');
    });
    applyPluginFilter();
    if(typeof applyAllFilters==='function') applyAllFilters();
    if(window.ProgressBox) window.ProgressBox.render();
    if(window.AdvancedBox) window.AdvancedBox.setLanguage(rows,HTML_LANG[cur]||'');
  }

  // the list lives in the Settings box
  const list=window.SettingsBox.langList;
  function draw(){
    list.innerHTML=all.map(l=>'<li data-c="'+l.code+'"'+(l.code===cur?' class="on"':'')+'><span>'+esc(l.name)+'</span><span class="c">'+l.code+'</span></li>').join('');
  }
  function setLanguage(code){
    if(code===cur||!all.some(l=>l.code===code)) return;
    cur=code;
    try{if(cur==='EN')localStorage.removeItem(LANG_KEY);else localStorage.setItem(LANG_KEY,cur)}catch(e){}
    draw();applyLang();
  }
  window.setLanguage=setLanguage;
  list.addEventListener('click',e=>{const li=e.target.closest('li');if(li) setLanguage(li.dataset.c)});
  draw();
  document.querySelectorAll('.panel[data-panel="shouts"] .q .q-n').forEach(shoutWord);
  if(cur!=='EN') applyLang();
  // add-on rows stay hidden until a save is loaded: only now, so that every start-up step
  // (block bars, Collapse / Expand all, Townsfolk blocks) has seen their blocks and sections
  if(document.querySelector('.q[data-addon]')){applyPluginFilter();refreshAll();applyAllFilters()}

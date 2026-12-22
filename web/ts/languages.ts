(function(){
  /* languages */
  // the app passes the files from lang\ (main.rs); english is built in
  const LANG_KEY='skyrim-tracker-lang';
  const SECTION:Dict<string>={skyrim:'quests',dawnguard:'quests',dragonborn:'quests',subquests:'quests',bosses:'quests',treasures:'quests',locations:'locations',
    spells:'spells',shouts:'shouts',enchanting:'enchanting',ingredients:'ingredients',perks:'perks',books:'books',collectibles:'collectibles'};
  // lang only on translated names: ja / zh get their system font
  const HTML_LANG:Dict<string>={JA:'ja',ZH:'zh-Hant',RU:'ru',PL:'pl',DE:'de',ES:'es',IT:'it',FR:'fr'};
  const langs=(Array.isArray(window.__STE_LANGS__)?window.__STE_LANGS__:[]).filter(l=>l&&/^[A-Z]{2}$/.test(l.code)&&l.code!=='EN'&&l.rows)
    .sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const all:Language[]=[{code:'EN',name:'English',rows:{}}].concat(langs);
  let cur='EN';
  try{const v=localStorage.getItem(LANG_KEY);if(v&&all.some(l=>l.code===v)) cur=v}catch(e){}

  // shouts: the dragon word in its own span (capitals by css)
  function shoutWord(n:HTMLElement){
    if(n.querySelector<HTMLElement>('.dw')) return;
    const t=n.textContent,i=t.indexOf(' - ');if(i<1) return;
    n.textContent='';const w=document.createElement('span');w.className='dw';w.textContent=t.slice(0,i);n.append(w,t.slice(i));
  }
  function applyLang(){
    const L=langs.find(l=>l.code===cur),rows=L?L.rows:{};
    restorePluginNodes();   // rows hidden by the plugin filter get the language too
    document.querySelectorAll<HTMLElement>('.panel .q').forEach(q=>{
      const n=q.querySelector<HTMLElement>('.q-n'),sec=SECTION[q.closest<HTMLElement>('.panel')?.dataset.panel||''];
      if(!n||!sec) return;
      if(q.dataset.en===undefined) q.dataset.en=n.textContent;
      const t=translatedRowName(rows[sec],attr(q,'key'),q.dataset.en,q.dataset.translationKey);
      // a search highlight keeps the old text: drop it, the filters draw it again
      if(n.dataset.raw!==undefined||n.textContent!==t)n.textContent=t;
      delete n.dataset.raw;
      TrackerSearch.setName(q,t,rows[sec]?.[attr(q,'key')]);
      if(sec==='shouts') shoutWord(n);
      const counter=q.dataset.required&&q.querySelector<HTMLElement>('.gem-widget');
      if(counter){
        const have=COLLECTIBLE_COUNTS[attr(q,'item')]||0;
        counter.title=t+': '+have+' of '+q.dataset.required;
        counter.setAttribute('aria-label',counter.title);
      }
      if(t!==q.dataset.en&&HTML_LANG[cur]) n.lang=HTML_LANG[cur]; else n.removeAttribute('lang');
    });
    applyPluginFilter();
    if(typeof applyAllFilters==='function') applyAllFilters();
    if(window.ProgressChanged) window.ProgressChanged.render();
    if(window.SaveDetails) window.SaveDetails.setLanguage(rows,HTML_LANG[cur]||'');
  }

  // the list lives in the settings box
  const list=window.Settings.langList;
  function draw(){
    list.innerHTML=all.map(l=>'<li data-c="'+l.code+'"'+(l.code===cur?' class="on"':'')+'><span>'+esc(l.name)+'</span><span class="c">'+l.code+'</span></li>').join('');
  }
  function setLanguage(code:string){
    if(code===cur||!all.some(l=>l.code===code)) return;
    cur=code;
    try{if(cur==='EN')localStorage.removeItem(LANG_KEY);else localStorage.setItem(LANG_KEY,cur)}catch(e){}
    draw();applyLang();
  }
  window.setLanguage=setLanguage;
  window.currentLanguage=()=>cur;
  list.addEventListener('click',e=>{if(!(e.target instanceof Element))return;const li=e.target.closest<HTMLElement>('li');if(li) setLanguage(li.dataset.c||'')});
  draw();
  document.querySelectorAll<HTMLElement>('.panel[data-panel="shouts"] .q .q-n').forEach(shoutWord);
  if(cur!=='EN') applyLang();
  // add-on rows stay hidden until a save is loaded: only now, so that every start-up step
  // (block bars, collapse / expand all, townsfolk blocks) has seen their blocks and sections
  if(document.querySelector<HTMLElement>('.q[data-addon]')){applyPluginFilter();refreshAll();applyAllFilters()}

})();

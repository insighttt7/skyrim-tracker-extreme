/* save details */
window.AdvancedBox=(function(){
  const tabs=['collectibles','quests','books'];
  const states=new Map(tabs.map(cat=>[cat,{query:'',top:0,selected:null}]));
  const records=window.__STE_DETAIL_ROWS__;
  const key=r=>r._Key||r.Key;
  const editorIDs=r=>(r.EditorIDs||r.BaseEditorIDs||'').split('~').filter(Boolean);
  const candidates=r=>r.FormIDCandidates||r.BaseKeys||'';
  const plugins=r=>[...new Set(candidates(r).split('~').filter(Boolean).map(x=>x.split(':')[0]))];
  let cat='quests',data=null,translations={},nameLang='',order=new Intl.Collator('en',{sensitivity:'base',numeric:true});
  let filtered=[],selected=null,returnFocus=null,lockedScroll=null;
  const rowName=r=>translatedRowName(translations[cat],key(r),r.Name,r._TranslationKey);
  const locations=r=>{
    const hits=data?.storage?.[cat]?.[key(r)];
    return Array.isArray(hits)?hits:[];
  };
  const rules=window.__STE_RULE_ROWS__||[];
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const box=document.createElement('section');box.className='adv-box';box.tabIndex=-1;
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','false');box.setAttribute('aria-labelledby','advHeading');box.setAttribute('aria-keyshortcuts','F7');box.setAttribute('aria-hidden','true');box.inert=true;
  box.innerHTML='<div class="tip-head"><span class="tip-title" id="advHeading">Save Details</span></div>'
    +'<nav aria-label="Save categories"><button type="button" class="step" hidden aria-label="Scroll left">‹</button><div id="advStrip" role="tablist"></div><button type="button" class="step" hidden aria-label="Scroll right">›</button></nav>'
    +'<div class="adv-body"><aside class="adv-side"><div class="adv-side-head"><h2>QUESTS</h2><span class="adv-count"></span></div>'
    +'<div class="adv-search-wrap"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="6.5" cy="6.5" r="4.5"/><path d="M10 10l4 4"/></svg><input class="adv-search" type="text" placeholder="Search name or ID..." aria-label="Search by name, ID, plugin or house"><span class="adv-placeholder" aria-hidden="true">Search name or ID<span class="adv-search-dots">...</span></span></div>'
    +'<div class="adv-list" role="group" aria-label="Quests"></div>'
    +'</aside>'
    +'<div class="adv-main"></div></div><div class="adv-foot"><span>Nexus Mod Page: <a class="adv-mod-name" href="https://www.nexusmods.com/skyrimspecialedition/mods/193801" target="_blank" rel="noopener noreferrer">Skyrim Tracker Extreme</a></span><button class="pg-hide" type="button">Hide</button></div>';
  document.body.append(box);
  const list=box.querySelector('.adv-list'),main=box.querySelector('.adv-main'),search=box.querySelector('.adv-search');
  const strip=box.querySelector('#advStrip'),[left,right]=box.querySelectorAll('.step');
  const label=c=>c[0].toUpperCase()+c.slice(1);
  const nameLangAttr=r=>nameLang&&rowName(r)!==r.Name?' lang="'+esc(nameLang)+'"':'';
  function nameHtml(r){
    const text=rowName(r);
    if(nameLang!=='pl'||text===r.Name)return esc(text);
    return text.split(/([\p{L}\p{M}]+)/u).map((part,i)=>i%2?'<b class="adv-name-pl">'+esc(part)+'</b>':esc(part)).join('');
  }
  function copy(text,plugin=false){
    const value=esc(text);
    const label=plugin?value.replaceAll('.', '<span class="plugin-dot">.</span>'):value;
    return '<button type="button" class="copy'+(plugin?' plugin':'')+'" title="Copy '+value+'">'+label+'</button>';
  }
  function identity(r){
    const ids=editorIDs(r).map(id=>copy(id)).join(', ');
    const sources=plugins(r).map(p=>copy(p,true)).join(', ');
    return '<header class="adv-identity"><h2 class="adv-title"'+nameLangAttr(r)+' title="'+esc(rowName(r))+'">'+nameHtml(r)+'</h2>'+
      '<p class="adv-id">'+[ids,sources].filter(Boolean).join('<span class="sep">:</span>')+'</p></header>';
  }
  function itemDetails(r){
    const q=ROW_BY_KEY[cat].get(key(r)),item=q.dataset.item;
    const obtained=(cat==='books'?OBTAINED_BOOKS:OBTAINED_ITEMS).has(item);
    const unknown=data?.categories?.[cat]?.unknown?.includes(key(r));
    let status,color='';
    if(!data){status='Load a save to view status';color='adv-muted'}
    else if(rowAlternative(cat,q))status='Alternative line';
    else if(obtained){status='Obtained';color='doneText'}
    else if(unknown)status='Unknown';
    else if(q.dataset.required){
      const count=COLLECTIBLE_COUNTS[item]||0;
      status=count+' / '+q.dataset.required;
      if(count)color='partial';
    }else{status='Not obtained';color='notText'}
    const hits=locations(r);
    const rows=(hits.length?hits:[null]).map((h,i)=>{
      const storage=!h?'':h.localID?copy(h.localID)+copy(h.plugin,true)
        :h.cellFormID?'<span class="adv-muted">Cell</span> '+copy(h.cellFormID)+copy(h.plugin,true)
        :'<span class="adv-muted">Loose item</span>';
      return '<div class="storeRow"><div class="'+color+'">'+(i?'':esc(status))+'</div><div>'+esc(h?.house)+'</div><div>'+storage+'</div></div>';
    });
    return '<div class="storage"><div class="storageInner"><div class="storeRow"><h3>Status</h3><h3>House</h3><h3>Storage ID</h3></div>'+rows.join('')+'</div></div>';
  }
  const ruleId=r=>r._Addon?r._Addon+':'+r.RuleID:r.RuleID;
  const activeRule=r=>(!r._Addon||(data?.addons?.active||[]).includes(r._Addon))&&!(data?.addons?.hidden?.rules||[]).includes(ruleId(r));
  const fallbackFor=r=>rules.filter(f=>f.TypeRL==='QUEST'&&['done','failed'].includes(f.StatusRL)&&activeRule(f)&&String(f.KeyRL).split('~').some(t=>t===key(r)||t===r.Key));
  function stageData(r){
    const candidates=String(r.FormIDCandidates||'').split('~').map(s=>{
      const m=/^(.+):([a-f0-9]+)=/i.exec(s);return m?m[1].toLowerCase()+':'+parseInt(m[2],16).toString(16).toUpperCase().padStart(6,'0'):null;
    }).filter(Boolean);
    if(!data)return {stages:[],note:'Load a save to view stages'};
    if(!data.questStages)return {stages:[],note:'Stage history is unavailable in this export'};
    const found=candidates.filter(k=>Array.isArray(data.questStages[k]));
    if(!found.length){
      const unknown=candidates.some(k=>Object.hasOwn(data.questStages,k))
        ||(data.categories?.quests?.unknown||[]).includes(key(r));
      return {stages:[],note:unknown?'Stage data unavailable':'No stages recorded'};
    }
    const states=found.flatMap(k=>Array.isArray(data.questStageStates?.[k])?data.questStageStates[k]:[]);
    const stages=[...new Set(found.flatMap(k=>data.questStages[k]).filter(Number.isInteger))].sort((a,b)=>a-b).map(stage=>{
      const entries=states.filter(s=>s?.stage===stage);
      // a confirmed completion takes precedence across matching quest records
      if(entries.some(s=>s.status===1))return {stage,done:true};
      const notDone=entries.length>0&&entries.every(s=>s.status===0);
      return {stage,done:notDone?false:null};
    });
    return {stages,note:'No stages recorded'};
  }
  function renderList(){
    list.innerHTML=filtered.map((r,i)=>{
      const ids=editorIDs(r).join(', ');
      return '<button class="adv-quest'+(r===selected?' on':'')+'" type="button" data-index="'+i+'" aria-pressed="'+(r===selected)+'" title="'+esc([rowName(r),ids,r.Block].filter(Boolean).join(' · '))+'"><span'+nameLangAttr(r)+'>'+nameHtml(r)+'</span><small>'+esc(ids)+'</small></button>';
    }).join('');
    box.querySelector('.adv-count').textContent=filtered.length;
  }
  function renderDetails(){
    const r=selected;
    if(!filtered.length){
      if(!search.value.trim()){main.innerHTML='<div class="adv-empty">No entries available</div>';return}
      const template=document.getElementById('emptyState');
      if(template){
        const empty=template.cloneNode(true);empty.removeAttribute('id');empty.classList.add('show','adv-search-empty');
        empty.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
        const message=empty.querySelector('.s');message.textContent='No entries match ';
        const query=document.createElement('b');query.textContent='\u201c'+search.value.trim()+'\u201d';message.append(query);
        const clear=empty.querySelector('button');clear.removeAttribute('data-filter');clear.dataset.action='clear-search';clear.style.display='';
        main.replaceChildren(empty);
      }else main.innerHTML='<div class="adv-empty">Nothing found</div>';
      return;
    }
    if(cat!=='quests'){main.innerHTML=identity(r)+itemDetails(r);return}
    const f=stageData(r),overrides=String(r.OverrideMap||'').split('~').filter(Boolean);
    const completion=String(r.Category).trim().toLowerCase()==='override'
      ?overrides.map(s=>{const m=/^(.*):(\d+)$/.exec(s);return m?'<p class="adv-value">Stage '+esc(m[2])+'</p>':'<p class="adv-value">'+esc(s)+'</p>'}).join('')
      :'<p class="adv-value">Flag</p>';
    const fb=[...new Set(fallbackFor(r).map(f=>String(f.EditorIDFB||f.KeyFB).trim()).filter(Boolean))];
    const fallback=fb.length?fb.map(id=>'<p class="adv-value">'+copy(id)+'</p>').join(''):'<p class="adv-muted">No fallback</p>';
    // stage labels do not change saved states
    const markerStages=field=>new Set(String(r[field]||'').split('~')
      .map(value=>value.trim()).filter(value=>/^\d+$/.test(value)).map(Number));
    const completeStages=markerStages('StageComplete'),failedStages=markerStages('StageFailed');
    const stages=f.stages.map(s=>{
      const labels=[];
      if(completeStages.has(s.stage))labels.push('<span class="adv-stage-label complete">StageComplete:</span>');
      if(failedStages.has(s.stage))labels.push('<span class="adv-stage-label failed">StageFailed:</span>');
      const label=labels.length?labels.join(' '):'Stage:';
      return '<div class="adv-stage"><span>'+label+' <span class="adv-stage-number">'+s.stage+'</span></span><span class="adv-stage-state '+(s.done===true?'done':s.done===false?'not':'unknown')+'">'+(s.done===true?'Done':s.done===false?'Not done':'Unknown')+'</span></div>';
    }).join('')||'<p class="adv-muted">'+esc(f.note)+'</p>';
    main.innerHTML=identity(r)
      +'<div class="adv-columns"><section class="adv-column"><h3>Stages in Save</h3><div class="adv-stage-list">'+stages+'</div>'
      +'</section>'
      +'<section class="adv-column"><h3>Tracking Conditions</h3><div class="adv-condition"><p class="adv-condition-label">Completion</p>'+completion+'</div></section>'
      +'<section class="adv-column"><h3>Fallback</h3>'+fallback+'</section></div>';
  }
  function fit(){
    const panel=document.getElementById('playerPanel');
    // the player panel is hidden until the first save loads
    const rect=(panel.offsetWidth?panel:panel.closest('.wrap')).getBoundingClientRect(),zoom=box.currentCSSZoom||1;
    const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
    const sideExpansion=96/2.54;
    const width=Math.max(0,Math.min(rect.width+2*sideExpansion*zoom,vw-28));
    const left=Math.max(14,Math.min(rect.left+(rect.width-width)/2,vw-width-14));
    box.style.width=width/zoom+'px';box.style.height=vh/zoom+'px';
    box.style.left=left/zoom+'px';box.style.top='0';
    box.style.bottom='0';
    arrows();
  }
  function show(){
    refresh(list.scrollTop);
    returnFocus=document.activeElement;window.SettingsBox?.hide();
    if(!lockedScroll)lockedScroll={x:scrollX,y:scrollY};
    document.documentElement.classList.add('adv-page-locked');
    box.inert=false;box.setAttribute('aria-hidden','false');fit();box.classList.add('on');box.focus({preventScroll:true});
  }
  function hide(){
    if(!box.classList.contains('on'))return;
    box.classList.remove('on');box.inert=true;box.setAttribute('aria-hidden','true');
    document.documentElement.classList.remove('adv-page-locked');
    const restore=lockedScroll;lockedScroll=null;
    if(restore&&(scrollX!==restore.x||scrollY!==restore.y))window.scrollTo({left:restore.x,top:restore.y,behavior:'instant'});
    if(returnFocus?.isConnected){if(returnFocus.closest('.st-box'))document.querySelector('.set-btn')?.focus({preventScroll:true});else returnFocus.focus({preventScroll:true})}
  }
  box.querySelector('.pg-hide').addEventListener('click',hide);
  box.addEventListener('click',e=>{
    if(e.target.closest('.adv-mod-name')&&window.__TAURI__){
      e.preventDefault();window.SteApp?.openNexus?.();return;
    }
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.action==='clear-search'){search.value='';refresh();search.focus();return;}
    if(b.dataset.index!=null){selected=filtered[+b.dataset.index];
      list.querySelectorAll('button').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on))});renderDetails();
    }

  });
  function refresh(top=0){
    const query=search.value.trim().toLowerCase();
    filtered=records[cat].filter(r=>{
      if(cat==='quests'&&r.Category.trim().toLowerCase()==='handle')return false;
      const q=ROW_BY_KEY[cat].get(key(r));
      if(!q||!q.isConnected)return false;
      if(!query)return true;
      return [rowName(r),r.Name,key(r),...editorIDs(r),candidates(r),...locations(r).flatMap(h=>[h.house,h.localID,h.cellFormID,h.plugin])]
        .join(' ').toLowerCase().includes(query);
    }).sort((a,b)=>order.compare(rowName(a),rowName(b))||order.compare(key(a),key(b)));
    if(!filtered.includes(selected))selected=filtered[0];
    renderList();renderDetails();list.scrollTop=top;
  }
  function arrows(){
    const width=[...strip.children].reduce((sum,b)=>sum+b.offsetWidth,0);
    left.hidden=right.hidden=width<=strip.parentElement.clientWidth;
    left.disabled=strip.scrollLeft<1;
    right.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;
  }
  function selectTab(next){
    if(next===cat&&strip.querySelector('.active'))return;
    states.set(cat,{query:search.value,top:list.scrollTop,selected});
    cat=next;
    const state=states.get(cat);
    selected=state.selected;
    search.value=state.query;
    box.querySelector('.adv-side-head h2').textContent=label(cat);
    list.setAttribute('aria-label',label(cat));
    for(const button of strip.children){
      const on=button.dataset.category===cat;
      button.classList.toggle('active',on);
      button.setAttribute('aria-selected',String(on));
    }
    refresh(state.top);
    arrows();
  }
  for(const name of tabs){
    const button=document.createElement('button');
    button.type='button';button.dataset.category=name;button.textContent=label(name);
    button.setAttribute('role','tab');
    button.addEventListener('click',()=>selectTab(name));
    strip.append(button);
  }
  left.onclick=()=>strip.scrollBy(-strip.clientWidth*.75,0);
  right.onclick=()=>strip.scrollBy(strip.clientWidth*.75,0);
  strip.addEventListener('scroll',arrows);
  search.addEventListener('input',()=>refresh());
  selectTab(cat);
  // prevent scrolling past the active pane
  box.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    const area=e.target.closest('.adv-list,.adv-column,.storage,#advStrip');
    if(!area||(e.deltaY<0&&area.scrollTop<=0)||(e.deltaY>0&&area.scrollTop+area.clientHeight>=area.scrollHeight-1))e.preventDefault();
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented)return;
    if(e.key==='F7'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){
      e.preventDefault();
      if(!e.repeat)box.classList.contains('on')?hide():show();
      return;
    }
    if(e.key==='Escape'){hide();return;}
  });
  const scrollArea=target=>target.closest('.adv-list,.adv-column,.storage,#advStrip,.adv-search-empty,.pg-box.on .pg-list');
  document.addEventListener('wheel',e=>{
    if(box.classList.contains('on')&&!e.ctrlKey&&!scrollArea(e.target))e.preventDefault();
  },{passive:false,capture:true});
  document.addEventListener('touchmove',e=>{
    if(box.classList.contains('on')&&!scrollArea(e.target))e.preventDefault();
  },{passive:false,capture:true});
  addEventListener('resize',()=>{if(box.classList.contains('on'))fit()});
  addEventListener('scroll',()=>{
    if(lockedScroll&&(scrollX!==lockedScroll.x||scrollY!==lockedScroll.y))
      window.scrollTo({left:lockedScroll.x,top:lockedScroll.y,behavior:'instant'});
  },{passive:true});
  new ResizeObserver(()=>{if(box.classList.contains('on'))fit()}).observe(document.getElementById('playerPanel'));
  document.fonts?.ready.then(()=>{if(box.classList.contains('on'))fit()});
  return {show,hide,update(d){
      data=d;
      if(box.classList.contains('on'))refresh(list.scrollTop);
    },
    setLanguage(names,lang){
      translations=names||{};nameLang=lang||'';
      order=new Intl.Collator(nameLang||'en',{sensitivity:'base',numeric:true});
      selected=null;
      for(const state of states.values()){state.selected=null;state.top=0}
      refresh();
    }};
})();


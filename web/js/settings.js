/* Settings box (F6, gear button); the mirror of Progress Changed on the right */
window.SettingsBox=(function(){
  const GEAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
    +'<path d="M9.17 5.16L9.87 2.23L14.13 2.23L14.83 5.16L16.5 6.13L19.4 5.27L21.53 8.96L19.34 11.03L19.34 12.97L21.53 15.04L19.4 18.73L16.5 17.87L14.83 18.84L14.13 21.77L9.87 21.77L9.17 18.84L7.5 17.87L4.6 18.73L2.47 15.04L4.66 12.97L4.66 11.03L2.47 8.96L4.6 5.27L7.5 6.13Z"/><circle cx="12" cy="12" r="3.2"/></svg>';
  const row=(id,name,desc,ctl)=>'<div class="st-row" data-r="'+id+'"><span class="t"><span class="n">'+name+'</span>'+(desc!=null?'<span class="d">'+desc+'</span>':'')+'</span>'+ctl+'</div>';
  const btn=(a,l)=>'<button class="st-btn" type="button" data-a="'+a+'">'+l+'</button>';
  const CHECK='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>';
  const cb=a=>'<button class="st-cb" type="button" data-a="'+a+'">'+CHECK+'</button>';
  // Add-ons: one row each; a broken one is red with the reason
  const ADDONS=Array.isArray(window.__STE_ADDONS__)?window.__STE_ADDONS__:[];
  const OFF_KEY='skyrim-tracker-addons-off';
  const addonsOff=()=>{try{const v=JSON.parse(localStorage.getItem(OFF_KEY)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}};
  function addonAvailable(id){
    const a=ADDONS.find(a=>a.id===id);
    return !!(a&&!a.error&&SAVE_SHOWN&&LOADED_PLUGINS?.has(String(a.plugin).trim().toLowerCase()));
  }
  const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const addonRows=ADDONS.map(a=>a.error
    ?'<div class="st-row bad" title="'+esc(a.name)+'"><span class="t"><span class="n">'+esc(a.name)+'</span><span class="d">Damaged - details in data\\error.log</span></span>'
      +'<button class="st-cb" type="button" disabled>'+CHECK+'</button></div>'
    :'<div class="st-row" title="'+esc(a.name)+'"><span class="t"><span class="n">'+esc(a.name)+'</span><span class="d">v'+esc(a.version)+' - '+esc(a.author)+'</span></span>'
      +'<button class="st-cb" type="button" data-a="addon" data-id="'+esc(a.id)+'" disabled>'+CHECK+'</button></div>').join('');
  const box=document.createElement('div');box.className='st-box';
  box.innerHTML='<div class="tip-head"><span class="tip-title">Settings</span></div><div class="st-body">'
    +'<div class="st-sec"><div class="st-h">Language</div><ul class="st-lang"></ul></div>'
    +(ADDONS.length?'<div class="st-sec"><div class="st-h">Add-ons</div><div class="st-addon-list" role="group" aria-label="Installed add-ons">'+addonRows+'</div></div>':'')
    +'<div class="st-sec"><div class="st-h">Mark</div>'+row('mark','Reset Mark ticks','',btn('mark','Reset'))+'</div>'
    +'<div class="st-sec"><div class="st-h">View</div>'+row('eid','Show Editor IDs',null,cb('eid'))
      +row('fast','Fast loading','Skip loading animations',cb('fast'))+'</div>'
    +'<div class="st-sec"><div class="st-h">Tools</div>'
      +row('advanced','Save Details','Quest stages, item storage',btn('advanced','Open'))
      +row('data','Open data folder','Settings, error log',btn('data','Open'))
      +row('pc','Reset Progress Changed','Clears the list of changes',btn('pc','Reset'))
      +row('reset','Reset view settings','Theme, language, filters and layout',btn('reset','Reset'))
      +row('export','Export not done','Entries not done, as a CSV file',btn('export','Export'))+'</div>'
    +'</div><div class="st-foot"><span class="vs"><b></b><span></span></span><button class="pg-hide" type="button">Hide</button></div>';
  document.body.appendChild(box);
  const R=id=>box.querySelector('.st-row[data-r="'+id+'"]'),A=a=>box.querySelector('[data-a="'+a+'"]');
  R('advanced').querySelector('button').title='Save Details (F7)';
  A('fast').setAttribute('role','checkbox');
  A('fast').setAttribute('aria-label','Fast loading');
  const vb=box.querySelector('.vs b'),vs=box.querySelector('.vs span');
  vb.textContent='STE'+(window.__STE_VERSION__?' v'+window.__STE_VERSION__:'');
  const NOTE='Skyrim Tracker Extreme';vs.textContent=NOTE;
  // a short result line in the footer, then the name again
  let msgT=null;
  function note(t){vs.textContent=t;vs.classList.add('msg');clearTimeout(msgT);msgT=setTimeout(()=>{vs.textContent=NOTE;vs.classList.remove('msg')},2600)}
  // buttons that act at once ask first: the second click within 3 s does it
  function confirmClick(b,fn){
    if(b.classList.contains('ask')){b.classList.remove('ask');b.textContent=b.dataset.l;fn();return}
    b.dataset.l=b.textContent;b.textContent='Sure?';b.classList.add('ask');
    setTimeout(()=>{if(b.classList.contains('ask')){b.classList.remove('ask');b.textContent=b.dataset.l}},3000);
  }
  // the gear takes the place of the language button
  const gear=document.createElement('button');gear.className='theme-btn set-btn';gear.type='button';gear.title='Settings (F6 or Ctrl+,)';gear.innerHTML=GEAR;
  gear.setAttribute('aria-keyshortcuts','F6 Control+,');
  document.querySelector('.topbar > .right').append(gear);
  const fit=()=>{
    const r=window.zoomRatio();
    box.style.transform='scale('+(1/r)+')';
    box.style.height='calc((100vh - 28px) * '+r+')';
  };
  const app=window.SteApp||{};
  // View: Editor IDs on the right of the rows (search still finds them when hidden)
  const EID_KEY='skyrim-tracker-eid';
  const showEid=()=>!document.body.classList.contains('no-eid');
  function setEid(on){
    document.body.classList.toggle('no-eid',!on);
    try{if(on)localStorage.removeItem(EID_KEY);else localStorage.setItem(EID_KEY,'0')}catch(e){}
  }
  try{if(localStorage.getItem(EID_KEY)==='0') document.body.classList.add('no-eid')}catch(e){}
  function refresh(){
    const n=markOwner==='-'?0:MARK_DONE.size;
    R('mark').querySelector('.d').textContent=markOwner==='-'?'Load a save to check':markOwner+': '+n+(n===1?' tick':' ticks');
    A('mark').disabled=!n;
    A('pc').disabled=!window.ProgressBox.has();
    A('eid').classList.toggle('on',showEid());
    A('fast').classList.toggle('on',TrackerLoader.fastLoading);
    A('fast').setAttribute('aria-checked',String(TrackerLoader.fastLoading));
    const off=addonsOff();
    box.querySelectorAll('[data-a="addon"]').forEach(b=>{
      const available=addonAvailable(b.dataset.id);
      b.disabled=!available||reloading;
      const addon=ADDONS.find(a=>a.id===b.dataset.id);
      const missing=available?(addon.requires||[]).filter(id=>!ADDON_ACTIVE?.has(id)):[];
      b.closest('.st-row').querySelector('.d').textContent=missing.length?'Inactive - requires '+missing.join(', '):'v'+addon.version+' - '+addon.author;
      b.classList.toggle('on',available&&!off.includes(b.dataset.id));
    });
  }
  function show(){window.AdvancedBox.hide();refresh();fit();box.classList.add('on');window.ProgressBox.hide()}
  function hide(){box.classList.remove('on')}
  gear.addEventListener('click',()=>{box.classList.contains('on')?hide():show();gear.blur()});
  box.querySelector('.pg-hide').addEventListener('click',hide);
  box.addEventListener('click',e=>{
    const b=e.target.closest('[data-a]');if(!b) return;
    switch(b.dataset.a){
      case 'advanced':window.AdvancedBox.show();break;
      case 'eid':setEid(!showEid());refresh();break;
      case 'fast':TrackerLoader.fastLoading=!TrackerLoader.fastLoading;refresh();break;
      case 'addon':{
        // the save is read again with or without the add-on
        if(reloading||TrackerLoader.busy||!addonAvailable(b.dataset.id)) break;
        const off=addonsOff(),id=b.dataset.id,i=off.indexOf(id);
        if(i<0) off.push(id); else off.splice(i,1);
        reloadCovered(off);
        break;
      }
      case 'mark':confirmClick(b,()=>{
        MARK_DONE.clear();
        refreshMarks(ORDER_ROWS.quests.filter(q=>q.dataset.mark));
        refresh();note('Mark ticks reset');
      });break;
      case 'export':exportNotDone();break;
      case 'data':if(app.openData){app.openData();note('Opened in Explorer')}break;
      case 'pc':window.ProgressBox.clear();refresh();note('Progress Changed reset');break;
      case 'reset':confirmClick(b,()=>{resetSettings();refresh();note('View settings reset')});break;
    }
  });
  let reloading=false;
  async function reloadCovered(off){
    if(!app.reloadSave||!SAVE_SHOWN) return;
    reloading=true;
    refresh();
    const cover=document.getElementById('themeFade')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'themeFade'}));
    const animate=!reducedMotion()&&!!cover.animate;
    let timer;
    try{
      if(animate){
        cover.style.background=THEME_BG[currentTheme()];
        await fadeCover(cover,true).finished;
      }
      // a late result cannot replace the rows after the timeout
      const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(['timeout',0]),30000)});
      const json=await Promise.race([app.reloadSave(off),timeout]);
      window.TrackerData.load(JSON.parse(json),true);
      if(off.length) localStorage.setItem(OFF_KEY,JSON.stringify(off));
      else localStorage.removeItem(OFF_KEY);
    }catch(error){
      const [kind,index]=Array.isArray(error)?error:['unknown',0];
      if(kind==='busy'||kind==='timeout') note('Save busy. Try again');
      else TrackerLoader.reloadError(kind,index);
    }finally{
      clearTimeout(timer);
      reloading=false;
      refresh();
      if(animate) requestAnimationFrame(()=>requestAnimationFrame(()=>fadeCover(cover,false)));
    }
  }
  // the rows of the global "Not done" filter, one line per row, in tab order
  function exportNotDone(){
    const csv=v=>/[;"\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;
    const lines=['Tab;Block;Name;ID'];
    SEARCH_ORDER.forEach(p=>{
      const panel=document.querySelector('.panel[data-panel="'+p+'"]');if(!panel) return;
      const tab=(document.querySelector('.tab[data-tab="'+p+'"],.pill[data-tab="'+p+'"]')||{}).textContent||HIDDEN_LABELS[p]||p;
      panel.querySelectorAll('.q').forEach(q=>{
        if(!rowStatuses(q).some(s=>GLOBAL_NOT.includes(s))) return;
        const blocks=[];let c=q.parentElement.closest('.cat');
        while(c){blocks.unshift(c.querySelector(':scope > .cat-h .cat-t').textContent.replace('▶','').trim());c=c.parentElement.closest('.cat')}
        const n=q.querySelector('.q-n'),id=q.querySelector('.q-id');
        lines.push([tab.trim(),blocks.join(' / '),n?n.textContent.trim():'',id?id.textContent.trim():q.dataset.key||''].map(csv).join(';'));
      });
    });
    const name='STE not done'+(markOwner!=='-'?' - '+markOwner:'')+'.csv';
    if(app.exportCsv) app.exportCsv(name,'\ufeff'+lines.join('\r\n')+'\r\n').then(ok=>{if(ok) note((lines.length-1)+' entries exported')});
  }
  // theme, compact rows, language, filters and View; the open tab and Mark ticks stay
  function resetSettings(){
    if(requestedTheme()!=='light') applyTheme('light');
    try{localStorage.removeItem(THEME_KEY)}catch(e){}
    window.setDense(false);
    window.setLanguage('EN');
    try{localStorage.removeItem(FILTER_KEY)}catch(e){}
    currentFilter='all';
    rebuildFiltersKeep();
    setEid(true);
    TrackerLoader.fastLoading=false;
  }
  addEventListener('resize',()=>{if(box.classList.contains('on')) fit()});
  box.addEventListener('wheel',e=>{
    if(e.ctrlKey) return;
    const list=e.target.closest('.st-addon-list');
    const b=list&&list.scrollHeight>list.clientHeight?list:box.querySelector('.st-body');
    if(!b.contains(e.target)||b.scrollHeight<=b.clientHeight) e.preventDefault();
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){hide();return}
    if(e.key!=='F6'&&!ctrlShortcut(e,'Comma')) return;
    e.preventDefault();
    if(!e.repeat) box.classList.contains('on')?hide():show();
  });
  return {show,hide,refresh,get reloading(){return reloading},langList:box.querySelector('.st-lang')};
})();

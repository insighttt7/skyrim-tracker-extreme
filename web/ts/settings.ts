window.Settings=(function(){
  const row=(id:string,name:string,desc:string|null,ctl:string)=>'<div class="settings-row" data-r="'+id+'"><span class="t"><span class="n">'+name+'</span>'+(desc!=null?'<span class="d">'+desc+'</span>':'')+'</span>'+ctl+'</div>';
  const btn=(a:string,l:string)=>'<button class="panel-button settings-btn" type="button" data-a="'+a+'">'+l+'</button>';
  const CHECK='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>';
  const cb=(a:string)=>'<button class="settings-cb" type="button" data-a="'+a+'">'+CHECK+'</button>';
  const ADDONS:Addon[]=Array.isArray(window.__STE_ADDONS__)?window.__STE_ADDONS__:[];
  // damaged manifests may claim the id of a valid add-on
  const byId=new Map(ADDONS.filter(a=>!a.error).map(a=>[a.id,a]));
  const OFF_KEY='skyrim-tracker-addons-off';
  const addonsOff=()=>{try{const v=JSON.parse(localStorage.getItem(OFF_KEY)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}};
  function addonAvailable(id:string){
    const a=byId.get(id);
    return !!(a&&!a.error&&LoadState.current&&LOADED_PLUGINS?.has(String(a.plugin).trim().toLowerCase()));
  }
  const esc=(t:unknown)=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const addonRows=ADDONS.map(a=>{
    const name=esc(a.name||a.id||'Unknown add-on');
    const info=a.version&&a.author?'v'+esc(a.version)+' - '+esc(a.author):'Version unavailable';
    return '<div class="settings-row"><span class="t"><span class="n">'+name+'</span>'
      +'<span class="d">'+info+'</span><span class="d">'+esc(a.plugin||'Plugin unavailable')+'</span>'
      +'<span class="settings-status"></span></span>'
      +'<button class="settings-cb" type="button" role="checkbox" aria-label="'+name+'" disabled'
      +(a.error?'':' data-a="addon" data-id="'+esc(a.id)+'"')+'>'+CHECK+'</button></div>';
  }).join('');
  const box=document.createElement('div');box.className='settings-box';
  box.innerHTML='<div class="tip-head"><span class="tip-title">Settings</span></div><div class="settings-body">'
    +'<div class="settings-sec"><div class="settings-h">Language</div><ul class="settings-lang"></ul></div>'
    +(ADDONS.length?'<div class="settings-sec"><div class="settings-h">Add-ons</div><div class="settings-addon-list" role="group" aria-label="Installed add-ons">'+addonRows+'</div></div>':'')
    +'<div class="settings-sec"><div class="settings-h">View</div>'
      +row('eid','Show Editor IDs',null,cb('eid'))
      +row('motion','UI animations',null,cb('motion'))
      +row('graphite','Skia Graphite','Requires restart',cb('graphite'))
      +row('fast','Fast loading','Skip loading animations',cb('fast'))+'</div>'
    +'<div class="settings-sec"><div class="settings-h">Tools</div>'
      +row('save-details','Save Details','Quest stages, item storage',btn('save-details','Open'))
      +row('changes','Progress Changed','Changes between saves',btn('changes','Open'))
      +row('data','Open data folder','Settings, error log',btn('data','Open'))
      +row('export','Export not done','Entries not done, as a CSV file',btn('export','Export'))+'</div>'
    +'<div class="settings-sec"><div class="settings-h">Reset</div>'
      +row('mark','Reset Mark ticks','',btn('mark','Reset'))
      +row('reset','Reset view settings','Theme, language, filters and layout',btn('reset','Reset'))
      +row('pc','Reset Progress Changed','Clears the list of changes',btn('pc','Reset'))+'</div>'
    +'</div><div class="settings-foot"><span class="vs"><b></b><span role="status"></span></span><button class="panel-button panel-hide" type="button">Hide</button></div>';
  document.body.appendChild(box);
  const R=(id:string)=>required(box.querySelector<HTMLElement>('.settings-row[data-r="'+id+'"]'),id);
  const A=(a:string)=>required(box.querySelector<HTMLButtonElement>('[data-a="'+a+'"]'),a);
  for(const id of ['eid','motion','graphite','fast']){
    A(id).setAttribute('role','checkbox');
    A(id).setAttribute('aria-label',required(R(id).querySelector<HTMLElement>('.n')).textContent);
  }
  const addonControls=[...box.querySelectorAll<HTMLElement>('.settings-addon-list .settings-row')].map(row=>({
    button:required(row.querySelector<HTMLButtonElement>('button')),status:required(row.querySelector<HTMLElement>('.settings-status'))
  }));
  const vb=required(box.querySelector<HTMLElement>('.vs b')),vs=required(box.querySelector<HTMLElement>('.vs span'));
  vb.textContent='STE'+(window.__STE_VERSION__?' v'+window.__STE_VERSION__:'');
  const NOTE='Skyrim Tracker Extreme';vs.textContent=NOTE;
  let messageTimer=0,markTimer=0;
  function note(text:string,error=false){
    clearTimeout(messageTimer);
    vs.textContent=text;
    vs.className=error?'error':'msg';
    messageTimer=setTimeout(()=>{vs.textContent=NOTE;vs.className=''},error?5000:2600);
  }
  function cancelMark(){
    clearTimeout(markTimer);
    const b=A('mark');
    b.classList.remove('ask');
    b.textContent='Reset';
  }
  function resetMarks(){
    const b=A('mark');
    if(!b.classList.contains('ask')){
      b.textContent='Sure?';
      b.classList.add('ask');
      markTimer=setTimeout(cancelMark,3000);
      return;
    }
    cancelMark();
    MARK_DONE.clear();
    refreshMarks(ORDER_ROWS.quests.filter(q=>q.dataset.mark));
    note('Mark ticks reset');
  }
  let toolBusy=false;
  async function runTool(action:()=>Promise<string>,success:string|(()=>string),failure:string){
    if(toolBusy||LoadState.busy)return;
    toolBusy=true;
    try{
      const result=await action();
      if(result==='ok') note(typeof success==='function'?success():success);
      else if(result!=='busy'&&result!=='cancel') note(failure,true);
    }catch(error){
      note(failure,true);
    }finally{
      toolBusy=false;
    }
  }
  const gear=required(document.querySelector<HTMLButtonElement>('.topbar .set-btn'));
  const fit=()=>{
    const r=window.zoomRatio();
    box.style.transform='scale('+(1/r)+')';
    box.style.height='calc((100vh - 28px) * '+r+')';
  };
  const app=window.SteApp||{};
  const GRAPHITE_KEY='skyrim-tracker-skia-graphite';
  let graphite=true;
  try{graphite=localStorage.getItem(GRAPHITE_KEY)!=='false'}catch(e){}
  const startupGraphite=graphite;
  const graphiteHint=required(R('graphite').querySelector<HTMLElement>('.d'));
  graphiteHint.id='graphiteHint';
  A('graphite').setAttribute('aria-describedby',graphiteHint.id);
  function setGraphite(on:boolean){
    graphite=on;
    try{localStorage.setItem(GRAPHITE_KEY,String(on))}catch(e){}
  }
  const EID_KEY='skyrim-tracker-eid';
  const showEid=()=>!document.body.classList.contains('no-eid');
  function setEid(on:boolean){
    document.body.classList.toggle('no-eid',!on);
    try{if(on)localStorage.removeItem(EID_KEY);else localStorage.setItem(EID_KEY,'0')}catch(e){}
  }
  try{if(localStorage.getItem(EID_KEY)==='0') document.body.classList.add('no-eid')}catch(e){}
  function refresh(){
    A('export').disabled=A('data').disabled=LoadState.busy;
    A('save-details').disabled=!window.SaveDetails.canOpen();
    const n=markOwner==='-'?0:MARK_DONE.size;
    required(R('mark').querySelector<HTMLElement>('.d')).textContent=markOwner==='-'?'Load a save to check':markOwner+': '+n+(n===1?' tick':' ticks');
    A('mark').disabled=!n||LoadState.busy;
    if(!n)cancelMark();
    A('changes').disabled=!window.ProgressChanged.has()||!LoadState.canOpenPanel;
    A('pc').disabled=!window.ProgressChanged.has()||LoadState.busy;
    for(const [id,on] of [['eid',showEid()],['motion',!UIAnimations.disabled],['graphite',graphite],['fast',TrackerLoader.fastLoading]] as const){
      A(id).classList.toggle('on',on);
      A(id).setAttribute('aria-checked',String(on));
    }
    graphiteHint.textContent=graphite===startupGraphite?'Requires restart':'Restart STE to apply';
    const off=new Set(addonsOff());
    for(const {button,status} of addonControls){
      const id=button.dataset.id||'',addon=byId.get(id);
      const available=addonAvailable(id);
      const enabled=available&&!off.has(id);
      button.disabled=!available||!LoadState.canReload;
      button.classList.toggle('on',enabled);
      button.setAttribute('aria-checked',String(enabled));
      let label,color='';
      if(!addon){label='Damaged - details in data\\error.log';color='error'}
      else if(!LoadState.current)label='Load a save to enable';
      else if(!available){label='Plugin not found in save';color='error'}
      else if(!enabled)label='Inactive';
      else if(addon.requires?.some(dep=>!ADDON_ACTIVE?.has(dep))){
        label='Inactive - missing dependencies';color='error';
      }else{label='Active';color='active'}
      status.textContent='Status: '+label;
      status.className='settings-status '+color;
    }
  }
  function show(){if(!LoadState.canOpenPanel)return;window.SaveDetails.hide();refresh();fit();box.classList.add('on');window.ProgressChanged.hide()}
  function hide(){cancelMark();box.classList.remove('on')}
  document.addEventListener('savefiltersready',cancelMark);
  document.addEventListener('savestart',cancelMark);
  gear.addEventListener('click',()=>{box.classList.contains('on')?hide():show();gear.blur()});
  required(box.querySelector<HTMLElement>('.panel-hide')).addEventListener('click',hide);
  box.addEventListener('click',e=>{if(!(e.target instanceof Element))return;
    const b=e.target.closest<HTMLElement>('[data-a]');if(!b) return;
    switch(b.dataset.a){
      case 'save-details':window.SaveDetails.show();break;
      case 'changes':window.ProgressChanged.open();break;
      case 'graphite':setGraphite(!graphite);refresh();break;
      case 'motion':UIAnimations.disabled=!UIAnimations.disabled;refresh();break;
      case 'eid':setEid(!showEid());refresh();break;
      case 'fast':TrackerLoader.fastLoading=!TrackerLoader.fastLoading;refresh();break;
      case 'addon':{
        // the save is read again with or without the add-on
        if(LoadState.busy||!b.dataset.id||!addonAvailable(b.dataset.id)) break;
        const off=addonsOff(),id=b.dataset.id,i=off.indexOf(id);
        if(i<0) off.push(id); else off.splice(i,1);
        reloadCovered(off);
        break;
      }
      case 'mark':resetMarks();break;
      case 'export':if(!toolBusy)exportNotDone();break;
      case 'data':runTool(()=>app.openData(),'Opened in Explorer','Could not open folder');break;
      case 'pc':window.ProgressChanged.clear();refresh();note('Progress Changed reset');break;
      case 'reset':resetSettings();refresh();note('View settings reset');break;
    }
  });
  async function reloadCovered(off:string[]){
    const session=LoadState.current?.data.engine?.session;
    if(!app.reloadSave||!session||!LoadState.canReload)return;
    const cover=document.getElementById('themeFade')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'themeFade'}));
    const animate=!reducedMotion()&&!!cover.animate;
    try{
      const changed=await TrackerLoader.reload(async()=>{
        if(animate){
          cover.style.background=THEME_BG[currentTheme()];
          await fadeCover(cover,true).finished;
        }
        return app.reloadSave(off,session);
      });
      if(!changed)return;
      if(off.length)localStorage.setItem(OFF_KEY,JSON.stringify(off));
      else localStorage.removeItem(OFF_KEY);
      refresh();
    }catch(error){
      app.settingsSaved(false);
    }finally{
      if(animate)requestAnimationFrame(()=>requestAnimationFrame(()=>fadeCover(cover,false)));
    }
  }
  function exportNotDone(){
    const source=engineView?{session:engineView.session,language:window.currentLanguage(),marks:[...MARK_DONE]}:notDoneCsv();
    let count='count' in source?source.count:0;
    const name='STE not done'+(markOwner!=='-'?' - '+markOwner:'')+'.csv';
    runTool(async()=>{
      const [result,size]=await app.exportCsv(name,source);
      if('session' in source)count=size;
      return result;
    },()=>count+' entries exported','Could not export CSV');
  }
  function resetSettings(){
    if(requestedTheme()!=='light') applyTheme('light');
    try{localStorage.removeItem(THEME_KEY)}catch(e){}
    window.setCompactRows(false);
    window.setLanguage('EN');
    try{localStorage.removeItem(FILTER_KEY)}catch(e){}
    currentFilter='all';
    rebuildFiltersKeep();
    setEid(true);
    UIAnimations.disabled=false;
    setGraphite(true);
    TrackerLoader.fastLoading=false;
  }
  addEventListener('resize',()=>{if(box.classList.contains('on')) fit()});
  box.addEventListener('wheel',e=>{
    if(e.ctrlKey) return;
    const b=required(box.querySelector<HTMLElement>('.settings-body'));
    if(!(e.target instanceof Node&&b.contains(e.target))||b.scrollHeight<=b.clientHeight) e.preventDefault();
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){hide();return}
    if(e.key!=='F6'&&!ctrlShortcut(e,'Comma')) return;
    e.preventDefault();
    if(!e.repeat) box.classList.contains('on')?hide():show();
  });
  return {show,hide,refresh,get reloading(){return LoadState.phase==='Reloading'},langList:required(box.querySelector<HTMLElement>('.settings-lang'))};
})();

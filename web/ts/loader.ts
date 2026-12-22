const TrackerLoader=(function(){
  const STAGES=['Reading save','Decompressing','Plugins','Change forms','Quests','Locations','Spells','Shouts','Enchanting','Ingredients','Perks','Collectibles','Books','Building tracker'];
  // minimum time per stage
  const STEP_MS=20;
  const FAST_KEY='skyrim-tracker-fast-loading';
  let fastLoading=false;
  try{fastLoading=localStorage.getItem(FAST_KEY)==='true'}catch(e){}
  const card=required(document.getElementById('preCard')),bar=required(document.getElementById('preBar')),pct=required(document.getElementById('prePct')),stg=required(document.getElementById('preStage'));
  const steps=[...document.querySelectorAll<HTMLElement>('#preSteps .stp')];
  const chooseBtn=required(document.getElementById('chooseBtn')),chooseLabel=required(document.getElementById('chooseLabel'));
  let cur=0;
  // got: the parser's stage; cur: the one shown (never ahead of got)
  let got=0,timer=0;
  const setCard=(s:string)=>{card.dataset.state=s};
  function showPre(on:boolean){
    document.body.classList.toggle('app-pre',on);
    if(window.refreshSticky) window.refreshSticky();
  }
  function setChoose(name:string|null){
    if(name){chooseBtn.classList.add('has-file');chooseLabel.textContent=name;chooseBtn.title=name;}
    else{chooseBtn.classList.remove('has-file');chooseLabel.textContent='Choose .ess file';chooseBtn.title='Choose .ess file (F4 or Ctrl+O)';}
  }
  function show(i:number){
    cur=Math.max(0,Math.min(i,STAGES.length));
    const p=Math.round(cur/STAGES.length*100);
    bar.style.width=p+'%';pct.textContent=p+'%';
    stg.innerHTML=cur<STAGES.length?(STAGES[cur]+'&hellip; <span>'+(cur+1)+' / '+STAGES.length+'</span>'):'Done';
    steps.forEach((s,k)=>{s.classList.toggle('done',k<cur);s.classList.toggle('run',k===cur);s.classList.remove('fail')});
  }
  const LAST=STAGES.length-1;
  function tick(){
    timer=0;
    // next stage once the parser is there; the last one when it has finished
    const next=cur+1;
    if(next<LAST?got>=next:LoadState.operation?.pending){show(next);if(next===LAST){build();return}timer=setTimeout(tick,STEP_MS)}
    else timer=setTimeout(tick,30);
  }
  function halt(){clearTimeout(timer);timer=0}
  function stage(i:number){
    if(LoadState.phase==='Loading')got=Math.max(got,i);
  }
  let loadId=0;
  function begin(kind:SaveOperation['kind']='Loading'){
    if(!LoadState.begin(kind))return false;
    window.Settings?.refresh();
    return true;
  }
  function settle(outcome:'success'|'cancel'|'failure'){
    LoadState.settle(outcome);
    window.Settings?.refresh();
  }
  // a previous load can still be waiting for paint after the parser returns
  function resetPlayback(){
    loadId++;
    halt();
    if(shutter){shutter.remove();shutter=null}
  }
  function start(name:string){
    if(!LoadState.busy)begin();
    if(!LoadState.start(name,fastLoading))return;
    window.Settings?.refresh();
    document.dispatchEvent(new Event('savestart'));
    resetPlayback();
    prepareTracker();
    got=0;
    // fast loading leaves the current save and its file label untouched until success
    if(LoadState.operation?.fast)return;
    window.SaveDetails.hide();
    setChoose(name);
    required(document.getElementById('preFile')).innerHTML='<b></b>';
    required(document.querySelector<HTMLElement>('#preFile b')).textContent=name;
    setCard('loading');showPre(true);window.scrollTo(0,0);
    show(0);timer=setTimeout(tick,STEP_MS);
  }
  const frames=(n:number)=>new Promise<void>(r=>{const f=()=>--n<=0?r():requestAnimationFrame(f);requestAnimationFrame(f)});
  let warming:Promise<void>|null=null;
  let warmed=false;
  async function warmUp(){
    const shell=document.getElementById('stickyShell');
    const panel=document.querySelector<HTMLElement>('.panel[data-panel="bosses"]');
    if(!shell||!panel||!document.body.classList.contains('app-pre'))return;
    // keep the real controls interactive while the sticky transition paints
    const layer=document.createElement('div');
    layer.className='sticky-shell warm-header';
    layer.inert=true;
    for(const node of document.querySelectorAll('#stickyShell .topbar,#stickyShell .player-panel,#stickyShell .tabs-row,.pills-row,.filters-row'))layer.append(node.cloneNode(true));
    layer.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
    // draw partially filled bars and the xp arc before the first save supplies values
    for(const bar of layer.querySelectorAll<HTMLElement>('.mbar i,.prog .bar i,.sbar i'))bar.style.width='50%';
    layer.querySelector('.xp2 .arc')?.setAttribute('stroke-dashoffset','100');
    const bar=layer.querySelector<HTMLElement>('.topbar');
    const inert=panel.inert;
    panel.inert=true;
    panel.classList.add('warm-panel');
    try{
      shell.after(layer);
      const paint=async()=>{
        await frames(2);
        if(!layer.isConnected||!bar||getComputedStyle(bar).position!=='sticky')return;
        layer.classList.add('stuck');
        bar.classList.add('tb-stuck');
        await frames(3);
        for(const animation of layer.getAnimations({subtree:true})){
          if(animation instanceof CSSTransition)animation.finish();
        }
        await frames(3);
      };
      await Promise.race([paint(),new Promise(r=>setTimeout(r,1500))]);
    }finally{
      layer.remove();
      panel.classList.remove('warm-panel');
      panel.inert=inert;
    }
  }
  function prepareTracker(){
    if(warmed||warming||!window.__TAURI__)return;
    warming=warmUp().catch(console.error).then(()=>{warmed=true;warming=null});
  }
  window.addEventListener('ste-reveal',()=>{
    // let the webview process the initial cursor before painting the hidden header
    const ready=()=>{
      window.removeEventListener('mousemove',ready);
      clearTimeout(fallback);
      requestAnimationFrame(prepareTracker);
    };
    const fallback=setTimeout(ready,300);
    window.addEventListener('mousemove',ready,{once:true});
  },{once:true});
  /* the shutter: a copy of the background over the tabs (99.9% opaque, so the tabs still get drawn) */
  let shutter:HTMLElement|null=null;
  function shutterOn(below:number){
    if(!shutter){
      shutter=required(document.querySelector<HTMLElement>('.bg-base')).cloneNode(true) as HTMLElement;
      shutter.classList.add('bg-shutter');
      document.body.appendChild(shutter);
    }
    shutter.style.clipPath='inset('+Math.max(0,Math.round(below))+'px 0 0 0)';
    const pics=[...shutter.querySelectorAll<HTMLImageElement>('img')].map(i=>i.decode?i.decode().catch(()=>{}):0);
    return Promise.race([Promise.all(pics),new Promise(r=>setTimeout(r,500))]).then(()=>frames(2));
  }
  function shutterOff(){
    const s=shutter;
    if(!s) return;
    const remove=()=>{s.remove();if(shutter===s)shutter=null};
    if(reducedMotion()||!s.animate){remove();return}
    s.animate([{opacity:.999},{opacity:0}],{duration:300,easing:'ease'}).onfinish=remove;
  }
  // parser finished: the card plays on to "building tracker"
  function done(data:SaveData){
    if(!data)return fail('not_save');
    if(!LoadState.receive(data))return;
    if(LoadState.operation?.fast){finish();return}
    got=LAST;
  }
  // paint the last loader step before building the rows
  function build(){
    const id=loadId;
    halt();
    // let the step colours finish: building the rows blocks the page
    const fades=card.getAnimations({subtree:true}).filter(a=>a instanceof CSSTransition).map(a=>a.finished.catch(()=>{}));
    Promise.all(fades).then(()=>frames(2)).then(()=>{
      if(id!==loadId)return;
      finish();
    });
  }
  function finish(){
    const id=loadId;
    const op=LoadState.operation;
    if(!op?.pending)return;
    if(warming){
      warming.then(()=>{if(id===loadId&&op===LoadState.operation)finish()});
      return;
    }
    const data=op.pending;
    try{window.TrackerData.load(data)}catch(error){console.error(error);fail('unknown',LAST);return}
    if(op.fast){
      setChoose(LoadState.current?.name??null);
      document.body.classList.add('has-save');
      showPre(false);setCard('done');window.scrollTo(0,0);
      settle('success');
      if(window.syncMiniProfile)window.syncMiniProfile();
      return;
    }
    show(STAGES.length);setCard('done');
    const t0=performance.now();
    const top=()=>required(document.querySelector<HTMLElement>('.topbar')).getBoundingClientRect().bottom;
    shutterOn(card.getBoundingClientRect().bottom+8).then(()=>{
      if(id!==loadId)return;
      setTimeout(()=>{
        if(id!==loadId)return;
        document.body.classList.add('has-save');
        if(shutter) shutter.style.clipPath='inset('+Math.max(0,Math.round(top()))+'px 0 0 0)';
        showPre(false);
        settle('success');
        if(window.syncMiniProfile) window.syncMiniProfile();
        // the first drawing of the tabs happens under the shutter, then it fades
        frames(3).then(()=>{
          if(id!==loadId)return;
          shutterOff();
        });
      },Math.max(0,200-(performance.now()-t0)));
    });
  }
  const MSG:Dict<[string|null,string]>={
    read:["Couldn't open this save","Check that the file is still available and readable."],
    table:["Couldn't read a tracker table","Check the installed add-ons and see <b>error.log</b> in the data folder."],
    not_save:["This isn't a Skyrim save","The file doesn't look like a Skyrim save. Pick a <b>.ess</b> file from your Saves folder."],
    corrupt:["The save file is damaged","The save could not be read. It may be incomplete or still being written by the game. Try again in a few seconds, or pick another save."],
    category:[null,"The tracker couldn't read the <b>{what}</b> data in this save. Try loading a different save."],
    timeout:["Loading timed out","The previous save is still open. Try again when loading finishes."],
    stale:["This save is no longer active","Choose the save again to continue."],
    unknown:["Couldn't read this save","Something went wrong while reading this save. Try loading a different save."],
    needs_app:["Open saves in the app","Reading a <b>.ess</b> save needs the Skyrim Tracker Extreme app. In a browser, pick the <b>.tracker.json</b> file written by ste-parse."]
  };
  function fail(kind:string,index?:number,what?:string){
    const op=LoadState.operation;
    if(!op)return;
    resetPlayback();
    window.SaveDetails.hide();
    settle('failure');
    const m=MSG[kind]||MSG.unknown;
    const i=(typeof index==='number')?index:(op.fast?got:cur);
    const name=what||STAGES[i]||'';
    required(document.getElementById('erTitle')).textContent=m[0]||('Something went wrong while reading '+name);
    required(document.getElementById('erMsg')).innerHTML=m[1].replace('{what}',name.replace(/</g,'&lt;'));
    required(document.getElementById('erFile')).innerHTML='<b></b>';required(document.querySelector<HTMLElement>('#erFile b')).textContent=op.name||'';
    const box=required(document.getElementById('erSteps'));box.innerHTML='';
    steps.forEach((s,k)=>{const c=s.cloneNode(true) as HTMLElement;c.classList.remove('run','done','fail');if(k<i)c.classList.add('done');if(k===i)c.classList.add('fail');box.appendChild(c)});
    setChoose(LoadState.current?.name??null); // the open save (if any) is untouched
    setCard('error');showPre(true);window.scrollTo(0,0);
    if(!document.querySelector('.settings-box.on,.progress-changed-box.on')){
      required(document.getElementById(LoadState.current?'erBack':'erChoose')).focus({preventScroll:true});
    }
  }
  function isTracker(value:unknown):value is SaveData{
    const record=(v:unknown):v is Dict<unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
    const strings=(v:unknown)=>Array.isArray(v)&&v.every(item=>typeof item==='string');
    const dictionary=(v:unknown,valid:(item:unknown)=>boolean)=>record(v)&&Object.values(v).every(valid);
    const category=(v:unknown)=>record(v)&&
      ['done','failed','unknown'].every(key=>v[key]===undefined||strings(v[key]))&&
      (v.counts===undefined||dictionary(v.counts,Number.isFinite))&&
      (v.known===undefined||dictionary(v.known,item=>typeof item==='string'));
    if(!record(value)||value.format!=='skyrim-tracker/2')return false;
    const {save,player,plugins,addons,categories}=value;
    // validate collections before rendering clears the previous save
    return record(save)&&typeof save.file==='string'&&
      record(player)&&typeof player.name==='string'&&(player.race==null||typeof player.race==='string')&&
      record(plugins)&&strings(plugins.full)&&strings(plugins.light)&&dictionary(categories,category)&&
      (addons==null||record(addons)&&strings(addons.active)&&dictionary(addons.hidden,strings));
  }
  async function reload(request:()=>Promise<SaveData|null>){
    if(!begin('Reloading'))return false;
    try{
      const data=await request();
      if(!data){settle('cancel');return false}
      window.TrackerData.load(data,true);
      settle('success');
      return true;
    }catch(error){
      const kind=error instanceof Object&&'kind' in error&&typeof error.kind==='string'?error.kind:'unknown';
      const index=error instanceof Object&&'stage' in error&&typeof error.stage==='number'?error.stage:0;
      if(kind==='busy')settle('cancel');
      else fail(kind,index);
      return false;
    }
  }
  function cancel(){
    const op=LoadState.operation;
    if(op?.kind!=='Loading'||op.pending)return;
    if(op.name!==null){
      resetPlayback();
      setChoose(LoadState.current?.name??null);
      showPre(op.origin!=='Ready');
      setCard(op.origin==='Error'?'error':'empty');
    }
    settle('cancel');
  }
  essInput.addEventListener('click',e=>{if(!begin())e.preventDefault()});
  essInput.addEventListener('cancel',cancel);
  function pick(file:File){
    if(!LoadState.busy)begin();
    const op=LoadState.operation;
    if(op?.kind!=='Loading'||op.name!==null)return;
    if(/\.json$/i.test(file.name)){
      const rd=new FileReader();
      rd.onload=()=>{
        if(op!==LoadState.operation)return;
        let data:unknown;
        try{data=JSON.parse(String(rd.result))}catch(e){}
        if(!isTracker(data)){start(file.name);return fail('not_save')}
        start(data.save.file||file.name);
        // imported files have no live rust session
        delete data.engine;
        done(data);
      };
      rd.onerror=()=>{if(op===LoadState.operation){start(file.name);fail('unknown')}};
      rd.onabort=()=>{if(op===LoadState.operation)cancel()};
      try{rd.readAsText(file)}catch{start(file.name);fail('read')}
      return;
    }
    start(file.name);fail('needs_app');
  }
  required(document.getElementById('erChoose')).addEventListener('click',()=>(document.getElementById('essInput') as HTMLInputElement).click());
  required(document.getElementById('erBack')).addEventListener('click',()=>{
    if(!LoadState.back())return;
    const restore=card.contains(document.activeElement);
    showPre(false);setCard('empty');
    window.Settings.refresh();
    if(!restore)return;
    const saved=LoadState.current;
    const focusSearch=()=>{
      if(LoadState.phase!=='Ready'||LoadState.current!==saved)return;
      if(document.activeElement!==document.body&&!card.contains(document.activeElement))return;
      if(document.querySelector('.settings-box.on,.progress-changed-box.on,.save-details-box.on'))return;
      searchInput.focus({preventScroll:true});
    };
    focusSearch();
    if(document.activeElement!==searchInput)requestAnimationFrame(focusSearch);
  });
  return {
    begin,cancel,start,stage,done,fail,pick,reload,STAGES,
    get busy(){return LoadState.busy},
    get fastLoading(){return fastLoading},
    set fastLoading(on){
      fastLoading=!!on;
      try{localStorage.setItem(FAST_KEY,String(fastLoading))}catch(e){}
    }
  };
})();
window.TrackerLoader=TrackerLoader;


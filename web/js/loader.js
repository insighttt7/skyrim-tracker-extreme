/* loader API for the app: start(fileName), stage(0..13), done(), fail(kind, index, what);
   kind: 'not_save' | 'corrupt' | 'category' | 'unknown'. In a browser a .tracker.json can be picked */
const TrackerLoader=(function(){
  const STAGES=['Reading save','Decompressing','Plugins','Change forms','Quests','Locations','Spells','Shouts','Enchanting','Ingredients','Perks','Collectibles','Books','Building tracker'];
  // minimum time per stage
  const STEP_MS=20;
  const FAST_KEY='skyrim-tracker-fast-loading';
  let fastLoading=false,fast=false;
  try{fastLoading=localStorage.getItem(FAST_KEY)==='true'}catch(e){}
  const card=document.getElementById('preCard'),bar=document.getElementById('preBar'),pct=document.getElementById('prePct'),stg=document.getElementById('preStage');
  const steps=[...document.querySelectorAll('#preSteps .stp')];
  const chooseBtn=document.getElementById('chooseBtn'),chooseLabel=document.getElementById('chooseLabel'),sBox=document.getElementById('searchBox');
  let loadedName=null,pendingName=null,cur=0;
  // got: the parser's stage; cur: the one shown (never ahead of got)
  let got=-1,parsed=false,playing=false,timer=null;
  const setCard=s=>{card.dataset.state=s};
  function showPre(on){
    document.body.classList.toggle('app-pre',on);
    if(window.refreshSticky) window.refreshSticky();
  }
  function setChoose(name){
    if(name){chooseBtn.classList.add('has-file');chooseLabel.textContent=name;chooseBtn.title=name;}
    else{chooseBtn.classList.remove('has-file');chooseLabel.textContent='Choose .ess file';chooseBtn.title='Choose .ess file (F4 or Ctrl+O)';}
  }
  function show(i){
    cur=Math.max(0,Math.min(i,STAGES.length));
    const p=Math.round(cur/STAGES.length*100);
    bar.style.width=p+'%';pct.textContent=p+'%';
    stg.innerHTML=cur<STAGES.length?(STAGES[cur]+'&hellip; <span>'+(cur+1)+' / '+STAGES.length+'</span>'):'Done';
    steps.forEach((s,k)=>{s.classList.toggle('done',k<cur);s.classList.toggle('run',k===cur);s.classList.remove('fail')});
  }
  const LAST=STAGES.length-1;
  function tick(){
    timer=null;
    // next stage once the parser is there; the last one when it has finished
    const next=cur+1;
    if(next<LAST?got>=next:parsed){show(next);if(next===LAST){build();return}timer=setTimeout(tick,STEP_MS)}
    else timer=setTimeout(tick,30);
  }
  function play(){playing=true;got=0;parsed=false;show(0);clearTimeout(timer);timer=setTimeout(tick,STEP_MS)}
  function halt(){playing=false;clearTimeout(timer);timer=null}
  // called by the app while the parser works
  function stage(i){
    if(!playing){show(i);return}
    got=Math.max(got,i);
    if(fast&&timer===null)show(got);
  }
  let loadId=0,busy=false;
  function start(name){
    // a previous load can still be waiting for paint after the parser returns
    loadId++;busy=true;
    halt();
    fast=fastLoading;
    card.classList.toggle('pre-fast',fast);
    pendingData=null;
    if(shutter){shutter.remove();shutter=null}
    document.body.classList.remove('app-hold');
    pendingName=name;
    setChoose(name);
    document.getElementById('preFile').innerHTML='<b></b>';document.querySelector('#preFile b').textContent=name;
    if(fast){
      // only the indicator waits, a completed save can open immediately
      playing=true;got=0;
      timer=setTimeout(()=>{
        timer=null;
        show(got);setCard('loading');showPre(true);window.scrollTo(0,0);
      },200);
      return;
    }
    setCard('loading');showPre(true);window.scrollTo(0,0);play();
  }
  const frames=n=>new Promise(r=>{const f=()=>--n<=0?r():requestAnimationFrame(f);requestAnimationFrame(f)});
  const reduced=()=>typeof reducedMotion==='function'&&reducedMotion();
  /* the shutter: a copy of the background over the tabs (99.9% opaque, so the tabs still get drawn) */
  let shutter=null;
  function shutterOn(below){
    if(!shutter){
      shutter=document.querySelector('.bg-base').cloneNode(true);
      shutter.classList.add('bg-shutter');
      document.body.appendChild(shutter);
    }
    shutter.style.clipPath='inset('+Math.max(0,Math.round(below))+'px 0 0 0)';
    const pics=[...shutter.querySelectorAll('img')].map(i=>i.decode?i.decode().catch(()=>{}):0);
    return Promise.race([Promise.all(pics),new Promise(r=>setTimeout(r,500))]).then(()=>frames(2));
  }
  function shutterOff(){
    const s=shutter;shutter=null;
    if(!s) return;
    if(reduced()||!s.animate){s.remove();return}
    s.animate([{opacity:.999},{opacity:0}],{duration:300,easing:'ease'}).onfinish=()=>s.remove();
  }
  // parser finished: the card plays on to "Building tracker"
  function done(){
    if(fast){halt();finish();return}
    if(playing){parsed=true;got=LAST;return}
    finish();
  }
  // paint the last loader step before building the rows
  function build(){
    const id=loadId;
    halt();
    // let the step colours finish: building the rows blocks the page
    const fades=card.getAnimations({subtree:true}).filter(a=>a.transitionProperty).map(a=>a.finished.catch(()=>{}));
    Promise.all(fades).then(()=>frames(2)).then(()=>{
      if(id!==loadId)return;
      finish();
    });
  }
  function finish(){
    const id=loadId;
    if(pendingData){
      const d=pendingData;pendingData=null;
      try{window.TrackerData.load(d)}catch(error){console.error(error);fail('unknown',LAST);return}
    }
    loadedName=pendingName;busy=false;
    if(fast){
      document.body.classList.add('has-save');
      showPre(false);setCard('done');window.scrollTo(0,0);
      if(window.syncMiniProfile)window.syncMiniProfile();
      return;
    }
    show(STAGES.length);setCard('done');
    const t0=performance.now();
    const top=()=>document.querySelector('.topbar').getBoundingClientRect().bottom;
    shutterOn(card.getBoundingClientRect().bottom+8).then(()=>{
      if(id!==loadId)return;
      setTimeout(()=>{
        if(id!==loadId)return;
        document.body.classList.add('has-save','app-hold');
        if(shutter) shutter.style.clipPath='inset('+Math.max(0,Math.round(top()))+'px 0 0 0)';
        showPre(false);
        if(window.syncMiniProfile) window.syncMiniProfile();
        // the first drawing of the tabs happens under the shutter, then it fades
        frames(3).then(()=>{
          if(id!==loadId)return;
          document.body.classList.remove('app-hold');
          shutterOff();
          sBox.classList.add('woke');setTimeout(()=>sBox.classList.remove('woke'),950);
        });
      },Math.max(0,200-(performance.now()-t0)));
    });
  }
  const MSG={
    read:["Couldn't open this save","Check that the file is still available and readable."],
    table:["Couldn't read a tracker table","Check the installed add-ons and see <b>error.log</b> in the data folder."],
    not_save:["This isn't a Skyrim save","The file doesn't look like a Skyrim save. Pick a <b>.ess</b> file from your Saves folder."],
    corrupt:["The save file is damaged","The save could not be read. It may be incomplete or still being written by the game. Try again in a few seconds, or pick another save."],
    category:[null,"The tracker couldn't read the <b>{what}</b> data in this save. Try loading a different save."],
    unknown:["Couldn't read this save","Something went wrong while reading this save. Try loading a different save."],
    needs_app:["Open saves in the app","Reading a <b>.ess</b> save needs the Skyrim Tracker Extreme app. In a browser, pick the <b>.tracker.json</b> file written by ste-parse."]
  };
  function fail(kind,index,what){
    busy=false;halt();pendingData=null;
    const m=MSG[kind]||MSG.unknown;
    const i=(typeof index==='number')?index:(fast?got:cur);
    const name=what||STAGES[i]||'';
    document.getElementById('erTitle').textContent=m[0]||('Something went wrong while reading '+name);
    document.getElementById('erMsg').innerHTML=m[1].replace('{what}',name.replace(/</g,'&lt;'));
    document.getElementById('erFile').innerHTML='<b></b>';document.querySelector('#erFile b').textContent=pendingName||'';
    const box=document.getElementById('erSteps');box.innerHTML='';
    steps.forEach((s,k)=>{const c=s.cloneNode(true);c.classList.remove('run','done','fail');if(k<i)c.classList.add('done');if(k===i)c.classList.add('fail');box.appendChild(c)});
    setChoose(loadedName); // the open save (if any) is untouched
    setCard('error');showPre(true);window.scrollTo(0,0);
  }
  // a .tracker.json: the data is already here, the card plays the stages the same way
  function runDemo(){got=LAST;done()}
  /* a .tracker.json opened in a plain browser */
  let pendingData=null;
  function pick(file){
    if(/\.json$/i.test(file.name)){
      const rd=new FileReader();
      rd.onload=()=>{
        let data=null;
        try{data=JSON.parse(rd.result)}catch(e){}
        const name=data&&data.save&&data.save.file||file.name;
        start(name);
        if(!data||data.format!=='skyrim-tracker/2') return fail('not_save');
        pendingData=data;runDemo();
      };
      rd.onerror=()=>{start(file.name);fail('unknown')};
      rd.readAsText(file);
      return;
    }
    start(file.name);fail('needs_app');
  }
  document.getElementById('erChoose').addEventListener('click',()=>document.getElementById('essInput').click());
  document.getElementById('erBack').addEventListener('click',()=>{showPre(false);setCard('empty')});
  // the data arrives while the card is still playing: it waits for "Building tracker"
  function hold(data){if(!playing)return false;pendingData=data;return true}
  return {
    start,stage,done,fail,pick,hold,STAGES,
    get busy(){return busy},
    reloadError(kind,index){pendingName=loadedName;fail(kind,index)},
    get fastLoading(){return fastLoading},
    set fastLoading(on){
      fastLoading=!!on;
      try{localStorage.setItem(FAST_KEY,String(fastLoading))}catch(e){}
    }
  };
})();
window.TrackerLoader=TrackerLoader;


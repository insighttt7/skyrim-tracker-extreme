(function(){
  const CHART='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 16v-4"/><path d="M11.5 16V8"/><path d="M16 16v-6"/><path d="M20.5 16V5"/></svg>';
  const S16='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">';
  const IC:Dict<string>={
    Weapon:S16+'<path d="M4.93 9.58 11.44 3.08 13.74 2.26 12.92 4.56 6.42 11.07z"/><path d="M3.2 8.7 7.3 12.8"/><path d="M3.13 12.87 5.11 10.89"/><circle cx="2.49" cy="13.51" r=".7" fill="currentColor" stroke="none"/></svg>',
    Spell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8L3 12l7.1 3.2L12 21l1.9-5.8L21 12l-7.1-3.2z"/></svg>',
    School:S16+'<circle cx="8" cy="7" r="4.6"/><path d="M5 14.5h6M6.1 11.4l-.5 3.1M9.9 11.4l.5 3.1"/><path d="M6 5.6a2.4 2.4 0 0 1 2-1.4"/></svg>',
    Shout:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5 8 12l-5 2.5z" fill="currentColor"/><path d="M11 8.5a5 5 0 0 1 0 7"/><path d="M14.5 5.5a9.5 9.5 0 0 1 0 13"/><path d="M18 2.5a13.5 13.5 0 0 1 0 19M21.5 15h.5"/></svg>'
  };
  const CATS=['General','Quest','Combat','Magic','Crafting','Crime','Other'];
  // names the page shows differently from the game
  const NAMES:Dict<string>={NumVampirePerks:'Vampire Perks',NumWerewolfPerks:'Werewolf Perks',StalhrimItemsCrafted:'Stalhrim Items Crafted',
    "Thieves' Guild Quests Completed":'Thieves Guild Quests Completed'};
  const KILLS=['People Killed','Animals Killed','Creatures Killed','Undead Killed','Daedra Killed','Automatons Killed'];
  const num=(n:number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
  const panel=required(document.querySelector<HTMLElement>('.panel[data-panel="stats"]')),box=required(panel.querySelector<HTMLElement>('.stx'));
  let lines:string[]=[];
  function offlineGroups(st:Statistics){
    const groups:Stat[][]=CATS.map(()=>[]);
    (st.misc||[]).forEach(m=>{if(!/^Favorite /.test(m.name)) (groups[m.category??6]||groups[6]).push(m)});
    // preserve the original order for imported files
    {const g=groups[6],i=g.findIndex(m=>m.name==='NumVampirePerks'),j=g.findIndex(m=>m.name==='NumWerewolfPerks');if(i>=0&&j>=0){const t=g[i];g[i]=g[j];g[j]=t}}
    {const g=groups[1],mv=(n:string,end:number)=>{const i=g.findIndex(m=>m.name===n);if(i>=0){const [x]=g.splice(i,1);end?g.push(x):g.unshift(x)}};mv('Main Quests Completed',0);mv('Quests Completed',1);
      const i=g.findIndex(m=>m.name==='Side Quests Completed'),j=g.findIndex(m=>m.name==='Misc Objectives Completed');if(i>=0&&j>=0){const t=g[i];g[i]=g[j];g[j]=t}}
    const kills=groups[2].filter(m=>KILLS.includes(m.name));
    if(kills.length){const c=groups[2],last=Math.max(...kills.map(k=>c.indexOf(k)));c.splice(last+1,0,{name:'Total Kills',value:kills.reduce((a,k)=>a+k.value,0)})}
    return groups.map(g=>g.map(m=>({name:NAMES[m.name]||m.name,value:m.value})));
  }
  function build(d:SaveData|null){
    const st=d&&d.stats;
    if(!st||(!st.misc&&!st.favorites)){box.innerHTML='<div class="none">Statistics could not be read from this save.</div>';lines=[];return}
    const f=st.favorites||{};
    const fav:[string,Favorite|null|undefined][]=[['Weapon',f.weapon],['Spell',f.spell],['School',f.school],['Shout',f.shout]];
    const groups=d.engine?d.engine.statistics?.map(g=>g.map(([name,value])=>({name,value})))||[]:offlineGroups(st);
    const row=(m:Stat)=>'<div class="row"><span class="k">'+esc(m.name)+'</span><span class="ld"></span><span class="v'+(m.value===0?' zero':'')+'">'+num(m.value)+'</span></div>';
    const head=(t:string)=>'<div class="h"><div class="title-line left"></div><span>'+esc(t)+'</span><div class="title-line right"></div></div>';
    box.innerHTML='<div class="top"><div class="row2"><div class="title-line left"></div><div class="t" title="Copy the statistics">Statistics</div><div class="title-line right"></div></div></div>'
      +'<div class="fav">'+fav.map(([k,x])=>'<div class="tile sheet"><div class="k"><span class="i">'+IC[k]+'</span>'+k+'</div><div class="v">'+esc(x&&x.name?x.name:'-')+'</div>'
        +'<div class="n">'+(x&&x.uses?x.uses+' of the last 100':'&nbsp;')+'</div></div>').join('')+'</div>'
      +'<div class="canvas sheet">'+groups.map((g,i)=>g.length?head(CATS[i])+'<div class="list">'+g.map(row).join('')+'</div>':'').join('')+'</div>';
    if(!st.misc||!st.favorites){
      const warning=document.createElement('div');
      warning.className='none';
      warning.textContent=st.misc?'Favorites unavailable':'Statistics unavailable';
      required(box.querySelector<HTMLElement>(st.misc?'.fav':'.canvas')).replaceWith(warning);
    }
    lines=st.favorites?fav.map(([k,x])=>'Favorite '+k+'\t'+(x&&x.name?x.name:'-')):[];
    groups.forEach(g=>g.forEach(m=>lines.push(m.name+'\t'+m.value)));
  }
  box.addEventListener('click',e=>{if(!(e.target instanceof Element))return;if(e.target.closest<HTMLElement>('.top .t')&&lines.length) copied(lines.join('\r\n'),'Statistics')});
  window.TrackerStatistics={update:build};

  // profile card button: opens statistics, again -> the tab before
  required(document.querySelector<HTMLElement>('.player-info')).insertAdjacentHTML('beforeend','<span class="ste-st" title="Statistics">'+CHART+'</span>');
  const btn=required(document.querySelector<HTMLElement>('.ste-st'));
  let back='skyrim';
  btn.addEventListener('click',()=>{
    if(panel.classList.contains('active')) activateTab(back);
    else{const a=document.querySelector<HTMLElement>('.panel.active');back=a&&attr(a,'panel')!=='stats'?(attr(a,'panel')||'skyrim'):'skyrim';activateTab('stats')}
    window.scrollTo({top:0,behavior:scrollBehavior()});
  });
  function statsOpen(){const on=panel.classList.contains('active');document.body.classList.toggle('stats-open',on);btn.classList.toggle('on',on)}
  new MutationObserver(statsOpen).observe(panel,{attributes:true,attributeFilter:['class']});statsOpen();


})();

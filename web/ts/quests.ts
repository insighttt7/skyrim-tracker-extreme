ORDER_ROWS.quests.forEach(q=>{
  q.dataset.markId=attr(q,'key');
  if(q.dataset.manual==='1') q.dataset.mark='1';
});
const isMarkDone=(q:HTMLElement)=>MARK_DONE.has(attr(q,'markId'));
const MARKS_KEY='skyrim-tracker-marks';
let markOwner='-';
function readMarks(){
  // character names can match inherited object properties
  const marks:Dict<string[]>=Object.create(null);
  try{
    const saved=JSON.parse(localStorage.getItem(MARKS_KEY)||'{}');
    for(const [owner,ids] of Object.entries(saved)) if(Array.isArray(ids)) marks[owner]=ids;
  }catch(e){}
  return marks;
}
// keep ticks saved with the old treasure-map keys
const LEGACY_TREASURE_MARKS=new Map([["STE_TreasureMap01","dunTreasMapRiverwood"],["STE_TreasureMap02","dunTreasMapValtheim"],["STE_TreasureMap03","dunTreasMapSolLightHouse"],["STE_TreasureMap04","dunTreasMapWhiterun"],["STE_TreasureMap05","dunTreasMapLostValleyRedoubt"],["STE_TreasureMap06","dunTreasMapKorvanjund"],["STE_TreasureMap07","dunTreasMapGallowsRock"],["STE_TreasureMap08","dunTreasMapDragonBridge"],["STE_TreasureMap09","dunTreasMapBrokenHelm"],["STE_TreasureMap10","dunTreasMapIlinaltasDeep"],["STE_TreasureMap11","dunTreasMapFortNeugrad"]]);
function loadMarks(owner?:string){
  markOwner=owner||'-';
  MARK_DONE.clear();
  const saved=readMarks()[markOwner]||[];
  saved.forEach(id=>MARK_DONE.add(LEGACY_TREASURE_MARKS.get(id)||id));
  if(saved.some(id=>LEGACY_TREASURE_MARKS.has(id)))saveMarks();
}
function saveMarks(){
  try{
    const all=readMarks();
    if(MARK_DONE.size) all[markOwner]=[...MARK_DONE]; else delete all[markOwner];
    localStorage.setItem(MARKS_KEY,JSON.stringify(all));
  }catch(e){}
  if(window.Settings) window.Settings.refresh();
}
loadMarks('-');

function renderQuestChips(rows=ORDER_ROWS.quests){
  rows.forEach(q=>{
    const sEl=q.querySelector<HTMLElement>('.s');
    // rows of plugins not in the save are taken out of the page: they get their chips on the next load
    if(!sEl||!q.isConnected)return;
    sEl.querySelectorAll<HTMLElement>('.chip').forEach(c=>c.remove());
    const panelName=q.closest<HTMLElement>('.panel')?.dataset.panel||'';
    let parts=rawStatusParts(questKey(q));
    if(q.dataset.mark&&!parts.includes('alt')&&!['done','failed'].includes(ruleEffect('quests',q)?.status)) parts=[isMarkDone(q)?'done':'mark'];
    if(panelName==='dawnguard'||panelName==='dragonborn') parts.push(panelName);
    else if(q.dataset.source) parts.push(q.dataset.source);
    parts.forEach(key=>{
      const st=ST[key];
      if(!st)return;
      const isSource=(key==='dawnguard'||key==='dragonborn');
      const chip=document.createElement('span');
      chip.className='chip '+key;
      chip.dataset.role=isSource?'source':'status';
      if(!isSource) chip.dataset.status=key;
      chip.innerHTML=st.icon+'<span>'+st.label+'</span>';
      if(q.dataset.mark&&(key==='mark'||key==='done')){
        chip.classList.add('m-toggle');
        chip.title=key==='mark'?'Click when this quest is done':'Marked by hand - click to undo';
      }
      sEl.appendChild(chip);
    });
    if(q.closest<HTMLElement>('[data-section="ae"],[data-section="cc"]')){
      const aeChip=document.createElement('span');
      aeChip.className='chip ae';
      aeChip.dataset.role='source';
      aeChip.innerHTML='<span>AE</span>';
      sEl.appendChild(aeChip);
    }
    // the add-on chip comes after every other chip, as in the other tabs
    if(q.dataset.addon){
      const a=(window.__STE_ADDONS__||[]).find(x=>x.id===q.dataset.addon);
      const tag=addonTagText(a);
      if(tag){
        const ch=document.createElement('span');
        ch.className='chip addon';ch.dataset.role='source';
        ch.innerHTML='<span></span>';required(ch.firstChild).textContent=tag;
        sEl.appendChild(ch);
      }
    }
  });
}


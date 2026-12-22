/* plugin filter: cc rows the save does not have are taken out, then emptied blocks */
let LOADED_PLUGINS:Set<string>|null= null;
const PLUGIN_STASH:[HTMLElement,Comment][]= [];   // stack of [node, placeholder], restored in reverse

function stashNode(n:HTMLElement){
  const ph = document.createComment('plugin-off');
  n.replaceWith(ph);
  PLUGIN_STASH.push([n, ph]);
}
function restorePluginNodes(){
  while(PLUGIN_STASH.length){
    const [n, ph] = required(PLUGIN_STASH.pop(),'stashed row');
    ph.replaceWith(n);
  }
}
function rowPluginLoaded(q:HTMLElement){
  return (q.dataset.plugin||'').toLowerCase().split('|').some(p => LOADED_PLUGINS?.has(p.trim()));
}
/* add-ons: the save says which ones are on and which rows it does not show (inner keys) */
let ADDON_ACTIVE:Set<string>|null= null;
let ADDON_HIDDEN:Dict<Set<string>>|null= null;
const PANEL_CAT:Dict<string>= {skyrim:'quests',dawnguard:'quests',dragonborn:'quests',subquests:'quests',bosses:'quests',treasures:'quests',
  locations:'locations',spells:'spells',shouts:'shouts',enchanting:'enchanting',ingredients:'ingredients',perks:'perks',books:'books',collectibles:'collectibles'};
function rowAddonHidden(q:HTMLElement){
  if(q.dataset.addon && !(ADDON_ACTIVE && ADDON_ACTIVE.has(q.dataset.addon))) return true;
  const h = ADDON_HIDDEN && ADDON_HIDDEN[PANEL_CAT[q.closest<HTMLElement>('.panel')?.dataset.panel||'']];
  return !!(h && h.has(attr(q,'key')));
}
function applyPluginFilter(){
  restorePluginNodes();
  if(!LOADED_PLUGINS && !document.querySelector<HTMLElement>('.q[data-addon]')) return;
  const touched = new Set();
  document.querySelectorAll<HTMLElement>('.q').forEach(q => {
    if(!rowAddonHidden(q) && (!q.dataset.plugin || !LOADED_PLUGINS || rowPluginLoaded(q))) return;
    for(let a = q.parentElement; a; a = a.parentElement){
      if(a.classList.contains('cat') || a.classList.contains('sec')) touched.add(a);
    }
    stashNode(q);
  });
  // innermost blocks first, so an outer block sees its emptied children
  [...document.querySelectorAll<HTMLElement>('.cat')].reverse().forEach(c => {
    if(touched.has(c) && !c.querySelector<HTMLElement>('.q')) stashNode(c);
  });
  document.querySelectorAll<HTMLElement>('.sec').forEach(sec => {
    if(touched.has(sec) && !sec.querySelector<HTMLElement>('.q')) stashNode(sec);
  });
}

function refreshAll(){
  updateCounts();
  updateTopQuestStat();
  renderLocations();
  updateTopLocationsStat();
  renderSpells();
  updateTopSpellsStat();
  renderShouts();
  updateTopShoutsStat();
  renderEnchanting();
  updateTopEnchantingStat();
  renderIngredients();
  updateTopIngredientsStat();
  renderPerks();
  updateTopPerksStat();
  renderCollectibles();
  updateTopCollectiblesStat();
  renderBooks();
  updateStatsColors();
  if(window.updTownsfolk) window.updTownsfolk();   // counter on the Townsfolk button + Mark all state
}

renderQuestChips();
reorderOptionalQuests();
refreshAll();

searchInput.addEventListener('input',()=>{
  currentSearch=searchInput.value;
  searchBox.classList.toggle('has-query',searchInput.value.length>0);
  const g=!!currentSearch.trim();
  if(g!==globalSearch){globalSearch=g;buildFilters(document.querySelector<HTMLElement>('.panel.active')?.dataset.panel||'skyrim');}
  applyAllFilters();
});

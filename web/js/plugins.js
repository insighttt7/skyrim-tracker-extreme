/* plugin filter: CC rows the save does not have are taken out, then emptied blocks */
let LOADED_PLUGINS = null;
const PLUGIN_STASH = [];   // stack of [node, placeholder], restored in reverse

function stashNode(n){
  const ph = document.createComment('plugin-off');
  n.replaceWith(ph);
  PLUGIN_STASH.push([n, ph]);
}
function restorePluginNodes(){
  while(PLUGIN_STASH.length){
    const [n, ph] = PLUGIN_STASH.pop();
    ph.replaceWith(n);
  }
}
function rowPluginLoaded(q){
  return q.dataset.plugin.toLowerCase().split('|').some(p => LOADED_PLUGINS.has(p.trim()));
}
/* add-ons: the save says which ones are on and which rows it does not show (inner keys) */
let SAVE_SHOWN = false;
let ADDON_ACTIVE = null;
let ADDON_HIDDEN = null;
const PANEL_CAT = {skyrim:'quests',dawnguard:'quests',dragonborn:'quests',subquests:'quests',bosses:'quests',treasures:'quests',
  locations:'locations',spells:'spells',shouts:'shouts',enchanting:'enchanting',reagents:'ingredients',perks:'perks',books:'books',collectibles:'collectibles'};
function rowAddonHidden(q){
  if(q.dataset.addon && !(ADDON_ACTIVE && ADDON_ACTIVE.has(q.dataset.addon))) return true;
  const h = ADDON_HIDDEN && ADDON_HIDDEN[PANEL_CAT[q.closest('.panel').dataset.panel]];
  return !!(h && h.has(q.dataset.key));
}
function applyPluginFilter(){
  restorePluginNodes();
  if(!LOADED_PLUGINS && !document.querySelector('.q[data-addon]')) return;
  const touched = new Set();
  document.querySelectorAll('.q').forEach(q => {
    if(!rowAddonHidden(q) && (!q.dataset.plugin || !LOADED_PLUGINS || rowPluginLoaded(q))) return;
    for(let a = q.parentElement; a; a = a.parentElement){
      if(a.classList.contains('cat') || a.classList.contains('sec')) touched.add(a);
    }
    stashNode(q);
  });
  // innermost blocks first, so an outer block sees its emptied children
  [...document.querySelectorAll('.cat')].reverse().forEach(c => {
    if(touched.has(c) && !c.querySelector('.q')) stashNode(c);
  });
  document.querySelectorAll('.sec').forEach(sec => {
    if(touched.has(sec) && !sec.querySelector('.q')) stashNode(sec);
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
  if(g!==globalSearch){globalSearch=g;buildFilters(document.querySelector('.panel.active').dataset.panel);}
  applyAllFilters();
});

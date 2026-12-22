(function(){
  var S = window.__STE_SETTINGS__ || {};
  var KEYS:Dict<keyof ShellSettings> = {'skyrim-tracker-theme':'theme','skyrim-tracker-tab':'tab','skyrim-tracker-dense':'dense','skyrim-tracker-lang':'lang',
              'skyrim-tracker-eid':'eid','skyrim-tracker-fast-loading':'fast_loading',
              'skyrim-tracker-ui-animations':'ui_animations','skyrim-tracker-skia-graphite':'skia_graphite'};
  var MARKS = 'skyrim-tracker-marks';
  var FILTERS = 'skyrim-tracker-filters';
  var ADDONS_OFF = 'skyrim-tracker-addons-off';   // ids of the add-ons the player switched off
  var other:Dict<string> = {};

  // tauri can become available after the first settings write
  function invoke(cmd:keyof import('../../web/ipc').Commands,args?:object,tries?:number){
    var core = window.__TAURI__ && window.__TAURI__.core;
    if (core && core.invoke) {
      const save=cmd==='set_setting'||cmd==='zoom_changed';
      const failed=()=>{if(save) settingsSaved(false)};
      try { core.invoke(cmd, args as import("../../web/ipc").Commands[typeof cmd]["args"]).then(ok=>{if(save) settingsSaved(ok===true)},failed); } catch(e){failed()}
      return;
    }
    tries = tries || 0;
    if (tries < 200) setTimeout(function(){ invoke(cmd, args, tries + 1); }, 25);
    else if(cmd==='set_setting'||cmd==='zoom_changed') settingsSaved(false);
  }
  function send(key:keyof ShellSettings,value:unknown){ invoke('set_setting', {key: key, value: value === undefined ? null : value}); }

  // mark ticks per character
  function cleanMarks(obj:Dict<unknown>){
    var out:Dict<string[]> = Object.create(null);
    Object.keys(obj || {}).forEach(function(owner){
      if (!Array.isArray(obj[owner])) return;
      var list = obj[owner].filter(function(id){ return typeof id === 'string' && id; });
      if (list.length) out[owner] = list;
    });
    return out;
  }

  var store:Storage = {
    getItem: function(k){
      k = String(k);
      if (KEYS[k]) { var v = S[KEYS[k]]; return (v === undefined || v === null) ? null : String(v); }
      if (k === MARKS) return S.marks ? JSON.stringify(cleanMarks(S.marks)) : null;
      if (k === FILTERS) return S.filters ? JSON.stringify(S.filters) : null;
      if (k === ADDONS_OFF) return S.addons_off ? JSON.stringify(S.addons_off) : null;
      return Object.prototype.hasOwnProperty.call(other, k) ? other[k] : null;
    },
    setItem: function(k, v){
      k = String(k); v = String(v);
      if (KEYS[k]) {
        var value = ['fast_loading','ui_animations','skia_graphite'].includes(KEYS[k]) ? v === 'true' : v;
        Object.assign(S,{[KEYS[k]]:value}); send(KEYS[k], value); return;
      }
      if (k === MARKS) {
        var parsed = {}; try { parsed = JSON.parse(v) || {}; } catch(e){}
        S.marks = cleanMarks(parsed); send('marks', S.marks); return;
      }
      if (k === FILTERS) {
        var f = {}; try { f = JSON.parse(v) || {}; } catch(e){}
        S.filters = f; send('filters', Object.keys(f).length ? f : null); return;
      }
      if (k === ADDONS_OFF) {
        var a = []; try { a = JSON.parse(v) || []; } catch(e){}
        a = Array.isArray(a) ? a.filter(function(id){ return typeof id === 'string' && id; }) : [];
        S.addons_off = a; send('addons_off', a.length ? a : null); return;
      }
      other[k] = v;
    },
    removeItem: function(k){
      k = String(k);
      if (KEYS[k]) { delete S[KEYS[k]]; send(KEYS[k], null); return; }
      if (k === MARKS) { delete S.marks; send('marks', null); return; }
      if (k === FILTERS) { delete S.filters; send('filters', null); return; }
      if (k === ADDONS_OFF) { delete S.addons_off; send('addons_off', null); return; }
      delete other[k];
    },
    clear: function(){ other = {}; },
    key: function(i){ return Object.keys(other)[i] || null; },
    get length(){ return Object.keys(other).length; }
  };
  try { Object.defineProperty(window, 'localStorage', {value: store, configurable: true}); } catch(e){}

  function settingsSaved(ok:boolean){
    if(!document.body){
      document.addEventListener('DOMContentLoaded',()=>settingsSaved(ok),{once:true});
      return;
    }
    const previous=document.getElementById('steWriteError');
    if(ok){previous?.remove();return}
    if(previous)return;
    const warning=document.createElement('div');
    warning.id='steWriteError';
    warning.setAttribute('role','alert');
    warning.textContent='Settings could not be saved. Check write access to the data folder.';
    document.body.appendChild(warning);
  }
  const saves=createSaveBridge(()=>window.__TAURI__,()=>window.TrackerLoader,settingsSaved);
  window.SteApp = {
    ...saves,
    settingsSaved,
    ruleErrors: function(messages){ invoke('log_rule_errors', {messages: messages}); },
    openData: function(){ return window.__TAURI__.core.invoke('open_data_folder'); },
    openNexus: function(){ invoke('open_nexus_page'); },
    exportCsv: function(name, source){ return window.__TAURI__.core.invoke('export_csv', {name, ...source}); },
  };

  document.addEventListener('click', function(e){
    if (e.target instanceof Element && e.target.id === 'essInput') {
      e.preventDefault();
      e.stopImmediatePropagation();
      saves.chooseSave();
    }
  }, true);

  var revealed = false;
  function reveal(){
    if (revealed) return;
    revealed = true;
    window.dispatchEvent(new Event('ste-reveal'));
    invoke('page_ready');
  }
  window.addEventListener('load', function(){
    // allow the start screen to paint before uncloaking the native window
    function frames(){
      requestAnimationFrame(function(){ requestAnimationFrame(reveal); });
    }
    Promise.all([document.fonts.ready, window.STE_BG_READY]).then(frames, frames);
    setTimeout(reveal, 3000);
  });
  setTimeout(reveal, 6000);

  // page zoom (ctrl+wheel, ctrl +/-), remembered for the next start
  var lastRatio = window.devicePixelRatio || 1;
  window.addEventListener('resize', function(){
    var r = window.devicePixelRatio || 1;
    if (r !== lastRatio) { lastRatio = r; invoke('zoom_changed', {ratio: r}); }
  });
  // ctrl +/-/0 by hand: the browser's own keys are off; same steps as the browser
  var STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
  document.addEventListener('keydown', function(e){
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !window.__TAURI__) return;
    var k = e.code, dir = (k === 'Equal' || k === 'NumpadAdd') ? 1 : (k === 'Minus' || k === 'NumpadSubtract') ? -1 : (k === 'Digit0' || k === 'Numpad0') ? 0 : null;
    if (dir === null) return;
    e.preventDefault();
    var z = (window.devicePixelRatio || 1) / (window.__STE_SCALE__ || 1), next = 1;
    if (dir > 0) next = STEPS.find(function(s){ return s > z + 0.005; }) || 5;
    if (dir < 0) next = STEPS.slice().reverse().find(function(s){ return s < z - 0.005; }) || 0.25;
    invoke('set_zoom', {zoom: next});
  });

  // no browser context menu
  document.addEventListener('contextmenu', function(e){ e.preventDefault(); }, true);

  // a file dropped on the window must not replace the tracker page
  ['dragover', 'drop'].forEach(function(t){
    window.addEventListener(t, function(e){ e.preventDefault(); }, false);
  });
})();

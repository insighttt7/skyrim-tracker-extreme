// Connects the tracker page to the app; runs before the page's own scripts.
// Settings go to data\settings.json, "Choose .ess file" opens the Windows dialog, SteApp serves the
// Settings box tools, and the app is told when the page is ready to be shown.
// The languages from lang\ come in __STE_LANGS__ (main.rs), the chosen one is the "lang" setting.
(function(){
  var S = window.__STE_SETTINGS__ || {};
  var KEYS = {'skyrim-tracker-theme':'theme','skyrim-tracker-tab':'tab','skyrim-tracker-dense':'dense','skyrim-tracker-lang':'lang',
              'skyrim-tracker-eid':'eid','skyrim-tracker-fast-loading':'fast_loading'};
  var MARKS = 'skyrim-tracker-marks';
  var FILTERS = 'skyrim-tracker-filters';
  var ADDONS_OFF = 'skyrim-tracker-addons-off';   // ids of the add-ons the player switched off
  var other = {};

  // Tauri may not be ready on the very first calls: wait a moment and try again
  function invoke(cmd, args, tries){
    var core = window.__TAURI__ && window.__TAURI__.core;
    if (core && core.invoke) {
      const save=cmd==='set_setting'||cmd==='zoom_changed';
      const failed=()=>{if(save) settingsSaved(false)};
      try { core.invoke(cmd, args || {}).then(ok=>{if(save) settingsSaved(ok)},failed); } catch(e){failed()}
      return;
    }
    tries = tries || 0;
    if (tries < 200) setTimeout(function(){ invoke(cmd, args, tries + 1); }, 25);
    else if(cmd==='set_setting'||cmd==='zoom_changed') settingsSaved(false);
  }
  function send(key, value){ invoke('set_setting', {key: key, value: value === undefined ? null : value}); }

  // mark ticks per character
  function cleanMarks(obj){
    var out = Object.create(null);
    Object.keys(obj || {}).forEach(function(owner){
      if (!Array.isArray(obj[owner])) return;
      var list = obj[owner].filter(function(id){ return typeof id === 'string' && id; });
      if (list.length) out[owner] = list;
    });
    return out;
  }

  var store = {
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
        var value = KEYS[k] === 'fast_loading' ? v === 'true' : v;
        S[KEYS[k]] = value; send(KEYS[k], value); return;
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

  // Settings - Tools: the data folder in Explorer; the CSV export asks where to save (the answer comes back
  // through exported(), see export_csv in main.rs)
  function settingsSaved(ok){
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
  var exportDone = null;
  window.SteApp = {
    settingsSaved,
    ruleErrors: function(messages){ invoke('log_rule_errors', {messages: messages}); },
    openData: function(){ invoke('open_data_folder'); },
    openNexus: function(){ invoke('open_nexus_page'); },
    exportCsv: function(name, text){
      if (exportDone) return Promise.resolve(false);
      return new Promise(function(r){ exportDone = r; invoke('export_csv', {name: name, text: text}); });
    },
    exported: function(ok){ var r = exportDone; exportDone = null; if (r) r(!!ok); },
    reloadSave: function(off){ return window.__TAURI__.core.invoke('reload_save', {off:off}); }
  };

  // "Choose .ess file" opens the Windows dialog
  document.addEventListener('click', function(e){
    if (e.target && e.target.id === 'essInput') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!window.TrackerLoader?.busy && !window.SettingsBox?.reloading) invoke('choose_save');
    }
  }, true);

  var revealed = false, restoreWarmUp = null;
  function reveal(){
    if (revealed) return;
    if (restoreWarmUp) restoreWarmUp();
    revealed = true;
    invoke('page_ready');
  }
  var started = false;
  function whenPainted(){
    if (started) return;
    started = true;
    var fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var theme = document.body && document.body.classList.contains('theme-parchment') ? 'light' : 'dark';
    // both theme pictures, not only the current one
    var picture = window.STE_BG_READY || (window.steBgReady ? window.steBgReady(theme) : Promise.resolve());
    function frames(){
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ requestAnimationFrame(function(){
        setTimeout(reveal, 120);
      }); }); });
      setTimeout(reveal, 600);   // in case animation frames are held back
    }
    Promise.all([fonts, picture]).then(warmUp).then(frames, frames);
  }

  // render the hidden quest tab and the first sticky transition before the window opens
  function warmUp(){
    var b = document.body;
    if (!b || revealed) return;
    var panels = [].slice.call(document.querySelectorAll('.panel'));
    var start = panels.filter(function(p){ return p.classList.contains('active'); });
    var pre = b.classList.contains('app-pre');
    var shell = document.getElementById('stickyShell'), bar = document.querySelector('.topbar');
    var sticky = false;
    function twoFrames(){ return new Promise(function(r){ requestAnimationFrame(function(){ requestAnimationFrame(r); }); }); }
    function restore(){
      if (!restoreWarmUp) return;
      restoreWarmUp = null;
      if (sticky) {
        shell.classList.remove('stuck');
        bar.classList.remove('tb-stuck');
      }
      panels.forEach(function(p){ p.classList.toggle('active', start.indexOf(p) >= 0); });
      if (pre) b.classList.add('app-pre');
      if (sticky) bar.getAnimations({subtree:true}).forEach(function(a){
        if (a.transitionProperty) a.finish();
      });
    }
    restoreWarmUp = restore;
    b.classList.remove('app-pre');
    panels.forEach(function(p){ p.classList.toggle('active', p.dataset.panel === 'bosses'); });
    var chain = twoFrames().then(function(){
      // the normal header must paint first or the browser skips the transition
      if (!restoreWarmUp || !shell || !bar || getComputedStyle(bar).position !== 'sticky') return;
      sticky = true;
      shell.classList.add('stuck');
      bar.classList.add('tb-stuck');
      return twoFrames().then(twoFrames).then(twoFrames);
    });
    var cap = new Promise(function(r){ setTimeout(r, 1500); });
    return Promise.race([chain, cap]).finally(restore).then(twoFrames);
  }

  window.addEventListener('load', function(){
    whenPainted();
    setTimeout(reveal, 3000);   // fallbacks
  });
  setTimeout(reveal, 6000);

  // page zoom (Ctrl+wheel, Ctrl +/-), remembered for the next start
  var lastRatio = window.devicePixelRatio || 1;
  window.addEventListener('resize', function(){
    var r = window.devicePixelRatio || 1;
    if (r !== lastRatio) { lastRatio = r; invoke('zoom_changed', {ratio: r}); }
  });
  // Ctrl +/-/0 by hand: the browser's own keys are off; same steps as the browser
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

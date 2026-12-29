function clearSearch(){
  currentSearch='';searchInput.value='';searchBox.classList.remove('has-query');
  if(globalSearch){globalSearch=false;buildFilters(document.querySelector<HTMLElement>('.panel.active')?.dataset.panel||'skyrim');}
  applyAllFilters();
}
// esc clears the search and leaves the field
searchInput.addEventListener('keydown',e=>{
  if(e.key==='Escape'){clearSearch();searchInput.blur();}
});
// use physical keys so the shortcuts also work with a cyrillic layout
function ctrlShortcut(e:KeyboardEvent,code:string){
  return (e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.code===code;
}
(function(){
  const hotkeys=new Set(['Escape','F4','F5','F6','F7','F11']);
  const commands=['KeyF','KeyO','Comma'];
  const zoomKeys=new Set(['Equal','Minus','Digit0','NumpadAdd','NumpadSubtract','Numpad0']);
  const editKeys=new Set(['Backspace','Delete','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End']);
  const editCommands=new Set(['KeyA','KeyC','KeyV','KeyX','KeyZ','KeyY']);
  document.addEventListener('keydown',e=>{if(!(e.target instanceof Element))return;
    const field=e.target instanceof Element&&e.target.closest('input:not([type="file"]),textarea,[contenteditable="true"]');
    const control=e.ctrlKey||e.metaKey;
    const plain=!control&&!e.altKey&&!e.shiftKey;
    if(e.altKey&&!control&&!e.shiftKey&&e.key==='F4')return;
    const appHotkey=(plain&&hotkeys.has(e.key))
      ||commands.some(code=>ctrlShortcut(e,code))
      ||(control&&!e.altKey&&zoomKeys.has(e.code)&&(!e.shiftKey||e.code==='Equal'));
    if(appHotkey)return;
    if(plain&&e.key==='Tab'&&e.target===document.body&&LoadState.canOpenPanel&&!document.querySelector('.settings-box.on,.progress-changed-box.on,.save-details-box.on')){
      e.preventDefault();
      themeBtn.focus({preventScroll:true});
      return;
    }
    if(plain&&(e.key==='Enter'||e.key===' ')&&e.target.closest('#themeBtn,#palette button'))return;
    const composing=e.isComposing||e.key==='Process'||e.key==='Dead'
      ||(e.getModifierState('AltGraph')&&e.key.length===1);
    const editCommand=control&&!e.altKey&&editCommands.has(e.code)
      &&(!e.shiftKey||e.code==='KeyV'||e.code==='KeyZ');
    const textKey=field&&e.key!=='Tab'&&(composing||editCommand||(!e.altKey&&(
      editKeys.has(e.key)||(!control&&(e.key.length===1
        ||(e.key==='Enter'&&field.matches('textarea,[contenteditable="true"]')))))));
    if(textKey)return;
    e.preventDefault();
    e.stopImmediatePropagation();
  },true);
  document.addEventListener('dragstart',e=>e.preventDefault(),true);
  // suppress autoscroll and back/forward without intercepting left clicks or wheel zoom
  for(const type of ['mousedown','mouseup','auxclick'] as const){
    document.addEventListener(type,e=>{
      if(e.button===1||e.button===3||e.button===4)e.preventDefault();
    },true);
  }
})();
document.addEventListener('keydown',e=>{
  if(ctrlShortcut(e,'KeyF')){
    e.preventDefault();
    const input=document.querySelector<HTMLInputElement>('.save-details-box.on .save-details-search')||searchInput;
    input.focus();input.select();
  }
  if((e.key==='F4'&&!e.altKey)||ctrlShortcut(e,'KeyO')){
    e.preventDefault();
    if(!e.repeat&&!LoadState.busy)essInput.click();
  }
});
/* f11: full screen on and off (the app's window; in a browser, the page) */
document.addEventListener('keydown',e=>{
  if(e.key!=='F11'||e.repeat) return;
  e.preventDefault();
  const core=window.__TAURI__&&window.__TAURI__.core;
  if(core&&core.invoke){core.invoke('toggle_fullscreen').catch(()=>{});return}
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  else document.documentElement.requestFullscreen().catch(()=>{});
});
/* annotation icons use focus to keep their tooltip open */
document.addEventListener('mousedown',e=>{if(!(e.target instanceof Element))return;
  const el=e.target.closest<HTMLElement>('button,label');
  if(el&&!el.closest<HTMLElement>('.tip-host')) e.preventDefault();
});
/* a double click on empty space selects nothing */
document.addEventListener('mousedown',e=>{if(!(e.target instanceof Element))return;
  if(e.detail<2||e.target.closest<HTMLElement>('input,textarea')) return;
  if(![...e.target.childNodes].some(n=>n.nodeType===3&&n.textContent?.trim())) e.preventDefault();
});


type Theme=import('../ipc').PageSettings['theme'];
const THEME_KEY='skyrim-tracker-theme';
function normalizeTheme(value:unknown):Theme{
  return value==='stalhrim'||value==='dwemer'?value:'dragonbone';
}
function setThemeClasses(theme:Theme){
  document.body.classList.toggle('theme-parchment',theme==='dragonbone');
  document.body.classList.toggle('theme-dwemer',theme==='dwemer');
}
(function(){
  const root=document.documentElement;
  root.classList.add('ste-preload');
  try{setThemeClasses(normalizeTheme(localStorage.getItem(THEME_KEY)))}catch{}
  window.addEventListener('load',()=>requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.remove('ste-preload'))));
})();

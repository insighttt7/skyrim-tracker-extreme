function applyThemeNow(theme){
  if(theme==='light'){
    document.body.classList.add('theme-parchment');
    themeBtn.title='Theme: Dragonbone Parchment';
  } else {
    document.body.classList.remove('theme-parchment');
    themeBtn.title='Theme: Stalhrim Hollow';
  }
  document.dispatchEvent(new Event('themechange'));
}
const THEME_BG={dark:'#141a20',light:'#d3bfa3'};
/* decode both backgrounds before revealing the window */
const BG_PICS={dark:document.querySelector('.bg-pic.dark'),light:document.querySelector('.bg-pic.light')};
const BG_DECODED={};
function bgReady(theme){
  const img=BG_PICS[theme];
  if(!img||!img.decode) return Promise.resolve();
  if(!BG_DECODED[theme]) BG_DECODED[theme]=img.decode().catch(()=>{});
  return Promise.race([BG_DECODED[theme],new Promise(r=>setTimeout(r,1500))]);
}
window.STE_BG_READY=Promise.all([bgReady('dark'),bgReady('light')]);
window.steBgReady=bgReady;   // used by the app at start-up
let themePending=null;
function currentTheme(){
  return document.body.classList.contains('theme-parchment')?'light':'dark';
}
function requestedTheme(){
  return themePending||currentTheme();
}
// save reloads still need a cover while the lists are rebuilt
function fadeCover(cover,show){
  const opacity=0.999;
  const from=show?0:opacity,to=show?opacity:0;
  cover.style.opacity=String(to);
  return cover.animate([{opacity:from},{opacity:to}],{
    duration:show?180:280,easing:show?'ease-out':'ease-in-out',fill:'backwards'
  });
}
function commitTheme(){
  if(themePending===currentTheme()) return;
  const root=document.documentElement;
  const starting=root.classList.contains('ste-preload');
  root.classList.add('ste-preload');
  try{
    applyThemeNow(themePending);
    // resolve the new colours before enabling individual hover transitions
    void root.offsetHeight;
  }finally{
    if(!starting) root.classList.remove('ste-preload');
  }
}
async function applyTheme(theme){
  if(themePending){themePending=theme;return}
  themePending=theme;
  try{
    if(reducedMotion()||!document.startViewTransition){
      commitTheme();
      return;
    }
    // coalesce rapid clicks before capturing the old frame
    await Promise.all([bgReady(theme),new Promise(resolve=>setTimeout(resolve,80))]);
    while(themePending!==currentTheme()){
      const transition=document.startViewTransition(commitTheme);
      // a skipped animation rejects ready but still runs the update callback
      transition.ready.catch(()=>{});
      await transition.finished;
    }
  }finally{
    themePending=null;
    document.dispatchEvent(new Event('themechangeend'));
  }
}

/* follow the Windows animation effects setting */
function reducedMotion(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}
function scrollBehavior(){return reducedMotion()?'auto':'smooth'}

themeBtn.addEventListener('click',()=>{
  const next=requestedTheme()==='light'?'dark':'light';
  applyTheme(next);
  try{ localStorage.setItem(THEME_KEY,next); }catch(e){}
});

/* first start: light theme (the page default); a theme picked later is remembered */
(function(){
  try{
    let saved=localStorage.getItem(THEME_KEY);
    const OLD={daedric:'dark',parchment:'light'};   // theme names from 1.0.0
    if(OLD[saved]){saved=OLD[saved];localStorage.setItem(THEME_KEY,saved);}
    if(saved==='dark') applyThemeNow('dark');
  }catch(e){}
})();

buildFilters('skyrim');
applyAllFilters();
initV4();


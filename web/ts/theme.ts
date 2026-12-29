const themeBtn=required(document.getElementById('themeBtn'));
const palette=required(document.getElementById('palette'));
const themeOptions=Array.from(palette.querySelectorAll('button'));
const THEME_BG:Record<Theme,string>={stalhrim:'#141a20',dragonbone:'#d3bfa3',dwemer:'#211f1d'};
let themePending:Theme|null=null;
function currentTheme():Theme{
  const classes=document.body.classList;
  return classes.contains('theme-parchment')?'dragonbone':classes.contains('theme-dwemer')?'dwemer':'stalhrim';
}
function drawTheme(){
  const theme=currentTheme();
  for(const button of themeOptions){
    const active=button.dataset.theme===theme;
    button.setAttribute('aria-pressed',String(active));
    if(active){
      themeBtn.replaceChildren(required(button.firstElementChild).cloneNode(true));
      themeBtn.title='Theme: '+button.title;
      themeBtn.setAttribute('aria-label',themeBtn.title);
    }
  }
  const focused=document.activeElement;
  palette.append(...themeOptions);
  palette.append(required(palette.querySelector('[aria-pressed=true]')));
  if(focused instanceof HTMLButtonElement&&palette.contains(focused))focused.focus({preventScroll:true});
}
function bgReady(theme:Theme){
  const img=required(document.querySelector<HTMLImageElement>('.bg-pic.'+theme));
  return Promise.race([img.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,1500))]);
}
window.STE_BG_READY=bgReady(currentTheme());
window.steBgReady=bgReady;

// save reloads still need a cover while the lists are rebuilt
function fadeCover(cover:HTMLElement,show:boolean){
  const opacity=0.999;
  const from=show?0:opacity,to=show?opacity:0;
  cover.style.opacity=String(to);
  return cover.animate([{opacity:from},{opacity:to}],{
    duration:show?180:280,easing:show?'ease-out':'ease-in-out',fill:'backwards'
  });
}
function commitTheme(){
  if(!themePending||themePending===currentTheme()) return;
  const root=document.documentElement;
  const starting=root.classList.contains('ste-preload');
  root.classList.add('ste-preload');
  try{
    setThemeClasses(themePending);
    drawTheme();
    document.dispatchEvent(new Event('themechange'));
    // resolve the new colours before enabling individual hover transitions
    void root.offsetHeight;
  }finally{
    if(!starting) root.classList.remove('ste-preload');
  }
}
async function applyTheme(theme:Theme){
  try{localStorage.setItem(THEME_KEY,theme)}catch{}
  if(themePending){themePending=theme;return}
  if(theme===currentTheme())return;
  themePending=theme;
  try{
    while(themePending!==currentTheme()){
      const target:Theme=themePending;
      await bgReady(target);
      if(target!==themePending)continue;
      if(reducedMotion()||!document.startViewTransition){
        commitTheme();
      }else{
        const transition=document.startViewTransition(()=>{
          if(themePending===target)commitTheme();
        });
        transition.ready.catch(()=>{});
        await transition.finished;
      }
    }
  }finally{
    themePending=null;
    document.dispatchEvent(new Event('themechangeend'));
  }
}

function fitPalette(){
  if(palette.hidden)return;
  const left=required(themeBtn.parentElement);
  const room=Math.max(0,(left.getBoundingClientRect().left-12)/(left.currentCSSZoom||1));
  palette.style.marginLeft=-Math.min(room,palette.offsetWidth-themeBtn.offsetWidth)+'px';
}
function showPalette(open:boolean,focus=false){
  palette.hidden=!open;
  required(themeBtn.parentElement).classList.toggle('expanded',open);
  themeBtn.setAttribute('aria-expanded',String(open));
  fitPalette();
  if(focus)(open?required(palette.querySelector<HTMLButtonElement>('[aria-pressed=true]')):themeBtn).focus({preventScroll:true});
}
function closePalette(){
  if(!palette.hidden)showPalette(false,palette.contains(document.activeElement));
}
themeBtn.addEventListener('click',()=>showPalette(true,true));
for(const button of themeOptions){
  button.addEventListener('click',()=>{
    closePalette();
    applyTheme(normalizeTheme(button.dataset.theme));
  });
}
document.addEventListener('pointerdown',e=>{
  if(e.target instanceof Node&&!palette.contains(e.target)&&!themeBtn.contains(e.target))closePalette();
},true);
window.addEventListener('resize',fitPalette);
window.addEventListener('keydown',e=>{
  if(palette.hidden)return;
  if(e.key==='Escape'){
    e.preventDefault();
    e.stopImmediatePropagation();
    closePalette();
    return;
  }
  if(['Tab','F4','F5','F6','F7'].includes(e.key)||e.ctrlKey||e.metaKey){
    closePalette();
    return;
  }
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];
  if(!step)return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const buttons=Array.from(palette.querySelectorAll('button'));
  const index=buttons.findIndex(b=>b===document.activeElement);
  buttons[(index+step+buttons.length)%buttons.length].focus({preventScroll:true});
},true);
drawTheme();

buildFilters('skyrim');
applyAllFilters();
initializeTracker();


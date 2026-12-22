/* top bar and tabs row stick separately; the player panel scrolls away */
const shell=required(document.getElementById('stickyShell'));
(function(){
  const topbar=required(document.querySelector<HTMLElement>('.topbar')),tabsRow=required(document.querySelector<HTMLElement>('.tabs-row'));
  let raf=0;
  function measure(){document.documentElement.style.setProperty('--tb-h',(topbar.getBoundingClientRect().height/(topbar.currentCSSZoom||1))+'px')}
  function upd(){raf=0;
    const sticky=getComputedStyle(topbar).position==='sticky';
    const tbStuck=sticky&&window.scrollY>0&&topbar.getBoundingClientRect().top<=0.5;
    const tabsStuck=tbStuck&&tabsRow.offsetParent!==null&&tabsRow.getBoundingClientRect().top<=topbar.getBoundingClientRect().bottom+0.5;
    topbar.classList.toggle('tb-stuck',tbStuck);
    shell.classList.toggle('stuck',tabsStuck); // shows the icon groups
  }
  const req=()=>{if(!raf)raf=requestAnimationFrame(upd)};
  window.addEventListener('scroll',req,{passive:true});
  window.addEventListener('resize',()=>{measure();req()});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{measure();req()});
  measure();
  window.refreshSticky=()=>{measure();req()};
})();

const themeBtn=required(document.getElementById('themeBtn'));
const THEME_KEY='skyrim-tracker-theme';


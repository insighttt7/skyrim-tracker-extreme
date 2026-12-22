/* zoom badge (log scale 25..500 %, tick at 100 %) */
(function(){
  const el=required(document.getElementById('zoomBadge')),val=required(el.querySelector<HTMLElement>('.zb-v'));
  const STEPS=[25,33,50,67,75,80,90,100,110,125,150,175,200,250,300,400,500];
  /* display scale and saved zoom come from the app; in a plain browser the start is 100% */
  const BASE0=(window.devicePixelRatio||1)/(window.__STE_ZOOM__||1);
  const base=()=>window.__STE_SCALE__||BASE0;
  let last=Math.round((window.__STE_ZOOM__||1)*100),timer=0;
  window.zoomRatio=()=>(window.devicePixelRatio||1)/base();
  const snap=(p:number)=>STEPS.reduce((a,b)=>Math.abs(b-p)<Math.abs(a-p)?b:a);
  function show(p:number,r:number){
    val.textContent=p+'%';
    el.style.setProperty('--p',(Math.log(p/25)/Math.log(20)*100).toFixed(1)+'%');
    el.style.transform='scale('+(1/r)+')';
    el.classList.add('on');
    clearTimeout(timer);timer=setTimeout(()=>{if(!el.matches(':hover')) el.classList.remove('on')},1600);
  }
  el.addEventListener('mouseleave',()=>{clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('on'),800)});
  window.addEventListener('resize',()=>{
    const r=window.zoomRatio(),p=snap(Math.round(r*100));
    if(p!==last){last=p;show(p,r)}
  });
})();


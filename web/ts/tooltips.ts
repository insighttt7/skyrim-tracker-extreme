/* tooltips and the overall completion */
(function(){
  const num=(el:HTMLElement|null)=>{const x=parseInt((el&&el.textContent)||'0',10);return isNaN(x)?0:x};
  const fmt=(n:number)=>n.toLocaleString('en-US');
  const tip=document.createElement('div');tip.className='x-tip';document.body.appendChild(tip);
  function tipOn(el:HTMLElement,html:()=>string){
    el.addEventListener('mouseenter',()=>{const b=el.getBoundingClientRect();tip.innerHTML=html();tip.style.left=(b.left+b.width/2)+'px';tip.style.top=b.bottom+'px';tip.classList.add('show')});
    el.addEventListener('mouseleave',()=>tip.classList.remove('show'));
  }
  window.addEventListener('scroll',()=>tip.classList.remove('show'),{passive:true});

  /* overall completion: the 8 stat categories (books not included) */
  window.completion=function(){
    const c=[...document.querySelectorAll<HTMLElement>('.stat')].map(s=>({d:num(s.querySelector<HTMLElement>('.stat-val .done')),t:num(s.querySelector<HTMLElement>('.stat-val .total'))}));
    const D=c.reduce((a,x)=>a+x.d,0),T=c.reduce((a,x)=>a+x.t,0);
    return {D,T,p:T?Math.min(D/T,1):0};
  };

  /* xp ring around the level */
  const lb=required(document.getElementById('levelBar')),av=required(document.querySelector<HTMLElement>('.player-panel .avatar'));
  const R=42,C=2*Math.PI*R;
  const ring=document.createElement('div');ring.className='xp2';
  ring.innerHTML='<svg viewBox="0 0 88 88" shape-rendering="geometricPrecision"><circle class="inr" cx="44" cy="44" r="36.4"/><circle class="trk" cx="44" cy="44" r="42"/>'+
    '<circle class="arc" cx="44" cy="44" r="42" transform="rotate(-90 44 44)" stroke-dasharray="'+C.toFixed(3)+'" stroke-dashoffset="'+C.toFixed(3)+'"/></svg>';
  av.appendChild(ring);
  /* level circle on whole pixels, so the ring is equally sharp all round */
  function snap(){av.style.translate='';const r=av.getBoundingClientRect(),d=window.devicePixelRatio||1;
    const fy=(r.top*d)%1,fx=(r.left*d)%1;const z=av.currentCSSZoom||1;av.style.translate=(-(fx<.5?fx:fx-1)/d/z).toFixed(3)+'px '+(-(fy<.5?fy:fy-1)/d/z).toFixed(3)+'px';}
  window.addEventListener('resize',snap);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>setTimeout(snap,30));
  snap();
  const xpP=()=>{const m=Number(lb.dataset.xpMax)||0;return m?Math.min((Number(lb.dataset.xp)||0)/m,1):0};
  const arc=required(ring.querySelector<HTMLElement>('.arc'));
  const paintRing=()=>arc.setAttribute('stroke-dashoffset',(C*(1-xpP())).toFixed(3));
  paintRing();new MutationObserver(paintRing).observe(lb,{attributes:true,attributeFilter:['data-xp','data-xp-max','data-level']});
  tipOn(ring,()=>'Level <b>'+(lb.dataset.level||'')+'</b> &nbsp;·&nbsp; XP <b>'+fmt(Number(lb.dataset.xp)||0)+'</b> / '+fmt(Number(lb.dataset.xpMax)||0)+' &nbsp;·&nbsp; <b>'+fmt(Math.max(0,Math.ceil((Number(lb.dataset.xpMax)||0)-(Number(lb.dataset.xp)||0))))+' XP</b> to next level');

  /* completion bar in place of the level bar */
  const prog=document.createElement('div');prog.className='prog';
  prog.innerHTML='<span class="k">Completion</span><div class="bar"><i></i></div><span class="bd"></span>';
  required(lb.parentNode).insertBefore(prog,lb.nextSibling);
  function paintProg(){
    const c=window.completion();
    prog.classList.toggle('full',c.p>=1);
    required(prog.querySelector<HTMLElement>('.bar i')).style.width=(c.p*100)+'%';
    required(prog.querySelector<HTMLElement>('.bd')).textContent=Math.floor(c.p*100)+'%';
    if(window.syncMiniProfile) window.syncMiniProfile();
  }
  tipOn(prog,()=>{const c=window.completion();return 'Completion across 8 categories &nbsp;·&nbsp; <b>'+fmt(c.D)+'</b> / '+fmt(c.T)+' entries'});
  paintProg();new MutationObserver(paintProg).observe(required(document.querySelector<HTMLElement>('.stats')),{subtree:true,childList:true,characterData:true});

  /* block height estimate for skipped off-screen blocks */
  document.querySelectorAll<HTMLElement>('.panel > .sec > .cat').forEach(c=>{
    const rows=c.querySelectorAll<HTMLElement>('.q').length,cats=c.querySelectorAll<HTMLElement>('.cat').length;
    c.style.setProperty('--est',(62+rows*48+cats*60)+'px');
  });

})();


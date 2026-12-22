/* mini profile in the sticky header (mirrors the player panel) */
(function(){
  const center=required(document.querySelector<HTMLElement>('.topbar .center'));
  const mp=document.createElement('div');mp.className='mini-prof';mp.title='Back to top';
  mp.innerHTML='<div class="mav"></div><div class="mtx"><div class="mnm"><span>Player:</span> <b></b></div><div class="mbar"><i></i></div></div>';
  required(mp.querySelector<HTMLElement>('.mnm b')).style.fontWeight='700';
  mp.addEventListener('click',()=>window.scrollTo({top:0,behavior:scrollBehavior()}));
  center.appendChild(mp);
  window.syncMiniProfile=function(){
    const lvl=document.querySelector<HTMLElement>('.avatar .num');required(mp.querySelector<HTMLElement>('.mav')).textContent=lvl?lvl.textContent.trim():'';
    const k=[...document.querySelectorAll<HTMLElement>('.player-info .p-k')].find(x=>x.textContent.trim().startsWith('Player'));
    required(mp.querySelector<HTMLElement>('.mnm b')).textContent=k&&k.nextElementSibling?k.nextElementSibling.textContent:'';
    const c=window.completion?window.completion():{p:0};
    mp.classList.toggle('full',c.p>=1);
    required(mp.querySelector<HTMLElement>('.mbar i')).style.width=(c.p*100)+'%';
    let pc=mp.querySelector<HTMLElement>('.mpc');if(!pc){pc=document.createElement('span');pc.className='mpc';required(mp.querySelector<HTMLElement>('.mnm')).appendChild(pc)}
    pc.textContent=Math.floor(c.p*100)+'%';
  };
  window.syncMiniProfile();
})();


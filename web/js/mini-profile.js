/* mini profile in the sticky header (mirrors the player panel) */
(function(){
  const center=document.querySelector('.topbar .center');
  const mp=document.createElement('div');mp.className='mini-prof';mp.title='Back to top';
  mp.innerHTML='<div class="mav"></div><div class="mtx"><div class="mnm"><span>Player:</span> <b></b></div><div class="mbar"><i></i></div></div>';
  mp.querySelector('.mnm b').style.fontWeight='700';
  mp.addEventListener('click',()=>window.scrollTo({top:0,behavior:scrollBehavior()}));
  center.appendChild(mp);
  window.syncMiniProfile=function(){
    const lvl=document.querySelector('.avatar .num');mp.querySelector('.mav').textContent=lvl?lvl.textContent.trim():'';
    const k=[...document.querySelectorAll('.player-info .p-k')].find(x=>x.textContent.trim().startsWith('Player'));
    mp.querySelector('.mnm b').textContent=k&&k.nextElementSibling?k.nextElementSibling.textContent:'';
    const c=window.completion?window.completion():{p:0};
    mp.classList.toggle('full',c.p>=1);
    mp.querySelector('.mbar i').style.width=(c.p*100)+'%';
    let pc=mp.querySelector('.mpc');if(!pc){pc=document.createElement('span');pc.className='mpc';mp.querySelector('.mnm').appendChild(pc)}
    pc.textContent=Math.floor(c.p*100)+'%';
  };
  window.syncMiniProfile();
})();


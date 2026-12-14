  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  /* copy to the clipboard, with the COPIED badge */
  function fallbackCopy(t){
    const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);ta.select();try{return document.execCommand('copy')}catch(e){return false}finally{ta.remove()}
  }
  async function copyText(t){
    try{
      await navigator.clipboard.writeText(t);
      return true;
    }catch(e){return fallbackCopy(t)}
  }
  const badge=document.createElement('div');badge.className='ste-copied';
  badge.innerHTML='<span class="l">Copied</span><span class="v"></span>';document.body.appendChild(badge);
  const zoomBadge=document.getElementById('zoomBadge');
  let bt=0;
  // 1.5 s, longer while hovered; replaces the zoom badge
  function copied(text,label){
    copyText(text).then(ok=>{
      badge.querySelector('.l').textContent=ok?'Copied':'Copy failed';
      if(zoomBadge) zoomBadge.classList.remove('on');
      badge.querySelector('.v').textContent=label||text;badge.title=label||text;
      badge.classList.add('on');
      clearTimeout(bt);bt=setTimeout(()=>{if(!badge.matches(':hover'))badge.classList.remove('on')},1500);
    });
  }
  badge.addEventListener('mouseleave',()=>{clearTimeout(bt);bt=setTimeout(()=>badge.classList.remove('on'),800)});
  if(zoomBadge) new MutationObserver(()=>{if(zoomBadge.classList.contains('on'))badge.classList.remove('on')}).observe(zoomBadge,{attributes:true,attributeFilter:['class']});
  // preserve manual text selections when clicking a copy target
  document.addEventListener('click',e=>{
    const t=e.target.closest('.q .q-n, .q .q-id .qp, .adv-main .copy');
    if(!t||String(getSelection())) return;
    copied(t.textContent.trim());
  });


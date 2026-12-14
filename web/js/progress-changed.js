/* Progress Changed box (F5); keeps its size at any page zoom */
window.ProgressBox=(function(){
  const box=document.createElement('div');box.className='pg-box';
  const ORDER={failed:0,done:1,not:2};   // a failed quest first: it needs attention
  box.innerHTML='<div class="tip-head"><span class="tip-title">Progress changed</span></div>'
    +'<ul class="pg-list"></ul><div class="pg-empty"><div class="t">Nothing found</div></div>'
    +'<div class="pg-foot"><span class="vs"></span><button class="pg-hide" type="button">Hide</button></div>';
  document.body.appendChild(box);
  const list=box.querySelector('.pg-list'),vs=box.querySelector('.vs');
  list.tabIndex=0;
  // the same magnifier as the page's "Nothing found"
  box.querySelector('.pg-empty').prepend(document.querySelector('#emptyState .ic').cloneNode(true));
  const tabName=q=>{const p=q.closest('.panel').dataset.panel,t=document.querySelector('.tab[data-tab="'+p+'"],.pill[data-tab="'+p+'"]');return t?t.textContent.trim():p};
  let last=null;   // {items, from} of the last comparison
  const fit=()=>{
    const r=window.zoomRatio();
    box.style.transform='scale('+(1/r)+')';
    box.style.height='calc((100vh - 28px) * '+r+')';
  };
  function show(items,from){
    // plugin filtering can detach a changed row before the next language switch
    for(const item of items) item.tab=tabName(item.q);
    last={items:items.sort((a,b)=>ORDER[a.kind]-ORDER[b.kind]),from};
    render();fit();
  }
  // also called when the language changes: the names follow it
  function render(){
    if(!last) return;
    const {items,from}=last;
    list.innerHTML='';
    items.forEach(({q,kind,tab})=>{
      const li=document.createElement('li');li.className=kind;
      li.innerHTML=ST[kind].icon+'<span class="t"><span class="n"></span><span class="s"></span></span>';
      // the row's name: same font and language, no search marks
      const qn=q.querySelector('.q-n'),n=li.querySelector('.n');
      n.innerHTML=qn.dataset.raw??qn.innerHTML;
      if(qn.lang) n.lang=qn.lang;
      li.querySelector('.s').textContent=tab;
      list.appendChild(li);
    });
    vs.innerHTML='<b>'+items.length+(items.length===1?' change':' changes')+'</b><span>Compared to save #'+from+'</span>';
    box.classList.toggle('empty-on',!items.length);list.scrollTop=0;
    // the full name on hover, only where it is cut short
    list.querySelectorAll('.n').forEach(n=>{if(n.scrollWidth>n.clientWidth) n.title=n.textContent});
  }
  function clear(){last=null;box.classList.remove('on')}
  const hide=()=>box.classList.remove('on');
  box.querySelector('.pg-hide').addEventListener('click',hide);
  // the wheel over the box never scrolls the page (Ctrl + wheel still zooms)
  box.addEventListener('wheel',e=>{
    if(e.ctrlKey) return;
    if(!list.contains(e.target)||list.scrollHeight<=list.clientHeight) e.preventDefault();
  },{passive:false});
  window.addEventListener('resize',()=>{if(last) fit()});
  // F5 shows and hides the box, Esc closes it
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(box.classList.contains('on')){e.preventDefault();hide();}return}
    if(e.key!=='F5') return;
    e.preventDefault();
    if(last&&!e.repeat){fit();if(box.classList.toggle('on')){window.SettingsBox.hide();list.focus({preventScroll:true})}}
  });
  return {show,clear,render,hide,has:()=>!!last};
})();


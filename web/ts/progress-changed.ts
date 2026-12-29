/* keep the panel size constant at any page zoom */
window.ProgressChanged=(function(){
  const box=document.createElement('div');box.className='progress-changed-box';
  box.innerHTML='<div class="tip-head"><span class="tip-title">Progress changed</span></div>'
    +'<ul class="progress-changed-list"></ul><div class="progress-changed-empty"><div class="t">Nothing found</div></div>'
    +'<div class="progress-changed-foot"><span class="vs"></span><button class="panel-button panel-hide" type="button">Hide</button></div>';
  document.body.appendChild(box);
  const list=required(box.querySelector<HTMLElement>('.progress-changed-list')),vs=required(box.querySelector<HTMLElement>('.vs'));
  list.tabIndex=0;
  // the same magnifier as the page's "nothing found"
  required(box.querySelector<HTMLElement>('.progress-changed-empty')).prepend(required(document.querySelector<HTMLElement>('#emptyState .ic')).cloneNode(true));
  let last:{items:Change[],from:number}|null=null;
  let highlighted:HTMLElement|null=null,highlightTimer=0;
  function reveal(q:HTMLElement){
    if(!q.isConnected)return;
    window.SaveDetails.hide();
    const panel=required(q.closest<HTMLElement>('.panel'));
    const keepSearch=TrackerSearch.query(currentSearch.trim().toLowerCase())(q);
    if(globalSearch||!panel.classList.contains('active')||!keepSearch){
      activateTab(attr(panel,'panel'),{keepSearch,keepScroll:true});
    }
    if(q.classList.contains('hidden'))selectFilter(attr(panel,'panel'),'all');
    for(let cat=q.closest<HTMLElement>('.cat');cat;cat=required(cat.parentElement).closest<HTMLElement>('.cat')){
      cat.classList.add('open');
    }
    // offscreen blocks use estimated heights until the new filters and folds are measured
    measureActiveBlocks();
    const tabs=required(document.querySelector<HTMLElement>('.tabs-row'));
    const sticky=getComputedStyle(tabs).position==='sticky';
    const rect=q.getBoundingClientRect();
    const top=sticky?tabs.getBoundingClientRect().bottom:0;
    const move=rect.top<top||rect.bottom>innerHeight;
    const behavior=scrollBehavior();
    clearTarget();
    highlighted=q;
    q.classList.add('progress-changed-target');
    if(move){
      const header=sticky?required(document.querySelector<HTMLElement>('.topbar')).getBoundingClientRect().height+tabs.getBoundingClientRect().height:0;
      window.scrollBy({top:(rect.top+rect.bottom-header-innerHeight)/2,behavior});
    }
    // a long smooth scroll can outlast the highlight, and a clamped scroll may never start
    if(move&&behavior==='smooth'){
      window.addEventListener('scrollend',finishHighlight,{once:true});
      highlightTimer=setTimeout(clearTarget,3000);
    }else finishHighlight();
  }
  function finishHighlight(){
    clearTimeout(highlightTimer);
    highlightTimer=setTimeout(clearTarget,1200);
  }
  function clearTarget(){
    window.removeEventListener('scrollend',finishHighlight);
    clearTimeout(highlightTimer);
    highlighted?.classList.remove('progress-changed-target');
    highlighted=null;
  }
  const fit=()=>{
    const r=window.zoomRatio();
    box.style.transform='scale('+(1/r)+')';
    box.style.height='calc((100vh - 28px) * '+r+')';
  };
  function show(items:Change[],from:number){
    last={items,from};
    list.scrollTop=0;
    render();fit();
  }
  // plugin filtering detaches unavailable rows, while search only hides them
  function render(){
    if(!last) return;
    const {from}=last;
    const items=last.items.filter(({q})=>q.isConnected);
    const scroll=list.scrollTop;
    list.innerHTML='';
    items.forEach(({q,kind})=>{
      const li=document.createElement('li');li.className=kind;
      li.innerHTML=ST[kind].icon+'<span class="t"><span class="n"></span><span class="s"></span></span>';
      // the row's name: same font and language, no search marks
      const qn=required(q.querySelector<HTMLElement>('.q-n')),n=required(li.querySelector<HTMLElement>('.n'));
      n.innerHTML=qn.dataset.raw??qn.innerHTML;
      if(qn.lang) n.lang=qn.lang;
      required(li.querySelector<HTMLElement>('.s')).textContent=required(required(q.closest<HTMLElement>('.panel')).querySelector<HTMLElement>('.res-h .nm')).textContent;
      li.addEventListener('click',()=>reveal(q));
      list.appendChild(li);
    });
    vs.innerHTML='<b>'+items.length+(items.length===1?' change':' changes')+'</b><span>Compared to save #'+from+'</span>';
    box.classList.toggle('empty-on',!items.length);list.scrollTop=scroll;
    // the full name on hover, only where it is cut short
    list.querySelectorAll<HTMLElement>('.n').forEach(n=>{if(n.scrollWidth>n.clientWidth) n.title=n.textContent});
  }
  let previousFocus:HTMLElement|null=null;
  function clear(){clearTarget();last=null;list.replaceChildren();hide()}
  function hide(){
    box.classList.remove('on');
    if(box.contains(document.activeElement)&&previousFocus?.isConnected){
      previousFocus.focus({preventScroll:true});
    }
    previousFocus=null;
  }
  required(box.querySelector<HTMLElement>('.panel-hide')).addEventListener('click',hide);
  // the wheel over the box never scrolls the page (ctrl + wheel still zooms)
  box.addEventListener('wheel',e=>{
    if(e.ctrlKey) return;
    if(!(e.target instanceof Node&&list.contains(e.target))||list.scrollHeight<=list.clientHeight) e.preventDefault();
  },{passive:false});
  window.addEventListener('resize',()=>{if(last) fit()});
  function open(){
    if(!last||!LoadState.canOpenPanel)return;
    closePalette();
    const active=document.activeElement;
    if(active instanceof HTMLElement&&!box.contains(active)){
      previousFocus=active.closest('.settings-box')?document.querySelector<HTMLElement>('.set-btn'):active;
    }
    window.Settings.hide();
    fit();
    box.classList.add('on');
    list.focus({preventScroll:true});
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(box.classList.contains('on')){e.preventDefault();hide();}return}
    if(e.key!=='F5') return;
    e.preventDefault();
    if(!e.repeat)box.classList.contains('on')?hide():open();
  });
  return {show,open,clear,render,hide,has:()=>!!last};
})();


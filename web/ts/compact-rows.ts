/* compact rows: third button in every section toolbar, remembered */
(function(){
  const KEY='skyrim-tracker-dense';
  const ROWS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>';
  function setCompactRows(on:boolean){
    document.body.classList.toggle('compact-rows',on);
    document.querySelectorAll<HTMLElement>('.compact-button').forEach(b=>{b.classList.toggle('on',on);b.title=on?'Normal rows':'Compact rows';b.setAttribute('aria-label',b.title)});
    try{if(on)localStorage.setItem(KEY,'1');else localStorage.removeItem(KEY)}catch(e){}
  }
  window.setCompactRows=setCompactRows;
  document.querySelectorAll<HTMLElement>('.sec-tools').forEach(t=>{
    const b=document.createElement('button');b.className='icon-pill compact-button';b.type='button';b.innerHTML=ROWS;
    b.addEventListener('click',()=>setCompactRows(!document.body.classList.contains('compact-rows')));t.appendChild(b);
  });
  let on=false;try{on=localStorage.getItem(KEY)==='1'}catch(e){}
  setCompactRows(on);
})();


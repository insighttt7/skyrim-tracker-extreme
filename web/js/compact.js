/* compact rows: third button in every section toolbar, remembered */
(function(){
  const KEY='skyrim-tracker-dense';
  const ROWS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>';
  function setDense(on){
    document.body.classList.toggle('dense',on);
    document.querySelectorAll('.dn-btn').forEach(b=>{b.classList.toggle('on',on);b.title=on?'Normal rows':'Compact rows';b.setAttribute('aria-label',b.title)});
    try{if(on)localStorage.setItem(KEY,'1');else localStorage.removeItem(KEY)}catch(e){}
  }
  window.setDense=setDense;
  document.querySelectorAll('.sec-tools').forEach(t=>{
    const b=document.createElement('button');b.className='icon-pill dn-btn';b.type='button';b.innerHTML=ROWS;
    b.addEventListener('click',()=>setDense(!document.body.classList.contains('dense')));t.appendChild(b);
  });
  let on=false;try{on=localStorage.getItem(KEY)==='1'}catch(e){}
  setDense(on);
})();


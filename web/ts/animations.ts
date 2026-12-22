const UIAnimations=(function(){
  const key='skyrim-tracker-ui-animations';
  const root=document.body;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pending=new Map<HTMLElement,{name:string}>();
  try{root.classList.toggle('no-ui-animations',localStorage.getItem(key)==='false')}catch(e){}

  function clear(el:HTMLElement){
    const entry=pending.get(el);
    if(!entry)return;
    el.classList.remove(entry.name);
    pending.delete(el);
  }
  function cleanup(){pending.forEach((_,el)=>clear(el))}
  reduced.addEventListener('change',cleanup);

  return {
    get reduced(){return reduced.matches},
    get disabled(){return root.classList.contains('no-ui-animations')},
    set disabled(on){
      root.classList.toggle('no-ui-animations',on);
      if(on)cleanup();
      try{localStorage.setItem(key,String(!on))}catch(e){}
    },
    play(el:HTMLElement,name:string){
      if(this.disabled||reduced.matches)return;
      if(pending.has(el)){
        clear(el);
        void el.offsetWidth;
      }
      const entry={name};
      pending.set(el,entry);
      el.classList.add(name);
      // hidden rows may never start an animation, and a newer click can supersede this one
      requestAnimationFrame(()=>{
        if(pending.get(el)!==entry)return;
        const effects=el.getAnimations().filter(a=>a instanceof CSSAnimation);
        Promise.allSettled(effects.map(a=>a.finished)).then(()=>{
          if(pending.get(el)===entry)clear(el);
        });
      });
    }
  };
})();

// these effects follow the system setting independently of the view switch
function reducedMotion(){return UIAnimations.reduced}
function scrollBehavior(){return reducedMotion()?'auto':'smooth'}

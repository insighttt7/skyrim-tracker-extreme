/* saved theme before the first paint, no transitions while starting */
(function(){var h=document.documentElement;h.classList.add('ste-preload');
  try{var t=localStorage.getItem('skyrim-tracker-theme');if(t==='daedric')t='dark';else if(t==='parchment')t='light';
      if(t==='dark') document.body.classList.remove('theme-parchment');}catch(e){}
  window.addEventListener('load',function(){requestAnimationFrame(function(){requestAnimationFrame(function(){h.classList.remove('ste-preload')})})});
})();
/* one-shot animations: drop the class when done, so a tab shown again does not replay them */
(function(){
  const ONE=['m-flash','f-new'];
  function done(e){ONE.forEach(c=>{if(e.target.classList&&e.target.classList.contains(c)) e.target.classList.remove(c)})}
  document.addEventListener('animationend',done,true);
  document.addEventListener('animationcancel',done,true);
})();

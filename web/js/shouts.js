function renderShouts(){
  const panel = document.querySelector('.panel[data-panel="shouts"]');
  if(!panel) return;

  panel.querySelectorAll('.q').forEach(q => {
    const nameEl = q.querySelector('.q-n');
    const sEl    = q.querySelector('.s');
    if(!nameEl || !sEl) return;
    if(renderAlternative('shouts',q,sEl)) return;

    sEl.querySelectorAll('.chip.done, .chip.not').forEach(c => c.remove());

    const isLearned = LEARNED_SHOUT_WORDS.has(q.dataset.key);
    const st = LEARNED_ST[isLearned ? 'done' : 'not'];
    const chip = document.createElement('span');
    chip.className = 'chip ' + (isLearned ? 'done' : 'not');
    chip.dataset.role = 'status';
    chip.dataset.status = isLearned ? 'done' : 'not';
    chip.innerHTML = st.icon + '<span>' + st.label + '</span>';

    sEl.insertBefore(chip, afterOptional(sEl));
  });

  panel.querySelectorAll('.cat').forEach(cat => {
    const body = cat.querySelector(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll('.q')].filter(q=>ruleIsCounted('shouts',q));
    if(!body.querySelector('.q')) return;

    let done = 0;
    qs.forEach(q => {
      const st = q.querySelector('.chip.done, .chip.not');
      if(st && st.dataset.status === 'done') done++;
    });
    const total = qs.length;

    const meta = cat.querySelector(':scope > .cat-h .cat-m');
    if(meta){
      meta.innerHTML = '<span class="done">' + done + '</span>'
                     + '<span class="sep">/</span>'
                     + '<span class="total">' + total + '</span>';
      meta.classList.remove('color-low','color-mid','color-full');
      if(done === 0)          meta.classList.add('color-low');
      else if(done === total) meta.classList.add('color-full');
      else                    meta.classList.add('color-mid');
    }
  });
}

function updateTopShoutsStat(){
  const panel = document.querySelector('.panel[data-panel="shouts"]');
  if(!panel) return;
  // the top counter counts shouts, not words: a shout is done when all 3 words are learned
  let done=0, total=0;
  panel.querySelectorAll('.cat').forEach(cat=>{
    const qs = [...cat.querySelectorAll('.q')].filter(q=>ruleIsCounted('shouts',q));
    if(!qs.length) return;
    total++;
    const allLearned = [...qs].every(q=>{
      const st = q.querySelector('.chip.done, .chip.not');
      return st && st.dataset.status === 'done';
    });
    if(allLearned) done++;
  });
  document.querySelectorAll('.stat').forEach(stat=>{
    const nameEl = stat.querySelector('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Shouts'){
      const val = stat.querySelector('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}



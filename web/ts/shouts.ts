function renderShouts(){
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="shouts"]');
  if(!panel) return;

  panel.querySelectorAll<HTMLElement>('.q').forEach(q => {
    const nameEl = q.querySelector<HTMLElement>('.q-n');
    const sEl    = q.querySelector<HTMLElement>('.s');
    if(!nameEl || !sEl) return;
    if(renderAlternative('shouts',q,sEl)) return;

    sEl.querySelectorAll<HTMLElement>('.chip.done, .chip.not').forEach(c => c.remove());

    const isLearned = LEARNED_SHOUT_WORDS.has(attr(q,'key'));
    const st = LEARNED_ST[isLearned ? 'done' : 'not'];
    const chip = document.createElement('span');
    chip.className = 'chip ' + (isLearned ? 'done' : 'not');
    chip.dataset.role = 'status';
    chip.dataset.status = isLearned ? 'done' : 'not';
    chip.innerHTML = st.icon + '<span>' + st.label + '</span>';

    sEl.insertBefore(chip, afterOptional(sEl));
  });

  if(engineBlocks('shouts'))return;
  panel.querySelectorAll<HTMLElement>('.cat').forEach(cat => {
    const body = cat.querySelector<HTMLElement>(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll<HTMLElement>('.q')].filter(q=>ruleIsCounted('shouts',q));
    if(!body.querySelector<HTMLElement>('.q')) return;

    let done = 0;
    qs.forEach(q => {
      const st = q.querySelector<HTMLElement>('.chip.done, .chip.not');
      if(st && st.dataset.status === 'done') done++;
    });
    const total = qs.length;

    const meta = cat.querySelector<HTMLElement>(':scope > .cat-h .cat-m');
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
  if(engineTop('shouts'))return;
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="shouts"]');
  if(!panel) return;
  // the top counter counts shouts, not words: a shout is done when all 3 words are learned
  let done=0, total=0;
  panel.querySelectorAll<HTMLElement>('.cat').forEach(cat=>{
    const qs = [...cat.querySelectorAll<HTMLElement>('.q')].filter(q=>ruleIsCounted('shouts',q));
    if(!qs.length) return;
    total++;
    const allLearned = [...qs].every(q=>{
      const st = q.querySelector<HTMLElement>('.chip.done, .chip.not');
      return st && st.dataset.status === 'done';
    });
    if(allLearned) done++;
  });
  document.querySelectorAll<HTMLElement>('.stat').forEach(stat=>{
    const nameEl = stat.querySelector<HTMLElement>('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Shouts'){
      const val = stat.querySelector<HTMLElement>('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}



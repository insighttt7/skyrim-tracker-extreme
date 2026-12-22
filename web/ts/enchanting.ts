// learned enchanting effects; filled when a save is loaded
const LEARNED_ENCHANTMENTS = new Set<string>();   // row keys

function renderEnchanting(){
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="enchanting"]');
  if(!panel) return;

  panel.querySelectorAll<HTMLElement>('.q').forEach(q => {
    const nameEl = q.querySelector<HTMLElement>('.q-n');
    const sEl    = q.querySelector<HTMLElement>('.s');
    if(!nameEl || !sEl) return;
    if(renderAlternative('enchanting',q,sEl)) return;

    sEl.querySelectorAll<HTMLElement>('.chip.done, .chip.not').forEach(c => c.remove());

    const isLearned = LEARNED_ENCHANTMENTS.has(attr(q,'key'));
    const st = LEARNED_ST[isLearned ? 'done' : 'not'];
    const chip = document.createElement('span');
    chip.className = 'chip ' + (isLearned ? 'done' : 'not');
    chip.dataset.role = 'status';
    chip.dataset.status = isLearned ? 'done' : 'not';
    chip.innerHTML = st.icon + '<span>' + st.label + '</span>';

    sEl.insertBefore(chip, afterOptional(sEl));
  });

  if(engineBlocks('enchanting'))return;
  panel.querySelectorAll<HTMLElement>('.cat').forEach(cat => {
    const body = cat.querySelector<HTMLElement>(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll<HTMLElement>('.q')].filter(q=>ruleIsCounted('enchanting',q));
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

function updateTopEnchantingStat(){
  if(engineTop('enchanting'))return;
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="enchanting"]');
  if(!panel) return;
  let done=0, total=0;
  panel.querySelectorAll<HTMLElement>('.q').forEach(q=>{
    if(!ruleIsCounted('enchanting',q)) return;
    total++;
    const st = q.querySelector<HTMLElement>('.chip.done, .chip.not');
    if(st && st.dataset.status === 'done') done++;
  });
  document.querySelectorAll<HTMLElement>('.stat').forEach(stat=>{
    const nameEl = stat.querySelector<HTMLElement>('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Enchanting'){
      const val = stat.querySelector<HTMLElement>('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}


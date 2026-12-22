const OBTAINED_ITEMS = new Set<string>();
const GEM_SVG = '<svg viewBox="0 0 14 20"><path class="glass" d="M7 1 L11 5 L11 15 L7 19 L3 15 L3 5 Z"/><path class="liquid" d="M5.5 3 L8.5 3 L8.5 17 L5.5 17 Z"/></svg>';
const COLLECTIBLE_COUNTS:Dict<number>= Object.create(null);

function renderCollectibles(){
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="collectibles"]');
  if(!panel) return;

  panel.querySelectorAll<HTMLElement>('.q').forEach(q => {
    const sEl = q.querySelector<HTMLElement>('.s');
    if(!sEl) return;
    if(renderAlternative('collectibles',q,sEl)) return;
    sEl.querySelectorAll<HTMLElement>('.chip.obtained, .chip.notobtained').forEach(c => c.remove());
    const key = attr(q,'item');
    let isObtained;
    if(q.dataset.required){
      const need = parseInt(q.dataset.required, 10);
      const have = Math.min(COLLECTIBLE_COUNTS[key] || 0, need);
      isObtained = have >= need;
      q.querySelectorAll<HTMLElement>(':scope > .rt-slot').forEach(c => c.remove());
      const w = document.createElement('span');
      w.className = 'gem-widget';
      w.title = required(q.querySelector<HTMLElement>('.q-n')).textContent + ': ' + have + ' of ' + need;
      w.setAttribute('aria-label',w.title);
      if(have > 0 && have < need) w.classList.add('part');
      if(have >= need) w.classList.add('full');
      let h = '';
      for(let n = 0; need <= 5 && n < need; n++){
        h += '<span class="gem' + (n < have ? ' on' : '') + '">' + GEM_SVG + '</span>';
      }
      if(need>5) w.textContent=have+' / '+need;
      else w.innerHTML=h;
      const slot = document.createElement('span');
      slot.className = 'rt-slot';
      slot.appendChild(w);
      q.appendChild(slot);
    } else {
      isObtained = OBTAINED_ITEMS.has(key);
    }
    const st = OBTAINED_ST[isObtained ? 'obtained' : 'notobtained'];
    const chip = document.createElement('span');
    chip.className = 'chip ' + (isObtained ? 'obtained' : 'notobtained');
    chip.dataset.role = 'status';
    chip.dataset.status = isObtained ? 'done' : 'not';
    chip.innerHTML = st.icon + '<span>' + st.label + '</span>';
    sEl.insertBefore(chip, afterOptional(sEl));
  });

  if(engineBlocks('collectibles'))return;
  panel.querySelectorAll<HTMLElement>('.cat').forEach(cat => {
    const body = cat.querySelector<HTMLElement>(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll<HTMLElement>('.q')].filter(q=>ruleIsCounted('collectibles',q));
    if(!body.querySelector<HTMLElement>('.q')) return;
    // count each required unit separately
    let done = 0, total = 0;
    qs.forEach(q => {
      if(q.dataset.required){
        const need = parseInt(q.dataset.required, 10);
        done  += Math.min(COLLECTIBLE_COUNTS[attr(q,'item')] || 0, need);
        total += need;
        return;
      }
      total++;
      const st = q.querySelector<HTMLElement>('.chip.obtained, .chip.notobtained');
      if(st && st.dataset.status === 'done') done++;
    });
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

function updateTopCollectiblesStat(){
  if(engineTop('collectibles'))return;
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="collectibles"]');
  if(!panel) return;
  let done=0, total=0;
  panel.querySelectorAll<HTMLElement>('.q').forEach(q=>{
    if(!ruleIsCounted('collectibles',q)) return;
    const st = q.querySelector<HTMLElement>('.chip.obtained, .chip.notobtained');
    if(!st) return;
    if(q.dataset.required){
      const need = parseInt(q.dataset.required, 10);
      total += need;
      done  += Math.min(COLLECTIBLE_COUNTS[attr(q,'item')] || 0, need);
      return;
    }
    total++;
    if(st.dataset.status === 'done') done++;
  });
  document.querySelectorAll<HTMLElement>('.stat').forEach(stat=>{
    const nameEl = stat.querySelector<HTMLElement>('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Collectibles'){
      const val = stat.querySelector<HTMLElement>('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}


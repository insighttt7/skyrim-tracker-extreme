/* ingredients: status and flasks */
// learned effects of each ingredient; filled when a save is loaded
const INGREDIENT_MASKS:Dict<number>= {};   // row key -> known effects (bits)

const RETORT_SVG = '<svg viewBox="0 0 16 18"><path class="glass" d="M6.9 3.4V6.3A5.6 5.6 0 1 0 9.1 6.3V3.4Z"/><circle class="liquid" cx="8" cy="11.7" r="4.1"/><rect class="cork" x="6.1" y="0.7" width="3.8" height="2.7" rx="0.8"/><path class="hl" d="M5.3 10.3a3 3 0 0 1 1.5-1.8"/></svg>';

function renderIngredients(){
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="ingredients"]');
  if(!panel) return;

  panel.querySelectorAll<HTMLElement>('.q').forEach(q => {
    const nameEl = q.querySelector<HTMLElement>('.q-n');
    const sEl    = q.querySelector<HTMLElement>('.s');
    if(!nameEl || !sEl) return;
    if(renderAlternative('ingredients',q,sEl)) return;

    sEl.querySelectorAll<HTMLElement>('.chip.discovered, .chip.notdiscovered').forEach(c => c.remove());
    q.querySelectorAll<HTMLElement>(':scope > .rt-slot').forEach(c => c.remove());

    const mask = (INGREDIENT_MASKS[attr(q,'key')] || 0) & 15;
    let known = 0;
    for(let n = 0; n < 4; n++) if(mask & (1 << n)) known++;
    const isDisc = (known === 4);

    const key = isDisc ? 'discovered' : 'notdiscovered';
    const chip = document.createElement('span');
    chip.className = 'chip ' + key;
    chip.dataset.role = 'status';
    chip.dataset.status = isDisc ? 'done' : 'not';
    chip.innerHTML = DISC_ST[key].icon + '<span>' + DISC_ST[key].label + '</span>';
    sEl.insertBefore(chip, afterOptional(sEl));

    const rt = document.createElement('span');
    rt.className = 'chip retort';
    rt.setAttribute('aria-label', known + ' of 4 effects known');
    rt.title = known + ' of 4 effects known';
    rt.classList.toggle('part', known > 0 && known < 4);
    rt.classList.toggle('full', known === 4);
    let h = '';
    for(let n = 0; n < 4; n++){
      h += '<span class="rt' + ((mask & (1 << n)) ? ' on' : '') + '">' + RETORT_SVG + '</span>';
    }
    rt.innerHTML = h;
    const slot = document.createElement('span');
    slot.className = 'rt-slot';
    slot.appendChild(rt);
    q.appendChild(slot);
  });

  if(engineBlocks('ingredients'))return;
  panel.querySelectorAll<HTMLElement>('.cat').forEach(cat => {
    const body = cat.querySelector<HTMLElement>(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll<HTMLElement>('.q')].filter(q=>ruleIsCounted('ingredients',q));
    if(!body.querySelector<HTMLElement>('.q')) return;
    let done = 0;
    qs.forEach(q => {
      const st = q.querySelector<HTMLElement>('.chip[data-role="status"]');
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

function updateTopIngredientsStat(){
  if(engineTop('ingredients'))return;
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="ingredients"]');
  if(!panel) return;
  let done=0, total=0;
  panel.querySelectorAll<HTMLElement>('.q').forEach(q=>{
    if(!ruleIsCounted('ingredients',q)) return;
    total++;
    const st = q.querySelector<HTMLElement>('.chip[data-role="status"]');
    if(st && st.dataset.status === 'done') done++;
  });
  document.querySelectorAll<HTMLElement>('.stat').forEach(stat=>{
    const nameEl = stat.querySelector<HTMLElement>('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Ingredients'){
      const val = stat.querySelector<HTMLElement>('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}


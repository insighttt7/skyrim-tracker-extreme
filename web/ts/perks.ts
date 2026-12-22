/* perks: rows by data-perk "plugin:localid" (names repeat across trees) */
const OBTAINED_PERKS = new Set<string>();

function perkIsCounted(q:HTMLElement){
  return ruleIsCounted('perks',q,q.dataset.optional!=='1'||OBTAINED_PERKS.has(attr(q,'perk')));
}

function renderPerks(){
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="perks"]');
  if(!panel) return;

  panel.querySelectorAll<HTMLElement>('.q').forEach(q => {
    const sEl = q.querySelector<HTMLElement>('.s');
    if(!sEl) return;
    if(renderAlternative('perks',q,sEl)) return;
    sEl.querySelectorAll<HTMLElement>('.chip.obtained, .chip.notobtained').forEach(c => c.remove());
    const isObtained = OBTAINED_PERKS.has(attr(q,'perk'));
    // an optional row that is not obtained shows only its optional chip
    if(!isObtained && q.dataset.optional === '1') return;
    const st = OBTAINED_ST[isObtained ? 'obtained' : 'notobtained'];
    const chip = document.createElement('span');
    chip.className = 'chip ' + (isObtained ? 'obtained' : 'notobtained');
    chip.dataset.role = 'status';
    chip.dataset.status = isObtained ? 'done' : 'not';
    chip.innerHTML = st.icon + '<span>' + st.label + '</span>';
    sEl.insertBefore(chip, afterOptional(sEl));
  });

  if(engineBlocks('perks'))return;
  panel.querySelectorAll<HTMLElement>('.cat').forEach(cat => {
    const body = cat.querySelector<HTMLElement>(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll<HTMLElement>('.q')];
    if(!qs.length) return;
    const counted = qs.filter(perkIsCounted);
    let done = 0;
    counted.forEach(q => {
      const st = q.querySelector<HTMLElement>('.chip.obtained, .chip.notobtained');
      if(st && st.dataset.status === 'done') done++;
    });
    const total = counted.length;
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

function updateTopPerksStat(){
  if(engineTop('perks'))return;
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="perks"]');
  if(!panel) return;
  let done=0, total=0;
  panel.querySelectorAll<HTMLElement>('.q').forEach(q=>{
    const st = q.querySelector<HTMLElement>('.chip.obtained, .chip.notobtained');
    if(!st || !perkIsCounted(q)) return;
    total++;
    if(st.dataset.status === 'done') done++;
  });
  document.querySelectorAll<HTMLElement>('.stat').forEach(stat=>{
    const nameEl = stat.querySelector<HTMLElement>('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Perks'){
      const val = stat.querySelector<HTMLElement>('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}


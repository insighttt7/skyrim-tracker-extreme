/* perks: rows by data-perk "Plugin:LocalID" (names repeat across trees) */
const OBTAINED_PERKS = new Set([]);

function perkIsCounted(q){
  return ruleIsCounted('perks',q,q.dataset.optional!=='1'||OBTAINED_PERKS.has(q.dataset.perk));
}

function renderPerks(){
  const panel = document.querySelector('.panel[data-panel="perks"]');
  if(!panel) return;

  panel.querySelectorAll('.q').forEach(q => {
    const sEl = q.querySelector('.s');
    if(!sEl) return;
    if(renderAlternative('perks',q,sEl)) return;
    sEl.querySelectorAll('.chip.obtained, .chip.notobtained').forEach(c => c.remove());
    const isObtained = OBTAINED_PERKS.has(q.dataset.perk);
    // an Optional row that is not obtained shows only its Optional chip
    if(!isObtained && q.dataset.optional === '1') return;
    const st = OBTAINED_ST[isObtained ? 'obtained' : 'notobtained'];
    const chip = document.createElement('span');
    chip.className = 'chip ' + (isObtained ? 'obtained' : 'notobtained');
    chip.dataset.role = 'status';
    chip.dataset.status = isObtained ? 'done' : 'not';
    chip.innerHTML = st.icon + '<span>' + st.label + '</span>';
    sEl.insertBefore(chip, afterOptional(sEl));
  });

  panel.querySelectorAll('.cat').forEach(cat => {
    const body = cat.querySelector(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll('.q')];
    if(!qs.length) return;
    const counted = qs.filter(perkIsCounted);
    let done = 0;
    counted.forEach(q => {
      const st = q.querySelector('.chip.obtained, .chip.notobtained');
      if(st && st.dataset.status === 'done') done++;
    });
    const total = counted.length;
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

function updateTopPerksStat(){
  const panel = document.querySelector('.panel[data-panel="perks"]');
  if(!panel) return;
  let done=0, total=0;
  panel.querySelectorAll('.q').forEach(q=>{
    const st = q.querySelector('.chip.obtained, .chip.notobtained');
    if(!st || !perkIsCounted(q)) return;
    total++;
    if(st.dataset.status === 'done') done++;
  });
  document.querySelectorAll('.stat').forEach(stat=>{
    const nameEl = stat.querySelector('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Perks'){
      const val = stat.querySelector('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}


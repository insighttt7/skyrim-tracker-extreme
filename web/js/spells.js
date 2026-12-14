const LEARNED_SPELLS = new Set([]);   // row keys, filled by TrackerData.load()

const LEARNED_SHOUT_WORDS = new Set([]);   // row keys, filled by TrackerData.load()

function spellIsAlt(q){ return rowAlternative('spells',q); }
function spellIsCounted(q){
  const learned=LEARNED_SPELLS.has(q.dataset.key);
  return ruleIsCounted('spells',q,q.dataset.optional!=='1'||learned);
}

function renderSpells(){
  const panel = document.querySelector('.panel[data-panel="spells"]');
  if(!panel) return;

  panel.querySelectorAll('.q').forEach(q => {
    const nameEl = q.querySelector('.q-n');
    const sEl    = q.querySelector('.s');
    if(!nameEl || !sEl) return;

    sEl.querySelectorAll('.chip.obtained, .chip.notobtained, .chip.alt').forEach(c => c.remove());

    const isLearned = LEARNED_SPELLS.has(q.dataset.key);
    const isAlt = spellIsAlt(q);
    // an Optional row that is not obtained shows only its Optional chip
    if(!isLearned && q.dataset.optional === '1') return;
    // Alternative line: its chip goes first (alone if the spell is not learned)
    if(isAlt){
      const a = document.createElement('span');
      a.className = 'chip alt'; a.dataset.role = 'status'; a.dataset.status = 'alt';
      a.innerHTML = ST.alt.icon + '<span>' + ST.alt.label + '</span>';
      sEl.insertBefore(a, afterOptional(sEl));
      if(!isLearned) return;
    }
    const st = OBTAINED_ST[isLearned ? 'obtained' : 'notobtained'];
    const chip = document.createElement('span');
    chip.className = 'chip ' + (isLearned ? 'obtained' : 'notobtained');
    chip.dataset.role = 'status';
    chip.dataset.status = isLearned ? 'done' : 'not';
    chip.innerHTML = st.icon + '<span>' + st.label + '</span>';

    const altChip = sEl.querySelector(':scope > .chip.alt');
    sEl.insertBefore(chip, altChip ? altChip.nextSibling : afterOptional(sEl));
  });

  panel.querySelectorAll('.cat').forEach(cat => {
    const body = cat.querySelector(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll('.q')];
    if(!qs.length) return;

    const counted = qs.filter(spellIsCounted);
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
      if(total === 0 || done === total) meta.classList.add('color-full');
      else if(done === 0)               meta.classList.add('color-low');
      else                              meta.classList.add('color-mid');
    }
  });
}

function updateTopSpellsStat(){
  const panel = document.querySelector('.panel[data-panel="spells"]');
  if(!panel) return;
  let done=0, total=0;
  panel.querySelectorAll('.q').forEach(q=>{
    const st = q.querySelector('.chip.obtained, .chip.notobtained');
    if(!spellIsCounted(q)) return;
    total++;
    if(st && st.dataset.status === 'done') done++;
  });
  document.querySelectorAll('.stat').forEach(stat=>{
    const nameEl = stat.querySelector('.stat-name');
    if(nameEl && nameEl.textContent.trim()==='Spells'){
      const val = stat.querySelector('.stat-val');
      if(val){
        val.innerHTML = '<span class="done">'+done+'</span><span class="sep">/</span><span class="total">'+total+'</span>';
      }
    }
  });
}


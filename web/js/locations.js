/* locations */
const DISCOVERED_LOCATIONS = new Set([]);   // row keys, filled by TrackerData.load()

const locationIsCounted=q=>ruleIsCounted('locations',q);
const locationIsDone=q=>DISCOVERED_LOCATIONS.has(q.dataset.key)&&!rowAlternative('locations',q);

function renderLocations(){
  const panel = document.querySelector('.panel[data-panel="locations"]');
  if(!panel) return;

  panel.querySelectorAll('.q').forEach(q => {
    const nameEl = q.querySelector('.q-n');
    const sEl    = q.querySelector('.s');
    if(!nameEl || !sEl) return;

    sEl.querySelectorAll('.chip.discovered, .chip.notdiscovered, .chip.alt').forEach(c => c.remove());

    // Alternative camps show no discovery status.
    if(rowAlternative('locations',q)){
      const a = document.createElement('span');
      a.className = 'chip alt'; a.dataset.role = 'status'; a.dataset.status = 'alt';
      a.innerHTML = ST.alt.icon + '<span>' + ST.alt.label + '</span>';
      sEl.insertBefore(a, afterOptional(sEl));
      return;
    }
    const isOpen = DISCOVERED_LOCATIONS.has(q.dataset.key);
    const chip = document.createElement('span');
    const key = isOpen ? 'discovered' : 'notdiscovered';
    chip.className = 'chip ' + key;
    chip.dataset.role = 'status';
    chip.dataset.status = key;
    chip.innerHTML = DISC_ST[key].icon + '<span>' + DISC_ST[key].label + '</span>';

    sEl.insertBefore(chip, afterOptional(sEl));
  });

  panel.querySelectorAll('.cat').forEach(cat => {
    const body = cat.querySelector(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll('.q')];
    if(!qs.length) return;

    const counted = qs.filter(locationIsCounted);
    let done = 0;
    counted.forEach(q => {
      if(locationIsDone(q)) done++;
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


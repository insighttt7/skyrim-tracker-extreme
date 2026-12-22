/* books: found in the player's homes */
const OBTAINED_BOOKS = new Set<string>();

function renderBooks(){
  const panel = document.querySelector<HTMLElement>('.panel[data-panel="books"]');
  if(!panel) return;

  panel.querySelectorAll<HTMLElement>('.q').forEach(q => {
    const sEl = q.querySelector<HTMLElement>('.s');
    if(!sEl) return;
    if(renderAlternative('books',q,sEl)) return;
    sEl.querySelectorAll<HTMLElement>('.chip.obtained, .chip.notobtained').forEach(c => c.remove());
    const isObtained = OBTAINED_BOOKS.has(attr(q,'item'));
    const st = OBTAINED_ST[isObtained ? 'obtained' : 'notobtained'];
    const chip = document.createElement('span');
    chip.className = 'chip ' + (isObtained ? 'obtained' : 'notobtained');
    chip.dataset.role = 'status';
    chip.dataset.status = isObtained ? 'done' : 'not';
    chip.innerHTML = st.icon + '<span>' + st.label + '</span>';
    sEl.insertBefore(chip, afterOptional(sEl));
  });

  if(engineBlocks('books'))return;
  panel.querySelectorAll<HTMLElement>('.cat').forEach(cat => {
    const body = cat.querySelector<HTMLElement>(':scope > .cat-b');
    if(!body) return;
    const qs = [...body.querySelectorAll<HTMLElement>('.q')].filter(q=>ruleIsCounted('books',q));
    if(!body.querySelector<HTMLElement>('.q')) return;
    let done = 0;
    qs.forEach(q => {
      const st = q.querySelector<HTMLElement>('.chip.obtained, .chip.notobtained');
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

const LEARNED_ST={
  done:{label:'Learned',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3.5 3.5L13 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  not:{label:'Not learned',icon:'<svg class="ic" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/></svg>'}
};


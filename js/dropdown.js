/* Dropdowns in the site's own style. The real <select> stays in the page, hidden, and keeps the value,
   so everything that reads it or listens for its "change" works as before. New ones are picked up as they appear. */
{
  let n = 0, open = null;
  const value = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');

  const close = back => {
    if (!open) return; const { btn, list } = open; open = null;
    btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-activedescendant'); list.remove(); if (back) btn.focus();
  };
  const mark = i => {
    const o = open.list.children, k = Math.max(0, Math.min(o.length - 1, i)); open.at = k;
    [...o].forEach((e, j) => e.classList.toggle('at', j === k)); open.btn.setAttribute('aria-activedescendant', o[k].id);
    const e = o[k], l = open.list; if (e.offsetTop < l.scrollTop) l.scrollTop = e.offsetTop; else if (e.offsetTop + e.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = e.offsetTop + e.offsetHeight - l.clientHeight;
  };
  const pick = i => {
    const { sel, btn } = open, changed = sel.selectedIndex !== i; close(true);
    if (!changed) return;
    sel.selectedIndex = i; sel.sync();
    sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
    if (!btn.isConnected && sel.id) { all(); document.getElementById(sel.id + '-dd')?.focus({ preventScroll: true }); } // the page redrew itself
  };
  const show = (sel, btn) => {
    close(); const list = document.createElement('div'); list.className = 'ddl'; list.id = btn.id + 'l'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', btn.dataset.label);
    [...sel.options].forEach((o, i) => { const e = document.createElement('div'); e.id = list.id + i; e.setAttribute('role', 'option'); e.setAttribute('aria-selected', i === sel.selectedIndex); e.textContent = o.text; list.append(e); });
    document.body.append(list);
    // Opens downwards, or upwards when there is more room there; never under the bar at the bottom
    const r = btn.getBoundingClientRect(), bar = document.querySelector('.dock,.ad-tabs'), b = bar?.getBoundingClientRect(), floor = (b?.width && b.top > innerHeight / 2 ? b.top : innerHeight) - 10;
    const below = floor - r.bottom - 5, above = r.top - 15, up = list.scrollHeight + 4 > below && above > below, w = Math.max(r.width, Math.min(224, innerWidth - 24));
    list.style.cssText = `width:${w}px;left:${Math.max(12, Math.min(r.left, document.documentElement.clientWidth - w - 12))}px;max-height:${Math.max(96, Math.min(330, up ? above : below))}px;${up ? `bottom:${innerHeight - r.top + 5}px` : `top:${r.bottom + 5}px`}`;
    list.classList.toggle('up', up);
    open = { sel, btn, list, at: 0, typed: '', when: 0 }; btn.setAttribute('aria-expanded', 'true'); mark(sel.selectedIndex);
    list.addEventListener('pointerdown', e => e.preventDefault()); // keeps the keyboard on the button
    list.addEventListener('pointermove', e => { const i = [...list.children].indexOf(e.target); if (i >= 0 && e.pointerType === 'mouse' && i !== open?.at) mark(i); });
    list.addEventListener('click', e => { const i = [...list.children].indexOf(e.target); if (i >= 0) pick(i); });
  };
  const dress = sel => {
    if (sel.sync) return;
    const btn = document.createElement('button'), lab = sel.labels[0]; btn.type = 'button'; btn.className = 'ddb'; btn.id = (sel.id || 'dd' + ++n) + '-dd';
    btn.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500 12 15.500 18 9.500"/></svg>';
    const say = btn.dataset.label = (lab?.firstChild?.textContent || sel.getAttribute('aria-label') || 'Choose').trim();
    for (const [k, v] of [['role', 'combobox'], ['aria-haspopup', 'listbox'], ['aria-expanded', 'false'], ['aria-controls', btn.id + 'l']]) btn.setAttribute(k, v);
    if (sel.hasAttribute('aria-describedby')) btn.setAttribute('aria-describedby', sel.getAttribute('aria-describedby'));
    if (lab) lab.htmlFor = btn.id;
    sel.sync = () => { const t = sel.options[sel.selectedIndex]?.text || ''; btn.firstChild.textContent = t; btn.setAttribute('aria-label', `${say}: ${t}`); btn.disabled = sel.disabled; };
    Object.defineProperty(sel, 'value', { get() { return value.get.call(this); }, set(v) { value.set.call(this, v); this.sync(); } });
    sel.hidden = true; sel.after(btn); sel.sync();
    btn.addEventListener('click', () => open?.btn === btn ? close() : show(sel, btn));
    btn.addEventListener('blur', () => open?.btn === btn && close());
    btn.addEventListener('keydown', e => {
      const k = e.key, mine = open?.btn === btn, go = i => { e.preventDefault(); mark(i); };
      if (!mine) { if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); show(sel, btn); } return; }
      if (k === 'ArrowDown') go(open.at + 1); else if (k === 'ArrowUp') go(open.at - 1); else if (k === 'Home') go(0); else if (k === 'End') go(1e6);
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(open.at); }
      else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (k.length === 1 && !e.ctrlKey && !e.metaKey) { // typing jumps to the first match
        open.typed = (e.timeStamp - open.when > 700 ? '' : open.typed) + k.toLowerCase(); open.when = e.timeStamp;
        const i = [...sel.options].findIndex(o => o.text.toLowerCase().startsWith(open.typed)); if (i >= 0) mark(i);
      }
    });
  };
  const all = () => { document.querySelectorAll('select').forEach(dress); if (open && !open.btn.isConnected) close(); };
  all(); new MutationObserver(all).observe(document.body, { childList: true, subtree: true });
  addEventListener('scroll', e => { if (open && e.target !== open.list) close(); }, { capture: true, passive: true });
  addEventListener('resize', () => close());
}

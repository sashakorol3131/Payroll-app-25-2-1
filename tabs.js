// Табы (WAI-ARIA tabs): стрелки, Home/End, roving tabindex.
import { el } from './utils.js';
let n = 0;
export function createTabs({ label, tabs, active = 0 }) {
  const uid = 'tabs' + ++n, btns = [], panels = [];
  const select = (i, focus = false) => {
    btns.forEach((b, j) => { const on = i === j; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; panels[j].hidden = !on; });
    if (focus) btns[i].focus();
  };
  const list = el('div', { class: 'tablist', role: 'tablist', 'aria-label': label });
  tabs.forEach((t, i) => {
    const b = el('button', { class: 'tab', type: 'button', role: 'tab', id: `${uid}-t${i}`, 'aria-controls': `${uid}-p${i}`, onclick: () => select(i) }, t.label);
    const p = el('div', { class: 'tabpanel', role: 'tabpanel', id: `${uid}-p${i}`, 'aria-labelledby': `${uid}-t${i}`, tabindex: '0' }, t.panel);
    btns.push(b); panels.push(p); list.append(b);
  });
  list.addEventListener('keydown', (e) => {
    const i = btns.indexOf(document.activeElement); if (i < 0) return;
    const k = { ArrowRight: (i + 1) % btns.length, ArrowLeft: (i - 1 + btns.length) % btns.length, Home: 0, End: btns.length - 1 }[e.key];
    if (k == null) return; e.preventDefault(); select(k, true);
  });
  select(active);
  return el('div', { class: 'tabs' }, list, ...panels);
}

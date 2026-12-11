// Аккордеон: aria-expanded/aria-controls, плавное раскрытие через grid-template-rows.
import { el } from './utils.js';
let n = 0;
export function createAccordion(items) {
  const uid = 'acc' + ++n;
  return el('div', { class: 'accordion' }, ...items.map((it, i) => {
    const body = el('div', { class: 'acc-panel', id: `${uid}-p${i}`, role: 'region', 'aria-labelledby': `${uid}-b${i}` }, el('div', { class: 'acc-inner' }, it.content));
    const btn = el('button', { class: 'acc-btn', type: 'button', id: `${uid}-b${i}`, 'aria-expanded': String(!!it.open), 'aria-controls': `${uid}-p${i}`,
      onclick: () => { const o = btn.getAttribute('aria-expanded') === 'true'; btn.setAttribute('aria-expanded', String(!o)); item.classList.toggle('open', !o); body.inert = o; } }, el('span', { text: it.title }), el('span', { class: 'acc-chev', 'aria-hidden': 'true', text: '▾' }));
    const item = el('section', { class: 'acc-item card' + (it.open ? ' open' : '') }, el('h2', { class: 'acc-h' }, btn), body);
    body.inert = !it.open;
    return item;
  }));
}

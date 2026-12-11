// Единая система уведомлений: success/error/warning/info, автоскрытие, закрытие вручную, aria-live.
import { el } from './utils.js';
const ICONS = { success: '✓', error: '!', warning: '▲', info: 'i' };
const TTL = { success: 3500, info: 4000, warning: 5500, error: 7000 };
let host;
const getHost = () => host ??= document.getElementById('toasts') || document.body.appendChild(el('div', { id: 'toasts', class: 'toasts' }));
export const toast = (msg, type = 'success') => {
  const h = getHost(), kind = ICONS[type] ? type : 'info';
  const close = () => { t.classList.add('leaving'); setTimeout(() => t.remove(), 180); };
  const t = el('div', { class: 'toast ' + kind, role: kind === 'error' ? 'alert' : null },
    el('span', { class: 'toast-ico', 'aria-hidden': 'true', text: ICONS[kind] }), el('span', { class: 'toast-msg', text: msg }),
    el('button', { class: 'toast-x', type: 'button', 'aria-label': 'Закрыть уведомление', onclick: close, text: '×' }));
  h.append(t);
  while (h.children.length > 4) h.firstElementChild.remove();
  let timer = setTimeout(close, TTL[kind]);
  t.addEventListener('mouseenter', () => clearTimeout(timer)); t.addEventListener('mouseleave', () => { timer = setTimeout(close, 2000); });
  return t;
};

// Dropdown-меню: клик, клик вне, Escape, стрелки/Home/End, Enter/Space, управление фокусом.
import { el } from './utils.js';
let n = 0, openMenu = null;
export function createDropdown({ label, text, items }) {
  const id = 'dd' + ++n;
  const btn = el('button', { class: 'icon-btn dd-btn', type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': id, 'aria-label': label }, text || el('span', { 'aria-hidden': 'true', text: '⋯' }));
  const menu = el('ul', { class: 'dd-menu', id, role: 'menu', 'aria-label': label, hidden: true },
    ...items.map((it) => el('li', { role: 'none' }, el('button', { class: 'dd-item' + (it.danger ? ' danger' : ''), type: 'button', role: 'menuitem', tabindex: '-1', 'data-i': items.indexOf(it) }, it.label))));
  const entries = () => [...menu.querySelectorAll('.dd-item')];
  const close = (focus = false) => { if (menu.hidden) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('open'); if (openMenu === api) openMenu = null; if (focus) btn.focus(); };
  const open = (idx = 0) => {
    openMenu?.close(); menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.classList.add('open');
    const r = btn.getBoundingClientRect(); menu.style.top = `${Math.min(r.bottom + 4, innerHeight - menu.offsetHeight - 8)}px`; menu.style.left = `${Math.max(8, Math.min(r.right - menu.offsetWidth, innerWidth - menu.offsetWidth - 8))}px`;
    entries()[idx]?.focus(); openMenu = api;
  };
  const api = { close };
  btn.addEventListener('click', () => (menu.hidden ? open(0) : close(true)));
  btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); open(0); } else if (e.key === 'ArrowUp') { e.preventDefault(); open(items.length - 1); } });
  menu.addEventListener('keydown', (e) => {
    const list = entries(), i = list.indexOf(document.activeElement);
    const go = { ArrowDown: (i + 1) % list.length, ArrowUp: (i - 1 + list.length) % list.length, Home: 0, End: list.length - 1 }[e.key];
    if (go != null) { e.preventDefault(); list[go].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') close();
  });
  menu.addEventListener('click', (e) => { const b = e.target.closest('.dd-item'); if (!b) return; close(true); items[+b.dataset.i].onSelect(); });
  return el('div', { class: 'dropdown' }, btn, menu);
}
// закрытие по клику/касанию вне меню, прокрутке и ресайзу
const out = (e) => { if (openMenu && !e.target.closest('.dropdown')) openMenu.close(); };
document.addEventListener('pointerdown', out); window.addEventListener('resize', () => openMenu?.close()); document.addEventListener('scroll', () => openMenu?.close(), true);

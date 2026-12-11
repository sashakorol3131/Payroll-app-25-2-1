// Точка входа: навигация, шапка, мобильное меню (drawer), уведомления.
import { db, save } from './store.js';
import { el, money, monthLabel, setCurrency, refreshIcons, toast } from './utils.js';
import { skeleton, delay } from './loading.js';
import { countUp } from './animations.js';
import { clearUrl } from './pagination.js';
import { icon } from './render.js';
import { sections, setRouter, searchEmployees, applyUrl } from './sections.js';
import { PERIODS } from './data.js';
import { initThemeSwitch } from './appearance.js';

const NAV = [['dashboard', 'layout-dashboard'], ['employees', 'users'], ['accruals', 'circle-plus'], ['bonuses', 'gift'], ['deductions', 'circle-minus'], ['payroll', 'calculator'], ['statements', 'file-text'], ['reports', 'chart-column'], ['settings', 'settings']];
const $ = (id) => document.getElementById(id);
const current = () => (location.hash.slice(1) in sections ? location.hash.slice(1) : 'dashboard');
const isOpen = () => document.body.classList.contains('nav-open');

// Мобильное меню: aria-expanded, блокировка прокрутки, возврат фокуса на гамбургер
function setMenu(open, focusBtn = true) {
  const was = isOpen();
  document.body.classList.toggle('nav-open', open);
  $('menuBtn').setAttribute('aria-expanded', String(open));
  $('menuBtn').setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (open) $('nav').querySelector('a')?.focus();
  else if (was && focusBtn) $('menuBtn').focus();
}

let navId = 0;
const LISTS = ['employees', 'accruals', 'bonuses', 'deductions', 'payroll', 'statements'];
// skeleton показываем при переходе между разделами; повторная отрисовка после правок — мгновенная
function render(withSkeleton = false) {
  setCurrency(db.settings.currency);
  const k = current();
  $('nav').replaceChildren(...NAV.map(([key, ic]) => el('a', { href: '#' + key, title: sections[key].title, 'aria-label': sections[key].title, 'aria-current': key === k ? 'page' : null }, icon(ic), el('span', { class: 'nav-text', text: sections[key].title }))));
  $('title').textContent = sections[k].title;
  document.title = `${sections[k].title} — Payroll`;
  $('org').replaceChildren(el('strong', { text: db.settings.orgName }), el('br'), 'Система расчёта заработной платы');
  $('period').replaceChildren(...PERIODS.map((p) => el('option', { value: p, selected: p === db.settings.period, text: monthLabel(p) })));
  const main = $('main-content');
  const show = () => { main.removeAttribute('aria-busy'); main.replaceChildren(sections[k].render()); main.querySelectorAll('.stat-value').forEach((n) => countUp(n)); refreshIcons(); };
  if (!LISTS.includes(k)) clearUrl();
  if (withSkeleton === true) {
    const my = ++navId; main.setAttribute('aria-busy', 'true'); main.replaceChildren(skeleton(k === 'dashboard' ? 'dashboard' : 'list'));
    delay().then(() => { if (my === navId) show(); });
  } else { navId++; show(); }
  const pend = db.records.filter((r) => r.period === db.settings.period && r.status !== 'Выплачено').length;
  $('bellCount').textContent = pend || '';
  setMenu(false, false);
  refreshIcons();
}
setRouter(render);
initThemeSwitch();
window.addEventListener('hashchange', () => { render(true); window.scrollTo(0, 0); });
window.addEventListener('popstate', () => { applyUrl(); render(); });
$('nav').closest('body').querySelector('.skip-link').addEventListener('click', (e) => { e.preventDefault(); $('main-content').focus(); });
$('period').addEventListener('change', (e) => { db.settings.period = e.target.value; save(); render(); });
$('searchForm').addEventListener('submit', (e) => { e.preventDefault(); searchEmployees($('gsearch').value.trim()); location.hash === '#employees' ? render() : (location.hash = '#employees'); });
$('bell').addEventListener('click', () => {
  const p = db.records.filter((r) => r.period === db.settings.period && r.status !== 'Выплачено');
  toast(p.length ? `Ожидают выплаты: ${p.length} сотр. на сумму ${money(p.reduce((s, r) => s + r.netSalary, 0))}` : 'Все выплаты за период выполнены', p.length ? 'warning' : 'success');
});
$('menuBtn').addEventListener('click', () => setMenu(!isOpen()));
$('scrim').addEventListener('click', () => setMenu(false));
$('nav').addEventListener('click', (e) => { if (e.target.closest('a') && isOpen()) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) setMenu(false); });
// интерфейс перестраивается без перезагрузки: при переходе к tablet/desktop закрываем drawer
matchMedia('(min-width:768px)').addEventListener('change', () => setMenu(false, false));
// высота шапки нужна drawer-меню, чтобы оно не перекрывало гамбургер и шапку
new ResizeObserver(() => document.documentElement.style.setProperty('--topbar-h', document.querySelector('.topbar').offsetHeight + 'px')).observe(document.querySelector('.topbar'));
render(true);

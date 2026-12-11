// Общие функции: DOM-хелпер, форматирование денег, дат и статусов.
export const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat().filter((x) => x != null && x !== false));
  return n;
};
export const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
let cur = 'RUB';
export const setCurrency = (c) => { cur = c; };
export const money = (n) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n || 0);
export const fmtDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('ru-RU');
export const timeEl = (iso) => el('time', { datetime: iso, text: fmtDate(iso) });
const MN = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
export const monthLabel = (p) => { const [y, m] = p.split('-'); return `${MN[m - 1]} ${y}`; };
export const shortMonth = (p) => `${MN[+p.slice(5) - 1].slice(0, 3)} ${p.slice(2, 4)}`;
export const prevPeriod = (p) => { let [y, m] = p.split('-').map(Number); m--; if (!m) { m = 12; y--; } return `${y}-${String(m).padStart(2, '0')}`; };
export const payDate = (p) => { let [y, m] = p.split('-').map(Number); m++; if (m > 12) { m = 1; y++; } return `${y}-${String(m).padStart(2, '0')}-10`; };
export const today = () => new Date().toISOString().slice(0, 10);
const CLS = { 'Активен': 'success', 'Выплачено': 'success', 'Выплачена': 'success', 'Проведено': 'success',
  'В отпуске': 'warning', 'Ожидает выплаты': 'warning', 'Ожидает': 'warning', 'Уволен': 'neutral', 'Черновик': 'neutral', 'Отменено': 'error', 'Просрочено': 'error', 'Ошибка': 'error' };
export const badge = (s) => el('span', { class: 'badge ' + (CLS[s] || 'info'), text: s });
export const uid = (p, list) => `${p}-${String(Math.max(0, ...list.map((x) => parseInt(x.id.split('-').pop(), 10))) + 1).padStart(3, '0')}`;
export const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
export const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
export const drop = (arr, pred) => { for (let i = arr.length - 1; i >= 0; i--) if (pred(arr[i])) arr.splice(i, 1); };
export const refreshIcons = () => window.lucide?.createIcons();
export { toast } from './toast.js';
const PRI = { high: ['Высокий', 'pri-high'], mid: ['Средний', 'pri-mid'], low: ['Низкий', 'pri-low'] };
export const priBadge = (l) => el('span', { class: 'pri ' + PRI[l][1], title: 'Приоритет: ' + PRI[l][0] }, el('i', { 'data-lucide': 'flag', 'aria-hidden': 'true' }), PRI[l][0]);
const FOC = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';
// Модальное окно: overlay, Esc, клик по фону, блокировка прокрутки, focus trap, возврат фокуса, без дублей.
export const openModal = (d) => {
  const key = d.dataset.key || d.getAttribute('aria-label');
  if ([...document.querySelectorAll('dialog.modal')].some((x) => x.dataset.key === key)) return null;
  const opener = document.activeElement;
  d.dataset.key = key; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.addEventListener('click', (e) => { if (e.target === d && (!d.guard || d.guard())) d.close(); });
  d.addEventListener('cancel', (e) => { if (d.guard && !d.guard()) e.preventDefault(); });
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...d.querySelectorAll(FOC)].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  d.addEventListener('close', () => {
    d.remove();
    if (!document.querySelector('dialog.modal')) document.body.classList.remove('modal-open');
    (opener?.isConnected ? opener : document.getElementById('main-content')).focus();
  });
  document.body.append(d); document.body.classList.add('modal-open'); d.showModal(); refreshIcons();
  return d;
};

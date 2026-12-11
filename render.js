// Чистые функции рендеринга: принимают данные, возвращают DOM-элемент. innerHTML не используется.
import { el, svg, money, openModal, badge, timeEl, priBadge } from './utils.js';
import { validateValue, parseValue, showError, debounce } from './validation.js';
import { pageWindow } from './pagination.js';

export const icon = (n) => el('i', { 'data-lucide': n, 'aria-hidden': 'true' });
let deleg = null; // во время сборки таблицы обработчики кнопок регистрируются в WeakMap (делегирование событий)
export const iconBtn = (ic, label, onclick, disabled) => {
  const b = el('button', { class: 'icon-btn', type: 'button', 'aria-label': label, title: label, disabled }, icon(ic));
  if (deleg) deleg.set(b, onclick); else b.addEventListener('click', onclick);
  return b;
};
export const emptyState = ({ ic = 'inbox', title, text, action }) => el('div', { class: 'empty-state' }, el('span', { class: 'es-ico' }, icon(ic)), el('h3', { text: title }), text && el('p', { text }), action);

export const statCard = ({ ic, label, value, note, delta }) => el('article', { class: 'card stat' },
  el('span', { class: 'stat-icon' }, icon(ic)),
  el('div', {}, el('h3', { text: label }), el('p', { class: 'stat-value', text: value }), el('p', { class: 'muted', text: note }),
    delta != null && el('span', { class: 'delta ' + (delta >= 0 ? 'up' : 'down'), text: `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)}% к прошлому месяцу` })));

export const dataTable = ({ caption, cols, rows, sort, dir, onSort, actions, foot, onRow, empty }) => {
  const map = new WeakMap(); deleg = map;
  const head = el('tr', {}, ...cols.map((c) => { const act = sort === c.key; return el('th', { scope: 'col', class: (c.num ? 'num ' : '') + (act ? 'sorted' : ''), 'aria-sort': act ? (dir > 0 ? 'ascending' : 'descending') : null },
    onSort && c.sort !== false ? el('button', { class: 'th-btn', type: 'button', title: 'Сортировать: ' + c.label, 'data-sort': c.key }, c.label, el('span', { class: 'arrow', 'aria-hidden': 'true', text: act ? (dir > 0 ? '▲' : '▼') : '↕' })) : c.label); }),
    actions && el('th', { scope: 'col', text: 'Действия' }));
  let body;
  try {
    body = rows.length ? rows.map((r, i) => el('tr', { class: onRow ? 'clickable' : null, 'data-i': i }, ...cols.map((c) => {
      const v = c.render ? c.render(r) : r[c.key];
      return c.rowHeader ? el('th', { scope: 'row', 'data-label': c.label }, v) : el('td', { class: c.num ? 'num' : '', 'data-label': c.label }, v);
    }), actions && el('td', { class: 'actions', 'data-label': 'Действия' }, ...(actions(r) || []))))
      : [el('tr', {}, el('td', { colspan: cols.length + (actions ? 1 : 0), class: 'empty' }, empty || emptyState({ ic: 'inbox', title: 'Нет данных', text: 'Здесь пока ничего нет' })))];
  } finally { deleg = null; }
  const tb = el('tbody', {}, ...body);
  // один обработчик на tbody: действия строк и открытие деталей
  tb.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && map.has(b)) { map.get(b)(e); return; }
    const tr = e.target.closest('tr[data-i]');
    if (tr && onRow && !e.target.closest('a,select,input,button')) onRow(rows[+tr.dataset.i]);
  });
  const th = el('thead', {}, head);
  if (onSort) th.addEventListener('click', (e) => { const b = e.target.closest('[data-sort]'); if (b) onSort(b.dataset.sort); });
  return el('div', { class: 'table-wrap' }, el('table', { class: 'payroll-table' }, el('caption', { text: caption }), th, tb,
    foot && el('tfoot', {}, el('tr', {}, ...foot.map((c, i) => i === 0 ? el('th', { scope: 'row' }, c) : el('td', { class: cols[i]?.num ? 'num' : '', 'data-label': cols[i]?.label }, c)), actions && el('td')))));
};

export const itemCard = (c) => el('article', { class: 'card item-card', onclick: (e) => { if (!e.composedPath().some((n) => n.matches?.('button'))) c.onOpen(); } },
  el('header', { class: 'ic-head' }, el('code', { class: 'ic-id', text: c.id }), badge(c.status)),
  el('h3', { class: 'ic-title' }, el('button', { class: 'link-btn', type: 'button', onclick: c.onOpen, text: c.title })),
  el('p', { class: 'ic-desc', text: c.desc }),
  el('dl', { class: 'ic-fields' }, ...c.fields.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', {}, v)])),
  el('footer', { class: 'ic-meta' }, c.priority && priBadge(c.priority), el('span', {}, c.dateLabel + ' ', timeEl(c.date)), el('span', { text: 'Ответственный: ' + c.owner }),
    el('ul', { class: 'tags', 'aria-label': 'Теги' }, ...c.tags.map((t) => el('li', { text: t })))));

export const pager = ({ page, pages, total, onPage }) => el('nav', { class: 'pager no-print', 'aria-label': 'Пагинация' },
  el('span', { text: `Записей: ${total}` }), el('span', { class: 'spacer' }),
  el('button', { class: 'btn', type: 'button', 'aria-label': 'Предыдущая страница', disabled: page <= 1, onclick: () => onPage(page - 1) }, 'Назад'),
  ...pageWindow(page, pages).map((p) => el('button', { class: 'btn pg pg-num', type: 'button', 'aria-label': `Страница ${p}`, 'aria-current': p === page ? 'page' : null, onclick: () => onPage(p) }, String(p))),
  el('span', { class: 'pg-info', text: `${page} из ${pages}` }),
  el('button', { class: 'btn', type: 'button', 'aria-label': 'Следующая страница', disabled: page >= pages, onclick: () => onPage(page + 1) }, 'Вперёд'));

export const formEl = ({ fields, onSubmit, submitText = 'Сохранить', onCancel }) => {
  const ctl = {}, errs = {}, touched = new Set(); let dirty = false;
  const check = (f) => { const m = validateValue(f, ctl[f.name].value); showError(ctl[f.name], errs[f.name], m); return m; };
  const rows = fields.map((f) => {
    const id = 'f-' + f.name, opts = (f.options || []).map((o) => typeof o === 'string' ? { value: o, label: o } : o);
    const c = ctl[f.name] = f.type === 'select'
      ? el('select', { id, name: f.name }, ...opts.map((o) => el('option', { value: o.value, selected: String(o.value) === String(f.value), text: o.label })))
      : f.type === 'textarea' ? el('textarea', { id, name: f.name, rows: 5, text: f.value ?? '' })
      : el('input', { id, name: f.name, type: f.type || 'text', value: f.value ?? '', step: f.type === 'number' ? 'any' : null, inputmode: f.type === 'number' ? 'decimal' : null, autocomplete: 'off' });
    if (f.required) c.setAttribute('aria-required', 'true');
    errs[f.name] = el('small', { class: 'err', id: id + '-e' });
    c.setAttribute('aria-describedby', id + '-e');
    const later = debounce(() => touched.has(f.name) && check(f), 400);
    c.addEventListener('blur', () => { touched.add(f.name); check(f); });
    c.addEventListener('input', () => { dirty = true; later(); });
    c.addEventListener('change', () => { dirty = true; if (touched.has(f.name)) check(f); });
    return el('div', { class: 'field' + (f.wide ? ' wide' : '') }, el('label', { for: id, text: f.label + (f.required ? ' *' : '') }), c, errs[f.name]);
  });
  const form = el('form', { class: 'form-grid', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    let first = null; const vals = {};
    fields.forEach((f) => { touched.add(f.name); if (check(f) && !first) first = ctl[f.name]; vals[f.name] = parseValue(f, ctl[f.name].value); });
    if (first) { first.focus(); return; }   // некорректные данные не сохраняем
    onSubmit(vals);
  } }, ...rows, el('div', { class: 'form-actions' },
    onCancel && el('button', { class: 'btn', type: 'button', onclick: onCancel }, 'Отмена'),
    el('button', { class: 'btn primary', type: 'submit' }, submitText)));
  form.isDirty = () => dirty; form.markClean = () => { dirty = false; };
  return form;
};

export const detailDialog = ({ title, id, status, body = [], foot }) => {
  const d = el('dialog', { class: 'modal', 'aria-label': title });
  d.append(el('header', { class: 'dlg-head' }, el('div', {}, id && el('code', { class: 'ic-id', text: id }), el('h2', { text: title })), el('span', { class: 'spacer' }),
    el('span', { 'data-status': '' }, status && badge(status)), iconBtn('x', 'Закрыть', () => { if (!d.guard || d.guard()) d.close(); })),
    el('div', { class: 'dlg-body' }, ...body), ...(foot ? [el('footer', { class: 'dlg-foot no-print' }, ...foot(d))] : []));
  return d;
};
export const infoDialog = (title, ...body) => detailDialog({ title, body });
export const closeBtn = (d) => el('button', { class: 'btn', type: 'button', onclick: () => d.close() }, 'Закрыть');
export const formDialog = ({ title, fields, onSubmit, submitText }) => {
  const d = infoDialog(title);
  const form = formEl({ fields, submitText, onCancel: () => { if (d.guard()) d.close(); }, onSubmit: (v) => { if (onSubmit(v) !== false) { form.markClean(); d.close(); } } });
  // закрытие с несохранёнными изменениями требует подтверждения
  d.guard = () => { if (!form.isDirty()) return true; confirmDialog('Закрыть без сохранения? Введённые данные будут потеряны.', () => { form.markClean(); d.close(); }); return false; };
  d.querySelector('.dlg-body').append(form);
  return d;
};
export const confirmDialog = (text, onYes) => {
  const d = infoDialog('Подтверждение', el('p', { text }),
    el('div', { class: 'form-actions' }, el('button', { class: 'btn', type: 'button', onclick: () => d.close() }, 'Отмена'),
      el('button', { class: 'btn danger', type: 'button', onclick: () => { d.close(); onYes(); } }, 'Подтвердить')));
  d.style.width = 'min(440px,94vw)';
  openModal(d);
};

const COLORS = [1, 2, 3, 4, 5, 6].map((n) => `var(--chart-${n})`);
export const legend = (items) => el('ul', { class: 'legend' }, ...items.map((it, i) => el('li', {}, el('span', { class: 'sw', style: `background:${it.color || COLORS[i % 6]}` }), it.label ?? it.name, it.value != null && el('strong', { text: it.value }))));

export const barChart = ({ labels, series, fmt = money }) => {
  const W = 600, H = 240, pb = 28, pt = 10, ph = H - pt - pb, max = Math.max(1, ...series.flatMap((s) => s.values));
  const gw = W / Math.max(labels.length, 1), bw = Math.min(34, gw * 0.7 / series.length);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Столбчатая диаграмма: ' + series.map((x) => x.name).join(', ') });
  [0, 0.5, 1].forEach((t) => s.append(svg('line', { x1: 0, x2: W, y1: pt + ph * (1 - t), y2: pt + ph * (1 - t), class: 'grid-line' })));
  labels.forEach((l, i) => {
    series.forEach((se, j) => {
      const h = ph * se.values[i] / max;
      const r = svg('rect', { x: gw * i + (gw - bw * series.length) / 2 + bw * j, y: H - pb - h, width: bw - 2, height: h, rx: 3, style: `fill:${se.color || COLORS[j]}` });
      r.append(svg('title', {}, `${l}, ${se.name}: ${fmt(se.values[i])}`)); s.append(r);
    });
    const t = svg('text', { x: gw * i + gw / 2, y: H - 8, 'text-anchor': 'middle', class: 'axis' }, l); s.append(t);
  });
  return s;
};

export const donut = ({ items, fmt = money }) => {
  const total = items.reduce((a, x) => a + x.value, 0) || 1, C = 2 * Math.PI * 70; let off = 0;
  const s = svg('svg', { viewBox: '0 0 200 200', role: 'img', 'aria-label': 'Круговая диаграмма' });
  items.forEach((it, i) => {
    const len = C * it.value / total;
    const c = svg('circle', { cx: 100, cy: 100, r: 70, fill: 'none', 'stroke-width': 28, style: `stroke:${it.color || COLORS[i % 6]}`, 'stroke-dasharray': `${len} ${C - len}`, 'stroke-dashoffset': -off, transform: 'rotate(-90 100 100)' });
    c.append(svg('title', {}, `${it.label}: ${fmt(it.value)}`)); s.append(c); off += len;
  });
  return el('div', { class: 'donut' }, s, legend(items.map((it) => ({ ...it, value: `${fmt(it.value)} (${Math.round(it.value / total * 100)}%)` }))));
};
export const chartCard = (title, node, extra) => el('figure', { class: 'card' }, el('figcaption', { text: title }), node, extra);

const row = (k, v, c = '') => el('div', { class: 'prow ' + c }, el('dt', { text: k }), el('dd', { text: money(v) }));
export const payslip = (r, S, final) => el('article', { class: 'card payslip' + (final ? ' final' : '') },
  el('h3', { text: final ? 'Результат расчёта' : 'Предварительный просмотр' }),
  el('dl', {}, row('Основной оклад', r.b), row('Дополнительные начисления', r.a), row('Бонусы', r.bo), row('Общая сумма начислений', r.gross, 'total'),
    row(`Налог (демо, ${S.taxRate}%)`, -r.tax, 'neg'), row(`Взносы (демо, ${S.socialRate}%)`, -r.soc, 'neg'), row('Прочие удержания', -r.o, 'neg'),
    row('Удержания всего', -r.ded, 'neg total'), row('Итого к выплате', r.net, 'net')));

// Разделы приложения: сотрудники, операции, расчёт, ведомости, отчёты, настройки, главная.
import { db, save, resetDb } from './store.js';
import { el, money, timeEl, badge, sum, uid, initials, toast, openModal, today, monthLabel, shortMonth, prevPeriod, payDate, setCurrency, drop, refreshIcons, priBadge } from './utils.js';
import { icon, iconBtn, statCard, dataTable, pager, itemCard, detailDialog, closeBtn, emptyState, formEl, formDialog, infoDialog, confirmDialog, barChart, donut, legend, chartCard, payslip } from './render.js';
import { appearancePanel } from './appearance.js';
import { createTabs } from './tabs.js';
import { createAccordion } from './accordion.js';
import { createDropdown } from './dropdown.js';
import { readUrl, writeUrl, clearUrl } from './pagination.js';
import { PERIODS, BONUS_TYPES, ACCRUAL_TYPES, DEDUCTION_TYPES, EMP_STATUS, EMP_TYPES, TX_STATUS, STATEMENT_STATUS } from './data.js';

let go = () => {};
export const setRouter = (f) => { go = f; };
const emp = (id) => db.employees.find((e) => e.id === id);
const nm = (id) => emp(id)?.fullName ?? '—';
const person = (e) => el('span', { class: 'person' }, el('span', { class: 'avatar sm', 'aria-hidden': 'true', text: e.avatar }), e.fullName);
const activeEmps = () => db.employees.filter((e) => e.status !== 'Уволен');

// ---------- универсальный список: поиск, фильтры (совместно), сортировка, пагинация, таблица/карточки ----------
const dtl = (k, v) => [el('dt', { text: k }), el('dd', {}, v)];
const priAmt = (a) => (a >= 30000 ? 'high' : a >= 10000 ? 'mid' : 'low');
const priSt = (st) => ({ 'Выплачено': 'low', 'Выплачена': 'low', 'Ожидает выплаты': 'high' }[st] || 'mid');
const views = {};
const defView = () => 'table';
const newState = (cfg) => ({ q: '', f: {}, c: [], view: defView(), sort: cfg?.sort ?? null, dir: cfg?.dir ?? 1, page: 1 });
const SECT = { records: 'payroll' };
const isCur = (id) => (location.hash.slice(1) || 'dashboard') === (SECT[id] || id);
// popstate: состояние страницы и поиска берётся из URL
export const applyUrl = () => { const u = readUrl(); Object.values(views).forEach((v) => { v.page = u.page; v.q = u.q; }); };
export const searchEmployees = (q) => { views.employees = { ...newState(), q }; };
function listView(id, cfg) {
  const st = (views[id] ??= newState(cfg)), filters = cfg.filters || [], checks = cfg.checks || [];
  if (isCur(id) && !st.urlInit) { const u = readUrl(); st.page = u.page; if (u.q) st.q = u.q; st.urlInit = true; }
  const resetAll = () => { delete views[id]; clearUrl(); toast('Фильтры сброшены', 'info'); go(); };
  const body = el('div'), note = el('p', { class: 'sort-note', 'aria-live': 'polite' });
  const sortSel = el('select', { id: `${id}-sort`, onchange: (e) => { st.sort = e.target.value || null; st.dir = 1; st.page = 1; draw(); } },
    el('option', { value: '', text: 'Без сортировки' }), ...cfg.cols.filter((c) => c.sort !== false).map((c) => el('option', { value: c.key, text: c.label })));
  const dirBtn = el('button', { class: 'btn', type: 'button', 'aria-label': 'Направление сортировки', onclick: () => { st.dir = -st.dir; draw(); } });
  const draw = (push = false) => {
    let rows = cfg.rows().filter((r) => (!st.q || cfg.text(r).toLowerCase().includes(st.q.toLowerCase())) && filters.every((f) => !st.f[f.key] || String(f.get(r)) === st.f[f.key]) && (!st.c.length || st.c.some((i) => checks[i].test(r))));
    const col = cfg.cols.find((x) => x.key === st.sort);
    if (col) { const g = col.val || ((r) => r[col.key]); rows = [...rows].sort((a, b) => (g(a) > g(b) ? 1 : g(a) < g(b) ? -1 : 0) * st.dir); }
    note.textContent = col ? `Сортировка: ${col.label} ${st.dir > 0 ? '▲ по возрастанию' : '▼ по убыванию'}` : 'Сортировка не задана';
    sortSel.value = st.sort || '';
    dirBtn.textContent = st.dir > 0 ? '▲ По возрастанию' : '▼ По убыванию'; dirBtn.disabled = !st.sort;
    const per = st.view === 'cards' ? 9 : 8, pages = Math.max(1, Math.ceil(rows.length / per)); st.page = Math.min(st.page, pages);
    const slice = rows.slice((st.page - 1) * per, st.page * per);
    const empty = cfg.rows().length === 0
      ? emptyState({ ic: 'inbox', title: cfg.emptyTitle || 'Записей пока нет', text: cfg.add ? 'Добавьте первую запись, чтобы начать работу.' : 'Данные появятся здесь после формирования.', action: cfg.add && el('button', { class: 'btn primary', type: 'button', onclick: cfg.add.fn }, icon('plus'), cfg.add.label) })
      : emptyState({ ic: 'search-x', title: 'По вашему запросу ничего не найдено', text: 'Измените условия поиска или сбросьте фильтры.', action: el('button', { class: 'btn', type: 'button', onclick: resetAll }, icon('rotate-ccw'), 'Сбросить фильтры') });
    body.replaceChildren(st.view === 'cards'
      ? (slice.length ? el('div', { class: 'cards' }, ...slice.map((r) => itemCard({ ...cfg.card(r), onOpen: () => cfg.open(r) }))) : el('div', { class: 'card' }, empty))
      : dataTable({ caption: cfg.caption, cols: cfg.cols, rows: slice, sort: st.sort, dir: st.dir, actions: cfg.actions, onRow: cfg.open, empty, onSort: (k) => { st.dir = st.sort === k ? -st.dir : 1; st.sort = k; draw(); } }),
      pager({ page: st.page, pages, total: rows.length, onPage: (p) => { st.page = p; draw(true); } }));
    if (isCur(id)) writeUrl(st, push);
    refreshIcons();
  };
  const fld = (lab, ctl, cid) => el('div', { class: 'f-item' }, el('label', { for: cid, text: lab }), ctl);
  const opt = (type, cid, lab, props) => el('span', { class: 'opt' }, el('input', { type, id: cid, class: 'vh', ...props }), el('label', { for: cid, text: lab }));
  const panel = el('form', { class: 'filters', 'aria-label': 'Фильтры: ' + cfg.caption, onsubmit: (e) => e.preventDefault() },
    fld('Поиск', el('input', { id: `${id}-q`, type: 'search', placeholder: cfg.placeholder, value: st.q, oninput: (e) => { st.q = e.target.value; st.page = 1; draw(); } }), `${id}-q`),
    ...filters.map((f, i) => fld(f.label, el('select', { id: `${id}-f${i}`, onchange: (e) => { st.f[f.key] = e.target.value; st.page = 1; draw(); } }, el('option', { value: '', text: 'Все' }), ...f.options.map((o) => el('option', { value: o, selected: st.f[f.key] === o, text: o }))), `${id}-f${i}`)),
    fld('Сортировка', sortSel, `${id}-sort`),
    el('div', { class: 'f-item' }, el('span', { class: 'f-title', text: 'Порядок' }), dirBtn),
    checks.length > 0 && el('div', { class: 'f-group', role: 'group', 'aria-label': 'Показать' }, el('span', { class: 'f-title', text: 'Показать' }),
      ...checks.map((c, i) => opt('checkbox', `${id}-c${i}`, c.label, { checked: st.c.includes(i), onchange: (e) => { st.c = e.target.checked ? [...st.c, i] : st.c.filter((x) => x !== i); st.page = 1; draw(); } }))),
    el('div', { class: 'f-group', role: 'radiogroup', 'aria-label': 'Вид отображения' }, el('span', { class: 'f-title', text: 'Вид' }),
      ...[['table', 'Таблица'], ['cards', 'Карточки']].map(([v, l]) => opt('radio', `${id}-v-${v}`, l, { name: `${id}-view`, value: v, checked: st.view === v, onchange: () => { st.view = v; st.page = 1; draw(); } }))),
    el('button', { class: 'btn', type: 'button', onclick: resetAll }, icon('rotate-ccw'), 'Сбросить фильтры'));
  return el('section', { class: 'card' }, panel, el('div', { class: 'toolbar' }, note, el('span', { class: 'spacer' }),
    cfg.add && el('button', { class: 'btn primary', type: 'button', onclick: cfg.add.fn }, icon('plus'), cfg.add.label)), body, (draw(), null));
}

// ---------- сотрудники ----------
const empFields = (v = {}) => [
  { name: 'fullName', label: 'ФИО', required: true, value: v.fullName, wide: true }, { name: 'email', label: 'Email', type: 'email', required: true, value: v.email },
  { name: 'phone', label: 'Телефон', type: 'tel', required: true, value: v.phone }, { name: 'position', label: 'Должность', required: true, value: v.position },
  { name: 'department', label: 'Отдел', type: 'select', options: db.settings.departments, value: v.department }, { name: 'hireDate', label: 'Дата приёма', type: 'date', required: true, value: v.hireDate || today() },
  { name: 'employmentType', label: 'Тип занятости', type: 'select', options: EMP_TYPES, value: v.employmentType }, { name: 'baseSalary', label: 'Месячный оклад', type: 'number', min: 1, required: true, value: v.baseSalary },
  { name: 'status', label: 'Статус', type: 'select', options: EMP_STATUS, value: v.status }];
function openEmp(e) {
  openModal(formDialog({ title: e ? 'Редактирование сотрудника' : 'Новый сотрудник', fields: empFields(e), onSubmit: (v) => {
    if (e) { if (v.baseSalary !== e.baseSalary) e.salaryHistory.push({ date: today(), amount: v.baseSalary }); Object.assign(e, v, { avatar: initials(v.fullName) }); }
    else db.employees.push({ id: uid('E', db.employees), ...v, avatar: initials(v.fullName), paymentDetails: { bank: 'Не указан', account: '—' }, salaryHistory: [{ date: v.hireDate, amount: v.baseSalary }] });
    save(); toast('Сотрудник сохранён'); go();
  } }));
}
const delEmp = (e) => confirmDialog(`Удалить сотрудника «${e.fullName}» вместе с его операциями и расчётами?`, () => {
  drop(db.transactions, (t) => t.employeeId === e.id); drop(db.records, (r) => r.employeeId === e.id);
  db.statements.forEach((s) => drop(s.items, (i) => i.employeeId === e.id)); drop(db.employees, (x) => x === e);
  save(); toast('Сотрудник удалён'); go();
});
const ro = (cols) => cols.map((c) => ({ ...c, sort: false }));
function showEmp(e) {
  const recs = db.records.filter((r) => r.employeeId === e.id), txs = db.transactions.filter((t) => t.employeeId === e.id);
  openModal(detailDialog({ title: e.fullName, id: e.id, status: e.status,
    body: [createTabs({ label: 'Сведения о сотруднике', tabs: (() => { const p = [el('address', {}, el('a', { href: 'mailto:' + e.email, text: e.email }), el('br'), el('a', { href: 'tel:' + e.phone.replace(/[^+\d]/g, ''), text: e.phone })),
      el('dl', { class: 'info-list' }, ...dtl('Должность', e.position), ...dtl('Отдел', e.department), ...dtl('Занятость', e.employmentType), ...dtl('Дата приёма', timeEl(e.hireDate)),
        ...dtl('Оклад', money(e.baseSalary)), ...dtl('Банк', `${e.paymentDetails.bank}, ${e.paymentDetails.account}`), ...dtl('Ответственный', 'Анна Смирнова (HR)')),
      dataTable({ caption: 'История начислений', cols: ro([{ key: 'period', label: 'Период', rowHeader: true, render: (r) => monthLabel(r.period) }, { key: 'g', label: 'Начислено', num: true, render: (r) => money(r.grossSalary) }, { key: 'd', label: 'Удержано', num: true, render: (r) => money(r.deductions) }, { key: 'n', label: 'К выплате', num: true, render: (r) => money(r.netSalary) }, { key: 's', label: 'Статус', render: (r) => badge(r.status) }]), rows: recs }),
      dataTable({ caption: 'Бонусы, доплаты и удержания', cols: ro([{ key: 'date', label: 'Дата', rowHeader: true, render: (t) => timeEl(t.date) }, { key: 'type', label: 'Тип' }, { key: 'category', label: 'Категория' }, { key: 'amount', label: 'Сумма', num: true, render: (t) => money(t.amount) }]), rows: txs }),
      dataTable({ caption: 'История оклада', cols: ro([{ key: 'date', label: 'С даты', rowHeader: true, render: (h) => timeEl(h.date) }, { key: 'amount', label: 'Оклад', num: true, render: (h) => money(h.amount) }]), rows: e.salaryHistory })]; return [{ label: 'Профиль', panel: el('div', { class: 'tab-stack' }, p[0], p[1]) }, { label: 'Начисления', panel: p[2] }, { label: 'Бонусы и удержания', panel: p[3] }, { label: 'История оклада', panel: p[4] }]; })() })],
    foot: (d) => [closeBtn(d), el('button', { class: 'btn', type: 'button', onclick: () => { d.close(); location.hash = '#payroll'; } }, icon('calculator'), 'К расчёту'),
      el('button', { class: 'btn primary', type: 'button', onclick: () => { d.close(); openEmp(e); } }, icon('pencil'), 'Редактировать')] }));
}
function showTx(t, edit) {
  const e = emp(t.employeeId), hist = t.metadata?.history ?? [{ date: t.date, note: 'Запись создана' }];
  openModal(detailDialog({ title: `${t.type}: ${t.category}`, id: t.id, status: t.status,
    body: [el('dl', { class: 'info-list' }, ...dtl('Сотрудник', e ? e.fullName : '—'), ...dtl('Отдел', e?.department ?? '—'), ...dtl('Сумма', money(t.amount)), ...dtl('Дата', timeEl(t.date)), ...dtl('Период', monthLabel(t.period)),
      ...dtl('Приоритет', priBadge(priAmt(t.amount))), ...dtl('Основание', t.description), ...dtl('Автор', t.metadata?.author ?? '—'), ...dtl('Источник', t.metadata?.source === 'manual' ? 'Вручную' : 'Демо-данные')),
      dataTable({ caption: 'История изменений', cols: ro([{ key: 'date', label: 'Дата', rowHeader: true, render: (h) => timeEl(h.date) }, { key: 'note', label: 'Событие' }]), rows: hist })],
    foot: (d) => [closeBtn(d), e && el('button', { class: 'btn', type: 'button', onclick: () => { d.close(); showEmp(e); } }, icon('user'), 'Сотрудник'), el('button', { class: 'btn primary', type: 'button', onclick: () => { d.close(); edit(); } }, icon('pencil'), 'Редактировать')] }));
}
function showRecord(r) {
  const e = emp(r.employeeId), D = r.details || {}, paid = r.status === 'Выплачено';
  const lines = [['Основной оклад', r.baseSalary], ['Дополнительные начисления', r.additionalPayments], ['Бонусы', r.bonuses], ['Начислено', r.grossSalary], ['Налог (демо)', -D.taxDemo], ['Взносы (демо)', -D.socialDemo], ['Прочие удержания', -D.otherDeductions], ['Итого к выплате', r.netSalary]];
  openModal(detailDialog({ title: `Расчёт: ${nm(r.employeeId)}, ${monthLabel(r.period)}`, id: r.id, status: r.status,
    body: [el('dl', { class: 'info-list' }, ...dtl('Сотрудник', e ? e.fullName : '—'), ...dtl('Отдел', e?.department ?? '—'), ...dtl('Дата расчёта', timeEl(r.calculationDate)), ...dtl('Дата выплаты', D.paymentDate ? timeEl(D.paymentDate) : '—'), ...dtl('Приоритет', priBadge(priSt(r.status))), ...dtl('Примечание', D.note ?? '—')),
      dataTable({ caption: 'Состав расчёта', cols: ro([{ key: 'k', label: 'Статья', rowHeader: true, render: (x) => x[0] }, { key: 'v', label: 'Сумма', num: true, render: (x) => money(x[1]) }]), rows: lines })],
    foot: (d) => [closeBtn(d), e && el('button', { class: 'btn', type: 'button', onclick: () => { d.close(); showEmp(e); } }, icon('user'), 'Сотрудник'),
      el('button', { class: 'btn primary', type: 'button', disabled: paid, onclick: () => { r.status = 'Выплачено'; db.statements.filter((x) => x.period === r.period).forEach((x) => x.items.filter((i) => i.employeeId === r.employeeId).forEach((i) => { i.status = 'Выплачено'; })); save(); toast('Отмечено как выплаченное'); d.close(); go(); } }, icon('circle-check'), paid ? 'Уже выплачено' : 'Отметить выплаченным')] }));
}
const employeesView = () => listView('employees', {
  caption: 'Сотрудники компании', emptyTitle: 'Сотрудники пока не добавлены', placeholder: 'ФИО, ID, должность…', text: (e) => `${e.id} ${e.fullName} ${e.position} ${e.email}`, rows: () => db.employees, sort: 'id', open: showEmp,
  cols: [{ key: 'id', label: 'ID', rowHeader: true }, { key: 'fullName', label: 'ФИО', render: person }, { key: 'position', label: 'Должность' }, { key: 'department', label: 'Отдел' }, { key: 'employmentType', label: 'Занятость' },
    { key: 'hireDate', label: 'Принят', render: (e) => timeEl(e.hireDate) }, { key: 'baseSalary', label: 'Оклад', num: true, render: (e) => money(e.baseSalary) }, { key: 'status', label: 'Статус', render: (e) => badge(e.status) }],
  filters: [{ key: 'd', label: 'Отдел', options: db.settings.departments, get: (e) => e.department }, { key: 's', label: 'Статус', options: EMP_STATUS, get: (e) => e.status }, { key: 't', label: 'Тип занятости', options: EMP_TYPES, get: (e) => e.employmentType }],
  checks: [{ label: 'Активные', test: (e) => e.status === 'Активен' }, { label: 'Неактивные', test: (e) => e.status !== 'Активен' }],
  card: (e) => ({ id: e.id, title: e.fullName, status: e.status, desc: `${e.position}, ${e.department}`, fields: [['Оклад', money(e.baseSalary)], ['Занятость', e.employmentType]], dateLabel: 'Принят', date: e.hireDate, owner: 'Анна Смирнова', tags: [e.department, e.employmentType] }),
  actions: (e) => [iconBtn('eye', 'Подробнее', () => showEmp(e)), iconBtn('pencil', 'Редактировать', () => openEmp(e)), createDropdown({ label: `Ещё действия: ${e.fullName}`, items: [{ label: 'Рассчитать зарплату', onSelect: () => { location.hash = '#payroll'; } }, { label: 'Скопировать email', onSelect: () => navigator.clipboard?.writeText(e.email).then(() => toast('Email скопирован'), () => toast('Не удалось скопировать email', 'error')) }, { label: 'Удалить сотрудника', danger: true, onSelect: () => delEmp(e) }] })],
  add: { label: 'Добавить сотрудника', fn: () => openEmp() },
});

// ---------- начисления / бонусы / удержания ----------
const txSection = (id, type, cats, L) => () => {
  const fields = (v = {}) => [
    { name: 'employeeId', label: 'Сотрудник', type: 'select', options: activeEmps().map((e) => ({ value: e.id, label: e.fullName })), value: v.employeeId, required: true },
    { name: 'category', label: L.cat, type: 'select', options: cats, value: v.category }, { name: 'description', label: L.desc, required: true, value: v.description, wide: true },
    { name: 'amount', label: 'Сумма', type: 'number', min: 1, required: true, value: v.amount }, { name: 'date', label: 'Дата', type: 'date', required: true, value: v.date || today() },
    { name: 'status', label: 'Статус', type: 'select', options: TX_STATUS, value: v.status }];
  const edit = (t) => openModal(formDialog({ title: (t ? 'Редактирование: ' : 'Новая запись: ') + L.item, fields: fields(t), onSubmit: (v) => {
    if (t) { Object.assign(t, v, { period: v.date.slice(0, 7) }); (t.metadata.history ??= [{ date: t.date, note: 'Запись создана' }]).push({ date: today(), note: 'Запись изменена' }); }
    else db.transactions.push({ id: uid('T', db.transactions), type, ...v, period: v.date.slice(0, 7), metadata: { author: 'Анна Смирнова', source: 'manual', history: [{ date: today(), note: 'Запись создана' }] } });
    save(); toast('Запись сохранена'); go();
  } }));
  return listView(id, { caption: L.caption, emptyTitle: `${L.caption}: записей пока нет`, placeholder: 'Поиск по сотруднику или основанию…', sort: 'date', dir: -1, rows: () => db.transactions.filter((t) => t.type === type),
    text: (t) => `${t.id} ${nm(t.employeeId)} ${t.description} ${t.category}`, open: (t) => showTx(t, () => edit(t)),
    checks: TX_STATUS.map((x) => ({ label: x, test: (t) => t.status === x })),
    card: (t) => ({ id: t.id, title: t.category, status: t.status, desc: t.description, fields: [['Сотрудник', nm(t.employeeId)], ['Сумма', money(t.amount)], ['Период', monthLabel(t.period)]], dateLabel: 'Дата', date: t.date, owner: t.metadata?.author ?? '—', tags: [t.type, t.period], priority: priAmt(t.amount) }),
    cols: [{ key: 'id', label: 'ID', rowHeader: true }, { key: 'employeeId', label: 'Сотрудник', val: (t) => nm(t.employeeId), render: (t) => nm(t.employeeId) }, { key: 'category', label: L.cat }, { key: 'description', label: L.desc },
      { key: 'period', label: 'Период', render: (t) => monthLabel(t.period) }, { key: 'amount', label: 'Сумма', num: true, render: (t) => el('span', { class: type === 'Удержание' ? 'neg' : '', text: money(t.amount) }) },
      { key: 'date', label: 'Дата', render: (t) => timeEl(t.date) }, { key: 'status', label: 'Статус', render: (t) => badge(t.status) }],
    filters: [{ key: 'e', label: 'Сотрудник', options: db.employees.map((e) => e.fullName), get: (t) => nm(t.employeeId) }, { key: 'c', label: L.cat, options: cats, get: (t) => t.category }, { key: 'm', label: 'Месяц', options: PERIODS, get: (t) => t.period }],
    actions: (t) => [iconBtn('eye', 'Подробнее', () => showTx(t, () => edit(t))), iconBtn('history', 'История сотрудника', () => emp(t.employeeId) && showEmp(emp(t.employeeId))), iconBtn('pencil', 'Редактировать', () => edit(t)),
      iconBtn('trash-2', 'Удалить', () => confirmDialog('Удалить запись ' + t.id + '?', () => { drop(db.transactions, (x) => x === t); save(); toast('Запись удалена'); go(); }))],
    add: { label: L.add, fn: () => edit() } });
};
const accrualsView = txSection('accruals', 'Начисление', ACCRUAL_TYPES, { caption: 'Начисления', cat: 'Тип начисления', desc: 'Описание', item: 'начисление', add: 'Создать начисление' });
const bonusesView = txSection('bonuses', 'Бонус', BONUS_TYPES, { caption: 'Бонусы и премии', cat: 'Тип бонуса', desc: 'Причина начисления', item: 'бонус', add: 'Добавить бонус' });
const deductionsView = txSection('deductions', 'Удержание', DEDUCTION_TYPES, { caption: 'Удержания', cat: 'Тип удержания', desc: 'Основание', item: 'удержание', add: 'Добавить удержание' });

// ---------- расчёт заработной платы ----------
function payrollView() {
  const S = db.settings, list = activeEmps();
  const sel = el('select', { id: 'c-emp' }, ...list.map((e) => el('option', { value: e.id, text: e.fullName })));
  const per = el('select', { id: 'c-per' }, ...PERIODS.map((p) => el('option', { value: p, selected: p === S.period, text: monthLabel(p) })));
  const num = (id) => el('input', { id, type: 'number', min: '0', step: 'any', value: '0', inputmode: 'decimal' });
  const [base, add, bon, oth] = ['c-base', 'c-add', 'c-bon', 'c-oth'].map(num);
  const fld = (id, label, c) => el('div', { class: 'field' }, el('label', { for: id, text: label }), c);
  const err = el('p', { class: 'err', role: 'alert' }), dup = el('p', { class: 'warn', hidden: true }), out = el('div');
  const read = () => {
    const v = [base, add, bon, oth].map((i) => (i.value.trim() === '' ? NaN : +i.value));
    if (v.some((x) => isNaN(x) || x < 0)) return null;
    const [b, a, bo, o] = v, gross = b + a + bo, tax = Math.round(gross * S.taxRate / 100), soc = Math.round(gross * S.socialRate / 100);
    return { b, a, bo, o, gross, tax, soc, ded: tax + soc + o, net: gross - tax - soc - o };
  };
  const exists = () => db.records.find((r) => r.employeeId === sel.value && r.period === per.value);
  const preview = (final) => {
    const r = read();
    err.textContent = !r ? 'Введите неотрицательные числа во все поля сумм' : r.net < 0 ? 'Удержания превышают начисления' : '';
    dup.hidden = !exists(); dup.textContent = 'За этот период расчёт уже сохранён: при сохранении он будет заменён.';
    out.replaceChildren(r ? payslip(r, S, final && r.net >= 0) : el('p', { class: 'muted', text: 'Заполните суммы, чтобы увидеть результат' }));
    return r && r.net >= 0 ? r : null;
  };
  const prefill = () => {
    const e = emp(sel.value), s = (t, f = () => true) => sum(db.transactions.filter((x) => x.employeeId === sel.value && x.period === per.value && x.type === t && x.status !== 'Отменено' && f(x)), (x) => x.amount);
    base.value = e?.baseSalary ?? 0; add.value = s('Начисление', (x) => x.category !== 'Основной оклад'); bon.value = s('Бонус'); oth.value = s('Удержание', (x) => !x.category.startsWith('Налоговое'));
    preview(false);
  };
  [sel, per].forEach((c) => c.addEventListener('change', prefill));
  [base, add, bon, oth].forEach((c) => c.addEventListener('input', () => preview(false)));
  const doSave = (r) => {
    drop(db.records, (x) => x.employeeId === sel.value && x.period === per.value);
    db.records.push({ id: uid('PR', db.records), employeeId: sel.value, period: per.value, baseSalary: r.b, additionalPayments: r.a, bonuses: r.bo, deductions: r.ded, grossSalary: r.gross, netSalary: r.net,
      calculationDate: today(), status: 'Рассчитано', details: { taxDemo: r.tax, socialDemo: r.soc, otherDeductions: r.o, paymentDate: payDate(per.value), note: 'Рассчитано вручную' } });
    save(); toast('Расчёт сохранён'); go();
  };
  const form = el('article', { class: 'card' }, el('h2', { text: 'Параметры расчёта' }), el('div', { class: 'form-grid' },
    fld('c-emp', 'Сотрудник', sel), fld('c-per', 'Расчётный месяц', per), fld('c-base', 'Основной оклад', base), fld('c-add', 'Дополнительные начисления', add), fld('c-bon', 'Бонусы', bon), fld('c-oth', 'Прочие удержания', oth)),
    el('p', { class: 'muted', text: `Налог (${S.taxRate}%) и взносы (${S.socialRate}%) — условные демонстрационные ставки из настроек.` }), err, dup,
    el('div', { class: 'form-actions' }, el('button', { class: 'btn', type: 'button', onclick: () => { const r = preview(true); if (r) toast('Зарплата рассчитана'); else toast('Проверьте введённые данные', 'error'); } }, icon('calculator'), 'Рассчитать зарплату'),
      el('button', { class: 'btn primary', type: 'button', onclick: () => { const r = preview(true); if (!r) return toast('Проверьте введённые данные', 'error'); exists() ? confirmDialog('Расчёт за этот период уже существует. Заменить его?', () => doSave(r)) : doSave(r); } }, icon('save'), 'Сохранить расчёт')));
  prefill();
  const hist = listView('records', { caption: 'Сохранённые расчёты', emptyTitle: 'Расчётов пока нет', placeholder: 'Поиск по сотруднику…', sort: 'period', dir: -1, rows: () => db.records, text: (r) => `${r.id} ${nm(r.employeeId)} ${r.period}`, open: showRecord,
    checks: [{ label: 'Выплачено', test: (r) => r.status === 'Выплачено' }, { label: 'Ожидают выплаты', test: (r) => r.status === 'Ожидает выплаты' }, { label: 'Рассчитано', test: (r) => r.status === 'Рассчитано' }],
    card: (r) => ({ id: r.id, title: `${nm(r.employeeId)}, ${monthLabel(r.period)}`, status: r.status, desc: `Начислено ${money(r.grossSalary)}, удержано ${money(r.deductions)}`, fields: [['К выплате', money(r.netSalary)], ['Выплата', r.details?.paymentDate ?? '—']], dateLabel: 'Расчёт', date: r.calculationDate, owner: 'Анна Смирнова', tags: ['Расчёт', emp(r.employeeId)?.department ?? '—'], priority: priSt(r.status) }),
    cols: [{ key: 'employeeId', label: 'Сотрудник', rowHeader: true, val: (r) => nm(r.employeeId), render: (r) => nm(r.employeeId) }, { key: 'period', label: 'Период', render: (r) => monthLabel(r.period) },
      { key: 'grossSalary', label: 'Начислено', num: true, render: (r) => money(r.grossSalary) }, { key: 'deductions', label: 'Удержано', num: true, render: (r) => money(r.deductions) }, { key: 'netSalary', label: 'К выплате', num: true, render: (r) => money(r.netSalary) }, { key: 'status', label: 'Статус', render: (r) => badge(r.status) }],
    filters: [{ key: 'p', label: 'Месяц', options: PERIODS, get: (r) => r.period }],
    actions: (r) => [iconBtn('eye', 'Подробнее', () => showRecord(r)), iconBtn('trash-2', 'Удалить расчёт', () => confirmDialog('Удалить расчёт?', () => { drop(db.records, (x) => x === r); save(); toast('Расчёт удалён'); go(); }))] });
  return el('div', { class: 'grid' }, el('div', { class: 'grid two' }, form, out), hist);
}

// ---------- платёжные ведомости ----------
const stTot = (s) => ({ n: s.items.length, g: sum(s.items, (i) => i.gross), d: sum(s.items, (i) => i.deductions), net: sum(s.items, (i) => i.net) });
const ITEM_ST = { 'Выплачена': 'Выплачено', 'Ожидает выплаты': 'Ожидает выплаты', 'Рассчитана': 'Рассчитано' };
const itemOf = (r) => ({ employeeId: r.employeeId, gross: r.grossSalary, deductions: r.deductions, net: r.netSalary, status: r.status });
function setStatus(s, v) {
  s.status = v; const t = ITEM_ST[v];
  if (t) s.items.forEach((i) => { i.status = t; const r = db.records.find((x) => x.employeeId === i.employeeId && x.period === s.period); if (r) r.status = t; });
  save();
}
function showStatement(s) {
  let changed = false;
  const body = el('div', { class: 'dlg-inner' });
  const d = detailDialog({ title: `Ведомость ${s.number}`, id: s.id, status: s.status, body: [body], foot: (dd) => [closeBtn(dd), el('button', { class: 'btn primary', type: 'button', onclick: () => window.print() }, icon('printer'), 'Печать')] });
  const draw = () => {
    const t = stTot(s), draft = s.status === 'Черновик', avail = db.records.filter((r) => r.period === s.period && !s.items.some((i) => i.employeeId === r.employeeId));
    const pick = el('select', { 'aria-label': 'Сотрудник для добавления' }, ...avail.map((r) => el('option', { value: r.employeeId, text: nm(r.employeeId) })));
    body.replaceChildren(
      el('p', { class: 'print-title', text: `${db.settings.orgName} — платёжная ведомость ${s.number}, ${monthLabel(s.period)}` }),
      el('div', { class: 'toolbar no-print' }, el('label', {}, 'Статус: ', el('select', { 'aria-label': 'Статус ведомости', onchange: (e) => { setStatus(s, e.target.value); changed = true; toast('Статус изменён'); draw(); } }, ...STATEMENT_STATUS.map((x) => el('option', { value: x, selected: x === s.status, text: x })))),
        el('span', { class: 'spacer' }), el('span', {}, 'Приоритет: ', priBadge(priSt(s.status))), draft && avail.length > 0 && pick, draft && avail.length > 0 && el('button', { class: 'btn', type: 'button', onclick: () => { s.items.push(itemOf(avail.find((r) => r.employeeId === pick.value))); save(); changed = true; draw(); } }, icon('user-plus'), 'Добавить')),
      dataTable({ caption: `Ведомость ${s.number} за ${monthLabel(s.period)}`, rows: s.items,
        cols: ro([{ key: 'e', label: 'Сотрудник', rowHeader: true, render: (i) => nm(i.employeeId) }, { key: 'd', label: 'Отдел', render: (i) => emp(i.employeeId)?.department ?? '—' }, { key: 'g', label: 'Начислено', num: true, render: (i) => money(i.gross) },
          { key: 'x', label: 'Удержано', num: true, render: (i) => money(i.deductions) }, { key: 'n', label: 'К выплате', num: true, render: (i) => money(i.net) }, { key: 's', label: 'Статус', render: (i) => badge(i.status) }]),
        foot: ['Итого', `${t.n} сотр.`, money(t.g), money(t.d), money(t.net), ''],
        actions: draft ? (i) => [iconBtn('x', 'Убрать из ведомости', () => { drop(s.items, (x) => x === i); save(); changed = true; draw(); })] : undefined }));
    d.querySelector('[data-status]').replaceChildren(badge(s.status));
    refreshIcons();
  };
  draw();
  openModal(d)?.addEventListener('close', () => { if (changed) go(); });
}
const statementsView = () => listView('statements', {
  caption: 'Платёжные ведомости', emptyTitle: 'Платёжные ведомости пока не сформированы', placeholder: 'Поиск по номеру…', sort: 'period', dir: -1, rows: () => db.statements, text: (s) => `${s.id} ${s.number} ${s.period}`, open: showStatement,
  checks: [{ label: 'Черновики', test: (s) => s.status === 'Черновик' }, { label: 'Ожидают выплаты', test: (s) => s.status === 'Ожидает выплаты' }, { label: 'Выплачены', test: (s) => s.status === 'Выплачена' }],
  card: (s) => { const t = stTot(s); return { id: s.id, title: s.number, status: s.status, desc: `Сотрудников: ${t.n}, период ${monthLabel(s.period)}`, fields: [['Начислено', money(t.g)], ['Удержано', money(t.d)], ['К выплате', money(t.net)]], dateLabel: 'Сформирована', date: s.formedDate, owner: 'Анна Смирнова', tags: [monthLabel(s.period), 'Ведомость'], priority: priSt(s.status) }; },
  cols: [{ key: 'number', label: 'Номер', rowHeader: true }, { key: 'period', label: 'Период', render: (s) => monthLabel(s.period) }, { key: 'n', label: 'Сотрудников', num: true, val: (s) => s.items.length, render: (s) => s.items.length },
    { key: 'g', label: 'Начислено', num: true, val: (s) => stTot(s).g, render: (s) => money(stTot(s).g) }, { key: 'd', label: 'Удержано', num: true, val: (s) => stTot(s).d, render: (s) => money(stTot(s).d) },
    { key: 'net', label: 'К выплате', num: true, val: (s) => stTot(s).net, render: (s) => money(stTot(s).net) }, { key: 'formedDate', label: 'Сформирована', render: (s) => timeEl(s.formedDate) }, { key: 'status', label: 'Статус', render: (s) => badge(s.status) }],
  filters: [{ key: 's', label: 'Статус', options: STATEMENT_STATUS, get: (s) => s.status }],
  actions: (s) => [iconBtn('eye', 'Открыть', () => showStatement(s)), iconBtn('trash-2', s.status === 'Черновик' ? 'Удалить черновик' : 'Удалить можно только черновик', () => confirmDialog('Удалить черновик ' + s.number + '?', () => { drop(db.statements, (x) => x === s); save(); toast('Ведомость удалена'); go(); }), s.status !== 'Черновик')],
  add: { label: 'Создать ведомость', fn: () => openModal(formDialog({ title: 'Новая ведомость', submitText: 'Создать', fields: [{ name: 'period', label: 'Расчётный месяц', type: 'select', options: PERIODS.map((p) => ({ value: p, label: monthLabel(p) })), value: db.settings.period }],
    onSubmit: ({ period }) => {
      if (db.statements.some((s) => s.period === period)) { toast('Ведомость за этот месяц уже есть', 'error'); return false; }
      const recs = db.records.filter((r) => r.period === period);
      if (!recs.length) { toast('Нет расчётов за выбранный месяц — сначала рассчитайте зарплату', 'error'); return false; }
      const s = { id: uid('ST', db.statements), number: 'ВЕД-' + period, period, formedDate: today(), status: 'Черновик', comment: 'Создана вручную', items: recs.map(itemOf) };
      db.statements.push(s); save(); toast('Ведомость создана'); go(); showStatement(s);
    } })) },
});

// ---------- отчёты ----------
function reportsView() {
  const S = db.settings, st = { from: PERIODS[0], to: S.period, dept: '' }, box = el('div', { class: 'grid' });
  const sel = (key, label, opts) => el('select', { 'aria-label': label, onchange: (e) => { st[key] = e.target.value; draw(); } }, ...opts.map((o) => el('option', { value: o.value, selected: o.value === st[key], text: o.label })));
  const draw = () => {
    const sts = db.statements.filter((s) => s.period >= st.from && s.period <= st.to).sort((a, b) => (a.period < b.period ? -1 : 1));
    const inDept = (id) => !st.dept || emp(id)?.department === st.dept;
    const items = (s) => s.items.filter((i) => inDept(i.employeeId)), all = sts.flatMap(items);
    const gross = sum(all, (i) => i.gross), net = sum(all, (i) => i.net);
    const txs = db.transactions.filter((t) => t.period >= st.from && t.period <= st.to && inDept(t.employeeId));
    const bon = {}; txs.filter((t) => t.type === 'Бонус').forEach((t) => { bon[nm(t.employeeId)] = (bon[nm(t.employeeId)] || 0) + t.amount; });
    const top = Object.entries(bon).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const ded = {}; txs.filter((t) => t.type === 'Удержание').forEach((t) => { ded[t.category] = (ded[t.category] || 0) + t.amount; });
    const dem = sum(db.records.filter((r) => r.period >= st.from && r.period <= st.to && inDept(r.employeeId)), (r) => r.details.taxDemo + r.details.socialDemo);
    if (dem) ded['Налог и взносы (демо)'] = dem;
    const depts = S.departments.filter((d) => !st.dept || d === st.dept), byDept = (d) => all.filter((i) => emp(i.employeeId)?.department === d);
    box.replaceChildren(el('div', { class: 'grid stats' },
      statCard({ ic: 'banknote', label: 'Начислено за период', value: money(gross), note: `Ведомостей: ${sts.length}` }), statCard({ ic: 'wallet', label: 'К выплате', value: money(net), note: 'После удержаний' }),
      statCard({ ic: 'gift', label: 'Бонусы', value: money(sum(Object.values(bon), (x) => x)), note: `Сотрудников: ${top.length}` }), statCard({ ic: 'chart-column', label: 'Средняя зарплата', value: money(all.length ? net / all.length : 0), note: 'К выплате на сотрудника в месяц' })),
      el('div', { class: 'grid charts' },
        chartCard('Фонд оплаты труда по месяцам', barChart({ labels: sts.map((s) => shortMonth(s.period)), series: [{ name: 'Начислено', values: sts.map((s) => sum(items(s), (i) => i.gross)) }] })),
        chartCard('Начисления по отделам', barChart({ labels: depts, series: [{ name: 'Начислено', values: depts.map((d) => sum(byDept(d), (i) => i.gross)), color: 'var(--chart-5)' }] })),
        chartCard('Бонусы сотрудников', top.length ? barChart({ labels: top.map(([n]) => n.split(' ').pop()), series: [{ name: 'Бонусы', values: top.map(([, v]) => v), color: 'var(--chart-2)' }] }) : el('p', { class: 'muted', text: 'Нет бонусов за выбранный период' })),
        chartCard('Удержания', Object.keys(ded).length ? donut({ items: Object.entries(ded).map(([label, value], i) => ({ label, value, color: ['var(--chart-4)', 'var(--chart-3)', 'var(--chart-6)', 'var(--chart-5)', 'var(--chart-1)'][i % 5] })) }) : el('p', { class: 'muted', text: 'Удержаний нет' })),
        chartCard('Начислено и выплачено', barChart({ labels: sts.map((s) => shortMonth(s.period)), series: [{ name: 'Начислено', values: sts.map((s) => sum(items(s), (i) => i.gross)) }, { name: 'Выплачено', values: sts.map((s) => sum(items(s).filter((i) => i.status === 'Выплачено'), (i) => i.net)), color: 'var(--chart-2)' }] }), legend([{ label: 'Начислено', color: 'var(--chart-1)' }, { label: 'Выплачено', color: 'var(--chart-2)' }])),
        chartCard('Средняя зарплата по отделам', barChart({ labels: depts, series: [{ name: 'Средняя к выплате', values: depts.map((d) => { const x = byDept(d); return x.length ? Math.round(sum(x, (i) => i.net) / x.length) : 0; }), color: 'var(--chart-3)' }] }))));
    const sumRows = depts.map((d) => { const x = byDept(d); return { d, n: x.length, g: sum(x, (i) => i.gross), net: sum(x, (i) => i.net), avg: x.length ? Math.round(sum(x, (i) => i.net) / x.length) : 0 }; });
    box.append(el('section', { class: 'card' }, dataTable({ caption: 'Сводка по отделам за период', rows: sumRows, cols: [{ key: 'd', label: 'Отдел', rowHeader: true }, { key: 'n', label: 'Записей', num: true }, { key: 'g', label: 'Начислено', num: true, render: (r) => money(r.g) }, { key: 'net', label: 'К выплате', num: true, render: (r) => money(r.net) }, { key: 'avg', label: 'В среднем', num: true, render: (r) => money(r.avg) }] })));
    refreshIcons();
  };
  const bar = el('div', { class: 'card toolbar' }, el('span', { text: 'Период:' }), sel('from', 'С месяца', PERIODS.map((p) => ({ value: p, label: monthLabel(p) }))), el('span', { text: '—' }), sel('to', 'По месяц', PERIODS.map((p) => ({ value: p, label: monthLabel(p) }))),
    sel('dept', 'Отдел', [{ value: '', label: 'Все отделы' }, ...S.departments.map((d) => ({ value: d, label: d }))]));
  draw();
  return el('div', { class: 'grid' }, bar, box);
}

// ---------- настройки ----------
function settingsView() {
  const S = db.settings;
  const form = formEl({ submitText: 'Сохранить настройки', fields: [
    { name: 'orgName', label: 'Название организации', required: true, value: S.orgName, wide: true },
    { name: 'currency', label: 'Валюта', type: 'select', options: [{ value: 'RUB', label: 'Рубль (₽)' }, { value: 'USD', label: 'Доллар ($)' }, { value: 'EUR', label: 'Евро (€)' }], value: S.currency },
    { name: 'period', label: 'Расчётный период', type: 'select', options: PERIODS.map((p) => ({ value: p, label: monthLabel(p) })), value: S.period },
    { name: 'taxRate', label: 'Условный налог, % (демо)', type: 'number', required: true, value: S.taxRate }, { name: 'socialRate', label: 'Условные взносы, % (демо)', type: 'number', required: true, value: S.socialRate },
    { name: 'departments', label: 'Отделы (по одному в строке)', type: 'textarea', required: true, value: S.departments.join('\n'), wide: true }],
  onSubmit: (v) => {
    const deps = [...new Set(v.departments.split('\n').map((x) => x.trim()).filter(Boolean))];
    if (v.taxRate > 100 || v.socialRate > 100) return toast('Ставка не может быть больше 100%', 'error');
    Object.assign(S, { orgName: v.orgName, currency: v.currency, period: v.period, taxRate: v.taxRate, socialRate: v.socialRate, departments: deps });
    setCurrency(v.currency); save(); toast('Настройки сохранены'); go();
  } });
  const resetBox = el('div', { class: 'form-actions' }, el('button', { class: 'btn danger', type: 'button', onclick: () => confirmDialog('Сбросить все данные к исходным?', () => { resetDb(); setCurrency(db.settings.currency); toast('Данные сброшены', 'warning'); go(); }) }, icon('rotate-ccw'), 'Сбросить данные'));
  return createAccordion([{ title: 'Внешний вид', open: true, content: appearancePanel() }, { title: 'Параметры системы', open: true, content: form }, { title: 'Демонстрационные данные', content: el('div', {}, el('p', { text: 'Изменения хранятся в браузере (localStorage). Можно вернуть исходные данные из data.js.' }), resetBox) }]);
}

// ---------- главная ----------
function dashboardView() {
  const S = db.settings, p = S.period, recs = db.records.filter((r) => r.period === p), paid = (r) => r.status === 'Выплачено';
  const gross = sum(recs, (r) => r.grossSalary), done = sum(recs.filter(paid), (r) => r.netSalary), wait = sum(recs.filter((r) => !paid(r)), (r) => r.netSalary);
  const ps = db.statements.find((s) => s.period === prevPeriod(p)), pg = ps ? sum(ps.items, (i) => i.gross) : 0, pp = ps ? sum(ps.items.filter((i) => i.status === 'Выплачено'), (i) => i.net) : 0;
  const dl = (a, b) => (b ? (a - b) / b * 100 : null);
  const sts = [...db.statements].sort((a, b) => (a.period < b.period ? -1 : 1)).slice(-6);
  const feed = [...db.transactions.map((t) => ({ d: t.date, id: t.id, st: t.status, ic: t.type === 'Бонус' ? 'gift' : t.type === 'Удержание' ? 'circle-minus' : 'circle-plus', t: `${t.type}: ${nm(t.employeeId)}, ${t.category} — ${money(t.amount)}`, open: () => showTx(t, () => { location.hash = { 'Бонус': '#bonuses', 'Удержание': '#deductions' }[t.type] || '#accruals'; }) })),
    ...db.records.map((r) => ({ d: r.calculationDate, id: r.id, st: r.status, ic: 'calculator', t: `Расчёт: ${nm(r.employeeId)} — ${money(r.netSalary)}`, open: () => showRecord(r) })),
    ...db.employees.map((e) => ({ d: e.hireDate, id: e.id, st: e.status, ic: 'user-plus', t: `Новый сотрудник: ${e.fullName}`, open: () => showEmp(e) }))].sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 7);
  const upcoming = recs.filter((r) => !paid(r)).sort((a, b) => (a.details.paymentDate > b.details.paymentDate ? 1 : -1)).slice(0, 6);
  const sum2 = (f) => sum(recs, f);
  return el('div', { class: 'dash' },
    el('div', { class: 'grid stats a-stats' }, statCard({ ic: 'users', label: 'Всего сотрудников', value: String(db.employees.filter((e) => e.status !== 'Уволен').length), note: `В отпуске: ${db.employees.filter((e) => e.status === 'В отпуске').length}` }),
      statCard({ ic: 'banknote', label: 'Фонд оплаты труда', value: money(gross), note: `Расчётов: ${recs.length}`, delta: dl(gross, pg) }),
      statCard({ ic: 'circle-check', label: 'Выплачено', value: money(done), note: `Выплат: ${recs.filter(paid).length}`, delta: dl(done, pp) }),
      statCard({ ic: 'hourglass', label: 'Ожидает выплаты', value: money(wait), note: `Сотрудников: ${recs.filter((r) => !paid(r)).length}` })),
    el('div', { class: 'dash-part' },
      chartCard('Расходы на зарплаты по месяцам', barChart({ labels: sts.map((s) => shortMonth(s.period)), series: [{ name: 'Начислено', values: sts.map((s) => stTot(s).g) }, { name: 'Выплачено', values: sts.map((s) => sum(s.items.filter((i) => i.status === 'Выплачено'), (i) => i.net)), color: 'var(--chart-2)' }] }), legend([{ label: 'Начислено', color: 'var(--chart-1)' }, { label: 'Выплачено', color: 'var(--chart-2)' }])),
      chartCard(`Структура зарплаты, ${monthLabel(p)}`, donut({ items: [{ label: 'Основная зарплата', value: sum2((r) => r.baseSalary), color: 'var(--chart-1)' }, { label: 'Доплаты', value: sum2((r) => r.additionalPayments), color: 'var(--chart-5)' }, { label: 'Бонусы', value: sum2((r) => r.bonuses), color: 'var(--chart-2)' }, { label: 'Удержания', value: sum2((r) => r.deductions), color: 'var(--chart-4)' }] }))),
    el('div', { class: 'dash-part' },
      el('section', { class: 'card' }, el('h2', { text: 'Последние операции' }), feed.length ? el('ul', { class: 'feed' }, ...feed.map((f) => el('li', {}, el('button', { class: 'feed-item', type: 'button', onclick: f.open }, icon(f.ic), el('span', { class: 'fi-main' }, el('code', { class: 'ic-id', text: f.id }), f.t), badge(f.st), timeEl(f.d))))) : el('p', { class: 'muted', text: 'Операций пока нет' })),
      el('section', { class: 'card' }, dataTable({ caption: 'Предстоящие выплаты', rows: upcoming, onRow: showRecord, cols: [{ key: 'e', label: 'Сотрудник', rowHeader: true, render: (r) => nm(r.employeeId) }, { key: 'n', label: 'Сумма', num: true, render: (r) => money(r.netSalary) }, { key: 'd', label: 'Дата', render: (r) => timeEl(r.details.paymentDate) }, { key: 's', label: 'Статус', render: (r) => badge(r.status) }] }))));
}

export const sections = {
  dashboard: { title: 'Главная', render: dashboardView }, employees: { title: 'Сотрудники', render: employeesView }, accruals: { title: 'Начисления', render: accrualsView },
  bonuses: { title: 'Бонусы', render: bonusesView }, deductions: { title: 'Удержания', render: deductionsView }, payroll: { title: 'Расчёт зарплаты', render: payrollView },
  statements: { title: 'Платёжные ведомости', render: statementsView }, reports: { title: 'Отчёты', render: reportsView }, settings: { title: 'Настройки', render: settingsView },
};

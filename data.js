// Исходные демонстрационные данные. Все суммы выводятся детерминированно, ставки — условные.
export const DEPARTMENTS = ['Разработка', 'Бухгалтерия', 'Маркетинг', 'Продажи', 'HR', 'Поддержка'];
export const PERIODS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
export const EMP_STATUS = ['Активен', 'В отпуске', 'Уволен'];
export const EMP_TYPES = ['Полная', 'Частичная', 'Контракт'];
export const TX_STATUS = ['Проведено', 'Ожидает', 'Отменено'];
export const STATEMENT_STATUS = ['Черновик', 'Рассчитана', 'Ожидает выплаты', 'Выплачена'];
export const ACCRUAL_TYPES = ['Основной оклад', 'Сверхурочные', 'Дополнительные выплаты', 'Компенсации'];
export const BONUS_TYPES = ['За выполнение плана', 'За эффективность', 'За переработку', 'Разовая премия', 'Дополнительное поощрение'];
export const DEDUCTION_TYPES = ['Налоговое удержание (демо)', 'Аванс', 'Прочие удержания', 'Корректировка начислений'];

const P = '2026-11';
const pad = (n, l = 3) => String(n).padStart(l, '0');
const raw = [
  ['Иван Петров', 'Backend-разработчик', 0, 'Полная', 220000, '2021-03-15', 'Активен'],
  ['Мария Соколова', 'Frontend-разработчик', 0, 'Полная', 200000, '2022-01-10', 'Активен'],
  ['Алексей Кузнецов', 'Главный бухгалтер', 1, 'Полная', 210000, '2019-06-01', 'Активен'],
  ['Елена Морозова', 'Бухгалтер', 1, 'Полная', 130000, '2023-02-20', 'Активен'],
  ['Дмитрий Волков', 'Маркетолог', 2, 'Полная', 140000, '2022-09-05', 'Активен'],
  ['Ольга Новикова', 'SMM-менеджер', 2, 'Частичная', 80000, '2024-04-01', 'Активен'],
  ['Сергей Лебедев', 'Менеджер по продажам', 3, 'Полная', 150000, '2020-11-12', 'Активен'],
  ['Наталья Козлова', 'Старший менеджер по продажам', 3, 'Полная', 180000, '2018-08-27', 'В отпуске'],
  ['Андрей Орлов', 'Менеджер по продажам', 3, 'Полная', 140000, '2023-07-17', 'Активен'],
  ['Анна Смирнова', 'HR-директор', 4, 'Полная', 230000, '2017-05-22', 'Активен'],
  ['Павел Фёдоров', 'HR-специалист', 4, 'Контракт', 110000, '2024-01-15', 'Активен'],
  ['Татьяна Попова', 'Специалист поддержки', 5, 'Полная', 95000, '2023-10-02', 'Активен'],
  ['Николай Егоров', 'Специалист поддержки', 5, 'Частичная', 60000, '2024-06-10', 'Активен'],
  ['Юлия Васильева', 'Руководитель поддержки', 5, 'Полная', 160000, '2021-12-01', 'Активен'],
  ['Максим Зайцев', 'DevOps-инженер', 0, 'Контракт', 240000, '2022-05-30', 'Активен'],
  ['Виктория Белова', 'QA-инженер', 0, 'Полная', 150000, '2023-03-13', 'Уволен'],
];
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');

const employees = raw.map(([fullName, position, d, employmentType, baseSalary, hireDate, status], i) => ({
  id: 'E-' + pad(i + 1), fullName, email: `employee${i + 1}@vector-demo.ru`,
  phone: `+7 (900) 1${pad(i + 10, 2)}-${pad(i * 7 % 90 + 10, 2)}-${pad(i * 3 % 90 + 10, 2)}`,
  position, department: DEPARTMENTS[d], employmentType, hireDate, baseSalary, status, avatar: initials(fullName),
  paymentDetails: { bank: ['Сбер', 'ВТБ', 'Тинькофф'][i % 3], account: '**** ' + (1000 + i * 37) },
  salaryHistory: [{ date: hireDate, amount: Math.round(baseSalary * 0.85 / 1000) * 1000 }, { date: '2025-01-01', amount: baseSalary }],
}));

const transactions = [];
const addTx = (i, type, category, description, amount) => transactions.push({
  id: 'T-' + pad(transactions.length + 1), employeeId: employees[i].id, type, category, description, amount,
  date: `${P}-${pad(5 + i, 2)}`, period: P, status: 'Проведено', metadata: { author: 'Анна Смирнова', source: 'demo' },
});
for (let i = 0; i < 15; i++) {
  if (i % 3 !== 2) addTx(i, 'Бонус', BONUS_TYPES[i % 5], 'Премия по итогам месяца', 10000 * (i % 3 + 1));
  if (i % 2 === 0) addTx(i, 'Начисление', 'Сверхурочные', `Сверхурочные часы: ${i % 4 + 2} ч`, 8000);
  if (i % 4 === 0) addTx(i, 'Удержание', 'Аванс', 'Аванс за первую половину месяца', 15000);
}

const settings = { orgName: 'ООО «Вектор»', currency: 'RUB', taxRate: 10, socialRate: 2, departments: [...DEPARTMENTS], period: P };

const records = employees.slice(0, 15).map((e, i) => {
  const s = (t) => transactions.filter((x) => x.employeeId === e.id && x.type === t).reduce((a, x) => a + x.amount, 0);
  const add = s('Начисление'), bon = s('Бонус'), oth = s('Удержание');
  const gross = e.baseSalary + add + bon, tax = Math.round(gross * settings.taxRate / 100), soc = Math.round(gross * settings.socialRate / 100);
  return {
    id: 'PR-' + pad(i + 1), employeeId: e.id, period: P, baseSalary: e.baseSalary, additionalPayments: add, bonuses: bon,
    deductions: oth + tax + soc, grossSalary: gross, netSalary: gross - oth - tax - soc, calculationDate: '2026-11-25',
    status: i < 10 ? 'Выплачено' : 'Ожидает выплаты',
    details: { taxDemo: tax, socialDemo: soc, otherDeductions: oth, paymentDate: i < 10 ? '2026-12-01' : '2026-12-10', note: 'Демонстрационный расчёт' },
  };
});

const k = { '2026-06': 0.93, '2026-07': 0.95, '2026-08': 0.96, '2026-09': 0.98, '2026-10': 0.99, '2026-11': 1 };
const statements = Object.entries(k).map(([period, f], i) => ({
  id: 'ST-' + pad(i + 1), number: 'ВЕД-' + period, period, formedDate: period + '-28',
  status: f === 1 ? 'Рассчитана' : 'Выплачена', comment: 'Сформирована автоматически',
  items: records.map((r) => {
    const g = Math.round(r.grossSalary * f), d = Math.round(r.deductions * f);
    return { employeeId: r.employeeId, gross: g, deductions: d, net: g - d, status: f === 1 ? r.status : 'Выплачено' };
  }),
}));

export const SEED = () => structuredClone({ employees, records, transactions, statements, settings });

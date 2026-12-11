// Переиспользуемая валидация: обязательность, форматы, длина, суммы, даты. Сообщения на русском.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function validateValue(f, raw) {
  const v = String(raw ?? '').trim(), len = f.maxLength ?? (f.type === 'textarea' ? 500 : 120);
  if (f.required && v === '') return 'Заполните это поле';
  if (v === '') return '';
  if (v.length > len) return `Не более ${len} символов`;
  if (f.minLength && v.length < f.minLength) return `Не менее ${f.minLength} символов`;
  if (f.type === 'email' && !EMAIL.test(v)) return 'Введите корректный адрес электронной почты';
  if (f.type === 'tel' && !/^[+\d][\d\s()\-]{5,}$/.test(v)) return 'Введите корректный номер телефона';
  if (f.type === 'number') {
    const n = Number(v.replace(',', '.'));
    if (!Number.isFinite(n)) return 'Введите число';
    if (n < (f.min ?? 0)) return `Значение не может быть меньше ${f.min ?? 0}`;
    if (f.max != null && n > f.max) return `Значение не может быть больше ${f.max}`;
    if (f.money && !/^\d+([.,]\d{1,2})?$/.test(v)) return 'Сумма: не более двух знаков после запятой';
  }
  if (f.type === 'date') { const d = new Date(v + 'T00:00:00'); if (isNaN(d) || d.getFullYear() < 1990 || d.getFullYear() > 2100) return 'Введите корректную дату'; }
  if (f.pattern && !f.pattern.test(v)) return f.patternMsg || 'Неверный формат';
  return '';
}
export const parseValue = (f, raw) => { const v = String(raw ?? '').trim(); return f.type === 'number' && v !== '' ? Number(v.replace(',', '.')) : v; };
export const debounce = (fn, ms = 350) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
// показать/скрыть ошибку у поля (aria-invalid + текст под полем, связь через aria-describedby)
export function showError(ctl, errEl, msg) {
  errEl.textContent = msg; ctl.setAttribute('aria-invalid', msg ? 'true' : 'false');
}

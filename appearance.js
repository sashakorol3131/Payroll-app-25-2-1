// Интерфейс оформления: переключатель в шапке и блок «Настройки → Внешний вид».
import { el, toast, refreshIcons } from './utils.js';
import { icon } from './render.js';
import { MODES, getState, setMode, setAccent, resetAccent, resetAppearance, hexToRgb, onThemeChange } from './theme.js';

const $ = (id) => document.getElementById(id);
const modeInfo = (id) => MODES.find((m) => m.id === id);

// Синхронизирует все элементы управления с текущим состоянием (страница не перерисовывается)
function sync() {
  const s = getState(), m = modeInfo(s.mode), shown = modeInfo(s.theme);
  $('themeIcon').replaceChildren(icon(s.mode === 'auto' ? m.icon : shown.icon));
  $('themeName').textContent = s.mode === 'auto' ? `Авто: ${shown.short}` : m.short;
  const label = `Тема оформления: ${m.label}${s.mode === 'auto' ? `, сейчас ${shown.label}` : ''}`;
  $('themeBtn').setAttribute('aria-label', label);
  $('themeBtn').title = label;
  $('themeMenu').querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === s.mode)));

  if ($('ap-color')) {
    document.querySelectorAll('input[name="ap-mode"]').forEach((r) => { r.checked = r.value === s.mode; });
    $('ap-current').textContent = s.mode === 'auto' ? `Сейчас по системе: ${shown.label}` : `Выбрано вручную: ${shown.label}`;
    $('ap-color').value = s.accent.toLowerCase();
    if (document.activeElement !== $('ap-hex')) $('ap-hex').value = s.accent;
    $('ap-hex').removeAttribute('aria-invalid');
    $('ap-err').textContent = '';
    $('ap-value').textContent = s.accent;
    $('ap-rgb').textContent = hexToRgb(s.accent).join(', ');
    $('ap-kind').textContent = s.customAccent ? 'ваш цвет' : 'стандартный для темы';
    $('ap-reset').disabled = !s.customAccent;
    $('ap-preview-title').textContent = `Предпросмотр: ${shown.label}`;
  }
  refreshIcons();
}

export function initThemeSwitch() {
  const btn = $('themeBtn'), menu = $('themeMenu'), box = $('themeSwitch');
  const items = MODES.map((m) => el('button', { type: 'button', role: 'menuitemradio', tabindex: '-1', 'data-mode': m.id,
    onclick: () => { setMode(m.id); close(true); } }, icon(m.icon), el('span', { text: m.label })));
  menu.replaceChildren(...items.map((b) => el('li', { role: 'none' }, b)));

  const open = (index) => {
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    (items[index] ?? items.find((b) => b.dataset.mode === getState().mode)).focus();
  };
  const close = (focus) => {
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (focus) btn.focus();
  };
  btn.addEventListener('click', () => (menu.hidden ? open() : close(true)));
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); open(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); open(items.length - 1); }
  });
  box.addEventListener('keydown', (e) => {
    if (menu.hidden) return;
    const i = items.indexOf(document.activeElement);
    const next = { ArrowDown: (i + 1) % items.length, ArrowUp: (i - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[e.key];
    if (next !== undefined) { e.preventDefault(); items[next].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') close(false);
  });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) close(false); });
  window.addEventListener('hashchange', () => close(false));

  onThemeChange(sync);
  btn.disabled = false;
  sync();
}

export function appearancePanel() {
  const modes = el('fieldset', {}, el('legend', { text: 'Тема' }),
    el('div', { class: 'mode-list' }, ...MODES.map((m) => el('span', { class: 'opt' },
      el('input', { type: 'radio', class: 'vh', name: 'ap-mode', id: `ap-mode-${m.id}`, value: m.id, checked: getState().mode === m.id, onchange: () => setMode(m.id) }),
      el('label', { for: `ap-mode-${m.id}`, text: m.label })))),
    el('p', { class: 'muted', id: 'ap-current', 'aria-live': 'polite' }));

  const hex = el('input', { id: 'ap-hex', type: 'text', maxlength: '7', spellcheck: 'false', autocomplete: 'off', 'aria-describedby': 'ap-err',
    oninput: () => { // пока значение неполное или неверное, стили не трогаем
      if (/^#?[0-9a-f]{6}$/i.test(hex.value.trim())) setAccent(hex.value);
    },
    onchange: () => {
      if (setAccent(hex.value)) { hex.value = getState().accent; return; }
      hex.setAttribute('aria-invalid', 'true');
      $('ap-err').textContent = 'Введите цвет в формате #RRGGBB или #RGB';
    } });
  const accent = el('div', {}, el('h3', { text: 'Акцентный цвет' }),
    el('div', { class: 'accent-row' },
      el('div', { class: 'field' }, el('label', { for: 'ap-color', text: 'Палитра' }), el('input', { id: 'ap-color', type: 'color', oninput: (e) => setAccent(e.target.value) })),
      el('div', { class: 'field' }, el('label', { for: 'ap-hex', text: 'HEX' }), hex),
      el('button', { class: 'btn', type: 'button', id: 'ap-reset', onclick: () => { resetAccent(); toast('Восстановлен стандартный цвет', 'info'); } }, icon('rotate-ccw'), 'Сбросить цвет')),
    el('small', { class: 'err', id: 'ap-err', role: 'alert' }),
    el('p', { class: 'muted accent-info' }, 'Текущий: ', el('code', { id: 'ap-value' }), ' · RGB: ', el('code', { id: 'ap-rgb' }), ' · ', el('span', { id: 'ap-kind' })));

  const preview = el('div', { class: 'preview-wrap' }, el('h3', { id: 'ap-preview-title', text: 'Предпросмотр' }),
    el('div', { class: 'preview' },
      el('div', { class: 'preview-card' },
        el('div', { class: 'preview-row' }, el('strong', { text: 'Расчётный лист' }), el('span', { class: 'spacer' }), el('span', { class: 'badge info', text: 'Рассчитано' }), el('span', { class: 'badge success', text: 'Выплачено' })),
        el('p', { class: 'muted', text: 'Пример текста карточки на выбранной теме.' }),
        el('div', { class: 'preview-bar', 'aria-hidden': 'true' }),
        el('div', { class: 'preview-row' }, el('button', { class: 'btn primary', type: 'button', onclick: () => toast('Это пример кнопки', 'info') }, 'Основная кнопка'), el('a', { href: '#settings', text: 'Пример ссылки' }))),
      el('p', { class: 'muted', text: 'Фон приложения' })));

  const panel = el('section', { class: 'card appearance', 'aria-label': 'Внешний вид' }, el('h2', { text: 'Внешний вид' }), modes, accent, preview,
    el('div', { class: 'form-actions' }, el('button', { class: 'btn', type: 'button', onclick: () => { resetAppearance(); toast('Оформление сброшено', 'info'); } }, 'Сбросить оформление')));
  queueMicrotask(sync); // значения заполняются после вставки блока в документ
  return panel;
}

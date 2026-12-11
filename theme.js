// Управление темой и акцентным цветом. Без разметки интерфейса (она в appearance.js).
// Первичное применение выполняет скрипт в <head> (window.PayrollTheme), чтобы не было вспышки.
const boot = window.PayrollTheme;
const root = document.documentElement;
const { KEYS, media } = boot;

export const MODES = [
  { id: 'auto', label: 'Автоматически (по системе)', short: 'Авто', icon: 'monitor' },
  { id: 'light', label: 'Светлая', short: 'Светлая', icon: 'sun' },
  { id: 'dark', label: 'Тёмная', short: 'Тёмная', icon: 'moon' },
  { id: 'corporate', label: 'Corporate Blue', short: 'Corporate Blue', icon: 'building-2' },
];
export const { normalizeHex, hexToRgb } = boot;

let mode = boot.mode;      // 'auto' | 'light' | 'dark' | 'corporate'
let accent = boot.accent;  // '#RRGGBB' | null (стандартный цвет темы)
const listeners = new Set();
let timer = 0;

const store = (key, value) => {
  try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch { /* приватный режим */ }
};
const systemTheme = () => (media.matches ? 'dark' : 'light');
const notify = () => listeners.forEach((f) => f());

function applyTheme() {
  const next = mode === 'auto' ? systemTheme() : mode;
  if (root.dataset.theme === next) return;
  root.classList.add('theme-switching');
  void root.offsetWidth; // браузер должен увидеть transition до смены переменных
  root.dataset.theme = next;
  clearTimeout(timer);
  timer = setTimeout(() => root.classList.remove('theme-switching'), 300);
}

export const getState = () => ({
  mode,
  theme: root.dataset.theme,
  customAccent: accent,
  accent: accent ?? normalizeHex(getComputedStyle(root).getPropertyValue('--color-accent')),
});
export const onThemeChange = (f) => listeners.add(f);

export function setMode(next) {
  if (!MODES.some((m) => m.id === next)) return;
  mode = next;
  store(KEYS.theme, mode === 'auto' ? null : mode);
  applyTheme();
  notify();
}
export function setAccent(value) {
  const hex = normalizeHex(value);
  if (!hex) return false;
  accent = boot.applyAccent(hex);
  store(KEYS.accent, accent);
  notify();
  return true;
}
export function resetAccent() {
  accent = boot.applyAccent(null);
  store(KEYS.accent, null);
  notify();
}
export function resetAppearance() {
  resetAccent();
  setMode('auto');
}

// системная тема влияет на интерфейс только в автоматическом режиме
media.addEventListener('change', () => { if (mode === 'auto') { applyTheme(); notify(); } });

// Skeleton-загрузка (имитация асинхронной загрузки при смене раздела).
import { el } from './utils.js';
const bar = (w = '100%', h = 14) => el('span', { class: 'sk', style: `width:${w};height:${h}px` });
const card = (...k) => el('div', { class: 'card sk-card' }, ...k);
export const skeleton = (kind = 'list') => el('div', { class: 'skeleton', role: 'status', 'aria-live': 'polite' },
  el('span', { class: 'sr-only', text: 'Загрузка данных…' }),
  kind === 'dashboard'
    ? [el('div', { class: 'grid stats' }, ...[1, 2, 3, 4].map(() => card(bar('40%'), bar('70%', 28), bar('55%')))), card(bar('30%'), bar('100%', 180))]
    : [card(bar('100%', 44)), card(...[1, 2, 3, 4, 5, 6].map(() => bar('100%', 36)))]);
export const delay = (ms = 320) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));

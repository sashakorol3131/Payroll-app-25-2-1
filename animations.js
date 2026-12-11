// Анимация счётчиков (уважает prefers-reduced-motion).
export function countUp(node, ms = 700) {
  const text = node.textContent, m = /[\d][\d\s\u00a0\u202f]*/.exec(text);
  if (!m || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const end = parseInt(m[0].replace(/\D/g, ''), 10), fmt = new Intl.NumberFormat('ru-RU'); if (!end) return;
  const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / ms), v = Math.round(end * (1 - Math.pow(1 - k, 3))); node.textContent = text.replace(m[0], fmt.format(v)); if (k < 1) requestAnimationFrame(step); else node.textContent = text; };
  requestAnimationFrame(step);
}

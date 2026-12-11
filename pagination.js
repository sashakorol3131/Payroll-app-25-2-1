// Пагинация с History API: ?page=&q= в URL, pushState/popstate, прямые ссылки.
export const readUrl = () => { const p = new URLSearchParams(location.search); return { page: Math.max(1, parseInt(p.get('page'), 10) || 1), q: p.get('q') || '' }; };
export function writeUrl({ page, q }, push = true) {
  const p = new URLSearchParams(); if (page > 1) p.set('page', page); if (q) p.set('q', q);
  const url = location.pathname + (p.toString() ? '?' + p : '') + location.hash;
  if (url !== location.pathname + location.search + location.hash) history[push ? 'pushState' : 'replaceState']({}, '', url);
}
export const clearUrl = () => history.replaceState({}, '', location.pathname + location.hash);
export const pageWindow = (page, pages) => { const a = new Set([1, pages, page - 1, page, page + 1]); return [...a].filter((x) => x >= 1 && x <= pages).sort((x, y) => x - y); };

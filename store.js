// Хранилище: первый запуск — данные из data.js, далее — localStorage.
import { SEED } from './data.js';
const KEY = 'payroll-app-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || SEED(); } catch { return SEED(); } };
export const db = load();
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* квота/приватный режим */ } };
export const resetDb = () => { Object.assign(db, SEED()); save(); };

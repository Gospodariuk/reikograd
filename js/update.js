// Оновлення гри: відкрита сторінка час від часу перечитує js/versions.js із сайту й порівнює зі своєю версією. Вікно показує main.js.
import { VERSIONS } from './versions.js';
export const VERSION = VERSIONS[0][0];
/** Записи з list, новіші за версію v. Невідома версія: порожньо. */
export function since(list, v) { const i = list.findIndex(q => q[0] === v); return i < 0 ? [] : list.slice(0, i); }
/** Список змін мовою k. Сторінка ще має старий словник, тому беремо свіжий; давні версії без перекладу пропускаємо. */
export async function inWords(list, k) {
	if (k === 'uk' || !list.length) return list;
	try {
		const r = await fetch(`./lang/${k}.json`, { cache: 'no-cache' }); if (!r.ok) return list.slice(0, 1); const d = await r.json(), say = t => d[t] || d[t.replace(/[.\s]+$/, '')];
		const out = list.filter(([, l]) => l.every(say)).map(([v, l]) => [v, l.map(say)]); return out.length ? out : list.slice(0, 1);
	} catch { return list.slice(0, 1); }
}
let had = '';
/** Питає сайт про нову версію. Повертає записи, новіші за цю гру, або порожній список. */
export async function askSite() {
	try {
		const r = await fetch('./js/versions.js', { cache: 'no-cache' }); if (!r.ok) return []; const text = await r.text(); if (text === had) return []; had = text;
		const url = URL.createObjectURL(new Blob([text], { type: 'text/javascript' })); try { return since((await import(url)).VERSIONS, VERSION); } finally { URL.revokeObjectURL(url); }
	} catch { return []; } // немає інтернету: спитаємо пізніше
}

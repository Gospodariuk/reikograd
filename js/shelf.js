// Полиця збережень: картка кожного острова з картинкою, часом гри, датами й тим, що на ньому збудовано.
import { NODES } from './tree.js';
import { lang } from './lang.js';
const PAID = NODES.filter(q => q.price), DAY = 864e5, SHOWN = { s: 78, m: 82, l: 88, 100: 88 }; // менший острів і на картинці менший
const ICON = {
	time: '<circle cx="12" cy="12" r="9.500" fill="#fff" stroke="#2f7fd6" stroke-width="2.500"/><path d="M12 6.500V12l3.800 2.400" fill="none" stroke="#1f2b56" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>',
	last: '<path d="M4 21V4.500A1.500 1.500 0 0 1 5.500 3h9A1.500 1.500 0 0 1 16 4.500V21" fill="#ffc83d" stroke="#1f2b56" stroke-width="1.800" stroke-linejoin="round"/><circle cx="12.600" cy="12.500" r="1.300" fill="#1f2b56"/><path d="M2 21h20" stroke="#1f2b56" stroke-width="2" stroke-linecap="round"/>',
	born: '<rect x="3" y="5" width="18" height="16" rx="3" fill="#fff" stroke="#1f2b56" stroke-width="1.800"/><path d="M3 10V8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2z" fill="#ff5a4d" stroke="#1f2b56" stroke-width="1.800"/><path d="M8 3v4M16 3v4" stroke="#1f2b56" stroke-width="2" stroke-linecap="round"/><path d="M12 12.500v5M9.500 15h5" stroke="#2f9e62" stroke-width="2.200" stroke-linecap="round"/>',
	isle: '<path d="M2 17c3-2 5 2 8 0s5 2 12 0v4H2z" fill="#57b8ee"/><path d="M4 17c1-5 4-7 8-7s7 2 8 7c-4 1.500-12 1.500-16 0z" fill="#8bd450" stroke="#1f2b56" stroke-width="1.500"/><path d="M12 10V5l4 1.500L12 8" fill="#ff5a4d" stroke="#1f2b56" stroke-width="1.300" stroke-linejoin="round"/>',
};
/** Коли створено острів: час записано в самому номері. Найдавніший острів такого номера не має, тоді 0. */
export function bornOf(id) { const t = /^[a-z0-9]{8}$/.test(id) ? parseInt(id, 36) : 0; return t > 1.7e12 && t < Date.now() + DAY ? t : 0; }
/** Час гри й дати острова з його запису. guess: час не рахували з першого дня, тому це приблизно час самого острова. */
export function trace(e) {
	const i = e.info || {}, born = i.born ?? bornOf(e.id), last = i.last ?? e.at; if (Number.isFinite(i.spent)) return { born, last, spent: i.spent, guess: !!i.guess };
	return { born, last, spent: Math.max(0, Math.min(i.time || 0, born ? (last - born) / 1000 : 1e9)), guess: true };
}
/** Що записати поряд з островом, щоб картка не читала весь острів. */
export const brief = s => ({ opts: s.opts, money: Math.round(s.money), time: s.time, goal: s.goal, era: s.era?.n, fleet: [s.trains.length, s.cars.length, s.ships.length, s.planes.length], tree: s.grows() ? PAID.filter(q => s.knows(q.id)).length : undefined });
const read = new Map(); /** Старі записи не мають частини чисел: читаємо їх з острова один раз. */
function facts(e) {
	if (e.info?.fleet) return e.info; const had = read.get(e.id); if (had?.at === e.at) return had.i; let i = e.info || null;
	try { const s = JSON.parse(e.text), tree = s.era?.tree, known = new Set(typeof tree === 'string' ? tree.split(/[\s,]+/) : tree || []); i = { opts: s.opts, money: s.money, time: s.time, goal: s.goal, ...i, fleet: ['trains', 'cars', 'ships', 'planes'].map(k => s[k]?.length || 0), tree: tree !== undefined ? PAID.filter(q => known.has(q.id)).length : undefined }; } catch { /* пошкоджений: покажемо, що є */ }
	read.set(e.id, { at: e.at, i }); return i;
}
// Дати й тривалість пише сам браузер мовою гри, тому перекладати їх не треба (data-raw).
const tongue = () => ({ pt: 'pt-BR', zh: 'zh-CN' }[lang()] || lang()), unit = (n, u) => new Intl.NumberFormat(tongue(), { style: 'unit', unit: u, unitDisplay: 'short' }).format(n);
export function span(sec) { const m = Math.floor(sec / 60), h = Math.floor(m / 60); return h ? unit(h, 'hour') + (m % 60 && h < 100 ? ' ' + unit(m % 60, 'minute') : '') : m ? unit(m, 'minute') : '< ' + unit(1, 'minute'); }
export function when(t, now = Date.now()) {
	const mid = q => new Date(q).setHours(0, 0, 0, 0), d = Math.round((mid(now) - mid(t)) / DAY); if (d > 6 || d < 0) return date(t);
	const s = new Intl.RelativeTimeFormat(tongue(), { numeric: 'auto' }).format(-d, 'day'), at = d < 2 ? ', ' + new Date(t).toLocaleTimeString(tongue(), { hour: '2-digit', minute: '2-digit' }) : ''; return s[0].toLocaleUpperCase(tongue()) + s.slice(1) + at;
}
const date = t => new Date(t).toLocaleDateString(tongue(), { day: 'numeric', month: 'short', year: 'numeric' });
/** kit: {btn, esc, vista, picture, svg, coin, fmt, month, isle, choice, eco, goals, max, sure, where}. */
export function makeShelf(kit) {
	const { btn, esc, svg } = kit, raw = t => `<b data-raw>${t}</b>`;
	const tile = (icon, name, value) => `<div class="tile6">${svg(ICON[icon])}<small>${name}</small>${value}</div>`;
	const RIDE = [['loco', 'Потяги'], ['car', 'Машини'], ['ship', 'Кораблі'], ['plane', 'Літаки']];
	function card(e, first) {
		const i = facts(e), id = esc(e.id), t = trace(e), o = i?.opts || {}, land = kit.choice.land[1][o.land] ? o.land : 'm', free = o.mode === 'y', about = (t.guess && t.spent >= 60 ? '≈ ' : '') + span(t.spent);
		const done = i?.tree !== undefined ? [i.tree, PAID.length, 'Дерево розвитку'] : [Math.min(i?.goal || 0, kit.goals), kit.goals, 'Цілі'];
		return `<article class="save6${first ? ' first' : ''}"><div class="view6"><i class="pic ${kit.vista('land-' + land)}" style="background-size:${SHOWN[o.size] || 96}%" aria-hidden="true"></i>${first ? '<span class="badge">Остання гра</span>' : ''}</div>`
			+ `<div class="info6"><input data-save="${id}" maxlength="30" value="${esc(e.name || 'Перший острів')}" aria-label="Назва острова" title="Натисніть, щоб перейменувати">`
			+ (i ? `<div class="chips6"><span class="cap">${kit.isle(o.size || 'm')}</span>${land !== 'm' ? `<span>${kit.choice.land[1][land]}</span>` : ''}<span${free ? ' class="free"' : ''}>${free ? 'Творчий режим' : `${kit.choice.eco[0]}: ${(kit.eco[o.eco] || kit.eco.norm).name.toLowerCase()}`}</span></div>` : '<p class="poor">Збереження пошкоджене</p>') + '</div>'
			+ `<div class="stats6">${tile('time', 'Час гри', raw(about))}${tile('last', 'Останній візит', raw(when(t.last)))}${tile('born', 'Створено', t.born ? raw(date(t.born)) : '<b>Давно</b>')}${tile('isle', 'На острові', `<b class="cap">${kit.month(i?.time || 0)}</b>`)}</div>`
			+ (i ? `<div class="have6">${free ? '' : `<span class="cash6" title="Гроші">${kit.coin()}<b>${kit.fmt(i.money)}</b></span>`}${RIDE.map(([k, n], q) => (i.fleet?.[q] ? `<span title="${n}"><i class="pic ${kit.picture(k, 0, '', true)}" role="img" aria-label="${n}"></i><b>${i.fleet[q]}</b></span>` : '')).join('')}${i.fleet?.some(Boolean) ? '' : '<small>Транспорту ще немає</small>'}</div>`
				+ (free || (o.era === 'y' && i.tree === undefined) ? '' : `<div class="grow6"><small>${done[2]}</small><div class="bar"><i style="width:${100 * done[0] / done[1]}%"></i></div><small>${done[0]} із ${done[1]}</small></div>`) : '')
			+ `<div class="wrap">${btn('load ' + id, first ? 'Продовжити' : 'Грати', 'main')}${btn('drop ' + id, kit.sure() === 'drop' + e.id ? 'Точно видалити назавжди?' : 'Видалити', kit.sure() === 'drop' + e.id ? 'risk6' : '')}</div></article>`;
	}
	return { html(list) {
		const all = list.map(trace), sum = all.reduce((a, t) => a + t.spent, 0);
		return `<header class="top6"><div class="grow"><h2>Збереження</h2><p class="muted">${kit.where()}</p></div>${btn('scene main', '×').replace('<button', '<button aria-label="Назад"')}</header>`
			+ (list.length ? `<div class="sum6"><span>${svg(ICON.isle)}<small>Острови</small><b>${list.length} із ${kit.max}</b></span><span>${svg(ICON.time)}<small>Усього в грі</small>${raw((all.some(t => t.guess) ? '≈ ' : '') + span(sum))}</span></div><div class="shelf6">${list.map((e, n) => card(e, !n)).join('')}</div>${all.some(t => t.guess) ? '<p class="muted">≈ означає приблизно: раніше гра не рахувала час, тому для старих островів його визначено за календарем острова.</p>' : ''}`
				: `<div class="none6"><i class="pic ${kit.vista('land-m')}" aria-hidden="true"></i><p>Збережень ще немає.</p>${btn('scene new', 'Створити острів', 'main')}</div>`);
	} };
}

// Екран «Створити острів»: картки з картинками замість списку кнопок. Самі варіанти й пояснення передає main.js.

/** Готові набори: одним натисканням усі налаштування. */
const SETS = {
	easy: ['Спокійний вечір', 'Рівний острів, щедра економіка й безкоштовне паливо.', 'land-flat', { mode: 'n', land: 'flat', size: 'm', towns: 'm', sites: 'l', eco: 'calm', fuel: 'free', next: 'auto', rules: 'easy', spin: 'y', back: 'y', shed: 'n' }],
	usual: ['Класика', 'Усе звичайне: гарний початок для першої гри.', 'mode-n', { mode: 'n', land: 'm', size: 'm', towns: 'm', sites: 'm', eco: 'norm', fuel: 'norm', next: 'auto', rules: 'real', spin: 'n', back: 'y', shed: 'y' }],
	peaks: ['Гірський виклик', 'Високі хребти, сувора економіка й дороге паливо.', 'land-peaks', { mode: 'n', land: 'peaks', size: '100', towns: 'm', sites: 's', eco: 'hard', fuel: 'hard', next: 'hand', rules: 'real', spin: 'n', back: 'y', shed: 'y' }],
	sea: ['Морський край', 'Архіпелаг, великі міста й ринкові ціни.', 'land-isles', { mode: 'n', land: 'isles', size: '250', towns: 'l', sites: 'm', eco: 'market', fuel: 'norm', next: 'auto', rules: 'real', spin: 'n', back: 'y', shed: 'y' }],
	big: ['Велика справа', 'Простора мапа й кредити, а епохи треба купувати.', 'eco-credit', { mode: 'n', land: 'lakes', size: '500', towns: 'l', sites: 'l', eco: 'credit', fuel: 'norm', next: 'buy', rules: 'real', spin: 'n', back: 'y', shed: 'y' }],
};
export const NEXTS = {
	auto: ['Сама', 'Щойно виконано 6 цілей, нова епоха починається одразу.'],
	hand: ['Вашою кнопкою', 'Виконайте 6 цілей і переходьте далі, коли самі захочете.'],
	buy: ['За монети й вантажі', 'Цілі дають лише нагороди. За перехід платите монетами й вантажами, які привезли за цю епоху.'],
};
const STEPS = { isle: ['Острів', 'land-m'], game: ['Гра', 'coins2'], rail: ['Залізниця', 'rules-real'], team: ['Друзі', 'friends'] }, SHOWN = { m: 34, 100: 44, 250: 54, 500: 65, 1000: 76, 2500: 88, 5000: 100 };
const RAILS = { rules: 'rules', spin: 'spin', back: 'back', shed: 'shed' };

/** kit: {btn, esc, vista, modes, sizes, choice, land, gas, eco, rail}. */
export function makeCreate(kit) {
	const { btn, vista } = kit, C = { step: 'isle' };
	const shot = (act, pic, name, text, on, style = '') => `<button class="shot${on ? ' on' : ''}" data-act="${act}" aria-pressed="${!!on}"><i class="pic ${vista(pic)}"${style} aria-hidden="true"></i><b>${name}</b>${text ? `<span>${text}</span>` : ''}</button>`;
	const block = (name, cls, inner, note = '') => `<section class="pickers"><h3>${name}</h3><div class="shots ${cls}">${inner}</div>${note ? `<p class="muted">${note}</p>` : ''}</section>`;
	const from = (setup, k, cls, text) => block(kit.choice[k][0], cls, Object.entries(kit.choice[k][1]).map(([q, t]) => shot(`pick ${k}:${q}`, `${k}-${q}`, t, text ? text(q) : '', setup[k] === q)).join(''));
	const PAGES = {
		isle: s => (s.coop || s.mode === 'y' ? '' : block('Навчання', 'two', shot('pick lesson:y', 'lesson-y', 'З навчанням', 'Підкажемо крок за кроком: від першої станції до перших грошей. Пропустити можна будь-коли.', s.lesson === 'y') + shot('pick lesson:n', 'lesson-n', 'Без навчання', 'Одразу до гри. Якщо передумаєте, навчання є в меню.', s.lesson !== 'y')))
			+ block('Готові набори', 'five', Object.entries(SETS).map(([k, [n, t, pic, v]]) => shot('preset ' + k, pic, n, t, Object.keys(v).every(q => s[q] === v[q]))).join('') + shot('surprise', 'gift', 'Здивуй мене', 'Випадковий острів і правила.', false))
			+ from(s, 'land', 'three', q => kit.land[q])
			+ block('Розмір острова, клітинок уздовж боку', 'seven', kit.sizes.map(([q, t]) => shot('pick size:' + q, 'land-' + s.land, t, '', s.size === q, ` style="background-size:${SHOWN[q]}%"`)).join(''), kit.sizes.find(q => q[0] === s.size)[2])
			+ from(s, 'towns', 'three') + from(s, 'sites', 'three'),
		game: s => block('Режим гри', 'two', kit.modes.map(([q, t, text]) => shot('pick mode:' + q, 'mode-' + q, t, text, s.mode === q)).join(''))
			+ (s.mode === 'y' ? '' : block('Як починається нова епоха', 'three', Object.entries(NEXTS).map(([q, [t, text]]) => shot('pick next:' + q, 'next-' + q, t, text, s.next === q)).join('')) + from(s, 'eco', 'three', q => kit.eco[q].text)) + from(s, 'fuel', 'three', q => kit.gas[q]),
		rail: s => Object.entries(kit.rail).map(([k, [n, v, text]]) => block(n, 'two', Object.entries(v).map(([q, t]) => shot(`pick ${k}:${q}`, `${RAILS[k]}-${q}`, t, text[q], s[k] === q)).join(''))).join('') + (s.spin === 'n' && s.back === 'n' ? '<p class="care">Без розвороту й руху задки кожному маршруту потрібна петля на обох кінцях.</p>' : '') + '<p class="muted">Правила залізниці можна змінити й під час гри.</p>',
		team: s => kit.team(s),
	};
	/** place: повідомлення спільної гри, count: що видно на острові, stop: чому не можна створити, free: чи можна натискати. */
	C.html = (s, { note, count, stop, hint, free }) => {
		const steps = Object.keys(STEPS).filter(k => k !== 'team' || s.coop); if (!steps.includes(C.step)) C.step = 'isle'; const i = steps.indexOf(C.step), next = steps[i + 1], chip = (pic, t) => `<i class="pic ${vista(pic)}" title="${t}" role="img" aria-label="${t}"></i>`, name = (k, q) => kit.choice[k][1][q];
		return `<header class="top"><div class="row"><h2 class="grow">${s.coop ? 'Новий спільний острів' : 'Створити острів'}</h2>${btn(s.coop ? 'scene team' : 'scene main', '×').replace('<button', '<button aria-label="Назад"')}</div>${note}<label><span>Назва</span><input id="isle" maxlength="30" placeholder="${hint}" value="${kit.esc(s.name)}"></label></header>`
			+ `<nav class="stepper">${steps.map((k, n) => `<button data-act="step ${k}" class="${k === C.step ? 'on' : ''}"><i class="pic ${vista(STEPS[k][1])}" aria-hidden="true"></i><span>${n + 1}. ${STEPS[k][0]}</span></button>`).join('')}</nav>`
			+ `<div class="stage">${PAGES[C.step](s)}</div>${stop ? `<p class="poor">${stop}</p>` : ''}`
			+ `<footer class="foot"><div class="chosen">${chip('land-' + s.land, name('land', s.land))}${chip('towns-' + s.towns, name('towns', s.towns))}${chip('sites-' + s.sites, name('sites', s.sites))}${chip('mode-' + s.mode, kit.modes.find(q => q[0] === s.mode)[1])}${s.mode === 'y' ? '' : chip('eco-' + s.eco, name('eco', s.eco)) + chip('next-' + s.next, NEXTS[s.next][0])}<small>${count}</small></div><div class="wrap">${btn('reroll', 'Інший острів')}${next ? btn('step ' + next, 'Далі') : ''}${s.coop ? btn('cocreate', 'Створити й отримати код', 'main', !free) : btn('create', 'Почати гру', 'main', !free)}</div></footer>`;
	};
	C.preset = (s, k) => Object.assign(s, SETS[k][3]);
	/** Випадковий острів: великі розміри й творчий режим не випадають. */
	C.surprise = s => { const any = l => l[Math.random() * l.length | 0]; Object.assign(s, { mode: 'n', size: any(['m', '100', '250']), next: any(Object.keys(NEXTS)) }); for (const k in kit.choice) s[k] = any(Object.keys(kit.choice[k][1])); };
	return C;
}

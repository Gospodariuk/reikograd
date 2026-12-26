// Досягнення гравця: сто штук, від першого рейсу до каменю з Місяця. Рахуються з особистих лічильників (deeds.js) усіх островів гравця.
// Книга: {isles: {острів: {лічильник: значення}}, got: {номер: коли}}. З кожного острова береться найбільше бачене значення, тому дві копії книги легко зливаються.
import { CARGO } from './sim.js';
import { ERAS } from './ages.js';

export const TIERS = [['Легкі', '#c98a55'], ['Середні', '#8fa3bf'], ['Складні', '#f2ae1c'], ['Легендарні', '#8a5cf0']];
const num = n => Math.round(n).toLocaleString('uk-UA');
/** Як звучить завдання для кожного лічильника; n: скільки треба. */
const TEXT = {
	trips: n => `Завершіть рейсів із вантажем: ${n}`, rail: n => `Прокладіть клітинок колії: ${n}`, road: n => `Прокладіть клітинок дороги: ${n}`, stops: n => `Збудуйте станцій, зупинок або портів: ${n}`,
	'buy.train': n => `Купіть потягів: ${n}`, 'buy.car': n => `Купіть машин: ${n}`, 'buy.ship': n => `Купіть кораблів: ${n}`, 'buy.plane': n => `Купіть літаків: ${n}`, sum: n => `Заробіть монет на перевезеннях: ${n}`, yards: n => `Збудуйте або розширте депо, разів: ${n}`,
	signals: n => `Поставте світлофорів: ${n}`, ups: n => `Купіть покращень для станцій і заводів: ${n}`, homes: n => `Збудуйте будинків у містах: ${n}`, grown: n => `Привезіть містам стільки, щоб виросло осель: ${n}`, goals: n => `Виконайте завдань розвитку: ${n}`,
	service: n => `Збудуйте пожежних частин, відділків поліції чи лікарень: ${n}`, names: () => 'Дайте маршруту свою назву або колір', soil: n => `Змініть рельєф на стількох клітинках: ${n}`, fleet: n => `Нехай одночасно їздить вашого транспорту: ${n}`, kinds: n => `Перевезіть різних видів вантажу: ${n}`,
	ports: n => `Збудуйте портів: ${n}`, airports: n => `Збудуйте аеропортів: ${n}`, era: () => 'Дійдіть до цієї епохи', poles: n => `Поставте опор із дротами: ${n}`, far: n => `Довезіть вантаж одним рейсом на відстань, клітинок: ${n}`, best: n => `Отримайте монет за один рейс: ${n}`,
	help: n => `Допоможіть містам на викликах, разів: ${n}`, town: n => `Виростіть своїм вантажем місто до рівня: ${n}`, swaps: n => `Замініть транспорт на кращу модель, разів: ${n}`, isles: n => `Перевезіть по 100 одиниць вантажу на різних островах: ${n}`, team: n => `Перевезіть самі вантажу у спільній грі: ${n}`,
	'by.train': n => `Перевезіть потягами вантажу: ${n}`, 'by.car': n => `Перевезіть машинами вантажу: ${n}`, 'by.ship': n => `Перевезіть кораблями вантажу: ${n}`, 'by.plane': n => `Перевезіть літаками вантажу: ${n}`, lands: n => `Грайте на островах із різним рельєфом: ${n}`, ecos: n => `Грайте з різною економікою: ${n}`,
	gifts: n => `Подаруйте монети іншим гравцям, разів: ${n}`, money: n => `Майте одночасно у своїй касі монет: ${n}`, total: n => `Перевезіть усього вантажу: ${n}`, all: n => `Здобудьте досягнень: ${n}`,
};
/** Назва, лічильник, скільки треба, картинка: сцена зі scenes.js або «вид транспорту:модель:вантаж». Нові додавайте лише в кінець: номер запам'ятовується. */
const LIST = [
	// легкі
	['Перший рейс', 'trips', 1, 'loco:0'], ['Перші рейки', 'rail', 20, 'rails'], ['Сільська дорога', 'road', 20, 'road'], ['Чекаємо пасажирів', 'stops', 1, 'stop'], ['Машиніст', 'buy.train', 1, 'loco:1'],
	['За кермом', 'buy.car', 1, 'car:1:wood'], ['Перша тисяча', 'sum', 1000, 'coins1'], ['Дах для техніки', 'yards', 1, 'shed'], ['Вугільний дим', 'c.coal', 50, 'site-coalmine'], ['Запах хліба', 'c.food', 50, 'site-bakery'],
	['Свіжі дошки', 'c.planks', 50, 'site-sawmill'], ['Квиток, будь ласка', 'c.pax', 100, 'car:0:pax'], ['Лісоруб', 'c.wood', 100, 'site-lumber'], ['Золоте поле', 'c.grain', 100, 'site-farm'], ['Зелене світло', 'signals', 1, 'mast'],
	['Золоті руки', 'ups', 1, 'gear'], ['Нова хата', 'homes', 1, 'home'], ['Новосілля', 'grown', 5, 'town1'], ['Перша ціль', 'goals', 1, 'flag'], ['Завжди напоготові', 'service', 1, 'help'],
	['Художник', 'names', 1, 'paint'], ['Землекоп', 'soil', 50, 'earth'], ['Рейс за рейсом', 'trips', 50, 'car:3:coal'], ['Маленький автопарк', 'fleet', 5, 'car:2:pax'], ['Усього потроху', 'kinds', 5, 'cargo'],
	// середні
	['Капітан', 'buy.ship', 1, 'ship:0'], ['Пілот', 'buy.plane', 1, 'plane:0'], ['Портове місто', 'ports', 2, 'port'], ['Літній сезон', 'airports', 1, 'airport'], [ERAS[1].name, 'era', 1, 'site-oilwell'],
	[ERAS[2].name, 'era', 2, 'loco:2'], ['Справжній прибуток', 'sum', 20000, 'coins2'], ['Колійний майстер', 'rail', 500, 'shed-n'], ['Шляховик', 'road', 500, 'car:5:coal'], ['Диспетчер', 'fleet', 15, 'mode-n'],
	['Вугільний король', 'c.coal', 1000, 'loco:3'], ['Пекар', 'c.food', 1000, 'car:1:food'], ['Сталевар', 'c.steel', 500, 'site-steelworks'], ['Дитяча радість', 'c.toys', 300, 'site-toyfactory'], ['Чорне золото', 'c.oil', 1000, 'site-refinery'],
	['Пасажирська компанія', 'c.pax', 2000, 'car:4:pax'], ['Світло в домі', 'poles', 50, 'pole'], ['Далекий рейс', 'far', 60, 'ship:1:toys'], ['Вдалий рейс', 'best', 1000, 'chest'], ['Інженер', 'ups', 15, 'site-techworks'],
	['На виклик!', 'help', 5, 'hall'], ['Містечко росте', 'town', 3, 'town2'], ['Прощавай, старий друже', 'swaps', 5, 'loco:4'], ['Острів за островом', 'isles', 3, 'land-isles'], ['Друзі поруч', 'team', 100, 'friends'],
	// складні
	['Бетон і скло', 'c.panels', 500, 'site-panelworks'], ['Хімік', 'c.plastic', 500, 'site-plasticworks'], ['Аптекар', 'c.meds', 400, 'site-medworks'], ['Автомобіліст', 'c.autos', 400, 'site-autoworks'], [ERAS[3].name, 'era', 3, 'car:7:cement'],
	[ERAS[4].name, 'era', 4, 'ship:3'], [ERAS[5].name, 'era', 5, 'car:9:autos'], ['Сто тисяч', 'sum', 100000, 'eco-credit'], ['Залізна мережа', 'rail', 3000, 'station'], ['Дорожня мережа', 'road', 3000, 'car:6:pax'],
	['Транспортна компанія', 'fleet', 40, 'loco:5'], ['Морський вовк', 'by.ship', 3000, 'ship:2:toys'], ['Небесна пошта', 'by.plane', 3000, 'plane:3'], ['Залізничник', 'by.train', 10000, 'loco:6'], ['Далекобійник', 'by.car', 10000, 'car:9:tech'],
	['Велике місто', 'town', 5, 'town3'], ['Архітектор', 'homes', 50, 'mode-y'], ['Надійне плече', 'help', 25, 'site-power'], ['Знавець вантажів', 'kinds', 20, 'car:7:panels'], ['Цілеспрямований', 'goals', 40, 'loco:7'],
	['Мандрівник', 'lands', 4, 'land-peaks'], ['Економіст', 'ecos', 3, 'eco-market'], ['Тисяча рейсів', 'trips', 1000, 'plane:1'], ['Через увесь острів', 'far', 200, 'plane:2'], ['Щедре серце', 'gifts', 3, 'gift'],
	// легендарні
	[ERAS[6].name, 'era', 6, 'site-chipworks'], [ERAS[7].name, 'era', 7, 'loco:9'], [ERAS[8].name, 'era', 8, 'site-windfarm'], [ERAS[9].name, 'era', 9, 'site-spaceport'], ['Цифровий світ', 'c.computers', 1000, 'site-pcworks'],
	['Повелитель роботів', 'c.robots', 800, 'site-robotworks'], ['Мирний атом', 'c.atomfuel', 1500, 'site-atomplant'], ['Світла медицина', 'c.scanners', 600, 'site-scanworks'], ['Тиха дорога', 'c.ecar', 1000, 'site-ecarworks'], ['Сонячний край', 'c.solar', 1000, 'loco:10'],
	['На орбіту', 'c.sats', 800, 'plane:9'], ['Камінь з Місяця', 'c.moon', 500, 'plane:8'], ['Мільйонер', 'sum', 1000000, 'eco-calm'], ['Скарбниця', 'money', 500000, 'eco-hard'], ['Магнат', 'sum', 10000000, 'loco:8'],
	['Сотня на лінії', 'fleet', 100, 'ship:6:toys'], ['Перевізник століття', 'total', 100000, 'ship:5:toys'], ['Знайомий кожному', 'c.pax', 50000, 'plane:4'], ['Усі вантажі світу', 'kinds', Object.keys(CARGO).length, 'plane:5'], ['Навколо світу', 'rail', 20000, 'land-m'],
	['Майстер цілей', 'goals', 90, 'site-satworks'], ['Усі економіки', 'ecos', 6, 'eco-orders'], ['Усі краєвиди', 'lands', 6, 'land-volcano'], ['Десять тисяч рейсів', 'trips', 10000, 'loco:11'], ['Легенда Рейкограда', 'all', 99, 'cup'],
];
export const FEATS = LIST.map(([name, key, need, pic], i) => ({ i, name, key, need, pic, tier: Math.floor(i / 25), text: key.startsWith('c.') ? `Перевезіть вантаж «${CARGO[key.slice(2)].name}»: ${num(need)}` : TEXT[key](num(need)) }));
/** Лічильники, які не додаються між островами: береться найкраще. */
const BEST = new Set(['best', 'far', 'town', 'era', 'fleet', 'money']), MAX_ISLES = 60, ENOUGH = 100;
const cargo = d => { let n = 0; for (const k in d) if (k.startsWith('c.')) n += d[k]; return n; };
const fresh = () => ({ isles: {}, got: {} });
/** Читає книгу; пошкоджену замінює порожньою. */
export function readBook(text) { try { const b = JSON.parse(text); if (b && typeof b.isles === 'object' && typeof b.got === 'object') return b; } catch { /* порожня книга */ } return fresh(); }
const most = (a, b) => { const o = { ...a }; for (const k in b) if (!(o[k] >= b[k]) && b[k] !== 0) o[k] = b[k]; return o; };
/** Зливає дві копії книги з різних пристроїв. */
export function mergeBooks(a, b) {
	const x = readBook(a), y = readBook(b), gone = new Set([...(x.gone || []), ...(y.gone || [])]), out = fresh();
	for (const k of new Set([...Object.keys(x.isles), ...Object.keys(y.isles)])) if (!gone.has(k)) out.isles[k] = most(x.isles[k] || {}, y.isles[k] || {});
	for (const k of new Set([...Object.keys(x.got), ...Object.keys(y.got)])) out.got[k] = Math.min(x.got[k] || Infinity, y.got[k] || Infinity);
	if (gone.size) { out.gone = [...gone]; out.old = most(x.old || {}, y.old || {}); } return JSON.stringify(out);
}
/** Підсумок за всіма островами. */
export function totals(book) {
	const t = {}, lands = new Set(), ecos = new Set(); let isles = 0, team = 0;
	for (const d of [...Object.values(book.isles), book.old || {}]) for (const k in d) if (typeof d[k] === 'number') t[k] = BEST.has(k) ? Math.max(t[k] || 0, d[k]) : (t[k] || 0) + d[k];
	for (const d of Object.values(book.isles)) { const n = cargo(d); if (d.team) team += n; if (n < ENOUGH) continue; isles++; if (d.land) lands.add(d.land); if (d.eco) ecos.add(d.eco); }
	const o = book.old || {}; for (const k of o.lands || []) lands.add(k); for (const k of o.ecos || []) ecos.add(k);
	return { ...t, total: cargo(t), kinds: Object.keys(t).filter(k => k.startsWith('c.') && t[k] > 0).length, isles: isles + (o.isles || 0), team: team + (o.mates || 0), lands: lands.size, ecos: ecos.size, all: Object.keys(book.got).filter(k => +k < 99).length };
}
/** Найдавніші острови складаємо в один підсумок, щоб книга не росла без кінця. */
function fold(book) {
	const ids = Object.keys(book.isles); if (ids.length <= MAX_ISLES) return; const id = ids.reduce((a, b) => ((book.isles[a].at || 0) <= (book.isles[b].at || 0) ? a : b)), d = book.isles[id], o = book.old ||= {}, n = cargo(d);
	for (const k in d) if (typeof d[k] === 'number' && k !== 'at' && k !== 'team') o[k] = BEST.has(k) ? Math.max(o[k] || 0, d[k]) : (o[k] || 0) + d[k];
	if (d.team) o.mates = (o.mates || 0) + n; if (n >= ENOUGH) { o.isles = (o.isles || 0) + 1; o.lands = [...new Set([...(o.lands || []), d.land])]; o.ecos = [...new Set([...(o.ecos || []), d.eco])]; }
	delete book.isles[id]; (book.gone ||= []).push(id);
}
/** Записує в книгу те, що гравець уже зробив на острові id. Повертає щойно здобуті досягнення. Творчий режим не рахується. */
export function collect(book, id, sim) {
	if (!sim || sim.free || book.gone?.includes(id)) return []; const mine = sim.myDeeds(), p = sim.team ? sim.me : -1, was = book.isles[id] || {};
	const now = { fleet: sim.fleet().reduce((n, t) => n + (p < 0 || sim.whose(t) === p), 0) }; for (const k in mine) if (k !== 'ep') now[k] = Math.floor(mine[k]);
	if (!sim.team || sim.team.own) now.money = Math.max(0, Math.floor(sim.money - sim.loan)); if (!sim.team && !sim.era) now.goals = sim.goal;
	const d = book.isles[id] = most(was, now); d.land = sim.opts.land; d.eco = sim.opts.eco; if (sim.team) d.team = 1; d.at = Math.floor(Date.now() / 864e5); fold(book); return award(book);
}
/** Відмічає виконані досягнення й повертає нові. */
export function award(book, at = Date.now()) {
	const out = []; let t = totals(book); for (const f of FEATS) if (!book.got[f.i] && (t[f.key] || 0) >= f.need) { book.got[f.i] = at; out.push(f); t.all = Object.keys(book.got).filter(k => +k < 99).length; } return out;
}
/** Виконано, від 0 до 1. */
export const share = (f, t, got) => (got[f.i] ? 1 : Math.min(1, (t[f.key] || 0) / f.need));
/** Звання за кількістю здобутих досягнень. */
const RANKS = [[0, 'Новачок'], [5, 'Помічник машиніста'], [15, 'Машиніст'], [30, 'Начальник станції'], [50, 'Директор залізниці'], [75, 'Транспортний магнат'], [100, 'Легенда Рейкограда']];
export const rank = n => RANKS.filter(r => n >= r[0]).pop()[1], nextRank = n => RANKS.find(r => n < r[0]) || null;

const STAR = c => `<svg viewBox="0 0 24 24" class="star" aria-hidden="true"><path d="M12 1.800l3 6.500 7 .9-5.200 4.800 1.400 7L12 17.500 5.800 21l1.400-7L2 9.200l7-.9z" fill="${c}" stroke="#1f2b56" stroke-width="1.500" stroke-linejoin="round"/></svg>`;
/** Вікно профілю. kit: {btn, esc, fmt, picture, vista, store, box}. */
export function makeHall(kit) {
	const { btn, esc, fmt } = kit, H = { tab: 'feats', tier: -1 }; const face = pic => { const [a, m, c] = pic.split(':'); return m === undefined ? kit.vista(pic) : kit.picture(a, +m, c || '', true); };
	/** Одна картка досягнення. */
	const card = (f, t, got) => {
		const done = !!got[f.i], n = Math.min(f.need, t[f.key] || 0), [, color] = TIERS[f.tier], pct = done ? 100 : 100 * n / f.need;
		return `<article class="feat${done ? ' got' : ''}" style="--t:${color}"><div class="medal"><i class="pic ${face(f.pic)}" aria-hidden="true"></i>${done ? STAR('#ffc83d') : ''}</div><b>${f.name}</b><p>${f.text}</p>${done ? `<small class="good">Здобуто ${new Date(got[f.i]).toLocaleDateString('uk-UA')}</small>` : `<div class="bar"><i style="width:${pct}%"></i></div><small>${fmt(Math.floor(n))} із ${fmt(f.need)}</small>`}</article>`;
	};
	const feats = book => {
		const t = totals(book), got = book.got, near = FEATS.filter(f => !got[f.i] && share(f, t, got) > 0).sort((a, b) => share(b, t, got) - share(a, t, got) || a.i - b.i).slice(0, 3), list = FEATS.filter(f => H.tier < 0 || f.tier === H.tier);
		return `<div class="tiers">${btn('tier -1', `<span>Усі</span> <small>${Object.keys(got).length}/100</small>`, H.tier < 0 ? 'on' : '')}${TIERS.map(([n, c], i) => btn('tier ' + i, `<i style="background:${c}"></i><span>${n}</span> <small>${FEATS.filter(f => f.tier === i && got[f.i]).length}/25</small>`, H.tier === i ? 'on' : '')).join('')}</div>`
			+ (H.tier < 0 && near.length ? `<h3>Майже здобуто</h3><div class="feats">${near.map(f => card(f, t, got)).join('')}</div><h3>Усі досягнення</h3>` : '') + `<div class="feats">${list.map(f => card(f, t, got)).join('')}</div>`;
	};
	const me = book => {
		const t = totals(book), n = Object.keys(book.got).length, next = nextRank(n), row = (pic, name, v) => `<div class="fact"><i class="pic ${face(pic)}" aria-hidden="true"></i><div><b class="num">${fmt(v)}</b><span>${name}</span></div></div>`;
		return `<div class="facts">${row('cargo', 'Перевезено вантажу', t.total)}${row('coins2', 'Зароблено монет', t.sum || 0)}${row('loco:1', 'Рейсів із вантажем', t.trips || 0)}${row('rails', 'Клітинок колії', t.rail || 0)}${row('road', 'Клітинок дороги', t.road || 0)}${row('town2', 'Осель виросло', t.grown || 0)}${row('land-isles', 'Островів', t.isles)}${row('friends', 'Вантажу у спільній грі', t.team)}</div>`
			+ (next ? `<p>До звання «${next[1]}» лишилося досягнень: ${next[0] - n}.</p>` : '') + `<p class="muted">${kit.store.where === 'account' ? 'Прогрес зберігається у вашому акаунті.' : 'Прогрес зберігається в цьому браузері. Увійдіть через Google, щоб мати його на всіх пристроях.'}</p>`;
	};
	H.html = book => { const n = Object.keys(book.got).length; return `<section class="card" role="dialog" aria-label="Мій профіль"><header><div class="medal big" style="--t:${TIERS[Math.min(3, n / 25 | 0)][1]}"><i class="pic ${face('cup')}" aria-hidden="true"></i></div><div class="grow"><h2>${esc(kit.store.user?.name || 'Мій профіль')}</h2><span>${rank(n)}</span><div class="bar"><i style="width:${n}%"></i></div><small>Досягнень: ${n} із 100</small></div>${btn('unhall', '×').replace('<button', '<button aria-label="Закрити"')}</header><nav class="seg two">${btn('hall feats', 'Досягнення', H.tab === 'feats' ? 'on' : '')}${btn('hall me', 'Мій профіль', H.tab === 'me' ? 'on' : '')}</nav><div class="body">${H.tab === 'me' ? me(book) : feats(book)}<p class="muted">Рахується лише те, що зробили ви самі. У спільній грі вантажі, споруди й гроші інших гравців вам не додаються, а епоха зараховується, якщо ви самі возили в ній вантаж. Творчий режим не рахується.</p></div></section>`; };
	/** Картка вгорі екрана: щойно здобуте досягнення. */
	H.toast = f => `<div class="medal got" style="--t:${TIERS[f.tier][1]}"><i class="pic ${face(f.pic)}" aria-hidden="true"></i>${STAR('#ffc83d')}</div><div><small>Нове досягнення!</small><b>${f.name}</b><span>${f.text}</span></div>`;
	return H;
}

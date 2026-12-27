// Велике вікно заводу: огляд, статистика за рік і поради. Тут же щоденник заводу (s.book), який веде sim.js.
import { CARGO, SITES, MONTH, UPGRADES, UPGRADE_PRICE } from './sim.js';
import { partners, between, gives } from './chains.js';
import { trades, longOf } from './gates.js';

const ROWS = 12;
/** Щоденник: останні дванадцять місяців, перший поточний, у кожному [вироблено, вивезено, привезено, заробіток]. З'являється з першим перевезенням, тож у збереженні лише заводи, які працюють. */
export const factoryMethods = {
	/** Записує n у стовпець k щоденника. */
	jot(s, k, n) {
		if (s.kind === 'town' || !(n > 0) || (!s.book && !k)) return; const m = Math.floor(this.time / MONTH);
		if (!s.book || m - s.month > ROWS) { s.book = [[0, 0, 0, 0]]; s.month = m; } else if (s.month < m) this.leafOver(s, m);
		s.book[0][k] += n;
	},
	leafOver(s, m) { while (s.month < m) { s.book[0] = s.book[0].map(v => Math.round(v * 100) / 100); s.book.unshift([0, 0, 0, 0]); s.month++; } if (s.book.length > ROWS) s.book.length = ROWS; },
	/** Щоденник на цю мить, нічого не змінюючи: місяці без роботи порожні. */
	pagesOf(s) { if (!s.book) return []; const gap = Math.min(ROWS, Math.max(0, Math.floor(this.time / MONTH) - s.month)); return [...Array.from({ length: gap }, () => [0, 0, 0, 0]), ...s.book].slice(0, ROWS); },
	/** Скільки об'єкт робить за хвилину, коли нічого не бракує. */
	paceOf(s) { const k = SITES[s.kind]; return 60 * this.power(s) * (k.turn ? 1.1 : Object.values(k.make)[0] || 0) * (s.fed > 0 ? 2 : 1); },
};

/** Підсумок щоденника: {made, out, got, cash, months, part}. part: яку частку можливого завод зробив. */
export function yearOf(sim, s) {
	const l = sim.pagesOf(s), sum = [0, 1, 2, 3].map(k => l.reduce((n, r) => n + r[k], 0)), time = Math.max(0, l.length - 1) * MONTH + sim.time % MONTH, most = sim.paceOf(s) / 60 * time;
	return { made: sum[0], out: sum[1], got: sum[2], cash: sum[3], months: l.length, part: l.length > 1 && most ? Math.min(1, sum[0] / most) : null };
}
/** Маршрути об'єкта: {all, out: {вантаж: [транспорт]}, got: {вантаж: [транспорт]}}. */
export function flowsOf(sim, s) {
	const all = [], out = {}, got = {}, need = SITES[s.kind].take.concat(SITES[s.kind].boost || []);
	for (const r of sim.routes) {
		const here = r.stops.filter(i => { const st = sim.stop(i); return st && sim.serves(st).includes(s); }); if (!here.length) continue; const l = sim.riders(r); if (!l.length) continue; all.push(r);
		const far = r.stops.filter(i => !here.includes(i)).flatMap(i => sim.serves(sim.stop(i)));
		for (const t of l) { for (const c of sim.offers(s)) if (here.some(i => sim.wanted(t, i, s, c))) (out[c] ||= []).push(t); for (const c of need) if (sim.allow(t, c) && far.some(q => q !== s && sim.offers(q).includes(c))) (got[c] ||= []).push(t); }
	}
	return { all, out, got };
}
/** Стан роботи: 'works', 'full' склад повний, 'hungry' бракує сировини, 'dark' немає струму, 'idle' ніхто не возить, 'calm' електростанція без палива. */
export function stateOf(sim, s, f = flowsOf(sim, s)) {
	const k = SITES[s.kind], out = sim.offers(s);
	if (k.plant) return k.wind || s.charge > 0 ? 'works' : 'calm'; if (k.volt && !(s.volt > 0.3)) return 'dark'; if (out.length && !out.some(c => f.out[c])) return 'idle';
	if (k.turn && k.take.some(c => (s.stock[c] || 0) < 1)) return 'hungry'; return out.some(c => (s.stock[c] || 0) >= sim.capacity(s) * 0.97) ? 'full' : 'works';
}
/** Що дасть наступна сходинка покращення u: {u, price, gain: на скільки більше монет за рік, back: за скільки років окупиться}. */
export function worth(sim, s, u, y = yearOf(sim, s)) {
	const n = s.up[u], price = UPGRADE_PRICE[n]; if (price === undefined || !sim.upgrades(s).includes(u)) return null; const year = y.months > 2 ? y.cash * 12 / y.months : 0;
	const gain = Math.round(u === 'speed' ? year * 0.35 / (1 + 0.35 * n) : u === 'quality' ? year * 0.1 / (1 + 0.1 * n) : 0); return { u, price, gain, back: gain > 0 ? price / gain : 0 };
}
/** Поради для заводу від найважливішої: [{key, tone, ...}]. mine: чи транспорт належить гравцеві. */
export function advice(sim, s, mine = () => true) {
	const k = SITES[s.kind], f = flowsOf(sim, s), y = yearOf(sim, s), cap = sim.capacity(s), out = [], add = (key, tone, q = {}) => out.push({ key, tone, ...q }), own = l => (l || []).find(mine), net = sim.netOf(s), wire = !net && (!sim.era || sim.free || sim.knows('grid'));
	if (k.volt && !(s.volt > 0.3)) add('dark', 'bad', { net: !!net });
	if (k.plant) { if (!k.wind && !(s.charge > 20)) { const c = k.take.find(q => sim.trades(q) && partners(sim, s, q, false, 1)[0]); if (c) add('fuel', 'bad', { cargo: c, from: partners(sim, s, c, false, 1)[0], ride: own(f.got[c]) }); } if (!net) add('wires', 'plan'); else if (net.need > net.have && net.have > 0) add('weak', 'plan', { need: net.need, have: net.have }); }
	const spare = sim.offers(s).map(c => [c, (s.stock[c] || 0) / cap]);
	for (const [c, part] of spare) if (!f.out[c]) { const to = partners(sim, s, c, true, 1)[0]; if (to) add('lonely', 'bad', { cargo: c, to, far: between(s, to) }); } else if (part > 0.8) add('full', 'bad', { cargo: c, n: Math.floor(s.stock[c]), ride: own(f.out[c]) });
	if (k.turn) for (const c of k.take) if (sim.trades(c) && (s.stock[c] || 0) < 5) { const from = partners(sim, s, c, false, 1)[0]; if (from) add('hungry', 'bad', { cargo: c, from, far: between(s, from), ride: own(f.got[c]) }); }
	for (const c of k.take) if (sim.fresh(s, c) < 0.8) add('glut', 'bad', { cargo: c, part: sim.fresh(s, c) });
	const gates = sim.gatesAt(s).map(q => sim.bays(q)); if (sim.upgrades(s).includes('store') && s.up.store < 2 && gates.some(([n, of]) => n >= of)) add('bays', 'good', { price: UPGRADE_PRICE[s.up.store] });
	const starved = spare.length && spare.every(([c, part]) => f.out[c] && part < 0.35) && (!k.turn || k.take.every(c => (s.stock[c] || 0) > 20)); // вивезли б більше, якби завод устигав
	const best = [starved && worth(sim, s, 'speed', y), worth(sim, s, 'quality', y)].filter(q => q && q.gain > 0 && q.back < 6).sort((a, b) => a.back - b.back)[0]; if (best) add('grow', 'good', best); else if (starved && s.up.speed < 3) add('slow', 'good', { price: UPGRADE_PRICE[s.up.speed] });
	if (k.boost && sim.trades(k.boost) && !sim.shut({ kind: Object.keys(SITES).find(q => SITES[q].turn === k.boost) }) && !(s.fed > 0)) { const from = partners(sim, s, k.boost, false, 1)[0]; if (from) add('boost', 'good', { cargo: k.boost, from }); }
	if (!k.volt && !k.plant && wire && f.all.length) add('wire', 'plan');
	const next = sim.nextShape(s); if (next && !next[1]) add('tight', 'good', { shape: next[0] });
	if (s.level < 5 && !k.plant && f.all.length) add('level', 'plan', { left: Math.max(1, Math.ceil(160 * s.level - s.taken)), part: Math.min(1, s.taken / (160 * s.level)) });
	const rank = { bad: 0, good: 1, plan: 2 }; return out.map((q, i) => [q, i]).sort((a, b) => rank[a[0].tone] - rank[b[0].tone] || a[1] - b[1]).map(q => q[0]);
}

export function makeFactory(kit) {
	const { btn, esc, fmt, sum, ic, vista, steps } = kit, S = () => kit.sim(), W = { tab: 'main' }, TABS = { main: 'Огляд', stats: 'Статистика', tips: 'Поради' }, pct = v => Math.round(v * 100);
	const STATE = { works: ['Працює', 'ok'], full: ['Склад повний', 'bad'], hungry: ['Чекає на сировину', 'bad'], dark: ['Немає струму', 'bad'], idle: ['Звідси ніхто не возить', 'bad'], calm: ['Немає палива', 'bad'] };
	const mine = o => !S().team || S().whose(o) === S().me, tips = s => advice(S(), s, mine), low = t => t[0].toLowerCase() + t.slice(1), year = n => (n < 1 ? 'менше року' : `років: ${(Math.round(n * 10) / 10).toString().replace('.', ',')}`);
	const more = q => btn('dup ' + q.ride.id, `Додати ще одну: ${fmt(S().copyPrice(q.ride))}`, 'main', S().money < S().copyPrice(q.ride)), buy = (s, u) => btn(`up ${u}`, `Покращити за ${fmt(UPGRADE_PRICE[s.up[u]])}`, 'main', S().money < UPGRADE_PRICE[s.up[u]]), show = (a, b) => btn(`look ${a.id}:${b.id}`, 'Показати');
	const line = () => btn('tool line', 'Провести лінію');
	const say = (s, q) => ({
		dark: () => ['Потрібен струм', 'Без струму завод працює вчетверо повільніше. ' + (q.net ? 'Лінія є, але електростанції бракує палива або потужності.' : 'Проведіть лінію від електростанції.'), q.net ? '' : line()],
		fuel: () => ['Привезіть паливо', `Запасу майже немає, і міста лишаться без світла. Найближче: ${q.from.name}.`, q.ride ? more(q) : show(q.from, s), ic(q.cargo)],
		wires: () => ['Під\'єднайте споживачів', 'Проведіть лінію до міст і заводів: міста платять за струм, а заводи працюють швидше.', line()],
		weak: () => ['Мережі бракує струму', `Просять ${q.need.toFixed(0)}, а станції дають ${q.have.toFixed(0)}. Під\'єднайте ще одну електростанцію.`, ''],
		lonely: () => [`Нікому вивезти: ${CARGO[q.cargo].name}`, `Найближче купує ${q.to.name}, відстань у клітинках: ${q.far}. Прокладіть туди маршрут.`, show(s, q.to), ic(q.cargo)],
		full: () => ['Склад переповнений', `Чекає вантажу: ${fmt(q.n)}. Зайве не виробляється, тож додайте транспорт або візьміть місткіший.`, q.ride ? more(q) : '', ic(q.cargo)],
		hungry: () => [`Бракує сировини: ${CARGO[q.cargo].name}`, q.ride ? `Її вже возять, але замало. Найближче джерело: ${q.from.name}.` : `Без неї завод стоїть. Найближче джерело: ${q.from.name}, відстань у клітинках: ${q.far}.`, q.ride ? more(q) : show(q.from, s), ic(q.cargo)],
		glut: () => [`Забагато привозять: ${CARGO[q.cargo].name}`, `Тут платять на ${100 - pct(q.part)}% менше. Возіть частину в інше місце, і ціна повернеться.`, btn('hunt ' + q.cargo, 'Куди везти'), ic(q.cargo)],
		bays: () => ['Вантажівкам тісно', 'Усі місця у дворі зайняті. Більший склад додасть місць, і вантажитимуть швидше.', buy(s, 'store')],
		grow: () => [`Найвигідніше зараз: ${low(UPGRADES[q.u].name)}`, `Додасть приблизно ${fmt(q.gain)} на рік. Окупиться за такий час: ${year(q.back)}.`, buy(s, q.u)],
		slow: () => ['Завод не встигає', 'Транспорт вивозить усе, що є. Потужніші верстати дадуть більше вантажу.', buy(s, 'speed')],
		boost: () => [`Подвойте видобуток: ${CARGO[q.cargo].name}`, `Привезіть сюди цей вантаж, і виробництво зросте вдвічі. Найближче джерело: ${q.from.name}.`, show(q.from, s), ic(q.cargo)],
		tight: () => ['Заводу тісно', `Покращень уже досить для території ${q.shape[0]} на ${q.shape[1]}. Звільніть поруч рівну землю, і завод виросте сам.`, btn(`visit9 ${s.id}`, 'Показати')],
		wire: () => ['Струм пришвидшить роботу', 'З повним струмом завод працює в півтора раза швидше.', line()],
		level: () => [`До рівня ${s.level + 1} лишилося вивезти ${fmt(q.left)}`, `Кожен рівень додає 25% швидкості${SITES[s.kind].turn ? '' : ' і 40 місць на складі'}.`, ''],
	})[q.key]();
	const tip = (s, q) => { const [t, d, b, extra] = say(s, q); return `<article class="tip9 ${q.tone}">${kit.face[q.tone]}<div><b>${t}</b>${extra ? `<span class="what9">${extra}</span>` : ''}<p>${d}</p></div>${b}</article>`; };
	const card = (title, body, cls = '') => `<section class="card9 ${cls}">${title ? `<h3>${title}</h3>` : ''}${body}</section>`;
	const tile = (name, v, note, cls = '') => `<div class="tile9"><small>${name}</small><b class="${cls}">${v}</b><span>${note}</span></div>`;
	const mates = (s, c, out) => { const l = partners(S(), s, c, out); return `<div class="near8"><small>${out ? 'Куди везти' : 'Звідки брати'}</small>${l.map(q => `<button data-act="look ${out ? `${s.id}:${q.id}` : `${q.id}:${s.id}`}">${q.name}<b>${between(s, q)} кл</b></button>`).join('') || '<span class="muted">Поки ніде</span>'}</div>`; };
	const tank = (s, c, n, top, note, out) => `<div class="tank8"><div class="row">${ic(c)}<b class="grow">${CARGO[c].name[0].toUpperCase() + CARGO[c].name.slice(1)}</b>${note}<span class="num8">${top ? `${fmt(Math.floor(n))} / ${fmt(top)}` : ''}</span></div>${top ? `<u><i class="${out ? (n >= top * 0.8 ? 'minus' : '') : n < 5 ? 'minus' : ''}" style="width:${Math.min(100, 100 * n / top)}%"></i></u>` : ''}${mates(s, c, out)}</div>`;
	/** Рядок рецепта: сировина → товар. */
	const recipe = s => { const k = SITES[s.kind], out = S().offers(s); return `<div class="recipe8">${k.take.filter(kit.found).map(c => `<span title="${CARGO[c].name}">${ic(c)}<small>${CARGO[c].name}</small></span>`).join(`<i>${k.plant ? 'або' : '+'}</i>`)}${k.take.length ? '<i>→</i>' : ''}${k.plant ? `<span>${kit.bolt}<small>струм</small></span>` : out.map(c => `<span title="${CARGO[c].name}">${ic(c)}<small>${CARGO[c].name}</small></span>`).join('')}</div>`; };
	const now = (s, u, n) => ({ speed: () => (SITES[s.kind].plant ? `${Math.round(SITES[s.kind].plant * (1 + 0.35 * n) * (0.75 + 0.25 * s.level))}` : `${fmt(S().paceOf(s) * (1 + 0.35 * n) / (1 + 0.35 * s.up.speed))}/хв`), store: () => fmt(S().capacity(s) + 80 * (n - s.up.store)), quality: () => `+${10 * n}%` })[u]();
	const WHAT = { speed: 'Швидкість роботи', store: 'Місця на складі', quality: 'Доплата за вантаж' };
	const upgrades = s => S().upgrades(s).map(u => { const n = s.up[u], p = UPGRADE_PRICE[n]; return `<div class="up8"><div><b>${UPGRADES[u].name}</b><p class="muted">${WHAT[u]}: <b>${now(s, u, n)}</b>${p ? ` → <b class="good">${now(s, u, n + 1)}</b>` : ''}</p>${steps(n, 3)}</div>${p ? btn(`up ${u}`, fmt(p), 'main', S().money < p) : '<b class="done8">✓ готово</b>'}</div>`; }).join('');
	const land = s => { const n = S().nextShape(s), w = s.size, h = longOf(s), max = Math.max(w, h, n ? n[0][0] : 0, 3), [a, b] = n ? n[0] : [w, h], turn = (a < w || b < h) || (h > w && a !== b), W = turn ? b : a, H = turn ? a : b; return `<div class="land9"><svg viewBox="-0.1 -0.1 ${max + 0.2} ${max + 0.2}" aria-hidden="true">${Array.from({ length: W * H }, (_, i) => `<rect x="${i % W + 0.05}" y="${(i / W | 0) + 0.05}" width="0.9" height="0.9" rx="0.16" class="${i % W < w && (i / W | 0) < h ? 'on' : ''}"/>`).join('')}</svg><div><b>Територія ${Math.max(w, h)} на ${Math.min(w, h)}</b><p class="muted">${!n ? 'Найбільша для цього заводу' : n[1] ? `Виросте до ${a} на ${b}, лишилося покращень: ${n[1]}` : `Поруч тісно: для ${a} на ${b} потрібна вільна рівна земля`}</p></div></div>`; };
	function top(s) {
		const sim = S(), k = SITES[s.kind], st = STATE[stateOf(sim, s)], part = s.taken / (160 * s.level); return `<section class="hero8"><i class="pic ${vista('site-' + s.kind)}" aria-hidden="true"></i><div><div class="row"><span class="state8 ${st[1]}">${st[0]}</span>${s.volt > 0 ? `<span class="state8 volt">${kit.bolt}${pct(s.volt)}%</span>` : ''}${s.fed > 0 ? '<span class="state8 ok">×2</span>' : ''}</div>${recipe(s)}`
			+ (k.plant ? '' : `<div class="lvl8"><b>Рівень ${s.level} із 5</b><span class="muted">${s.level < 5 ? `до наступного вивезти ще ${fmt(Math.max(1, Math.ceil(160 * s.level - s.taken)))}` : 'найвищий'}</span></div><u><i style="width:${s.level < 5 ? 100 * Math.min(1, part) : 100}%"></i></u>`) + '</div></section>';
	}
	function tiles(s) {
		const sim = S(), y = yearOf(sim, s), k = SITES[s.kind], net = sim.netOf(s), first = k.plant ? tile('Потужність', Math.round(k.plant * sim.power(s)), net ? `мережа просить ${net.need.toFixed(0)}` : 'лінії ще немає') + (k.wind ? '' : tile('Запас палива', fmt(s.charge || 0), 'із 400', s.charge > 20 ? '' : 'poor')) + (k.wind ? '' : tile('Привезено за рік', fmt(y.got), 'одиниць палива'))
			: tile('Швидкість роботи', `${fmt(sim.paceOf(s))}/хв`, y.part === null ? 'коли всього вистачає' : `за рік працював на ${pct(y.part)}%`) + tile('Вироблено за рік', fmt(y.made), k.turn ? `привезено сировини: ${fmt(y.got)}` : 'одиниць вантажу') + tile('Вивезено за рік', fmt(y.out), y.made ? `${pct(Math.min(1, y.out / y.made))}% виробленого` : 'ще нічого');
		return `<div class="tiles9">${first}${tile('Заробіток за рік', sum(y.cash), 'на вантажах звідси й сюди', y.cash > 0 ? 'good' : '')}</div>`;
	}
	function main(s) {
		const sim = S(), k = SITES[s.kind], l = tips(s), cap = sim.capacity(s), near = [...sim.stations, ...sim.halts].filter(st => sim.serves(st).includes(s) && st.gate === undefined), routes = kit.routes(s);
		const goods = sim.offers(s).map(c => tank(s, c, s.stock[c] || 0, cap, kit.price(c), true)).join(''), raw = k.take.filter(kit.found).map(c => tank(s, c, k.turn ? s.stock[c] || 0 : 0, k.turn ? 300 + 80 * s.up.store : 0, kit.low(s, c), false)).join('');
		const boost = k.boost && kit.found(k.boost) ? card('Подвоєння видобутку', `<p>${s.fed > 0 ? `Працює вдвічі швидше, вистачить на ${Math.ceil(s.fed / 0.2 / MONTH)} міс.` : 'Привезіть цей вантаж сюди, і виробництво зросте вдвічі.'}</p>` + tank(s, k.boost, 0, 0, '', false)) : '', power = kit.power(s);
		return top(s) + tiles(s) + (l.length ? card('', tip(s, l[0]) + (l.length > 1 ? btn('plant tips', `Усі поради: ${l.length}`) : ''), 'first9') : '')
			+ `<div class="cols9"><div>${goods ? card('Готовий товар', goods) : ''}${raw ? card(k.plant ? 'Паливо' : 'Сировина', raw) : ''}${boost}${card(routes ? '' : 'Маршрути', routes || '<p class="muted">Звідси ще нічого не возять.</p>')}</div><div>${card('Покращення', land(s) + upgrades(s))}${trades(s) ? card('', kit.doors(s)) : ''}${power ? card('', power) : ''}${card('Станції поруч', near.length ? `<div class="wrap">${near.map(q => btn('station ' + q.id, esc(q.name))).join('')}</div>` : '<p class="muted">Потяги, кораблі й літаки сюди ще не доїдуть.</p>' + btn('tool station', 'Поставити станцію'))}${card('', `<div class="wrap foot8">${btn('seek ' + s.id, 'Показати на острові')}${btn('spinner ' + s.id, 'Повернути')}${kit.raze(s)}</div>`)}</div></div>`;
	}
	/** Стовпчики за місяцями: один показник, підпис найбільшого, решта підказкою. */
	function bars(title, rows, k, color, unit) {
		const l = Array.from({ length: ROWS }, (_, i) => rows[ROWS - 1 - i]?.[k]), top = Math.max(1, ...l.map(v => v || 0)), best = l.indexOf(top), all = l.reduce((n, v) => n + (v || 0), 0);
		return card(title, `<div class="sum8"><b>${unit(all)}</b><span class="muted">за рік</span></div><div class="bars8" role="img" aria-label="${title}">${l.map((v, i) => { const m = kit.month(S().time - (ROWS - 1 - i) * MONTH); return `<div title="${S().time >= (ROWS - 1 - i) * MONTH ? `${m}: ${fmt(v || 0)}` : ''}"><em>${i === best && v ? fmt(v) : ''}</em><i style="height:${v ? Math.max(2, 100 * v / top) : 0}%;background:${color}"></i><small>${S().time >= (ROWS - 1 - i) * MONTH ? m.slice(0, 3) : ''}</small></div>`; }).join('')}</div>`);
	}
	function stats(s) {
		const sim = S(), k = SITES[s.kind], rows = sim.pagesOf(s), y = yearOf(sim, s), parts = [['Рівень заводу', 0.75 + 0.25 * s.level], ...(sim.upgrades(s).includes('speed') ? [['Потужніші верстати', 1 + 0.35 * (s.up.speed || 0)]] : []), ...(k.plant ? [] : [['Струм', sim.juice(s)]]), ...(k.boost && kit.found(k.boost) ? [[CARGO[k.boost].name[0].toUpperCase() + CARGO[k.boost].name.slice(1), s.fed > 0 ? 2 : 1]] : [])], all = parts.reduce((n, q) => n * q[1], 1), times = v => '×' + (Math.round(v * 100) / 100).toString().replace('.', ',');
		return tiles(s) + (rows.length ? '' : card('', '<p><b>Статистики ще немає</b></p><p class="muted">Вона почнеться з першого перевезення звідси або сюди.</p>'))
			+ `<div class="pair8">${k.plant ? '' : bars('Вироблено', rows, 0, '#2b7fcf', fmt) + bars('Вивезено', rows, 1, '#1f8f6d', fmt)}${k.take.length || y.got ? bars('Привезено', rows, 2, '#c86a24', fmt) : ''}${bars('Заробіток', rows, 3, '#7a55d6', sum)}</div>`
			+ `<div class="cols9"><div>${card('Що впливає на швидкість', `<table class="year9 speed8">${parts.map(([n, v]) => `<tr><td>${n}</td><td><u><i class="${v < 1 ? 'minus' : ''}" style="width:${Math.min(100, 50 * v)}%"></i></u></td><td class="${v > 1 ? 'good' : v < 1 ? 'poor' : ''}">${times(v)}</td></tr>`).join('')}<tr class="all9"><td>Разом</td><td></td><td>${times(all)}</td></tr></table>`)}</div><div>${card('Доплата за якість', `<p class="big8 ${s.up.quality ? 'good' : ''}">+${10 * (s.up.quality || 0)}%</p><p class="muted">За кожен вантаж звідси й сюди.</p>`)}</div></div>`;
	}
	const guide = s => { const l = tips(s); return '<p class="muted">Поради рахуються зі складу, маршрутів і заробітку цього заводу та змінюються разом з ним.</p>' + (l.map(q => tip(s, q)).join('') || card('', '<p><b>Усе гаразд!</b></p><p class="muted">Завод працює на повну силу, вантаж не застоюється.</p>')); };
	W.html = s => {
		const n = tips(s).filter(q => q.tone !== 'plan').length; return `<header class="top9 top8"><i class="pic ${vista('site-' + s.kind)}" aria-hidden="true"></i><h2>${s.name}</h2><nav>${Object.entries(TABS).map(([k, t]) => `<button data-act="plant ${k}" class="${k === W.tab ? 'on' : ''}" aria-pressed="${k === W.tab}">${t}${k === 'tips' && n ? `<em>${n}</em>` : ''}</button>`).join('')}</nav><button data-act="close" class="x9" title="Закрити" aria-label="Закрити">${kit.cross}</button></header><div class="body9">${W.tab === 'stats' ? stats(s) : W.tab === 'tips' ? guide(s) : main(s)}</div>`;
	};
	return W;
}

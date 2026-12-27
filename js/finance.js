// Велике вікно фінансів: огляд року, графіки, поради для розвитку, валюта. Поради рахуємо з даних острова, самі вони нічого не змінюють.
import { CARGO, SITES, MONTH } from './sim.js';
import { partners, between, gives } from './chains.js';
import { NODES } from './tree.js';

const profit = y => y.income + y.prize - y.build - y.trains - y.upkeep - (y.fuel || 0);
/** Вантажі, які возить транспорт маршруту. */
const goods = list => [...new Set(list.flatMap(t => t.cars.map(w => w.cargo)))];
/** Місця, які обслуговують зупинки гравця. */
function reached(s, mine) { const out = new Set(); for (const st of [...s.stations, ...s.halts]) if (mine(st)) for (const q of s.serves(st)) out.add(q); return out; }

/** Поради гравцеві від найважливішої: [{key, tone, icon, ...}]. tone: 'bad' втрати, 'good' нагода, 'plan' напрямок. */
export function advise(s, me = null) {
	const mine = o => me === null || !s.team || s.whose(o) === me, out = [], routes = s.routes.filter(mine).map(r => ({ r, l: s.riders(r).filter(mine), b: s.balance(r) })).filter(q => q.l.length), rate = s.perMinute();
	if (!s.free && s.loan > 0 && s.money >= s.loan * 1.5) out.push({ key: 'debt', tone: 'good', sum: Math.min(s.loan, s.loan % 1000 || 1000), save: Math.round(s.loan * s.eco.rate) });
	if (!s.free && s.money < 0) out.push({ key: 'broke', tone: 'bad' });
	for (const q of routes.filter(q => q.b.bad).sort((a, b) => a.b.net - b.b.net).slice(0, 2)) out.push({ key: 'loss', tone: 'bad', route: q.r, net: q.b.net, fuel: q.b.fuel > q.b.income });
	const low = []; for (const q of routes) for (const i of q.r.stops) { const st = s.stop(i); if (st) for (const to of s.serves(st)) for (const c of goods(q.l)) if (s.takes(to, c)) { const k = s.fresh(to, c); if (k < 0.8 && !low.some(p => p.site === to && p.cargo === c)) low.push({ key: 'glut', tone: 'bad', site: to, cargo: c, part: k, route: q.r }); } }
	out.push(...low.sort((a, b) => a.part - b.part).slice(0, 2));
	const wait = routes.filter(q => q.b.net > 0).map(q => { // на маршруті, що заробляє, накопичився вантаж
		let best = null; for (const i of q.r.stops) { const st = s.stop(i); if (st) for (const a of s.serves(st)) for (const c of goods(q.l)) if (s.offers(a).includes(c) && (a.stock[c] || 0) > s.capacity(a) * 0.6 && (!best || a.stock[c] > best.n)) best = { site: a, cargo: c, n: Math.round(a.stock[c]) }; }
		return best && !low.some(p => p.route === q.r) && { key: 'more', tone: 'good', route: q.r, ride: q.l[0], price: s.copyPrice(q.l[0]), each: Math.round(q.b.net / q.l.length), ...best };
	}).filter(Boolean).sort((a, b) => b.each - a.each)[0]; if (wait) out.push(wait);
	const old = routes.map(q => ({ q, l: s.renewal(q.r).filter(p => mine(p[0])) })).filter(p => p.l.length && p.q.b.net > 0).sort((a, b) => b.q.b.net - a.q.b.net)[0]; if (old) out.push({ key: 'renew', tone: 'good', route: old.q.r, n: old.l.length, model: old.l[0][1].model.name, price: old.l.reduce((n, p) => n + p[1].price, 0) });
	if (s.grows()) {
		const ready = NODES.filter(q => s.stateOf(q) === 'ready').sort((a, b) => a.price - b.price)[0];
		if (ready) { const price = s.priceOf(ready), miss = price - s.money; out.push({ key: 'learn', tone: miss > 0 ? 'plan' : 'good', node: ready, price, miss: Math.max(0, miss), wait: miss > 0 && rate > 0 ? Math.ceil(miss / rate) : 0 }); }
		else { const near = NODES.filter(q => s.stateOf(q) === 'study').map(q => { const l = s.jobs(q), j = l.reduce((a, b) => (b[2] / b[3] < a[2] / a[3] ? b : a)); return { q, j, part: j[2] / j[3] }; }).sort((a, b) => b.part - a.part)[0]; if (near) out.push({ key: 'task', tone: 'plan', node: near.q, job: near.j, part: near.part }); }
	}
	const seen = reached(s, mine), idle = []; if (s.sites.length < 400) for (const a of s.sites) if (!a.dead && !a.veil && !seen.has(a) && !s.shut(a)) for (const c of s.offers(a)) if (c !== 'pax' && SITES[a.kind] && gives(a.kind, c) && (SITES[a.kind].take.length === 0 || (a.stock[c] || 0) > 5)) { const b = partners(s, a, c, true, 1)[0]; if (b) idle.push({ key: 'idle', tone: 'plan', from: a, to: b, cargo: c, far: between(a, b), score: CARGO[c].rate * s.demand(c) * (seen.has(b) ? 1.3 : 1) / (1 + Math.abs(between(a, b) - 25) / 40) }); }
	out.push(...idle.sort((a, b) => b.score - a.score).slice(0, 2));
	const hot = s.ordered(); if (hot) out.push({ key: 'hot', tone: 'good', cargo: hot });
	const y = s.lastYear && s.year.income < s.lastYear.income / 3 ? s.lastYear : s.year, part = y.income > 500 ? (y.fuel || 0) / y.income : 0; if (part > 0.33) out.push({ key: 'fuel', tone: 'bad', part });
	const rank = { bad: 0, good: 1, plan: 2 }; return out.map((q, i) => [q, i]).sort((a, b) => rank[a[0].tone] - rank[b[0].tone] || a[1] - b[1]).map(q => q[0]);
}

export function makeFinance(kit) {
	const { btn, esc, fmt, sum, signed, ic, svg } = kit, S = () => kit.sim(), F = {}, INK = '#1f2b56'; let memo = null;
	const pct = v => Math.round(v * 100);
	const FACE = {
		bad: svg(`<path d="M12 3l10 17.500H2z" fill="#ff8a7a" stroke="${INK}" stroke-width="1.700" stroke-linejoin="round"/><path d="M12 9.500v5" stroke="${INK}" stroke-width="2.300" stroke-linecap="round"/><circle cx="12" cy="17.500" r="1.300" fill="${INK}"/>`),
		good: svg(`<path d="M8.500 17.500h7v2.500a1.500 1.500 0 01-1.500 1.500h-4A1.500 1.500 0 018.500 20z" fill="#9aa9c8" stroke="${INK}" stroke-width="1.600"/><path d="M12 2.500a7 7 0 00-4 12.700l.5 2.300h7l.5-2.300A7 7 0 0012 2.500z" fill="#ffd34d" stroke="${INK}" stroke-width="1.700" stroke-linejoin="round"/>`),
		plan: svg(`<path d="M5 21.500V3" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/><path d="M5 4h13.500l-3 4.500 3 4.500H5z" fill="#6fb4ff" stroke="${INK}" stroke-width="1.700" stroke-linejoin="round"/>`),
	};
	/** Слова для поради: [заголовок, пояснення, кнопка]. */
	const say = q => ({
		broke: () => ['Гроші закінчилися', 'Візьміть кредит нижче або продайте збитковий транспорт, щоб не росли відсотки.', btn('ledge sum', 'До кредиту')],
		debt: () => ['Час повернути борг', `Грошей вистачає. Без боргу ви збережете ${fmt(q.save)} на рік.`, btn('loan -' + q.sum, `Повернути ${fmt(q.sum)}`, '', q.sum < 1000)],
		loss: () => [`Збитковий маршрут: ${esc(q.route.name)}`, `За рік він втратив ${fmt(-q.net)}. ` + (q.fuel ? 'Паливо дорожче за дохід: потрібен економніший транспорт або коротший шлях.' : 'Зменште кількість транспорту або змініть зупинки.'), btn('route ' + q.route.id, 'Відкрити')],
		glut: () => [`Забагато вантажу: ${CARGO[q.cargo].name}`, `${q.site.name} платить на ${100 - pct(q.part)}% менше. Везіть частину в інше місце, і ціна повернеться.`, btn('hunt ' + q.cargo, 'Куди везти')],
		more: () => [`Вантаж чекає: ${esc(q.route.name)}`, `${q.site.name}: накопичилося ${fmt(q.n)}. Кожен транспорт тут приносить ${fmt(q.each)} на рік.`, btn('dup ' + q.ride.id, `Додати ще одну: ${fmt(q.price)}`, 'main', S().money < q.price)],
		renew: () => [`Є кращий транспорт: ${esc(q.route.name)}`, `«${q.model}» швидший або місткіший. Можна замінити: ${q.n}.`, btn('upride ' + q.route.id, `Замінити за ${fmt(q.price)}`, '', S().money < q.price / q.n)],
		learn: () => (q.miss ? ['Назбирайте на відкриття', (q.wait ? `Бракує ${fmt(q.miss)}. За нинішнього прибутку це приблизно ${fmt(q.wait)} хв гри.` : `Бракує ${fmt(q.miss)}. Спершу зробіть прибуток додатним.`), btn('leaf ' + q.node.id, 'Показати в дереві'), kit.title(q.node)] : ['Можна відкрити нове', `Завдання виконано, грошей вистачає: ${fmt(q.price)}.`, btn('leaf ' + q.node.id, 'Показати в дереві', 'main'), kit.title(q.node)]),
		task: () => ['Найближче відкриття', `Завдання виконано на ${pct(q.part)}%: ${fmt(q.job[2])} із ${fmt(q.job[3])}.`, btn('leaf ' + q.node.id, 'Показати в дереві'), kit.title(q.node)],
		idle: () => [`Новий маршрут: ${q.from.name} → ${q.to.name}`, `Звідси ви ще не возите. Відстань у клітинках: ${q.far}.`, btn(`look ${q.from.id}:${q.to.id}`, 'Показати'), ic(q.cargo)],
		hot: () => [`Терміново потрібно: ${CARGO[q.cargo].name}`, 'За цей вантаж зараз платять утричі більше.', btn('hunt ' + q.cargo, 'Знайти'), ic(q.cargo)],
		fuel: () => ['Багато грошей іде на паливо', `Це ${pct(q.part)}% доходу. Допоможуть кращі дороги, повні рейси й нові моделі.`, btn('open routes', 'До маршрутів')],
	})[q.key]();
	F.tips = () => { const s = S(), t = performance.now(), key = `${s.routes.length},${s.fleet().length},${s.loan},${Math.sign(s.money)}`; if (!memo || memo.s !== s || memo.key !== key || t - memo.t > 3000) memo = { s, key, t, l: advise(s, s.team ? s.me : null) }; return memo.l; };
	const tip = q => { const [t, d, b, extra] = say(q); return `<article class="tip9 ${q.tone}">${FACE[q.tone]}<div><b>${t}</b>${extra ? `<span class="what9">${extra}</span>` : ''}<p>${d}</p></div>${b}</article>`; };
	const card = (title, body, cls = '') => `<section class="card9 ${cls}">${title ? `<h3>${title}</h3>` : ''}${body}</section>`;
	const tile = (name, v, note, cls = '') => `<div class="tile9"><small>${name}</small><b class="${cls}">${v}</b><span>${note}</span></div>`;
	/** Маршрути смужками: довжина показує прибуток відносно найбільшого. */
	function ranks(all, n) {
		const l = all.map(r => [r, S().balance(r).net]).sort((a, b) => b[1] - a[1] || a[0].id - b[0].id), show = l.length > n ? [...l.slice(0, n - 2), ...l.slice(-2)] : l, top = Math.max(1, ...show.map(q => Math.abs(q[1])));
		return show.map(([r, v]) => `<button class="rank9" data-act="route ${r.id}"><span><i style="background:${esc(r.color)}"></i>${esc(r.name)}</span><b class="${v < 0 ? 'poor' : 'good'}">${signed(v)}</b><u><i class="${v < 0 ? 'minus' : ''}" style="width:${Math.max(1, 100 * Math.abs(v) / top)}%"></i></u></button>`).join('');
	}
	F.sum = parts => {
		const s = S(), y = s.year, z = s.lastYear, rows = [['Перевезення', 'income', 1], ['Нагороди', 'prize', 1], ['Утримання', 'upkeep', -1], ['Паливо', 'fuel', -1], ['Новий транспорт', 'trains', -1], ['Будівництво', 'build', -1]], top = Math.max(1, ...rows.map(q => y[q[1]] || 0)), now = profit(y), rate = s.perMinute(), mine = s.routes.filter(r => !s.team || s.whose(r) === s.me), l = F.tips();
		const table = `<table class="year9"><tr><td></td><td></td><td class="muted">цей рік</td><td class="muted">минулий</td></tr>${rows.map(([n, k, d]) => `<tr><td>${n}</td><td><u><i class="${d < 0 ? 'minus' : ''}" style="width:${100 * (y[k] || 0) / top}%"></i></u></td><td>${fmt((y[k] || 0) * d)}</td><td class="muted">${z ? fmt((z[k] || 0) * d) : '–'}</td></tr>`).join('')}<tr class="all9"><td>Прибуток</td><td></td><td class="${now < 0 ? 'poor' : 'good'}">${sum(now)}</td><td class="muted">${z ? fmt(profit(z)) : '–'}</td></tr></table>`;
		const done = Object.entries(s.done).sort((a, b) => b[1] - a[1]), most = done[0]?.[1] || 1;
		return `<div class="tiles9">${tile('Гроші', s.free ? '∞' : sum(s.money), `${rate >= 0 ? '+' : ''}${sum(rate)}/хв`, s.money < 0 ? 'poor' : '')}${tile('Прибуток цього року', sum(now), z ? `минулого року ${fmt(profit(z))}` : 'перший рік', now < 0 ? 'poor' : 'good')}${tile('Транспорт', fmt(s.fleet().filter(t => !s.team || s.whose(t) === s.me).length), `маршрутів: ${mine.length}`)}${tile('Борг банку', sum(s.loan), `із ${fmt(s.eco.limit)}, ${pct(s.eco.rate)}% на рік`)}</div>`
			+ (l.length ? card('', tip(l[0]) + (l.length > 1 ? btn('ledge tips', `Усі поради: ${l.length}`) : ''), 'first9') : '')
			+ `<div class="cols9"><div>${card('Доходи й витрати', table)}${card('Маршрути за останній рік', mine.length ? ranks(mine, 7) : '<p class="muted">Маршрутів ще немає.</p>')}</div><div>${s.free ? '' : card('Кредит', parts.loan)}${card('Ціни на паливо', parts.fuel)}${s.free ? '' : card('', parts.market)}${card(`Перевезено всього: ${fmt(s.total)}`, `<div class="cargo9">${done.map(([c, n]) => `<div title="${CARGO[c].name}">${ic(c)}<u><i style="width:${Math.max(2, 100 * n / most)}%"></i></u><b>${fmt(n)}</b></div>`).join('') || '<p class="muted">Ще нічого.</p>'}</div>`)}</div></div>`;
	};
	F.all = () => { const l = F.tips(); return `<p class="muted">Поради рахуються з ваших маршрутів, цін і дерева розвитку та змінюються разом з островом.</p>` + (l.map(tip).join('') || card('', '<p><b>Усе гаразд!</b></p><p class="muted">Збитків немає, вантаж не застоюється. Будуйте далі.</p>')); };
	/** Скільки порад про втрати: число на вкладці. */
	F.face = FACE; F.count = () => F.tips().filter(q => q.tone !== 'plan').length;
	return F;
}

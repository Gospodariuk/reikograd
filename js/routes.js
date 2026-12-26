// Вкладка «Маршрути»: картки в сталому порядку, на кожній видно транспорт, дорогу й що можна покращити. Усе змінюють ті самі команди lift і renew.
import { RAILS } from './rails.js';
import { ROADS } from './roads.js';
import { CARGO } from './sim.js';

const KIND = { rail: ['Потяги', 'Колія', 'train'], road: ['Машини', 'Дорога', 'halt'], sea: ['Кораблі', '', 'ship'], air: ['Літаки', '', 'plane'] }, FACE = { train: 'loco', car: 'car', ship: 'ship', plane: 'plane' };
const SORT = { age: 'Як створено', name: 'За назвою', net: 'За прибутком' };

/** kit: {btn, esc, fmt, signed, ic, chip, sign, picture, vista, prefs, keep(), sim(), run(name, args, then), rev(), alarm(t), sure(), done(text)}. */
export function makeRoutes(kit) {
	const { btn, esc, fmt, picture, vista, prefs } = kit, R = { kind: 'all', up: false, who: 'me' }, S = () => kit.sim(), memo = new Map(); let order = null, shown = [], owner = null;
	const sort = () => (SORT[prefs.waysort] ? prefs.waysort : 'age'), mine = r => !S().team || S().whose(r) === S().me, may = r => mine(r) || S().team.touch === 'all';
	/** Шлях маршруту: {kind, all: види, now: найгірша ділянка, to, cost, cells, lost}. now відомий і тоді, коли покращувати нічого. */
	function wayOf(r, riders) {
		const rail = r.kind === 'rail'; if (!rail && r.kind !== 'road') return null; const s = S(), all = rail ? RAILS : ROADS, top = all.length - 1, open = all.map((k, i) => i).filter(i => !i || s.opened(all[i])), best = open[open.length - 1], plan = k => (rail ? s.planLift(r.stops, k) : s.planPave(r.stops, k));
		const lost = riders.some(t => t.state === 'lost') || (rail ? !s.circuit(r.stops) : !s.routeLines(r).length), rest = plan(top).cells, kinds = rail ? s.railKind : s.roadKind; let now = top; for (const c of rest) now = Math.min(now, kinds[c]);
		const ways = open.filter(k => k > now).map(k => ({ k, ...plan(k) })).filter(p => p.cells.length); return { rail, all, now, best, lost, ways };
	}
	/** Усе про маршрут для картки. Довгі підрахунки шляху повторюємо лише тоді, коли змінився острів. */
	function look(r) {
		const s = S(), t = performance.now(), riders = s.riders(r), key = [kit.rev(), r.stops.join(), riders.length, [RAILS, ROADS].map(a => a.filter(k => s.opened(k)).length).join(), riders.some(q => q.state === 'lost')].join('|'); let m = memo.get(r.id);
		if (!m || m.sim !== s || m.key !== key || t - m.at > 15000) { m = { sim: s, key, at: t, way: wayOf(r, riders) }; memo.set(r.id, m); }
		const fresh = may(r) ? s.renewal(r) : [], groups = new Map(); for (const q of riders) { const [all, f] = s.models(q), g = groups.get(q[f]); if (g) g.n++; else groups.set(q[f], { n: 1, k: q[f], t: q, model: all[q[f]] }); }
		return { r, riders, way: m.way, fresh, more: fresh.reduce((n, q) => n + q[1].price, 0), groups: [...groups.values()].sort((a, b) => b.n - a.n || a.k - b.k), balance: s.balance(r) };
	}
	/** Найкращий шлях, на який вистачає грошей; якщо не вистачає на жоден, найдешевший. */
	const aim = (q, left = S().money) => { const w = q.way; if (!w || w.lost || !w.ways.length || !may(q.r)) return null; return [...w.ways].reverse().find(p => p.cost <= left) || w.ways[0]; };
	const face = (kind, k, t) => { const l = S().models(t)[0][k]; return picture(FACE[kind], k, kind === 'train' ? '' : l.bus || l.pax ? 'pax' : t.cars?.[0]?.cargo || 'coal', true); };
	const pic = (cls, text = '') => `<i class="pic ${cls}" aria-hidden="true">${text}</i>`, dots = (n, of) => `<span class="dots5">${Array.from({ length: of }, (_, i) => `<i class="${i <= n ? 'f' : ''}"></i>`).join('')}</span>`;
	const chip = (act, cap, name, price, off) => `<button class="gain" data-act="${act}" title="${cap}: ${name}"${off ? ' disabled' : ''}><span>${name}</span><b>${price}</b></button>`;
	/** Тонкий рядок кнопок: покращити шлях, транспорт, усе разом або додати ще одну машину. Коли покращувати нічого, лишається тільки остання. */
	function chips(q, copy = true) {
		const s = S(), out = [], w = q.way, p = aim(q), money = s.money, [many, path] = KIND[q.r.kind], g = q.groups[0];
		if (p) out.push(chip(`uplift ${q.r.id}`, path, w.all[p.k].name, fmt(p.cost), money < p.cost));
		if (q.fresh.length) { const o = q.fresh[0][1]; out.push(chip(`upride ${q.r.id}`, many, o.model.name + (q.fresh.length > 1 ? ` ×${q.fresh.length}` : ''), fmt(q.more), money < Math.min(...q.fresh.map(f => f[1].price)))); }
		if (p && q.fresh.length) { const sum = q.more + (aim(q, money - q.more) || p).cost; out.push(chip(`upboth ${q.r.id}`, 'Разом', 'Усе', fmt(sum), money < sum)); }
		if (copy && q.riders.length > 1 && may(q.r)) { // продаємо останню куплену машину найчисленнішої моделі, ту саму, яку додає +1
			const [, f] = s.models(g.t), t = q.riders.filter(o => s.kindOf(o) === s.kindOf(g.t) && o[f] === g.k && may(o)).sort((a, b) => b.id - a.id)[0]; if (t) out.push(chip(`fewer ${t.id}`, 'Продати одну', '−1', '+' + fmt(s.worth(t)), false).replace('"gain"', '"gain less5"'));
		}
		if (copy && g && may(q.r)) { const c = s.copyPrice(g.t); out.push(chip(`dup ${g.t.id}`, 'Ще один', '+1', fmt(c), money < c).replace('"gain"', '"gain plus5"')); }
		if (copy && may(q.r)) out.push(kit.bin(`forget ${q.r.id}`, 'Видалити маршрут', q.riders.reduce((n, t) => n + s.worth(t), 0)));
		return out.length ? `<div class="gains">${out.join('')}</div>` : '';
	}
	/** Де маршрут найбільше втрачає через надлишок: {s, c, k: частка ціни}. */
	function glut(q) {
		const s = S(), goods = new Set(q.riders.flatMap(t => t.cars.map(w => w.cargo))); let out = null;
		for (const i of q.r.stops) { const st = s.stop(i); if (st) for (const to of s.serves(st)) for (const c of goods) if (s.takes(to, c)) { const k = s.fresh(to, c); if (k < (out ? out.k : 0.95)) out = { s: to, c, k }; } } return out;
	}
	const ready = q => !!aim(q) || q.fresh.length > 0;
	function card(q) {
		const s = S(), r = q.r, b = q.balance, n = q.riders.length, g = q.groups[0], bad = q.riders.map(kit.alarm).find(Boolean), goods = [...new Set(q.riders.flatMap(t => t.cars.map(w => w.cargo)))].slice(0, 4);
		const low = glut(q), why = bad ? bad.brief : q.way?.lost ? 'Немає шляху' : b.bad && n ? 'збитковий' : '';
		return `<article class="way5${b.bad && n ? ' loss' : ''}" style="--way:${esc(r.color)}"><button class="top5" data-act="route ${r.id}">${g ? pic(face(s.kindOf(g.t), g.k, g.t), n > 1 ? `<u>×${n}</u>` : '') : pic('empty5')}<div class="grow"><b>${R.who === 'all' ? kit.chip(r) : ''}${esc(r.name)}</b>${why ? `<span class="poor">${why}</span>` : `<span><small>${q.groups.length ? g.model.name : 'Ніхто не їздить'}</small> ${goods.map(kit.ic).join('')}${low ? `<em title="Забагато: ${CARGO[low.c].name}, ${low.s.name}">−${Math.round(100 - low.k * 100)}%</em>` : ''}</span>`}</div><b class="net5 ${b.net < 0 ? 'poor' : 'good'}">${kit.signed(b.net)}</b></button>${chips(q)}</article>`;
	}
	/** Порядок не залежить від грошей на ходу: за прибутком сортуємо лише коли відкрили вкладку або натиснули кнопку. */
	function sorted(list) {
		const how = sort(), at = new Map(); if (how === 'name') return list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }) || a.id - b.id); if (how === 'age') return list.sort((a, b) => a.id - b.id);
		if (!order || owner !== S().seed) { owner = S().seed; order = [...S().routes].sort((a, b) => S().balance(b).net - S().balance(a).net || a.id - b.id).map(r => r.id); } order.forEach((i, k) => at.set(i, k)); return list.sort((a, b) => (at.get(a.id) ?? 1e9) - (at.get(b.id) ?? 1e9) || a.id - b.id);
	}
	R.html = () => {
		const s = S(), team = s.team && s.team.players.filter(Boolean).length > 1, ours = s.routes.filter(r => !team || R.who === 'all' || mine(r)), kinds = Object.keys(KIND).filter(k => ours.some(r => r.kind === k)); if (R.kind !== 'all' && !kinds.includes(R.kind)) R.kind = 'all';
		if (!s.routes.length) return '<p>Маршрут з\'явиться сам, коли ви запустите перший потяг або машину. Тут його можна назвати, пофарбувати й покращити.</p>';
		const cards = sorted(ours.filter(r => R.kind === 'all' || r.kind === R.kind)).map(look), can = cards.filter(ready); if (R.up && !can.length) R.up = false; shown = (R.up ? can : cards).filter(ready);
		const sum = shown.reduce((n, q) => n + q.more + (aim(q, 1e12)?.cost || 0), 0) , chips = [['all', 'Усі', ours.length], ...(kinds.length > 1 ? kinds.map(k => [k, KIND[k][0], ours.filter(r => r.kind === k).length]) : [])];
		return `<div class="picks5">${team ? btn('ways who:' + (R.who === 'all' ? 'me' : 'all'), R.who === 'all' ? 'Усі гравці' : 'Лише мої', 'on') : ''}${chips.length > 1 ? chips.map(([k, n, c]) => btn('ways kind:' + k, `${n} <small>${c}</small>`, R.kind === k ? 'on' : '')).join('') : ''}${can.length ? btn('ways up', `Можна покращити <small>${can.length}</small>`, R.up ? 'on' : '') : ''}</div>`
			+ (ours.length > 2 ? `<div class="picks5 sort5" role="group" aria-label="Порядок">${Object.entries(SORT).map(([k, n]) => btn('ways sort:' + k, n, sort() === k ? 'on' : '')).join('')}</div>` : '')
			+ (R.up ? can : cards).map(card).join('')
			+ (shown.length > 1 ? btn('upevery', kit.sure() === 'upevery' ? 'Точно покращити все?' : `Покращити всі показані: ${fmt(sum)}`, 'main', s.money < Math.min(...shown.flatMap(q => [aim(q, 0)?.cost ?? 1e12, ...q.fresh.map(f => f[1].price)]))) : '') + (ours.length ? '' : '<p>У вас ще немає маршрутів.</p>');
	};
	/** Картки маршрутів, які возять щось до місця place або від нього. */
	R.at = place => {
		const s = S(), l = s.routes.filter(r => r.stops.some(i => { const st = s.stop(i); return st && s.serves(st).includes(place); })).sort((a, b) => mine(b) - mine(a) || a.id - b.id); if (!l.length) return '';
		const was = R.who; R.who = s.team ? 'all' : 'me'; const html = l.map(r => card(look(r))).join(''); R.who = was; return `<p><b>Маршрути звідси й сюди: ${l.length}</b></p>${html}`;
	};
	/** Покращення на сторінці одного маршруту: плитки й усі інші види шляху. */
	R.panel = r => {
		const q = look(r), s = S(), w = q.way, p = aim(q); if (!q.riders.length && !w) return '';
		const low = glut(q); return chips(q, false) + (low ? `<p class="low5">Забагато: ${CARGO[low.c].name}, ${low.s.name}. Ціна −${Math.round(100 - low.k * 100)}%</p>` : '') + (w && !w.lost ? `<div class="level5"><span>${KIND[r.kind][1]}: ${w.all[w.now].name}</span>${dots(w.now, w.all.length)}</div>` : '') + (w && !w.lost && may(r) ? w.ways.filter(o => o.k !== p?.k).map(o => btn(`lift ${r.id}:${o.k}`, `${w.all[o.k].full}, до ${Math.round(w.all[o.k].speed * 40)}&nbsp;км/год: ${fmt(o.cost)}`, '', s.money < o.cost)).join('') : '');
	};
	/** Зупинки поблизу, які справді можна додати до маршруту: туди є шлях. Перелік оновлюємо раз на секунду. */
	let near5 = null;
	R.open = r => { const s = S(), key = r.id + ':' + r.stops, now = performance.now(); if (near5?.s === s && near5.key === key && now - near5.at < 1000) return near5.list; near5 = { s, key, at: now, list: r.stops.length < 6 ? s.spare(r).slice(0, 14).filter(st => { const l = s.withStop(r.stops, st.id); return l && !s.noStops(r, l); }) : [] }; return near5.list; };
	/** Зупинки маршруту: переставити, прибрати, додати. pick: чи показуємо, які можна додати. */
	R.stops = (r, pick) => {
		const s = S(), n = r.stops.length, own = may(r), free = own && pick ? R.open(r).slice(0, 8) : [];
		return `<div class="halts5">${r.stops.map((i, k) => `<div class="row"><span class="dot">${k + 1}</span><button class="plain grow" data-act="station ${i}">${s.stop(i)?.name || ''}</button>${own && n > 2 ? `${k ? btn(`shift ${r.id}:${k}`, '↑').replace('<button', '<button title="Вище" aria-label="Вище"') : ''}${btn(`unstop ${r.id}:${k}`, '×').replace('<button', '<button title="Прибрати" aria-label="Прибрати"')}` : ''}</div>`).join('')}${own ? pick ? `<p class="muted">${free.length ? 'Натисніть на зупинку на острові або виберіть тут:' : 'Поблизу немає інших зупинок, до яких є шлях. Спершу з\'єднайте їх із маршрутом.'}</p>${free.map(st => btn(`addstop ${r.id}:${st.id}`, `+ ${st.name}`)).join('')}${btn('picking 0', 'Готово', 'main')}` : n < 6 ? btn('picking ' + r.id, '+ Додати зупинку') : '' : ''}</div>`;
	};
	R.fresh = () => { order = null; };
	R.set = v => { const [k, q] = v.split(':'); if (k === 'sort') { prefs.waysort = q; order = null; kit.keep(); } else if (k === 'up') R.up = !R.up; else R[k] = q; };
	/** Покращує маршрут i: 'way' шлях, 'ride' транспорт, 'both' усе. Спершу транспорт, щоб нові дроти не змінили показаної ціни. */
	R.raise = (i, what) => {
		const r = S().route(+i); if (!r) return 0; const q = look(r), p = aim(q, what === 'both' ? S().money - q.more : S().money), jobs = []; if (what !== 'way' && q.fresh.length) jobs.push(['renew', [r.id]]); if (what !== 'ride' && p && (what !== 'both' || p.cost <= S().money - q.more)) jobs.push(['lift', [r.stops, p.k]]);
		for (const [n, a] of jobs) kit.run(n, a, got => { if (got) kit.done(n, n === 'lift' ? got : null, r); }); return jobs.length;
	};
	/** Покращує всі показані маршрути по черзі, доки вистачає грошей. */
	R.every = () => { for (const q of [...shown]) { if (q.fresh.length) R.raise(q.r.id, 'ride'); if (aim(q)) R.raise(q.r.id, 'way'); } };
	return R;
}

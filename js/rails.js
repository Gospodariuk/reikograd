// Залізниця: одноколійні лінії у восьми напрямках, стрілки, станції з кількох колій, сигнали, депо й рух потягів.
// Методи додаються до класу Sim у кінці sim.js.
//
// Рух: потяг їде лише ділянками, які забронював. Бронь двох видів:
//  - тверда: клітинки під потягом і до наступного сигналу, туди не заїде ніхто інший;
//  - м'яка: далі до вихідного сигналу або зупинки, туди не можна виїхати назустріч, а їхати слідом можна.
// Тому на одній колії потяги не зустрічаються лоб у лоб, а стоять там, де можна розминутися.
import { N, DX, DZ, DECK, PRICE, DOZER, LOCOS, WAGON_CAP, Heap, id, cx, cz, mid, trainLength, resample } from './sim.js';
import { Exact as Math } from './exact.js';
import { crosses } from './roads.js';

const ANG = [0, 2, 4, 6, 1, 3, 5, 7]; // біти 0-3: північ, схід, південь, захід; 4-7: північний схід, південний схід, південний захід, північний захід
export const opp8 = d => (d < 4 ? (d + 2) & 3 : 4 + ((d + 2) & 3));
/** Кут повороту між курсами у восьмих частках кола: 0 прямо, 1 плавно, 2 круто, 4 назад. */
export const bend = (h, d) => { const k = (ANG[d] - ANG[h] + 8) & 7; return Math.min(k, 8 - k); };
export const bitsOf = m => { const out = []; for (let d = 0; d < 8; d++) if (m >> d & 1) out.push(d); return out; };
/** Точка колії в клітинці c: заїзд курсом h, виїзд курсом d, t 0..1, зсув праворуч off. */
export function railPoint(c, h, d, t, off = 0) {
	const x = cx(c), z = cz(c), u = 1 - t, ax = DX[h] / 2, az = DZ[h] / 2, bx = DX[d] / 2, bz = DZ[d] / 2, l = Math.hypot(u * ax + t * bx, u * az + t * bz) || 1;
	return [x - u * u * ax + t * t * bx - (u * az + t * bz) / l * off, z - u * u * az + t * t * bz + (u * ax + t * bx) / l * off];
}

export const TRACKS = 8, LENGTHS = [3, 4, 5, 6, 7, 8, 9];
/** Скільки вагонів стає біля платформи завдовжки len клітинок так, щоб хвіст не лишився на перегоні. */
export const wagonsAt = len => { let n = 1; while (trainLength(n + 1) <= len - STOP + 1e-6) n++; return n; };
export const LOOKS = { mast: { name: 'Щогловий', price: 80 }, dwarf: { name: 'Карликовий', price: 40 } };
/** Правила залізниці: значення для островів до версії 1.9. Нові острови отримують вибір гравця. */
export const RULES = { rules: ['easy', 'real'], spin: ['y', 'n'], back: ['y', 'n'], shed: ['n', 'y'], sharp: ['n', 'y'], wreck: ['y', 'n'] }; // sharp: повороти на перехрестях навхрест, лишилися тільки там, де на них тримається старий маршрут
/** Види колії. speed: найбільша швидкість, way: ціна клітинки під час пошуку шляху. Електровози їздять лише там, де є дроти. */
export const RAILS = [
	{ name: 'Звичайна', full: 'Звичайна колія', price: 20, speed: 2.2, way: 1 },
	{ name: 'Швидкісна', full: 'Швидкісна колія', price: 45, speed: 3, way: 0.85, age: 1 },
	{ name: 'З дротами', full: 'Швидкісна колія з дротами', price: 75, speed: 4.8, way: 0.8, age: 2 },
	{ name: 'Експресна', full: 'Високошвидкісна колія', price: 130, speed: 6, way: 0.75, age: 6, need: 18000 },
	{ name: 'Магнітна', full: 'Магнітна колія', price: 240, speed: 8, way: 0.7, age: 9, need: 60000 },
];
const BACK = 1000; // задки або з розворотом їдемо лише тоді, коли вперед дороги немає зовсім
const STOP = 0.2, PUSH = [0.55, 0.7, 0.85], EXTRA_TRACK = 120, LONGER = 40;

export const railMethods = {
	real() { return this.opts.rules === 'real'; },
	dir8(a, b) { const x = cx(b) - cx(a), z = cz(b) - cz(a); for (let d = 0; d < 8; d++) if (DX[d] === x && DZ[d] === z) return d; return -1; },
	/** Чи може потяг у клітинці c повернути з курсу h на курс d. */
	joins(c, h, d) {
		const b = bend(h, d); if (b < 2) return true; if (b > 2 || h > 3 || d > 3) return false;
		return this.opts.sharp === 'y' || !((this.rail[c] >> h & 1) && (this.rail[c] >> opp8(d) & 1)); // на перехресті двох прямих колій не повертають
	},
	/** Звичайна колія без стрілок, станцій і переїздів: [два напрямки] або null. */
	plainRail(c) { if (c < 0 || this.stationAt[c] || this.shedAt[c] || this.hasRoad(c)) return null; const b = bitsOf(this.rail[c]); return b.length === 2 && this.joins(c, opp8(b[0]), b[1]) ? b : null; },

	// --- Прокладання ------------------------------------------------------------------
	canLink(a, d) {
		const b = this.next(a, d); if (b < 0 || this.siteAt[a] >= 0 || this.siteAt[b] >= 0) return -1;
		for (const [c, e] of [[a, d], [b, opp8(d)]]) {
			if (this.haltAt[c] || this.depotAt[c] || !(d < 4 ? crosses(this.road, c, d) : !this.road[c])) return -1;
			const ax = this.axisOf(c); if (ax >= 0 && (d > 3 || ax !== (d & 1))) return -1;
			if (this.shedAt[c] && this.shed(this.shedAt[c]).dir !== e) return -1;
			if (this.signalOn(c) && !(this.rail[c] >> e & 1)) return -1; // стрілку під сигналом не ставимо
		}
		if (d > 3) {
			const p = id(cx(a) + DX[d], cz(a)), q = id(cx(a), cz(a) + DZ[d]);
			for (const k of [p, q]) if (this.siteAt[k] >= 0 || this.haltAt[k] || this.depotAt[k] || this.shedAt[k] || this.stationAt[k]) return -1;
			if (this.rail[p] >> this.dir8(p, q) & 1) return -1; // дві навскісні не перетинаються
		}
		return Math.abs(Math.max(DECK, this.H[a]) - Math.max(DECK, this.H[b])) > (d > 3 ? 0.62 : 0.5) ? -1 : b;
	},
	/** Ціна приєднання до наявної колії в клітинці c, коли новий шматок виходить курсом d. */
	merge(c, d) {
		const m = this.rail[c]; if (!m || m >> d & 1) return 0; let best = 9;
		for (const p of bitsOf(m)) { const b = bend(opp8(p), d); if (b < 2) best = Math.min(best, b); else if (b === 2 && d < 4 && p < 4) best = Math.min(best, 2); }
		return best < 2 ? 0 : best === 2 ? 8 : -1;
	},
	/** Найдешевший шлях нової колії, плавний, де можна: {cells, cost} або null. */
	planRail(a, b, kind = 0) {
		const shut = c => this.siteAt[c] >= 0 || (this.road[c] && !this.rail[c]);
		if (a === b || a < 0 || b < 0 || shut(a) || shut(b)) return null;
		const best = new Map(), from = new Map(), heap = new Heap(), far = c => Math.hypot(cx(c) - cx(b), cz(c) - cz(b)), first = a * 16 + 8;
		best.set(first, 0); heap.push(0, [first, 0]);
		for (let n = 0; heap.size && n < 250000; n++) {
			const [, [k, g]] = heap.pop(), c = k >> 4, h = k & 15; if (g > best.get(k)) continue;
			if (c === b) { const cells = [c]; let q = k; while (from.has(q)) { q = from.get(q); cells.push(q >> 4); } cells.reverse(); this.snap(cells); this.snap(cells.reverse()); cells.reverse(); return { cells, cost: this.railCost(cells, kind) }; }
			for (let d = 0; d < 8; d++) {
				const turn = h === 8 ? 0 : bend(h, d); if (turn > 2 || (turn === 2 && (h > 3 || d > 3))) continue;
				const e = this.canLink(c, d); if (e < 0) continue;
				let w = this.rail[c] >> d & 1 ? 0.75 : (d > 3 ? 1.42 : 1) + (this.H[e] < 0 ? 3 : 0) + (this.tree[e] ? 0.1 : 0);
				w += Math.abs(Math.max(DECK, this.H[c]) - Math.max(DECK, this.H[e])) * 4 + [0, 0.35, 7][turn];
				if (h === 8) { const j = this.merge(c, d); if (j < 0) continue; w += j; }
				if (e === b) { const j = this.merge(e, opp8(d)); if (j < 0) continue; w += j; }
				const q = e * 16 + d; if (g + w < (best.get(q) ?? 1e9)) { best.set(q, g + w); from.set(q, k); heap.push(g + w + far(e) * 0.3, [q, g + w]); }
			}
		}
		return null;
	},
	/** Тупик чи кінець платформи просто попереду курсом d: його клітинка або -1. */
	facing(c, d) { const e = this.canLink(c, d); return e >= 0 && this.rail[e] === 1 << d ? e : -1; },
	/** Нова колія, що впирається просто в тупик або станцію, з'єднується з нею сама. */
	snap(cells) { const n = cells.length, c = cells[n - 1]; if (n < 2 || this.rail[c]) return; const e = this.facing(c, this.dir8(cells[n - 2], c)); if (e >= 0 && !cells.includes(e)) cells.push(e); },
	/** Стелить колію виду kind; кращу не псує. Викликати до link. */
	gauge(cells, kind) { for (const c of cells) this.railKind[c] = this.rail[c] ? Math.max(this.railKind[c], kind) : kind; },
	wires(t) { return !!LOCOS[t.model].wire; },
	/** Чи проїде клітинкою електровоз: дроти є або це депо. */
	live(c) { return this.railKind[c] >= 2 || this.shedAt[c] > 0; },
	/** Чи пройде електровоз увесь маршрут під дротами. */
	wired(stops) { const k = 'wire:' + stops.join(); if (!this.turnMemo.has(k)) this.turnMemo.set(k, !!this.circuit(stops, true)); return this.turnMemo.get(k); },
	/** Усі клітинки маршруту, гірші за kind, разом із запасними платформами та виїздом із депо: {cells, cost}. */
	planLift(stops, kind) {
		const memo = `lift:${stops.join()}:${kind}`, had = this.turnMemo.get(memo); if (had) return had;
		const st = stops.map(i => this.station(i)), all = new Set(), ride = this.circuit(stops), take = r => { for (const [c] of r.steps) all.add(c); };
		if (ride) for (const steps of ride.legs) take({ steps });
		if (ride) st.forEach((q, i) => {
			const to = st[(i + 1) % st.length]; for (const c of q.cells) all.add(c);
			for (const tr of q.tracks) { const w = this.railWay((q.axis ? [1, 3] : [0, 2]).flatMap(h => this.gates(tr, h).filter(g => g[1] === h)), to, null, true), best = Math.min(...w.map(r => r.cost)); for (const r of w) if (r.cost <= best * 1.3 + 8) take(r); }
		});
		if (ride) { const out = this.sheds.map(q => [q, this.rail[q.cell] && this.railWay([[this.next(q.cell, q.dir), q.dir, 0]], st[0])[0]]).filter(q => q[1]).sort((a, b) => a[1].cost - b[1].cost); out.forEach(([q, r], i) => { if (!i || this.trains.some(t => t.shed === q.id && t.stops.join() === stops.join())) take(r); }); }
		const cells = [...all].filter(c => this.railKind[c] < kind && !this.shedAt[c]), p = { cells, cost: cells.reduce((s, c) => s + RAILS[kind].price - RAILS[this.railKind[c]].price, 0) }; this.turnMemo.set(memo, p); return p;
	},
	buildLift(stops, kind) { const p = this.planLift(stops, kind); if (!p.cells.length || !this.pay(p.cost, 'build')) return false; this.gauge(p.cells, kind); this.touch(p.cells); return p.cells; },
	railCost(cells, kind = 0) {
		let sum = 0;
		cells.forEach((c, i) => {
			if (this.rail[c] && this.railKind[c] < kind) sum += RAILS[kind].price - RAILS[this.railKind[c]].price;
			if (!this.rail[c]) sum += RAILS[kind].price + (this.H[c] < 0.1 ? PRICE.bridge : 0) + (this.tree[c] ? PRICE.tree : 0);
			else if (i && !(this.rail[cells[i - 1]] >> this.dir8(cells[i - 1], c) & 1)) sum += 5;
		});
		return sum;
	},
	link(a, b) { const d = this.dir8(a, b); this.sign(a); this.sign(b); this.rail[a] |= 1 << d; this.rail[b] |= 1 << opp8(d); this.tree[a] = this.tree[b] = 0; },
	/** Сигнали й стрілки напрямку зникають разом зі своєю колією. */
	trimRails() {
		const n = this.signals.length; this.signals = this.signals.filter(q => { const b = this.plainRail(q.cell); return b && b.includes(q.side); });
		for (const [c, d] of this.ways) if (!(this.rail[c] >> d & 1) || bitsOf(this.rail[c]).length !== 2) this.ways.delete(c);
		this.indexSignals(); if (n !== this.signals.length) this.listen('station', null);
	},
	touch(cells) { this.trimRails(); this.listen('rail', cells); this.reroute(); this.seaChanged(); },
	/** Чи стоїть потяг на цих клітинках. */
	trainOn(cells) { return this.trains.find(t => t.path && t.state !== 'depot' && this.body(t).some(q => cells.includes(q[0]))); },

	// --- Станції ------------------------------------------------------------------------
	lastOf(tr, h) { return h === 1 || h === 2 ? tr[tr.length - 1] : tr[0]; },
	/** Колія станції довжиною len з клітинкою c усередині. Поруч зі станцією стає її ще однією колією: join. */
	planStation(c, axis, len = 3, kind = 0) {
		const e = axis ? 1 : 2, bad = ~((1 << e) | (1 << opp8(e))) & 255, lo = -((len - 1) >> 1);
		const cells = Array.from({ length: len }, (_, i) => { const x = cx(c) + DX[e] * (lo + i), z = cz(c) + DZ[e] * (lo + i); return x < 1 || z < 1 || x >= N - 1 || z >= N - 1 ? -1 : id(x, z); });
		let why = ''; const top = cells[0], end = cells[cells.length - 1];
		if (cells.some(k => k < 0 || this.siteAt[k] >= 0 || this.hasRoad(k) || this.shedAt[k])) why = 'Тут зайнято';
		else if (cells.some(k => this.stationAt[k])) why = 'Тут уже є станція';
		else if (cells.some(k => [axis ? 0 : 1, axis ? 2 : 3].some(d => { const b = this.next(k, d); return b >= 0 && (this.shedAt[b] || this.depotAt[b]); }))) why = 'Поруч депо: платформі не вистачить місця';
		else if (cells.some(k => this.H[k] < 0.25)) why = 'Станцію не можна ставити на воді';
		else if (Math.abs(this.H[top] - this.H[end]) > 0.4 || cells.some(k => Math.abs(this.H[k] - this.H[c]) > 0.25)) why = 'Занадто стрімкий схил';
		else if (cells.some(k => this.rail[k] & bad)) why = 'Колія тут повертає';
		else if (cells.some(k => this.signalOn(k))) why = 'Тут стоїть світлофор';
		let join = null;
		if (!why) for (const s of [axis ? 0 : 1, axis ? 2 : 3]) {
			const near = cells.map(k => this.next(k, s)), st = near.map(k => k >= 0 && this.stationAt[k] && this.station(this.stationAt[k])).find(q => q && q.axis === axis); if (!st || join) continue;
			if (near.filter(k => k >= 0 && this.stationAt[k] === st.id).length < 2 || near.some((k, i) => k >= 0 && this.stationAt[k] === st.id && Math.abs(this.H[k] - this.H[cells[i]]) > 0.4)) continue;
			if (st.tracks.length >= TRACKS) why = `На станції вже ${TRACKS} колій`; else join = st;
		}
		const all = join ? [...join.cells, ...cells] : cells, sites = why ? [] : this.near(all);
		return { cells, sites, join, why, cost: (join ? EXTRA_TRACK : PRICE.station) + LONGER * (len - 3) + cells.reduce((s, k) => s + (k < 0 ? 0 : !this.rail[k] ? RAILS[kind].price : Math.max(0, RAILS[kind].price - RAILS[this.railKind[k]].price)), 0) };
	},
	/** Рівний майданчик під станцію: cells і вільна смуга довкола на висоті level, щоб ні колія, ні платформа не йшли схилом. ok: чи витримають сусідні колії. */
	levelPad(cells, level) {
		const own = new Set(cells), next = new Map(), high = k => Math.max(DECK, next.get(k) ?? this.H[k]), steep = (k, d) => { const b = this.next(k, d); return b >= 0 && Math.abs(high(k) - high(b)) > (d > 3 ? 0.62 : 0.5); }; for (const k of cells) next.set(k, level);
		const used = k => this.siteAt[k] >= 0 || this.hasRoad(k) || this.haltAt[k] || this.depotAt[k] || this.shedAt[k] || this.stationAt[k];
		for (const c of cells) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
			const x = cx(c) + u, z = cz(c) + v, k = id(x, z); if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1 || own.has(k) || next.has(k) || used(k) || this.H[k] < 0.25) continue; next.set(k, level);
			let bad = bitsOf(this.rail[k]).some(d => steep(k, d)); // не створюємо урвищ біля чужих споруд і колій
			for (let b = -1; b <= 1 && !bad; b++) for (let a = -1; a <= 1 && !bad; a++) { const e = id(x + a, z + b); if (!own.has(e) && (used(e) || this.rail[e]) && Math.abs(high(e) - level) > Math.max(0.6, Math.abs(high(e) - Math.max(DECK, this.H[k])))) bad = true; } if (bad) next.delete(k);
		}
		const list = [...next].filter(([k, h]) => Math.abs(this.H[k] - h) > 0.004); return { list, ok: cells.every(k => !bitsOf(this.rail[k]).some(d => steep(k, d))), cost: list.reduce((n, [k, h]) => n + Math.ceil(Math.abs(this.H[k] - h) * DOZER.soil), 0) };
	},
	/** Станції до версії 5.3.1 могли стояти на схилі: вирівнюємо їх один раз під час відкриття збереження. Аеропортам до версії 6.0.1 бракувало рівної смужки довкола. */
	levelOld() {
		for (const st of this.stations) if (!st.flat) { st.flat = 1; const cells = st.tracks.flat(), p = this.levelPad(cells, this.levelOf(cells)); if (p.ok) for (const [k, h] of p.list) this.H[k] = h; }
		for (const st of this.halts) if (st.air && !st.flat) { st.flat = 1; for (const [k, h] of this.levelPad(st.cells, this.levelOf(st.cells)).list) this.H[k] = h; }
	},
	levelOf(cells) { return Math.round(Math.max(DECK, cells.reduce((n, k) => n + this.H[k], 0) / cells.length) * 100) / 100; },
	/** Кілька паралельних колій одразу з рівним майданчиком. */
	planTracks(c, axis, len = 3, kind = 0, count = 1) {
		const p = this.planRows(c, axis, len, kind, count); if (p.why) return { ...p, soil: [] }; const level = p.join ? this.levelOf(p.join.cells) : this.levelOf(p.cells), pad = this.levelPad(p.cells, level);
		return pad.ok ? { ...p, level, soil: pad.list, cost: p.cost + pad.cost } : { ...p, soil: [], sites: [], why: 'Занадто стрімкий схил' };
	},
	/** Кілька паралельних колій одразу, клітинка c на середній. Одна колія: те саме, що planStation. */
	planRows(c, axis, len = 3, kind = 0, count = 1) {
		if (!(count > 1)) { const p = this.planStation(c, axis, len, kind); return { ...p, tracks: [p.cells] }; } count = Math.min(count, TRACKS);
		const s = axis ? 2 : 1, rows = []; let k = c; for (let i = (count - 1) >> 1; i > 0 && k >= 0; i--) k = this.next(k, opp8(s)); for (let i = 0; i < count; i++) { rows.push(k); if (k >= 0) k = this.next(k, s); }
		const list = rows.map(q => (q < 0 ? { cells: [-1], cost: 0, why: 'Тут зайнято' } : this.planStation(q, axis, len, kind))), join = list.map(p => p.join).find(Boolean) || null; let why = list.map(p => p.why).find(Boolean) || '';
		if (!why && list.some((p, i) => i && p.cells.some((e, j) => Math.abs(this.H[e] - this.H[list[i - 1].cells[j]]) > 0.4))) why = 'Занадто стрімкий схил';
		if (!why && join && join.tracks.length + count > TRACKS) why = `На станції може бути не більше ніж ${TRACKS} колій`;
		const cells = list.flatMap(p => p.cells), cost = list.reduce((n, p) => n + p.cost - (p.join ? EXTRA_TRACK : PRICE.station), 0) + (join ? EXTRA_TRACK : PRICE.station) + EXTRA_TRACK * (count - 1);
		return { cells, tracks: list.map(p => p.cells), sites: why ? [] : this.near(join ? [...join.cells, ...cells] : cells), join, why, cost };
	},
	/** Найбільше вагонів для маршруту: щоб потяг уміщався на кожній його станції. */
	fit(stops) { let n = 99; for (const i of stops) { const st = this.station(i); if (st) n = Math.min(n, wagonsAt(Math.max(...st.tracks.map(t => t.length)))); } return n; },
	buildStation(c, axis, len = 3, kind = 0, count = 1) {
		const p = this.planTracks(c, axis, len, kind, count); if (p.why || !this.pay(p.cost, 'build')) return null; let st = p.join; this.gauge(p.cells, kind); for (const [k, h] of p.soil) this.H[k] = h;
		if (st) { st.tracks.push(...p.tracks); st.tracks.sort((a, b) => (axis ? cz(a[0]) - cz(b[0]) : cx(a[0]) - cx(b[0]))); st.cells = st.tracks.flat(); } else {
			const base = p.sites[0] ? p.sites[0].name : 'Роз\'їзд', same = this.stations.filter(s => s.base === base).length;
			st = { id: this.nextId++, base, name: same ? `${base} ${same + 1}` : base, cells: p.cells, tracks: p.tracks, axis, flat: 1, up: { speed: 0, pack: 0, reach: 0 } }; this.stations.push(st);
		}
		for (const t of p.tracks) for (let i = 1; i < t.length; i++) this.link(t[i - 1], t[i]);
		for (const k of p.cells) { this.stationAt[k] = st.id; this.tree[k] = 0; }
		const near = [...p.cells];
		for (const t of p.tracks) for (const [k, h] of [[t[0], axis ? 3 : 0], [t[t.length - 1], axis ? 1 : 2]]) if (!(this.rail[k] >> h & 1)) { const e = this.facing(k, h); if (e >= 0) { this.link(k, e); near.push(e); } }
		if (p.soil.length) this.listen('soil', p.soil.map(q => q[0])); this.listen('station', st); this.touch(near); return st;
	},
	/** Знести станційну колію під клітинкою c, а з останньою колією і станцію. */
	removeTrack(c) {
		const st = this.station(this.stationAt[c]), tr = st.tracks.find(q => q.includes(c)), last = st.tracks.length === 1;
		if (last && this.trains.some(t => t.stops.includes(st.id))) { this.listen('note', 'Станцією користується потяг. Спершу продайте його'); return false; }
		if (this.trainOn(tr)) { this.listen('note', 'На цій колії стоїть потяг'); return false; }
		if (!this.pay(DOZER.station, 'build')) return false;
		for (const k of tr) this.stationAt[k] = 0;
		if (last) { this.stations = this.stations.filter(s => s !== st); this.forgetStop(st.id); } else { st.tracks = st.tracks.filter(q => q !== tr); st.cells = st.tracks.flat(); }
		this.listen('station', null); this.touch(tr); return true;
	},
	removeRail(c) {
		if (this.trainOn([c])) { this.listen('note', 'Тут стоїть потяг'); return false; }
		if (!this.pay(DOZER.rail, 'build')) return false; const cells = [c];
		for (const d of bitsOf(this.rail[c])) { const e = this.next(c, d); this.rail[e] &= ~(1 << opp8(d)); cells.push(e); }
		this.rail[c] = this.railKind[c] = 0; this.touch(cells); return true;
	},

	// --- Депо потягів --------------------------------------------------------------------
	shed(i) { return this.sheds.find(q => q.id === i); },
	/** Чи йде повз ріг клітинки c навскісна колія: стіни й ворота стояли б на рейках. */
	tight(c) { return [0, 2].some(a => [1, 3].some(b => { const p = this.next(c, a), q = this.next(c, b); return p >= 0 && q >= 0 && (this.rail[p] >> this.dir8(p, q) & 1) > 0; })); },
	/** Чи виходить на клітинку c довгий бік станційної колії: там платформа. */
	platformBy(c) { return [0, 1, 2, 3].some(d => { const k = this.next(c, d), st = k >= 0 && this.stationAt[k] && this.station(this.stationAt[k]); return !!st && (d & 1) === (st.axis ? 0 : 1); }); },
	planShed(c, dir) {
		let why = ''; if (this.platformBy(c) && !this.stationAt[c]) why = 'Тут платформа станції. Поставте депо далі, біля звичайної колії'; else if (this.tight(c)) why = 'Занадто близько до навскісної колії. Поставте депо за клітинку далі або біля прямої колії'; else if (this.siteAt[c] >= 0 || this.rail[c] || this.hasRoad(c) || this.shedAt[c]) why = 'Тут зайнято'; else if (this.H[c] < 0.25) why = 'Депо не можна ставити на воді';
		const fit = d => { const b = this.next(c, d); if (why || b < 0 || !this.rail[b] || this.canLink(c, d) < 0) return -1; const j = this.merge(b, opp8(d)); return j < 0 ? -1 : j; };
		const list = [0, 1, 2, 3].map(k => (dir + k) & 3).map(d => [d, fit(d)]).filter(q => q[1] >= 0).sort((a, b) => a[1] - b[1]), to = list[0];
		return { cells: [c], dir: to ? to[0] : dir, linked: !!to, cost: PRICE.shed, why };
	},
	buildShed(c, dir) {
		const p = this.planShed(c, dir); if (p.why || !this.pay(p.cost, 'build')) return null;
		const q = { id: this.nextId++, name: `Депо потягів ${this.sheds.length + 1}`, cell: c, dir: p.dir }; this.sheds.push(q); this.shedAt[c] = q.id; this.tree[c] = 0;
		this.railKind[c] = p.linked ? this.railKind[this.next(c, p.dir)] : 0; if (p.linked) this.link(c, this.next(c, p.dir)); this.listen('station', q); this.touch(p.linked ? [c, this.next(c, p.dir)] : [c]); return q;
	},
	removeShed(c) {
		const i = this.shedAt[c]; if (this.trains.some(t => t.shed === i && (t.home || t.state === 'depot'))) { this.listen('note', 'У депо стоїть або їде потяг. Спершу випустіть його'); return false; }
		if (this.trainOn([c])) { this.listen('note', 'З депо саме виїжджає потяг'); return false; } if (!this.pay(DOZER.depot, 'build')) return false;
		this.sheds = this.sheds.filter(q => q.id !== i); this.shedAt[c] = 0; for (const t of this.trains) if (t.shed === i) t.shed = 0; const cells = [c];
		for (const d of bitsOf(this.rail[c])) { const e = this.next(c, d); this.rail[e] &= ~(1 << opp8(d)); cells.push(e); } this.rail[c] = 0; this.listen('station', null); this.touch(cells); return true;
	},

	// --- Світлофори й напрямок --------------------------------------------------------------
	/** side: звідки під'їжджає потяг, якому світить сигнал; both: світить в обидва боки. */
	indexSignals() {
		this.sigMap = new Map(); this.sigCell = new Map(); this.turnMemo = new Map(); const was = this.oneWay || new Map(), out = q => bitsOf(this.rail[q.cell]).find(d => d !== q.side);
		for (const q of this.signals) { this.sigCell.set(q.cell, q); this.sigMap.set(q.cell * 8 + opp8(q.side), q); if (q.both) { const o = out(q); if (o !== undefined) this.sigMap.set(q.cell * 8 + opp8(o), q); } }
		this.roles = new Map(); for (const k of this.sigMap.keys()) this.roles.set(k, this.role(k >> 3, k & 7));
		this.oneWay = new Map(); // самотній сигнал дозволяє рух лише туди, кому він світить; зустрічний на тому ж перегоні знімає заборону
		for (const q of this.signals) if (!q.both) { const o = out(q); if (o !== undefined && !this.answered(q, o)) this.oneWay.set(q.cell, o); }
		const news = [...new Set([...was.keys(), ...this.oneWay.keys()])].filter(c => was.get(c) !== this.oneWay.get(c)); if (news.length) this.listen('rail', news);
	},
	/** Роль світлофора для потяга курсом h: 'exit' одразу за платформою, 'entry' перед стрілками станції, інакше ділить лінію. */
	role(c, h) {
		let k = c, g = opp8(h); for (let i = 0; i < 2; i++) { k = this.next(k, g); if (k < 0) break; if (this.stationAt[k]) return 'exit'; const b = bitsOf(this.rail[k]), e = b.find(q => q !== opp8(g)); if (b.length !== 2 || e === undefined) break; g = e; }
		const out = bitsOf(this.rail[c]).find(d => d !== opp8(h)), seen = new Set(), todo = out === undefined ? [] : [[this.next(c, out), out, 0]];
		for (let i = 0; i < todo.length && i < 400; i++) {
			const [q, w, split] = todo[i], key = q * 16 + w * 2 + split; if (q < 0 || seen.has(key) || this.shedAt[q] || Math.abs(cx(q) - cx(c)) + Math.abs(cz(q) - cz(c)) > 24) continue; seen.add(key);
			if (this.stationAt[q]) { if (split) return 'entry'; continue; }
			const ds = bitsOf(this.rail[q]).filter(d => bend(w, d) < 3 && this.joins(q, w, d)); for (const d of ds) todo.push([this.next(q, d), d, split || ds.length > 1 ? 1 : 0]);
		}
		return '';
	},
	/** Клітинки перегону від c у бік d до стрілки, станції або депо: [клітинка, курс, виїзд]. */
	stretch(c, d) {
		const out = []; let h = d, k = this.next(c, d);
		while (k >= 0 && k !== c && out.length < 400 && !this.stationAt[k] && !this.shedAt[k]) { const b = bitsOf(this.rail[k]), e = b.find(q => q !== opp8(h)); if (b.length !== 2 || e === undefined) break; out.push([k, h, e]); h = e; k = this.next(k, e); }
		return out;
	},
	answered(q, o) { const lone = key => { const s = this.sigMap.get(key); return s && !s.both; }; return this.stretch(q.cell, o).some(([k, , e]) => lone(k * 8 + opp8(e))) || this.stretch(q.cell, q.side).some(([k, h]) => lone(k * 8 + h)); },
	/** Єдиний дозволений виїзд із клітинки або undefined. */
	only(c) { return this.ways.get(c) ?? this.oneWay.get(c); },
	/** Звідки їдуть потяги на перегоні з уже заданим напрямком, або null. */
	flow(c, b) {
		const own = this.only(c); if (own !== undefined) return b.find(d => d !== own);
		for (const d of b) for (const [k, h, e] of this.stretch(c, d)) { const w = this.only(k); if (w !== undefined) return w === e ? b.find(q => q !== d) : w === opp8(h) ? d : null; }
		return null;
	},
	/** Чи всі потяги можуть проїхати свої маршрути. */
	passable() { return [...new Map(this.trains.map(t => [t.stops.join() + this.wires(t), t])).values()].filter(t => this.circuit(t.stops, this.wires(t))).length; },
	/** Збереження до 1.9.1: світлофори ще не задавали напрямку. Де маршрут іде назустріч, світлофор стає двобічним. */
	adoptSignals() {
		for (const t of this.trains) {
			const el = this.wires(t); if (this.circuit(t.stops, el)) continue; const keep = this.oneWay; this.oneWay = new Map(); const p = this.circuit(t.stops, el); this.oneWay = keep; if (!p) continue;
			for (const s of p.legs) for (const [c, , d] of s) { const q = this.sigCell.get(c); if (q && d === q.side) q.both = true; } this.indexSignals();
		}
		if (this.signals.length) { this.rearm(); this.reroute(); }
	},
	signalOn(c) { return this.sigCell.get(c); },
	planSignal(c, look) {
		const b = c >= 0 ? this.plainRail(c) : null, old = this.signalOn(c); let why = '';
		if (!b) why = this.stationAt[c] ? 'Поставте світлофор одразу за платформою' : this.rail[c] ? 'Світлофор ставлять на звичайній колії, не на стрілці й не на переїзді' : 'Світлофор ставлять на колії';
		const same = old && old.look === look; return { cells: [c], why, old, same, cost: old ? Math.max(0, LOOKS[look].price - LOOKS[old.look].price) : LOOKS[look].price, side: b ? this.guess(c, b) : 0 };
	},
	/** Звідки ймовірно їхатиме потяг: перед стрілками станції з лінії, в інших місцях від найближчої станції. */
	guess(c, b) {
		const f = this.flow(c, b); if (f !== null) return f;
		const far = d => { let k = this.next(c, d), h = d; for (let i = 1; i < 14 && k >= 0; i++) { if (this.stationAt[k]) return i; const o = bitsOf(this.rail[k]).filter(e => bend(h, e) < 2); if (!o.length) return 99; h = o.sort((x, y) => bend(h, x) - bend(h, y))[0]; k = this.next(k, h); } return 99; };
		const p = far(b[0]), q = far(b[1]), near = p <= q ? 0 : 1; return b[Math.min(p, q) > 2 && this.role(c, opp8(b[1 - near])) === 'entry' ? 1 - near : near];
	},
	/** Ставить сигнал; повторне натискання міняє бік: сюди, туди, в обидва. Новий, що перекрив би маршрут, одразу світить в обидва. */
	buildSignal(c, look, side = null) {
		const p = this.planSignal(c, look); if (p.why || !this.pay(p.cost, 'build')) return null; const b = bitsOf(this.rail[c]), fresh = !p.old, could = fresh ? this.passable() : 0; let q = p.old;
		if (!q) { q = { cell: c, side: side ?? p.side, both: false, look }; this.signals.push(q); } else if (!p.same) q.look = look; else if (q.both) { q.both = false; q.side = b.find(d => d !== q.side); } else if (q.turned) { q.both = true; q.turned = false; } else { q.side = b.find(d => d !== q.side); q.turned = true; }
		this.indexSignals(); if (fresh && this.passable() < could) { q.both = true; this.indexSignals(); this.listen('hint', 'Потяги їздять тут в обидва боки, тому світлофор поставлено з обох боків'); }
		this.listen('station', null); this.rearm(); this.reroute(); return q;
	},
	removeSignal(c) { if (!this.pay(DOZER.light, 'build')) return false; this.signals = this.signals.filter(q => q.cell !== c); this.indexSignals(); this.listen('station', null); this.rearm(); this.reroute(); return true; },
	/** Сигнали змінилися: броні лишаються, але межі ділянок треба знайти знову. */
	rearm() { for (const t of this.trains) if (t.state === 'run' && t.path && !t.due) { t.h1 = Math.max(this.headAt(t) + 1, Math.min(t.h1, t.path.steps.length)); } },
	planWay(c) { const b = c >= 0 && this.rail[c] ? bitsOf(this.rail[c]) : [], why = b.length !== 2 || this.shedAt[c] ? 'Напрямок ставлять на колії між стрілками' : ''; return { cells: [c], why, cost: 0, now: this.ways.get(c), next: why ? undefined : [undefined, ...b][([undefined, ...b].indexOf(this.ways.get(c)) + 1) % 3] }; },
	buildWay(c) { const p = this.planWay(c); if (p.why) return false; if (p.next === undefined) this.ways.delete(c); else this.ways.set(c, p.next); this.touch([c]); return true; },
	/** Світлофори, яких бракує станції: за кожною платформою й перед стрілками. */
	planYard(st) {
		const list = new Map(), look = st.tracks.length > 2 ? 'dwarf' : 'mast', free = c => this.plainRail(c) && !this.signalOn(c) && !list.has(c), miss = [];
		for (const h of st.axis ? [1, 3] : [0, 2]) {
			const seen = new Map(), alone = []; let n = 0; // клітинка -> [скільки колій сюди сходиться, відстань, виїзд назовні]
			for (const tr of st.tracks) {
				const c = this.lastOf(tr, h); if (!(this.rail[c] >> h & 1)) continue; const k = this.next(c, h), mine = new Map(), todo = [[k, h, 0]]; n++;
				if (free(k)) list.set(k, { cell: k, look, side: opp8(h) }); else if (!this.signalOn(k)) miss.push(k);
				for (let i = 0; i < todo.length; i++) {
					const [q, g, far] = todo[i]; if (q < 0 || far > 16 || mine.has(q) || this.stationAt[q] || this.shedAt[q]) continue;
					const out = bitsOf(this.rail[q]).filter(d => bend(g, d) < 3 && this.joins(q, g, d)); mine.set(q, [far, out[0]]); for (const d of out) todo.push([this.next(q, d), d, far + 1]);
				}
				for (const [q, [far, out]] of mine) { const e = seen.get(q) || [0, 0, out]; e[0]++; e[1] = Math.max(e[1], far); seen.set(q, e); }
				alone.push([...mine].map(([q, [far, out]]) => [q, far, out]));
			}
			const put = all => { const q = all.filter(e => e[1] >= 2 && this.plainRail(e[0])).sort((a, b) => a[1] - b[1]); for (const [c, , out] of q) { if (list.get(c)?.side === out || this.sigMap.has(c * 8 + opp8(out))) return; if (!list.has(c) && !this.signalOn(c)) { list.set(c, { cell: c, look: 'mast', side: out }); return; } } }; // перше місце, де всі колії вже зійшлися
			const common = [...seen].filter(([, e]) => e[0] === n).map(([q, e]) => [q, e[1], e[2]]); if (common.length) put(common); else alone.forEach(put);
		}
		const all = [...list.values()].filter(q => q.side !== undefined).map(q => ({ ...q, f: this.flow(q.cell, bitsOf(this.rail[q.cell])) })).filter(q => q.f === null || q.f === q.side).map(({ f, ...q }) => ({ ...q, both: f === null })); return { list: all, miss, cost: all.reduce((s, q) => s + LOOKS[q.look].price, 0) };
	},
	buildYard(st) { const p = this.planYard(st); if (!p.list.length || !this.pay(p.cost, 'build')) return 0; for (const q of p.list) this.signals.push(q); this.indexSignals(); this.listen('station', null); this.rearm(); this.reroute(); return p.list.length; },
	/** Ділянка від сигналу до наступного: null, коли зайнята, або список наступних сигналів (-1 кінець колії). */
	section(c, h) {
		const choice = this.roles.get(c * 8 + h) === 'entry', at = k => this.held.get(k) || [], pass = at(c).find(o => o.hard && !o.body && o.h === h);
		if (pass) { const p = this.train(pass.t).path.steps, i = p.findIndex(q => q[0] === c && q[1] === h); for (let k = i + 1; i >= 0 && k < p.length; k++) if (this.sigMap.has(p[k][0] * 8 + p[k][1])) return [p[k][0] * 8 + p[k][1]]; return [-1]; }
		for (const t of this.trains) if (t.state === 'run' && t.block && t.path && (t.due || t.stuck > 0.3)) { const p = t.path.steps, e = p[p.length - 1], q = t.due ? [this.next(e[0], e[2]), e[2]] : p[t.h1]; if (q && q[0] === c && q[1] === h) return null; } // потягові тут уже відмовлено
		const out = [], seen = new Set([c * 8 + h]), todo = [[c, h]]; let any = false;
		while (todo.length && seen.size < 600) {
			const [k, g] = todo.pop(); if (this.shedAt[k]) continue; if (k !== c && this.sigMap.has(k * 8 + g)) { out.push(k * 8 + g); any = true; continue; }
			const only = this.only(k), ds = bitsOf(this.rail[k]).filter(d => bend(g, d) < 3 && this.joins(k, g, d) && (only === undefined || only === d));
			if (at(k).some(o => o.hard || o.h === opp8(g) || ds.includes(opp8(o.h)))) { if (!choice) return null; continue; }
			if (!ds.length) { out.push(-1); any = true; } for (const d of ds) { const e = this.next(k, d); if (e < 0 || seen.has(e * 8 + d)) { if (e === c && d === h) { out.push(-1); any = true; } continue; } seen.add(e * 8 + d); todo.push([e, d]); }
		}
		return any ? out : null;
	},
	/** Вогонь для потяга, що заїжджає в клітинку c курсом h: 'r' ділянку зайнято, 'y' вільна лише одна, 'g' вільна й наступна. */
	aspect(c, h) { const a = this.section(c, h); return !a ? 'r' : a.some(k => k >= 0 && this.section(k >> 3, k & 7)) ? 'g' : 'y'; },

	// --- Пошук шляху ---------------------------------------------------------------------------
	isGoal(c, h, to) { if (to.tracks) { if (this.stationAt[c] !== to.id) return false; const tr = to.tracks.find(q => q.includes(c)); return this.lastOf(tr, h) === c; } return c === to.cell && h === opp8(to.dir); },
	/** Шляхи з будь-якого зі станів sources [клітинка, курс, ціна] до цілі. all: до кожного кінця станції, а не лише до найближчого. */
	railWay(sources, to, t = null, all = false, wire = !!t && this.wires(t)) {
		const best = new Map(), from = new Map(), heap = new Heap(), out = [], root = new Map();
		const n = t && to.tracks ? t.cars.length : 0, short = n && to.tracks.some(q => wagonsAt(q.length) >= n) ? new Set(to.tracks.filter(q => wagonsAt(q.length) < n).flat()) : null; // надто короткі колії цієї станції
		sources.forEach(([c, h, g], i) => { const k = c * 8 + h; if (c < 0 || !this.rail[c] || (wire && !this.live(c)) || g >= (best.get(k) ?? 1e9)) return; best.set(k, g); root.set(k, i); heap.push(g, [k, g]); });
		while (heap.size) {
			const [, [k, g]] = heap.pop(), c = k >> 3, h = k & 7; if (g > best.get(k)) continue;
			if (this.isGoal(c, h, to)) {
				const states = [k]; let q = k; while (from.has(q)) { q = from.get(q); states.push(q); } states.reverse();
				out.push({ cost: g, src: root.get(q), steps: states.map((s, i) => [s >> 3, s & 7, i + 1 < states.length ? states[i + 1] & 7 : h]) }); if (!all) return out; continue;
			}
			const only = this.only(c), list = t && this.real() ? this.held?.get(c) : null; let more = this.stationAt[c] ? 0.5 : 0; if (short?.has(c)) more += 60; if (list) for (const o of list) if (o.t !== t.id) more += (o.hard ? 6 : 3) + (o.d === opp8(h) ? 25 : 0); // назустріч іншому потягові краще не їхати
			for (let d = 0; d < 8; d++) {
				if (!(this.rail[c] >> d & 1) || (only !== undefined && only !== d) || !this.joins(c, h, d)) continue;
				const e = this.next(c, d); if (wire && e >= 0 && !this.live(e)) continue;
				const q = e * 8 + d, w = g + (d > 3 ? 1.42 : 1) * RAILS[this.railKind[c]].way + [0, 0.2, 2.5][bend(h, d)] + more;
				if (q >= 0 && w < (best.get(q) ?? 1e9)) { best.set(q, w); from.set(q, k); root.delete(q); heap.push(w, [q, w]); }
			}
		}
		return out;
	},
	/** Чи дозволено потягові міняти напрямок на станції. */
	mayTurn() { return this.opts.spin === 'y' || this.opts.back === 'y'; },
	/** Куди можна вирушити з колії tr, якщо приїхали курсом h. */
	gates(tr, h) {
		const o = opp8(h), a = this.lastOf(tr, h), b = this.lastOf(tr, o), out = []; if (this.rail[a] >> h & 1) out.push([this.next(a, h), h, 0]);
		if (this.mayTurn() && this.rail[b] >> o & 1) out.push([this.next(b, o), o, BACK]); return out;
	},
	/** Маршрут по колу через усі станції: {legs: [кроки]} або null, якщо проїхати не можна. */
	circuit(stops, wire = false) {
		const st = stops.map(i => this.station(i)); if (st.length < 2 || st.some(q => !q)) return null; const sides = st[0].axis ? [1, 3] : [0, 2];
		let level = new Map(); st[0].tracks.forEach((tr, i) => { for (const h of sides) level.set(i * 8 + h, { cost: 0, legs: [] }); });
		for (let i = 0; i < st.length; i++) {
			const to = st[(i + 1) % st.length], src = [], who = []; for (const [k, v] of level) for (const g of this.gates(st[i].tracks[k >> 3], k & 7)) { src.push([g[0], g[1], g[2] + v.cost]); who.push(v); }
			const nextLevel = new Map(); for (const r of this.railWay(src, to, null, true, wire)) { const [c, h] = r.steps[r.steps.length - 1]; nextLevel.set(to.tracks.findIndex(q => q.includes(c)) * 8 + h, { cost: r.cost, legs: [...who[r.src].legs, r.steps] }); }
			if (!nextLevel.size) return null; level = nextLevel;
		}
		return [...level.values()].reduce((a, b) => (b.cost < a.cost ? b : a));
	},
	/** Крива з кроків [клітинка, заїзд, виїзд]. a: починається з середини депо, b: закінчується там. */
	track(steps, a = false, b = false, long = 0) {
		const raw = [], ends = [], last = steps.length - 1; let len = 0;
		steps.forEach(([c, h, d], i) => {
			const t0 = a && i === 0 ? 0.5 : 0, t1 = b && i === last ? 0.5 : 1, n = h === d ? 1 : 8;
			for (let k = i ? 1 : 0; k <= n; k++) { const [x, z] = railPoint(c, h, d, t0 + (t1 - t0) * k / n), p = raw[raw.length - 1]; if (p) len += Math.hypot(x - p[0], z - p[1]); raw.push([x, z, len, c * 4]); }
			ends.push(len);
		});
		return { ...resample(raw, len, true), open: true, steps, ends, a, b, stop: b ? len + long : len - STOP };
	},

	// --- Броні ---------------------------------------------------------------------------------
	headAt(t) { const e = t.path.ends; let i = 0; while (i < e.length - 1 && e[i] < t.s - 1e-6) i++; return i; },
	tailAt(t) { const e = t.path.ends, s = t.s - trainLength(t.cars.length); let i = 0; while (i < e.length - 1 && e[i] <= s + 1e-6) i++; return i; },
	body(t) { return t.path.steps.slice(this.tailAt(t), this.headAt(t) + 1); },
	book(t, step, hard, body, end) { const o = { t: t.id, h: step[1], d: step[2], hard, body, turns: end && !!t.turns }, a = this.held.get(step[0]); if (a) a.push(o); else this.held.set(step[0], [o]); },
	bookAll(t) {
		if (t.state === 'depot' || !t.path) return; const p = t.path.steps, a = this.tailAt(t), b = this.headAt(t), n = this.real() ? Math.max(b + 1, t.h1 || 0) : b + 1, m = this.real() ? Math.max(n, t.h2 || 0) : n;
		const stand = t.state === 'load' || t.due; for (let i = a; i < m && i < p.length; i++) this.book(t, p[i], i < n, i <= b, stand ? this.stationAt[p[i][0]] > 0 : this.stationAt[p[i][0]] === t.stops[t.next]);
	},
	holds() { this.held = new Map(); for (const t of this.trains) this.bookAll(t); },
	/** Просить ділянку шляху p від кроку i0. {h1, h2} або {block: номер потяга, що заважає}. */
	grant(t, p, i0) {
		const n = p.steps.length, key = i => p.steps[i][0] * 8 + p.steps[i][1], face = (o, h, d) => o.d === opp8(h) || o.h === opp8(d); let h1 = i0, h2;
		while (h1 < n && (h1 === i0 || !this.sigMap.has(key(h1)))) h1++; h2 = h1; while (h2 < n && this.roles.get(key(h2)) !== 'exit') h2++;
		for (let i = i0; i < h2; i++) { const [c, h, d] = p.steps[i]; for (const o of this.held.get(c) || []) if (o.t !== t.id && ((i < h1 && o.hard) || face(o, h, d) || o.turns)) return { block: o.t }; }
		return { h1, h2 };
	},
	/** Замінює шлях потяга: лишаємо кроки під ним, далі нові. */
	assign(t, r) {
		t.path = r.path; t.s = r.s; if (r.rev !== undefined) t.rev = r.rev; t.due = false; t.stuck = 0; delete t.block; if (r.g) { t.h1 = r.g.h1; t.h2 = r.g.h2; } else t.h1 = t.h2 = t.path.steps.length;
		t.turns = this.real() && !t.path.b && this.willTurn(t);
	},
	/** Чи поїде потяг із наступної станції назад тією самою колією. */
	willTurn(t) { const [c, h] = t.path.steps[t.path.steps.length - 1]; return this.turnsAt(t, c, h); },
	turnsAt(t, c, h) {
		const st = this.station(this.stationAt[c]), to = this.stop(t.stops[(t.next + 1) % t.stops.length]); if (!st || !to) return false;
		const el = this.wires(t), k = `${c}:${h}:${to.id}:${el}`; if (!this.turnMemo.has(k)) { const g = this.gates(st.tracks.find(q => q.includes(c)), h), r = this.railWay(g, to, null, false, el)[0]; this.turnMemo.set(k, !r || g[r.src][1] !== h); } return this.turnMemo.get(k);
	},
	/** Найкращий шлях до цілі: вперед або, коли дозволено, у зворотний бік. */
	seek(t, to, turn) {
		const p = t.path, a = this.tailAt(t), b = this.headAt(t), off = a ? p.ends[a - 1] : 0, L = trainLength(t.cars.length), body = p.steps.slice(a, b + 1), src = [], [c, , d] = body[body.length - 1];
		if (this.rail[c] >> d & 1 && !p.b) src.push([this.next(c, d), d, t.rev && !this.stationAt[c] ? BACK : 0]); else src.push([-1, 0, 0]);
		const back = body.map(([k, h, e]) => [k, opp8(e), opp8(h)]).reverse(), [c2, , d2] = back[back.length - 1];
		if (turn && this.rail[c2] >> d2 & 1) src.push([this.next(c2, d2), d2, t.rev && !this.stationAt[c] ? 0 : BACK]);
		const r = this.railWay(src, to, t)[0]; if (!r) return null; const steps = r.src ? back : body, path = this.track([...steps, ...r.steps], !r.src && p.a && a === 0, !to.tracks, L);
		const s = r.src ? Math.min(path.ends[steps.length - 1], p.ends[b] - (t.s - L)) : t.s - off;
		const hop = !r.src && t.rev && this.stationAt[c] > 0; // штовхати далі нема потреби: локомотив перечіпляють наперед
		return { path, s, i0: steps.length, flip: !!r.src, hop, rev: r.src ? this.opts.spin !== 'y' && !t.rev : !hop && !!t.rev };
	},
	aimOf(t) { return t.home && this.shed(t.shed) ? this.shed(t.shed) : this.station(t.stops[t.next]); },
	/** Вирушає зі стоянки. rescue: дозволяє розвернутися будь-де, щоб вибратися з розірваної колії. */
	depart(t) {
		const r = this.seek(t, this.aimOf(t), this.mayTurn() || t.rescue); if (!r) { this.loseTrain(t); return false; }
		if (this.real()) { r.g = this.grant(t, r.path, r.i0); if (r.g.block) { t.block = r.g.block; return false; } }
		if (r.hop || (r.flip && this.opts.spin === 'y')) this.listen('flip', t); delete t.rescue; this.assign(t, r); this.bookAll(t); return true;
	},
	loseTrain(t) { if (t.state !== 'lost') { t.state = 'lost'; t.v = 0; t.due = false; this.listen('note', `${t.name}: ${this.severed(t)?.brief || 'немає шляху'}`, t); } },
	/** Продовжує бронь за наступний сигнал. Біля станції вибирає колію знову. */
	extend(t) {
		const p = t.path, k = t.h1, sig = this.sigMap.get(p.steps[k][0] * 8 + p.steps[k][1]); let path = p, s = t.s, i0 = k;
		if (sig && this.roles.get(p.steps[k][0] * 8 + p.steps[k][1])) {
			const r = this.railWay([[p.steps[k][0], p.steps[k][1], 0]], this.aimOf(t), t)[0];
			if (r) { const a = this.tailAt(t); path = this.track([...p.steps.slice(a, k), ...r.steps], p.a && a === 0, p.b, trainLength(t.cars.length)); s = t.s - (a ? p.ends[a - 1] : 0); i0 = k - a; }
		}
		const g = this.grant(t, path, i0); if (g.block) { t.block = g.block; return false; }
		const slow = sig?.look === 'dwarf'; this.assign(t, { path, s, g }); if (slow) t.slow = path.ends[g.h1 - 1]; else delete t.slow; this.bookAll(t); return true;
	},
	/** Виїжджає з депо або з'являється на вільній колії станції. */
	emerge(t) {
		const q = this.shed(t.shed), free = c => !(this.held.get(c) || []).some(o => o.t !== t.id && (this.real() || o.hard));
		if (q) {
			const to = this.station(t.stops[t.next]), way = r => r.cost + (this.turnsAt(t, ...r.steps[r.steps.length - 1]) ? BACK : 0), r = this.railWay([[this.next(q.cell, q.dir), q.dir, 0]], to, t, true).sort((a, b) => way(a) - way(b))[0]; if (!(this.rail[q.cell] >> q.dir & 1) || !r) { t.stuck = Math.max(t.stuck, 61); t.shut = true; return false; }
			delete t.shut; const path = this.track([[q.cell, q.dir, q.dir], ...r.steps], true, false), g = this.real() ? this.grant(t, path, 0) : null;
			if (g?.block) { t.block = g.block; return false; } if (!g && t.stuck < 25 && ![q.cell, ...r.steps.slice(0, 3).map(v => v[0])].every(free)) return false;
			t.state = 'run'; t.v = 0; t.rev = false; this.assign(t, { path, s: 0, g, rev: false }); this.bookAll(t); return true;
		}
		const st = this.station(t.stops[t.next]), to = this.station(t.stops[(t.next + 1) % t.stops.length]); let win = null; if (!st) return false;
		for (const tr of st.tracks) { if (!tr.every(free) && (this.real() || t.stuck < 25)) { t.block = this.held.get(tr.find(c => !free(c)))?.[0].t; continue; } for (const h of st.axis ? [1, 3] : [0, 2]) { const r = this.railWay(this.gates(tr, h).filter(g => g[1] === h), to, null, false, this.wires(t))[0], w = r ? r.cost : 1e6; if (!win || w < win.w) win = { w, h, tr }; } }
		if (!win) return false; const cells = win.h === 1 || win.h === 2 ? win.tr : [...win.tr].reverse(), path = this.track(cells.map(c => [c, win.h, win.h]));
		t.state = 'load'; t.wait = 0; t.v = 0; this.assign(t, { path, s: path.stop, rev: false }); this.bookAll(t); return true;
	},
	/** Забирає потяг із колії: він знову вийде з депо або на вільну платформу. Вантаж лишається. */
	recall(t) { t.state = 'depot'; t.path = null; t.v = 0; t.stuck = 0; t.due = false; t.rev = false; for (const k of ['block', 'slow', 'still', 'rescue', 'turns']) delete t[k]; t.h1 = t.h2 = 0; },
	setRule(k, v) {
		if (!RULES[k]?.includes(v) || this.opts[k] === v) return; const was = this.opts.rules; this.opts[k] = v;
		if (k === 'rules' && was === 'easy') for (const t of this.trains) if (t.state !== 'depot') this.recall(t); // у справжньому русі потяги не стоять один в одному
		this.reroute();
	},
	/** Мережа змінилася: потяги, чий шлях розірвано, шукають новий. */
	reroute() {
		this.turnMemo = new Map(); this.holds();
		for (const t of this.trains) {
			if (t.state === 'lost') { if (!t.path) { this.recall(t); continue; } t.rescue = true; if (this.seek(t, this.aimOf(t), true)) { t.state = 'run'; t.due = true; t.v = 0; t.ask = 0; } continue; }
			if (t.state !== 'run' || t.due) { if (t.path && t.state === 'load') t.turns = this.real() && this.willTurn(t); continue; }
			const p = t.path.steps, a = this.headAt(t), last = p.length - 1, el = this.wires(t); if (p.every(([c, h, d], i) => i < a || (!(el && i > a && !this.live(c)) && (i === last ? this.isGoal(c, h, this.aimOf(t)) || t.path.b : (this.rail[c] >> d & 1) && this.joins(c, h, d) && (this.only(c) ?? d) === d)))) continue;
			t.due = true; t.v = 0; t.h1 = t.h2 = a + 1; t.ask = 0; t.rescue = true; if (!this.seek(t, this.aimOf(t), true)) this.loseTrain(t);
		}
	},

	// --- Потяги ----------------------------------------------------------------------------------
	/** Депо для нового потяга (або null, коли виїзд зі станції дозволено), або текст, чому не можна. */
	trainStart(stops, model = 0) {
		const wire = !!LOCOS[model].wire;
		const st = stops.map(i => this.station(i)); if (st.length < 2 || st.some(q => !q)) return 'Виберіть дві станції';
		if (wire && !this.wired(stops) && this.circuit(stops)) return 'Електровоз їздить лише під дротами, а на цьому шляху вони не всюди';
		if (!this.circuit(stops, wire)) { const cut = st.find((q, i) => this.gap(this.rail, q.cells, st[(i + 1) % st.length].cells)); return cut ? 'Ці станції не з\'єднані колією' : this.mayTurn() ? 'Колія є, але її перекриває напрямок або світлофор, що стоїть лише з одного боку' : 'Потягові ніде розвернутися: прокладіть петлю або дозвольте здавати задки'; }
		let best = null, full = false; for (const q of this.sheds) { const r = this.rail[q.cell] && this.railWay([[this.next(q.cell, q.dir), q.dir, 0]], st[0], null, false, wire)[0]; if (!r) continue; if (this.trains.filter(t => t.shed === q.id).length >= this.slots(q)) { full = true; continue; } if (!best || r.cost < best.cost) best = { q, cost: r.cost }; }
		if (best) return best.q; if (this.opts.shed !== 'y') return null; return full ? 'У депо немає місця. Розширте його або збудуйте ще одне' : wire && typeof this.trainStart(stops) === 'object' && this.sheds.length ? 'Від депо до станції немає дротів: електровоз не виїде' : this.sheds.length ? 'Депо потягів не з\'єднане колією з першою станцією' : 'Потрібне депо потягів: поставте його біля колії';
	},
	buyTrain(model, wagons, stops) {
		const q = this.trainStart(stops, model); if (typeof q === 'string') { this.listen('note', q); return null; } wagons = Math.max(1, Math.min(wagons, this.fit(stops)));
		if (!this.unlocked(model) || !this.pay(this.trainPrice(model, wagons), 'trains')) return null; const f = this.forecast(stops), show = f[0] ? f[0].cargo : 'pax';
		const t = { id: this.nextId++, name: this.nextName(LOCOS[model].name), model, stops: [...stops], full: false, home: false, shed: q ? q.id : 0, rev: false, due: false, ask: 0, h1: 0, h2: 0,
			cars: Array.from({ length: wagons }, () => ({ cargo: show, n: 0, from: -1, at: 0, src: 0 })), path: null, s: 0, next: 0, v: 0, state: 'depot', wait: 0, stuck: 0, earned: 0, route: this.routeFor('rail', stops).id };
		this.trains.push(t); this.listen('trains'); return t;
	},
	/** Відкликати в депо (поїде туди з наступної станції) або знову випустити. */
	homeTrain(t, home) {
		if (home && !this.shed(t.shed)) { const st = this.station(t.stops[t.next]), q = this.sheds.find(s => this.railWay(st.tracks.flatMap(tr => (st.axis ? [1, 3] : [0, 2]).flatMap(h => this.gates(tr, h))), s, null, false, this.wires(t))[0]); if (!q) { this.listen('note', this.sheds.length ? 'Депо не з\'єднане колією з цим маршрутом' : 'Спершу збудуйте депо потягів'); return false; } t.shed = q.id; }
		t.home = home; if (t.state === 'depot') t.stuck = 0; return true;
	},
	drive(t, dt) {
		if (t.state === 'lost') return; const wait = () => { t.ask = (t.ask || 0) - dt; if (t.ask > 0) return true; t.ask = 0.4; return false; };
		if (t.state === 'depot') { if (t.home) return; t.stuck += dt; if (!wait()) this.emerge(t); return; }
		if (t.state === 'load') { t.v = 0; this.visit(t, dt); if (t.state !== 'run') return; t.due = true; t.ask = 0; }
		if (t.due) { t.v = 0; t.stuck += dt; if (wait() || !this.depart(t)) return; }
		const L = LOCOS[t.model], p = t.path, n = p.steps.length, real = this.real(); let end = p.stop;
		if (real) {
			if (t.h1 < n) { const e = p.ends[t.h1 - 1] - 0.08; if (e - t.s < t.v * t.v / 3.2 + 1.4) { if (!wait() && this.extend(t)) return this.drive(t, dt); } end = e; }
		} else { // спрощений рух: стежимо лише за тим, хто їде попереду в наш бік
			const a = this.headAt(t); let shut = false; if (t.stuck > 20) { t.ghost = 6; t.stuck = 0; } if (t.ghost > 0) t.ghost -= dt; else for (let i = a + 1; i < n && (i ? p.ends[i - 1] : 0) - t.s < t.v * t.v / 3.2 + 0.9 && !shut; i++) for (const o of this.held.get(p.steps[i][0]) || []) if (o.t !== t.id && o.d !== opp8(p.steps[i][1]) && o.h !== opp8(p.steps[i][2])) { shut = true; end = Math.min(end, p.ends[i - 1] - 0.08); t.block = o.t; break; }
			if (!shut && t.v > 0.1) t.stuck = 0;
		}
		const left = Math.max(0, end - t.s), load = t.cars.reduce((s, w) => s + 0.3 + w.n / WAGON_CAP, 0), [x, z] = this.at(p, t.s), [bx, bz] = this.at(p, t.s - 0.6), climb = Math.max(-0.1, Math.min(0.55, (this.deck(x, z) - this.deck(bx, bz)) * 1.6));
		let top = L.speed * (1 - load * 0.03) * (1 - climb) * (t.rev ? PUSH[t.model] ?? 0.85 : 1); const i = this.headAt(t), q = p.steps[i], r = p.steps[i + 1];
		top = Math.min(top, RAILS[this.railKind[q[0]]].speed); if (bend(q[1], q[2]) > 1 || (r && bend(r[1], r[2]) > 1 && p.ends[i] - t.s < 0.4)) top = Math.min(top, 1.3); if (t.slow > t.s) top = Math.min(top, 1.6); if (p.b && i === n - 1) top = Math.min(top, 1);
		top = left < 0.004 ? 0 : Math.min(top, Math.sqrt(3.2 * left) + 0.08);
		t.v = top < t.v ? Math.max(top, t.v - 5 * dt) : Math.min(top, t.v + 0.9 * dt); const way = Math.min(t.v * dt, left);
		this.burn(t, L, way, t.cars.reduce((s, w) => s + 0.3 + 0.7 * w.n / WAGON_CAP, 0) / L.max, climb); t.s += way;
		if (t.v < 0.05 && left < 0.02 && end < p.stop) { t.v = 0; t.stuck += dt; } else if (t.v > 0.1 && real) t.stuck = 0;
		if (end === p.stop && p.stop - t.s < 0.01) { t.s = p.stop; t.v = 0; t.wait = 0; t.stuck = 0; delete t.slow; if (p.b) this.recall(t); else t.state = 'load'; }
	},
	/** Ланцюжок потягів, які чекають одне на одного по колу, або null. */
	knot(t) { const seen = [t]; let q = t; for (let i = 0; i < 12; i++) { q = q.block && this.train(q.block); if (!q || q.state === 'load' || q.v > 0.05) return null; if (q === t) return seen; if (seen.includes(q)) return null; seen.push(q); } return null; },
	/** Збереження шляху одним рядком чисел. */
	packWay(p) { return p && { a: p.a, b: p.b, steps: p.steps.map(([c, h, d]) => c * 64 + h * 8 + d) }; },
	unpackWay(w, t) { return w && this.track(w.steps.map(k => [k >> 6, k >> 3 & 7, k & 7]), w.a, w.b, trainLength(t.cars.length)); },
	/** Лінії залізничного маршруту на карті. */
	railLines(r) { const p = this.circuit(r.stops); return p ? p.legs.map(s => this.track(s)) : []; },
	placeTrain(t) { if (t.path) return this.at(t.path, t.s); const q = this.shed(t.shed), c = q ? q.cell : mid(this.station(t.stops[t.next])); return [cx(c), cz(c)]; },
};

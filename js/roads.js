// Дороги, зупинки, депо й машини. Методи додаються до класу Sim у кінці sim.js.
import { PLANES, AIR_CARGO } from './air.js';
import { DX, DZ, DECK, PRICE, DOZER, opp, id, cx, cz, trackPoint, resample } from './sim.js';
import { Exact as Math } from './exact.js';
import { midOf } from './gates.js';

export const ROAD_LANE = 0.13;
/** Наскільки половина довгої машини (len) довша за звичайну: на стільки більша дистанція в черзі. */
const extra = t => ((CARS[t.type]?.len || 0.48) - 0.48) / 2;
export const CARS = [
	{ name: 'Зайчик', kind: 'автобус', bus: true, cap: 12, price: 300, speed: 2.0, upkeep: 0.15, need: 0, gas: 'бензин', fuel: 0.35 },
	{ name: 'Віл', kind: 'вантажівка', bus: false, cap: 10, price: 350, speed: 1.8, upkeep: 0.15, need: 0, gas: 'бензин', fuel: 0.35 },
	{ name: 'Лелека', kind: 'великий автобус', bus: true, cap: 24, price: 900, speed: 2.6, upkeep: 0.3, need: 800, age: 1, gas: 'дизель', fuel: 0.55 },
	{ name: 'Тур', kind: 'важка вантажівка', bus: false, cap: 20, price: 1000, speed: 2.3, upkeep: 0.3, need: 800, age: 1, gas: 'дизель', fuel: 0.55 },
	{ name: 'Сокіл', kind: 'електробус', bus: true, cap: 36, price: 2200, speed: 3.1, upkeep: 0.5, need: 3000, age: 2, gas: 'струм', fuel: 0.45 },
	{ name: 'Зубр', kind: 'тягач', bus: false, cap: 32, price: 2400, speed: 2.7, upkeep: 0.5, need: 3000, age: 2, gas: 'дизель', fuel: 0.8 },
	{ name: 'Жираф', kind: 'двоповерховий автобус', bus: true, cap: 48, price: 3600, speed: 3.3, upkeep: 0.7, need: 6000, age: 3, gas: 'дизель', fuel: 0.8 },
	{ name: 'Буйвіл', kind: 'будівельний автопоїзд', bus: false, cap: 44, price: 4000, speed: 3, upkeep: 0.7, need: 6000, age: 3, gas: 'дизель', fuel: 1 },
	{ name: 'Вивірка', kind: 'міжміський експрес', bus: true, cap: 54, price: 5800, speed: 4.1, upkeep: 0.9, need: 12000, age: 5, gas: 'дизель', fuel: 0.9 },
	{ name: 'Лось', kind: 'магістральний тягач', bus: false, cap: 54, price: 6200, speed: 3.8, upkeep: 0.9, need: 12000, age: 5, gas: 'дизель', fuel: 1.1 },
	{ name: 'Світлячок', kind: 'безпілотний автобус', bus: true, cap: 62, price: 8500, speed: 4.4, upkeep: 0.8, need: 18000, age: 6, gas: 'струм', fuel: 0.7 },
	{ name: 'Мураха', kind: 'безпілотна вантажівка', bus: false, cap: 62, price: 9000, speed: 4.1, upkeep: 0.8, need: 18000, age: 6, gas: 'струм', fuel: 0.8 },
	{ name: 'Бджола', kind: 'сонячний електробус', bus: true, cap: 80, price: 13000, speed: 5.2, upkeep: 1, need: 35000, age: 8, gas: 'струм', fuel: 0.5 },
	{ name: 'Носоріг', kind: 'електричний автопоїзд', bus: false, cap: 80, price: 14000, speed: 4.8, upkeep: 1, need: 35000, age: 8, gas: 'струм', fuel: 0.6 },
	{ name: 'Горобець', kind: 'маршрутка', bus: true, cap: 15, price: 520, speed: 2.6, upkeep: 0.2, need: 700, age: 1, gas: 'бензин', fuel: 0.35 },
	{ name: 'Кенгуру', kind: 'туристичний автобус', bus: true, cap: 32, price: 1700, speed: 3.0, upkeep: 0.4, need: 3000, age: 2, gas: 'дизель', fuel: 0.6 },
	{ name: 'Гусінь', len: 0.58, kind: 'зчленований автобус', bus: true, cap: 64, price: 3900, speed: 2.7, upkeep: 0.8, need: 6500, age: 3, gas: 'дизель', fuel: 0.95 },
	{ name: 'Коала', kind: 'газовий автобус', bus: true, cap: 52, price: 4600, speed: 3.5, upkeep: 0.75, need: 10000, age: 4, gas: 'газ', fuel: 0.7 },
	{ name: 'Фламінго', kind: 'двоповерховий туристичний автобус', bus: true, cap: 72, price: 7600, speed: 3.9, upkeep: 1, need: 14000, age: 5, gas: 'дизель', fuel: 1.05 },
	{ name: 'Гепард', kind: 'водневий автобус', bus: true, cap: 72, price: 10800, speed: 5.0, upkeep: 0.95, need: 27000, age: 7, gas: 'водень', fuel: 0.6 },
	{ name: 'Змій', len: 0.62, kind: 'триланковий електробус', bus: true, cap: 110, price: 15000, speed: 4.6, upkeep: 1.2, need: 36000, age: 8, gas: 'струм', fuel: 0.75 },
	{ name: 'Фенікс', len: 0.6, kind: 'магнітний автобус', bus: true, cap: 110, price: 24000, speed: 5.7, upkeep: 1.4, need: 61000, age: 9, gas: 'струм', fuel: 0.6 },
	{ name: 'Поні', kind: 'пікап', bus: false, cap: 12, price: 520, speed: 2.6, upkeep: 0.2, need: 700, age: 1, gas: 'бензин', fuel: 0.35 },
	{ name: 'Мул', kind: 'тривісна вантажівка', bus: false, cap: 26, price: 1500, speed: 2.4, upkeep: 0.4, need: 700, age: 1, gas: 'дизель', fuel: 0.65 },
	{ name: 'Верблюд', len: 0.58, kind: 'вантажівка з причепом', bus: false, cap: 40, price: 3000, speed: 2.6, upkeep: 0.6, need: 3000, age: 2, gas: 'дизель', fuel: 0.9 },
	{ name: 'Кабан', kind: 'газова вантажівка', bus: false, cap: 50, price: 4700, speed: 3.2, upkeep: 0.75, need: 10000, age: 4, gas: 'газ', fuel: 0.85 },
	{ name: 'Гризлі', len: 0.54, kind: 'капотний тягач', bus: false, cap: 46, price: 4900, speed: 3.6, upkeep: 0.8, need: 10000, age: 4, gas: 'дизель', fuel: 1 },
	{ name: 'Слон', kind: 'кар\'єрний велетень', bus: false, cap: 95, price: 9500, speed: 2.8, upkeep: 1.2, need: 14000, age: 5, gas: 'дизель', fuel: 1.7 },
	{ name: 'Мустанг', len: 0.54, kind: 'воднева фура', bus: false, cap: 72, price: 11000, speed: 4.8, upkeep: 0.95, need: 27000, age: 7, gas: 'водень', fuel: 0.7 },
	{ name: 'Караван', len: 0.68, kind: 'дорожній потяг', bus: false, cap: 115, price: 16000, speed: 4.0, upkeep: 1.3, need: 27000, age: 7, gas: 'дизель', fuel: 1.8 },
	{ name: 'Дракон', len: 0.62, kind: 'магнітна фура', bus: false, cap: 120, price: 26000, speed: 5.6, upkeep: 1.5, need: 61000, age: 9, gas: 'струм', fuel: 0.75 },
];
/** Види доріг. speed: найбільша швидкість, way: наскільки охоче сюди звертають, менше краще. */
export const ROADS = [
	{ name: 'Ґрунтова', full: 'Ґрунтова дорога', price: 4, speed: 1.3, way: 1.5 },
	{ name: 'Бруківка', full: 'Бруківка', price: 9, speed: 2, way: 1.1 },
	{ name: 'Асфальт', full: 'Асфальтова дорога', price: 16, speed: 3.2, way: 1, age: 1 },
	{ name: 'Автострада', full: 'Автострада', price: 40, speed: 4.4, way: 0.9, age: 5, need: 12000 },
	{ name: 'Розумна', full: 'Розумна дорога', price: 75, speed: 5.6, way: 0.85, age: 8, need: 35000 },
];
/** Скільки місць у депо на кожному рівні та скільки коштує наступний рівень. Те саме для машин і потягів. */
export const SLOTS = [8, 12, 18, 26], SLOT_PRICE = [500, 1200, 2500];
/** Розміри вантажних станцій. cells: скільки клітинок уздовж дороги, fast: у скільки разів швидше вантажить, reach: на скільки клітинок далі дістає. */
export const DOCKS = [{ name: 'Малий', cells: 1, price: 180, fast: 1, reach: 0 }, { name: 'Середній', cells: 2, price: 420, fast: 1.8, reach: 0 }, { name: 'Великий', cells: 3, price: 800, fast: 3, reach: 1 }];
const WINGS = [[[]], [[1], [-1]], [[1, -1], [1, 2], [-1, -2]]]; // де вздовж дороги стають решта секцій
const STOP_AT = 0.62, HOME_AT = 0.5; // де машина стає в клітинці

/** Чи можна перетнути клітинку c курсом d, якщо там уже лежить інша мережа: лише прямо й під прямим кутом. */
export function crosses(other, c, d) {
	const m = other[c];
	return !m || (d & 1 ? m === 5 : m === 10);
}

export const roadMethods = {
	car(i) { return this.cars.find(t => t.id === i); },
	mover(i) { return this.train(i) || this.car(i) || this.ship(i) || this.plane(i); },
	depot(i) { return this.depots.find(q => q.id === i); },
	/** Станція потягів або зупинка машин за номером. */
	stop(i) { return this.station(i) || this.halts.find(q => q.id === i); },
	hasRoad(c) { return this.road[c] > 0 || this.haltAt[c] > 0 || this.depotAt[c] > 0; },
	/** Чи бере транспорт t вантаж c. Без t: чи возять його взагалі. */
	allow(t, c) { if (t?.plane !== undefined) return PLANES[t.plane].pax ? c === 'pax' : AIR_CARGO.includes(c); return t === undefined || t.type === undefined || CARS[t.type].bus === (c === 'pax'); },

	// --- Будівництво ---------------------------------------------------------------
	roadFree(c, d) { // чи пускає клітинка дорогу з боку d
		if (this.stationAt[c] || (this.siteAt[c] >= 0 && !this.road[c])) return false;
		if (this.depotAt[c] && (this.depot(this.depotAt[c]).cell !== c || this.depot(this.depotAt[c]).dir !== d)) return false;
		if (this.haltAt[c]) { const st = this.stop(this.haltAt[c]); if (this.yardAt(st, c) || st.axis !== (d & 1)) return false; }
		return crosses(this.rail, c, d);
	},
	canRoad(a, d) {
		const b = this.next(a, d);
		if (b < 0 || !this.roadFree(a, d) || !this.roadFree(b, opp(d))) return -1;
		return Math.abs(Math.max(DECK, this.H[a]) - Math.max(DECK, this.H[b])) > 0.5 ? -1 : b;
	},
	/** Дорога від a до b. Кінець на території заводу означає: підвести впритул до нього. */
	planRoad(a, b, kind = 0) {
		const A = this.worksAt(a), B = this.worksAt(b); if (!A && !B) return this.planPath(a, b, kind); if (A === B) return null;
		const ends = (s, c, to) => { if (!s) return [c]; const [x, z] = to ? midOf(to) : [cx(c === a ? b : a), cz(c === a ? b : a)]; return this.rimOf(s).filter(([k]) => this.siteAt[k] < 0 && !this.rail[k] && !this.hasRoad(k) && !this.shedAt[k] && !this.stationAt[k] && this.H[k] >= 0.1 && Math.abs(this.H[k] - this.H[s.cells[0]]) <= 0.5).map(([k, , far]) => [k, Math.abs(cx(k) - x) + Math.abs(cz(k) - z) + far * 0.6]).sort((p, q) => p[1] - q[1] || p[0] - q[0]).slice(0, 2).map(q => q[0]); };
		let best = null; for (const p of ends(A, a, B)) for (const q of ends(B, b, A)) { const w = p !== q && this.planPath(p, q, kind); if (w && (!best || w.cost < best.cost)) best = w; } return best;
	},
	/** Стелить на клітинках дорогу виду kind. Кращу не псує. Викликати до linkRoad. */
	pave(cells, kind) { for (const c of cells) this.roadKind[c] = this.hasRoad(c) ? Math.max(this.roadKind[c], kind) : kind; },
	/** Усі клітинки, якими їздять машини маршруту, гірші за kind: {cells, cost}. */
	planPave(stops, kind) {
		const st = stops.map(i => this.stop(i)), all = new Set(), walk = (from, q) => { const w = this.roadRoute(from, q); if (w) for (const k of w.states) all.add(k >> 2); return w; };
		let at = this.goalsOf(st[0])[0]; for (let i = 0; i < st.length * 2; i++) { const w = walk(at, st[(i + 1) % st.length]); if (!w) break; at = w.states[w.states.length - 1]; }
		for (const q of this.depots) if (this.cars.some(t => t.depot === q.id && t.stops.join() === stops.join())) walk(this.goalsOf(q)[0], st[0]);
		const cells = [...all].filter(c => this.roadKind[c] < kind); return { cells, cost: cells.reduce((s, c) => s + ROADS[kind].price - ROADS[this.roadKind[c]].price, 0) };
	},
	buildPave(stops, kind) { const p = this.planPave(stops, kind); if (!p.cells.length || !this.pay(p.cost, 'build')) return false; this.pave(p.cells, kind); this.touchRoad(p.cells); return p.cells; },
	/** Відрізок старої дороги з клітинкою c, від перехрестя до перехрестя, гірший за kind: {cells, cost}. На самому перехресті лише воно. */
	planStretch(c, kind) {
		const worse = q => this.road[q] > 0 && this.roadKind[q] < kind, arms = q => [0, 1, 2, 3].filter(d => this.road[q] >> d & 1), cells = [], seen = new Set(); if (!ROADS[kind] || !(c >= 0) || !worse(c)) return { cells, cost: 0 };
		cells.push(c); seen.add(c); if (arms(c).length < 3) for (const d of arms(c)) for (let q = this.next(c, d); q >= 0 && !seen.has(q) && worse(q);) { cells.push(q); seen.add(q); const l = arms(q); if (l.length > 2) break; const on = l.map(e => this.next(q, e)).find(e => !seen.has(e)); if (on === undefined) break; q = on; }
		return { cells, cost: cells.reduce((s, q) => s + ROADS[kind].price - ROADS[this.roadKind[q]].price, 0) };
	},
	buildStretch(c, kind) { const p = this.planStretch(c, kind); if (!p.cells.length || !this.pay(p.cost, 'build')) return false; this.pave(p.cells, kind); this.touchRoad(p.cells); return p.cells; },
	roadCost(cells, kind = 0) {
		let sum = 0;
		cells.forEach((c, i) => {
			if (!this.hasRoad(c)) sum += ROADS[kind].price + (this.H[c] < 0.1 ? PRICE.roadBridge : 0) + (this.tree[c] ? PRICE.tree : 0);
			else if (i && !(this.road[cells[i - 1]] >> this.dir(cells[i - 1], c) & 1)) sum += 2;
			if (this.hasRoad(c) && this.roadKind[c] < kind) sum += ROADS[kind].price - ROADS[this.roadKind[c]].price;
		});
		return sum;
	},
	buildRoad(a, b, kind = 0) {
		const p = this.planRoad(a, b, kind);
		if (!p || !this.pay(p.cost, 'build')) return false;
		this.log('road', p.cells.reduce((n, c) => n + !this.road[c], 0)); this.pave(p.cells, kind);
		for (let i = 1; i < p.cells.length; i++) this.linkRoad(p.cells[i - 1], p.cells[i]);
		this.touchRoad(p.cells); return true;
	},
	linkRoad(a, b) { const d = this.dir(a, b); this.sign(a); this.sign(b); this.road[a] |= 1 << d; this.road[b] |= 1 << opp(d); this.tree[a] = this.tree[b] = 0; },
	touchRoad(cells) { this.turnMemo = new Map(); this.listen('rail', cells); this.rerouteCars(); this.recheckUnits(); this.recheckTows(); this.trimLights(); this.seaChanged(); },
	planHalt(c, axis, kind = 0) {
		const m = this.road[c], ax = !m ? axis : !(m & 5) ? 1 : !(m & 10) ? 0 : -1;
		let why = '';
		if (this.haltAt[c]) why = 'Тут уже є зупинка';
		else if (this.rail[c] || this.depotAt[c] || (this.siteAt[c] >= 0 && !m)) why = 'Тут зайнято';
		else if (this.H[c] < 0.25) why = 'Зупинку не можна ставити на воді';
		else if (ax < 0) why = 'Зупинка потребує прямої дороги, без повороту й перехрестя';
		return { cells: [c], axis: ax, sites: why ? [] : this.near([c]), cost: PRICE.halt + (m ? 0 : ROADS[kind].price), why };
	},
	buildHalt(c, axis, kind = 0) {
		const p = this.planHalt(c, axis, kind);
		if (p.why || !this.pay(p.cost, 'build')) return null; if (!this.road[c]) this.roadKind[c] = kind;
		const base = p.sites[0] ? p.sites[0].name : 'Узбіччя', same = this.halts.filter(s => s.base === base).length;
		const st = { id: this.nextId++, base, name: `${base}, зупинка${same ? ' ' + (same + 1) : ''}`, cells: [c], axis: p.axis, halt: true, cargo: false };
		this.halts.push(st); this.haltAt[c] = st.id; this.tree[c] = 0;
		this.listen('station', st); this.touchRoad([c]); return st;
	},
	/** Чи стоїть у клітинці c склад станції st, а не її дорога. */
	yardAt(st, c) { return st.yard === c || (st.wing ? st.wing.indexOf(c) % 2 === 1 : false); },
	/** Усі клітинки зупинки: дорога, склад та додаткові секції (st.wing: дорога, склад, дорога, склад…). */
	landOf(st) { return st.air || st.gate !== undefined || !(st.yard >= 0) ? st.cells : [st.cells[0], st.yard, ...(st.wing || [])]; },
	/** Клітинка за n кроків від c уздовж дороги з віссю ax. */
	along(c, ax, n) { const e = ax ? 1 : 2, to = n < 0 ? opp(e) : e; for (let i = Math.abs(n); i > 0 && c >= 0; i--) c = this.next(c, to); return c; },
	/** Чи вільна клітинка k під склад станції, дорога якої в c. */
	yardFree(c, k) { return k >= 0 && this.siteAt[k] < 0 && !this.rail[k] && !this.hasRoad(k) && this.H[k] > 0.25 && Math.abs(this.H[k] - this.H[c]) <= 0.4; },
	/** Клітинка дороги для секції за n кроків від c зі складом із боку q, або -1: потрібна рівна пряма дорога й вільна земля збоку. */
	wingAt(c, ax, n, q) {
		const e = ax ? 1 : 2, k = this.along(c, ax, n), road = k >= 0 && !this.haltAt[k] && !this.depotAt[k] && !this.shedAt[k] && !this.rail[k] && !this.light(k) && !(this.road[k] & (ax ? 5 : 10)) && (this.road[k] || this.siteAt[k] < 0) && this.H[k] >= 0.25 && Math.abs(this.H[k] - this.H[c]) <= 0.4;
		return road && this.canRoad(this.along(c, ax, n > 0 ? n - 1 : n + 1), n > 0 ? e : opp(e)) >= 0 && this.yardFree(c, this.next(k, q)) ? k : -1;
	},
	/** Більший розмір для станції st на тому самому місці. Нові гаражі стають уздовж дороги, а коли місця немає, вищим стає той, що є. */
	planGrow(st, size) {
		const out = { grow: st?.id, cells: st ? this.landOf(st) : [], wing: [], more: [], sites: [], size, cost: 0, side: st?.side, axis: st?.axis, yard: st?.yard, why: '' };
		if (!st || !st.cargo || st.port || st.air || st.gate !== undefined || !(st.yard >= 0) || !DOCKS[size]) return { ...out, why: 'Цю станцію не можна покращити' }; if (size <= (st.size || 0)) return { ...out, why: 'Ця станція вже такого розміру або більша' };
		const c = st.cells[0], have = this.gatesOf(st).slice(1).map(k => (cx(k) - cx(c)) + (cz(k) - cz(c))); let add = [];
		for (const l of WINGS[size]) if (have.every(n => l.includes(n))) { const more = []; for (const n of l) if (!have.includes(n)) { const k = this.wingAt(c, st.axis, n, st.side), near = Math.abs(n) < 2 || have.includes(n / 2) || more.includes(n / 2); if (k >= 0 && near) more.push(n); else if (l[0] * l[1] > 0) break; } if (more.length > add.length) add = more; }
		out.more = add.flatMap(n => { const k = this.along(c, st.axis, n); return [k, this.next(k, st.side)]; }); out.wing = [...(st.wing || []), ...out.more]; out.cells = [...out.cells, ...out.more]; out.sites = this.near(out.cells, 2 + DOCKS[size].reach + (st.up?.reach || 0));
		out.cost = DOCKS[size].price - DOCKS[st.size || 0].price + out.more.reduce((n, k, i) => n + (i % 2 || this.road[k] ? 0 : ROADS[this.roadKind[c]].price), 0); return out;
	},
	/** Робить станцію st більшою. Маршрути, покращення й вантажівки в гаражі лишаються. */
	growDock(st, size) {
		const p = this.planGrow(st, size); if (p.why) { this.listen('note', p.why); return null; } if (!this.pay(p.cost, 'build')) return null; const c = st.cells[0];
		p.more.forEach((k, i) => { if (i % 2 === 0 && !this.road[k]) this.roadKind[k] = this.roadKind[c]; }); st.size = size; st.wing = p.wing; for (const k of p.more) { this.haltAt[k] = st.id; this.tree[k] = 0; }
		const line = this.gatesOf(st).sort((a, b) => a - b); for (let i = 1; i < line.length; i++) this.linkRoad(line[i - 1], line[i]); this.listen('station', st); this.touchRoad(p.cells); return st;
	},
	/** Вантажна станція: клітинка дороги й склад поруч із боку dir. size: 0 мала, 1 середня, 2 велика. */
	planDock(c, dir, kind = 0, size = 0) {
		const m = this.road[c], ax = !m ? (dir & 1 ? 0 : 1) : !(m & 5) ? 1 : !(m & 10) ? 0 : -1, p = this.planHalt(c, Math.max(0, ax));
		const d = (dir & 1) === 1 - ax ? dir : (dir + 1) & 3, sides = p.why ? [] : [d, opp(d)].filter(q => this.yardFree(c, this.next(c, q))), more = DOCKS[size] || DOCKS[0]; let side = sides[0], wing = [];
		if (size > 0 && side !== undefined) { // решта секцій: рівна пряма дорога й вільна земля збоку
			let hit = null; for (const q of sides) for (const l of WINGS[size]) if (!hit && l.every(n => this.wingAt(c, ax, n, q) >= 0)) hit = [q, l];
			if (hit) { side = hit[0]; wing = hit[1].flatMap(n => { const k = this.along(c, ax, n); return [k, this.next(k, side)]; }); } else wing = null;
		}
		const why = p.why.replace('Зупинка потребує', 'Станція потребує').replace('Зупинку', 'Станцію') || (side === undefined ? 'Збоку від дороги потрібна вільна клітинка під склад' : !wing ? `Така станція тут не вміститься: потрібна пряма рівна дорога й вільна смуга поруч, клітинок: ${more.cells}` : ''), yard = why ? -1 : this.next(c, side);
		const cells = why ? [c] : [c, yard, ...wing]; return { cells, yard, side, axis: ax, wing: wing || [], sites: why ? [] : this.near(cells, 2 + more.reach), cost: more.price + cells.reduce((n, k, i) => n + (i % 2 || this.road[k] ? 0 : ROADS[kind].price), 0), why };
	},
	buildDock(c, dir, kind = 0, size = 0) {
		if (!DOCKS[size]) size = 0; const p = this.planDock(c, dir, kind, size);
		if (p.why || !this.pay(p.cost, 'build')) return null; for (const k of p.cells) if (!this.road[k] && (k === c || p.wing.indexOf(k) % 2 === 0)) this.roadKind[k] = kind;
		const base = p.sites[0] ? p.sites[0].name : 'Узбіччя', same = this.halts.filter(s => s.base === base && s.cargo).length;
		const st = { id: this.nextId++, base, name: `${base}, вантажна${same ? ' ' + (same + 1) : ''}`, cells: [c], axis: p.axis, halt: true, cargo: true, yard: p.yard, side: p.side, up: { speed: 0, pack: 0, reach: 0 } };
		if (size) { st.size = size; st.wing = p.wing; const line = [c, ...p.wing.filter((_, i) => i % 2 === 0)].sort((a, b) => a - b); for (let i = 1; i < line.length; i++) this.linkRoad(line[i - 1], line[i]); }
		this.halts.push(st); for (const k of p.cells) { this.haltAt[k] = st.id; this.tree[k] = 0; }
		this.listen('station', st); this.touchRoad(p.cells); return st;
	},
	slots(q) { return SLOTS[q.lvl || 0]; },
	/** Депо машин або потягів за номером. */
	garage(i) { return this.depot(i) || this.shed(i); },
	/** Додає депо місць. */
	expand(q) { const n = q?.lvl || 0; if (!q || n >= SLOT_PRICE.length || !this.pay(SLOT_PRICE[n], 'build')) return null; q.lvl = n + 1; this.fillDepot(q); this.listen('station', q); return q; },
	planDepot(c, dir) {
		let why = '';
		if (this.siteAt[c] >= 0 || this.rail[c] || this.hasRoad(c) || this.shedAt[c]) why = 'Тут зайнято';
		else if (this.platformBy(c)) why = 'Тут платформа станції. Поставте депо далі від неї';
		else if (this.H[c] < 0.25) why = 'Депо не можна ставити на воді';
		const joins = d => { const b = this.next(c, d); return b >= 0 && this.hasRoad(b) && this.roadFree(b, opp(d)) && Math.abs(this.H[b] - this.H[c]) <= 0.5; };
		const to = [dir, (dir + 1) & 3, (dir + 2) & 3, (dir + 3) & 3].find(joins);
		return { cells: [c], dir: to ?? dir, linked: to !== undefined, cost: PRICE.depot, why };
	},
	buildDepot(c, dir) {
		const p = this.planDepot(c, dir);
		if (p.why || !this.pay(p.cost, 'build')) return null;
		const q = { id: this.nextId++, name: `Депо ${this.depots.length + 1}`, cell: c, dir: p.dir };
		this.depots.push(q); this.depotAt[c] = q.id; this.tree[c] = 0;
		if (p.linked) { this.roadKind[c] = this.roadKind[this.next(c, p.dir)]; this.linkRoad(c, this.next(c, p.dir)); }
		this.listen('station', q); this.touchRoad(p.linked ? [c, this.next(c, p.dir)] : [c]); return q;
	},
	/** Зносить те, що стосується доріг. undefined: тут нема чого зносити. */
	removeRoad(c) {
		if (!this.hasRoad(c)) return undefined;
		if (this.haltAt[c]) c = this.stop(this.haltAt[c]).cells[0]; if (this.depotAt[c]) c = this.depot(this.depotAt[c]).cell;
		if ([...this.cars, ...this.tows].some(t => t.state !== 'depot' && t.path && [-0.2, 0, 0.2].some(q => { const k = this.keyAt(t.path, t.s + q) >> 3; return k === c || (this.haltAt[c] > 0 && this.haltAt[k] === this.haltAt[c]); }))) { this.listen('note', 'Тут саме їде машина'); return false; }
		const halt = this.haltAt[c], depot = this.depotAt[c];
		if (halt) {
			if (this.cars.some(t => t.stops.includes(halt))) { this.listen('note', 'Зупинкою користується машина. Спершу продайте її'); return false; }
			if (this.ships.some(t => t.stops.includes(halt))) { this.listen('note', 'Портом користується корабель. Спершу продайте його'); return false; }
			if (this.planes.some(t => t.stops.includes(halt) || t.park === halt || t.trip?.a === halt || t.trip?.b === halt)) { this.listen('note', 'Аеропортом користується літак. Спершу продайте його'); return false; }
			if (!this.pay(this.stop(halt).air ? DOZER.airport : this.stop(halt).port ? DOZER.port : this.stop(halt).gate === undefined && this.stop(halt).cargo ? DOZER.dock * DOCKS[this.stop(halt).size || 0].cells : DOZER.halt, 'build')) return false;
			const cells = this.landOf(this.stop(halt)), air = this.stop(halt).air, own = this.sites[this.stop(halt).gate];
			for (const k of cells) this.haltAt[k] = 0; this.halts = this.halts.filter(q => q.id !== halt); this.forgetStop(halt);
			if (air) this.listen('soil', cells); this.listen('station', null); if (own) this.listen('gate', own); this.listen('rail', cells); this.seaChanged(); return true;
		}
		if (depot) {
			if (this.cars.some(t => t.depot === depot)) { this.listen('note', 'До депо приписано машини. Спершу продайте їх'); return false; }
			if (this.tows.some(u => u.depot === depot) || this.cars.some(t => t.fix?.kind === 'shop' && t.at4 >> 2 === c)) { this.listen('note', 'На СТО цього депо ремонтують машину. Зачекайте'); return false; }
			if (!this.pay(DOZER.depot, 'build')) return false; const land = this.depotLand(this.depot(depot)); for (const k of land) this.depotAt[k] = 0; this.listen('soil', land);
			this.depotAt[c] = 0; this.depots = this.depots.filter(q => q.id !== depot); this.listen('station', null);
		} else if (this.siteAt[c] >= 0 && !this.addedAt(c)) { this.listen('note', 'Вулиці звільняться, коли знесете всі будинки міста'); return false; } else if (!this.pay(DOZER.road, 'build')) return false; else if (this.siteAt[c] >= 0) this.freeStreet(c);
		const cells = [c];
		for (let d = 0; d < 4; d++) if (this.road[c] >> d & 1) { const e = this.next(c, d); this.road[e] &= ~(1 << opp(d)); cells.push(e); }
		this.road[c] = this.roadKind[c] = 0; this.touchRoad(cells); return true;
	},
	/** Вулиці міста: хрест, який довшає з рівнем, а з версії 4.1 план із towns.js. Повертає змінені клітинки. */
	streets(s) {
		if (s.form) return this.growStreets(s);
		const r = s.level >= 5 ? 4 : s.level >= 3 ? 3 : 2, out = [], kind = s.level >= 4 ? 2 : 1, pave = c => { if (!this.road[c]) this.roadKind[c] = kind; else if (this.roadKind[c] < kind) { this.roadKind[c] = kind; out.push(c); } }; // бруківка, а з четвертого рівня асфальт
		for (let d = 0; d < 4; d++) {
			let a = id(s.x, s.z);
			for (let i = 1; i <= r; i++) {
				const b = this.next(a, d); if (b < 0) break;
				const own = this.siteAt[b] === s.id && !s.homes.includes(b) && !this.civicAt(b), free = this.siteAt[b] < 0 && !this.rail[b] && !this.haltAt[b] && !this.depotAt[b] && this.H[b] > 0.25 && Math.abs(this.H[b] - this.H[a]) <= 0.5;
				if (!own && !free) break;
				if (!own) this.claim(s, b); pave(a); pave(b);
				if (!(this.road[a] >> d & 1)) { this.linkRoad(a, b); out.push(a, b); }
				a = b;
			}
		}
		return out;
	},

	// --- Машини -----------------------------------------------------------------------
	goalsOf(q, cells) { if (q.gate !== undefined && this.headOn(q)) return [q.cells[0] * 4 + q.side]; return q.halt ? (cells || (q.cargo && !q.port && !q.air ? this.gatesOf(q) : [q.cells[0]])).flatMap(c => (q.axis ? [1, 3] : [0, 2]).map(h => c * 4 + h)) : [q.cell * 4 + opp(q.dir)]; },
	roadRoute(state, q, cells) {
		const out = Object.values(this.leg(state >> 2, state & 3, this.goalsOf(q, cells), this.road));
		return out.length ? out.reduce((a, b) => (b.cost < a.cost ? b : a)) : null;
	},
	/** Депо, з якого можна пустити машину цим маршрутом, або текст, чому не можна. */
	carStart(stops, type = 0) {
		const st = stops.map(i => this.stop(i));
		if (st.length < 2 || st.some(q => !q?.halt || q.port || q.air)) return 'Виберіть дві зупинки';
		if (!CARS[type].bus && st.some(q => !q.cargo)) return 'Вантажівка заїжджає лише на заводи й міські склади';
		for (let i = 0; i < st.length; i++) if (!this.roadRoute(this.goalsOf(st[i])[0], st[(i + 1) % st.length])) return 'Ці зупинки не з\'єднані дорогою';
		if (!this.depots.length) return 'Потрібне депо: поставте його біля дороги';
		let best = null, full = false;
		for (const q of this.depots) {
			const r = this.roadRoute(this.goalsOf(q)[0], st[0]); if (!r) continue;
			if (this.cars.filter(t => t.depot === q.id).length >= this.slots(q)) { full = true; continue; }
			if (!best || r.cost < best.cost) best = { q, cost: r.cost };
		}
		return best ? best.q : full ? 'У депо немає місця. Розширте його або збудуйте ще одне' : 'Жодне депо не з\'єднане дорогою з цими зупинками';
	},
	carUnlocked(m) { return this.opened(CARS[m]); },
	buyCar(type, stops) {
		const q = this.carStart(stops, type), k = CARS[type];
		if (typeof q === 'string') { this.listen('note', q); return null; }
		if (!this.carUnlocked(type) || !this.pay(k.price, 'trains')) return null;
		const f = this.forecast(stops, { type });
		const t = {
			id: this.nextId++, name: this.nextName(k.name), type, stops: [...stops], depot: q.id, full: false, home: false,
			cars: [{ cargo: f[0] ? f[0].cargo : k.bus ? 'pax' : 'coal', n: 0, from: -1, at: 0, src: 0 }],
			at4: this.goalsOf(q)[0], start: HOME_AT, path: null, s: 0, next: 0, v: 0, state: 'depot', wait: 0, stuck: 0, earned: 0, route: this.routeFor('road', stops).id,
		};
		this.cars.push(t); this.listen('trains'); return t;
	},
	sellCar(t) { this.money += Math.round(CARS[t.type].price * 0.6); this.cars = this.cars.filter(q => q !== t); this.listen('trains'); },
	/** Відкликати в депо або знову випустити на маршрут. */
	sendHome(t, home) {
		t.home = home;
		if (t.state === 'load') { t.state = 'run'; t.wait = 0; this.dispatch(t); }
		else if (t.state === 'run' || t.state === 'lost') this.turnCar(t);
	},
	target(t) { return t.home ? this.depot(t.depot) : this.stop(t.stops[t.next]); },
	/** Новий відрізок шляху зі стоянки: at4 = клітинка * 4 + курс, start = місце в клітинці. */
	dispatch(t) {
		const to = this.target(t), out = this.garaged(t), from = out ? [t.at4, (t.at4 & ~3) + opp(t.at4 & 3)] : [t.at4]; // з гаража виїжджаємо в той бік, куди ближче
		if (out && !t.home && this.gatesOf(to).includes(t.at4 >> 2)) { t.state = 'load'; t.wait = 0; return true; }
		const find = cells => from.map(k => this.roadRoute(k, to, cells)).filter(Boolean).reduce((a, b) => (a && a.cost <= b.cost ? a : b), null), r = (!t.home && find(this.bayFor(t, to))) || find();
		if (!r) { this.loseCar(t); return false; }
		this.settleOver(t); delete t.hold; t.path = this.carPath(r.states, t.home, (out ? 1 : 0) + this.intoYard(t, r.states)); t.s = out ? 0 : t.start; t.stuck = 0; t.state = 'run'; return true;
	},
	/** 2, коли шлях states закінчується у воротах складу. */
	intoYard(t, states) { return !t.home && !CARS[t.type].bus && this.yardOf(states[states.length - 1] >> 2) === this.target(t) ? 2 : 0; },
	loseCar(t) { if (t.state !== 'lost') { t.state = 'lost'; t.v = 0; this.listen('note', `${t.name}: немає дороги до «${this.target(t)?.name || ''}»`, t); } },
	turnCar(t, cells) { // машина в дорозі: доїжджає клітинку й шукає новий шлях
		if (!t.path || this.garaged(t)) { this.dispatch(t); return; }
		const p = t.path; if (p.yard & 2 && t.s > p.in) { t.turned = true; return; } // уже повертає у ворота: новий шлях почне з гаража
		 let i = 0; while (i + 1 < p.marks.length && p.marks[i + 1] <= t.s) i++; const keep = i === 0 && p.yard & 1, gate = !CARS[t.type].bus && this.yardOf(p.states[i] >> 2), edge = gate && gate === this.target(t) ? (this.yardFrame(gate, 0, p.states[i] & 3).way < 0 ? 0 : 0.45) : STOP_AT;
		const st = p.states, local = t.s - p.marks[i], c = st[i] >> 2, to = this.target(t);
		let states = !keep && local <= edge + 0.02 && this.goalsOf(to, cells).includes(st[i]) ? [st[i]] : null; // уже біля самої цілі
		if (!states && i + 1 < st.length && this.road[c] >> (st[i + 1] & 3) & 1) { const r = this.goalsOf(to, cells).includes(st[i + 1]) ? { states: [st[i + 1]] } : this.roadRoute(st[i + 1], to, cells); if (r) states = [st[i], ...r.states]; }
		if (!states) { const r = this.roadRoute(st[i], to, cells); if (r) states = r.states; }
		if (!states) { this.loseCar(t); return; }
		const at = Math.min(local, p.len), over = t.over && [t.over[0] - t.s + at, t.over[1] - t.s + at, ...t.over.slice(2)]; this.settleOver(t); delete t.hold;
		t.path = this.carPath(states, t.home, keep || this.intoYard(t, states) ? (keep ? 1 : 0) + (keep && states.length < 2 ? 0 : this.intoYard(t, states)) : 0); t.s = Math.min(local, t.path.len); t.state = 'run'; if (over && over[1] < t.path.len - 0.2) t.over = t.path.over = over;
	},
	rerouteCars() {
		for (const t of this.cars) {
			if (t.state === 'lost') this.turnCar(t);
			else if (t.state === 'run' && t.path.states.some((k, i, a) => i + 1 < a.length && !(this.road[k >> 2] >> (a[i + 1] & 3) & 1))) this.turnCar(t);
		}
	},
	/** yard: 1 починається в гаражі, 2 закінчується в ньому. Тоді в шляху є in, arc, in1 (рішення, поворот, уже під дахом), out0, out (виїхав з-під даху, уже на смузі). */
	carPath(states, home, yard = 0) {
		const raw = [], marks = [], L = ROAD_LANE, more = {}; let len = 0; if (yard & 1 && !this.yardOf(states[0] >> 2)) yard -= 1; if (yard & 2 && !this.yardOf(states[states.length - 1] >> 2)) yard -= 2;
		const add = (p, key) => { if (raw.length) { const q = raw[raw.length - 1]; len += Math.hypot(p[0] - q[0], p[1] - q[1]); } raw.push([p[0], p[1], len, key]); };
		states.forEach((k, i) => {
			const c = k >> 2, h = k & 3, last = i === states.length - 1, d = last ? h : states[i + 1] & 3, key = (e, half) => c * 8 + e * 2 + half; marks.push(len);
			if ((yard & 1 && !i) || (yard & 2 && last)) {
				const into = i > 0 || !(yard & 1), g = into ? h : d, q = this.yardLine(c, g, into, !i); q.pts.forEach(([pt, half], n) => { if (into && n === q.mark) { more.arc = len; more.farIn = q.far; let j = i; const st = this.yardOf(c); while (j > (yard & 1) && this.yardOf(states[j - 1] >> 2) === st) j--; const own = j; while (j > (yard & 1) && this.cross(this.road, states[j - 1] >> 2)) j--; more.in = Math.max((more.out || 0) + 0.02, marks[j] - (j < own || q.far ? 0.24 : 0.14)); } /* чекаємо до станції, а коли перед нею перехрестя, то до перехрестя */ add(pt, key(g, half)); if (!into && n === q.mark - 1) more.out = len; });
				if (into) { more.in1 = len - 0.5; more.dark = len - 0.08; } else { more.out0 = 0.5; more.brink = this.deepOf(this.yardOf(c)) - 0.54; more.turn = g; more.farOut = q.far; }
			} else if (d === opp(h)) {
				const mx = cx(c) + DX[h] * 0.22, mz = cz(c) + DZ[h] * 0.22;
				for (let t = 0; t <= 4; t++) add(trackPoint(c, h, h, 0.72 * t / 4, L), key(h, t > 2 ? 1 : 0)); (more.turns ||= []).push([len, c * 4 + d]);
				for (let t = 1; t <= 8; t++) { const a = Math.PI * t / 8, u = Math.cos(a) * L, v = Math.sin(a) * L; add([mx - DZ[h] * u + DX[h] * v, mz + DX[h] * u + DZ[h] * v], key(d, 0)); }
				for (let t = 1; t <= 4; t++) add(trackPoint(c, d, d, 0.28 + 0.72 * t / 4, L), key(d, t > 1 ? 1 : 0));
			} else { const end = last ? (home ? HOME_AT : STOP_AT) : 1; for (let t = i ? 1 : 0; t <= 8; t++) add(trackPoint(c, h, d, end * t / 8, L), key(d, end * t / 8 > 0.5 ? 1 : 0)); }
		});
		return { ...resample(raw, len, true), marks, states, home, open: true, ...more, ...(yard ? { yard } : null) };
	},
	stepCars(dt, trains) {
		const busy = new Map(), rails = new Set(), units = this.rolling(), every = units.length ? [...this.cars, ...units] : this.cars, all = every.filter(t => !this.indoors(t)); this.countBays();
		for (const t of all) if (t.state !== 'depot' && t.path) for (const q of [-0.16, 0, 0.16]) busy.set(this.keyAt(t.path, t.s + q), t.id);
		if (all.length) for (const [t, len, far] of trains) for (let q = -len; q <= Math.min(far, 1.2 + t.v * 0.9); q += 0.3) rails.add(this.keyAt(t.path, t.s + q) >> 2); // переїзди, зайняті зараз або за мить
		this.stepLights(dt); this.roadMap = this.occupy(all, this.road, 3, () => 0.16, 0.16, 0.08);
		const spots = this.spots = new Map(); // де стоять машини та куди дивляться, за клітинками
		for (const t of all) if (t.state !== 'depot' && t.path) { const [x, z] = this.at(t.path, t.s), [ax, az] = this.at(t.path, t.s + 0.08), [bx, bz] = this.at(t.path, t.s - 0.08), l = Math.hypot(ax - bx, az - bz) || 1, c = id(Math.round(x), Math.round(z)), e = [t, x, z, (ax - bx) / l, (az - bz) / l, t.over ? 0.12 : t.path.yard && ((t.path.yard & 2 && t.s > t.path.arc) || (t.path.yard & 1 && t.s < t.path.out)) ? 0.24 : 0]; if (spots.has(c)) spots.get(c).push(e); else spots.set(c, [e]); }
		for (const t of this.cars) { this.seat(t.own); this.driveCar(t, dt, busy, rails); }
		for (const u of this.units) this.driveUnit(u, dt, rails); for (const u of [...this.tows]) this.driveTow(u, dt, rails);
	},
	/** Найближча машина попереду в тій самій смузі: [машина, відстань між серединами] або null. */
	leader(t) {
		const p = t.path, far = 0.8 + extra(t) + t.v * t.v / 14; let [lx, lz] = this.at(p, t.s + 0.06);
		const [mx, mz] = this.at(p, t.s), me = this.spots.get(id(Math.round(mx), Math.round(mz)))?.find(e => e[0] === t); let ux = 0, uz = 0;
		for (let v = -1; me && v <= 1; v++) for (let u = -1; u <= 1; u++) for (const e of this.spots.get(id(Math.round(mx) + u, Math.round(mz) + v)) || []) { // уже торкаються: задній пропускає переднього
			const x = e[1] - me[1], z = e[2] - me[2], on = x * me[3] + z * me[4];
			if (e[0] !== t && Math.hypot(x, z) < 0.16 && e[3] * me[3] + e[4] * me[4] > 0.6 && (on > 0.01 || (on > -0.01 && e[0].id < t.id))) return [e[0], 0.1];
		}
		for (let q = 0.14; q <= far && t.s + q <= p.len + 0.3; q += 0.08) {
			const s = Math.min(p.len, t.s + q), over = t.s + q - s; let [x, z] = this.at(p, s), dx = x - lx, dz = z - lz; const l = Math.hypot(dx, dz);
			if (over > 0) { if (!t.stops || (!ux && !uz)) return null; x += ux * over; z += uz * over; dx = ux; dz = uz; } else { if (l < 0.01) return null; lx = x; lz = z; dx /= l; dz /= l; ux = dx; uz = dz; } // за кінцем шляху дивимось прямо: на зупинці може хтось стояти
			for (let v = Math.round(z - 0.13); v <= Math.round(z + 0.13); v++) for (let u = Math.round(x - 0.13); u <= Math.round(x + 0.13); u++) for (const e of this.spots.get(id(u, v)) || [])
				if (e[0] !== t && ((Math.hypot(e[1] - x, e[2] - z) < 0.12 && e[3] * dx + e[4] * dz > 0.2) || (e[5] && !(me && (me[5] > 0.2 || (e[1] - mx) * dx + (e[2] - mz) * dz < 0.1)) && Math.hypot(e[1] - x, e[2] - z) < e[5]))) return [e[0], q];
		}
		return null;
	},
	driveCar(t, dt, busy, rails) {
		if (t.state === 'lost') return;
		if (t.state === 'broken') { this.stepBroken(t, dt); return; }
		if (t.state === 'depot') {
			if (t.fix && this.inShop(t, dt)) return; if (t.home) return;
			const q = this.depot(this.depotAt[t.at4 >> 2]) || this.depot(t.depot), door = q.cell * 8 + q.dir * 2 + 1; t.stuck += dt;
			for (let k = 0; k < 8 && t.stuck < 20; k++) if (busy.has(q.cell * 8 + k)) return;
			t.stuck = 0; if (this.dispatch(t)) busy.set(door, t.id); return;
		}
		if (t.state === 'load') { t.v = 0; this.visit(t, dt); if (t.state === 'run') this.dispatch(t); return; }
		if (this.passing.has(t.id) && t.v < 0.05) { t.v = 0; return; } // саме об'їжджають: рушимо, коли проїдуть
		if (t.path.yard & 1 && t.s < 0.01) { if (!this.mayLeave(t)) { t.v = 0; t.stuck += dt; return; } t.s = 0.02; t.stuck = 0; const c = t.path.states[0] >> 2, b = this.yards.get(c); if (b) b.out = { id: t.id, far: t.path.farOut }; }
		const p = t.path, left = p.len - t.s, here = this.keyAt(p, t.s + 0.16), ahead = this.keyAt(p, t.s + 0.42), next = this.leader(t); if (t.over && t.s >= t.over[1]) this.settleOver(t); let gap = 0.37, late = 9;
		if (next && !t.over && this.parked(next[0]) && this.overtake(t, next) === 1) gap = 0.6; // лишаємо місце, щоб вирулити
		if (p.yard & 2 && t.s > p.arc - 0.3 || p.yard & 1 && t.s < p.out) late = 1.3; // двором їдемо поволі
		const [x, z] = this.at(p, t.s), [bx, bz] = this.at(p, t.s - 0.3), climb = Math.max(-0.05, Math.min(0.5, (this.deck(x, z) - this.deck(bx, bz)) * 2));
		let top = Math.min(late, CARS[t.type].speed * (1 - climb), ROADS[this.roadKind[here >> 3]].speed, Math.sqrt(2 * 2.5 * left) + 0.08), halt = false;
		const door = p.yard & 2 && t.s <= p.in && p.in - t.s < 0.2 + t.v * t.v / 12, full = door && !this.mayEnter(t); if (full) delete t.pass; // хто чекає місця на складі, не займає перехрестя попереду
		const gate = full ? { top: 99, wait: false, red: false } : this.gate(t, 0.16, this.road, this.roadMap, 3, 7, busy);
		if (ahead !== here && ahead >> 3 !== here >> 3 && this.rail[ahead >> 3] && rails.has(ahead >> 3)) halt = true; // пропускаємо потяг
		else if (ahead !== here && ahead >> 3 !== here >> 3 && this.rail[ahead >> 3] && t.stuck < 12 && (busy.get(this.keyAt(p, t.s + 1.45)) ?? t.id) !== t.id) { halt = true; t.stuck += dt; } // не стаємо на рейках, коли за ними затор
		else if (next && t.stuck < (next[0].state === 'lost' ? 12 : 40)) { top = Math.min(top, Math.sqrt(14 * Math.max(0, next[1] - gap - extra(t) - extra(next[0])))); if (t.v < 0.1) t.stuck += dt; else t.stuck = 0; } // черга: тримаємо дистанцію
		else if (gate.wait) { if (!gate.red) t.stuck += dt; } else if (!next) t.stuck = 0;
		if (gate.red) t.red = true; else delete t.red;
		if (this.walk?.length && !this.team) { // люди в кожного гравця свої, тому в спільній грі вони чекають самі; // пропускаємо пішоходів на переході, але не довше за шість секунд
			let stop = 9; for (let l = 0.32; l < 0.9 && stop === 9; l += 0.08) if (l < left) { const [a, b] = this.at(p, t.s + l); if (this.walk.some(q => Math.hypot(q[0] - a, q[1] - b) < 0.17)) stop = l; }
			if (stop < 9 && (t.polite || 0) < 6) { t.polite = (t.polite || 0) + dt; top = Math.min(top, Math.sqrt(11 * Math.max(0, stop - 0.34))); } else if (stop === 9) delete t.polite;
		}
		top = Math.min(top, gate.top); if (halt) top = 0; let stay = false;
		if (door) { // ворота попереду: чекаємо, доки звільняться місце й смуга
			if (gate.wait && p.arc - p.in > 1.3 || full) { stay = true; t.hold = (t.hold || 0) + dt; top = Math.min(top, Math.sqrt(12 * (p.in - t.s))); } else if (!(t.hold > 0.5) || t.v > 0.3) delete t.hold;
		}
		const back = this.turnAt(t), line = back ?? (p.yard ? this.yieldAt(t) : null); if (line !== null) { top = Math.min(top, Math.sqrt(10 * line)); if (t.v < 0.1) { if (back !== null || p.yard & 1 && t.s <= p.brink) t.stuck += dt; else t.hold = (t.hold || 0) + dt; } } else if (p.yard & 2 && t.s > p.in && t.v > 0.3) delete t.hold;
		t.v = top < t.v ? Math.max(top, t.v - 7 * dt) : Math.min(top, t.v + 1.8 * dt);
		this.burn(t, CARS[t.type], Math.min(t.v * dt, left), t.cars[0].n / CARS[t.type].cap, climb);
		if (line !== null && t.v * dt >= line) { t.s += line; t.v = 0; return; }
		if (stay && t.s + t.v * dt >= p.in) { t.s = p.in; t.v = 0; if (Math.floor(t.hold) > Math.floor(t.hold - dt)) this.otherBay(t); return; }
		if (p.yard & 2 && t.s <= p.in && t.s + t.v * dt > p.in) { delete t.hold; const c = p.states[p.states.length - 1] >> 2, b = this.yards.get(c), into = { id: t.id, far: p.farIn }; if (b) { b.n++; b.into = into; } else this.yards.set(c, { n: 1, into, out: null }); }
		if (t.v * dt < left && left > 0.01) { t.s += t.v * dt; this.wear(t, t.v * dt, next); return; }
		t.s = p.len; t.v = 0; t.wait = 0; t.at4 = p.states[p.states.length - 1]; if (t.over) this.settleOver(t);
		if (t.turned) { delete t.turned; t.state = 'run'; t.start = STOP_AT; this.dispatch(t); return; }
		if (t.home) { t.state = 'depot'; t.start = HOME_AT; t.stuck = 0; } else { t.state = 'load'; t.start = STOP_AT; }
	},
};

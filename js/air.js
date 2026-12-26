// Аеропорти й літаки. Аеропорт лежить у списку halts з позначкою air: від 6 до 12 клітинок завдовжки (len), смуг (strips) від однієї до трьох, кожна зі своїми стоянками.
//
// Місцеві координати аеропорту: x уздовж смуги від середини, z упоперек (-1 смуга, 0 стоянки, 1 термінал).
// Політ (trip) повністю визначають аеропорти, напрямки смуг і стоянки, тому в збереженні лежить лише він, а шлях будуємо знову.
import { N, DX, DZ, DECK, PRICE, DOZER, WAGON_CAP, id, cx, cz, resample } from './sim.js';
import { Exact as Math } from './exact.js';

export const PLANES = [
	{ name: 'Ластівка', kind: 'пасажирський літак', pax: true, price: 3000, speed: 5.5, max: 2, upkeep: 1.5, need: 500, age: 1, gas: 'гас', fuel: 0.9 },
	{ name: 'Пелікан', kind: 'вантажний літак', pax: false, price: 3200, speed: 5, max: 3, upkeep: 1.5, need: 500, age: 1, gas: 'гас', fuel: 1 },
	{ name: 'Альбатрос', kind: 'реактивний лайнер', pax: true, price: 9500, speed: 9, max: 6, upkeep: 3, need: 4000, age: 2, gas: 'гас', fuel: 1.8 },
	{ name: 'Кондор', kind: 'важкий вантажний літак', pax: false, price: 10500, speed: 8, max: 8, upkeep: 3.2, need: 4000, age: 2, gas: 'гас', fuel: 2 },
	{ name: 'Журавель', kind: 'широкий лайнер', pax: true, price: 18000, speed: 9.6, max: 10, upkeep: 4, need: 9000, age: 4, gas: 'гас', fuel: 2.4 },
	{ name: 'Гриф', kind: 'вантажний гігант', pax: false, price: 20000, speed: 8.6, max: 13, upkeep: 4.4, need: 9000, age: 4, gas: 'гас', fuel: 2.8 },
	{ name: 'Стріла', kind: 'надзвуковий лайнер', pax: true, price: 36000, speed: 14, max: 10, upkeep: 6, need: 26000, age: 7, gas: 'гас', fuel: 3.6 },
	{ name: 'Титан', kind: 'шестимоторний велетень', pax: false, price: 40000, speed: 9.4, max: 22, upkeep: 6.4, need: 26000, age: 7, gas: 'гас', fuel: 3.8 },
	{ name: 'Зоря', kind: 'пасажирський космоплан', pax: true, price: 75000, speed: 18, max: 16, upkeep: 9, need: 60000, age: 9, gas: 'водень', fuel: 3.4 },
	{ name: 'Сатурн', kind: 'вантажний космоплан', pax: false, price: 80000, speed: 15, max: 28, upkeep: 9.5, need: 60000, age: 9, gas: 'водень', fuel: 4 },
	{ name: 'Синиця', kind: 'турбогвинтовий лайнер', pax: true, price: 5600, speed: 6.8, max: 4, upkeep: 2.2, need: 700, age: 1, gas: 'гас', fuel: 1.2 },
	{ name: 'Сапсан', kind: 'швидкий бізнес-джет', pax: true, price: 13500, speed: 11.5, max: 6, upkeep: 3.3, need: 6500, age: 3, gas: 'гас', fuel: 1.9 },
	{ name: 'Чапля', kind: 'далекомагістральний лайнер', pax: true, price: 25000, speed: 10.4, max: 13, upkeep: 4.8, need: 14000, age: 5, gas: 'гас', fuel: 2.7 },
	{ name: 'Фрегат', kind: 'двопалубний лайнер', pax: true, price: 32000, speed: 10.0, max: 18, upkeep: 5.6, need: 19000, age: 6, gas: 'гас', fuel: 3.2 },
	{ name: 'Колібрі', kind: 'електричний лайнер', pax: true, price: 54000, speed: 13, max: 17, upkeep: 5.8, need: 36000, age: 8, gas: 'струм', fuel: 2.2 },
	{ name: 'Гусак', kind: 'чотиримоторний вантажний літак', pax: false, price: 6200, speed: 6.2, max: 5, upkeep: 2.4, need: 700, age: 1, gas: 'гас', fuel: 1.4 },
	{ name: 'Орел', kind: 'реактивний вантажний літак', pax: false, price: 15000, speed: 8.8, max: 10, upkeep: 3.8, need: 6500, age: 3, gas: 'гас', fuel: 2.3 },
	{ name: 'Беркут', kind: 'далекомагістральний вантажний літак', pax: false, price: 30000, speed: 9.6, max: 17, upkeep: 5.4, need: 19000, age: 6, gas: 'гас', fuel: 3.2 },
	{ name: 'Ворон', kind: 'літаюче крило', pax: false, price: 58000, speed: 12.5, max: 25, upkeep: 7, need: 36000, age: 8, gas: 'водень', fuel: 3 },
];
/** Що беруть вантажні літаки: сировина для неба заважка. */
export const AIR_CARGO = ['food', 'planks', 'steel', 'toys', 'furniture', 'cable', 'alu', 'tech', 'meds', 'plastic', 'tyres', 'motors', 'chips', 'computers', 'robots', 'atomfuel', 'scanners', 'battery', 'solar', 'alloy', 'sats', 'moon'];
export const AIR_REACH = 5, FIELDS = [6, 8, 10, 12], STRIPS = 3; // довжина смуги в клітинках і скільки смуг буває
const EXTRA = 300, STRIP = 1500; // ціна кожної зайвої клітинки довжини й кожної зайвої смуги
/** Розмір аеропорту: половина довжини, смуги, місця стоянок уздовж нього. Аеропорти до версії 5.8 мали 6 клітинок і одну смугу. */
export const halfOf = st => (st.len || 6) / 2, stripsOf = st => st.strips || 1, baysOf = st => { const n = halfOf(st); return Array.from({ length: n * stripsOf(st) }, (_, i) => (i % n - (n - 1) / 2) * 1.7); };
/** Кожна смуга має власні стоянки, тому смуги не заважають одна одній. Нульова перед терміналом, перша за ним (та сама половина, повернута навколо термінала), друга з власним терміналом далі. [знак, зсув упоперек]. */
const FRAME = [[1, 0], [-1, 1.95], [1, 5.1]], ROWS = [3, 5, 8], LINE = -1.08;
export const stripRow = r => r === -1 || r === 3 || r === 4;
const lineAt = (st, bay) => (bay || 0) / halfOf(st) | 0; // на чиїй половині стоянка
const PARK = 0.15; // вісь смуги й місце стоянки впоперек аеропорту
const R = 2.4, TAXI = 1.2, LAND = 2.6, SLOPE = 9, FINAL = 3, APART = 10, UNEVEN = 0.8;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * (3 - 2 * t);
const spin = a => { const v = ((a % TAU) + TAU) % TAU; return v > TAU - 1e-6 ? 0 : v; };

/** Найкоротша плавна дуга між двома курсами (дуга, пряма, дуга): [x, z, кут] -> {len, points}. */
function curve(a, b) {
	let best = null; const mid = (p, g) => [p[0] - Math.sin(p[2]) * R * g, p[1] + Math.cos(p[2]) * R * g];
	for (const g of [1, -1]) for (const h of [1, -1]) {
		const p = mid(a, g), q = mid(b, h), dx = q[0] - p[0], dz = q[1] - p[1], far = Math.hypot(dx, dz); if (g !== h && far < 2 * R) continue;
		const line = g === h ? far : Math.sqrt(far * far - 4 * R * R), way = Math.atan2(dz, dx) + (g === h ? 0 : g * Math.atan2(2 * R, line)), t1 = spin((way - a[2]) * g), t2 = spin((b[2] - way) * h), len = (t1 + t2) * R + line;
		if (!best || len < best.len) best = { len, p, q, g, h, way, t1, t2 };
	}
	const { p, q, g, h, way, t1, t2, len } = best, on = (c, s, k) => [c[0] + Math.sin(k) * R * s, c[1] - Math.cos(k) * R * s];
	return { len, points() { const out = []; for (let i = 0, n = Math.ceil(t1 * 12) + 1; i <= n; i++) out.push(on(p, g, a[2] + g * t1 * i / n)); for (let i = 0, n = Math.ceil(t2 * 12) + 1; i <= n; i++) out.push(on(q, h, way + h * t2 * i / n)); return out; } };
}

export const airMethods = {
	plane(i) { return this.planes.find(t => t.id === i); },

	// --- Аеропорти ------------------------------------------------------------------------------
	planAirport(c, dir, len = 6, strips = 1) {
		len = FIELDS.includes(len) ? len : 6; strips = Math.max(1, Math.min(STRIPS, strips | 0));
		let first = null;
		for (let k = 0; k < 4; k++) { const p = this.fitAirport(c, (dir + k) & 3, len, strips); if (!p.why) return p; first ||= p; }
		return first;
	},
	fitAirport(c, side, len = 6, strips = 1) {
		const nx = DX[side], nz = DZ[side], rows = ROWS[strips - 1], sh = (rows - 3) >> 1, X = cx(c) - nx * sh, Z = cz(c) - nz * sh, cells = []; let why = '';
		for (let z = -1; z < rows - 1; z++) for (let i = -len / 2; i < len / 2; i++) { const x = X + nz * i + nx * z, y = Z - nx * i + nz * z; cells.push(x < 2 || y < 2 || x > N - 3 || y > N - 3 ? -1 : id(x, y)); }
		const on = cells.filter(k => k >= 0), level = Math.max(DECK, on.reduce((s, k) => s + this.H[k], 0) / on.length);
		if (on.length < cells.length) why = 'Аеропорт не поміщається біля краю світу';
		else if (on.some(k => this.busy(k) || this.stationAt[k] || this.shedAt[k])) why = `Тут зайнято: аеропорту потрібне вільне місце ${len} на ${rows} клітинок`;
		else if (on.some(k => this.H[k] < 0.25)) why = 'Аеропорт не можна ставити на воді';
		else if (on.some(k => Math.abs(this.H[k] - level) > UNEVEN)) why = 'Занадто нерівно: знайдіть рівніше місце або вирівняйте землю в «Редагуванні»';
		let soil = why ? 0 : on.reduce((s, k) => s + Math.ceil(Math.abs(this.H[k] - level) * DOZER.soil) + (this.tree[k] ? PRICE.tree : 0), 0), flat = Math.round(level * 100) / 100, inside = new Set(on), ring = why ? [] : this.levelPad(on, flat).list.filter(([k]) => !inside.has(k)); soil += ring.reduce((n, [k, h]) => n + Math.ceil(Math.abs(this.H[k] - h) * DOZER.soil), 0); // смужка довкола, щоб сусідній схил не накривав смугу
		return { cells: on, side, len, strips, level: flat, ring, mid: [X - nz / 2, Z + nx / 2], sites: why ? [] : this.near(on, AIR_REACH), soil, cost: PRICE.airport + (len - 6) * EXTRA + (strips - 1) * STRIP + soil, why };
	},
	buildAirport(c, dir, len, strips) {
		const p = this.planAirport(c, dir, len, strips); if (p.why || !this.pay(p.cost, 'build')) return null;
		const base = p.sites[0] ? p.sites[0].name : 'Поле', same = this.halts.filter(s => s.base === base && s.air).length;
		const st = { id: this.nextId++, base, name: `${base}, аеропорт${same ? ' ' + (same + 1) : ''}`, cells: p.cells, axis: 9, halt: true, cargo: true, air: true, flat: 1, mid: p.mid, side: p.side, up: { speed: 0, pack: 0, reach: 0 } }; if (p.len > 6) st.len = p.len; if (p.strips > 1) st.strips = p.strips;
		this.halts.push(st); for (const k of p.cells) { this.haltAt[k] = st.id; this.tree[k] = 0; this.H[k] = p.level; } for (const [k, h] of p.ring) this.H[k] = h;
		this.listen('soil', [...p.cells, ...p.ring.map(q => q[0])]); this.listen('station', st); this.listen('rail', p.cells); return st;
	},
	/** Точка аеропорту st у світі за місцевими координатами половини line. */
	spotAt(st, x, z, line = 0) { const [g, o] = FRAME[line]; x *= g; z = z * g + o; const nx = DX[st.side], nz = DZ[st.side]; return [st.mid[0] + nz * x + nx * z, st.mid[1] - nx * x + nz * z]; },
	fieldY(st) { return Math.max(DECK, this.H[st.cells[0]]) + 0.05; },
	/** Курс на смузі в напрямку d (1 або -1). */
	strip(st, d, line = 0) { d *= FRAME[line][0]; return Math.atan2(-DX[st.side] * d, DZ[st.side] * d); },

	// --- Політ ------------------------------------------------------------------------------------
	hop(a, da, b, db, la = 0, lb = 0) { return curve([...this.spotAt(a, (halfOf(a) + 0.6) * da, LINE, la), this.strip(a, da, la)], [...this.spotAt(b, -(halfOf(b) + FINAL) * db, LINE, lb), this.strip(b, db, lb)]); },
	/** Найкоротший політ із a до b: з якого кінця смуги злітати й сідати. */
	bestTrip(a, b, bay, lb = 0) {
		let best = null; for (const da of [1, -1]) for (const db of [1, -1]) { const { len } = this.hop(a, da, b, db, lineAt(a, bay), lb); if (!best || len < best.len - 0.01) best = { len, da, db }; }
		return { a: a.id, b: b.id, da: best.da, db: best.db, ba: bay, bb: lb * halfOf(b) + (best.db > 0 ? halfOf(b) - 1 : 0), ...(lb ? { lb } : {}) };
	},
	/** Шлях польоту зі стоянки на стоянку з позначками: push, roll, lift, clear, hold, touch, turn. */
	airPath(trip) {
		const a = this.stop(trip.a), b = this.stop(trip.b), raw = [], marks = {}; let len = 0;
		const add = p => { const q = raw[raw.length - 1]; if (q) { const l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l < 1e-4) return; len += l; } raw.push([p[0], p[1], len, 0]); };
		const la = lineAt(a, trip.ba), lb = trip.lb || 0, arc = (st, x, z, r, from, to, line) => { for (let i = 0; i <= 10; i++) { const k = from + (to - from) * i / 10; add(this.spotAt(st, x + Math.cos(k) * r, z + Math.sin(k) * r, line)); } }, P = Math.PI;
		{ // відкочується хвостом на смугу, їде до її краю, розвертається й розганяється
			const h = halfOf(a), d = trip.da, x = baysOf(a)[trip.ba], go = (u, v) => add(this.spotAt(a, u, v, la)); go(x, PARK); arc(a, x + d * 0.5, LINE + 0.5, 0.5, d > 0 ? P : 0, d > 0 ? 1.5 * P : -0.5 * P, la); marks.push = len;
			arc(a, -(h - 0.55) * d, LINE, 0.17, 0.5 * P, d > 0 ? 1.5 * P : -0.5 * P, la); marks.roll = len; go(-1.2 * d, LINE); go(h * d, LINE); marks.lift = marks.roll + 3.4 + (h - 3) * 0.7; marks.clear = marks.lift + 1.2;
		}
		for (const p of this.hop(a, trip.da, b, trip.db, la, lb).points()) add(p);
		{ // сідає, гальмує й завертає на стоянку; якщо проїхав повз, вертається від краю смуги
			const h = halfOf(b), d = trip.db, x = baysOf(b)[trip.bb], go = (u, v) => add(this.spotAt(b, u, v, lb)); go(-(h - 0.6) * d, LINE); marks.touch = len;
			if (x * d > 4 - h) { go(x - 0.5 * d, LINE); marks.turn = len; arc(b, x - 0.5 * d, LINE + 0.5, 0.5, -0.5 * P, d > 0 ? 0 : -P, lb); } else {
				go(1.2 * d, LINE); go((h - 0.55) * d, LINE - 0.17); marks.turn = len; arc(b, (h - 0.55) * d, LINE, 0.17, -0.5 * P, d > 0 ? 0.5 * P : -1.5 * P, lb); go(x + 0.5 * d, LINE); arc(b, x + 0.5 * d, LINE + 0.5, 0.5, -0.5 * P, d > 0 ? -P : 0, lb);
			}
			go(x, PARK);
		}
		marks.hold = Math.max(marks.clear + 0.1, marks.touch - 5.5);
		const w = resample(raw, len, true); let top = 0; for (let i = 0; i < w.n; i += 8) { const x = w.X[i], z = w.Z[i]; if (x > 0 && z > 0 && x < N - 1 && z < N - 1) top = Math.max(top, this.ground(x, z)); }
		const y0 = this.fieldY(a), y1 = this.fieldY(b); return { ...w, open: true, marks, y0, y1, top: Math.max(top + 1.1, y0 + 2.8, y1 + 2.8) };
	},
	/** Висота на відстані s. id розводить літаки по різних висотах. */
	heightAt(p, s, i = 0) {
		const m = p.marks; if (s <= m.lift) return p.y0; if (s >= m.touch) return p.y1; const air = m.touch - m.lift, run = Math.min(SLOPE, air / 2), base = p.y0 + (p.y1 - p.y0) * smooth((s - m.lift) / air);
		return base + (p.top + (i % 4) * 0.35 - base) * smooth(clamp(Math.min(s - m.lift, m.touch - s) / run, 0, 1));
	},
	/** Де літак і куди дивиться: {x, y, z, yaw, pitch, roll, air}. */
	pose(t) {
		if (!t.path) { const st = this.stop(t.park || t.stops[t.next]), line = lineAt(st, t.bay), g = FRAME[line][0], [x, z] = this.spotAt(st, baysOf(st)[t.bay || 0], PARK, line); return { x, z, y: this.fieldY(st), yaw: Math.atan2(DX[st.side] * g, DZ[st.side] * g), pitch: 0, roll: 0, air: false }; }
		const p = t.path, m = p.marks, back = t.s < m.push, lo = back ? 0 : m.push, hi = back ? m.push : p.len;
		const look = s => { const u = this.at(p, clamp(s + 0.12, lo, hi)), v = this.at(p, clamp(s - 0.12, lo, hi)), k = back ? -1 : 1; return Math.atan2((u[0] - v[0]) * k, (u[1] - v[1]) * k); };
		let [x, z] = this.at(p, t.s), yaw = look(t.s), y = this.heightAt(p, t.s, t.id); const air = t.s > m.lift && t.s < m.touch;
		if (t.loop !== undefined) { // коло очікування: завжди праворуч
			const a = Math.atan2(Math.cos(yaw), Math.sin(yaw)), k = a + t.loop / R, mx = x - Math.sin(a) * R, mz = z + Math.cos(a) * R; x = mx + Math.sin(k) * R; z = mz - Math.cos(k) * R; return { x, y, z, yaw: Math.atan2(Math.cos(k), Math.sin(k)), pitch: 0, roll: 0.42, air: true };
		}
		if (!air) return { x, y, z, yaw, pitch: 0, roll: 0, air };
		const pitch = Math.atan2(this.heightAt(p, t.s + 0.3, t.id) - this.heightAt(p, t.s - 0.3, t.id), 0.6), d = look(t.s - 0.45) - look(t.s + 0.45), high = clamp((y - (t.s < p.len / 2 ? p.y0 : p.y1)) * 2, 0, 1);
		return { x, y, z, yaw, pitch: clamp(pitch, -0.35, 0.5) + (t.s > m.touch - 4 ? 0.12 * clamp((t.s - m.touch + 4) / 3, 0, 1) : 0), roll: clamp(Math.atan2(Math.sin(d), Math.cos(d)) * 1.2, -0.5, 0.5) * high, air };
	},

	// --- Літаки --------------------------------------------------------------------------------------
	planeUnlocked(m) { return this.opened(PLANES[m]); },
	/** Чому не можна пустити літак, або порожній текст. */
	planeStart(stops) {
		const st = stops.map(i => this.stop(i)); if (st.length < 2 || st.some(q => !q?.air)) return 'Виберіть два аеропорти';
		return st.some((q, i) => { const o = st[(i + 1) % st.length]; return Math.hypot(q.mid[0] - o.mid[0], q.mid[1] - o.mid[1]) < APART; }) ? `Аеропорти надто близько: між ними має бути хоча б ${APART} клітинок` : '';
	},
	buyPlane(model, stops) {
		const why = this.planeStart(stops), k = PLANES[model]; if (why) { this.listen('note', why); return null; }
		if (!this.planeUnlocked(model) || !this.pay(k.price, 'trains')) return null;
		const f = this.forecast(stops, { plane: model });
		const t = { id: this.nextId++, name: this.nextName(k.name), plane: model, stops: [...stops], full: false, cars: this.hold(k.max, f[0]?.cargo || (k.pax ? 'pax' : 'food')), park: 0, bay: 0, strip: 0, trip: null, path: null, s: 0, next: 0, v: 0, state: 'depot', wait: 0, stuck: 0, earned: 0, route: this.routeFor('air', stops).id };
		this.planes.push(t); this.listen('trains'); return t;
	},
	sellPlane(t) { this.money += Math.round(PLANES[t.plane].price * 0.6); this.planes = this.planes.filter(q => q !== t); this.listen('trains'); },
	/** Вільна стоянка аеропорту i, бажано want, або -1. line: лише біля цієї смуги. */
	freeBay(i, want = -1, line = -1) {
		const st = this.stop(i), h = halfOf(st), m = (h - 1) / 2, busy = b => this.planes.some(q => q.park === i && q.bay === b), all = baysOf(st).map((_, b) => b).filter(b => line < 0 || lineAt(st, b) === line).sort((a, b) => Math.abs(a % h - m) - Math.abs(b % h - m) || a - b);
		return (want >= 0 ? [want, ...all] : all).find(b => !busy(b)) ?? -1;
	},
	stripFree(i, t, line = 0) { return !this.planes.some(q => q !== t && q.strip === i && (q.line || 0) === line); },
	/** Смуга для посадки: та, біля якої найменше літаків, разом із тими, що вже летять туди. */
	landLine(b, t) {
		const n = stripsOf(b); if (n < 2) return 0; const load = Array(n).fill(0); for (const q of this.planes) if (q !== t) { if (q.park === b.id) load[lineAt(b, q.bay)]++; else if (q.trip?.b === b.id) load[q.trip.lb || 0]++; }
		let best = 0; for (let i = 1; i < n; i++) if (load[i] < load[best]) best = i; return best;
	},
	stepPlanes(dt) { for (const t of this.planes) { this.seat(t.own); this.drivePlane(t, dt); } },
	/** Дозвіл на посадку: вільні смуга й стоянка. */
	mayLand(t) {
		const i = t.trip.b, line = t.trip.lb || 0, h = halfOf(this.stop(i)), bay = this.freeBay(i, line * h + (t.trip.db > 0 ? h - 1 : 0), line); if (bay < 0 || !this.stripFree(i, t, line)) return false;
		t.strip = t.park = i; if (line) t.line = line; else delete t.line; t.bay = bay; t.trip = { ...t.trip, bb: bay, ok: true }; t.path = this.airPath(t.trip); t.stuck = 0; delete t.loop; return true;
	},
	drivePlane(t, dt) {
		const k = PLANES[t.plane], here = t.stops[t.next];
		if (t.state === 'depot') { const b = this.freeBay(here); t.stuck += dt; if (b >= 0) { t.park = here; t.bay = b; t.state = 'load'; t.wait = t.stuck = 0; } return; }
		if (t.state === 'load') { t.v = 0; this.visit(t, dt); return; }
		if (!t.trip) { // стоїть готовий і чекає вільної смуги
			const line = lineAt(this.stop(t.park), t.bay); if (!this.stripFree(t.park, t, line)) { t.stuck += dt; return; }
			if (line) t.line = line; else delete t.line; t.trip = this.bestTrip(this.stop(t.park), this.stop(here), t.bay, this.landLine(this.stop(here), t)); t.path = this.airPath(t.trip); t.s = 0; t.strip = t.park; t.stuck = 0;
		}
		const load = t.cars.reduce((s, w) => s + w.n, 0) / (t.cars.length * WAGON_CAP), m = t.path.marks, left = t.path.len - t.s;
		let top = TAXI, up = 0.8;
		if (t.loop !== undefined) top = Math.min(k.speed, 4.5);
		else if (t.s < m.push) top = Math.min(0.5, Math.sqrt(1.2 * (m.push - t.s)) + 0.06);
		else if (t.s < m.roll) top = TAXI;
		else if (t.s < m.touch) { top = Math.min(k.speed * (1 - 0.1 * load), Math.sqrt(LAND * LAND + 2.6 * (m.touch - t.s))); up = t.s < m.lift ? 2.2 : 1.6; }
		else if (t.s < m.turn) top = Math.min(LAND, Math.sqrt(TAXI * TAXI + 1.9 * (m.turn - t.s)));
		else top = Math.min(TAXI, Math.sqrt(1.4 * Math.max(0, left)) + 0.05);
		t.v = top < t.v ? Math.max(top, t.v - 3 * dt) : Math.min(top, t.v + up * dt);
		const way = Math.min(t.v * dt, left); this.burn(t, k, way, load, 0);
		if (t.loop !== undefined) { t.stuck += dt; t.loop += way; if (t.loop < TAU * R) return; const over = t.loop - TAU * R; if (this.mayLand(t)) t.s += over; else t.loop = over; return; }
		if (!t.trip.ok) {
			if (t.park && t.s > m.push) t.park = 0; if (t.strip && t.s > m.clear) t.strip = 0;
			if (t.s + way >= m.hold && !this.mayLand(t)) { t.loop = t.s + way - m.hold; t.s = m.hold; return; }
		}
		t.s += way; if (t.trip.ok && t.path.len - t.s < 0.6) t.strip = 0; // уже звільнив смугу
		if (t.path.len - t.s < 0.01) { t.state = t.trip.b === here ? 'load' : 'run'; t.wait = 0; t.v = 0; t.strip = 0; delete t.line; t.s = 0; t.trip = t.path = null; }
	},
	/** Лінія польоту для карти: лише повітряна частина. */
	airLine(a, b) { const p = this.airPath(this.bestTrip(a, b, halfOf(a) >> 1)), i = Math.floor(p.marks.roll / p.step), j = Math.ceil(p.marks.touch / p.step); return { X: p.X.subarray(i, j), Z: p.Z.subarray(i, j), Y: Float32Array.from({ length: j - i }, (_, k) => this.heightAt(p, (i + k) * p.step) + 0.1), n: j - i }; },
	/** Що зараз робить літак. */
	flightState(t) {
		if (t.state === 'depot') return 'чекає вільної стоянки'; if (t.state === 'load') return t.full && t.wait > 3 ? 'чекає повного завантаження' : 'на стоянці біля термінала';
		if (!t.path) return 'чекає вільної смуги'; if (t.loop !== undefined) return 'кружляє, чекає дозволу на посадку'; const m = t.path.marks, to = this.stop(t.stops[t.next])?.name || '';
		return t.s < m.lift ? 'виїжджає на зліт' : t.s > m.touch ? 'сів і їде до термінала' : t.s > m.touch - SLOPE ? `заходить на посадку: ${to}` : `летить: ${to}`;
	},
};

// Порти й кораблі. Порт лежить у списку halts з позначкою port: клітинка суші та причал (yard) поруч на воді.
import { N, DX, DZ, PRICE, WAGON_CAP, Heap, opp, id, cx, cz, resample } from './sim.js';
import { Exact as Math } from './exact.js';

export const SHIPS = [
	{ name: 'Чайка', kind: 'катер', price: 1000, speed: 1.4, max: 4, upkeep: 0.6, need: 0, gas: 'дизель', fuel: 0.45 },
	{ name: 'Дельфін', kind: 'пароплав', price: 3400, speed: 1.6, max: 8, upkeep: 1.4, need: 1000, age: 1, gas: 'вугілля', fuel: 1.1 },
	{ name: 'Кит', kind: 'контейнеровоз', price: 9000, speed: 1.9, max: 14, upkeep: 2.6, need: 4000, age: 2, gas: 'дизель', fuel: 1.9 },
	{ name: 'Касатка', kind: 'газовоз', price: 15000, speed: 2.2, max: 20, upkeep: 3.4, need: 9000, age: 4, gas: 'дизель', fuel: 2.3 },
	{ name: 'Скат', kind: 'судно на підводних крилах', price: 19000, speed: 3.8, max: 14, upkeep: 3.6, need: 18000, age: 6, gas: 'дизель', fuel: 2.6 },
	{ name: 'Нарвал', kind: 'атомний контейнеровоз', price: 32000, speed: 2.8, max: 32, upkeep: 5, need: 26000, age: 7, gas: 'атом', fuel: 1.6 },
	{ name: 'Левіафан', kind: 'корабель без екіпажу', price: 60000, speed: 3.6, max: 44, upkeep: 6.5, need: 60000, age: 9, gas: 'струм', fuel: 2 },
	{ name: 'Качка', kind: 'буксир із баржею', price: 2100, speed: 1.3, max: 7, upkeep: 1, need: 700, age: 1, gas: 'дизель', fuel: 0.7 },
	{ name: 'Лебідь', kind: 'річковий теплохід', price: 5200, speed: 2.4, max: 7, upkeep: 1.9, need: 3000, age: 2, gas: 'дизель', fuel: 1 },
	{ name: 'Морж', kind: 'суховантаж', price: 11500, speed: 1.9, max: 17, upkeep: 3, need: 6500, age: 3, gas: 'дизель', fuel: 2 },
	{ name: 'Пінгвін', kind: 'пором', price: 10500, speed: 2.6, max: 11, upkeep: 2.9, need: 6500, age: 3, gas: 'дизель', fuel: 1.7 },
	{ name: 'Акула', kind: 'танкер', price: 19500, speed: 2.2, max: 26, upkeep: 4, need: 14000, age: 5, gas: 'дизель', fuel: 2.6 },
	{ name: 'Марлін', kind: 'швидкісний катамаран', price: 16500, speed: 3.4, max: 12, upkeep: 3.3, need: 14000, age: 5, gas: 'дизель', fuel: 2.3 },
	{ name: 'Восьминіг', kind: 'контейнерний велетень', price: 46000, speed: 3.1, max: 42, upkeep: 5.8, need: 36000, age: 8, gas: 'газ', fuel: 2.8 },
];

export const PORT_REACH = 4; // берег рідко буває впритул до заводу

export const seaMethods = {
	ship(i) { return this.ships.find(t => t.id === i); },
	/** Вода, якою можна плисти: без мостів і причалів. */
	wet(c) { return this.H[c] < -0.02 && !this.rail[c] && !this.hasRoad(c) && !this.dam?.has(c); },
	/** Відкрита вода: берега немає на жодній сусідній клітинці. */
	open(c) { const x = cx(c), z = cz(c); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = x + a, v = z + b; if (u >= 0 && v >= 0 && u < N && v < N && !this.wet(id(u, v))) return false; } return true; },
	/** Чи досить води навколо клітинки, щоб було куди плисти: ставок не годиться. */
	wide(c) {
		const seen = new Set([c]), todo = [c]; for (let i = 0; i < todo.length && todo.length < 60; i++) for (let d = 0; d < 4; d++) { const e = this.next(todo[i], d); if (e >= 0 && !seen.has(e) && this.wet(e)) { seen.add(e); todo.push(e); } }
		return todo.length >= 60;
	},
	planPort(c, dir) {
		const side = k => [dir, (dir + 1) & 3, (dir + 2) & 3, (dir + 3) & 3].find(d => { const y = this.next(k, d), e = y < 0 ? -1 : this.next(y, d); return e >= 0 && this.wet(y) && this.wet(e) && this.wide(e); });
		if (this.H[c] < 0 && !this.haltAt[c]) { const k = [0, 1, 2, 3].map(d => this.next(c, d)).find(k => k >= 0 && this.H[k] >= 0 && !this.busy(k) && side(k) !== undefined); if (k !== undefined) c = k; } // натиснули на воду біля берега
		let why = '', d;
		if (this.haltAt[c] || this.busy(c)) why = 'Тут зайнято';
		else if (this.H[c] < 0 || this.H[c] > 0.95 || (d = side(c)) === undefined) why = 'Порт ставлять на низькому березі моря або великого озера';
		const yard = why ? -1 : this.next(c, d);
		return { cells: why ? [c] : [c, yard], yard, side: d, sites: why ? [] : this.near([c, yard], PORT_REACH), cost: PRICE.port, why };
	},
	buildPort(c, dir) {
		const p = this.planPort(c, dir); if (p.why || !this.pay(p.cost, 'build')) return null;
		const base = p.sites[0] ? p.sites[0].name : 'Берег', same = this.halts.filter(s => s.base === base && s.port).length;
		const st = { id: this.nextId++, base, name: `${base}, порт${same ? ' ' + (same + 1) : ''}`, cells: [p.cells[0]], axis: 9, halt: true, cargo: true, port: true, yard: p.yard, side: p.side, up: { speed: 0, pack: 0, reach: 0 } };
		this.halts.push(st); for (const k of p.cells) { this.haltAt[k] = st.id; this.tree[k] = 0; }
		this.listen('station', st); this.listen('rail', p.cells); this.seaChanged(); return st;
	},
	/** Де стає корабель: клітинка за причалом. */
	berth(st) { return this.next(st.yard, st.side); },

	// --- Шляхи водою ------------------------------------------------------------------------
	/** Плавний шлях із точки [x, z] до порту st або null. Зустрічні кораблі тримаються правого боку. */
	seaWay(from, st) {
		const a = id(Math.round(from[0]), Math.round(from[1])), b = this.berth(st), name = `${from.join()}:${b}`, had = this.seaCache.get(name); if (had !== undefined) return had;
		const best = new Map([[a, 0]]), prev = new Map(), heap = new Heap(), free = new Map(), open = c => { let v = free.get(c); if (v === undefined) free.set(c, v = this.open(c)); return v; };
		heap.push(0, [a, 0]); let found = a === b;
		for (let n = 0; heap.size && !found && n < 400000; n++) {
			const [, [c, g]] = heap.pop(); if (g > best.get(c)) continue; if (c === b) { found = true; break; }
			const x = cx(c), z = cz(c);
			for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
				if ((!u && !v) || x + u < 0 || z + v < 0 || x + u >= N || z + v >= N) continue;
				const e = c + u + v * N; if (!this.wet(e) || (u && v && (!this.wet(c + u) || !this.wet(c + v * N)))) continue;
				const w = g + (u && v ? 1.414 : 1) * (open(e) ? 1 : 7); if (w < (best.get(e) ?? 1e9)) { best.set(e, w); prev.set(e, c); heap.push(w + Math.hypot(cx(e) - cx(b), cz(e) - cz(b)), [e, w]); }
			}
		}
		if (!found) { this.seaCache.set(name, null); return null; }
		const cells = [b]; while (cells[0] !== a) cells.unshift(prev.get(cells[0]));
		const sight = (i, j) => { const n = Math.ceil(Math.hypot(cx(cells[i]) - cx(cells[j]), cz(cells[i]) - cz(cells[j])) * 3); for (let k = 0; k <= n; k++) { const t = k / n; if (!open(id(Math.round(cx(cells[i]) * (1 - t) + cx(cells[j]) * t), Math.round(cz(cells[i]) * (1 - t) + cz(cells[j]) * t)))) return false; } return true; };
		let line = [[...from]];
		for (let i = 0; i < cells.length - 1;) { let j = Math.min(cells.length - 1, i + 40); while (j > i + 1 && !sight(i, j)) j--; line.push([cx(cells[j]), cz(cells[j])]); i = j; }
		for (let k = 0; k < 3; k++) { const next = [line[0]]; for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]], far = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(0.25, 1.5 / (far || 1)); if (i) next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); if (i + 2 < line.length) next.push([q[0] - (q[0] - p[0]) * t, q[1] - (q[1] - p[1]) * t]); } next.push(line[line.length - 1]); line = next; }
		let len = 0; const raw = line.map((p, i) => { if (i) len += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]); return [p[0], p[1], len, 0]; });
		if (len < 0.1) { raw.push([raw[0][0] + 0.1, raw[0][1], 0.1, 0]); len = 0.1; }
		const w = resample(raw, len, true), X = w.X.slice(), Z = w.Z.slice(); let sum = 0; const right = new Float32Array(w.n), R = 40;
		for (let i = 0; i < w.n; i++) right[i] = open(id(Math.round(X[i]), Math.round(Z[i]))) ? 0.35 : 0;
		for (let i = -R; i < w.n; i++) { // зсув праворуч наростає поступово й зникає біля берега
			sum += (right[i + R] || 0) - (right[i - R - 1] || 0); if (i < 0) continue;
			const a = Math.max(0, i - 4), b = Math.min(w.n - 1, i + 4), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1, off = sum / (2 * R + 1) * Math.min(1, i / R, (w.n - 1 - i) / R);
			w.X[i] = X[i] - dz / l * off; w.Z[i] = Z[i] + dx / l * off;
		}
		w.open = true; this.seaCache.set(name, w); return w;
	},
	/** Берег, мости або причали змінилися: шляхи шукаємо знову. */
	seaChanged() {
		this.seaCache.clear();
		for (const t of this.ships) {
			if (t.state === 'lost') { this.sail(t); continue; }
			if (t.state !== 'run') continue;
			const p = t.path; let cut = false; for (let i = Math.floor(t.s / p.step); i < p.n; i += 6) if (!this.wet(id(Math.round(p.X[i]), Math.round(p.Z[i])))) cut = true;
			if (cut) { t.from = this.at(p, t.s); this.sail(t); }
		}
	},
	/** Вирушити з місця t.from до наступного порту. */
	sail(t) {
		const p = this.seaWay(t.from, this.stop(t.stops[t.next]));
		if (!p) { if (t.state !== 'lost') { t.state = 'lost'; t.v = 0; this.listen('note', `${t.name}: ${this.severed(t)?.brief || 'немає шляху водою'}`, t); } return; }
		t.path = p; t.s = 0; t.state = 'run';
	},

	// --- Кораблі ------------------------------------------------------------------------------
	shipUnlocked(m) { return this.opened(SHIPS[m]); },
	/** Чому не можна пустити корабель, або порожній текст. */
	shipStart(stops) {
		const st = stops.map(i => this.stop(i)); if (st.length < 2 || st.some(q => !q?.port)) return 'Виберіть два порти';
		for (let i = 0; i < st.length; i++) { const b = this.berth(st[i]); if (!this.seaWay([cx(b), cz(b)], st[(i + 1) % st.length])) return 'Між цими портами немає шляху водою: заважає суша або міст'; }
		return '';
	},
	hold(n, cargo) { return Array.from({ length: n }, () => ({ cargo, n: 0, from: -1, at: 0, src: 0 })); },
	buyShip(model, stops) {
		const why = this.shipStart(stops), k = SHIPS[model]; if (why) { this.listen('note', why); return null; }
		if (!this.shipUnlocked(model) || !this.pay(k.price, 'trains')) return null;
		const f = this.forecast(stops), b = this.berth(this.stop(stops[0]));
		const t = { id: this.nextId++, name: this.nextName(k.name), ship: model, stops: [...stops], full: false, cars: this.hold(k.max, f[0]?.cargo || 'pax'), from: [cx(b), cz(b)], path: null, s: 0, next: 0, v: 0, state: 'depot', wait: 0, stuck: 0, earned: 0, route: this.routeFor('sea', stops).id };
		this.ships.push(t); this.listen('trains'); return t;
	},
	sellShip(t) { this.money += Math.round(SHIPS[t.ship].price * 0.6); this.ships = this.ships.filter(q => q !== t); this.listen('trains'); },
	stepShips(dt) { for (const t of this.ships) { this.seat(t.own); this.driveShip(t, dt); } },
	driveShip(t, dt) {
		if (t.state === 'lost') return;
		const k = SHIPS[t.ship], port = t.stops[t.next], taken = () => this.ships.some(q => q !== t && q.state === 'load' && q.stops[q.next] === port);
		if (t.state === 'depot') { t.stuck += dt; if (!taken() || t.stuck > 30) { t.state = 'load'; t.stuck = 0; t.wait = 0; } return; }
		if (t.state === 'load') {
			t.v = 0; this.visit(t, dt);
			if (t.state === 'run') { const b = this.berth(this.stop(port)); t.from = [cx(b), cz(b)]; this.sail(t); }
			return;
		}
		const p = t.path, load = t.cars.reduce((s, w) => s + w.n, 0) / (t.cars.length * WAGON_CAP); let left = p.len - t.s;
		if (left < 2.4 && t.stuck < 40 && taken()) { t.stuck += dt; left -= 2; } else if (left > 2.4) t.stuck = 0; // чекає вільного причалу
		const top = left <= 0 ? 0 : Math.min(k.speed * (1 - 0.15 * load), Math.sqrt(2 * 0.45 * left) + 0.05);
		t.v = top < t.v ? Math.max(top, t.v - 1.2 * dt) : Math.min(top, t.v + 0.35 * dt);
		const way = Math.min(t.v * dt, p.len - t.s); this.burn(t, k, way, load, 0); t.s += way;
		if (p.len - t.s < 0.01) { t.s = p.len; t.v = 0; t.state = 'load'; t.wait = 0; t.stuck = 0; }
	},
};

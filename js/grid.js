// Електрика: опори з дротами від електростанції до міст і заводів. Методи додаються до класу Sim у кінці sim.js.
// Опора стоїть у кутку клітинки й не заважає дорогам і коліям. poles: клітинка -> {own, to: сусідні опори}.
import { N, SITES, DOZER, id, cx, cz } from './sim.js';
import { Exact as Math } from './exact.js';

export const WIRE_REACH = 2, POLE = { water: 40, longest: 120, cross: 5 }; // над водою дроти тягнуться від берега до берега, до cross кроків опори
/** Види опор. span: відстань між сусідніми, high: висота дроту, wide: на скільки дроти розведені. Номер виду збережено в островах: нові лише в кінець. */
export const POLES = [
	{ name: 'Дерев\'яна', full: 'Дерев\'яна опора', price: 30, span: 4, high: 1.12, wide: 0.08 },
	{ name: 'Бетонна', full: 'Бетонна опора', price: 52, span: 6, high: 1.45, wide: 0.13 },
	{ name: 'Металева', full: 'Металева вежа', price: 95, span: 10, high: 2.1, wide: 0.24 },
	{ name: 'Магістральна', full: 'Магістральна вежа', price: 165, span: 16, high: 3, wide: 0.36 },
];
const TARIFF = 0.2, BURN = 0.03, STORE = 400, HEAT = { coal: 1, fuel: 2.5, atomfuel: 9 }; // монет за одиницю струму за секунду, палива на одиницю струму, запас палива, скільки дає одиниця вантажу
const RING = []; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) RING.push([a, b]); RING.sort((p, q) => p[0] * p[0] + p[1] * p[1] - q[0] * q[0] - q[1] * q[1]);

export const gridMethods = {
	freshGrid() { this.poles = new Map(); this.current = { dirty: true, nets: [], sold: [0, 0, 0, 0] }; },
	poleFree(c, x, z) { return x > 0 && z > 0 && x < N - 1 && z < N - 1 && this.siteAt[c] < 0 && !this.stationAt[c] && !this.haltAt[c] && !this.depotAt[c] && !this.shedAt[c]; },
	/** Чи стоятиме опора в клітинці на суші: дивимося на кут, де вона стоїть. */
	ashore(c) { return this.ground(cx(c) + 0.43, cz(c) + 0.43) > 0.02; },
	/** Лінія від a до b: {cells, cost, why, sites}. Кінці самі чіпляються до опор поруч. У воду опор не ставить. */
	planLine(a, b, kind = 0) {
		const K = POLES[kind] || POLES[0];
		const snap = c => { if (this.poles.has(c)) return c; for (const [u, v] of RING.slice(0, 9)) { const x = cx(c) + u, z = cz(c) + v; if (x >= 0 && z >= 0 && x < N && z < N && this.poles.has(id(x, z))) return id(x, z); } return c; };
		a = snap(a); b = snap(b); const dx = cx(b) - cx(a), dz = cz(b) - cz(a), far = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(far / K.span)), cells = []; let why = far > POLE.longest ? 'Задалеко для однієї лінії. Протягніть її частинами' : '', cost = 0;
		const steps = Math.max(1, Math.ceil(far)), spot = t => { // місце опори біля точки t лінії: клітинка, -1 вода, -2 зайнято
			const x0 = Math.round(cx(a) + dx * t), z0 = Math.round(cz(a) + dz * t); let wet = false;
			for (const [u, v] of RING) { const x = x0 + u, z = z0 + v, c = id(x, z); if (x < 0 || x >= N) continue; if (this.poles.has(c)) return c; if (this.poleFree(c, x, z)) { if (this.ashore(c)) return c; wet = true; } }
			return wet ? -1 : -2;
		};
		const put = c => { if (cells.includes(c)) return; const last = cells[cells.length - 1]; if (last !== undefined) { const gap = Math.hypot(cx(c) - cx(last), cz(c) - cz(last)); if (gap > K.span * POLE.cross) why = 'Вода тут заширока для цих опор. Візьміть вищі або ведіть лінію суходолом'; else if (gap > K.span + 3) cost += POLE.water * (Math.ceil(gap / K.span) - 1); } cells.push(c); if (!this.poles.has(c)) cost += K.price; };
		let sea = false; for (let i = 0; i <= n && !why; i++) {
			const hit = spot(i / n); if (hit === -2) { why = 'Тут немає місця для опори'; break; }
			if (hit < 0) { // далі вода: остання опора стає на самому березі
				if (!i || i === n) { why = 'Опори не ставлять у воду. Почніть і закінчіть лінію на березі'; break; }
				if (!sea) for (let k = Math.floor(i * steps / n); k > (i - 1) * steps / n; k--) { const c = spot(k / steps); if (c >= 0) { put(c); break; } } sea = true; continue;
			}
			if (sea) { for (let k = Math.ceil((i - 1) * steps / n); k < i * steps / n; k++) { const c = spot(k / steps); if (c >= 0) { put(c); break; } } sea = false; } if (!why) put(hit);
		}
		if (!why && cells.length < 2) why = 'Протягніть лінію далі'; if (!why && cells.every((c, i) => this.poles.has(c) && (!i || this.poles.get(cells[i - 1]).to.includes(c)))) why = 'Тут уже є лінія';
		const near = new Set(); if (!why) for (const c of cells) for (const s of this.wired5(c)) near.add(s); return { cells: why ? [a, b] : cells, cost, why, sites: [...near].map(i => this.sites[i]) };
	},
	buildLine(a, b, kind = 0) {
		const p = this.planLine(a, b, kind); if (p.why || !this.pay(p.cost, 'build')) return false;
		for (const c of p.cells) if (!this.poles.has(c)) { this.poles.set(c, { own: this.by >= 0 ? this.by : 0, to: [], ...(POLES[kind] && kind ? { kind } : {}) }); this.tree[c] = 0; }
		for (let i = 1; i < p.cells.length; i++) { const u = this.poles.get(p.cells[i - 1]), v = this.poles.get(p.cells[i]); if (!u.to.includes(p.cells[i])) u.to.push(p.cells[i]); if (!v.to.includes(p.cells[i - 1])) v.to.push(p.cells[i - 1]); }
		this.gridChanged(p.cells); return p.cells;
	},
	removePole(c) { if (!this.pay(DOZER.pole, 'build')) return false; this.losePole(c); return true; },
	losePole(c) { const q = this.poles.get(c); if (!q) return; for (const e of q.to) { const o = this.poles.get(e); o.to = o.to.filter(k => k !== c); } this.poles.delete(c); this.gridChanged([c, ...q.to]); },
	gridChanged(cells) { this.current.dirty = true; this.listen('grid', cells); },
	/** Номери об'єктів, до яких дотягуються дроти опори. */
	wired5(c) { const out = [], x = cx(c), z = cz(c); for (let b = -WIRE_REACH; b <= WIRE_REACH; b++) for (let a = -WIRE_REACH; a <= WIRE_REACH; a++) if (x + a >= 0 && z + b >= 0 && x + a < N && z + b < N) { const s = this.siteAt[id(x + a, z + b)]; if (s >= 0 && !out.includes(s)) out.push(s); } return out; },
	/** Збирає мережі: опори, з'єднані дротами або спільним містом чи заводом. */
	solveGrid() {
		const g = this.current, at = new Map(), seen = new Set(); for (const n of g.nets) for (const i of n.sites) delete this.sites[i].volt; g.nets = []; g.dirty = false;
		const touch = new Map(); for (const c of this.poles.keys()) { const l = this.wired5(c); touch.set(c, l); for (const i of l) if (at.has(i)) at.get(i).push(c); else at.set(i, [c]); }
		for (const c0 of this.poles.keys()) {
			if (seen.has(c0)) continue; seen.add(c0); const todo = [c0], sites = new Set();
			for (let k = 0; k < todo.length; k++) { for (const e of this.poles.get(todo[k]).to) if (!seen.has(e)) { seen.add(e); todo.push(e); } for (const i of touch.get(todo[k])) if (!sites.has(i)) { sites.add(i); for (const e of at.get(i)) if (!seen.has(e)) { seen.add(e); todo.push(e); } } }
			const list = [...sites].sort((p, q) => p - q); for (const i of list) this.sites[i].live = true; g.nets.push({ own: this.poles.get(c0).own, first: c0, poles: todo.length, sites: list, need: 0, have: 0, share: 0 });
		}
	},
	/** Скільки струму бере об'єкт. */
	appetite(s) { const k = SITES[s.kind]; return s.dead || this.shut(s) || k.plant ? 0 : s.kind === 'town' ? 1 + s.houses * 0.1 : k.volt ? 4 : 2; },
	stepGrid(dt) {
		const g = this.current; if (g.dirty) this.solveGrid(); if (!g.nets.length) return;
		for (const n of g.nets) {
			let need = 0, have = 0, sold = 0, wind = 0; const plants = []; for (const i of n.sites) { const s = this.sites[i], w = SITES[s.kind].plant; if (!w) { need += this.appetite(s); continue; } if (s.dead) continue; if (SITES[s.kind].wind) { wind += w * this.power(s); have += w * this.power(s); } else if (s.charge > 0) { plants.push(s); have += w * this.power(s); } }
			const k = need && have ? Math.min(1, have / need) : 0; n.need = need; n.have = have; n.share = k;
			for (const i of n.sites) { const s = this.sites[i]; if (SITES[s.kind].plant || s.dead) continue; s.volt = k; if (s.kind === 'town') sold += this.appetite(s) * k; }
			for (const s of plants) s.charge = Math.max(0, s.charge - Math.max(0, need * k - wind) * BURN * dt / plants.length); g.sold[n.own] += sold * TARIFF * dt * this.eco.pay; // вітер палива не просить
		}
		if (dt && Math.floor(this.time / 5) !== Math.floor((this.time - dt) / 5)) g.sold.forEach((v, p) => { const sum = Math.floor(v); if (sum < 1) return; g.sold[p] -= sum; this.seat(p); this.earn(sum); }); // місто платить за струм власникові лінії
	},
	/** Електростанція запасає привезене паливо. */
	stoke(s, c, n) { s.charge = Math.min(STORE, (s.charge || 0) + n * (HEAT[c] || 1)); },
	netOf(s) { return this.current.nets.find(n => n.sites.includes(s.id)); },
	saveGrid() { if (!this.poles.size) return {}; const list = [...this.poles.keys()], at = new Map(list.map((c, i) => [c, i])); return { dry: 1, poles: list.map(c => { const q = this.poles.get(c); return [c, q.own, ...q.to.map(e => at.get(e))]; }), poleKinds: list.some(c => this.poles.get(c).kind) ? list.map(c => this.poles.get(c).kind || 0) : undefined, sold: this.current.sold }; },
	loadGrid(d) { if (!d.poles) return; for (const [c, own] of d.poles) this.poles.set(c, { own, to: [] }); for (const [c, , ...to] of d.poles) this.poles.get(c).to = to.map(i => d.poles[i][0]); (d.poleKinds || []).forEach((k, i) => { if (POLES[k] && k) this.poles.get(d.poles[i][0]).kind = k; }); if (d.sold) this.current.sold = d.sold; if (!d.dry) this.drain(); this.stepGrid(0); },
	/** До версії 5.9.1 опори ставили й у воду. Прибирає такі, а дроти з'єднує напряму, щоб струм ішов далі. */
	drain() {
		for (const [c, q] of [...this.poles]) {
			if (q.to.length !== 2 || this.ashore(c) || this.wired5(c).length) continue; const [a, b] = q.to, u = this.poles.get(a), v = this.poles.get(b); if (u.to.includes(b) || Math.hypot(cx(a) - cx(b), cz(a) - cz(b)) > POLE.longest) continue;
			u.to[u.to.indexOf(c)] = b; v.to[v.to.indexOf(c)] = a; this.poles.delete(c);
		}
	},
};

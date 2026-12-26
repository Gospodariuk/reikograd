// Порядок на перехрестях доріг і колій, світлофори. Методи додаються до класу Sim у кінці sim.js.
import { LANE, ROAD_LANE, PRICE, DOZER, opp, id, trackPoint } from './sim.js';
import { Exact as Math } from './exact.js';

const tables = {};
/** Які рухи через перехрестя (заїзд h, виїзд d; номер h*4+d) не можна робити одночасно. */
function clash(lane, gap) {
	return tables[lane] ||= (() => {
		const c = id(5, 5), way = Array.from({ length: 16 }, (_, m) => (m >> 2 === opp(m & 3) ? null : Array.from({ length: 13 }, (_, i) => trackPoint(c, m >> 2, m & 3, i / 12, lane))));
		return way.map((a, i) => way.map((b, j) => i !== j && (!a || !b || a.some(p => b.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < gap)))));
	})();
}
const turn = (key, shift) => (shift === 3 ? key >> 1 & 3 : key & 3);

export const trafficMethods = {
	/** Чи сходяться в клітинці три або чотири шляхи. */
	cross(net, c) { const m = net[c]; return (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1) > 2; },
	light(c) { return this.lights.find(q => q.cell === c); },
	planLight(c) {
		const why = !this.cross(this.road, c) ? 'Світлофор ставлять на перехресті, де сходяться три або чотири дороги' : this.light(c) ? 'Тут уже є світлофор' : '';
		return { cells: [c], cost: PRICE.light, why };
	},
	buildLight(c) {
		const p = this.planLight(c); if (p.why || !this.pay(p.cost, 'build')) return null;
		const q = { cell: c, green: 0, t: 0, gap: 0, ask: [0, 0] }; this.lights.push(q); this.listen('station', null); return q;
	},
	removeLight(c) {
		if (!this.pay(DOZER.light, 'build')) return false;
		this.lights = this.lights.filter(q => q.cell !== c); this.listen('station', null); return true;
	},
	/** Світлофор без перехрестя зникає. */
	trimLights() { const n = this.lights.length; this.lights = this.lights.filter(q => this.cross(this.road, q.cell)); if (n !== this.lights.length) this.listen('station', null); },
	/** Розумні світлофори: перемикаються, коли чекають на іншій дорозі, і не тримають червоне перед порожнім перехрестям. */
	stepLights(dt) {
		for (const q of this.lights) {
			q.t += dt;
			if (q.gap > 0) { q.gap = Math.max(0, q.gap - dt); if (!q.gap) { q.green = 1 - q.green; q.t = 0; } }
			else if (q.ask[1 - q.green] && (q.t > 6 || (!q.ask[q.green] && q.t > 0.5))) q.gap = 0.4;
			q.ask = [0, 0];
		}
	},
	/** Хто зараз на яких перехрестях: Map клітинка -> [[номер, рух]]. back і front: межі машини або потяга відносно t.s. */
	occupy(list, net, shift, back, front, step) {
		const map = new Map(), add = (c, i, m) => { const a = map.get(c); if (!a) map.set(c, [[i, m]]); else if (!a.some(q => q[0] === i)) a.push([i, m]); };
		for (const t of list) {
			if (t.state === 'depot' || t.state === 'lost' || !t.path) continue;
			const p = t.path, tail = back(t); let prev = -1;
			for (let q = -tail - 1.2; q <= front; q += step) {
				const k = this.keyAt(p, t.s + q); if (k >> shift === prev >> shift) { if (q >= -tail && this.cross(net, k >> shift)) add(k >> shift, t.id, t.in ?? turn(k, shift) * 5); prev = k; continue; }
				t.in = (prev < 0 ? turn(k, shift) : turn(prev, shift)) * 4 + turn(k, shift); prev = k;
				if (q >= -tail && this.cross(net, k >> shift)) add(k >> shift, t.id, t.in);
			}
			delete t.in;
			if (t.pass) { // дозвіл діє, доки перехрестя ще попереду
				t.pass = t.pass.filter(([c]) => { for (let q = front; q < front + 2.4; q += 0.2) if (this.keyAt(p, t.s + q) >> shift === c) return true; return false; });
				for (const [c, m] of t.pass) add(c, t.id, m); if (!t.pass.length) delete t.pass;
			}
		}
		return map;
	},
	/** Чи можна заїхати на перехрестя попереду: {top найбільша швидкість, wait, red}. cars: зайняті місця, лише для машин. */
	gate(t, front, net, map, shift, brake, cars) {
		const p = t.path, s = t.s + front, road = shift === 3, near = 0.35 + t.v * t.v / (2 * brake), out = { top: 99, wait: false, red: false };
		let prev = this.keyAt(p, s);
		for (let q = 0.08; q <= Math.max(0.9, near); q += 0.08) {
			if (p.open && s + q >= p.len) break;
			const k = this.keyAt(p, s + q), c = k >> shift; if (c === prev >> shift) { prev = k; continue; }
			const h = turn(prev, shift), m = h * 4 + turn(k, shift); prev = k; if (!this.cross(net, c)) continue;
			const light = road && this.light(c); if (light) light.ask[h & 1] = 1;
			const all = map.get(c) || []; if (all.some(o => o[0] === t.id)) continue;
			if (road && !light && q < 0.6) out.top = Math.min(out.top, net[c] === 15 ? 1.2 : 1.7); // без світлофора всі пригальмовують
			const red = !!light && (light.gap > 0 || light.green !== (h & 1)), hit = clash(road ? ROAD_LANE : LANE, road ? 0.2 : 0.24)[m];
			let shut = red || all.some(o => hit[o[1]] || (road && !light && net[c] === 15 && o[1] >> 2 !== h)); // хрестовину без світлофора проїжджають по черзі, зі світлофором зустрічні разом
			if (!shut && road) { const e = this.keyAt(p, Math.min(p.len, s + q + 1.02)), who = cars.get(e); if (e >> shift !== c && who !== undefined && who !== t.id && (this.car(who)?.v ?? 9) < 0.15) shut = true; } // не стаємо посеред перехрестя
			if (shut && (red || t.stuck < (road ? 14 : 25))) {
				out.top = Math.min(out.top, q < 0.2 ? 0 : Math.sqrt(2 * brake * (q - 0.15))); out.wait = true; out.red = red; break;
			}
			if (q <= near) { map.set(c, [...all, [t.id, m]]); (t.pass ||= []).push([c, m]); }
		}
		return out;
	},

	// --- Прибуток маршрутів --------------------------------------------------------------
	/** Книга маршруту: останні дванадцять місяців, у кожному [дохід, паливо, утримання]; перший поточний. */
	ledger(dt) {
		const m = Math.floor(this.time / 15); this.byRoute = new Map();
		for (const r of this.routes) {
			this.byRoute.set(r.id, r);
			if (!r.book || r.month > m || m - r.month > 12) { r.book = [[0, 0, 0]]; r.month = m; }
			while (r.month < m) { r.book[0] = r.book[0].map(v => Math.round(v * 100) / 100); r.book.unshift([0, 0, 0]); r.month++; }
			if (r.book.length > 12) r.book.length = 12;
		}
		for (const t of this.fleet()) this.enter(t, 2, this.upkeepOf(t) * dt);
	},
	enter(t, k, sum) { const r = this.byRoute?.get(t.route); if (r?.book) r.book[0][k] += sum; },
	/** Підсумок маршруту за останній рік. bad: стабільно збитковий. */
	balance(r) {
		const sum = [0, 0, 0]; for (const b of r.book || []) b.forEach((v, i) => { sum[i] += v; });
		const net = sum[0] - sum[1] - sum[2], months = r.book?.length || 0;
		return { income: sum[0], fuel: sum[1], keep: sum[2], net, months, bad: net < 0 && months > (sum[0] ? 4 : 11) };
	},
};

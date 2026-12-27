// Вантажні двори й обгін. Вантажівка з'їжджає з дороги у ворота складу, вантажиться всередині й виїжджає іншими воротами; того, хто стоїть на дорозі, об'їжджають зустрічною смугою.
// Методи додаються до класу Sim у кінці sim.js.
import { CARS, ROAD_LANE } from './roads.js';
import { DX, DZ, opp, id, cx, cz } from './sim.js';
import { Exact as Math } from './exact.js';

/** Скільки вантажівок уміщує мала станція; середня вдвічі більше, велика втричі. Коли гаражів менше, ніж треба, вони вищі. */
export const BAYS = 4;
const R = 0.25, DOOR = -0.22, DEEP = 1.14, OUT = 0.26, RAMP = 0.4; // радіус повороту, ворота виїзду від середини (заїзд навпроти: під правосторонній рух обидва потоки не перетинаються), глибина стоянки, зсув і довжина заїзду під час обгону
const extra = t => ((CARS[t.type]?.len || 0.48) - 0.48) / 2, ease = v => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
/** Наскільки машина зсунута вліво в точці s під час обгону o: [початок, кінець, кого об'їжджає…]. */
export const swerve = (o, s) => OUT * Math.min(ease((s - o[0]) / RAMP), ease((o[1] - s) / RAMP));

export const yardMethods = {
	/** Вантажна станція з гаражем, дорога якої лежить у клітинці c, або null. */
	yardOf(c) { const st = this.haltAt[c] > 0 && this.stop(this.haltAt[c]); return st && st.cargo && !st.port && !st.air && st.yard >= 0 && !this.yardAt(st, c) ? st : null; },
	/** Клітинки дороги перед воротами станції q. */
	gatesOf(q) { return [q.cells[0], ...(q.wing || []).filter((_, i) => i % 2 === 0)]; },
	/** Скільки місць за одними воротами станції st. */
	baysOf(st) { return Math.ceil(BAYS * (this.sizeOf(st) + 1) / this.gatesOf(st).length); },
	/** Як ворота в клітинці c видно з курсу h: u вбік до складу, w уздовж дороги, way 1 або -1, lane: де смуга. */
	yardFrame(st, c, h) {
		const u = [DX[st.side], DZ[st.side]], w = [-u[1], u[0]], way = DX[h] * w[0] + DZ[h] * w[1], lane = ROAD_LANE * (-DZ[h] * u[0] + DX[h] * u[1]);
		if (this.headOn(st)) return { straight: true, way: 1, lane: ROAD_LANE, put: (a, b) => [cx(c) + u[0] * a + w[0] * b, cz(c) + u[1] * a + w[1] * b], door: -0.45 }; // дорога впирається в завод: заїжджаємо прямо
		return { way, lane, put: (a, b) => [cx(c) + u[0] * a + w[0] * b * way, cz(c) + u[1] * a + w[1] * b * way], door: DOOR * way }; // b рахуємо вздовж курсу
	},
	/** Як глибоко стає вантажівка: у заводі вона спершу перетинає двір. */
	deepOf(st) { return st.gate === undefined ? DEEP : (s => ((s.grew ? s.slim : s.size <= 2) ? 1.2 : 1.5))(this.sites[st.gate]); },
	/** Точки заїзду (into) або виїзду. Повертає [[точка, далі середини]…] і номер, де починається чи кінчається поворот. */
	yardLine(c, h, into, first) {
		const st = this.yardOf(c), f = this.yardFrame(st, c, h), DEEP = this.deepOf(st), out = []; let mark = 0; const add = (a, b) => out.push([f.put(a, b), b > 0 ? 1 : 0]);
		if (f.straight) {
			const n = Math.round((DEEP + 0.5) / 0.1), L = ROAD_LANE; for (let i = into && !first ? 1 : 0; i <= n; i++) { const a = -0.5 + (DEEP + 0.5) * (into ? i : n - i) / n; if (into && a <= 0.01) mark = out.length; out.push([f.put(a, into ? L : -L), (into ? a > 0 : a < 0) ? 1 : 0]); }
			return { pts: out, mark: into ? mark : out.length, far: false };
		}
		if (into) {
			const b0 = -f.door - R; if (first) add(f.lane, -0.5); const n = Math.max(1, Math.round((b0 + 0.5) / 0.1)); for (let i = 1; i <= n; i++) add(f.lane, -0.5 + (b0 + 0.5) * i / n); mark = out.length;
			for (let i = 1; i <= 8; i++) { const a = Math.PI * i / 16; add(f.lane + R * (1 - Math.cos(a)), b0 + R * Math.sin(a)); } for (let i = 1; i <= 6; i++) add(f.lane + R + (DEEP - f.lane - R) * i / 6, -f.door);
		} else {
			for (let i = 0; i <= 6; i++) add(DEEP + (f.lane + R - DEEP) * i / 6, f.door); for (let i = 1; i <= 8; i++) { const a = Math.PI * i / 16; add(f.lane + R * (1 - Math.sin(a)), f.door + R * (1 - Math.cos(a))); }
			mark = out.length; const b0 = f.door + R, n = Math.max(1, Math.round((0.5 - b0) / 0.1)); for (let i = 1; i <= n; i++) add(f.lane, b0 + (0.5 - b0) * i / n);
		}
		return { pts: out, mark, far: f.lane < 0 };
	},
	/** Де на шляху вантажівка вже в гаражі. */
	indoors(t) { const p = t.path; return !!p?.yard && ((p.yard & 2) > 0 && t.s > p.in1 || (p.yard & 1) > 0 && t.s < p.out0); },
	/** Чи стоїть вантажівка в кінці заїзду: наступний шлях почнеться з гаража. */
	garaged(t) { const p = t.path; return !!p && (p.yard & 2) > 0 && t.s >= p.len - 0.02 && t.at4 === p.states[p.states.length - 1] && !!this.yardOf(t.at4 >> 2); },
	/** Ворота, до яких їхати: де найменше машин. */
	bayFor(t, q) {
		const all = this.gatesOf(q); if (all.length < 2 || CARS[t.type].bus) return all; const n = new Map(all.map(c => [c, 0]));
		for (const o of this.cars) if (o !== t && o.path?.yard & 2 && o.state !== 'depot') { const c = o.path.states[o.path.states.length - 1] >> 2; if (n.has(c)) n.set(c, n.get(c) + 1); }
		const low = Math.min(...n.values()); return all.filter(c => n.get(c) === low);
	},
	/** Скільки вантажівок у гаражах станції та скільки місць. */
	bays(st) { const g = this.gatesOf(st); return [this.cars.filter(t => t.state !== 'depot' && this.indoors(t) && g.includes((t.path.yard & 2 && t.s > t.path.in1 ? t.path.states[t.path.states.length - 1] : t.path.states[0]) >> 2)).length, BAYS * (this.sizeOf(st) + 1)]; },
	/** Хто зараз у яких гаражах і хто саме проїжджає ворота. */
	countBays() {
		const map = this.yards = new Map(), at = c => { let b = map.get(c); if (!b) map.set(c, b = { n: 0, into: null, out: null, first: null }); return b; }; this.passing = new Set();
		for (const t of this.cars) {
			if (t.state === 'depot' || !t.path) continue; const p = t.path; if (t.over) for (let i = 2; i < t.over.length; i++) this.passing.add(t.over[i]); if (!p.yard) continue;
			if (p.yard & 2 && t.s <= p.in && t.hold > 6 && !t.red) { const b = at(p.states[p.states.length - 1] >> 2); if (!b.first || b.first.hold < t.hold) b.first = { id: t.id, hold: t.hold }; }
			if (p.yard & 2 && t.s > p.in) { const b = at(p.states[p.states.length - 1] >> 2); b.n++; if (t.s < p.in1) b.into = { id: t.id, far: p.farIn }; }
			if (p.yard & 1 && t.s < p.out) { const b = at(p.states[0] >> 2); if (t.s < p.out0) b.n++; if (t.s > 0.01) b.out = { id: t.id, far: p.farOut }; }
		}
	},
	/** Чи вільна смуга курсу g біля місця k клітинки c. soft: чекаємо й на тих, хто під'їжджає, крім тих, хто сам звертає сюди. */
	laneClear(t, c, g, k, soft, skip) {
		let q = this.next(c, g); for (let i = -1; i < 4 && q >= 0; i++) {
			for (const e of this.spots.get(q) || []) {
				if (e[0] === t || skip === e[0].id) continue; const w = e[0].path, x = e[1] - cx(c), z = e[2] - cz(c); if (Math.abs(-x * DZ[g] + z * DX[g] - ROAD_LANE) > 0.13) continue;
				const d = x * DX[g] + z * DZ[g] - k, same = e[3] * DX[g] + e[4] * DZ[g] > 0, far = soft && !(w.yard & 2 && w.states[w.states.length - 1] >> 2 === c) ? Math.max(e[0].v, 0.8) * 0.9 : 0, own = 0.36 + extra(t) + extra(e[0]); if (d > -own - (same ? far : 0) && d < own + (same ? 0 : far)) return false;
			}
			q = this.next(q, opp(g));
		}
		return true;
	},
	/** Його ворота повні, а сусідні вільні: їдемо до них. */
	otherBay(t) {
		const st = this.target(t), free = st?.yard >= 0 ? this.gatesOf(st).filter(c => (this.yards.get(c)?.n || 0) < this.baysOf(st)) : [], c = t.path.states[t.path.states.length - 1] >> 2; if (!free.length || free.includes(c)) return;
		const wait = t.hold; this.turnCar(t, free); if (t.path.yard & 2) t.s = Math.min(t.s, t.path.in); t.hold = wait;
	},
	/** Чи можна з'їхати з дороги у ворота. */
	mayEnter(t) {
		const k = t.path.states[t.path.states.length - 1], c = k >> 2, h = k & 3, b = this.yards.get(c), st = this.yardOf(c); const f = st && this.yardFrame(st, c, h); if (!st || (b && (b.n >= this.baysOf(st) || b.into || (b.out?.far && f.lane < 0) || (b.first && b.first.id !== t.id && b.first.hold > (t.hold || 0) + 6)))) return false; // хто чекає найдовше, їде першим
		return f.lane > 0 || t.hold > 40 || this.laneClear(t, c, opp(h), f.door, !(t.hold > 5), b?.out?.id);
	},
	/** Чи можна виїхати на дорогу. */
	mayLeave(t) {
		const k = t.path.states[0], c = k >> 2, h = t.path.turn, b = this.yards.get(c), st = this.yardOf(c); if (!st) return true; const f = this.yardFrame(st, c, h), skip = b?.into?.id; if (b?.out || (b?.into?.far && f.lane < 0)) return false;
		return this.crossOut(t, c, h, f, skip);
	},
	crossOut(t, c, h, f, skip) { if (t.stuck > 40) return true; const soft = t.stuck < 6; return this.laneClear(t, c, h, f.door + 0.15, soft, skip) && (f.lane > 0 || this.laneClear(t, c, opp(h), -f.door, soft, skip)); },
	/** Перед розворотом посеред дороги пропускаємо зустрічних. Повертає, скільки лишилося до розвороту, або null. */
	turnAt(t) {
		for (const [at, k] of t.path.turns || []) if (t.s <= at && at - t.s < 0.1 + t.v * t.v / 10) return t.stuck > 15 || this.laneClear(t, k >> 2, k & 3, -0.22, t.stuck < 6) ? null : at - t.s; return null;
	},
	/** Друга перевірка просто перед чужою смугою: за час, поки вантажівка до неї доїхала, там міг хтось з'явитися. Повертає, скільки лишилося до місця, де треба стати, або null. */
	yieldAt(t) {
		const p = t.path, edge = p.brink ?? 0.6, out = p.yard & 1 && t.s <= edge, at = out ? edge : p.arc; if (!out && !(p.yard & 2 && p.farIn && t.s > p.in && t.s <= at) || at - t.s > 0.1 + t.v * t.v / 10) return null;
		const k = out ? p.states[0] : p.states[p.states.length - 1], c = k >> 2, h = out ? p.turn : k & 3, st = this.yardOf(c), b = this.yards.get(c); if (!st) return null; const f = this.yardFrame(st, c, h);
		return (out ? this.crossOut(t, c, h, f, b?.into?.id) : t.hold > 40 || this.laneClear(t, c, opp(h), f.door, !(t.hold > 5), b?.out?.id)) ? null : at - t.s;
	},

	// --- Обгін ---------------------------------------------------------------------------
	/** Чи стоїть машина на дорозі надовго або саме зупиняється. */
	parked(o) { return o.state === 'broken' || (o.goal !== undefined && (o.state === 'back' || o.state === 'lift')) || o.state === 'load' || o.state === 'lost' || o.state === 'work' || o.hold > 0.5 || (o.state === 'run' && o.type !== undefined && !o.home && !o.path.yard && o.path.len - o.s < 1.1); },
	/** Обгін машини попереду next. 0: тут не можна, 1: чекаємо, доки звільниться зустрічна, 2: поїхали. */
	overtake(t, next) {
		const p = t.path, [o, dist] = next, h = this.keyAt(p, t.s) >> 1 & 3, last = p.yard & 2 ? p.in : p.len, s0 = t.s, ids = [o.id]; let b = s0 + dist + 0.75 + extra(t) + extra(o); if (o.id === t.id || p.yard & 1 && t.s < p.out) return 0;
		const plain = e => { for (let s = s0; s <= e + 0.25; s += 0.25) { const k = this.keyAt(p, s), m = this.road[k >> 3]; if ((k >> 1 & 3) !== h || (m !== 5 && m !== 10) || this.rail[k >> 3]) return false; } return true; };
		if (b + 0.15 > last || !plain(b)) return 0;
		const [x, z] = this.at(p, s0), near = [], c0 = this.keyAt(p, s0) >> 3; let q = this.next(c0, opp(h)); for (let i = -1; i < 9 && q >= 0; i++) { for (const e of this.spots.get(q) || []) if (e[0] !== t) { const u = e[1] - x, v = e[2] - z; near.push([e, u * DX[h] + v * DZ[h], -u * DZ[h] + v * DX[h], e[3] * DX[h] + e[4] * DZ[h] > 0]); } q = this.next(q, h); }
		for (const [e, on, side] of near.filter(e => e[1] > dist + 0.05 && Math.abs(e[2]) < 0.12).sort((a, c) => a[1] - c[1])) { // за першим можуть стояти ще: об'їжджаємо всіх або нікого
			if (s0 + on > b + 0.45 + extra(e[0])) break; if (!this.parked(e[0]) || ids.length > 3) return 1; ids.push(e[0].id); b = s0 + on + 0.75 + extra(t) + extra(e[0]); if (b + 0.15 > last || !plain(b)) return 0;
		}
		if (o.state !== 'broken' && o.state !== 'load' && o.state !== 'lost' && o.state !== 'work' && !(o.v < 0.05)) return 1; if (dist < 0.48 + extra(t) + extra(o)) return 1; const len = b - s0, time = len / 1.4 + 0.5;
		for (const [e, on, side, same] of near) if (side < -0.13 && side > -0.42 && on > -0.35 && on < len + 0.45 + (same ? 0 : e[0].v * time)) return 1; else if (e[0].over && !same && on > 0 && on < len + 1.5) return 1;
		for (let s = s0; s <= b; s += 0.5) { const b = this.yards.get(this.keyAt(p, s) >> 3); if (b?.into || b?.out) return 1; }
		t.over = p.over = [s0, b, ...ids]; for (const i of ids) this.passing.add(i); return 2;
	},
	/** Кінець обгону або новий шлях. */
	settleOver(t) { delete t.over; if (t.path) delete t.path.over; },
};

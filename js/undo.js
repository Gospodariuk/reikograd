// Скасування останньої дії. Один гравець: знімок острова перед кожною дією, після скасування острів швидко доганяє теперішній час.
// Спільна гра й дуже великі острови: стрічка останніх споруд гравця. Вона лежить у збереженні, тож команда undo в усіх змінює острів однаково.
import { Sim, N, cx, cz, id } from './sim.js';

/** Що писати гравцеві: назва команди й слово для підказки. */
const WORD = { restop: 'зупинки маршруту', rail: 'колія', road: 'дорога', station: 'станція', halt: 'зупинка', dock: 'міський склад', gate: 'ворота заводу', turn: 'поворот заводу', pave: 'покращення дороги', dockup: 'більший склад', equip: 'покращення депо', depot: 'депо', shed: 'депо', port: 'порт', airport: 'аеропорт', signal: 'світлофор', unsign: 'світлофор', light: 'світлофор', yard: 'світлофори', way: 'напрямок', line: 'лінія', street: 'вулиця', civic: 'будівля', soil: 'робота із землею', raze: 'знесення', train: 'потяг', car: 'машина', ship: 'корабель', plane: 'літак', sell: 'продаж', forget: 'видалення маршруту', swap: 'заміна моделі', renew: 'покращення маршруту', lift: 'покращення маршруту', loan: 'кредит' };
export const undoWord = name => WORD[name] || 'остання дія';

// --- Один гравець ---------------------------------------------------------------------------
const KEEP = 20, OLD = 180, HEAVY = 3e7; // скільки знімків, скільки секунд гри вони чинні, скільки символів разом
export class Trail {
	constructor() { this.list = []; this.key = ''; }
	clear() { this.list = []; this.key = ''; }
	/** Знімок перед дією name. key: однаковий у дій одного руху мишею, вони скасовуються разом. Повертає true, якщо знімок новий. */
	before(sim, name, key = '') {
		if (key && key === this.key && this.list.length) return false; this.key = key;
		this.list.push({ name, time: sim.time, text: sim.save() }); while (this.list.length > KEEP || (this.list.length > 1 && this.list.reduce((n, q) => n + q.text.length, 0) > HEAVY)) this.list.shift(); return true;
	}
	/** Дія не вдалася: знімок не потрібен. */
	spare() { this.list.pop(); this.key = ''; }
	/** Що скасує наступне натискання: назва команди або порожній текст. */
	next(sim) { while (this.list.length && sim.time - this.list[0].time > OLD) this.list.shift(); return this.list[this.list.length - 1]?.name || ''; }
	/** Острів, на якому останньої дії не було, а час минув той самий. */
	back(sim) { const q = this.start(sim); if (q) q.run(Infinity); return q; }
	/** Те саме частинами: run(мс) наздоганяє теперішній час, доки не вийде відведене, і повертає частку зробленого. На великому острові все разом тривало б кілька секунд. */
	start(sim) {
		if (!this.next(sim)) return null; const q = this.list.pop(), s = Sim.load(q.text), all = sim.time - q.time; let left = all; this.key = ''; s.goalsOff = sim.goalsOff;
		return { sim: s, name: q.name, run(ms) { const end = performance.now() + ms; for (; left > 1e-6 && performance.now() < end; left -= 0.05) s.step(Math.min(0.05, left)); return left > 1e-6 ? 1 - left / all : 1; } };
	}
}

// --- Спільна гра: стрічка споруд ----------------------------------------------------------------
const DEEP = 5, WIDE = 700; // скільки останніх споруд пам'ятаємо й скільки клітинок може мати одна
const NETS = ['rail', 'road', 'line', 'lift', 'pave'], SPOTS = ['station', 'halt', 'dock', 'gate', 'depot', 'shed', 'port', 'airport', 'light', 'civic', 'signal', 'soil', 'raze'], RIDE = ['train', 'car', 'ship', 'plane', 'dup'];
export const undoMethods = {
	/** Стрічка гравця, чия зараз черга. Без спільної гри вона одна й не зберігається. */
	tapeOf(p) { return this.team ? this.team.players[p]?.tape || [] : this.tape || []; },
	/** Клітинки, які може змінити команда, і їхній стан до неї. */
	watchCells(name, a) {
		const set = new Set(), add = (c, r) => { if (!(c >= 0)) return; for (let z = Math.max(0, cz(c) - r); z <= Math.min(N - 1, cz(c) + r); z++) for (let x = Math.max(0, cx(c) - r); x <= Math.min(N - 1, cx(c) + r); x++) set.add(id(x, z)); };
		if (NETS.includes(name)) { const p = name === 'rail' ? this.planRail(...a) : name === 'road' ? this.planRoad(...a) : name === 'line' ? this.planLine(...a) : name === 'pave' ? this.planStretch(...a) : this.stop(a[0][0])?.tracks ? this.planLift(...a) : this.planPave(...a); for (const c of p?.cells || []) add(c, 1); }
		else if (SPOTS.includes(name)) add(name === 'soil' ? a[1] : a[0], name === 'soil' ? 4 : 14);
		const m = new Map(); for (const c of set) m.set(c, this.cellNow(c)); return m;
	},
	cellNow(c) { return [this.rail[c], this.railKind[c], this.road[c], this.roadKind[c], this.H[c], this.tree[c], this.poles.has(c) ? 1 : 0]; },
	/** Перед командою: що треба запам'ятати, або null, якщо її не скасовують. */
	tapeStart(name, a) {
		if (!(this.team || this.taped) || !(NETS.includes(name) || SPOTS.includes(name) || RIDE.includes(name))) return null;
		if (name === 'raze' && (this.stationAt[a[0]] || this.haltAt[a[0]] || this.depotAt[a[0]] || this.shedAt[a[0]] || this.siteAt[a[0]] >= 0 || this.poles.has(a[0]) || this.light(a[0]) || this.signalOn(a[0]))) return { off: true }; // знесену споруду цією стрічкою не повернути
		const q = name === 'signal' && this.signalOn(a[0]); return { cells: this.watchCells(name, a), money: this.money, id: this.nextId, sign: q ? { ...q } : null };
	},
	/** Після вдалої команди: записує, що вона додала. */
	tapeEnd(p, name, a, w, out) {
		const list = [...this.tapeOf(p)], keep = l => { if (this.team) this.team.players[p].tape = l; else this.tape = l; }; if (w.off) { keep([]); return; }
		const e = { n: name, paid: Math.round((w.money - this.money) * 100) / 100, c: [] };
		for (const [c, was] of w.cells) { const now = this.cellNow(c); if (now.some((v, i) => v !== was[i])) e.c.push([c, ...was, ...now]); }
		if (RIDE.includes(name)) e.ride = out.id; else if (name === 'signal') { e.at = a[0]; e.sign = w.sign; } else if (name === 'light' || name === 'civic') e.at = a[0]; else if (!NETS.includes(name) && name !== 'soil' && name !== 'raze') { e.st = out.id; e.fresh = out.id >= w.id; e.at = a[0]; }
		if (e.c.length > WIDE) { keep([]); return; } list.push(e); keep(list.slice(-DEEP));
	},
	/** Команда undo: прибирає останню споруду гравця p і повертає всі гроші. */
	takeBack(p) {
		const list = this.tapeOf(p), e = list[list.length - 1], no = t => { this.listen('note', t); return false; }; if (!e) return no('Скасовувати нічого');
		const done = () => { const l = list.slice(0, -1); if (this.team) this.team.players[p].tape = l; else this.tape = l; }, cells = e.c.map(q => q[0]), had = this.money, year = { ...this.year }, stat = this.hand && { build: this.hand.build, trains: this.hand.trains, sums: this.hand.income };
		const gone = () => { done(); return no('Цього вже немає на острові'); }, paidBack = kind => { this.money = had + e.paid; for (const k in year) this.year[k] = year[k]; this.year[kind] -= e.paid; if (this.hand && stat) { this.hand.build = stat.build; this.hand.trains = stat.trains; this.hand.income = stat.sums; this.hand[kind] -= e.paid; } done(); return e.n; };
		if (e.ride) { const t = this.mover(e.ride), k = t && this.kindOf(t); if (!t) return gone(); if (k === 'car') this.sellCar(t); else if (k === 'ship') this.sellShip(t); else if (k === 'plane') this.sellPlane(t); else this.sellTrain(t); return paidBack('trains'); }
		const net = e.c.filter(q => q[1] !== q[8] || q[3] !== q[10]).map(q => q[0]); if (this.trainOn(net)) return no('Тут стоїть потяг');
		if (this.cars.some(t => t.state !== 'depot' && t.path && [-0.2, 0, 0.2].some(q => net.includes(this.keyAt(t.path, t.s + q) >> 3)))) return no('Тут саме їде машина');
		this.money = 1e15; // знесення під час скасування безкоштовне: гроші відновлюємо в кінці
		const fail = () => { this.money = had; for (const k in year) this.year[k] = year[k]; if (this.hand && stat) this.hand.build = stat.build; return false; };
		if (e.st) {
			const st = [...this.stations, ...this.halts, ...this.depots, ...this.sheds].find(q => q.id === e.st); if (!st) { fail(); return gone(); }
			if (st.tracks) { const mine = st.tracks.filter(t => t.every(c => cells.includes(c))); if (!mine.length) { fail(); return gone(); } if (mine.length === st.tracks.length && this.trains.some(t => t.stops.includes(st.id))) { fail(); return no('Станцією користується потяг. Спершу продайте його'); } for (const t of mine) if (!this.removeTrack(t[0])) return fail(); }
			else if (!this.remove(st.cell ?? st.cells[0])) return fail();
		} else if (e.n === 'light') { if (!this.light(e.at)) { fail(); return gone(); } this.removeLight(e.at); }
		else if (e.n === 'civic') { const s = this.sites[this.siteAt[e.at]]; if (!s || !(s.homes?.includes(e.at) || this.civicAt(e.at))) { fail(); return gone(); } const top = s.best; if (!this.razeSite(e.at)) return fail(); if (top === undefined) delete s.best; }
		else if (e.n === 'signal') { const q = this.signalOn(e.at); if (!q) { fail(); return gone(); } if (e.sign) Object.assign(q, { side: e.sign.side, both: e.sign.both, look: e.sign.look, turned: e.sign.turned }); else this.signals = this.signals.filter(k => k !== q); this.indexSignals(); this.listen('station', null); this.rearm(); this.reroute(); }
		else if (e.n === 'line') { const l = cells.filter(c => this.poles.has(c) && e.c.find(q => q[0] === c)[7] === 0); if (!l.length) { fail(); return gone(); } for (const c of l) this.losePole(c); }
		const soil = [], rail = [], road = [], free = c => this.siteAt[c] < 0 && !this.stationAt[c] && !this.haltAt[c] && !this.depotAt[c] && !this.shedAt[c];
		for (const [c, r0, rk0, w0, wk0, h0, t0, , r1, rk1, w1, wk1, h1] of e.c) {
			if (r0 !== r1) { const v = (this.rail[c] & ~(r1 & ~r0)) | (free(c) || this.rail[c] ? r0 & ~r1 : 0); if (v !== this.rail[c]) rail.push(c); this.rail[c] = v; } if (rk0 !== rk1 && this.railKind[c] === rk1) { this.railKind[c] = rk0; rail.push(c); } if (!this.rail[c] && !r0) this.railKind[c] = 0;
			if (w0 !== w1) { const v = (this.road[c] & ~(w1 & ~w0)) | (free(c) || this.road[c] ? w0 & ~w1 : 0); if (v !== this.road[c]) road.push(c); this.road[c] = v; } if (wk0 !== wk1 && this.roadKind[c] === wk1) { this.roadKind[c] = wk0; road.push(c); } if (!this.road[c] && !w0 && !this.haltAt[c]) this.roadKind[c] = 0;
			if (h0 !== h1 && this.H[c] === h1 && !this.busy(c)) { this.H[c] = h0; soil.push(c); } if (t0 && !this.tree[c] && !this.busy(c)) { this.tree[c] = t0; soil.push(c); }
		}
		if (!e.st && !e.at && !soil.length && !rail.length && !road.length && e.n !== 'line') { fail(); return gone(); }
		if (soil.length) { this.listen('soil', soil); this.listen('trees', soil); } if (rail.length) this.touch(rail); if (road.length) this.touchRoad(road); this.seaChanged(); return paidBack('build');
	},
};

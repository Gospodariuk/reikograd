// Території заводів і ворота для вантажівок. Методи додаються до класу Sim у кінці sim.js.
// opts.works: 'm' і 'l' острови до версії 7.2, де завод займає 3 на 3 клітинки, 'g' нові: усі заводи починають із 2 на 2. opts.grow === 'y': старий острів уже перейшов на нові правила, території ростуть разом із покращеннями.
import { SITES, DX, DZ, DECK, PRICE, opp, id, cx, cz, N } from './sim.js';

export const PLOT = 3, SMALL = 2;
/** Як росте територія кожного виду: від 2 на 2 до найбільшої. Поворот вибирає гра, залежно від місця поруч. */
const GROW = { tiny: [[2, 2], [3, 2], [3, 3]], mid: [[2, 2], [3, 2], [3, 3], [4, 3]], long: [[2, 2], [3, 2], [3, 3], [4, 3], [5, 3]], big: [[2, 2], [3, 2], [3, 3], [4, 3], [4, 4]], wide: [[2, 2], [3, 3], [4, 3], [4, 4], [5, 4]], huge: [[2, 2], [3, 3], [4, 4], [5, 4], [5, 5]] };
const LOOK = {
	tiny: 'bakery furniture toyfactory medworks scanworks', mid: 'sawmill gaswell cableworks glassworks techworks chipworks pcworks batteryworks', long: 'smelter panelworks fertworks tyreworks enricher satworks',
	big: 'coalmine ironmine oilwell plasticworks motorworks robotworks solarworks alloyworks cementworks uraniummine titanmine', wide: 'power refinery steelworks ecarworks lumber coppermine bauxite sandpit quartzmine windfarm', huge: 'farm plantation quarry autoworks atomplant lithiummine spaceport',
};
const SHAPE = Object.fromEntries(Object.entries(LOOK).flatMap(([k, l]) => l.split(' ').map(q => [q, GROW[k]])));
export const shapesOf = kind => SHAPE[kind] || GROW.mid;
/** Розмір території: size уздовж x, long уздовж z (коли вона не квадратна). */
export const longOf = s => s.long ?? s.size;
export const midOf = s => [s.x + (s.size - 1) / 2, s.z + (longOf(s) - 1) / 2];
/** Чи возять сюди або звідси щось вантажівками. */
export const trades = s => s.kind !== 'town' && (SITES[s.kind].take.length > 0 || Object.keys(SITES[s.kind].make).length > 0);

export const gateMethods = {
	/** Чи ростуть на цьому острові території заводів. */
	spreads() { return this.opts.works === 'g' || this.opts.grow === 'y'; },
	/** Розмір території виду kind під час створення острова та для заводів, що з'являються пізніше. */
	plotOf(kind) { return kind === 'town' ? SITES[kind].size : this.opts.works === 'l' ? PLOT : this.opts.works === 'g' ? SMALL : SITES[kind].size; },
	roomOf(kind) { return kind === 'town' ? SITES[kind].size : this.spreads() ? SMALL : this.opts.works ? PLOT : SITES[kind].size; },
	/** Клітинки прямокутника size на long від кута x, z. */
	block(x, z, size, long = size) { const l = []; for (let b = 0; b < long; b++) for (let a = 0; a < size; a++) l.push(id(x + a, z + b)); return l; },
	/** Старий острів переходить на нові правила: заводи, яких ніхто ще не чіпав, стають маленькими, покращені ростуть, решта лишається, як була. */
	modernize() {
		if (this.spreads()) return false; this.opts.works ||= 'm'; this.opts.grow = 'y';
		for (const s of this.sites) {
			if (s.kind === 'town' || s.dead || !s.up) continue; if (Object.values(s.up).some(n => n > 0)) { this.enlarge(s); continue; } if (s.size <= SMALL || s.taken > 0 || s.book || s.fed) continue; let calm = true;
			for (let b = -2; b < s.size + 2 && calm; b++) for (let a = -2; a < s.size + 2; a++) { const x = s.x + a, z = s.z + b, c = id(x, z); if (x < 0 || z < 0 || x >= N || z >= N) continue; if (this.road[c] || this.rail[c] || this.stationAt[c] || this.haltAt[c] || this.shedAt[c] || this.depotAt[c] || this.poles.has(c)) { calm = false; break; } }
			if (calm) this.occupyLand(s, s.x, s.z, SMALL, SMALL);
		}
		return true;
	},
	/** Займає для об'єкта s прямокутник size на long. Прихований об'єкт лише запам'ятовує розмір. */
	occupyLand(s, x, z, size, long) {
		if (!s.grew) { s.grew = true; s.slim = s.size <= SMALL; } if (s.size > size) s.slim = true; // slim: завод починав маленьким, тож двір вантажівок у нього коротший і лишається таким
		const was = s.cells; for (const c of was) this.siteAt[c] = -1; s.x = x; s.z = z; s.size = size; if (long === size) delete s.long; else s.long = long; if (!was.length) return; s.cells = []; for (const c of this.block(x, z, size, long)) this.claim(s, c);
	},
	/** Якою сходинкою росту вже може бути завод: {n, of}. */
	stageOf(s) { const l = shapesOf(s.kind), most = 3 * this.upgrades(s).length, n = Object.values(s.up || {}).reduce((a, b) => a + b, 0); return { n: Math.min(l.length - 1, Math.ceil(n / most * (l.length - 1))), of: l.length - 1 }; },
	/** Якою територія стане з наступними покращеннями: [розміри, скільки ще покращень], або null, коли більшої не буде. */
	nextShape(s) {
		if (!this.spreads() || s.kind === 'town') return null; const l = shapesOf(s.kind), most = 3 * this.upgrades(s).length, n = Object.values(s.up).reduce((a, b) => a + b, 0);
		for (let i = 1; i < l.length; i++) if (l[i][0] * l[i][1] > s.cells.length && this.holds2(s, l[i])) return [l[i], Math.max(0, Math.floor(most * (i - 1) / (l.length - 1)) + 1 - n)]; return null;
	},
	/** Чи вміщує форма f теперішню територію хоч в одному повороті. */
	holds2(s, [a, b]) { const w = s.size, h = longOf(s); return (a >= w && b >= h) || (b >= w && a >= h); },
	/** Найкраще місце для території w на h, яка вміщує теперішню: лише вільна земля приблизно на тій самій висоті. */
	landFor(s, w, h) {
		const W = s.size, H = longOf(s); if (w < W || h < H) return null; const level = this.H[s.cells[0]], gates = this.gatesAt(s).map(q => q.cells[0]); let best = null, top = -1e9;
		for (let z = s.z + H - h; z <= s.z; z++) for (let x = s.x + W - w; x <= s.x; x++) {
			if (x < 3 || z < 3 || x + w > N - 3 || z + h > N - 3) continue; let score = 0, ok = true;
			for (const c of this.block(x, z, w, h)) { if (this.siteAt[c] === s.id) continue; const d = Math.abs(this.H[c] - level); if (this.busy(c) || this.stationAt[c] || this.haltAt[c] || this.shedAt[c] || this.depotAt[c] || this.poles.has(c) || this.H[c] < 0.25 || d > 0.45) { ok = false; break; } score -= d * 4 + (this.tree[c] ? 0.1 : 0); }
			if (!ok) continue; const mx = x + (w - 1) / 2, mz = z + (h - 1) / 2; for (const c of gates) score -= Math.min(Math.abs(cx(c) - mx), Math.abs(cz(c) - mz)) * 0.5;
			for (let i = -1; i <= w; i++) for (const v of [z - 1, z + h]) if (this.road[id(x + i, v)]) score += 0.3; for (let i = 0; i < h; i++) for (const v of [x - 1, x + w]) if (this.road[id(v, z + i)]) score += 0.3;
			if (score > top + 1e-9) { top = score; best = [x, z, score]; }
		}
		return best;
	},
	/** Завод розширюється до території, на яку вже заслужив покращеннями; коли поруч тісно, бере меншу з можливих або чекає. */
	enlarge(s) {
		if (!this.spreads() || !s.cells.length || s.dead || s.veil || !s.up || s.kind === 'town') return false; const l = shapesOf(s.kind);
		for (let i = this.stageOf(s).n; i > 0; i--) {
			const [a, b] = l[i]; if (a * b <= s.cells.length) return false; let at = null; for (const [w, h] of a === b ? [[a, b]] : [[a, b], [b, a]]) { const q = this.landFor(s, w, h); if (q && (!at || q[2] > at[2] + 1e-9)) at = [...q, w, h]; }
			if (!at) continue; const own = new Set(s.cells), level = Math.round(this.H[s.cells[0]] * 100) / 100; this.occupyLand(s, at[0], at[1], at[3], at[4]); const fresh = s.cells.filter(c => !own.has(c)); for (const c of fresh) this.H[c] = level;
			s.live = true; if (this.poles.size) this.current.dirty = true; this.listen('spread', { s, fresh }); return true;
		}
		return false;
	},
	/** Щомісяця: заводи, яким забракло місця, пробують вирости ще раз. */
	enlargeAll() { if (!this.spreads()) return; for (const s of this.sites) if (s.up && !s.dead && !s.veil && s.cells.length && (s.up.speed || s.up.store || s.up.quality)) this.enlarge(s); },
	savePlots() { const l = this.sites.filter(s => s.grew && !s.dead); return l.length ? { plots: l.flatMap(s => [s.id, s.x, s.z, s.size, longOf(s), s.slim ? 1 : 0]) } : {}; },
	/** Розміри територій зі збереження для заводів від from до to за номером. */
	loadPlots(d, from, to) {
		const l = d.plots || [], at = []; for (let i = 0; i < l.length; i += 6) if (l[i] >= from && l[i] < to) at.push(l.slice(i, i + 6)); const had = new Set(); for (const q of at) { const s = this.sites[q[0]]; if (s.cells.length) had.add(s); for (const c of s.cells) if (this.siteAt[c] === s.id) this.siteAt[c] = -1; s.cells = []; }
		for (const [i, x, z, w, h, slim] of at) { const s = this.sites[i]; s.x = x; s.z = z; s.size = w; if (h !== w) s.long = h; s.grew = true; s.slim = !!slim; if (had.has(s)) for (const c of this.block(x, z, w, h)) this.claim(s, c); }
	},
	/** Острови версій 7.0 і 7.1: території, розширені до 3 на 3. */
	saveWide() { if (this.opts.works !== 'm') return {}; return { wide: this.sites.filter(s => s.id < this.born && !s.dead && !s.grew && s.size !== SITES[s.kind].size).flatMap(s => [s.id, s.x, s.z]) }; },
	loadWide(d) { const l = d.wide || []; for (let i = 0; i < l.length; i += 3) { const s = this.sites[l[i]], had = s.cells.length; for (const c of s.cells) this.siteAt[c] = -1; s.cells = []; s.x = l[i + 1]; s.z = l[i + 2]; s.size = PLOT; if (had) for (const c of this.block(s.x, s.z, PLOT)) this.claim(s, c); } },

	// --- Ворота -------------------------------------------------------------------------
	gatesAt(s) { return this.halts.filter(q => q.gate === s.id); },
	/** Завод, територія якого в клітинці c, якщо туди їздять вантажівки. */
	worksAt(c) { const s = c >= 0 && this.siteAt[c] >= 0 && this.sites[this.siteAt[c]]; return s && !s.dead && !s.veil && trades(s) ? s : null; },
	/** Клітинки довкола території s: [клітинка, бік заводу, відстань від середини стіни]. */
	rimOf(s) {
		const out = [], w = s.size, h = longOf(s), side = [0, 1, 2, 3].map(d => [0, 1, 2, 3].find(q => DX[q] === [0, 1, 0, -1][d] && DZ[q] === [-1, 0, 1, 0][d])), put = (x, z, d, far) => out.push([id(x, z), side[d], far]); if (!s.cells.length) return out;
		for (let i = 0; i < Math.max(w, h); i++) { if (i < w) { const f = Math.abs(i - (w - 1) / 2); put(s.x + i, s.z - 1, 2, f); put(s.x + i, s.z + h, 0, f); } if (i < h) { const f = Math.abs(i - (h - 1) / 2); put(s.x - 1, s.z + i, 1, f); put(s.x + w, s.z + i, 3, f); } }
		return out;
	},
	/** Ворота заводу s на дорозі c: {axis, side} або текст, чому не можна. Дорога йде вздовж стіни або впирається в неї. */
	gateSpot(s, c) {
		const r = this.rimOf(s).find(q => q[0] === c); if (!r) return 'Дорога не доходить до заводу'; const side = r[1], m = this.road[c];
		if (!m) return 'Підведіть дорогу впритул до заводу'; if (this.haltAt[c] || this.rail[c] || this.depotAt[c] || this.light(c) || (this.siteAt[c] >= 0 && this.sites[this.siteAt[c]].kind !== 'town')) return 'Біля заводу потрібна вільна пряма ділянка дороги або її кінець';
		if (Math.abs(Math.max(DECK, this.H[c]) - this.H[s.cells[0]]) > 0.6 || this.H[c] < 0.1) return 'Дорога біля заводу надто високо або низько';
		const along = side & 1 ? 5 : 10, axis = !(m & ~along) ? 1 - (side & 1) : m === 1 << opp(side) ? side & 1 : -1; return axis < 0 ? 'Біля заводу потрібна вільна пряма ділянка дороги або її кінець' : { axis, side };
	},
	/** Куди заїхати на завод s: {st} готові ворота, {c, cost, …} нові або {why}. from: зупинка, з якою має бути зв'язок. */
	planGate(s, from) {
		const link = q => !from || !!this.roadRoute(this.goalsOf(from)[0], q) || !!this.roadRoute(this.goalsOf(q)[0], from), have = this.gatesAt(s), old = have.find(link); if (old) return { st: old, stop: old };
		let why = 'Підведіть дорогу впритул до заводу', spare = null, tries = 0; const list = [];
		for (const [c, , far] of this.rimOf(s)) { if (!this.road[c]) continue; const w = this.gateSpot(s, c); if (typeof w === 'string') { why = w; continue; } list.push({ c, ...w, far: far + (w.axis === (w.side & 1) ? 0 : 0.1) + (s.face === undefined || opp(w.side) === s.face ? 0 : 100) }); } // гравець повернув завод: спершу дороги з того боку
		for (const w of list.sort((a, b) => a.far - b.far || a.c - b.c)) { const p = { c: w.c, cost: PRICE.gate, stop: { id: -1 - s.id, name: s.name, halt: true, cargo: true, gate: s.id, cells: [w.c], axis: w.axis, side: w.side } }; if (tries++ < (s.face === undefined ? 5 : 12) && link(p.stop)) return p; spare ||= p; }
		return have[0] ? { st: have[0], stop: have[0] } : spare || { why };
	},
	buildGate(c, i) {
		const s = this.sites[i]; if (!s || s.dead || s.veil || !trades(s)) return null; const here = this.haltAt[c] > 0 && this.stop(this.haltAt[c]); if (here && here.gate === i) return here; // двоє гравців обрали той самий завод одночасно
		const w = this.gateSpot(s, c); if (typeof w === 'string') { this.listen('note', w); return null; } if (!this.pay(PRICE.gate, 'build')) return null;
		const n = this.gatesAt(s).length, st = { id: this.nextId++, base: s.name, name: s.name + (n ? `, ворота ${n + 1}` : ''), cells: [c], axis: w.axis, halt: true, cargo: true, gate: i, yard: this.next(c, w.side), side: w.side, up: { speed: 0, pack: 0, reach: 0 } };
		this.halts.push(st); this.haltAt[c] = st.id; s.live = true; this.listen('station', st); this.listen('gate', s); this.touchRoad([c]); return st;
	},
	/** Чи стоять ворота в кінці дороги, що впирається в завод: тоді вантажівка заїжджає прямо. */
	headOn(st) { return st.gate !== undefined && st.axis === (st.side & 1); },
	/** Розмір двору: у воріт заводу він росте разом зі складом (в електростанції з якістю), у міського складу свій. */
	sizeOf(st) { if (st.gate === undefined) return st.size || 0; const s = this.sites[st.gate], u = s?.up; return u ? Math.min(2, SITES[s.kind].plant ? u.quality : u.store) : 0; },
	// --- Поворот заводу. s.face: бік, куди гравець повернув головні ворота, 0 північ, 1 схід, 2 південь, 3 захід. Без нього завод дивиться на найближчу дорогу.
	mainGate(s) { const l = this.gatesAt(s); return l.find(q => opp(q.side) === s.face) || l[0]; },
	/** Куди дивиться завод: face бік, main його головні ворота, stop місце, де вони відкриються, коли їх ще немає. */
	looksTo(s) {
		const main = this.mainGate(s); if (main) return { face: opp(main.side), main, stop: null }; const q = trades(s) ? this.planGate(s).stop : null;
		return q && (s.face === undefined || opp(q.side) === s.face) ? { face: opp(q.side), stop: q } : { face: s.face ?? 2, stop: null };
	},
	/** Повертає завод i за годинниковою стрілкою (way 1) або проти неї (way 3). Готові ворота переїжджають до дороги з нового боку разом із маршрутами. */
	turnSite(i, way) {
		const s = this.sites[i]; if (!s || s.dead || s.veil || s.kind === 'town' || !s.cells.length) return false; const { face, main } = this.looksTo(s), step = way === 1 ? 1 : 3;
		for (let k = 1; k < 4; k++) {
			const f = (face + step * k) & 3; if (main && !this.gatesAt(s).some(q => q !== main && opp(q.side) === f)) { const w = this.gateOn(s, opp(f), main); if (!w) continue; this.moveGate(main, w); }
			s.face = f; s.live = true; this.listen('gate', s); return true;
		}
		this.listen('note', 'З інших боків до заводу не підходить дорога. Підведіть її, і завод зможе повернутися'); return false;
	},
	/** Місце для воріт st заводу s з боку side: усі їхні маршрути мають лишитися з'єднаними. */
	gateOn(s, side, st) {
		const ids = new Set([...this.routes, ...this.cars].filter(r => r.stops.includes(st.id)).flatMap(r => r.stops)), linked = (o, q) => !!this.roadRoute(this.goalsOf(o)[0], q) && !!this.roadRoute(this.goalsOf(q)[0], o);
		const mates = [...ids].filter(k => k !== st.id).map(k => this.stop(k)).filter(o => o && linked(o, st)), list = [];
		for (const [c, d, far] of this.rimOf(s)) { if (d !== side || !this.road[c]) continue; const w = this.gateSpot(s, c); if (typeof w !== 'string') list.push({ c, ...w, far: far + (w.axis === (w.side & 1) ? 0 : 0.1) }); }
		return list.sort((a, b) => a.far - b.far || a.c - b.c).find(w => mates.every(o => linked(o, { ...st, cells: [w.c], axis: w.axis, side: w.side }))) || null;
	},
	/** Переносить ворота st на місце w. Вантажівки, які зараз на заводі, лишаються в ньому, решта їде до нових воріт. */
	moveGate(st, w) {
		const old = st.cells[0], inside = [], rest = [];
		for (const t of this.cars) {
			const p = t.path; if (!p || t.state === 'depot') continue; const l = p.states, from = p.yard & 1 && l[0] >> 2 === old, to = p.yard & 2 && l[l.length - 1] >> 2 === old;
			if (to && t.s > p.in) inside.push([t, t.state === 'lost' || t.turned ? 'run' : 'load']); else if (from && (t.s < p.out || l.length < 2)) inside.push([t, 'run']); else if (from || to) rest.push([t, from, to]);
		}
		this.haltAt[old] = 0; this.haltAt[w.c] = st.id; st.cells = [w.c]; st.axis = w.axis; st.side = w.side; st.yard = this.next(w.c, w.side); this.turnMemo = new Map();
		for (const [t, from, to] of rest) { // шлях, який починався в старих воротах, далі йде звичайною дорогою
			if (from) { const p = t.path, l = p.states, q = this.carPath([old * 4 + (l[1] & 3), ...l.slice(1)], p.home, p.yard & 2), d = q.marks[1] - p.marks[1], over = t.over && [t.over[0] + d, t.over[1] + d, ...t.over.slice(2)]; this.settleOver(t); t.path = q; t.s = Math.max(0, Math.min(q.len, t.s + d)); if (over) t.over = q.over = over; }
			if (to && t.state === 'run') this.turnCar(t);
		}
		for (const [t, state] of inside) {
			this.settleOver(t); delete t.hold; delete t.turned; delete t.pass; const was = t.state; t.at4 = this.goalsOf(st)[0]; t.path = this.carPath([t.at4], false, 2); t.s = t.path.len; t.v = t.stuck = 0;
			if (state === 'load') { if (was !== 'load') { t.state = 'load'; t.wait = 0; } } else { t.state = 'run'; this.dispatch(t); }
		}
		this.listen('station', st); this.touchRoad([old, w.c]);
	},
	saveFaces() { const l = this.sites.filter(s => s.face !== undefined && !s.dead); return l.length ? { faces: l.flatMap(s => [s.id, s.face]) } : {}; },
	loadFaces(d) { const l = d.faces || []; for (let i = 0; i < l.length; i += 2) if (this.sites[l[i]]) this.sites[l[i]].face = l[i + 1]; },
	/** Прибирає ворота знесеного заводу. */
	dropGates(s) { for (const q of this.gatesAt(s)) { this.haltAt[q.cells[0]] = 0; this.halts = this.halts.filter(k => k !== q); this.forgetStop(q.id); this.listen('station', null); this.touchRoad(q.cells); } },
};

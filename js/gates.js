// Території заводів і ворота для вантажівок. Методи додаються до класу Sim у кінці sim.js.
// До версії 7.0 завод займав 2 на 2 клітинки; на старих островах opts.works === 'm' і територію розширено там, де є місце, на нових 'l' і всі заводи великі від початку.
import { SITES, DX, DZ, DECK, PRICE, opp, id, cx, cz, N } from './sim.js';

export const PLOT = 3;
/** Чи возять сюди або звідси щось вантажівками. */
export const trades = s => s.kind !== 'town' && (SITES[s.kind].take.length > 0 || Object.keys(SITES[s.kind].make).length > 0);

export const gateMethods = {
	/** Розмір території виду kind під час створення острова та для заводів, що з'являються пізніше. */
	plotOf(kind) { return kind !== 'town' && this.opts.works === 'l' ? PLOT : SITES[kind].size; },
	roomOf(kind) { return kind !== 'town' && this.opts.works ? PLOT : SITES[kind].size; },
	/** Старий острів: розширює території заводів туди, де ніхто нічого не збудував. Решта лишається, як була. */
	widen() {
		if (this.opts.works) return false; this.opts.works = 'm';
		for (const s of this.sites) {
			if (s.kind === 'town' || s.dead || s.size >= PLOT) continue; if (s.veil) { s.size = PLOT; continue; }
			const level = this.H[s.cells[0]], own = new Set(s.cells); let best = null, top = -1;
			for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
				const x = s.x + a, z = s.z + b; if (x < 4 || z < 4 || x + PLOT > N - 4 || z + PLOT > N - 4) continue; let ok = true, n = 0;
				for (let v = -1; v <= PLOT; v++) for (let u = -1; u <= PLOT; u++) {
					const c = id(x + u, z + v), inside = u >= 0 && v >= 0 && u < PLOT && v < PLOT; if (!inside) { if (this.road[c] && (u >= 0 && u < PLOT || v >= 0 && v < PLOT)) n++; continue; } if (own.has(c)) continue;
					if (this.busy(c) || this.siteAt[c] >= 0 || this.stationAt[c] || this.haltAt[c] || this.shedAt[c] || this.depotAt[c] || this.poles.has(c) || this.H[c] < 0.25 || Math.abs(this.H[c] - level) > 0.45) ok = false;
				}
				if (ok && n > top) { top = n; best = [x, z]; }
			}
			if (!best) continue; [s.x, s.z] = best; this.occupyLand(s, PLOT); for (const c of s.cells) if (!own.has(c)) this.H[c] = level; s.live = true;
		}
		return true;
	},
	/** Займає для об'єкта s квадрат size на size від його кута. */
	occupyLand(s, size) { for (const c of s.cells) this.siteAt[c] = -1; s.size = size; s.cells = []; for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) this.claim(s, id(s.x + a, s.z + b)); },
	saveWide() { if (this.opts.works !== 'm') return {}; return { wide: this.sites.filter(s => s.id < this.born && !s.dead && s.size !== SITES[s.kind].size).flatMap(s => [s.id, s.x, s.z]) }; },
	loadWide(d) { const l = d.wide || []; for (let i = 0; i < l.length; i += 3) { const s = this.sites[l[i]]; s.x = l[i + 1]; s.z = l[i + 2]; if (s.cells.length) this.occupyLand(s, PLOT); else s.size = PLOT; } },

	// --- Ворота -------------------------------------------------------------------------
	gatesAt(s) { return this.halts.filter(q => q.gate === s.id); },
	/** Завод, територія якого в клітинці c, якщо туди їздять вантажівки. */
	worksAt(c) { const s = c >= 0 && this.siteAt[c] >= 0 && this.sites[this.siteAt[c]]; return s && !s.dead && !s.veil && trades(s) ? s : null; },
	/** Клітинки довкола території s: [клітинка, бік заводу, відстань від середини стіни]. */
	rimOf(s) {
		const out = [], n = s.size, m = (n - 1) / 2; if (!s.cells.length) return out;
		for (let i = 0; i < n; i++) for (const [x, z, d] of [[s.x + i, s.z - 1, 2], [s.x + i, s.z + n, 0], [s.x - 1, s.z + i, 1], [s.x + n, s.z + i, 3]]) out.push([id(x, z), [0, 1, 2, 3].find(q => DX[q] === [0, 1, 0, -1][d] && DZ[q] === [-1, 0, 1, 0][d]), Math.abs(i - m)]);
		return out;
	},
	/** Ворота заводу s на дорозі c: {axis, side} або текст, чому не можна. Дорога йде вздовж стіни або впирається в неї. */
	gateSpot(s, c) {
		const r = this.rimOf(s).find(q => q[0] === c); if (!r) return 'Дорога не доходить до заводу'; const side = r[1], m = this.road[c];
		if (!m) return 'Підведіть дорогу впритул до заводу'; if (this.haltAt[c] || this.rail[c] || this.depotAt[c] || this.light(c) || this.siteAt[c] >= 0) return 'Біля заводу потрібна вільна пряма ділянка дороги або її кінець';
		if (Math.abs(Math.max(DECK, this.H[c]) - this.H[s.cells[0]]) > 0.6 || this.H[c] < 0.1) return 'Дорога біля заводу надто високо або низько';
		const along = side & 1 ? 5 : 10, axis = !(m & ~along) ? 1 - (side & 1) : m === 1 << opp(side) ? side & 1 : -1; return axis < 0 ? 'Біля заводу потрібна вільна пряма ділянка дороги або її кінець' : { axis, side };
	},
	/** Куди заїхати на завод s: {st} готові ворота, {c, cost, …} нові або {why}. from: зупинка, з якою має бути зв'язок. */
	planGate(s, from) {
		const link = q => !from || !!this.roadRoute(this.goalsOf(from)[0], q) || !!this.roadRoute(this.goalsOf(q)[0], from), have = this.gatesAt(s), old = have.find(link); if (old) return { st: old, stop: old };
		let why = 'Підведіть дорогу впритул до заводу', spare = null, tries = 0; const list = [];
		for (const [c, , far] of this.rimOf(s)) { if (!this.road[c]) continue; const w = this.gateSpot(s, c); if (typeof w === 'string') { why = w; continue; } list.push({ c, ...w, far: far + (w.axis === (w.side & 1) ? 0 : 0.1) }); }
		for (const w of list.sort((a, b) => a.far - b.far || a.c - b.c)) { const p = { c: w.c, cost: PRICE.gate, stop: { id: -1 - s.id, name: s.name, halt: true, cargo: true, gate: s.id, cells: [w.c], axis: w.axis, side: w.side } }; if (tries++ < 5 && link(p.stop)) return p; spare ||= p; }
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
	/** Прибирає ворота знесеного заводу. */
	dropGates(s) { for (const q of this.gatesAt(s)) { this.haltAt[q.cells[0]] = 0; this.halts = this.halts.filter(k => k !== q); this.forgetStop(q.id); this.listen('station', null); this.touchRoad(q.cells); } },
};

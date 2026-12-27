// Поломки машин, СТО й заправка в депо, евакуатор. Методи додаються до класу Sim у кінці sim.js.
// Зламана машина має state 'broken' і fix: {kind: 'flat' прокол | 'dead' двигун, t: секунди, tow: номер евакуатора}.
// На СТО вона в стані 'depot' із fix.kind 'shop'. Евакуатори лежать у tows, їздять як спецмашини міста.
import { CARS, ROADS } from './roads.js';
import { random, opp } from './sim.js';
import { Exact as Math } from './exact.js';

/** Ціни рівнів СТО й заправки. */
export const SHOP_PRICE = [600, 1400, 3000], PUMP_PRICE = [500, 1200];
/** За рівнем: у скільки разів рідше ламаються, скільки секунд ремонтують на СТО, яка частка ціни пального лишається. */
export const RARE = [1, 1.4, 2, 3], SHOP_TIME = [0, 18, 11, 6], PUMP = [1, 0.88, 0.78];
/** Скільки секунд міняють колесо, лагодять двигун просто на дорозі й вантажать на евакуатор. */
export const FLAT = 16, SELF = 45, LIFT = 6;
const GAP = 40, ROUGH = [1.7, 1.3, 1, 0.8, 0.6], CALLOUT = 0.04; // найменша перерва між поломками на острові, як дорога зношує колеса, частка ціни машини за майстра на виклик
const HOME_AT = 0.5, AHEAD = 1, NEAR = 0.6;
const extra = t => ((CARS[t.type]?.len || 0.48) - 0.48) / 2;

export const repairMethods = {
	// --- Депо, яке росте ------------------------------------------------------------------
	/** Чи вільна клітинка k, щоб депо q зайняло її під прибудову. */
	annexFree(q, k) { return k >= 0 && !this.busy(k) && !this.shedAt[k] && !this.stationAt[k] && !this.poles.has(k) && this.H[k] > 0.25 && Math.abs(this.H[k] - this.H[q.cell]) <= 0.3; },
	/** Займає поруч клітинку під kind: 'park' стоянка, 'shop' СТО, 'pump' заправка. Без місця повертає false: тоді депо росте вгору. */
	annex(q, kind) {
		const c = q.cell, back = opp(q.dir), a = (q.dir + 1) & 3, b = (q.dir + 3) & 3, B = this.next(c, back), side = d => this.next(c, d), rear = d => (B < 0 ? -1 : this.next(B, d)), own = k => q.land?.some(l => l[0] === k);
		const spots = { park: [B, rear(a), rear(b), side(a), side(b)], shop: [side(a), side(b), B, rear(a), rear(b)], pump: [side(b), side(a), B, rear(b), rear(a)] }[kind], near = k => k === B || k === side(a) || k === side(b) || own(B) || (k === rear(a) && own(side(a))) || (k === rear(b) && own(side(b)));
		const k = spots.find(k => this.annexFree(q, k) && near(k)); if (k === undefined) return false;
		(q.land ||= []).push([k, kind]); this.depotAt[k] = q.id; this.tree[k] = 0; return true;
	},
	/** Добудовує все, для чого тепер є місце: і те, що не вмістилося раніше. */
	fillDepot(q) {
		if (!this.depot(q.id)) return; const has = kind => (q.land || []).filter(l => l[1] === kind).length;
		if (q.shop && !has('shop')) this.annex(q, 'shop'); if (q.pump && !has('pump')) this.annex(q, 'pump'); while (has('park') < (q.lvl || 0) && this.annex(q, 'park')); this.listen('soil', [q.cell, ...(q.land || []).map(l => l[0])]);
	},
	/** Усі клітинки депо. */
	depotLand(q) { return [q.cell, ...(q.land || []).map(l => l[0])]; },
	/** Наступний рівень СТО (shop) або заправки (pump). */
	equip(q, kind) {
		const list = { shop: SHOP_PRICE, pump: PUMP_PRICE }[kind], n = q?.[kind] || 0; if (!q || !list || n >= list.length || !this.pay(list[n], 'build')) return null;
		q[kind] = n + 1; this.fillDepot(q); this.listen('station', q); return q;
	},
	/** Скільки евакуаторів у депо. */
	towsOf(q) { return !q.shop ? 0 : q.shop > 2 ? 2 : 1; },
	/** Частка ціни пального для машини: у депо своя заправка. */
	pumpOf(t) { return PUMP[(t.depot && this.depots.length && this.depot(t.depot)?.pump) || 0]; },

	// --- Поломки ---------------------------------------------------------------------------
	/** Машина проїхала way. Час від часу щось ламається, але лише там, де її можна об'їхати. */
	wear(t, way, next) {
		if (this.opts.wreck === 'n') return; const p = t.path, kind = this.roadKind[this.keyAt(p, t.s) >> 3]; t.far = (t.far || 0) + way * ROUGH[kind];
		this.wreckAt ??= this.time + 120; if (!t.lasts) { const r = random(this.seed * 31 + t.id * 977 + (t.hurts || 0) * 7919); r(); t.lasts = Math.round((500 + r() * 900) * RARE[this.depot(t.depot)?.shop || 0]); }
		if (t.far < t.lasts || this.time < this.wreckAt || next || t.over || t.home || t.hold || t.v < 0.5 || t.pass || this.passing.has(t.id) || !this.roomy(t)) return;
		const r = random(this.seed + t.id * 131 + (t.hurts || 0) * 523); r(); this.breakCar(t, r() < 0.65 ? 'flat' : 'dead');
	},
	breakCar(t, kind) {
		this.wreckAt = this.time + GAP; t.hurts = (t.hurts || 0) + 1; t.far = 0; delete t.lasts; t.state = 'broken'; t.stuck = 0; delete t.red; t.fix = { kind, t: 0, slow: Math.max(12, t.v * t.v / 0.5) };
		if (kind === 'dead') this.listen('note', `${t.name}: зламався двигун`, t);
	},
	/** Номер клітинки шляху, де машина зараз, і місце в ній. */
	spotOf(t) { const m = t.path.marks; let i = 0; while (i + 1 < m.length && m[i + 1] <= t.s) i++; return [i, t.s - m[i]]; },
	/** Чи це рівна пряма дорога без зупинок і рейок: позаду, тут і попереду. */
	roomy(t) {
		const p = t.path, [i, at] = this.spotOf(t), k = p.states[i], h = k & 3, c = k >> 2; if (at < 0.1 || at > 0.32 || (p.yard & 1 && i < 2) || i + 2 >= p.states.length || (p.states[i + 1] & 3) !== h) return false;
		const line = h & 1 ? 10 : 5; for (const q of [this.next(c, opp(h)), c, this.next(c, h)]) if (q < 0 || this.road[q] !== line || this.rail[q] || this.haltAt[q] || this.depotAt[q]) return false; return true;
	},
	/** Зламана машина: міняють колесо, чекають евакуатор або лагодять самі. */
	stepBroken(t, dt) {
		if (t.v > 0) { t.v = Math.max(0, t.v - t.fix.slow * dt); t.s += t.v * dt; return; } const f = t.fix, was = f.t; f.t += dt;
		if (f.kind === 'flat') { if (f.t >= FLAT) this.heal(t); return; }
		if (f.tow) { if (!this.tows.some(u => u.id === f.tow)) delete f.tow; return; }
		if (Math.floor(was) !== Math.floor(f.t) && f.t > 2 && this.callTow(t)) return;
		if (f.t >= SELF) { const c = Math.round(CARS[t.type].price * CALLOUT); if (!this.free) { this.money -= c; this.year.upkeep += c; if (this.hand) this.hand.upkeep += c; } this.heal(t); }
	},
	heal(t) { delete t.fix; t.v = 0; t.stuck = 0; t.state = 'run'; this.turnCar(t); },
	/** Надсилає евакуатор із найближчого депо, де є СТО; спершу зі свого. */
	callTow(t) {
		const [i, at] = this.spotOf(t), k = t.path.states[i], h = k & 3, a = this.next(k >> 2, h), b = this.next(a, h), meet = a * 4 + opp(h); let best = null; // meet: їде назустріч і розвертається просто перед зламаною
		for (const q of this.depots) {
			if (this.tows.filter(u => u.depot === q.id).length >= this.towsOf(q) || (this.team && this.whose(q) !== this.whose(t)) || !this.road[q.cell]) continue;
			for (const [goal, more] of b >= 0 && this.road[a] >> h & 1 ? [[k, 0], [meet, 4]] : [[k, 0]]) { const r = Object.values(this.leg(q.cell, q.dir, [goal], this.road))[0], cost = r && r.cost + more - (q.id === t.depot ? 1e6 : 0); if (r && (!best || cost < best.cost)) best = { q, r, cost, round: more > 0 }; }
		}
		if (!best) return false; const states = [...best.r.states, (best.round ? b : a) * 4 + h], path = this.carPath(states, false), end = path.marks[states.length - 1];
		const u = { id: this.nextId++, depot: best.q.id, car: t.id, state: 'go', s: HOME_AT, v: 0, t: 0, stuck: 0, goal: best.round ? end - 1 + Math.max(at, 0.45) : end - 1 + at + AHEAD, path }; this.tows.push(u); t.fix.tow = u.id; return true;
	},
	/** Евакуатор повертається: із машиною чи без неї. */
	towHome(u) {
		u.state = 'home'; u.t = 0; u.v = 0; delete u.over; delete u.path?.over; const q = this.depot(u.depot), p = u.path, [i, at] = this.spotOf(u), st = p.states, on = i + 1 < st.length && this.road[st[i] >> 2] >> (st[i + 1] & 3) & 1, from = on ? st[i + 1] : st[i], ahead = q && this.roadRoute(from, q), turn = q && on && this.roadRoute((from & ~3) + opp(from & 3), q), r = turn && turn.states.length > 1 && (!ahead || turn.cost + 4 < ahead.cost) ? { states: [from, ...turn.states.slice(1)] } : ahead; // розворот посеред дороги, коли так ближче
		if (!r) { this.towDone(u); return; } u.path = this.carPath(on ? [st[i], ...r.states] : r.states, true); u.s = Math.min(at, u.path.len);
	},
	/** Стає рівно перед зламаною машиною: далі здає задки прямою. */
	lineUp(u, t) { const [i] = this.spotOf(t), k = t.path.states[i], h = k & 3, a = this.next(k >> 2, h), b = this.next(a, h), [x, z] = this.at(u.path, u.s); u.path = this.carPath([k, a * 4 + h, ...(b >= 0 && this.road[a] >> h & 1 ? [b * 4 + h] : [])], false); let s = 1.5; for (let q = 0.7; q < 1.62; q += 0.02) { const [X, Z] = this.at(u.path, q), [U, V] = this.at(u.path, s); if (Math.hypot(X - x, Z - z) < Math.hypot(U - x, V - z)) s = q; } u.s = s; },
	towDone(u) {
		const t = this.car(u.car), q = this.depot(u.depot); this.tows = this.tows.filter(o => o !== u); if (!t?.fix || t.fix.tow !== u.id) return;
		if (t.fix.kind !== 'shop') { delete t.fix.tow; return; } delete t.fix.tow; if (!q) return; t.at4 = this.goalsOf(q)[0]; t.start = HOME_AT; t.path = null; t.s = 0;
	},
	/** Дорогу змінили: евакуатор шукає новий шлях. */
	recheckTows() {
		for (const u of [...this.tows]) if (u.path.states.some((k, i, a) => i + 1 < a.length && !(this.road[k >> 2] >> (a[i + 1] & 3) & 1))) { if (u.state === 'go') { const t = this.car(u.car); this.tows = this.tows.filter(o => o !== u); if (t?.fix?.tow === u.id) delete t.fix.tow; } else if (u.state === 'home') this.towHome(u); }
	},
	/** Ремонт на СТО. Повертає true, доки машина ще не готова. */
	inShop(t, dt) { const f = t.fix; if (f.tow) { if (!this.tows.some(u => u.id === f.tow)) delete f.tow; return true; } f.t += dt; if (f.t < f.need) return true; delete t.fix; t.far = 0; delete t.lasts; t.stuck = 0; return false; },
	driveTow(u, dt, rails) {
		const t = this.car(u.car), p = u.path;
		if (u.state === 'go' && !(t?.fix?.tow === u.id && t.state === 'broken')) { this.towHome(u); return; }
		if (u.state === 'back') { u.t += dt; const to = this.spotOf(t || u)[1] + NEAR + (t ? extra(t) : 0); u.v = 0; u.s = Math.max(to, u.s - 0.3 * dt); if (!t || t.fix?.tow !== u.id) this.towHome(u); else if (u.s <= to) { u.state = 'lift'; u.t = 0; } return; }
		if (u.state === 'lift') { u.t += dt; if (!t || t.fix?.tow !== u.id) { this.towHome(u); return; } if (u.t < LIFT) return; const q = this.depot(u.depot); t.state = 'depot'; t.fix = { kind: 'shop', t: 0, need: SHOP_TIME[q?.shop || 1], tow: u.id }; t.v = 0; this.settleOver(t); this.towHome(u); return; }
		if (u.over && u.s >= u.over[1]) this.settleOver(u);
		const end = u.state === 'go' ? Math.min(u.goal, p.len) : p.len, left = end - u.s, here = this.keyAt(p, u.s + 0.16) >> 3, ahead = this.keyAt(p, u.s + 0.42) >> 3, front = this.leader(u);
		let top = Math.min(u.state === 'go' ? 2.8 : 2, ROADS[this.roadKind[here]].speed * 1.1, Math.sqrt(5 * Math.max(0, left)) + 0.08);
		if (front && !u.over && u.stuck < 12) { // ті, хто стоїть, пропускають: об'їжджаємо зустрічною смугою
			const o = front[0], slow = o.v < 0.05; if (slow) { u.stuck += dt; if (this.parked(o) && this.overtake(u, front) !== 2 && u.stuck > 5 && o.id === u.car) u.over = p.over = [u.s, u.goal - 0.05, o.id]; } else u.stuck = 0;
			if (!u.over) top = Math.min(top, Math.sqrt(14 * Math.max(0, front[1] - 0.55 - extra(o))));
		} else if (!front) u.stuck = 0;
		if (ahead !== here && this.rail[ahead] && rails.has(ahead)) top = 0;
		u.v = top < u.v ? Math.max(top, u.v - 7 * dt) : Math.min(top, u.v + 2 * dt); const way = Math.min(u.v * dt, left); u.s += way; if (left - way > 0.01) return;
		u.v = 0; if (u.over) this.settleOver(u); if (u.state === 'go') { this.lineUp(u, t); u.state = 'back'; u.t = 0; } else this.towDone(u);
	},
	loadTows(d) { this.tows = (d.tows || []).map(({ states, toHome, ...u }) => { const path = this.carPath(states, toHome); if (u.over) path.over = u.over; return { ...u, path }; }); if (d.wreckAt !== undefined) this.wreckAt = d.wreckAt; },
	saveTows() { return { tows: this.tows.length ? this.tows.map(({ path, ...u }) => ({ ...u, states: path.states, toHome: path.home })) : undefined, wreckAt: this.wreckAt }; },
	/** Що зараз із машиною одним рядком. */
	brokenState(t) {
		const f = t.fix; if (!f) return ''; if (f.kind === 'flat') return 'прокол: водій міняє колесо'; if (f.kind === 'shop') return f.tow ? 'їде на евакуаторі до СТО' : 'на ремонті в СТО';
		const u = this.tows.find(q => q.id === f.tow); return !u ? 'зламався двигун, лагодять на дорозі' : u.state === 'go' ? 'зламався двигун, їде евакуатор' : 'вантажать на евакуатор';
	},
};

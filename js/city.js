// Міста: житло, пожежна частина, поліція, лікарня, виклики та спецмашини. Методи додаються до класу Sim у кінці sim.js.
import { N, DX, DZ, PRICE, ROADS, opp, id, cx, cz, random, townLevel, TOWN_LEVELS } from './sim.js';
import { Exact as Math } from './exact.js';

/** Житло, яке будує гравець; homes: скільки осель додає місту. */
export const HOMES = [{ name: 'Будинок', price: 200, homes: 1 }, { name: 'Багатоповерхівка', price: 500, homes: 2 }, { name: 'Вежа', price: 1100, homes: 4 }];
export const CIVIC = {
	fire: { name: 'Пожежна частина', unit: 'Пожежна машина', price: 900, upkeep: 0.25 },
	police: { name: 'Поліцейська дільниця', unit: 'Поліцейська машина', price: 800, upkeep: 0.25 },
	hospital: { name: 'Лікарня', unit: 'Швидка допомога', price: 1100, upkeep: 0.3 },
};
/** Міські будівлі без машин. level: з якого рівня міста, grow: наскільки швидше воно росте, pax: на скільки більше пасажирів, pay: на скільки дорожчі перевезення до міста. */
export const CULTURE = {
	park: { name: 'Парк', level: 1, price: 300, upkeep: 0.04, pax: 0.05 },
	church: { name: 'Церква', level: 2, price: 600, upkeep: 0.06, grow: 0.08 },
	school: { name: 'Школа', level: 2, price: 800, upkeep: 0.12, grow: 0.12 },
	market: { name: 'Ринок', level: 3, price: 1200, upkeep: 0.12, pay: 0.05 },
	library: { name: 'Бібліотека', level: 3, price: 1400, upkeep: 0.14, grow: 0.12 },
	cathedral: { name: 'Собор', level: 4, price: 2600, upkeep: 0.2, pax: 0.12 },
	theatre: { name: 'Театр', level: 4, price: 2800, upkeep: 0.24, pax: 0.15 },
	museum: { name: 'Музей', level: 4, price: 3000, upkeep: 0.24, pay: 0.06 },
	university: { name: 'Університет', level: 5, price: 5000, upkeep: 0.4, grow: 0.25 },
	stadium: { name: 'Стадіон', level: 5, price: 5500, upkeep: 0.45, pax: 0.25 },
};
/** Декорації: лише для краси, скільки завгодно, у місті будь-якого рівня. */
export const DECOR = {
	oaks: { name: 'Дуби', price: 60 }, sakura: { name: 'Квітучі вишні', price: 80 }, firs: { name: 'Ялинки', price: 60 }, palms: { name: 'Пальми', price: 90 },
	flowers: { name: 'Клумба', price: 70 }, benches: { name: 'Лавки й ліхтарі', price: 90 }, fountain: { name: 'Фонтан', price: 250 }, statue: { name: 'Статуя машиніста', price: 300 },
	engine: { name: 'Паровоз на постаменті', price: 400 }, flags: { name: 'Прапори', price: 80 }, gazebo: { name: 'Альтанка', price: 180 }, clock: { name: 'Годинник', price: 160 },
	playground: { name: 'Дитячий майданчик', price: 200 }, pond: { name: 'Ставок із качками', price: 220 }, balloon: { name: 'Повітряна куля', price: 350 },
};
/** Опис будівлі міста: служби, культури або декорація. */
export const civicKind = k => CIVIC[k] || CULTURE[k] || DECOR[k];
/** Виклики: who відповідає, limit скільки секунд чекають, work скільки триває робота на місці. */
export const CALLS = {
	fire: { who: 'fire', name: 'Пожежа', limit: 80, work: 8, on: 'горить будинок', done: 'пожежу загашено', fail: 'будинок обгорів, мешканці його відбудовують' },
	crime: { who: 'police', name: 'Крадіжка', limit: 70, work: 7, on: 'у будинок заліз злодій', done: 'злодія затримано й везуть до дільниці', fail: 'злодій утік' },
	sick: { who: 'hospital', name: 'Хворий', limit: 70, work: 7, on: 'мешканцеві потрібен лікар', done: 'хворого везуть до лікарні', fail: 'лікарі не приїхали, хворого лікують удома' },
};
const DOOR = 0.5, STOP = 0.62, RINGS = [[], [], []], CALM = 10; // RINGS: клітинки навколо будинку, від найближчих
for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const r = Math.hypot(a, b); if (r) RINGS[r < 1.1 ? 0 : r < 1.5 ? 1 : 2].push([a, b, r]); }
RINGS[2].sort((p, q) => p[2] - q[2]);

export const cityMethods = {
	/** Скільки осель у місті: вежа рахується за чотири. */
	recount(s) { s.houses = s.homes.reduce((n, c) => n + HOMES[s.flats[c] || 0].homes, 0); return s.houses; },
	civicAt(c) { const s = this.sites[this.siteAt[c]]; return s?.civic?.find(q => q.cell === c); },
	civic(i) { for (const s of this.sites) { const q = s.civic?.find(k => k.id === i); if (q) return q; } return undefined; },
	/** Місто, до якого належатиме нова будівля: поруч із його будинками чи вулицями. */
	townNear(c) {
		let best = null; for (const s of this.sites) if (s.kind === 'town' && !s.dead) { const far = Math.max(Math.abs(cx(c) - s.x), Math.abs(cz(c) - s.z)); if (far <= (s.added ? 27 : 9) && s.cells.some(k => Math.max(Math.abs(cx(k) - cx(c)), Math.abs(cz(k) - cz(c))) <= 2) && (!best || far < best[1])) best = [s, far]; }
		return best && best[0];
	},
	/** turn: куди гравець повернув вхід. Без цього будівля стає до міської вулиці, а вже потім до інших доріг. */
	planCivic(c, kind, size = 0, turn = -1) {
		const s = this.townNear(c), home = kind === 'home', k = home ? HOMES[size] : civicKind(kind), calm = !CIVIC[kind] && !home, once = !!CULTURE[kind], x = cx(c), z = cz(c), by = [2, 1, 0, 3].filter(d => { const e = this.next(c, d); return e >= 0 && this.road[e] && Math.abs(this.H[e] - this.H[c]) <= 0.5; });
		if (s && !home) { const alien = d => +(this.siteAt[this.next(c, d)] !== s.id); by.sort((p, q) => alien(p) - alien(q)); }
		let why = '', sides = by;
		if (x < 2 || z < 2 || x > N - 3 || z > N - 3 || this.siteAt[c] >= 0 || this.rail[c] || this.hasRoad(c) || this.shedAt[c]) why = 'Тут зайнято';
		else if (this.H[c] < 0.25) why = 'На воді будувати не можна';
		else if (!s) why = 'Це задалеко від міста. Ставте не далі ніж за дві клітинки від його будинків або вулиць';
		else if (once && s.level < k.level) why = `${k.name}: відкриється, коли ${s.name} матиме рівень «${TOWN_LEVELS[k.level - 1].name}», це ${TOWN_LEVELS[k.level - 1].houses} осель. Зараз ${s.houses}`;
		else if (once && s.civic.some(q => q.kind === kind)) why = `${s.name}: ${k.name.toLowerCase()} тут уже є`;
		else if (!by.length && !home && !calm) why = 'Поруч потрібна дорога: звідси виїжджатиме машина';
		else if (!home && !calm) { const net = this.spread(this.road, [id(s.x, s.z)]).seen; sides = by.filter(d => net[this.next(c, d)]); if (!sides.length) why = 'Ця дорога не з\'єднана з вулицями міста'; }
		let side = sides[0]; if (!home && !why) { if (!sides.length) sides = [0, 1, 2, 3]; if (sides.includes(turn)) side = turn; }
		side ??= Math.abs(s ? s.x - x : 0) > Math.abs(s ? s.z - z : 1) ? (s.x > x ? 1 : 3) : s && s.z < z ? 0 : 2;
		return { cells: [c], site: s, side, sides, why, cost: k.price + (this.tree[c] ? PRICE.tree : 0) };
	},
	buildCivic(c, kind, size = 0, turn = -1) {
		if (kind !== 'home' && !civicKind(kind)) return null;
		const p = this.planCivic(c, kind, size, turn), s = p.site; if (p.why || !this.pay(p.cost, 'build')) return null; this.claim(s, c);
		s.live = true; if (kind === 'home') { s.homes.push(c); if (size) s.flats[c] = size; this.recount(s); this.listen('civic', { s, c }); this.promote(s); return s; }
		const q = { id: this.nextId++, kind, cell: c, side: p.side }; s.civic.push(q); if (CIVIC[kind]) this.units.push(this.freshUnit(q)); this.listen('civic', { s, c }); return q;
	},
	/** Надбавка міста s від його шкіл, театрів тощо: k це grow, pax або pay. */
	perk(s, k) { let n = 0; if (s.civic) for (const q of s.civic) n += CULTURE[q.kind]?.[k] || 0; return n; },
	freshUnit(q) { return { id: this.nextId++, civic: q.id, kind: q.kind, state: 'home', call: 0, s: 0, v: 0, at4: 0, t: 0, stuck: 0, load: false, path: null }; },
	/** Прибирає службу разом із її машиною. */
	dropCivic(s, c) {
		const q = s.civic.find(k => k.cell === c); s.civic = s.civic.filter(k => k !== q); this.units = this.units.filter(u => u.civic !== q.id || (this.release(u), false));
	},
	release(u) { const k = this.calls.find(q => q.id === u.call); if (k) k.unit = 0; u.call = 0; },
	/** Служби, які їдуть на виклики до міста s: свої або з'єднаних дорогою сусідів. */
	helpers(s, kind) { return this.units.filter(u => u.kind === kind && this.unitRoute(u, s.homes[0])?.cost < 70); },

	// --- Виклики ------------------------------------------------------------------------
	ring(s, kind, cell) { const q = { id: this.nextId++, kind, site: s.id, cell, age: 0, unit: 0 }; this.calls.push(q); q.help = this.helpers(s, CALLS[kind].who).length > 0; this.listen('call', q); return q; },
	stepCity(dt) {
		this.nextCall ??= this.time + 180;
		if (this.time >= this.nextCall) {
			const rnd = random(this.seed * 7 + ++this.callNo * 977); this.nextCall = this.time + (80 + rnd() * 140) * (this.units.length ? 1 : 3); // без служб виклики ще рідші
			const list = this.sites.filter(s => s.kind === 'town' && !s.dead && !this.asleep(s) && (s.houses >= CALM || s.civic.some(q => CIVIC[q.kind]))); let pick = rnd() * list.reduce((n, s) => n + s.houses, 0); const s = list.find(q => (pick -= q.houses) <= 0) || list[0], kind = rnd() < 0.25 ? 'fire' : rnd() < 0.47 ? 'crime' : 'sick';
			const homes = s ? s.homes.slice(1).filter(c => !s.burnt?.[c] && !this.calls.some(q => q.cell === c)) : [];
			if (homes.length && this.calls.length < 3) this.ring(s, kind, homes[rnd() * homes.length | 0]);
		}
		for (const s of this.sites) if (s.burnt) for (const c in s.burnt) if (this.time > s.burnt[c]) { delete s.burnt[c]; if (!Object.keys(s.burnt).length) delete s.burnt; this.listen('civic', { s, c: +c }); if (!s.burnt) break; }
		for (const q of [...this.calls]) {
			const k = CALLS[q.kind], s = this.sites[q.site]; if (s.dead || !s.homes.includes(q.cell)) { this.calls = this.calls.filter(o => o !== q); for (const u of this.units) if (u.call === q.id) u.call = 0; continue; }
			const was = q.age; q.age += dt; if (!q.unit && Math.floor(was) !== Math.floor(q.age)) this.answer(q);
			if (q.age > k.limit * (q.unit ? 3 : 1)) this.closeCall(q, false);
		}
	},
	/** Посилає найближчу вільну машину. */
	answer(q) {
		let best = null; for (const u of this.units) if (u.kind === CALLS[q.kind].who && u.state === 'home') { const r = this.unitRoute(u, q.cell); if (r && r.cost < 70 && (!best || r.cost < best.r.cost)) best = { u, r }; }
		if (!best) return false; const { u, r } = best; Object.assign(u, { state: 'go', call: q.id, path: this.carPath(r.states, false), s: DOOR, v: 0, stuck: 0, load: false }); q.unit = u.id; this.listen('siren', u); return true;
	},
	closeCall(q, good) {
		const s = this.sites[q.site]; this.calls = this.calls.filter(o => o !== q); for (const u of this.units) if (u.call === q.id) u.call = 0;
		if (good) { this.helped++; s.growth += 4; if (this.team) this.seat(this.civic(this.units.find(u => u.id === q.unit)?.civic)?.own); this.earn(60, 'prize'); this.log('help'); } else { s.hurt = this.time + 60; if (q.kind === 'fire') { s.burnt ||= {}; s.burnt[q.cell] = Math.round(this.time + 120); this.listen('civic', { s, c: q.cell }); } }
		this.listen('called', { q, good });
	},
	/** Шлях від воріт служби до дороги біля будинку: {states, cost} або null. */
	unitRoute(u, cell) {
		const b = this.civic(u.civic), r0 = this.next(b.cell, b.side), gate = [b.cell * 4 + b.side]; if (!this.road[r0]) return null;
		for (const ring of RINGS) {
			const near = ring.map(([a, z]) => [cx(cell) + a, cz(cell) + z]).filter(([x, z]) => x > 0 && z > 0 && x < N - 1 && z < N - 1).map(([x, z]) => id(x, z)).filter(c => this.road[c] && !this.rail[c]); if (!near.length) continue;
			if (near.includes(r0)) return { states: [...gate, r0 * 4 + b.side], cost: 1 };
			const r = Object.values(this.leg(r0, b.side, near.flatMap(c => [0, 1, 2, 3].map(h => c * 4 + h)), this.road)).sort((p, q) => p.cost - q.cost)[0]; if (r) return { states: [...gate, ...r.states], cost: r.cost };
		}
		return null;
	},
	/** Назад до служби. Без дороги машина просто опиняється вдома. */
	unitBack(u) {
		const b = this.civic(u.civic), r0 = this.next(b.cell, b.side), home = b.cell * 4 + opp(b.side), r = !this.road[r0] ? null : u.at4 >> 2 === r0 ? { states: [u.at4] } : Object.values(this.leg(u.at4 >> 2, u.at4 & 3, [0, 1, 2, 3].map(h => r0 * 4 + h), this.road)).sort((p, q) => p.cost - q.cost)[0];
		if (!r) { this.unitHome(u); return; } u.path = this.carPath([...r.states, home], true); u.s = STOP; u.v = 0; u.state = 'back'; u.stuck = 0;
	},
	unitHome(u) { this.release(u); Object.assign(u, { state: 'home', path: null, s: 0, v: 0, load: false, stuck: 0 }); },
	/** Дорогу розірвано: машина, що нею їхала, починає спочатку. */
	recheckUnits() {
		for (const u of this.units) { if (!u.path) continue; const own = this.civic(u.civic)?.cell; if (u.path.states.some((k, i, a) => { const c = k >> 2, e = a[i + 1]; return e !== undefined && c !== own && e >> 2 !== own && !(this.road[c] >> (e & 3) & 1); }) || !this.road[u.path.states[u.path.states.length >> 1] >> 2]) this.unitHome(u); }
	},
	rolling() { const l = this.units.filter(u => u.path && (u.state === 'go' || u.state === 'back')); return this.tows.length ? [...l, ...this.tows] : l; },
	driveUnit(u, dt, rails) {
		if (u.state === 'home') return;
		if (u.state === 'work') {
			u.t += dt; const q = this.calls.find(k => k.id === u.call), k = q && CALLS[q.kind];
			if (q && u.t >= k.work) { u.load = q.kind !== 'fire'; this.closeCall(q, true); } if (!q || u.t >= k.work) this.unitBack(u); return;
		}
		const p = u.path, left = p.len - u.s, here = this.keyAt(p, u.s + 0.16) >> 3, ahead = this.keyAt(p, u.s + 0.42) >> 3, front = this.leader(u);
		let top = Math.min(2.8, ROADS[this.roadKind[here]].speed * 1.2, Math.sqrt(5 * left) + 0.08);
		if (front && u.stuck < 4) { top = Math.min(top, Math.sqrt(14 * Math.max(0, front[1] - 0.37))); if (u.v < 0.1) u.stuck += dt; } else if (!front) u.stuck = 0; // мигалка: довго в черзі не стоїть
		if (ahead !== here && this.rail[ahead] && rails.has(ahead)) top = 0;
		u.v = top < u.v ? Math.max(top, u.v - 7 * dt) : Math.min(top, u.v + 2.4 * dt); const way = Math.min(u.v * dt, left); u.s += way;
		if (left - way > 0.01) return; u.s = p.len; u.v = 0; u.at4 = p.states[p.states.length - 1];
		if (u.state === 'go') { u.state = 'work'; u.t = 0; } else this.unitHome(u);
	},
	/** Стан служби одним рядком. */
	civicState(q) {
		const u = this.units.find(k => k.civic === q.id), call = this.calls.find(k => k.id === u?.call); if (!this.road[this.next(q.cell, q.side)]) return 'немає дороги біля воріт';
		return { home: 'готова до виїзду', go: `їде: ${call ? CALLS[call.kind].name.toLowerCase() : 'виклик скасовано'}`, work: { fire: 'гасить пожежу', police: 'затримує злодія', hospital: 'допомагає хворому' }[q.kind], back: u?.load ? { police: 'везе злодія до дільниці', hospital: 'везе хворого до лікарні' }[q.kind] : 'повертається' }[u?.state] || '';
	},
	civicUpkeep(p = -1) { let sum = 0; for (const s of this.sites) if (s.civic) for (const q of s.civic) if (p < 0 || this.whose(q) === p) sum += civicKind(q.kind).upkeep || 0; return sum; },
	loadCity(d) {
		this.calls = d.calls || []; this.callNo = d.callNo || 0; this.nextCall = d.nextCall; this.helped = d.helped || 0;
		this.units = (d.units || []).map(({ states, toHome, ...u }) => ({ ...u, path: states ? this.carPath(states, toHome) : null }));
	},
	saveCity() { return { calls: this.calls, callNo: this.callNo, nextCall: this.nextCall, helped: this.helped, units: this.units.map(({ path, ...u }) => ({ ...u, states: path ? path.states : null, toHome: path ? path.home : false })) }; },
	townLevelOf(s) { return townLevel(this.recount(s)); },
};

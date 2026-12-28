// Перевірка правил без графіки. У консолі сторінки: (await import('./tests.js')).run()
import { Sim, CARGO, CARS, ECO, MONTH, LANDS, SITES, LOCOS, SHIPS, PLANES, AIR_CARGO, GOALS, N, DX, DZ, id, cx, cz, trainLength, LENGTHS, wagonsAt, CULTURE, DECOR, bend, bitsOf, opp8, RAILS, ROADS, DOCKS, TOWN_LEVELS, townLevel } from './js/sim.js';
import { ALL_NAMES } from './js/names.js';
import { ERAS } from './js/ages.js';
import { EARLY, NODES, TOOL_NODE, nodeOf, siteNode } from './js/tree.js';
import { FEATS, award, collect, mergeBooks, readBook, totals } from './js/feats.js';
import { hasScene, scenery } from './js/scenes.js';
import { tallOf } from './js/homes.js';
import { POLES } from './js/grid.js';
import { between, partners, search } from './js/chains.js';
import { shapesOf, longOf } from './js/gates.js';
import { advice, flowsOf, stateOf, worth, yearOf } from './js/factory.js';

const BASIC = Object.keys(SITES).filter(k => !SITES[k].mod); // без заводів, що бувають лише на островах з епохами
/** Найближче місце станції біля об'єкта site, якомога ближче до target. */
export function spot(sim, site, target) {
	let best = null, score = 1e9;
	for (let z = site.z - 6; z <= site.z + 8; z++) for (let x = site.x - 6; x <= site.x + 8; x++) for (const axis of [0, 1]) {
		if (x < 2 || z < 2 || x > N - 3 || z > N - 3) continue;
		const p = sim.planStation(id(x, z), axis);
		if (p.why || !p.sites.includes(site)) continue;
		const d = Math.hypot(x - target.x, z - target.z) + p.sites.length * -0.5;
		if (d < score) { score = d; best = [id(x, z), axis]; }
	}
	return best;
}
export function connect(sim, a, b) { // станції й колія між двома об'єктами
	const get = (s, t) => sim.stations.find(q => sim.serves(q).includes(s)) || (p => p && sim.buildStation(...p))(spot(sim, s, t));
	const p = get(a, b), q = get(b, a);
	if (!p || !q) return null;
	if (sim.circuit([p.id, q.id])) return [p, q];
	let win = null;
	for (const e of [p.cells[0], p.cells[2]]) for (const f of [q.cells[0], q.cells[2]]) {
		const r = sim.planRail(e, f); if (r && (!win || r.cost < win[2])) win = [e, f, r.cost];
	}
	return win && sim.buildRail(win[0], win[1]) && sim.circuit([p.id, q.id]) ? [p, q] : null;
}

export function run() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n);
	// острови
	for (let seed = 1; seed <= 12; seed++) {
		const s = new Sim(seed), kinds = new Set(s.sites.map(q => q.kind));
		ok(`seed ${seed}: ${s.sites.length} sites, land ${(100 * s.H.filter(h => h > 0.25).length / s.H.length).toFixed(0)}%`, kinds.size === BASIC.length && s.sites.length >= 14);
		s.money = 1e6;
		const coal = s.sites[0], power = s.sites[1];
		ok(`seed ${seed}: coal line can be built`, connect(s, coal, power));
	}
	// маршрут і рух
	const s = new Sim(7); s.money = 1e5;
	const coal = s.sites.find(q => q.kind === 'coalmine'), power = s.sites.find(q => q.kind === 'power');
	const [a, b] = connect(s, coal, power), p = s.railLines({ stops: [a.id, b.id] });
	let jump = 0; for (const q of p) for (let i = 0; i + 1 < q.n; i++) jump = Math.max(jump, Math.hypot(q.X[i + 1] - q.X[i], q.Z[i + 1] - q.Z[i]));
	ok(`two smooth ways (max step ${jump.toFixed(3)})`, p.length === 2 && jump < 0.056);
	const cash = s.money, t = s.buyTrain(0, 3, [a.id, b.id]), t2 = s.buyTrain(0, 3, [a.id, b.id]);
	ok('train price is paid', cash - s.money === 1600);
	let hit = 0, seen = 0;
	for (let i = 0; i < 6000; i++) {
		s.step(0.05);
		if (t.state !== 'depot' && t2.state !== 'depot') seen++;
	}
	ok(`coal is delivered (${s.done.coal})`, s.done.coal > 100);
	ok(`easy rules: both trains run on one track (${seen})`, seen > 3000 && t.earned > 0 && t2.earned > 0);
	// збереження
	const text = s.save(), q = Sim.load(text);
	ok('save and load give the same game', q.save() === text);
	for (let i = 0; i < 400; i++) { s.step(0.05); q.step(0.05); }
	ok('loaded game continues the same way', q.save() === s.save());
	ok('save size ' + text.length, text.length < 60000);
	// знесення
	const mid = [...s.rail.keys()].find(c => s.rail[c] && !s.stationAt[c] && !s.trainOn([c]) && Math.hypot(cx(c) - cx(a.cells[1]), cz(c) - cz(a.cells[1])) > 3);
	const old = s.rail.slice(); s.remove(mid); for (let i = 0; i < 2000; i++) s.step(0.05);
	ok('broken line stops trains', s.trains.every(k => k.state === 'lost') && !s.remove(a.cells[1]));
	for (const d of bitsOf(old[mid])) s.buildRail(s.next(mid, d), mid);
	ok('repaired line restarts trains', s.trains.every(k => k.state !== 'lost'));
	s.sellTrain(t); s.sellTrain(t2); ok('train can be sold, then the station removed', s.trains.length === 0 && s.remove(a.cells[1]));
	out.push(...roads(), ...docks(), ...islands(), ...lands(), ...dozer(), ...fuel(), ...traffic(), ...sea(), ...troubles(), ...rails(), ...air(), ...ways()); new Sim(7);
	// бідність
	const poor = new Sim(7); poor.money = 10;
	ok('no building without money', !poor.buildStation(...spot(poor, poor.sites[0], poor.sites[1])) && poor.money === 10);
	// кілька станцій у маршруті
	return out.concat(bot());
}
/** Найближче вільне місце зупинки біля site, якомога ближче до target. */
export function haltSpot(sim, site, target, cargo = false) {
	let best = null, score = 1e9;
	for (let z = site.z - 3; z <= site.z + 5; z++) for (let x = site.x - 3; x <= site.x + 5; x++) for (const axis of cargo ? [0, 1, 2, 3] : [0, 1]) {
		const c = id(x, z), p = cargo ? sim.planDock(c, axis) : sim.planHalt(c, axis); if (p.why || !p.sites.includes(site) || p.sites.length > 1 || (site.kind === 'town' && !sim.road[c])) continue;
		const d = Math.hypot(x - target.x, z - target.z); if (d < score) { score = d; best = [c, axis]; }
	}
	return best;
}
export function connectRoad(sim, a, b, cargo = false) {
	const make = (s, t) => (cargo ? sim.buildDock(...haltSpot(sim, s, t, true)) : sim.buildHalt(...haltSpot(sim, s, t))), p = make(a, b), q = make(b, a);
	return p && q && sim.buildRoad(p.cells[0], q.cells[0]) ? [p, q] : null;
}
export function depotBy(sim, c0) { // депо біля дороги неподалік клітинки
	for (let r = 1; r < 9; r++) for (let z = cz(c0) - r; z <= cz(c0) + r; z++) for (let x = cx(c0) - r; x <= cx(c0) + r; x++) { const p = sim.planDepot(id(x, z), 0); if (!p.why && p.linked) return sim.buildDepot(id(x, z), 0); }
	return null;
}
/** Бульдозер: земля, вода, дерева, знесення. */
export function dozer() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), notes = [], events = [];
	const s = new Sim(7); s.money = 1e6; s.listen = (e, d) => { if (e === 'note') notes.push(d); events.push(e); };
	const same = () => { const t = s.save(), q = Sim.load(t); return q.save() === t && q.H.every((h, c) => h === s.H[c]) && q.tree.every((h, c) => h === s.tree[c]) && q.road.every((h, c) => h === s.road[c]) && q.siteAt.every((h, c) => h === s.siteAt[c]); };
	const all = [...s.H.keys()], inside = c => cx(c) > 5 && cz(c) > 5 && cx(c) < N - 6 && cz(c) < N - 6, free = c => inside(c) && [-2, -1, 0, 1, 2].every(b => [-2, -1, 0, 1, 2].every(a => !s.busy(c + a + b * N)));
	const wood = all.find(c => free(c) && s.tree[c] && s.H[c] > 0.3); let m = s.money, p = s.planSoil('fell', wood, 3);
	ok('trees are felled for money', p.list.length > 0 && s.buildSoil(p) && !s.tree[wood] && m - s.money === p.cost && p.cost === 4 * p.list.length); ok('nothing left to fell', !s.planSoil('fell', wood, 3).list.length);
	const sea = all.find(c => free(c) && [-1, 0, 1].every(b => [-1, 0, 1].every(a => s.H[c + a + b * N] < -0.3))); m = s.money; p = s.planSoil('fill', sea, 3); s.buildSoil(p);
	ok(`water becomes land (${p.cost} for nine cells)`, p.list.length === 9 && s.H[sea] > 0.25 && !s.planStation(sea, 1).why && m - s.money === p.cost);
	const h0 = s.H[wood]; s.buildSoil(s.planSoil('up', wood, 1)); ok('land goes up by one step', Math.abs(s.H[wood] - h0 - 0.25) < 0.011); for (let i = 0; i < 40; i++) s.buildSoil(s.planSoil('up', wood, 1)); ok('there is a top', s.H[wood] === 5);
	for (let i = 0; i < 60; i++) s.buildSoil(s.planSoil('down', wood, 1)); ok('there is a bottom, now water', s.H[wood] < -1.1 && s.H[wood] > -1.3);
	p = s.planSoil('level', wood, 5, 0.8); s.buildSoil(p); ok('levelled land is flat', p.list.length >= 24 && p.list.every(q => Math.abs(s.H[q[0]] - 0.8) < 0.01)); ok('terrain survives save', same());
	const l = connect(s, s.sites[0], s.sites[1]), before = [...s.H], busy = all.filter(c => s.busy(c)), t = s.buyTrain(0, 3, l.map(q => q.id));
	for (let i = 0; i < 12; i++) for (const c of l.flatMap(q => q.cells)) { s.buildSoil(s.planSoil('up', c, 5)); if (i > 6) s.buildSoil(s.planSoil('down', c, 3)); }
	ok('land under tracks and buildings stays', busy.every(c => s.H[c] === before[c]));
	ok('slope beside tracks stays gentle', busy.filter(inside).every(c => [1, -1, N, -N].every(d => s.busy(c + d) || s.H[c + d] === before[c + d] || Math.abs(s.H[c + d] - Math.max(0.34, s.H[c])) < 0.62)));
	for (let i = 0; i < 4000; i++) s.step(0.05); ok('train still earns', t.earned > 0);
	ok('used station stays', !s.remove(l[0].cells[1])); s.sellTrain(t); m = s.money; ok('station costs money to remove', s.remove(l[0].cells[1]) && m - s.money === 60);
	const mine = s.sites[0], cells = [...mine.cells]; p = s.planRaze(cells[0]); m = s.money; ok(`mine is demolished (${p.cost})`, s.remove(cells[0]) && mine.dead && m - s.money === p.cost && cells.every(c => s.siteAt[c] < 0) && !s.serves(l[1]).includes(mine)); ok('demolition survives save', same());
	const town = s.sites.find(q => q.kind === 'town'), hall = town.homes[0]; ok('town hall goes last', !s.remove(hall)); const n = town.houses; s.remove(town.homes[n - 1]); ok('one house goes', town.houses === n - 1 && same());
	while (town.homes.length > 1) s.remove(town.homes[1]); const street = town.cells.find(c => s.road[c]); ok('street stays while the town lives', !s.remove(street)); s.remove(hall); ok('town is gone, its street is free', town.dead && same() && s.remove(street) && same());
	const g = new Sim(7), skipped = []; g.money = 1e6; g.listen = (e, d) => { if (e === 'skip') skipped.push(d.text); }; for (const q of g.sites) if (q.kind === 'coalmine') g.remove(q.cells[0]);
	for (let i = 0; i < 20; i++) g.step(0.05); ok('impossible goal is skipped, possible stays', skipped.length === 1 && g.goal === 1); ok('game goes on after load', (() => { const q = Sim.load(s.save()); for (let i = 0; i < 400; i++) { q.step(0.05); s.step(0.05); } return q.save() === s.save(); })());
	s.money = 3; ok('no money, no work', !s.buildSoil(s.planSoil('up', sea, 5)) && s.money === 3);
	const big = new Sim(3, { size: 'l' }); big.money = 1e9; for (let c = 0; c < N * N; c++) { const q = big.planSoil('level', c, 1, 0.5); if (q.list.length) big.buildSoil(q); } const text = big.save(); ok(`large island fully levelled: save ${text.length}`, text.length < 200000 && Sim.load(text).save() === text);
	out.push('      notes: ' + [...new Set(notes)].join('; ')); return out;
}
/** Рельєфи острова. */
export function lands() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n);
	for (const land of LANDS.slice(1)) for (const size of 'sml') {
		const bad = [], sum = { land: 0, high: 0, steep: 0, sites: 0 }; let slow = 0; const all = 9;
		for (let i = 0; i < all; i++) {
			const o = { land, size, towns: 'sml'[i % 3], sites: 'sml'[i / 3 | 0] }, t0 = performance.now(), s = new Sim(i * 97 + 5, o); slow = Math.max(slow, performance.now() - t0); s.money = 1e6;
			const kinds = new Set(s.sites.map(q => q.kind)), dry = [...s.H].filter(h => h > 0.25), n = `${o.towns}${o.sites}`;
			sum.land += dry.length / s.H.length / all; sum.high += dry.filter(h => h > 1.5).length / dry.length / all; sum.sites += s.sites.length / all;
			if (kinds.size !== BASIC.length || s.sites.filter(q => q.kind === 'town').length < 3) bad.push(n + ' kinds ' + kinds.size);
			if (!s.joined()) bad.push(n + ' cut off'); if (!s.sites.every(q => q.cells.every(c => s.siteAt[c] === q.id && s.H[c] > 0.25))) bad.push(n + ' bad site');
			const l = connect(s, s.sites[0], s.sites[1]); if (!l) bad.push(n + ' no coal line'); else if (1e6 - s.money > 3000) bad.push(n + ' coal line costs ' + (1e6 - s.money));
			const text = s.save(); if (Sim.load(text).save() !== text) bad.push(n + ' save differs');
		}
		ok(`${land} ${size}: land ${(sum.land * 100).toFixed(0)}%, high ${(sum.high * 100).toFixed(0)}%, sites ${sum.sites.toFixed(0)}, slowest ${slow | 0} ms ${bad.join('; ')}`, !bad.length);
	}
	return out;
}
/** Вантажні станції, їхні покращення й заміна транспорту. */
export function docks() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), notes = [];
	for (let seed = 1; seed <= 12; seed++) {
		const s = new Sim(seed); s.money = 1e6; let r = null; try { r = connectRoad(s, s.sites[0], s.sites[1], true); } catch (e) { notes.push(e.message); }
		ok(`seed ${seed}: truck road from mine to power plant`, r && s.roadRoute(s.goalsOf(r[0])[0], r[1]) && s.haltAt[r[0].yard] === r[0].id && !s.road[r[0].yard]);
	}
	const make = up => {
		const s = new Sim(7); s.money = 1e5; s.listen = (e, d) => { if (e === 'note') notes.push(d); }; const [a, b] = connectRoad(s, s.sites[0], s.sites[1], true); depotBy(s, a.cells[0]);
		if (up) for (let i = 0; i < 3; i++) for (const k of ['speed', 'pack', 'reach']) for (const q of [a, b]) s.boost(q, k);
		const t = s.buyCar(1, [a.id, b.id]); s.sites[0].stock.coal = 100; for (let i = 0; i < 8000; i++) s.step(0.05); return { s, a, b, t };
	};
	const p = make(false), q = make(true); ok(`upgraded stations earn more (${p.t.earned} and ${q.t.earned})`, p.t.earned > 0 && q.t.earned > p.t.earned * 1.2);
	ok('upgrades stop at the top', q.a.up.speed === 3 && q.a.up.reach === 2 && !q.s.boost(q.a, 'reach')); ok('reach takes farther sites', q.s.serves(q.a).length >= p.s.serves(p.a).length);
	const s = q.s, a = q.a, t = q.t; ok('save and load with docks', Sim.load(s.save()).save() === s.save());
	const town = s.sites.filter(k => k.kind === 'town'), [h] = connectRoad(s, town[0], town[1]); ok('truck refuses a bus stop', typeof s.carStart([a.id, h.id], 1) === 'string' && s.buyCar(1, [a.id, h.id]) === null);
	ok('locked model is not sold', s.better(t).length === 15 && (s.total = 0, !s.swap(t, 3))); s.total = 900; const m = s.money, stops = t.stops.join(); t.cars[0].n = 5;
	ok('truck becomes better for a part payment', s.swap(t, 3) && t.type === 3 && m - s.money === 1000 - 245 && t.stops.join() === stops && t.cars[0].n === 5 && t.name === 'Тур 1'); ok('no downgrade or other kind', !s.swap(t, 1) && !s.swap(t, 2) && s.better(t).every(o => !o.model.bus));
	for (let i = 0; i < 3000; i++) s.step(0.05); ok('new truck keeps working', t.earned > 0 && t.state !== 'lost');
	ok('used dock stays, free one is removed by its yard', s.remove(a.yard) === false && (s.sellCar(t), s.remove(a.yard) === true) && !s.haltAt[a.cells[0]] && !s.haltAt[a.yard]);
	const l = connect(s, s.sites[0], s.sites[1]), tr = s.buyTrain(0, 3, l.map(k => k.id)); s.total = 700; ok('train swap', s.swap(tr, 1) && tr.model === 1 && tr.cars.length === 3 && !s.swap(tr, 2)); for (let i = 0; i < 3000; i++) s.step(0.05); ok('swapped train earns', tr.earned > 0);
	const x = new Sim(7); x.money = 1e5; const h2 = connectRoad(x, x.sites[0], x.sites[1]); for (const k of h2) k.cargo = true; depotBy(x, h2[0].cells[0]); x.buyCar(1, h2.map(k => k.id)); const old = JSON.parse(x.save()); for (const k of old.halts) delete k.cargo; const r = Sim.load(JSON.stringify(old)), was = r.cars[0].earned; for (let i = 0; i < 6000; i++) r.step(0.05);
	ok('trucks from 1.2 keep working', r.halts.every(k => k.cargo) && r.cars[0].earned > was && Sim.load(r.save()).save() === r.save());
	out.push('      notes: ' + [...new Set(notes)].join('; ')); return out;
}
/** Маршрути, дублювання, різні острови. */
export function islands() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), notes = [];
	for (const size of 'sml') for (const towns of 'sml') for (const sites of 'sml') {
		const bad = [], t0 = performance.now(), seen = [];
		for (let seed = 1; seed <= 4; seed++) {
			const s = new Sim(seed * 31, { size, towns, sites }), kinds = new Set(s.sites.map(q => q.kind)), t = s.sites.filter(q => q.kind === 'town'); s.money = 1e6; seen.push(s.sites.length);
			if (kinds.size !== BASIC.length || t.length < 3) bad.push(`${seed}: kinds ${kinds.size}, towns ${t.length}`);
			if (!s.sites.every(q => q.cells.every(c => s.siteAt[c] === q.id))) bad.push(seed + ': sites overlap');
			if (!connect(s, s.sites[0], s.sites[1])) bad.push(seed + ': no coal line');
			const text = s.save(); if (Sim.load(text).save() !== text) bad.push(seed + ': save differs');
		}
		ok(`island ${size}${towns}${sites}: sites ${seen.join(' ')}, ${Math.round((performance.now() - t0) / 4)} ms ${bad.join('; ')}`, !bad.length);
	}
	const big = new Sim(3, { size: 'l', sites: 'l' }); big.money = 1e6; const pair = connect(big, big.sites[0], big.sites[1]); big.buyTrain(0, 3, pair.map(q => q.id)); for (let i = 0; i < 6000; i++) big.step(0.05);
	ok('train earns on a big island', big.trains[0].earned > 0);
	const s = new Sim(7); s.money = 1e5; s.listen = (e, d) => { if (e === 'note') notes.push(d); };
	const [a, b] = connect(s, s.sites[0], s.sites[1]), t = s.buyTrain(0, 3, [a.id, b.id]); t.full = true;
	const m0 = s.money, u = s.duplicate(t); ok('copy has the same train, stops and route', u && u.cars.length === 3 && u.full && u.route === t.route && u.stops.join() === t.stops.join() && m0 - s.money === s.copyPrice(t));
	s.buyTrain(0, 2, [b.id, a.id]); ok('same stops from the other end share a route', s.routes.length === 1);
	const town = s.sites.filter(q => q.kind === 'town'), [p, q] = connectRoad(s, town[0], town[1]); depotBy(s, p.cells[0]); const c = s.buyCar(0, [p.id, q.id]), d = s.duplicate(c); ok('car can be copied', d && d.route === c.route && s.routes.length === 2 && s.routes[0].color !== s.routes[1].color);
	s.routes[0].name = 'Моя "лінія" <b>'; s.routes[0].color = '#8a5cf0'; const n = Sim.load(s.save()); ok('name and colour survive save', n.routes[0].name === s.routes[0].name && n.routes[0].color === '#8a5cf0' && n.save() === s.save());
	ok('routes have lines on the map', s.routes.every(r => s.routeLines(r).length > 0));
	ok('route in use stays', !s.dropRoute(s.routes[1])); s.sellCar(c); s.sellCar(d); ok('empty route goes with its stop', s.remove(p.cells[0]) && s.routes.length === 1);
	const old = JSON.parse(s.save()); delete old.routes; delete old.opts; for (const k of [...old.trains, ...old.cars]) delete k.route; const r = Sim.load(JSON.stringify(old)); ok('save from 1.1 gets routes', r.routes.length === 1 && r.trains.every(k => r.route(k.route)) && r.opts.size === 'm');
	out.push('      notes: ' + notes.join('; ')); return out;
}
/** Дороги, машини, рівні міст, покращення, старі збереження. */
export function roads() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), notes = [];
	for (let seed = 1; seed <= 12; seed++) {
		const s = new Sim(seed); s.money = 1e6; const t = s.sites.filter(q => q.kind === 'town'); let r = null; try { r = connectRoad(s, t[0], t[1]); } catch (e) { notes.push(e.message); }
		ok(`seed ${seed}: road between two towns`, r && s.roadRoute(s.goalsOf(r[0])[0], r[1]));
	}
	const s = new Sim(7); s.money = 1e5; s.listen = (e, d) => { if (e === 'note') notes.push(d); };
	const t = s.sites.filter(q => q.kind === 'town'), coal = s.sites[0], power = s.sites[1];
	const [tp, tq] = connect(s, coal, power); s.buyTrain(0, 3, [tp.id, tq.id]);
	const [a, b] = connectRoad(s, t[0], t[1]);
	ok('no car without a depot', s.buyCar(0, [a.id, b.id]) === null);
	const q = depotBy(s, a.cells[0]); ok('depot joins the road', q && s.road[q.cell]);
	ok('truck finds nothing between towns, bus does', s.forecast([a.id, b.id], { type: 1 }).length === 0 && s.forecast([a.id, b.id], { type: 0 }).length === 2);
	const cars = Array.from({ length: 9 }, () => s.buyCar(0, [a.id, b.id])); ok('depot holds 8 cars', cars.slice(0, 8).every(Boolean) && cars[8] === null);
	const h = connectRoad(s, coal, power, true), d2 = h && depotBy(s, h[0].cells[0]), truck = h && s.buyCar(1, [h[0].id, h[1].id]); ok('coal truck starts', d2 && truck);
	const far = new Map(); let hit = 0, seen = 0, crash = 0, off = 0;
	for (let i = 0; i < 16000; i++) {
		s.step(0.05); const on = s.cars.filter(c => c.state !== 'depot' && c.path).map(c => [c, ...s.at(c.path, c.s)]);
		for (const [c, x, z] of on) { far.set(c.id, (far.get(c.id) || 0) + c.v); if (!s.hasRoad(id(Math.round(x), Math.round(z)))) off++; for (const k of s.trains) if (k.state !== 'depot') { const [u, v] = s.at(k.path, k.s); if (Math.hypot(u - x, v - z) < 0.2) crash++; } }
		for (let i = 0; i < on.length; i++) for (let j = 0; j < i; j++) { seen++; if (Math.hypot(on[i][1] - on[j][1], on[i][2] - on[j][2]) < 0.14) hit++; }
	}
	ok(`cars stay on roads (off ${off})`, off === 0); ok(`cars keep apart (${hit}/${seen}), trains hit ${crash}`, hit / seen < 0.002 && crash === 0);
	ok(`every car earns (${s.cars.map(c => c.earned).join(' ')})`, s.cars.every(c => c.earned > 0 && far.get(c.id) > 0));
	const text = s.save(), copy = Sim.load(text); ok('save and load with cars', copy.save() === text);
	for (let i = 0; i < 600; i++) { s.step(0.05); copy.step(0.05); } ok('loaded cars continue the same way', copy.save() === s.save());
	cars.slice(0, 8).forEach(c => s.sendHome(c, true)); for (let i = 0; i < 4000; i++) s.step(0.05); ok('cars return to the depot', cars.slice(0, 8).every(c => c.state === 'depot'));
	cars.slice(0, 8).forEach(c => s.sendHome(c, false)); for (let i = 0; i < 2000; i++) s.step(0.05); ok('cars leave again', cars.slice(0, 8).every(c => c.state !== 'depot'));
	const free = [...s.road.keys()].find(c => s.road[c] && s.siteAt[c] < 0 && !s.haltAt[c] && !s.depotAt[c] && s.roadRoute(s.goalsOf(a)[0], b).states.some(k => k >> 2 === c) && !s.cars.some(k => k.path && s.keyAt(k.path, k.s) >> 3 === c)), bits = s.road[free];
	let cut = false; for (let i = 0; i < 400 && !cut; i++) { cut = s.remove(free); s.step(0.05); } for (let i = 0; i < 200; i++) s.step(0.05);
	ok('cut road stops buses', cut && cars.slice(0, 8).some(c => c.state === 'lost'));
	const ends = [0, 1, 2, 3].filter(d => bits >> d & 1).map(d => s.next(free, d)); ends.forEach(e => s.buildRoad(e, free)); ok('mended road frees them', cars.slice(0, 8).every(c => c.state !== 'lost'));
	ok('used halt and depot cannot be removed', s.remove(a.cells[0]) === false && s.remove(q.cell) === false && s.remove(id(t[0].x, t[0].z)) === false);
	cars.slice(0, 8).forEach(c => s.sellCar(c)); ok('after selling they can', s.remove(a.cells[0]) === true && s.remove(q.cell) === true);
	// рівні міст і покращення
	const g = new Sim(7), town = g.sites.find(k => k.kind === 'town'), lv = town.level; g.deliver(town, 'toys', 900); const mark = [town.level, town.houses];
	ok(`town grows from level ${lv} to ${mark}`, town.level >= 5 && g.sites.every(k => k.cells.every(c => g.siteAt[c] === k.id)));
	const again = Sim.load(g.save()); ok('big town survives save', again.save() === g.save() && [...again.siteAt].join() === [...g.siteAt].join());
	g.money = 1e5; const saw = g.sites.find(k => k.kind === 'sawmill'), p0 = g.power(saw), c0 = g.capacity(saw), m0 = g.money; for (const u of ['speed', 'store', 'quality']) g.upgrade(saw, u);
	ok('upgrades cost and work', m0 - g.money === 1500 && g.power(saw) > p0 && g.capacity(saw) === c0 + 80 && g.bonus(saw, town) > 1.25); g.upgrade(saw, 'speed'); g.upgrade(saw, 'speed'); ok('three steps at most', !g.upgrade(saw, 'speed') && saw.up.speed === 3);
	// збереження з версії 1.0
	const o = new Sim(7); o.money = 1e5; const l = connect(o, o.sites[0], o.sites[1]); o.buyTrain(0, 3, l.map(k => k.id)); for (let i = 0; i < 3000; i++) o.step(0.05);
	const old = JSON.parse(o.save()); for (const k of ['road', 'halts', 'depots', 'cars', 'recent']) delete old[k]; for (const k of old.sites) { delete k.up; delete k.land; } old.goal = 12;
	let r = null; try { r = Sim.load(JSON.stringify(old)); for (let i = 0; i < 2000; i++) r.step(0.05); } catch (e) { notes.push(e.stack); }
	ok('save from 1.0 opens and runs', r && r.trains.length === 1 && r.trains[0].earned > 0 && r.road.some(Boolean) && Number.isFinite(r.money) && r.sites.every(k => k.kind === 'town' || k.up));
	out.push('      road notes: ' + [...new Set(notes)].join('; ')); return out;
}
/** Перехрестя: чотири зупинки навколо одного хрестовища, лічимо машини, що торкнулися одна одної на ньому. */
export function crossing(lights, n = 16, seconds = 500, many = false) {
	const s = new Sim(7); s.money = 1e7; s.total = 1e5; s.H.fill(0.5); s.siteAt.fill(-1); s.road.fill(0); s.tree.fill(0); s.sites.forEach(q => { q.cells = []; }); // рівний полігон
	const m = id(30, 30), ends = [id(30, 20), id(40, 30), id(30, 40), id(20, 30)]; s.buildRoad(ends[0], ends[2]); s.buildRoad(ends[1], ends[3]);
	const st = [s.buildHalt(id(30, 22), 0), s.buildHalt(id(38, 30), 1), s.buildHalt(id(30, 38), 0), s.buildHalt(id(22, 30), 1)], ways = [[0, 2], [1, 3], [0, 1], [2, 3], [0, 3], [1, 2]];
	s.buildDepot(id(31, 24), 3); s.buildDepot(id(36, 31), 0); s.buildDepot(id(29, 36), 1); if (lights) s.buildLight(m);
	if (many) { // багато зупинок: затримує саме перехрестя
		const more = [0, 1, 2, 3].map(k => [22, 23, 25].map(v => [id(30, v), id(60 - v, 30), id(30, 60 - v), id(v, 30)][k]).map((c, i) => (i ? s.buildHalt(c, k & 1) : st[k]))); s.buildDepot(id(31, 21), 3); s.buildDepot(id(39, 31), 0); s.buildDepot(id(29, 39), 1);
		for (let i = 0; i < n; i++) s.buyCar([0, 2, 4][i % 3], [more[i & 1][(i >> 1) % 3].id, more[(i & 1) + 2][(i >> 2) % 3].id]);
	} else for (let i = 0; i < n; i++) s.buyCar([0, 2, 4][i % 3], ways[i % 6].map(k => st[k].id));
	let hit = 0, seen = 0, trips = 0;
	for (let i = 0; i < seconds * 20; i++) {
		const was = s.cars.map(t => t.next); s.step(0.05); s.cars.forEach((t, k) => { if (t.next !== was[k]) trips++; });
		const inside = s.cars.filter(t => t.path && t.state !== 'depot').map(t => s.at(t.path, t.s)).filter(p => Math.abs(p[0] - 30) < 0.5 && Math.abs(p[1] - 30) < 0.5); if (inside.length) seen++;
		inside.forEach((a, k) => inside.slice(k + 1).forEach(b => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.17) hit++; }));
	}
	return { hit, seen, trips, cars: s.cars.length, s };
}
export function traffic() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n);
	const a = crossing(false), b = crossing(true); for (const [n, r] of [['no light', a], ['light', b]]) ok(`crossroads, ${n}: ${r.cars} cars, ${r.trips} trips, touching ${r.hit}/${r.seen}`, r.cars > 11 && r.trips > 80 && r.hit <= r.seen * 0.004);
	const c = crossing(false, 32, 400, true), d = crossing(true, 32, 400, true); ok(`light helps a busy crossroads: ${c.trips} -> ${d.trips} trips`, d.trips > c.trips * 1.2 && c.hit + d.hit < 120);
	const s = b.s, m = id(30, 30), text = s.save(), q = Sim.load(text); ok('light survives save', q.lights.length === 1 && q.lights[0].cell === m); ok('light only at crossroads', !!s.planLight(id(30, 26)).why && !!s.planLight(m).why);
	const was = s.money; ok('light can be removed alone', s.remove(m) && s.lights.length === 0 && s.road[m] === 15 && was - s.money === 15); s.buildLight(m); s.trimLights(); s.road[m] = 5; s.trimLights(); ok('light goes with the crossroads', s.lights.length === 0);
	// потяги: дві лінії навхрест
	const r = new Sim(7); r.money = 1e7; r.H.fill(0.5); r.siteAt.fill(-1); r.road.fill(0); r.tree.fill(0); r.sites.forEach(k => { k.cells = []; }); r.buildRail(id(30, 18), id(30, 42)); r.buildRail(id(18, 30), id(42, 30));
	const st = [r.buildStation(id(30, 20), 0), r.buildStation(id(30, 40), 0), r.buildStation(id(20, 30), 1), r.buildStation(id(40, 30), 1)]; for (let i = 0; i < 6; i++) r.buyTrain(i % 3, 3, i % 2 ? [st[0].id, st[1].id] : [st[2].id, st[3].id]);
	let hit = 0, stops = 0; for (let i = 0; i < 20000; i++) { const w = r.trains.map(t => t.next); r.step(0.05); r.trains.forEach((t, k) => { if (t.next !== w[k]) stops++; }); const pts = r.trains.filter(t => t.state !== 'depot').map(t => { const o = []; for (let k = 0; k < trainLength(3); k += 0.15) { const p = r.at(t.path, t.s - k); if (Math.abs(p[0] - 30) < 0.5 && Math.abs(p[1] - 30) < 0.5) o.push(p); } return o; }).filter(o => o.length); if (pts.some((x, k) => pts.slice(k + 1).some(y => x.some(e => y.some(f => Math.hypot(e[0] - f[0], e[1] - f[1]) < 0.18))))) hit++; }
	ok(`rail crossing: ${stops} stops`, stops > 80); return out;
}
/** Кожна причина зупинки має назву, пояснення, пораду й місце. */
export function troubles() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), run = (s, n) => { for (let i = 0; i < n * 20; i++) s.step(0.05); };
	const flat = () => { const s = Object.assign(new Sim(7), { nextCall: 1e9 }); s.money = 1e6; s.H.fill(0.5); s.H0.fill(0.5); s.siteAt.fill(-1); s.road.fill(0); s.tree.fill(0); s.sites.forEach(q => { q.cells = []; }); return s; };
	const only = (s, code, near) => { const l = s.problems(), p = l[0]; return l.length === 1 && p.key.startsWith(code) && !!p.why && !!p.fix && p.who.length > 0 && (!near || (p.at && Math.hypot(p.at[0] - near[0], p.at[1] - near[1]) < 2)); };
	const say = s => s.problems().map(p => `${p.title}: ${p.brief}`).join(' | ') || 'none';
	// потяг: розрив, збереження, ремонт
	const s = Object.assign(new Sim(7), { nextCall: 1e9 }); s.money = 1e5; const [a, b] = connect(s, s.sites[0], s.sites[1]); const t = s.buyTrain(0, 3, [a.id, b.id]), t2 = s.buyTrain(0, 3, [a.id, b.id]); run(s, 60); ok('nothing to report while all is well: ' + say(s), s.problems().length === 0);
	const c = [...s.rail.keys()].find(k => s.rail[k] && !s.stationAt[k] && !s.trainOn([k]) && Math.hypot(cx(k) - cx(a.cells[1]), cz(k) - cz(a.cells[1])) > 3), old = s.rail.slice(); s.remove(c); run(s, 60); ok('broken rail is named and shown: ' + say(s), only(s, 'path', [cx(c), cz(c)]) && s.problems()[0].who.length === 2);
	const where = s.place(t), q = Sim.load(s.save()); ok('lost trains survive save', q.trains.length === 2 && q.trains.every(k => k.state === 'lost') && Math.hypot(q.place(q.train(t.id))[0] - where[0], q.place(q.train(t.id))[1] - where[1]) < 0.15 && only(q, 'path', [cx(c), cz(c)]));
	const n = Sim.load(q.save()); ok('and a second save', n.trains.length === 2 && Math.hypot(n.place(n.train(t.id))[0] - where[0], n.place(n.train(t.id))[1] - where[1]) < 0.15); run(q, 5);
	const ends = bitsOf(old[c]).map(d => q.next(c, d)); ends.forEach(e => q.buildRail(e, c)); run(q, 60); ok('repair after load moves them: ' + say(q), q.trains.every(k => k.state !== 'lost') && q.problems().length === 0);
	// непотрібний вантаж
	const z = Object.assign(new Sim(7), { nextCall: 1e9 }); z.money = 1e5; const [d, e] = connect(z, z.sites[0], z.sites[1]), k = z.buyTrain(0, 3, [d.id, e.id]); for (let i = 0; i < 9000 && !(k.state === 'run' && k.cars[0].n); i++) z.step(0.05);
	z.vanish(z.sites[1]); ok('useless cargo: ' + say(z), only(z, 'stale') && z.problems()[0].act === 'dump'); z.dump(k); ok('then nothing to carry: ' + say(z), only(z, 'empty'));
	// завод без сировини
	const m = Object.assign(new Sim(7), { nextCall: 1e9 }); m.money = 1e5; const bake = m.sites.find(x => x.kind === 'bakery'), town = m.sites.find(x => x.kind === 'town' && Math.hypot(x.x - bake.x, x.z - bake.z) > 12), pair = connect(m, bake, town); const bt = m.buyTrain(0, 2, pair.map(x => x.id)); m.serves(pair[0]).concat(m.serves(pair[1])).forEach(x => { if (x !== bake && x !== town) m.vanish(x); }); run(m, 400); ok(`factory without input after ${bt.idle} empty stops: ` + say(m), only(m, 'empty') && /сировини/.test(m.problems()[0].why));
	// дорога
	const r = flat(); r.buildRoad(id(20, 20), id(40, 20)); const h1 = r.buildHalt(id(22, 20), 1), h2 = r.buildHalt(id(38, 20), 1); const T = r.sites.filter(x => x.kind === 'town'); T[0].cells = [id(22, 21)]; T[1].cells = [id(38, 21)]; r.siteAt[id(22, 21)] = T[0].id; r.siteAt[id(38, 21)] = T[1].id; r.buildDepot(id(25, 19), 2);
	const bus = r.buyCar(0, [h1.id, h2.id]); run(r, 40); ok('bus runs: ' + say(r), !!bus && r.problems().length === 0); let cut = -1; for (let i = 0; i < 2000 && cut < 0; i++) { r.step(0.05); if (r.remove(id(30, 20))) cut = id(30, 20); } run(r, 60); ok('broken road is shown: ' + say(r), only(r, 'path', [30, 20]));
	r.sendHome(bus, true); run(r, 60); ok('car called home is not a problem: ' + say(r), bus.state === 'depot' ? r.problems().length === 0 : only(r, 'path')); r.money = -5; ok('debt is reported', r.problems().some(p => p.key === 'money'));
	// кораблі: міст, засипана вода, попередження
	const w = flat(); w.money = 1e6; for (let x = 10; x <= 50; x++) for (let y = 28; y <= 32; y++) w.H[id(x, y)] = w.H0[id(x, y)] = -0.6; T.length = 0; T.push(...w.sites.filter(x => x.kind === 'town')); T[0].cells = [id(14, 25)]; T[1].cells = [id(46, 25)]; w.siteAt[id(14, 25)] = T[0].id; w.siteAt[id(46, 25)] = T[1].id;
	const p1 = w.buildPort(id(14, 27), 2), p2 = w.buildPort(id(46, 27), 2), ship = w.buyShip(0, [p1.id, p2.id]); run(w, 12); ok('ship sails: ' + say(w), ship.state === 'run' && w.problems().length === 0);
	const plan = w.planRoad(id(30, 26), id(30, 34)); ok('bridge warns beforehand', w.dams(plan.cells).includes(ship) && w.dams([id(12, 29)]).length === 0 && w.problems().length === 0);
	w.buildRoad(id(30, 26), id(30, 34)); ok('bridge is named and shown: ' + say(w), only(w, 'path', [30, 30]) && /міст/.test(w.problems()[0].brief) && ship.state === 'lost'); const g = Sim.load.length && w.place(ship); run(w, 5); ok('ship waits where it stopped', Math.hypot(w.place(ship)[0] - g[0], w.place(ship)[1] - g[1]) < 0.01);
	for (let y = 28; y <= 32; y++) w.remove(id(30, y)); ok('without the bridge it goes on: ' + say(w), ship.state === 'run' && w.problems().length === 0);
	for (let y = 28; y <= 32; y++) w.H[id(33, y)] = 0.4; w.seaChanged(); ok('filled water is named: ' + say(w), only(w, 'path', [33, 30]) && /засипана/.test(w.problems()[0].brief));
	// довге стояння
	const j = flat(); j.buildRoad(id(20, 20), id(40, 20)); const j1 = j.buildHalt(id(22, 20), 1), j2 = j.buildHalt(id(38, 20), 1); j.buildDepot(id(25, 19), 2); const jc = j.buyCar(0, [j1.id, j2.id]); run(j, 6); const v = j.driveCar; j.driveCar = x => { x.v = 0; }; jc.state = 'run'; run(j, 35); ok('long stop is reported: ' + say(j), j.problems().some(p => p.key.startsWith('jam'))); j.driveCar = v;
	const big = Array.from({ length: 5 }, () => { const t0 = performance.now(); s.problems(); return performance.now() - t0; }); ok(`check takes ${Math.min(...big).toFixed(1)} ms`, Math.min(...big) < 20); return out;
}
export const REAL = { rules: 'real', spin: 'n', back: 'y', shed: 'y', sharp: 'n' };
/** Рівний порожній полігон із двома містами. */
/** Історія для графіків. */
export async function charts() {
	const C = await import('./js/chart.js'), out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), s = new Sim(7, { ...REAL, fuel: 'norm' });
	s.step(0.05); for (let i = 0; i < 40; i++) { s.earn(100); s.time += MONTH; s.settle(MONTH); } const r = s.chron[0]; ok('chart: a row every three months', r.length === 1 + 13); ok('chart: income of a year', Math.abs(C.value(r, 'income', r[r.length - 1][0]) - 1200) < 101);
	ok('chart: save opens the same', Sim.load(s.save()).save() === s.save()); const old = JSON.parse(s.save()); delete old.chron; delete old.sums; const q = Sim.load(JSON.stringify(old)); q.step(0.05); ok('chart: an old island starts its history', q.chron[0].length === 1);
	const year = C.value(r, 'income', s.time); s.startTeam('a', 'Анна'); s.joinTeam('b', 'Богдан'); s.step(0.05); ok('chart: a shared game keeps the past', Math.abs(C.value([...s.chron[0], s.chronRow(0)], 'income', s.time) - year) < 101 && s.chron[1].length === 1);
	const w = Sim.load(s.save()); ok('chart: a shared save opens the same', w.save() === s.save()); const svg = C.plot([0, 1].map(p => ({ rows: [...s.chron[p], [s.time + 90, 9, 9, 9, 1, 5]], hue: '#ff4238', name: '<b>' })), 'net', 0.5, t => t.replace(/</g, '&lt;')); ok('chart: draws two players', !/NaN|Infinity|<b>/.test(svg) && svg.includes('&lt;b>'));
	{ const F = await import('./js/finance.js'), g = Sim.load(s.save()), was = g.save(), l = F.advise(g, 0); ok('advice: reads a shared island and changes nothing', Array.isArray(l) && g.save() === was);
		const h = grown(new Sim(7, { ...REAL, rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y' }), 3), a = h.sites.find(q => q.kind === 'coalmine'), st = connect(h, a, h.sites.find(q => q.kind === 'power')); h.money = 90000; const t = h.act(0, 'train', [0, 2, [st[0].id, st[1].id]]), r = h.routes[0], has = k => F.advise(h).find(q => q.key === k); { r.book = Array.from({ length: 12 }, () => [10, 60, 5]); r.month = Math.floor(h.time / 15); ok('advice: finds a losing route', has('loss')?.route === r && has('loss').fuel); r.book = Array.from({ length: 12 }, () => [90, 5, 5]); a.stock = { coal: h.capacity(a) }; ok('advice: cargo waits, one more train', has('more')?.route === r && !has('loss')); }
		h.loan = 1000; h.money = 9000; ok('advice: pay the debt back', has('debt')?.sum === 1000); h.money = -5; ok('advice: no money', has('broke') && !has('debt')); ok('advice: something to do next', F.advise(h).some(q => q.tone === 'plan') && !!t); }
	s.dropPlayer(1); ok('chart: a player who left is gone', !s.chron[1]); for (let i = 0; i < 3000; i++) { s.time += MONTH; s.settle(MONTH); } ok('chart: a long history stays small', s.chron[0].length <= 160 && s.chron[0].every((a, i, l) => !i || a[0] > l[i - 1][0])); return out;
}
export function field(opts = REAL) {
	const s = new Sim(7, opts); s.money = 1e7; s.total = 1e5; s.H.fill(0.5); s.siteAt.fill(-1); s.road.fill(0); s.tree.fill(0); s.sites.forEach(q => { q.cells = []; q.dead = true; }); const T = s.sites.filter(q => q.kind === 'town');
	s.town = (i, x, z) => { const t = T[i]; delete t.dead; t.homes = t.cells = [id(x, z)]; t.houses = t.level = 1; t.x = x; t.z = z; s.siteAt[id(x, z)] = t.id; return t; }; return s;
}
/** Види колії й доріг. */
export function ways() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'ways: ' + n), go = (s, n) => { for (let i = 0; i < n * 20; i++) s.step(0.05); };
	{ // колії
		const s = field(), t1 = s.town(0, 12, 28), t2 = s.town(1, 44, 28); t1.level = t2.level = 5; t1.houses = t2.houses = 34; const notes = []; s.listen = (e, d) => { if (e === 'note') notes.push(d); };
		const a = s.buildStation(id(13, 30), 1), b = s.buildStation(id(43, 30), 1), m = s.money; s.buildRail(id(14, 30), id(42, 30)); const plain = m - s.money, st = [a.id, b.id]; s.opts.shed = 'n';
		const top = model => { const t = s.buyTrain(model, 1, st); if (!t) return null; let v = 0; for (let i = 0; i < 4000; i++) { s.step(0.05); v = Math.max(v, t.v); } s.sellTrain(t); return v; };
		const v1 = top(1), e1 = s.buyTrain(2, 1, st); ok(`ordinary track holds a diesel at ${v1.toFixed(2)}`, v1 > 2 && v1 <= 2.2); ok('electric loco needs wires: ' + notes[notes.length - 1], !e1 && /дротами/.test(notes[notes.length - 1]));
		const half = s.planRail(id(14, 30), id(28, 30), 1); ok('faster track over the old one costs the difference', half.cost === 15 * 25 && s.buildRail(id(14, 30), id(28, 30), 1) && s.railKind[id(20, 30)] === 1 && !s.railKind[id(35, 30)]);
		s.buildRail(id(14, 30), id(28, 30), 0); ok('cheap track never spoils a better one', s.railKind[id(20, 30)] === 1);
		const p = s.planLift(st, 1), w = s.money; s.buildLift(st, 1); ok(`whole route rebuilt at once (${p.cells.length})`, w - s.money === p.cost && s.planLift(st, 1).cells.length === 0); const v2 = top(1); ok(`diesel runs free on fast track: ${v2.toFixed(2)}`, v2 > 2.5);
		s.buildLift(st, 2); const v3 = top(2); ok(`electric runs under wires: ${v3?.toFixed(2)}`, v3 > 3.3); ok('new track price', plain === 27 * 20 + 5);
		const t = s.buyTrain(2, 1, st); go(s, 12); const q = s.save(), r = Sim.load(q); ok('track kinds are saved', r.railKind.join() === s.railKind.join());
		s.remove(id(33, 30)); s.buildRail(id(32, 30), id(34, 30)); go(s, 90); const bug = s.problems().find(x => x.who.includes(t.id)); ok('gap in wires is explained: ' + bug?.brief, bug?.brief === 'бракує дротів' && bug.act === 'route'); s.buildLift(st, 2); const had = t.earned; go(s, 120); ok('and the train goes on after wiring', t.state !== 'lost' && t.earned > had);
		const old = JSON.parse(q); delete old.railKind; const o = Sim.load(JSON.stringify(old)); go(o, 60); ok('old save: electric line gets wires', o.trains.every(k => k.state !== 'lost') && o.wired(st));
		const d = s.buyTrain(1, 1, st); ok('swap to electric only under wires', s.better(d).some(k => k.model.wire && !k.lack)); s.remove(id(33, 30)); s.buildRail(id(32, 30), id(34, 30)); ok('no wires, no swap', s.better(d).find(k => k.model.wire).lack && !s.swap(d, 2));
	}
	for (const [wires, lost] of [[true, false], [false, true]]) { // об'їзд: одна гілка з дротами, друга коротша без них
		const s = field(REAL), t1 = s.town(0, 12, 28), t2 = s.town(1, 44, 28); t1.level = t2.level = 3; const a = s.buildStation(id(13, 30), 1), b = s.buildStation(id(43, 30), 1); s.buildRail(id(14, 30), id(42, 30), 0); s.buildRail(id(18, 30), id(20, 34), 2); s.buildRail(id(20, 34), id(36, 34), 2); s.buildRail(id(36, 34), id(38, 30), 2);
		for (const c of [...a.cells, ...b.cells]) s.railKind[c] = 2; for (let x = 12; x < 45; x++) if (x < 19 || x > 37) s.railKind[id(x, 30)] = 2; const low = [32, 33, 34, 35, 36].map(z => id(28, z)).find(c => s.rail[c]); if (!wires) s.railKind[low] = 1; s.reroute(); s.opts.shed = 'n';
		const t = s.buyTrain(2, 1, [a.id, b.id]); let via = false; if (t) for (let i = 0; i < 2400; i++) { s.step(0.05); if (t.path?.steps.some(q => q[0] === low)) via = true; } ok(lost ? 'one bare cell stops the sale' : 'electric takes the longer wired way', lost ? !t : via && t.earned > 0);
	}
	{ // дороги
		const s = field(), t1 = s.town(0, 12, 28), t2 = s.town(1, 44, 28); t1.level = t2.level = 5; t1.houses = t2.houses = 34; const a = s.buildHalt(id(12, 30), 1), b = s.buildHalt(id(44, 30), 1), m = s.money; s.buildRoad(id(12, 30), id(44, 30)); ok('dirt road is cheap', m - s.money === 31 * 4 + 2); s.buildDepot(id(20, 31), 0); const st = [a.id, b.id];
		const top = type => { const t = s.buyCar(type, st); let v = 0; for (let i = 0; i < 3000; i++) { s.step(0.05); v = Math.max(v, t.v); } s.sellCar(t); return v; }, v0 = top(4); s.buildPave(st, 1); const v1 = top(4); s.buildPave(st, 2); const v2 = top(4);
		ok(`each road has its own speed: ${[v0, v1, v2].map(v => v.toFixed(2))}`, v0 <= 1.3 && v1 > 1.8 && v1 <= 2 && v2 > 2.8); s.buildRoad(id(16, 30), id(20, 30), 0); ok('asphalt stays asphalt', s.roadKind[id(18, 30)] === 2); const q = s.save(); ok('road kinds are saved', Sim.load(q).roadKind[id(18, 30)] === 2);
		s.buildRoad(id(14, 30), id(14, 26), 0); s.remove(id(14, 28)); ok('removed road forgets its kind', s.roadKind[id(14, 28)] === 0); const old = JSON.parse(q); delete old.roadKind; const o = Sim.load(JSON.stringify(old)); ok('roads of old saves are asphalt', o.roadKind[id(30, 30)] === 2);
	}
	{ // машини воліють асфальт, коли він ненабагато довший
		const s = field(), a = s.buildHalt(id(12, 30), 1), b = s.buildHalt(id(30, 30), 1); s.buildRoad(id(12, 30), id(30, 30), 0); const by = [id(14, 30), id(14, 31), ...Array.from({ length: 15 }, (_, i) => id(14 + i, 32)), id(28, 31), id(28, 30)]; s.pave(by, 2); by.forEach((c, i) => i && s.linkRoad(by[i - 1], c)); const w = s.roadRoute(id(12, 30) * 4 + 1, b); ok('cars prefer the better road', w.states.some(k => k >> 2 === id(20, 32)));
		const t = new Sim(7), town = t.sites.find(q => q.kind === 'town'); ok('town streets are cobbled', t.roadKind[id(town.x + 1, town.z)] === 1); t.deliver(town, 'toys', 900); ok('big towns get asphalt', town.level < 4 || t.roadKind[id(town.x, town.z)] === 2);
	}
	return out;
}
/** Аеропорти й літаки. */
export function air() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'air: ' + n), near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
	const make = () => { const s = field(), t1 = s.town(0, 12, 30), t2 = s.town(1, 46, 42); t1.level = t2.level = 3; const a = s.buildAirport(id(14, 34), 2), b = s.buildAirport(id(46, 38), 1); return { s, a, b, t1, t2 }; };
	/** Їде seconds секунд; лічить стрибки, зіткнення на землі й рейси. */
	const fly = (s, seconds) => {
		let jump = 0, twist = 0, clash = 0, trips = 0, circles = 0, low = 0; const prev = new Map(), last = new Map(), seen = new Set();
		for (let i = 0; i < seconds * 20; i++) {
			s.step(0.05); const down = [];
			for (const t of s.planes) {
				if (t.state === 'depot') continue; const p = s.pose(t), q = prev.get(t.id); prev.set(t.id, p); seen.add(s.flightState(t).split(':')[0]);
				if (q) { jump = Math.max(jump, near(p, q), Math.abs(p.y - q.y)); twist = Math.max(twist, Math.abs(Math.atan2(Math.sin(p.yaw - q.yaw), Math.cos(p.yaw - q.yaw)))); }
				if (last.has(t.id) && last.get(t.id) !== t.next) trips++; last.set(t.id, t.next); if (t.loop !== undefined) circles++;
				if (p.x > 0 && p.z > 0 && p.x < N - 1 && p.z < N - 1 && p.y < s.ground(p.x, p.z) - 0.02) low++; if (!p.air) down.push(p);
			}
			for (let x = 0; x < down.length; x++) for (let y = 0; y < x; y++) if (near(down[x], down[y]) < 0.6) clash++;
		}
		return { jump, twist, clash, trips, circles, low, seen };
	};
	{ const { s, a, b } = make(); ok('two airports are built', a && b && a.cells.length === 18 && a.cells.every(c => s.haltAt[c] === a.id));
		ok('no road or rail through an airport', s.roadFree(a.cells[8], 0) === false && s.busy(a.cells[8]) && !!s.planAirport(a.cells[8], 0).why); ok('airport is not a truck stop', typeof s.carStart([a.id, b.id], 0) === 'string' && s.planeStart([a.id]) !== '');
		const near2 = s.buildAirport(id(22, 34), 2); ok('airports too close are refused', near2 && s.planeStart([a.id, near2.id]).includes('близько'));
		const t = s.buyPlane(0, [a.id, b.id]), r = fly(s, 300), g = s.planes.length; ok(`one plane flies: trips ${r.trips}, earned ${Math.round(t.earned)}, jump ${r.jump.toFixed(2)}, turn ${r.twist.toFixed(2)}`, g === 1 && r.trips >= 6 && t.earned > 500 && r.jump < 0.5 && r.twist < 0.45 && !r.low);
		ok('only people on a passenger plane', t.cars.every(w => w.cargo === 'pax') && s.done.pax > 0); ok('airport in use is not removed', s.remove(a.cells[9]) === false); s.sellPlane(t); ok('airport is removed after the plane is sold', s.remove(a.cells[9]) && s.haltAt[b.cells[0]] === b.id && a.cells.every(c => !s.haltAt[c])); }
	{ const { s, a, b } = make(); for (const m of [0, 2, 0, 2, 0, 2]) s.buyPlane(m, [a.id, b.id]); const r = fly(s, 600); ok(`six planes share two airports: trips ${r.trips}, touching ${r.clash}, circling ${(r.circles / 720).toFixed(0)}%`, r.trips > 50 && !r.clash && !r.low); ok('states: ' + [...r.seen].join(', '), r.seen.size >= 6);
	}
	{ const s = new Sim(3); s.money = 1e6; s.total = 1e4; const put = t => { for (let z = t.z - 6; z <= t.z + 6; z++) for (let x = t.x - 6; x <= t.x + 6; x++) if (x > 1 && z > 1 && x < N - 2 && z < N - 2 && !s.planAirport(id(x, z), 0).why && s.planAirport(id(x, z), 0).sites.includes(t)) return s.buildAirport(id(x, z), 0); }, tw = s.sites.filter(q => q.kind === 'town'), a = put(tw[0]), b = put(tw[tw.length - 1]); for (const m of [0, 2, 0, 2, 0, 2]) s.buyPlane(m, [a.id, b.id]); fly(s, 60);
		let same = s.planes.length === 6; for (let i = 0; i < 40; i++) { for (let j = 0; j < 23; j++) s.step(0.05); const text = s.save(), q = Sim.load(text); if (q.save() !== text) same = false; if (i % 10 === 0) { for (let j = 0; j < 300; j++) { s.step(0.05); q.step(0.05); } if (q.save() !== s.save()) same = false; } } ok('saved in any part of a flight, goes on the same', same); }
	{ const { s, a, b } = make(); for (let i = 0; i < 14; i++) { const t = s.buyPlane(0, [a.id, b.id]); t.full = true; } const r = fly(s, 400); ok(`too many planes: nobody touches (${r.clash}), a problem is shown (${s.problems().filter(p => p.who?.length).map(p => p.brief).join('; ')})`, !r.clash && s.problems().length > 0 && r.trips > 5); }
	{ const s = field(), f = s.sites.find(q => q.kind === 'toyfactory'), t = s.town(1, 46, 42); delete f.dead; f.x = 12; f.z = 30; f.cells = [id(12, 30)]; s.siteAt[id(12, 30)] = f.id; const a = s.buildAirport(id(14, 34), 2), b = s.buildAirport(id(46, 38), 1);
		ok('forecast: toys for the cargo plane, nothing for the passenger one', s.forecast([a.id, b.id], { plane: 1 }).length === 1 && !s.forecast([a.id, b.id], { plane: 0 }).length); f.stock.toys = 60; const k = s.buyPlane(3, [a.id, b.id]), r = fly(s, 120); ok(`cargo plane brings toys (${s.done.toys}), earned ${Math.round(k.earned)}`, s.done.toys > 0 && k.earned > 0);
		ok('raw cargo does not fly', AIR_CARGO.every(c => s.allow({ plane: 1 }, c)) && !s.allow({ plane: 1 }, 'coal') && !s.allow({ plane: 1 }, 'pax') && s.allow({ plane: 2 }, 'pax')); }
	{ const { s, a, b } = make(), t = s.buyPlane(0, [a.id, b.id]), m = s.better(t); ok('better model of the same kind', m.length && m.every(o => PLANES[o.k].pax)); const u = s.duplicate(t); ok('copy of a plane', !!u && s.planes.length === 2); fly(s, 40); ok('replaced in flight', s.swap(t, 2) && t.plane === 2 && t.cars.length === PLANES[2].max); const r = fly(s, 100); ok('still flies', r.trips > 1 && r.jump < 0.7); ok('route line in the air', s.routeLines(s.route(t.route)).every(l => l.n > 100 && Math.max(...l.Y) > 2)); }
	{ const { s, a, b } = make(); s.goal = GOALS.findIndex(g => /аеропорти/.test(g.text)); s.goalsOff = true; s.buyPlane(0, [a.id, b.id]); const m = s.goal; for (let i = 0; i < 100; i++) s.step(0.05); const off = s.goal === m; s.goalsOff = false; for (let i = 0; i < 100; i++) s.step(0.05); ok('goals wait while switched off', off && s.goal === m + 1); }
	for (let seed = 1; seed <= 12; seed++) { // справжні острови: чи є де поставити аеропорти біля міст
		const s = new Sim(seed); s.money = 1e6; const at = s.sites.filter(q => q.kind === 'town').map(t => { let best = null; for (let z = t.z - 7; z <= t.z + 7; z++) for (let x = t.x - 7; x <= t.x + 7; x++) if (x > 1 && z > 1 && x < N - 2 && z < N - 2) for (const d of [0, 1]) { const p = s.fitAirport(id(x, z), d); if (!p.why && p.sites.includes(t) && (!best || p.cost < best[0])) best = [p.cost, id(x, z), d]; } return best; }).filter(Boolean);
		if (at.length > 1) { const a = s.buildAirport(at[0][1], at[0][2]), b = s.buildAirport(at[at.length - 1][1], at[at.length - 1][2]); s.total = 5000; const free = a && b && !s.planeStart([a.id, b.id]), t = free && s.buyPlane(0, [a.id, b.id]), r = t && fly(s, 200), q = Sim.load(s.save()); ok(`seed ${seed}: towns with a place ${at.length}, price ${at.map(o => o[0])}, trips ${r?.trips}, earned ${Math.round(t?.earned || 0)}, fuel ${Math.round(t?.fuel || 0)}`, (!free || (r.trips > 1 && !r.low && r.jump < 0.5)) && q.H.every((h, i) => Math.abs(h - s.H[i]) < 0.006)); } else ok(`seed ${seed}: place for airports`, false);
	}
	return out;
}
/** Лінія між двома станціями з кількома колій, стрілками з обох боків і, за бажанням, сигналами. */
export function line(tracks = 2, signals = true, opts = REAL, far = 24) {
	const s = field(opts), z = 30, x1 = 12, x2 = x1 + far; s.town(0, x1, z - 2); s.town(1, x2, z - 2); let a, b;
	for (let i = 0; i < tracks; i++) { a = s.buildStation(id(x1, z + i), 1, 4); b = s.buildStation(id(x2, z + i), 1, 4); }
	s.buildRail(id(x1 + 2, z), id(x2 - 1, z)); // головна колія
	for (let i = 1; i < tracks; i++) { s.buildRail(id(x1 + 2, z + i), id(x1 + 4 + i, z)); s.buildRail(id(x2 - 1, z + i), id(x2 - 3 - i, z)); }
	const shed = s.buildShed(id(x1 + 6 + tracks, z - 1), 2); if (signals) { s.buildYard(a); s.buildYard(b); } return { s, a, b, shed };
}
/** Їде seconds секунд і лічить зіткнення потягів та рейси. */
export function ride(s, seconds) {
	let hit = 0, stops = 0, jump = 0; const last = new Map();
	for (let i = 0; i < seconds * 20; i++) {
		const was = s.trains.map(t => t.next); s.step(0.05); s.trains.forEach((t, k) => { if (t.next !== was[k]) stops++; }); if (i % 4) continue; const cells = new Map();
		for (const t of s.trains) {
			if (t.state === 'depot' || !t.path) { last.delete(t); continue; } const L = trainLength(t.cars.length), pts = []; for (let k = 0.05; k < L; k += 0.2) if (t.s - k > 0 && t.s - k < t.path.len) pts.push(s.at(t.path, t.s - k));
			const p = s.at(t.path, t.s - L / 2), q = last.get(t); if (q && t.s > L && !t.path.b) jump = Math.max(jump, Math.hypot(p[0] - q[0], p[1] - q[1])); last.set(t, p); cells.set(t, pts);
		}
		const all = [...cells]; all.forEach(([t, p], k) => all.slice(k + 1).forEach(([o, q]) => { if (p.some(e => q.some(f => Math.hypot(e[0] - f[0], e[1] - f[1]) < 0.3))) hit++; }));
	}
	return { hit, stops, jump };
}
/** Одноколійка, стрілки, багатоколійні станції, сигнали, депо, правила розвороту. */
export function rails() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), say = s => s.problems().map(p => `${p.title}: ${p.brief}`).join(' | ') || 'none', notes = [];
	// колія
	const g = field(), p = g.planRail(id(10, 10), id(20, 14)); let sharp = 0; for (let i = 2; i < p.cells.length; i++) sharp = Math.max(sharp, bend(g.dir8(p.cells[i - 2], p.cells[i - 1]), g.dir8(p.cells[i - 1], p.cells[i]))); ok(`new track turns gently (${p.cells.length} cells)`, sharp === 1 && p.cells.length === 11);
	g.buildRail(id(10, 20), id(30, 20)); g.buildRail(id(20, 20), id(26, 24)); const sw = [...g.rail.keys()].find(k => bitsOf(g.rail[k]).length > 2), m = bitsOf(g.rail[sw] || 0); ok(`branch makes a switch ${m}`, m.length === 3 && m.includes(1) && m.includes(3) && m.some(d => d > 3));
	g.buildRail(id(15, 15), id(15, 26)); ok('straight crossing lets nobody turn', g.rail[id(15, 20)] === 15 && !g.joins(id(15, 20), 1, 0) && g.joins(id(15, 20), 1, 1)); g.buildRoad(id(24, 14), id(24, 19)); ok('road crosses only straight track', !!g.planRoad(id(28, 16), id(28, 26)) && !g.planRoad(id(22, 18), id(22, 21))?.cells.includes(id(22, 22)));
	const sn = field(); sn.buildStation(id(10, 10), 1, 4); sn.buildRail(id(13, 10), id(20, 10)); sn.buildStation(id(22, 10), 1, 4); ok('track laid next to a platform joins it, and the other way round', !sn.gap(sn.rail, sn.stations[0].cells, sn.stations[1].cells) && sn.stations.every(q => q.tracks[0].length === 4 && q.cells.length === 4) && sn.buildRail(id(24, 11), id(24, 15)) && !(sn.rail[id(24, 11)] & 1));
	// станції
	const st = g.buildStation(id(30, 40), 1, 4), same = g.buildStation(id(30, 41), 1, 4), third = g.buildStation(id(30, 39), 1, 3); ok(`tracks side by side make one station (${st.tracks.length})`, same === st && third === st && g.stations.length === 1 && st.cells.length === 11 && cz(st.tracks[0][0]) === 39); ok('across or apart is another station', !g.planStation(id(30, 44), 1, 4).join && !g.planStation(id(34, 40), 0, 3).join);
	const money = g.money; ok('one track can go', g.remove(id(30, 41)) && st.tracks.length === 2 && !g.stationAt[id(30, 41)] && money - g.money === 60); ok('multi-track station survives save', (() => { const t = g.save(), q = Sim.load(t); return q.save() === t && q.stations[0].tracks.length === 2 && q.rail.every((v, c) => v === g.rail[c]); })());
	// правила: депо, розворот, задки
	const l = line(2); l.s.listen = (e, d) => { if (e === 'note') notes.push(d); }; const jobs = [...l.s.roles.values()]; ok(`yard signals: ${jobs}`, l.s.signals.length === 6 && jobs.filter(q => q === 'exit').length === 4 && jobs.filter(q => q === 'entry').length >= 2);
	const olds = JSON.parse(l.s.save()); olds.signals.forEach((q, i) => { q.kind = ['block', 'entry', 'exit'][i % 3]; }); const newer = Sim.load(JSON.stringify(olds)); ok('older signals become plain ones with the same jobs', newer.signals.every(q => !('kind' in q)) && [...newer.roles.values()].join() === jobs.join());
	ok('train sheds stay on the map after loading', newer.sheds.length > 0 && newer.sheds.every(q => newer.shedAt[q.cell] === q.id));
	ok('yard is not signalled twice', !l.s.planYard(l.a).list.length && !l.s.planYard(l.b).list.length);
	ok('depot joins the line: ' + l.shed?.dir, l.shed && l.s.trainStart([l.a.id, l.b.id]) === l.shed); const none = line(2); none.s.remove(none.shed.cell); ok('no train without a depot, when rules say so', /депо/.test(none.s.trainStart([none.a.id, none.b.id]))); none.s.setRule('shed', 'n'); ok('and allowed otherwise', none.s.trainStart([none.a.id, none.b.id]) === null);
	const t = l.s.buyTrain(1, 3, [l.a.id, l.b.id]); let back = 0, push = 0; for (let i = 0; i < 6000; i++) { l.s.step(0.05); if (t.rev && t.v > 0.1) { back++; push = Math.max(push, t.v); } } ok(`one train backs up for one way of two (${back}/6000, top ${push.toFixed(2)}), earned ${t.earned}`, back > 1000 && push < LOCOS[1].speed * 0.72 && t.earned > 0 && !t.due);
	l.s.setRule('back', 'n'); ok('nowhere to turn is explained: ' + l.s.trainStart([l.a.id, l.b.id]), /розвернутися/.test(l.s.trainStart([l.a.id, l.b.id]))); ride(l.s, 60); ok('and shown: ' + say(l.s), t.state === 'lost' && /розвернутися/.test(say(l.s))); l.s.setRule('spin', 'y'); const r0 = ride(l.s, 120); ok('turning on the spot frees it', t.state !== 'lost' && !t.rev && r0.stops > 3);
	// петля: без жодного розвороту
	const c = field({ ...REAL, back: 'n' }); c.town(0, 20, 18); c.town(1, 20, 42); const c1 = c.buildStation(id(20, 20), 1, 4), c2 = c.buildStation(id(20, 40), 1, 4); c.buildRail(id(22, 20), id(30, 30)); c.buildRail(id(30, 30), id(22, 40)); c.buildRail(id(19, 40), id(10, 30)); c.buildRail(id(10, 30), id(19, 20)); c.buildShed(id(26, 19), 2) || notes.push('no shed'); if (!c.sheds[0]?.id) notes.push('shed missing');
	ok('loop needs no turning: ' + (c.circuit([c1.id, c2.id]) ? 'way' : 'none'), !!c.circuit([c1.id, c2.id])); c.setRule('shed', 'n'); const ct = [0, 1].map(() => c.buyTrain(0, 3, [c1.id, c2.id])); ride(c, 80); ok('loop without signals jams and says so: ' + say(c), /чекають/.test(say(c))); c.buildYard(c1); c.buildYard(c2); const rc = ride(c, 300); ok(`two trains on a loop: ${rc.stops} stops, hits ${rc.hit}, ` + say(c), rc.stops > 12 && !rc.hit && ct.every(q => q && !q.rev));
	const arrow = [...c.rail.keys()].find(k => cx(k) === 20 && c.rail[k] && c.stationAt[k] === c1.id); c.buildWay(arrow); const dirNow = c.ways.get(arrow), w1 = c.circuit([c1.id, c2.id]); c.buildWay(arrow); const w2 = c.circuit([c1.id, c2.id]); ok(`arrow sets the way round (${dirNow})`, w1 && w2 && dirNow !== undefined && w1.legs[0][0][1] !== w2.legs[0][0][1]);
	// кільце, як у гравця: здавати задки дозволено, але вперед є дорога, хай і довга
	const ring = () => { const q = field(); q.town(0, 14, 28); q.town(1, 46, 32); const a = q.buildStation(id(14, 30), 1, 5), b = q.buildStation(id(46, 34), 1, 5); q.buildRail(id(16, 30), id(40, 30)); q.buildRail(id(40, 30), id(44, 34)); q.buildRail(id(12, 30), id(8, 25)); q.buildRail(id(8, 25), id(14, 20)); q.buildRail(id(14, 20), id(42, 20)); q.buildRail(id(42, 20), id(52, 28)); q.buildRail(id(52, 28), id(48, 34)); q.buildShed(id(34, 29), 2); return { s: q, a, b }; };
	const g1 = ring(), g1t = g1.s.buyTrain(0, 3, [g1.a.id, g1.b.id]); let backed = 0, seenSides = new Set(); for (let i = 0; i < 8000; i++) { g1.s.step(0.05); if (g1t.rev) backed++; if (g1t.state === 'run' && !g1t.due) seenSides.add(g1t.next); } ok(`on a ring the train never backs up (${backed}), earned ${g1t.earned}`, !backed && g1t.earned > 0 && seenSides.size === 2 && g1.s.circuit(g1t.stops).cost < 1000);
	g1.s.buildRail(id(14, 20), id(14, 14)); const g2 = ring(), g2t = g2.s.buyTrain(0, 3, [g2.a.id, g2.b.id]); ride(g2.s, 60); g2t.rev = true; ride(g2.s, 200); ok('a train that was pushing gets its engine in front', !g2t.rev);
	const west = id(25, 30), sgn = g2.s.buildSignal(west, 'mast', 1); ok('one signal makes the track one-way', !sgn.both && g2.s.only(west) === 3 && g2.s.circuit(g2t.stops).legs.flat().every(([k, h]) => k !== west || h === 3)); let wrong = 0; for (let i = 0; i < 6000; i++) { g2.s.step(0.05); const k = g2t.path && g2t.path.steps[g2.s.headAt(g2t)]; if (k && k[0] === west && k[1] !== 3) wrong++; } ok(`nobody runs against it (${wrong}), ` + say(g2.s), !wrong && g2t.state !== 'lost');
	g2.s.buildSignal(id(30, 30), 'mast', 3); ok('a facing signal on the same stretch opens both ways', g2.s.only(west) === undefined && g2.s.only(id(30, 30)) === undefined); g2.s.removeSignal(id(30, 30)); ok('and without it one way again', g2.s.only(west) === 3); const both = g2.s.buildSignal(west, 'mast'); g2.s.buildSignal(west, 'mast'); ok('signals on both sides open both ways', both.both && g2.s.only(west) === undefined);
	const sl = line(1, false); sl.s.buyTrain(0, 2, [sl.a.id, sl.b.id]); const auto = sl.s.buildSignal(id(24, 30), 'mast'); ok('a new signal never cuts a route in use', auto.both && sl.s.circuit([sl.a.id, sl.b.id]));
	// три вогні: порожня лінія зелена, за потягом червоний, далі жовтий, ще далі зелений
	const tr = ring(), marks3 = [44, 38, 32, 26, 20]; for (const x of marks3) tr.s.buildSignal(id(x, 20), x % 4 ? 'dwarf' : 'mast', 1); const lights = () => marks3.map(x => tr.s.aspect(id(x, 20), 3)).join(''); tr.s.holds(); const empty = lights(); tr.s.held.set(id(23, 20), [{ t: -1, h: 3, d: 3, hard: true, body: true }]); const busy3 = lights(); ok(`empty line ${empty}, train past the fourth ${busy3}`, /^gggg/.test(empty) && busy3.slice(1, 4) === 'gyr');
	const g3 = ring(); g3.s.buildYard(g3.a); g3.s.buildYard(g3.b); g3.s.buildWay(id(30, 30)); for (let i = 0; i < 2; i++) g3.s.buyTrain(0, 3, [g3.a.id, g3.b.id]); const seen3 = new Set(), r3 = { hit: 0, stops: 0, red: 0 }; for (let i = 0; i < 300; i++) { const q = ride(g3.s, 1); r3.hit += q.hit; r3.stops += q.stops; g3.s.holds(); for (const k of g3.s.sigMap.keys()) { const c = g3.s.aspect(k >> 3, k & 7); seen3.add(c); if (c !== 'r' && g3.s.trains.some(t => t.path && t.state !== 'depot' && g3.s.body(t).some(b => b[0] === k >> 3))) r3.red++; } } ok(`ring with yard signals and an arrow: ${r3.stops} stops, hits ${r3.hit}, lamps ${[...seen3].join('')}, past red ${r3.red}, pushing ${g3.s.trains.filter(t => t.rev).length}, ` + say(g3.s), r3.stops > 8 && !r3.hit && !r3.red && seen3.size === 3 && g3.s.trains.every(t => !t.rev));
	for (const lone of [false, true]) { const q = ring(); q.s.buildYard(q.a); q.s.buildYard(q.b); if (lone) for (const x of [36, 28, 20]) q.s.buildSignal(id(x, 20), 'mast', 1); for (let i = 0; i < 3; i++) q.s.buyTrain(0, 3, [q.a.id, q.b.id]); ride(q.s, 200); const r = ride(q.s, 400); let push = 0; for (let i = 0; i < 4000; i++) { q.s.step(0.05); if (q.s.trains.some(x => x.rev)) push++; } ok(`three trains on a ring, ${lone ? 'one-way signals' : 'only yard signals'}: ${r.stops} stops, hits ${r.hit}, pushing ${push}, ` + say(q.s), r.stops > 15 && !r.hit && !push && !/чекають|виїхати/.test(say(q.s))); }
	const sh = field(); sh.buildRail(id(10, 10), id(20, 10)); sh.buildRail(id(20, 10), id(25, 15)); const near = sh.planShed(id(21, 10), 2), fine = sh.planShed(id(15, 9), 2); ok('no shed at the corner of a slanting track: ' + near.why, /навскісної/.test(near.why) && !sh.buildShed(id(21, 10), 2) && !fine.why && fine.linked);
	{ const pf = field(), st = pf.buildStation(id(12, 20), 1, 4), t = st.tracks[0], over = t.flatMap(c => [pf.next(c, 0), pf.next(c, 2)]); pf.buildRail(t[3], id(24, 20)); ok('no shed or depot on a platform', over.every(c => [0, 1, 2, 3].every(d => /платформа/.test(pf.planShed(c, d).why) && !pf.buildShed(c, d) && /платформа/.test(pf.planDepot(c, d).why)))); const past = pf.buildShed(id(20, 19), 2); ok('a shed past the station joins the track', !!past && pf.rail[past.cell] > 0); ok('no station against a shed', /Поруч депо/.test(pf.planStation(id(20, 18), 1, 3).why) && !pf.buildStation(id(20, 18), 1, 3)); }
	{ // станція на схилі стоїть на рівному майданчику
		const hill = () => { const q = field(); for (let z = 14; z < 27; z++) for (let x = 6; x < 30; x++) q.H[id(x, z)] = Math.round((0.5 + (x - 6) * 0.08) * 100) / 100; return q; }, even = (q, st) => { const l = q.H[st.cells[0]]; return st.tracks.every(t => { for (let i = -0.5; i <= t.length - 0.5; i += 0.25) for (const o of [-0.5, 0, 0.5]) { const x = cx(t[0]) + (st.axis ? i : o), z = cz(t[0]) + (st.axis ? o : i); if (Math.abs(q.deck(x, z) - l) > 0.006) return false; } return true; }); };
		const q = hill(), p = q.planTracks(id(16, 20), 1, 5, 0, 2), had = q.money, st = q.buildStation(id(16, 20), 1, 5, 0, 2); ok('a station on a slope is level from end to end', !!st && p.soil.length > 0 && even(q, st) && had - q.money === p.cost); const w = Sim.load(q.save()); ok('a level station: save opens the same', w.save() === q.save() && even(w, w.stations[0]));
		const lone = hill(), a = lone.buildStation(id(16, 20), 1, 5); lone.buildStation(id(16, 21), 1, 5); ok('a joined track is level with the station', lone.stations.length === 1 && even(lone, lone.stations[0])); void a;
		const d = JSON.parse(q.save()); delete d.stations[0].flat; for (let i = 0; i < d.soil.length; i += 2) d.soil[i + 1] = Math.round((0.5 + (cx(d.soil[i]) - 6) * 0.08) * 100); const e = Sim.load(JSON.stringify(d)); ok('an old station on a slope is levelled once', even(e, e.stations[0]) && Sim.load(e.save()).save() === e.save());
	}
	const xo = line(1, false), cr = xo.s; ok('no turning on a plain crossing', cr.opts.sharp === 'n'); const xs = field({ ...REAL, sharp: 'y' }); xs.town(0, 12, 28); xs.town(1, 26, 43); const xa = xs.buildStation(id(12, 30), 1, 4), xb = xs.buildStation(id(24, 42), 0, 4); xs.buildRail(id(14, 30), id(30, 30)); xs.buildRail(id(24, 40), id(24, 20)); xs.setRule('shed', 'n'); const xt = xs.buyTrain(0, 2, [xa.id, xb.id]); ride(xs, 60); const xl = Sim.load(xs.save()), xe = xl.trains[0].earned; ride(xl, 200); ok(`an old route that turns on a crossing still runs (${xl.opts.sharp})`, !!xt && xl.opts.sharp === 'y' && xl.trains[0].earned > xe); xs.sellTrain(xt); ok('others lose the turn on load', Sim.load(xs.save()).opts.sharp === 'n');
	const od = line(2), ot = od.s.buyTrain(1, 3, [od.a.id, od.b.id]); ride(od.s, 50); const old = JSON.parse(od.s.save()); delete old.sigs; old.signals.forEach(q => { q.both = false; }); const on = Sim.load(JSON.stringify(old)); const e0 = on.trains[0].earned; ride(on, 200); ok('saves of 1.9 keep running: ' + say(on), on.trains[0].earned > e0 && on.trains[0].state !== 'lost');
	// багато потягів на одній колії з роз'їздами: ніхто не торкається й не застрягає
	for (const [tracks, n, sig] of [[2, 2, false], [2, 3, true], [3, 4, true], [4, 5, true]]) { const q = line(tracks, sig); for (let i = 0; i < n; i++) q.s.buyTrain(i % 3, 3 + i % 2, [q.a.id, q.b.id]); const r = ride(q.s, 900); ok(`${n} trains, ${tracks} tracks, ${sig ? 'signals' : 'no signals'}: ${r.stops} stops, hits ${r.hit}, jump ${r.jump.toFixed(2)}, ` + say(q.s), r.stops > 40 && !r.hit && q.s.trains.every(x => x.earned > 0) && !/чекають/.test(say(q.s))); }
	// блок-ділянки: слідом один за одним
	const flow = marks => { const q = line(4, true, REAL, 40); if (marks) for (const x of [24, 28, 32, 36, 40, 44]) q.s.buildSignal(id(x, 30), 'mast'), q.s.signals[q.s.signals.length - 1].both = true; q.s.indexSignals(); for (let i = 0; i < 6; i++) q.s.buyTrain(1, 3, [q.a.id, q.b.id]); const r = ride(q.s, 900); return { ...r, s: q.s }; }; const f0 = flow(false), f1 = flow(true); ok(`block signals let trains follow: ${f0.stops} -> ${f1.stops} stops, hits ${f0.hit + f1.hit}, ` + say(f1.s), f1.stops > f0.stops && !(f0.hit + f1.hit));
	const text = f1.s.save(), copy = Sim.load(text); const part = q => JSON.stringify([JSON.parse(q.save()).trains.map(k => ({ ...k, cars: 0, earned: 0, fuel: 0 })), q.signals]); ok('trains on the way survive save', part(copy) === part(f1.s) && f1.s.trains.some(k => k.state === 'run')); for (let i = 0; i < 60; i++) { copy.step(0.05); f1.s.step(0.05); } ok('and go on the same way', part(copy) === part(f1.s));
	// глухий кут і порада
	const z = line(1, false); z.s.buyTrain(0, 2, [z.a.id, z.b.id]); z.s.buyTrain(0, 2, [z.b.id, z.a.id]); ride(z.s, 200); ok('two trains, one track, no loop: ' + say(z.s), z.s.problems().some(q => q.bad && q.act === 'rescue')); const stuck = z.s.problems().find(q => q.act === 'rescue').who[0]; z.s.recall(z.s.train(stuck)); z.s.homeTrain(z.s.train(stuck), true); const zr = ride(z.s, 120); ok(`one taken off, the other goes on: ${zr.stops}`, zr.stops > 2);
	// депо: відкликати, випустити, знести
	const h = line(2), ht = h.s.buyTrain(0, 4, [h.a.id, h.b.id]); ride(h.s, 60); ok('called to the depot', h.s.homeTrain(ht, true)); ride(h.s, 200); ok('it stands there: ' + say(h.s), ht.state === 'depot' && ht.home && !h.s.problems().length && !h.s.remove(h.shed.cell)); h.s.homeTrain(ht, false); ride(h.s, 60); ok('and leaves again', ht.state !== 'depot'); ok('track under a train stays', !h.s.remove(h.s.body(ht)[0][0])); ok('signal can be removed', h.s.remove(h.s.signals[0].cell) && h.s.signals.length === 5);
	const sg = h.s.signals[0], sides = []; for (let i = 0; i < 3; i++) { h.s.buildSignal(sg.cell, sg.look); sides.push(sg.both ? 2 : sg.side); } ok('clicks turn the signal round ' + sides, new Set(sides).size === 3);
	// старий острів у новій грі: спрощений рух
	const e = line(1, false, {}); ok('old islands keep easy rules', e.s.opts.rules === 'easy'); for (let i = 0; i < 4; i++) e.s.buyTrain(0, 3, [e.a.id, e.b.id]); const er = ride(e.s, 400); ok(`four trains on one track, easy: ${er.stops} stops, ` + say(e.s), er.stops > 60 && e.s.problems().every(k => k.key.startsWith('empty'))); const cargo = e.s.trains.length; e.s.setRule('rules', 'real'); ride(e.s, 30); ok('switching to real rules clears the line first', e.s.trains.length === cargo && ride(e.s, 60).hit === 0);
	const u = line(3), t0 = performance.now(); for (let i = 0; i < 8; i++) u.s.buyTrain(1, 3, [u.a.id, u.b.id]); for (let i = 0; i < 2000; i++) u.s.step(0.05); ok(`step with 8 trains ${((performance.now() - t0) / 2000).toFixed(3)} ms`, performance.now() - t0 < 1500);
	out.push('      rail notes: ' + [...new Set(notes)].join('; ')); return out;
}
/** Найближче місце порту біля об'єкта. */
export function portSpot(sim, site) {
	let best = null, score = 1e9; for (let c = 0; c < N * N; c++) { if (Math.abs(cx(c) - site.x) > 8 || Math.abs(cz(c) - site.z) > 8 || sim.H[c] < 0) continue; const p = sim.planPort(c, 0); if (p.why || !p.sites.includes(site)) continue; const d = Math.hypot(cx(c) - site.x, cz(c) - site.z); if (d < score) { score = d; best = c; } } return best;
}
export function sea() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), pairs = [];
	for (const land of LANDS) for (let seed = 1; seed <= 6; seed++) { const s = new Sim(seed * 13, { land }); s.money = 1e6; const at = s.sites.map(q => [q, portSpot(s, q)]).filter(q => q[1] !== null); pairs.push([land, s, at]); }
	for (const land of LANDS) { const n = pairs.filter(p => p[0] === land).map(p => p[2].length); ok(`${land}: sites with a port spot ${n.join(' ')}`, n.every(k => k >= 2)); }
	const [, s, at] = pairs.find(p => p[2].some(([a]) => p[2].some(([b]) => a !== b && a.kind === 'town' && b.kind === 'town'))); s.wake(); const t2 = at.filter(q => q[0].kind === 'town'), m0 = s.money, a = s.buildPort(t2[0][1], 0), b = s.buildPort(t2[1][1], 0); ok('ports cost 400 each', a && b && m0 - s.money === 800);
	ok('port serves what the plan promised', pairs.every(([, w, l]) => w === s || l.every(([q, c]) => w.planPort(c, 0).sites.includes(q))) && [a, b].every((p, i) => s.serves(p).includes(t2[i][0])));
	const why = s.shipStart([a.id, b.id]); ok('sea way ' + (why || 'found'), !why); if (why) return out;
	s.total = 1e5; const slow = performance.now(); s.seaCache.clear(); s.shipStart([a.id, b.id]); const ms = performance.now() - slow, k = s.buyShip(0, [a.id, b.id]), big = s.buyShip(2, [b.id, a.id]); ok(`ship is bought, way search ${ms.toFixed(0)} ms`, k && big && ms < 200);
	let dry = 0, jump = 0, last = null; for (let i = 0; i < 16000; i++) { s.step(0.05); if (k.state === 'run') { const p = s.at(k.path, k.s); if (s.ground(...p) > 0.12) dry++; if (last) jump = Math.max(jump, Math.hypot(p[0] - last[0], p[1] - last[1])); last = p; } else last = null; }
	ok(`ship earns ${k.earned}, big ${big.earned}, aground ${dry}, jump ${jump.toFixed(2)}`, k.earned > 0 && big.earned > 0 && dry < 30 && jump < 0.2);
	const r = s.route(k.route), bal = s.balance(r); ok(`route book: income ${bal.income.toFixed(0)}, keep ${bal.keep.toFixed(0)}, months ${bal.months}`, r.kind === 'sea' && bal.months === 12 && bal.income > 0 && Math.abs(bal.net - (bal.income - bal.fuel - bal.keep)) < 0.01);
	const text = s.save(), q = Sim.load(text); ok('ships survive save', q.save() === text && q.ships.length === 2); for (let i = 0; i < 2000; i++) { q.step(0.05); s.step(0.05); } ok('same game after load', q.save() === s.save());
	ok('used port stays', !s.remove(a.cells[0])); ok('ports are not bus stops', typeof s.carStart([a.id, b.id], 0) === 'string'); ok('nothing is built on a port', !!s.planStation(a.cells[0], 0).why && !!s.planHalt(a.yard, 0).why && s.planSoil('fill', a.yard, 1).list.length === 0);
	const wall = s.berth(a); const ring = [...s.H.keys()].filter(c => Math.max(Math.abs(cx(c) - cx(wall)), Math.abs(cz(c) - cz(wall))) === 1 && s.H[c] < 0 && !s.busy(c)), keep = ring.map(c => s.H[c]); ring.forEach(c => { s.H[c] = 0.4; }); s.seaChanged(); for (let i = 0; i < 3000; i++) s.step(0.05); ok('closed bay stops ships', s.ships.every(x => x.state === 'lost')); ring.forEach((c, i) => { s.H[c] = keep[i]; }); s.seaChanged(); ok('open bay frees them', s.ships.every(x => x.state !== 'lost'));
	const d = s.duplicate(k); ok('ship can be copied and replaced', d && d.route === k.route && s.swap(d, 1) && d.cars.length === SHIPS[1].max); [...s.ships].forEach(x => s.sellShip(x)); ok('port can be removed', s.remove(a.cells[0]) && s.haltAt[a.yard] === 0); return out;
}
/** Паливо: витрата за відстань, рівні цін, збереження. */
export function fuel() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n);
	const go = level => { const s = new Sim(7, { fuel: level }); s.money = 1e5; const l = connect(s, s.sites[0], s.sites[1]), t = s.buyTrain(0, 3, l.map(q => q.id)); for (let i = 0; i < 6000; i++) s.step(0.05); return { s, t, burnt: s.year.fuel + (s.lastYear?.fuel || 0) }; };
	const a = go('free'), b = go('norm'), c = go('hard'), same = [...a.s.H].join() === [...c.s.H].join() && a.s.sites.length === c.s.sites.length;
	ok('fuel choice does not change the island', same && a.s.plain && c.s.plain); ok(`train burns: free ${a.burnt}, normal ${b.burnt.toFixed(0)}, hard ${c.burnt.toFixed(0)}, earned ${b.t.earned}`, a.burnt === 0 && b.burnt > 20 && c.burnt > b.burnt * 1.4 && c.burnt < b.burnt * 2.8);
	ok('money differs by the fuel exactly', Math.abs(a.s.money - b.s.money - b.burnt) < 0.01 && Math.abs(b.t.fuel - b.burnt) < 0.01 && a.t.earned === b.t.earned);
	const at = b.t.s, m = b.s.year.fuel; b.t.state = 'lost'; for (let i = 0; i < 100; i++) b.s.step(0.05); ok('standing train burns nothing', b.t.s === at && b.s.year.fuel === m); b.t.state = 'run';
	const z = { fuel: 0 }; b.s.gasNow = 1; b.s.spent = 0; const cost = (l, up) => { const w = z.fuel; b.s.burn(z, LOCOS[0], 10, l, up); return z.fuel - w; }; const e = cost(0, 0), f = cost(1, 0), h = cost(1, 0.4); ok('full and uphill burn more', f > e * 1.5 && h > f * 1.5);
	const text = c.s.save(), q = Sim.load(text); ok('fuel survives save', q.save() === text && q.opts.fuel === 'hard'); for (let i = 0; i < 1200; i++) { q.step(0.05); c.s.step(0.05); } ok('same money after load', q.save() === c.s.save());
	const old = JSON.parse(b.s.save()); delete old.opts.fuel; delete old.year.fuel; const r = Sim.load(JSON.stringify(old)), w = r.year.fuel; for (let i = 0; i < 200; i++) r.step(0.05); ok('islands before 1.6 stay free', r.opts.fuel === 'free' && w === 0 && r.year.fuel === 0 && Number.isFinite(r.money));
	ok('bad level is refused', new Sim(7, { fuel: 'toString' }).opts.fuel === 'free'); return out;
}
/** Бот: розумний, але неспішний гравець. Показує темп гри. */
export function bot(seed = 7, minutes = 45, fuel = 'norm') {
	const s = new Sim(seed, { fuel }), log = [], goals = [], out = [];
	s.listen = (e, d) => { if (e === 'goal') goals.push(`${GOALS.indexOf(d) + 1}:${(s.time / 60).toFixed(1)}`); if (e === 'note') log.push(d); };
	const k = n => s.sites.filter(q => q.kind === n);
	const plan = [[k('coalmine')[0], k('power')[0]], [k('town')[0], k('town')[1]], [k('farm')[0], k('bakery')[0]], [k('bakery')[0], k('town')[0]], [k('lumber')[0], k('sawmill')[0]], [k('sawmill')[0], k('town')[1]],
		[k('ironmine')[0], k('steelworks')[0]], [k('coalmine')[1] || k('coalmine')[0], k('steelworks')[0]], [k('sawmill')[0], k('toyfactory')[0]], [k('steelworks')[0], k('toyfactory')[0]], [k('toyfactory')[0], k('town')[2]]];
	const lines = []; let step = 0, low = s.money; const curve = [];
	for (let i = 0; i < minutes * 60 * 10; i++) {
		s.step(0.1); low = Math.min(low, s.money);
		if (i % 100 === 0) {
			const m = LOCOS.reduce((b, l, j) => (s.unlocked(j) && s.trainPrice(j, 4) < s.money - 900 ? j : b), 0);
			const thin = lines.find(l => l.trains < 2 && s.money > s.trainPrice(m, 4) + 300 && l.age++ > 8);
			if (thin) { if (s.buyTrain(m, 4, thin.ids)) thin.trains++; }
			else if (step < plan.length && s.money > (step ? 2600 : 0)) {
				const r = connect(s, ...plan[step]);
				if (r) { const ids = r.map(q => q.id); if (s.buyTrain(m, 3, ids)) lines.push({ ids, trains: 1, age: 0 }); }
				else log.push(`line ${step} failed`);
				step++;
			}
		}
		if (i % 3000 === 0) curve.push(Math.round(s.money));
	}
	out.push(`${s.trains.length && goals.length >= 8 ? 'ok    ' : 'FAIL  '}bot seed ${seed}, fuel ${fuel}: goals ${goals.join(' ')}`, `      money every 5 min ${curve.join(' ')}, lowest ${Math.round(low)}, per minute ${Math.round(s.perMinute())}, trains ${s.trains.length}, delivered ${JSON.stringify(s.done)}`, `      notes ${[...new Set(log)].join('; ')}`);
	const far = new Map(); for (let i = 0; i < 1500; i++) { s.step(0.1); for (const t of s.trains) far.set(t, (far.get(t) || 0) + t.v); }
	const lost = s.trains.filter(t => t.state === 'lost' || !far.get(t)).length;
	out.push((lost ? 'FAIL  ' : 'ok    ') + 'trains that did not move in 2 minutes: ' + lost);
	out.sim = s; return out;
}
/** Служби міст, виклики й житло. */
export function civic() {
	const out = [], ok = (n, v, x = '') => out.push(`${v ? 'ok    ' : 'FAIL  '}${n}${v ? '' : ' ' + JSON.stringify(x)}`);
	const make = (seed = 7) => { const s = new Sim(seed); s.money = 99999; s.goalsOff = true; s.nextCall = 1e9; return s; };
	const place = (s, t, kind, size) => { for (const r of [1, 2, 3, 4, 5, 6]) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const c = id(t.x + a, t.z + b), p = s.planCivic(c, kind, size); if (!p.why && p.site === t) return s.buildCivic(c, kind, size) && c; } return -1; };
	const run = (s, n) => { for (let i = 0; i < n * 20; i++) s.step(0.05); };
	for (const seed of [7, 11, 23]) {
		const s = make(seed), t = s.sites.find(q => q.kind === 'town'), log = []; s.listen = (e, d) => log.push([e, d]);
		const at = ['fire', 'police', 'hospital'].map(k => place(s, t, k)); ok(`seed ${seed}: three services stand`, at.every(c => c >= 0) && s.units.length === 3, at);
		ok(`seed ${seed}: upkeep grows`, s.upkeep() > 0.7, s.upkeep());
		for (const [kind, who] of [['fire', 'fire'], ['crime', 'police'], ['sick', 'hospital']]) {
			const cell = t.homes[t.homes.length - 1], q = s.ring(t, kind, cell), u = s.units.find(k => k.kind === who), seen = new Set(), had = s.helped; for (let i = 0; i < 2400 && (s.calls.includes(q) || u.state !== 'home'); i++) { s.step(0.05); seen.add(u.state); }
			ok(`seed ${seed}: ${kind} answered and back home`, s.helped === had + 1 && seen.has('go') && seen.has('work') && seen.has('back') && u.state === 'home' && !u.load, [...seen]);
		}
		ok(`seed ${seed}: nothing burnt`, !t.burnt);
		s.ring(t, 'fire', t.homes[1]); run(s, 4); const k = Sim.load(JSON.parse(JSON.stringify(s.save()))); ok(`seed ${seed}: saved on the way`, k.units.length === 3 && k.calls.length === 1 && k.units[0].state === s.units[0].state && k.sites[t.id].civic.length === 3); run(k, 60); ok(`seed ${seed}: finishes after loading`, k.calls.length === 0 && k.units.every(q => q.state === 'home') && k.helped === 4, [k.calls, k.helped]);
		s.remove(at[1]); ok(`seed ${seed}: razed police is gone`, s.units.length === 2 && s.siteAt[at[1]] < 0 && t.civic.length === 2);
	}
	{ const s = make(), t = s.sites.find(q => q.kind === 'town'), c = t.homes[2]; s.ring(t, 'fire', c); run(s, 5); ok('no brigade is a problem', s.problems().some(p => /^call/.test(p.key))); run(s, 80); ok('house burns down to soot', t.burnt?.[c] > 0 && t.hurt > s.time && t.homes.includes(c)); run(s, 125); ok('and is rebuilt', !t.burnt); }
	{ const s = make(), t = s.sites.find(q => q.kind === 'town'), n = t.houses, m = s.money, c = place(s, t, 'home', 2); ok('tower adds four homes and costs money', t.houses === n + 4 && s.money <= m - 1100 && t.flats[c] === 2, [n, t.houses]); const k = Sim.load(JSON.parse(JSON.stringify(s.save()))).sites[t.id]; ok('tower is saved', k.houses === t.houses && k.flats[c] === 2 && k.level === t.level); s.remove(c); ok('tower can be razed', t.houses === n && !t.flats[c]); while (t.houses < 16) if (place(s, t, 'home', 2) < 0) break; ok('town level rises', t.level >= 3, [t.level, t.houses]); }
	{ // будівля дивиться на міську вулицю, а не на чужу дорогу з іншого боку; гравець може її повернути
		const kind = Object.keys(DECOR)[0]; let seen = 0, wrong = 0, spun = 0, old = 0;
		for (const seed of [7, 11, 23]) for (const c of new Sim(seed).H.keys()) {
			const s = seen < 40 && make(seed), t = s && s.sites.find(q => q.kind === 'town'); if (!s || Math.max(Math.abs(c % 64 - t.x), Math.abs((c / 64 | 0) - t.z)) > 5) continue; const p0 = s.planCivic(c, kind); if (p0.why || !p0.sides.some(d => s.siteAt[s.next(c, d)] === t.id)) continue;
			const d = [2, 1, 0, 3].find(d => { const e = s.next(c, d), f = s.next(e, d); return !p0.sides.includes(d) && s.siteAt[e] < 0 && s.siteAt[f] < 0 && !s.road[e] && s.act(0, 'road', [e, f, 0]) && s.road[e]; }); if (d === undefined) continue;
			const p = s.planCivic(c, kind); if (p.why || !p.sides.includes(d)) continue; seen++; if (s.siteAt[s.next(c, p.side)] !== t.id) wrong++; if ([2, 1, 0, 3].find(k => p.sides.includes(k)) === d) old++;
			const q = s.act(0, 'civic', [c, kind, 0, d]); if (q?.side === d && Sim.load(s.save()).save() === s.save()) spun++;
		}
		ok(`faces the street: ${seen} places, wrong ${wrong}, before it would be ${old}, turned by hand ${spun}`, seen > 5 && old > 0 && !wrong && spun === seen);
	}
	{ const s = make(), t = s.sites.find(q => q.kind === 'town'); ok('not far away', s.planCivic(id(2, 2), 'fire').why && s.planCivic(t.homes[1], 'home').why); s.nextCall = undefined; for (const k of ['fire', 'police', 'hospital']) place(s, t, k); let calls = 0; s.listen = e => { if (e === 'call') calls++; }; run(s, 1800); ok('calls are rare but happen', calls >= 5 && calls <= 24, calls); }
	return out;
}

/** База для перевірок спільної гри: живе в пам'яті, відповідає із затримкою. client(uid) дає те саме, що together() в account.js. */
export function fakeBase(delay = 30) {
	const root = {}, subs = new Set(), wait = (ms = delay) => new Promise(r => setTimeout(r, ms * (0.5 + Math.random()))), copy = v => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));
	const read = p => copy(p.split('/').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), root)); let turn = Promise.resolve();
	const write = (p, v) => { const ks = p.split('/'), last = ks.pop(), way = [root]; let o = root; for (const k of ks) { o = o[k] ??= {}; way.push(o); } if (v === null || v === undefined) { delete o[last]; for (let i = ks.length - 1; i >= 0; i--) if (!Object.keys(way[i + 1]).length) delete way[i][ks[i]]; } else o[last] = copy(v); };
	const tell = p => { for (const s of subs) if (p === s.p || p.startsWith(s.p + '/') || s.p.startsWith(p + '/')) s.fire(); };
	const later = f => { turn = turn.then(() => wait()).then(f); return turn; }; // сервер виконує все по черзі
	return { root, client() {
		const mine = new Set(), gone = new Set(), states = new Set(); let on = true;
		const db = {
			get: p => later(() => read(p)), set: (p, v) => { v = copy(v); return later(() => { write(p, v); tell(p); }); }, update: (p, v) => later(() => { for (const k in v) write(p + '/' + k, v[k]); tell(p); }),
			push: (p, v) => db.set(`${p}/k${String(Date.now()).slice(-9)}${Math.random().toString(36).slice(2, 7)}`, v), tx: (p, f) => later(() => { const v = f(read(p)); if (v === undefined) return false; write(p, v); tell(p); return true; }),
			on: (p, ev, f) => { const seen = new Set(), s = { p, last: undefined, fire: () => { const v = read(p); if (ev === 'value') { const t = JSON.stringify(v); if (t === s.last) return; s.last = t; setTimeout(() => subs.has(s) && f(v), delay * 0.5); } else for (const k of Object.keys(v || {}).sort((a, b) => a - b || (a < b ? -1 : 1))) if (!seen.has(k)) { seen.add(k); setTimeout(() => subs.has(s) && f(v[k], k), delay * 0.5); } } }; subs.add(s); mine.add(s); setTimeout(() => s.fire(), delay); return () => { subs.delete(s); mine.delete(s); }; },
			gone: p => { gone.add(p); }, state: f => { states.add(f); setTimeout(() => f(on), delay); return () => states.delete(f); },
		};
		return { db, cut() { on = false; for (const f of states) f(false); for (const s of mine) subs.delete(s); for (const p of gone) { write(p, null); tell(p); } } };
	} };
}
/** Спільна гра без мережі: однаковість островів у різних гравців, каси, права, поділ і подарунки. */
export function team() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), A = new Sim(7, { ...REAL, fuel: 'norm' }); A.startTeam('a', 'Анна', { touch: 'own' });
	let all = [Sim.load(A.save()), Sim.load(A.save()), Sim.load(A.save())]; const act = (p, name, ...args) => all.map(s => s.act(p, name, args))[0], same = () => new Set(all.map(s => s.save())).size === 1, run = sec => { for (let i = 0; i < sec * 20; i++) for (const s of all) s.step(0.05); }, S = () => all[0];
	const seat = () => all.forEach((s, i) => { s.me = Math.min(i, 1); s.unseat(); }); for (const s of all) s.joinTeam('b', 'Богдан'); seat(); ok('team: second player gets seat 1', S().seatOf('b') === 1 && S().team.players.length === 2);
	const shift = () => { all = all.map(s => Sim.load(s.save())); seat(); };
	const coal = S().sites.find(q => q.kind === 'coalmine'), power = S().sites.find(q => q.kind === 'power'), a = spot(S(), coal, power); act(0, 'station', a[0], a[1], 3, 0); const b = spot(S(), power, coal); act(1, 'station', b[0], b[1], 3, 0);
	ok('team: stations belong to their builders', S().stations[0].own === 0 && S().stations[1].own === 1); ok('team: one purse is shared', S().money < 3601 && all[0].money === all[1].money); ok('team: what was built is counted for the builder', S().team.players[1].stat.build >= 200);
	let win = null; for (const e of [S().stations[0].cells[0], S().stations[0].cells[2]]) for (const f of [S().stations[1].cells[0], S().stations[1].cells[2]]) { const r = S().planRail(e, f); if (r && (!win || r.cost < win[2])) win = [e, f, r.cost]; }
	for (const s of all) s.common.money = 20000; ok('team: another player lays the rails', act(1, 'rail', win[0], win[1], 0) === true); const mine = S().planRail(win[0], win[1]).cells.find(c => !S().stationAt[c]); ok('team: rails remember who laid them', S().ownerAt(mine) === 1);
	const line = S().planRail(win[0], win[1]).cells.filter(c => !S().stationAt[c]), at = line.find(c => [0, 1, 2, 3].some(d => { const p = S().planShed(S().next(c, d), 0); return !p.why && p.linked; })), q = [0, 1, 2, 3].map(d => S().next(at, d)).find(c => { const p = S().planShed(c, 0); return !p.why && p.linked; }); act(0, 'shed', q, 0);
	const stops = S().stations.map(s => s.id), t = act(1, 'train', 0, 3, stops); ok('team: player 1 owns the train', t?.own === 1); run(30); ok('team: three copies stay equal', same()); shift(); run(120); ok('team: equal after everybody reloads', same());
	const i = S().trains[0].id; for (const s of all) s.team.players[2] = { ...s.team.players[1], id: 'c', name: 'Віра', stat: { ...s.team.players[1].stat } }; act(2, 'sell', i); ok('team: a stranger cannot sell the train', !!S().train(i)); act(2, 'raze', mine); ok('team: a stranger cannot remove the rails', S().rail[mine] > 0); act(1, 'drop', 2); ok('team: only the leader removes players', !!S().team.players[2]); act(0, 'drop', 2); ok('team: the leader removes a player', !S().team.players[2]);
	const pool = S().money, total = S().total; act(1, 'team', 'own', 'y'); ok('team: only the leader changes rules', !S().team.own); act(0, 'team', 'own', 'y'); const p = S().team.players; ok('team: purse is divided equally', p[0].purse.money === pool / 2 && p[1].purse.money === pool / 2 && all[1].money === pool / 2);
	const m0 = p[0].purse.money; act(1, 'gift', 0, 500); ok('team: coins move between players', S().team.players[0].purse.money === m0 + 500 && S().team.players[1].purse.money === pool / 2 - 500 && S().team.players[1].stat.sent === 500); act(1, 'gift', 0, 1e9); act(1, 'gift', 0, -5); ok('team: cannot send more than one has', S().team.players[1].purse.money === pool / 2 - 500);
	const e0 = S().team.players.filter(Boolean).map(k => k.stat.income); run(200); shift(); run(200); const e1 = S().team.players.filter(Boolean).map(k => k.stat.income); ok('team: each earns with own trains', e1[1] > e0[1] && S().team.players[1].purse.year.income > 0); ok('team: equal with separate purses', same()); ok('team: joint total counts once', S().pooled().total >= total && S().pooled().total === S().team.players[0].purse.total + S().team.players[1].purse.total - total);
	act(1, 'loan', 1000); ok('team: loan is personal', S().team.players[1].purse.loan === 1000 && S().team.players[0].purse.loan === 0); act(0, 'team', 'time', 'lead'); act(1, 'speed', 4); ok('team: leader holds the speed', S().team.speed === 1); act(0, 'speed', 2); ok('team: leader changes the speed', S().team.speed === 2);
	const sum = S().team.players.filter(Boolean).reduce((n, k) => n + k.purse.money, 0); act(0, 'team', 'own', 'n'); ok('team: purses join again', Math.abs(S().money - sum) < 1e-6); act(1, 'nope', 1); act(1, 'swap', 99999, 1); act(1, 'raze', 'x'); ok('team: nonsense commands change nothing differently', same()); run(400); ok('team: still equal at the end', same());
	const old = field(), st = old.buildStation(id(30, 30), 1); old.startTeam('a', 'Анна'); old.joinTeam('b', 'Богдан'); old.act(1, 'loan', [1000]); ok('team: what was there before belongs to the leader', st && old.whose(old.stations[0]) === 0);
	{ const r = field(), a = r.buildStation(id(20, 20), 1), b = r.buildStation(id(20, 30), 1); r.startTeam('a', 'А'); r.joinTeam('b', 'Б'); r.now = 0; const x = r.routeFor('rail', [a.id, b.id]); x.own = 0; r.now = 1; const y = r.routeFor('rail', [b.id, a.id]); y.own = 1; ok('team: every player has own routes', x !== y && r.routeFor('rail', [a.id, b.id]) === y); r.act(0, 'team', ['touch', 'own']); r.act(1, 'paint', [x.id, '#123456']); ok('team: a stranger cannot repaint a route', x.color !== '#123456'); }
	ok('team: solo island has no team', !new Sim(3).save().includes('"team"')); return out;
}
/** Чотири гравці в одній кімнаті через базу в пам'яті. Триває близько хвилини. */
export async function rooms(Room, delay = 30) {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), base = fakeBase(delay), list = [], nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 15000) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await nap(40); } return false; };
	const come = (uid, code, ver = '1') => { const c = base.client(), r = new Room(c.db, { uid, name: uid }, code, ver, { sim(s) { s.me = s.seatOf(uid); s.unseat(); }, did() {}, closed(w) { r.why = w; }, change() {} }); r.cut = () => { clearInterval(r.clock); c.cut(); }; r.clock = setInterval(() => r.drive(performance.now()), 25); list.push(r); return r.open().then(() => r, e => { r.why = e.message; return r; }); };
	const boss = base.client(), code = await Room.create(boss.db, { uid: 'anna', name: 'anna' }, new Sim(7, { ...REAL, fuel: 'norm' }), 'Острів', {}); ok('room: code has six letters', /^[A-Z2-9]{6}$/.test(code));
	const [a, b, c, d] = await Promise.all(['anna', 'bohdan', 'vira', 'hlib'].map(u => come(u, code))); const all = [a, b, c, d]; ok('room: four players join', await until(() => all.every(r => r.ready && r.sim.seatOf(r.me.uid) >= 0 && r.sim.team.players.filter(Boolean).length === 4))); ok('room: one leads', all.filter(r => r.leading).length === 1);
	const e = await come('danylo', code); ok('room: the fifth is refused', await until(() => e.why === 'full')); const f = await come('bohdan', code, '9'); ok('room: other version is refused', await until(() => f.why === 'ver')); ok('room: no such room', (await come('x', 'NOPE22')).why === 'none');
	const b2 = await come('bohdan', code); await until(() => b2.ready); const now = [a, b2, c, d], s = now[1].sim, mine = s.sites.find(q => q.kind === 'coalmine'), power = s.sites.find(q => q.kind === 'power'), p = spot(s, mine, power); let got = null, t0 = performance.now(); b2.send('station', [p[0], p[1], 3, 0], r => { got = [r, performance.now() - t0]; });
	ok('room: a guest builds a station', await until(() => got?.[0]?.id)); ok(`room: everybody sees it (${got && Math.round(got[1])} ms)`, await until(() => now.every(r => r.sim.stations.length === 1))); for (let i = 0; i < 12; i++) now[i % 4].send('soil', ['up', 700 + i * 131, 3, 0, []]); await nap(1500);
	const level = async (who, n) => { const m = Math.max(...who.map(r => r.tick)) + 40; const marks = new Map(); const step = r => { if (r.tick >= m && !marks.has(r)) return true; return false; }; const ok2 = await until(() => { for (const r of who) if (step(r)) marks.set(r, 1); return marks.size === who.length; }); a.send('speed', [0]) || who[0].send('speed', [0]); const still = await until(() => who.every(r => r.sim.team.speed === 0 && r.done === who[0].done && r.tick === who[0].tick)); ok(n, ok2 && still && new Set(who.map(r => r.sim.save())).size === 1); (who.find(r => r.leading) || who[0]).send('speed', [1]); await until(() => who.every(r => r.sim.team.speed === 1)); };
	await level(now, 'room: all four islands are equal'); now[2].send('speed', [4]); await nap(3000); await level(now, 'room: equal at fourfold speed'); ok('room: nobody drifted', now.every(r => !r.drift));
	const lead = now.find(r => r.leading), rest = now.filter(r => r !== lead); lead.cut(); ok('room: another player takes the lead', await until(() => rest.some(r => r.leading))); const tick = rest[0].tick; rest[0].send('soil', ['up', 2500, 3, 0, []]); ok('room: the game goes on', await until(() => rest.every(r => r.tick > tick + 60))); a === lead ? 0 : 0; await level(rest, 'room: equal after the leader left');
	const back = await come(lead.me.uid, code); ok('room: the lost player returns', await until(() => back.ready && back.sim.seatOf(lead.me.uid) >= 0)); const L = [...rest, back]; await level(L, 'room: equal after the return'); const time = Math.max(...L.map(r => r.sim.time)); for (const r of L) { clearInterval(r.clock); await r.leave(); }
	const alone = await come('vira', code); ok('room: the island waits for players', await until(() => alone.leading && alone.sim.time >= time - 0.5 && alone.sim.stations.length === 1)); await alone.leave(); for (const r of list) { clearInterval(r.clock); if (!r.closed) r.closed = true; } return out;
}
/** Вивчає й купує всі вузли дерева до епохи n, як це зробив би гравець: завдання зараховано, гроші є. */
export function grown(s, n) {
	const m = s.money; s.money = 1e9; for (let more = true; more;) { more = false; for (const q of NODES) if (q.t <= n && !s.known.has(q.id) && q.up.every(k => s.known.has(k))) { if (!s.era.done.includes(q.id)) s.era.done.push(q.id); more = s.act(0, 'learn', [q.id]) === true || more; } } s.money = m; return s;
}
/** Епохи, електрика та великі острови. */
export function ages() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), easy = { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y', fuel: 'norm' }, run2 = (s, sec) => { for (let i = 0; i < sec * 20; i++) s.step(0.05); };
	for (const size of ['m', '100', '250', '1000']) {
		const s = new Sim(21, { ...easy, size }), kinds = new Set(s.sites.map(q => q.kind)); ok(`ages ${size}: every kind of site`, kinds.size === Object.keys(SITES).filter(k => !(SITES[k].age > 2)).length); ok(`ages ${size}: first age`, s.era.n === 0 && !s.unlocked(0) && !s.unlocked(1) && !s.unlocked(2));
		ok(`ages ${size}: later things are refused`, !s.act(0, 'line', [id(9, 9), id(12, 9)]) && !s.act(0, 'airport', [id(20, 20), 0]) && s.poles.size === 0); ok(`ages ${size}: later sites sleep`, s.sites.filter(q => s.shut(q)).every(q => !s.offers(q).length));
		const mine = s.sites.find(q => q.kind === 'coalmine'), power = s.sites.filter(q => q.kind === 'power').sort((a, b) => Math.hypot(a.x - mine.x, a.z - mine.z) - Math.hypot(b.x - mine.x, b.z - mine.z))[0], link = connectRoad(s, mine, power, true), rest = Math.round(s.money),
		yard = link && depotBy(s, link[0].cells[0]); ok(`ages ${size}: a coal road fits the first money (${rest} left)`, !!yard && rest > 500); const t = yard && s.act(0, 'car', [1, link.map(q => q.id)]); let sec = 0; while (t && s.total < 60 && sec < 900) { run2(s, 5); sec += 5; } ok(`ages ${size}: 60 coal in ${sec} s, money ${Math.round(s.money)}`, sec < 900 && s.money > 300);
		const twin = Sim.load(s.save()); ok(`ages ${size}: save keeps the age`, twin.save() === s.save()); run2(s, 20); const one = s.save(); run2(twin, 20); ok(`ages ${size}: the same after loading`, twin.save() === one);
		s.money = 1e6; const heard = []; s.listen = (e, d) => heard.push([e, d]); grown(s, 1); ok(`ages ${size}: second age`, s.era.n === 1 && s.unlocked(1) && s.unlocked(3) && !s.unlocked(2) && heard.some(e => e[0] === 'learn' && e[1].stage === 1)); grown(s, 2); ok(`ages ${size}: third age`, s.era.n === 2 && s.unlocked(4));
		const town = s.sites.filter(q => q.kind === 'town').sort((a, b) => Math.hypot(a.x - power.x, a.z - power.z) - Math.hypot(b.x - power.x, b.z - power.z))[0], beside = q => { for (const c of q.cells) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = c + b * N + a; if (s.poleFree(k, cx(k), cz(k))) return k; } }, far = Math.hypot(town.x - power.x, town.z - power.z);
		let at = beside(power), good = true; const end = beside(town); while (at !== end && good) { const d = Math.hypot(cx(end) - cx(at), cz(end) - cz(at)), k = Math.min(1, 100 / d), next = k === 1 ? end : id(Math.round(cx(at) + (cx(end) - cx(at)) * k), Math.round(cz(at) + (cz(end) - cz(at)) * k)); good = !!s.act(0, 'line', [at, next]); at = next; }
		ok(`grid ${size}: line to a town (${Math.round(far)} cells)`, good); s.stoke(power, 'coal', 200); run2(s, 2); ok(`grid ${size}: the town has power`, town.volt > 0.9); if (t) s.act(0, 'sell', [t.id]); const was = s.year.income, charge = power.charge; run2(s, 30); ok(`grid ${size}: pays for it and burns fuel`, (s.year.income > was || s.lastYear?.income > was) && power.charge < charge);
		const copy = Sim.load(s.save()); ok(`grid ${size}: save keeps poles`, copy.poles.size === s.poles.size && copy.sites[town.id].volt === town.volt && copy.save() === s.save()); const cut = [...s.poles.keys()][1]; s.act(0, 'raze', [cut]); run2(s, 1); ok(`grid ${size}: a cut line`, !s.poles.has(cut));
	}
	for (const size of ['m', '250']) { // заводи майбутніх епох приховані й з'являються вчасно
		const s = new Sim(33, { ...easy, size }), all = s.sites.filter(q => s.shut(q)), n1 = all.filter(q => SITES[q.kind].age === 1), a = n1[0], b = n1[1]; s.money = 1e6;
		ok(`later ${size}: ${all.length} sites are hidden`, all.length > 0 && all.every(q => q.veil && !q.cells.length) && !s.siteAt.some(i => i >= 0 && s.sites[i].veil));
		const spot5 = id(a.x, a.z), road = s.act(0, 'depot', [spot5, 0]); ok(`later ${size}: their land is free`, !!road && s.depotAt[spot5] > 0); const was = [a.x, a.z], twin0 = Sim.load(s.save()); ok(`later ${size}: hidden after loading`, twin0.save() === s.save() && twin0.sites.filter(q => q.veil).length === all.length);
		for (const g of [s, twin0]) { grown(g, 1); run2(g, 1); } ok(`later ${size}: second age brings them`, n1.every(q => !q.veil && !q.dead && q.cells.length === q.size * q.size && q.cells.every(c => s.siteAt[c] === q.id)) && all.filter(q => SITES[q.kind].age === 2).every(q => q.veil));
		ok(`later ${size}: a taken place moves one nearby`, a.moved && (a.x !== was[0] || a.z !== was[1]) && Math.hypot(a.x - was[0], a.z - was[1]) < 12 && s.depotAt[spot5] > 0 && !b.moved); ok(`later ${size}: the same for everybody`, twin0.save() === s.save());
		const twin = Sim.load(s.save()); ok(`later ${size}: moved ones are saved`, twin.save() === s.save() && twin.sites[a.id].x === a.x && twin.siteAt.every((v, i) => v === s.siteAt[i])); run2(s, 20); run2(twin, 20); ok(`later ${size}: goes on the same`, twin.save() === s.save());
		grown(s, 2); run2(s, 1); ok(`later ${size}: third age brings the rest`, !s.sites.some(q => q.veil) && all.every(q => !q.dead));
		const d = JSON.parse(new Sim(33, { ...easy, size }).save()); delete d.shown; delete d.moved; const old = Sim.load(JSON.stringify(d)); ok(`later ${size}: 4.1 islands hide them too`, old.sites.filter(q => q.veil).length === all.length);
		d.shown = all.map(q => q.id); const seen = Sim.load(JSON.stringify(d)); ok(`later ${size}: used ones stay visible`, !seen.sites.some(q => q.veil) && all.every(q => seen.siteAt[seen.sites[q.id].cells[0]] === q.id) && Sim.load(seen.save()).save() === seen.save());
	}
	{ // депо: місця за гроші
		const s = new Sim(33, { ...easy, size: 'm' }); s.money = 5000; const free = q => { for (let c = 0; c < N * N; c++) if (!s.planDepot(c, 0).why && !s.busy(c)) return c; }, q = s.act(0, 'depot', [free(), 0]), left = s.money; ok('slots: 8 at first', s.slots(q) === 8);
		ok('slots: three steps', !!s.act(0, 'slots', [q.id]) && s.slots(q) === 12 && s.money === left - 500 && !!s.act(0, 'slots', [q.id]) && !!s.act(0, 'slots', [q.id]) === (left >= 4200)); s.money = 9999; while (s.act(0, 'slots', [q.id])); ok('slots: 26 at most', s.slots(q) === 26 && s.money > 0); const c = Sim.load(s.save()); ok('slots: saved', c.slots(c.depots[0]) === 26 && c.save() === s.save()); s.money = 10; const w = s.act(0, 'depot', [free(), 0]); ok('slots: no money', !w || !s.act(0, 'slots', [w.id])); ok('slots: a wrong number', !s.act(0, 'slots', [99999]));
	}
	{ // пошук ланцюжків
		const s = new Sim(33, { ...easy, size: '250' }), look = { x: 30, z: 30 }, r = search(s, 'coal', look), near = (a, l) => Math.min(...l.map(q => between(a, q))); ok('search: nearest pairs', r.pairs.length > 0 && r.pairs.every(([a, b, d]) => a.kind === 'coalmine' && b.kind === 'power' && d === near(a, r.take)));
		ok('search: nothing hidden', Object.keys(CARGO).every(c => { const q = search(s, c, look); return [...q.give, ...q.take].every(x => !x.veil && !x.dead && x.cells.length); })); const m = r.give[0], p = partners(s, m, 'coal', true); ok('search: sorted by distance', p.every((q, i) => !i || between(m, p[i - 1]) <= between(m, q)));
	}
	const old = new Sim(7); ok('ages: old islands stay as they were', !old.era && !old.modern && new Set(old.sites.map(q => q.kind)).size === BASIC.length && !old.sites.some(q => SITES[q.kind].mod)); return out;
}
/** Десять епох, нові ланцюжки, економіки й транспорт версії 5.0. */
export function eras(sizes = ['s', 'm', 'l', '100', '250', '1000'], lands = ['m', 'peaks', 'lakes', 'isles', 'volcano']) {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), easy = { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y', fuel: 'norm', plan: 'y' }, run2 = (s, sec) => { for (let i = 0; i < sec * 20; i++) s.step(0.05); }, up = s => { grown(s, s.era.n + 1); run2(s, 0.6); };
	const kinds = Object.keys(SITES), made = c => kinds.some(k => SITES[k].turn === c || c in SITES[k].make), used = c => kinds.some(k => SITES[k].take.includes(c) || SITES[k].boost === c), first = c => Math.min(...kinds.filter(k => SITES[k].turn === c || c in SITES[k].make).map(k => SITES[k].age || 0));
	ok('eras: ten of them', ERAS.length === 10); ok('eras: every cargo is made and used', Object.keys(CARGO).every(c => made(c) && used(c))); ok('eras: raw goods come in time', kinds.every(k => SITES[k].take.every(c => k === 'town' || k === 'power' || first(c) <= (SITES[k].age || 0))));
	ok('eras: each brings sites and rides', ERAS.every((e, n) => n < 3 || (kinds.filter(k => SITES[k].age === n).length === e.grow.length && e.grow.every(g => SITES[g[0]].age === n) && [...LOCOS, ...CARS, ...SHIPS, ...PLANES].some(l => l.age === n))));
	const tour = (size, land, seed) => {
		const tag = `eras ${size} ${land} ${seed}`, s = new Sim(seed, { ...easy, size, land }), born = s.sites.length; let twin = Sim.load(s.save()), slow = 0, equal = true, placed = true, flat = true; run2(s, 0.6); run2(twin, 0.6);
		for (let n = 1; n < 10; n++) {
			const fresh = []; s.listen = (e, d) => { if (e === 'learn') fresh.push(...d.fresh); }; const t0 = performance.now(); up(s); slow = Math.max(slow, performance.now() - t0); s.listen = () => {}; up(twin); if (s.era.n !== n) { equal = false; break; }
			if (n > 2) { const want = ERAS[n].grow.map(g => g[0]); placed &&= want.every(k => fresh.some(q => q.kind === k)); flat &&= fresh.every(q => q.cells.length === q.size * q.size && q.cells.every(c => s.siteAt[c] === q.id && s.H[c] === s.H[q.cells[0]] && !s.road[c] && !s.rail[c])); }
			const a = s.save(); equal &&= twin.save() === a; twin = Sim.load(a); equal &&= twin.save() === a && twin.siteAt.every((v, i) => v === s.siteAt[i]);
		}
		ok(`${tag}: all sites appear`, placed); ok(`${tag}: on flat own land`, flat); ok(`${tag}: the same after loading`, equal); ok(`${tag}: numbers stay, ${s.sites.length - born} new, ${Math.round(slow)} ms at most`, s.sites.every((q, i) => q.id === i) && s.sites.length > born && s.sites.length < 32000);
		if (size.length < 2) ok(`${tag}: reachable`, (() => { const m = s.mainland(); return s.sites.slice(born).every(q => m[q.cells[0]]); })()); return s;
	};
	for (const size of sizes) tour(size, 'm', 21); for (const land of lands) for (const seed of [3, 44, 508]) tour('m', land, seed); for (const seed of [5, 6, 7]) tour('s', 'isles', seed);
	{ // творчий режим і старі творчі острови
		const s = new Sim(21, { ...easy, size: 'm', mode: 'y' }), a = s.save(), d = JSON.parse(a), t = Sim.load(a); ok('eras: creative has every kind', new Set(s.sites.map(q => q.kind)).size === kinds.length); ok('eras: creative loads the same', t.save() === a && t.sites.length === s.sites.length);
		const old = new Sim(21, { ...easy, size: 'm', mode: 'y' }, false), e = JSON.parse(old.save()); e.era.n = 2; const w = Sim.load(JSON.stringify(e)); ok('eras: old creative islands get the new sites', !e.grown && w.era.n === 9 && new Set(w.sites.map(q => q.kind)).size === kinds.length && Sim.load(w.save()).save() === w.save()); ok('eras: creative has no debts', d.opts.mode === 'y' && s.demand('coal') === 1);
	}
	{ // рецепти, добрива, роботи, станції
		const s = new Sim(21, { ...easy, size: 'm', mode: 'y' }), at = k => s.sites.find(q => q.kind === k), bad = []; for (const k of kinds.filter(k => SITES[k].turn)) { const q = at(k); q.volt = 1; for (const c of SITES[k].take) s.deliver(q, c, 40); } const plain = at('farm'), mine = at('quarry'); plain.stock.grain = mine.stock.stone = 0; s.step(0.05); const g0 = plain.stock.grain, m0 = mine.stock.stone;
		s.deliver(plain, 'fert', 20); s.deliver(mine, 'robots', 20); s.step(0.05); ok('boost: doubles farms and mines', Math.abs((plain.stock.grain - g0) / g0 - 2) < 0.01 && Math.abs((mine.stock.stone - m0) / m0 - 2) < 0.01 && Sim.load(s.save()).sites[plain.id].fed === plain.fed); ok('boost: only where it helps', s.takes(plain, 'fert') && !s.takes(plain, 'robots') && !s.takes(at('sawmill'), 'robots'));
		run2(s, 20); for (const k of kinds.filter(k => SITES[k].turn)) if (!(at(k).stock[SITES[k].turn] > 5)) bad.push(k); ok(`recipes: every factory works ${bad.join()}`, !bad.length);
		for (const kind of ['atomplant', 'windfarm', 'power']) { const p = at(kind), beside = q => { for (const c of q.cells) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = c + b * N + a; if (s.poleFree(k, cx(k), cz(k))) return k; } }, near = s.sites.filter(q => q.kind === 'town').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; s.act(0, 'line', [beside(p), beside(near)]); if (kind === 'atomplant') s.deliver(p, 'atomfuel', 10); if (kind === 'power') s.deliver(p, 'coal', 50); run2(s, 1); ok(`plant: ${kind} feeds a town`, near.volt > 0.5); for (const c of [...s.poles.keys()]) s.losePole(c); run2(s, 1); }
	}
	{ // економіки
		const make = eco => new Sim(21, { ...easy, size: 'm', eco }), list = Object.keys(ECO); ok('economy: six of them', list.length === 6); ok('economy: the same island', new Set(list.map(e => JSON.stringify(make(e).sites))).size === 1); ok('economy: an unknown one is normal', make('zzz').eco === ECO.norm && new Sim(7, { eco: 'hard' }).plain && !('eco' in {}));
		for (const e of list) { const s = make(e), k = ECO[e]; let n = 0; while (s.loan < k.limit && n++ < 99) s.act(0, 'loan', [1000]); s.act(0, 'loan', [1000]); const m = s.money; ok(`economy ${e}: money and loan`, m === k.start + k.limit && s.loan === k.limit); run2(s, MONTH); const paid = (m - s.money) * 12 / k.limit; ok(`economy ${e}: interest ${(paid * 100).toFixed(1)}%`, Math.abs(paid - k.rate) < 0.002); const t = Sim.load(s.save()); ok(`economy ${e}: saved`, t.eco === k && t.save() === s.save()); }
		const w = make('market'), l = []; for (let i = 0; i < 60; i++) { w.time = i * MONTH; l.push(w.demand('coal')); } ok('economy market: prices from 60% to 150%', Math.min(...l) > 0.59 && Math.max(...l) < 1.51 && Math.max(...l) - Math.min(...l) > 0.6); const o = make('orders'), hot = new Set(); for (let i = 0; i < 60; i++) { o.time = i * MONTH * 3; hot.add(o.ordered()); } ok('economy orders: only known goods', hot.size > 4 && [...hot].every(c => first(c) === 0) && o.demand(o.ordered()) === 3 && o.prizeOf(100) === 200); ok('economy norm: as before', make('norm').demand('coal') === 1);
	}
	return out;
}
/** Уся нова техніка їздить, плаває й літає. */
export function fleet5() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), s = new Sim(21, { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y', plan: 'y', size: 'm', mode: 'y' }), run2 = sec => { for (let i = 0; i < sec * 20; i++) s.step(0.05); }, a = s.sites.find(q => q.kind === 'coalmine'), b = s.sites.find(q => q.kind === 'power'), l = connect(s, a, b); ok('fleet: a line', !!l);
	const ids = l.map(q => q.id); s.act(0, 'lift', [ids, 4]); ok('fleet: magnetic rails everywhere', [...l[0].cells, ...l[1].cells].every(c => s.railKind[c] === 4) && s.wired(ids)); let top = 0;
	for (let m = 5; m < LOCOS.length; m++) { const t = s.act(0, 'train', [m, LOCOS[m].max > 4 ? 4 : 2, ids]); if (!t) { ok(`fleet: ${LOCOS[m].name}`, false); continue; } let fast = 0, sec = 0; while (sec < 240 && !(t.earned > 0)) { run2(1); fast = Math.max(fast, t.v); sec++; } top = Math.max(top, fast); ok(`fleet: ${LOCOS[m].name} earns ${Math.round(t.earned)} in ${sec} s, up to ${Math.round(fast * 40)} km/h`, t.earned > 0 && Number.isFinite(t.v) && Number.isFinite(t.s)); s.act(0, 'sell', [t.id]); }
	const keep = s.save(); ok('fleet: loads the same', Sim.load(keep).save() === keep); for (const [what, l] of [['engines', LOCOS], ['cars', CARS], ['ships', SHIPS], ['planes', PLANES]]) ok(`fleet: ${l.length} ${what} have their own names and numbers`, new Set(l.map(k => k.name)).size === l.length && l.every(k => k.price > 0 && k.speed > 0 && k.upkeep > 0 && k.fuel > 0 && k.gas && k.kind));
	{ // кожна нова машина справді возить
		const g = new Sim(21, { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y', plan: 'y', size: 'm', mode: 'y' }), roll = sec => { for (let i = 0; i < sec * 20; i++) g.step(0.05); }, T = g.sites.filter(q => q.kind === 'town'), mine = g.sites.find(q => q.kind === 'coalmine'), power = g.sites.find(q => q.kind === 'power'); g.nextCall = 1e9;
		for (const [bus, w] of [[true, connectRoad(g, T[0], T[1])], [false, connectRoad(g, mine, power, true)]]) { depotBy(g, w[0].cells[0]); const idle = []; for (let m = 14; m < CARS.length; m++) if (CARS[m].bus === bus) { const t = g.act(0, 'car', [m, [w[0].id, w[1].id]]); if (!t) { idle.push(CARS[m].name); continue; } let sec = 0; while (sec++ < 400 && !(t.earned > 0)) roll(1); if (!(t.earned > 0)) idle.push(CARS[m].name); g.act(0, 'sell', [t.id]); } ok(`fleet: every new ${bus ? 'bus' : 'truck'} earns ${idle}`, !idle.length); }
	}
	for (const [list, key] of [[LOCOS, 'trains'], [CARS, 'cars'], [SHIPS, 'ships'], [PLANES, 'planes']]) { const worse = []; list.forEach((k, i) => { for (const o of s.better({ [{ trains: 'model', cars: 'type', ships: 'ship', planes: 'plane' }[key]]: i, stops: [], cars: [] })) if (o.model.speed < k.speed * 0.95 || o.price < 0 || (k.bus !== undefined && k.bus !== o.model.bus) || (k.pax !== undefined && k.pax !== o.model.pax)) worse.push(k.name + '>' + o.model.name); }); ok(`fleet: upgrades of ${key} are never slower ${worse}`, !worse.length); }
	ok('fleet: the first engine grows into the others', s.better({ model: 0, stops: [], cars: [] }).length > 20 && s.better({ model: 2, stops: [], cars: [] }).every(o => o.k !== 1 && o.k !== 0) && LOCOS.every(l => l.tier !== undefined && l.line)); return out;
}
/** Спільна гра на великому острові з епохами: двоє гравців, окремі каси. */
export async function wide(Room, size = '1000') {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), base = fakeBase(30), nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 90000) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await nap(40); } return false; };
	const heard = [], come = async (uid, code) => { const c = base.client(), r = new Room(c.db, { uid, name: uid }, code, '1', { sim(s) { s.me = s.seatOf(uid); s.unseat(); s.listen = (e, d) => { if (e === 'era') heard.push(uid + d.n); }; }, did() {}, closed(w) { r.why = w; }, change() {} }); r.clock = setInterval(() => r.drive(performance.now()), 25); await r.open(); return r; };
	const start = grown(new Sim(33, { ...REAL, fuel: 'norm', era: 'y', size }), 0), text = start.save(); ok(`wide ${size}: the island travels as ${Math.round(text.length / 1024)} KB`, text.length < 1.4e6); const boss = base.client(), code = await Room.create(boss.db, { uid: 'anna', name: 'anna' }, start, 'Великий', { own: 'y' });
	const t0 = performance.now(), a = await come('anna', code), b = await come('bohdan', code); ok(`wide ${size}: both are in (${Math.round(performance.now() - t0)} ms)`, await until(() => [a, b].every(r => r.ready && r.sim.team.players.filter(Boolean).length === 2)));
	const mine = b.sim.sites.find(q => q.kind === 'coalmine'), p = spot(b.sim, mine, b.sim.sites.find(q => q.kind === 'power')); let got = 0; b.send('station', [p[0], p[1], 3, 0], r => { got = r ? 1 : -1; }); await until(() => got && a.sim.stations.length === 1, 20000); ok(`wide ${size}: a station for both`, got === 1 && a.sim.stations.length === 1);
	const same = async n => { a.send('speed', [0]); const still = await until(() => a.sim.team.speed === 0 && b.sim.team.speed === 0 && a.tick === b.tick && a.done === b.done, 30000); ok(n, still && a.sim.save() === b.sim.save()); a.send('speed', [1]); await nap(500); };
	await nap(4000); await same(`wide ${size}: equal islands`); ok(`wide ${size}: own purses, one age`, b.sim.team.own && a.sim.era.n === 0); ok(`wide ${size}: nobody drifted`, !a.drift && !b.drift); for (const r of [a, b]) { clearInterval(r.clock); await r.leave(); } return out;
}
/** Міста з різними вулицями, справжні назви, творчий режим. */
export async function towns() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), base = { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y', fuel: 'norm', plan: 'y' }, streets = t => t.cells.filter(c => current.road[c]); let current;
	const whole = t => { const all = streets(t), seen = new Set([all[0]]), list = [all[0]]; while (list.length) { const c = list.pop(); for (let d = 0; d < 4; d++) if (current.road[c] >> d & 1) { const n = current.next(c, d); if (current.siteAt[n] === t.id && !seen.has(n)) { seen.add(n); list.push(n); } } } return all.length > 1 && seen.size === all.length; };
	const shape = t => streets(t).map(c => (cx(c) - t.x) + '.' + (cz(c) - t.z)).sort().join(' ');
	ok('names: real and not repeated', new Set(ALL_NAMES()).size === ALL_NAMES().length && ALL_NAMES().length > 2500);
	for (const [size, seed] of [['m', 5], ['m', 21], ['100', 9], ['250', 4], ['1000', 3]]) {
		const s = current = new Sim(seed, { ...base, size }), list = s.sites.filter(q => q.kind === 'town'), n = list.length;
		ok(`towns ${size}/${seed}: ${n} different names`, new Set(list.map(t => t.name)).size === n); ok(`towns ${size}/${seed}: streets join`, list.slice(0, 60).every(whole)); ok(`towns ${size}/${seed}: neighbours differ`, new Set(list.slice(0, 12).map(shape)).size >= Math.min(12, n) * 0.6);
		const twin = Sim.load(s.save()); ok(`towns ${size}/${seed}: save opens the same`, twin.save() === s.save() && twin.sites.every((t, i) => t.name === s.sites[i].name));
	}
	const s = current = new Sim(8, { ...base, size: '100', mode: 'y' }); ok('creative: all ages open and free', s.free && s.unlocked(4) && s.unlocked(2) && s.money > 1e8); const list = s.sites.filter(q => q.kind === 'town'), money = s.money;
	for (const t of list) for (let i = 0; i < 6; i++) s.act(0, 'boom', [t.id]); ok('creative: towns grow at once', list.filter(t => t.level >= 4).length >= list.length / 2); ok('creative: grown streets join', list.every(whole)); const had = s.money; ok('creative: nothing is paid', had >= money && !!s.act(0, 'airport', [bestAir(s), 0]) && s.money === had);
	for (let i = 0; i < 400; i++) s.step(0.05); const twin = Sim.load(s.save()); ok('creative: save opens the same', twin.free && twin.save() === s.save()); for (let i = 0; i < 400; i++) { s.step(0.05); twin.step(0.05); } ok('creative: goes on the same', twin.save() === s.save());
	{ // творчий режим: перемикання епох
		for (const size of ['s', '100']) {
			const q = current = new Sim(8, { ...base, size, mode: 'y' }), seen = () => q.sites.filter(t => !t.dead && !t.veil), same = () => { const w = Sim.load(q.save()); current = q; return w.save() === q.save() && w.siteAt.every((v, i) => v === q.siteAt[i]); }, all = seen().length;
			ok(`ages ${size}: the first one`, q.act(0, 'age', [0]) && seen().length < all && seen().every(t => !q.shut(t)) && !q.unlocked(4) && q.act(0, 'airport', [0, 0]) === null); ok(`ages ${size}: hidden plants take no room`, seen().every(t => t.cells.every(c => q.siteAt[c] === t.id)) && q.sites.every(t => !t.veil || !t.cells.length)); ok(`ages ${size}: save opens the same`, same());
			const ghost = q.sites.find(t => t.veil && t.size > 1); q.H[id(ghost.x, ghost.z)] = 0.5; q.claim(q.sites.find(t => t.kind === 'town'), id(ghost.x, ghost.z)); const town = q.sites.find(t => t.kind === 'town'); town.homes.push(id(ghost.x, ghost.z)); town.houses++; town.live = true;
			ok(`ages ${size}: the fifth one`, q.act(0, 'age', [4]) && seen().every(t => !q.shut(t)) && same()); ok(`ages ${size}: all again`, q.act(0, 'age', [-1]) && seen().length === all && !!ghost.moved && same()); ok(`ages ${size}: back and forth`, q.act(0, 'age', [2]) && same() && q.act(0, 'age', [-1]) && seen().length === all && same());
			for (let i = 0; i < 300; i++) q.step(0.05); ok(`ages ${size}: goes on`, same()); ok(`ages ${size}: wrong numbers`, !q.act(0, 'age', [-1]) && !q.act(0, 'age', [1.5]));
		}
	}
	{ // десять рівнів, ріст угору й картинки
		ok('levels: ten with growing towns', TOWN_LEVELS.length === 10 && TOWN_LEVELS.every((l, i) => !i || l.houses > TOWN_LEVELS[i - 1].houses) && new Set(TOWN_LEVELS.map(l => l.name)).size === 10);
		for (const opts of [base, { rules: 'easy', spin: 'n', back: 'n', shed: 'n', fuel: 'norm' }, { ...base, land: 'peaks' }, { ...base, land: 'isles', size: 's' }]) for (const seed of [3, 7]) {
			const q = current = new Sim(seed, opts), l = q.sites.filter(t => t.kind === 'town'), seen = new Set(), bad = []; q.listen = (e, d) => { if (e === 'town') seen.add(d.s.level); };
			for (const t of l) for (let i = 0; i < 900 && t.level < 10; i++) { const n = t.houses; q.deliver(t, 'toys', 60); if (t.houses < n || t.houses !== t.homes.reduce((k, c) => k + [1, 2, 4][t.flats[c] || 0], 0) || t.flats[t.homes[0]]) bad.push(t.name); }
			ok(`levels ${opts.land || 'm'}/${seed}: every town reaches the tenth ${l.map(t => t.level + ':' + t.homes.length)}`, l.every(t => t.level === 10) && !bad.length && Math.max(...seen) === 10); const w = Sim.load(q.save()); ok(`levels ${opts.land || 'm'}/${seed}: save opens the same`, w.save() === q.save() && w.sites.every((t, i) => t.level === q.sites[i].level));
			const old = JSON.parse(q.save()), k = old.sites.findIndex(t => t.homes && t.homes.length > 36); if (k >= 0) { old.sites[k].flats = undefined; old.sites[k].level = 5; const o = Sim.load(JSON.stringify(old)); ok('levels: an old big town gets its new level', o.sites[k].level === townLevel(o.sites[k].homes.length) && o.sites[k].level > 5 && Sim.load(o.save()).save() === o.save()); }
			for (let i = 0; i < 200; i++) { q.step(0.05); w.step(0.05); } ok(`levels ${opts.land || 'm'}/${seed}: goes on the same`, w.save() === q.save()); current = s;
		}
		const sizes = TOWN_LEVELS.map((l, i) => scenery(`city-${i}-${i + 1}`).attributes.position.count); ok(`levels: a picture for each ${sizes}`, sizes.every(n => n > 500) && !hasScene('ui-home'));
		ok('levels: higher towns are taller', TOWN_LEVELS.every((l, i) => !i || [...Array(100).keys()].slice(1).reduce((n, k) => n + tallOf(i + 1, k), 0) >= [...Array(100).keys()].slice(1).reduce((n, k) => n + tallOf(i, k), 0)));
		const src = (await Promise.all(['main', 'create', 'settings', 'shelf', 'photo', 'study', 'feats'].map(f => fetch(`./js/${f}.js`).then(r => r.text())))).join('\n'), gone = [...src.matchAll(/vista\('([\w-]+)'\)/g)].map(m => m[1]).filter(k => !hasScene(k) && !/-$/.test(k)); ok(`pictures: every one in the menus exists ${gone}`, !gone.length);
	}
	const plain = new Sim(8, { ...base, size: '100' }); ok('standard: ages come with goals', !plain.act(0, 'age', [3])); ok('standard: no gifts', !plain.free && plain.money === 4000 && !plain.act(0, 'boom', [list[0].id])); return out;
}
const bestAir = s => { for (let z = 4; z < N - 8; z++) for (let x = 4; x < N - 8; x++) if (!s.planAirport(id(x, z), 0).why) return id(x, z); return -1; };
/** Словники: усі мови мають ті самі написи й місця для чисел, переклад не лишає української. */
export async function langs() {
	const { LANGS, setLang, tr, missing, lang, latin } = await import('./js/lang.js'), out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), was = lang(), en = Object.keys(await (await fetch('./lang/en.json')).json()), holes = s => (s.match(/\{\d?\}/g) || []).length;
	ok('langs: no Russian', !LANGS.some(l => l[0] === 'ru')); ok('langs: names in Latin letters', latin('Запоріжжя') === 'Zaporizhzhia' && latin('Згурівка') === 'Zghurivka' && latin('Київ') === 'Kyiv');
	for (const [k] of LANGS) if (k !== 'uk') {
		const d = await (await fetch(`./lang/${k}.json`)).json(), keys = Object.keys(d); ok(`langs ${k}: ${keys.length} words`, keys.length === en.length && en.every(q => d[q])); ok(`langs ${k}: places for numbers`, keys.every(q => holes(q) === holes(d[q])));
		await setLang(k); missing.clear(); const left = en.filter(q => /[а-яіїєґ]/i.test(tr(q.replaceAll('{}', '5')))); ok(`langs ${k}: nothing left in Ukrainian ${left.slice(0, 3).join(' | ')}`, !left.length);
		ok(`langs ${k}: words beside arrows`, ["дошки → ", " → Тартак", "руда + "].every(q => !/[а-яіїєґ]/i.test(tr(q))));
	}
	await setLang(was); return out;
}

/** Досягнення, особистий облік і нагороди. */
export function feats() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), easy = { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y', fuel: 'norm', plan: 'y' }, run2 = (s, sec) => { for (let i = 0; i < sec * 20; i++) s.step(0.05); }, sum = (d, p) => Object.keys(d).filter(k => k.startsWith(p)).reduce((n, k) => n + d[k], 0);
	{ const kinds = { loco: LOCOS, car: CARS, ship: SHIPS, plane: PLANES }, bad = FEATS.filter(f => { const [a, m] = f.pic.split(':'); return m === undefined ? !(hasScene(a) || SITES[a.replace('site-', '')]) : !kinds[a]?.[m]; }); ok('feats: exactly a hundred', FEATS.length === 100 && [0, 1, 2, 3].every(t => FEATS.filter(f => f.tier === t).length === 25)); ok(`feats: every picture exists ${bad.map(f => f.pic)}`, !bad.length); ok('feats: names and pictures differ', new Set(FEATS.map(f => f.name)).size === 100 && new Set(FEATS.map(f => f.pic)).size === 100); ok('feats: texts are whole', FEATS.every(f => f.text && !/undefined|NaN/.test(f.text))); ok('feats: cargo names are right', FEATS.every(f => !f.key.startsWith('c.') || CARGO[f.key.slice(2)])); }
	const start = (opts = {}) => { const s = grown(new Sim(7, { ...REAL, ...easy, ...opts }), 0); s.money = 60000; const a = s.sites.find(q => q.kind === 'coalmine'), b = s.sites.find(q => q.kind === 'power'); return [s, connect(s, a, b).map(q => q.id)]; };
	{ // один гравець
		const [s, ids] = start(), t = s.act(0, 'train', [0, 4, ids]); run2(s, 240); const d = s.myDeeds(); ok('feats: own cargo is counted', d['c.coal'] > 0 && sum(d, 'c.') === s.total && d['by.train'] === s.total); ok('feats: coins and trips', d.sum === Math.round(t.earned) && d.trips > 0 && d.far > 0 && d.best > 0 && d['buy.train'] === 1 && d.rail > 5);
		const again = Sim.load(s.save()); ok('feats: kept in the save', JSON.stringify(again.deeds) === JSON.stringify(s.deeds)); const old = JSON.parse(s.save()); delete old.deeds; const w = Sim.load(JSON.stringify(old)); ok('feats: an old island counts its cargo', w.deeds['c.coal'] === s.total && Sim.load(w.save()).save() === w.save());
		const b = readBook(''), got = collect(b, 'a', s), t1 = JSON.stringify(totals(b)); ok('feats: the first ones are awarded', got.some(f => f.name === 'Перший рейс') && got.some(f => f.name === 'Машиніст')); ok('feats: counting twice adds nothing', !collect(b, 'a', again).length && JSON.stringify(totals(b)) === t1 && !collect(b, 'a', w).length && JSON.stringify(totals(b)) === t1);
		const c = readBook(''); collect(c, 'b', s); const m = readBook(mergeBooks(JSON.stringify(b), JSON.stringify(c))), m2 = readBook(mergeBooks(JSON.stringify(m), JSON.stringify(b))); ok('feats: two devices join', totals(m)['c.coal'] === 2 * s.total && totals(m2)['c.coal'] === 2 * s.total && totals(m).isles === (s.total >= 100 ? 2 : 0)); ok('feats: a broken book is empty', !Object.keys(readBook('{"x').got).length && mergeBooks('', '') === '{"isles":{},"got":{}}');
		const many = readBook(''); for (let i = 0; i < 90; i++) collect(many, 'i' + i, s); ok('feats: the book does not grow forever', Object.keys(many.isles).length === 60 && totals(many)['c.coal'] === 90 * s.total && !collect(many, 'i0', s).length && totals(many)['c.coal'] === 90 * s.total);
		const free = new Sim(7, { ...easy, mode: 'y' }), e = readBook(''); free.deeds.sum = 1e9; ok('feats: creative does not count', !collect(e, 'f', free).length && !Object.keys(e.isles).length); const rich = readBook(''); for (const f of FEATS) if (f.key !== 'all') rich.isles[f.i] = { [f.key]: f.need }; for (let i = 0; i < 6; i++) rich.isles['l' + i] = { 'c.pax': 200, land: LANDS[i], eco: Object.keys(ECO)[i], team: 1 }; rich.isles.z = Object.fromEntries(Object.keys(CARGO).map(c => ['c.' + c, 3000])); award(rich); ok(`feats: all can be earned (${Object.keys(rich.got).length})`, Object.keys(rich.got).length === 100);
	}
	{ // спільна гра: чуже не зараховується
		const [s, ids] = start(); s.startTeam('a', 'Анна'); s.joinTeam('b', 'Богдан'); let all = [s, Sim.load(s.save())]; all.forEach((q, i) => { q.me = i; q.unseat(); }); const act = (p, n, ...a) => all.map(q => q.act(p, n, a))[0]; act(1, 'train', 0, 4, ids); for (const q of all) run2(q, 240);
		const [A, B] = s.team.players.map(q => q.stat.deeds || {}), x = readBook(''), y = readBook(''); collect(x, 'r', all[0]); collect(y, 'r', all[1]); ok('feats team: only the owner gets the cargo', B['c.coal'] === s.total && s.total > 0 && !A['c.coal'] && !A.sum && B.sum > 0); ok('feats team: books are personal', totals(y).team === s.total && totals(x).team === 0 && totals(y).fleet === 1 && !totals(x).fleet && Object.keys(y.got).length > 0 && !x.got[0] && !x.got[4]); ok('feats team: islands stay equal', all[0].save() === all[1].save());
		act(1, 'paint', s.routes[0].id, '#ff5a4e'); ok('feats team: commands go to who gave them', B.names === 1 && !A.names); for (const q of all) { grown(q, 1); run2(q, 1); } ok('feats team: a new era counts for the crew', s.era.n === 1 && B.era === 1 && B.ep === 0 && all[0].save() === all[1].save());
	}
	return out;
}

/** Розміри вантажних станцій, кілька колій разом, вагони за довжиною платформи, міські будівлі й стилі епох. */
export async function sizes() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), easy = { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y', fuel: 'norm', plan: 'y' }, go = (s, sec) => { for (let i = 0; i < sec * 20; i++) s.step(0.05); };
	const same = (n, s) => { const w = Sim.load(s.save()); ok(n + ': save opens the same', w.save() === s.save()); for (const q of [s, w]) go(q, 20); ok(n + ': goes on the same', w.save() === s.save()); }, find = (s, f) => { for (let c = 0; c < s.H.length; c++) if (!f(c).why) return c; return -1; };
	{ const need = ['look', 'list', 'rail', 'station', 'signal', 'dwarf', 'way', 'shed', 'train', 'road', 'halt', 'dock', 'depot', 'light', 'car', 'port', 'ship', 'airport', 'plane', 'town', 'line', 'dozer', 'clear', 'fell', 'level', 'up', 'down', 'fill', 'street', 'street1', 'street2', ...POLES.map((_, i) => 'line' + i), ...RAILS.map((_, i) => 'rail' + i), ...ROADS.map((_, i) => 'road' + i), ...DOCKS.map((_, i) => 'dock' + i), ...Array.from({ length: 30 }, (_, i) => `home${i % 3}-${i / 3 | 0}`)], bad = need.filter(k => !hasScene('ui-' + k) || !(scenery('ui-' + k).attributes.position.count > 0)); ok(`menu: every button has a picture ${bad}`, !bad.length); }
	{ // аеропорти різного розміру: ніхто нікого не зачіпає, шлях без стрибків
		for (const [len, strips, planes] of [[8, 1, 6], [10, 2, 10], [12, 3, 14], [6, 3, 7]]) {
			const s = field(), t1 = s.town(0, 12, 26), t2 = s.town(1, 48, 46); t1.level = t2.level = 3; const a = s.act(0, 'airport', [id(14, 32), 2, len, strips]), b = s.act(0, 'airport', [id(46, 40), 0, len, strips]);
			if (!a || !b) { ok(`air ${len}x${strips}: is built`, false); continue; } ok(`air ${len}x${strips}: takes its land`, a.cells.length === len * [3, 5, 8][strips - 1] && new Set(a.cells).size === a.cells.length && a.cells.every(c => s.haltAt[c] === a.id));
			for (let i = 0; i < planes; i++) s.buyPlane([0, 2][i % 2], [a.id, b.id]); let jump = 0, clash = 0, trips = 0, same = true; const was = new Map(), leg = new Map(), hit = new Set();
			for (let i = 0; i < 9000; i++) {
				s.step(0.05); const down = [];
				for (const t of s.planes) { if (t.state === 'depot') continue; const p = s.pose(t), q = was.get(t.id); was.set(t.id, p); if (q) jump = Math.max(jump, Math.hypot(p.x - q.x, p.z - q.z)); if (leg.has(t.id) && leg.get(t.id) !== t.next) trips++; leg.set(t.id, t.next); if (!p.air) down.push([p, t]); }
				for (let x = 0; x < down.length; x++) for (let y = 0; y < x; y++) if (Math.hypot(down[x][0].x - down[y][0].x, down[x][0].z - down[y][0].z) < 0.6) { clash++; hit.add(s.flightState(down[x][1]).slice(0, 14) + '/' + s.flightState(down[y][1]).slice(0, 14)); }
				if (i % 1500 === 700) { const w = Sim.load(s.save()), text = w.save(), v = Sim.load(text); if (v.save() !== text) same = false; for (let j = 0; j < 200; j++) { w.step(0.05); v.step(0.05); } if (v.save() !== w.save()) same = false; }
			}
			ok(`air ${len}x${strips}: ${planes} planes, trips ${trips}, touching ${clash} ${[...hit]}, jump ${jump.toFixed(2)}`, trips > planes * 3 && !clash && jump < 0.7 && same);
			if (strips > 1) ok(`air ${len}x${strips}: nobody is stuck`, s.planes.every(t => t.stuck < 200));
		}
		const s = field(); ok('air: strange sizes become usual', s.planAirport(id(30, 30), 0, 99, 77).len === 6 && s.planAirport(id(30, 30), 0, 99, 77).strips === 3); ok('air: bigger costs more', s.planAirport(id(30, 30), 0, 12, 2).cost > s.planAirport(id(30, 30), 0, 6, 1).cost);
	}
	{ // опори: кожен вид має власний крок
		for (let k = 0; k < POLES.length; k++) {
			const s = field(), a = id(6, 50), b = id(54, 50), cells = s.act(0, 'line', [a, b, k]), far = cells && cells.slice(1).map((c, i) => Math.hypot(cx(c) - cx(cells[i]), cz(c) - cz(cells[i])));
			ok(`poles ${k}: the step is ${POLES[k].span}`, cells && Math.max(...far) <= POLES[k].span + 1 && cells.length === Math.ceil(48 / POLES[k].span) + 1); const text = s.save(), w = Sim.load(text); ok(`poles ${k}: save opens the same`, w.save() === text && cells.every(c => (w.poles.get(c).kind || 0) === k));
		}
	}
	{ // міські вулиці
		for (const seed of [3, 7, 11]) {
			const s = grown(new Sim(seed, easy), 2); s.money = 90000; const t = s.sites.filter(q => q.kind === 'town'); let best = null;
			for (const q of t) for (const c of q.cells) if (s.road[c]) for (let d = 0; d < 4; d++) { let e = c; for (let i = 0; i < 7 && e >= 0; i++) e = s.next(e, d); if (e < 0) continue; const p = s.planStreet(c, e, 1); if (!p.why && (!best || p.room > best.p.room)) best = { q, c, e, p }; }
			if (!best) { ok(`street ${seed}: a place is found`, false); continue; } const { q, c, e, p } = best, had = s.money, homes = q.homes.length;
			ok(`street ${seed}: is built`, !!s.act(0, 'street', [c, e, 1]) && had - s.money === p.cost && p.fresh.every(k => s.siteAt[k] === q.id && s.road[k] && s.roadKind[k] === 1)); same('street ' + seed, s);
			const spots = q.homes.length; for (let i = 0; i < 6; i++) s.addHouse(q); ok(`street ${seed}: houses stand along it`, q.homes.length === spots + 6 && q.homes.slice(-Math.min(6, p.room - 1)).every(h => [0, 1, 2, 3].some(d => p.fresh.includes(s.next(h, d))))); s.recount(q); s.promote(q);
			const w = Sim.load(s.save()); ok(`street ${seed}: the town keeps it`, w.save() === s.save() && w.sites[q.id].added.length === p.fresh.length); const end = p.fresh[p.fresh.length - 1]; ok(`street ${seed}: can be taken away`, s.act(0, 'raze', [end]) && s.siteAt[end] < 0 && !s.road[end]); same(`street ${seed} cut`, s);
			const old = q.cells.find(k => s.road[k] && !s.addedAt(k)); ok(`street ${seed}: old streets stay`, !s.act(0, 'raze', [old]) && !!s.road[old]);
		}
	}
	{ // вантажні станції
		const s = grown(new Sim(7, easy), 2); s.money = 90000; const made = [0, 1, 2].map(k => { const c = find(s, q => s.planDock(q, 0, 0, k)), had = s.money, p = s.planDock(c, 0, 0, k), h = s.act(0, 'dock', [c, 0, 0, k]); return { h, k, paid: had - s.money, p }; });
		ok('docks: three sizes are built', made.every(q => q.h && (q.h.size || 0) === q.k)); ok('docks: the price is as shown', made.every(q => q.paid === q.p.cost)); ok('docks: bigger ones take more land', made.every(q => s.landOf(q.h).length === 2 + q.k * 2 && s.landOf(q.h).every(c => s.haltAt[c] === q.h.id)));
		same('docks', s); const big = made[2].h.id, all = s.landOf(s.stop(big)); ok('docks: razed as a whole', !!s.act(0, 'raze', [all[all.length - 1]]) && all.every(c => !s.haltAt[c])); ok('docks: an unknown size is the small one', !s.act(0, 'dock', [find(s, q => s.planDock(q, 0, 0, 0)), 0, 0, 9]).size);
	}
	{ // колії й вагони
		const s = grown(new Sim(7, easy), 2); s.money = 90000; const c = find(s, q => s.planTracks(q, 0, 5, 0, 4)), st = s.act(0, 'station', [c, 0, 5, 0, 4]); ok('tracks: four at once', st?.tracks.length === 4 && st.tracks.every(t => t.length === 5) && s.stations.length === 1); ok('tracks: too many are refused', !s.act(0, 'station', [find(s, q => s.planTracks(q, 0, 3, 0, 1)), 0, 3, 0, 99]));
		ok('wagons: longer tracks hold more', LENGTHS.every((n, i) => !i || wagonsAt(n) > wagonsAt(LENGTHS[i - 1]))); same('tracks', s);
		const w = grown(new Sim(7, easy), 2); w.money = 90000; const ids = connect(w, w.sites.find(q => q.kind === 'coalmine'), w.sites.find(q => q.kind === 'power')).map(q => q.id), top = w.fit(ids), t = w.act(0, 'train', [0, 99, ids]); ok('wagons: no more than the platform holds', t && t.cars.length <= top); for (let i = 0; i < 20; i++) w.act(0, 'wagon', [t.id]); ok('wagons: none are added past the platform', t.cars.length <= Math.min(top, LOCOS[0].max));
		let bad = 0, stops = 0; for (let i = 0; i < 4000; i++) { w.step(0.05); if (t.state === 'load') stops++; } ok('wagons: the train still runs', stops > 0 && w.total > 0); while (w.act(0, 'unhook', [t.id])) bad++; ok('wagons: unhooked down to one', bad > 0 && t.cars.length === 1);
	}
	{ // міські будівлі
		const s = new Sim(7, { ...easy, mode: 'y' }), t = s.sites.find(q => q.kind === 'town'), kinds = Object.keys(CULTURE), top = kinds.filter(k => CULTURE[k].level > t.level), near = k => { for (const c of s.H.keys()) if (s.townNear(c) === t && !s.planCivic(c, k).why) return c; return -1; };
		ok('culture: ten kinds', kinds.length === 10); ok('culture: big ones wait for a big town', top.length > 5 && top.every(k => near(k) < 0)); for (let i = 0; i < 6; i++) s.act(0, 'boom', [t.id]); const built = kinds.filter(k => { const c = near(k); return c >= 0 && s.act(0, 'civic', [c, k, 0]); });
		ok(`culture: all are built in a big town (${built.length})`, built.length === kinds.filter(k => CULTURE[k].level <= t.level).length && built.length > 7); ok('culture: one of each', kinds.every(k => near(k) < 0)); ok('culture: it helps', s.perk(t, 'pax') > 0 && s.perk(t, 'grow') > 0 && s.perk(t, 'pay') > 0); same('culture', s);
	}
	{ // декорації
		const s = new Sim(7, easy), t = s.sites.find(q => q.kind === 'town'), kinds = Object.keys(DECOR), near = k => { for (const c of s.H.keys()) if (s.townNear(c) === t && !s.planCivic(c, k).why) return c; return -1; }; s.money = 90000;
		const put = k => { const c = near(k); return c >= 0 && s.act(0, 'civic', [c, k, 0]); }, first = put('fountain'); ok('decor: stands in the smallest town, as many as you like', !!first && kinds.every(put) && !!put('fountain') && t.civic.length === kinds.length + 2);
		ok('decor: only for beauty', s.perk(t, 'pax') === 0 && s.civicUpkeep() === 0); const raze = s.planRaze(first.cell); ok(`decor: cheap to clear (${raze?.cost})`, raze && !raze.why && raze.cost < 50); same('decor', s);
	}
	const { homesOf, cultureHouse } = await import('./js/homes.js'), tris = [], one = g => { const p = g.attributes.position; tris.push(p.count / 3); return p.count > 0 && [...p.array].every(Number.isFinite); };
	ok('homes: a style for every age', ERAS.every((_, n) => { const k = homesOf(n); return [...k.low, ...k.flat, ...k.tower, k.hall].every(one) && k.low.length > 2; })); ok('homes: city buildings have models', Object.keys({ ...CULTURE, ...DECOR }).every(k => one(cultureHouse(k)))); ok(`homes: light enough (${Math.max(...tris)})`, Math.max(...tris) < 3500); return out;
}

/** Скасування: після нього острів такий самий, як до дії. В одного гравця зі знімка, у спільній грі та на дуже великому острові зі стрічки. */
export async function undos() {
	const { Trail } = await import('./js/undo.js'), out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'undo: ' + n), easy = { rules: 'easy', spin: 'y', back: 'y', shed: 'y', era: 'n', fuel: 'norm', plan: 'y', land: 'flat' };
	const face = s => { const d = JSON.parse(s.save()); delete d.nextId; delete d.deeds; for (const q of d.team?.players || []) if (q) { delete q.tape; delete q.stat.deeds; } if (d.deed) delete d.deed; delete d.routes; delete d.sums; for (const k of ['rail', 'road', 'railKind', 'roadKind', 'soil']) { const l = []; for (let i = 0; i < d[k].length; i += 2) l.push(d[k][i] + ':' + d[k][i + 1]); d[k] = l.sort(); } d.cut.sort(); return JSON.stringify(d); };
	/** Ряд дій, які можна скасувати одну за одною. */
	const works = (s, act) => {
		const list = [], go = (name, ...a) => { const was = face(s), got = act(name, a); list.push([name, was, got]); return got; };
		let mine = null; for (const a of s.sites) if (a.kind === 'coalmine' && !mine) for (const b of partners(s, a, 'coal', true, 3)) if (!mine) { const p = spot(s, a, b), q = p && spot(s, b, a); if (p && q) mine = [a, b, p, q]; }
		const [a, b, p, q] = mine; s.money = 4e5; const P = go('station', p[0], p[1], 3, 0, 1), Q = go('station', q[0], q[1], 3, 0, 1); go('station', s.next(P.cells[1], p[1] ? 2 : 1), p[1], 3, 0, 1);
		let win = null; for (const e of [P.cells[0], P.cells[2]]) for (const f of [Q.cells[0], Q.cells[2]]) { const r = s.planRail(e, f); if (r && (!win || r.cost < win[2])) win = [e, f, r.cost, r.cells]; } go('rail', win[0], win[1], 0);
		const line = win[3].filter(c => !s.stationAt[c]); let yard = null; for (const c of line) for (let d = 0; d < 4 && !yard; d++) { const k = s.next(c, d); if (k >= 0) { const r = s.planShed(k, (d + 2) & 3); if (!r.why && r.linked) yard = [k, r.dir]; } } go('shed', ...yard);
		go('train', 0, 2, [P.id, Q.id]); const mid5 = line.find(c => !s.planSignal(c, 'mast').why); if (mid5 !== undefined) { go('signal', mid5, 'mast'); go('signal', mid5, 'mast'); }
		const t = s.sites.find(k => k.kind === 'town'), free = t.homes.length && [...Array(49).keys()].map(i => id(t.x + i % 7 - 3, t.z + (i / 7 | 0) - 3)).find(c => !s.planCivic(c, 'home', 0).why); if (free !== undefined && free) go('civic', free, 'home', 0);
		let field = -1; for (let z = 6; z < N - 6 && field < 0; z++) for (let x = 6; x < Math.min(N, 200) - 12; x++) { const r = s.planRoad(id(x, z), id(x + 8, z), 0); if (r && r.cells.length === 9 && r.cells.every(c => !s.busy(c) && s.H[c] > 0.4 && s.H[c + N] > 0.4 && !s.busy(c + N))) { field = id(x, z); break; } }
		go('road', field, field + 8, 0); go('halt', field + 3, 1, 0); go('depot', field + 1 + N, 0); go('raze', field + 7); go('soil', 'fell', field + 4 * N, 5, 0, []); go('line', field + 2 * N, field + 2 * N + 6, 0); return list;
	};
	{ // один гравець
		const trail = new Trail(); let s = new Sim(7, easy); const list = works(s, (n, a) => { trail.before(s, n); const g = s.act(0, n, a); if (!g) trail.spare(); return g; }); const good = list.filter(q => q[2]); ok(`solo: ${good.length} of ${list.length} actions worked`, good.length >= 12);
		for (const [n, was] of good.reverse()) { const q = trail.back(s); s = q.sim; ok(`solo ${n}`, q.name === n && face(s) === was); } ok('solo: nothing left', trail.next(s) === '');
		const a = new Sim(9, easy), tr = new Trail(); tr.before(a, 'soil', 'g1'); ok('one stroke is one step', !tr.before(a, 'soil', 'g1') && tr.before(a, 'soil', 'g2') && tr.list.length === 2); for (let i = 0; i < 200; i++) a.step(0.05); const b = tr.back(a).sim; ok('time goes on', Math.abs(b.time - a.time) < 0.01); for (let i = 0; i < 7000; i++) a.step(0.05); ok('old steps expire', tr.next(a) === '');
		{ // те саме частинами: гра не завмирає, а острів виходить той самий
			const one = new Sim(9, easy), t1 = new Trail(), t2 = new Trail(); t1.before(one, 'soil'); t2.before(one, 'soil'); for (let i = 0; i < 1200; i++) one.step(0.05); const p = t1.start(one); let parts = 1; while (p.run(1) < 1) parts++; ok(`catching up in parts (${parts})`, parts > 1 && p.sim.save() === t2.back(one).sim.save());
		}
		{ const s = new Sim(9, { ...easy, era: 'y' }), m = s.sites.find(k => k.kind === 'coalmine'), was = s.power(m); s.era.n = 4; ok('later eras produce more', Math.abs(s.power(m) / was - 1.6) < 1e-9); }
	}
	for (const [who, make] of [['team', () => { const s = new Sim(7, easy); s.startTeam('a', 'Анна', {}); s.joinTeam('b', 'Борис'); return s; }], ['alone on a giant', () => { const s = new Sim(7, easy); s.taped = true; return s; }]]) {
		const s = make(), p = s.team ? 1 : 0, twin = s.team && Sim.load(s.save()), acts = [], seen = [], both = (n, a) => { acts.push([n, a]); return s.act(p, n, a); }; let bad = 0; if (twin) twin.money = 4e5; s.money = 4e5;
		const back = s.act.bind(s); s.act = (q, n, a) => { const was = face(s), got = back(q, n, a); if (got && n !== 'undo') { const now = face(s), r = back(q, 'undo', []); if (r) { if (face(s) !== was) { bad++; seen.push(n); } const again = back(q, n, a); if (!again) { bad++; seen.push(n + ' again'); } return again; } if (!r && n !== 'raze') { bad++; seen.push(n + ' refused'); } if (now !== face(s) && !r) { bad++; seen.push(n + ' changed'); } } return got; };
		const list = works(s, both); ok(`${who}: every action can be undone ${seen.join(', ')}`, !bad); ok(`${who}: ${list.filter(q => q[2]).length} actions`, list.filter(q => q[2]).length >= 12); ok(`${who}: tape is short`, s.tapeOf(p).length <= 5); ok(`${who}: opens again`, Sim.load(s.save()).time === s.time);
	}
	return out;
}

/** Навчання: на різних островах його можна пройти до перших грошей лише кнопкою «Зробити за мене». */
export async function lessons() {
	const { makeLesson } = await import('./js/lesson.js'), out = [];
	for (const [size, land] of [['s', 'm'], ['m', 'm'], ['m', 'peaks'], ['m', 'isles'], ['l', 'lakes'], ['l', 'volcano'], ['250', 'm']]) for (const seed of [3, 11, 29, 42]) for (const shed of ['y', 'n']) {
		const s = new Sim(seed, { rules: 'easy', spin: 'n', back: 'n', shed, era: 'y', fuel: 'norm', plan: 'y', size, land, ...(seed % 2 && shed === 'y' ? { works: 'g' } : {}) }), name = `lesson ${size} ${land} ${seed} depot ${shed}`; let rev = 0, saved = null;
		const L = makeLesson({ btn: () => '', esc: t => t, sim: () => s, rev: () => rev, run: (n, a, f) => { rev++; const g = s.act(0, n, a); if (f) f(g); return g; }, look: () => ({ x: 48, z: 48 }), fly() {}, moved: () => true, save: q => { saved = q; } });
		if (!L.start()) { out.push(`FAIL  ${name}: no route`); continue; } const start = s.money; L.next(); let stuck = ''; for (let i = 0; i < 9 && L.step < L.count() - 2; i++) { const was = L.step; L.html(); L.marks(); if (!L.go()) { stuck = `step ${was}`; break; } L.tick(); if (L.step === was) { stuck = `no tick ${was}`; break; } }
		const left = s.money; for (let i = 0; i < 20000 && L.step < L.count() - 1; i++) { s.step(0.05); L.tick(); } if (L.step < L.count() - 1 && !stuck) stuck = 'no money';
		if (!stuck) { L.back(); if (!L.had) stuck = 'back'; else L.next(); L.next(); if (L.on || saved) stuck = 'finish'; } out.push(`${stuck ? 'FAIL' : 'ok'}  ${name} ${stuck} spent ${Math.round(start - left)}`);
	} return out;
}

/** Проблеми у спільній грі: кожному лише його власні. */
export function owners() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), s = Object.assign(new Sim(7), { nextCall: 1e9 }); s.money = 1e5;
	const [a, b] = connect(s, s.sites[0], s.sites[1]), t = s.buyTrain(0, 3, [a.id, b.id]); s.startTeam('a', 'Анна', { touch: 'all' }); s.joinTeam('b', 'Богдан'); s.me = 1; s.unseat();
	const heard = []; s.listen = (e, d, w) => { if (w) heard.push([e, s.holder(w)]); }; t.own = 1; for (let i = 0; i < 200; i++) s.step(0.05); 
	t.state = 'depot'; delete t.home; t.stuck = 90; ok('owners: train trouble belongs to its owner', s.problems(1).some(p => p.who.includes(t.id)) && !s.problems(0).some(p => p.who.length)); t.own = 0; ok('owners: and moves with the owner', s.problems(0).some(p => p.who.includes(t.id)) && !s.problems(1).some(p => p.who.length));
	ok('owners: without a player number everything is listed', s.problems().some(p => p.who.includes(t.id))); t.own = 1; t.state = 'run'; s.loseTrain(t); ok('owners: the loss is told to the owner', heard.length === 1 && heard[0][1] === 1);
	const town = s.sites.find(q => q.kind === 'town' && ![a, b].some(k => s.serves(k).includes(q))); s.calls.push({ id: 9001, kind: 'fire', site: town.id, cell: town.homes[0], age: 5, unit: 0 }); const fire = p => s.problems(p).some(q => q.key === 'call:9001');
	ok('owners: a strange town bothers nobody', fire(-1) && !fire(0) && !fire(1)); town.civic.push({ id: 9002, kind: 'park', cell: town.homes[0], side: 0, own: 1 }); ok('owners: a fire bothers whoever built in the town', fire(1) && !fire(0)); town.civic.pop();
	const old = Object.assign(new Sim(7), { nextCall: 1e9 }); old.calls.push({ id: 9001, kind: 'fire', site: old.sites.find(q => q.kind === 'town').id, cell: 0, age: 5, unit: 0 }); ok('owners: alone the player sees every call', old.problems(-1).some(q => q.key === 'call:9001')); return out;
}

/** Опори лінії електропередач не стоять у воді. */
export function pylons() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), sea = (from, to) => { const s = Object.assign(new Sim(7), { nextCall: 1e9 }); s.money = 1e6; s.H.fill(0.5); s.H0.fill(0.5); s.siteAt.fill(-1); s.road.fill(0); s.tree.fill(0); s.sites.forEach(q => { q.cells = []; }); for (let z = 0; z < N; z++) for (let x = from; x <= to; x++) s.H[id(x, z)] = s.H0[id(x, z)] = -1; return s; };
	for (let k = 0; k < POLES.length; k++) {
		const s = sea(28, 38), l = s.act(0, 'line', [id(8, 30), id(56, 30), k]), far = l ? l.slice(1).map((c, i) => Math.hypot(cx(c) - cx(l[i]), cz(c) - cz(l[i]))) : []; ok(`pylons ${k}: cross water without standing in it`, l && l.every(c => s.ashore(c)) && l.every((c, i) => !i || s.poles.get(c).to.includes(l[i - 1]))); ok(`pylons ${k}: one long wire`, far.filter(d => d > POLES[k].span + 3).length <= 1);
		ok(`pylons ${k}: not into the sea`, /воду/.test(s.planLine(id(8, 40), id(33, 40), k).why)); const text = s.save(); ok(`pylons ${k}: save opens the same`, Sim.load(text).save() === text); new Sim(7);
	}
	ok('pylons: a wide sea needs taller ones', !!sea(12, 45).planLine(id(8, 30), id(56, 30), 0).why && !sea(12, 45).planLine(id(8, 30), id(56, 30), 3).why);
	{ const s = sea(28, 38), chain = [20, 24, 28, 32, 36, 40, 44].map(x => id(x, 30)); chain.forEach((c, i) => s.poles.set(c, { own: 0, to: [chain[i - 1], chain[i + 1]].filter(e => e !== undefined) })); const d = JSON.parse(s.save()), was = Sim.prototype.drain; let n = 0; Sim.prototype.drain = function () { n++; }; try { Sim.load(JSON.stringify(d)); const a = n; delete d.dry; Sim.load(JSON.stringify(d)); ok('pylons: only islands from older versions are cleaned', a === 0 && n === 1); } finally { Sim.prototype.drain = was; s.wake(); }
		s.drain(); ok('pylons: old ones leave the water', s.poles.size < 7 && [...s.poles.keys()].every(c => s.ashore(c))); const seen = new Set([chain[0]]); for (const c of seen) for (const e of s.poles.get(c).to) seen.add(e); ok('pylons: and stay connected', seen.has(chain[6]) && seen.size === s.poles.size); }
	return out;
}

/** Надлишок на ринку й сувора економіка. */
/** Аеропорт рівний разом зі смужкою довкола, і старий теж. */
export function pads() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n); let built = 0, ring = 0, old = 0, same = true;
	for (let seed = 1; seed <= 12; seed++) {
		const s = Object.assign(new Sim(seed, { ...REAL, fuel: 'norm' }), { nextCall: 1e9 }); s.money = 1e6; let p = null, at = 0;
		for (let c = 0; c < N * N; c += 7) { const q = s.planAirport(c, 0); if (!q.why && q.ring.some(([k, h]) => s.H[k] - h > 0.15)) { p = q; at = c; break; } } if (!p) continue;
		const was = p.ring.map(([k]) => [k, s.H[k]]), st = s.buildAirport(at, 0); built++; ring += p.ring.every(([k, h]) => Math.abs(s.H[k] - h) < 0.001) && st.cells.every(k => Math.abs(s.H[k] - p.level) < 0.001);
		same &&= Sim.load(s.save()).save() === s.save(); for (const [k, h] of was) s.H[k] = h; delete st.flat; const o = Sim.load(s.save()); old += p.ring.every(([k, h]) => Math.abs(o.H[k] - h) < 0.011);
	}
	ok(`pads: airports on slopes: ${built}`, built > 3); ok('pads: level with the strip around', ring === built); ok('pads: old airports are levelled once', old === built); ok('pads: saves stay equal', same); return out;
}
const EASY6 = { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'n', fuel: 'hard', plan: 'n' };
export function glut() {
	const easy = EASY6, out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), make = eco => { const s = Object.assign(new Sim(21, { ...easy, size: 'm', eco }), { nextCall: 1e9 }); s.money = 1e5; return s; };
	const s = make('hard'), town = s.sites.find(q => q.kind === 'town'), room = s.buysOf(town, 'pax'); s.sate(town, 'pax', room); ok('glut: full price up to the limit', s.fresh(town, 'pax') === 1);
	s.sate(town, 'pax', room); ok('glut: twice as much halves the price', Math.abs(s.fresh(town, 'pax') - 0.5) < 0.01); ok('glut: other cargo keeps its price', s.fresh(town, 'food') === 1); s.sate(town, 'pax', room * 9); ok('glut: never below the floor', s.fresh(town, 'pax') === s.eco.low);
	const text = s.save(), b = Sim.load(text); ok('glut: saved with the island', b.fresh(b.sites[town.id], 'pax') === s.eco.low); for (let i = 0; i < 12000; i++) s.step(0.05); ok('glut: goes away with time', s.fresh(town, 'pax') > 0.9);
	const c = make('calm'), t2 = c.sites.find(q => q.kind === 'town'); c.sate(t2, 'pax', 9999); ok('glut: none in the calm economy', c.fresh(t2, 'pax') === 1); const n = make('norm'), t3 = n.sites.find(q => q.kind === 'town'); n.sate(t3, 'pax', 9999); ok('glut: mild in the usual economy', n.fresh(t3, 'pax') === 0.7);
	s.act(0, 'fuel', ['norm']); s.act(0, 'fuel', ['free']); ok('hard: fuel cannot be made free', s.opts.fuel === 'norm'); s.act(0, 'fuel', ['hard']); ok('hard: other prices can be chosen', s.opts.fuel === 'hard');
	const old = JSON.parse(text); for (const q of old.sites) delete q.glut; ok('glut: old islands open', Sim.load(JSON.stringify(old)).fresh(s.sites[town.id], 'pax') > 0);
	const d = make('hard'); d.money = -1000; for (let i = 0; i < 20 * MONTH * 12; i++) d.step(0.05); ok('hard: debt grows', d.money < -1300); return out;
}
/** Вкладка «Маршрути»: сталий порядок і три покращення. */
export async function routes() {
	const { makeRoutes } = await import('/js/routes.js'), easy = EASY6, out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + n), s = Object.assign(new Sim(21, easy), { nextCall: 1e9 }); s.money = 1e6; s.total = 1e5;
	const coal = s.sites.find(q => q.kind === 'coalmine'), power = s.sites.find(q => q.kind === 'power'), towns = s.sites.filter(q => q.kind === 'town'), lay = (a, b, k) => { const p = connectRoad(s, a, b, k === 1); if (!p) return null; depotBy(s, p[0].cells[0]); return s.buyCar(k, p.map(q => q.id)); };
	const x = lay(coal, power, 1), y = lay(towns[0], towns[1], 0); ok('ways: two routes are ready', !!x && !!y); if (!x || !y) return out; s.duplicate(x); let rev = 0; const prefs = {}, went = [];
	const R = makeRoutes({ bin: (a, n) => `<button data-act="${a}" class="bin5" title="${n}"></button>`, btn: (a, t, c = '', off) => `<button data-act="${a}"${off ? ' disabled' : ''}>${t}</button>`, esc: t => t, fmt: String, signed: String, ic: () => '', chip: () => '', picture: () => '', vista: () => '', prefs, keep() {}, sim: () => s, rev: () => rev, alarm: () => null, sure: () => '', done() {}, run: (n, a, then) => { went.push(n); rev++; const got = s.act(0, n, a); then?.(got); return got; } });
	const order = () => [...R.html().matchAll(/data-act="route (\d+)"/g)].map(m => +m[1]).join(), first = order(); ok('ways: every route has a card', first.split(',').length === 2); s.balance = r => ({ net: r.id === y.route ? 900 : 1, income: 0, fuel: 0, keep: 0, months: 9, bad: false }); ok('ways: money does not move the cards', order() === first);
	R.set('sort:net'); const byNet = order(); ok('ways: by profit on request', byNet.startsWith(String(y.route))); s.balance = r => ({ net: r.id === y.route ? 1 : 900, income: 0, fuel: 0, keep: 0, months: 9, bad: false }); ok('ways: and it stays while the page is open', order() === byNet); R.fresh(); ok('ways: a new look sorts again', order() !== byNet); R.set('sort:age');
	const r = s.route(x.route), type = x.type; R.raise(r.id, 'way'); ok('ways: the road alone', went.join() === 'lift' && x.type === type); went.length = 0; R.raise(r.id, 'ride'); ok('ways: the cars alone', went.join() === 'renew' && s.riders(r).every(t => t.type !== type)); ok('ways: nothing left to improve', R.raise(r.id, 'both') === 0 && !R.html().includes(`uplift ${r.id}"`));
	went.length = 0; R.raise(y.route, 'both'); ok('ways: all at once', went.sort().join() === 'lift,renew'); ok('ways: the plant shows its routes', R.at(coal).includes(`route ${r.id}"`) && R.at(coal).includes('dup ') && !R.at(coal).includes(`route ${y.route}"`)); ok('ways: a quiet plant shows none', R.at({ id: -1 }) === '');
	s.startTeam('a', 'Анна', { touch: 'own' }); s.joinTeam('b', 'Богдан'); s.me = 1; s.unseat(); R.set('who:me'); ok('ways: a friend sees only own routes', order() === ''); R.set('who:all'); ok('ways: or everybody\'s without buttons', order().split(',').length === 2 && !/data-act="(uplift|upride|upboth|dup) /.test(R.html())); return out;
}

/** Дерево розвитку: усі вузли досяжні, завдання посильні, купівля, збереження, старі острови. */
export function tree() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'tree: ' + n), easy = { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'y', fuel: 'norm', plan: 'y' }, run2 = (s, sec) => { for (let i = 0; i < sec * 20; i++) s.step(0.05); }, fresh = (o = {}) => Object.assign(new Sim(21, { ...easy, ...o }), { nextCall: 1e9 });
	const s = fresh(), before = q => { const l = new Set(q.up); for (const k of l) for (const u of nodeOf(k).up) l.add(u); return l; }, makers = c => Object.keys(SITES).filter(k => SITES[k].turn === c || c in SITES[k].make);
	ok('one tree: places do not clash', new Set(NODES.map(q => `${q.x} ${q.y}`)).size === NODES.length && new Set(NODES.map(q => q.tab)).size === 5);
	ok('one root, and every line goes to the right', NODES.filter(q => !q.up.length).map(q => q.id).join() === 'road0' && NODES.every(q => q.up.every(k => nodeOf(k).x < q.x) && NODES.every(p => p.t >= q.t || p.x < q.x)));
	{ // гілки не перетинаються, не лягають одна на одну й не йдуть крізь картки
		const at = new Set(NODES.map(q => `${q.x} ${q.y}`)), H = [], V = [], bad = []; for (const q of NODES.filter(k => k.up.length)) { const p = nodeOf(q.up[0]), g = EARLY.has(q.id) ? p.x + 1 : q.x; for (let x = p.x + 1; x < q.x; x++) if (at.has(`${x} ${x < g ? p.y : q.y}`)) bad.push(q.id); for (let x = p.x + 1; x <= q.x; x++) if (x === g && p.y !== q.y) V.push([x, p.id, Math.min(p.y, q.y), Math.max(p.y, q.y)]); else H.push([x, p.id, x < g ? p.y : q.y]); }
		for (const v of V) { for (const w of V) if (v[0] === w[0] && v[1] !== w[1] && v[2] <= w[3] && w[2] <= v[3]) bad.push(v[1] + w[1]); for (const w of H) if (v[0] === w[0] && v[1] !== w[1] && w[2] >= v[2] && w[2] <= v[3]) bad.push(v[1] + w[1]); } for (const v of H) for (const w of H) if (v[0] === w[0] && v[1] !== w[1] && v[2] === w[2]) bad.push(v[1] + w[1]); ok(`branches never cross ${bad}`, !bad.length); }
	const mixed = NODES.filter(q => q.up.some(k => nodeOf(k).tab !== q.tab)).length; ok(`kinds are mixed (${mixed})`, mixed > 90);
	ok('names differ and links are real', new Set(NODES.map(q => q.id)).size === NODES.length && NODES.every(q => q.up.every(k => nodeOf(k) && nodeOf(k).t <= q.t)));
	const hard = []; for (const q of NODES) { const b = before(q), has = k => !siteNode(k) || b.has(siteNode(k)) || !nodeOf(siteNode(k)).price; for (const c in q.make) if (!makers(c).some(has) && !(q.tab !== 'work' && makers(c).some(k => nodeOf(siteNode(k))?.t <= q.t))) hard.push(q.id + ':' + c); } ok(`every task uses goods one already has ${hard}`, !hard.length);
	const lost = [...LOCOS, ...CARS, ...SHIPS, ...PLANES, ...RAILS, ...ROADS].filter(l => !l.node).map(l => l.name).concat(Object.keys(SITES).filter(k => (SITES[k].age || 0) > 0 && !siteNode(k))); ok(`everything belongs to a node ${lost}`, !lost.length); ok('everything later has a price', NODES.every(q => q.price > 0 || q.t === 0));
	ok('only trucks and buses at first', s.opened(CARS[0]) && s.opened(CARS[1]) && !s.opened(CARS[2]) && !LOCOS.some(l => s.opened(l)) && !SHIPS.some(l => s.opened(l)) && !PLANES.some(l => s.opened(l)) && !RAILS.some(l => s.opened(l)) && !s.act(0, 'port', [0, 0]) && !s.act(0, 'airport', [0, 0]));
	ok('railway, then ships, then planes', before(nodeOf('sea0')).has('rail0') && before(nodeOf('air1')).has('sea0') && before(nodeOf('rail0')).has('road0') && Object.values(TOOL_NODE).every(nodeOf));
	{ // дошки → меблі
		const f = nodeOf('furniture'), heard = []; s.listen = (e, d) => heard.push(e + (d?.id || '')); ok('furniture waits for planks', s.stateOf(f) === 'study' && !s.act(0, 'learn', ['furniture'])); const mill = s.sites.find(q => q.kind === 'sawmill'); for (let i = 0; i < 30 && (s.era.made.planks || 0) < 999; i++) { s.deliver(mill, 'wood', 60); run2(s, 12); }
		s.era.made.planks = 999; run2(s, 1); ok('999 planks are not enough', s.stateOf(f) === 'study'); s.era.made.planks = 1000; const m = s.money; run2(s, 1); ok('1000 planks teach furniture', s.stateOf(f) === 'ready' && heard.includes('studyfurniture') && s.money > m); ok('but the factory is still hidden', s.sites.filter(q => q.kind === 'furniture').every(q => q.veil)); s.money = 100; ok('no coins, no furniture', !s.act(0, 'learn', ['furniture']) && s.stateOf(f) === 'ready');
		s.money = 10000; const p = s.priceOf(f); ok('bought', s.act(0, 'learn', ['furniture']) === true && s.money === 10000 - p && s.stateOf(f) === 'have' && s.sites.some(q => q.kind === 'furniture' && !q.veil && q.cells.length) && !s.act(0, 'learn', ['furniture'])); const t = Sim.load(s.save()); ok('saved', t.save() === s.save() && t.knows('furniture') && !t.knows('steel')); run2(s, 20); run2(t, 20); ok('goes on the same', t.save() === s.save()); ok('strange names are refused', !s.act(0, 'learn', ['zzz']) && !s.act(0, 'learn', ['constructor']) && !s.act(0, 'learn', ['space']));
	}
	{ // вивчене, але не куплене, не зупиняє наступного
		const g = fresh(), b = NODES.find(q => q.price && q.up.length === 1 && nodeOf(q.up[0]).price && nodeOf(q.up[0]).up.every(k => g.knows(k))), a = nodeOf(b.up[0]), jobs = g.jobs; g.money = 1e7; ok('the second waits for the first', g.stateOf(b) === 'far');
		g.jobs = q => [['all', '', q === a ? 9 : 0, 9]]; run2(g, 1); ok('the next one is studied before the first is bought', g.stateOf(a) === 'ready' && g.stateOf(b) === 'study'); g.jobs = q => [['all', '', q === a || q === b ? 9 : 0, 9]]; run2(g, 1); g.jobs = jobs;
		ok('but it is bought in turn', g.stateOf(b) === 'wait' && !g.act(0, 'learn', [b.id]) && Sim.load(g.save()).save() === g.save()); ok('then both', g.act(0, 'learn', [a.id]) === true && g.stateOf(b) === 'ready' && g.act(0, 'learn', [b.id]) === true); }
	{ const g = fresh(); grown(g, 9); ok('the whole tree can be bought', NODES.every(q => g.knows(q.id)) && g.era.n === 9 && !g.sites.some(q => q.veil)); }
	{ // завод справді рахує зроблене
		const g = fresh(), mill = g.sites.find(q => q.kind === 'sawmill'); g.deliver(mill, 'wood', 100); run2(g, 60); ok(`the sawmill counts planks (${Math.round(g.era.made.planks || 0)})`, g.era.made.planks > 5); }
	{ // острови до 6.1
		const g = fresh(); grown(g, 2); const d = JSON.parse(g.save()); d.era = { n: 2, done: [0, 3], fund: { coal: 5 } }; d.opts.next = 'buy'; const w = Sim.load(JSON.stringify(d)); ok('an old island keeps what it had', w.era.n === 2 && NODES.every(q => w.knows(q.id) === (q.t <= 2)) && !w.era.fund && w.sites.every(q => q.veil === g.sites[q.id].veil) && Sim.load(w.save()).save() === w.save()); run2(w, 5); ok('and goes on', w.era.n === 2);
	}
	{ // острови 6.1: вузли розділились, а транспорт лишився
		const g = fresh(), d = JSON.parse(g.save()); d.era.tree = ['road1', 'rail0', 'rail1', 'road3']; d.era.done = ['rail2']; const w = Sim.load(JSON.stringify(d)); ok('an island of 6.1 keeps every vehicle', [CARS[2], CARS[3], CARS[6], CARS[7], LOCOS[0], LOCOS[1], LOCOS[3], ROADS[2], RAILS[1]].every(l => w.opened(l)) && !w.opened(CARS[4]) && !w.opened(LOCOS[2]) && w.era.done.includes('elec2') && w.era.tree.every(nodeOf) && Sim.load(w.save()).save() === w.save()); }
	{ const a = fresh({ eco: 'calm' }), b = fresh({ eco: 'hard' }), q = nodeOf('steel'); ok('the economy changes prices', a.priceOf(q) < q.price && b.priceOf(q) > q.price); const c = fresh({ mode: 'y' }); ok('creative has everything', NODES.every(k => c.knows(k.id)) && !c.act(0, 'learn', ['steel'])); }
	{ const a = fresh(); a.startTeam('a', 'Анна', { own: 'y' }); a.joinTeam('b', 'Богдан'); a.era.done.push('steel'); const twin = Sim.load(a.save()); for (const g of [a, twin]) { g.purseOf(1).money = 9000; g.act(1, 'learn', ['steel']); } ok('in a team the buyer pays and all get it', a.knows('steel') && a.purseOf(1).money === 9000 - a.priceOf(nodeOf('steel')) && a.purseOf(0).money > 0 && a.save() === twin.save()); }
	return out;
}

/** Редагування зупинок маршруту, поки транспорт у дорозі. */
/** Рівна ділянка для вантажівок: дорога на 22 клітинки вздовж осі ax, дві вантажні станції, депо й, за бажання, автобуси. */
export function yardField(size, trucks, bus = 0, dirs = [0, 0], ax = 1) {
	const s = new Sim(7, { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'n', fuel: 'norm' }), x0 = 20, z0 = 30; Object.assign(s, { nextCall: 1e9, money: 1e8, total: 1e6 }); const C = (u, v = 0) => (ax ? id(x0 + u, z0 + v) : id(z0 + v, x0 + u));
	for (let v = -5; v <= 5; v++) for (let u = -2; u < 24; u++) { const c = C(u, v); s.H[c] = 0.4; s.siteAt[c] = -1; s.road[c] = 0; s.tree[c] = 0; } s.buildRoad(C(0), C(21), 1);
	const side = d => (ax ? d : 3 - d), a = s.buildDock(C(5), side(dirs[0]), 1, size), b = s.buildDock(C(16), side(dirs[1]), 1, size), dep = s.buildDepot(C(11, 1), ax ? 0 : 3) || s.buildDepot(C(11, 1), ax ? 2 : 1), m = s.sites.find(q => q.kind === 'coalmine'), p = s.sites.find(q => q.kind === 'power');
	s.fake = q => { const old = Object.getPrototypeOf(q).serves; q.serves = st => (st.id === a.id ? [q.sites[s.sites.indexOf(m)]] : st.id === b.id ? [q.sites[s.sites.indexOf(p)]] : old.call(q, st)); return q; }; if (!a || !b || !dep) return { s, a, b, dep }; s.fake(s); dep.lvl = 3;
	for (let i = 0; i < trucks; i++) s.buyCar(1, [a.id, b.id]); const h = bus ? [s.buildHalt(C(9), ax, 1), s.buildHalt(C(13), ax, 1)] : null; for (let i = 0; i < bus; i++) s.buyCar(0, h.map(q => q.id)); return { s, a, b, dep, m, p, h, C };
}
/** Вантажівки вантажаться в гаражах, дорога вільна, а того, хто стоїть, об'їжджають. */
export function yards() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'yards: ' + n), twin = q => q.s.fake(Object.assign(Sim.load(q.s.save()), { fake: q.s.fake }));
	const watch = (q, sec, each) => { const r = { hit: 0, road: 0, over: 0, head: 0, still: 0, jump: 0, full: 0 }, last = new Map(), was = new Set(), s = q.s; for (let i = 0; i < sec * 20; i++) {
		q.m.stock.coal = 150; s.step(0.05); const on = s.cars.filter(t => t.state !== 'depot' && t.path && !s.indoors(t)).map(t => [t, ...s.at(t.path, t.s)]); each?.(i);
		for (const [t, x, z] of on) { if (t.type === 1 && t.state === 'load') r.road++; const w = last.get(t.id); if (w && Math.hypot(w[0] - x, w[1] - z) > 0.3) r.jump++; last.set(t.id, [x, z]); r.still = Math.max(r.still, t.still || 0); }
		for (const t of s.cars) { if (s.indoors(t) || t.state === 'depot') last.delete(t.id); if (t.over && !was.has(t.id)) { was.add(t.id); r.over++; } else if (!t.over) was.delete(t.id); }
		for (let a = 0; a < on.length; a++) for (let b = 0; b < a; b++) if (Math.hypot(on[a][1] - on[b][1], on[a][2] - on[b][2]) < 0.14 && ![on[a][0], on[b][0]].some(t => t.path.yard < 3 && t.s < 1.2 && t.type)) r.hit++; // щойно з депо можуть виїхати впритул
		for (const st of [q.a, q.b]) { const [n, m] = s.bays(st); if (n > m) r.full++; } } return r; };
	for (const [size, n, dirs, ax] of [[0, 8, [0, 0], 1], [0, 8, [0, 2], 0], [1, 12, [2, 0], 1], [2, 16, [2, 2], 0], [2, 16, [0, 2], 1]]) {
		const q = yardField(size, n, 0, dirs, ax), name = `size ${size}, ${n} trucks, sides ${dirs}, axis ${ax}`; if (!q.m) { ok(name + ': built', false); continue; } ok(`${name}: ${q.s.gatesOf(q.a).length} garages`, q.s.gatesOf(q.a).length === size + 1 && q.s.cars.length === n);
		const r = watch(q, 240), done = q.s.done.coal || 0; ok(`${name}: nobody loads on the road ${JSON.stringify(r)}`, !r.road && !r.hit && !r.jump && !r.full); ok(`${name}: the road moves, longest wait ${r.still.toFixed(1)} s, delivered ${done}`, r.still < 25 && done > 60 * n && q.s.cars.every(t => t.earned > 0));
	}
	{ // збереження посеред заїзду, виїзду й обгону
		const q = yardField(1, 8, 4, [0, 2]), seen = { in: 0, out: 0, inside: 0, over: 0 }; let same = true; watch(q, 200, i => { const t = q.s.cars.find(t => t.path && t.state !== 'depot' && ((t.path.yard & 2 && t.s > t.path.in) || (t.path.yard & 1 && t.s < t.path.out) || t.over)); if (!t || i % 97) return; seen[t.over ? 'over' : q.s.indoors(t) ? 'inside' : t.path.yard & 1 && t.s < t.path.out ? 'out' : 'in']++; const a = twin(q), b = twin(q); same &&= a.save() === q.s.save(); for (let k = 0; k < 60; k++) { a.step(0.05); b.step(0.05); } same &&= a.save() === b.save(); });
		ok(`saves in the middle of a turn ${JSON.stringify(seen)}`, same); const a = twin(q); for (let k = 0; k < 600; k++) { a.step(0.05); q.s.step(0.05); } ok('loaded island goes on the same way', a.save() === q.s.save());
	}
	{ const q = yardField(0, 5, 3, [0, 2]), r = watch(q, 300); ok(`standing buses are overtaken ${JSON.stringify(r)}`, r.over > 5 && !r.hit && !r.jump && q.s.cars.every(t => t.earned > 0 || !t.type)); }
	{ // зустрічна зайнята: чекаємо; вільна: об'їжджаємо
		const q = yardField(0, 1, 1, [0, 2]), s = q.s, [t, bus] = s.cars, pass = s.overtake; let over = null, wait = null; for (let i = 0; i < 6000 && !over; i++) { q.m.stock.coal = 150; if (bus.state === 'load') bus.wait = 0.5;
			s.overtake = (c, near) => { if (c !== t || wait !== null || t.path.len - t.s < 5) return pass.call(s, c, near); const h = s.keyAt(t.path, t.s) >> 1 & 3, n = s.next(s.keyAt(t.path, t.s) >> 3, h), l = s.spots.get(n) || s.spots.set(n, []).get(n), was = pass.call(s, c, near); if (was !== 2) return was; s.settleOver(t); l.push([{ id: 9999, v: 1.8, type: 1, state: 'run', path: { yard: 0, states: [] } }, cx(n) + DZ[h] * 0.13, cz(n) - DX[h] * 0.13, -DX[h], -DZ[h], 0]); wait = pass.call(s, c, near); l.pop(); return pass.call(s, c, near); };
			s.step(0.05); if (t.over) over = t.over; } ok(`oncoming lane is taken: waits (${wait}), free: overtakes`, wait === 1 && over?.includes(bus.id));
	}
	{ // команди в будь-яку мить: додому, знову на маршрут, зміна зупинок, продаж
		const q = yardField(1, 8, 0, [2, 0]), s = q.s, r = s.routes.find(r => r.stops.includes(q.a.id)), c = s.buildDock(q.C(1), 0, 1, 0); let k = 1; const w = watch(q, 400, i => { if (i % 31) return; k = (k * 1103515245 + 12345) % 2147483648; const t = s.cars[k % s.cars.length], f = (k >> 8) % 3; if (f === 0) s.act(0, 'home', [t.id]); else if (f === 1) s.act(0, 'restop', [r.id, k >> 12 & 1 ? [q.a.id, q.b.id] : [q.a.id, c.id, q.b.id]]); else t.full = !t.full; });
		ok(`any command at any moment ${JSON.stringify(w)}`, c && !w.full && !w.road && !w.jump && s.cars.every(t => t.state !== 'lost')); for (const t of s.cars) if (!t.home) s.act(0, 'home', [t.id]); for (let i = 0; i < 6000; i++) s.step(0.05); ok('all of them come home', s.cars.every(t => t.state === 'depot'));
		for (const t of [...s.cars]) s.act(0, 'sell', [t.id]); s.step(0.05); ok('empty garage can be removed', s.bays(q.a)[0] === 0 && s.act(0, 'raze', [q.a.cells[0]]) !== false && !s.stop(q.a.id)); }
	return out;
}
/** Рівне поле, два заводи 3 на 3 і дорога між ними. way: side вздовж стіни, head впирається в завод. */
export function worksField(way, n, size = 0, turn = 0, wide = 3) {
	const s = new Sim(7, { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'n', fuel: 'norm', ...(wide < 3 ? { works: 'g' } : {}) }); Object.assign(s, { nextCall: 1e9, money: 1e8, total: 1e6 }); s.H.fill(0.4); s.tree.fill(0); s.road.fill(0); s.rail.fill(0); s.siteAt.fill(-1); for (const q of s.sites) { q.cells = []; q.dead = true; }
	const C = (u, v) => (turn ? id(20 + v, 10 + u) : id(10 + u, 20 + v)), m = s.sites.find(q => q.kind === 'coalmine'), p = s.sites.find(q => q.kind === 'power'), put = (q, u, v) => { q.dead = false; [q.x, q.z] = turn ? [20 + v, 10 + u] : [10 + u, 20 + v]; q.size = wide; delete q.long; for (const c of s.block(q.x, q.z, wide)) s.claim(q, c); if (wide < 3) s.occupyLand(q, q.x, q.z, wide, wide); q.up.store = q.up.quality = size; };
	put(m, 0, 0); put(p, 26, way === 'side' ? 0 : 0); if (way === 'side') { for (const [a, b] of [[C(-2, wide), C(31, wide)]]) s.buildRoad(a, b, 1); } else s.act(0, 'road', [m.cells[wide > 2 ? 4 : 0], p.cells[wide > 2 ? 4 : 0], 1]);
	const g = s.planGate(m), a = g.c !== undefined && s.act(0, 'gate', [g.c, m.id]), h = a && s.planGate(p, a), b = h && h.c !== undefined && s.act(0, 'gate', [h.c, p.id]); if (!b) return { s, m, p, g, h };
	const mid = way === 'side' ? wide : wide > 2 ? 1 : 0; for (let i = 0; i < Math.ceil(n / 8); i++) { s.buildDepot(C(8 + i * 3, mid + 1), turn ? 1 : 0); } s.depots.forEach(d => { d.lvl = 1; }); for (let i = 0; i < n; i++) s.act(0, 'car', [i % 3 ? 1 : 0 + 1, [a.id, b.id]]); return { s, m, p, a, b };
}
/** Поломки, евакуатор, СТО й депо, яке росте. */
export function repair() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'repair: ' + n), same = s => Sim.load(s.save()).save() === s.save(), field = (n = 3) => { const q = worksField('side', n, 0, 0, 2); q.s.wreckAt = 1e9; q.run = (sec, f) => { for (let i = 0; i < sec * 20; i++) { q.m.stock.coal = 200; q.s.step(0.05); if (f?.()) return i / 20; } return -1; }; return q; };
	const smash = (q, kind) => { const { s } = q; let hit = null; q.run(90, () => { for (const t of s.cars) if (t.state === 'run' && t.v > 0.5 && !t.over && !t.home && s.roomy(t)) { s.breakCar(t, kind); hit = t; return true; } }); return hit; };
	{ // депо росте на сусідні клітинки
		const q = field(1), s = q.s, d = s.depots[0]; s.act(0, 'sell', [s.cars[0].id]); const m0 = s.money; delete d.lvl; const wall = c => s.siteAt[c] < 0 && !s.road[c]; ok('empty land around', wall(s.next(d.cell, (d.dir + 1) & 3)));
		ok('a depot grows', !!s.act(0, 'slots', [d.id]) && d.land.length === 1 && s.depotAt[d.land[0][0]] === d.id && !!s.act(0, 'equip', [d.id, 'shop']) && d.shop === 1 && d.land.length === 2 && !!s.act(0, 'equip', [d.id, 'pump']) && d.land.length === 3 && s.money === m0 - 500 - 600 - 500 && same(s));
		while (s.act(0, 'slots', [d.id]) || s.act(0, 'equip', [d.id, 'shop']) || s.act(0, 'equip', [d.id, 'pump'])); ok(`to the end: ${d.lvl} ${d.shop} ${d.pump}, cells ${d.land.length}`, d.lvl === 3 && d.shop === 3 && d.pump === 2 && d.land.length >= 4 && new Set(s.depotLand(d)).size === d.land.length + 1 && same(s));
		ok('no nonsense', !s.act(0, 'equip', [d.id, 'x']) && !s.act(0, 'equip', [99999, 'shop'])); const k = d.land[1][0], land = s.depotLand(d); ok('nothing else is built there', !!s.planDepot(k, 0).why && !s.annexFree(d, k) && [0, 1, 2, 3].every(e => !s.roadFree(k, e))); ok('all goes at once', s.act(0, 'raze', [k]) === true && !s.depots.includes(d) && land.every(c => !s.depotAt[c]) && same(s));
	}
	{ // прокол: водій міняє колесо, інші об'їжджають
		const q = field(5), s = q.s, t = smash(q, 'flat'); ok('a flat tyre', !!t && t.state === 'broken' && same(s)); if (t) { let over = false; const at = q.run(60, () => { over ||= s.cars.some(o => o.over && o.over.includes(t.id)); return t.state === 'run'; }), p = s.at(t.path, t.s); ok(`the driver fixes it in ${at} s`, at > 12 && at < 22 && !t.fix); q.run(30); const r = s.at(t.path, t.s); ok('and drives on', Math.hypot(p[0] - r[0], p[1] - r[1]) > 1 || t.state === 'load'); ok('others drive around', over); }
	}
	{ // двигун без СТО: довго стоїть, майстер на виклик
		const q = field(2), s = q.s, t = smash(q, 'dead'), left = s.money, at = q.run(80, () => t.state === 'run'); ok(`no shop: repaired on the road in ${at} s`, at > 40 && at < 52 && !s.tows.length && s.year.upkeep > 0 && same(s));
	}
	for (const at of ['go', 'back', 'lift', 'home', 'shop']) { // з СТО: евакуатор; збереження посеред кожного кроку дає те саме
		const q = field(3), s = q.s; for (const d of s.depots) s.act(0, 'equip', [d.id, 'shop']); const t = smash(q, 'dead'); if (!t) { ok('breaks', false); continue; } const w = q.run(200, () => (at === 'shop' ? t.fix?.kind === 'shop' && !t.fix.tow : s.tows[0]?.state === at)), z = Sim.load(s.save()); let eq = z.save() === s.save(); for (let i = 0; i < 200; i++) { s.step(0.05); z.step(0.05); } eq &&= z.save() === s.save();
		ok(`tow ${at}: comes in ${w} s, saves stay equal`, w >= 0 && eq); if (at === 'go') { const e = q.run(300, () => !t.fix && t.state === 'run'); ok(`tow: back on the route in ${e} s`, e > 0 && !s.tows.length && t.state !== 'lost'); const c = t.earned; q.run(200); ok('and earns again', t.earned > c); }
		if (at === 'home' || at === 'lift') { s.act(0, 'sell', [t.id]); q.run(120); ok(`sold during ${at}: the tow truck goes home`, !s.tows.length && same(s)); }
	}
	for (const n of [2, 8]) { // де б не зламалася, в обох напрямках: евакуатор доїде, і ніхто не стрибає
		const q = field(n), s = q.s, bad = [], ways = new Set(); let done = 0, jump = 0; for (const d of s.depots) s.act(0, 'equip', [d.id, 'shop']);
		for (let i = 0; i < 12; i++) { q.run(7 + i * 1.3); const t = smash(q, 'dead'); if (!t) continue; const h = t.path.states[s.spotOf(t)[0]] & 3; let was = null, towed = false; const e = q.run(200, () => { const u = s.tows[0], p = u && s.at(u.path, u.s); if (p && was?.id === u.id && Math.hypot(p[0] - was.p[0], p[1] - was.p[1]) > 0.35) jump++; was = u && { id: u.id, p }; towed ||= t.fix?.kind === 'shop'; return !t.fix; }); if (e < 0 || !towed) bad.push([h, e]); else { done++; ways.add(h); } }
		ok(`tow, ${n} trucks: ${done} of 12 in ways ${[...ways]}, missed ${bad.join(' ')}, jumps ${jump}`, done === 12 && ways.size === 2 && !jump && !s.tows.length && same(s));
	}
	{ // дорогу розірвано, поки їде евакуатор
		const q = field(1), s = q.s, d = s.depots[0]; s.act(0, 'equip', [d.id, 'shop']); const t = smash(q, 'dead'); q.run(20, () => s.tows.length); s.act(0, 'raze', [s.next(d.cell, d.dir)]); const e = q.run(120, () => !t.fix); ok(`cut road: repaired anyway in ${e} s`, e > 0 && !s.tows.length && same(s));
	}
	{ // самі ламаються, рідше з СТО; вимикається правилом
		const count = (f, sec = 1500) => { const q = field(6), s = q.s; delete s.wreckAt; f(s); let n = 0; const was = s.breakCar; s.breakCar = function (...a) { n++; return was.apply(this, a); }; for (let i = 0; i < sec * 10; i++) { q.m.stock.coal = 200; s.step(0.1); } return [n, s.cars.filter(t => t.state === 'lost').length]; }, a = count(() => 0), b = count(s => { for (const d of s.depots) d.shop = 3; }), c = count(s => s.act(0, 'rule', ['wreck', 'n']), 400);
		ok(`breakdowns by themselves: ${a}, with a shop ${b}, off ${c}`, a[0] > 1 && b[0] < a[0] && c[0] === 0 && a[1] + b[1] === 0);
	}
	{ // своя заправка здешевлює пальне
		const burnt = lvl => { const q = field(2), s = q.s; for (const d of s.depots) d.pump = lvl; q.run(60); return s.year.fuel; }, a = burnt(0), b = burnt(2); ok(`cheaper fuel: ${a.toFixed(1)} and ${b.toFixed(1)}`, a > 0 && Math.abs(b / a - 0.78) < 0.01);
	}
	return out;
}
/** Поворот заводів правою кнопкою. */
export function turns() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'turns: ' + n), same = s => Sim.load(s.save()).save() === s.save();
	{ // без доріг: повний круг в обидва боки
		const s = new Sim(13, { era: 'y', plan: 'y', size: 's', land: 'm', works: 'g' }), a = s.sites.find(q => q.kind !== 'town' && !q.dead && !q.veil && q.cells.length), t = s.sites.find(q => q.kind === 'town'); s.money = 1e6; const f0 = s.looksTo(a).face, save = s.save(), seen = [];
		ok('fresh island has no faces', !save.includes('"faces"')); for (let i = 0; i < 4; i++) { ok(`step ${i}`, s.act(0, 'turn', [a.id, 1]) === true && same(s)); seen.push(s.looksTo(a).face); } ok('clockwise circle', seen.join() === [1, 2, 3, 4].map(k => (f0 + k) & 3).join());
		s.act(0, 'turn', [a.id, 3]); ok('and back', s.looksTo(a).face === ((f0 + 3) & 3) && Sim.load(s.save()).looksTo(s.sites[a.id]).face === ((f0 + 3) & 3) && s.money === 1e6); ok('towns stay', !s.act(0, 'turn', [t.id, 1]) && !s.act(0, 'turn', [99999, 1]));
	}
	{ // дороги з двох боків: ворота відкриваються з вибраного
		const q = worksField('side', 0, 0, 0, 2), s = q.s, m = q.m; s.act(0, 'raze', [q.a.cells[0]]); s.act(0, 'road', [id(m.x - 2, m.z - 1), id(m.x + 4, m.z - 1), 1]); m.face = 0; ok('new gate opens on the chosen side', s.planGate(m).stop?.side === 2); m.face = 2; ok('and on the other', s.planGate(m).stop?.side === 0); m.face = 1; ok('no road there: any other side', !!s.planGate(m).stop && !s.looksTo(m).stop);
	}
	for (const [way, n, wide] of [['side', 8, 3], ['side', 8, 2], ['head', 8, 3]]) { // ворота з вантажівками
		const q = worksField(way, n, 0, 0, wide), s = q.s, m = q.m, name = `${way} ${wide}, ${n} trucks`; if (!q.b || s.cars.length !== n) { ok(`${name}: field`, false); continue; }
		const note = []; s.listen = (e, d) => { if (e === 'note') note.push(d); }; const run = k => { for (let i = 0; i < k * 20; i++) { m.stock.coal = 200; s.step(0.05); } };
		run(20); const was = JSON.stringify([q.a, m.face]); ok(`${name}: one road, cannot turn`, s.act(0, 'turn', [m.id, 1]) === false && note.length === 1 && JSON.stringify([q.a, m.face]) === was && same(s));
		const x0 = m.x - 2, z0 = m.z - 1, z1 = m.z + wide; if (way === 'side') { for (let x = x0; x < m.x + 9; x++) s.act(0, 'road', [id(x, z0), id(x + 1, z0), 1]); s.act(0, 'road', [id(x0, z1), id(x0, z0), 1]); s.act(0, 'road', [id(m.x + 9, z0), id(m.x + 9, z1), 1]); } else { const e = id(m.x + wide + 1, m.z + 1); s.act(0, 'road', [e, id(m.x + wide + 1, m.z - 1), 1]); s.act(0, 'road', [id(m.x + wide + 1, m.z - 1), id(m.x - 1, m.z - 1), 1]); }
		run(30); let good = true, all = true, jump = 0, max = 0, turned = 0, bad = ''; const id0 = q.a.id, stops = JSON.stringify(s.routes.map(r => r.stops));
		for (let k = 0; k < 24; k++) {
			run(3.35 + k % 5 * 0.45); const out = s.cars.filter(t => t.path && t.state !== 'depot' && !s.indoors(t)).map(t => [t, ...s.at(t.path, t.s)]), side = q.a.side; const got = s.act(0, 'turn', [m.id, k % 3 ? 1 : 3]); turned += got === true && q.a.side !== side; const g = q.a;
			if (!(got && g.id === id0 && s.haltAt[g.cells[0]] === id0 && s.siteAt[g.yard] === m.id && s.halts.filter(h => h.gate === m.id).length === 1 && s.haltAt.reduce((n, v) => n + (v === id0), 0) === 1)) { good = false; bad ||= `gate ${k} ${got}`; } if (!same(s)) { all = false; bad ||= `save ${k}`; }
			for (const [t, x, z] of out) if (t.path && !s.indoors(t)) { const [a, b] = s.at(t.path, t.s), d = Math.hypot(a - x, b - z); max = Math.max(max, d); if (d > 0.35) jump++; } for (const t of s.cars) if (t.state === 'lost') bad ||= `lost ${k}`;
			if (s.bays(g)[0] > s.bays(g)[1]) bad ||= `full ${k}`;
		}
		ok(`${name}: turns ${turned} times, gate and routes stay ${bad}`, good && turned > 20 && !bad && JSON.stringify(s.routes.map(r => r.stops)) === stops); ok(`${name}: saves`, all); ok(`${name}: trucks on the road do not jump, ${jump}, max ${max.toFixed(2)}`, jump <= 2);
		const had = s.done.coal; run(150); ok(`${name}: works after turning, coal ${s.done.coal - had | 0}`, s.done.coal - had > 60 && s.cars.every(t => t.state !== 'lost') && same(s));
	}
	{ // покращення відрізка дороги одним натисканням
		const s = worksField('side', 0, 0, 0, 3).s; for (const c of [...s.halts]) s.act(0, 'raze', [c.cells[0]]); const kinds = () => [...s.roadKind].reduce((n, k, c) => n + (s.road[c] && k === 2), 0); s.road.fill(0); s.roadKind.fill(0); s.siteAt.fill(-1);
		s.act(0, 'road', [id(10, 40), id(30, 40), 0]); s.act(0, 'road', [id(20, 40), id(20, 48), 0]); const p = s.planStretch(id(13, 40), 2), money = s.money; ok(`stretch ends at the crossing, ${p.cells.length}`, p.cells.length === 11 && p.cost === 11 * (ROADS[2].price - ROADS[0].price) && p.cells.includes(id(20, 40)) && p.cells.includes(id(10, 40)));
		s.taped = true; const was = s.save(); ok('one click improves it', s.act(0, 'pave', [id(13, 40), 2]).length === 11 && kinds() === 11 && money - s.money === p.cost && same(s)); ok('worse or same does nothing', !s.planStretch(id(13, 40), 2).cells.length && !s.planStretch(id(13, 40), 1).cells.length && !s.act(0, 'pave', [id(13, 40), 1]) && !s.act(0, 'pave', [-1, 2]) && !s.act(0, 'pave', [id(50, 50), 2]));
		s.act(0, 'undo', []); ok('undo brings the old road and money back', kinds() === 0 && s.money === money); s.act(0, 'pave', [id(20, 45), 2]); ok('side road alone', kinds() === 9); const m = s.money; s.money = 5; ok('no money, no road', !s.act(0, 'pave', [id(25, 40), 2]) && s.money === 5 && kinds() === 9); s.money = m;
		for (const [a, b] of [[[40, 40], [44, 40]], [[44, 40], [44, 44]], [[44, 44], [40, 44]], [[40, 44], [40, 40]]]) s.act(0, 'road', [id(...a), id(...b), 0]); ok(`ring, ${s.planStretch(id(42, 40), 1).cells.length}`, s.planStretch(id(42, 40), 1).cells.length === 16);
	}
	return out;
}
/** Заводи з власними воротами й більша територія. */
export function gates() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'gates: ' + n), same = s => Sim.load(s.save()).save() === s.save();
	for (const [way, n, size, turn] of [['side', 8, 0, 0], ['head', 8, 0, 0], ['side', 16, 2, 1], ['head', 16, 2, 1]]) {
		const q = worksField(way, n, size, turn), s = q.s, name = `${way}, ${n} trucks, store ${size}`; if (!q.b || s.cars.length !== n) { ok(`${name}: built ${s.cars.length} ${q.g?.why} ${q.h?.why}`, false); continue; }
		ok(`${name}: gate drives ${way === 'head' ? 'straight in' : 'in from the side'}`, s.headOn(q.a) === (way === 'head') && s.serves(q.a).length === 1 && s.serves(q.a)[0] === q.m && s.bays(q.a)[1] === 4 * (size + 1));
		const w = new Map(), r = { still: 0, hit: 0, jump: 0, full: 0, road: 0 }, last = new Map(); let mid = true, seen = 0;
		for (let i = 0; i < 240 * 20; i++) { q.m.stock.coal = 200; s.step(0.05); const on = s.cars.filter(t => t.path && t.state !== 'depot' && !s.indoors(t)).map(t => [t, ...s.at(t.path, t.s)]);
			for (const [t, x, z] of on) { const v = t.v < 0.02 && t.state === 'run' ? (w.get(t.id) || 0) + 0.05 : 0; w.set(t.id, v); r.still = Math.max(r.still, v); if (t.state === 'load') r.road++; const l = last.get(t.id); if (l && Math.hypot(l[0] - x, l[1] - z) > 0.4) r.jump++; last.set(t.id, [x, z]); } for (const t of s.cars) if (s.indoors(t) || t.state === 'depot') last.delete(t.id);
			for (let a = 0; a < on.length; a++) for (let b = 0; b < a; b++) if (Math.hypot(on[a][1] - on[b][1], on[a][2] - on[b][2]) < 0.14 && on[a][0].s > 1.2 && on[b][0].s > 1.2) r.hit++; for (const g of [q.a, q.b]) { const [k, m] = s.bays(g); if (k > m) r.full++; }
			if (i % 397 === 0) { seen++; mid &&= same(s); } }
		ok(`${name}: loads inside, no jams ${JSON.stringify(r)}, coal ${s.done.coal | 0}`, !r.road && !r.hit && !r.jump && !r.full && r.still < 32 && s.done.coal > 45 * n && s.cars.every(t => t.earned > 0)); ok(`${name}: saves in ${seen} moments`, mid);
		if (size) continue; ok(`${name}: used works stay`, !s.act(0, 'raze', [q.m.cells[0]]) && !q.m.dead); for (const t of [...s.cars]) s.act(0, 'sell', [t.id]); ok(`${name}: gates go with the works`, s.act(0, 'raze', [q.m.cells[0]]) !== false && q.m.dead && !s.gatesAt(q.m).length && !s.haltAt[q.a.cells[0]] && same(s));
		ok(`${name}: gate alone can be removed`, !!s.act(0, 'raze', [q.b.cells[0]]) && !s.gatesAt(q.p).length && !q.p.dead && s.road[q.b.cells[0]] > 0);
	}
	for (const size of ['s', 'm', 'l', '250']) for (const land of size === '250' ? ['m'] : ['m', 'peaks', 'isles', 'volcano']) { // нові острови
		const make = w => new Sim(13, { era: 'y', plan: 'y', size, land, ...w }), a = make({}), b = make({ works: 'l' }), count = s => s.sites.filter(q => q.kind !== 'town').length, t = s => s.sites.filter(q => q.kind === 'town').length;
		const kinds = new Set(b.sites.map(q => q.kind)), all = Object.keys(SITES).filter(k => !SITES[k].age || SITES[k].age < 1); ok(`new island ${size} ${land}: works ${count(b)} (was ${count(a)}), towns ${t(b)} (${t(a)})`, count(b) >= count(a) * 0.75 && t(b) >= t(a) * 0.7 && b.sites.every(q => q.kind === 'town' || q.size === 3) && all.every(k => kinds.has(k)));
		ok(`new island ${size} ${land}: saved the same`, same(b));
	}
	{ const s = new Sim(13, { era: 'y', plan: 'y', mode: 'y', works: 'l' }); ok(`all eras stand: ${s.sites.length}`, Object.keys(SITES).every(k => s.sites.some(q => q.kind === k && q.cells.length)) && same(s)); }
	{ // спільна гра й скасування
		const q = worksField('side', 0), s = q.s; for (const g of [q.a, q.b]) s.act(0, 'raze', [g.cells[0]]); s.startTeam('a', 'А', {}); s.joinTeam('b', 'Б'); const p = s.planGate(q.m), was = s.money, g = s.act(1, 'gate', [p.c, q.m.id]); ok('team: gate has an owner', g && g.own === 1); ok('team: second click finds the same gate', s.act(0, 'gate', [p.c, q.m.id]) === g); s.team.players[0].tape = []; ok('team: gate is undone', s.act(1, 'undo', []) && !s.gatesAt(q.m).length && Math.abs(s.money - was) < 1); ok('town has no gates', !s.act(0, 'gate', [p.c, s.sites.find(k => k.kind === 'town').id])); }
	{ // міська вулиця доходить до заводу: ворота відкриваються просто на неї
		const s = new Sim(21, { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'n', fuel: 'norm', works: 'g' }); Object.assign(s, { nextCall: 1e9, money: 1e8 }); let hit = null;
		for (const w of s.sites) { if (hit || w.kind === 'town' || w.dead) continue; for (const t of s.sites.filter(q => q.kind === 'town')) { const from = t.cells.find(c => s.road[c]); for (const [c] of s.rimOf(w)) { if (hit || from === undefined) break; const p = s.planStreet(from, c, 1); if (p.why || !p.fresh.includes(c)) continue; const g = Sim.load(s.save()); if (g.act(0, 'street', [from, c, 1]) && g.siteAt[c] === t.id && typeof g.gateSpot(g.sites[w.id], c) !== 'string') hit = { g, w: g.sites[w.id], c, t: t.id }; } } }
		ok('a town street reaches a factory', !!hit); if (hit) { const { g, w, c, t } = hit, p = g.looksTo(w), st = g.act(0, 'gate', [c, w.id]); ok('the factory faces the street', !!p.stop && g.sites[g.siteAt[p.stop.cells[0]]]?.id === t); ok('its gate opens on the street', !!st && g.gatesAt(w).length === 1 && g.siteAt[c] === t && g.road[c] > 0); ok('and is saved', Sim.load(g.save()).save() === g.save()); }
	}
	return out;
}
/** Території, які ростуть із покращеннями. */
export function plots() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'plots: ' + n), same = s => Sim.load(s.save()).save() === s.save(), works = s => s.sites.filter(q => q.kind !== 'town' && !q.dead && q.cells.length);
	const clean = s => works(s).every(q => q.cells.length === q.size * longOf(q) && q.cells.every(c => s.siteAt[c] === q.id && !s.road[c] && !s.rail[c] && Math.abs(s.H[c] - s.H[q.cells[0]]) < 0.5)), full = (s, q) => { for (let i = 0; i < 3; i++) for (const u of s.upgrades(q)) s.upgrade(q, u); };
	for (const k of Object.keys(SITES)) if (k !== 'town') { const l = shapesOf(k); ok(`${k} grows to ${l.at(-1).join('x')}`, l[0].join() === '2,2' && l.every((q, i) => !i || (q[0] >= l[i - 1][0] && q[1] >= l[i - 1][1] && q[0] * q[1] > l[i - 1][0] * l[i - 1][1]))); }
	for (const [size, land, mode] of [['s', 'm'], ['m', 'm', 'y'], ['l', 'peaks', 'y'], ['m', 'isles', 'y'], ['250', 'm']]) {
		const s = new Sim(13, { era: 'y', plan: 'y', size, land, works: 'g', ...(mode ? { mode } : {}) }), name = `new ${size} ${land}`; s.money = 1e9; const l = works(s); ok(`${name}: ${l.length} works start small`, l.length > 5 && l.every(q => q.cells.length === 4) && same(s));
		const H = s.H.slice(), a = l[0], was = new Set(a.cells); s.upgrade(a, s.upgrades(a)[0]); ok(`${name}: first upgrade adds land`, a.cells.length > 4 && [...was].every(c => a.cells.includes(c)) && same(s)); const l2 = l.slice(0, 120); l2.forEach(q => full(s, q));
		const kinds = new Set(l2.map(q => [q.size, longOf(q)].sort().join('x'))); ok(`${name}: ${kinds.size} different sizes ${[...kinds]}`, kinds.size > 3 && clean(s) && same(s)); ok(`${name}: land around stays`, H.every((h, c) => h === s.H[c] || s.siteAt[c] >= 0)); for (let i = 0; i < 400; i++) s.step(0.05); ok(`${name}: goes on`, same(s) && clean(s));
		const one = Sim.load(s.save()), two = Sim.load(s.save()); for (let i = 0; i < 400; i++) { one.step(0.05); two.step(0.05); } ok(`${name}: the same for two players`, one.save() === two.save());
	}
	{ // нова епоха ховає й показує заводи, які вже виросли
		const s = new Sim(5, { era: 'y', plan: 'y', mode: 'y', works: 'g' }); works(s).slice(0, 30).forEach(q => full(s, q)); for (const n of [2, 5, 0, -1]) { s.setAge(n); ok(`creative age ${n}`, clean(s) && same(s)); }
	}
	for (const [seed, o] of [[7, {}], [11, { era: 'y', plan: 'y' }], [29, { era: 'y', plan: 'y', land: 'peaks', size: 'l', works: 'l' }], [5, { era: 'y', plan: 'y', mode: 'y', works: 'l' }], [3, { era: 'y', plan: 'y', size: '250', works: 'l' }], [17, { era: 'y', plan: 'y', works: 'm' }]]) { // старі острови
		const old = new Sim(seed, { rules: 'easy', spin: 'n', back: 'n', shed: 'n', fuel: 'norm', ...o }), name = `old ${seed} ${o.size || 'm'} ${o.works || 'none'}`; old.money = 1e7; const l = works(old); let wide = null; if (o.works === 'm') { wide = l.filter(q => q.size < 3 && old.fits(q.x, q.z, 2) === false && q.id < old.born).slice(0, 4); }
		connectRoad(old, l[0], l[1]); l[2].up.speed = 2; l[2].live = true; const d = JSON.parse(old.save()); if (wide) d.wide = wide.filter(q => q !== l[0] && q !== l[1] && [0, 1, 2].every(i => [0, 1, 2].every(j => { const c = id(q.x + i, q.z + j); return !old.road[c] && (old.siteAt[c] < 0 || old.siteAt[c] === q.id); }))).flatMap(q => [q.id, q.x, q.z]);
		const text = JSON.stringify(d), s = Sim.open(text), n = works(s), tiny = n.filter(q => q.cells.length === 4).length; ok(`${name}: ${tiny} of ${n.length} are small again, roads stay`, tiny > n.length * 0.5 && clean(s) && old.road.every((v, c) => v === s.road[c]) && s.sites[l[0].id].size === old.sites[l[0].id].size && s.sites[l[2].id].cells.length > 4);
		ok(`${name}: saved the same`, same(s) && Sim.open(s.save()).save() === s.save() && Sim.open(text).save() === s.save()); for (let i = 0; i < 100; i++) s.step(0.05); ok(`${name}: goes on`, same(s));
	}
	for (const way of ['side', 'head']) { // завод росте просто під час роботи
		const q = worksField(way, 8, 0, 0, 2), s = q.s; if (!q.b) { ok(`${way}: small works have gates ${q.g?.why} ${q.h?.why}`, false); continue; } let bad = 0, mid = true; const last = new Map();
		for (let i = 0; i < 20 * 240; i++) { q.m.stock.coal = 200; if (i % 500 === 250) { const u = ['speed', 'store', 'quality'][(i / 500 | 0) % 3]; s.act(0, 'up', [q.m.id, u]); if (i < 1500) s.act(0, 'up', [q.p.id, 'quality']); mid &&= same(s); } s.step(0.05);
			for (const t of s.cars) { if (!t.path || t.state === 'depot' || s.indoors(t)) { last.delete(t.id); continue; } const [x, z] = s.at(t.path, t.s), l = last.get(t.id); if (l && Math.hypot(l[0] - x, l[1] - z) > 0.4) bad++; last.set(t.id, [x, z]); } }
		ok(`${way}: grew to ${q.m.size}x${longOf(q.m)} and ${q.p.size}x${longOf(q.p)} with trucks inside, coal ${s.done.coal | 0}`, q.m.cells.length > 9 && q.p.cells.length > 9 && !bad && mid && s.done.coal > 300 && s.gatesAt(q.m).every(g => s.siteAt[g.yard] === q.m.id && s.siteAt[g.cells[0]] < 0) && clean(s) && same(s));
	}
	{ // тісно: завод чекає й росте, щойно звільниться місце
		const q = worksField('side', 1, 0, 0, 2), s = q.s, m = q.m, ring = []; for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const c = id(m.x + a, m.z + b); if (s.siteAt[c] !== m.id && !s.road[c]) ring.push(c); } const h = ring.map(c => s.H[c]); ring.forEach(c => { s.H[c] = 2; }); s.act(0, 'up', [m.id, 'speed']);
		ok('no room: stays small and says so', m.cells.length === 4 && s.nextShape(m)?.[1] === 0 && advice(s, m).some(k => k.key === 'tight')); ring.forEach((c, i) => { s.H[c] = h[i]; }); for (let i = 0; i < 20 * MONTH + 5; i++) s.step(0.05); ok('room appears: grows by itself', m.cells.length > 4 && !advice(s, m).some(k => k.key === 'tight'));
	}
	return out;
}
/** Щоденник заводу та поради. */
export function factory() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'factory: ' + n), same = s => Sim.load(s.save()).save() === s.save(), near = (a, b) => Math.abs(a - b) <= 0.02 * Math.max(1, a, b);
	const { s, m, p, a, b } = worksField('side', 4), keys = q => advice(s, q).map(k => k.key); ok('no book before the first trip', !m.book && !JSON.parse(s.save()).sites.some(q => q.book) && s.pagesOf(m).length === 0 && yearOf(s, m).made === 0);
	ok('works with trucks are not lonely', stateOf(s, m) !== 'idle' && flowsOf(s, m).out.coal?.length === 4 && flowsOf(s, p).got.coal?.length === 4 && !keys(m).includes('lonely')); ok('plant without coal asks for fuel', stateOf(s, p) === 'calm' && keys(p)[0] === 'fuel');
	let income = 0; const earn = s.earn; s.earn = function (n, k) { if (!k) income += n; return earn.call(this, n, k); }; const taken = () => s.cars.reduce((n, t) => n + t.cars[0].n, 0); for (let i = 0; i < 20 * MONTH * 8; i++) s.step(0.05);
	const y = yearOf(s, m), z = yearOf(s, p); ok(`coal out ${y.out | 0} = brought ${z.got | 0} + on the road ${taken() | 0}`, y.out > 40 && Math.abs(y.out - z.got - taken()) < 5); ok(`earned ${y.cash | 0} of ${income}`, near(y.cash, income) && near(z.cash, income)); ok(`made ${y.made | 0}, ${y.months} months`, y.made > 0 && y.months >= 7 && y.months <= 10);
	ok('book is saved the same', same(s) && JSON.parse(s.save()).sites.some(q => q.book?.length === m.book.length)); const w = worth(s, m, 'quality'); ok(`quality pays back in ${w.back.toFixed(1)} years`, w.gain > 0 && w.back > 0 && worth(s, m, 'store').gain === 0);
	const other = Sim.load(s.save()), one = Sim.load(s.save()); for (let i = 0; i < 2000; i++) { other.step(0.05); one.step(0.05); } ok('two players count the same', one.save() === other.save());
	for (const t of [...s.cars]) s.act(0, 'sell', [t.id]); ok('nobody carries: advice tells where to', stateOf(s, m) === 'idle' && keys(m)[0] === 'lonely' && advice(s, m)[0].to === partners(s, m, 'coal', true, 1)[0]);
	for (let i = 0; i < 20 * MONTH * 14; i++) s.step(0.05); ok('a year later the book is not longer than 12 months', m.book.length <= 12 && s.pagesOf(m).length === 12 && yearOf(s, m).out === 0 && s.pagesOf(p).every(r => r.length === 4) && yearOf(s, p).got === 0 && same(s));
	const old = JSON.parse(s.save()); old.sites.forEach(q => { delete q.book; delete q.month; }); const back = Sim.load(JSON.stringify(old)); for (let i = 0; i < 200; i++) back.step(0.05); ok('old islands open without a book', same(back) && back.sites.every(q => !q.book));
	let n = 0; for (const seed of [3, 7, 11]) for (const mode of ['y', undefined]) { const q = new Sim(seed, { era: 'y', plan: 'y', works: seed % 2 && seed > 3 ? 'g' : 'l', ...(mode ? { mode } : {}) }); for (const c of q.sites) if (c.kind !== 'town' && !c.veil && !c.dead && !q.shut(c)) { n++; const l = advice(q, c); if (!stateOf(q, c) || l.some(k => k.price === undefined && k.key === 'grow')) ok(`advice for ${c.kind}`, false); } }
	ok(`advice for ${n} works of every kind`, n > 60); return out;
}
/** Станція між поворотом і світлофором, вантажівки їдуть із трьох боків. */
export function corner(side, n, light = true, size = 0, full = false) {
	const s = new Sim(7, { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'n', fuel: 'norm' }); Object.assign(s, { nextCall: 1e9, money: 1e8, total: 1e6 });
	const C = (u, v) => id(20 + u, 30 + v); for (let v = -13; v <= 13; v++) for (let u = -3; u < 26; u++) { const c = C(u, v); s.H[c] = 0.4; s.siteAt[c] = -1; s.road[c] = s.rail[c] = 0; s.tree[c] = 0; s.haltAt[c] = s.stationAt[c] = 0; }
	const line = l => { for (let i = 1; i < l.length; i++) s.buildRoad(C(...l[i - 1]), C(...l[i]), 1); };
	line([[8, 0], [9, 0], [10, 0], [22, 0]]); line([[8, 0], [8, side ? 10 : -10]]); line([[10, 0], [10, side ? 10 : -10].map((v, i) => i ? -v : v)]);
	const b = s.buildDock(C(9, 0), side, 1, size), v1 = side ? 10 : -10, A = [s.buildDock(C(8, v1 * 0.8), 1, 1, 0), s.buildDock(C(10, -v1 * 0.8), 1, 1, 0), s.buildDock(C(20, 0), 0, 1, 0)], D = [s.buildDepot(C(7, v1 * 0.5), 3) || s.buildDepot(C(7, v1 * 0.5), 1), s.buildDepot(C(11, -v1 * 0.5), 1) || s.buildDepot(C(11, -v1 * 0.5), 3), s.buildDepot(C(15, 1), 0) || s.buildDepot(C(15, 1), 2)]; if (light) s.buildLight(C(10, 0));
	const m = s.sites.find(q => q.kind === 'coalmine'), p = s.sites.find(q => q.kind === 'power'), old = s.serves; s.serves = st => (st.id === b.id ? [p] : A.some(a => a?.id === st.id) ? [m] : old.call(s, st)); D.forEach(d => d && (d.lvl = 3));
	for (let i = 0; i < n; i++) { const t = s.buyCar(1, [A[i % 3].id, b.id]); if (t) t.full = full; } return { s, b, A, D, m, C };
}
/** Затори біля станції на тісному місці й покращення станції там, де вона стоїть. */
export function grows() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'grows: ' + n);
	const drive = (q, sec) => { const { s, m } = q, r = { still: 0, hit: 0 }, w = new Map(), was = s.done.coal || 0; for (let i = 0; i < sec * 20; i++) { m.stock.coal = 200; s.step(0.05); const on = s.cars.filter(t => t.path && t.state !== 'depot' && !s.indoors(t)).map(t => [t, ...s.at(t.path, t.s)]); for (const [t] of on) { const v = t.v < 0.02 && t.state === 'run' ? (w.get(t.id) || 0) + 0.05 : 0; w.set(t.id, v); r.still = Math.max(r.still, v); } for (let a = 0; a < on.length; a++) for (let b = 0; b < a; b++) if (Math.hypot(on[a][1] - on[b][1], on[a][2] - on[b][2]) < 0.14 && on[a][0].s > 1.2 && on[b][0].s > 1.2) r.hit++; } r.done = (s.done.coal || 0) - was; return r; };
	for (const [side, n, light] of [[0, 12, true], [2, 12, true], [0, 18, true], [2, 12, false]]) { const r = drive(corner(side, n, light), 240); ok(`side ${side}, ${n} trucks, ${light ? 'light' : 'no light'}: no jam ${JSON.stringify(r)}`, r.still < 32 && !r.hit && r.done > 600); }
	{ // тісно: гараж росте вгору
		const q = corner(0, 12), s = q.s; drive(q, 60); const money = s.money, stops = s.cars.map(t => t.stops.join()).join('|'), inside = s.bays(q.b), p = s.planGrow(q.b, 1); ok(`no room beside: grows up, bays ${inside}`, !p.why && !p.more.length && p.cost === 240);
		ok('station grows in place', s.act(0, 'dockup', [q.b.id, 1]) === q.b && q.b.size === 1 && s.money === money - 240 && s.bays(q.b)[1] === 8 && s.gatesOf(q.b).length === 1 && s.cars.map(t => t.stops.join()).join('|') === stops); ok('save stays equal', Sim.load(s.save()).save() === s.save());
		ok('not smaller and not the same', !s.act(0, 'dockup', [q.b.id, 1]) && !s.act(0, 'dockup', [q.b.id, 0]) && !s.act(0, 'dockup', [q.b.id, 7]) && !s.act(0, 'dockup', [99999, 2])); const r = drive(q, 200); ok(`works after it ${JSON.stringify(r)}`, !r.hit && r.still < 32 && r.done > 500);
	}
	for (const [ax, dirs] of [[1, [0, 2]], [0, [2, 0]]]) { // просторо: нові гаражі вздовж дороги, вантажівки саме їздять
		const q = yardField(0, 8, 2, dirs, ax), s = q.s; drive(q, 47); const had = q.b.name, a = s.act(0, 'dockup', [q.a.id, 1]); drive(q, 13); const b = s.act(0, 'dockup', [q.b.id, 2]); ok(`axis ${ax}: two and three garages`, a && b && s.gatesOf(q.a).length === 2 && s.gatesOf(q.b).length === 3 && q.b.name === had && s.landOf(q.b).every(c => s.haltAt[c] === q.b.id));
		drive(q, 9); const c = s.act(0, 'dockup', [q.a.id, 2]); ok(`axis ${ax}: medium becomes large`, c && s.gatesOf(q.a).length === 3 && s.bays(q.a)[1] === 12); ok(`axis ${ax}: save stays equal`, Sim.load(s.save()).save() === s.save()); const r = drive(q, 240); ok(`axis ${ax}: works after it ${JSON.stringify(r)}`, r.hit < 3 && r.still < 25 && r.done > 500 && s.cars.every(t => t.state !== 'lost')); }
	{ const q = yardField(0, 0), s = q.s; s.startTeam('a', 'А', { touch: 'own' }); s.joinTeam('b', 'Б'); ok('team: only own station grows', !s.act(1, 'dockup', [q.a.id, 1]) && !q.a.size && s.act(0, 'dockup', [q.a.id, 1]) && q.a.size === 1); s.money = 0; for (const p of s.team.players) if (p) p.purse && (p.purse.money = 0); }
	{ const q = yardField(0, 0), s = q.s; s.money = 5; ok('no money, no growth', !s.act(0, 'dockup', [q.a.id, 2]) && !q.a.size && s.money === 5); }
	return out;
}
export function detour() {
	const out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'detour: ' + n), easy = { rules: 'easy', spin: 'y', back: 'y', shed: 'n', era: 'n', fuel: 'norm' }, fresh = () => Object.assign(new Sim(7, easy), { nextCall: 1e9, money: 1e7, total: 1e6 }), run2 = (s, sec) => { for (let i = 0; i < sec * 20; i++) s.step(0.05); };
	const towns = s => s.sites.filter(q => q.kind === 'town'), twin = s => Sim.load(s.save()), works = (s, t, st, sec = 900) => { const seen = new Set(); for (let i = 0; i < sec * 5 && seen.size < st.length; i++) { for (let k = 0; k < 4; k++) s.step(0.05); if (t.state === 'load') seen.add(t.stops[t.next]); } return st.every(k => seen.has(k)); };
	const round = (name, s, t, a, b, c) => { // додаємо й прибираємо зупинки в різні моменти
		const r = s.route(t.route), notes = []; s.listen = (e, d) => { if (e === 'note') notes.push(d); }; ok(`${name}: refuses nonsense`, !s.act(0, 'restop', [r.id, [a]]) && !s.act(0, 'restop', [r.id, [a, a]]) && !s.act(0, 'restop', [r.id, [a, 99999]]) && !s.act(0, 'restop', [r.id, 'x']) && !s.act(0, 'restop', [777, [a, b]]) && r.stops.join() === [a, b].join());
		{ const q = twin(s), l = q.riders(q.route(r.id)), sum = l.reduce((n, k) => n + q.worth(k), 0), m = q.money, other = q.fleet().length - l.length; ok(`${name}: route goes with its transport, ${sum} back`, l.length > 0 && sum > 0 && q.act(0, 'forget', [r.id]) && !q.route(r.id) && q.fleet().length === other && q.money === m + sum && Sim.load(q.save()).save() === q.save()); }
		let good = true, same = true; for (let i = 0; i < 6; i++) { const full = !(i % 2), got = s.act(0, 'restop', [r.id, full ? [a, c, b] : [a, b]]); good &&= !!got && t.stops.join() === r.stops.join() && t.next < t.stops.length; run2(s, 3 + i * 7); const q = twin(s); same &&= q.save() === s.save(); run2(s, 5); run2(q, 5); same &&= q.save() === s.save(); } ok(`${name}: changes at any moment ${notes.slice(0, 2)}`, good); ok(`${name}: saves stay equal`, same);
		s.act(0, 'restop', [r.id, [a, c, b]]); ok(`${name}: visits the new stop`, works(s, t, [a, b, c]) && t.state !== 'lost'); s.act(0, 'restop', [r.id, [c, b]]); ok(`${name}: forgets the removed one`, works(s, t, [b, c]) && !t.stops.includes(a) && t.state !== 'lost');
	};
	{ const s = fresh(), T = towns(s), ab = connectRoad(s, T[0], T[1]); let c = null; for (const q of T.slice(2)) { const p = s.buildHalt(...haltSpot(s, q, T[0])); if (p && s.buildRoad(ab[0].cells[0], p.cells[0])) { c = p; break; } } depotBy(s, ab[0].cells[0]); const t = c && s.act(0, 'car', [0, [ab[0].id, ab[1].id]]); ok('bus: starts', !!t); if (t) round('bus', s, t, ab[0].id, ab[1].id, c.id); }
	{ const s = fresh(), m = s.sites.find(q => q.kind === 'coalmine'), ab = connect(s, m, s.sites.find(q => q.kind === 'power')); let c = null; for (const q of towns(s)) { const l = spot(s, q, m), p = l && s.act(0, 'station', [l[0], l[1], 4, 0, 1]); if (p) for (const w of [...ab[0].cells.filter((_, i, k) => !i || i === k.length - 1), ...ab[1].cells.filter((_, i, k) => !i || i === k.length - 1)]) for (const e of [p.cells[0], p.cells.at(-1)]) if (!c && s.act(0, 'rail', [w, e, 0]) && s.circuit([ab[0].id, p.id, ab[1].id]) && s.circuit([p.id, ab[1].id])) c = p; if (c) break; } const t = c && s.act(0, 'train', [0, 2, [ab[0].id, ab[1].id]]); ok('train: starts', !!t); if (t) round('train', s, t, ab[0].id, ab[1].id, c.id); }
	for (const kind of ['ship', 'plane']) { const s = fresh(), l = [], tool = kind === 'ship' ? 'port' : 'airport'; for (let k = 0; k < N * N && l.length < 3; k += 5) for (let d = 0; d < 4 && l.length < 3; d++) { if (l.some(p => Math.hypot(cx(p.cells[0]) - cx(k), cz(p.cells[0]) - cz(k)) < 16)) break; const p = tool === 'port' ? s.planPort(k, d) : s.planAirport(k, d); if (p.why) continue; const st = s.act(0, tool, [k, d]); if (st) { if (kind === 'ship' && l.length && s.shipStart([l[0].id, st.id])) { s.act(0, 'raze', [st.cells[0]]); break; } l.push(st); } }
		const t = l.length > 2 && s.act(0, kind, [0, [l[0].id, l[1].id]]); ok(`${kind}: starts`, !!t); if (t) round(kind, s, t, l[0].id, l[1].id, l[2].id); }
	return out;
}

/** Звіти про помилки: що надсилаємо, чого не надсилаємо й скільки разів. */
export async function reports() {
	const { clean, trace, entry, makeLog, browser, about } = await import('./js/health.js'), out = [], ok = (n, v) => out.push((v ? 'ok    ' : 'FAIL  ') + 'reports: ' + n), site = 'https://gospodariuk.github.io/reikograd/js/';
	const chrome = `TypeError: x\n    at draw (${site}main.js:750:42)\n    at loop (${site}main.js:1220:64)`, fox = `draw@${site}main.js:750:42\nloop@${site}main.js:1220:64\n`;
	ok('stack from Chrome', trace(chrome) === 'draw main:750:42\nloop main:1220:64'); ok('stack from Firefox and Safari', trace(fox) === trace(chrome)); ok('extensions are not ours', trace('at x (chrome-extension://abc/inject.js:1:2)') === '');
	const dirty = clean('Bad "Острів Івана" ivan@mail.com https://a.b/?q=1 Іван "half'); ok('no names, mail or addresses', !/Ів|ivan|mail|a\.b|half/.test(dirty) && dirty.startsWith('Bad ')); ok('short', clean('a'.repeat(999)).length === 300);
	ok('browser in one line', browser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36') === 'Chrome 140 Windows' && browser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1') === 'Safari 18 iOS');
	const [a, q] = entry('error', 'no 5', chrome, about()), [b] = entry('error', 'no 77', chrome, {}), [c] = entry('error', 'other', chrome, {}); ok('same trouble, same record', a === b && a !== c && /^[0-9_]{1,9}-[0-9a-z]{7}$/.test(a)); ok('fits the rules', q.m.length < 301 && q.s.length < 1001 && q.c.length < 901 && q.v.length < 10);
	const sent = [], log = makeLog(id => sent.push(id), () => ({})); log('error', 'no 1', chrome); log('error', 'no 2', chrome); log('error', 'alien', 'at x (moz-extension://a/b.js:1:1)'); for (const n of 'abcdefgh') log('error', 'kind ' + n, chrome); ok('each once and five at most', sent.length === 5);
	ok('switched off means silent', !makeLog(id => sent.push(id), () => ({}), () => false)('error', 'x', chrome) && sent.length === 5); return out;
}

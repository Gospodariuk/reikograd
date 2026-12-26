// Дерево розвитку: що з чого відкривається. Кожен вузол має завдання (зробити чи перевезти вантаж, мати транспорт) і ціну.
// Коли завдання виконано, вузол вивчено, а користуватися ним можна лише після купівлі. Методи додаються до класу Sim у кінці sim.js.
// Щоб додати вузол: новий запис у NODES. Усе, що він відкриває, вузол перелічує сам: заводи (sites) і номери моделей та шляхів у їхніх таблицях.
import { SITES, LOCOS, CARS, SHIPS, PLANES, RAILS, ROADS } from './sim.js';
import { ERAS } from './ages.js';

/**
 * tab: вкладка (work заводи, ride транспорт), x і y: місце на ній, t: епоха, якій вузол належить (рахуємо від нуля), up: які вузли мають бути куплені раніше.
 * job: завдання: make {вантаж: скільки зробити або привезти}, all: скільки всього перевезти, own: [вид транспорту, скільки]. icon: вантаж, яким вузол називається.
 */
const work = (id, t, x, y, up, make, price, sites, icon) => ({ id, tab: 'work', t, x, y, up, make, price, sites, icon });
const ride = (id, t, x, y, up, all, own, price, gives, make) => ({ id, tab: 'ride', t, x, y, up, all, own, price, make, sites: [], ...gives });
export const NODES = [
	work('wood', 0, 0, 0, [], null, 0, ['lumber', 'sawmill'], 'wood'),
	work('coal', 0, 0, 2, [], null, 0, ['coalmine', 'power'], 'coal'),
	work('bread', 0, 0, 4, [], null, 0, ['farm', 'bakery'], 'food'),
	work('furniture', 1, 1, 0, ['wood'], { planks: 1000 }, 2500, ['furniture'], 'furniture'),
	work('steel', 1, 1, 2, ['coal'], { coal: 500 }, 2500, ['ironmine', 'steelworks'], 'steel'),
	work('oil', 1, 1, 3, ['coal'], { coal: 800 }, 3000, ['oilwell', 'refinery'], 'fuel'),
	work('toys', 1, 2, 1, ['wood', 'steel'], { planks: 600, steel: 300 }, 3500, ['toyfactory'], 'toys'),
	work('grid', 2, 2, 3, ['steel'], { coal: 1200, steel: 300 }, 4500, []),
	work('copper', 2, 2, 2, ['steel'], { steel: 500 }, 5000, ['coppermine', 'cableworks'], 'cable'),
	work('alu', 2, 3, 3, ['grid'], { steel: 700 }, 6000, ['bauxite', 'smelter'], 'alu'),
	work('tech', 2, 4, 2, ['copper', 'alu'], { cable: 600, alu: 600 }, 9000, ['techworks'], 'tech'),
	work('cement', 3, 3, 1, ['copper'], { coal: 2000, steel: 900 }, 9000, ['quarry', 'cementworks'], 'cement'),
	work('glass', 3, 3, 4, ['oil'], { fuel: 900 }, 9000, ['sandpit', 'glassworks'], 'glass'),
	work('panels', 3, 4, 1, ['cement'], { cement: 700, steel: 1200 }, 12000, ['panelworks'], 'panels'),
	work('gas', 4, 4, 4, ['glass'], { oil: 1500, glass: 500 }, 13000, ['gaswell', 'fertworks'], 'gas'),
	work('plastic', 4, 5, 4, ['gas'], { gas: 900, oil: 1800 }, 15000, ['plasticworks'], 'plastic'),
	work('meds', 4, 6, 4, ['plastic'], { plastic: 700, glass: 900 }, 17000, ['medworks'], 'meds'),
	work('rubber', 5, 6, 3, ['plastic'], { plastic: 900 }, 19000, ['plantation', 'tyreworks'], 'tyres'),
	work('motors', 5, 5, 2, ['tech'], { steel: 1800, alu: 1200 }, 20000, ['motorworks'], 'motors'),
	work('autos', 5, 7, 3, ['rubber', 'motors'], { tyres: 900, motors: 900, glass: 1500 }, 26000, ['autoworks'], 'autos'),
	work('chips', 6, 6, 1, ['motors'], { tech: 900, cable: 1500 }, 25000, ['quartzmine', 'chipworks'], 'chips'),
	work('computers', 6, 7, 0, ['chips', 'plastic'], { chips: 900, plastic: 1500 }, 30000, ['pcworks'], 'computers'),
	work('robots', 6, 7, 1, ['chips'], { chips: 900, motors: 1200 }, 32000, ['robotworks'], 'robots'),
	work('uranium', 7, 8, 2, ['robots'], { robots: 500 }, 36000, ['uraniummine', 'enricher'], 'atomfuel'),
	work('atomplant', 7, 9, 2, ['uranium'], { atomfuel: 700 }, 42000, ['atomplant']),
	work('scanners', 7, 9, 1, ['uranium'], { atomfuel: 900, chips: 1500 }, 45000, ['scanworks'], 'scanners'),
	work('battery', 8, 8, 3, ['autos'], { motors: 1500, autos: 700 }, 48000, ['lithiummine', 'batteryworks'], 'battery'),
	work('ecar', 8, 9, 3, ['battery'], { battery: 1000, motors: 2000 }, 55000, ['ecarworks'], 'ecar'),
	work('solar', 8, 8, 0, ['computers'], { quartz: 1500, glass: 2500 }, 52000, ['solarworks'], 'solar'),
	work('wind', 8, 9, 4, ['battery'], { battery: 800 }, 50000, ['windfarm']),
	work('titan', 9, 10, 1, ['scanners'], { alu: 3000, scanners: 600 }, 70000, ['titanmine', 'alloyworks'], 'alloy'),
	work('sats', 9, 9, 0, ['solar'], { solar: 900, chips: 2500 }, 75000, ['satworks'], 'sats'),
	work('space', 9, 11, 0, ['titan', 'sats'], { alloy: 1000, sats: 800, fuel: 4000 }, 100000, ['spaceport']),

	ride('road0', 0, 0, 0, [], 0, null, 0, { cars: [0, 1], roads: [0, 1] }),
	ride('road1', 1, 1, 0, ['road0'], 600, ['car', 4], 2000, { cars: [2, 3], roads: [2] }),
	ride('road2', 2, 2, 0, ['road1'], 3000, ['car', 8], 6000, { cars: [4, 5] }),
	ride('road3', 3, 3, 0, ['road2'], 8000, ['car', 12], 12000, { cars: [6, 7] }),
	ride('road5', 5, 4, 0, ['road3'], 20000, ['car', 18], 22000, { cars: [8, 9], roads: [3] }),
	ride('road6', 6, 5, 0, ['road5'], 40000, ['car', 25], 34000, { cars: [10, 11] }),
	ride('road8', 8, 6, 0, ['road6'], 80000, ['car', 35], 60000, { cars: [12, 13], roads: [4] }),
	ride('rail0', 0, 1, 1, ['road0'], 300, ['car', 2], 1500, { locos: [0], rails: [0] }),
	ride('rail1', 1, 2, 1, ['rail0'], 1500, ['train', 2], 4000, { locos: [1, 3], rails: [1] }),
	ride('rail2', 2, 3, 1, ['rail1', 'grid'], 5000, ['train', 3], 9000, { locos: [2, 4], rails: [2] }, { steel: 600 }),
	ride('rail3', 3, 4, 1, ['rail2'], 10000, ['train', 5], 14000, { locos: [5] }),
	ride('rail4', 4, 5, 1, ['rail3'], 18000, ['train', 7], 20000, { locos: [6] }),
	ride('rail5', 5, 6, 1, ['rail4'], 28000, ['train', 9], 28000, { locos: [7] }),
	ride('rail6', 6, 7, 1, ['rail5'], 42000, ['train', 11], 40000, { locos: [8], rails: [3] }),
	ride('rail7', 7, 8, 1, ['rail6', 'uranium'], 60000, ['train', 12], 55000, { locos: [9] }, { atomfuel: 400 }),
	ride('rail8', 8, 9, 1, ['rail7'], 85000, ['train', 14], 75000, { locos: [10] }),
	ride('rail9', 9, 10, 1, ['rail8'], 120000, ['train', 16], 110000, { locos: [11], rails: [4] }),
	ride('sea0', 0, 2, 2, ['rail0'], 1000, ['train', 1], 2500, { ships: [0] }),
	ride('sea1', 1, 3, 2, ['sea0'], 3000, ['ship', 1], 5000, { ships: [1] }),
	ride('sea2', 2, 4, 2, ['sea1'], 8000, ['ship', 2], 12000, { ships: [2] }),
	ride('sea4', 4, 5, 2, ['sea2'], 18000, ['ship', 3], 22000, { ships: [3] }),
	ride('sea6', 6, 6, 2, ['sea4'], 40000, ['ship', 4], 40000, { ships: [4] }),
	ride('sea7', 7, 7, 2, ['sea6'], 65000, ['ship', 5], 60000, { ships: [5] }),
	ride('sea9', 9, 8, 2, ['sea7'], 110000, ['ship', 6], 100000, { ships: [6] }),
	ride('air1', 1, 3, 3, ['sea0'], 2000, null, 6000, { planes: [0, 1] }, { pax: 300 }),
	ride('air2', 2, 4, 3, ['air1'], 7000, ['plane', 2], 14000, { planes: [2, 3] }),
	ride('air4', 4, 5, 3, ['air2'], 18000, ['plane', 3], 28000, { planes: [4, 5] }),
	ride('air7', 7, 6, 3, ['air4'], 60000, ['plane', 5], 65000, { planes: [6, 7] }),
	ride('air9', 9, 7, 3, ['air7'], 110000, ['plane', 7], 120000, { planes: [8, 9] }),
];
const BY = Object.fromEntries(NODES.map(q => [q.id, q])), SITE = {}, BASE = NODES.filter(q => !q.price).map(q => q.id), TABLES = { locos: () => LOCOS, cars: () => CARS, ships: () => SHIPS, planes: () => PLANES, rails: () => RAILS, roads: () => ROADS };
/** Вузол за назвою. */
export const nodeOf = id => (Object.hasOwn(BY, id) ? BY[id] : null);
/** Який вузол відкриває завод такого виду. */
export const siteNode = kind => (link(), SITE[kind] || '');
/** Усе, що відкриває вузол q: {locos, cars, ships, planes, rails, roads: [[номер, модель]]}. */
export const givesOf = q => Object.fromEntries(Object.entries(TABLES).map(([k, all]) => [k, (q[k] || []).map(i => [i, all()[i]])]));
let linked = false; /** Один раз записує в таблиці, який вузол що відкриває: під час завантаження файлів таблиць ще немає. */
function link() { if (linked) return; linked = true; for (const q of NODES) { for (const k of q.sites) SITE[k] = q.id; for (const k in TABLES) for (const i of q[k] || []) TABLES[k]()[i].node = q.id; } }
/** Вузол, без якого інструмент не працює. */
export const TOOL_NODE = { rail: 'rail0', station: 'rail0', signal: 'rail0', way: 'rail0', shed: 'rail0', train: 'rail0', port: 'sea0', ship: 'sea0', airport: 'air1', plane: 'air1', line: 'grid' };
const RIDES = { car: 'cars', train: 'trains', ship: 'ships', plane: 'planes' };

export const treeMethods = {
	/** Чи росте на острові дерево: у творчому режимі й на островах без епох усе відкрито інакше. */
	grows() { return !!this.era && !this.free; },
	/** Готує дерево нового або прочитаного острова. До версії 6.1 були епохи: усе, що вони відкрили, вважаємо купленим. */
	plant() {
		link(); if (!this.grows()) return; const e = this.era, old = !e.tree;
		if (old) { e.tree = NODES.filter(q => q.price && q.t <= e.n).map(q => q.id); e.done = []; e.made = Object.fromEntries(Object.entries(this.haul().done).filter(q => turns(q[0]))); delete e.fund; }
		e.tree = e.tree.filter(id => BY[id]); this.known = new Set([...BASE, ...e.tree]); if (old) e.done = NODES.filter(q => !this.known.has(q.id) && this.studied(q)).map(q => q.id);
	},
	/** Перевезене всіма гравцями разом. */
	haul() { return this.team?.own ? this.pooled() : this; },
	/** Чи куплено вузол. */
	knows(id) { return !this.grows() || this.known.has(id); },
	/** Завдання вузла: [[вид, що саме, зроблено, треба]], вид 'make', 'all' або 'own'. */
	jobs(q, all = this.haul()) {
		const out = []; for (const c in q.make) out.push(['make', c, Math.max(0, Math.floor((this.era.made[c] || 0) + (turns(c) ? 0 : all.done[c] || 0))), q.make[c]]);
		if (q.all) out.push(['all', '', Math.floor(all.total), q.all]); if (q.own) out.push(['own', q.own[0], this[RIDES[q.own[0]]].length, q.own[1]]); return out;
	},
	/** Чи виконано завдання вузла, коли все перед ним уже куплено. */
	studied(q, all) { return q.up.every(id => this.known.has(id)) && this.jobs(q, all).every(j => j[2] >= j[3]); },
	/** Стан вузла: 'have' куплено, 'ready' вивчено й можна купити, 'study' завдання триває, 'far' спершу треба купити попередні. */
	stateOf(q) { return this.known.has(q.id) ? 'have' : this.era.done.includes(q.id) ? 'ready' : q.up.every(id => this.known.has(id)) ? 'study' : 'far'; },
	/** Скільки коштує вузол на цьому острові й скільки дають за виконане завдання. */
	priceOf(q) { return Math.round(q.price * (this.eco.study || 1) / 100) * 100; },
	bonusOf(q) { return this.prizeOf(Math.max(150, Math.round(q.price * 0.15 / 50) * 50)); },
	/** Двічі на секунду дивиться, що вже вивчено. */
	stepTree(dt) {
		if (!this.grows() || Math.floor(this.time * 2) === Math.floor((this.time - dt) * 2)) return; const all = this.haul(), e = this.era;
		for (const q of NODES) if (!this.known.has(q.id) && !e.done.includes(q.id) && this.studied(q, all)) { e.done.push(q.id); this.award(Math.max(150, Math.round(q.price * 0.15 / 50) * 50)); for (const d of this.crew()) d.goals = (d.goals || 0) + 1; this.listen('study', q); }
	},
	/** Купує вивчений вузол: відкриває транспорт і ставить на острів заводи. Платить той, хто купує. */
	learn(id) {
		const q = nodeOf(id), e = this.era; if (!q || !this.grows() || this.stateOf(q) !== 'ready' || !this.pay(this.priceOf(q), 'build')) return false;
		e.tree.push(id); this.known.add(id); e.done = e.done.filter(k => k !== id); const fresh = q.t > 2 ? this.spawnAge(q.t, q.sites) : [];
		if (q.sites.length) for (const s of this.sites) if (s.veil && q.sites.includes(s.kind) && this.reveal(s)) fresh.push(s);
		const stage = this.ripen(); this.current.dirty = true; this.listen('learn', { id, fresh, stage, by: this.by }); if (fresh.length) this.listen('rise', fresh); return true;
	},
	/** Нова епоха настає, коли куплено половину її вузлів: міняються вигляд міст і музика. Повертає її номер або 0. */
	ripen() {
		const e = this.era; let up = 0; while (e.n + 1 < ERAS.length) { const l = NODES.filter(q => q.t === e.n + 1); if (l.filter(q => this.known.has(q.id)).length * 2 < l.length) break; e.n++; up = e.n; }
		if (up) for (const d of this.team ? this.team.players.map(q => q?.stat.deeds) : [this.deeds]) if (d) { d.era = Math.max(d.era || 0, e.n); d.ep = 0; } return up;
	},
};
/** Чи роблять вантаж c на заводі, а не видобувають. */
const made = {}, turns = c => (made[c] ??= Object.values(SITES).some(k => k.turn === c));

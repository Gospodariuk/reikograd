// Дерево розвитку: що з чого відкривається. Кожен вузол має завдання (зробити чи перевезти вантаж, мати транспорт) і ціну.
// Коли завдання виконано, вузол вивчено, а користуватися ним можна лише після купівлі. Методи додаються до класу Sim у кінці sim.js.
// Щоб додати вузол: новий запис у NODES. Усе, що він відкриває, вузол перелічує сам: заводи (sites) і номери моделей та шляхів у їхніх таблицях.
import { SITES, LOCOS, CARS, SHIPS, PLANES, RAILS, ROADS } from './sim.js';
import { ERAS } from './ages.js';

/**
 * tab: вид (work заводи, road машини, rail потяги, sea кораблі, air літаки), x і y: стовпець і рядок у спільному дереві (кожна епоха має свої стовпці, і лінії йдуть лише праворуч), t: епоха, якій вузол належить (рахуємо від нуля), up: які вузли мають бути куплені раніше (від першого йде лінія, решту показано значками на картці).
 * job: завдання: make {вантаж: скільки зробити або привезти}, all: скільки всього перевезти, own: [вид транспорту: car, bus, truck, train, ship або plane, скільки]. icon: вантаж, яким вузол називається.
 */
const work = (id, t, x, y, up, make, price, sites, icon) => ({ id, tab: 'work', t, x, y, up, make, price, sites, icon });
const ride = (id, tab, t, x, y, up, all, own, price, gives, make) => ({ id, tab, t, x, y, up, all, own, price, make, sites: [], ...gives });
export const NODES = [
	work('wood', 0, 2, 6, ['road0'], null, 0, ['lumber', 'sawmill'], 'wood'),
	work('coal', 0, 1, 4, ['road0'], null, 0, ['coalmine', 'power'], 'coal'),
	work('bread', 0, 3, 8, ['road0'], null, 0, ['farm', 'bakery'], 'food'),
	work('furniture', 1, 4, 6, ['wood'], { planks: 1000 }, 2500, ['furniture'], 'furniture'),
	work('steel', 1, 4, 2, ['coal'], { coal: 500 }, 2500, ['ironmine', 'steelworks'], 'steel'),
	work('oil', 1, 5, 2, ['steel'], { coal: 800 }, 3000, ['oilwell', 'refinery'], 'fuel'),
	work('toys', 1, 5, 3, ['steel', 'furniture'], { planks: 600, steel: 300 }, 3500, ['toyfactory'], 'toys'),
	work('grid', 2, 8, 3, ['oil'], { coal: 1200, steel: 300 }, 4500, []),
	work('copper', 2, 9, 7, ['truck1', 'steel'], { steel: 500 }, 5000, ['coppermine', 'cableworks'], 'cable'),
	work('alu', 2, 9, 3, ['grid', 'track1'], { steel: 700 }, 6000, ['bauxite', 'smelter'], 'alu'),
	work('tech', 2, 10, 6, ['copper', 'alu'], { cable: 600, alu: 600 }, 9000, ['techworks'], 'tech'),
	work('cement', 3, 12, 6, ['heavy2'], { coal: 2000, steel: 900 }, 9000, ['quarry', 'cementworks'], 'cement'),
	work('glass', 3, 11, 1, ['truck2'], { fuel: 900 }, 9000, ['sandpit', 'glassworks'], 'glass'),
	work('panels', 3, 13, 4, ['cement', 'track2'], { cement: 700, steel: 1200 }, 12000, ['panelworks'], 'panels'),
	work('gas', 4, 14, 7, ['sea3', 'glass'], { oil: 1500, glass: 500 }, 13000, ['gaswell', 'fertworks'], 'gas'),
	work('plastic', 4, 15, 7, ['gas'], { gas: 900, oil: 1800 }, 15000, ['plasticworks'], 'plastic'),
	work('meds', 4, 16, 5, ['sea4', 'plastic'], { plastic: 700, glass: 900 }, 17000, ['medworks'], 'meds'),
	work('rubber', 5, 17, 7, ['plastic', 'sea4'], { plastic: 900 }, 19000, ['plantation', 'tyreworks'], 'tyres'),
	work('motors', 5, 17, 3, ['elec4'], { steel: 1800, alu: 1200 }, 20000, ['motorworks'], 'motors'),
	work('autos', 5, 18, 1, ['motors', 'rubber'], { tyres: 900, motors: 900, glass: 1500 }, 26000, ['autoworks'], 'autos'),
	work('chips', 6, 20, 2, ['motors', 'haul4'], { tech: 900, cable: 1500 }, 25000, ['quartzmine', 'chipworks'], 'chips'),
	work('computers', 6, 21, 4, ['chips'], { chips: 900, plastic: 1500 }, 30000, ['pcworks'], 'computers'),
	work('robots', 6, 21, 2, ['chips', 'autos'], { chips: 900, motors: 1200 }, 32000, ['robotworks'], 'robots'),
	work('uranium', 7, 23, 2, ['robots', 'dies9'], { robots: 500 }, 36000, ['uraniummine', 'enricher'], 'atomfuel'),
	work('atomplant', 7, 24, 6, ['heavy7', 'uranium'], { atomfuel: 700 }, 42000, ['atomplant']),
	work('scanners', 7, 25, 4, ['jet7'], { atomfuel: 900, chips: 1500 }, 45000, ['scanworks'], 'scanners'),
	work('battery', 8, 26, 3, ['scanners'], { motors: 1500, autos: 700 }, 48000, ['lithiummine', 'batteryworks'], 'battery'),
	work('ecar', 8, 28, 1, ['bus8'], { battery: 1000, motors: 2000 }, 55000, ['ecarworks'], 'ecar'),
	work('solar', 8, 26, 7, ['elec7', 'computers'], { quartz: 1500, glass: 2500 }, 52000, ['solarworks'], 'solar'),
	work('wind', 8, 27, 5, ['battery', 'sea7'], { battery: 800 }, 50000, ['windfarm']),
	work('titan', 9, 29, 3, ['heavy8'], { alu: 3000, scanners: 600 }, 70000, ['titanmine', 'alloyworks'], 'alloy'),
	work('sats', 9, 29, 7, ['solar', 'jet8'], { solar: 900, chips: 2500 }, 75000, ['satworks'], 'sats'),
	work('space', 9, 31, 4, ['haul9', 'sats'], { alloy: 1000, sats: 800, fuel: 4000 }, 100000, ['spaceport']),

	ride('road0', 'road', 0, 0, 6, [], 0, null, 0, { cars: [0, 1], roads: [0, 1] }),
	ride('coach1', 'road', 1, 4, 8, ['bread'], 0, ['bus', 1], 700, { cars: [14] }, { pax: 60 }),
	ride('coach2', 'road', 2, 8, 5, ['pave2', 'coach1'], 0, ['bus', 4], 2400, { cars: [15] }, { pax: 900 }),
	ride('coach3', 'road', 3, 12, 2, ['glass', 'coach2'], 0, ['bus', 7], 5000, { cars: [6] }, { pax: 2600 }),
	ride('coach5', 'road', 5, 17, 5, ['meds', 'coach3'], 0, ['bus', 10], 8000, { cars: [8] }, { pax: 6000 }),
	ride('coach5b', 'road', 5, 18, 5, ['coach5', 'motors'], 0, ['bus', 12], 11000, { cars: [18] }, { pax: 9000 }),
	ride('coach7', 'road', 7, 23, 0, ['bus6', 'coach5b'], 0, ['bus', 16], 18000, { cars: [19] }, { pax: 18000 }),
	ride('coach8', 'road', 8, 27, 4, ['battery', 'coach7'], 0, ['bus', 18], 24000, { cars: [12] }, { pax: 26000 }),
	ride('bus1', 'road', 1, 6, 8, ['coach1'], 0, ['bus', 2], 1300, { cars: [2] }, { pax: 200 }),
	ride('bus2', 'road', 2, 8, 8, ['bus1', 'toys'], 0, ['bus', 5], 3200, { cars: [4] }, { pax: 1200 }),
	ride('bus3', 'road', 3, 11, 5, ['tech', 'bus2'], 0, ['bus', 8], 5600, { cars: [16] }, { pax: 3200 }),
	ride('bus4', 'road', 4, 14, 3, ['panels', 'bus3'], 0, ['bus', 9], 7000, { cars: [17] }, { pax: 5000 }),
	ride('bus6', 'road', 6, 22, 0, ['chips'], 0, ['bus', 14], 14000, { cars: [10] }, { pax: 13000 }),
	ride('bus8', 'road', 8, 27, 1, ['battery', 'bus6'], 0, ['bus', 18], 25000, { cars: [20] }, { pax: 28000 }),
	ride('bus9', 'road', 9, 29, 1, ['ecar'], 0, ['bus', 22], 40000, { cars: [21] }, { pax: 38000 }),
	ride('truck1a', 'road', 1, 4, 5, ['wood'], 150, ['truck', 2], 700, { cars: [22] }),
	ride('truck1', 'road', 1, 5, 7, ['furniture', 'truck1a'], 600, ['truck', 3], 1300, { cars: [3] }),
	ride('truck2', 'road', 2, 8, 2, ['oil', 'truck1'], 3000, ['truck', 5], 3300, { cars: [5] }),
	ride('truck4', 'road', 4, 15, 8, ['gas'], 11000, ['truck', 9], 7500, { cars: [26] }),
	ride('truck5', 'road', 5, 18, 7, ['rubber', 'truck4'], 20000, ['truck', 12], 9000, { cars: [9] }),
	ride('truck6', 'road', 6, 20, 7, ['truck5', 'autos'], 38000, ['truck', 16], 14000, { cars: [11] }),
	ride('truck7', 'road', 7, 24, 5, ['heavy7', 'truck6'], 58000, ['truck', 19], 18000, { cars: [28] }),
	ride('truck9', 'road', 9, 30, 2, ['titan', 'truck7'], 110000, ['truck', 26], 42000, { cars: [30] }),
	ride('heavy1', 'road', 1, 6, 6, ['truck1', 'steel'], 900, ['truck', 4], 2000, { cars: [23] }),
	ride('heavy2', 'road', 2, 10, 7, ['copper', 'heavy1'], 4000, ['truck', 6], 4200, { cars: [24] }),
	ride('heavy3', 'road', 3, 13, 6, ['cement'], 8000, ['truck', 8], 5800, { cars: [7] }),
	ride('heavy4', 'road', 4, 14, 4, ['panels', 'heavy3'], 13000, ['truck', 10], 7500, { cars: [25] }),
	ride('heavy5', 'road', 5, 18, 3, ['motors', 'heavy4'], 24000, ['truck', 14], 14000, { cars: [27] }),
	ride('heavy7', 'road', 7, 23, 5, ['robots', 'heavy5'], 62000, ['truck', 20], 24000, { cars: [29] }),
	ride('heavy8', 'road', 8, 28, 3, ['battery', 'heavy7'], 85000, ['truck', 24], 26000, { cars: [13] }),
	ride('pave2', 'road', 1, 5, 5, ['truck1a'], 500, ['car', 4], 1200, { roads: [2] }),
	ride('pave3', 'road', 5, 19, 6, ['truck5', 'pave2'], 16000, ['car', 16], 14000, { roads: [3] }),
	ride('pave4', 'road', 8, 27, 6, ['solar', 'pave3'], 75000, ['car', 32], 40000, { roads: [4] }),
	ride('rail0', 'rail', 0, 2, 4, ['coal'], 300, ['car', 2], 1500, { locos: [0], rails: [0] }),
	ride('steam1', 'rail', 1, 4, 4, ['rail0'], 900, ['train', 1], 1700, { locos: [12] }),
	ride('steam2', 'rail', 1, 5, 4, ['steam1', 'steel'], 1800, ['train', 2], 2500, { locos: [13] }),
	ride('dies1', 'rail', 1, 6, 1, ['oil', 'rail0'], 1000, ['train', 1], 1500, { locos: [14] }),
	ride('dies2', 'rail', 1, 7, 1, ['dies1'], 1500, ['train', 2], 2000, { locos: [1] }),
	ride('dies3', 'rail', 1, 7, 0, ['dies1', 'toys'], 2200, ['train', 2], 3300, { locos: [3] }),
	ride('dies4', 'rail', 2, 8, 0, ['dies3', 'heavy1'], 4200, ['train', 3], 4200, { locos: [16] }),
	ride('dies5', 'rail', 2, 10, 2, ['alu', 'dies4'], 5500, ['train', 4], 5000, { locos: [15] }),
	ride('dies6', 'rail', 3, 11, 2, ['dies5', 'sea2'], 10000, ['train', 5], 7500, { locos: [5] }),
	ride('dies7', 'rail', 4, 15, 4, ['heavy4', 'dies6'], 15000, ['train', 6], 12000, { locos: [17] }),
	ride('dies8', 'rail', 5, 18, 8, ['rubber', 'dies7'], 26000, ['train', 9], 18000, { locos: [18] }),
	ride('dies9', 'rail', 6, 21, 7, ['truck6', 'dies8'], 42000, ['train', 11], 25000, { locos: [19] }),
	ride('track1', 'rail', 1, 5, 1, ['steel', 'rail0'], 1200, ['train', 2], 1800, { rails: [1] }),
	ride('track2', 'rail', 2, 9, 4, ['grid', 'track1'], 4500, ['train', 3], 4500, { rails: [2] }, { steel: 600 }),
	ride('track3', 'rail', 6, 21, 1, ['chips'], 40000, ['train', 10], 20000, { rails: [3] }),
	ride('track4', 'rail', 9, 30, 8, ['sats', 'track3'], 100000, ['train', 15], 50000, { rails: [4] }),
	ride('elec1', 'rail', 2, 10, 8, ['copper', 'track2'], 4500, ['train', 3], 2800, { locos: [20] }),
	ride('elec2', 'rail', 2, 10, 4, ['track2', 'alu'], 5500, ['train', 3], 3800, { locos: [2] }),
	ride('elec3', 'rail', 3, 11, 4, ['elec2', 'tech'], 9000, ['train', 5], 8000, { locos: [22] }),
	ride('elec4', 'rail', 4, 16, 3, ['bus4', 'elec3'], 16000, ['train', 7], 13000, { locos: [23] }),
	ride('elec5', 'rail', 5, 18, 4, ['motors'], 28000, ['train', 9], 16000, { locos: [7] }),
	ride('elec7', 'rail', 7, 25, 6, ['atomplant', 'elec5'], 60000, ['train', 12], 36000, { locos: [25] }),
	ride('fast2', 'rail', 2, 10, 5, ['track2', 'bus2'], 6500, ['train', 4], 8500, { locos: [4] }),
	ride('fast3', 'rail', 3, 12, 1, ['glass', 'fast2'], 9500, ['train', 5], 7000, { locos: [21] }),
	ride('fast5', 'rail', 5, 19, 4, ['elec5', 'fast3'], 27000, ['train', 8], 20000, { locos: [24] }),
	ride('fast6', 'rail', 6, 22, 1, ['track3', 'fast5'], 42000, ['train', 10], 26000, { locos: [8] }, null),
	ride('fast8', 'rail', 8, 26, 6, ['elec7', 'fast6'], 80000, ['train', 13], 58000, { locos: [26] }),
	ride('fast9', 'rail', 9, 31, 8, ['track4', 'fast8'], 120000, ['train', 16], 85000, { locos: [11] }, null),
	ride('new4', 'rail', 4, 15, 6, ['gas', 'dies6'], 18000, ['train', 7], 12000, { locos: [6] }, { gas: 600 }),
	ride('new7', 'rail', 7, 24, 3, ['uranium', 'new4'], 60000, ['train', 12], 36000, { locos: [9] }, { atomfuel: 400 }),
	ride('new8', 'rail', 8, 27, 2, ['battery', 'new7'], 80000, ['train', 13], 44000, { locos: [27] }),
	ride('new8b', 'rail', 8, 28, 2, ['new8', 'solar'], 85000, ['train', 14], 48000, { locos: [10] }),
	ride('sea0', 'sea', 0, 3, 5, ['rail0', 'wood'], 1000, ['train', 1], 2500, { ships: [0] }),
	ride('swift2', 'sea', 2, 9, 8, ['bus2', 'sea1a'], 5000, ['ship', 2], 7000, { ships: [8] }),
	ride('swift3', 'sea', 3, 13, 2, ['coach3', 'swift2'], 9500, ['ship', 3], 14000, { ships: [10] }),
	ride('swift5', 'sea', 5, 17, 8, ['plastic', 'swift3'], 26000, ['ship', 4], 22000, { ships: [12] }),
	ride('swift6', 'sea', 6, 22, 4, ['computers', 'swift5'], 40000, ['ship', 5], 26000, { ships: [4] }),
	ride('sea1a', 'sea', 1, 5, 6, ['furniture', 'sea0'], 2000, ['ship', 1], 3000, { ships: [7] }),
	ride('sea1', 'sea', 1, 6, 0, ['steel', 'sea1a'], 3000, ['ship', 1], 5000, { ships: [1] }),
	ride('sea2', 'sea', 2, 9, 2, ['truck2', 'sea1'], 8000, ['ship', 2], 12000, { ships: [2] }),
	ride('sea3', 'sea', 3, 13, 7, ['cement', 'sea2'], 11000, ['ship', 3], 15000, { ships: [9] }),
	ride('sea4', 'sea', 4, 15, 5, ['gas'], 18000, ['ship', 3], 20000, { ships: [3] }),
	ride('sea5', 'sea', 5, 19, 1, ['autos'], 29000, ['ship', 4], 26000, { ships: [11] }),
	ride('sea7', 'sea', 7, 24, 1, ['uranium', 'sea5'], 65000, ['ship', 5], 45000, { ships: [5] }),
	ride('sea8', 'sea', 8, 27, 8, ['solar', 'sea7'], 85000, ['ship', 6], 62000, { ships: [13] }),
	ride('sea9', 'sea', 9, 30, 3, ['titan', 'sea8'], 110000, ['ship', 7], 85000, { ships: [6] }),
	ride('air1', 'air', 1, 6, 3, ['oil', 'sea0'], 2000, null, 6000, { planes: [0, 1] }, { pax: 300 }),
	ride('jet1', 'air', 1, 7, 3, ['air1', 'bus1'], 4000, ['plane', 1], 7000, { planes: [10] }, { pax: 600 }),
	ride('jet2', 'air', 2, 10, 3, ['alu', 'jet1'], 7000, ['plane', 2], 12000, { planes: [2] }, { pax: 1500 }),
	ride('jet3', 'air', 3, 12, 0, ['glass', 'jet2'], 11000, ['plane', 2], 17000, { planes: [11] }, { pax: 3000 }),
	ride('jet4', 'air', 4, 16, 6, ['plastic', 'jet3'], 18000, ['plane', 3], 22000, { planes: [4] }, { pax: 5000 }),
	ride('jet5', 'air', 5, 17, 6, ['jet4', 'meds'], 28000, ['plane', 4], 32000, { planes: [12] }, { pax: 8000 }),
	ride('jet6', 'air', 6, 22, 5, ['computers', 'jet5'], 42000, ['plane', 5], 42000, { planes: [13] }, { pax: 12000 }),
	ride('jet7', 'air', 7, 24, 4, ['uranium', 'jet6'], 60000, ['plane', 5], 48000, { planes: [6] }, { pax: 18000 }),
	ride('jet8', 'air', 8, 26, 4, ['scanners'], 85000, ['plane', 6], 70000, { planes: [14] }, { pax: 25000 }),
	ride('jet9', 'air', 9, 30, 7, ['sats'], 110000, ['plane', 7], 95000, { planes: [8] }, { pax: 34000 }),
	ride('haul1', 'air', 1, 7, 6, ['heavy1', 'air1'], 4500, ['plane', 1], 7500, { planes: [15] }),
	ride('haul2', 'air', 2, 9, 6, ['haul1', 'truck2'], 7500, ['plane', 2], 13000, { planes: [3] }),
	ride('haul3', 'air', 3, 11, 6, ['tech', 'haul2'], 12000, ['plane', 3], 19000, { planes: [16] }),
	ride('haul4', 'air', 4, 16, 8, ['plastic', 'haul3'], 19000, ['plane', 3], 24000, { planes: [5] }),
	ride('haul6', 'air', 6, 22, 3, ['robots'], 43000, ['plane', 5], 38000, { planes: [17] }),
	ride('haul7', 'air', 7, 24, 2, ['uranium', 'haul6'], 62000, ['plane', 5], 50000, { planes: [7] }),
	ride('haul8', 'air', 8, 28, 4, ['battery', 'haul7'], 86000, ['plane', 6], 74000, { planes: [18] }),
	ride('haul9', 'air', 9, 30, 4, ['titan', 'haul8'], 112000, ['plane', 7], 100000, { planes: [9] }),
];
/** Гілки дерева: до кожного вузла веде одна лінія, від up[0]. Вона повертає перед самим вузлом, а в цих одразу після попереднього: так гілки ніде не перетинаються (див. T.tree). */
export const EARLY = new Set(['bread', 'steel', 'glass', 'chips', 'bus6', 'sea1']);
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
const RIDES = { car: 'cars', bus: 'cars', truck: 'cars', train: 'trains', ship: 'ships', plane: 'planes' };
/** Вузли версії 6.1 відкривали по кілька моделей разом: чим вони стали тепер. */
const SPLIT = { road1: ['bus1', 'truck1', 'pave2'], road2: ['bus2', 'truck2'], road3: ['coach3', 'heavy3'], road5: ['coach5', 'truck5', 'pave3'], road6: ['bus6', 'truck6'], road8: ['coach8', 'heavy8', 'pave4'], rail1: ['dies2', 'dies3', 'track1'], rail2: ['elec2', 'fast2', 'track2'], rail3: ['dies6'], rail4: ['new4'], rail5: ['elec5'], rail6: ['fast6', 'track3'], rail7: ['new7'], rail8: ['new8b'], rail9: ['fast9', 'track4'], sea6: ['swift6'], air2: ['jet2', 'haul2'], air4: ['jet4', 'haul4'], air7: ['jet7', 'haul7'], air9: ['jet9', 'haul9'] };
const split = l => [...new Set(l.flatMap(id => (Object.hasOwn(SPLIT, id) ? SPLIT[id] : [id])))];

export const treeMethods = {
	/** Чи росте на острові дерево: у творчому режимі й на островах без епох усе відкрито інакше. */
	grows() { return !!this.era && !this.free; },
	/** Готує дерево нового або прочитаного острова. До версії 6.1 були епохи: усе, що вони відкрили, вважаємо купленим. */
	plant() {
		link(); if (!this.grows()) return; const e = this.era, old = !e.tree;
		if (old) { e.tree = NODES.filter(q => q.price && q.t <= e.n).map(q => q.id); e.done = []; e.made = Object.fromEntries(Object.entries(this.haul().done).filter(q => turns(q[0]))); delete e.fund; }
		e.tree = split(e.tree).filter(id => nodeOf(id)); e.done = split(e.done).filter(id => nodeOf(id) && !e.tree.includes(id)); this.known = new Set([...BASE, ...e.tree]); if (old) e.done = NODES.filter(q => !this.known.has(q.id) && this.studied(q)).map(q => q.id);
	},
	/** Перевезене всіма гравцями разом. */
	haul() { return this.team?.own ? this.pooled() : this; },
	/** Чи куплено вузол. */
	knows(id) { return !this.grows() || this.known.has(id); },
	/** Завдання вузла: [[вид, що саме, зроблено, треба]], вид 'make', 'all' або 'own'. */
	jobs(q, all = this.haul()) {
		const out = []; for (const c in q.make) out.push(['make', c, Math.max(0, Math.floor((this.era.made[c] || 0) + (turns(c) ? 0 : all.done[c] || 0))), q.make[c]]);
		if (q.all) out.push(['all', '', Math.floor(all.total), q.all]); if (q.own) out.push(['own', q.own[0], this.count5(q.own[0]), q.own[1]]); return out;
	},
	/** Скільки на острові транспорту такого виду. */
	count5(kind) { const l = this[RIDES[kind]]; return kind === 'bus' ? l.filter(t => CARS[t.type].bus).length : kind === 'truck' ? l.filter(t => !CARS[t.type].bus).length : l.length; },
	/** Чи можна вивчати вузол: усе перед ним куплено або хоча б вивчено. Купувати попереднє для цього не треба. */
	reachable(q) { return q.up.every(id => this.known.has(id) || this.era.done.includes(id)); },
	/** Чи виконано завдання вузла, який уже можна вивчати. */
	studied(q, all) { return this.reachable(q) && this.jobs(q, all).every(j => j[2] >= j[3]); },
	/** Стан вузла: 'have' куплено, 'ready' вивчено й можна купити, 'wait' вивчено, та спершу треба купити попередні, 'study' завдання триває, 'far' спершу треба вивчити попередні. */
	stateOf(q) { return this.known.has(q.id) ? 'have' : this.era.done.includes(q.id) ? (q.up.every(id => this.known.has(id)) ? 'ready' : 'wait') : this.reachable(q) ? 'study' : 'far'; },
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
	/** Нова епоха настає, коли куплено третину її вузлів: міняються вигляд міст і музика. Повертає її номер або 0. */
	ripen() {
		const e = this.era; let up = 0; while (e.n + 1 < ERAS.length) { const l = NODES.filter(q => q.t === e.n + 1); if (l.filter(q => this.known.has(q.id)).length * 3 < l.length) break; e.n++; up = e.n; }
		if (up) for (const d of this.team ? this.team.players.map(q => q?.stat.deeds) : [this.deeds]) if (d) { d.era = Math.max(d.era || 0, e.n); d.ep = 0; } return up;
	},
};
/** Чи роблять вантаж c на заводі, а не видобувають. */
const made = {}, turns = c => (made[c] ??= Object.values(SITES).some(k => k.turn === c));

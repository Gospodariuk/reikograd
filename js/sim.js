// Правила гри: світ, колії, потяги, гроші. Без графіки, щоб згодом це міг виконувати сервер.
import { CARS, ROADS, DOCKS, roadMethods } from './roads.js';
import { gateMethods } from './gates.js';
import { factoryMethods } from './factory.js';
import { yardMethods, swerve } from './yard.js';
import { RAILS, RULES, railMethods } from './rails.js';
import { trafficMethods } from './traffic.js';
import { troubleMethods } from './trouble.js';
import { SHIPS, PORT_REACH, seaMethods } from './sea.js';
import { PLANES, AIR_REACH, airMethods } from './air.js';
import { civicKind, cityMethods, DECOR, HOMES } from './city.js';
import { purses, teamMethods } from './team.js';
import { FRESH, worldMethods } from './world.js';
import { townMethods } from './towns.js';
import { ERAS, ageMethods } from './ages.js';
import { treeMethods } from './tree.js';
import { detourMethods } from './detour.js';
import { gridMethods } from './grid.js';
import { ECO, economyMethods } from './economy.js';
import { deedMethods } from './deeds.js';
import { undoMethods } from './undo.js';
import { repairMethods } from './repair.js';
import { Exact } from './exact.js';
export { ECO } from './economy.js';
export { SHIPS } from './sea.js';
export { PLANES, AIR_CARGO } from './air.js';
export { HOMES, CIVIC, CULTURE, DECOR, CALLS, civicKind } from './city.js';
export { LOOKS, LENGTHS, TRACKS, RAILS, wagonsAt, bend, bitsOf, opp8, railPoint } from './rails.js';
export { CARS, ROADS, DOCKS, SLOTS, SLOT_PRICE, ROAD_LANE } from './roads.js'; // інші файли беруть це звідси, щоб порядок завантаження був один

/** Розмір світу в клітинках. Залежить від острова, тому в грі одночасно живе лише один Sim. */
export let N = 64;
export const SIZES = { s: 48, m: 64, l: 96, 100: 100, 250: 250, 500: 500, 1000: 1000, 2500: 2500, 5000: 5000 }; // від сотні острови будує world.js; 10000 просив 3 ГБ пам'яті
/** Рельєф острова. 'm' звичайний: він має лишатися таким, як у версії 1.0. */
export const LANDS = ['m', 'flat', 'peaks', 'lakes', 'volcano', 'isles'];
/** Скільки об'єктів ставимо понад обов'язкові дванадцять: [розмір острова][густота]. */
const EXTRA = { s: { s: 0, m: 2, l: 5 }, m: { s: 0, m: 3, l: 9 }, l: { s: 5, m: 12, l: 24 } };
const POOL = ['town', 'coalmine', 'town', 'farm', 'lumber', 'ironmine', 'town', 'power', 'sawmill', 'bakery', 'coalmine', 'town', 'steelworks', 'toyfactory', 'lumber', 'town', 'farm', 'ironmine', 'coalmine', 'town', 'bakery', 'sawmill', 'town', 'lumber'];
export const ROUTE_COLORS = ['#ff5a4e', '#3f8fd9', '#ffb52e', '#2f9d57', '#8a5cf0', '#ff7aa8', '#17b3b0', '#a8683a', '#3b3f52', '#ffffff'];
export const DECK = 0.34;       // найнижча висота колії (мости над водою)
export const LANE = 0.2;        // відстань смуги від осі колії; рух правосторонній
export const DX = [0, 1, 0, -1, 1, 1, -1, -1], DZ = [-1, 0, 1, 0, -1, 1, 1, -1]; // північ, схід, південь, захід; далі навскісні, лише для колій
export const opp = d => (d + 2) & 3;
export const id = (x, z) => z * N + x;
export const cx = c => c % N, cz = c => (c / N) | 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const CARGO = {
	pax: { name: 'пасажири', color: '#ff7aa8', rate: 0.62 },
	coal: { name: 'вугілля', color: '#3b3f52', rate: 0.56 },
	wood: { name: 'деревина', color: '#a8683a', rate: 0.60 },
	grain: { name: 'зерно', color: '#f2bd2c', rate: 0.60 },
	iron: { name: 'руда', color: '#c65a3c', rate: 0.64 },
	planks: { name: 'дошки', color: '#e8a55c', rate: 0.88 },
	food: { name: 'хліб', color: '#d98a2b', rate: 0.92 },
	steel: { name: 'сталь', color: '#7f97b2', rate: 1.05 },
	toys: { name: 'іграшки', color: '#8a5cf0', rate: 1.8 },
	oil: { name: 'нафта', color: '#4a3a5e', rate: 0.66, mod: true }, // mod: лише на островах з епохами
	fuel: { name: 'пальне', color: '#e0457b', rate: 1.0, mod: true },
	furniture: { name: 'меблі', color: '#b5562f', rate: 1.35, mod: true },
	copper: { name: 'мідна руда', color: '#2fa68c', rate: 0.68, mod: true },
	cable: { name: 'кабель', color: '#ff8a2b', rate: 1.2, mod: true },
	bauxite: { name: 'боксити', color: '#d9825b', rate: 0.68, mod: true },
	alu: { name: 'алюміній', color: '#9fc3dc', rate: 1.25, mod: true },
	tech: { name: 'техніка', color: '#1fa8e0', rate: 2.5, mod: true },
	stone: { name: 'вапняк', color: '#d8cdb4', rate: 0.72, mod: true },
	sand: { name: 'пісок', color: '#ecc766', rate: 0.7, mod: true },
	cement: { name: 'цемент', color: '#9a9fa8', rate: 1.15, mod: true },
	glass: { name: 'скло', color: '#8fdcec', rate: 1.3, mod: true },
	panels: { name: 'панелі', color: '#c8b8a0', rate: 2.6, mod: true },
	gas: { name: 'газ', color: '#35c6c0', rate: 0.78, mod: true },
	fert: { name: 'добрива', color: '#7fb53a', rate: 1.35, mod: true },
	plastic: { name: 'пластик', color: '#ff6fb0', rate: 1.6, mod: true },
	meds: { name: 'ліки', color: '#ef5350', rate: 3, mod: true },
	rubber: { name: 'каучук', color: '#efe6d2', rate: 0.86, mod: true },
	tyres: { name: 'шини', color: '#4a4f63', rate: 1.7, mod: true },
	motors: { name: 'двигуни', color: '#8796ad', rate: 2, mod: true },
	autos: { name: 'автомобілі', color: '#e8483f', rate: 3.8, mod: true },
	quartz: { name: 'кварц', color: '#d6b8f2', rate: 0.9, mod: true },
	chips: { name: 'мікросхеми', color: '#2f9d57', rate: 2.3, mod: true },
	computers: { name: 'комп\'ютери', color: '#5d7cf0', rate: 3.9, mod: true },
	robots: { name: 'роботи', color: '#ffb02e', rate: 4.3, mod: true },
	uranium: { name: 'уранова руда', color: '#8fbf3f', rate: 1.05, mod: true },
	atomfuel: { name: 'ядерне паливо', color: '#c6f03a', rate: 2.6, mod: true },
	scanners: { name: 'томографи', color: '#4fc3c9', rate: 4.8, mod: true },
	lithium: { name: 'літій', color: '#a9e6df', rate: 1.05, mod: true },
	battery: { name: 'акумулятори', color: '#2bb673', rate: 2.4, mod: true },
	ecar: { name: 'електромобілі', color: '#22a7e8', rate: 5, mod: true },
	solar: { name: 'сонячні панелі', color: '#2c4fa8', rate: 3.2, mod: true },
	titan: { name: 'титанова руда', color: '#77728c', rate: 1.15, mod: true },
	alloy: { name: 'космічні сплави', color: '#c3cbe0', rate: 3.1, mod: true },
	sats: { name: 'супутники', color: '#f2c33c', rate: 5.2, mod: true },
	moon: { name: 'місячне каміння', color: '#b9b6d8', rate: 9, mod: true },
};
/** Наскільки кожен вантаж допомагає місту рости. */
const GROW = { pax: 0.6, planks: 1.2, food: 1.6, toys: 3, furniture: 2.2, tech: 4, cement: 2, glass: 2.2, panels: 4, meds: 4.5, autos: 5, computers: 5, robots: 5.5, scanners: 6, solar: 5, ecar: 6.5, moon: 10 };
export const SITES = { // boost: вантаж, з яким об'єкт дає вдвічі більше; plant: скільки струму дає станція
	town: { name: 'Місто', size: 1, make: { pax: 0.35 }, take: ['pax', 'food', 'planks', 'toys', 'furniture', 'fuel', 'tech', 'cement', 'glass', 'panels', 'meds', 'autos', 'computers', 'robots', 'scanners', 'ecar', 'solar', 'moon'] },
	coalmine: { name: 'Вугільна шахта', size: 2, make: { coal: 0.75 }, take: [], boost: 'robots' },
	lumber: { name: 'Лісозаготівля', size: 2, make: { wood: 0.65 }, take: [], boost: 'robots' },
	farm: { name: 'Ферма', size: 3, make: { grain: 0.65 }, take: [], boost: 'fert' },
	ironmine: { name: 'Рудник', size: 2, make: { iron: 0.6 }, take: [], age: 1, boost: 'robots' },
	power: { name: 'Електростанція', size: 2, make: {}, take: ['coal', 'fuel'], plant: 14 },
	sawmill: { name: 'Тартак', size: 2, make: {}, take: ['wood'], turn: 'planks' },
	bakery: { name: 'Хлібозавод', size: 2, make: {}, take: ['grain'], turn: 'food' },
	steelworks: { name: 'Сталеварня', size: 2, make: {}, take: ['iron', 'coal'], turn: 'steel', age: 1 },
	toyfactory: { name: 'Фабрика іграшок', size: 2, make: {}, take: ['planks', 'steel'], turn: 'toys', age: 1 },
	furniture: { name: 'Меблева фабрика', size: 2, make: {}, take: ['planks'], turn: 'furniture', age: 1, mod: true },
	oilwell: { name: 'Нафтова вишка', size: 2, make: { oil: 0.65 }, take: [], age: 1, mod: true },
	refinery: { name: 'Нафтопереробний завод', size: 2, make: {}, take: ['oil'], turn: 'fuel', age: 1, mod: true },
	coppermine: { name: 'Мідний кар\'єр', size: 2, make: { copper: 0.6 }, take: [], age: 2, mod: true, boost: 'robots' },
	cableworks: { name: 'Кабельний завод', size: 2, make: {}, take: ['copper'], turn: 'cable', age: 2, mod: true },
	bauxite: { name: 'Бокситовий кар\'єр', size: 2, make: { bauxite: 0.6 }, take: [], age: 2, mod: true, boost: 'robots' },
	smelter: { name: 'Алюмінієвий завод', size: 2, make: {}, take: ['bauxite'], turn: 'alu', age: 2, mod: true, volt: true }, // volt: без струму майже не працює
	techworks: { name: 'Завод техніки', size: 2, make: {}, take: ['cable', 'alu'], turn: 'tech', age: 2, mod: true, volt: true },
	// Заводи від четвертої епохи з'являються на острові, коли вона починається: spawnAge() в ages.js.
	quarry: { name: 'Вапняковий кар\'єр', size: 2, make: { stone: 0.7 }, take: [], age: 3, mod: true, boost: 'robots' },
	sandpit: { name: 'Піщаний кар\'єр', size: 2, make: { sand: 0.7 }, take: [], age: 3, mod: true, boost: 'robots' },
	cementworks: { name: 'Цементний завод', size: 2, make: {}, take: ['stone', 'coal'], turn: 'cement', age: 3, mod: true },
	glassworks: { name: 'Скляний завод', size: 2, make: {}, take: ['sand'], turn: 'glass', age: 3, mod: true },
	panelworks: { name: 'Завод панелей', size: 2, make: {}, take: ['cement', 'steel'], turn: 'panels', age: 3, mod: true },
	gaswell: { name: 'Газова свердловина', size: 2, make: { gas: 0.7 }, take: [], age: 4, mod: true, boost: 'robots' },
	fertworks: { name: 'Завод добрив', size: 2, make: {}, take: ['gas'], turn: 'fert', age: 4, mod: true },
	plasticworks: { name: 'Завод пластику', size: 2, make: {}, take: ['oil', 'gas'], turn: 'plastic', age: 4, mod: true },
	medworks: { name: 'Фабрика ліків', size: 2, make: {}, take: ['plastic', 'glass'], turn: 'meds', age: 4, mod: true },
	plantation: { name: 'Каучукова плантація', size: 2, make: { rubber: 0.7 }, take: [], age: 5, mod: true, boost: 'fert' },
	tyreworks: { name: 'Шинний завод', size: 2, make: {}, take: ['rubber'], turn: 'tyres', age: 5, mod: true },
	motorworks: { name: 'Моторний завод', size: 2, make: {}, take: ['steel', 'alu'], turn: 'motors', age: 5, mod: true },
	autoworks: { name: 'Автозавод', size: 2, make: {}, take: ['tyres', 'motors', 'glass'], turn: 'autos', age: 5, mod: true },
	quartzmine: { name: 'Кварцова копальня', size: 2, make: { quartz: 0.7 }, take: [], age: 6, mod: true, boost: 'robots' },
	chipworks: { name: 'Завод мікросхем', size: 2, make: {}, take: ['quartz', 'copper'], turn: 'chips', age: 6, mod: true, volt: true },
	pcworks: { name: 'Завод комп\'ютерів', size: 2, make: {}, take: ['chips', 'plastic'], turn: 'computers', age: 6, mod: true },
	robotworks: { name: 'Завод роботів', size: 2, make: {}, take: ['chips', 'motors'], turn: 'robots', age: 6, mod: true, volt: true },
	uraniummine: { name: 'Уранова шахта', size: 2, make: { uranium: 0.7 }, take: [], age: 7, mod: true, boost: 'robots' },
	enricher: { name: 'Збагачувальний завод', size: 2, make: {}, take: ['uranium'], turn: 'atomfuel', age: 7, mod: true, volt: true },
	atomplant: { name: 'Атомна електростанція', size: 2, make: {}, take: ['atomfuel'], age: 7, mod: true, plant: 50 },
	scanworks: { name: 'Завод томографів', size: 2, make: {}, take: ['atomfuel', 'chips'], turn: 'scanners', age: 7, mod: true },
	lithiummine: { name: 'Літієві озера', size: 2, make: { lithium: 0.7 }, take: [], age: 8, mod: true, boost: 'robots' },
	batteryworks: { name: 'Завод акумуляторів', size: 2, make: {}, take: ['lithium', 'copper'], turn: 'battery', age: 8, mod: true },
	ecarworks: { name: 'Завод електромобілів', size: 2, make: {}, take: ['battery', 'motors'], turn: 'ecar', age: 8, mod: true, volt: true },
	solarworks: { name: 'Завод сонячних панелей', size: 2, make: {}, take: ['quartz', 'glass'], turn: 'solar', age: 8, mod: true },
	windfarm: { name: 'Вітрова електростанція', size: 2, make: {}, take: [], age: 8, mod: true, plant: 12, wind: true },
	titanmine: { name: 'Титановий рудник', size: 2, make: { titan: 0.7 }, take: [], age: 9, mod: true, boost: 'robots' },
	alloyworks: { name: 'Завод космічних сплавів', size: 2, make: {}, take: ['titan', 'alu'], turn: 'alloy', age: 9, mod: true, volt: true },
	satworks: { name: 'Завод супутників', size: 2, make: {}, take: ['chips', 'solar'], turn: 'sats', age: 9, mod: true },
	spaceport: { name: 'Космодром', size: 3, make: {}, take: ['alloy', 'sats', 'fuel'], turn: 'moon', age: 9, mod: true },
};
export const LOCOS = [
	{ name: 'Джміль', kind: 'паровоз', price: 500, speed: 1.9, max: 4, upkeep: 0.5, need: 0, gas: 'вугілля', fuel: 0.55, tier: 0, line: 'steam' },
	{ name: 'Лис', kind: 'тепловоз', price: 1200, speed: 2.7, max: 5, upkeep: 0.9, need: 600, gas: 'дизель', fuel: 0.5, age: 1, tier: 1, line: 'diesel' },
	{ name: 'Стриж', kind: 'електровоз', price: 2600, speed: 3.8, max: 6, upkeep: 1.5, need: 2500, gas: 'струм', fuel: 0.42, wire: true, age: 2, tier: 2, line: 'electric' },
	{ name: 'Мамут', kind: 'важкий тепловоз', price: 2300, speed: 2.4, max: 8, upkeep: 1.4, need: 1500, gas: 'дизель', fuel: 0.7, age: 1, tier: 1.5, line: 'diesel' }, // tier: місце в ряду кращих, якщо воно не таке, як номер
	{ name: 'Блискавка', kind: 'швидкісний електровоз', price: 6800, speed: 4.6, max: 6, upkeep: 2.4, need: 6000, gas: 'струм', fuel: 0.55, wire: true, age: 2, tier: 4, line: 'electric' },
	{ name: 'Бізон', kind: 'здвоєний тепловоз', price: 5200, speed: 2.8, max: 10, upkeep: 2, need: 6000, gas: 'дизель', fuel: 0.9, age: 3, tier: 1.7, line: 'diesel' },
	{ name: 'Рись', kind: 'газотурбовоз', price: 8200, speed: 3.6, max: 8, upkeep: 2.4, need: 9000, gas: 'газ', fuel: 0.85, age: 4, tier: 1.9, line: 'future' },
	{ name: 'Вепр', kind: 'вантажний електровоз', price: 11500, speed: 3.9, max: 12, upkeep: 2.8, need: 12000, gas: 'струм', fuel: 0.75, wire: true, age: 5, tier: 2.5, line: 'electric' },
	{ name: 'Яструб', kind: 'швидкісний експрес', price: 17000, speed: 5.8, max: 8, upkeep: 3.4, need: 18000, gas: 'струм', fuel: 0.8, wire: true, age: 6, tier: 5, line: 'electric' },
	{ name: 'Атлант', kind: 'атомовоз', price: 26000, speed: 4.2, max: 14, upkeep: 4, need: 26000, gas: 'атом', fuel: 0.6, age: 7, tier: 6, line: 'future' },
	{ name: 'Промінь', kind: 'сонячний локомотив', price: 34000, speed: 5.2, max: 12, upkeep: 3.2, need: 35000, gas: 'струм', fuel: 0.35, age: 8, tier: 7, line: 'future' },
	{ name: 'Комета', kind: 'магнітний експрес', price: 60000, speed: 7.6, max: 12, upkeep: 5, need: 60000, gas: 'струм', fuel: 0.7, wire: true, age: 9, tier: 8, line: 'electric' },
	{ name: 'Ведмідь', kind: 'важкий паровоз', price: 1000, speed: 2.0, max: 7, upkeep: 0.8, need: 700, gas: 'вугілля', fuel: 0.8, age: 1, tier: 0.4, line: 'steam' },
	{ name: 'Фазан', kind: 'обтічний паровоз', price: 1500, speed: 2.8, max: 5, upkeep: 0.9, need: 700, gas: 'вугілля', fuel: 0.75, age: 1, tier: 0.9, line: 'steam' },
	{ name: 'Борсук', kind: 'маневровий тепловоз', price: 850, speed: 2.1, max: 6, upkeep: 0.7, need: 700, gas: 'дизель', fuel: 0.42, age: 1, tier: 0.6, line: 'diesel' },
	{ name: 'Вовк', kind: 'магістральний тепловоз', price: 3600, speed: 3.0, max: 9, upkeep: 1.7, need: 3000, gas: 'дизель', fuel: 0.75, age: 2, tier: 1.62, line: 'diesel' },
	{ name: 'Куниця', kind: 'дизель-поїзд', price: 2900, speed: 3.5, max: 5, upkeep: 1.4, need: 3000, gas: 'дизель', fuel: 0.5, age: 2, tier: 1.66, line: 'diesel' },
	{ name: 'Пума', kind: 'швидкісний тепловоз', price: 8800, speed: 4.1, max: 8, upkeep: 2.3, need: 10000, gas: 'дизель', fuel: 0.85, age: 4, tier: 1.95, line: 'diesel' },
	{ name: 'Буревій', kind: 'тепловоз-велетень', price: 13000, speed: 3.4, max: 15, upkeep: 3, need: 14000, gas: 'дизель', fuel: 1.1, age: 5, tier: 1.97, line: 'diesel' },
	{ name: 'Єнот', kind: 'гібридний тепловоз', price: 18000, speed: 4.4, max: 12, upkeep: 2.7, need: 19000, gas: 'дизель', fuel: 0.6, age: 6, tier: 2.6, line: 'diesel' },
	{ name: 'Білка', kind: 'маневровий електровоз', price: 1900, speed: 3.0, max: 6, upkeep: 1.1, need: 3000, gas: 'струм', fuel: 0.32, wire: true, age: 2, tier: 1.96, line: 'electric' },
	{ name: 'Газель', kind: 'приміська електричка', price: 4600, speed: 4.4, max: 5, upkeep: 1.8, need: 6500, gas: 'струм', fuel: 0.42, wire: true, age: 3, tier: 2.2, line: 'electric' },
	{ name: 'Соболь', kind: 'магістральний електровоз', price: 5800, speed: 4.0, max: 9, upkeep: 2, need: 6500, gas: 'струм', fuel: 0.55, wire: true, age: 3, tier: 2.3, line: 'electric' },
	{ name: 'Кобра', kind: 'здвоєний електровоз', price: 9800, speed: 3.8, max: 13, upkeep: 2.7, need: 10000, gas: 'струм', fuel: 0.8, wire: true, age: 4, tier: 2.4, line: 'electric' },
	{ name: 'Леопард', kind: 'швидкісний електропоїзд', price: 14000, speed: 5.3, max: 8, upkeep: 3, need: 14000, gas: 'струм', fuel: 0.7, wire: true, age: 5, tier: 4.5, line: 'electric' },
	{ name: 'Тайфун', kind: 'важкий електровоз', price: 27000, speed: 4.7, max: 16, upkeep: 3.8, need: 27000, gas: 'струм', fuel: 0.9, wire: true, age: 7, tier: 5.5, line: 'electric' },
	{ name: 'Метеор', kind: 'високошвидкісний експрес', price: 42000, speed: 6.7, max: 12, upkeep: 4.2, need: 36000, gas: 'струм', fuel: 0.75, wire: true, age: 8, tier: 7.5, line: 'electric' },
	{ name: 'Вулкан', kind: 'водневий локомотив', price: 33000, speed: 5.0, max: 14, upkeep: 3.4, need: 36000, gas: 'водень', fuel: 0.7, age: 8, tier: 6.5, line: 'future' },
];
/** Ціни на паливо, вибирають для острова: множник до fuel (монет за клітинку шляху). */
export const FUEL = { free: 0, norm: 1, hard: 2.2 };
export const PRICE = { rail: 20, bridge: 70, tree: 4, station: 200, wagon: 100, road: 8, roadBridge: 45, halt: 60, gate: 60, dock: 180, depot: 250, light: 120, port: 400, shed: 300, airport: 1800 };
/** Ціни бульдозера: soil за одиницю висоти на клітинку, wet надбавка за воду, решта за знесення. */
export const DOZER = { soil: 60, wet: 25, rail: 5, road: 3, station: 60, halt: 20, dock: 60, depot: 80, light: 15, port: 100, airport: 300, house: 250, civic: 200, site: 800, level: 400, pole: 5 };
const DRY = 0.4, TOP = 5, BOTTOM = -1.2, SOIL_STEP = 0.25;
/** Покращення вантажних станцій і станцій потягів. */
export const STOP_UPGRADES = {
	speed: { name: 'Швидке навантаження', text: 'вантажить на 60% швидше', max: 3 },
	pack: { name: 'Надійна упаковка', text: 'вантаж звідси на 8% дорожчий', max: 3 },
	reach: { name: 'Довгі під\'їзди', text: 'бере вантаж на клітинку далі', max: 2 },
};
export const STOP_UPGRADE_PRICE = [300, 700, 1500];
export const TRADE_IN = 0.7; // частка ціни старого транспорту, яку зараховують за нового
/** Рівні міст: скільки будинків треба для кожного. */
export const TOWN_LEVELS = [{ name: 'хутір', houses: 0 }, { name: 'селище', houses: 10 }, { name: 'містечко', houses: 16 }, { name: 'місто', houses: 24 }, { name: 'велике місто', houses: 34 }, { name: 'обласний центр', houses: 45 }, { name: 'мільйонник', houses: 57 }, { name: 'мегаполіс', houses: 70 }, { name: 'столиця', houses: 85 }, { name: 'місто майбутнього', houses: 100 }];
export const townLevel = houses => TOWN_LEVELS.filter(l => houses >= l.houses).length;
/** Покращення виробництв: три сходинки кожне. */
export const UPGRADES = {
	speed: { name: 'Потужніші верстати', text: 'виробляє на 35% швидше' },
	store: { name: 'Більший склад', text: 'вміщує на 80 одиниць більше' },
	quality: { name: 'Краща якість', text: 'перевезення звідси й сюди на 10% дорожчі' },
};
export const UPGRADE_PRICE = [500, 1200, 2600];
/** Середня клітинка станції або єдина клітинка зупинки. */
export const mid = st => { const c = st.tracks ? st.tracks[0] : st.cells; return c[c.length >> 1]; };
export const WAGON_CAP = 10, MONTH = 15, RICH = 1e9; // RICH: каса творчого режиму
const LOCO_LEN = 0.74, WAGON_LEN = 0.56;
export const trainLength = n => LOCO_LEN + n * WAGON_LEN;
/** Відстань від голови потяга до середини вагона i (0 = локомотив). */
export const carOffset = i => (i === 0 ? LOCO_LEN / 2 : LOCO_LEN + (i - 0.5) * WAGON_LEN);
/** Те саме, коли потяг здає задки: локомотив із номером 0 штовхає ззаду, перший вагон біля нього. */
export const pushOffset = (i, n) => (i === 0 ? n * WAGON_LEN + LOCO_LEN / 2 : (n - i + 0.5) * WAGON_LEN);

const TOWNS = ['Вербівка', 'Сонцеград', 'Липове', 'Яблунівка', 'Мостище', 'Зоряне', 'Калинове', 'Озерне', 'Дубрава', 'Вишневе', 'Кам\'янка', 'Гайок', 'Затишне', 'Медове'];
export const GOALS = [
	{ text: 'Збудуйте станцію біля вугільної шахти', show: 'coalmine', prize: 100, at: s => [s.stations.some(t => s.serves(t).some(x => x.kind === 'coalmine')) ? 1 : 0, 1] },
	{ text: 'Збудуйте станцію біля електростанції', show: 'power', prize: 100, at: s => [s.stations.some(t => s.serves(t).some(x => x.kind === 'power')) ? 1 : 0, 1] },
	{ text: 'Запустіть перший потяг', prize: 200, at: s => [s.trains.length, 1] },
	{ text: 'Привезіть 60 вугілля', prize: 300, at: s => [s.done.coal || 0, 60] },
	{ text: 'Перевезіть 80 пасажирів', prize: 400, at: s => [s.done.pax || 0, 80] },
	{ text: 'Нехай їздять 4 потяги', prize: 500, at: s => [s.trains.length, 4] },
	{ text: 'Привезіть 60 хліба до міста', show: 'bakery', prize: 700, at: s => [s.done.food || 0, 60] },
	{ text: 'Привезіть 600 одиниць вантажу', prize: 600, at: s => [s.total, 600] },
	{ text: 'Привезіть 80 дощок', show: 'sawmill', prize: 800, at: s => [s.done.planks || 0, 80] },
	{ text: 'Виплавте й привезіть 80 сталі', show: 'steelworks', prize: 1200, at: s => [s.done.steel || 0, 80] },
	{ text: 'Привезіть до міст 60 іграшок', show: 'toyfactory', prize: 2000, at: s => [s.done.toys || 0, 60] },
	{ text: 'Виростіть місто з 24 осель', prize: 2500, at: s => [Math.max(...s.sites.map(t => t.houses || 0)), 24] },
	{ text: 'Збудуйте депо й пустіть першу машину', prize: 400, at: s => [s.cars.length, 1] },
	{ text: 'Покращіть будь-яке виробництво тричі', prize: 800, at: s => [Math.max(...s.sites.map(t => t.up ? t.up.speed + t.up.store + t.up.quality : 0)), 3] },
	{ text: 'Нехай їздять 8 машин', prize: 1500, at: s => [s.cars.length, 8] },
	{ text: 'Розвиньте велике місто: п\'ятий рівень', prize: 5000, at: s => [Math.max(...s.sites.map(t => t.kind === 'town' ? t.level : 0)), 5] },
	{ text: 'Заведіть вантажівки на два заводи', prize: 500, at: s => [s.halts.filter(q => q.cargo && !q.port && !q.air).length, 2] },
	{ text: 'Покращіть одну станцію тричі', prize: 800, at: s => [Math.max(0, ...[...s.stations, ...s.halts].map(q => q.up ? q.up.speed + q.up.pack + q.up.reach : 0)), 3] },
	{ text: 'Поставте світлофор на перехресті', prize: 200, at: s => [s.lights.length, 1] },
	{ text: 'Збудуйте два порти й пустіть корабель', prize: 1000, at: s => [s.ships.length, 1] },
	{ text: 'Маршрут із прибутком 2 000 за рік', prize: 1500, at: s => [Math.max(0, ...s.routes.map(r => Math.round(s.balance(r).net))), 2000] },
	{ text: 'Збудуйте станцію на три колії', prize: 600, at: s => [Math.max(0, ...s.stations.map(q => q.tracks.length)), 3] },
	{ text: 'Поставте шість залізничних світлофорів', prize: 600, at: s => [s.signals.length, 6] },
	{ text: 'Збудуйте два аеропорти й пустіть літак', prize: 3000, at: s => [s.planes.length, 1] },
	{ text: 'Проведіть дроти й пустіть електровоз', prize: 1500, at: s => [s.trains.some(t => s.wires(t)) ? 1 : 0, 1] },
	{ text: 'Збудуйте пожежну частину, поліцію й лікарню', prize: 1500, at: s => [new Set(s.units.map(u => u.kind)).size, 3] },
	{ text: 'Допоможіть мешканцям на п\'яти викликах', prize: 1500, at: s => [s.helped, 5] },
];

/** Без чого ціль недосяжна: після знесення таку ціль пропускаємо. Порядок той самий, що в GOALS. */
const TOYS = ['lumber', 'sawmill', 'ironmine', 'coalmine', 'steelworks', 'toyfactory'];
const NEEDS = [['coalmine'], ['power'], [], ['coalmine', 'power'], ['town', 'town'], [], ['farm', 'bakery', 'town'], [], ['lumber', 'sawmill', 'town'], ['ironmine', 'coalmine', 'steelworks', 'toyfactory'], [...TOYS, 'town'], ['town'], [], [], [], ['town'], [], [], [], [], [], [], [], [], [], ['town'], ['town']];

export function random(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6D2B79F5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
/** Обходить ненульові комірки байтового масиву по чотири одразу: на великих островах майже всі порожні. */
export function each(a, f) { const n = a.length, w = new Uint32Array(a.buffer, 0, n >> 2); for (let i = 0; i < w.length; i++) if (w[i]) for (let c = i * 4; c < i * 4 + 4; c++) if (a[c]) f(c, a[c]); for (let c = n & ~3; c < n; c++) if (a[c]) f(c, a[c]); }
/** Обходить комірки, де масиви різні. Kind: тип, яким порівнюємо по кілька комірок. */
function differ(a, b, Kind, f) { const n = a.length, k = Kind.BYTES_PER_ELEMENT / a.BYTES_PER_ELEMENT, m = Math.floor(n / k), u = new Kind(a.buffer, 0, m), v = new Kind(b.buffer, 0, m); for (let i = 0; i < m; i++) if (u[i] !== v[i]) for (let c = i * k; c < i * k + k; c++) if (a[c] !== b[c]) f(c); for (let c = m * k; c < n; c++) if (a[c] !== b[c]) f(c); }
export function noise(seed) {
	const h = (x, z) => {
		let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1274126177);
		n = Math.imul(n ^ (n >>> 13), 1274126177);
		return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
	};
	const one = (x, z) => {
		const ix = Math.floor(x), iz = Math.floor(z);
		let u = x - ix, v = z - iz;
		u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
		return (h(ix, iz) * (1 - u) + h(ix + 1, iz) * u) * (1 - v) + (h(ix, iz + 1) * (1 - u) + h(ix + 1, iz + 1) * u) * v;
	};
	return (x, z) => one(x, z) * 0.62 + one(x * 2.1 + 9, z * 2.1 + 4) * 0.27 + one(x * 4.3 + 2, z * 4.3 + 7) * 0.11;
}

/** Точка на шматку колії в клітинці c: заїзд курсом h, виїзд курсом d, t 0..1, зсув праворуч off. */
export function trackPoint(c, h, d, t, off) {
	const x = cx(c), z = cz(c), hx = DX[h], hz = DZ[h];
	if (h === d) return [x + hx * (t - 0.5) - hz * off, z + hz * (t - 0.5) + hx * off];
	const ex = DX[d], ez = DZ[d], right = d === ((h + 1) & 3);
	const r = right ? 0.5 - off : 0.5 + off, a = t * Math.PI / 2;
	const kx = x - hx / 2 + ex / 2, kz = z - hz / 2 + ez / 2;
	const u = r * Exact.cos(a), v = r * Exact.sin(a); return [kx - ex * u + hx * v, kz - ez * u + hz * v];
}

/** Ділить ламану [x, z, довжина, ключ] на однакові кроки. */
export function resample(raw, len, open = false) {
	const n = Math.max(2, Math.round(len / 0.05)), step = len / (open ? n - 1 : n), X = new Float32Array(n), Z = new Float32Array(n), key = new Int32Array(n);
	for (let i = 0, j = 0; i < n; i++) {
		const s = i * step; while (j + 2 < raw.length && raw[j + 1][2] < s) j++;
		const a = raw[j], b = raw[j + 1], t = clamp((s - a[2]) / (b[2] - a[2] || 1), 0, 1);
		X[i] = a[0] + (b[0] - a[0]) * t; Z[i] = a[1] + (b[1] - a[1]) * t; key[i] = b[3];
	}
	return { n, step, len, X, Z, key };
}

export class Heap {
	constructor() { this.a = []; }
	get size() { return this.a.length; }
	push(k, v) {
		const a = this.a; let i = a.push([k, v]) - 1;
		while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
	}
	pop() {
		const a = this.a, top = a[0], last = a.pop();
		if (a.length) {
			a[0] = last;
			for (let i = 0; ;) {
				let m = i; const l = 2 * i + 1, r = l + 1;
				if (l < a.length && a[l][0] < a[m][0]) m = l;
				if (r < a.length && a[r][0] < a[m][0]) m = r;
				if (m === i) break;
				[a[m], a[i]] = [a[i], a[m]]; i = m;
			}
		}
		return top;
	}
}

export class Sim {
	/** opts: size, towns, sites, кожне 's', 'm' або 'l'; land зі списку LANDS; eco зі списку ECO. fresh: новий острів, а не збереження. */
	constructor(seed = 7, opts = {}, fresh = true) {
		this.seed = seed;
		this.opts = { size: 'm', towns: 'm', sites: 'm', land: 'm', fuel: 'free', era: 'n', plan: 'n', mode: 'n', eco: 'norm', next: 'auto', ...opts }; // острови до версії 1.6 палива не платили, до 4.0 не мали епох, а до 4.1 міста мали однакові вулиці (plan) і не було творчого режиму (mode)
		if (!Object.hasOwn(FUEL, this.opts.fuel)) this.opts.fuel = 'free';
		for (const k in RULES) if (!RULES[k].includes(this.opts[k])) this.opts[k] = RULES[k][0]; // острови до версії 1.9 їздять за старими правилами
		const o = this.opts; for (const k of ['era', 'plan', 'mode']) if (o[k] !== 'y') o[k] = 'n'; if (!Object.hasOwn(SIZES, o.size)) o.size = 'm'; if (!LANDS.includes(o.land)) o.land = 'm'; for (const k of ['towns', 'sites']) if (!['s', 'm', 'l'].includes(o[k])) o[k] = 'm'; if (!Object.hasOwn(ECO, o.eco)) o.eco = 'norm'; if (!['m', 'l', 'g'].includes(o.works)) delete o.works; this.eco = ECO[o.eco]; delete o.next; // до версії 5.0 економіка була одна; next: як починалися епохи до версії 6.1
		this.modern = o.era === 'y'; this.free = o.mode === 'y'; this.varied = o.plan === 'y'; this.era = this.modern ? { n: this.free ? ERAS.length - 1 : 0, done: [], ...(this.free ? {} : { tree: [], made: {} }) } : null; this.vast = SIZES[o.size] >= 100;
		this.deeds = {}; this.purse = this.common = {}; this.team = null; this.me = this.now = 0; this.by = -1; this.chron = {}; this.hand = this.sums = this.freshStat(); // спільна гра: team.js
		this.fuelRate = 0; this.plain = Object.entries(this.opts).every(([k, v]) => k === 'fuel' || k === 'mode' || k === 'eco' || k === 'next' || RULES[k] || v === (k === 'era' || k === 'plan' ? 'n' : 'm')); // звичайний острів має лишатися таким, як у версії 1.0
		this.wake(); this.routes = []; this.deed = new Uint8Array(N * N); // deed: хто проклав колію чи дорогу
		this.listen = () => {};       // (подія, дані, чий транспорт) для графіки та інтерфейсу
		this.money = this.free ? RICH : this.eco.start; this.loan = 0; this.time = 0;
		this.stations = []; this.trains = []; this.nextId = 1;
		const few = () => (this.vast ? {} : new Int32Array(N * N)); this.freshGrid(); // на великому острові тримаємо лише зайняті клітинки
		this.sheds = []; this.shedAt = few(); this.signals = []; this.ways = new Map(); this.held = new Map(); this.turnMemo = new Map();
		this.halts = []; this.depots = []; this.cars = []; this.lights = []; this.ships = []; this.planes = []; this.tows = []; this.seaCache = new Map(); this.units = []; this.calls = []; this.callNo = 0; this.helped = 0;
		this.done = {}; this.total = 0; this.goal = 0;
		this.year = this.freshYear(); this.lastYear = null; this.recent = []; this.spent = 0;
		this.rail = new Uint8Array(N * N);       // біти напрямків, з якими з'єднана клітинка
		this.stationAt = few();  // номер станції або 0
		this.railKind = new Uint8Array(N * N); this.roadKind = new Uint8Array(N * N); // вид колії з RAILS і дороги з ROADS
		this.road = new Uint8Array(N * N); this.haltAt = few(); this.depotAt = few();
		this.siteAt = new Int16Array(N * N).fill(-1);
		this.sites = []; this.indexSignals(); this.razed = false;
		if (this.vast) this.generateWide(); else { this.H = new Float32Array(N * N); this.tree = new Uint8Array(N * N); this.generate(); this.H0 = this.H.slice(); this.tree0 = this.tree.slice(); this.razed = false; }
		this.plant(); this.hideLater(); this.born = this.sites.length; if (fresh && this.free && this.era) this.spawnAll(); // born: скільки об'єктів було від початку
	}
	/** Повертає світові його розмір, якщо тим часом створювали інший. */
	wake() { N = SIZES[this.opts.size]; }
	freshYear() { return { income: 0, build: 0, trains: 0, upkeep: 0, fuel: 0, prize: 0 }; }

	// --- Світ ----------------------------------------------------------------
	generate() { // незвичайні острови перебираємо, доки не вийде придатний до гри
		for (let i = 0; i < 40; i++) {
			this.siteAt.fill(-1); this.road.fill(0); this.roadKind.fill(0); this.tree.fill(0); this.sites = []; this.lay(this.seed + i * 7919);
			if (this.plain) return;
			const land = this.H.reduce((n, h) => n + (h > 0.25), 0) / this.H.length, towns = this.sites.filter(s => s.kind === 'town').length;
			if (land > 0.3 && towns > 2 && Object.keys(SITES).every(k => (SITES[k].mod && !this.modern) || SITES[k].age > 2 || this.sites.some(s => s.kind === k)) && this.sites.length >= Math.min(12 + EXTRA[this.opts.size][this.opts.sites] * 0.7, 30) && (this.opts.land === 'm' || this.joined())) return;
		}
	}
	/** Чи можна дістатися колією чи мостом від першого об'єкта до всіх інших: гори не мають нікого замкнути. */
	joined() {
		const h = c => Math.max(DECK, this.H[c]), seen = new Uint8Array(N * N), todo = [this.sites[0].cells[0]]; seen[todo[0]] = 1;
		while (todo.length) {
			const c = todo.pop(), x = cx(c), z = cz(c);
			for (let d = 0; d < 4; d++) { const u = x + DX[d], v = z + DZ[d], e = id(u, v); if (u > 1 && v > 1 && u < N - 2 && v < N - 2 && !seen[e] && Math.abs(h(c) - h(e)) <= 0.45) { seen[e] = 1; todo.push(e); } }
		}
		return this.sites.every(s => seen[s.cells[0]]);
	}
	/** Висота клітинки для особливих рельєфів; u, v, r від -1 до 1 від середини. */
	shape(x, z, r, n1, n2) {
		const land = this.opts.land, edge = Math.max(0, r - 0.55) * 2.1, base = n1(x / 13, z / 13) - 0.33 - edge * edge * 0.55, inland = clamp((0.85 - r) * 3, 0, 1);
		const put = (n, hill, more = 0) => (n > 0 ? 0.32 + Math.pow(n, 1.4) * hill + more * clamp(n * 6, 0, 1) : Math.max(-1.9, n * 7 - 0.12));
		if (land === 'flat') return put(base + 0.1 * inland, 0.5);
		if (land === 'peaks') { const m = clamp((n2(x / 9, z / 9) - 0.5) * 5, 0, 1); return put(base + 0.06 * inland, 2.4, m * m * 5 * inland); }
		if (land === 'lakes') return put(base + 0.1 * inland - clamp((n2(x / 6.5, z / 6.5) - 0.57) * 9, 0, 1) * 0.5 * inland, 1);
		if (land === 'isles') return put(base + 0.09 * inland - clamp((0.05 - Math.abs(n2(x / 17, z / 17) - 0.5)) * 30, 0, 1) * 0.55, 1.2);
		const q = this.crater, d = Math.hypot(x - q.x, z - q.z) / q.r, cone = d < 1 ? 7 * Math.pow(1 - Math.max(d, 0.16), 1.9) - Math.max(0, 0.16 - d) * 9 : 0, foot = clamp((1.25 - d) * 4, 0, 1), n = base + 0.04 * inland;
		return put(n + Math.max(0, 0.17 - n) * foot, 1, cone);
	}
	lay(seed) {
		const rnd = random(seed), n1 = noise(seed), n2 = noise(seed + 101), n3 = noise(seed + 202);
		this.crater = null;
		if (this.opts.land === 'volcano') { const q = random(seed + 303), a = q() * 6.28, far = N * (0.06 + q() * 0.08); this.crater = { x: Math.round(N / 2 + Math.cos(a) * far), z: Math.round(N / 2 + Math.sin(a) * far), r: N * 0.17 }; }
		for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
			const u = (x - N / 2 + 0.5) / (N / 2), v = (z - N / 2 + 0.5) / (N / 2), r = Math.hypot(u, v);
			if (this.opts.land !== 'm') { this.H[id(x, z)] = this.shape(x, z, r, n1, n2); continue; }
			const edge = Math.max(0, r - 0.55) * 2.1;
			const n = n1(x / 13, z / 13) - 0.33 - edge * edge * 0.55;
			const m = clamp((n2(x / 11, z / 11) - 0.6) * 5, 0, 1) * clamp((0.85 - r) * 3, 0, 1);
			this.H[id(x, z)] = n > 0 ? 0.32 + Math.pow(n, 1.4) * 2.2 + m * m * 3.4 * clamp(n * 6, 0, 1) : Math.max(-1.9, n * 7 - 0.12);
		}
		const near = (s, x, z) => Math.hypot(s.x - x, s.z - z);
		const place = (kind, base, lo, hi, gap) => {
			const size = this.plotOf(kind), R = kind === 'town' ? 3 : 2;
			for (let i = 0; i < 6000; i++) {
				const g = gap * (1 - i / 7000), x = 6 + (rnd() * (N - 12)) | 0, z = 6 + (rnd() * (N - 12)) | 0;
				if (this.sites.some(s => near(s, x, z) < g)) continue;
				if (base && i < 4500 && (near(base, x, z) < lo || near(base, x, z) > hi)) continue;
				let min = 9, max = -9, sum = 0, k = 0;
				for (let b = -R; b <= size - 1 + R; b++) for (let a = -R; a <= size - 1 + R; a++) {
					const h = this.H[id(x + a, z + b)]; min = Math.min(min, h); max = Math.max(max, h); sum += h; k++;
				}
				if (min < 0.3 || max - min > 0.5 + i / 5000) continue;
				if (!this.plain && this.crowded(x, z, size, kind === 'town' ? 3 : 1)) continue;
				return this.found(kind, x, z, sum / k, R, rnd, this.sites.filter(q => q.kind === kind).length);
			}
			return null;
		};
		const coal = place('coalmine', null, 0, 0, 9);
		const power = place('power', coal, 11, 17, 8);
		const t1 = place('town', power, 8, 20, 9);
		const t2 = place('town', t1, 13, 22, 10);
		const farm = place('farm', t1, 9, 22, 8);
		place('bakery', farm, 9, 20, 7);
		const wood = place('lumber', t2, 9, 24, 7);
		place('sawmill', wood, 9, 20, 7);
		place('town', null, 0, 0, 12);
		const iron = place('ironmine', null, 0, 0, 8);
		place('steelworks', iron, 9, 22, 7);
		place('toyfactory', null, 0, 0, 7);
		POOL.slice(0, EXTRA[this.opts.size][this.opts.sites]).forEach((kind, i) => place(kind, null, 0, 0, [10, 7, 8][i] || (kind === 'town' ? 9 : 7)));
		if (this.modern) for (const [kind, by, lo, hi] of FRESH) place(kind, this.sites.find(s => s.kind === { 7: 'sawmill', 8: 'town', 13: 'oilwell', 11: 'toyfactory', 15: 'coppermine', 14: 'refinery', 17: 'bauxite', 18: 'smelter' }[by]), lo, hi, 7);
		for (let c = 0; c < N * N; c++) {
			const h = this.H[c], d = n3(cx(c) / 7, cz(c) / 7);
			const wild = this.sites.some(s => s.kind === 'lumber' && near(s, cx(c), cz(c)) < 5) ? 0.2 : 0;
			if (h > 0.3 && h < 2.7 && this.siteAt[c] < 0 && d + wild > 0.55 && rnd() < 0.8) this.tree[c] = 1 + ((d + wild - 0.5) * 9 | 0) % 3;
			else if (h > 0.3 && h < 2.4 && this.siteAt[c] < 0 && rnd() < 0.04) this.tree[c] = 1;
		}
	}
	/** Рівняє майданчик і ставить на ньому об'єкт; same: скільки таких уже є. */
	found(kind, x, z, avg, R, rnd, same) {
		const size = this.plotOf(kind);
		for (let b = -R - 1; b <= size + R; b++) for (let a = -R - 1; a <= size + R; a++) {
			const c = id(x + a, z + b), out = Math.max(-a, -b, a - size + 1, b - size + 1);
			if (this.H[c] > 0) this.H[c] += (avg - this.H[c]) * clamp((R + 2 - out) / 3, 0, 1);
		}
		const s = { id: this.sites.length, kind, x, z, size, name: SITES[kind].name + (same ? ' ' + (same + 1) : ''), stock: {}, level: 1, taken: 0, cells: [] };
		if (kind !== 'town') s.up = { speed: 0, store: 0, quality: 0 };
		this.sites.push(s);
		if (kind === 'town') this.layTown(s, rnd, same);
		else for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) this.claim(s, id(x + a, z + b));
		return s;
	}
	crowded(x, z, size, r) {
		for (let b = -r; b < size + r; b++) for (let a = -r; a < size + r; a++) if (this.siteAt[id(x + a, z + b)] >= 0) return true;
		return false;
	}
	claim(s, c) { this.siteAt[c] = s.id; s.cells.push(c); this.tree[c] = 0; }
	layTown(s, rnd, same) {
		s.plan = []; s.homes = []; s.houses = 0; s.growth = 0; s.flats = {}; s.civic = [];
		if (this.varied) this.layVaried(s, rnd, same); else this.layCross(s, rnd);
		const [least, more] = { s: [2, 3], m: [6, 5], l: [15, 6] }[this.opts.towns], n = least + (rnd() * more | 0);
		for (let i = 0; i < n; i++) this.addHouse(s);
		s.level = townLevel(s.houses); this.streets(s);
	}
	/** Місто росте: новий дім, а коли вільної землі поруч немає, старий дім від центра стає вищим. */
	thrive(s) {
		if (this.addHouse(s)) return true; const c = s.homes.find((c, i) => i && !s.burnt?.[c] && (s.flats[c] || 0) < HOMES.length - 1); if (c === undefined) return false;
		s.flats[c] = (s.flats[c] || 0) + 1; this.recount(s); return true;
	}
	layCross(s, rnd) { // до версії 4.1 усі міста мали вулиці хрестом
		if (!this.vast) s.name = TOWNS[this.sites.filter(t => t.kind === 'town').length - 1];
		for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (a && b) s.plan.push([Math.hypot(a, b) + rnd() * 0.8, id(s.x + a, s.z + b)]);
		s.plan = s.plan.sort((p, q) => p[0] - q[0]).map(p => p[1]);
		const far = []; // друге кільце для великих міст
		for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (a && b && Math.max(Math.abs(a), Math.abs(b)) === 4) far.push([Math.hypot(a, b), id(s.x + a, s.z + b)]);
		s.plan.push(...far.sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(p => p[1]));
		for (let a = -2; a <= 2; a++) { this.claim(s, id(s.x + a, s.z)); if (a) this.claim(s, id(s.x, s.z + a)); }
	}
	addHouse(s) {
		const c = this.lot(s) ?? s.plan.find(c => this.siteAt[c] < 0 && !this.rail[c] && !this.hasRoad(c) && this.H[c] > 0.25); // спершу вздовж вулиць, які проклав гравець
		if (c === undefined) return false;
		this.claim(s, c); s.homes.push(c); s.houses++;
		return true;
	}
	/** Висота землі між центрами клітинок. */
	ground(x, z) { return this.mix(x, z, -9); }
	/** Висота колії: така сама, але не нижча за міст. */
	deck(x, z) { return this.mix(x, z, DECK); }
	mix(x, z, low) {
		x = clamp(x, 0, N - 1.001); z = clamp(z, 0, N - 1.001);
		const a = x | 0, b = z | 0, u = x - a, v = z - b, c = id(a, b), H = this.H, f = h => (h < low ? low : h);
		return (f(H[c]) * (1 - u) + f(H[c + 1]) * u) * (1 - v) + (f(H[c + N]) * (1 - u) + f(H[c + N + 1]) * u) * v;
	}

	// --- Будівництво -----------------------------------------------------------
	axisOf(c) { const s = this.stationAt[c]; return s ? this.station(s).axis : -1; } // 1 схід-захід, 0 північ-південь
	station(i) { return this.stations.find(s => s.id === i); }
	train(i) { return this.trains.find(t => t.id === i); }
	next(c, d) {
		const x = cx(c) + DX[d], z = cz(c) + DZ[d];
		return x < 1 || z < 1 || x >= N - 1 || z >= N - 1 ? -1 : id(x, z);
	}
	/** Найдешевший шлях для нової дороги: {cells, cost} або null. */
	planPath(a, b, kind = 0) {
		const net = this.road, other = this.rail, shut = c => (this.siteAt[c] >= 0 && !net[c]) || (other[c] && !net[c]);
		if (a === b || shut(a) || shut(b)) return null; // починати й закінчувати на чужій мережі не можна, лише перетинати
		const best = new Map(), from = new Map(), heap = new Heap();
		for (let d = 0; d < 4; d++) { best.set(a * 4 + d, 0); heap.push(0, [a * 4 + d, 0]); }
		const far = c => Math.abs(cx(c) - cx(b)) + Math.abs(cz(c) - cz(b));
		for (let n = 0; heap.size && n < 150000; n++) { // на великому острові не шукаємо безкінечно
			const [, [k, g]] = heap.pop(), c = k >> 2, h = k & 3;
			if (g > best.get(k)) continue;
			if (c === b) {
				const cells = [c]; let q = k;
				while (from.has(q)) { q = from.get(q); cells.push(q >> 2); }
				cells.reverse();
				return { cells, cost: this.roadCost(cells, kind) };
			}
			for (let d = 0; d < 4; d++) {
				if (d === opp(h) && c !== a) continue;
				const e = this.canRoad(c, d); if (e < 0) continue;
				const slope = Math.abs(Math.max(DECK, this.H[c]) - Math.max(DECK, this.H[e]));
				const w = (net[c] >> d & 1 ? 0.3 : 1 + (this.H[e] < 0 ? 3 : 0) + (this.tree[e] ? 0.1 : 0)) + slope * 4 + (d !== h && c !== a ? 0.7 : 0);
				const q = e * 4 + d;
				if (g + w < (best.get(q) ?? 1e9)) { best.set(q, g + w); from.set(q, k); heap.push(g + w + far(e) * 0.3, [q, g + w]); }
			}
		}
		return null;
	}
	dir(a, b) { return b === a + 1 ? 1 : b === a - 1 ? 3 : b > a ? 2 : 0; }
	pay(cost, kind) {
		if (this.free) { this.year[kind] += cost; if (this.hand) this.hand[kind] += cost; return true; } // у творчому режимі все безкоштовне, але видно, скільки б воно коштувало
		if (cost > this.money) { this.listen('poor', cost); return false; }
		this.money -= cost; this.year[kind] += cost; if (this.hand) this.hand[kind] += cost; return true;
	}
	buildRail(a, b, kind = 0) {
		const p = this.planRail(a, b, kind);
		if (!p || !this.pay(p.cost, 'build')) return false;
		this.log('rail', p.cells.reduce((n, c) => n + !this.rail[c], 0)); this.gauge(p.cells, kind);
		for (let i = 1; i < p.cells.length; i++) this.link(p.cells[i - 1], p.cells[i]);
		this.touch(p.cells); return true;
	}
	near(cells, r = 2) {
		const hit = new Set();
		for (const c of cells) if (c >= 0) { const x0 = Math.max(0, cx(c) - r), x1 = Math.min(N - 1, cx(c) + r), z1 = Math.min(N - 1, cz(c) + r); for (let z = Math.max(0, cz(c) - r); z <= z1; z++) for (let x = x0; x <= x1; x++) { const s = this.siteAt[id(x, z)]; if (s >= 0) hit.add(s); } }
		return [...hit].sort((a, b) => a - b).map(i => this.sites[i]);
	}
	serves(st) { if (st.gate !== undefined) { const s = this.sites[st.gate]; return s && !s.dead ? [s] : []; } return this.near(this.landOf(st), (st.port ? PORT_REACH : st.air ? AIR_REACH : 2 + (st.size ? DOCKS[st.size].reach : 0)) + (st.up?.reach || 0)); }
	boost(st, k) {
		const n = st.up?.[k]; if (n === undefined || n >= STOP_UPGRADES[k].max || !this.pay(STOP_UPGRADE_PRICE[n], 'build')) return false;
		st.up[k]++; this.listen('station', st); return true;
	}
	// --- Бульдозер ---------------------------------------------------------------------
	/** Чи стоїть щось на клітинці: таку землю не рухаємо. */
	busy(c) { return this.siteAt[c] >= 0 || this.rail[c] > 0 || this.hasRoad(c); }
	/** Чи міняв гравець цю клітинку. */
	touched(c) { return this.H[c] !== this.H0[c] || this.tree[c] !== this.tree0[c]; }
	/** Робота пензлем size на size навколо c. kind: fell, level, up, down, fill; h висота для level; done уже оброблені клітинки. */
	planSoil(kind, c, size, h = 0, done = null) {
		const r = (size - 1) / 2, list = [], bad = []; let cost = 0;
		for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
			const x = cx(c) + a, z = cz(c) + b, k = id(x, z);
			if (x < 0 || z < 0 || x >= N || z >= N || done?.has(k)) continue;
			if (kind === 'fell') { if (this.tree[k]) { list.push([k, this.H[k]]); cost += PRICE.tree; } continue; }
			const H = this.H[k]; if (kind === 'fill' && H >= 0.3) continue;
			if (x < 2 || z < 2 || x > N - 3 || z > N - 3 || this.busy(k)) { bad.push(k); continue; }
			const want = kind === 'level' ? clamp(h, BOTTOM, TOP) : kind === 'fill' ? DRY : clamp(H + (kind === 'up' ? SOIL_STEP : -SOIL_STEP), Math.min(H, BOTTOM), Math.max(H, TOP));
			let lo = -9, hi = 9; // біля споруд лишаємо пологий схил
			for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const e = id(x + u, z + v); if (!this.busy(e)) continue; const deck = Math.max(DECK, this.H[e]); hi = Math.min(hi, deck + 0.6); if (this.H[e] >= DECK - 0.1) lo = Math.max(lo, deck - 0.6); }
			const n = Math.round((lo > hi ? H : clamp(want, lo, hi)) * 100) / 100;
			if (Math.abs(want - H) < 0.01) continue;
			if (Math.abs(n - H) < 0.01 || (n - H) * (want - H) <= 0) { bad.push(k); continue; }
			list.push([k, n]); cost += Math.ceil(Math.abs(n - H) * DOZER.soil) + (H < 0.1 && n > H ? DOZER.wet : 0) + (this.tree[k] ? PRICE.tree : 0);
		}
		return { list, bad, cost };
	}
	buildSoil(p) {
		if (!p.list.length || !this.pay(p.cost, 'build')) return false;
		for (const [c, h] of p.list) { this.H[c] = h; this.tree[c] = 0; }
		this.listen('soil', p.list.map(q => q[0])); this.seaChanged(); return true;
	}
	/** Що знесе бульдозер у клітинці: {name, cells, cost, why, site} або null. */
	planRaze(c) {
		const own = (name, cells, cost, why = '') => ({ name, cells, cost, why });
		if (this.poles.has(c)) return own('Опора', [c], DOZER.pole);
		if (this.light(c) || this.signalOn(c)) return own('Світлофор', [c], DOZER.light);
		if (this.shedAt[c]) return own(this.shed(this.shedAt[c]).name, [c], DOZER.depot);
		if (this.haltAt[c]) { const q = this.stop(this.haltAt[c]); return own(q.name, this.landOf(q), q.air ? DOZER.airport : q.port ? DOZER.port : q.cargo && q.gate === undefined ? DOZER.dock * DOCKS[q.size || 0].cells : DOZER.halt); }
		if (this.depotAt[c]) { const q = this.depot(this.depotAt[c]); return own(q.name, this.depotLand(q), DOZER.depot); }
		const s = this.sites[this.siteAt[c]];
		if (this.road[c]) return own(s ? 'Вулиця' : 'Дорога', [c], DOZER.road, s && !this.addedAt(c) ? 'Вулиці звільняться, коли знесете всі будинки міста' : '');
		if (this.stationAt[c]) { const q = this.station(this.stationAt[c]); return own(q.tracks.length > 1 ? `${q.name}, одна колія` : q.name, q.tracks.find(t => t.includes(c)), DOZER.station); }
		if (this.rail[c]) return own('Колія', [c], DOZER.rail);
		if (!s) return null;
		if (s.kind !== 'town') return { ...own(s.name, s.cells, DOZER.site + DOZER.level * (s.level - 1)), site: s };
		if (this.civicAt(c)) return { ...own(`${s.name}: ${civicKind(this.civicAt(c).kind).name.toLowerCase()}`, [c], DECOR[this.civicAt(c).kind] ? DOZER.halt : DOZER.civic), site: s, home: true };
		const last = s.homes.length === 1;
		return { ...own(last ? `${s.name}, останній будинок` : `${s.name}, будинок`, [c], DOZER.house, s.homes[0] === c && !last ? 'Це ратуша: її зносять останньою' : ''), site: s, home: !last };
	}
	/** Прибирає об'єкт з острова. Номери решти не змінюються, тому запис лишається порожнім. */
	vanish(s) {
		for (const q of s.civic || []) this.dropCivic(s, q.cell);
		for (const c of s.cells) this.siteAt[c] = -1;
		delete s.volt; if (this.poles.size) this.current.dirty = true;
		s.cells = []; delete s.added; s.stock = {}; s.dead = true; s.busy = false; s.level = 1; this.razed = true; if (s.homes) { s.homes = []; s.houses = 0; }
	}
	razeSite(c) {
		const p = this.planRaze(c), s = p.site; if (p.why) { this.listen('note', p.why); return false; }
		if (s.kind !== 'town' && this.cars.some(t => t.stops.some(i => this.stop(i)?.gate === s.id))) { this.listen('note', 'Сюди їздять вантажівки. Спершу продайте їх або змініть маршрут'); return false; }
		if (!this.pay(p.cost, 'build')) return false;
		const cells = [...s.cells]; s.live = true; if (s.kind !== 'town') this.dropGates(s);
		if (this.civicAt(c)) this.dropCivic(s, c);
		if (p.home) { s.homes = s.homes.filter(q => q !== c); delete s.flats[c]; this.recount(s); if (s.burnt) delete s.burnt[c]; s.cells = s.cells.filter(q => q !== c); this.siteAt[c] = -1; s.best = Math.max(s.best || 0, s.level); s.level = townLevel(s.houses); } else this.vanish(s);
		this.listen('raze', { s, cells }); return true;
	}
	possible(i) { const n = {}; for (const s of this.sites) if (!s.dead) n[s.kind] = (n[s.kind] || 0) + 1; return (NEEDS[i] || []).every(k => n[k]-- > 0); }

	/** Знести в клітинці все, що дозволено: дорогу, колію, станцію, завод або будинок. */
	remove(c) {
		if (this.poles.has(c)) return this.removePole(c);
		if (this.light(c)) return this.removeLight(c); if (this.signalOn(c)) return this.removeSignal(c); if (this.shedAt[c]) return this.removeShed(c);
		if (this.siteAt[c] >= 0 && !this.hasRoad(c)) return this.razeSite(c);
		const onRoad = this.removeRoad(c); if (onRoad !== undefined) return onRoad;
		if (this.stationAt[c]) return this.removeTrack(c);
		return this.rail[c] ? this.removeRail(c) : false;
	}

	// --- Маршрути ----------------------------------------------------------------
	/** Найкоротші шляхи мережею net зі стану (клітинка, курс) до станів goals. Розвернутися можна лише на старті. */
	leg(c0, h0, goals, net = this.rail) {
		const best = new Map([[c0 * 4 + h0, 0]]), from = new Map(), heap = new Heap(), out = {};
		heap.push(0, c0 * 4 + h0);
		const start = c0 * 4 + h0, slow = c => (net === this.road ? ROADS[this.roadKind[c]].way : 1);
		while (heap.size) {
			const [g, k] = heap.pop(), c = k >> 2, h = k & 3;
			if (g > best.get(k)) continue;
			if (goals.includes(k) && k !== start && !(h in out)) {
				const states = [k]; let q = k;
				while (q !== start) { q = from.get(q); states.push(q); }
				out[h] = { cost: g, states: states.reverse() };
				if (Object.keys(out).length === goals.length) break;
			}
			for (let d = 0; d < 4; d++) {
				if (!(net[c] >> d & 1) || (d === opp(h) && k !== start)) continue;
				const q = this.next(c, d) * 4 + d, w = g + slow(q >> 2) + (d === opp(h) ? 3 : d !== h ? 0.2 : 0);
				if (w < (best.get(q) ?? 1e9)) { best.set(q, w); from.set(q, k); heap.push(w, q); }
			}
		}
		return out;
	}
	at(path, s) {
		if (path.open) { // шлях машини має початок і кінець
			const f = clamp(s / path.step, 0, path.n - 1.001), i = f | 0, t = f - i;
			const dx = path.X[i + 1] - path.X[i], dz = path.Z[i + 1] - path.Z[i], k = path.over ? swerve(path.over, s) : 0; if (!k) return [path.X[i] + dx * t, path.Z[i] + dz * t];
			const l = Exact.hypot(dx, dz) || 1; return [path.X[i] + dx * t + dz / l * k, path.Z[i] + dz * t - dx / l * k]; // обгін: зсув на зустрічну смугу
		}
		s = ((s % path.len) + path.len) % path.len;
		const f = s / path.step, i = Math.floor(f) % path.n, j = (i + 1) % path.n, t = f - Math.floor(f);
		return [path.X[i] + (path.X[j] - path.X[i]) * t, path.Z[i] + (path.Z[j] - path.Z[i]) * t];
	}
	keyAt(path, s) {
		if (path.open) return path.key[clamp(Math.floor(s / path.step), 0, path.n - 1)];
		s = ((s % path.len) + path.len) % path.len; return path.key[Math.floor(s / path.step) % path.n];
	}
	// --- Маршрути з назвою й кольором -------------------------------------------------
	route(i) { return this.routes.find(r => r.id === i); }
	fleet() { return [...this.trains, ...this.cars, ...this.ships, ...this.planes]; }
	/** Вид транспорту: train, car, ship або plane. */
	kindOf(t) { return t.plane !== undefined ? 'plane' : t.ship !== undefined ? 'ship' : t.type !== undefined ? 'car' : 'train'; }
	/** Список моделей цього виду й поле, де записано номер моделі. */
	models(t) { return { plane: [PLANES, 'plane'], ship: [SHIPS, 'ship'], car: [CARS, 'type'], train: [LOCOS, 'model'] }[this.kindOf(t)]; }
	upkeepOf(t) { const [all, k] = this.models(t); return t.state === 'depot' && t.home ? 0 : all[t[k]].upkeep * this.eco.keep; }
	riders(r) { return this.fleet().filter(t => t.route === r.id); }
	/** Маршрут із тими самими зупинками, хоч би з якої він починався, або новий. У спільній грі в кожного гравця маршрути свої. */
	routeFor(kind, stops) {
		const turn = stops.map((_, i) => [...stops.slice(i), ...stops.slice(0, i)].join());
		const old = this.routes.find(r => r.kind === kind && turn.includes(r.stops.join()) && (!this.team || this.whose(r) === this.now)); if (old) return old;
		const color = ROUTE_COLORS.find(c => !this.routes.some(r => r.color === c)) || ROUTE_COLORS[this.routes.length % ROUTE_COLORS.length];
		const r = { id: this.nextId++, kind, color, stops: [...stops], name: '' }; r.name = this.routeName(r); this.routes.push(r); return r;
	}
	routeName(r) { const n = r.stops.map(i => this.stop(i)?.base || ''); return n.length > 3 ? `${n[0]} – ${n[n.length - 1]}` : n.join(' – '); }
	dropRoute(r) { if (this.riders(r).length) return false; this.routes = this.routes.filter(q => q !== r); return true; }
	forgetStop(i) { this.routes = this.routes.filter(r => !r.stops.includes(i)); }
	/** Лінія маршруту на карті: кілька кривих {X, Z, n}. */
	routeLines(r) {
		if (r.kind === 'rail') return this.railLines(r);
		const out = [], st = r.stops.map(i => this.stop(i)); if (st.some(q => !q)) return out;
		if (r.kind === 'sea') return st.map((q, i) => { const b = this.berth(q); return this.seaWay([cx(b), cz(b)], st[(i + 1) % st.length]); }).filter(Boolean);
		if (r.kind === 'air') return st.map((q, i) => this.airLine(q, st[(i + 1) % st.length]));
		let at = this.goalsOf(st[0])[0];
		for (let i = 0; i < st.length; i++) { const w = this.roadRoute(at, st[(i + 1) % st.length]); if (!w) return []; out.push(this.carPath(w.states, false)); at = w.states[w.states.length - 1]; }
		return out;
	}
	/** Наступний вільний номер: «Лис 3». */
	nextName(base) { let n = 0; for (const t of this.fleet()) if (t.name.startsWith(base + ' ')) n = Math.max(n, +t.name.slice(base.length + 1) || 0); return `${base} ${n + 1}`; }
	/** Кращі моделі того самого виду: [{k, model, open, price}]. */
	better(t) {
		const [all, key] = this.models(t), now = t[key], tier = k => all[k].tier ?? all[k].speed * (all[k].cap || all[k].max); // сила: швидкість на місткість; у потягів свій ряд
		return all.map((model, k) => ({ k, model, open: this.opened(model), lack: !!model.wire && !this.wired(t.stops), price: Math.max(0, model.price - Math.round(all[now].price * TRADE_IN)) })).filter(o => tier(o.k) > tier(now) && o.model.speed >= all[now].speed * 0.95 && o.model.bus === all[now].bus && o.model.pax === all[now].pax && !(all === LOCOS && t.cars.length > o.model.max)).sort((a, b) => tier(a.k) - tier(b.k));
	}
	/** Замінює транспорт на кращий із доплатою. Вантаж, маршрут і місце лишаються. */
	swap(t, k) {
		const o = this.better(t).find(q => q.k === k); if (!o || !o.open || o.lack || !this.pay(o.price, 'trains')) return false;
		t[this.models(t)[1]] = k; if (t.ship !== undefined || t.plane !== undefined) t.cars.push(...this.hold(o.model.max - t.cars.length, t.cars[0].cargo));
		t.name = this.nextName(o.model.name); this.listen('trains'); return true;
	}
	copyPrice(t) { return t.plane !== undefined ? PLANES[t.plane].price : t.ship !== undefined ? SHIPS[t.ship].price : t.type === undefined ? this.trainPrice(t.model, t.cars.length) : CARS[t.type].price; }
	/** Такий самий потяг або машина на тому самому маршруті. */
	duplicate(t) {
		const q = t.plane !== undefined ? this.buyPlane(t.plane, t.stops) : t.ship !== undefined ? this.buyShip(t.ship, t.stops) : t.type === undefined ? this.buyTrain(t.model, t.cars.length, t.stops) : this.buyCar(t.type, t.stops);
		if (q) q.full = t.full; return q;
	}

	// --- Потяги --------------------------------------------------------------------
	unlocked(m) { return this.opened(LOCOS[m]); }
	trainPrice(m, w) { return LOCOS[m].price + PRICE.wagon * w; }
	/** Що возитиме потяг між цими станціями: [{cargo, from, to}] */
	forecast(stops, t) {
		const out = [];
		for (const a of stops) for (const s of this.serves(this.stop(a))) for (const c of this.offers(s)) if (this.allow(t, c))
			for (const b of stops) if (b !== a) for (const q of this.serves(this.stop(b)))
				if (q !== s && this.takes(q, c) && !out.some(o => o.cargo === c && o.from === s && o.to === q)) out.push({ cargo: c, from: s, to: q });
		return out;
	}
	offers(s) { const k = SITES[s.kind]; return this.shut(s) ? [] : k.turn ? [k.turn] : Object.keys(k.make); }
	addWagon(t) {
		if (t.cars.length >= Math.min(LOCOS[t.model].max, this.fit(t.stops)) || !this.pay(PRICE.wagon, 'trains')) return false;
		t.cars.push({ cargo: t.cars[0]?.cargo || 'pax', n: 0, from: -1, at: 0, src: 0 }); this.listen('trains'); return true;
	}
	/** Відчіпляє останній вагон. */
	dropWagon(t) { if (t.cars.length < 2) return false; t.cars.pop(); this.money += Math.round(PRICE.wagon * 0.6); this.listen('trains'); return true; }
	/** Скільки повернеться за транспорт: 60% його ціни. */
	worth(t) { const k = this.kindOf(t); return Math.round((k === 'train' ? this.trainPrice(t.model, t.cars.length) : k === 'car' ? CARS[t.type].price : k === 'ship' ? SHIPS[t.ship].price : PLANES[t.plane].price) * 0.6); }
	sellTrain(t) {
		this.money += Math.round(this.trainPrice(t.model, t.cars.length) * 0.6);
		this.trains = this.trains.filter(q => q !== t); this.listen('trains');
	}
	earn(sum, kind = 'income') { this.money += sum; this.year[kind] += sum; if (this.hand) this.hand[kind] += sum; if (kind === 'income') this.recent.push([this.time, sum]); }
	perMinute() { return this.recent.reduce((s, r) => s + r[1], 0) - (this.upkeep() + this.fuelRate) * 60; }
	/** Ціна палива зараз. На складному рівні щомісяця інша: від -25% до +25%. */
	fuelPrice() { const p = FUEL[this.opts.fuel]; return this.opts.fuel === 'hard' ? p * (0.75 + 0.5 * random(this.seed * 17 + Math.floor(this.time / MONTH) * 131)()) : p; }
	/** Паливо за way клітинок: load 0 порожній, 1 повний; угору витрата більша. */
	burn(t, k, way, load, climb) {
		if (!this.gasNow || way <= 0) return;
		const c = way * k.fuel * this.gasNow * this.pumpOf(t) * (0.6 + 0.6 * load) * (1 + 2 * Math.max(0, climb));
		this.money -= c; this.year.fuel += c; this.spent += c; if (this.hand) this.hand.fuel += c; t.fuel = (t.fuel || 0) + c; this.enter(t, 1, c);
	}

	/** Надбавка до оплати: якість виробництв і рівень міста. */
	bonus(from, to) { return 1 + 0.1 * ((from.up?.quality || 0) + (to.up?.quality || 0)) + (to.kind === 'town' ? 0.05 * (to.level - 1) + this.perk(to, 'pay') : 0); }
	capacity(s) { return (SITES[s.kind].turn ? 200 : 60 + 40 * s.level) + 80 * (s.up?.store || 0); }
	/** Поступ: з кожною епохою виробництва й міста дають на 15% більше, інакше великим машинам пізніх епох нічого возити. */
	pace() { return 1 + 0.15 * (this.era?.n || 0); }
	power(s) { return (SITES[s.kind].plant ? 1 : this.pace()) * (0.75 + 0.25 * s.level) * (1 + 0.35 * (s.up?.speed || 0)) * this.juice(s); }
	/** Як струм змінює швидкість роботи. */
	juice(s) { return SITES[s.kind].volt ? 0.25 + 0.95 * (s.volt || 0) : s.volt && !SITES[s.kind].plant ? 1 + 0.5 * s.volt : 1; }
	upgrades(s) { return s.kind === 'town' ? [] : SITES[s.kind].plant ? SITES[s.kind].wind ? ['speed'] : ['quality'] : ['speed', 'store', 'quality']; }
	upgrade(s, k) {
		const n = s.up?.[k]; if (n === undefined || n >= UPGRADE_PRICE.length || !this.upgrades(s).includes(k) || !this.pay(UPGRADE_PRICE[n], 'build')) return false;
		s.up[k]++; s.live = true; this.listen('upgrade', s); this.enlarge(s); return true;
	}

	visit(t, dt) { // стоянка на станції або зупинці
		const st = this.stop(t.stops[t.next]), sites = this.serves(st), cap = t.type === undefined ? WAGON_CAP : CARS[t.type].cap;
		if (t.wait === 0) {
			const got = {}; let sum = 0, way = 0;
			for (const w of t.cars) {
				if (!w.n) continue;
				const to = sites.find(q => q.id !== w.from && this.takes(q, w.cargo));
				if (!to) continue;
				const src = this.stop(w.src), b = mid(st), a = src ? mid(src) : b;
				const dist = Exact.hypot(cx(a) - cx(b), cz(a) - cz(b));
				const cash = w.n * dist * CARGO[w.cargo].rate * this.eco.pay * this.demand(w.cargo) * this.fresh(to, w.cargo) * this.bonus(this.sites[w.from], to) * (1 + 0.08 * (src?.up?.pack || 0)) * clamp(1.3 - 0.25 * (this.time - w.at) / Math.max(dist, 1), 0.5, 1.1);
				way = Math.max(way, dist); sum += cash; this.jot(this.sites[w.from], 3, cash); this.jot(to, 3, cash); got[w.cargo] = (got[w.cargo] || 0) + w.n; this.deliver(to, w.cargo, w.n); w.n = 0;
			}
			if (sum > 0) { sum = Math.round(sum); this.earn(sum); t.earned += sum; this.enter(t, 0, sum); this.log('sum', sum); this.log('trips'); this.top('best', sum); this.top('far', Math.round(way)); this.log('by.' + this.kindOf(t), Object.values(got).reduce((a, n) => a + n, 0)); this.listen('sale', { t, st, sum, got }); }
		}
		t.wait += dt;
		const fast = st.up?.speed || 0; let more = false, room = 7 * (1 + 0.6 * fast) * DOCKS[st.halt && st.cargo && !st.port && !st.air ? this.sizeOf(st) : 0].fast * dt;
		for (const w of t.cars) {
			if (w.n >= cap) continue;
			if (w.n === 0) {
				let best = 0.99, pick = null;
				for (const s of sites) for (const c of this.offers(s)) if ((s.stock[c] || 0) > best && this.wanted(t, st.id, s, c)) { best = s.stock[c]; pick = [s, c]; }
				if (!pick) continue;
				w.cargo = pick[1]; w.from = pick[0].id; w.at = this.time; w.src = st.id;
			} else if (w.src !== st.id) continue;
			const s = this.sites[w.from], k = Math.min(room, cap - w.n, s.stock[w.cargo] || 0);
			if (k > 0.0001) {
				s.stock[w.cargo] -= k; w.n += k; room -= k;
				if (s.stock[w.cargo] > 0.3) more = true; // крихти, що капають просто зараз, не чекаємо
				s.taken += k; this.jot(s, 1, k);
				if (s.kind !== 'town' && s.level < 5 && s.taken > 160 * s.level) { s.taken = 0; s.level++; this.listen('level', s); }
			}
			if (w.n > cap - 0.001) w.n = cap;
			if (room <= 0) break;
		}
		const packed = t.cars.every(w => w.n >= cap);
		if (t.wait > 2 / (1 + 0.3 * fast) && (packed || (!more && !(t.full && t.wait < 90 && this.loadsHere(t, st, sites))))) {
			for (const w of t.cars) w.n = Math.floor(w.n + 0.001);
				if (t.cars.some(w => w.n > 0)) delete t.idle; else t.idle = (t.idle || 0) + 1; // порожні рейси поспіль
			t.state = 'run'; t.wait = 0; t.next = (t.next + 1) % t.stops.length;
		}
	}
	loadsHere(t, st, sites) { return sites.some(s => this.offers(s).some(c => this.wanted(t, st.id, s, c))); }
	wanted(t, here, s, c) {
		return this.allow(t, c) && t.stops.some(b => b !== here && this.serves(this.stop(b)).some(q => q !== s && this.takes(q, c)));
	}
	deliver(s, c, n) {
		this.sate(s, c, n); this.jot(s, 2, n);
		this.done[c] = (this.done[c] || 0) + n;
		const was = this.total; this.total += n; if (this.hand) this.hand.cargo += n; this.log('c.' + c, n); this.log('ep', n);
		if (!this.era) for (const l of [...LOCOS, ...CARS, ...SHIPS, ...PLANES]) if (was < l.need && this.total >= l.need) this.listen('unlock', l);
		if (s.kind === 'town') {
			s.growth += n * (GROW[c] || 1) * (1 + 0.5 * (s.volt || 0)) * (1 + this.perk(s, 'grow'));
			while (s.growth > 16 + s.houses * 2.5) { s.growth -= 16 + s.houses * 2.5; if (!this.thrive(s)) break; this.log('grown'); this.listen('house', s); this.promote(s); this.top('town', s.level); }
		} else if (SITES[s.kind].boost === c) { s.fed = Math.min(300, (s.fed || 0) + n); s.live = true; } else if (SITES[s.kind].plant) this.stoke(s, c, n); else if (SITES[s.kind].turn) s.stock[c] = Math.min(300 + 80 * s.up.store, (s.stock[c] || 0) + n);
	}

	promote(s) {
		const n = townLevel(s.houses); if (n <= s.level) return;
		s.level = n; const cells = this.streets(s); if (cells.length) this.touchRoad(cells);
		const fresh = n > (s.best || 0); if (fresh) { s.best = n; this.earn(this.prizeOf(200 * n), 'prize'); } this.listen('town', { s, fresh }); // за відбудоване вдруге не платимо
	}

	step(dt) {
		const moon = Math.floor(this.time / MONTH); this.time += dt; if (Math.floor(this.time / MONTH) > moon) this.enlargeAll(); this.stir(dt); if (this.poles.size) this.stepGrid(dt);
		for (const s of this.sites) {
			if (s.dead || (this.vast && !s.live) || (this.era && this.shut(s))) continue;
			if (s.glut) this.eat(s, dt); const k = SITES[s.kind], twice = s.fed > 0 ? 2 : 1; if (s.fed > 0) s.fed = Math.max(0, s.fed - 0.2 * dt); // добрива або роботи подвоюють видобуток
			for (const c in k.make) {
				const r = c === 'pax' ? this.pace() * (0.12 + s.houses * 0.045) * (1 + 0.1 * (s.level - 1)) * (s.hurt > this.time ? 0.75 : 1) * (1 + 0.3 * (s.volt || 0)) * (1 + this.perk(s, 'pax')) : k.make[c] * this.power(s) * twice;
				const had = s.stock[c] || 0; s.stock[c] = Math.min(this.capacity(s), had + r * dt); if (s.book) this.jot(s, 0, s.stock[c] - had);
			}
			if (k.turn) {
				const q = Math.min(1.1 * this.power(s) * dt, ...k.take.map(c => s.stock[c] || 0));
				if (q > 0 && (s.stock[k.turn] || 0) < this.capacity(s)) { for (const c of k.take) s.stock[c] -= q; s.stock[k.turn] = (s.stock[k.turn] || 0) + q; this.jot(s, 0, q); if (this.era?.made) this.era.made[k.turn] = (this.era.made[k.turn] || 0) + q; }
				s.busy = q > 0;
			}
		}
		this.gasNow = this.fuelPrice(); if (this.team?.own) { for (const q of this.team.players) if (q) q.purse.spent = 0; } else this.spent = 0; this.ledger(dt);
		this.holds(); for (const t of this.trains) { this.seat(t.own); this.drive(t, dt); }
		this.stepShips(dt); this.stepPlanes(dt); this.stepCity(dt);
		this.stepCars(dt, this.trains.filter(t => t.state !== 'depot' && t.path).map(t => [t, trainLength(t.cars.length), t.state === 'run' && !t.due ? t.path.ends[t.h1 - 1] - t.s : 0])); // третє: як далеко потяг має дозвіл їхати
		this.watch(dt); this.settle(dt);
	}
	setLoan(k) {
		if (k > 0) { if (this.loan + k <= this.eco.limit) { this.loan += k; this.money += k; } }
		else { const n = Math.min(this.loan, -k); if (this.money >= n) { this.loan -= n; this.money -= n; } } // після поділу каси борг може бути не круглий
	}

	// --- Збереження ------------------------------------------------------------------
	save() {
		const see = this.purse; this.purse = this.purseOf(0); const { seed, money, loan, time, nextId, done, total, goal, year, lastYear, recent } = this; this.purse = see; // у спільній грі тут каса лідера
		const soil = [], cut = [], rail = [], road = [], railKind = [], roadKind = [], lane = this.lane0;
		differ(this.H, this.H0, Float64Array, c => soil.push(c, Math.round(this.H[c] * 100))); differ(this.tree, this.tree0, Uint32Array, c => cut.push(c));
		each(this.rail, (c, m) => rail.push(c, m)); each(this.railKind, (c, m) => { if (this.rail[c]) railKind.push(c, m); });
		each(this.road, (c, m) => { if (!lane?.has(c)) road.push(c, m); }); each(this.roadKind, (c, m) => { if (!lane?.has(c) && this.hasRoad(c)) roadKind.push(c, m); });
		if (lane) for (const [c, v] of lane) { if (this.road[c] !== (v & 15)) road.push(c, this.road[c]); if (this.roadKind[c] !== v >> 4) roadKind.push(c, this.roadKind[c]); } // вулиці великого острова будуються разом із ним: пишемо лише зміни
		return JSON.stringify({
			deeds: this.deeds, ...this.saveTeam(), ...this.saveChron(), ...this.saveGrid(), era: this.era || undefined, ...this.saveVeil(), ...this.saveWide(), ...this.savePlots(), ...this.saveFaces(), ...this.saveGrown(), v: 1, soil, cut, opts: this.opts, routes: this.routes, seed, money, loan, time, nextId, done, total, goal, year, lastYear, recent,
			rail, road, railKind, roadKind,
			stations: this.stations, halts: this.halts, depots: this.depots,
			sites: (this.vast ? this.sites.filter(s => s.live || s.dead) : this.sites).map(s => (s.dead ? { n: this.vast ? s.id : undefined, dead: true } : { n: this.vast ? s.id : undefined, charge: s.charge, best: s.best, fed: s.fed || undefined, glut: s.glut && Object.keys(s.glut).length ? s.glut : undefined, book: s.book, month: s.book ? s.month : undefined, stock: s.stock, level: s.level, taken: s.taken, growth: s.growth, homes: s.homes, flats: s.flats && Object.keys(s.flats).length ? s.flats : undefined, civic: s.civic?.length ? s.civic : undefined, burnt: s.burnt, hurt: s.hurt, land: s.homes ? s.cells : undefined, added: s.added, up: s.up })),
			city: this.saveCity(), ...this.saveTows(), lights: this.lights, ships: this.ships.map(({ path, ...t }) => t), planes: this.planes.map(({ path, ...t }) => t),
			cars: this.cars.map(({ path, ...t }) => ({ ...t, states: path ? path.states : null, toHome: path ? path.home : false, yard: path?.yard || undefined })),
			sheds: this.sheds, signals: this.signals, sigs: 2, ways: [...this.ways].flat(), trains: this.trains.map(({ path, ...t }) => ({ ...t, way: this.packWay(path) })),
		});
	}
	/** Відкриває збереження й переводить старий острів на території, які ростуть. */
	static open(text) { const s = Sim.load(text); s.modernize(); return s; }
	static load(text) {
		const d = JSON.parse(text);
		if (d.v !== 1) throw new Error('unknown save');
		const s = new Sim(d.seed, d.opts, false);
		for (const k of ['money', 'loan', 'time', 'nextId', 'done', 'total', 'goal', 'year', 'lastYear', 'stations']) s[k] = d[k]; if (s.free && !d.team?.own && !(s.money > RICH / 2)) s.money = RICH; // у творчому режимі каса не закінчується
		s.recent = d.recent || []; s.year.fuel ??= 0; s.loadChron(d); s.loadTeam(d);
		const soil = d.soil || []; for (let i = 0; i < soil.length; i += 2) s.H[soil[i]] = soil[i + 1] / 100;
		for (const c of d.cut || []) s.tree[c] = 0;
		if (d.era && s.era) s.era = d.era; s.recallDeeds(d); if (s.free && s.era && !s.era.pick) s.era.n = ERAS.length - 1; s.plant(); s.loadWide(d); s.loadPlots(d, 0, s.born); s.loadVeil(d); s.loadGrown(d); s.loadPlots(d, s.born, 1e9); s.loadFaces(d);
		if (d.road && !s.vast) { s.road.fill(0); s.roadKind.fill(d.roadKind ? 0 : 2); } // до версії 2.1 усі дороги були асфальтові; у збереженні є всі вулиці, разом із тими, що лишилися від знесених міст
		for (let i = 0; i < d.rail.length; i += 2) { s.rail[d.rail[i]] = d.rail[i + 1]; s.tree[d.rail[i]] = 0; }
		for (const st of s.stations) for (const c of st.cells) s.stationAt[c] = st.id;
		const road = d.road || []; s.halts = d.halts || []; s.depots = d.depots || []; // у грі 1.0 доріг ще не було
		for (const q of s.halts) for (const c of s.landOf(q)) s.haltAt[c] = q.id;
		for (const q of s.stations) q.up ||= { speed: 0, pack: 0, reach: 0 };
		for (const q of s.depots) for (const c of s.depotLand(q)) s.depotAt[c] = q.id;
		for (const [to, list] of [[s.railKind, d.railKind || []], [s.roadKind, d.roadKind || []]]) for (let i = 0; i < list.length; i += 2) to[list[i]] = list[i + 1];
		for (let i = 0; i < road.length; i += 2) { s.road[road[i]] = road[i + 1]; s.tree[road[i]] = 0; }
		d.sites.forEach((q, i) => {
			const t = s.sites[q.n ?? i]; if (q.dead) { s.vanish(t); return; }
			if (s.vast) t.live = true; if (q.charge !== undefined) t.charge = q.charge; if (q.best) t.best = q.best; if (q.fed) t.fed = q.fed; if (q.glut) t.glut = q.glut; if (q.book) { t.book = q.book; t.month = q.month; } t.stock = q.stock; t.level = q.level; t.taken = q.taken; if (q.up) t.up = q.up;
			if (t.kind === 'town') {
				t.growth = q.growth;
				for (const c of t.homes) if (!q.homes.includes(c)) { s.siteAt[c] = -1; t.cells = t.cells.filter(k => k !== c); }
				for (const c of q.homes) if (!t.homes.includes(c)) s.claim(t, c);
				t.homes = [...q.homes]; t.flats = q.flats || {}; t.civic = q.civic || []; if (q.burnt) t.burnt = q.burnt; if (q.hurt) t.hurt = q.hurt; if (q.added) t.added = q.added; t.level = townLevel(s.recount(t));
				if (q.land) { for (const c of q.land) if (s.siteAt[c] < 0) s.claim(t, c); t.cells = q.land; } else s.streets(t);
			}
		});
		s.loadGrid(d); for (const q of s.stations) q.tracks ||= [q.cells]; s.sheds = d.sheds || []; for (const q of s.sheds) s.shedAt[q.cell] = q.id; s.levelOld();
		s.signals = (d.signals || []).map(({ kind, ...q }) => q); // до 1.9.3 були вхідні, вихідні й прохідні
		const ways = d.ways || []; for (let i = 0; i < ways.length; i += 2) s.ways.set(ways[i], ways[i + 1]); s.indexSignals();
		s.trains = d.trains.map(({ trace, way, ...t }) => {
			if (t.h1 !== undefined) return { ...t, path: s.unpackWay(way, t) };
			const q = { ...t, home: false, shed: 0, rev: false, due: false, ask: 0, path: null, stuck: 0 }; s.recall(q); return q; // до версії 1.9 колії були двосмугові: потяг виходить зі своєї станції наново
		});
		if (!d.railKind) for (const t of s.trains) for (const c of s.spread(s.rail, t.stops.flatMap(i => s.station(i).cells)).list) s.railKind[c] = Math.max(s.railKind[c], t.model); // до версії 2.1 колія була одна: даємо таку, щоб жоден потяг не став повільнішим
		if (!d.sigs) s.adoptSignals();
		if ((d.opts || {}).sharp !== 'n') { s.opts.sharp = 'y'; const n = s.passable(); s.opts.sharp = 'n'; if (s.passable() < n) s.opts.sharp = 'y'; s.reroute(); } // до версії 1.9.2 на перехресті можна було повернути
		s.holds();
		s.cars = (d.cars || []).map(({ states, toHome, yard, ...t }) => ({ ...t, path: states ? s.carPath(states, toHome, yard) : null })); for (const t of s.cars) if (t.over && t.path) t.path.over = t.over;
		s.loadCity(d.city || {}); s.loadTows(d); s.lights = d.lights || []; s.ships = d.ships || []; // до версії 1.7 їх не було
		s.planes = (d.planes || []).map(t => ({ ...t, path: t.trip ? s.airPath(t.trip) : null })); // до версії 2.0 не було
		for (const t of s.ships) if (t.state === 'run') { const at = t.s; s.sail(t); if (t.path) t.s = Math.min(at, t.path.len); }
		for (const q of s.halts) if (q.cargo === undefined) { // до версії 1.3 зупинка приймала все: вантажні стають вантажними станціями без складу
			q.cargo = s.cars.some(t => !CARS[t.type].bus && t.stops.includes(q.id)) || (s.serves(q).length > 0 && !s.serves(q).some(k => k.kind === 'town'));
			if (q.cargo) { q.up = { speed: 0, pack: 0, reach: 0 }; q.name = q.name.replace(', зупинка', ', вантажна'); }
		}
		s.routes = (d.routes || []).map(r => ({ ...r, color: ROUTE_COLORS.includes(r.color) ? r.color : ROUTE_COLORS[0] }));
		for (const t of s.trains) if (!s.route(t.route)) t.route = s.routeFor('rail', t.stops).id; // до версії 1.2 маршрутів не було
		for (const t of s.cars) if (!s.route(t.route)) t.route = s.routeFor('road', t.stops).id;
		if (s.team) for (const r of s.routes) r.own ??= s.whose(s.riders(r)[0]); // у версії 3.0 маршрути не мали власника
		s.hideOld(d); if (s.free && s.era && !d.grown) s.spawnAll(); // творчий острів до версії 5.0 мав заводи лише трьох епох
		return s;
	}
}
Object.assign(Sim.prototype, railMethods, roadMethods, yardMethods, gateMethods, factoryMethods, trafficMethods, seaMethods, airMethods, troubleMethods, cityMethods, teamMethods, worldMethods, townMethods, ageMethods, treeMethods, detourMethods, gridMethods, economyMethods, deedMethods, undoMethods, repairMethods); purses(Sim.prototype);

// Керування, інтерфейс і головний цикл.
import { Sim, CARGO, SITES, LOCOS, CARS, SHIPS, PLANES, FUEL, SLOTS, SLOT_PRICE, GOALS, PRICE, TOWN_LEVELS, UPGRADES, UPGRADE_PRICE, STOP_UPGRADES, STOP_UPGRADE_PRICE, ROUTE_COLORS, N, WAGON_CAP, MONTH, ECO, LOOKS, LENGTHS, TRACKS, DOCKS, HOMES, CIVIC, CULTURE, DECOR, civicKind, wagonsAt, CALLS, RAILS, ROADS, cx, cz, id, mid } from './sim.js';
import { SHOP_PRICE, PUMP_PRICE, RARE, SHOP_TIME, PUMP } from './repair.js';
import { ERAS } from './ages.js';
import { TOOL_NODE, nodeOf, siteNode } from './tree.js';
import { makeStudy } from './study.js';
import { VERSIONS } from './versions.js';
import { METRICS, plot, range, value, growth } from './chart.js';
import { VERSION, since, inWords, askSite } from './update.js';
import { award, collect, makeHall, mergeBooks, readBook } from './feats.js';
import { makeCreate } from './create.js';
import { lateIcons } from './icons.js';
import { drawMap, drawEye, grabMap, dragMap, dropMap } from './map.js';
import { between, gives, partners, search } from './chains.js';
import { POLES } from './grid.js';
import { FIELDS, STRIPS, baysOf, stripsOf, stripRow } from './air.js';
import { WALK_PRICE } from './towns.js';
import { View } from './view.js';
import { picture, vista } from './pictures.js';
import { styleOf } from './homes.js';
import { makeTogether } from './together.js';
import { Trail, undoWord } from './undo.js';
import { makeSound, surround } from './sound.js';
import { makeSettings, gfxOf } from './settings.js';
import { makePhoto } from './photo.js';
import { trades, midOf, longOf } from './gates.js';
import { makeLesson } from './lesson.js';
import { makeRoutes } from './routes.js';
import { makeFinance } from './finance.js';
import { makeFactory } from './factory.js';
import { makeShelf, brief, trace } from './shelf.js';
import { LANGS, flag, guess, lang, setLang, townsAre } from './lang.js';
import { together as link } from './account.js';
import { tell } from './health.js';
import { openStore, list as saves, save, rename, drop, push, login, logout, store, book, MAX_SAVES } from './store.js';


const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const $ = i => document.getElementById(i), fmt = n => (Math.round(n) || 0).toLocaleString('uk-UA').replace(/\u00a0/g, ' ');
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MONTHS = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
const GREEN = '#3ddc84', RED = '#ff4d4d', GOLD = '#ffd24a', WHITE = '#ffffff';

// --- Малюнки ---------------------------------------------------------------------
const svg = (inner, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const I = '#1f2b56';
const ICON = {
	pax: `<circle cx="12" cy="7.5" r="4.5" fill="#ffcf9e" stroke="${I}" stroke-width="1.6"/><path d="M3.5 21c0-5 3.5-7.5 8.500-7.500s8.500 2.500 8.500 7.500z" fill="#ff7aa8" stroke="${I}" stroke-width="1.600"/>`,
	coal: `<path d="M3 17l3-8 6-4 7 4 2 8-6 4H7z" fill="#3b3f52" stroke="${I}" stroke-width="1.600"/><path d="M8 10l4-2 3 3-4 2z" fill="#7d84a3"/>`,
	wood: `<rect x="2" y="8" width="17" height="8" rx="4" fill="#a8683a" stroke="${I}" stroke-width="1.600"/><circle cx="18" cy="12" r="4" fill="#f0c98d" stroke="${I}" stroke-width="1.600"/><circle cx="18" cy="12" r="1.400" fill="#a8683a"/>`,
	grain: `<path d="M12 22V9" stroke="${I}" stroke-width="2"/><g fill="#f2bd2c" stroke="${I}" stroke-width="1.300"><ellipse cx="12" cy="5" rx="2.600" ry="3.600"/><ellipse cx="7.500" cy="10" rx="2.300" ry="3.600" transform="rotate(-35 7.500 10)"/><ellipse cx="16.500" cy="10" rx="2.300" ry="3.600" transform="rotate(35 16.500 10)"/><ellipse cx="7.500" cy="16" rx="2.300" ry="3.600" transform="rotate(-35 7.500 16)"/><ellipse cx="16.500" cy="16" rx="2.300" ry="3.600" transform="rotate(35 16.500 16)"/></g>`,
	iron: `<path d="M3 17l3-8 6-4 7 4 2 8-6 4H7z" fill="#c65a3c" stroke="${I}" stroke-width="1.600"/><path d="M8 10l4-2 3 3-4 2z" fill="#f09a72"/>`,
	planks: `<g fill="#e8a55c" stroke="${I}" stroke-width="1.500"><path d="M2 17l14-4 6 2-14 5z"/><path d="M2 12l14-4 6 2-14 5z"/><path d="M2 7l14-4 6 2-14 5z"/></g>`,
	food: `<path d="M3 11c0-4 4-6 9-6s9 2 9 6c0 1.500-1 2.500-2 2.500V19H5v-5.500c-1 0-2-1-2-2.500z" fill="#e39a3a" stroke="${I}" stroke-width="1.600"/><path d="M9 8v4M13 8v4" stroke="#fff0c8" stroke-width="1.800"/>`,
	steel: `<path d="M3 19l3-9h12l3 9z" fill="#a9bfd6" stroke="${I}" stroke-width="1.600"/><path d="M6 10l3-5h6l3 5z" fill="#dbe7f3" stroke="${I}" stroke-width="1.600"/>`,
	toys: `<rect x="3" y="11" width="9" height="9" fill="#ff5a4e" stroke="${I}" stroke-width="1.600"/><circle cx="17" cy="15.500" r="4.500" fill="#ffc83d" stroke="${I}" stroke-width="1.600"/><path d="M4 10l5-7 5 7z" fill="#8a5cf0" stroke="${I}" stroke-width="1.600"/>`,
};
{ // вантажі другої й третьої епох
	const drop = (a, b) => `<path d="M12 1.500c4 6 7 9 7 13a7 7 0 01-14 0c0-4 3-7 7-13z" fill="${a}" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M8.500 15a4 4 0 003 3.500" stroke="${b}" stroke-width="2" fill="none" stroke-linecap="round"/>`, rock = (a, b) => `<path d="M3 17l3-8 6-4 7 4 2 8-6 4H7z" fill="${a}" stroke="${I}" stroke-width="1.600"/><path d="M8 10l4-2 3 3-4 2z" fill="${b}"/>`;
	Object.assign(ICON, {
		oil: drop('#4a3a5e', '#a99cc4'), copper: rock('#2fa68c', '#a5ead4'), bauxite: rock('#d9825b', '#f7c8ab'),
		fuel: `<path d="M4 6h11v16H4z" fill="#e0457b" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M6 2.500h7V6H6z" fill="#ffc83d" stroke="${I}" stroke-width="1.500"/><path d="M6.500 9h6v4h-6z" fill="#fff"/><path d="M15 9l4 2v8a1.800 1.800 0 003 0V9l-3-3" fill="none" stroke="${I}" stroke-width="1.700"/>`,
		furniture: `<path d="M6 2h12v11H6z" fill="#d97a45" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M5 12h14v4H5z" fill="#ffc83d" stroke="${I}" stroke-width="1.600"/><path d="M6.500 16v6M17.500 16v6M10 5v5M14 5v5" stroke="${I}" stroke-width="2"/>`,
		cable: `<circle cx="12" cy="12" r="10" fill="#e8a55c" stroke="${I}" stroke-width="1.600"/><circle cx="12" cy="12" r="6.500" fill="#ff8a2b" stroke="${I}" stroke-width="1.300"/><path d="M8 9.500q4-3.500 8 0M7.500 12.500q4.500-3.500 9 0" stroke="#fff3d6" stroke-width="1.200" fill="none"/><circle cx="12" cy="13" r="2.200" fill="${I}"/>`,
		alu: `<g fill="#c9e2f2" stroke="${I}" stroke-width="1.500" stroke-linejoin="round"><path d="M1.500 20l1.500-6h7l1.500 6zM12.500 20l1.500-6h7l1.500 6zM7 13l1.500-6h7l1.500 6z"/></g><path d="M9.500 9h4" stroke="#fff" stroke-width="1.500"/>`,
		tech: `<rect x="2" y="3.500" width="20" height="13" rx="2" fill="#2a2f4f" stroke="${I}" stroke-width="1.600"/><rect x="4.500" y="6" width="15" height="8" rx="1" fill="#5fe0ff"/><path d="M12 17v3.500M7 21h10" stroke="${I}" stroke-width="2.200"/><path d="M12.800 6.500l-3 4h2.400l-1 3 3-4h-2.400z" fill="#ffc83d"/>`,
	});
}
Object.assign(ICON, lateIcons(I));
const BOLT = svg(`<path d="M14 1.500L4 14h6.500L8.500 22.500 20 9.500h-7z" fill="#ffd42e" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/>`);
const TOOL = {
	look: ['Огляд', `<path d="M5 2l14 10-6 1.200 3.500 7-3 1.500-3.500-7L5 19z" fill="#fff" stroke="${I}" stroke-width="1.700" stroke-linejoin="round"/>`],
	rail: ['Колія', `<g stroke="#a8683a" stroke-width="2.600"><path d="M5 19.500h14M6 14.500h12M7 9.500h10M8 5h8"/></g><g stroke="${I}" stroke-width="2.200"><path d="M7 22L10 2M17 22L14 2"/></g>`],
	station: ['Станція', `<path d="M2 11l10-7 10 7z" fill="#ff5a4e" stroke="${I}" stroke-width="1.600"/><path d="M4 11h16v7H4z" fill="#fff3d6" stroke="${I}" stroke-width="1.600"/><circle cx="12" cy="8.300" r="1.500" fill="#fff"/><path d="M10 18v-4h4v4M1.500 20.500h21" stroke="${I}" stroke-width="1.800" fill="#7fd0ee"/>`],
	train: ['Потяг', `<rect x="4" y="3" width="16" height="15" rx="4" fill="#2f9e8f" stroke="${I}" stroke-width="1.600"/><rect x="7" y="6" width="10" height="5" rx="1.500" fill="#d3f3ff" stroke="${I}" stroke-width="1.300"/><circle cx="8" cy="14.500" r="1.500" fill="#ffc83d"/><circle cx="16" cy="14.500" r="1.500" fill="#ffc83d"/><path d="M7 18l-3 4M17 18l3 4M6 20.500h12" stroke="${I}" stroke-width="1.800"/>`],
	road: ['Дорога', `<path d="M8 2h8l5 20H3z" fill="#7a809c" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 4v3M12 10v4M12 17v4" stroke="#fff" stroke-width="1.900"/>`],
	halt: ['Зупинка', `<path d="M3 5h13v3H3z" fill="#2f9fd1" stroke="${I}" stroke-width="1.500"/><path d="M5 8v12M14 8v12M2 20.500h20" stroke="${I}" stroke-width="1.800"/><path d="M6.500 15h6" stroke="#a8683a" stroke-width="2.600"/><path d="M19.500 20V6" stroke="${I}" stroke-width="1.600"/><rect x="17" y="3" width="5" height="5" rx="1" fill="#ffc83d" stroke="${I}" stroke-width="1.300"/>`],
	dock: ['Склад', `<path d="M8 11l7-5 7 5v10H8z" fill="#ff9d3f" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 21v-6h6v6" fill="#e7ebf3" stroke="${I}" stroke-width="1.400"/><path d="M5 21V4h9M2.500 21h20" stroke="${I}" stroke-width="1.800" fill="none"/><path d="M12 4v3" stroke="${I}" stroke-width="1.300"/><rect x="2" y="16" width="5" height="5" fill="#ffc83d" stroke="${I}" stroke-width="1.400"/>`],
	depot: ['Депо', `<path d="M2 10l10-7 10 7v11H2z" fill="#ffd25e" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M6 21v-8h12v8" fill="#3b4268" stroke="${I}" stroke-width="1.500"/><path d="M6 15.500h12M6 18h12" stroke="#c3cbe0" stroke-width="1.100"/>`],
	car: ['Машина', `<rect x="2" y="7" width="12" height="9" rx="1" fill="#ffc83d" stroke="${I}" stroke-width="1.600"/><path d="M14 9h4l4 4v3h-8z" fill="#ff5a4e" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M16 10.500h1.500l2 2H16z" fill="#d3f3ff"/><g fill="#fff" stroke="${I}" stroke-width="1.700"><circle cx="6.500" cy="17" r="2.200"/><circle cx="17.500" cy="17" r="2.200"/></g>`],
	clear: ['Знести', `<path d="M3 21V11l6-5v5l6-5v15z" fill="#ff8a7a" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M13 9l8 9M21 9l-8 9" stroke="#fff" stroke-width="5"/><path d="M13 9l8 9M21 9l-8 9" stroke="#e0352b" stroke-width="2.600"/>`],
	fell: ['Дерева', `<path d="M10 2l6 8h-3l5 7H2l5-7H4z" fill="#3fae5a" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M10 17v5" stroke="#a8683a" stroke-width="3"/><path d="M15 21l7-7" stroke="#e0352b" stroke-width="2.600"/>`],
	level: ['Рівняти', `<path d="M2 14h20v7H2z" fill="#7cc945" stroke="${I}" stroke-width="1.600"/><path d="M4 9h16M7 6L4 9l3 3M17 6l3 3-3 3" stroke="${I}" stroke-width="2" fill="none"/>`],
	up: ['Вище', `<path d="M2 21l7-9 4 4 3-3 6 8z" fill="#7cc945" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 11V3M8 6l4-4 4 4" stroke="${I}" stroke-width="2.200" fill="none"/>`],
	down: ['Нижче', `<path d="M2 13h5l5 6 5-6h5v8H2z" fill="#b8a58f" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 2v9M8 8l4 4 4-4" stroke="${I}" stroke-width="2.200" fill="none"/>`],
	fill: ['Засипати', `<path d="M2 13h20v8H2z" fill="#3fa9e0" stroke="${I}" stroke-width="1.600"/><path d="M5 21l7-9 7 9z" fill="#f2d58a" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M9 3v4M12 1.500v6M15 3v4" stroke="#a8683a" stroke-width="2"/>`],
	light: ['Світлофор', `<rect x="7" y="1.500" width="10" height="17" rx="4" fill="#3b4268" stroke="${I}" stroke-width="1.600"/><circle cx="12" cy="5.300" r="1.900" fill="#ff5a4e"/><circle cx="12" cy="10" r="1.900" fill="#ffc83d"/><circle cx="12" cy="14.700" r="1.900" fill="#3ddc84"/><path d="M12 18.500V23M8 23h8" stroke="${I}" stroke-width="2"/>`],
	port: ['Порт', `<path d="M1 17h22v6H1z" fill="#3fa9e0" stroke="${I}" stroke-width="1.500"/><path d="M2 9l6-5 6 5v8H2z" fill="#fff3d6" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M1.500 9.500L8 4l6.500 5.500" fill="none" stroke="#2f7fd1" stroke-width="2.600"/><path d="M6 17v-5h4v5" fill="#a8683a"/><path d="M14 17h8M18 17V5h5M22 5v5" stroke="${I}" stroke-width="1.800" fill="none"/><rect x="20" y="10" width="4" height="4" fill="#ff8a2b" stroke="${I}" stroke-width="1.200"/>`],
	signal: ['Світлофор', `<path d="M12 11v11M8 22h8" stroke="${I}" stroke-width="2.200"/><rect x="7.500" y="1.500" width="9" height="13" rx="4" fill="#3b4268" stroke="${I}" stroke-width="1.600"/><circle cx="12" cy="5.300" r="2" fill="#3ddc84"/><circle cx="12" cy="10.600" r="2" fill="#ff5a4e"/><path d="M2 19.500h5M17 19.500h5" stroke="#a8683a" stroke-width="2.600"/>`],
	way: ['Напрямок', `<g stroke="#a8683a" stroke-width="2.400"><path d="M4 5v14M9 5v14M14 5v14M19 5v14"/></g><path d="M1.500 8h21M1.500 16h21" stroke="${I}" stroke-width="1.900"/><path d="M7 9.500h6V6l6 6-6 6v-3.500H7z" fill="#ffc83d" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/>`],
	shed: ['Депо', `<path d="M2 10l10-7 10 7v11H2z" fill="#ff8a7a" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M6 21v-9h12v9" fill="#3b4268" stroke="${I}" stroke-width="1.500"/><rect x="8.500" y="13.500" width="7" height="6" rx="1.500" fill="#2f9e8f" stroke="#fff" stroke-width="1"/><path d="M8 22.500h8" stroke="#a8683a" stroke-width="2"/>`],
	airport: ['Аеропорт', `<path d="M1 18h22v5H1z" fill="#5f6580" stroke="${I}" stroke-width="1.500"/><path d="M4 20.500h4M10 20.500h4M16 20.500h4" stroke="#fff" stroke-width="1.500"/><path d="M1.500 11h12v7h-12z" fill="#fff3d6" stroke="${I}" stroke-width="1.500"/><path d="M3.500 14h8" stroke="#3fa9e0" stroke-width="2.500"/><path d="M17 18V8h3v10" fill="#fff" stroke="${I}" stroke-width="1.500"/><path d="M15 3h7l-1.200 5h-4.600z" fill="#8fd3ee" stroke="${I}" stroke-width="1.500" stroke-linejoin="round"/>`],
	plane: ['Літак', `<path d="M12 1.500c1.600 0 2.200 2 2.200 4v3.500l8.300 5v2.700l-8.300-2.500v4.300l2.600 2v2L12 21.300 7.200 22.500v-2l2.600-2v-4.300L1.500 16.700V14l8.300-5V5.500c0-2 .6-4 2.200-4z" fill="#fff" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 4.500v13" stroke="#ff5a4e" stroke-width="2"/>`],
	ship: ['Корабель', `<path d="M7 11V6h7v5" fill="#fff" stroke="${I}" stroke-width="1.600"/><path d="M10 6V2h3v4" fill="#ffc83d" stroke="${I}" stroke-width="1.400"/><path d="M1.500 11h21l-4 8H5z" fill="#ff5a4e" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M1 20.500q2.800-2.500 5.500 0t5.500 0 5.500 0 5.500 0" stroke="#2f7fd1" stroke-width="2.200" fill="none"/>`],
};
Object.assign(TOOL, {
	home: ['Житло', `<path d="M2 11l7-7 7 7v10H2z" fill="#fff3d6" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M1 11.500L9 3.500l8 8" fill="none" stroke="#ff5a4e" stroke-width="2.600"/><path d="M7 21v-6h4v6" fill="#a8683a"/><path d="M16 8h6v13h-6z" fill="#8fd3ee" stroke="${I}" stroke-width="1.500"/><path d="M18 11h2M18 14h2M18 17h2" stroke="#fff" stroke-width="1.500"/>`],
	fire: ['Пожежна', `<path d="M12 1.500c1 4 6.500 6 6.500 12.500a6.500 7 0 01-13 0c0-3 1.500-4.500 2.500-6 .5 1.500 1.200 2 2 2.500C10 7 10.500 4 12 1.500z" fill="#ff5a2b" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 11c.5 2 3 3 3 5.500a3 3 0 01-6 0c0-2 2-3 3-5.500z" fill="#ffc83d"/>`],
	police: ['Поліція', `<path d="M12 1.500l8.500 3v7c0 5.500-4 9-8.500 11-4.500-2-8.500-5.500-8.500-11v-7z" fill="#3f8fd9" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 6l1.700 3.600 3.900.500-2.900 2.700.800 3.900L12 14.800l-3.500 1.900.800-3.900-2.900-2.700 3.900-.500z" fill="#ffc83d"/>`],
	hospital: ['Лікарня', `<rect x="2.500" y="3" width="19" height="18" rx="3" fill="#fff" stroke="${I}" stroke-width="1.600"/><path d="M12 6.500v11M6.500 12h11" stroke="#e0453d" stroke-width="4"/>`],
});
TOOL.line = ['Лінія', `<path d="M12 2v20M6 6h12M4 10.500h16M8 22l4-7 4 7" stroke="${I}" stroke-width="2" fill="none"/><path d="M1 8q5 3 5-2M23 8q-5 3-5-2" stroke="${I}" stroke-width="1.300" fill="none"/><path d="M14.500 11l-6 6.500h4L10.500 23l7-7.500h-4z" fill="#ffd42e" stroke="${I}" stroke-width="1.200" stroke-linejoin="round"/>`];
TOOL.street = ['Вулиця', ''];
TOOL.decor = ['Декорації', `<path d="M8 21v-6" stroke="#8a5a34" stroke-width="2.600"/><circle cx="8" cy="9" r="6" fill="#5fae46" stroke="${I}" stroke-width="1.500"/><circle cx="6" cy="7.500" r="1.800" fill="#a6e07a"/><path d="M17.500 21V6" stroke="${I}" stroke-width="1.800"/><path d="M17.500 6h5l-1.500 2.200 1.500 2.300h-5z" fill="#ffc83d" stroke="${I}" stroke-width="1.200" stroke-linejoin="round"/><path d="M2 21.500h20" stroke="${I}" stroke-width="2.200"/>`];
TOOL.culture = ['Культура', `<path d="M2 9.500l10-7 10 7z" fill="#ffc83d" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M5 10.500v8M9.700 10.500v8M14.300 10.500v8M19 10.500v8" stroke="#8a5cf0" stroke-width="2.400"/><path d="M2 21h20" stroke="${I}" stroke-width="2.800"/>`];
const SERVICE = ['fire', 'police', 'hospital'];
/** Вузол дерева розвитку, без якого інструмент ще не працює, або порожньо. */
const later = t => { const k = sim?.era && TOOL_NODE[t]; return k && (sim.free ? nodeOf(k).t > sim.era.n : !sim.knows(k)) ? k : ''; };
const SOIL = ['fell', 'level', 'up', 'down', 'fill'];
const DOZER_ICON = `<path d="M9 5h7v8H9z" fill="#d3f3ff" stroke="${I}" stroke-width="1.600"/><path d="M7 11h13v5H7z" fill="#ffc83d" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><rect x="6" y="16" width="15" height="5" rx="2.500" fill="#7a809c" stroke="${I}" stroke-width="1.600"/><path d="M4 10c-2 3-2 7-2 11h3z" fill="#ff8a2b" stroke="${I}" stroke-width="1.500" stroke-linejoin="round"/><path d="M4 16h3" stroke="${I}" stroke-width="1.800"/>`;
/** Картинки кнопок: сцени зі scenes.js або міські споруди. */
const FACE = { fire: ['city', 'fire'], police: ['city', 'police'], hospital: ['city', 'hospital'], culture: ['city', 'museum'], decor: ['city', 'fountain'], rails: ['loco', 1], roads: ['car', 0], sea: ['ship', 1], air: ['plane', 1] };
const homeAge = () => styleOf(sim, { level: sim.sites.reduce((n, s) => (s.kind === 'town' && !s.dead && s.level > n ? s.level : n), 1) }), face = t => `<i class="pic ${FACE[t] ? picture(...FACE[t], '', true) : vista(t === 'home' ? 'ui-home0-' + homeAge() : 'ui-' + t)}" aria-hidden="true"></i>`;
/** Групи нижнього меню: назва, малюнок, інструменти, сторінка зі списком. */
const GROUPS = {
	rails: ['Залізниця', TOOL.train[1], ['rail', 'station', 'signal', 'way', 'shed', 'train'], 'trains', 'Усі потяги'],
	roads: ['Транспорт', TOOL.car[1], ['road', 'depot', 'car', 'halt', 'light', 'dock'], 'cars', 'Усі машини'],
	sea: ['Кораблі', TOOL.ship[1], ['port', 'ship'], 'ships', 'Усі кораблі'],
	air: ['Літаки', TOOL.plane[1], ['airport', 'plane'], 'planes', 'Усі літаки'],
	town: ['Місто', TOOL.home[1], ['home', 'street', ...SERVICE, 'culture', 'decor', 'line'], 'towns', 'Усі міста'],
	dozer: ['Редагування', DOZER_ICON, ['clear', ...SOIL], null, ''],
};
/** Вид транспорту: сторінка купівлі та інструмент. */
const BUY = { train: 'buy', car: 'hire', ship: 'sail', plane: 'fly' }, KIND = { rail: 'train', road: 'car', sea: 'ship', air: 'plane' }, onRoad = q => !q.port && !q.air, stopKind = st => (st.air ? 'plane' : st.port ? 'ship' : st.halt ? 'car' : 'train');
/** Валюти: лише знак на монеті й біля грошей, ціни від неї не змінюються. [знак, назва, колір монети, світліший, темніший]. */
const COINS = { uah: ['₴', 'Гривня'], usd: ['$', 'Долар'], eur: ['€', 'Євро'], gbp: ['£', 'Фунт'], pln: ['zł', 'Злотий'], czk: ['Kč', 'Крона'], try: ['₺', 'Ліра'], jpy: ['¥', 'Єна'], cny: ['元', 'Юань'], krw: ['₩', 'Вона'], brl: ['R$', 'Реал'], star: ['★', 'Монета Рейкограда'] };
const money5 = () => COINS[prefs.coin] || COINS.uah, sum5 = n => `${fmt(n)}&nbsp;${money5()[0]}`;
const coin = sign => svg(`<circle cx="12" cy="12.600" r="10.600" fill="#d98a1c" stroke="${I}" stroke-width="1.300"/><circle cx="12" cy="11.600" r="10.200" fill="#ffc83d" stroke="${I}" stroke-width="1"/><circle cx="12" cy="11.600" r="7.700" fill="#ffe08a" stroke="#e39a22" stroke-width="1"/><path d="M4.200 9.200a8.300 8.300 0 0 1 4.600-5" stroke="#fff6d6" stroke-width="1.500" stroke-linecap="round" fill="none"/><text x="12" y="${sign === '★' ? 15.6 : 15.7}" text-anchor="middle" font-family="Rubik,Arial,sans-serif" font-weight="800" font-size="${sign.length > 1 ? 8 : 11.5}" fill="${I}">${sign}</text>`, '');
const ic = c => svg(ICON[c]).replace('<svg', `<svg role="img" aria-label="${CARGO[c].name}"`).replace(' aria-hidden="true"', '');

// --- Звук -------------------------------------------------------------------------
const sound = makeSound(), beep = sound.beep;
const SFX = {
	undo: () => beep([[520, 0, 0.1], [390, 0.07, 0.16]], 'triangle', 0.04),
	coin: () => beep([[880, 0, 0.12], [1320, 0.07, 0.2]]), build: () => beep([[190, 0, 0.09], [140, 0.05, 0.1]], 'square', 0.03), bad: () => beep([[180, 0, 0.12], [130, 0.1, 0.2]], 'sawtooth', 0.025),
	win: () => beep([[523, 0, 0.18], [659, 0.12, 0.18], [784, 0.24, 0.18], [1047, 0.36, 0.4]], 'triangle', 0.07), horn: () => beep([[415, 0, 0.5], [523, 0, 0.5], [622, 0, 0.5]], 'sawtooth', 0.018),
};

// --- Стан ---------------------------------------------------------------------------
const view = new View($('view'));
let slot = null, group = null, rev = 0, drawnRoutes = '', brush = 3, stroke = null, doom = -1, scene = 'main', trouble = '', setup = { lesson: 'y', mode: 'n', eco: 'norm', size: 'm', towns: 'm', sites: 'm', land: 'm', fuel: 'norm', seed: 7, name: '', rules: 'real', spin: 'n', back: 'y', shed: 'y', coop: false, team: { own: 'n', touch: 'all', time: 'all', gift: 'y', free: 'y' } }, sigLook = 'mast', platform = 4, trackKind = 0, paveKind = 0, homeSize = 0, rows = 1, dockSize = 0, cult = 'park', armed = -1, entering = false;
let sim, playing = false, speed = 1, tool = 'look', page = null, stops = [], model = 0, wagons = 3, axis = 1, dir = 2, carType = 0, shipType = 0, planeType = 0, stopsFor = 'train', anchor = -1, hover = -1, plan = null, door8 = -1, // door8: куди гравець повернув вхід міської будівлі
	 tint = '', sure = '';
const prefs = (() => { try { return JSON.parse(localStorage.getItem('reikograd-prefs')) || {}; } catch { return {}; } })();
const keepPrefs = () => { try { localStorage.setItem('reikograd-prefs', JSON.stringify(prefs)); } catch { /* без сховища граємо далі */ } };

/** Кожна зміна острова йде звідси: в одного гравця відбувається одразу, у спільній грі розсилається всім. then отримає результат. */
let bundle = 0; /** Кілька команд одного натискання скасовуються разом. */
function bundled(f) { bundle = ++gesture; try { f(); } finally { bundle = 0; } }
function run(name, args, then) {
	if (rewind) return;
	if (T.room) { if (!T.room.send(name, args, then)) warn('Зачекайте: звіряємо острів з іншими гравцями'); return; }
	const big = giant(sim.opts.size), key = bundle ? 'all' + bundle : /^(soil|raze)$/.test(name) ? name + gesture : /^(name|paint)$/.test(name) ? name + args[0] : ''; sim.taped = big; const fresh = !big && name !== 'undo' && trail.before(sim, name, key);
	const got = sim.act(0, name, args); if (!got && fresh) trail.spare(); if (got && /^(learn|age)$/.test(name)) trail.clear(); if (then) then(got);
}
/** Скасування: знімки острова (trail) або команда undo там, де знімок не годиться. gesture: номер натискання, один рух мишею скасовується разом. */
const trail = new Trail(); let gesture = 0, rewind = false; // rewind: острів саме наздоганяє час після скасування
const undoable = () => (T.room || giant(sim.opts.size) ? sim.tapeOf(sim.me ?? 0).at(-1)?.n || '' : trail.next(sim));
async function undo() {
	if (rewind) return;
	const said = n => { SFX.undo(); news(`Скасовано: ${undoWord(n)}`); draw(); }; if (!undoable()) { warn('Скасовувати нічого'); return; }
	if (T.room || giant(sim.opts.size)) { run('undo', [], n => { if (n) said(n); }); return; }
	const was = sim, q = trail.start(sim); rewind = true;
	try { for (let k = q.run(60); k < 1; k = q.run(30)) { say5(`Скасовую: ${Math.floor(k * 100)}%`); await new Promise(r => setTimeout(r)); if (sim !== was || !playing || T.room) return; } } finally { rewind = false; $('said').hidden = true; } // гравець уже відкрив інший острів
	const old = page; anchor = armed = -1; stroke = null; plan = null; use(q.sim, true); stops = stops.filter(i => sim.stop(i)); page = old && goneFrom(old) ? null : old; if (view.follow !== null && !sim.mover(view.follow)) { view.follow = null; view.cab = false; }
	hover = -2; aim(-1); check(); said(q.name);
}
/** Чи показує сторінка p те, чого на острові вже немає. */
const goneFrom = p => (/^(train|car|ship|plane)$/.test(p[0]) ? !sim.mover(p[1]) : p[0] === 'station' ? !sim.stop(p[1]) : p[0] === 'depot' || p[0] === 'shed' ? !sim[p[0]](p[1]) : p[0] === 'route' ? !sim.route(p[1]) : p[0] === 'signal' ? !sim.signalOn(p[1]) : false);
/** Показує острів sim. same: це той самий острів, лише перечитаний, тому екран не чіпаємо. */
function use(s, same = false) {
	const seen = same && [view.follow, view.cab]; sim = s; townsAre(s.sites.filter(q => q.kind === 'town').map(q => q.name)); if (!same) { streetKind = 1; trackKind = paveKind = 0; model = carType = shipType = planeType = 0; } s.goalsOff = prefs.goals === false; view.setSim(s); checkAt = 0; drawnRoutes = ''; rev++; tags.clear(); $('labels').textContent = '';
	if (same) [view.follow, view.cab] = seen; else { troubles = []; known = null; page = null; stops = []; anchor = -1; const a = s.sites[0], b = s.sites[1]; view.focus((a.x + b.x) / 2 + 1, (a.z + b.z) / 2 + 1, 30); }
	s.listen = (e, d, whose) => {
		if (e === 'broken') { tell('error', d?.message, d?.stack); return; } // команда не виконалася через помилку в грі
		if (whose && s.team) { if (s.holder(whose) !== s.me) return; } // біда з чужим транспортом
		else if (/^(hint|poor|note)$/.test(e) && s.team && (s.by >= 0 ? s.by !== s.me : s.team.own && s.now !== s.me)) return; // чужі підказки
		if (e === 'joined') news(`${d.name}: тепер теж тут`); if (e === 'left') news(`${d.name}: більше не на острові`);
		if (e === 'gift') { const p = s.team.players; if (d.to === s.me) SFX.coin(); if (d.to === s.me || d.from === s.me) news(d.to === s.me ? `${p[d.from].name} надсилає вам ${fmt(d.sum)}` : `Надіслано ${fmt(d.sum)}: ${p[d.to].name}`); }
		if (e === 'rail') { rev++; view.railsChanged(d); view.stationsDirty = true; }
		if (e === 'station') view.stationsDirty = true;
		if (e === 'house') { view.clearTrees(d.cells); view.town(d); if (d.houses % 3 === 0) news(`${d.name} росте: уже ${d.houses} осель`); }
		if (e === 'civic') { rev++; view.clearTrees([d.c]); view.town(d.s, true); }
		const ours = q => s.tied(s.sites[q.site], s.me, CALLS[q.kind].who); // виклики в містах, де в гравця нічого немає, його не турбують
		if (e === 'call' && ours(d)) { news(`${s.sites[d.site].name}: ${CALLS[d.kind].on}`); beep([[660, 0, 0.2], [880, 0.2, 0.2]], 'triangle', 0.03); }
		if (e === 'siren' && (!s.team || s.holder(s.civic(d.civic)) === s.me)) beep([[740, 0, 0.25], [560, 0.25, 0.25], [740, 0.5, 0.25], [560, 0.75, 0.25]], 'triangle', 0.025);
		if (e === 'called' && ours(d.q)) news(`${s.sites[d.q.site].name}: ${CALLS[d.q.kind][d.good ? 'done' : 'fail']}${d.good ? '. +60' : ''}`);
		if (e === 'town') { const t = d.s; view.clearTrees(t.cells); view.town(t); news(`${t.name} тепер ${TOWN_LEVELS[t.level - 1].name}, рівень ${t.level}.${d.fresh ? ` +${fmt(200 * t.level)}` : ''}`); SFX.win(); const l = d.fresh ? Object.values(CULTURE).filter(k => k.level === t.level) : []; if (l.length) news(`${t.name}: тепер можна збудувати: ${l.map(k => k.name.toLowerCase()).join(', ')}`); }
		if (e === 'grid') view.gridChanged(d); if (e === 'street') { rev++; view.clearTrees(d.cells); view.town(d, true); }
		if (e === 'rise') { rev++; view.rise(d, !$('epoch').hidden || queue8.length > 0); }
		if (e === 'study') { if (!study.on) learnt8++; news(`Вивчено: ${study.name(d)}. +${fmt(s.bonusOf(d))}`); SFX.win(); }
		if (e === 'learn') { const q = nodeOf(d.id); if (d.stage) { view.restyle(); news(`Почалася ${ERAS[d.stage].name.toLowerCase()}: з нею нові заводи й транспорт`); } if (s.team && d.by !== s.me) { news(`${s.team.players[d.by]?.name || ''}: відкрито «${study.name(q)}»`); SFX.win(); } else bought(q, d.fresh, d.stage); }
		if (e === 'age') setTimeout(() => { if (sim !== s) return; streetKind = 1; trackKind = paveKind = 0; model = carType = shipType = planeType = 0; if (later(tool)) setTool('look'); use(s, true); news(d.pick ? `Тепер на острові ${ERAS[d.n].name.toLowerCase()}` : 'Знову відкрито всі епохи'); draw(); });
		if (e === 'soil') { rev++; view.soilChanged(d); } if (e === 'trees') { if (s.vast) view.clearTrees(d); else setTimeout(() => { if (sim === s) use(s, true); }); }
		if (e === 'raze') { rev++; view.razed(d.s, d.cells); if (d.s.dead) news(`${d.s.name}: знесено`); }
		if (e === 'skip') news(`Ціль пропущено, бо потрібне для неї знесено: ${d.text}`);
		if (e === 'gate') view.resite(d); if (e === 'spread') { rev++; view.spread(d.s, d.fresh); news(`${d.s.name}: територія тепер ${span8(d.s)}`); }
		if (e === 'upgrade') { view.upgrade(d); d.cells.forEach(k => view.burst(k)); SFX.build(); }
		if (e === 'flip' && d.path) view.burst(d.path.steps[sim.headAt(d)][0], 0.5);
		if (e === 'hint') { hint(d); warned = performance.now() + 3500; }
		if (e === 'poor') { warn(`Бракує грошей: потрібно ${fmt(d)}`); }
		if (e === 'note') warn(d);
		if (e === 'level') news(`${d.name} розширилася: рівень ${d.level}`);
		if (e === 'unlock' && !(s.team?.own && s.now !== s.me)) { news(`Відкрито ${d.kind}: ${d.name}`); SFX.win(); }
		if (e === 'goal') { news(`Готово: ${d.text}. +${fmt(s.prizeOf(d.prize))}`); SFX.win(); }
		if (e === 'sale') { cash(d.st, d.sum); if (view.dist < 45) SFX.coin(); }
		if (e === 'year') news(`Рік завершено. Прибуток: ${fmt(profit(sim.lastYear))}`);
	};
}
const span8 = s => `${Math.max(s.size, longOf(s))} на ${Math.min(s.size, longOf(s))}`;
const profit = y => y.income + y.prize - y.build - y.trains - y.upkeep - (y.fuel || 0);
/** Скільки палива бере модель: «вугілля, 2,4 на 10 клітинок». */
const gas = k => `${k.gas}, ${(k.fuel * sim.fuelPrice() * 10).toFixed(1).replace('.', ',')} на 10&nbsp;клітинок`;
const gasFact = k => (sim.fuelPrice() ? `<br>${gas(k)}` : ''), burnt = (t, k) => (sim.fuelPrice() || t.fuel ? `<p class="muted">Паливо: ${sim.fuelPrice() ? gas(k) : 'безкоштовне'}. Витрачено: ${fmt(t.fuel || 0)}</p>` : '');
/** Історія сповіщень: на екрані вони зникають за кілька секунд, а тут лишаються, доки відкрито острів. */
let learnt8 = 0; // скільки дослідили, відколи гравець востаннє відкривав дерево розвитку
let log7 = [], unread7 = 0, open7 = false, shut7 = 0, popped7 = 0; // open7: панель будівництва розгорнута; shut7: коли її згорнути; popped7: коли розгорнули наведенням
function news(text, bad = false) {
	log7.unshift({ text, bad, at: sim?.time || 0, fresh: true }); log7.length = Math.min(log7.length, 80); if (page?.[0] !== 'notes') unread7++;
	const d = document.createElement('div'); d.className = bad ? 'card bad' : 'card'; d.textContent = text.replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1\u00a0'); $('news').append(d);
	while ($('news').children.length > 3) $('news').firstChild.remove(); setTimeout(() => d.remove(), 6000);
}
// --- Проблеми ---------------------------------------------------------------------------
let troubles = [], known = null, checkAt = 0;
const SIGN = bad => svg(`<path d="M12 2.500L22.500 21h-21z" fill="${bad ? '#ff5a4e' : '#ffc83d'}" stroke="${I}" stroke-width="1.800" stroke-linejoin="round"/><path d="M12 9v5.500" stroke="${bad ? '#fff' : I}" stroke-width="2.600" stroke-linecap="round"/><circle cx="12" cy="18" r="1.500" fill="${bad ? '#fff' : I}"/>`);
/** Раз на секунду шукає проблеми; про нові каже вголос. */
function check() {
	const now = performance.now(); if (now < checkAt) return; checkAt = now + 1000; troubles = sim.problems(sim.team ? sim.me : -1);
	const keys = new Set(troubles.map(p => p.key));
	if (known) for (const p of troubles) if (!known.has(p.key) && p.bad) { news(`${p.title}: ${p.brief}`, true); SFX.bad(); }
	known = keys;
}
const alarm = t => troubles.find(p => p.who.includes(t.id));
/** Пояснення проблеми з кнопками. own: показуємо на картці самого транспорту. */
function explain(p, own) {
	const i = troubles.indexOf(p), t = p.who.length && sim.mover(p.who[0]);
	return `<div class="issue ${p.bad ? 'bad' : ''}"><div class="row">${SIGN(p.bad)}<b class="grow">${own ? p.brief[0].toUpperCase() + p.brief.slice(1) : esc(p.title)}</b></div><p>${esc(p.why)}</p><p class="muted">${esc(p.fix)}</p><div class="wrap">${p.at ? btn('spot ' + i, 'Показати місце', 'main') : ''}${!own && t ? btn(`${sim.kindOf(t)} ${t.id}`, 'Відкрити') : ''}${p.act === 'dump' ? btn('dump ' + i, 'Викинути вантаж') : p.act === 'rescue' ? btn('rescue ' + i, 'Забрати з колії') : p.act === 'money' ? btn('open money', 'Фінанси') : p.act === 'route' ? btn('route ' + p.route, 'Відкрити маршрут') : ''}</div></div>`;
}
const kmh = v => Math.round(v * 40);
/** Чи стримує колія або дорога під транспортом його швидкість. */
function held5(t) {
	if (!t.path || t.state !== 'run') return ''; const train = sim.kindOf(t) === 'train', c = train ? t.path.steps[sim.headAt(t)][0] : sim.keyAt(t.path, t.s) >> 3, way = train ? RAILS[sim.railKind[c]] : ROADS[sim.roadKind[c]], top = (train ? LOCOS[t.model] : CARS[t.type]).speed;
	return way.speed < top - 0.01 ? `<p class="muted">${way.full} тут не дає їхати швидше за ${kmh(way.speed)} км/год, а ${train ? 'потяг' : 'машина'} може ${kmh(top)}.</p>` : '';
}
/** Кнопки, що перебудовують увесь шлях маршруту на кращу колію або дорогу. where: номер маршруту або 's' для вибраних зупинок. */
function lifts(rail, st, where, only = -1) {
	const all = rail ? RAILS : ROADS, list = all.map((k, i) => [k, i, i && sim.opened(k) && (only < 0 || only === i) ? (rail ? sim.planLift(st, i) : sim.planPave(st, i)) : null]).filter(q => q[2]?.cells.length);
	return list.map(([k, i, p]) => btn(`lift ${where}:${i}`, `${k.full} на всьому шляху, до ${kmh(k.speed)}&nbsp;км/год: ${fmt(p.cost)}`, '', sim.money < p.cost)).join('');
}
const alert = t => { const p = alarm(t); return p ? explain(p, true) : ''; };
const lack = (price, ready) => (ready && sim.money < price ? `<p class="poor">Бракує грошей: потрібно ще ${fmt(price - sim.money)}.</p>` : '');
let creditAt = 0, warned = 0, theirs = { id: '', till: 0 }; // theirs: чиє щойно погодилися знести
function warn(text) { hint(text, true); warned = performance.now() + 2600; SFX.bad(); }
function hint(text, bad = false) { if (!bad && performance.now() < warned) return; const h = $('hint'); h.hidden = !text; h.className = bad ? 'bad' : ''; if (h.dataset.t !== text) { h.dataset.t = text; h.innerHTML = text; } }

// --- Підписи на карті ------------------------------------------------------------------
const tags = new Map(), floats = [];
function tag(key, cls, act) { let t = tags.get(key); if (!t) { t = document.createElement('div'); t.className = 'tag ' + cls; t.dataset.act = act; $('labels').append(t); tags.set(key, t); } return t; }
function put(el, p, dy = 0) { if (!p) { el.style.visibility = 'hidden'; return; } el.style.visibility = ''; el.style.transform = `translate(${p[0].toFixed(1)}px,${(p[1] + dy).toFixed(1)}px) translate(-50%,-100%)`; }
function drawTags() {
	if (photo.on) return; const show = playing && !view.cab && prefs.labels !== false, live = new Set(), near = [...(plan && plan.sites ? plan.sites : []), ...chainSites];
	$('labels').style.display = show ? '' : 'none'; if (!show) return;
	const R = view.big ? Math.min(view.reach(), 26 + view.dist * 1.1) : 1e9, far = view.dist > 62;
	for (const s of sim.sites) {
		if (s.dead || s.veil || (view.big && !chainSites.has(s) && (Math.abs(s.x - view.look.x) > R || Math.abs(s.z - view.look.z) > R || (far && s.kind !== 'town')))) continue;
		const k = 's' + s.id, t = tag(k, '', 'site ' + s.id), [mx, mz] = midOf(s); live.add(k);
		const out = sim.offers(s).map(c => `${ic(c)} ${Math.floor(s.stock[c] || 0)}`).join(' '), need = SITES[s.kind].take.filter(c => s.kind !== 'town' && found5(c)).map(c => ic(c)).join('');
		const html = `<b>${s.name}</b>${s.volt > 0 ? BOLT : ''}${sim.shut(s) ? `<br><span class="muted">ще не відкрито</span>` : view.dist < 52 ? `<br>${need ? need + ' → ' : ''}${out || (SITES[s.kind].plant ? BOLT : '')}` : ''}`;
		paint5(t, html);
		t.classList.toggle('hot', near.includes(s)); put(t, view.screen(mx, sim.ground(mx, mz) + (s.kind === 'town' ? 1.35 : s.size > 2 ? 2.1 : 1.5), mz));
	}
	const label = (st, act, cls, own, c) => {
		const k = 't' + st.id; if (view.dist > (cls === 'road' ? 24 : 40) && !own) return; live.add(k);
		const t = tag(k, 'stop ' + cls, `${act} ${st.id}`), n = own ? stops.indexOf(st.id) : -1, text = (n >= 0 ? `${n + 1}. ` : '') + st.name;
		if (t.h !== text) t.textContent = t.h = text; t.classList.toggle('hot', n >= 0); if (sim.team) t.style.borderBottom = `3px solid ${sim.team.players[sim.whose(st)].hue}`;
		put(t, view.screen(cx(c), sim.deck(cx(c), cz(c)) + 0.62, cz(c)));
	};
	for (const st of sim.stations) label(st, 'station', '', tool === 'train', mid(st));
	for (const st of sim.halts) if (st.gate === undefined || (tool === 'car' && stops.includes(st.id))) label(st, 'station', st.air ? 'air' : st.port ? 'sea' : 'road', tool === stopKind(st), mid(st));
	for (const q of sim.depots) label(q, 'depot', 'road', false, q.cell); for (const q of sim.sheds) label(q, 'shed', '', false, q.cell);
	for (const q of T.peers()) {
		const k = 'c' + q.p, t = tag(k, 'peer', ''), [x, z, idle] = q.at, h = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M2 2l6.500 18 3.300-7.700L20 9.500z" fill="${q.hue}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg><span style="background:${q.hue}">${esc(q.name)}</span>`; live.add(k); if (t.h !== h) t.innerHTML = t.h = h;
		const p = view.screen(x, Math.max(0, sim.ground(x, z)), z); t.style.visibility = p ? '' : 'hidden'; if (p) t.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; t.style.opacity = idle > 8000 ? 0.45 : 1;
	}
	troubles.forEach((p, i) => {
		const flag = (k, act, x, z, up, text) => { live.add(k); const t = tag(k, 'flag' + (p.bad ? ' bad' : ''), ''); t.dataset.act = act; const h = SIGN(p.bad) + (text ? `<span>${text}</span>` : ''); if (t.h !== h) t.innerHTML = t.h = h; put(t, view.screen(x, sim.deck(Math.round(x), Math.round(z)) + up, z)); };
		for (const q of p.who) { const m = sim.mover(q); if (m && (m.state !== 'depot')) { const [x, z] = sim.place(m); flag('!' + q, `${sim.kindOf(m)} ${q}`, x, z, m.plane === undefined ? 0.75 : sim.pose(m).y - sim.deck(x, z) + 0.6, ''); } }
		if (p.at && /^(path|gate|call)/.test(p.key)) flag('at' + p.key, 'open trouble', p.at[0], p.at[1], /^call/.test(p.key) ? 0.95 : 0.35, p.brief);
	});
	for (const [k, t] of tags) if (!live.has(k)) { t.remove(); tags.delete(k); }
	for (let i = floats.length - 1; i >= 0; i--) {
		const f = floats[i], a = (performance.now() - f.at) / 1600;
		if (a >= 1) { f.el.remove(); floats.splice(i, 1); } else { put(f.el, view.screen(...f.p), -14 - a * 46); f.el.style.opacity = a > 0.6 ? (1 - a) / 0.4 : 1; }
	}
}
function cash(st, sum) {
	if (floats.length > 12) return;
	const el = document.createElement('div'), c = mid(st); el.className = 'cash'; el.textContent = '+' + fmt(sum); $('labels').append(el);
	floats.push({ el, at: performance.now(), p: [cx(c), sim.deck(cx(c), cz(c)) + 0.5, cz(c)] });
}

// --- Панелі ------------------------------------------------------------------------------
const btn = (act, text, cls = '', off = false) => `<button data-act="${act}" class="${cls}"${off ? ' disabled' : ''}>${text}</button>`;
const head = (title, sub = '') => `<header><div><h2>${title}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div>${btn('close', 'Закрити')}</header>`;
const SHIP_STATE = t => ({ depot: 'чекає причалу', lost: 'немає шляху водою', load: t.full && t.wait > 3 ? 'чекає повного завантаження' : 'вантажиться в порту' }[t.state] || (t.stuck > 1 ? 'чекає вільного причалу' : `пливе: ${sim.stop(t.stops[t.next])?.name || ''}`));
const STATE = t => (t.plane !== undefined ? sim.flightState(t) : t.ship !== undefined ? SHIP_STATE(t) : t.type !== undefined ? CAR_STATE(t) : { depot: t.home ? 'стоїть у депо' : t.shed ? 'чекає виїзду з депо' : 'чекає вільної платформи', lost: 'немає шляху', load: t.full && t.wait > 3 ? 'чекає повного завантаження' : 'вантажиться' }[t.state] || (t.stuck > 1 ? `чекає на сигнал${sim.train(t.block) ? `, попереду ${sim.train(t.block).name}` : ''}` : t.home ? 'їде в депо' : `їде${t.rev ? ' задки' : ''}: ${sim.station(t.stops[t.next])?.name || ''}`));
const CAR_STATE = t => (t.fix ? sim.brokenState(t) : t.state === 'lost' ? 'немає дороги' : t.state === 'depot' ? (t.home ? 'стоїть у депо' : 'виїжджає з депо') : t.state === 'load' ? (t.full && t.wait > 3 ? 'чекає повного завантаження' : sim.garaged(t) ? 'вантажиться в гаражі складу' : 'на зупинці') : t.hold > 1 ? 'чекає місця на складі' : t.over ? 'обганяє' : t.stuck > 1 ? 'чекає в заторі' : t.home ? 'їде в депо' : `їде: ${sim.stop(t.stops[t.next])?.name || ''}`);
const steps = (n, of) => `<div class="steps">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</div>`;
/** Зупинки нового маршруту: кожну можна прибрати хрестиком або правою кнопкою миші. */
const chosen = list => (list.length ? `<div class="halts5">${list.map((s, i) => `<div class="row" data-cut="${i}"><span class="dot">${i + 1}</span><span class="grow">${s.name}</span>${btn('cut ' + i, '×').replace('<button', '<button title="Прибрати" aria-label="Прибрати"')}</div>`).join('')}</div>${matchMedia('(hover:hover)').matches ? '<p class="muted">Помилилися? Натисніть правою кнопкою миші, і зупинка зникне зі списку.</p>' : ''}` : '');
const route = list => `<div>${list.map((s, i) => `<div class="row" style="padding:3px 0"><span class="dot">${i + 1}</span>${s?.name || ''}</div>`).join('')}</div>`;
const tint5 = t => `style="box-shadow:inset 6px 0 0 ${esc(sim.route(t.route)?.color || '#fff')}"`;
/** Кружечок кольору власника у спільній грі. */
const chip = o => { const q = sim.team?.players[sim.whose(o)]; return q ? `<i class="own" style="background:${q.hue}" title="${esc(q.name)}"></i>` : ''; };
const line = t => `<button class="item" ${tint5(t)} data-act="${sim.kindOf(t)} ${t.id}">${ic(t.cars[0].cargo)}<div class="grow"><b>${chip(t)}${t.name}</b><span${alarm(t) ? ' class="poor"' : ''}>${alarm(t)?.brief || STATE(t)}</span></div>${alarm(t) ? SIGN(alarm(t).bad) : ''}<b class="good">${fmt(t.earned)}</b></button>`;
const BIN = svg('<path d="M5 7h14l-1.200 13a1.500 1.500 0 0 1-1.500 1.400H7.700A1.500 1.500 0 0 1 6.200 20z" fill="#ff8a7a" stroke="#a3231a" stroke-width="1.700" stroke-linejoin="round"/><path d="M3.500 7h17M9 7V4.200h6V7M10 11v6.500M14 11v6.500" fill="none" stroke="#a3231a" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>');
/** Чи можна гравцеві чіпати маршрут або транспорт o. */
const mine5 = o => !sim.team || sim.team.touch === 'all' || sim.whose(o) === sim.me;
/** Кнопка з кошиком. Перше натискання показує, скільки повернеться, друге виконує. */
const bin = (act, name, sum) => { const on = sure === act.replace(' ', ''); return `<button data-act="${act}" class="bin5${on ? ' on' : ''}" title="${name}" aria-label="${name}">${on ? `<small>Точно?</small><b>+${fmt(sum)}</b>` : BIN}</button>`; };
/** Транспорт у списку: сам рядок і кошик, щоб продати. */
const row5 = t => (mine5(t) ? `<div class="side-by">${line(t)}${bin('sell ' + t.id, `Продати за ${fmt(sim.worth(t))}`, sim.worth(t))}</div>` : line(t));
/** Продаж на сторінці транспорту. */
const parting = t => (mine5(t) ? `<button data-act="sell ${t.id}" class="part5">${BIN}${sure === 'sell' + t.id ? 'Точно продати?' : `Продати за ${fmt(sim.worth(t))}`}</button>` : '');
const flow = f => f.length ? f.map(o => `<div class="row">${ic(o.cargo)}<span class="grow">${CARGO[o.cargo].name}: ${o.from.name} → ${o.to.name}</span></div>`).join('') : '';
/** Моделі від найслабшої до найсильнішої: [модель, номер]. */
const ranked = list => list.map((l, i) => [l, i]).sort((a, b) => (a[0].tier ?? a[0].price) - (b[0].tier ?? b[0].price));
/** Види локомотивів угорі сторінки купівлі. Вид, у якому ще нічого не видно, ховаємо. */
const ENGINES = { steam: 'Паровози', diesel: 'Тепловози', electric: 'Електровози', future: 'Майбутнє' }, visible = l => sim.opened(l) || !sim.era || (sim.free ? l.age <= sim.era.n + 1 : sim.stateOf(nodeOf(l.node)) !== 'far');
const engines5 = () => { const l = Object.keys(ENGINES).filter(k => k === LOCOS[model].line || LOCOS.some(q => q.line === k && visible(q))); return l.length > 1 ? `<div class="wrap engines5">${l.map(k => btn('engine ' + k, ENGINES[k], LOCOS[model].line === k ? 'on' : '')).join('')}</div>` : ''; };
/** Картка моделі в купівлі: картинка, швидкість, ціна та вантажі. f прогноз для вибраного маршруту. */
function model3(kind, i, l, picked, open, fact, f) {
	if (!open && !visible(l)) return ''; // далекі моделі покажемо, коли до них дійде
	const can = Object.keys(CARGO).filter(c => sim.trades(c) && sim.allow(kind === 'car' ? { type: i } : kind === 'plane' ? { plane: i } : undefined, c)), now = f.map(o => o.cargo), load = kind === 'loco' ? '' : l.bus || l.pax ? 'pax' : now[0] || (kind === 'plane' ? 'toys' : 'coal');
	const show = now.length && can.length > 9 ? can.filter(c => now.includes(c)) : can, many = show.length > 9 ? (kind === 'car' ? 'усі вантажі, крім пасажирів' : kind === 'plane' ? 'легкі й дорогі вантажі' : 'будь-які вантажі') : '';
	return `<button class="item ride ${picked ? 'pick' : ''}" data-act="${{ car: 'kind', ship: 'hull', plane: 'wing' }[kind] || 'model'} ${i}"${open ? '' : ' disabled'}><i class="pic ${picture(kind, i, load)}" aria-hidden="true"></i><div class="grow"><b>${l.name}</b><span>${l.kind}</span><span>${open ? fact : sim.era ? 'відкриється в дереві розвитку' : `відкриється після ${fmt(l.need)}&nbsp;од. вантажу`}</span></div><b>${fmt(l.price)}</b>`
		+ `<div class="can">Возить: ${many || show.map(c => `<span title="${CARGO[c].name}"${now.length && !now.includes(c) ? ' class="off"' : ''}>${ic(c)}</span>`).join('')}${show.length === 1 ? CARGO[show[0]].name : ''}</div></button>`;
}
const keeper = p => { const q = sim.team?.players[p]; return q ? `<p class="muted">${chip({ own: p })}Власник: ${esc(q.name)}</p>` : ''; };
const signed = n => (Math.round(n) > 0 ? '+' : '') + fmt(n).replace('-', '−');
/** Що відкриває епоха n або вузол дерева: картинки транспорту, рецепти заводів і назви решти. */
const novelty = n => { const q = sim.novelty(n); return fresh5({ ...q, sites: n ? q.sites : [], ways: n ? q.ways : [], also: { 1: 'аеропорти', 2: 'лінії струму' }[n] }); };
function fresh5(q) {
	const kind = k => (LOCOS.includes(k) ? ['loco', LOCOS, ''] : CARS.includes(k) ? ['car', CARS, k.bus ? 'pax' : 'coal'] : SHIPS.includes(k) ? ['ship', SHIPS, 'toys'] : ['plane', PLANES, k.pax ? 'pax' : 'toys']), more = [...q.ways.map(k => k.full.toLowerCase()), q.also].filter(Boolean);
	return (q.ride.length ? `<div class="fresh">${q.ride.map(k => { const [a, l, c] = kind(k); return `<div><i class="pic ${picture(a, l.indexOf(k), c)}" aria-hidden="true"></i><b>${k.name}</b><br>${k.kind}</div>`; }).join('')}</div>` : '')
		+ (q.sites.length ? `<div style="display:grid;gap:6px">${q.sites.map(k => { const s = SITES[k], out = s.turn || Object.keys(s.make)[0]; return `<div class="item"><i class="pic small ${vista('site-' + k)}" aria-hidden="true"></i><div class="grow"><b>${s.name}</b><span>${s.take.filter(c => sim.trades(c)).map(c => ic(c) + ' ' + CARGO[c].name).join(' + ')}${s.take.length ? ' → ' : ''}${out ? `${ic(out)} ${CARGO[out].name}` : `${BOLT} струм`}${s.volt ? `, потрібен струм ${BOLT}` : ''}</span></div></div>`; }).join('')}</div>` : '')
		+ (more.length ? `<p class="muted">Також: ${more.join(', ')}.</p>` : '');
}
// --- Пошук ланцюжків ----------------------------------------------------------------------
let chainSites = new Set();
/** Стрілка в той бік, де на екрані лежить об'єкт. */
const needle = (from, to) => { const x = to.x - from.x, z = to.z - from.z, a = Math.atan2(x * Math.cos(view.yaw) - z * Math.sin(view.yaw), -(x * Math.sin(view.yaw) + z * Math.cos(view.yaw))) * 180 / Math.PI; return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path transform="rotate(${Math.round(a / 15) * 15} 12 12)" d="M12 2l8 18-8-4.500L4 20z" fill="#ff5a4e" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/></svg>`; };
/** Найближчі місця, куди везти (out) або звідки брати вантаж c. */
const mates5 = (s, c, out) => { const l = partners(sim, s, c, out); return `<div class="mates">${l.map(q => `<button data-act="look ${s.id}:${q.id}">${needle(s, q)}<span class="grow">${q.name}</span><b>${between(s, q)} кл</b></button>`).join('') || '<span class="muted">Поки ніде</span>'}</div>`; };
/** Які стрілки показати для відкритої сторінки. */
function links5() {
	const out = [], add = (a, b, c) => out.push({ a, b, color: CARGO[c].color });
	if (page?.[0] === 'site') { const s = sim.sites[page[1]]; if (!s || s.dead || sim.shut(s)) return out; for (const c of sim.offers(s)) partners(sim, s, c, true, 2).forEach(q => add(s, q, c)); for (const c of SITES[s.kind].take) if (found5(c) && !(s.kind === 'town' && c === 'pax')) partners(sim, s, c, false, 1).forEach(q => add(q, s, c)); }
	else if (page?.[0] === 'map' && page[1]) for (const [a, b] of search(sim, page[1], view.look).pairs) add(a, b, page[1]);
	if (aimed8 && performance.now() < aimed8.till) out.push(aimed8); return out;
}
/** Чи вже є на острові цей вантаж: його завод відкрито. */
const found5 = c => sim.trades(c) && Object.keys(SITES).some(k => gives(k, c) && !sim.shut({ kind: k }));
const chips5 = (l, now) => `<div class="wrap chips">${l.map(c => `<button data-act="find ${c}" class="${c === now ? 'on' : ''}" title="${CARGO[c].name}" aria-label="${CARGO[c].name}">${ic(c)}</button>`).join('')}</div>`;
function finder(c, map) {
	const all = Object.keys(CARGO).filter(found5); let h = `<div><b>Що шукаєте?</b></div>${chips5(all, c)}${map}`;
	if (c) {
		const q = search(sim, c, view.look), from = [...new Set(Object.keys(SITES).filter(k => k !== 'town' && SITES[k].turn === c).flatMap(k => SITES[k].take))].filter(found5), to = [...new Set(Object.keys(SITES).filter(k => SITES[k].turn && SITES[k].take.includes(c) && !sim.shut({ kind: k })).map(k => SITES[k].turn))], served = s => [...sim.stations, ...sim.halts].some(st => sim.serves(st).includes(s));
		h += `<div class="row"><h2 class="grow">${CARGO[c].name[0].toUpperCase() + CARGO[c].name.slice(1)}</h2>${btn('find', 'Скинути')}</div>` + (from.length ? `<div><p class="muted">Роблять із:</p>${chips5(from)}</div>` : '')
			+ (q.pairs.map(([a, b, d]) => `<button class="item" data-act="look ${a.id}:${b.id}"><div class="grow"><b>${a.name}${served(a) ? ' ✓' : ''}</b><span>→ ${b.name}${served(b) ? ' ✓' : ''}</span></div><b>${d} кл</b></button>`).join('') || '<p>Пари для цього вантажу на острові немає.</p>')
			+ (to.length ? `<div><p class="muted">З цього роблять:</p>${chips5(to)}</div>` : '') + '<p class="muted">На мапі кола віддають вантаж, квадрати приймають. Позначка ✓: там уже є станція.</p>';
	} else h += `<div><b>Або найближче місце</b></div><div class="wrap kinds">${Object.keys(SITES).filter(k => (sim.modern || !SITES[k].mod) && !sim.shut({ kind: k })).map(k => btn('show ' + k, SITES[k].name)).join('')}</div>`;
	return h;
}
/** Місця в депо й кнопка розширити. */
const room5 = q => { const n = q.lvl || 0, p = SLOT_PRICE[n]; return `<div class="item"><div class="grow"><b>Місць у депо: ${sim.slots(q)}</b>${p ? `<span>Після розширення: ${SLOTS[n + 1]}</span>` : ''}${steps(n, SLOT_PRICE.length)}</div>${p ? btn('slots ' + q.id, fmt(p), '', sim.money < p) : '<b class="good">готово</b>'}</div>`; };
/** СТО й заправка в депо: що дають зараз і що дасть наступний рівень. */
const gear5 = (q, k) => {
	const n = q[k] || 0, shop = k === 'shop', list = shop ? SHOP_PRICE : PUMP_PRICE, p = list[n], give = i => (shop ? `Поломок менше на ${Math.round((1 - 1 / RARE[i]) * 100)}%, ремонт ${SHOP_TIME[i]} с, евакуаторів: ${i > 2 ? 2 : 1}` : `Пальне для машин депо дешевше на ${Math.round((1 - PUMP[i]) * 100)}%`), busy = shop ? sim.cars.filter(t => t.fix?.kind === 'shop' && sim.depotAt[t.at4 >> 2] === q.id && !t.fix.tow).length : 0;
	return `<div class="item"><div class="grow"><b>${shop ? 'СТО' : 'Своя заправка'}</b><span>${n ? give(n) : shop ? 'Майстри, підйомник і евакуатор для зламаних машин' : 'Машини цього депо заправляються без націнки'}</span>${p ? `<br><span>${n ? 'Далі' : 'Дасть'}: ${give(n + 1)}</span>` : ''}${steps(n, list.length)}</div>${p ? btn(`equip ${q.id}:${k}`, fmt(p), '', sim.money < p) : '<b class="good">готово</b>'}</div>`
		+ (shop ? `${busy ? `<p class="muted">Зараз на ремонті: ${busy}</p>` : ''}<div class="rule"><b>Поломки на острові</b><div class="seg two">${btn('rule wreck:y', 'Бувають', sim.opts.wreck !== 'n' ? 'on' : '')}${btn('rule wreck:n', 'Вимкнено', sim.opts.wreck === 'n' ? 'on' : '')}</div></div>${sim.opts.wreck !== 'n' ? '<p class="muted">Прокол водій лагодить сам. Коли зламався двигун, приїде евакуатор, а без СТО машина довго стоятиме на дорозі. На ґрунтівці ламаються частіше.</p>' : ''}` : '');
};
// --- Вікно новинки ------------------------------------------------------------------------
let paused = null, risen = [], queue8 = []; // queue8: заводи, куплені в дереві. Вони виростуть, щойно дерево закриють, щоб гравець це побачив
/** Велике вікно посередині. party: святкове, fresh: заводи, що з'явилися. */
function epoch({ color, small, title, text, body, party, fresh = [], end, tree }) {
	const box = $('epoch'); risen = fresh; view.hold = fresh.length + queue8.length > 0; if (paused === null && !T.room) { paused = speed; speed = 0; }
	if (party) { [0, 260, 520, 1100].forEach((t, i) => setTimeout(() => beep([[[392, 0, 0.3], [494, 0, 0.3], [587, 0, 0.3]], [[440, 0, 0.3], [554, 0, 0.3], [659, 0, 0.3]], [[494, 0, 0.5], [622, 0, 0.5], [740, 0, 0.5]], [[523, 0, 1.2], [659, 0, 1.2], [784, 0, 1.2], [1047, 0.1, 1.4]]][i], 'triangle', 0.05), t)); }
	const bits = party ? Array.from({ length: 70 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#ff5a4e', '#ffc83d', '#4fd08a', '#5db4ff', '#a24bff'][i % 5]};animation-delay:${(i * 0.083 % 2.6).toFixed(2)}s;animation-duration:${(2.6 + i * 0.31 % 2).toFixed(2)}s"></i>`).join('') : '';
	box.innerHTML = `<div class="rain" aria-hidden="true">${bits}</div><section class="card ${party ? 'party' : ''}" role="dialog" aria-label="${title}" style="--era:${color}"><div class="crown"><small>${small}</small><h1 class="cap">${title}</h1><p>${text}</p></div><div class="body">${body}</div><div class="wrap">${fresh.length ? btn('newcomers', 'Показати нові заводи', 'main') : ''}${tree ? btn('dawn', 'Назад до дерева', fresh.length ? '' : 'main') + btn('dusk8', end) : btn('dawn', end, fresh.length ? '' : 'main')}</div></section>`;
	box.hidden = false; box.querySelector('.main').focus({ preventScroll: true });
}
/** Куплено вузол дерева: що тепер можна. stage: номер епохи, яка щойно почалася, або 0. */
function bought(q, fresh, stage) {
	const tree = study.on; if (tree) { study.open(q.id); study.glance($('study')); } // дерево лишається під вікном: можна одразу купувати далі
	epoch({ tree, color: ERAS[q.t].color, small: 'Відкрито!', title: study.name(q), text: stage ? `Почалася ${ERAS[stage].name.toLowerCase()}: з нею нові заводи й транспорт` : '', party: true, fresh, end: 'Грати далі',
		body: (fresh.length ? `<p><b>Нових заводів і шахт на острові: ${fresh.length}</b></p>` : '') + `<h2>Що відкриває</h2>${fresh5(study.gives(q))}` });
}
/** Початок гри й довідка. */
const greet = end => epoch({ color: '#2f9e62', small: 'Рейкоград', title: 'Дерево розвитку', text: 'Починаєте з машин. Далі залізниця, кораблі й літаки.', end,
	body: `<h2>Як усе відкривається</h2><ol>${['Виконуйте завдання: наприклад, зробіть 1 000 дощок, і вивчите меблі', 'Вивчене купуйте за монети в дереві розвитку', 'Нові заводи одразу з\'являться на острові, а транспорт у магазині'].map(t => `<li>${t}</li>`).join('')}</ol><h2>З чого почати</h2><ol>${['Натисніть на вугільну шахту: стрілки покажуть найближчу електростанцію', 'Протягніть дорогу від шахти до електростанції', 'Поставте депо біля дороги, купіть вантажівку й натисніть на обидва заводи'].map(t => `<li>${t}</li>`).join('')}</ol><h2>Доступний транспорт</h2>${fresh5(study.gives(nodeOf('road0')))}` });
function dawn() { if ($('epoch').hidden) return; $('epoch').hidden = true; $('epoch').innerHTML = ''; if (paused !== null) { speed = paused; paused = null; } queue8.push(...risen); risen = []; if (!study.on) sprout(); }
/** Нові заводи виростають, коли острів уже видно. */
function sprout() { if (!$('epoch').hidden) return; view.hold = false; if (queue8.length) { SFX.build(); news(`Нових заводів і шахт на острові: ${queue8.length}`); } queue8 = []; }
/** Струм на картці міста або заводу. */
function current(s) {
	const k = SITES[s.kind], n = sim.netOf(s), pct = v => Math.round(v * 100) + '%'; if (later('line') && !n) return k.volt ? `<p class="muted">${BOLT} Для роботи потрібен струм.</p>` : ''; if (!n && !sim.poles.size && !k.volt && !sim.era) return '';
	const add = btn('tool line', 'Провести лінію');
	if (k.plant) return `<div class="item">${BOLT}<div class="grow"><b>Струм: до ${Math.round(k.plant * sim.power(s))}</b><span>${n ? `Мережа просить ${n.need.toFixed(0)}, станції дають ${n.have.toFixed(0)}. Під'єднано: ${n.sites.length - 1}` : 'Проведіть лінію до міст і заводів: міста платитимуть за струм'}</span><span>${k.wind ? 'Працює від вітру, палива не треба' : `Палива в запасі: ${Math.round(s.charge || 0)} із 400${s.charge > 0 ? '' : s.kind === 'atomplant' ? '. Привезіть ядерне паливо' : '. Привезіть вугілля або пальне'}`}</span></div></div>${n ? '' : add}`;
	return `<div class="item">${BOLT}<div class="grow"><b>Струм: ${n ? pct(s.volt || 0) : 'немає'}</b><span>${n ? s.volt >= 0.99 ? s.kind === 'town' ? 'Місто платить за струм і дає більше пасажирів' : 'Завод працює на повну силу' : s.volt > 0 ? 'Струму бракує на всіх: додайте електростанцію' : 'Лінія є, а палива на електростанції немає' : k.volt ? 'Без струму завод працює вчетверо повільніше' : 'Зі струмом робота йде швидше'}</span></div></div>${n ? '' : add}`;
}
/** Скільки доплачують за вантаж цього місяця: «+40%». Лише там, де ціни міняються. */
const price5 = c => { const k = sim.demand(c); return k === 1 ? '' : `<b class="${k > 1 ? 'good' : 'poor'}">${k > 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)}%</b>`; };
/** Наскільки тут упала ціна, бо привезли забагато. */
const low5 = (s, c) => { const k = sim.fresh(s, c); return k < 0.95 ? `<b class="poor">−${Math.round(100 - k * 100)}%</b>` : ''; };
/** Економіка острова на сторінці фінансів: опис, а на ринку ще й ціни. */
function market() {
	const e = sim.eco, m = sim.time / MONTH, hot = sim.ordered(); if (sim.free) return ''; const list = e.prices === 'wave' ? Object.keys(CARGO).filter(found5).sort((a, b) => sim.demand(b) - sim.demand(a)) : [];
	return `<div class="item"><div class="grow"><b>Економіка: ${e.name.toLowerCase()}</b><span>${e.text}</span></div></div>` + (e.low ? `<p class="muted">Коли в одне місце возити забагато того самого, ціна там падає, найбільше на ${Math.round(100 - e.low * 100)}%. Возіть у різні міста й заводи та розвивайте їх: більші купують більше.</p>` : '') + (hot ? `<div class="item">${ic(hot)}<div class="grow"><b>Терміново потрібно: ${CARGO[hot].name}</b><span>Платять утричі більше. Нове замовлення через ${Math.max(1, Math.ceil(3 - m % 3))} міс.</span></div>${btn('hunt ' + hot, 'Знайти')}</div>` : '')
		+ (list.length ? `<div><p><b>Ціни цього місяця</b></p><div class="wrap" style="margin-top:7px">${list.map(c => `<span class="row" title="${CARGO[c].name}">${ic(c)}${price5(c)}</span>`).join('')}</div></div>` : '');
}
/** Творчий режим: епохи по черзі. Натиснута показує, що вона додає, а кнопка під нею переносить острів у цю епоху. */
function ages5(n) {
	const e = sim.era, now = e.pick ? e.n : -1; n = Number.isInteger(n) ? n : now; const E = ERAS[n], lead = !sim.team || sim.me === 0, big = (a, t) => (lead ? btn(a, t, 'main') : '<p class="muted">Епоху для всіх перемикає лідер.</p>');
	return head('Творчий режим', now < 0 ? 'Відкрито всі епохи' : `Зараз ${ERAS[now].name.toLowerCase()}`) + '<p>Виберіть епоху, щоб побачити, що вона додає.</p>'
		+ `<div class="ages">${ERAS.map((q, i) => `<button data-act="eon ${i}" class="${i === n ? 'on' : ''}" aria-pressed="${i === n}" style="--era:${q.color}" title="${q.name}"><i>${i === now ? '✓' : i + 1}</i><span>${q.name}</span></button>`).join('')}</div>`
		+ (E ? `<div class="next" style="display:grid;gap:10px"><h2>${E.name}</h2><p>${E.text}</p>${n === now ? '<b class="good">Острів зараз у цій епосі</b>' : big('age ' + n, 'Перейти в цю епоху')}<ul>${E.can.map(t => `<li>${t}</li>`).join('')}</ul><h2>${n ? 'Новий транспорт і заводи' : 'Доступний транспорт'}</h2>${novelty(n)}</div>` : '')
		+ (now < 0 ? '' : big('age -1', 'Відкрити всі епохи разом')) + '<p class="muted">Коли ви переходите в епоху, острів виглядає так, наче дожив до неї: міста мають її стиль, а пізніші заводи й транспорт сховані. Збудоване вами лишається.</p>';
}
/** Споруди картинками для вибору під інструментом: ціна й рівень міста, з якого їх можна ставити. */
let field = 6, strips = 1, poleKind = 0, streetKind = 1; const STREETS = { 1: { name: 'Бруківка', full: 'Вулиця з бруківки' }, 2: { name: 'Асфальт', full: 'Асфальтова вулиця', age: 1 } };
let deco = 'fountain'; function gallery(all, act, now) {
	const top = act === 'cult' ? sim.sites.reduce((n, s) => (s.kind === 'town' && !s.dead && s.level > n ? s.level : n), 1) : 9;
	return Object.entries(all).map(([k, v]) => `<button data-act="${act} ${k}" class="shot5${k === now ? ' on' : ''}${v.level > top ? ' far' : ''}" aria-pressed="${k === now}"><i class="pic small ${picture('city', k, '', true)}" aria-hidden="true"></i><b>${v.name}</b><small>${fmt(v.price)}${v.level ? ` <em class="${v.level > top ? 'no' : ''}" title="${TOWN_LEVELS[v.level - 1].name}">рівень ${v.level}</em>` : ''}</small></button>`).join('');
}
/** Вкладки вікна грошей: огляд, графіки, поради, валюта. */
let ledge = 'sum', metric = 'income', probe = null; const muted5 = new Set();
const TABS5 = { sum: 'Підсумок', plot: 'Графіки', tips: 'Поради', coin: 'Валюта' };
const coins5 = () => `<p>Яку монету показувати?</p><div class="coins">${Object.entries(COINS).map(([k, q]) => `<button data-act="coin ${k}" class="${q === money5() ? 'on' : ''}" aria-pressed="${q === money5()}">${coin(q[0])}<span>${q[1]}</span></button>`).join('')}</div><p class="muted">Змінюється лише знак грошей, ціни лишаються такими самими. У спільній грі кожен вибирає свою.</p>`;
/** Графіки розвитку за роками; у спільній грі лінія для кожного гравця й різниця з вашою. */
function charts5() {
	const t = sim.team, keys = Object.keys(METRICS).filter(k => k !== 'money' || !sim.free); if (!keys.includes(metric)) metric = 'income'; const pool = metric === 'money' && t && !t.own; // спільна каса: лінія одна
	const all = (t ? t.players : [1]).map((q, p) => q && sim.chron[p] && { p, rows: [...sim.chron[p], sim.chronRow(p)], hue: t ? q.hue : '#2f86f0', name: t ? q.name : '' }).filter(Boolean), list = pool ? all.slice(0, 1).map(q => ({ ...q, name: 'Спільна каса' })) : all.filter(q => all.length < 2 || !muted5.has(q.p));
	const pick = `<div class="wrap chips5">${keys.map(k => btn('metric ' + k, METRICS[k][0], k === metric ? 'on' : '')).join('')}</div>`, who = t && !pool && all.length > 1 ? `<p class="muted">Натисніть на гравця, щоб сховати чи показати його лінію.</p><div class="wrap chips5">${all.map(q => `<button data-act="rival ${q.p}" class="${muted5.has(q.p) ? 'off' : ''}" aria-pressed="${!muted5.has(q.p)}"><i style="background:${q.hue}"></i>${esc(q.name)}${q.p === sim.me ? ' (ви)' : ''}</button>`).join('')}</div>` : '';
	if (!list.length) return pick + who + '<p>Виберіть хоча б одного гравця.</p>'; const [a, b] = range(list); if (b - a < MONTH) return pick + who + '<p>Історія щойно почала записуватися: графік з\'явиться за місяць гри.</p>';
	const at = probe === null ? b : a + (b - a) * probe, sign = metric === 'fleet' || metric === 'cargo' ? fmt : sum5, me = list.find(q => q.p === sim.me), mine = me && value(me.rows, metric, at), rows = list.map(q => [q, value(q.rows, metric, at)]).sort((x, y) => y[1] - x[1]);
	const past = []; for (let y = Math.floor(b / MONTH / 12); y >= Math.floor(a / MONTH / 12) && past.length < 9; y--) past.push(y); const end = y => Math.min(b, (y + 1) * MONTH * 12 - 0.01);
	return pick + who + `<div class="plot9"><section class="card9"><h3>${METRICS[metric][0]}</h3>${innerWidth > 760 ? plot(list, metric, probe, esc, 680, 330) : plot(list, metric, probe, esc)}<div><p class="muted">${probe === null ? 'Зараз' : month(at)}</p><table>${rows.map(([q, v]) => `<tr><td>${list.length > 1 ? `<i class="dot5" style="background:${q.hue}"></i>${esc(q.name)}` : q.name || METRICS[metric][0]}</td><td><b>${sign(v)}</b></td>${me && list.length > 1 ? `<td class="${q === me || v === mine ? 'muted' : v > mine ? 'poor' : 'good'}">${q === me ? 'ви' : (v > mine ? '+' : '') + fmt(v - mine)}</td>` : ''}</tr>`).join('')}</table>${me && list.length > 1 ? '<p class="muted">Праворуч: на скільки інші попереду чи позаду вас.</p>' : ''}</div></section>`
		+ `<section class="card9"><h3>За роками</h3><table><tr><td class="muted">Рік</td>${list.map(q => `<td class="muted">${list.length > 1 ? esc(q.name.slice(0, 9)) : METRICS[metric][0]}</td>`).join('')}</tr>${past.map(y => `<tr><td>${1950 + y}</td>${list.map(q => `<td>${end(y) < q.rows[0][0] ? '–' : fmt(yearly(q.rows, y, end(y)))}</td>`).join('')}</tr>`).join('')}</table></section></div>`;
}
/** Показник за календарний рік y: приріст від його початку або значення наприкінці. */
const yearly = (rows, y, end) => (METRICS[metric][2] ? growth(rows, metric, Math.max(rows[0][0], y * MONTH * 12), end) : value(rows, metric, end));
const PAGES = {
	era: (_, n) => {
		if (!sim.era || !sim.free) return null; return ages5(n) + '<p>Будівництво нічого не коштує, і завдань тут немає: пробуйте що завгодно.</p><p class="muted">На картці міста є кнопка, яка одразу додає йому осель.</p>';
	},
	notes: () => head('Сповіщення', 'Найновіші зверху') + (log7.map(q => { const m = Math.floor(q.at / MONTH); return `<div class="note7${q.bad ? ' bad' : ''}${q.fresh ? ' fresh' : ''}"><p>${esc(q.text)}</p><small>${1 + Math.floor((q.at / MONTH - m) * DAYS[m % 12])} · <span>${MONTHS[m % 12]}</span> ${1950 + (m / 12 | 0)}</small></div>`; }).join('') || '<p class="muted">Тут з\'являтиметься все, що сталося на острові.</p>') + (log7.length ? btn('unlog', 'Очистити') : ''),
	map: (_, c) => head('Мапа й пошук', `Острів ${N} на ${N} клітинок`) + `<div class="map8">${card8('', '<canvas id="map" aria-label="Мапа острова"></canvas><p class="muted">Натисніть на мапу, щоб перелетіти туди. Білі точки міста, темні заводи й шахти, червоні станції, жовті лінії струм.</p>' + (sim.stations.length + sim.halts.length ? btn('homeward', 'До моїх станцій') : ''))}${card8('', finder(c, ''))}</div>`,
	trouble: () => head('Проблеми', troubles.length ? '' : 'Усе гаразд') + (troubles.length ? grid8(troubles.map(p => explain(p)).join('')) : '<p>Увесь транспорт їздить і має що возити. Якщо щось зупиниться, тут з\'явиться причина.</p>'),
	trains: () => head('Потяги', `на лінії: ${sim.trains.length}`) + (sim.trains.length ? grid8(sim.trains.map(row5).join('')) : '<p>Потягів ще немає. Збудуйте дві станції, з\'єднайте їх колією та виберіть інструмент «Потяг».</p>') + btn('tool train', 'Купити потяг', 'main') + (sim.sheds.length ? `<div class="wrap">${sim.sheds.map(q => btn('shed ' + q.id, `${q.name}: потягів ${sim.trains.filter(t => t.shed === q.id).length}`)).join('')}</div>` : ''),
	shed: () => {
		const q = sim.shed(page[1]); if (!q) return null; const list = sim.trains.filter(t => t.shed === q.id);
		return head(q.name, `потягів ${list.length} із ${sim.slots(q)}`) + (sim.rail[q.cell] ? '' : card8('', '<p class="poor">Ворота не з\'єднані з колією. Протягніть колію від депо до лінії.</p>')) + card8('', room5(q)) + (list.length ? grid8(list.map(line).join('')) : card8('', '<p>Депо порожнє. З\'єднайте його колією з двома станціями й купіть потяг.</p>')) + btn('tool train', 'Купити потяг', 'main', list.length >= sim.slots(q));
	},
	signal: () => {
		const q = sim.signalOn(page[1]); if (!q) return null; const seg = (act, all, now) => Object.entries(all).map(([k, v]) => btn(`${act} ${k}`, v.name, now === k ? 'on' : '')).join('');
		return head('Світлофор', q.both ? 'з обох боків: рух в обидва боки' : sim.oneWay.has(q.cell) ? 'з одного боку: рух лише в один бік' : 'є зустрічний світлофор: рух в обидва боки') + `<p class="muted">Червоний: ділянку зайнято. Жовтий: вільно лише до наступного світлофора. Зелений: вільна й наступна ділянка.</p><div class="seg two">${seg('relook', LOOKS, q.look)}</div>${q.look === 'dwarf' ? '<p class="muted">Повз карликовий потяг рушає повільніше.</p>' : ''}<div class="wrap">${btn('reside', 'Повернути', 'main')}${btn('unsign', 'Знести')}</div>`;
	},
	rules: () => head('Правила залізниці', 'Лише для цього острова') + rules(sim.opts, 'rule') + `<p class="muted">Змінювати можна будь-коли.${sim.opts.rules === 'easy' ? ' Коли ввімкнете справжній рух, потяги на мить зникнуть і знову виїдуть зі станцій або депо.' : ''}</p>` + btn('open menu', 'Назад до меню'),
	cars: () => head('Машини', `усього: ${sim.cars.length}`) + (sim.cars.length ? grid8(sim.cars.map(row5).join('')) : '<p>Машин ще немає. Поставте дві зупинки, з\'єднайте їх дорогою, збудуйте депо та виберіть інструмент «Машина».</p>') + btn('tool car', 'Купити машину', 'main'),
	routes: () => { const all = sim.routes.filter(r => !sim.team || sim.whose(r) === sim.me), net = all.reduce((n, r) => n + sim.balance(r).net, 0); return head('Маршрути', all.length ? `За останній рік: ${signed(net)}` : '') + grid8(ways.html()); },
	route: () => {
		const r = sim.route(page[1]); if (!r) return null; const v = sim.riders(r), b = sim.balance(r), sum = (n, x, cls = '') => `<tr><td>${n}</td><td class="${cls}">${signed(x)}</td></tr>`;
		const name = { rail: 'залізниця', road: 'дорога', sea: 'море', air: 'повітря' }[r.kind]; if (picking === r.id) return head('Маршрут', name) + `<p><b>${esc(r.name)}</b></p>` + ways.stops(r, true);
		return head('Маршрут', name) + tiles8(tile8('Прибуток', signed(b.net), b.months > 11 ? 'За останній рік' : `За ${Math.max(1, b.months)} міс.`, b.net < 0 ? 'poor' : 'good'), tile8('Перевезення', signed(b.income), 'дохід'), tile8('Транспорту', v.length, 'на маршруті'), tile8('Зупинок', r.stops.length, 'у маршруті'))
			+ (b.bad && v.length ? card8('', `<p class="poor">Маршрут збитковий. ${b.fuel > b.keep ? 'Найбільше йде на паливо: спробуйте коротший або рівніший шлях.' : 'Найбільше йде на утримання: зменште кількість транспорту або ввімкніть «Чекати повного».'}</p>`) : '')
			+ cols8(card8('Транспорт', (v.length ? `<div style="display:grid;gap:7px">${v.map(t => `<div class="side-by">${line(t)}${btn('dup ' + t.id, '+1', '', sim.money < sim.copyPrice(t)).replace('<button', '<button title="Дублювати" aria-label="Дублювати"')}${mine5(t) ? bin('sell ' + t.id, `Продати за ${fmt(sim.worth(t))}`, sim.worth(t)) : ''}</div>`).join('')}</div><p class="muted">+1 додає такий самий транспорт на цей маршрут, кошик продає.</p>` : '<p class="muted">Зараз тут ніхто не їздить.</p>')
				+ `<div class="wrap">${btn('launch ' + r.id, { rail: 'Новий потяг сюди', road: 'Нова машина сюди', sea: 'Новий корабель сюди', air: 'Новий літак сюди' }[r.kind], 'main')}</div>`) + card8('Покращення', ways.panel(r)),
				card8('Назва й колір', keeper(sim.whose(r)) + `<label>Назва<input data-route="${r.id}" maxlength="40" value="${esc(r.name)}"></label><div class="swatches">${ROUTE_COLORS.map((c, i) => `<button data-act="paint ${i}" class="${c === r.color ? 'pick' : ''}" style="background:${c}" aria-label="Колір ${i + 1}"></button>`).join('')}</div>`) + card8('Зупинки', ways.stops(r, false))
				+ card8('Дохід і витрати', `<table>${sum('Перевезення', b.income)}${sum('Паливо', -b.fuel)}${sum('Утримання', -b.keep)}${sum('<b>Прибуток</b>', b.net, b.net < 0 ? 'poor' : 'good')}</table>`)
				+ card8('', mine5(r) ? `<button data-act="forget ${r.id}" class="part5">${BIN}${sure !== 'forget' + r.id ? 'Видалити маршрут' : v.length ? `Точно видалити? Транспорт продасться за ${fmt(v.reduce((n, t) => n + sim.worth(t), 0))}` : 'Точно видалити?'}</button>` : ''));
	},
	ships: () => head('Кораблі', `усього: ${sim.ships.length}`) + (sim.ships.length ? grid8(sim.ships.map(row5).join('')) : '<p>Кораблів ще немає. Поставте два порти на берегах і виберіть інструмент «Корабель». Колій і доріг не потрібно.</p>') + btn('tool ship', 'Купити корабель', 'main'),
	ship: () => { const t = sim.ship(page[1]); return t ? ride8(t, SHIPS[t.ship], t.cars.length * WAGON_CAP, 'Трюм порожній', ['Вид із містка', 'Чекати повного трюму: ']) : null;
	},
	sail: () => {
		const list = stops.map(i => sim.stop(i)).filter(Boolean), why = list.length > 1 ? sim.shipStart(stops) : '', f = list.length > 1 && !why ? sim.forecast(stops) : [], k = SHIPS[shipType];
		return head('Новий корабель') + chosen(list)
			+ (list.length < 2 ? `<p>${sim.halts.filter(q => q.port).length < 2 ? 'Спершу поставте два порти на берегах: біля виробництва й біля того, кому везти.' : `Натисніть на ${list.length ? 'наступний' : 'перший'} порт на карті.`}</p>` : why ? `<p class="poor">${why}.</p>` : f.length ? `<div><p class="muted">Возитиме:</p>${flow(f)}</div>` : '<p class="poor">Між цими портами нема чого возити: перевірте, хто що приймає.</p>')
			+ `<div style="display:grid;gap:7px">${ranked(SHIPS).map(([l, i]) => model3('ship', i, l, i === shipType, sim.shipUnlocked(i), `${Math.round(l.speed * 40)} км/год, вантажу:&nbsp;${l.max * WAGON_CAP}${gasFact(l)}`, f)).join('')}</div>`
			+ lack(k.price, f.length) + `<div class="wrap foot">${btn('embark', `Пустити за ${fmt(k.price)}`, 'main', list.length < 2 || !!why || !f.length || sim.money < k.price)}${list.length ? btn('reset', 'Очистити') : ''}</div>`;
	},
	planes: () => head('Літаки', `усього: ${sim.planes.length}`) + (sim.planes.length ? grid8(sim.planes.map(row5).join('')) : '<p>Літаків ще немає. Поставте два аеропорти на рівних місцях: біля міст для пасажирів або біля заводів для вантажу. Потім виберіть інструмент «Літак».</p>') + btn('tool plane', 'Купити літак', 'main'),
	plane: () => { const t = sim.plane(page[1]), k = t && PLANES[t.plane]; return t ? ride8(t, k, t.cars.length * WAGON_CAP, k.pax ? 'Салон порожній' : 'Вантажу немає', ['Летіти разом', `Чекати повного ${k.pax ? 'салону' : 'завантаження'}: `]) : null;
	},
	fly: () => {
		const list = stops.map(i => sim.stop(i)).filter(Boolean), why = list.length > 1 ? sim.planeStart(stops) : '', k = PLANES[planeType], f = list.length > 1 && !why ? sim.forecast(stops, { plane: planeType }) : [];
		return head('Новий літак') + chosen(list)
			+ (list.length < 2 ? `<p>${sim.halts.filter(q => q.air).length < 2 ? 'Спершу поставте два аеропорти: біля двох міст для пасажирів або біля заводу й того, кому везти товар.' : `Натисніть на ${list.length ? 'наступний' : 'перший'} аеропорт на карті.`}</p>` : why ? `<p class="poor">${why}.</p>` : f.length ? `<div><p class="muted">Возитиме:</p>${flow(f)}</div>` : `<p class="poor">${k.pax ? 'Пасажирський літак возить людей між двома містами, а тут їх немає.' : 'Вантажний літак возить лише хліб, дошки, сталь та іграшки, а тут їх нікому везти.'}</p>`)
			+ `<div class="seg two">${btn('class pax', 'Пасажирські', k.pax ? 'on' : '')}${btn('class cargo', 'Вантажні', k.pax ? '' : 'on')}</div>`
			+ `<div style="display:grid;gap:7px">${ranked(PLANES).map(([l, i]) => (l.pax === k.pax ? model3('plane', i, l, i === planeType, sim.planeUnlocked(i), `${Math.round(l.speed * 40)} км/год, ${l.pax ? 'місць' : 'вантажу'}:&nbsp;${l.max * WAGON_CAP}${gasFact(l)}`, f) : '')).join('')}</div>`
			+ lack(k.price, f.length) + `<div class="wrap foot">${btn('takeoff', `Пустити за ${fmt(k.price)}`, 'main', list.length < 2 || !!why || !f.length || !sim.planeUnlocked(planeType) || sim.money < k.price)}${list.length ? btn('reset', 'Очистити') : ''}</div>`;
	},
	version: () => head(`Версія ${VERSION}`, 'Що нового') + changes(),
	settings: () => head('Налаштування') + tune5.html() + btn('open menu', 'Назад до меню'),
	car: () => { const t = sim.car(page[1]); return t ? ride8(t, CARS[t.type], CARS[t.type].cap, 'Кузов порожній', ['Вид із кабіни', 'Чекати повного кузова: ']) : null;
	},
	depot: () => {
		const q = sim.depot(page[1]); if (!q) return null; const list = sim.cars.filter(t => t.depot === q.id);
		return head(q.name, `машин ${list.length} із ${sim.slots(q)}`) + `<div class="cols9"><div>${card8('', room5(q) + gear5(q, 'pump'))}</div><div>${card8('', gear5(q, 'shop'))}</div></div>` + (list.length ? grid8(list.map(line).join('')) : card8('', '<p>Депо порожнє. З\'єднайте його дорогою з двома зупинками й купіть машину.</p>')) + btn('tool car', 'Купити машину', 'main', list.length >= sim.slots(q));
	},
	hire: () => {
		const list = stops.map(i => sim.stop(i)).filter(Boolean), start = list.length > 1 ? sim.carStart(stops, carType) : null, ready = start && typeof start !== 'string', k = CARS[carType], f = ready ? sim.forecast(stops, { type: carType }) : [];
		return head('Нова машина') + chosen(list)
			+ (list.length < 2 ? `<p>${sim.halts.filter(onRoad).length < 2 ? 'Для вантажівки: протягніть дорогу від одного заводу до другого, поставте депо й натисніть на обидва заводи. Для автобуса: поставте дві зупинки в містах.' : list.length ? 'Натисніть на наступний завод або зупинку на карті.' : 'Натисніть на перший завод або зупинку на карті.'}</p>` : !ready ? `<p class="poor">${start}.</p>` : f.length ? `<div><p class="muted">Возитиме:</p>${flow(f)}</div><p class="muted">Виїде з: ${start.name}</p>` : `<p class="poor">${k.bus ? 'Автобус возить лише пасажирів між двома містами.' : 'Для вантажівки тут нема вантажу. Пасажирів возить автобус.'}</p>`)
			+ `<div class="seg two">${btn('sort bus', 'Автобуси', k.bus ? 'on' : '')}${btn('sort truck', 'Вантажівки', k.bus ? '' : 'on')}</div><p class="muted">${k.bus ? 'Возять людей між звичайними зупинками в містах.' : 'Возять вантажі між заводами та міськими складами.'}</p>`
			+ `<div style="display:grid;gap:7px">${ranked(CARS).map(([l, i]) => (l.bus === k.bus ? model3('car', i, l, i === carType, sim.carUnlocked(i), `${Math.round(l.speed * 40)} км/год, місць:&nbsp;${l.cap}${gasFact(l)}`, f) : '')).join('')}</div>`
			+ lack(k.price, f.length) + `<div class="wrap foot">${btn('hire', `Випустити за ${fmt(k.price)}`, 'main', !ready || !f.length || sim.money < k.price)}${list.length ? btn('reset', 'Очистити') : ''}</div>`;
	},
	train: () => {
		const t = sim.train(page[1]); if (!t) return null; const L = LOCOS[t.model], fits = sim.fit(t.stops), room = t.cars.length < Math.min(L.max, fits), over = t.cars.length > fits;
		return ride8(t, L, t.cars.length * WAGON_CAP, 'Вагони порожні', ['Вид із кабіни', 'Чекати повних вагонів: '], btn('wagon ' + t.id, room ? `Додати вагон, ${PRICE.wagon}` : t.cars.length < L.max ? 'Довший потяг не вміститься на станції' : 'Більше вагонів не можна', '', !room) + (t.cars.length > 1 ? btn('unhook ' + t.id, 'Відчепити вагон') : ''),
			`<p>Вагонів: <b>${t.cars.length}</b> із ${Math.min(L.max, fits)}</p>${over ? `<p class="poor">Потяг довший за найкоротшу станцію маршруту: хвіст стоїть на перегоні. Відчепіть зайві вагони або збудуйте довшу колію. Тут уміщається: ${fits}</p>` : ''}`);
	},
	site: () => {
		const s = sim.sites[page[1]]; if (!s || s.dead || s.veil) return null; const k = SITES[s.kind];
		if (sim.shut(s)) return head(s.name, 'Ще не відкрито') + `<p>${k.take.map(c => CARGO[c].name).join(' + ')}${k.take.length ? ' → ' : 'Даватиме: '}${CARGO[k.turn || Object.keys(k.make)[0]].name}</p>${sim.free ? btn('open era', 'Епохи', 'main') : '<p class="muted">Відкрийте цей завод у дереві розвитку.</p>' + btn('leaf ' + siteNode(s.kind), 'Дерево розвитку', 'main')}`;
		return s.kind === 'town' ? city8(s) : factory.html(s);
	},
	station: () => {
		const st = sim.stop(page[1]); if (!st) return null; const sites = sim.serves(st), tr = (st.air ? sim.planes : st.port ? sim.ships : st.halt ? sim.cars : sim.trains).filter(t => t.stops.includes(st.id));
		const yard = st.tracks && sim.planYard(st), rail = st.tracks ? `<p class="muted">Колій: ${st.tracks.length}, найдовша вміщає вагонів: ${wagonsAt(Math.max(...st.tracks.map(t => t.length)))}. ${st.tracks.length < 2 ? 'Щоб потяги могли розминутися, поставте інструментом «Станція» ще ряд упритул.' : 'Кожну колію з\'єднайте з лінією, щоб потяги нею їздили.'}</p>${yard.list.length ? btn('yard ' + st.id, `Розставити світлофори: ${yard.list.length}, ціна ${fmt(yard.cost)}`, '', sim.money < yard.cost) : ''}` : '';
		const info = rail + (st.air ? `<p class="muted">Смуг: ${stripsOf(st)}, стоянок: ${baysOf(st).length}, довжина ${st.len || 6}</p>` : ''), about = (sites.length ? sites.map(s => `<button class="item" data-act="site ${s.id}"><div class="grow"><b>${s.name}</b><span>${sim.offers(s).length ? 'віддає ' + sim.offers(s).map(c => CARGO[c].name).join(', ') : ''}${sim.offers(s).length && SITES[s.kind].take.length ? '; ' : ''}${SITES[s.kind].take.length ? 'приймає ' + SITES[s.kind].take.filter(c => sim.trades(c)).map(c => CARGO[c].name).join(', ') : ''}</span></div></button>`).join('') : '<p>Поруч немає ні міст, ні виробництв. Вантаж беруть на відстані до ' + (st.air ? 'п\'яти' : st.port ? 'чотирьох' : 'двох') + ' клітинок.</p>'), dock = (st.gate !== undefined ? `<p class="muted">Вантажівок у дворі: ${sim.bays(st)[0]} із ${sim.bays(st)[1]}. Більший склад заводу дає більше місць і швидше вантажить.</p>` : st.cargo && !st.air && !st.port ? `<p class="muted">${DOCKS[st.size || 0].name} склад${st.size ? `: вантажить швидше у ${String(DOCKS[st.size].fast).replace('.', ',')} раза` : ''}.</p>` + (st.yard >= 0 ? `<p class="muted">Вантажівок у гаражі: ${sim.bays(st)[0]} із ${sim.bays(st)[1]}</p>` + (st.size > 1 ? '' : `<div style="display:grid;gap:6px"><p><b>Більший склад на цьому місці</b></p>${DOCKS.map((k, i) => { if (i <= (st.size || 0)) return ''; const p = sim.planGrow(st, i); return `<div class="item"><i class="pic small ${vista('ui-dock' + i)}" aria-hidden="true"></i><div class="grow"><b>${k.name}</b><span>${p.wing.length / 2 < i ? `Місць для вантажівок: ${4 * (i + 1)}. Уздовж дороги тісно, тож гараж стане вищим` : `Місць для вантажівок: ${4 * (i + 1)}. Нові гаражі стануть уздовж дороги`}</span></div>${btn('dockup ' + i, fmt(p.cost), '', sim.money < p.cost)}</div>`; }).join('')}</div>`) : '') : '');
		return head(st.name) + cols8(card8('Кого обслуговує', about) + card8('Хто сюди їздить', tr.length ? `<div style="display:grid;gap:7px">${tr.map(line).join('')}</div>` : '<p class="muted">Сюди ще ніхто не їздить.</p>'),
			card8('Про місце', info + dock) + card8('', (st.up ? `<div style="display:grid;gap:6px"><p><b>Покращення</b></p>${Object.entries(STOP_UPGRADES).filter(([u]) => u !== 'reach' || st.gate === undefined).map(([u, k]) => { const n = st.up[u], p = n < k.max && STOP_UPGRADE_PRICE[n]; return `<div class="item"><div class="grow"><b>${k.name}</b><span>${k.text}</span>${steps(n, k.max)}</div>${p ? btn('boost ' + u, fmt(p), '', sim.money < p) : '<b class="good">готово</b>'}</div>`; }).join('')}</div>` : '')) + card8('', btn('from ' + st.id, st.air ? 'Пустити звідси літак' : st.port ? 'Пустити звідси корабель' : st.halt ? 'Пустити звідси машину' : 'Пустити звідси потяг', 'main')));
	},
	buy: () => {
		const list = stops.map(i => sim.station(i)).filter(Boolean), start = list.length > 1 ? sim.trainStart(stops, model) : '', path = list.length > 1 && typeof start !== 'string', f = path ? sim.forecast(stops) : [], fits = list.length ? sim.fit(stops) : 99, top = Math.min(LOCOS[model].max, fits); wagons = Math.min(wagons, top); const price = sim.trainPrice(model, wagons);
		return head('Новий потяг') + chosen(list)
			+ (list.length < 2 ? `<p>${sim.stations.length < 2 ? 'Спершу збудуйте дві станції та з\'єднайте їх колією.' : `Натисніть на ${list.length ? 'наступну' : 'першу'} станцію на карті.`}</p>` : !path ? `<p class="poor">${start}.</p>${/^(Потрібне депо|У депо)/.test(start) ? btn('tool shed', 'Поставити депо') : /розвернутися/.test(start) ? btn('open rules', 'Правила залізниці') : /дрот/.test(start) ? lifts(true, stops, 's', 2) : ''}` : f.length ? `<div><p class="muted">Возитиме:</p>${flow(f)}</div>${start ? `<p class="muted">Виїде з: ${start.name}</p>` : ''}` : '<p class="poor">Між цими станціями нема чого возити: перевірте, хто що приймає.</p>')
			+ `<div style="display:grid;gap:7px">${engines5()}${ranked(LOCOS).filter(([l]) => l.line === LOCOS[model].line).map(([l, i]) => model3('loco', i, l, i === model, sim.unlocked(i), `${Math.round(l.speed * 40)} км/год, до&nbsp;${l.max}&nbsp;вагонів${l.wire ? ', потрібні дроти' : ''}${gasFact(l)}`, f)).join('')}</div>`
			+ `<div style="display:grid;gap:6px"><div class="row"><span class="grow">Вагонів: <b>${wagons}</b> із ${top}</span>${btn('less', '−', '', wagons < 2)}${btn('more', '+', '', wagons >= top)}${btn('most', 'Найбільше', '', wagons >= top)}</div>${steps(wagons, top)}${list.length > 1 ? `<p class="muted">${fits < LOCOS[model].max ? `Найкоротша станція маршруту вміщає вагонів: ${fits}. Щоб причепити більше, збудуйте там довшу колію.` : 'Потяг цілком стане біля кожної платформи.'}</p>` : ''}</div>`
			+ lack(price, f.length) + `<div class="wrap foot">${btn('buy', `Запустити за ${fmt(price)}`, 'main', !path || !f.length || sim.money < price)}${list.length ? btn('reset', 'Очистити') : ''}</div>`;
	},
	towns: () => head('Міста', `Успішних викликів: ${sim.helped}`) + grid8(someTowns().map(s => { const has = SERVICE.filter(k => sim.helpers(s, k).length), call = sim.calls.find(q => q.site === s.id); return `<button class="item" data-act="town ${s.id}"><i class="pic small ${town8(s)}" aria-hidden="true"></i><div class="grow"><b>${s.name}</b><span>Рівень ${s.level}, осель: ${s.houses}. ${call ? CALLS[call.kind].on[0].toUpperCase() + CALLS[call.kind].on.slice(1) : has.length === 3 ? 'Усі служби є' : 'Бракує: ' + SERVICE.filter(k => !has.includes(k)).map(k => TOOL[k][0].toLowerCase()).join(', ')}</span></div>${has.map(k => svg(TOOL[k][1])).join('')}</button>`; }).join('')),
	money: () => {
		const fuel = `<div class="seg">${Object.entries(CHOICE.fuel[1]).map(([q, t]) => btn('gas ' + q, t, sim.opts.fuel === q ? 'on' : '', q === 'free' && sim.eco.strict && sim.opts.fuel !== q)).join('')}</div><p class="muted">${GAS[sim.opts.fuel]}${sim.opts.fuel === 'hard' ? ` Цього місяця ціна ${Math.round(sim.fuelPrice() / FUEL.hard * 100)}% від середньої.` : ''}</p>`;
		const loan = `<p>Борг банку: <b>${sum5(sim.loan)}</b> із ${sum5(sim.eco.limit)}, ${Math.round(sim.eco.rate * 100)}% на рік</p><div class="wrap">${(sim.eco.limit > 8000 ? [1000, 5000] : [1000]).map(k => btn('loan ' + k, `Узяти ${fmt(k)}`, '', sim.loan + k > sim.eco.limit) + btn('loan -' + k, `Повернути ${fmt(k)}`, '', !sim.loan || sim.money < k)).join('')}</div>`;
		const n = finance.count(); return `<header class="top9">${coin(money5()[0])}<h2>Фінанси</h2><nav>${Object.entries(TABS5).map(([k, t]) => `<button data-act="ledge ${k}" class="${k === ledge ? 'on' : ''}" aria-pressed="${k === ledge}">${t}${k === 'tips' && n ? `<em>${n}</em>` : ''}</button>`).join('')}</nav><button data-act="close" class="x9" title="Закрити" aria-label="Закрити">${CROSS7}</button></header>`
			+ `<div class="body9">${ledge === 'coin' ? `<section class="card9">${coins5()}</section>` : ledge === 'plot' ? charts5() : ledge === 'tips' ? finance.all() : finance.sum({ fuel, loan, market: market() })}</div>`;
	},
	team: () => T.PAGES.team(sim), mate: () => T.PAGES.mate(sim, page[1]),
	menu: () => head('Меню', esc(slot?.name || T.room?.meta.name || '')) + btn('exit', T.room ? 'Вийти з острова' : 'Зберегти й на головний екран', 'main') + `<div class="list">${sim.grows() ? btn('tree', '<span>Дерево розвитку</span><b>T</b>') : ''}${T.room ? btn('open team', '<span>Гравці й правила</span><b>спільна гра</b>') : ''}${btn('hall feats', `<span>Досягнення</span><b>${got5()} із 100</b>`)}${btn('open rules', `<span>Правила залізниці</span><b>${RAIL.rules[1][sim.opts.rules].toLowerCase()}</b>`)}${btn('open settings', '<span>Налаштування</span><b>звук, графіка, мова</b>')}${btn('photo', '<span>Фоторежим</span><b>P</b>')}${T.room ? '' : btn('teach', `<span>Навчання</span><b>${lesson.on ? 'триває' : prefs.lesson?.id === slot?.id && prefs.lesson ? 'продовжити' : 'почати'}</b>`)}${btn('version', `<span>Версія ${VERSION}</span><b>що нового</b>`, prefs.seen === VERSION ? '' : 'new')}</div>`
		+ `<div><p><b>Камера</b></p><p class="muted">Перетягування лівою кнопкою, коли нічого не будуєте, або WASD рухає карту. Права кнопка чи Q та E обертають, коліщатко наближає. Двічі правою кнопкою: назад до огляду. Права кнопка на заводі показує над ним значки повороту. На екрані з дотиком працюють два пальці.</p></div><div><p><b>Клавіші</b></p><p class="muted">1–9 і 0 інструменти, M мапа й пошук, N сповіщення, B будувати, H сховати панелі, R повернути станцію, зупинку, депо, порт чи аеропорт або змінити вид світлофора, пробіл пауза, Esc скасувати.</p></div>`
		+ `<p class="muted">${T.room ? 'Спільний острів зберігається сам. Він чекатиме в списку «Мої спільні острови».' : store.where === 'account' ? 'Гра зберігається сама у вашому акаунті.' : 'Гра зберігається сама в цьому браузері.'}</p>`,
};
/** Міста для списку: на великому острові спершу ті, де ви вже працюєте, далі найближчі. */
function someTowns() {
	const l = sim.sites.filter(s => s.kind === 'town' && !s.dead); if (!sim.vast) return l; const d = s => Math.hypot(s.x - view.look.x, s.z - view.look.z);
	return l.map(s => [s.live ? 0 : 1, d(s), s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 30).map(q => q[2]);
}
/** Картинка міста s: його рівень і стиль будівель. */
const town8 = (s, level = s.level) => vista(`city-${styleOf(sim, { level })}-${level}`);
/** Усі рівні міста картинками. */
const ladder8 = s => `<div class="ladder8">${TOWN_LEVELS.map((l, i) => `<div class="${i + 1 === s.level ? 'on' : i >= s.level ? 'far' : ''}"><i class="pic ${town8(s, i + 1)}" aria-hidden="true"></i><b>${i + 1}. ${l.name}</b><small>осель: ${l.houses || 1}</small></div>`).join('')}</div>`;
/** Вікно міста. */
function city8(s) {
	const next = TOWN_LEVELS[s.level], from = TOWN_LEVELS[s.level - 1].houses, name = TOWN_LEVELS[s.level - 1].name, near = [...sim.stations, ...sim.halts].filter(st => sim.serves(st).includes(s)), wait = Math.floor(s.stock.pax || 0), at = ways.at(s);
	return head(s.name, `${name[0].toUpperCase() + name.slice(1)}, рівень ${s.level} із 10`)
		+ hero8(town8(s), `<div class="lvl8"><b>Рівень ${s.level} із 10</b><span class="muted">${next ? `Рівень ${s.level + 1}, ${next.name}: ще ${next.houses - s.houses} осель.` : 'Найвищий рівень.'}</span></div><u><i style="width:${next ? 100 * (s.houses - from) / (next.houses - from) : 100}%"></i></u><p class="muted">Місто росте, коли ви привозите пасажирів і товари.</p>${sim.free ? btn('boom ' + s.id, 'Додати 8 осель', 'main') : ''}`)
		+ tiles8(tile8('Осель', s.houses, 'у місті'), tile8('Пасажири чекають', wait, `із ${sim.capacity(s)}`, wait > sim.capacity(s) * 0.8 ? 'poor' : ''), tile8('Пасажирів більше', `+${(s.level - 1) * 10}%`, 'за рівень міста'), tile8('Оплата вища', `+${(s.level - 1) * 5}%`, 'за рівень міста'))
		+ cols8(card8('Пасажири', `<p class="muted">Найближче, куди везти:</p>${mates5(s, 'pax', true)}`) + card8('Що приймає місто', `<p class="muted">Натисніть на вантаж, щоб знайти, звідки його привезти.</p>${chips5(SITES.town.take.filter(c => found5(c) && c !== 'pax')).replaceAll('data-act="find ', 'data-act="hunt ')}`) + card8(at ? '' : 'Маршрути', at || '<p class="muted">Звідси ще нічого не возять.</p>')
			+ card8('Станції поруч', (near.length ? `<div class="wrap">${near.map(q => btn('station ' + q.id, esc(q.name))).join('')}</div>` : '<p class="muted">Ні станції, ні зупинки поруч немає.</p>') + `<div class="wrap">${btn('tool station', 'Станція')}${btn('tool halt', 'Зупинка')}</div>`),
			card8('', services(s)) + card8('', current(s)) + card8('', culture(s))) + card8('Рівні міста', ladder8(s));
}
/** Служби міста: свої, сусідські або кнопка збудувати. */
function services(s) {
	return `<div style="display:grid;gap:6px"><p><b>Служби</b></p>${SERVICE.map(k => { const own = s.civic.filter(q => q.kind === k), near = own.length ? [] : sim.helpers(s, k); return `<div class="item">${svg(TOOL[k][1])}<div class="grow"><b>${CIVIC[k].name}</b><span>${own.length ? own.map(q => sim.civicState(q)).join('; ') : near.length ? 'допоможе сусіднє місто' : 'немає'}</span></div>${own.length ? '' : btn('tool ' + k, 'Збудувати')}</div>`; }).join('')}${s.hurt > sim.time ? '<p class="poor">Після невдалого виклику пасажирів поки на чверть менше.</p>' : ''}</div>`;
}
/** Що дає місту будівля k. */
const gain = k => [k.grow && `місто росте швидше на ${Math.round(k.grow * 100)}%`, k.pax && `пасажирів більше на ${Math.round(k.pax * 100)}%`, k.pay && `перевезення до міста дорожчі на ${Math.round(k.pay * 100)}%`].filter(Boolean).join(', ');
/** Міські будівлі: збудовані, доступні зараз і ті, що відкриються на наступних рівнях. */
function culture(s) {
	const all = Object.entries(CULTURE), has = k => s.civic.some(q => q.kind === k), next = all.filter(([k, v]) => v.level > s.level && !has(k));
	return `<div style="display:grid;gap:6px"><p><b>Міські будівлі</b></p>${all.filter(([k, v]) => v.level <= s.level || has(k)).map(([k, v]) => `<div class="item"><i class="pic small ${picture('city', k)}" aria-hidden="true"></i><div class="grow"><b>${v.name}</b><span>${gain(v)}</span></div>${has(k) ? '<b class="good">є</b>' : btn('cult ' + k, fmt(v.price), '', sim.money < v.price)}</div>`).join('')}${next.length ? `<p class="muted">Відкриються, коли місто виросте:</p>${[...new Set(next.map(q => q[1].level))].map(n => `<p class="muted">${TOWN_LEVELS[n - 1].name}, осель: ${TOWN_LEVELS[n - 1].houses}. ${next.filter(q => q[1].level === n).map(q => q[1].name).join(', ')}</p>`).join('')}` : ''}</div>`;
}
/** Нове на сайті, чого ще немає в цій грі. */
let ahead = [], frozen = null;
/** Вікно посередині: list записи версій, ready: гру вже оновлено, лишилося розповісти. */
function showUpdate(list, ready) {
	const box = $('update'), v = list[0][0]; if (frozen === null && playing && !T.room) { frozen = speed; speed = 0; } keys.clear();
	box.innerHTML = `<section class="card party" role="dialog" aria-modal="true" aria-label="Версія ${v}"><div class="crown"><small>${ready ? 'Гру оновлено!' : 'Вийшло оновлення!'}</small><h1>Версія ${v}</h1></div><div class="body"><h2>Що нового</h2>${list.map(([n, l], i) => `${i ? `<p class="muted">Версія ${n}</p>` : ''}<ul>${l.map(t => `<li>${t}</li>`).join('')}</ul>`).join('')}`
		+ (ready ? '' : `<p class="muted">${!playing ? 'Оновлення займе кілька секунд.' : T.room ? 'Після оновлення зайдіть на спільний острів ще раз: код буде вже вписано. Грати разом можна лише з однаковою версією.' : 'Острів збережеться, і гра продовжиться з цього самого місця.'}</p>`)
		+ `</div><div class="wrap">${ready ? btn('skipnew', 'Чудово', 'main') : btn('getnew', 'Оновити', 'main') + btn('skipnew', 'Пропустити')}</div></section>`;
	box.hidden = false; box.querySelector('.main').focus({ preventScroll: true });
}
function hideUpdate() { $('update').hidden = true; $('update').innerHTML = ''; if (frozen !== null) { if (playing) speed = frozen; frozen = null; } }
/** Перевіряє сайт і показує вікно, коли воно нікому не заважає. */
async function checkSite() {
	if (window.claude || document.hidden) return; const l = await askSite(); if (l.length) ahead = l;
	if (!ahead.length || prefs.told === ahead[0][0] || !$('update').hidden || !$('epoch').hidden || !$('hall').hidden) return; const list = await inWords(ahead, lang()); if ($('update').hidden) showUpdate(list, false);
}
const renewal = () => (ahead.length ? btn('getnew', `Оновити до версії ${ahead[0][0]}`, 'main') : '');
function changes() { return renewal() + (lang() === 'uk' ? VERSIONS : VERSIONS.slice(0, 1)).map(([v, list], i) => `${i ? `<p class="muted">Версія ${v}</p>` : ''}<ul>${list.map(t => `<li>${t}</li>`).join('')}</ul>`).join(''); }
/** Маршрут транспорту й кнопка дублювання. */
function twin(t) {
	const r = sim.route(t.route), p = sim.copyPrice(t);
	const next = sim.better(t).filter((o, i, all) => o.open || o === all.find(q => !q.open)).map(o => btn(`swap ${t.id}:${o.k}`, o.open && o.lack ? `«${o.model.name}» потребує дротів на всьому маршруті` : o.open ? `Замінити на «${o.model.name}», доплата ${fmt(o.price)}` : sim.era ? `«${o.model.name}» відкриється в дереві розвитку` : `«${o.model.name}» відкриється після ${fmt(o.model.need)} одиниць вантажу`, '', !o.open || o.lack || sim.money < o.price)).join('');
	return keeper(sim.whose(t)) + (r ? `<button class="item" data-act="route ${r.id}"><span class="dot" style="background:${r.color};box-shadow:0 0 0 2px var(--ink)"></span><div class="grow"><b>${esc(r.name)}</b><span>маршрут: назва й колір</span></div></button>` : '') + btn('dup ' + t.id, `Дублювати за ${fmt(p)}`, '', sim.money < p) + next;
}

/** Вибір мови: прапорець на головному екрані й сторінка в меню. */
const langs = () => `<div class="langs" data-raw>${LANGS.map(([k, n]) => btn('lang ' + k, flag(k) + `<span>${n}</span>`, lang() === k ? 'on' : '')).join('')}</div>`;
function drawFlag(open = false) { $('lang').innerHTML = `<button data-act="langs" aria-expanded="${open}" aria-label="Мова">${flag(lang())}</button>${open ? `<div class="card">${langs()}</div>` : ''}`; }

// --- Головний екран ------------------------------------------------------------------------
const LAND = { m: 'Пагорби, кілька гір і затоки.', flat: 'Майже без схилів: колії йдуть прямо. Найпростіше почати.', peaks: 'Високі хребти: шукайте шлях долинами.', lakes: 'Багато озер: об\'їжджайте або будуйте мости.', volcano: 'Великий вулкан посередині, маршрути йдуть навколо.', isles: 'Кілька островів поруч, між ними потрібні мости.' };
const GAS = { free: 'Весь транспорт їздить безкоштовно.', norm: 'Довгі й круті шляхи коштують дорожче. Для більшості гравців.', hard: 'Паливо більш ніж удвічі дорожче, і ціна змінюється щомісяця.' };
const CHOICE = {
	eco: ['Економіка', Object.fromEntries(Object.entries(ECO).map(([k, e]) => [k, e.name]))],
	land: ['Рельєф', { m: 'Звичайний', flat: 'Рівнинний', peaks: 'Гірський', lakes: 'Озерний', volcano: 'Вулкан', isles: 'Архіпелаг' }],

	towns: ['Міста', { s: 'Маленькі', m: 'Середні', l: 'Великі' }],
	sites: ['Ресурси й заводи', { s: 'Рідше', m: 'Звичайно', l: 'Густіше' }],
	fuel: ['Ціни на паливо', { free: 'Безплатно', norm: 'Звичайно', hard: 'Складно' }],
};
/** Розміри нового острова: ключ, підпис, пояснення. */
const SIZE = [
	['m', '64', 'Затишний острів на один вечір.'], ['100', '100', 'Більше місця для кількох ліній.'], ['250', '250', 'Простора мапа для двох-чотирьох гравців.'], ['500', '500', 'Близько п\'ятисот міст і заводів. Гарний вибір для спільної гри.'],
	['1000', '1000', 'Дві тисячі міст і заводів. Літак тут справді потрібен.'], ['2500', '2500', 'Величезний. Будується кілька секунд, краще на комп\'ютері.'], ['5000', '5000', 'Найбільший. Будується до пів хвилини й бере близько 1 ГБ пам\'яті: лише для комп\'ютера.'],
], isle = z => ({ s: 'малий острів', m: 'середній острів', l: 'великий острів' }[z] || `острів ${z} на ${z}`), giant = z => +z >= 2500;
/** Режими гри: ключ, назва, пояснення. */
const MODES = [['n', 'Проходження', 'Від перших вантажівок до космосу. Нові заводи, потяги, кораблі й літаки відкриваєте в дереві розвитку: виконуєте завдання й купуєте за монети.'], ['y', 'Творчий', 'Усе відкрито й безкоштовно від початку. Будуйте, пробуйте й перевіряйте що завгодно, без цілей і боргів.']];
/** Правила залізниці: назва, вибір, пояснення кожного варіанта. */
const YES = { y: 'Можна', n: 'Не можна' };
const RAIL = {
	rules: ['Рух потягів', { real: 'Справжній', easy: 'Спрощений' }, { real: 'Потяги слухаються світлофорів і розминаються лише там, де є друга колія.', easy: 'Зустрічні потяги проходять один крізь одного, світлофори лише для краси.' }],
	spin: ['Розвертатись на місці', YES, { y: 'На кінцевій станції локомотив одразу опиняється попереду.', n: '' }],
	back: ['Здавати задки', YES, { y: 'Лише коли вперед дороги немає. Тоді потяг повільно їде вагонами вперед.', n: '' }],
	shed: ['Депо для потягів', { y: 'Потрібне', n: 'Не потрібне' }, { y: 'Новий потяг виїжджає з депо, з\'єднаного зі станцією.', n: 'Без депо потяг з\'являється одразу на платформі.' }],
};
function rules(now, act) {
	return Object.entries(RAIL).map(([k, [n, v, text]]) => `<div class="rule"><b>${n}</b><div class="seg two">${Object.entries(v).map(([q, t]) => btn(`${act} ${k}:${q}`, t, now[k] === q ? 'on' : '')).join('')}</div>${text[now[k]] ? `<p class="muted">${text[now[k]]}</p>` : ''}</div>`).join('')
		+ (now.spin === 'n' && now.back === 'n' ? '<p class="care">Без розвороту й руху задки кожному маршруту потрібна петля на обох кінцях.</p>' : now.spin === 'y' && now.back === 'y' ? '<p class="muted">Коли дозволено обидва, потяг розвертається на місці.</p>' : '');
}
const month = t => { const m = Math.floor(t / MONTH); return `${MONTHS[m % 12]} ${1950 + (m / 12 | 0)}`; };
const back = () => btn('scene main', 'Назад');
const INTRO = {
	main: () => { const e = saves()[0]; return (e ? btn('load ' + e.id, `Продовжити: ${esc(e.name || 'Перший острів')}`, 'main') : '') + btn('scene new', 'Створити острів', e ? '' : 'main') + (T.can() ? btn('scene team', 'Грати з друзями', T.badge() ? 'new' : '') : '') + btn('scene saves', `Збереження: ${saves().length}`, '', !e) + btn('hall feats', `Мій профіль, досягнень: ${got5()}`) + btn('scene settings', 'Налаштування') + btn('scene version', `Версія ${VERSION}`, prefs.seen === VERSION ? '' : 'new') + (store.trouble ? `<p>${store.trouble}</p>` : '') + (store.user ? `<p>Ви ввійшли як ${esc(store.user.name)}</p>` + btn('logout', 'Вийти з акаунта') : store.canLogin ? btn('login', entering ? 'Відкриваємо вхід…' : 'Увійти через Google', '', entering) : ''); },
	team: () => T.INTRO.team(), mates: () => T.INTRO.mates(),
	new: () => { const full = !setup.coop && saves().length >= MAX_SAVES; return create.html(setup, { note: T.note(), hint: setup.coop ? 'Спільний острів' : `Острів ${saves().length + 1}`, free: setup.coop ? !T.busy() : !full, stop: full ? `Збережень уже ${MAX_SAVES}. Видаліть одне, щоб створити новий острів.` : '', count: stale ? 'Такий великий острів побудується, коли почнете гру.' : `Міст: ${sim.sites.filter(s => s.kind === 'town').length}, шахт, ферм і заводів: ${sim.sites.filter(s => s.kind !== 'town' && !s.veil).length}` }); },
	saves: () => shelf.html(saves()),
	settings: () => `<div class="row"><h2 class="grow">Налаштування</h2>${btn('scene main', '×').replace('<button', '<button aria-label="Назад"')}</div>${tune5.html()}`,
	version: () => `<header class="top6"><h2 class="grow">Версія ${VERSION}</h2>${btn('scene main', '×').replace('<button', '<button aria-label="Закрити" title="Закрити"')}</header>${changes()}<div class="wrap">${back()}</div>`,
};
/** Меню створення острова закриває лівий бік: зсуваємо острів праворуч. */
function aside() { view.side = scene === 'new' && innerWidth > 1000 ? Math.min(760, innerWidth * 0.62) : 0; }
function drawIntro() {
	const s = $('start'); if (building) { s.className = 'card'; s.innerHTML = `<h2>${building}</h2><p>Це може зайняти до пів хвилини. Екран може завмерти, не закривайте сторінку.</p>`; return; } s.className = scene === 'main' ? '' : 'card'; $('intro').classList.toggle('open', scene !== 'main'); $('intro').classList.toggle('make', scene === 'new'); s.classList.toggle('tuning', scene === 'settings'); s.classList.toggle('vault', scene === 'saves'); s.classList.toggle('make', scene === 'new'); aside();
	s.innerHTML = (trouble ? `<p class="${scene === 'main' ? '' : 'poor'}">${trouble}</p>` : '') + INTRO[scene]();
}
function frameIsland() { if (view.big) view.focus(sim.sites[0].x, sim.sites[0].z, 74); else view.focus(N / 2, N / 2, 52 * N / 64 * (view.side ? Math.min(2.2, innerHeight * 1.5 / (innerWidth - view.side)) : 1)); view.pitchGoal = 0.52; }
/** Довга робота: спершу показуємо, що будується, а тоді рахуємо. */
async function slowly(text, f) { building = text; $('intro').hidden = false; drawIntro(); await new Promise(r => setTimeout(r, 80)); try { return f(); } finally { building = ''; } }
// --- Досягнення й профіль ---------------------------------------------------------------------
let bk = readBook(''), feasts = [], feastTill = 0; book.merge(mergeBooks);
const got5 = () => Object.keys(bk.got).length, hall = makeHall({ btn, esc, fmt, picture, vista, store }), shelf = makeShelf({ btn, esc, vista, picture, svg, fmt, month, isle, coin: () => coin(money5()[0]), choice: CHOICE, eco: ECO, goals: GOALS.length, max: MAX_SAVES, sure: () => sure, where: () => (store.where === 'account' ? 'Острови зберігаються у вашому акаунті.' : 'Острови зберігаються в цьому браузері.') }), create = makeCreate({ btn, esc, vista, modes: MODES, sizes: SIZE, choice: CHOICE, land: LAND, gas: GAS, eco: ECO, rail: RAIL, team: s => T.coop(s) });
/** Перечитує книгу досягнень, наприклад після входу в акаунт. */
function openBook() { bk = readBook(mergeBooks(book.read(), JSON.stringify(bk))); award(bk); }
/** Зараховує зроблене на цьому острові. У спільній грі рахується лише своє. */
function credit() {
	const id = T.room ? 'r-' + T.room.code : slot?.id; if (!playing || !id) return; const fresh = collect(bk, id, sim); feasts.push(...fresh); if (fresh.length) book.write(JSON.stringify(bk));
	const now = performance.now(), box = $('feat'); if (now < feastTill) return; if (!feasts.length || !$('epoch').hidden) { box.hidden = true; return; }
	box.innerHTML = hall.toast(feasts.shift()); box.hidden = false; box.className = 'card'; void box.offsetWidth; box.className = 'card pop'; feastTill = now + 4200; SFX.win();
}
/** Показує дерево й прокручує до вибраного вузла. */
function showTree() { const b = $('study'); b.hidden = false; study.draw(b); study.see(b); }
function drawHall() { const h = $('hall'); h.innerHTML = hall.html(bk); h.hidden = false; }
/** Будує острів за вибраними налаштуваннями. Дуже великий лише тоді, коли вже граємо (now). */
async function preview(now = false) {
	const { seed, name, coop, team, lesson: _, ...opts } = setup; stale = giant(opts.size) && !now; if (stale) return;
	const make = () => { const s = new Sim(seed, { ...opts, era: 'y', plan: 'y', works: 'g' }); s.time = MONTH * 3; use(s); frameIsland(); }; if (giant(opts.size)) await slowly('Будуємо острів…', make); else make(); // нова гра починається у квітні
}
const photo = makePhoto({ btn, vista, view, sound, pace: () => pace(), room: () => !!T.room }), tune5 = makeSettings({ btn, vista, prefs, keep: () => keepPrefs(), sound, view, langs: () => langs(), playing: () => playing, room: () => !!T.room, taught: () => !!prefs.lesson && prefs.lesson.id === slot?.id });
let lookAt = null; const lesson = makeLesson({ btn, esc, sim: () => sim, rev: () => rev + ',' + sim.sheds.length, run: (n, a, f) => run(n, a, f), look: () => view.look, fly: (x, z, d) => { view.follow = null; view.jump(x, z, (d || 17) * (innerWidth < 620 ? 1.35 : 1)); }, reset: () => { lookAt = [view.goal.x, view.goal.z, view.distGoal, view.yawGoal]; },
	moved: () => !!lookAt && (Math.hypot(view.goal.x - lookAt[0], view.goal.z - lookAt[1]) > 3 || Math.abs(view.distGoal - lookAt[2]) > 3 || Math.abs(view.yawGoal - lookAt[3]) > 0.3),
	save: L => { prefs.lesson = L && slot ? { id: slot.id, step: L.step, a: L.a.id, b: L.b.id, cargo: L.cargo, off: L.off } : null; keepPrefs(); } });
const study = makeStudy({ btn, esc, fmt, ic, coin: () => coin(money5()[0]), picture, vista, sim: () => sim, fresh: q => fresh5(q), paint: (el, h) => paint5(el, h) });
const ways = makeRoutes({ btn, esc, fmt, signed: n => signed(n), ic, chip: r => chip(r), picture, vista, prefs, keep: () => keepPrefs(), sim: () => sim, rev: () => rev, alarm: t => alarm(t), sure: () => sure, bin: (a, n, sum) => bin(a, n, sum), run: (n, a, f) => run(n, a, f),
	done: (n, cells, r) => { if (cells) { SFX.build(); cells.forEach((c, i) => { if (i % 3 === 0) view.burst(c); }); } else SFX.win(); news(`${r.name}: ${cells ? (r.kind === 'rail' ? 'колію покращено' : 'дорогу покращено') : 'транспорт оновлено'}`); if (playing) draw(); } });
const finance = makeFinance({ btn, esc, fmt, sum: n => sum5(n), signed: n => signed(n), ic, svg, title: q => study.title(q), sim: () => sim });
const factory = makeFactory({ btn, esc, fmt, sum: n => sum5(n), ic, vista, steps, found: found5, price: price5, low: low5, power: current, doors, routes: s => ways.at(s), bolt: BOLT, get cross() { return CROSS7; }, face: finance.face, month, sim: () => sim,
	raze: s => btn('raze ' + s.id, sure === 'raze' + s.id ? 'Точно знести назавжди?' : `Знести за ${fmt(sim.planRaze(s.cells[0]).cost)}`) });
/** Чи відкрито велике вікно посередині. Купівля транспорту й додавання зупинок лишаються збоку: там треба натискати на острів. */
const grand8 = () => !!page && !['buy', 'hire', 'sail', 'fly'].includes(page[0]) && !(page[0] === 'route' && picking === page[1]);
/** Картинка в шапці великого вікна. */
function icon8([p, i]) {
	const t = /^(train|car|ship|plane)$/.test(p) ? sim.mover(i) : null; if (t) return `<i class="pic ${face8(t)}" aria-hidden="true"></i>`; if (p === 'site') return `<i class="pic ${sim.sites[i].kind === 'town' ? town8(sim.sites[i]) : vista('site-' + sim.sites[i].kind)}" aria-hidden="true"></i>`;
	const k = { trains: 'train', cars: 'car', ships: 'ship', planes: 'plane', depot: 'depot', shed: 'shed', signal: 'signal', routes: 'road', route: 'road', towns: 'home' }[p]; if (k) return svg(TOOL[k][1]);
	if (p === 'station') { const st = sim.stop(i); return svg(TOOL[st.air ? 'airport' : st.port ? 'port' : st.tracks ? 'station' : st.cargo ? 'dock' : 'halt'][1]); } return p === 'notes' ? BELL7 : p === 'era' ? WOOD7 : p === 'trouble' ? SIGN(troubles.some(q => q.bad)) : '';
}
/** Сторінка у великому вікні: шапка з хрестиком, а просте наповнення на одній білій картці. */
function sheet(html) {
	if (html.startsWith('<header class="top9')) return html; const i = html.indexOf('</header>') + 9, body = html.slice(i), [, title, sub = ''] = html.match(/^<header><div><h2>([^]*?)<\/h2>(?:<p class="muted">([^]*?)<\/p>)?<\/div>/);
	return `<header class="top9">${icon8(page)}<h2>${title}${sub ? `<small>${sub}</small>` : ''}</h2><button data-act="close" class="x9" title="Закрити" aria-label="Закрити">${CROSS7}</button></header><div class="body9">${/class="(card9|grid8)/.test(body) ? body : `<section class="card9 plain8">${body}</section>`}</div>`;
}
const card8 = (title, body, cls = '') => (body ? `<section class="card9 ${cls}">${title ? `<h3>${title}</h3>` : ''}${body}</section>` : ''), cols8 = (a, b) => `<div class="cols9"><div>${a}</div><div>${b}</div></div>`, grid8 = body => `<div class="grid8">${body}</div>`;
const tile8 = (name, v, note, cls = '') => `<div class="tile9"><small>${name}</small><b class="${cls}">${v}</b><span>${note}</span></div>`, tiles8 = (...l) => `<div class="tiles9">${l.join('')}</div>`, hero8 = (pic, body) => `<section class="hero8"><i class="pic ${pic}" aria-hidden="true"></i><div>${body}</div></section>`;
const face8 = t => (t.plane !== undefined ? picture('plane', t.plane, PLANES[t.plane].pax ? 'pax' : t.cars[0].cargo) : t.ship !== undefined ? picture('ship', t.ship, t.cars[0].cargo) : t.type !== undefined ? picture('car', t.type, CARS[t.type].bus ? 'pax' : t.cars[0].cargo) : picture('loco', t.model));
/** Вікно потяга, машини, корабля чи літака. empty: напис для порожнього, words: [кабіна, чекати повного], more: ще кнопки. */
function ride8(t, k, cap, empty, words, more = '', note = '') {
	const by = {}; let n = 0; for (const w of t.cars) if (w.n >= 1) { by[w.cargo] = (by[w.cargo] || 0) + Math.floor(w.n); n += Math.floor(w.n); } const r = sim.route(t.route), b = r && sim.balance(r), bad = alarm(t), road = t.type !== undefined || t.model !== undefined;
	return head(t.name, k.kind) + hero8(face8(t), `<div class="row"><span class="state8 ${bad ? 'bad' : 'ok'}"><span class="cap">${bad ? bad.brief : STATE(t)}</span></span></div><div class="lvl8"><b>${n ? Object.entries(by).map(([c, q]) => `<span title="${CARGO[c].name}">${ic(c)} ${q}</span>`).join(' ') : empty}</b><span class="muted">${n} / ${cap}</span></div><u><i style="width:${100 * n / cap}%"></i></u>${held5(t)}`) + alert(t)
		+ tiles8(tile8('Заробив', fmt(t.earned), 'за весь час', 'good'), tile8('Витрачено на паливо', fmt(t.fuel || 0), sim.fuelPrice() ? gas(k) : 'безкоштовне'), tile8('Найбільша швидкість', kmh(k.speed), 'км/год'), b ? tile8('Прибуток маршруту', signed(b.net), 'за останній рік', b.net < 0 ? 'poor' : 'good') : tile8('Маршрут', '0', 'немає'))
		+ cols8(card8('Зупинки маршруту', `<div class="halts5">${t.stops.map((i, q) => `<div class="row"><span class="dot">${q + 1}</span><button class="plain grow" data-act="station ${i}">${sim.stop(i)?.name || ''}</button>${q === t.next ? `<span class="muted">${t.state === 'load' ? 'зараз тут' : 'їде сюди'}</span>` : ''}</div>`).join('')}</div>${t.type !== undefined ? `<p class="muted">Приписано: ${sim.depot(t.depot)?.name || ''}</p>` : ''}`) + card8('', twin(t)),
			card8('Керування', `${note}<div class="wrap">${btn('cab ' + t.id, words[0], 'main', road && t.type === undefined ? !t.path : t.state === 'depot')}${btn('follow ' + t.id, 'Стежити', view.follow === t.id ? 'on' : '')}</div><div class="wrap">${road ? btn('home ' + t.id, t.home ? 'Випустити на маршрут' : 'Відкликати в депо', t.home ? 'on' : '') : ''}${btn('full ' + t.id, words[1] + (t.full ? 'так' : 'ні'), t.full ? 'on' : '')}${more}</div>`) + card8('', parting(t)));
}
/** Елемент, який зараз натиснуто. Поки кнопку тримають, її частину сторінки не перемальовуємо: інакше кнопку замінить нова, і натискання загубиться. */
let held = null, press = 0, pressed = null; const still = el => !!held && el.contains(held);
const paint5 = (el, h) => { if (el.h !== h && !still(el)) el.innerHTML = el.h = h; };
let building = '', stale = false;
function draw() {
	const m = Math.floor(sim.time / MONTH), rate = sim.perMinute(), set = paint5, cash7 = sum5(sim.money).length; // довгу суму пишемо дрібніше
	if (study.on) study.draw($('study')); $('photo').hidden = !photo.on; if (photo.on) { set($('photo'), photo.html()); return; }
	if (lesson.tick()) { SFX.win(); rev5 = -1; } $('undo').hidden = !undoable(); arrows();
	set($('bank'), `<button data-act="open money" title="Фінанси, графіки й валюта" aria-label="Фінанси, графіки й валюта"></button>${coin(money5()[0])}<div><div id="money" class="num${sim.money < 0 ? ' poor' : ''}${sim.free ? '' : cash7 > 12 ? ' long7 vast7' : cash7 > 9 ? ' long7' : ''}">${sim.free ? `∞&nbsp;${money5()[0]}` : sum5(sim.money)}</div><div id="rate">${rate >= 0 ? '+' : ''}${sum5(rate)}/хв</div></div>`);
	set($('speeds'), [['0', 'Пауза'], ['1', '1×'], ['2', '2×'], ['4', '4×']].map(([v, t]) => btn('speed ' + v, t, +v === pace() ? 'on' : '')).join('')); $('clock').classList.toggle('still', !pace());
	set($('day'), String(1 + Math.floor((sim.time / MONTH - m) * DAYS[m % 12]))); set($('mon'), `${MONTHS[m % 12]}<small>${1950 + (m / 12 | 0)}</small>`); set($('flow'), pace() ? pace() + '×' : '<b></b><b></b>');
	if (performance.now() > creditAt) { creditAt = performance.now() + 1000; credit(); } check(); { const b = $('alarm'), bad = troubles.filter(p => p.bad).length; b.hidden = !troubles.length; b.classList.toggle('bad', bad > 0); set(b, `${SIGN(bad > 0)}<b>${troubles.length}</b><span>Проблеми</span>`); }
	const g = GOALS[sim.goal], link5 = T.status(); $('mates').hidden = !T.room; $('link').hidden = !link5; if (link5) set($('link'), link5);
	const tuck = `<button class="tuck7" data-act="tuck" title="Згорнути" aria-label="Згорнути">${UP7}</button>`; $('goal').classList.toggle('pill', tucked());
	if (lesson.on) set($('goal'), lesson.html()); else if (tucked()) set($('goal'), pill7()); else if (sim.free) set($('goal'), tuck + `<span class="badge" style="background:#17908d">Творчий режим</span><p class="muted" style="margin-top:6px">${sim.era?.pick ? ERAS[sim.era.n].name : 'Усе відкрито й безкоштовно.'}</p>${sim.era ? btn('open era', 'Епохи') : ''}`); else if (g) { const [a, b] = sim.goalNow(); set($('goal'), tuck + `<small>Ціль ${sim.goal + 1} із ${GOALS.length}, нагорода ${fmt(g.prize)}</small><p><b>${g.text}</b></p>${g.show ? btn('show ' + g.show, 'Показати') : ''}${b > 1 ? `<div class="bar"><i style="width:${Math.min(100, 100 * a / b)}%"></i></div><small>${fmt(a)} із ${b}</small>` : ''}`); }
	else set($('goal'), tuck + '<b>Усі цілі виконано!</b><p class="muted">Острів ваш. Розвивайте його далі.</p>');
	const key = k => Object.keys(TOOL).indexOf(k) + 1, one = k => `<button data-act="tool ${k}" class="${tool === k ? 'on' : later(k) ? 'later' : ''}"${key(k) < 11 ? ` title="Клавіша ${key(k) % 10}"` : ''}>${face(k)}${TOOL[k][0]}</button>`;
	set($('build'), open7 ? CROSS7 + 'Згорнути' : tool !== 'look' ? face(tool) + TOOL[tool][0] : HAMMER + 'Будувати'); $('hud').dataset.tool = tool; $('build').setAttribute('aria-expanded', open7); set($('bell'), `${BELL7}${unread7 ? `<em>${unread7 > 99 ? '99+' : unread7}</em>` : ''}<span>Сповіщення<kbd>N</kbd></span>`);
	$('wood').hidden = !sim.grows(); if (sim.grows()) set($('wood'), `${WOOD7}${learnt8 ? `<em>${learnt8}</em>` : ''}<span>Розвиток<kbd>T</kbd></span>`);
	set($('tools'), Object.entries(GROUPS).map(([k, [n]]) => `<button data-act="group ${k}" class="${group === k ? 'on' : asleep(k) ? 'later' : ''}" aria-expanded="${group === k}">${face(k)}${n}</button>`).join(''));
	$('sub').hidden = !group || !open7;
	if (group) { const [, , list, p, n] = GROUPS[group]; set($('sub'), list.map(one).join('') + (p ? `<button data-act="open ${p}" class="${page?.[0] === p ? 'on' : ''}">${face('list')}${n}</button>` : `<button data-act="brush" aria-label="Розмір пензля ${brush} на ${brush}">${svg(brushIcon(), '')}${brush}×${brush}</button>`)); $('sub').className = 'card ' + group; }
	const card = (act, pic, k, on, off = false) => `<button data-act="${act}" class="shot5${on ? ' on' : ''}" aria-pressed="${!!on}"${off ? ' disabled' : ''}><i class="pic small ${vista('ui-' + pic)}" aria-hidden="true"></i><b>${k.name}</b><small>${fmt(k.price)}${k.span ? ` <em>крок ${k.span}</em>` : ''}</small></button>`;
	const kinds = (all, act, now, pic) => all.map((k, i) => (act !== 'flat' && sim.era && k !== all.find(q => !sim.opened(q)) && !sim.opened(k) ? '' : card(`${act} ${i}`, pic(i), k, now === i, act !== 'flat' && !sim.opened(k)))).join('');
	const dial = (act, n, lo, hi) => btn(`${act} ${n - 1}`, '−', '', n <= lo) + `<b>${n}</b>` + btn(`${act} ${n + 1}`, '+', '', n >= hi);
	const more = tool === 'rail' ? kinds(RAILS, 'track', trackKind, i => 'rail' + i) : tool === 'road' ? kinds(ROADS, 'pave', paveKind, i => 'road' + i) : tool === 'home' ? kinds(HOMES, 'flat', homeSize, i => `home${i}-${homeAge()}`) : tool === 'signal' ? Object.entries(LOOKS).map(([k, v]) => card('siglook ' + k, k === 'mast' ? 'signal' : 'dwarf', v, sigLook === k)).join('') : tool === 'station' ? '<span>Довжина</span>' + dial('long', platform, LENGTHS[0], LENGTHS[LENGTHS.length - 1]) + '<span>Колій</span>' + dial('rows', rows, 1, TRACKS) + btn('rotate', 'Повернути') + `<small>Уміщає вагонів: ${wagonsAt(platform)}</small>`
		: tool === 'dock' ? DOCKS.map((k, i) => card('size ' + i, 'dock' + i, k, dockSize === i)).join('') + btn('rotate', 'Повернути')
		: tool === 'line' ? POLES.map((k, i) => card('pole ' + i, 'line' + i, k, poleKind === i)).join('')
		: tool === 'street' ? [1, 2].map(i => card('street ' + i, 'street' + i, { name: STREETS[i].name, price: ROADS[i].price + WALK_PRICE }, streetKind === i, !sim.opened(ROADS[i]))).join('')
		: tool === 'airport' ? `<span>Довжина</span>${btn('field ' + (field - 2), '−', '', field <= FIELDS[0])}<b>${field}</b>${btn('field ' + (field + 2), '+', '', field >= FIELDS[FIELDS.length - 1])}<span>Смуг</span>${dial('strips', strips, 1, STRIPS)}${btn('rotate', 'Повернути')}<small>Стоянок: ${field / 2 * strips}</small>`
		: tool === 'culture' ? gallery(CULTURE, 'cult', cult) + btn('rotate', 'Повернути') : tool === 'decor' ? gallery(DECOR, 'deco', deco) : /^(halt|depot|shed|port|fire|police|hospital)$/.test(tool) ? btn('rotate', 'Повернути') : '';
	$('opts').hidden = !more || !open7; $('opts').classList.toggle('many', tool === 'culture' || tool === 'decor'); $('opts').classList.toggle('few', /^(rail|road|home|signal|dock|line|street)$/.test(tool)); if (more) set($('opts'), more); const hud = $('hud').classList; hud.toggle('up', !!group && open7); hud.toggle('up2', !!more && open7); hud.toggle('up3', !!more && open7 && $('opts').classList.contains('many')); hud.toggle('built', open7); hud.toggle('slim', !!prefs.slim);
	document.querySelectorAll('#nav button').forEach(b => { b.classList.toggle('on', !!page && b.dataset.act === 'open ' + ({ route: 'routes', version: 'menu', rules: 'menu', settings: 'menu', mate: 'team' }[page[0]] || page[0])); b.classList.toggle('new', b.dataset.act === 'open menu' && prefs.seen !== VERSION); });
	const cab = view.cab && sim.mover(view.follow); $('cabbar').hidden = !cab; $('dock').hidden = $('build').hidden = $('tools').hidden = !!cab; $('goal').hidden = !!cab || ((prefs.goals === false || sim.grows()) && !lesson.on); $('goal').classList.toggle('taught', lesson.on);
	const shown = !page || cab ? [] : page[0] === 'routes' ? sim.routes : page[0] === 'route' ? [sim.route(page[1])] : /^(train|car|ship|plane)$/.test(page[0]) ? [sim.route(sim.mover(page[1])?.route)] : [], live = shown.filter(Boolean), sign = rev + live.map(r => r.id + r.color + r.stops).join();
	if (sign !== drawnRoutes) { drawnRoutes = sign; view.drawRoutes(live.map(r => ({ color: r.color, lines: sim.routeLines(r) }))); }
	if (cab) set($('cabbar'), `<b>${cab.name}</b><span>${Math.round(cab.v * 40)} км/год</span>${btn('horn', 'Гудок')}${btn('outside', cab.plane === undefined ? 'Вийти з кабіни' : 'До огляду', 'main')}`);
	if (still($('side')) || (document.activeElement?.tagName === 'INPUT' && $('side').contains(document.activeElement))) return; // не заважаємо набирати назву
	view.paintOwners(T.room && sim.team && prefs.owners !== false && sim.team.players.filter(Boolean).length > 1 ? sim.team.players.map(q => q?.hue || '') : null);
	let html = page && !cab ? PAGES[page[0]](...page) : null; if (html && sim.team && /^(station|depot|shed|signal)$/.test(page[0])) html = html.replace('</header>', () => '</header>' + keeper(page[0] === 'signal' ? sim.ownerAt(page[1]) : sim.whose(page[0] === 'station' ? sim.stop(page[1]) : sim[page[0]](page[1])))); if (page && !html && !cab) page = null;
	const grand = grand8() && !!html, wide7 = !grand && page?.[0] === 'route'; if (grand) html = sheet(html); const mid = grand && html.includes('plain8'), turned = [page?.[0], page?.[1], factory.tab, ledge].join(); $('side').classList.toggle('mid8', mid); $('side').hidden = !html; $('side').classList.toggle('broad', wide7); $('side').classList.toggle('grand9', grand); $('veil').hidden = !grand; $('hud').classList.toggle('paged', !!html && !grand); $('hud').classList.toggle('wide', wide7); if (html) set($('side'), html); if (turned !== turned8) { turned8 = turned; $('side').scrollTop = 0; } if (page?.[0] === 'map' && html) drawMap($('map'), sim, view, page[1] && { ...search(sim, page[1], view.look), color: CARGO[page[1]].color });
	if (picking && !(page?.[0] === 'route' && page[1] === picking)) { picking = 0; hover = -2; aim(-1); }
	const l5 = cab ? [] : links5(); chainSites = new Set(l5.flatMap(q => [q.a, q.b])); view.drawChain(l5);
}
const HAMMER = svg(`<path d="M13 9.500L4.500 18a2 2 0 002.800 2.800L15.800 12.300" fill="#d79a5b" stroke="${I}" stroke-width="1.700" stroke-linejoin="round"/><path d="M9.500 6.500c2.500-3.500 6-4 9-2.500l-2.300 2.300 1.300 1.300 1.200-.4 2.800 2.800-3.600 3.600-2.800-2.800.2-1.100-2-2c-1.300-.6-2.500-.9-3.800-1.200z" fill="#fff" stroke="${I}" stroke-width="1.700" stroke-linejoin="round"/>`), CROSS7 = svg(`<path d="M6 6l12 12M18 6L6 18" stroke="${I}" stroke-width="3.200" stroke-linecap="round"/>`);
const BELL7 = svg(`<path d="M4 4.500h16a1.500 1.500 0 011.500 1.500v9.500A1.500 1.500 0 0120 17h-8.500L7 21v-4H4a1.500 1.500 0 01-1.500-1.500V6A1.500 1.500 0 014 4.500z" fill="#cfe5ff" stroke="${I}" stroke-width="1.700" stroke-linejoin="round"/><path d="M6.500 9h11M6.500 12.700h7" stroke="${I}" stroke-width="1.900" stroke-linecap="round"/>`);
const WOOD7 = svg(`<path d="M12 21v-7M12 15l-5.500-4M12 14l5.500-4" stroke="${I}" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="6" r="3.700" fill="#33b56a" stroke="${I}" stroke-width="1.700"/><circle cx="5.500" cy="10.500" r="3" fill="#ffc83d" stroke="${I}" stroke-width="1.700"/><circle cx="18.500" cy="10" r="3" fill="#6fb4ff" stroke="${I}" stroke-width="1.700"/>`);
const UP7 = svg(`<path d="M5 15l7-7 7 7" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
let turned8 = '', aimed8 = null; // aimed8: пара місць, яку щойно попросили показати на острові
/** Панель розвитку або цілі: відкрита чи згорнута в одну кнопку. Поки праворуч відкрито сторінку, панель згорнута. */
const tucked = () => !lesson.on && (prefs.tuck || !!page);
const pill7 = () => `<button class="pill7" data-act="untuck" aria-expanded="false">${WOOD7}<span>${sim.free ? 'Творчий режим' : 'Ціль'}</span><small>${sim.free ? '' : `${Math.min(sim.goal + 1, GOALS.length)}/${GOALS.length}`}</small></button>`;
const brushIcon = () => { let h = ''; const n = brush, w = 20 / 5; for (let i = 0; i < 25; i++) { const x = i % 5, y = i / 5 | 0, on = Math.max(Math.abs(x - 2), Math.abs(y - 2)) <= (n - 1) / 2; h += `<rect x="${2 + x * w}" y="${2 + y * w}" width="${w - 0.6}" height="${w - 0.6}" fill="${on ? '#ff8a2b' : '#cdd7ea'}"/>`; } return h; };
/** Вузол дерева, без якого ціла група інструментів ще не працює, або ''. */
const asleep = g => { const q = { rails: 'rail0', sea: 'sea0', air: 'air1' }[g]; return q && !sim.knows(q) ? q : ''; };
/** Ще раз показує споруду там, де вона стояла: змінили розмір, вид або бік. */
function again() { const c = Math.max(-1, hover); warned = 0; tint = 1; aim(c); tint = ''; }
/** Повертає міську будівлю під курсором до наступної дороги поруч. */
function swing8() { const l = plan?.sides; if (l?.length > 1) door8 = l[(l.indexOf(plan.side) + 1) % l.length]; }
function setTool(t) {
	if (later(t)) { if (sim.free) warn(`${TOOL[t][0]}: цього ще немає в цій епосі`); else ACT.leaf(later(t)); draw(); return; }
	if (view.cab) { view.cab = false; view.follow = null; }
	for (const g in GROUPS) if (GROUPS[g][2].includes(t)) group = g; stroke = null; doom = -1;
	tool = t; door8 = -1; $('labels').dataset.tool = t; anchor = armed = -1; plan = null; hover = -2; warned = 0;
	if (BUY[t]) { if (stopsFor !== t) { stops = []; stopsFor = t; } page = [BUY[t]]; } else if (page && (Object.values(BUY).includes(page[0]) || (t !== 'look' && (innerWidth <= 760 || grand8())))) page = null; // на телефоні вікно закривало б острів
	$('view').style.cursor = t === 'look' ? 'grab' : 'crosshair'; aim(-1); draw();
}
const ACT = {
	find: c => { page = c ? ['map', c] : ['map']; }, hunt: c => ACT.find(c), plant: k => { factory.tab = k; }, seek: i => { const s = sim.sites[+i]; visit5(s, Math.max(12, view.distGoal * 0.8)); }, dawn, about: () => greet('Грати далі'), equip: v => { const [i, k] = v.split(':'); run('equip', [+i, k], q => { if (q) { SFX.build(); for (const c of sim.depotLand(q)) view.burst(c); } }); }, slots: i => run('slots', [+i], q => { if (q) { SFX.build(); view.burst(q.cell); } }),
	newcomers: () => { const l = risen, d = s => Math.hypot(s.x - view.look.x, s.z - view.look.z), s = l.reduce((b, q) => (!b || d(q) < d(b) ? q : b), null); dawn(); ACT.untree(); if (s) visit5(s, 24); }, dusk8: () => { dawn(); ACT.untree(); },
	/** Показує два об'єкти разом: «звідки:куди». */
	look: v => { const [a, b] = v.split(':').map(i => sim.sites[+i]), d = between(a, b), c = page?.[0] === 'map' && page[1] || sim.offers(a).find(c => sim.takes(b, c)); page = null; aimed8 = { a, b, color: CARGO[c]?.color || '#ffc83d', till: performance.now() + 20000 }; view.follow = null; view.cab = false; view.jump((a.x + b.x) / 2, (a.z + b.z) / 2, Math.max(18, d * 1.75)); },
	wing: i => { planeType = +i; }, class: v => { const pax = v === 'pax'; if (PLANES[planeType].pax !== pax) planeType = pax ? 0 : 1; }, plane: i => { ACT.train(i); page = ['plane', +i]; },
	takeoff: () => run('plane', [planeType, stops], t => launched(t, 13)),
	deco: k => { deco = k; again(); }, flat: k => { homeSize = +k; again(); }, size: k => { dockSize = +k; again(); }, rows: n => { rows = +n; again(); }, cult: k => { cult = k; if (tool === 'culture') again(); else { const s = page?.[0] === 'site' && sim.sites[page[1]]; setTool('culture'); if (s) { page = null; view.focus(s.x, s.z, 16); } } }, town: i => { const s = sim.sites[+i]; if (tool !== 'look') setTool('look'); page = ['site', +i]; view.follow = null; view.focus(s.x, s.z, 14); },
	field: n => { field = +n; again(); }, strips: n => { strips = +n; again(); }, pole: k => { poleKind = +k; hover = -2; aim(-1); }, street: k => { streetKind = +k; hover = -2; aim(-1); },
	track: k => { trackKind = +k; hover = -2; aim(-1); }, pave: k => { paveKind = +k; hover = -2; aim(-1); },
	lift: v => { const [w, k] = v.split(':'), r = w === 's' ? { stops, kind: 'rail' } : sim.route(+w); if (!r) return; run('lift', [r.stops, +k], got => { if (got) { SFX.build(); got.forEach((c, i) => { if (i % 3 === 0) view.burst(c); }); news(`Перебудовано клітинок: ${got.length}`); } }); },
	spin: way => { spinSite(+way); }, spinner: i => { page = null; if (tool !== 'look') setTool('look'); const s = sim.sites[+i], [x, z] = midOf(s); view.jump(x, z, Math.min(view.distGoal, 16)); spinOn(+i); },
	siglook: k => { sigLook = k; hover = -2; aim(-1); }, long: n => { platform = +n; again(); }, rotate: () => { axis = 1 - axis; dir = (dir + 1) & 3; swing8(); again(); },
	rule: v => { const [k, q] = v.split(':'); run('rule', [k, q]); checkAt = 0; }, rescue: i => { const n = troubles[i]?.who[0]; if (sim.train(n)) run('recall', [n], t => { if (t) news(`${t.name}: забрано з колії, виїде знову, коли буде місце`); }); checkAt = 0; },
	shed: i => { if (tool === 'look') page = ['shed', +i]; }, yard: i => run('yard', [+i], n => { if (n) { SFX.build(); news(`Світлофорів поставлено: ${n}`); } }),
	relook: k => { const q = sim.signalOn(page[1]); if (q && q.look !== k) run('signal', [q.cell, k]); }, reside: () => { const q = sim.signalOn(page[1]); if (q) run('signal', [q.cell, q.look]); }, unsign: () => run('unsign', [page[1]], ok => { if (ok) { SFX.build(); page = null; } }),
	visit9: i => { const s = sim.sites[i]; page = null; view.follow = null; view.focus(...midOf(s), 11); }, spot: i => { const p = troubles[i]; if (p?.at) { page = null; view.follow = null; view.focus(p.at[0], p.at[1], 14); } }, dump: i => { run('dump', [troubles[i]?.who || []]); checkAt = 0; },
	open: p => { if (p === 'routes') ways.fresh(); const want = page && page[0] === p ? null : [p]; if (BUY[tool]) setTool('look'); page = want; if (p === 'notes') { const n = unread7; log7.forEach((q, i) => { q.fresh = i < n; }); unread7 = 0; } }, close: () => { page = null; if (BUY[tool]) setTool('look'); }, hull: i => { shipType = +i; }, ship: i => { ACT.train(i); page = ['ship', +i]; },
	embark: () => run('ship', [shipType, stops], t => launched(t, 15)), tool: t => { if (t === 'look') open7 = false; setTool(t === tool ? 'look' : t); }, // той самий інструмент ще раз: прибрати його з рук
	build: () => { if (open7 && performance.now() - popped7 < 600) return; open7 = !open7; shut7 = 0; if (!open7) { if (tool !== 'look') setTool('look'); } else if (innerWidth <= 760) page = null; }, slim: () => { prefs.slim = !prefs.slim; keepPrefs(); if (prefs.slim && page) ACT.close(); },
	tuck: () => { prefs.tuck = true; keepPrefs(); }, untuck: () => { prefs.tuck = false; page = null; keepPrefs(); }, unlog: () => { log7 = []; unread7 = 0; },
	version: () => { prefs.seen = VERSION; keepPrefs(); page = ['version']; }, group: g => { if (asleep(g)) { ACT.leaf(asleep(g)); return; } group = group === g ? null : g; if (!group && tool !== 'look') setTool('look'); }, depot: i => { if (tool === 'look') page = ['depot', +i]; }, car: i => { ACT.train(i); page = ['car', +i]; },
	kind: i => { carType = +i; }, sort: v => { const bus = v === 'bus'; if (CARS[carType].bus !== bus) carType = bus ? 0 : 1; }, home: i => run('home', [+i]), up: k => run('up', [page[1], k]),
	hire: () => run('car', [carType, stops], t => launched(t, 10)), speed: v => { if (T.room) run('speed', [+v]); else speed = +v; },
	site: i => { if (addWorks(sim.sites[+i])) return; if (tool === 'look') page = ['site', +i]; else if (tool === 'car') pickWorks(sim.sites[+i]); }, station: i => { if (picked(+i)) return; if (tool === stopKind(sim.stop(+i))) pickStop(+i); else if (tool === 'look') page = ['station', +i]; }, train: i => { page = ['train', +i]; view.follow = +i; view.distGoal = Math.min(view.distGoal, 14); },
	route: i => { page = ['route', +i]; view.follow = null; picking = 0; }, paint: i => run('paint', [page[1], ROUTE_COLORS[i]]), forget: i => {
		if (sure !== 'forget' + i) { sure = 'forget' + i; return true; } const r = sim.route(+i), name = r?.name; if (!r) return;
		run('forget', [+i], ok => { if (!ok) { warn('На маршруті лишився транспорт іншого гравця'); return; } SFX.coin(); news(`Маршрут видалено: ${name}`); if (view.follow !== null && !sim.mover(view.follow)) { view.follow = null; view.cab = false; } if (page?.[0] === 'route' && page[1] === +i) page = sim.routes.length ? ['routes'] : null; });
	},
	dup: i => run('dup', [+i], t => { if (t) { SFX.horn(); news(`${t.name}: той самий маршрут`); } }),
	launch: i => { const r = sim.route(+i); setTool(KIND[r.kind]); stops = [...r.stops]; hover = -2; aim(-1); },
	send: i => { setTool('car'); stops = []; carType = CARS[carType].bus ? 1 : carType; pickWorks(sim.sites[+i]); }, from: i => { setTool(stopKind(sim.stop(+i))); stops = [+i]; hover = -2; aim(-1); }, reset: () => { stops = []; hover = -2; aim(-1); }, cut: i => cutStop(+i), engine: k => { const l = ranked(LOCOS).filter(([q]) => q.line === k), open = l.filter(([q]) => sim.opened(q)); model = (open.length ? open.at(-1) : l[0])[1]; wagons = Math.min(wagons, LOCOS[model].max); }, model: i => { model = +i; wagons = Math.min(wagons, LOCOS[model].max); }, less: () => { wagons--; }, more: () => { wagons++; }, most: () => { wagons = 99; },
	buy: () => run('train', [model, Math.min(wagons, LOCOS[model].max, sim.fit(stops)), stops], t => launched(t, 13)),
	cab: i => { page = null; view.follow = +i; view.cab = true; }, follow: i => { page = null; view.follow = view.follow === +i ? null : +i; }, outside: () => { view.cab = false; view.distGoal = 13; }, horn: SFX.horn,
	fewer: i => { const t = sim.mover(+i), name = t?.name; if (!t) return; run('sell', [+i], ok => { if (!ok) return; SFX.coin(); if (view.follow === +i) { view.follow = null; view.cab = false; } news(`Продано: ${name}`); }); },
	full: i => run('full', [+i]), wagon: i => run('wagon', [+i]), unhook: i => run('unhook', [+i]), sell: i => { if (sure !== 'sell' + i) { sure = 'sell' + i; return true; } const k = sim.kindOf(sim.mover(+i)); run('sell', [+i], ok => { if (!ok) return; SFX.coin(); if (view.follow === +i) { view.follow = null; view.cab = false; } if (page?.[0] === k && page[1] === +i) page = [k + 's']; }); },
	gas: k => run('fuel', [k]),
	loan: v => run('loan', [+v]),
	ledge: k => { ledge = k; probe = null; }, metric: k => { metric = k; }, rival: p => { muted5.has(+p) ? muted5.delete(+p) : muted5.add(+p); }, clock: () => { const o = $('clock').classList.toggle('open'); $('date').setAttribute('aria-expanded', o); },
	coin: k => { prefs.coin = k; keepPrefs(); SFX.coin(); }, eon: n => { page = ['era', +n]; }, age: n => run('age', [+n]),
	boom: i => run('boom', [+i], ok => { if (ok) SFX.build(); else warn('Місту більше нікуди рости'); }),
	langs: () => drawFlag(!$('lang').querySelector('.card')), lang: async k => { if (await setLang(k)) { prefs.lang = k; keepPrefs(); } else if (playing) warn('Не вдалося завантажити мову. Перевірте інтернет'); else trouble = 'Не вдалося завантажити мову. Перевірте інтернет'; drawFlag(); if (playing) { $('side').h = ''; draw(); } else drawIntro(); },
	brush: () => { brush = { 1: 3, 3: 5, 5: 1 }[brush]; if (!SOIL.includes(tool)) setTool('level'); hover = -2; aim(-1); },
	raze: i => { if (sure !== 'raze' + i) { sure = 'raze' + i; return true; } run('raze', [sim.sites[+i].cells[0]], ok => { if (ok) { SFX.build(); page = null; } }); },
	dockup: i => run('dockup', [page[1], +i], st => { if (st) { SFX.build(); sim.landOf(st).forEach(k => view.burst(k)); } }),
	boost: k => run('boost', [page[1], k], st => { if (st) { SFX.build(); view.burst(mid(st)); } }),
	swap: v => run('swap', v.split(':').map(Number), t => { if (t) { SFX.win(); news(`Тепер на маршруті ${t.name}`); } }),
	ways: v => ways.set(v), picking: i => { picking = +i; hover = -2; aim(-1); }, addstop: v => { const [i, k] = v.split(':').map(Number); restop(i, l => sim.withStop(l, k)); }, unstop: v => { const [i, k] = v.split(':').map(Number); restop(i, l => l.filter((_, n) => n !== k)); }, shift: v => { const [i, k] = v.split(':').map(Number); restop(i, l => { const q = [...l]; [q[k - 1], q[k]] = [q[k], q[k - 1]]; return q; }); },
	 uplift: i => bundled(() => ways.raise(i, 'way')), upride: i => bundled(() => ways.raise(i, 'ride')), upboth: i => bundled(() => ways.raise(i, 'both')), upevery: () => { if (sure !== 'upevery') { sure = 'upevery'; return true; } bundled(ways.every); },
	renew: i => run('renew', [+i], n => { if (n) { SFX.win(); news(`Замінено на кращі: ${n}`); } else warn('Бракує грошей на заміну'); }),
	settab: k => { tune5.tab = k; }, set: v => { tune5.set(v); sim.goalsOff = prefs.goals === false; if (v === 'sound' || v === 'reset') { sound.start(); SFX.coin(); } },
	photo: () => { if (view.cab) ACT.outside(); setTool('look'); group = null; page = null; view.drawRoutes([]); drawnRoutes = ''; photo.start(); document.body.classList.add('photo'); }, unphoto: () => { photo.stop(); document.body.classList.remove('photo'); },
	shot: v => { if (v === 'pause') ACT.speed(pace() ? 0 : 1); else photo.set(v); }, snap: () => { photo.snap().then(ok => { if (ok) say5('Фото збережено'); else if (ok === false) say5('Не вдалося зберегти фото'); draw(); }); },
	lesson: k => { if (k === 'back') lesson.back(); else if (k === 'show') lesson.show(); else if (k === 'go') { if (!lesson.go()) warn('Тут не вийшло. Спробуйте самі або натисніть «Скасувати»'); } else if (k === 'stop') { lesson.stop(); news('Навчання пропущено. Повернути його можна в меню'); } else if (lesson.next()) { prefs.taught = true; keepPrefs(); if (sim.era && !sim.free && !sim.era.n) ACT.about(); } rev5 = -1; },
	teach: () => { page = null; const was = prefs.lesson?.id === slot?.id ? prefs.lesson : null; if (!lesson.start(was)) warn('На цьому острові немає простого маршруту для навчання'); rev5 = -1; },
	getnew: async () => { // зберігаємо все, запам'ятовуємо місце й відкриваємо сторінку наново
		const b = document.querySelector('#update .main'); if (b) { b.disabled = true; b.textContent = 'Оновлюємо…'; } if (ahead.length) prefs.told = ahead[0][0]; keepPrefs(); if (frozen !== null) { speed = frozen; frozen = null; }
		try { sessionStorage.setItem('reikograd-back', JSON.stringify(T.room ? { room: T.room.code } : playing && slot ? { slot: slot.id } : {})); } catch { /* тоді просто відкриється головний екран */ }
		keep(); if (T.room?.leading) T.room.store(); await Promise.race([Promise.resolve(push(true)).catch(() => null), new Promise(r => setTimeout(r, 4000))]); location.reload();
	},
	skipnew: () => { prefs.told = ahead.length ? ahead[0][0] : VERSION; keepPrefs(); hideUpdate(); },
	scene: k => { scene = k; trouble = ''; aside(); if (k === 'team' || k === 'mates') T.ready(); if (k === 'version') { prefs.seen = VERSION; keepPrefs(); } if (k === 'new') { setup.lesson = prefs.taught || saves().length ? 'n' : 'y'; setup.coop = false; setup.seed = 1 + Math.random() * 1e6 | 0; preview(); } },
	pick: v => { const [k, q] = v.split(':'); setup[k] = q; if (/^(land|size|towns|sites|mode)$/.test(k)) preview(); else if (k !== 'lesson') sim.opts[k] = q; }, step: k => { create.step = k; $('start').scrollTop = 0; }, preset: k => { create.preset(setup, k); preview(); }, surprise: () => { create.surprise(setup); ACT.reroll(); },
	hall: k => { hall.tab = k; if (playing) credit(); drawHall(); }, tier: i => { hall.tier = +i; drawHall(); }, unhall: () => { $('hall').hidden = true; $('hall').innerHTML = ''; }, learn: id => run('learn', [id], ok => { if (ok) SFX.coin(); }),
	tree: () => { learnt8 = 0; study.open(); showTree(); }, leaf: id => { if (grand8()) page = null; const was = study.on; learnt8 = 0; study.open(id); if (was) study.glance($('study')); else showTree(); }, grove: k => { study.turn(k); study.draw($('study')); study.see($('study'), true); }, lens: k => study.lens($('study'), k), untree: () => { study.on = false; $('study').hidden = true; $('study').innerHTML = ''; sprout(); }, where: k => { ACT.untree(); ACT.show(k); },
	reroll: () => { setup.seed = 1 + Math.random() * 1e6 | 0; preview(); },
	homeward: () => { page = null; const st = sim.stations[0] || sim.halts[0], c = st && mid(st); if (st) { view.follow = null; view.jump(cx(c), cz(c), 30); } },
	conew: () => { ACT.scene('new'); setup.coop = true; }, coset: v => { const [k, q] = v.split(':'); setup.team[k] = q; }, cocreate: async () => { await preview(true); T.create(sim, setup.name.trim() || 'Спільний острів', setup.team); setup.name = ''; },
	share: i => { const e = saves().find(q => q.id === i); let s = null; try { s = Sim.open(e.text); } catch { trouble = 'Це збереження не вдалося відкрити.'; return; } T.create(s, e.name || 'Спільний острів', setup.team); }, colog: async () => { await ACT.login(); T.ready(); drawIntro(); }, mate: p => { page = ['mate', +p]; },
	create: async () => { await preview(true); slot = { id: Date.now().toString(36), born: Date.now(), spent: 0, name: setup.name.trim() || `Острів ${saves().length + 1}` }; setup.name = ''; ACT.begin(); leave(); draw(); if (setup.lesson === 'y' && !sim.free) { ACT.teach(); if (lesson.on) { draw(); return; } } if (sim.era && !sim.free) greet('Почати гру'); },
	load: async i => {
		const e = saves().find(q => q.id === i); if (!e) return; let s = null;
		try { s = giant(e.info?.opts?.size) ? await slowly('Відкриваємо острів…', () => Sim.open(e.text)) : Sim.open(e.text); } catch (err) { console.warn('save is broken', err); tell('save', err?.message, err?.stack); sim.wake(); trouble = 'Це збереження не вдалося відкрити.'; return; }
		slot = { ...trace(e), id: i, name: e.name || 'Перший острів' }; use(s); ACT.begin(); if (!e.text.includes('"sheds"')) news('Колії тепер одноколійні. Щоб увімкнути справжній рух, відкрийте «Меню», «Правила залізниці»'); if (prefs.lesson?.id === i && !prefs.lesson.off) lesson.start(prefs.lesson); draw();
	},
	drop: i => { if (sure !== 'drop' + i) { sure = 'drop' + i; return true; } drop(i); push(true); }, login: async () => { entering = true; const p = login(); drawIntro(); await p; openBook(); entering = false; const e = saves()[0]; if (!playing) { if (e && !giant(e.info?.opts?.size)) try { use(Sim.load(e.text)); frameIsland(); } catch (q) { console.warn('save is broken', q); } drawIntro(); } }, logout: () => { logout().then(() => { if (!playing) drawIntro(); }); },
	exit: () => { dawn(); spinOn(-1); ACT.untree(); if (photo.on) ACT.unphoto(); lesson.on = false; $('here').textContent = ''; if (T.room) { keep(); push(true); T.leave(); } else leave(); slot = null; playing = false; setTool('look'); group = null; page = null; view.drawRoutes([]); drawnRoutes = ''; view.follow = null; view.cab = false; scene = 'main'; trouble = ''; $('hud').hidden = true; $('intro').hidden = false; $('labels').style.display = 'none'; frameIsland(); },
	show: k => { let s = null, b = 1e9; for (const q of sim.sites) if (q.kind === k && !q.dead && !q.veil) { const d = Math.hypot(q.x - view.look.x, q.z - view.look.z); if (d < b) { b = d; s = q; } } if (s) visit5(s, 22); },
	undo, begin: () => { playing = true; learnt8 = study.waiting(); trail.clear(); lesson.on = false; rev5 = -1; speed = 1; group = null; open7 = false; log7 = []; unread7 = 0; trouble = ''; scene = 'main'; $('intro').hidden = true; $('hud').hidden = false; view.side = 0; view.yawGoal = view.yaw = 0.6; view.pitchGoal = 0.92; view.distGoal = 34; sound.start(); setTool('look'); },
};
/** Летить до об'єкта й відкриває його картку зі стрілками. */
function visit5(s, d) { if (tool !== 'look') setTool('look'); view.cab = false; view.follow = null; page = null; view.jump(s.x + 0.5, s.z + 0.5, d); }
/** Новий транспорт пущено: показуємо його картку й летимо слідом. */
function launched(t, far) { if (!t) return; SFX.horn(); stops = []; setTool('look'); page = null; view.follow = t.id; view.distGoal = far; }
/** Швидкість гри: у спільній грі одна на всіх. */
const pace = () => (T.room ? sim.team?.speed ?? 0 : speed);
const SHOW = { rail: a => [a[1]], road: a => [a[1]], soil: a => [a[1]], line: a => [a[0], a[1]], street: a => [a[1]], signal: a => [a[0]], shed: a => [a[0]], station: a => [a[0]], halt: a => [a[0]], dock: a => [a[0]], gate: a => [a[0]], depot: a => [a[0]], port: a => [a[0]], airport: a => [a[0]], light: a => [a[0]], civic: a => [a[0]], raze: a => [a[0]] };
const T = makeTogether({
	btn, head, esc, fmt, signed, prefs, keepPrefs, store, link, saves, version: VERSION, sure: () => sure, confirm: k => { if (sure === k) return true; sure = k; return false; }, tell: t => { if (playing) news(t); else { trouble = t; drawIntro(); trouble = ''; } },
	open: p => { page = p; if (playing) draw(); }, exit: to => { ACT.exit(); scene = to; drawIntro(); }, did: (e, out) => { if (out && SHOW[e.c]) for (const c of SHOW[e.c](e.a)) if (c >= 0) view.burst(c, 0.7); },
	show: (s, first) => { if (first) { slot = null; group = null; use(s); ACT.begin(); draw(); if (s.era && !s.free && !s.era.n && s.time < MONTH * 3 + 8) greet('Почати гру'); } else use(s, true); },
	redraw: function later5() { if (playing) { ui = 0; return; } if (still($('start'))) { setTimeout(later5, 120); return; } if (/^(main|team|mates|new)$/.test(scene) && !(document.activeElement?.tagName === 'INPUT' && $('start').contains(document.activeElement))) drawIntro(); },
});
T.can = () => store.canLogin; Object.assign(ACT, T.ACT);
$('opts').addEventListener('wheel', e => { const o = $('opts'); if (o.scrollWidth > o.clientWidth && e.deltaY) { o.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); // довгий ряд картинок гортаємо коліщатком
/** Указівник на графіку: показує значення в цьому році. */
function probing(e) {
	const g = e.target.closest?.('.plot'); if (!g) { if (probe !== null && e.pointerType === 'mouse') { probe = null; draw(); } return; }
	const r = g.getBoundingClientRect(), a = +g.dataset.from, b = +g.dataset.to; probe = Math.max(0, Math.min(1, ((e.clientX - r.left) / r.width - a) / (b - a))); draw();
}
/** Панель будівництва: миша на кнопці розгортає її там, де згорнули, а щойно мишу відвели, панель ховається й не закриває острів. Інструмент лишається в руках. */
const inPanel = e => !!e.target.closest?.('#build,#tools,#sub,#opts');
document.addEventListener('pointermove', e => {
	if (e.pointerType !== 'mouse' || !playing) return;
	if (!open7) { if (!e.buttons && e.target.closest?.('#build')) { open7 = true; shut7 = 0; popped7 = performance.now(); draw(); } return; }
	if (inPanel(e)) shut7 = 0; else if (!shut7) { const at = shut7 = performance.now() + (tool === 'look' ? 800 : 350); setTimeout(() => { if (open7 && shut7 === at) { open7 = false; shut7 = 0; draw(); } }, at - performance.now()); }
});
document.addEventListener('pointerdown', e => { if (open7 && tool !== 'look' && e.target.id === 'view') { open7 = false; shut7 = 0; draw(); } }); // на дотик: торкнулися острова, і панель згорнулася
document.addEventListener('pointermove', probing); document.addEventListener('pointerdown', e => { probing(e); if (!e.target.closest?.('#clock')) $('clock').classList.remove('open'); });
document.addEventListener('click', e => {
	const b = e.target.closest('[data-act]') || slipped(e); pressed = null; if (!b || b.disabled) return;
	const [a, v] = b.dataset.act.split(' '); if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur(); const wait = ACT[a](v); if (wait !== true) sure = ''; held = null; if (playing) draw(); else drawIntro();
});
document.addEventListener('input', e => {
	const t = e.target, v = t.value; if (t.id === 'isle') setup.name = v; T.input(t.id, v);
	if (t.dataset.route && !T.room) run('name', [+t.dataset.route, v]);
});
document.addEventListener('change', e => { const t = e.target; T.changed(t.id, t.value); if (t.dataset.route && T.room) run('name', [+t.dataset.route, t.value]); if (t.dataset.save) { rename(t.dataset.save, t.value.trim() || 'Острів'); push(); } });
document.addEventListener('input', e => { const k = e.target.dataset?.slide; if (!k) return; const text = tune5.slide(k, +e.target.value); e.target.closest('.slide').querySelector('output').textContent = text; });
document.addEventListener('change', e => { const k = e.target.dataset?.slide; if (!k) return; if (k === 'fx' || k === 'all') SFX.coin(); });
addEventListener('pointerup', () => { if (document.activeElement?.dataset?.slide) document.activeElement.blur(); });
for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => sound.start(), true); // браузер дозволяє звук лише після дії гравця
addEventListener('pointerdown', e => { press++; held = e.target.id === 'view' ? null : e.target; const b = held?.closest?.('[data-act]'); pressed = b && { b, r: b.getBoundingClientRect() }; }, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { const n = press; setTimeout(() => { if (n === press) held = null; }, 80); }, true); // на дотик click приходить трохи пізніше за pointerup
addEventListener('blur', () => { held = null; });
/** Кнопка, з якої палець ледь зсунувся: під час натискання вона опускається, і край вислизає. */
function slipped(e) { const p = pressed; if (!p || !p.b.isConnected || !e.detail) return null; const { r } = p, d = 5; return e.clientX > r.left - d && e.clientX < r.right + d && e.clientY > r.top - d && e.clientY < r.bottom + d ? p.b : null; }

// --- Інструменти на карті -----------------------------------------------------------------
let picking = 0; /** Маршрут, до якого саме додають зупинку, або 0. */
function restop(i, change) { const r = sim.route(i), l = r && change([...r.stops]); if (!l) { warn('Однакові зупинки не можуть іти поспіль'); return; } run('restop', [i, l], ok => { if (ok) { SFX.build(); news(`${ok.name}: зупинки змінено`); hover = -2; aim(-1); } }); }
/** Натиснули на зупинку st, коли додають зупинку до маршруту. */
function picked(st) { const r = picking && page?.[0] === 'route' && page[1] === picking && sim.route(picking); if (!r || !st || r.stops.includes(st) || !sim.suits(r.kind, sim.stop(st))) return false; ACT.addstop(`${r.id}:${st}`); return true; }
/** Прибирає з нового маршруту зупинку за номером у списку. */
function cutStop(n) {
	if (!(n in stops)) return; const l = stops.filter((_, k) => k !== n).filter((q, k, a) => q !== a[k - 1]); if (l.length > 1 && l[0] === l.at(-1)) l.pop(); // однакові сусіди після вилучення зливаються
	stops = l; SFX.undo(); hover = -2; aim(-1);
}
/** Права кнопка, коли складають маршрут: зникає зупинка st, а якщо її у списку немає, то остання. */
function cutBy(st) { if (!BUY[tool] || !stops.length) return false; const n = st ? stops.lastIndexOf(st) : -1; cutStop(n < 0 ? stops.length - 1 : n); return true; }
/** Рядок про вантажівки на сторінці заводу. */
function doors(s) {
	const l = sim.gatesAt(s), p = l.length ? null : sim.planGate(s); return `<div class="item"><div class="grow"><b>Вантажівки</b><span>${l.length ? `Заїжджають на завод. У дворі: ${l.map(q => sim.bays(q).join('/')).join(', ')}` : p.why || 'Дорога вже поруч: можна пускати вантажівки'}</span></div>${p?.why ? btn('tool road', 'Дорога') : btn('send ' + s.id, 'Пустити')}</div>`;
}
/** Завод як зупинка: якщо воріт ще немає, відкриваємо їх там, де підходить дорога, і передаємо їх далі. */
function gateway(s, from, then) {
	if (s.kind === 'town') { warn('У місті потрібне своє місце: склад для вантажу або зупинка для автобуса'); return; } if (!trades(s) || sim.shut(s)) { warn('Сюди вантажівки не їздять'); return; }
	const p = sim.planGate(s, from); if (p.st) then(p.st.id); else if (p.why) warn(p.why); else run('gate', [p.c, s.id], st => { if (st) { view.burst(p.c); then(st.id); } });
}
function pickWorks(s) { if (s) gateway(s, stops.length ? sim.stop(stops.at(-1)) : null, i => { if (CARS[carType].bus) carType = 1; pickStop(i); hover = -2; }); }
/** Додає завод до маршруту, який саме змінюють. */
function addWorks(s) { const r = picking && page?.[0] === 'route' && page[1] === picking && sim.route(picking); if (!r || r.kind !== 'road' || !s || s.kind === 'town' || !sim.cars.some(t => t.route === r.id && !CARS[t.type].bus)) return false; gateway(s, sim.stop(r.stops[0]), i => picked(i)); return true; }
function pickStop(i) {
	if (stops[stops.length - 1] === i) return; if (stops.length > 1 && stops[0] === i) return;
	if (stops.length >= 6) { warn('У маршруті може бути до шести зупинок'); return; }
	stops.push(i); SFX.build();
	if (tool === 'car' && stops.length === 2 && !sim.forecast(stops, { type: carType }).length) { // пропонуємо той вид машини, якому тут є що возити
		const k = CARS[carType].bus ? 1 : 0; if (sim.forecast(stops, { type: k }).length && (k === 0 || stops.every(q => sim.stop(q).cargo))) carType = k;
	}
	if (tool === 'plane' && stops.length === 2 && !sim.forecast(stops, { plane: planeType }).length) { const k = PLANES[planeType].pax ? 1 : 0; if (sim.forecast(stops, { plane: k }).length) planeType = k; }
}
const cost = n => `<b>${fmt(n)}</b>`;
/** Попередження, якщо міст або насип перекриє кораблям шлях. */
const dam = cells => { const s = sim.dams(cells); return s.length ? `<br><b class="care">Увага: це перекриє шлях кораблям (${s.slice(0, 2).map(t => t.name).join(', ')}${s.length > 2 ? '…' : ''})</b>` : ''; };
/** Інструменти, що ставлять споруду: для них показуємо її прозорою. */
const SOLID = new Set(['station', 'halt', 'dock', 'depot', 'shed', 'port', 'airport', 'light', 'home', 'culture', 'decor', ...SERVICE]);
/** Прозора споруда на місці, куди вказує гравець. */
function phantom(c) {
	if (c < 0 || !plan) return view.ghost(null);
	if (tool === 'signal') { const s = plan.old ? null : plan.side; return view.ghost(plan.why || s === null || s === undefined ? null : view.signalPart(c, s, sigLook)); }
	if (!SOLID.has(tool) || (plan.why && (sim.siteAt[c] >= 0 || sim.stationAt[c] || sim.haltAt[c] || sim.depotAt[c] || sim.shedAt[c]))) return view.ghost(null); // тут уже щось стоїть
	const near = plan.sites || plan.site || plan.linked; view.ghost(view.planParts(tool === 'culture' ? cult : tool === 'decor' ? deco : tool, plan, homeSize), plan.why || plan.cost > sim.money ? 'bad' : near && near.length !== 0 || tool === 'light' ? '' : 'far');
}
function aim(c) { // показує, що станеться після натискання
	if (c === hover && !tint) return; hover = c; plan = null; let marks = [], text = '';
	const shade = (k, p) => [k, p.why || p.cost > sim.money ? RED : GREEN];
	if (tool === 'rail') {
		const k = RAILS[trackKind], up = q => sim.rail[q] && sim.railKind[q] < trackKind;
		text = anchor < 0 ? `${k.full}, до ${kmh(k.speed)} км/год. Протягніть мишею від станції до станції${trackKind ? '. Поверх старої колії теж можна' : ''}` : 'Виберіть, куди вести колію';
		if (c >= 0 && anchor >= 0 && c !== anchor) {
			plan = sim.planRail(anchor, c, trackKind);
			if (plan) { const ok = plan.cost <= sim.money; marks = plan.cells.map(k => [k, sim.rail[k] && !up(k) ? WHITE : ok ? sim.H[k] < 0.1 ? GOLD : GREEN : RED]); const b = plan.cells.filter(k => !sim.rail[k] && sim.H[k] < 0.1).length; text = `${k.full} за ${cost(plan.cost)}${b ? `, із них міст: ${b}` : ''}${dam(plan.cells)}`; }
			else { marks = [[anchor, GREEN], [c, RED]]; text = 'Сюди колію не провести: гора, будівля або край станції'; }
		} else if (c >= 0) marks = [[c, sim.siteAt[c] >= 0 ? RED : GREEN]];
	} else if (tool === 'line') {
		text = anchor < 0 ? `${BOLT} Протягніть мишею від електростанції до міста або заводу. ${POLES[poleKind].full} за ${cost(POLES[poleKind].price)}, ставиться через кожні ${POLES[poleKind].span} клітинок. Дроти самі дістають на дві клітинки` : 'Виберіть, куди вести лінію';
		if (c >= 0 && anchor >= 0 && c !== anchor) { plan = sim.planLine(anchor, c, poleKind); marks = plan.cells.map(k => shade(k, plan)); text = plan.why || `Лінія за ${cost(plan.cost)}, опор: ${plan.cells.length}. ${plan.sites.length ? 'З\'єднає: ' + plan.sites.map(s => s.name).join(', ') : 'Поки ні до чого не дістає'}`; } else if (c >= 0) marks = [[c, sim.poles.has(c) ? WHITE : GREEN]];
	} else if (tool === 'station') {
		text = 'Поставте станцію за одну-дві клітинки від виробництва або міста. R повертає';
		if (c >= 0) {
			const m = sim.rail[c]; let ax = m && !(m & 5) ? 1 : m && !(m & 10) ? 0 : axis; if (!m) { const o = sim.planTracks(c, 1 - ax, platform, 0, rows); if (o.join && !o.why && !sim.planTracks(c, ax, platform, 0, rows).join) ax = 1 - ax; } // поруч зі станцією повертаємо самі
			plan = { ...sim.planTracks(c, ax, platform, trackKind, rows), axis: ax }; marks = plan.cells.filter(k => k >= 0).map(k => [k, plan.why || plan.cost > sim.money ? RED : plan.sites.length ? GREEN : GOLD]);
			text = plan.why || (plan.join ? rows > 1 ? `Ще колій для «${plan.join.name}»: ${rows} за ${cost(plan.cost)}, усього буде ${plan.join.tracks.length + rows}. ` : `Ще одна колія для «${plan.join.name}» за ${cost(plan.cost)}, усього буде ${plan.join.tracks.length + 1}. ` : `Станція за ${cost(plan.cost)}, колій: ${rows}. `) + (trackKind ? `${RAILS[trackKind].full}. ` : '') + (plan.sites.length ? plan.sites.map(s => (s.name + ' ' + sim.offers(s).map(ic).join('')).trim()).join(', ') : 'Поруч нічого немає, підійдіть ближче');
		}
	} else if (tool === 'road') {
		const k = ROADS[paveKind], up = q => sim.hasRoad(q) && sim.roadKind[q] < paveKind;
		text = anchor < 0 ? `${k.full}, до ${kmh(k.speed)} км/год. Протягніть від заводу до заводу${paveKind ? ', можна й поверх старої дороги' : ' або до вулиці міста'}` : 'Виберіть, куди вести дорогу';
		const old = c >= 0 && (anchor < 0 || anchor === c) ? sim.planStretch(c, paveKind) : null; // стара дорога під курсором: натискання покращує весь відрізок
		if (old?.cells.length) { const ok = old.cost <= sim.money; marks = old.cells.map(k => [k, ok ? GREEN : RED]); text = `${anchor === c && touched ? 'Натисніть ще раз, щоб покращити цей відрізок' : 'Натисніть, щоб покращити цей відрізок'}: ${k.full.toLowerCase()} за ${cost(old.cost)}`; }
		else if (c >= 0 && anchor >= 0 && c !== anchor) {
			plan = sim.planRoad(anchor, c, paveKind);
			if (plan) { const ok = plan.cost <= sim.money, over = plan.cells.filter(k => sim.rail[k]).length; marks = plan.cells.map(k => [k, sim.hasRoad(k) && !up(k) ? WHITE : ok ? sim.H[k] < 0.1 || sim.rail[k] ? GOLD : GREEN : RED]); text = `${k.full} за ${cost(plan.cost)}${over ? `, переїздів: ${over}` : ''}${dam(plan.cells)}`; }
			else { marks = [[anchor, GREEN], [c, RED]]; text = 'Сюди дорогу не провести: гора, будівля або колія вздовж'; }
		} else if (c >= 0) marks = [[c, sim.worksAt(c) || sim.roadFree(c, 0) || sim.roadFree(c, 1) ? GREEN : RED]];
	} else if (tool === 'street') {
		text = anchor < 0 ? `${STREETS[streetKind].full} з тротуарами: протягніть від вулиці міста. Уздовж неї місто ставитиме нові будинки` : 'Виберіть, куди вести вулицю';
		if (c >= 0 && anchor >= 0 && c !== anchor) {
			plan = sim.planStreet(anchor, c, streetKind); const own = new Set(plan.fresh); marks = plan.cells.map(k => [k, plan.why || plan.cost > sim.money ? RED : own.has(k) ? GREEN : sim.rail[k] || sim.H[k] < 0.1 ? GOLD : WHITE]);
			text = plan.why || `${STREETS[streetKind].full} за ${cost(plan.cost)}, місто ${plan.site.name}. Місць для нових будинків: ${plan.room}`;
		} else if (c >= 0) marks = [[c, sim.roadFree(c, 0) || sim.roadFree(c, 1) ? GREEN : RED]];
	} else if (tool === 'halt') {
		text = 'Зупинка для автобусів: поставте її на дорозі біля міста. R повертає';
		if (c >= 0) { plan = sim.planHalt(c, axis, paveKind); marks = [plan.why || plan.sites.length ? shade(c, plan) : [c, GOLD]]; text = plan.why || `Зупинка за ${cost(plan.cost)}. ` + (plan.sites.length ? plan.sites.map(s => (s.name + ' ' + sim.offers(s).map(ic).join('')).trim()).join(', ') : 'Поруч нічого немає, підійдіть ближче'); }
	} else if (tool === 'dock') {
		text = 'Міський склад: сюди вантажівки привозять місту їжу, дошки, меблі. На заводи вони заїжджають самі, склад там не потрібен. R міняє бік';
		if (c >= 0) { const old = sim.haltAt[c] > 0 && sim.stop(sim.haltAt[c]); plan = old && old.cargo && !old.port && !old.air ? sim.planGrow(old, dockSize) : sim.planDock(c, dir, paveKind, dockSize); marks = plan.cells.map(k => shade(k, plan)); if (!plan.why && !plan.sites.length) marks = plan.cells.map(k => [k, GOLD]); text = plan.why || (plan.grow ? `Покращити до розміру «${DOCKS[dockSize].name}» за ${cost(plan.cost)}. ` : '') || `Склад за ${cost(plan.cost)}, місць для вантажівок: ${4 * (dockSize + 1)}. ` + (plan.sites.length ? plan.sites.map(s => (s.name + ' ' + sim.offers(s).map(ic).join('')).trim()).join(', ') : 'Поруч нічого немає, підійдіть ближче'); }
	} else if (tool === 'home' || SERVICE.includes(tool)) {
		const k = HOMES[homeSize]; text = tool === 'home' ? `${k.name}, осель: ${k.homes}. Ставте в місті, не далі двох клітинок від його будинків або вулиць` : { fire: 'Пожежна частина', police: 'Поліцейська дільниця', hospital: 'Лікарня' }[tool] + ': ставте в місті впритул до дороги, щоб машина могла виїхати';
		if (c >= 0) { plan = sim.planCivic(c, tool, homeSize, door8); marks = [shade(c, plan)]; if (!plan.why && tool !== 'home') marks.push([sim.next(c, plan.side), WHITE]); text = plan.why || `${tool === 'home' ? k.name : CIVIC[tool].name} за ${cost(plan.cost)}, місто ${plan.site.name}` + (plan.sides?.length > 1 ? '. R повертає будівлю' : ''); }
	} else if (tool === 'decor') {
		const k = DECOR[deco]; text = `${k.name}: прикраса для міста. Ставте не далі ніж за дві клітинки від будинків або вулиць`;
		if (c >= 0) { plan = sim.planCivic(c, deco, 0, door8); marks = [shade(c, plan)]; text = plan.why || `${k.name} за ${cost(plan.cost)}, місто ${plan.site.name}`; }
	} else if (tool === 'culture') {
		const k = CULTURE[cult]; text = `${k.name}: ${gain(k)}. Ставте в місті, рівень якого не нижчий за ${k.level}: «${TOWN_LEVELS[k.level - 1].name}»`;
		if (c >= 0) { plan = sim.planCivic(c, cult, 0, door8); marks = [shade(c, plan)]; if (!plan.why && sim.road[sim.next(c, plan.side)]) marks.push([sim.next(c, plan.side), WHITE]); text = plan.why || `${k.name} за ${cost(plan.cost)}, місто ${plan.site.name}: ${gain(k)}` + (plan.sides?.length > 1 ? '. R повертає будівлю' : ''); }
	} else if (tool === 'depot') {
		text = 'Поставте депо впритул до дороги. Звідси виїжджають машини, R повертає ворота';
		if (c >= 0) { plan = sim.planDepot(c, dir); marks = [shade(c, plan)]; const f = sim.next(c, plan.dir); if (f >= 0 && !plan.why) marks.push([f, plan.linked ? WHITE : GOLD]); text = plan.why || `Депо за ${cost(plan.cost)}. ${plan.linked ? 'Ворота вийдуть на дорогу' : 'Дороги поруч немає: підведіть її до воріт'}`; }
	} else if (tool === 'signal') {
		text = 'Ставте за платформами, перед стрілками станції та вздовж лінії, щоб потяги йшли один за одним';
		if (c >= 0) { plan = sim.planSignal(c, sigLook); marks = [shade(c, plan)]; const s = plan.old ? plan.old.side : plan.side; if (!plan.why) marks.push([sim.next(c, s), GOLD]); text = plan.why || (plan.same ? `Натисніть, щоб повернути світлофор. Зараз ${plan.old.both ? 'він з обох боків, рух в обидва боки' : 'він з одного боку: їхати можна лише від жовтої клітинки'}` : `${LOOKS[sigLook].name} світлофор за ${cost(plan.cost)}. Рух буде лише від жовтої клітинки. Натисніть ще, щоб повернути або поставити з обох боків`); }
	} else if (tool === 'way') {
		text = 'Натисніть на колію, щоб дозволити рух лише в один бік. Ще раз: у другий бік, потім знову в обидва';
		if (c >= 0) { plan = sim.planWay(c); marks = [[c, plan.why ? RED : GREEN]]; if (!plan.why && plan.next !== undefined) marks.push([sim.next(c, plan.next), GOLD]); text = plan.why || (plan.next === undefined ? 'Прибрати стрілку: рух в обидва боки' : 'Рух лише в бік жовтої клітинки'); }
	} else if (tool === 'shed') {
		text = 'Поставте депо впритул до колії, не до платформи. Звідси виїжджають потяги';
		if (c >= 0) { plan = sim.planShed(c, dir); marks = [shade(c, plan)]; const f = sim.next(c, plan.dir); if (f >= 0 && !plan.why) marks.push([f, plan.linked ? WHITE : GOLD]); text = plan.why || `Депо потягів за ${cost(plan.cost)}. ${plan.linked ? 'Ворота вийдуть на колію' : 'Під\'єднати ні до чого: потім протягніть колію до воріт'}`; }
	} else if (tool === 'light') {
		text = 'Поставте світлофор на перехресті доріг: зустрічні машини їхатимуть разом. Найкорисніше там, де збираються черги';
		if (c >= 0) { plan = sim.planLight(c); marks = [shade(c, plan)]; text = plan.why || `Світлофор за ${cost(plan.cost)}`; } else { const f = v => Math.max(0, Math.min(N - 1, Math.round(v))), R = sim.vast ? 70 : N, { x, z } = view.look; for (let v = f(z - R); v <= f(z + R); v++) for (let u = f(x - R); u <= f(x + R); u++) { const k = id(u, v); if (sim.cross(sim.road, k) && !sim.light(k)) marks.push([k, GOLD]); } }
	} else if (tool === 'port') {
		text = 'Поставте порт на березі, до чотирьох клітинок від виробництва або міста. R міняє бік причалу';
		if (c >= 0) { plan = sim.planPort(c, dir); marks = plan.cells.map(k => (plan.why || plan.sites.length ? shade(k, plan) : [k, GOLD])); text = plan.why || `Порт за ${cost(plan.cost)}. ` + (plan.sites.length ? plan.sites.map(s => (s.name + ' ' + sim.offers(s).map(ic).join('')).trim()).join(', ') : 'Поруч нічого немає, підійдіть ближче'); }
	} else if (tool === 'airport') {
			text = `Аеропорт: рівне місце ${field} на ${[3, 5, 8][strips - 1]} клітинок, до п\'яти клітинок від міста або заводу. R повертає`;
			if (c >= 0) { plan = sim.planAirport(c, dir, field, strips); marks = plan.cells.map(k => (plan.why || plan.sites.length ? shade(k, plan) : [k, GOLD])); if (!plan.why && plan.cost <= sim.money) plan.cells.forEach((k, i) => { if (stripRow((i / field | 0) - 1)) marks[i] = [k, WHITE]; }); text = plan.why || `Аеропорт за ${cost(plan.cost)}${plan.soil ? ' разом із вирівнюванням' : ''}. ` + (plan.sites.length ? plan.sites.map(s => (s.name + ' ' + sim.offers(s).map(ic).join('')).trim()).join(', ') : 'Поруч нічого немає, підійдіть ближче'); }
	} else if (tool === 'plane') {
			const all = sim.halts.filter(q => q.air); text = all.length < 2 ? 'Потрібні два аеропорти' : stops.length ? 'Виберіть наступний аеропорт або пускайте літак' : 'Виберіть аеропорт, з якого починається маршрут';
			for (const st of all) for (const k of st.cells) marks.push([k, stops.includes(st.id) ? GOLD : c >= 0 && sim.haltAt[c] === st.id ? WHITE : GREEN]);
	} else if (tool === 'ship') {
		const all = sim.halts.filter(q => q.port); text = all.length < 2 ? 'Потрібні два порти на берегах' : stops.length ? 'Виберіть наступний порт або пускайте корабель' : 'Виберіть порт, з якого починається маршрут';
		for (const st of all) for (const k of [st.cells[0], st.yard]) marks.push([k, stops.includes(st.id) ? GOLD : c >= 0 && sim.haltAt[c] === st.id ? WHITE : GREEN]);
	} else if (tool === 'car') {
		text = stops.length ? 'Натисніть на наступний завод чи зупинку або випускайте машину' : 'Натисніть на завод або зупинку, де починається маршрут'; const w = sim.worksAt(c); if (w && !sim.shut(w)) { const p = sim.planGate(w, stops.length ? sim.stop(stops.at(-1)) : null); for (const k of w.cells) marks.push([k, p.why ? RED : WHITE]); if (p.c !== undefined) marks.push([p.c, GREEN]); text = p.why || (p.st ? `${w.name}: додати до маршруту` : `${w.name}: відкрити ворота для вантажівок за ${cost(p.cost)}`); }
		for (const st of sim.halts) if (onRoad(st)) marks.push([st.cells[0], stops.includes(st.id) ? GOLD : c >= 0 && sim.haltAt[c] === st.id ? WHITE : GREEN]);
	} else if (tool === 'clear') {
		text = 'Натисніть на колію, дорогу, споруду, завод або будинок, щоб знести. Вести мишею можна по дорогах і коліях';
		const p = c >= 0 && sim.planRaze(c); if (p) { marks = p.cells.map(k => [k, RED]); text = p.why || `${p.name}: знести за ${cost(p.cost)}`; const q = foreign(c); if (q) text += `<br>${chip({ own: sim.ownerAt(c) })}Будував гравець ${esc(q.name)}`; }
	} else if (SOIL.includes(tool)) {
		text = { fell: 'Ведіть мишею, щоб вирубати дерева', level: 'Ведіть мишею: земля стане такою заввишки, як там, де ви почали', up: 'Натисніть або ведіть мишею, щоб підняти землю', down: 'Натисніть або ведіть мишею, щоб опустити землю. Нижче рівня моря буде вода', fill: 'Ведіть мишею по воді, щоб зробити з неї сушу' }[tool];
		if (c >= 0) {
			const p = sim.planSoil(tool, c, brush, stroke ? stroke.h : soilAt(c), stroke?.done), ok = p.cost <= sim.money; marks = [...p.list.map(q => [q[0], ok ? sim.H[q[0]] < 0.1 ? GOLD : GREEN : RED]), ...p.bad.map(k => [k, RED])];
			if (p.list.length) text = `${TOOL[tool][0]}: ${cost(p.cost)}${dam(p.list.filter(q => q[1] >= -0.02).map(q => q[0]))}`; else if (p.bad.length) text = 'Тут споруда, край світу або крутий схил біля споруди'; else if (!stroke) text += { fell: '. Тут дерев немає', fill: '. Тут уже суша', level: '. Тут уже рівно' }[tool] || '';
		}
	} else if (tool === 'train') {
		text = sim.stations.length < 2 ? 'Потрібні дві станції, з\'єднані колією' : stops.length ? 'Виберіть наступну станцію або запускайте потяг' : 'Виберіть станцію, з якої починається маршрут';
		for (const st of sim.stations) for (const k of st.cells) marks.push([k, stops.includes(st.id) ? GOLD : c >= 0 && sim.stationAt[c] === st.id ? WHITE : GREEN]);
	}
	if (tool === 'look' && picking && page?.[0] === 'route' && page[1] === picking) { const r = sim.route(picking); if (r) { text = 'Натисніть на зупинку, яку треба додати до маршруту'; for (const st of [...r.stops.map(i => sim.stop(i)), ...ways.open(r)]) for (const k of st.cells) marks.push([k, r.stops.includes(st.id) ? GOLD : GREEN]); } }
	if (armed >= 0 && c === armed && plan && !plan.why) text += '<br><b>Торкніться ще раз, щоб збудувати</b>';
	view.mark(marks); phantom(c); hint(text);
}
/** Гравець, який збудував те, що в клітинці, якщо це не ми. */
const foreign = c => { const p = sim.team && c >= 0 && (sim.siteAt[c] < 0 || sim.civicAt(c)) ? sim.ownerAt(c) : -1; return p >= 0 && p !== sim.me ? sim.team.players[p] : null; };
const soilAt = c => (sim.busy(c) ? Math.max(0.34, sim.H[c]) : sim.H[c]);
/** Одне торкання бульдозера в клітинці c; за один рух мишею кожна клітинка змінюється раз. */
function doze(c) {
	if (c < 0) return;
	if (tool === 'clear') { const q = foreign(c); if (q) { if (performance.now() > warned) warn(`Тут будував гравець ${esc(q.name)}: бульдозер оминає чуже. Щоб знести, натисніть на це місце`); return; } if (sim.siteAt[c] < 0 && (sim.rail[c] || sim.road[c]) && !sim.stationAt[c] && !sim.haltAt[c] && !sim.depotAt[c] && !sim.shedAt[c]) { if (sim.signalOn(c)) click(c); click(c); } return; }
	stroke ||= { h: soilAt(c), done: new Set() };
	const { h, done } = stroke, p = sim.planSoil(tool, c, brush, h, done); if (!p.list.length) return; const r = (brush - 1) / 2, near = [...done].filter(k => Math.abs(cx(k) - cx(c)) <= r && Math.abs(cz(k) - cz(c)) <= r);
	run('soil', [tool, c, brush, h, near], ok => { if (ok) { for (const k of ok) done.add(k); SFX.build(); view.burst(c, 0.5); } }); if (T.room) for (const [k] of p.list) done.add(k);
}
function dozeTo(a, b) { // швидкий рух миші не лишає пропусків
	const n = Math.max(Math.abs(cx(a) - cx(b)), Math.abs(cz(a) - cz(b)));
	for (let i = 1; i <= n; i++) doze(Math.round(cz(a) + (cz(b) - cz(a)) * i / n) * N + Math.round(cx(a) + (cx(b) - cx(a)) * i / n));
}
function click(c, x, y) {
	if (photo.on) return;
	if (tool === 'look') {
		const t = view.pickTrain(x, y); if (t) { ACT[sim.kindOf(sim.mover(t))](t); return; }
		if (c < 0) { page = null; return; }
		if (picked(sim.stationAt[c] || sim.haltAt[c]) || (sim.worksAt(c) && addWorks(sim.worksAt(c)))) return; if (sim.stationAt[c]) page = ['station', sim.stationAt[c]]; else if (sim.haltAt[c]) page = ['station', sim.haltAt[c]]; else if (sim.depotAt[c]) page = ['depot', sim.depotAt[c]]; else if (sim.shedAt[c]) page = ['shed', sim.shedAt[c]]; else if (sim.signalOn(c)) page = ['signal', c]; else if (sim.siteAt[c] >= 0) page = ['site', sim.siteAt[c]]; else page = null;
		if (!page && sim.team && (sim.rail[c] || sim.road[c]) && sim.ownerAt(c) >= 0) { hint(`${chip({ own: sim.ownerAt(c) })}${sim.rail[c] ? 'Колія' : 'Дорога'}: ${esc(sim.team.players[sim.ownerAt(c)].name)}`); warned = performance.now() + 2500; }
	} else if (c < 0) return;
	else if (tool === 'station') { aim(c); if (plan.why) { warn(plan.why); return; } const { cells } = plan; run('station', [c, plan.axis, platform, trackKind, rows], ok => { if (ok) { SFX.build(); cells.forEach(k => view.burst(k)); } }); }
	else if (tool === 'signal' || tool === 'way' || tool === 'shed') { aim(c); if (plan.why) { warn(plan.why); return; } run(tool, tool === 'signal' ? [c, sigLook] : tool === 'way' ? [c] : [c, dir], built(c)); }
	else if (tool === 'home' || SERVICE.includes(tool)) { aim(c); if (plan.why) { warn(plan.why); return; } run('civic', [c, tool, homeSize, plan.side], built(c)); }
	else if (tool === 'decor') { aim(c); if (plan.why) { warn(plan.why); return; } run('civic', [c, deco, 0, plan.side], built(c)); }
	else if (tool === 'culture') { aim(c); if (plan.why) { warn(plan.why); return; } run('civic', [c, cult, 0, plan.side], built(c)); }
	else if (tool === 'airport') { aim(c); if (plan.why) { warn(plan.why); return; } run('airport', [c, dir, field, strips], st => { if (st) { SFX.build(); st.cells.forEach((k, i) => { if (i % 2) view.burst(k); }); } }); }
	else if (tool === 'plane' && sim.stop(sim.haltAt[c])?.air) pickStop(sim.haltAt[c]);
	else if (tool === 'light' || tool === 'port') { aim(c); if (plan.why) { warn(plan.why); return; } run(tool, tool === 'port' ? [c, dir] : [c], built(c)); }
	else if (tool === 'ship' && sim.stop(sim.haltAt[c])?.port) pickStop(sim.haltAt[c]);
	else if (tool === 'halt' || tool === 'dock' || tool === 'depot') { aim(c); if (plan.why) { warn(plan.why); return; } if (plan.grow) { run('dockup', [plan.grow, plan.size], built(c)); return; } run(tool, tool === 'halt' ? [c, axis, paveKind] : tool === 'dock' ? [c, dir, paveKind, dockSize] : [c, dir], built(c)); }
	else if (tool === 'car' && sim.haltAt[c] && onRoad(sim.stop(sim.haltAt[c]))) pickStop(sim.haltAt[c]);
	else if (tool === 'car' && sim.siteAt[c] >= 0 && !sim.road[c]) pickWorks(sim.sites[sim.siteAt[c]]);
	else if (tool === 'clear') {
		const p = sim.planRaze(c); if (!p) return; if (p.why) { warn(p.why); return; }
		const q = foreign(c); if (q) { const no = sim.refuse(sim.me, 'raze', [c]), now = performance.now(); if (no) { warn(no); return; } if (theirs.id !== q.id || now > theirs.till) { theirs = { id: q.id, till: now + 3500 }; warn(`${p.name}: це будував гравець ${esc(q.name)}. Натисніть ще раз, щоб знести`); return; } theirs.till = now + 3500; }
		if (p.site && !p.home && (doom !== p.site.id || performance.now() > warned + 2500)) { doom = p.site.id; warn(`${p.name}: натисніть ще раз, щоб знести назавжди за ${fmt(p.cost)}`); return; }
		doom = -1; warned = 0; run('raze', [c], ok => { if (ok) { SFX.build(); view.burst(c, 0.5); } });
	} else if (SOIL.includes(tool)) { doze(c); stroke = null; }
	else if (tool === 'train' && sim.stationAt[c]) pickStop(sim.stationAt[c]);
}
const built = c => ok => { if (ok) { SFX.build(); view.burst(c); } };
function layRail(c) {
	if (tool === 'line') { const p = sim.planLine(anchor, c, poleKind); if (p.why) { warn(p.why); return false; } let ok5 = !!T.room; run('line', [anchor, c, poleKind], ok => { ok5 = !!ok; if (ok) { SFX.build(); p.cells.forEach(k => view.burst(k)); } }); return ok5; }
	if (tool === 'street') { const p = sim.planStreet(anchor, c, streetKind); if (p.why) { warn(p.why); return false; } let ok5 = !!T.room; run('street', [anchor, c, streetKind], ok => { ok5 = !!ok; if (ok) { SFX.build(); p.cells.forEach((k, i) => { if (i % 2 === 0) view.burst(k); }); } }); return ok5; }
	const road = tool === 'road', p = road ? sim.planRoad(anchor, c, paveKind) : sim.planRail(anchor, c, trackKind); if (!p) { warn(road ? 'Сюди дорогу не провести' : 'Сюди колію не провести'); return false; }
	let done = !!T.room; run(tool, [anchor, c, road ? paveKind : trackKind], ok => { done = !!ok; if (ok) { SFX.build(); p.cells.forEach((k, i) => { if (i % 2 === 0) view.burst(k); }); } }); return done;
}

// --- Миша, дотик, клавіші ------------------------------------------------------------------
const el = $('view'), fingers = new Map(), keys = new Set(); let mouse = null, drag = null, pinch = null, righted = 0, touched = false;
const at = e => view.pick(e.offsetX, e.offsetY), drawing = () => tool === 'rail' || tool === 'road' || tool === 'line' || tool === 'street', dozing = () => tool === 'clear' || SOIL.includes(tool);
el.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('contextmenu', e => { // те саме на назві зупинки на острові або в списку збоку
	const s = playing && !BUY[tool] && e.target.closest?.('#labels [data-act^="site "]'); if (s) { e.preventDefault(); const i = +s.dataset.act.split(' ')[1]; spinOn(i === spinning ? -1 : i); return; }
	const t = playing && e.target.closest?.('#labels .stop, [data-cut]'); if (!t) return; e.preventDefault(); if (!BUY[tool]) return;
	if (t.dataset.cut) cutStop(+t.dataset.cut); else cutBy(+t.dataset.act.split(' ')[1]); draw();
});
el.addEventListener('pointerdown', e => {
	touched = e.pointerType !== 'mouse'; el.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.offsetX, e.offsetY]); gesture++; el.focus({ preventScroll: true }); if (!playing) return;
	if (fingers.size === 2) { drag = null; stroke = null; anchor = -1; view.mark([]); view.ghost(null); hover = -2; const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; return; }
	const c = at(e); drag = { x: e.offsetX, y: e.offsetY, sx: e.offsetX, sy: e.offsetY, b: e.button, c, moved: false, start: false };
	if (e.button === 0 && drawing() && c >= 0 && anchor < 0) { anchor = c; drag.start = true; tint = 1; aim(c); tint = ''; }

});
el.addEventListener('pointerleave', () => { mouse = null; });
el.addEventListener('pointermove', e => {
	mouse = [e.offsetX, e.offsetY];
	if (!playing) return; if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.offsetX, e.offsetY]);
	if (pinch && fingers.size === 2) {
		const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), g = Math.atan2(b[1] - a[1], b[0] - a[0]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, t = Math.atan2(Math.sin(g - pinch.a), Math.cos(g - pinch.a));
		view.zoom(pinch.d / Math.max(d, 1)); view.turn(t); view.pan(x - pinch.x, y - pinch.y); pinch = { d, a: g, x, y }; return;
	}
	if (drag) {
		const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; if (Math.hypot(e.offsetX - drag.sx, e.offsetY - drag.sy) > (e.pointerType === 'mouse' ? 6 : 14)) drag.moved = true; // палець тремтить більше за мишу
		if (drag.moved && drag.b === 2) view.turn(-dx * 0.006, dy * 0.005);
		else if (drag.moved && (drag.b === 1 || (drag.b === 0 && tool === 'look' && !view.cab))) view.pan(dx, dy);
		else if (drag.b === 0 && drag.moved && dozing()) { const c = at(e); if (!drag.dozed) { drag.dozed = true; doze(drag.c); } if (c >= 0 && c !== drag.c) { if (drag.c >= 0) dozeTo(drag.c, c); else doze(c); drag.c = c; } }
		drag.x = e.offsetX; drag.y = e.offsetY;
	}
	drag && drag.b ? 0 : aim(at(e));
});
const release = e => {
	fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; if (!drag || !playing) return;
	const d = drag; drag = null; stroke = null;
	if (d.b === 2 && !d.moved && e.type !== 'pointercancel' && cutBy(d.c >= 0 && (sim.stationAt[d.c] || sim.haltAt[d.c]))) { righted = 0; draw(); }
	else if (d.b === 2 && !d.moved && e.type !== 'pointercancel') { // двічі правою кнопкою: кінець будівництва
		const now = performance.now(), twice = now - righted < 450; righted = twice ? 0 : now;
		if (twice && (tool !== 'look' || open7)) { ACT.tool('look'); draw(); }
		if (!BUY[tool]) { const i = siteUnder(e.offsetX, e.offsetY); spinOn(i === spinning ? -1 : i); }
	} else if (d.b !== 0 || d.moved) righted = 0;
	if (d.b === 0 && !d.moved) spinOn(-1);
	if (d.b !== 0 || e.type === 'pointercancel') return;
	const c = at(e);
	if (tool === 'road' && c >= 0 && c === anchor && !d.moved && (!touched || !d.start) && sim.planStretch(c, paveKind).cells.length) { anchor = -1; run('pave', [c, paveKind], got => { if (got) { SFX.build(); got.forEach((k, i) => { if (i % 2 === 0) view.burst(k); }); } }); } // на телефоні перший дотик показує відрізок, другий покращує
	else if (drawing()) { if (c >= 0 && anchor >= 0 && c !== anchor) { const ok = layRail(c); anchor = ok || tool === 'line' || (d.start && d.moved) ? -1 : tool === 'street' ? (ok ? -1 : anchor) : (tool === 'road' ? sim.road : sim.rail)[c] ? -1 : c; } else if (!d.start) anchor = -1; }
	else if (e.pointerType !== 'mouse' && SOLID.has(tool)) { // на телефоні спершу показуємо споруду, другий дотик будує
		const on = armed >= 0 && !d.moved && (c === armed || (hover === armed && plan?.cells?.includes(c))); if (on) { const k = armed; armed = -1; click(k, e.offsetX, e.offsetY); tint = 1; aim(k); } else { armed = c; warned = 0; tint = 1; aim(c); } tint = ''; draw(); return;
	} else if (!d.moved) click(c, e.offsetX, e.offsetY);
	tint = 1; aim(c); tint = ''; draw();
};
el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
for (const w of [el, $('labels')]) w.addEventListener('wheel', e => { e.preventDefault(); if (playing) view.zoom(Math.exp(clampWheel(e) * 0.0013)); }, { passive: false });
const clampWheel = e => Math.max(-240, Math.min(240, e.deltaMode ? e.deltaY * 30 : e.deltaY));
/** Закриває новини на головному екрані: Esc або натискання повз них. */
function shutNews() { if (!playing && scene === 'version' && !building) { ACT.scene('main'); drawIntro(); } }
$('intro').addEventListener('click', e => { if (e.target.isConnected && !e.target.closest('#start,#lang')) shutNews(); });
$('update').addEventListener('click', e => { if (e.target === e.currentTarget && !e.target.querySelector('[data-act=getnew]')) ACT.skipnew(); }); // пропозицію оновитися випадково не закриваємо
addEventListener('keydown', e => {
	if (e.target.tagName === 'INPUT') { if (e.code === 'Enter' || e.code === 'Escape') e.target.blur(); return; }
	if (!$('update').hidden) { if (e.code === 'Escape') ACT.skipnew(); return; } if (!$('hall').hidden) { if (e.code === 'Escape') ACT.unhall(); return; } if (!playing) { if (e.code === 'Escape') shutNews(); return; } if (study.on && !$('epoch').hidden) { if (e.code === 'Escape') dawn(); return; } if (study.on) { const k = { Equal: 1, NumpadAdd: 1, Minus: -1, NumpadSubtract: -1, Digit0: 0, Numpad0: 0 }[e.code]; if (e.code === 'Escape' || e.code === 'KeyT') ACT.untree(); else if (k !== undefined && !e.ctrlKey && !e.metaKey) ACT.lens(k); return; } if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !e.shiftKey && $('epoch').hidden) { e.preventDefault(); undo(); return; } if (e.ctrlKey || e.metaKey) return; if (photo.on) { if (e.code === 'Escape') { ACT.unphoto(); draw(); return; } if (e.code === 'Space') { e.preventDefault(); if (!T.room) ACT.speed(pace() ? 0 : 1); draw(); return; } if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') { ACT.snap(); draw(); return; } keys.add(e.code); return; } if (!$('epoch').hidden) { if (e.code === 'Escape') dawn(); return; } keys.add(e.code); if (e.repeat) return;
	if (stroke) return; const n = /^Digit\d$/.test(e.code) ? (+e.code[5] + 9) % 10 : -1;
	if (n >= 0) setTool(Object.keys(TOOL)[n]);
	else if (e.code === 'Space') { e.preventDefault(); if (e.target.tagName === 'BUTTON') e.target.blur(); ACT.speed(pace() ? 0 : 1); draw(); }
	else if (e.code === 'KeyP') { ACT.photo(); draw(); }
	else if (e.code === 'KeyT') { if (sim.grows()) ACT.tree(); draw(); }
	else if (e.code === 'KeyN') { ACT.open('notes'); draw(); }
	else if (e.code === 'KeyB') { ACT.build(); draw(); }
	else if (e.code === 'KeyH') { ACT.slim(); draw(); }
	else if (e.code === 'KeyF' || e.code === 'KeyM') { ACT.open('map'); draw(); }
	else if (e.code === 'KeyR') { if (tool === 'rail') trackKind = (trackKind + 1) % RAILS.filter(k => sim.opened(k)).length; if (tool === 'road') paveKind = (paveKind + 1) % ROADS.filter(k => sim.opened(k)).length; if (tool === 'home') homeSize = (homeSize + 1) % 3; if (tool === 'line') poleKind = (poleKind + 1) % POLES.length; if (tool === 'street') streetKind = streetKind === 1 && sim.opened(ROADS[2]) ? 2 : 1; if (tool === 'signal') sigLook = sigLook === 'mast' ? 'dwarf' : 'mast'; axis = 1 - axis; dir = (dir + 1) & 3; swing8(); tint = 1; aim(hover); tint = ''; }
	else if (e.code === 'Escape') { if (grand8()) page = null; else if (spinning >= 0) spinOn(-1); else if (view.cab) ACT.outside(); else if (anchor >= 0) { anchor = -1; aim(-1); } else if (tool !== 'look') setTool('look'); else if (page) page = null; else open7 = false; draw(); }
});
document.addEventListener('pointerdown', e => { if (e.target.id === 'map') { e.preventDefault(); view.follow = null; grabMap(e.target, e, view); } }); document.addEventListener('pointermove', e => { dragMap(e, view); }); for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { if (dropMap() && k === 'pointerup' && grand8()) { page = null; draw(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function move(dt) {
	const has = (...k) => k.some(q => keys.has(q)), v = 900 * dt * (prefs.cam || 1), x = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0), y = (has('KeyS', 'ArrowDown') ? 1 : 0) - (has('KeyW', 'ArrowUp') ? 1 : 0);
	if (x || y) view.pan(-x * v, -y * v); if (has('KeyQ')) view.turn(-1.6 * dt); if (has('KeyE')) view.turn(1.6 * dt);
}

// --- Цикл -------------------------------------------------------------------------------------
function keep() { if (playing && slot) save(slot.id, slot.name, sim.save(), { ...brief(sim), born: slot.born || undefined, last: Date.now(), spent: Math.round(slot.spent), guess: slot.guess || undefined }); credit(); if (playing) book.write(JSON.stringify(bk)); }
/** Спільна гра рахує двадцять кроків за секунду. Щоб рух на екрані був плавним, на час малювання зсуваємо транспорт на частку кроку. */
function glide(sec) {
	const out = []; if (!sec) return out; const push5 = (t, k, max) => { out.push([t, k, t[k]]); t[k] = Math.min(max, t[k] + t.v * sec); };
	for (const t of sim.fleet()) if (t.path && t.v > 0) { if (t.loop !== undefined) push5(t, 'loop', 1e9); else push5(t, 's', Math.max(t.s, t.path.stop ?? t.path.len)); } for (const u of sim.rolling()) if (u.v > 0) push5(u, 's', u.path.len); return out;
}
// --- Навчання й фоторежим ---------------------------------------------------------------------
/** Стрілки навчання над островом і мерехтіння потрібних кнопок. */
let rev5 = -1, marks5 = [], heard = 0;
function arrows() {
	const key = `${rev},${lesson.on},${lesson.step},${lesson.had},${sim.stations.length},${sim.sheds.length}`; if (rev5 === key) return; rev5 = key; marks5 = lesson.marks(); $('here').innerHTML = marks5.map(m => `<div><b>${m.text}</b><i></i></div>`).join('');
	$('glow').textContent = lesson.glow().flatMap(a => [`[data-act="${a}"]:not(.on)`, ...(a.startsWith('tool') ? [`#hud:not(.built):not([data-tool="${a.slice(5)}"]) #build`] : [])]).join() + '{animation:glow5 1.1s ease-in-out infinite}';
}
function point5() { marks5.forEach((m, i) => { const d = $('here').children[i], [x, z] = m.at, p = view.screen(x, Math.max(0, sim.ground(x, z)) + 0.5, z); if (!d) return; d.hidden = !p || view.cab || photo.on; if (p) d.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; }); }
/** Значки повороту над заводом: права кнопка на ньому або «Повернути» в його вікні. spinning: номер заводу або -1. */
let spinning = -1; const TURN = way => svg(`<g${way === 1 ? ' transform="matrix(-1 0 0 1 24 0)"' : ''}><path d="M4.800 16A8 8 0 1 0 7.400 6.200" fill="none" stroke="${I}" stroke-width="5.600" stroke-linecap="round"/><path d="M2.300 11.600L3 2.400l7.900 5.400z" fill="#2f86f0" stroke="${I}" stroke-width="1.600" stroke-linejoin="round"/><path d="M4.800 16A8 8 0 1 0 7.400 6.200" fill="none" stroke="#2f86f0" stroke-width="2.800" stroke-linecap="round"/></g>`);
const canSpin = s => !!s && s.kind !== 'town' && !s.dead && !s.veil && s.cells.length > 0;
function spinOn(i) { spinning = canSpin(sim.sites[i]) ? i : -1; if (spinning >= 0) $('spin').innerHTML = `<button data-act="spin 3" title="Повернути проти годинникової стрілки" aria-label="Повернути проти годинникової стрілки">${TURN(3)}</button><button data-act="spin 1" title="Повернути за годинниковою стрілкою" aria-label="Повернути за годинниковою стрілкою">${TURN(1)}</button>`; spinAt(); }
/** Тримає значки над заводом, поки рухається камера. */
function spinAt() {
	const d = $('spin'), s = playing && spinning >= 0 ? sim.sites[spinning] : null; if (!canSpin(s) || photo.on || view.cab || grand8()) { if (s && !canSpin(s)) spinning = -1; d.hidden = true; return; }
	const [x, z] = midOf(s), p = view.screen(x, sim.ground(x, z) + (s.size > 2 ? 2.1 : 1.5), z); d.hidden = !p; if (!p) return; const w = d.offsetWidth / 2 + 6, X = Math.max(w, Math.min(innerWidth - w, p[0])); d.style.transform = `translate(${X.toFixed(1)}px,${Math.max(64, p[1] - 58).toFixed(1)}px) translate(-50%,-100%)`;
}
/** Завод під курсором. Високі корпуси закривають клітинки за собою, тож дивимося й трохи нижче. */
function siteUnder(x, y) { for (const k of [0, 12, 24, 36]) { const c = view.pick(x, y + k), s = c >= 0 && sim.siteAt[c] >= 0 && sim.sites[sim.siteAt[c]]; if (canSpin(s)) return s.id; if (c >= 0 && (sim.stationAt[c] || sim.haltAt[c] || (sim.siteAt[c] >= 0 && !k))) return -1; } return -1; }
function spinSite(way) {
	const i = spinning, s = sim.sites[i]; if (!canSpin(s)) return; run('turn', [i, way], ok => { if (!ok) return; SFX.build(); if (trades(s)) { const q = sim.looksTo(s); if (!q.main && !q.stop) warn('З цього боку ще немає дороги. Підведіть її, і ворота відкриються тут'); } });
}
/** Лічильник кадрів. */
let frames = 0, meterAt = 0; function meter(now) { frames++; if (now - meterAt < 500) return; const v = Math.round(frames * 1000 / (now - meterAt)); frames = 0; meterAt = now; $('fps').hidden = !prefs.meter || photo.on; $('fps').textContent = v; }
function say5(text) { const d = $('said'); d.textContent = text; d.hidden = false; clearTimeout(say5.t); say5.t = setTimeout(() => { d.hidden = true; }, 2600); }
let pointed = 0, last = performance.now(), ui = 0, saving = 0;
function loop(now) {
	requestAnimationFrame(loop); const cap = view.gfx.fps; if (cap && now - last < 1000 / cap - 3) return;
	if (playing && slot && !document.hidden) slot.spent += Math.min(1, (now - last) / 1000); // час гри на цьому острові
	const dt = Math.min(0.1, (now - last) / 1000); last = now;
	if (T.room) T.room.drive(now); if (playing) { move(dt); if (!T.room && !rewind) { const end = performance.now() + 40; for (let left = dt * speed; left > 1e-5 && performance.now() < end; left -= 0.05) sim.step(Math.min(0.05, left)); } } // повільний комп'ютер: сповільнюється час гри, а не екран else view.yawGoal += dt * 0.045;
	const back5 = playing && T.room ? glide(T.room.glide) : null; view.frame(dt, playing ? pace() : 1); if (back5) for (const [t, k, v] of back5) t[k] = v;
	if (playing && page?.[0] === 'map') drawEye($('map'), view); if (playing) point5(); spinAt(); meter(now, dt);
	if (now > heard) { heard = now + 250; const n = playing ? sim.era?.n ?? 4 : 0; if (n !== sound.era) sound.tune(n); sound.world(document.hidden ? null : surround(sim, view, !playing || pace() > 0)); }
	if (T.room && playing && mouse && now - pointed > 90) { pointed = now; T.room.point(view.spot(...mouse)); }
	if (playing) { drawTags(); ui -= dt; if (ui < 0) { ui = 0.25; draw(); if (performance.now() > warned && $('hint').className) { tint = 1; aim(hover); tint = ''; } } saving -= dt; if (saving < 0) { saving = 10; keep(); push(); } }
}
const leave = () => { keep(); push(true); };
document.addEventListener('visibilitychange', () => { sound.hidden(document.hidden); if (document.hidden) { leave(); if (T.room?.leading) T.room.store(); } }); addEventListener('pagehide', () => { leave(); if (T.room) T.leave(); }); addEventListener('pageshow', e => { if (e.persisted && playing && !slot && !T.room) location.reload(); }); // повернулися кнопкою «Назад», а з кімнати вже вийшли

tune5.apply(); use(new Sim(7)); view.goal.set(32, 0, 32); view.look.set(32, 0, 32); view.dist = view.distGoal = 58; view.pitch = view.pitchGoal = 0.52;
requestAnimationFrame(loop);
await openStore(); openBook();
if (saves()[0] && !giant(saves()[0].info?.opts?.size)) try { use(Sim.open(saves()[0].text)); } catch (e) { console.warn('save is broken', e); tell('save', e?.message, e?.stack); sim.wake(); }
frameIsland(); drawIntro();
drawFlag(); { const k = prefs.lang || guess(); if (k !== 'uk') setLang(k).then(() => { drawFlag(); if (!playing) drawIntro(); }); }
// Після оновлення: повертаємось туди, де були, і розповідаємо, що змінилося
{ let back = {}; try { back = JSON.parse(sessionStorage.getItem('reikograd-back')) || {}; sessionStorage.removeItem('reikograd-back'); } catch { /* немає куди повертатись */ }
	if (back.slot && saves().some(e => e.id === back.slot)) await ACT.load(back.slot); else if (back.room) { T.input('room', back.room); ACT.scene('team'); drawIntro(); }
	const news5 = prefs.told ? since(VERSIONS, prefs.told) : saves().length ? VERSIONS.slice(0, 1) : []; if (!prefs.told || news5.length) { prefs.told = VERSION; keepPrefs(); }
	if (news5.length) inWords(news5, prefs.lang || guess()).then(l => { if ($('update').hidden) showUpdate(l, true); }); }
setInterval(checkSite, 180000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkSite(); });
Object.assign(window, { game: { checkSite, view, get sim() { return sim; }, setTool, get page() { return page; }, get state() { return { playing, speed: pace(), tool }; }, set speed(v) { speed = v; }, T } }); // для перевірок

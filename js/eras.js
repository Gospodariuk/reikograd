// Епохи від четвертої до десятої. Перші три описані в ages.js.
// grow: заводи, що з'являються на острові, коли епоха починається: [вид, біля якого виду, найближче, найдалі].
import { each } from './sim.js';

/** Скільки клітинок мережі прокладено видом від kind; великий острів не перераховуємо, доки час стоїть. */
function laid(s, net, kinds, kind) { const memo = s.laidMemo ||= {}, q = memo[net]; if (q && q[0] === s.time) return q[1]; let n = 0; each(s[kinds], (c, k) => { if (k >= kind && s[net][c]) n++; }); memo[net] = [s.time, n]; return n; }
/** Ціль «привезти n одиниць вантажу c». show: який об'єкт показати на острові. */
export const brought = (c, n, text, show, prize) => ({ text, show, prize, at: s => [s.done[c] || 0, n] });
const best = (l, f) => l.reduce((n, t) => Math.max(n, f(t)), 0), awake = s => s.sites.filter(t => t.kind === 'town' && !t.dead && !s.asleep(t));
/** Ціль «n одиниць транспорту, що підходять під f». */
const ride = (n, f, text, prize) => ({ text, prize, at: s => [f(s).length, n] });
export const MORE = [
	[
		{ text: 'Заробіть 6 000 монет за один рік', prize: 700, at: s => [Math.round(s.year.income), 6000] },
		{ text: 'Перевезіть 5 різних вантажів', prize: 600, at: s => [Object.keys(s.done).filter(c => s.done[c] >= 1).length, 5] },
	],
	[
		{ text: 'Прокладіть 8 різних маршрутів', prize: 1200, at: s => [s.routes.length, 8] },
		{ text: 'Заробіть 25 000 монет за один рік', prize: 2000, at: s => [Math.round(s.year.income), 25000] },
	],
	[
		{ text: 'Розвиньте три міста до третього рівня', prize: 2500, at: s => [awake(s).filter(t => t.level >= 3).length, 3] },
		{ text: 'Нехай їздить 25 одиниць транспорту', prize: 2500, at: s => [s.fleet().length, 25] },
	],
];

export const LATE = [
	{
		name: 'Епоха будівництва', color: '#c9812a', need: 6, text: 'Вапняк, пісок, цемент, скло й бетонні панелі: міста ростуть угору.',
		can: ['Возіть вапняк і вугілля на цементний завод, а пісок на скляний', 'З цементу й сталі робіть панелі: за них міста платять найкраще', 'Купуйте двоповерхові автобуси й тепловоз «Бізон», який тягне 10 вагонів'],
		grow: [['quarry', 'town', 10, 22], ['sandpit', 'quarry', 9, 22], ['cementworks', 'quarry', 8, 18], ['glassworks', 'sandpit', 8, 18], ['panelworks', 'cementworks', 8, 20]],
		goals: [
			brought('stone', 150, 'Привезіть 150 вапняку на цементний завод', 'quarry', 2500), brought('sand', 150, 'Привезіть 150 піску на скляний завод', 'sandpit', 2500),
			brought('cement', 140, 'Привезіть 140 цементу', 'cementworks', 3000), brought('glass', 120, 'Привезіть 120 скла', 'glassworks', 3000), brought('panels', 120, 'Привезіть до міст 120 панелей', 'panelworks', 4500),
			ride(1, s => s.trains.filter(t => t.cars.length >= 8), 'Пустіть потяг із 8 вагонів', 2000), { text: 'Покращіть виробництва 10 разів', prize: 3000, at: s => [s.sites.reduce((n, t) => n + (t.up && !t.dead ? t.up.speed + t.up.store + t.up.quality : 0), 0), 10] },
			{ text: 'Виростіть місто з 40 осель', prize: 3500, at: s => [best(awake(s), t => t.houses), 40] }, { text: 'Заробіть 50 000 монет за один рік', prize: 4000, at: s => [Math.round(s.year.income), 50000] },
		],
	},
	{
		name: 'Епоха хімії', color: '#1fa58a', need: 6, text: 'Природний газ, добрива, пластик і ліки.',
		can: ['Возіть газ на завод добрив, а добрива на ферми: зерна стане вдвічі більше', 'З нафти й газу робіть пластик, а з пластику й скла ліки', 'Газовоз «Касатка» і великі літаки «Журавель» та «Гриф» беруть одразу багато'],
		grow: [['gaswell', 'oilwell', 9, 26], ['fertworks', 'gaswell', 8, 18], ['plasticworks', 'gaswell', 8, 20], ['medworks', 'plasticworks', 8, 20]],
		goals: [
			brought('gas', 200, 'Привезіть 200 газу', 'gaswell', 3000), brought('fert', 120, 'Привезіть на ферми 120 добрив', 'fertworks', 3500), brought('plastic', 140, 'Привезіть 140 пластику', 'plasticworks', 3500), brought('meds', 120, 'Привезіть до міст 120 ліків', 'medworks', 6000),
			brought('food', 500, 'Привезіть до міст 500 хліба за всю гру', 'bakery', 3000), ride(3, s => s.planes, 'Нехай літають 3 літаки', 3500), ride(2, s => s.ships, 'Нехай плавають 2 кораблі', 3000),
			{ text: 'Допоможіть містам 10 разів: пожежі, крадіжки, хвороби', prize: 3500, at: s => [s.helped, 10] }, { text: 'Перевезіть усього 15 000 одиниць вантажу', prize: 4500, at: s => [s.total, 15000] },
		],
	},
	{
		name: 'Епоха автомобілів', color: '#d9433f', need: 6, text: 'Каучук, шини, двигуни та автозавод. І автостради, щоб було де їздити.',
		can: ['Возіть каучук на шинний завод, а сталь і алюміній на моторний', 'Автозавод збирає автомобілі з шин, двигунів і скла', 'Прокладайте автостради: на них машини їздять ще швидше'],
		grow: [['plantation', 'town', 10, 26], ['tyreworks', 'plantation', 8, 18], ['motorworks', 'steelworks', 8, 22], ['autoworks', 'motorworks', 8, 20]],
		goals: [
			brought('rubber', 180, 'Привезіть 180 каучуку на шинний завод', 'plantation', 3500), brought('tyres', 140, 'Привезіть 140 шин на автозавод', 'tyreworks', 4000), brought('motors', 140, 'Привезіть 140 двигунів', 'motorworks', 4500), brought('autos', 120, 'Привезіть до міст 120 автомобілів', 'autoworks', 8000),
			{ text: 'Прокладіть 30 клітинок автостради', prize: 3500, at: s => [laid(s, 'road', 'roadKind', 3), 30] }, ride(20, s => s.cars, 'Нехай їздять 20 машин і автобусів', 4500),
			{ text: 'Розвиньте три міста до п\'ятого рівня', prize: 6000, at: s => [awake(s).filter(t => t.level >= 5).length, 3] }, { text: 'Розширте депо до найбільшого', prize: 3000, at: s => [best([...s.depots, ...s.sheds], q => q.lvl || 0), 3] }, { text: 'Заробіть 100 000 монет за один рік', prize: 7000, at: s => [Math.round(s.year.income), 100000] },
		],
	},
	{
		name: 'Епоха електроніки', color: '#2b8fb8', need: 6, text: 'Кварц, мікросхеми, комп\'ютери й роботи.',
		can: ['З кварцу й мідної руди робіть мікросхеми: заводу потрібен струм', 'З мікросхем і пластику виходять комп\'ютери, з мікросхем і двигунів роботи', 'Везіть роботів у шахти й кар\'єри: там видобуватимуть удвічі більше'],
		grow: [['quartzmine', 'town', 10, 26], ['chipworks', 'quartzmine', 8, 18], ['pcworks', 'chipworks', 8, 20], ['robotworks', 'chipworks', 8, 22]],
		goals: [
			brought('quartz', 200, 'Привезіть 200 кварцу', 'quartzmine', 4500), brought('chips', 160, 'Привезіть 160 мікросхем', 'chipworks', 6000), brought('computers', 120, 'Привезіть до міст 120 комп\'ютерів', 'pcworks', 9000), brought('robots', 100, 'Привезіть 100 роботів', 'robotworks', 10000),
			{ text: 'Нехай роботи працюють у двох шахтах', show: 'robotworks', prize: 6000, at: s => [s.sites.filter(t => t.kind !== 'farm' && t.kind !== 'plantation' && t.fed > 0).length, 2] }, { text: 'Під\'єднайте до струму 10 заводів', prize: 5000, at: s => [s.sites.filter(t => t.kind !== 'town' && t.volt > 0).length, 10] },
			{ text: 'Прокладіть 30 клітинок високошвидкісної колії', prize: 5000, at: s => [laid(s, 'rail', 'railKind', 3), 30] }, ride(40, s => s.fleet(), 'Нехай їздить 40 одиниць транспорту', 6000), { text: 'Перевезіть усього 40 000 одиниць вантажу', prize: 8000, at: s => [s.total, 40000] },
		],
	},
	{
		name: 'Епоха атома', color: '#5a9e2f', need: 6, text: 'Уранова руда, ядерне паливо, атомні електростанції й томографи.',
		can: ['Збагачуйте уранову руду й везіть ядерне паливо на атомну електростанцію', 'Одна атомна станція дає струму більше, ніж три звичайні', 'Томографи з мікросхем і ядерного палива дуже потрібні міським лікарням'],
		grow: [['uraniummine', 'town', 12, 28], ['enricher', 'uraniummine', 8, 18], ['atomplant', 'enricher', 10, 22], ['scanworks', 'chipworks', 8, 22]],
		goals: [
			brought('uranium', 200, 'Привезіть 200 уранової руди', 'uraniummine', 6000), brought('atomfuel', 140, 'Привезіть 140 ядерного палива', 'enricher', 8000), brought('scanners', 100, 'Привезіть до міст 100 томографів', 'scanworks', 12000),
			{ text: 'Увімкніть у мережу атомну електростанцію', show: 'atomplant', prize: 8000, at: s => [s.current.nets.some(n => n.sites.length > 1 && n.sites.some(i => s.sites[i].kind === 'atomplant' && s.sites[i].charge > 0)) ? 1 : 0, 1] }, { text: 'Проведіть струм до шести міст', prize: 8000, at: s => [s.sites.filter(t => t.kind === 'town' && t.volt > 0).length, 6] },
			brought('pax', 5000, 'Перевезіть 5 000 пасажирів за всю гру', 'town', 7000), ride(1, s => s.planes.filter(t => t.plane === 6 || t.plane === 7), 'Купіть «Стрілу» або «Титан»', 6000), ride(8, s => s.trains.filter(t => t.model >= 5), 'Нехай їздять 8 сучасних потягів', 7000), { text: 'Заробіть 250 000 монет за один рік', prize: 12000, at: s => [Math.round(s.year.income), 250000] },
		],
	},
	{
		name: 'Епоха чистої енергії', color: '#12a36b', need: 6, text: 'Літій, акумулятори, електромобілі, сонячні панелі та вітряки.',
		can: ['Вітрові електростанції дають струм без палива: досить провести лінію', 'З літію й мідної руди робіть акумулятори, а з них і двигунів електромобілі', 'З кварцу й скла виходять сонячні панелі для міст'],
		grow: [['lithiummine', 'town', 12, 28], ['batteryworks', 'lithiummine', 8, 18], ['ecarworks', 'batteryworks', 8, 22], ['solarworks', 'glassworks', 8, 22], ['windfarm', 'town', 9, 22]],
		goals: [
			brought('lithium', 220, 'Привезіть 220 літію', 'lithiummine', 8000), brought('battery', 160, 'Привезіть 160 акумуляторів', 'batteryworks', 10000), brought('ecar', 120, 'Привезіть до міст 120 електромобілів', 'ecarworks', 15000), brought('solar', 140, 'Привезіть 140 сонячних панелей', 'solarworks', 11000),
			{ text: 'Під\'єднайте вітрову електростанцію', show: 'windfarm', prize: 8000, at: s => [s.current.nets.some(n => n.sites.length > 1 && n.sites.some(i => s.sites[i].kind === 'windfarm')) ? 1 : 0, 1] }, ride(10, s => s.fleet().filter(t => { const [all, k] = s.models(t); return all[t[k]].gas === 'струм'; }), 'Нехай їздять 10 електричних потягів і машин', 9000),
			{ text: 'Розвиньте п\'ять міст до п\'ятого рівня', prize: 12000, at: s => [awake(s).filter(t => t.level >= 5).length, 5] }, { text: 'Прокладіть 25 різних маршрутів', prize: 9000, at: s => [s.routes.length, 25] }, { text: 'Перевезіть усього 100 000 одиниць вантажу', prize: 15000, at: s => [s.total, 100000] },
		],
	},
	{
		name: 'Епоха космосу', color: '#4b45a8', need: 6, text: 'Титан, космічні сплави, супутники й космодром, що возить камені з Місяця.',
		can: ['Робіть сплави з титану й алюмінію, а супутники з мікросхем і сонячних панелей', 'Везіть сплави, супутники й пальне на космодром: ракета повернеться з місячним камінням', 'Місячне каміння найдорожчий вантаж у грі: його чекають міста', 'Прокладайте магнітні колії для експреса «Комета»'],
		grow: [['titanmine', 'town', 12, 28], ['alloyworks', 'titanmine', 8, 18], ['satworks', 'solarworks', 8, 24], ['spaceport', 'alloyworks', 10, 26]],
		goals: [
			brought('titan', 240, 'Привезіть 240 титанової руди', 'titanmine', 10000), brought('alloy', 180, 'Привезіть 180 космічних сплавів', 'alloyworks', 14000), brought('sats', 120, 'Привезіть на космодром 120 супутників', 'satworks', 16000), brought('moon', 60, 'Привезіть до міст 60 місячного каміння', 'spaceport', 25000), brought('moon', 300, 'Привезіть до міст 300 місячного каміння', 'spaceport', 50000),
			ride(1, s => s.trains.filter(t => t.model === 11), 'Пустіть експрес «Комета»', 15000), ride(1, s => s.planes.filter(t => t.plane > 7), 'Запустіть космоплан', 15000), { text: 'Перевезіть 40 різних вантажів', prize: 30000, at: s => [Object.keys(s.done).filter(c => s.done[c] >= 1).length, 40] }, { text: 'Заробіть 1 000 000 монет за один рік', prize: 50000, at: s => [Math.round(s.year.income), 1000000] },
		],
	},
];

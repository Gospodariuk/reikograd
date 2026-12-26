// Епохи: у кожної свої цілі, транспорт, заводи й рецепти. Методи додаються до класу Sim у кінці sim.js.
// Щоб додати епоху: новий запис у кінці ERAS, а нові моделі, заводи, колії й дороги отримують поле age з її номером (рахуємо від нуля).
import { N, SITES, RAILS, ROADS, LOCOS, CARS, SHIPS, PLANES, CARGO, id } from './sim.js';

const brought = (c, n, text, show, prize) => ({ text, show, prize, at: s => [s.done[c] || 0, n] });
const upgraded = s => s.sites.reduce((n, t) => n + (t.up && !t.dead ? t.up.speed + t.up.store + t.up.quality : 0), 0);
const homes = s => s.sites.reduce((n, t) => Math.max(n, t.houses && !s.asleep(t) ? t.houses : 0), 0);
export const ERAS = [
	{
		name: 'Епоха пари', color: '#c0573f', need: 6, text: 'Паровози, перші вантажівки, вугілля, дерево й хліб.',
		can: ['Прокладайте колії та дороги, будуйте станції, зупинки й порти', 'Возіть вугілля на електростанцію, дерево на тартак, зерно на хлібозавод', 'Дошки, хліб і пасажирів везіть до міст: від цього вони ростуть', 'Покращуйте виробництва й станції та розширюйте депо'],
		start: ['Натисніть на вугільну шахту: стрілки покажуть найближчу електростанцію', 'Поставте станції біля них обох і з\'єднайте колією', 'Поставте депо біля колії, купіть потяг і виберіть обидві станції'], goals: [
			brought('coal', 80, 'Привезіть 80 вугілля на електростанцію', 'coalmine', 400),
			brought('planks', 60, 'Привезіть до міст 60 дощок', 'sawmill', 500),
			brought('food', 60, 'Привезіть до міст 60 хліба', 'bakery', 500),
			brought('pax', 120, 'Перевезіть 120 пасажирів', 'town', 500),
			{ text: 'Збудуйте 6 станцій, зупинок або портів', prize: 400, at: s => [s.stations.length + s.halts.length, 6] },
			{ text: 'Нехай їздить 6 потягів, машин або кораблів', prize: 500, at: s => [s.fleet().length, 6] },
			{ text: 'Покращіть виробництва тричі', prize: 400, at: s => [upgraded(s), 3] },
			{ text: 'Виростіть місто з 16 осель', prize: 600, at: s => [homes(s), 16] },
		],
	},
	{
		name: 'Епоха нафти й сталі', color: '#2f7fd1', need: 6, text: 'Тепловози, літаки, асфальт, нафта, пальне, сталь, іграшки й меблі.',
		can: ['Возіть нафту на нафтопереробний завод, а пальне до міст або на електростанцію', 'Плавте сталь із руди та вугілля, робіть іграшки й меблі', 'Будуйте аеропорти: літакам не заважають ні гори, ні море', 'Прокладайте швидкісні колії й асфальт, міняйте паровози на тепловози'], goals: [
			brought('oil', 120, 'Привезіть 120 нафти на нафтопереробний завод', 'oilwell', 900),
			brought('fuel', 100, 'Привезіть 100 пального до міст або електростанції', 'refinery', 1200),
			brought('steel', 100, 'Виплавте й привезіть 100 сталі', 'steelworks', 1200),
			brought('furniture', 80, 'Привезіть до міст 80 меблів', 'furniture', 1200),
			brought('toys', 80, 'Привезіть до міст 80 іграшок', 'toyfactory', 1500),
			{ text: 'Збудуйте в містах пожежну частину, поліцію й лікарню', prize: 1000, at: s => [new Set(s.units.map(u => u.kind)).size, 3] },
			{ text: 'Пустіть корабель або літак', prize: 1000, at: s => [s.ships.length + s.planes.length, 1] },
			{ text: 'Нехай їздить 16 одиниць транспорту', prize: 1200, at: s => [s.fleet().length, 16] },
		],
	},
	{
		name: 'Епоха електрики', color: '#8a5cf0', need: 6, text: 'Лінії струму, електровози, кабель, алюміній і техніка.',
		can: ['Проведіть лінії струму від електростанції до міст і заводів', 'Прокладіть колії з дротами: ними їздять електровози', 'Возіть мідну руду на кабельний завод, боксити на алюмінієвий', 'З кабелю й алюмінію робіть техніку: це найдорожчий вантаж для міст'], goals: [
			{ text: 'Проведіть струм до двох міст', show: 'power', prize: 2000, at: s => [s.sites.filter(t => t.kind === 'town' && t.volt > 0).length, 2] },
			{ text: 'Під\'єднайте до струму 3 заводи', prize: 2000, at: s => [s.sites.filter(t => t.kind !== 'town' && t.volt > 0).length, 3] },
			brought('cable', 120, 'Привезіть 120 кабелю на завод техніки', 'cableworks', 2000),
			brought('alu', 120, 'Привезіть 120 алюмінію на завод техніки', 'smelter', 2500),
			brought('tech', 100, 'Привезіть до міст 100 техніки', 'techworks', 4000),
			{ text: 'Пустіть електровоз', prize: 1500, at: s => [s.trains.some(t => s.wires(t)) ? 1 : 0, 1] },
			{ text: 'Розвиньте велике місто: п\'ятий рівень', prize: 3000, at: s => [s.sites.reduce((n, t) => Math.max(n, t.kind === 'town' && !s.asleep(t) ? t.level : 0), 0), 5] },
			{ text: 'Перевезіть усього 6 000 одиниць вантажу', prize: 3000, at: s => [s.total, 6000] },
		],
	},
];

export const ageMethods = {
	/** Чи відкрито модель транспорту, колію або дорогу: в епохах за епохою, інакше за перевезеним вантажем. */
	opened(l) { return this.era ? (l.age || 0) <= this.era.n : this.total >= (l.need || 0); },
	/** Майбутні заводи не показуємо: до своєї епохи об'єкт прихований (veil) і не займає місця. */
	hide(s) { for (const c of s.cells) this.siteAt[c] = -1; s.cells = []; s.veil = true; },
	hideLater() { if (this.era && !this.free) for (const s of this.sites) if (this.shut(s)) this.hide(s); },
	/** Чи стане об'єкт розміром size лівим верхнім кутом у клітинку x, z. */
	fits(x, z, size) {
		let min = 9, max = -9; if (x < 4 || z < 4 || x + size > N - 4 || z + size > N - 4) return false;
		for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) { const c = id(x + a, z + b), h = this.H[c]; if (this.busy(c) || this.stationAt[c] || this.shedAt[c] || this.poles.has(c) || h < 0.25) return false; if (h < min) min = h; if (h > max) max = h; }
		return max - min <= 0.6;
	},
	/** Ставить прихований об'єкт: на його місце, а коли там уже щось збудовано, то якнайближче. */
	reveal(s) {
		const n = s.size, roomy = (x, z) => { if (!this.fits(x, z, n)) return false; for (let b = -1; b <= n; b++) for (let a = -1; a <= n; a++) if (this.busy(id(x + a, z + b))) return false; return true; };
		let at = this.fits(s.x, s.z, n) ? [s.x, s.z] : null;
		for (const good of [roomy, (x, z) => this.fits(x, z, n)]) for (let r = 1; r < N && !at; r++) for (let b = -r; b <= r && !at; b++) for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : 2 * r) if (good(s.x + a, s.z + b)) { at = [s.x + a, s.z + b]; break; }
		delete s.veil; if (!at) { this.vanish(s); return false; }
		if (at[0] !== s.x || at[1] !== s.z) { [s.x, s.z] = at; s.moved = true; } let sum = 0; const cells = []; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const c = id(s.x + a, s.z + b); cells.push(c); sum += this.H[c]; }
		const level = Math.round(sum / cells.length * 100) / 100; if (cells.some(c => Math.abs(this.H[c] - level) > 0.03)) for (const c of cells) this.H[c] = level;
		for (const c of cells) this.claim(s, c); return true;
	},
	/** Почалася нова епоха: її заводи з'являються на острові. */
	revealAll() { const out = []; for (const s of this.sites) if (s.veil && !this.shut(s) && this.reveal(s)) out.push(s); if (out.length) this.listen('rise', out); return out; },
	/** Для збереження: які майбутні заводи все ж показано (острови до версії 4.2) і які стали не на своє місце. */
	saveVeil() { if (!this.era || this.free) return {}; return { shown: this.sites.filter(s => !s.dead && !s.veil && this.shut(s)).map(s => s.id), moved: this.sites.filter(s => s.moved && !s.dead).flatMap(s => [s.id, s.x, s.z]) }; },
	loadVeil(d) {
		if (!this.era || this.free) return; const gone = new Set(d.sites.flatMap((q, i) => (q.dead ? [q.n ?? i] : []))), shown = d.shown && new Set(d.shown), moved = d.moved || [];
		for (let i = 0; i < moved.length; i += 3) { const s = this.sites[moved[i]]; s.x = moved[i + 1]; s.z = moved[i + 2]; s.moved = true; }
		for (const s of this.sites) if (s.veil && (!shown || !this.shut(s) || shown.has(s.id))) { delete s.veil; if (gone.has(s.id)) continue; for (let b = 0; b < s.size; b++) for (let a = 0; a < s.size; a++) this.claim(s, id(s.x + a, s.z + b)); }
	},
	/** Старий острів: ховаємо майбутні заводи, крім тих, біля яких уже є станція чи дроти. */
	hideOld(d) {
		if (!this.era || this.free || d.shown) return; const used = new Set(); for (const st of [...this.stations, ...this.halts]) for (const s of this.serves(st)) used.add(s.id); for (const c of this.poles.keys()) for (const i of this.wired5(c)) used.add(i);
		for (const s of this.sites) if (!s.dead && this.shut(s) && !used.has(s.id)) this.hide(s);
	},
	/** Чи ще не працює об'єкт, бо його епоха попереду. */
	shut(s) { return !!this.era && (SITES[s.kind].age || 0) > this.era.n; },
	/** Чи приймає об'єкт цей вантаж. */
	takes(s, c) { return SITES[s.kind].take.includes(c) && !this.shut(s); },
	/** Чи буває такий вантаж на цьому острові. */
	trades(c) { return this.modern || !CARGO[c].mod; },
	/** Номер епохи, без якої команда ще недоступна, або 0. */
	early(name, a) {
		if (!this.era) return 0; const rail = k => RAILS[k]?.age || 0, road = k => ROADS[k]?.age || 0;
		const n = name === 'rail' ? rail(a[2]) : name === 'station' ? rail(a[3]) : name === 'road' || name === 'halt' || name === 'dock' ? road(a[2]) : name === 'lift' ? (this.stop(a[0][0])?.tracks ? rail(a[1]) : road(a[1])) : name === 'airport' ? 1 : name === 'line' ? 2 : 0;
		return n > this.era.n ? n : 0;
	},
	/** Стан цілі епохи: [зроблено, треба]. Перевезене гравцями з різними касами додається. */
	tally(g) { if (!this.team?.own) return g.at(this); const was = this.purse; this.purse = this.pooled(); const out = g.at(this); this.purse = was; return out; },
	award(sum) { const t = this.team; if (!t?.own) { this.earn(sum, 'prize'); return; } t.players.forEach((q, p) => { if (q) { this.seat(p); this.earn(sum, 'prize'); } }); this.unseat(); },
	/** Двічі на секунду перевіряє цілі епохи; коли виконано досить, відкриває наступну. */
	stepEra(dt) {
		const e = this.era; if (this.free || Math.floor(this.time * 2) === Math.floor((this.time - dt) * 2)) return; const now = ERAS[e.n];
		now.goals.forEach((g, i) => { if (e.done.includes(i)) return; const [a, b] = this.tally(g); if (a >= b) { e.done.push(i); this.award(g.prize); this.listen('goal', g); } });
		if (e.done.length >= now.need && e.n + 1 < ERAS.length) { e.n++; e.done = []; this.award(1500 * e.n); this.current.dirty = true; const fresh = this.revealAll(); this.listen('era', { n: e.n, fresh }); }
	},
	/** Що нового в епосі n: {ride, sites, ways}. */
	novelty(n) { const pick = l => l.filter(k => (k.age || 0) === n); return { ride: [...pick(LOCOS), ...pick(CARS), ...pick(SHIPS), ...pick(PLANES)], sites: Object.keys(SITES).filter(k => (SITES[k].age || 0) === n), ways: [...pick(RAILS), ...pick(ROADS)] }; },
};

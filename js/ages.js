// Епохи: у кожної свої цілі, транспорт, заводи й рецепти. Методи додаються до класу Sim у кінці sim.js.
// Щоб додати епоху: новий запис у кінці ERAS, а нові моделі, заводи, колії й дороги отримують поле age з її номером (рахуємо від нуля).
import { N, SITES, SIZES, RAILS, ROADS, LOCOS, CARS, SHIPS, PLANES, CARGO, DX, DZ, DECK, id, cx, cz, mid, random } from './sim.js';
import { LATE, MORE, brought } from './eras.js';
import { Exact } from './exact.js';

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
	...LATE,
];
/** Як починається нова епоха: сама, кнопкою або за монети й вантажі. Перше звичайне. */
export const NEXT = ['auto', 'hand', 'buy'];
/** Ціна наступної епохи, коли їх купують: монети й скільки якого вантажу привезти, доки триває теперішня. */
export const TOLL = [
	[3000, { coal: 150, planks: 120, pax: 200 }], [8000, { fuel: 180, steel: 160, toys: 120 }], [14000, { cable: 180, alu: 180, tech: 150 }], [20000, { cement: 220, glass: 180, panels: 170 }], [28000, { gas: 280, plastic: 200, meds: 150 }],
	[38000, { tyres: 200, motors: 200, autos: 160 }], [50000, { chips: 220, computers: 170, robots: 130 }], [65000, { uranium: 260, atomfuel: 190, scanners: 140 }], [85000, { battery: 220, ecar: 170, solar: 150 }],
];
MORE.forEach((l, i) => ERAS[i].goals.push(...l));

/** Чи береться завод такого виду за вантаж c: як за сировину або як за те, що прискорює роботу. */
export const wants = (kind, c) => SITES[kind].take.includes(c) || SITES[kind].boost === c;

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
	/** Клітинки, до яких можна дістатися колією чи мостом від першого міста: нові заводи ставимо лише там. Великий острів цілком не обходимо. */
	mainland() {
		if (this.vast) return null; const h = c => Math.max(DECK, this.H[c]), home = this.sites.find(s => s.kind === 'town' && s.cells.length) || this.sites.find(s => s.cells.length); if (!home) return null;
		const seen = new Uint8Array(N * N), todo = [home.cells[0]]; seen[todo[0]] = 1;
		while (todo.length) { const c = todo.pop(), x = cx(c), z = cz(c); for (let d = 0; d < 4; d++) { const u = x + DX[d], v = z + DZ[d], e = id(u, v); if (u > 1 && v > 1 && u < N - 2 && v < N - 2 && !seen[e] && Math.abs(h(c) - h(e)) <= 0.45) { seen[e] = 1; todo.push(e); } } }
		return seen;
	},
	/** Ставить на острів заводи епохи n (їх не було під час створення острова): набір поруч із гравцем, а на великих островах ще й біля інших міст. */
	spawnAge(n) {
		const plan = ERAS[n].grow, out = []; if (!plan) return out; const rnd = random(this.seed * 31 + 5000 + n * 977), land = this.mainland(), st = this.stations[0] || this.halts[0], towns = this.sites.filter(s => s.kind === 'town' && !s.dead);
		const hub = st ? { x: cx(mid(st)), z: cz(mid(st)) } : this.sites[0], sets = this.vast ? Math.max(1, Math.min(80, Math.round(towns.length / 10))) : SIZES[this.opts.size] > 90 ? 2 : 1;
		const room = (x, z, size, gap, rough, low = 0.25) => {
			if (x < 5 || z < 5 || x + size > N - 5 || z + size > N - 5) return false; let min = 9, max = -9;
			for (let b = -gap; b < size + gap; b++) for (let a = -gap; a < size + gap; a++) {
				const c = id(x + a, z + b), own = a >= 0 && b >= 0 && a < size && b < size; if (this.busy(c) || this.stationAt[c] || this.haltAt[c] || this.shedAt[c] || this.depotAt[c]) return false; if (!own) continue;
				if (this.poles.has(c) || (land && !land[c]) || this.H[c] < low) return false; min = Math.min(min, this.H[c]); max = Math.max(max, this.H[c]);
			}
			return max - min <= rough;
		};
		const spot = (o, lo, hi, size) => {
			for (let i = 0; i < 160; i++) { const a = rnd() * 6.283, d = (lo + (hi - lo) * rnd()) * (1 + i / 160), x = Math.round(o.x + Exact.cos(a) * d), z = Math.round(o.z + Exact.sin(a) * d); if (room(x, z, size, i < 110 ? 2 : 1, 0.4 + i / 400)) return [x, z]; }
			for (const [gap, rough, low] of [[1, 0.8, 0.25], [0, 1.2, 0.25], [0, 3, 0.05]]) for (let r = lo; r < Math.min(N, 90); r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : 2 * r) if (room(o.x + a, o.z + b, size, gap, rough, low)) return [o.x + a, o.z + b];
			return null;
		};
		for (let k = 0; k < sets; k++) {
			const o = k ? towns[rnd() * towns.length | 0] : hub, mine = {}; if (!o) break;
			for (const [kind, by, lo, hi] of plan) {
				let near = mine[by]; if (!near) { let far = this.vast ? 90 * 90 : 1e9; near = o; for (const s of this.sites) if (s.kind === by && !s.dead && !s.veil) { const d = (s.x - o.x) * (s.x - o.x) + (s.z - o.z) * (s.z - o.z); if (d < far) { far = d; near = s; } } }
				const at = spot(near, lo, hi, SITES[kind].size); if (!at) continue; const s = this.raise(kind, at[0], at[1]); let sum = 0; for (const c of s.cells) sum += this.H[c]; const level = Math.round(sum / s.cells.length * 100) / 100; for (const c of s.cells) this.H[c] = level;
				for (const c in SITES[kind].make) if (this.vast) s.stock[c] = Math.round(this.capacity(s) / 2); mine[kind] = s; out.push(s);
			}
		}
		return out;
	},
	/** Додає об'єкт у кінець списку, щоб номери решти не змінилися. */
	raise(kind, x, z, dead) {
		const k = SITES[kind], same = this.sites.reduce((n, s) => n + (s.kind === kind), 0), s = { id: this.sites.length, kind, x, z, size: k.size, name: k.name + (same ? ' ' + (same + 1) : ''), stock: {}, level: 1, taken: 0, cells: [], up: { speed: 0, store: 0, quality: 0 } };
		this.sites.push(s); if (!dead) for (let b = 0; b < k.size; b++) for (let a = 0; a < k.size; a++) this.claim(s, id(x + a, z + b)); return s;
	},
	/** Творчий режим: заводи всіх епох одразу. */
	spawnAll() { for (let n = 0; n < ERAS.length; n++) this.spawnAge(n); },
	/** Для збереження: заводи, що з'явилися вже під час гри. */
	saveGrown() { return this.sites.length > this.born ? { grown: this.sites.slice(this.born).map(s => [s.kind, s.x, s.z]) } : {}; },
	loadGrown(d) {
		const gone = new Set(d.sites.flatMap((q, i) => (q.dead ? [q.n ?? i] : []))), shown = this.free && this.era?.pick && new Set(d.shown);
		for (const [kind, x, z] of d.grown || []) { const i = this.sites.length, veil = shown && this.shut({ kind }) && !shown.has(i) && !gone.has(i), s = this.raise(kind, x, z, veil || gone.has(i)); if (veil) s.veil = true; }
	},
	/** Творчий режим: переходить в епоху n, наче острів дожив до неї. n поза списком: знову всі епохи разом. Заводи пізніших епох ховаються, крім тих, біля яких уже є станція чи дроти. */
	setAge(n) {
		const e = this.era; if (!this.free || !e || !Number.isInteger(n)) return false; const pick = n >= 0 && n < ERAS.length; if (pick ? e.pick && e.n === n : !e.pick) return false;
		e.n = pick ? n : ERAS.length - 1; if (pick) e.pick = 1; else delete e.pick; const used = this.usedSites();
		for (const s of this.sites) if (!s.dead) { if (s.veil) { if (!this.shut(s)) this.reveal(s); } else if (this.shut(s) && !used.has(s.id)) this.hide(s); }
		this.current.dirty = true; this.listen('age', { n, pick }); return true;
	},
	/** Почалася нова епоха: її заводи з'являються на острові. */
	revealAll() { const out = this.spawnAge(this.era.n); for (const s of this.sites) if (s.veil && !this.shut(s) && this.reveal(s)) out.push(s); if (out.length) this.listen('rise', out); return out; },
	/** Для збереження: які майбутні заводи все ж показано (острови до версії 4.2) і які стали не на своє місце. */
	saveVeil() {
		if (!this.era) return {}; if (this.free) { const moved = this.sites.filter(s => s.moved && !s.dead && s.id < this.born).flatMap(s => [s.id, s.x, s.z]); return { shown: this.era.pick ? this.sites.filter(s => !s.dead && !s.veil && this.shut(s)).map(s => s.id) : undefined, moved: moved.length ? moved : undefined }; }
		return { shown: this.sites.filter(s => !s.dead && !s.veil && this.shut(s)).map(s => s.id), moved: this.sites.filter(s => s.moved && !s.dead).flatMap(s => [s.id, s.x, s.z]) };
	},
	loadVeil(d) {
		if (!this.era || (this.free && !this.era.pick && !d.moved)) return; if (this.free) { const m = new Set((d.moved || []).filter((v, i) => i % 3 === 0)); for (const s of this.sites) if (m.has(s.id) || (this.era.pick && this.shut(s))) this.hide(s); }
		const gone = new Set(d.sites.flatMap((q, i) => (q.dead ? [q.n ?? i] : []))), shown = d.shown && new Set(d.shown), moved = d.moved || [];
		for (let i = 0; i < moved.length; i += 3) { const s = this.sites[moved[i]]; s.x = moved[i + 1]; s.z = moved[i + 2]; s.moved = true; }
		for (const s of this.sites) if (s.veil && (!shown || !this.shut(s) || shown.has(s.id))) { delete s.veil; if (gone.has(s.id)) continue; for (let b = 0; b < s.size; b++) for (let a = 0; a < s.size; a++) this.claim(s, id(s.x + a, s.z + b)); }
	},
	/** Номери об'єктів, біля яких уже є станція чи дроти. */
	usedSites() { const used = new Set(); for (const st of [...this.stations, ...this.halts]) for (const s of this.serves(st)) used.add(s.id); for (const c of this.poles.keys()) for (const i of this.wired5(c)) used.add(i); return used; },
	/** Старий острів: ховаємо майбутні заводи, крім тих, біля яких уже є станція чи дроти. */
	hideOld(d) {
		if (!this.era || this.free || d.shown) return; const used = this.usedSites();
		for (const s of this.sites) if (!s.dead && this.shut(s) && !used.has(s.id)) this.hide(s);
	},
	/** Чи ще не працює об'єкт, бо його епоха попереду. */
	shut(s) { return !!this.era && (SITES[s.kind].age || 0) > this.era.n; },
	/** Чи приймає об'єкт цей вантаж. */
	takes(s, c) { return wants(s.kind, c) && !this.shut(s); },
	/** Чи буває такий вантаж на цьому острові. */
	trades(c) { return this.modern || !CARGO[c].mod; },
	/** Номер епохи, без якої команда ще недоступна, або 0. */
	early(name, a) {
		if (!this.era) return 0; const rail = k => RAILS[k]?.age || 0, road = k => ROADS[k]?.age || 0;
		const n = name === 'rail' ? rail(a[2]) : name === 'station' ? rail(a[3]) : name === 'road' || name === 'halt' || name === 'dock' || name === 'street' ? road(a[2]) : name === 'lift' ? (this.stop(a[0][0])?.tracks ? rail(a[1]) : road(a[1])) : name === 'airport' ? 1 : name === 'line' ? 2 : 0;
		return n > this.era.n ? n : 0;
	},
	/** Стан цілі епохи: [зроблено, треба]. Перевезене гравцями з різними касами додається. */
	tally(g) { if (!this.team?.own) return g.at(this); const was = this.purse; this.purse = this.pooled(); const out = g.at(this); this.purse = was; return out; },
	award(sum) { sum = this.prizeOf(sum); const t = this.team; if (!t?.own) { this.earn(sum, 'prize'); return; } t.players.forEach((q, p) => { if (q) { this.seat(p); this.earn(sum, 'prize'); } }); this.unseat(); },
	/** Двічі на секунду перевіряє цілі епохи; коли виконано досить, відкриває наступну. */
	stepEra(dt) {
		const e = this.era; if (this.free || Math.floor(this.time * 2) === Math.floor((this.time - dt) * 2)) return; const now = ERAS[e.n];
		now.goals.forEach((g, i) => { if (e.done.includes(i)) return; const [a, b] = this.tally(g); if (a >= b) { e.done.push(i); this.award(g.prize); for (const d of this.crew()) d.goals = (d.goals || 0) + 1; this.listen('goal', g); } });
		if (this.opts.next === 'auto' && this.ripe()) this.nextEra(true);
	},
	/** Чи можна переходити далі: виконано досить цілей або, якщо епохи купують, привезено всі вантажі. Монети перевіряє advance. */
	ripe() {
		const e = this.era; if (!e || this.free || e.n + 1 >= ERAS.length) return false;
		return this.opts.next === 'buy' ? Object.entries(TOLL[e.n][1]).every(([c, n]) => (e.fund?.[c] || 0) >= n) : e.done.length >= ERAS[e.n].need;
	},
	/** Відкладає привезений вантаж на купівлю епохи. */
	fund(c, n) { const e = this.era, max = e && this.opts.next === 'buy' && !this.free && TOLL[e.n]?.[1][c]; if (max) { e.fund ||= {}; e.fund[c] = Math.min(max, (e.fund[c] || 0) + n); } },
	/** Гравець сам починає нову епоху; якщо епохи купують, платить він же. */
	advance() {
		if (this.opts.next === 'auto' || !this.ripe()) return false; const buy = this.opts.next === 'buy';
		if (buy && !this.pay(TOLL[this.era.n][0], 'build')) return false; const p = this.now, by = this.by; this.nextEra(!buy); if (this.team) { this.by = by; this.seat(p); } return true;
	},
	/** Починає наступну епоху. prize: чи дати нагороду (за куплену її немає). */
	nextEra(prize) {
		const e = this.era; e.n++; e.done = []; delete e.fund; for (const d of this.crew()) d.era = Math.max(d.era || 0, e.n); for (const d of this.team ? this.team.players.map(q => q?.stat.deeds) : [this.deeds]) if (d) d.ep = 0;
		if (prize) this.award(1500 * e.n); this.current.dirty = true; const fresh = this.revealAll(); this.listen('era', { n: e.n, fresh, prize });
	},
	/** Що нового в епосі n: {ride, sites, ways}. */
	novelty(n) { const pick = l => l.filter(k => (k.age || 0) === n); return { ride: [...pick(LOCOS), ...pick(CARS), ...pick(SHIPS), ...pick(PLANES)], sites: Object.keys(SITES).filter(k => (SITES[k].age || 0) === n), ways: [...pick(RAILS), ...pick(ROADS)] }; },
};

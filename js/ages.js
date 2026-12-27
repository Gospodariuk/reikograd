// Епохи: вигляд міст, музика й колір. Що й коли відкривається, вирішує дерево розвитку: tree.js. Методи додаються до класу Sim у кінці sim.js.
// Щоб додати епоху: новий запис у кінці ERAS, а нові моделі, заводи, колії й дороги отримують поле age з її номером (рахуємо від нуля).
import { N, SITES, SIZES, RAILS, ROADS, LOCOS, CARS, SHIPS, PLANES, CARGO, DX, DZ, DECK, id, cx, cz, mid, random } from './sim.js';
import { LATE } from './eras.js';
import { NODES, TOOL_NODE, nodeOf, siteNode } from './tree.js';
import { Exact } from './exact.js';
import { longOf } from './gates.js';

export const ERAS = [
	{
		name: 'Епоха пари', color: '#c0573f', text: 'Паровози, перші вантажівки, вугілля, дерево й хліб.',
		can: ['Прокладайте колії та дороги, будуйте станції, зупинки й порти', 'Возіть вугілля на електростанцію, дерево на тартак, зерно на хлібозавод', 'Дошки, хліб і пасажирів везіть до міст: від цього вони ростуть', 'Покращуйте виробництва й станції та розширюйте депо'],
	},
	{
		name: 'Епоха нафти й сталі', color: '#2f7fd1', text: 'Тепловози, літаки, асфальт, нафта, пальне, сталь, іграшки й меблі.',
		can: ['Возіть нафту на нафтопереробний завод, а пальне до міст або на електростанцію', 'Плавте сталь із руди та вугілля, робіть іграшки й меблі', 'Будуйте аеропорти: літакам не заважають ні гори, ні море', 'Прокладайте швидкісні колії й асфальт, міняйте паровози на тепловози'],
	},
	{
		name: 'Епоха електрики', color: '#8a5cf0', text: 'Лінії струму, електровози, кабель, алюміній і техніка.',
		can: ['Проведіть лінії струму від електростанції до міст і заводів', 'Прокладіть колії з дротами: ними їздять електровози', 'Возіть мідну руду на кабельний завод, боксити на алюмінієвий', 'З кабелю й алюмінію робіть техніку: це найдорожчий вантаж для міст'],
	},
	...LATE,
];
/** Чи береться завод такого виду за вантаж c: як за сировину або як за те, що прискорює роботу. */
export const wants = (kind, c) => SITES[kind].take.includes(c) || SITES[kind].boost === c;

export const ageMethods = {
	/** Чи відкрито модель транспорту, колію або дорогу: за деревом розвитку, у творчому режимі за епохою, на старих островах за перевезеним вантажем. */
	opened(l) { return this.grows() ? !l.node || this.known.has(l.node) : this.era ? (l.age || 0) <= this.era.n : this.total >= (l.need || 0); },
	/** Майбутні заводи не показуємо: до своєї епохи об'єкт прихований (veil) і не займає місця. */
	hide(s) { for (const c of s.cells) this.siteAt[c] = -1; s.cells = []; s.veil = true; },
	hideLater() { if (this.era && !this.free) for (const s of this.sites) if (this.shut(s)) this.hide(s); },
	/** Чи стане об'єкт розміром size лівим верхнім кутом у клітинку x, z. */
	fits(x, z, size, long = size) {
		let min = 9, max = -9; if (x < 4 || z < 4 || x + size > N - 4 || z + long > N - 4) return false;
		for (let b = 0; b < long; b++) for (let a = 0; a < size; a++) { const c = id(x + a, z + b), h = this.H[c]; if (this.busy(c) || this.stationAt[c] || this.shedAt[c] || this.poles.has(c) || h < 0.25) return false; if (h < min) min = h; if (h > max) max = h; }
		return max - min <= 0.6;
	},
	/** Ставить прихований об'єкт: на його місце, а коли там уже щось збудовано, то якнайближче. */
	reveal(s) {
		const n = s.size, h = longOf(s), roomy = (x, z) => { if (!this.fits(x, z, n, h)) return false; for (let b = -1; b <= h; b++) for (let a = -1; a <= n; a++) if (this.busy(id(x + a, z + b))) return false; return true; };
		let at = this.fits(s.x, s.z, n, h) ? [s.x, s.z] : null;
		for (const good of [roomy, (x, z) => this.fits(x, z, n, h)]) for (let r = 1; r < N && !at; r++) for (let b = -r; b <= r && !at; b++) for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : 2 * r) if (good(s.x + a, s.z + b)) { at = [s.x + a, s.z + b]; break; }
		delete s.veil; if (!at) { this.vanish(s); return false; }
		if (at[0] !== s.x || at[1] !== s.z) { [s.x, s.z] = at; s.moved = true; } let sum = 0; const cells = []; for (let b = 0; b < h; b++) for (let a = 0; a < n; a++) { const c = id(s.x + a, s.z + b); cells.push(c); sum += this.H[c]; }
		const level = Math.round(sum / cells.length * 100) / 100; if (cells.some(c => Math.abs(this.H[c] - level) > 0.03)) for (const c of cells) this.H[c] = level;
		for (const c of cells) this.claim(s, c); this.enlarge(s); return true;
	},
	/** Клітинки, до яких можна дістатися колією чи мостом від першого міста: нові заводи ставимо лише там. Великий острів цілком не обходимо. */
	mainland() {
		if (this.vast) return null; const h = c => Math.max(DECK, this.H[c]), home = this.sites.find(s => s.kind === 'town' && s.cells.length) || this.sites.find(s => s.cells.length); if (!home) return null;
		const seen = new Uint8Array(N * N), todo = [home.cells[0]]; seen[todo[0]] = 1;
		while (todo.length) { const c = todo.pop(), x = cx(c), z = cz(c); for (let d = 0; d < 4; d++) { const u = x + DX[d], v = z + DZ[d], e = id(u, v); if (u > 1 && v > 1 && u < N - 2 && v < N - 2 && !seen[e] && Math.abs(h(c) - h(e)) <= 0.45) { seen[e] = 1; todo.push(e); } } }
		return seen;
	},
	/** Ставить на острів заводи епохи n (їх не було під час створення острова), усі або лише видів only: набір поруч із гравцем, а на великих островах ще й біля інших міст. */
	spawnAge(n, only) {
		const plan = ERAS[n].grow?.filter(q => !only || only.includes(q[0])), out = []; if (!plan?.length) return out; const rnd = random(this.seed * 31 + 5000 + n * 977 + (only ? 13 * NODES.findIndex(q => q.sites.includes(only[0])) : 0)), bad = new Set(), st = this.stations[0] || this.halts[0], towns = this.sites.filter(s => s.kind === 'town' && !s.dead); let land = this.mainland();
		const hub = st ? { x: cx(mid(st)), z: cz(mid(st)) } : this.sites[0], sets = this.vast ? Math.max(1, Math.min(80, Math.round(towns.length / 10))) : SIZES[this.opts.size] > 90 ? 2 : 1;
		const room = (x, z, size, gap, rough, low = 0.25) => {
			if (x < 5 || z < 5 || x + size > N - 5 || z + size > N - 5 || bad.has(id(x, z))) return false; let min = 9, max = -9, sum = 0;
			for (let b = -gap; b < size + gap; b++) for (let a = -gap; a < size + gap; a++) {
				const c = id(x + a, z + b), own = a >= 0 && b >= 0 && a < size && b < size; if (this.busy(c) || this.stationAt[c] || this.haltAt[c] || this.shedAt[c] || this.depotAt[c]) return false; if (!own) continue;
				if (this.poles.has(c) || (land && !land[c]) || this.H[c] < low) return false; min = Math.min(min, this.H[c]); max = Math.max(max, this.H[c]); sum += this.H[c];
			}
			if (max - min > rough) return false; if (!land) return true; const level = Math.max(DECK, sum / size / size); // майданчик вирівняємо, тож до нього має лишитися підхід
			for (let k = 0; k < size; k++) for (const [a, b] of [[k, -1], [k, size], [-1, k], [size, k]]) { const c = id(x + a, z + b); if (land[c] && Math.abs(Math.max(DECK, this.H[c]) - level) <= 0.4) return true; } return false;
		};
		const spot = (o, lo, hi, size) => {
			for (let i = 0; i < 160; i++) { const a = rnd() * 6.283, d = (lo + (hi - lo) * rnd()) * (1 + i / 160), x = Math.round(o.x + Exact.cos(a) * d), z = Math.round(o.z + Exact.sin(a) * d); if (room(x, z, size, i < 110 ? 2 : 1, 0.4 + i / 400)) return [x, z]; }
			for (const [gap, rough, low] of [[1, 0.8, 0.25], [0, 1.2, 0.25], [0, 3, 0.05]]) for (let r = lo; r < Math.min(N, 90); r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : 2 * r) if (room(o.x + a, o.z + b, size, gap, rough, low)) return [o.x + a, o.z + b];
			return null;
		};
		/** Рівняє майданчик. */
		const level = cells => { let sum = 0; for (const c of cells) sum += this.H[c]; const l = Math.round(sum / cells.length * 100) / 100; for (const c of cells) this.H[c] = l; };
		/** Чи лишиться до нового заводу й до всіх старих шлях від міста, коли майданчик вирівняємо. */
		const fits = ([x, z], size) => { const cells = []; for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) cells.push(id(x + a, z + b)); const old = cells.map(c => this.H[c]); level(cells); const m = this.mainland(); cells.forEach((c, i) => { this.H[c] = old[i]; }); return !m || (m[cells[0]] && this.sites.every(s => !s.cells.length || !land[s.cells[0]] || m[s.cells[0]])); };
		for (let k = 0; k < sets; k++) {
			const o = k ? towns[rnd() * towns.length | 0] : hub, mine = {}; if (!o) break;
			for (const [kind, by, lo, hi] of plan) {
				let near = mine[by]; if (!near) { let far = this.vast ? 90 * 90 : 1e9; near = o; for (const s of this.sites) if (s.kind === by && !s.dead && !s.veil) { const d = (s.x - o.x) * (s.x - o.x) + (s.z - o.z) * (s.z - o.z); if (d < far) { far = d; near = s; } } }
				const size = this.roomOf(kind); let at = null, first = null; bad.clear();
				for (let i = 0; i < 8; i++) { at = spot(near, lo, hi, size); first ??= at; if (!at || !land || fits(at, size)) break; bad.add(id(...at)); at = null; } at ??= first; if (!at) continue;
				const s = this.raise(kind, at[0], at[1]); level(s.cells); if (land) land = this.mainland();
				for (const c in SITES[kind].make) if (this.vast) s.stock[c] = Math.round(this.capacity(s) / 2); mine[kind] = s; out.push(s);
			}
		}
		return out;
	},
	/** Додає об'єкт у кінець списку, щоб номери решти не змінилися. */
	raise(kind, x, z, dead, size = this.roomOf(kind)) {
		const k = SITES[kind], same = this.sites.reduce((n, s) => n + (s.kind === kind), 0), s = { id: this.sites.length, kind, x, z, size, name: k.name + (same ? ' ' + (same + 1) : ''), stock: {}, level: 1, taken: 0, cells: [], up: { speed: 0, store: 0, quality: 0 } };
		this.sites.push(s); if (!dead) for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) this.claim(s, id(x + a, z + b)); return s;
	},
	/** Творчий режим: заводи всіх епох одразу. */
	spawnAll() { for (let n = 0; n < ERAS.length; n++) this.spawnAge(n); },
	/** Для збереження: заводи, що з'явилися вже під час гри. */
	saveGrown() { return this.sites.length > this.born ? { grown: this.sites.slice(this.born).map(s => (s.grew ? [s.kind, s.x, s.z, 2] : s.size === SITES[s.kind].size ? [s.kind, s.x, s.z] : [s.kind, s.x, s.z, s.size])) } : {}; },
	loadGrown(d) {
		const gone = new Set(d.sites.flatMap((q, i) => (q.dead ? [q.n ?? i] : []))), shown = this.free && this.era?.pick && new Set(d.shown);
		for (const [kind, x, z, size] of d.grown || []) { const i = this.sites.length, veil = shown && this.shut({ kind }) && !shown.has(i) && !gone.has(i), s = this.raise(kind, x, z, veil || gone.has(i), size ?? SITES[kind].size); if (veil) s.veil = true; }
	},
	/** Творчий режим: переходить в епоху n, наче острів дожив до неї. n поза списком: знову всі епохи разом. Заводи пізніших епох ховаються, крім тих, біля яких уже є станція чи дроти. */
	setAge(n) {
		const e = this.era; if (!this.free || !e || !Number.isInteger(n)) return false; const pick = n >= 0 && n < ERAS.length; if (pick ? e.pick && e.n === n : !e.pick) return false;
		e.n = pick ? n : ERAS.length - 1; if (pick) e.pick = 1; else delete e.pick; const used = this.usedSites();
		for (const s of this.sites) if (!s.dead) { if (s.veil) { if (!this.shut(s)) this.reveal(s); } else if (this.shut(s) && !used.has(s.id)) this.hide(s); }
		this.current.dirty = true; this.listen('age', { n, pick }); return true;
	},
	/** Для збереження: які майбутні заводи все ж показано (острови до версії 4.2) і які стали не на своє місце. */
	saveVeil() {
		if (!this.era) return {}; if (this.free) { const moved = this.sites.filter(s => s.moved && !s.dead && s.id < this.born).flatMap(s => [s.id, s.x, s.z]); return { shown: this.era.pick ? this.sites.filter(s => !s.dead && !s.veil && this.shut(s)).map(s => s.id) : undefined, moved: moved.length ? moved : undefined }; }
		return { shown: this.sites.filter(s => !s.dead && !s.veil && this.shut(s)).map(s => s.id), moved: this.sites.filter(s => s.moved && !s.dead).flatMap(s => [s.id, s.x, s.z]) };
	},
	loadVeil(d) {
		if (!this.era || (this.free && !this.era.pick && !d.moved)) return; if (this.free) { const m = new Set((d.moved || []).filter((v, i) => i % 3 === 0)); for (const s of this.sites) if (m.has(s.id) || (this.era.pick && this.shut(s))) this.hide(s); }
		const gone = new Set(d.sites.flatMap((q, i) => (q.dead ? [q.n ?? i] : []))), shown = d.shown && new Set(d.shown), moved = d.moved || [];
		for (let i = 0; i < moved.length; i += 3) { const s = this.sites[moved[i]]; s.x = moved[i + 1]; s.z = moved[i + 2]; s.moved = true; }
		for (const s of this.sites) if (s.veil && (!shown || !this.shut(s) || shown.has(s.id))) { delete s.veil; if (gone.has(s.id)) continue; for (const c of this.block(s.x, s.z, s.size, longOf(s))) this.claim(s, c); }
	},
	/** Номери об'єктів, біля яких уже є станція чи дроти. */
	usedSites() { const used = new Set(); for (const st of [...this.stations, ...this.halts]) for (const s of this.serves(st)) used.add(s.id); for (const c of this.poles.keys()) for (const i of this.wired5(c)) used.add(i); return used; },
	/** Старий острів: ховаємо майбутні заводи, крім тих, біля яких уже є станція чи дроти. */
	hideOld(d) {
		if (!this.era || this.free || d.shown) return; const used = this.usedSites();
		for (const s of this.sites) if (!s.dead && this.shut(s) && !used.has(s.id)) this.hide(s);
	},
	/** Чи ще не працює об'єкт, бо його не відкрито. */
	shut(s) { if (!this.era) return false; if (this.free) return (SITES[s.kind].age || 0) > this.era.n; const q = siteNode(s.kind); return !!q && !this.known.has(q); },
	/** Чи приймає об'єкт цей вантаж. */
	takes(s, c) { return wants(s.kind, c) && !this.shut(s); },
	/** Чи буває такий вантаж на цьому острові. */
	trades(c) { return this.modern || !CARGO[c].mod; },
	/** Чого бракує для команди: вузол дерева або, у творчому режимі, номер епохи. Порожньо, якщо вже можна. */
	early(name, a) {
		if (!this.era) return ''; const rail = k => RAILS[k || 0], road = k => ROADS[k || 0];
		const way = name === 'rail' ? rail(a[2]) : name === 'station' ? rail(a[3]) : name === 'road' || name === 'halt' || name === 'dock' || name === 'street' ? road(a[2]) : name === 'pave' ? road(a[1]) : name === 'lift' ? (this.stop(a[0][0])?.tracks ? rail(a[1]) : road(a[1])) : null;
		if (way && !this.opened(way)) return way.node || String(way.age); const tool = TOOL_NODE[name]; if (!tool || this.knows(tool) && (!this.free || nodeOf(tool).t <= this.era.n)) return ''; return tool;
	},
	/** Нагорода всім гравцям. */
	award(sum) { sum = this.prizeOf(sum); const t = this.team; if (!t?.own) { this.earn(sum, 'prize'); return; } t.players.forEach((q, p) => { if (q) { this.seat(p); this.earn(sum, 'prize'); } }); this.unseat(); },
	/** Що нового в епосі n: {ride, sites, ways}. */
	novelty(n) { const pick = l => l.filter(k => (k.age || 0) === n); return { ride: [...pick(LOCOS), ...pick(CARS), ...pick(SHIPS), ...pick(PLANES)], sites: Object.keys(SITES).filter(k => (SITES[k].age || 0) === n), ways: [...pick(RAILS), ...pick(ROADS)] }; },
};

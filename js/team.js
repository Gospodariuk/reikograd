// Спільна гра: гравці острова, їхні каси, власність, статистика та команди. Методи додаються до класу Sim у кінці sim.js.
// Кожен гравець рахує весь острів у себе. Щоб острови збігалися, змінювати їх можна лише командами act(гравець, назва, дані).
import { N, GOALS, CARS, SHIPS, PLANES, MONTH, RICH, each } from './sim.js';

export const MAX_PLAYERS = 4;
export const HUES = ['#ff4238', '#2f86f0', '#ffb400', '#a24bff'];
/** Поля каси. Sim бере їх з purse: в одного гравця каса одна, у спільній грі спільна або своя в кожного. */
export const PURSE = ['money', 'loan', 'done', 'total', 'year', 'lastYear', 'recent', 'fuelRate', 'spent'];
/** Правила острова, які міняє лише лідер: допустимі значення, перше звичайне. */
export const TEAM_RULES = { own: ['n', 'y'], touch: ['all', 'own'], time: ['all', 'lead'], gift: ['y', 'n'], free: ['y', 'n'] };
const SPEEDS = [0, 1, 2, 4];
const stat = () => ({ income: 0, prize: 0, build: 0, trains: 0, fuel: 0, upkeep: 0, cargo: 0, sent: 0, got: 0 });

/** Команди гравців. Транспорт, станції й маршрути називаємо номерами. */
const CMD = {
	rail(a, b, k) { return this.buildRail(a, b, k); }, road(a, b, k) { return this.buildRoad(a, b, k); },
	station(c, axis, len, k, n) { return this.buildStation(c, axis, len, k, n); }, halt(c, axis, k) { return this.buildHalt(c, axis, k); }, dock(c, dir, k, size) { return this.buildDock(c, dir, k, size); },
	gate(c, i) { return this.buildGate(c, i); }, turn(i, way) { return this.turnSite(i, way); }, pave(c, k) { return this.buildStretch(c, k); },
	dockup(i, size) { return this.growDock(this.stop(i), size); },
	depot(c, dir) { return this.buildDepot(c, dir); }, shed(c, dir) { return this.buildShed(c, dir); }, port(c, dir) { return this.buildPort(c, dir); }, airport(c, dir, len, strips) { return this.buildAirport(c, dir, len, strips); },
	signal(c, look) { return this.buildSignal(c, look); }, way(c) { return this.buildWay(c); }, light(c) { return this.buildLight(c); }, unsign(c) { return this.signalOn(c) ? this.removeSignal(c) : false; },
	line(a, b, k) { return this.buildLine(a, b, k); }, street(a, b, k) { return this.buildStreet(a, b, k); },
	slots(i) { return this.expand(this.garage(i)); }, equip(i, k) { return this.equip(this.depot(i), k); }, civic(c, kind, size, turn) { return this.buildCivic(c, kind, size, turn); }, raze(c) { return this.remove(c); },
	soil(kind, c, size, h, skip) { const p = this.planSoil(kind, c, size, h, new Set(skip)); return this.buildSoil(p) && p.list.map(q => q[0]); },
	lift(stops, k) { return this.stop(stops[0])?.tracks ? this.buildLift(stops, k) : this.buildPave(stops, k); }, yard(i) { return this.buildYard(this.station(i)); },
	rule(k, v) { this.setRule(k, v); return true; }, fuel(v) { if (['free', 'norm', 'hard'].includes(v) && !(v === 'free' && this.eco.strict)) this.opts.fuel = v; return true; },
	recall(i) { const t = this.train(i); if (t) this.recall(t); return t; }, dump(ids) { for (const i of ids) { const t = this.mover(i); if (t) this.dump(t); } return true; },
	home(i) { const t = this.mover(i); if (t.home === undefined) return false; if (this.kindOf(t) === 'train') return this.homeTrain(t, !t.home); this.sendHome(t, !t.home); return true; },
	full(i) { const t = this.mover(i); t.full = !t.full; return true; }, wagon(i) { return this.addWagon(this.train(i)); }, unhook(i) { const t = this.train(i); return !!t && this.dropWagon(t); },
	sell(i) { const t = this.mover(i), k = this.kindOf(t); this.seat(this.whose(t)); if (k === 'car') this.sellCar(t); else if (k === 'ship') this.sellShip(t); else if (k === 'plane') this.sellPlane(t); else this.sellTrain(t); return true; },
	/** Видаляє маршрут разом із транспортом: його продають за звичайною ціною. */
	forget(i) { const r = this.route(i), by = this.by; if (!r) return false; for (const t of this.riders(r)) if (!this.team || by < 0 || this.team.touch === 'all' || this.whose(t) === by) CMD.sell.call(this, t.id); return this.dropRoute(r); },
	swap(i, k) { const t = this.mover(i); return this.swap(t, k) && t; }, dup(i) { return this.duplicate(this.mover(i)); },
	renew(i) { let n = 0; for (const [t, o] of this.renewal(this.route(i))) if (this.money >= o.price && this.swap(t, o.k)) n++; return n; },
	train(model, wagons, stops) { return this.buyTrain(model, wagons, stops); }, car(type, stops) { return this.buyCar(type, stops); }, ship(model, stops) { return this.buyShip(model, stops); }, plane(model, stops) { return this.buyPlane(model, stops); },
	paint(i, color) { const r = this.route(i); if (r) r.color = color; return r; }, restop(i, stops) { return this.restop(i, stops); }, name(i, text) { const r = this.route(i); if (r) r.name = String(text).trim().slice(0, 40) || this.routeName(r); return r; },
	up(i, k) { return this.upgrade(this.sites[i], k); }, boost(i, k) { const st = this.stop(i); return this.boost(st, k) && st; }, loan(v) { this.setLoan(v); return true; },
	learn(id) { return this.learn(id); }, // купити вузол дерева розвитку
	age(n) { return this.setAge(n); }, // лише у творчому режимі
	boom(i) { return this.boom(this.sites[i]); }, // лише у творчому режимі
	// лише у спільній грі
	speed(v) { if (SPEEDS.includes(v)) this.team.speed = v; return true; },
	team(k, v) { return this.setTeam(k, v); }, drop(p) { return this.dropPlayer(p); }, nick(text) { this.team.players[this.by].name = String(text).trim().slice(0, 24) || 'Гравець'; return true; },
	gift(to, sum) {
		const t = this.team, from = this.by; sum = Math.floor(sum); if (!t.own || !t.gift || !t.players[to] || to === from || !(sum > 0)) return false;
		if (sum > this.money) { this.listen('poor', sum); return false; }
		this.money -= sum; this.hand.sent += sum; this.seat(to); this.money += sum; this.hand.got += sum; this.seat(from); this.listen('gift', { from, to, sum }); return true;
	},
};
CMD.undo = function () { return this.takeBack(this.team ? this.by : 0); };
const LEAD = ['rule', 'age', 'fuel', 'team', 'drop'], RIDES = ['recall', 'home', 'full', 'wagon', 'unhook', 'sell', 'swap'], ONLY = ['speed', 'team', 'drop', 'nick', 'gift'];
export const isCommand = name => Object.hasOwn(CMD, name);
/** Дані команди від іншого гравця: лише прості короткі значення. */
export const sane = a => Array.isArray(a) && a.length < 8 && a.every(v => Number.isFinite(v) || (typeof v === 'string' && v.length < 81) || (Array.isArray(v) && v.length < 400 && v.every(Number.isFinite)));

export const teamMethods = {
	/** Виконує команду гравця p. Без спільної гри просто робить те саме. */
	act(p, name, args = []) {
		const t = this.team; if (!isCommand(name) || (t ? !t.players[p] : ONLY.includes(name))) return null; if (this.early(name, args)) { this.listen('note', 'Спершу відкрийте це в дереві розвитку'); return null; } if (!t) { const w = this.tapeStart(name, args), out = CMD[name].apply(this, args); this.logAct(name, args, out); if (w && out) this.tapeEnd(0, name, args, w, out); return out; }
		let out = null; this.by = p; this.seat(p); this.turnMemo = new Map(); // інтерфейс міг заздалегідь щось порахувати лише в одного з гравців
		try { const no = this.refuse(p, name, args); if (no) this.listen('note', no); else { const w = this.tapeStart(name, args); out = CMD[name].apply(this, args); this.logAct(name, args, out); if (w && out) this.tapeEnd(p, name, args, w, out); } } catch (e) { console.warn('command', name, args, e); this.listen('broken', e); }
		for (const o of this.owned()) o.own ??= p; this.unseat(); return out;
	},
	/** Усе, що має власника. */
	owned() { return [this.trains, this.cars, this.ships, this.planes, this.stations, this.halts, this.depots, this.sheds, this.routes, [...this.poles.values()], ...this.sites.map(s => s.civic || [])].flat(); },
	/** Чому гравцеві p цього не можна, або порожній текст. */
	refuse(p, name, args) {
		const t = this.team; if (p === 0) return ''; if (LEAD.includes(name)) return 'Це змінює лише лідер'; if (name === 'speed' && t.time === 'lead') return 'Швидкість гри змінює лише лідер';
		if (t.touch === 'all') return '';
		const who = ['paint', 'name', 'forget', 'restop'].includes(name) ? this.whose(this.route(args[0])) : RIDES.includes(name) ? this.whose(this.mover(args[0])) : ['raze', 'unsign', 'signal', 'way'].includes(name) ? this.ownerAt(args[0]) : name === 'dockup' ? this.whose(this.stop(args[0])) : name === 'turn' ? (q => (q ? this.whose(q) : p))(this.sites[args[0]] && this.mainGate(this.sites[args[0]])) : name === 'slots' || name === 'equip' ? this.whose(this.garage(args[0])) : name === 'dump' ? args[0].map(i => this.mover(i)).filter(Boolean).map(o => this.whose(o)).find(o => o !== p) ?? p : p;
		return who === p || who < 0 ? '' : `Це власність гравця ${t.players[who].name}`;
	},
	/** Номер гравця, якому належить об'єкт. Усе, що було до спільної гри, належить лідерові. */
	whose(o) { const p = o?.own ?? Math.max(0, this.by ?? 0); return this.team?.players[p] ? p : 0; },
	/** Кому належить споруда в клітинці: номер гравця або -1. Будинки й заводи під захистом лідера. */
	ownerAt(c) {
		if (this.poles.has(c)) return this.whose(this.poles.get(c));
		const o = this.shedAt[c] ? this.shed(this.shedAt[c]) : this.haltAt[c] ? this.stop(this.haltAt[c]) : this.depotAt[c] ? this.depot(this.depotAt[c]) : this.stationAt[c] ? this.station(this.stationAt[c]) : this.civicAt(c); if (o) return this.whose(o);
		if (this.rail[c] || this.road[c]) return this.deed[c] ? this.whose({ own: this.deed[c] - 1 }) : -1; return this.siteAt[c] >= 0 ? 0 : -1;
	},
	/** Записує, хто першим проклав колію чи дорогу в клітинці. */
	sign(c) { if (!this.rail[c] && !this.road[c]) this.deed[c] = this.by + 1; },

	// --- Каси -------------------------------------------------------------------------------
	purseOf(p) { const t = this.team; return t?.own ? (t.players[p] || t.players[0]).purse : this.common; },
	/** Далі гроші й статистика стосуються гравця p. */
	seat(p) { const t = this.team; if (!t) return; this.now = t.players[p ?? 0] ? p ?? 0 : 0; this.purse = this.purseOf(this.now); this.hand = t.players[this.now].stat; },
	/** Повертає касу того, хто дивиться на екран. */
	unseat() { this.by = -1; this.hand = this.team ? null : this.sums; if (this.team) { this.now = this.team.players[this.me] ? this.me : 0; this.purse = this.purseOf(this.now); } },
	freshPurse() { return { money: this.free ? RICH : this.eco.start, loan: 0, done: {}, total: 0, year: this.freshYear(), lastYear: null, recent: [], fuelRate: 0, spent: 0 }; },
	upkeepBy(p) { let sum = 0; for (const t of this.fleet()) if (this.whose(t) === p) sum += this.upkeepOf(t); return sum + this.civicUpkeep(p); },
	upkeep() { return this.team?.own ? this.upkeepBy(this.now) : this.fleet().reduce((s, t) => s + this.upkeepOf(t), this.civicUpkeep()); },
	freshStat: stat,
	/** Рядок історії гравця p: [час, дохід, прибуток і вантаж від початку, скільки транспорту, гроші]. */
	chronRow(p) {
		const s = this.team ? this.team.players[p].stat : this.sums, r = Math.round; let n = 0; for (const t of this.fleet()) if (!this.team || this.whose(t) === p) n++;
		return [r(this.time * 100) / 100, r(s.income), r(s.income + s.prize - s.build - s.trains - s.fuel - s.upkeep), r(s.cargo), n, r((this.team ? this.purseOf(p) : this.purse).money)];
	},
	/** Історія для графіків: запис кожні три місяці. Довга історія рідшає, щоб збереження не росло. */
	record(dt) {
		const due = Math.floor(this.time / (MONTH * 3)) !== Math.floor((this.time - dt) / (MONTH * 3)), l = this.team ? this.team.players : [1];
		for (let p = 0; p < l.length; p++) if (l[p] && (due || !this.chron[p])) { const rows = this.chron[p] ||= []; rows.push(this.chronRow(p)); if (rows.length > 160) this.chron[p] = rows.filter((_, i) => i % 2 === 0 || i > 120); }
	},
	/** Кінець кроку: утримання, відсотки, рік і цілі для кожної каси. */
	settle(dt) {
		const t = this.team, y = Math.floor(this.time / (MONTH * 12)), fresh = y !== Math.floor((this.time - dt) / (MONTH * 12));
		const close = u => {
			this.fuelRate += (this.spent / dt - this.fuelRate) * Math.min(1, dt / 15); this.money -= u; this.year.upkeep += u;
			if (this.loan) { const i = this.loan * this.eco.rate * dt / (MONTH * 12); this.money -= i; this.year.upkeep += i; }
			if (this.eco.strict && !this.free && this.money < 0) { const i = -this.money * 0.4 * dt / (MONTH * 12); this.money -= i; this.year.upkeep += i; } // борг понад кредит
			while (this.recent.length && this.recent[0][0] < this.time - 60) this.recent.shift();
			if (fresh) { this.lastYear = this.year; this.year = this.freshYear(); }
		};
		if (!t) { const u = this.upkeep() * dt; this.sums.upkeep += u; close(u); }
		else {
			let sum = 0; t.players.forEach((q, p) => { if (!q) return; const u = this.upkeepBy(p) * dt; q.stat.upkeep += u; sum += u; if (t.own) { this.seat(p); close(u); } });
			if (!t.own) { this.seat(0); close(sum); } this.unseat();
		}
		this.record(dt); if (fresh) this.listen('year', y);
		if (this.era) { this.stepTree(dt); return; } // дерево росте й тоді, коли панель сховано
		const g = this.goalsOff && !t ? null : GOALS[this.goal]; if (!g) return; // цілі вимкнено в меню: стоять на місці
		const [a, b] = this.goalNow();
		if (a >= b) { this.goal++; if (t?.own) { t.players.forEach((q, p) => { if (q) { this.seat(p); this.earn(this.prizeOf(g.prize), 'prize'); } }); this.unseat(); } else this.earn(this.prizeOf(g.prize), 'prize'); this.listen('goal', g); } else if (this.razed && !this.possible(this.goal)) { this.goal++; this.listen('skip', g); }
	},
	/** Поточна ціль: [зроблено, треба]. Перевезене гравцями з різними касами додається. */
	goalNow() {
		const g = GOALS[this.goal]; if (!g) return null; if (!this.team?.own) return g.at(this);
		const was = this.purse, all = this.pooled(); this.purse = all; const out = g.at(this); this.purse = was; return out;
	},
	pooled() { const all = { ...this.freshPurse(), money: 0 }; for (const q of this.team.players) if (q) { const u = q.purse; all.money += u.money; all.loan += u.loan; all.total += u.total - (q.base || 0); for (const c in u.done) all.done[c] = (all.done[c] || 0) + u.done[c]; for (const c in u.year) all.year[c] = (all.year[c] || 0) + u.year[c]; } return all; },
	/** Весь транспорт маршруту, для якого вже відкрито кращу модель: [[транспорт, найкраща заміна]]. */
	renewal(r) { const p = this.by >= 0 ? this.by : this.me; return this.riders(r).filter(t => !this.team || this.team.touch === 'all' || this.whose(t) === p).map(t => [t, this.better(t).filter(o => o.open && !o.lack).pop()]).filter(q => q[1]); },

	// --- Гравці ---------------------------------------------------------------------------------
	/** Робить острів спільним; той, хто його відкрив, стає лідером із номером 0. */
	startTeam(uid, name, rules = {}) {
		if (this.team) return; const base = this.chronRow(0); this.team = { own: false, touch: 'all', time: 'all', gift: true, free: true, speed: 1, players: [{ id: uid, name, hue: HUES[0], stat: stat(), purse: null }] };
		if (this.chron[0]) { for (const row of this.chron[0]) for (let k = 1; k < 4; k++) row[k] -= base[k]; } // у спільній грі підсумки гравця починаються з нуля
		this.deed.fill(0); for (const net of [this.rail, this.road]) each(net, c => { if (this.siteAt[c] < 0) this.deed[c] = 1; });
		for (const o of this.owned()) o.own = 0; this.by = 0; for (const k in rules) if (TEAM_RULES[k]?.includes(rules[k])) this.setTeam(k, rules[k]); this.unseat();
	},
	seatOf(uid) { return this.team ? this.team.players.findIndex(q => q?.id === uid) : -1; },
	/** Є місце для гравця uid: він уже тут або гравців менше за чотирьох. */
	roomFor(uid) { return this.seatOf(uid) >= 0 || this.team.players.filter(Boolean).length < MAX_PLAYERS; },
	joinTeam(uid, name) {
		const t = this.team, had = this.seatOf(uid); if (had >= 0) { t.players[had].name = name; return had; } if (!this.roomFor(uid)) return -1;
		let p = 0; while (t.players[p]) p++; delete this.chron[p]; t.players[p] = { id: uid, name, hue: HUES[p], stat: stat(), purse: t.own ? this.freshPurse() : null }; this.unseat(); this.listen('joined', t.players[p]); return p;
	},
	/** Прибирає гравця: його гроші й споруди переходять до лідера. */
	dropPlayer(p) {
		const t = this.team, q = t.players[p]; if (!q || p === 0) return false; if (t.own) { const to = t.players[0].purse; to.money += q.purse.money; to.loan += q.purse.loan; }
		for (const o of this.owned()) if (o.own === p) o.own = 0;
		each(this.deed, (c, m) => { if (m === p + 1) this.deed[c] = 1; }); t.players[p] = null; delete this.chron[p]; this.listen('left', q); return true;
	},
	/** Правило острова. own: 'y' ділить спільну касу порівну, 'n' знову складає все докупи. */
	setTeam(k, v) {
		const t = this.team; if (!TEAM_RULES[k]?.includes(v)) return false; if (k === 'touch' || k === 'time') { t[k] = v; return true; } if (k !== 'own') { t[k] = v === 'y'; return true; }
		const own = v === 'y'; if (own === t.own) return false; const list = t.players.filter(Boolean);
		if (own) { const c = this.common, n = list.length; for (const q of list) { q.purse = { ...this.freshPurse(), money: c.money / n, loan: c.loan / n, total: c.total, done: q === list[0] ? c.done : {} }; q.base = q === list[0] ? 0 : c.total; } } else { // base: перевезене до поділу, воно відкриває моделі всім, але рахується один раз
			this.common = this.pooled(); for (const q of list) { q.purse = null; delete q.base; }
		}
		t.own = own; this.seat(this.by >= 0 ? this.by : 0); return true;
	},
	saveTeam() { if (!this.team) return {}; const deed = []; each(this.deed, (c, m) => deed.push(c, m)); return { team: this.team, deed }; },
	saveChron() { return { chron: this.chron, sums: this.team ? undefined : this.sums }; },
	loadChron(d) { this.chron = d.chron || {}; Object.assign(this.sums, d.sums); },
	loadTeam(d) { this.common = this.purse; if (!d.team) return; this.team = d.team; this.team.players.forEach((q, p) => { if (q) q.hue = HUES[p]; }); for (let i = 0; i < d.deed.length; i += 2) this.deed[d.deed[i]] = d.deed[i + 1]; this.unseat(); },
};
/** Гроші й підсумки Sim лежать у касі: this.money означає касу того, чия зараз черга. */
export function purses(proto) { for (const k of PURSE) Object.defineProperty(proto, k, { get() { return this.purse[k]; }, set(v) { this.purse[k] = v; } }); }

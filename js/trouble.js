// Пошук проблем: чому транспорт стоїть або нічого не заробляє, де саме й що робити. Методи додаються до Sim у кінці sim.js.
import { N, CALLS, CIVIC, CARGO, SITES, cx, cz, id, trainLength } from './sim.js';

const names = list => (list.length > 2 ? `${list[0].name} і ще ${list.length - 1}` : list.map(t => t.name).join(' і '));
const WAIT = 30; // стільки секунд гри стояти на місці ще нормально

export const troubleMethods = {
	/** Де зараз транспорт: [x, z]. */
	place(t) {
		if (t.plane !== undefined) { const p = this.pose(t); return [p.x, p.z]; } if (this.kindOf(t) === 'train') return this.placeTrain(t); if (t.path) return this.at(t.path, t.s);
		if (t.ship !== undefined) { if (t.from && t.state === 'lost') return t.from; const b = this.berth(this.stop(t.stops[t.next])); return [cx(b), cz(b)]; }
		const c = t.at4 >> 2; return [cx(c), cz(c)];
	},
	/** Рахує, скільки транспорт стоїть на місці посеред дороги. */
	watch(dt) { for (const t of this.fleet()) if (t.state === 'run' && t.v < 0.05) t.still = (t.still || 0) + dt; else if (t.still) delete t.still; },
	/** Усі клітинки мережі, з'єднані з даними. */
	spread(net, cells) {
		const seen = this.vast ? {} : new Uint8Array(N * N), todo = []; for (const c of cells) if (!seen[c]) { seen[c] = 1; todo.push(c); }
		for (let i = 0; i < todo.length; i++) for (let d = 0; d < 8; d++) if (net[todo[i]] >> d & 1) { const e = this.next(todo[i], d); if (e >= 0 && !seen[e]) { seen[e] = 1; todo.push(e); } }
		return { seen, list: todo };
	},
	/** Місце розриву між двома частинами мережі: [x, z], або null, якщо вони з'єднані. */
	gap(net, a, b) {
		const p = this.spread(net, a); if (b.some(c => p.seen[c])) return null;
		const q = this.spread(net, b), from = new Map(), todo = [...p.list]; for (const c of todo) from.set(c, c);
		for (let i = 0; i < todo.length && i < 150000; i++) {
			const c = todo[i]; if (q.seen[c]) { const o = from.get(c); return [(cx(c) + cx(o)) / 2, (cz(c) + cz(o)) / 2]; }
			for (let d = 0; d < 4; d++) { const e = this.next(c, d); if (e >= 0 && !from.has(e)) { from.set(e, from.get(c)); todo.push(e); } }
		}
		return [cx(b[0]), cz(b[0])];
	},
	/** Що перекриває шлях водою від клітинки a до b: {what, at} або null. */
	dyke(a, b) {
		const cost = new Map([[a, 0]]), prev = new Map(), rows = [[a], []]; let done = false;
		for (let k = 0; k < rows.length && !done && k < 60 && cost.size < 200000; k++) for (let i = 0; i < rows[k].length; i++) {
			const c = rows[k][i]; if (cost.get(c) !== k) continue; if (c === b) { done = true; break; }
			for (let d = 0; d < 4; d++) {
				const e = this.next(c, d); if (e < 0 || (this.H[e] >= -0.02 && this.H0[e] >= -0.02)) continue; // справжня суша
				const w = k + (this.wet(e) ? 0 : 1); if (w < (cost.get(e) ?? 1e9)) { cost.set(e, w); prev.set(e, c); (rows[w] ||= []).push(e); }
			}
		}
		if (!done || cost.size > 200000) return null;
		let hit = -1; for (let c = b; c !== undefined; c = prev.get(c)) if (!this.wet(c)) hit = c;
		if (hit < 0) return { what: 'вузька протока', at: [cx(b), cz(b)] };
		return { what: this.haltAt[hit] ? 'причал порту' : this.rail[hit] ? 'залізничний міст' : this.road[hit] ? 'дорожній міст' : 'засипана вода', at: [cx(hit), cz(hit)] };
	},
	/** Кораблі, яким нові мости або насип у клітинках cells перекриють шлях. */
	dams(cells) {
		const wet = cells.filter(c => this.wet(c)); if (!wet.length || !this.ships.length) return [];
		const legs = r => r.stops.map((s, i) => { const b = this.berth(this.stop(s)); return !!this.seaWay([cx(b), cz(b)], this.stop(r.stops[(i + 1) % r.stops.length])); });
		const list = this.routes.filter(r => r.kind === 'sea' && this.riders(r).length), was = list.map(legs), keep = this.seaCache;
		this.seaCache = new Map(); this.dam = new Set(wet);
		try { return list.filter((r, i) => legs(r).some((v, k) => was[i][k] && !v)).flatMap(r => this.riders(r)); } finally { this.dam = null; this.seaCache = keep; }
	},
	/** Чому транспорт не має шляху: {brief, why, fix, at}. */
	severed(t) {
		if (t.plane !== undefined) return null; const kind = this.kindOf(t), st = t.stops.map(i => this.stop(i)), pos = this.place(t), here = id(Math.round(pos[0]), Math.round(pos[1]));
		if (kind === 'ship') {
			const legs = st.map((q, i) => [this.berth(st[(i + st.length - 1) % st.length]), q]); if (t.state === 'lost') legs.unshift([here, st[t.next]]);
			for (const [a, q] of legs) {
				if (this.seaWay([cx(a), cz(a)], q)) continue; const d = this.dyke(a, this.berth(q));
				if (!d) return { brief: 'дорогу водою перекриває суша', why: `До «${q.name}» немає шляху водою: заважає суша.`, fix: 'Опустіть землю нижче рівня моря в «Редагуванні» або побудуйте порт в іншому місці.', at: pos };
				const wall = d.what === 'засипана вода'; return { brief: `шлях перекриває ${d.what}`, why: `Шлях до «${q.name}» перекриває ${d.what}. Кораблі не проходять під мостами й крізь насип.`, fix: wall ? 'Опустіть тут землю в «Редагуванні», щоб повернулася вода.' : d.what === 'причал порту' ? 'Перенесіть один із портів.' : 'Знесіть міст і проведіть його в іншому місці або поставте порт по цей бік мосту.', at: d.at };
			}
			return null;
		}
		const rail = kind === 'train', net = rail ? this.rail : this.road, what = rail ? 'Колію' : 'Дорогу', fix = `${rail ? 'Прокладіть колію' : 'Прокладіть дорогу'} в позначеному місці: рух відновиться сам.`;
		if (!rail) { const to = this.target(t), cut = to && this.gap(net, [here], to.cells ? [to.cells[0]] : [to.cell]); if (cut) return { brief: 'дорогу розірвано', why: `Дорогу до «${to.name}» розірвано.`, fix, at: cut }; }
		for (let i = 0; i < st.length; i++) {
			const a = st[i], b = st[(i + 1) % st.length], cut = this.gap(net, rail ? a.cells : [a.cells[0]], rail ? b.cells : [b.cells[0]]);
			if (cut) return { brief: `${rail ? 'колію' : 'дорогу'} розірвано`, why: `${what} між «${a.name}» і «${b.name}» розірвано.`, fix, at: cut };
		}
		if (rail && this.wires(t) && !this.wired(t.stops)) { const p = this.circuit(t.stops), c = p && p.legs.flat().map(q => q[0]).find(k => !this.live(k)); if (c !== undefined && c !== null) return { brief: 'бракує дротів', why: 'Електровоз їздить лише під дротами, а на шляху є колія без них.', fix: 'Відкрийте маршрут і натисніть «З дротами» або протягніть поверх старої колії нову, вибравши «З дротами».', at: [cx(c), cz(c)], act: 'route', route: t.route }; }
		if (rail && !this.mayTurn()) return { brief: 'немає де розвернутися', why: 'Колія є, але повернутися назад потяг не може: розворот на місці й рух задки заборонено.', fix: 'Прокладіть петлю за станцією або дозвольте здавати задки в «Меню», «Правила залізниці».', at: null };
		if (rail && this.ways.size + this.oneWay.size) return { brief: 'не пускає напрямок', why: 'Колія є, але стрілка напрямку або світлофор з одного боку не дає проїхати всім маршрутом.', fix: 'Натисніть на цей світлофор ще раз, щоб він світив в обидва боки, або приберіть зайву стрілку інструментом «Напрямок».', at: pos };
		return { brief: 'немає де повернути', why: `${rail ? 'Колія' : 'Дорога'} є, але повороти на ній не дають проїхати всім маршрутом.`, fix: rail ? 'Доведіть колію до обох країв станції або прокладіть її заново без різких відгалужень.' : 'З\'єднайте дорогу з іншого боку зупинки.', at: pos };
	},
	/** Вантаж, якого на маршруті вже ніхто не приймає. */
	stale(t) { return t.cars.filter(w => w.n >= 1 && !t.stops.some(b => this.serves(this.stop(b)).some(q => q.id !== w.from && this.takes(q, w.cargo)))); },
	dump(t) { for (const w of this.stale(t)) w.n = 0; },
	/** Чому транспорт їздить порожнім. */
	hungry(t) {
		const from = [...new Set(this.forecast(t.stops, t).map(o => o.from))];
		if (!from.length) return { brief: 'нема чого возити', why: 'Поруч із зупинками маршруту немає пари, де один віддає вантаж, а інший його приймає.', fix: 'Продайте цей транспорт або поставте зупинку біля потрібного виробництва й пустіть новий.' };
		if ((t.idle || 0) < t.stops.length * 2) return null;
		const dry = from.filter(s => SITES[s.kind].turn && (s.stock[SITES[s.kind].turn] || 0) < 3).map(s => [s, SITES[s.kind].take.filter(c => (s.stock[c] || 0) < 1)]).filter(q => q[1].length);
		if (dry.length === from.length) { const [s, need] = dry[0]; return { brief: 'завод стоїть без сировини', why: `${s.name} нічого не виробляє: немає сировини (${need.map(c => CARGO[c].name).join(', ')}).`, fix: 'Спершу привезіть сюди сировину іншим маршрутом.', at: [s.x + 0.5, s.z + 0.5] }; }
		return { brief: 'їздить порожнім', why: `Вантажу замало: ${from.map(s => s.name).join(', ')}. Його забирають швидше, ніж він з'являється.`, fix: 'Зменште кількість транспорту тут, покращіть виробництво або ввімкніть «Чекати повного».' };
	},
	/** Чому транспорт давно стоїть. */
	jam(t) {
		if (t.plane !== undefined) { const st = this.stop(t.stops[t.next]), air = t.loop !== undefined; return t.stuck > 45 ? { brief: air ? 'довго кружляє' : 'довго чекає на землі', why: air ? `В аеропорту «${st.name}» немає вільної стоянки або зайнята смуга.` : t.state === 'depot' ? `В аеропорту «${st.name}» зайнято всі три стоянки.` : 'Смуга весь час зайнята іншими літаками.', fix: 'Літаків забагато для цього аеропорту. Збудуйте поруч ще один, зменште кількість літаків або вимкніть «Чекати повного салону».', at: this.place(t) } : null; }
		if (!(t.still > WAIT)) return null; const kind = this.kindOf(t), pos = this.place(t);
		if (kind === 'ship') return { brief: 'довго чекає причалу', why: `Причал «${this.stop(t.stops[t.next]).name}» довго зайнятий.`, fix: 'Поставте ще один порт поруч або вимкніть «Чекати повного трюму» в корабля біля причалу.', at: pos };
		if (kind === 'car') {
			const block = this.trains.find(q => { if (q.state === 'depot') return false; for (let k = 0; k < trainLength(q.cars.length) + 0.3; k += 0.3) { const [x, z] = this.at(q.path, q.s - k); if (Math.hypot(x - pos[0], z - pos[1]) < 1.6) return true; } return false; });
			if (block && block.state !== 'run') return { brief: 'переїзд зайнятий', why: `На переїзді стоїть потяг «${block.name}».`, fix: block.state === 'lost' ? 'Спершу полагодьте колію цього потяга.' : 'Відсуньте переїзд далі від станції.', at: pos };
			if (t.hold) return { brief: 'чекає місця на складі', why: `Усі місця для вантажівок зайняті: «${this.stop(t.stops[t.next])?.name}».`, fix: this.stop(t.stops[t.next])?.gate === undefined ? 'Зробіть склад більшим або поставте ще один поруч' : 'Покращте склад заводу: місць для вантажівок стане більше', at: pos };
			return { brief: 'стоїть у заторі', why: 'Попереду довга черга машин.', fix: 'Поставте другу зупинку, світлофор на перехресті або зменште кількість машин.', at: pos };
		}
		const block = t.block && this.train(t.block), ring = this.knot(t);
		if (ring) return { bad: true, brief: 'потяги чекають одне на одного', why: `Розминутися ніде: ${ring.map(q => `«${q.name}»`).join(', ')} стоять одне в одного на дорозі.`, fix: 'Поставте світлофори, щоб було де чекати, додайте станціям другу колію зі стрілкою або роз\'їзд посеред лінії. Щоб розчистити зараз, заберіть потяг із колії: він вийде знову сам.', at: pos, act: 'rescue' };
		if (!block) return { brief: 'довго стоїть', why: 'Потяг чекає на сигнал.', fix: 'Перевірте світлофори попереду.', at: pos, act: 'rescue' };
		return { brief: 'колія довго зайнята', why: block.state === 'load' ? `На платформі стоїть «${block.name}»${block.full ? ' і чекає повних вагонів' : ''}.` : `Дорогу займає «${block.name}».`, fix: 'Додайте станції ще одну колію поруч або поставте світлофори, щоб поділити лінію на ділянки.', at: pos, act: 'rescue' };
	},
	/** Номер власника; усе, що було до спільної гри, належить лідерові. */
	holder(o) { return this.team?.players[o?.own] ? o.own : 0; },
	/** Чи стосується місто s гравця p: він має тут службу, споруду чи зупинку або звідси їздить його машина служби kind. */
	tied(s, p, kind) {
		if (!this.team) return true; const mine = o => this.holder(o) === p;
		return s.civic.some(mine) || this.helpers(s, kind).some(u => mine(this.civic(u.civic))) || [...this.stations, ...this.halts].some(q => mine(q) && this.serves(q).includes(s));
	},
	/** Проблеми, найважливіші перші: [{key, bad, title, who, brief, why, fix, at, act}]. me: у спільній грі лише проблеми цього гравця, -1 означає всі. */
	problems(me = -1) {
		const his = o => !this.team || me < 0 || this.holder(o) === me;
		const out = new Map(), add = (t, code, bad, p, act) => {
			const key = `${code}:${t.route}:${p.brief}`, had = out.get(key); if (had) { had.list.push(t); return; }
			out.set(key, { key, bad, list: [t], act, ...p, at: p.at || null });
		};
		for (const t of this.fleet()) {
			if (!his(t) || (t.state === 'depot' && t.home)) continue;
			let p = null; const sea = t.ship !== undefined;
			if (this.kindOf(t) === 'train' && t.state === 'depot' && t.stuck > 60) { const q = this.train(t.block), shed = this.shed(t.shed); add(t, 'gate', !!t.shut, t.shut ? { brief: 'з депо немає шляху', why: `«${shed?.name || 'Депо'}» не з'єднане колією зі станцією маршруту.`, fix: 'Підведіть колію до воріт депо або перевірте стрілки напрямку.', at: this.placeTrain(t) } : { brief: 'не може виїхати', why: `Колія зайнята${q ? `: там «${q.name}»` : ''}.`, fix: 'Потягів більше, ніж вільних колій. Додайте станції ще одну колію або зменште кількість потягів.', at: this.placeTrain(t) }); continue; }
			if (t.state === 'lost' || (sea && t.stops.some((s, i) => { const b = this.berth(this.stop(s)); return !this.seaWay([cx(b), cz(b)], this.stop(t.stops[(i + 1) % t.stops.length])); }))) p = this.severed(t);
			if (p) { add(t, 'path', true, p); continue; }
			const old = this.stale(t);
			if (old.length) { const what = CARGO[old[0].cargo].name; add(t, 'stale', true, { brief: 'вантаж нікому не потрібен', why: `Везе вантаж (${what}), якого на цьому маршруті вже ніхто не приймає, і тому не бере нового.`, fix: 'Викиньте цей вантаж або поверніть виробництво, яке його приймало.' }, 'dump'); continue; }
			if ((p = this.jam(t))) add(t, 'jam', !!p.bad, p, p.act);
			else if ((p = this.hungry(t))) add(t, 'empty', false, p);
		}
		const list = [...out.values()].map(p => ({ ...p, title: names(p.list), who: p.list.map(t => t.id) }));
		for (const q of this.calls) if (!q.unit && q.age > 2 && (me < 0 || this.tied(this.sites[q.site], me, CALLS[q.kind].who))) { const k = CALLS[q.kind], s = this.sites[q.site], near = this.helpers(s, k.who).length > 0, who = CIVIC[k.who].name; list.push({ key: 'call:' + q.id, bad: q.kind === 'fire', title: s.name, who: [], brief: k.name.toLowerCase(), why: near ? `${k.on[0].toUpperCase() + k.on.slice(1)}, а всі машини зайняті.` : `${k.on[0].toUpperCase() + k.on.slice(1)}, а допомогти нікому.`, fix: near ? 'Зачекайте або збудуйте ще одну службу.' : `Збудуйте в місті: ${who.toLowerCase()}. Вона має стояти біля дороги, з'єднаної з вулицями.`, at: [cx(q.cell), cz(q.cell)] }); }
		if (this.money < 0) list.push({ key: 'money', bad: true, title: 'Гроші закінчилися', who: [], brief: 'борг', why: `На рахунку ${Math.round(this.money)}: будувати й купувати не можна.`, fix: 'Візьміть кредит у «Фінансах» або продайте збитковий транспорт.', at: null, act: 'money' });
		for (const r of this.routes) if (his(r) && this.balance(r).bad && this.riders(r).some(t => !t.home) && !list.some(p => p.who.some(i => this.mover(i).route === r.id))) list.push({ key: 'loss:' + r.id, bad: false, title: r.name, who: [], brief: 'збитковий', why: 'Маршрут за рік витратив більше, ніж заробив.', fix: 'Відкрийте його й подивіться, на що йдуть гроші.', at: null, act: 'route', route: r.id });
		return list.sort((a, b) => b.bad - a.bad);
	},
};

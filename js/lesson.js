// Навчання для новачка: веде за руку від першої вантажної станції до перших грошей. Його вибирають, коли створюють острів, а пропустити чи повернути можна будь-коли.
// Кроки самі бачать, що гравець усе зробив. «Зробити за мене» виконує крок тими самими командами, що й гравець.
import { CARGO, N, id, cx, cz } from './sim.js';
import { partners, gives } from './chains.js';

/** Найкраще місце вантажної станції біля об'єкта site, ближче до to: [клітинка, бік складу, клітинки] або null. */
function place(sim, site, to) {
	let best = null, top = 1e9; for (let z = site.z - 4; z <= site.z + site.size + 3; z++) for (let x = site.x - 4; x <= site.x + site.size + 3; x++) for (let dir = 0; dir < 4; dir++) {
		if (x < 3 || z < 3 || x > N - 4 || z > N - 4) continue; const c = id(x, z); if (sim.road[c] || sim.tree[c] && dir) continue; const p = sim.planDock(c, dir, 0, 0); if (p.why || !p.sites.includes(site) || p.side !== dir) continue; const d = Math.hypot(x - to.x, z - to.z) + p.cost / 90; if (d < top) { top = d; best = [c, dir, p.cells]; }
	} return best;
}
/** Дорога між двома станціями: [звідки, куди, ціна]. */
function track(sim, a, b) { const r = sim.planRoad(a, b, 0); return r && [a, b, r.cost]; }

/** kit: {btn, esc, sim(), run(name, args, then), act, look(), fly(x, z, d), save(step), moved()}. */
export function makeLesson(kit) {
	const L = { on: false, step: 0, had: false, a: null, b: null, cargo: 'coal', off: false }, { btn } = kit; let own = null, seen5 = '';
	const S = () => { const s = kit.sim(); if (s !== own) { own = s; if (L.a) { L.a = s.sites[L.a.id]; L.b = s.sites[L.b.id]; } } return s; }; // після скасування острів відкривається зі знімка, тож об'єкти вже інші
	const near = s => S().halts.filter(q => q.cargo && S().serves(q).includes(s)), P = () => near(L.a)[0], Q = () => near(L.b).find(q => q !== P()), stops = () => [P()?.id, Q()?.id], ready = () => !!(P() && Q()), linked = (a, b) => !!S().roadRoute(S().goalsOf(a)[0], b), joined = () => ready() && linked(P(), Q()) && linked(Q(), P());
	const depot = () => joined() && typeof S().carStart(stops(), 1) !== 'string', mine = () => S().cars.find(t => ready() && t.stops.includes(P().id) && t.stops.includes(Q().id)), c = s => [s.x + (s.size - 1) / 2, s.z + (s.size - 1) / 2];
	const lay = (from, to) => { const w = place(S(), from, to); return w && ['dock', [w[0], w[1], 0, 0]]; }, all5 = () => { const p = c(L.a), q = c(L.b); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(p[0] - q[0], p[1] - q[1]) * 1.7]; };
	/** Кроки: заголовок, пояснення, чи зроблено, що підсвітити, куди показати, як зробити за гравця. */
	const STEPS = [
		{ name: 'Огляньте острів', text: () => 'Тягніть острів мишею або пальцем. Коліщатко чи два пальці наближають, права кнопка миші повертає камеру.', done: () => kit.moved(), free: true, at: () => [] },
		{ name: () => `Станція: ${L.a.name}`, text: () => `Тут видобувають вантаж: ${CARGO[L.cargo].name.toLowerCase()}. Натисніть «Будувати», відкрийте «Транспорт», виберіть «Вантажна» й натисніть там, де показує стрілка. R повертає станцію.`, done: () => !!P(), glow: ['group roads', 'tool dock'], at: () => { const w = once('a', () => place(S(), L.a, L.b)); return w ? [[w[2], 'Станція тут']] : []; }, go: () => lay(L.a, L.b), see: () => spot('a', L.a, L.b) },
		{ name: () => `Станція: ${L.b.name}`, text: () => 'Сюди вантаж треба привезти. Поставте другу станцію так само.', done: ready, glow: ['group roads', 'tool dock'], at: () => { const w = once('b', () => place(S(), L.b, L.a)); return w ? [[w[2], 'Станція тут']] : []; }, go: () => lay(L.b, L.a), see: () => spot('b', L.b, L.a) },
		{ name: 'З\'єднайте станції дорогою', text: () => 'Виберіть «Дорога» й протягніть від однієї станції до другої. Помилилися? Натисніть стрілку «Скасувати», і гроші повернуться.', done: joined, glow: ['group roads', 'tool road'], at: () => (ready() ? [[[P().cells[0]], 'Звідси'], [[Q().cells[0]], 'Сюди']] : []), go: () => ready() && ['road', [P().cells[0], Q().cells[0], 0]], see: all5 },
		{ name: 'Поставте депо', text: () => 'Машини виїжджають із депо. Виберіть «Депо» й поставте його впритул до дороги.', done: depot, glow: ['group roads', 'tool depot'], at: () => { const w = yard(); return w ? [[[w[0]], 'Депо тут']] : []; }, go: () => { const w = yard(); return w && ['depot', w]; }, see: () => { const w = yard(); return w ? [cx(w[0]), cz(w[0])] : c(L.a); } },
		{ name: 'Купіть вантажівку', text: () => 'Виберіть «Машина», натисніть спершу на одну станцію, потім на другу, а тоді «Випустити».', done: () => !!mine(), glow: ['group roads', 'tool car', 'hire'], at: () => (ready() ? [[P().cells, '1'], [Q().cells, '2']] : []), go: () => ready() && ['car', [1, stops()]], see: all5 },
		{ name: 'Перші гроші', text: () => 'Вантажівка завантажується й везе вантаж. Гроші прийдуть, щойно вона розвантажиться. Час можна пришвидшити: натисніть на дату внизу.', done: () => S().cars.some(t => t.earned > 0), glow: [], at: () => [], fast: true, see: all5 },
		{ name: 'Готово, ви перевізник!', text: () => 'Далі відкрийте «Дерево розвитку»: виконуйте завдання й купуйте залізницю, кораблі, літаки та нові заводи. Якщо заблукали, відкрийте «Мапа». Удачі!', done: () => true, last: true, glow: ['tree'], at: () => [] },
	];
	const spot = (k, s, to) => { const w = once(k, () => place(S(), s, to)), p = c(s); return w ? [(p[0] + cx(w[2][1])) / 2, (p[1] + cz(w[2][1])) / 2] : p; }; // між об'єктом і місцем станції, щоб було видно обидва
	const memo = {}, once = (k, f) => { const key = kit.rev() + ':' + L.a.id; if (memo[k]?.key !== key || memo[k].sim !== S()) memo[k] = { key, sim: S(), at: f() }; return memo[k].at; };
	let yards = null; // місце депо біля дороги, ближче до першої станції
	function yard() {
		if (!joined()) return null; const key = kit.rev(); if (yards?.key === key && yards.sim === S()) return yards.at; const sim = S(), m = P().cells[0]; yards = { key, sim, at: null }; let top = 1e9;
		for (let z = Math.max(2, cz(m) - 9); z <= Math.min(N - 3, cz(m) + 9); z++) for (let x = Math.max(2, cx(m) - 9); x <= Math.min(N - 3, cx(m) + 9); x++) { const k = id(x, z), d = Math.hypot(x - cx(m), z - cz(m)); if (d >= top) continue; const w = sim.planDepot(k, 0), by = w.linked && sim.next(k, w.dir); if (w.why || !w.linked || sim.haltAt[by]) continue; if (!sim.roadRoute(by * 4 + w.dir, P())) continue; top = d; yards.at = [k, w.dir]; } return yards.at;
	}
	/** Обирає для навчання найпростішу пару: шахту й того, кому везти. */
	L.pick = () => {
		const s = S(), at = kit.look(), list = [], tried = new Set(); for (const cargo of ['coal', 'wood', 'iron', 'grain']) for (const a of s.sites) { if (a.dead || a.veil || s.shut(a) || !gives(a.kind, cargo)) continue; const b = partners(s, a, cargo, true, 1)[0]; if (!b) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 9 || d > 42 || tried.has(a.id + ',' + b.id)) continue; tried.add(a.id + ',' + b.id); list.push([Math.abs(d - 15) + Math.hypot(a.x - at.x, a.z - at.z) * 0.2 + (cargo === 'coal' ? 0 : 5), a, b, cargo]); }
		let spare = null; for (const [, a, b, cargo] of list.sort((p, q) => p[0] - q[0]).slice(0, 14)) { const p = place(s, a, b), q = p && place(s, b, a); if (!q) continue; const r = track(s, p[0], q[0]); if (!r) continue; const all = r[2] + 1200; if (!spare || all < spare[0]) spare = [all, a, b, cargo, p, q]; if (all < s.money * 0.55) { spare = [all, a, b, cargo, p, q]; break; } }
		if (!spare) return false; [, L.a, L.b, L.cargo] = spare; return true;
	};
	const enter = i => { L.step = Math.max(0, Math.min(STEPS.length - 1, i)); kit.reset?.(); L.had = STEPS[L.step].done(); const q = STEPS[L.step]; kit.save(L); if (q.see) kit.fly(...q.see()); };
	/** Починає або продовжує навчання. was: збережене {step, a, b, cargo}. */
	L.start = was => {
		const s = S(); L.a = L.b = null; yards = null; if (was?.a !== undefined && s.sites[was.a] && s.sites[was.b] && !s.sites[was.a].dead && !s.sites[was.b].dead) { L.a = s.sites[was.a]; L.b = s.sites[was.b]; L.cargo = was.cargo; } else if (!L.pick()) return false;
		L.on = true; L.off = false; enter(was?.step || 0); return true;
	};
	L.stop = () => { L.on = false; L.off = true; kit.save(L); };
	const over = (i, to) => { while (STEPS[i]?.skip?.()) i += to; return i; };
	L.next = () => { if (STEPS[L.step].last) { L.on = false; kit.save(null); return true; } enter(over(L.step + 1, 1)); return false; }; L.back = () => enter(over(L.step - 1, -1));
	/** Чотири рази на секунду: чи зроблено крок. Повертає true, коли він щойно виконаний. */
	L.tick = () => {
		if (!L.on || STEPS[L.step].last) return false; const s = S(), key = [kit.rev(), s.halts.length, s.cars.length, L.step].join(); if (L.a.dead || L.b.dead) { L.stop(); return false; }
		if (key !== seen5) { seen5 = key; for (let i = 1; i < L.step; i++) if (!STEPS[i].skip?.() && !STEPS[i].done()) { enter(i); return false; } } // зроблене скасували або знесли
		if (L.had) return false; if (!STEPS[L.step].done()) return false; L.next(); return true;
	};
	L.go = () => { const w = STEPS[L.step].go?.(); if (!w) return false; kit.run(w[0], w[1]); return STEPS[L.step].done(); };
	L.show = () => { const q = STEPS[L.step]; if (q.see) kit.fly(...q.see()); };
	/** Стрілки над островом: [{at: [x, z], text}]. */
	L.marks = () => (L.on && !L.had ? STEPS[L.step].at().map(([cells, text]) => ({ at: [cells.reduce((n, k) => n + cx(k), 0) / cells.length, cells.reduce((n, k) => n + cz(k), 0) / cells.length], text })) : []);
	L.glow = () => (L.on && !L.had ? STEPS[L.step].glow || [] : []); L.count = () => STEPS.length;
	L.html = () => {
		const q = STEPS[L.step], name = typeof q.name === 'function' ? q.name() : q.name, list = STEPS.filter(k => !k.skip?.()), at = list.indexOf(q) + 1;
		return `<span class="badge" style="background:#2f7fd1">Навчання</span> <small>Крок ${at} із ${list.length}</small><div class="bar"><i style="width:${100 * at / list.length}%"></i></div><p style="margin-top:8px"><b>${kit.esc(name)}</b></p><p class="lesson5">${kit.esc(q.text())}</p>${L.had && !q.last && !q.free ? '<p class="good"><i>✓</i> <b>Уже зроблено</b></p>' : ''}<div class="wrap">${L.step ? btn('lesson back', 'Назад') : ''}${q.last ? btn('lesson next', 'Завершити', 'main') : L.had || q.free ? btn('lesson next', 'Далі', 'main') : ''}${q.see && !q.last ? btn('lesson show', 'Показати') : ''}${q.go && !L.had ? btn('lesson go', 'Зробити за мене') : ''}${q.fast ? btn('speed 4', '4×') : ''}${q.last ? '' : btn('lesson stop', 'Пропустити')}</div>`;
	};
	return L;
}

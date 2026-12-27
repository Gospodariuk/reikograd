// Екран «Дерево розвитку»: картки вузлів із лініями між ними, а поруч подробиці вибраного вузла. Самі правила в tree.js.
import { tr } from './lang.js';
import { SITES, CARGO } from './sim.js';
import { NODES, nodeOf, givesOf } from './tree.js';
import { ERAS } from './ages.js';

const LOCK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0110 0v3" fill="none" stroke="#5d6683" stroke-width="2.600"/><rect x="4" y="10.500" width="16" height="11" rx="3" fill="#aab4cc" stroke="#5d6683" stroke-width="1.600"/></svg>';
const NAMES = { road0: 'Машини', rail0: 'Залізниця', sea0: 'Кораблі', air1: 'Літаки', grid: 'Електромережа' };
const OWN = { car: 'Машини й автобуси на острові', bus: 'Автобуси на острові', truck: 'Вантажівки на острові', train: 'Потяги на острові', ship: 'Кораблі на острові', plane: 'Літаки на острові' };
const TABS = { work: 'Заводи', road: 'Машини', rail: 'Потяги', sea: 'Кораблі', air: 'Літаки' };
/** Колір кожного виду вузлів. */
const TINT = { work: '#23894f', road: '#d9571f', rail: '#2676c9', sea: '#0b8a93', air: '#7d4fe0' };
/** Розміри дерева в точках: стовпець, рядок, картка, місце над першим рядком і проміжок між епохами. */
const COL = 208, ROW = 164, CARD = [142, 96], TOP = 92, GAP = 34, MID = CARD[1] / 2;
const left = q => q.x * COL + q.t * GAP + 44, high = q => q.y * ROW + TOP;
/** Епохи: [перший стовпець, останній]. */
const AGES = ERAS.map((_, t) => { const l = NODES.filter(q => q.t === t).map(q => q.x); return [Math.min(...l), Math.max(...l)]; });
const WIDE = Math.max(...NODES.map(left)) + COL + 10, HIGH = Math.max(...NODES.map(high)) + ROW - 20;
/**
 * Шляхи ліній: [звідки, куди, d]. Лінія йде рівно, а між стовпцями повертає; якщо на її рядку стоїть картка, вона обходить її між рядками.
 * Лінії різних вузлів не лягають одна на одну: у кожного проміжку є свої доріжки, а лінії з одного вузла йдуть разом.
 */
const PATHS = (() => {
	const at = new Set(NODES.map(q => q.x + ' ' + q.y)), free = (y, a, b) => { for (let x = a; x <= b; x++) if (at.has(x + ' ' + y)) return false; return true; }, rails = {}, runs = [];
	const lane = (key, who, a, b) => { const l = rails[key] ??= [], lo = Math.min(a, b) - 12, hi = Math.max(a, b) + 12; let k = l.findIndex(r => r.every(s => s[0] === who || s[2] < lo || s[1] > hi)); if (k < 0) k = l.push([]) - 1; l[k].push([who, lo, hi]); return k; };
	const start = [...Array(1 + Math.max(...NODES.map(q => q.x))).keys()].map(x => left(NODES.find(q => q.x === x)));
	for (const q of NODES) for (const p of q.up.map(nodeOf)) {
		const a = p.x, b = q.x, y0 = high(p) + MID, y1 = high(q) + MID, r = { p, q, y0, y1, turns: [] }; runs.push(r);
		if (p.y === q.y && free(p.y, a + 1, b - 1)) continue; // прямо
		if (free(p.y, a + 1, b - 1)) r.turns.push([b, y0, y1]); else if (free(q.y, a + 1, b - 1)) r.turns.push([a + 1, y0, y1]);
		else { const edge = q.y > p.y ? p.y + 1 : p.y, k = lane('h' + edge, p.id, start[a], start[b]), y = edge * ROW + TOP - 45 + (k % 6) * 6; r.turns.push([a + 1, y0, y], [b, y, y1]); }
	}
	for (const r of runs) for (const t of r.turns) t.push(lane('v' + t[0], r.p.id, t[1], t[2]));
	return runs.map(({ p, q, y0, y1, turns }) => {
		let d = `M${left(p) + CARD[0]} ${y0}`; for (const [x, ya, yb, k] of turns) { const n = rails['v' + x].length, at = start[x] - 14 - (n < 2 ? 14 : k * Math.min(9, 54 / (n - 1))), dy = yb - ya, ry = Math.sign(dy) * Math.min(14, Math.abs(dy) / 2), rx = Math.min(12, Math.abs(ry)); d += `H${at - rx}Q${at} ${ya} ${at} ${ya + ry}V${yb - ry}Q${at} ${yb} ${at + rx} ${yb}`; }
		return [p, q, `${d}H${left(q)}`];
	});
})();
/** Межі масштабу дерева. */
const NEAR = 1.8, AWAY = 0.12;
/** Що ще дає вузол, крім моделей і заводів. */
const ALSO = { rail0: 'станції, депо й світлофори', sea0: 'порти', air1: 'аеропорти', grid: 'лінії струму' };

/** kit: {btn, esc, fmt, ic, coin, picture, vista, sim(), fresh(q): картинки того, що відкриває вузол}. */
export function makeStudy(kit) {
	const { btn, fmt, ic, picture, vista } = kit, S = { on: false, tab: '', at: '', z: 1 }, sim = () => kit.sim();
	/** Модель, якою показуємо вузол транспорту: [вид, номер, вантаж, модель]. */
	const star = q => { const g = givesOf(q), kind = ['locos', 'ships', 'planes', 'cars'].find(k => g[k].length), l = g[kind], [i, m] = kind === 'cars' && l[1] ? l[1] : l[0]; return [{ locos: 'loco', ships: 'ship', planes: 'plane', cars: 'car' }[kind], i, kind === 'cars' ? (m.bus ? 'pax' : 'coal') : kind === 'ships' ? 'toys' : kind === 'planes' ? (m.pax ? 'pax' : 'toys') : '', m]; };
	S.name = q => NAMES[q.id] || (q.icon ? CARGO[q.icon].name : q.sites.length ? SITES[q.sites[0]].name : way(q) ? way(q)[2].full : star(q)[3].kind);
	/** Вузол, що відкриває лише дорогу або колію: [картинка, номер, шлях]. */
	function way(q) { const g = givesOf(q); if (['locos', 'cars', 'ships', 'planes'].some(k => g[k].length)) return null; return g.roads[0] ? ['ui-road', ...g.roads[0]] : g.rails[0] ? ['ui-rail', ...g.rails[0]] : null; }
	S.pic = q => { if (q.id === 'grid') return vista('ui-line'); if (q.sites.length) return vista('site-' + q.sites[q.sites.length - 1]); const w = way(q); if (w) return vista(w[0] + w[1]); const [k, i, c] = star(q); return picture(k, i, c, true); };
	/** Назва вузла з великої літери: у таблицях вантажі й моделі записані з малої. */
	S.title = q => `<b class="cap">${S.name(q)}</b>`;
	S.gives = q => { const g = givesOf(q); return { ride: [...g.locos, ...g.cars, ...g.ships, ...g.planes].map(x => x[1]), sites: q.sites, ways: [...g.rails, ...g.roads].map(x => x[1]), also: ALSO[q.id] }; };
	/** Скільки зроблено з найвідсталішого завдання, від 0 до 1. */
	const part = q => Math.min(1, ...sim().jobs(q).map(j => j[2] / j[3]));
	const maker = c => Object.keys(SITES).find(k => (SITES[k].turn === c || c in SITES[k].make) && !sim().shut({ kind: k }));
	const label = ([kind, what]) => (kind === 'make' ? `${ic(what)} <span class="cap">${CARGO[what].name}</span>` : kind === 'all' ? 'Перевезено будь-якого вантажу' : OWN[what]);
	const bar = (a, b) => `<div class="bar"><i style="width:${Math.min(100, 100 * a / b)}%"></i></div>`;
	const buy = q => { const s = sim(), p = s.priceOf(q); return btn('learn ' + q.id, `Купити за ${fmt(p)}`, 'main', s.money < p); };
	/** Скільки вузлів уже досліджено, але ще не куплено. */
	S.waiting = () => { const s = sim(); return s.grows() ? NODES.filter(q => q.price && s.stateOf(q) === 'ready').length : 0; };
	const hue = q => TINT[q.tab];
	const card = q => {
		const s = sim(), st = s.stateOf(q), p = st === 'study' ? part(q) : 0;
		return `<button data-act="leaf ${q.id}" class="leaf5 ${st}${S.at === q.id ? ' on' : ''}${S.tab && S.tab !== q.tab ? ' off5' : ''}${/\p{L}{18}/u.test(tr(S.name(q))) ? ' long5' : ''}" style="left:${left(q)}px;top:${high(q)}px;--c:${hue(q)}" aria-pressed="${S.at === q.id}"><i class="pic ${S.pic(q)}" aria-hidden="true"></i>${S.title(q)}${st === 'ready' || st === 'wait' ? `<span class="foot5"><strong>${kit.coin()}${fmt(s.priceOf(q))}</strong></span>` : st === 'study' ? `<span class="foot5">${bar(p, 1)}<small>${Math.floor(p * 100)}%</small></span>` : ''}${st === 'have' ? '<em class="mark5">✓</em>' : st === 'far' || st === 'wait' ? `<em class="mark5">${LOCK}</em>` : ''}</button>`;
	};
	/** Лінії між картками, як на схемі метро. Шлях до вибраного вузла підсвічено. */
	const lines = () => {
		const s = sim(), road = new Set([S.at]); for (const id of road) for (const k of nodeOf(id)?.up || []) if (!s.knows(id)) road.add(k);
		return PATHS.map(([p, q, d]) => { const st = s.knows(p.id) ? (s.knows(q.id) ? 'have' : s.reachable(q) ? 'next' : 'soon') : '', on = road.has(q.id) && road.has(p.id) && !s.knows(q.id); return [({ soon: 1, have: 2, next: 3 }[st] || 0) + (on ? 4 : 0), d, st + (on ? ' trace' : S.tab && S.tab !== q.tab && S.tab !== p.tab ? ' off5' : ''), hue(p)]; })
			.sort((a, b) => a[0] - b[0]).map(([, d, c, h]) => `<path class="rim5 ${c}" d="${d}"/><path class="${c}" style="--c:${h}" d="${d}"/>`).join('');
	};
	/** Смуга епохи за картками: назва, рік і скільки в ній відкрито. */
	const age5 = ([a, b], t) => { const l = NODES.filter(q => q.t === t && q.price), n = l.filter(q => sim().knows(q.id)).length, x = left({ x: a, t }) - 36; return `<div class="age5${t > sim().era.n ? ' later5' : ''}" style="left:${x}px;width:${(b - a + 1) * COL + GAP - 8}px;--c:${ERAS[t].color}"><h3><span>${ERAS[t].name}</span><small>${n} із ${l.length}</small></h3></div>`; };
	const wood = () => `<div class="room5" style="--wide:${WIDE}px;--high:${HIGH}px"><div class="wood5">${AGES.map(age5).join('')}<svg viewBox="0 0 ${WIDE} ${HIGH}" aria-hidden="true">${lines()}</svg>${NODES.map(card).join('')}</div></div>`;
	const detail = () => {
		const s = sim(), q = nodeOf(S.at); if (!q) return ''; const st = s.stateOf(q), need = q.up.map(nodeOf), then = NODES.filter(p => p.up.includes(q.id)), past = p => s.knows(p.id) || (st === 'far' && s.era.done.includes(p.id)), jobs = s.jobs(q);
		return `<div class="row"><i class="pic ${S.pic(q)}" aria-hidden="true"></i><div class="grow"><h2 class="cap">${S.name(q)}</h2><small class="${st === 'have' || st === 'ready' || st === 'wait' ? 'good' : 'muted'}">${{ have: 'Уже відкрито', ready: 'Вивчено, можна купити', wait: 'Вивчено, спершу купіть попереднє', study: 'Вивчаємо: виконайте завдання', far: 'Спершу вивчіть попереднє' }[st]}</small></div></div>`
			+ (st === 'ready' ? buy(q) + (s.money < s.priceOf(q) ? '<p class="muted">Ще бракує монет.</p>' : '') : '')
			+ (st === 'have' ? '' : (need.length && (st === 'far' || st === 'wait') ? `<div><h3>${st === 'far' ? 'Потрібно вивчити' : 'Потрібно купити'}</h3><div class="wrap">${need.map(p => `<button data-act="leaf ${p.id}" class="${past(p) ? 'done5' : ''}">${past(p) ? '✓ ' : ''}<span class="cap">${S.name(p)}</span></button>`).join('')}</div></div>` : '')
				+ `<div class="jobs5"><h3>Завдання</h3>${jobs.map(j => { const ok = st === 'ready' || st === 'wait' || j[2] >= j[3], at = !ok && j[0] === 'make' && maker(j[1]); return `<div class="row"><div class="grow"><p>${label(j)}</p>${bar(ok ? 1 : j[2], ok ? 1 : j[3])}<small class="muted">${fmt(Math.min(j[2], j[3]))} із ${fmt(j[3])}</small></div>${ok ? '<b class="good">✓</b>' : at ? btn('where ' + at, 'Де?') : ''}</div>`; }).join('')}</div>`
				+ (st === 'ready' ? '' : st === 'wait' ? `<p class="muted">Купити за ${fmt(s.priceOf(q))}</p>` : `<p class="muted">Нагорода за завдання: ${fmt(s.bonusOf(q))}. Потім купити за ${fmt(s.priceOf(q))}.</p>`))
			+ `<div><h3>Що відкриває</h3>${kit.fresh(S.gives(q))}</div>`
			+ (then.length ? `<div><h3>Веде до</h3><div class="wrap">${then.map(p => `<button data-act="leaf ${p.id}"><span class="cap">${S.name(p)}</span></button>`).join('')}</div></div>` : '');
	};
	S.shell = () => `<section class="card" role="dialog" aria-label="Дерево розвитку"><header></header><div class="split5"><div class="pane5"><div class="field5" tabindex="0"></div><div class="lens5"><button data-act="lens -1" aria-label="Віддалити">−</button><button data-act="lens 0" class="now5" aria-label="Звичайний масштаб">100%</button><button data-act="lens 1" aria-label="Наблизити">+</button><button data-act="lens all" aria-label="Показати все дерево"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div><aside></aside></div></section>`;
	/** Перемальовує лише те, що змінилося, тому дерево не стрибає під час гри. */
	S.draw = box => {
		if (!S.on) return; if (!box.firstChild) { box.innerHTML = S.shell(); grab(box.querySelector('.field5')); size(box.querySelector('.field5')); } const set = kit.paint, s = sim(), $ = q => box.querySelector(q);
		set($('header'), `<h2>Дерево розвитку</h2><small class="score5">${NODES.filter(q => q.price && s.knows(q.id)).length}/${NODES.filter(q => q.price).length}</small><nav>${Object.entries(TABS).map(([k, t]) => { const n = NODES.filter(q => q.tab === k && s.stateOf(q) === 'ready').length; return `<button data-act="grove ${k}" style="--c:${TINT[k]}" class="kind5 ${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}">${t}${n ? ` <i>${n}</i>` : ''}</button>`; }).join('')}</nav><b class="purse5">${kit.coin()}${fmt(s.money)}</b><button data-act="untree" aria-label="Закрити">×</button>`);
		set($('.field5'), wood()); set($('aside'), detail());
	};
	/** Відкриває дерево на вузлі id; без нього на тому, що зараз найближче. */
	S.open = id => {
		const s = sim(), best = NODES.filter(q => /ready|study/.test(s.stateOf(q))).sort((a, b) => (s.stateOf(b) === 'ready') - (s.stateOf(a) === 'ready') || part(b) - part(a))[0], q = nodeOf(id) || (S.at && nodeOf(S.at)) || best || NODES[0]; if (!S.on) S.tab = ''; S.on = true; S.at = q.id;
	};
	/** Показує в дереві лише один вид: решта блідне. Друге натискання повертає все. */
	S.turn = tab => { S.tab = S.tab === tab ? '' : tab; const s = sim(), l = NODES.filter(q => q.tab === tab), q = l.find(q => s.stateOf(q) === 'ready') || l.find(q => s.stateOf(q) === 'study') || l.find(q => !s.knows(q.id)) || l[0]; S.at = q.id; };
	/** Прокручує дерево так, щоб вибраний вузол було видно. */
	S.see = (box, soft) => { const f = box.querySelector('.field5'), el = f?.querySelector('.leaf5.on'); if (!el) return; const a = f.getBoundingClientRect(), b = el.getBoundingClientRect(); f.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2, top: b.top + b.height / 2 - a.top - a.height / 2, behavior: soft ? 'smooth' : 'auto' }); };
	/** Вибрали вузол у відкритому дереві: рухаємо його лише тоді, коли картку не видно. */
	S.glance = box => { S.draw(box); const f = box.querySelector('.field5'), el = f?.querySelector('.leaf5.on'); if (!el) return; const a = f.getBoundingClientRect(), b = el.getBoundingClientRect(); if (b.left < a.left || b.right > a.right || b.top < a.top || b.bottom > a.bottom) S.see(box, true); };
	/** Показує масштаб S.z на екрані. Здалеку на картках лишаються самі картинки. */
	const size = f => { f.style.setProperty('--z', S.z); f.classList.toggle('tiny5', S.z < 0.58); f.classList.toggle('speck5', S.z < 0.35); const b = f.parentNode.querySelector('.now5'); b.textContent = `${Math.round(S.z * 100)}%`; };
	/** Змінює масштаб так, щоб точка (x, y) екрана лишилася на місці. */
	const zoom = (f, z, x, y) => {
		const wood = f.querySelector('.wood5'), a = wood.getBoundingClientRect(), old = S.z; z = Math.max(AWAY, Math.min(NEAR, z)); if (Math.abs(z - old) < 0.001) return;
		S.z = z; size(f); const b = wood.getBoundingClientRect(); f.scrollBy(b.left + (x - a.left) / old * z - x, b.top + (y - a.top) / old * z - y);
	};
	/** Кнопки й клавіші масштабу: how це 1 ближче, -1 далі, 0 звичайний, all усе дерево. */
	S.lens = (box, how) => {
		const f = box.querySelector('.field5'); if (!f) return; const r = f.getBoundingClientRect(), mid = [r.left + r.width / 2, r.top + r.height / 2];
		if (how === 'all') { const w = f.querySelector('.room5').getBoundingClientRect(); zoom(f, Math.min(1, S.z * (f.clientWidth - 4) / w.width, S.z * (f.clientHeight - 4) / w.height), ...mid); f.scrollTo(0, 0); } else { zoom(f, +how ? S.z * (+how > 0 ? 1.25 : 0.8) : 1, ...mid); if (!+how) S.see(box); }
	};
	/** Дерево можна тягнути мишею; пальцем воно гортається саме. Коліщатко й два пальці міняють масштаб. */
	function grab(f) {
		f.addEventListener('wheel', e => { // рух двома пальцями по сенсорній панелі гортає, коліщатко наближає
			if (!e.ctrlKey && (e.shiftKey || e.deltaX || (!e.deltaMode && Math.abs(e.deltaY) < 40))) return; e.preventDefault(); const d = e.deltaMode ? e.deltaY * 33 : e.deltaY; zoom(f, S.z * Math.exp(-Math.max(-120, Math.min(120, d)) * (e.ctrlKey && Math.abs(d) < 40 ? 0.012 : 0.0016)), e.clientX, e.clientY);
		}, { passive: false });
		let pinch = 0; const span = e => { const [a, b] = e.touches; return [Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2]; };
		f.addEventListener('touchstart', e => { pinch = e.touches.length === 2 ? span(e) : 0; }, { passive: true }); f.addEventListener('touchend', () => { pinch = 0; });
		f.addEventListener('touchmove', e => { if (!pinch || e.touches.length !== 2) return; e.preventDefault(); const n = span(e); f.scrollBy(pinch[1] - n[1], pinch[2] - n[2]); zoom(f, S.z * n[0] / Math.max(1, pinch[0]), n[1], n[2]); pinch = n; }, { passive: false });
		let from = null, moved = false; f.addEventListener('pointerdown', e => { moved = false; if (e.pointerType === 'mouse') from = [e.clientX, e.clientY, f.scrollLeft, f.scrollTop]; });
		addEventListener('pointermove', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; if (Math.hypot(x, y) > 8) moved = true; if (moved) f.scrollTo(from[2] - x, from[3] - y); }); addEventListener('pointerup', () => { from = null; });
		f.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
	}
	return S;
}

// Екран «Дерево розвитку»: картки вузлів із лініями між ними, а поруч подробиці вибраного вузла. Самі правила в tree.js.
import { SITES, CARGO } from './sim.js';
import { NODES, nodeOf, givesOf } from './tree.js';

const LOCK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0110 0v3" fill="none" stroke="#5d6683" stroke-width="2.600"/><rect x="4" y="10.500" width="16" height="11" rx="3" fill="#aab4cc" stroke="#5d6683" stroke-width="1.600"/></svg>';
const NAMES = { road0: 'Машини', rail0: 'Залізниця', sea0: 'Кораблі', air1: 'Літаки', grid: 'Електромережа' };
const OWN = { car: 'Машини й автобуси на острові', bus: 'Автобуси на острові', truck: 'Вантажівки на острові', train: 'Потяги на острові', ship: 'Кораблі на острові', plane: 'Літаки на острові' };
const TABS = { work: 'Заводи', road: 'Машини', rail: 'Потяги', sea: 'Кораблі', air: 'Літаки' };
/** Підписи гілок транспорту: рядок дерева та його назва. */
const ROWS = { road: ['Туристичні автобуси', 'Міські автобуси', 'Вантажівки', 'Важкі вантажівки', 'Дороги'], rail: ['Паровози', 'Тепловози', 'Колії', 'Електровози', 'Швидкісні потяги', 'Майбутнє'], sea: ['Пасажирські та швидкі', 'Вантажні кораблі'], air: ['Пасажирські літаки', 'Вантажні літаки'] };
/** Що ще дає вузол, крім моделей і заводів. */
const ALSO = { rail0: 'станції, депо й світлофори', sea0: 'порти', air1: 'аеропорти', grid: 'лінії струму' };

/** kit: {btn, esc, fmt, ic, coin, picture, vista, sim(), fresh(q): картинки того, що відкриває вузол}. */
export function makeStudy(kit) {
	const { btn, fmt, ic, picture, vista } = kit, S = { on: false, tab: 'work', at: '' }, sim = () => kit.sim();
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
	const part = q => Math.min(1, ...sim().jobs(q).map(j => j[2] / j[3])), late = q => sim().jobs(q).reduce((a, b) => (b[2] / b[3] < a[2] / a[3] ? b : a));
	const maker = c => Object.keys(SITES).find(k => (SITES[k].turn === c || c in SITES[k].make) && !sim().shut({ kind: k }));
	const label = ([kind, what]) => (kind === 'make' ? `${ic(what)} <span class="cap">${CARGO[what].name}</span>` : kind === 'all' ? 'Перевезено будь-якого вантажу' : OWN[what]);
	const bar = (a, b) => `<div class="bar"><i style="width:${Math.min(100, 100 * a / b)}%"></i></div>`;
	const buy = q => { const s = sim(), p = s.priceOf(q); return btn('learn ' + q.id, `Купити за ${fmt(p)}`, 'main', s.money < p); };
	/** Найближче на панелі ліворуч: один вузол транспорту й один завод. Спершу те, що вже можна купити. */
	S.panel = () => {
		const s = sim(), pick = work => NODES.filter(q => (q.tab === 'work') === work).map(q => [q, s.stateOf(q)]).filter(q => q[1] === 'ready' || q[1] === 'study').map(([q, st]) => [q, st, st === 'ready' ? 2 - q.price / 1e6 : part(q) - q.price / 1e7]).sort((a, b) => b[2] - a[2])[0], list = [pick(false), pick(true)].filter(Boolean), paid = NODES.filter(q => q.price);
		return `<span class="badge">Розвиток</span> <small>Відкрито ${paid.filter(q => s.knows(q.id)).length} із ${paid.length}</small>`
			+ (list.map(([q, st]) => { const j = st === 'study' && late(q); return `<div class="step grow5"><div class="row"><button class="plain" data-act="leaf ${q.id}"><i class="pic ${S.pic(q)}" aria-hidden="true"></i>${S.title(q)}</button></div>${j ? `${bar(j[2], j[3])}<small class="muted">${label(j)}: ${fmt(j[2])} із ${fmt(j[3])}</small>` : buy(q)}</div>`; }).join('') || '<p><b>Усе дерево відкрито!</b></p>') + btn('tree', 'Дерево розвитку');
	};
	const card = q => {
		const s = sim(), st = s.stateOf(q), p = st === 'study' ? part(q) : 0;
		return `<button data-act="leaf ${q.id}" class="leaf5 ${st}${S.at === q.id ? ' on' : ''}" style="--x:${q.x};--y:${q.y}" aria-pressed="${S.at === q.id}"><i class="pic ${S.pic(q)}" aria-hidden="true"></i>${S.title(q)}<span class="foot5">${st === 'have' ? '<em>✓</em>' : st === 'ready' ? `<strong>${kit.coin()}${fmt(s.priceOf(q))}</strong>` : st === 'study' ? `${bar(p, 1)}<small>${Math.floor(p * 100)}%</small>` : LOCK}</span></button>`;
	};
	/** Лінії між картками: від правого краю попереднього вузла до лівого краю наступного. */
	const lines = list => list.flatMap(q => q.up.map(nodeOf).filter(p => p.tab === q.tab).map((p, i) => { const s = sim(), a = p.x + 0.86, b = q.x + 0.02, y0 = p.y + 0.42, y1 = q.y + 0.42, m = (a + b) / 2; return `<path class="${s.knows(p.id) ? s.knows(q.id) ? 'have' : 'next' : ''}${i ? ' side' : ''}" d="M${a} ${y0}C${m} ${y0} ${m} ${y1} ${b} ${y1}"/>`; })).join('');
	const wood = () => { const l = NODES.filter(q => q.tab === S.tab), w = Math.max(...l.map(q => q.x)) + 1, h = Math.max(...l.map(q => q.y)) + 1; return `<div class="wood5" style="--cols:${w};--rows:${h}"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${lines(l)}</svg>${(ROWS[S.tab] || []).map((t, y) => { const x = Math.min(...l.filter(q => q.y === y && q.up.length && q.x).map(q => q.x)); return `<small class="row5" style="--x:${x};--y:${y}">${t}</small>`; }).join('')}${l.map(card).join('')}</div>`; };
	const detail = () => {
		const s = sim(), q = nodeOf(S.at); if (!q) return ''; const st = s.stateOf(q), need = q.up.map(nodeOf), jobs = s.jobs(q);
		return `<div class="row"><i class="pic ${S.pic(q)}" aria-hidden="true"></i><div class="grow"><h2 class="cap">${S.name(q)}</h2><small class="${st === 'have' || st === 'ready' ? 'good' : 'muted'}">${{ have: 'Уже відкрито', ready: 'Вивчено, можна купити', study: 'Вивчаємо: виконайте завдання', far: 'Спершу відкрийте попереднє' }[st]}</small></div></div>`
			+ (st === 'ready' ? buy(q) + (s.money < s.priceOf(q) ? '<p class="muted">Ще бракує монет.</p>' : '') : '')
			+ (st === 'have' ? '' : (need.length && st === 'far' ? `<div><h3>Потрібно відкрити</h3><div class="wrap">${need.map(p => `<button data-act="leaf ${p.id}" class="${s.knows(p.id) ? 'done5' : ''}">${s.knows(p.id) ? '✓ ' : ''}<span class="cap">${S.name(p)}</span></button>`).join('')}</div></div>` : '')
				+ `<div class="jobs5"><h3>Завдання</h3>${jobs.map(j => { const ok = st === 'ready' || j[2] >= j[3], at = !ok && j[0] === 'make' && maker(j[1]); return `<div class="row"><div class="grow"><p>${label(j)}</p>${bar(ok ? 1 : j[2], ok ? 1 : j[3])}<small class="muted">${fmt(Math.min(j[2], j[3]))} із ${fmt(j[3])}</small></div>${ok ? '<b class="good">✓</b>' : at ? btn('where ' + at, 'Де?') : ''}</div>`; }).join('')}</div>`
				+ (st === 'ready' ? '' : `<p class="muted">Нагорода за завдання: ${fmt(s.bonusOf(q))}. Потім купити за ${fmt(s.priceOf(q))}.</p>`))
			+ `<div><h3>Що відкриває</h3>${kit.fresh(S.gives(q))}</div>`;
	};
	S.shell = () => `<section class="card" role="dialog" aria-label="Дерево розвитку"><header></header><div class="split5"><div class="field5" tabindex="0"></div><aside></aside></div></section>`;
	/** Перемальовує лише те, що змінилося, тому дерево не стрибає під час гри. */
	S.draw = box => {
		if (!S.on) return; if (!box.firstChild) { box.innerHTML = S.shell(); grab(box.querySelector('.field5')); } const set = (el, h) => { if (el.h !== h) el.innerHTML = el.h = h; }, s = sim(), $ = q => box.querySelector(q);
		set($('header'), `<h2>Дерево розвитку</h2><nav>${Object.entries(TABS).map(([k, t]) => { const n = NODES.filter(q => q.tab === k && s.stateOf(q) === 'ready').length; return `<button data-act="grove ${k}" class="${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}">${t}${n ? ` <i>${n}</i>` : ''}</button>`; }).join('')}</nav><b class="purse5">${kit.coin()}${fmt(s.money)}</b><button data-act="untree" aria-label="Закрити">×</button>`);
		$('.field5').dataset.tab = S.tab; set($('.field5'), wood()); set($('aside'), detail());
	};
	/** Відкриває дерево на вузлі id; без нього на тому, що зараз найближче. */
	S.open = id => {
		const s = sim(), best = NODES.filter(q => /ready|study/.test(s.stateOf(q))).sort((a, b) => (s.stateOf(b) === 'ready') - (s.stateOf(a) === 'ready') || part(b) - part(a))[0], q = nodeOf(id) || (S.at && nodeOf(S.at)) || best || NODES[0]; S.on = true; S.at = q.id; S.tab = q.tab;
	};
	S.turn = tab => { S.tab = tab; const s = sim(), l = NODES.filter(q => q.tab === tab), q = l.find(q => s.stateOf(q) === 'ready') || l.find(q => s.stateOf(q) === 'study') || l[0]; S.at = q.id; };
	/** Прокручує дерево так, щоб вибраний вузол було видно. */
	S.see = box => { const f = box.querySelector('.field5'), el = f?.querySelector('.leaf5.on'); if (!el) return; f.scrollTo({ left: el.offsetLeft - f.clientWidth / 2 + el.offsetWidth / 2, top: el.offsetTop - f.clientHeight / 2 + el.offsetHeight / 2 }); };
	/** Дерево можна тягнути мишею; пальцем воно гортається саме. */
	function grab(f) {
		let from = null, moved = false; f.addEventListener('pointerdown', e => { moved = false; if (e.pointerType === 'mouse') from = [e.clientX, e.clientY, f.scrollLeft, f.scrollTop]; });
		addEventListener('pointermove', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; if (Math.hypot(x, y) > 6) moved = true; if (moved) f.scrollTo(from[2] - x, from[3] - y); }); addEventListener('pointerup', () => { from = null; });
		f.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
	}
	return S;
}

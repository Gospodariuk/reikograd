// Екран «Дерево розвитку»: картки вузлів із лініями між ними, а поруч подробиці вибраного вузла. Самі правила в tree.js.
import { tr } from './lang.js';
import { SITES, CARGO } from './sim.js';
import { NODES, nodeOf, givesOf } from './tree.js';
import { ERAS } from './ages.js';

const LOCK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0110 0v3" fill="none" stroke="#5d6683" stroke-width="2.600"/><rect x="4" y="10.500" width="16" height="11" rx="3" fill="#aab4cc" stroke="#5d6683" stroke-width="1.600"/></svg>';
const NAMES = { road0: 'Машини', rail0: 'Залізниця', sea0: 'Кораблі', air1: 'Літаки', grid: 'Електромережа' };
const OWN = { car: 'Машини й автобуси на острові', bus: 'Автобуси на острові', truck: 'Вантажівки на острові', train: 'Потяги на острові', ship: 'Кораблі на острові', plane: 'Літаки на острові' };
const TABS = { work: 'Заводи', road: 'Машини', rail: 'Потяги', sea: 'Кораблі', air: 'Літаки' };
/** Підписи гілок транспорту: рядок дерева та його назва. */
const ROWS = { road: ['Туристичні автобуси', 'Міські автобуси', 'Вантажівки', 'Важкі вантажівки', 'Дороги'], rail: ['Паровози', 'Тепловози', 'Колії', 'Електровози', 'Швидкісні потяги', 'Майбутнє'], sea: ['Пасажирські та швидкі', 'Вантажні кораблі'], air: ['Пасажирські літаки', 'Вантажні літаки'] };
/** Кольори гілок транспорту, рядок за рядком. */
const HUES = { road: ['#d9571f', '#7d4fe0', '#2676c9', '#a87200', '#5d6b88'], rail: ['#4d5678', '#1f8f59', '#96632f', '#2676c9', '#d13a70', '#11859a'], sea: ['#11859a', '#2f5fc0'], air: ['#d9571f', '#7d4fe0'] };
/** Одне дерево з усіма гілками одна під одною. PLACE: де починається розділ [верх рамки, перший рядок, низ рамки, відстань між рядками], у висотах рядка. */
const TINT = { work: '#2f9e62', road: '#d9571f', rail: '#2676c9', sea: '#11859a', air: '#7d4fe0' }, FACE = { work: 'site-steelworks', road: ['car', 1, 'coal'], rail: ['loco', 0, ''], sea: ['ship', 0, 'toys'], air: ['plane', 0, 'pax'] };
const PLACE = {}; let WIDE = 0, HIGH = 0; for (const k in TABS) { const l = NODES.filter(q => q.tab === k), step = k === 'work' ? 0.82 : 1, from = HIGH + (k === 'work' ? 0.52 : 0.72), end = from + Math.max(...l.map(q => q.y)) * step + 0.8; PLACE[k] = [HIGH, from, end, step]; HIGH = end + 0.2; WIDE = Math.max(WIDE, ...l.map(q => q.x + 1.2)); }
const line = q => PLACE[q.tab][1] + q.y * PLACE[q.tab][3];
/** Межі масштабу дерева. */
const NEAR = 1.8, AWAY = 0.15;
/** Що ще дає вузол, крім моделей і заводів. */
const ALSO = { rail0: 'станції, депо й світлофори', sea0: 'порти', air1: 'аеропорти', grid: 'лінії струму' };

/** kit: {btn, esc, fmt, ic, coin, picture, vista, sim(), fresh(q): картинки того, що відкриває вузол}. */
export function makeStudy(kit) {
	const { btn, fmt, ic, picture, vista } = kit, S = { on: false, tab: 'work', at: '', z: 1 }, sim = () => kit.sim();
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
	/** Колір вузла: у транспорту колір гілки, у заводів колір епохи. */
	const hue = q => (HUES[q.tab] ? HUES[q.tab][q.y] : ERAS[q.t].color);
	/** Місце стовпця: перед гілками транспорту лишаємо простір, щоб лінії розходилися плавно. */
	const col = q => q.x + (HUES[q.tab] && q.x ? 0.25 : 0);
	const card = q => {
		const s = sim(), st = s.stateOf(q), p = st === 'study' ? part(q) : 0;
		return `<button data-act="leaf ${q.id}" class="leaf5 ${st}${S.at === q.id ? ' on' : ''}${/\p{L}{18}/u.test(tr(S.name(q))) ? ' long5' : ''}" style="--x:${col(q)};--y:${line(q)};--c:${hue(q)}" aria-pressed="${S.at === q.id}"><i class="pic ${S.pic(q)}" aria-hidden="true"></i>${S.title(q)}${st === 'ready' || st === 'wait' ? `<span class="foot5"><strong>${kit.coin()}${fmt(s.priceOf(q))}</strong></span>` : st === 'study' ? `<span class="foot5">${bar(p, 1)}<small>${Math.floor(p * 100)}%</small></span>` : ''}${st === 'have' ? '<em class="mark5">✓</em>' : st === 'far' || st === 'wait' ? `<em class="mark5">${LOCK}</em>` : ''}</button>`;
	};
	/** Лінії між картками, як на схемі метро: рівно, плавний поворот, рівно. Шлях до вибраного вузла підсвічено. */
	const lines = list => {
		const s = sim(), road = new Set([S.at]), out = []; for (const id of road) for (const k of nodeOf(id)?.up || []) if (!s.knows(id)) road.add(k);
		for (const q of list) q.up.map(nodeOf).filter(p => p.tab === q.tab).forEach((p, i) => {
			const low = i ? 0.2 : 0, a = col(p) + 0.74, b = col(q) + 0.01, y0 = line(p) + 0.3 + low, y1 = line(q) + 0.3 + low, m = b - (b - a > 0.4 && !p.x ? 0.24 : 0.13), dy = y1 - y0, rx = Math.min(0.11, b - m, m - a), ry = Math.sign(dy) * Math.min(0.15, Math.abs(dy) / 2);
			const d = Math.abs(dy) < 0.01 ? `M${a} ${y0}H${b}` : `M${a} ${y0}H${m - rx}Q${m} ${y0} ${m} ${y0 + ry}V${y1 - ry}Q${m} ${y1} ${m + rx} ${y1}H${b}`;
			const st = s.knows(p.id) ? (s.knows(q.id) ? 'have' : 'next') : ''; out.push([(st === 'have' ? 1 : st ? 2 : 0) + (road.has(q.id) && road.has(p.id) && !s.knows(q.id) ? 3 : 0), d, `${st}${i ? ' side' : ''}`, hue(q)]);
		});
		for (const q of list) for (const p of q.up.map(nodeOf)) if (p.tab !== q.tab) { // зв'язки між розділами: стовбур від машин до літаків, а решта дугою, коли її вузол вибрано
			const trunk = !p.x && !q.x, near = S.at === q.id || S.at === p.id; if (!trunk && !near) continue; const st = s.knows(p.id) ? (s.knows(q.id) ? 'have' : 'next') : '', a = col(p) + 0.74, b = col(q), y0 = line(p) + 0.3, y1 = line(q) + 0.3;
			out.push([near && !trunk ? 6 : -1, trunk ? `M0.37 ${line(p) + 0.62}V${line(q) - 0.02}` : `M${a} ${y0}C${a + 0.5} ${y0} ${b - 0.5} ${y1} ${b} ${y1}`, `${st}${trunk ? ' trunk' : ' side'}`, hue(q)]);
		}
		return out.sort((a, b) => a[0] - b[0]).map(([k, d, c, h]) => `<path class="rim5${k > 2 ? ' trace' : ''}" d="${d}"/><path class="${c}${k > 2 ? ' trace' : ''}" style="--c:${h}" d="${d}"/>`).join('');
	};
	/** Смуга під кожною гілкою транспорту з назвою та тим, скільки вже відкрито. */
	const lanes = (k, l) => (ROWS[k] || []).map((t, y) => { const row = l.filter(q => q.y === y && q.x), x = Math.min(...row.map(col)), n = row.filter(q => sim().knows(q.id)).length; return `<div class="lane5" style="--x:${x};--y:${PLACE[k][1] + y};--n:${row.length};--c:${HUES[k][y]}"><b>${t}</b><small>${n} із ${row.length}</small></div>`; }).join('');
	/** Рамка розділу з картинкою, назвою й лічильником, а в ній його гілки. */
	const part5 = k => { const l = NODES.filter(q => q.tab === k), paid = l.filter(q => q.price), n = paid.filter(q => sim().knows(q.id)).length, [y, , end] = PLACE[k], f = FACE[k]; return `<div class="grove5" style="--y:${y};--n:${end - y};--c:${TINT[k]}"><h3><i class="pic ${typeof f === 'string' ? vista(f) : picture(...f, true)}" aria-hidden="true"></i><span>${TABS[k]}</span><small>${n} із ${paid.length}</small></h3></div>${lanes(k, l)}`; };
	const wood = () => `<div class="room5" style="--cols:${WIDE};--rows:${HIGH}"><div class="wood5">${Object.keys(TABS).map(part5).join('')}<svg viewBox="0 0 ${WIDE} ${HIGH}" preserveAspectRatio="none" aria-hidden="true">${lines(NODES)}</svg>${NODES.map(card).join('')}</div></div>`;
	const detail = () => {
		const s = sim(), q = nodeOf(S.at); if (!q) return ''; const st = s.stateOf(q), need = q.up.map(nodeOf), past = p => s.knows(p.id) || (st === 'far' && s.era.done.includes(p.id)), jobs = s.jobs(q);
		return `<div class="row"><i class="pic ${S.pic(q)}" aria-hidden="true"></i><div class="grow"><h2 class="cap">${S.name(q)}</h2><small class="${st === 'have' || st === 'ready' || st === 'wait' ? 'good' : 'muted'}">${{ have: 'Уже відкрито', ready: 'Вивчено, можна купити', wait: 'Вивчено, спершу купіть попереднє', study: 'Вивчаємо: виконайте завдання', far: 'Спершу вивчіть попереднє' }[st]}</small></div></div>`
			+ (st === 'ready' ? buy(q) + (s.money < s.priceOf(q) ? '<p class="muted">Ще бракує монет.</p>' : '') : '')
			+ (st === 'have' ? '' : (need.length && (st === 'far' || st === 'wait') ? `<div><h3>${st === 'far' ? 'Потрібно вивчити' : 'Потрібно купити'}</h3><div class="wrap">${need.map(p => `<button data-act="leaf ${p.id}" class="${past(p) ? 'done5' : ''}">${past(p) ? '✓ ' : ''}<span class="cap">${S.name(p)}</span></button>`).join('')}</div></div>` : '')
				+ `<div class="jobs5"><h3>Завдання</h3>${jobs.map(j => { const ok = st === 'ready' || st === 'wait' || j[2] >= j[3], at = !ok && j[0] === 'make' && maker(j[1]); return `<div class="row"><div class="grow"><p>${label(j)}</p>${bar(ok ? 1 : j[2], ok ? 1 : j[3])}<small class="muted">${fmt(Math.min(j[2], j[3]))} із ${fmt(j[3])}</small></div>${ok ? '<b class="good">✓</b>' : at ? btn('where ' + at, 'Де?') : ''}</div>`; }).join('')}</div>`
				+ (st === 'ready' ? '' : st === 'wait' ? `<p class="muted">Купити за ${fmt(s.priceOf(q))}</p>` : `<p class="muted">Нагорода за завдання: ${fmt(s.bonusOf(q))}. Потім купити за ${fmt(s.priceOf(q))}.</p>`))
			+ `<div><h3>Що відкриває</h3>${kit.fresh(S.gives(q))}</div>`;
	};
	S.shell = () => `<section class="card" role="dialog" aria-label="Дерево розвитку"><header></header><div class="split5"><div class="pane5"><div class="field5" tabindex="0"></div><div class="lens5"><button data-act="lens -1" aria-label="Віддалити">−</button><button data-act="lens 0" class="now5" aria-label="Звичайний масштаб">100%</button><button data-act="lens 1" aria-label="Наблизити">+</button><button data-act="lens all" aria-label="Показати все дерево"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div><aside></aside></div></section>`;
	/** Перемальовує лише те, що змінилося, тому дерево не стрибає під час гри. */
	S.draw = box => {
		if (!S.on) return; if (!box.firstChild) { box.innerHTML = S.shell(); grab(box.querySelector('.field5')); size(box.querySelector('.field5')); } const set = kit.paint, s = sim(), $ = q => box.querySelector(q);
		set($('header'), `<h2>Дерево розвитку</h2><small class="score5">${NODES.filter(q => q.price && s.knows(q.id)).length}/${NODES.filter(q => q.price).length}</small><nav>${Object.entries(TABS).map(([k, t]) => { const n = NODES.filter(q => q.tab === k && s.stateOf(q) === 'ready').length; return `<button data-act="grove ${k}" class="${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}">${t}${n ? ` <i>${n}</i>` : ''}</button>`; }).join('')}</nav><b class="purse5">${kit.coin()}${fmt(s.money)}</b><button data-act="untree" aria-label="Закрити">×</button>`);
		set($('.field5'), wood()); set($('aside'), detail());
	};
	/** Відкриває дерево на вузлі id; без нього на тому, що зараз найближче. */
	S.open = id => {
		const s = sim(), best = NODES.filter(q => /ready|study/.test(s.stateOf(q))).sort((a, b) => (s.stateOf(b) === 'ready') - (s.stateOf(a) === 'ready') || part(b) - part(a))[0], q = nodeOf(id) || (S.at && nodeOf(S.at)) || best || NODES[0]; S.on = true; S.at = q.id; S.tab = q.tab;
	};
	S.turn = tab => { S.tab = tab; const s = sim(), l = NODES.filter(q => q.tab === tab), q = l.find(q => s.stateOf(q) === 'ready') || l.find(q => s.stateOf(q) === 'study') || l[0]; S.at = q.id; };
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

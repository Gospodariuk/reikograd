// Екрани спільної гри: вхід за кодом, друзі, гравці острова, правила лідера, монети. Кімната живе в net.js, друзі у friends.js.
import { Room, cleanCode } from './net.js';
import { Friends } from './friends.js';
import { MAX_PLAYERS } from './team.js';

const RULES = {
	own: ['Каса', { n: 'Спільна', y: 'У кожного своя' }, { n: 'Гроші спільні. Хто скільки заробив і витратив, рахується окремо.', y: 'Кожен будує й заробляє сам. Якщо ввімкнути посеред гри, спільні гроші й борг поділяться порівну.' }],
	touch: ['Чуже майно', { all: 'Можна всім', own: 'Лише власник' }, { all: 'Зносити споруди й продавати транспорт може кожен.', own: 'Чуже зносити й продавати може лише лідер. Їздити чужими коліями та дорогами можна.' }],
	time: ['Швидкість і пауза', { all: 'Змінюють усі', lead: 'Лише лідер' }, { all: '', lead: '' }],
	gift: ['Монети іншим', { y: 'Можна', n: 'Не можна' }, { y: 'Коли каси окремі, гравці можуть пересилати одне одному монети.', n: '' }],
	free: ['Грати без лідера', { y: 'Можна', n: 'Не можна' }, { y: 'Друзі можуть продовжувати, коли вас немає.', n: 'Коли лідера немає, острів чекає.' }],
};
const END = { none: 'Острова з таким кодом немає. Перевірте код.', closed: 'Лідер зачинив вхід на цей острів.', full: `На цьому острові вже ${MAX_PLAYERS} гравці.`, kick: 'Лідер прибрав вас з острова.', gone: 'Лідер видалив цей острів.', twice: 'Цей острів відкрито в іншій вкладці або на іншому пристрої.', ver: 'У вас і в того, хто веде гру, різні версії. Оновіть сторінку обом і зайдіть ще раз.' };
const WHY = e => ({ 'auth/operation-not-allowed': 'Щоб грати з друзями, увійдіть через Google.', 'auth/admin-restricted-operation': 'Щоб грати з друзями, увійдіть через Google.' }[e?.code] || END[e?.message] || 'Немає зв\'язку зі спільною грою. Перевірте інтернет і спробуйте ще раз.');

/** kit: спільні засоби головного файлу. Повертає екрани, дії та поточну кімнату. */
export function makeTogether(kit) {
	const { btn, head, esc, fmt, signed, prefs, keepPrefs, store, version } = kit; let link = kit.link, net = null, hub = null, busy = '', word = '', bad = false, opening = null; const form = { code: '', who: '' };
	const say = (text, wrong = false) => { word = text; bad = wrong; kit.redraw(); }, T = { room: null };
	const guestName = () => (prefs.nick || '').trim() || `Гість ${100 + Math.random() * 900 | 0}`, seg = (act, k, now) => `<div class="seg two">${Object.entries(RULES[k][1]).map(([v, t]) => btn(`${act} ${k}:${v}`, t, now === v ? 'on' : '')).join('')}</div>`;
	const nowRule = (t, k) => (k === 'touch' || k === 'time' ? t[k] : t[k] ? 'y' : 'n');
	/** Під'єднується до бази. Після входу через Google відкриває ще й друзів. */
	async function connect() {
		if (net && net.me.guest === !store.user) return net; hub?.close(); hub = null;
		return opening ||= (async () => {
			const name = guestName(); net = await link(name); if (net.me.guest) { prefs.nick = net.me.name; keepPrefs(); } else { hub = new Friends(net.db, net.me, () => kit.redraw()); await hub.open(); net.me.name = hub.name; } return net;
		})().finally(() => { opening = null; });
	}
	/** Робить щось із мережею: показує очікування й пояснює помилку. */
	async function task(text, f) { if (busy) return; busy = text; word = ''; kit.redraw(); try { await f(); } catch (e) { console.warn('together', e?.code || e?.message || e); word = WHY(e); bad = true; } busy = ''; kit.redraw(); }
	async function enter(code) {
		await connect(); let first = true; const me = net.me, r = new Room(net.db, { uid: me.uid, name: me.name }, code, version, {
			sim: s => { s.me = Math.max(0, s.seatOf(me.uid)); s.unseat(); kit.show(s, first); if (first) { first = false; if (hub) { hub.keepRoom(code, r.meta.name).catch(() => null); hub.dropInvite(code).catch(() => null); } } }, did: kit.did, change: () => kit.redraw(),
			closed: w => { if (T.room !== r) return; T.room = null; stop(); word = END[w] || ''; bad = true; if (hub && (w === 'gone' || w === 'kick')) hub.dropRoom(code).catch(() => null); kit.exit('team'); },
		});
		T.room = r; go(); try { await r.open(); const t = performance.now(); while (first && T.room === r) { if (performance.now() - t > 60000 && !r.away) throw new Error('slow'); if (r.away) throw new Error('away'); await new Promise(q => setTimeout(q, 100)); } } catch (e) { if (T.room === r) { T.room = null; stop(); r.leave().catch(() => null); if (e.message === 'away') { say('Лідера зараз немає, а без нього цей острів чекає. Спробуйте пізніше.', true); return; } throw e; } }
	}
	// вкладку сховано: браузер зупиняє кадри, тому час рухає окремий потік
	let worker = null; const beat = () => { if (document.hidden) T.room?.drive(performance.now()); };
	function go() { if (worker) return; try { worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'], { type: 'text/javascript' }))); worker.onmessage = beat; } catch { const t = setInterval(beat, 1000); worker = { terminate: () => clearInterval(t) }; } }
	function stop() { worker?.terminate(); worker = null; }
	T.leave = async () => { const r = T.room; T.room = null; stop(); await r?.leave(); };
	T.create = (sim, name, rules) => task('Створюємо спільний острів…', async () => { await connect(); if (net.me.guest) { say('Щоб створити спільний острів, увійдіть через Google. Приєднатися за кодом можна й без входу.', true); return; } const code = await Room.create(net.db, net.me, sim, name.slice(0, 40), rules); await enter(code); if (T.room) kit.open(['team']); });
	/** Стан зв'язку для стрічки вгорі або порожньо. */
	T.status = () => { const r = T.room; if (!r) return ''; if (!r.online) return 'Немає зв\'язку, гра чекає…'; if (r.away) return 'Лідер вийшов. Острів чекає на нього'; return r.waiting || r.busy || !r.live[r.host?.uid] ? 'Звіряємо острів…' : ''; };
	T.live = p => { const r = T.room, q = r?.sim?.team.players[p]; return !!q && !!r.live[q.id]; };
	/** Курсори інших гравців: [{p, name, hue, at: [x, z, скільки мс стоїть]}]. */
	T.peers = () => { const r = T.room; if (!r?.sim) return []; return r.sim.team.players.map((q, p) => { const at = q && q.id !== r.me.uid && r.live[q.id] && r.spot(q.id); return at ? { p, name: q.name, hue: q.hue, at } : null; }).filter(Boolean); };
	const note = () => (busy ? `<p class="muted">${busy}</p>` : word ? `<p class="${bad ? 'poor' : 'good'}">${esc(word)}</p>` : ''), dot = on => `<i class="lamp${on ? ' on' : ''}" title="${on ? 'у грі' : 'немає в мережі'}"></i>`;
	T.coop = setup => `<h3>Спільна гра</h3>${Object.keys(RULES).map(k => `<div class="rule"><b>${RULES[k][0]}</b>${seg('coset', k, setup.team[k])}${RULES[k][2][setup.team[k]] ? `<p class="muted">${RULES[k][2][setup.team[k]]}</p>` : ''}</div>`).join('')}<p class="muted">Правила можна змінити й під час гри.</p>`;
	T.note = note; T.busy = () => !!busy;

	T.INTRO = {
		team: () => {
			const guest = !store.user, rooms = hub?.rooms || [];
			return `<h2>Грати з друзями</h2><p class="muted">До ${MAX_PLAYERS} гравців на одному острові. Один створює острів і ділиться кодом, інші заходять за кодом або запрошенням.</p>${note()}`
				+ (hub?.invites.length ? `<div class="list"><b>Запрошення</b>${hub.invites.map(q => `<div class="item"><div class="grow"><b>${esc(q.isle)}</b><span>кличе ${esc(q.from)}</span></div>${btn('come ' + q.code, 'Зайти', 'main', !!busy)}${btn('nocome ' + q.code, 'Ні')}</div>`).join('')}</div>` : '')
				+ `<div class="rule"><b>Приєднатися за кодом</b><div class="side-by"><input id="room" class="code" maxlength="9" placeholder="ABC234" autocomplete="off" aria-label="Код острова" value="${esc(form.code)}">${btn('enter', 'Зайти', 'main', !!busy)}</div>${guest ? `<label>Ваше ім'я<input id="nick" maxlength="20" value="${esc(prefs.nick || '')}" placeholder="Гість"></label>` : ''}</div>`
				+ (guest ? `<p>Щоб створювати спільні острови й додавати друзів, увійдіть через Google.</p>${btn('colog', 'Увійти через Google', '', !!busy)}` : `<div class="wrap">${btn('conew', 'Новий спільний острів', 'main', !!busy)}${btn('scene mates', `Друзі${hub ? `: ${hub.list.size}${hub.asks.length ? `, запитів ${hub.asks.length}` : ''}` : ''}`)}</div>`
					+ (rooms.length ? `<div class="list"><b>Мої спільні острови</b>${rooms.map(q => `<div class="item"><div class="grow"><b>${esc(q.name)}</b><span>код ${q.code}</span></div>${btn('come ' + q.code, 'Грати', 'main', !!busy)}${btn('norm ' + q.code, kit.sure() === 'norm' + q.code ? 'Точно?' : 'Прибрати')}</div>`).join('')}</div>` : '')
					+ (kit.saves().length ? `<div class="list"><b>Зробити спільним свій острів</b>${kit.saves().map(e => btn('share ' + esc(e.id), `<span>${esc(e.name || 'Перший острів')}</span><b>відкрити друзям</b>`, '', !!busy)).join('')}<p class="muted">Ваше збереження лишиться як є, друзі гратимуть на його копії.</p></div>` : ''))
				+ `<div class="wrap">${btn('scene main', 'Назад')}</div>`;
		},
		mates: () => {
			if (!hub) return `<h2>Друзі</h2>${note() || '<p class="muted">Під\'єднуємося…</p>'}<div class="wrap">${btn('scene team', 'Назад')}</div>`; const list = [...hub.list.values()].sort((a, b) => b.on - a.on || a.name.localeCompare(b.name, 'uk'));
			return `<h2>Друзі</h2>${note()}<div class="rule"><label>Ваш нік<input id="mynick" maxlength="24" value="${esc(hub.name)}"></label><div class="item"><div class="grow"><b class="code">${pretty(hub.code)}</b><span>ваш код гравця</span></div>${btn('copy ' + hub.code, 'Копіювати')}</div></div>`
				+ `<div class="rule"><b>Додати друга</b><div class="side-by"><input id="who" maxlength="80" placeholder="нік, пошта або код" autocomplete="off" aria-label="Нік, пошта або код друга" value="${esc(form.who)}">${btn('befriend', 'Додати', 'main', !!busy)}</div></div>`
				+ (hub.asks.length ? `<div class="list"><b>Хочуть дружити</b>${hub.asks.map(q => `<div class="item"><b class="grow">${esc(q.name)}</b>${btn('yes ' + q.uid, 'Прийняти', 'main')}${btn('no ' + q.uid, 'Ні')}</div>`).join('')}</div>` : '')
				+ `<div class="list"><b>Мої друзі: ${list.length}</b>${list.map(q => `<div class="item">${dot(q.on)}<b class="grow">${esc(q.name)}</b>${btn('unmate ' + q.uid, kit.sure() === 'unmate' + q.uid ? 'Точно?' : 'Прибрати')}</div>`).join('') || '<p class="muted">Поки нікого. Додайте друга за ніком, поштою або кодом.</p>'}</div><p class="muted">Вашу пошту ніхто не бачить. Знайти вас за нею може лише той, хто її вже знає.</p><div class="wrap">${btn('scene team', 'Назад')}</div>`;
		},
	};
	const pretty = c => (c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : c), net3 = s => s.income + s.prize - s.build - s.trains - s.fuel - s.upkeep;
	T.PAGES = {
		team: sim => {
			const r = T.room, t = sim.team; if (!r || !t) return null; const list = t.players.map((q, p) => [q, p]).filter(q => q[0]);
			return head(esc(r.meta.name), `${t.own ? 'Кожен будує сам' : 'Будуєте разом'}, гравців ${list.length} із ${MAX_PLAYERS}`) + `<div class="item"><div class="grow"><b class="code">${r.code}</b><span>${r.meta.open ? 'код острова: надішліть його друзям' : 'вхід зачинено'}</span></div>${btn('copy ' + r.code, 'Копіювати', 'main')}</div>`
				+ `<div style="display:grid;gap:7px">${list.map(([q, p]) => `<button class="item" data-act="mate ${p}" style="box-shadow:inset 6px 0 0 ${q.hue}">${dot(r.live[q.id])}<div class="grow"><b>${esc(q.name)}${p === sim.me ? ' (ви)' : ''}</b><span>${p ? '' : 'лідер, '}заробіток ${fmt(q.stat.income)}, прибуток ${signed(net3(q.stat))}</span></div><b>${t.own ? fmt(q.purse.money) : ''}</b></button>`).join('')}</div>`
				+ (hub ? `<div class="rule"><b>Покликати друзів</b>${[...hub.list.values()].filter(q => sim.seatOf(q.uid) < 0 || !r.live[q.uid]).map(q => `<div class="item">${dot(q.on)}<b class="grow">${esc(q.name)}</b>${btn('call ' + q.uid, q.called === r.code ? 'Покликано' : 'Покликати', '', q.called === r.code)}</div>`).join('') || '<p class="muted">Тут будуть друзі, яких ще немає на острові. Додати їх можна на екрані «Грати з друзями».</p>'}</div>` : '')
				+ `<div class="rule"><b>Правила острова</b>${r.lead ? '' : '<p class="muted">Змінює лише лідер.</p>'}</div>` + Object.keys(RULES).map(k => { const v = nowRule(t, k); return r.lead ? `<div class="rule"><b>${RULES[k][0]}</b>${seg('teamrule', k, v)}${RULES[k][2][v] ? `<p class="muted">${RULES[k][2][v]}</p>` : ''}</div>` : `<div class="row"><span class="grow">${RULES[k][0]}</span><b>${RULES[k][1][v].toLowerCase()}</b></div>`; }).join('')
				+ (r.lead ? btn('door', r.meta.open ? 'Зачинити вхід за кодом' : 'Відчинити вхід за кодом') : '') + btn('exit', 'Вийти з острова');
		},
		mate: (sim, p) => {
			const r = T.room, t = sim.team, q = t?.players[p]; if (!r || !q) return null; const s = q.stat, row = (n, v, cls = '') => `<tr><td>${n}</td><td class="${cls}">${v}</td></tr>`, mine = f => f.filter(o => sim.whose(o) === p).length, me = p === sim.me;
			return head(esc(q.name), `${p ? '' : 'Лідер, '}${r.live[q.id] ? 'зараз у грі' : 'немає в мережі'}`) + `<table>${t.own ? row('<b>Монет зараз</b>', `<b>${fmt(q.purse.money)}</b>`) + row('Борг банку', fmt(q.purse.loan)) : ''}${row('Перевезення', fmt(s.income), 'good')}${row('Нагороди', fmt(s.prize), 'good')}${row('Будівництво', signed(-s.build))}${row('Новий транспорт', signed(-s.trains))}${row('Утримання й паливо', signed(-s.upkeep - s.fuel))}${row('<b>Прибуток</b>', signed(net3(s)), net3(s) < 0 ? 'poor' : 'good')}${row('Перевезено вантажу', fmt(s.cargo))}${row('Транспорту', mine(sim.fleet()))}${row('Станцій, зупинок і портів', mine(sim.stations) + mine(sim.halts))}${t.own ? row('Подаровано монет', fmt(s.sent)) + row('Отримано монет', fmt(s.got)) : ''}</table>`
				+ (!me && t.own && t.gift ? `<div class="rule"><b>Надіслати монети</b><div class="seg">${[100, 500, 1000].map(n => btn(`gift ${p}:${n}`, fmt(n), '', sim.money < n)).join('')}</div><div class="side-by"><input id="sum" type="number" min="1" step="1" inputmode="numeric" placeholder="Скільки" aria-label="Скільки монет">${btn('gift ' + p, 'Надіслати', 'main')}</div><p class="muted">У вас ${fmt(sim.money)}.</p></div>` : !me && !t.own ? '<p class="muted">Каса спільна, тому монети пересилати не треба.</p>' : '')
				+ `<div class="wrap">${r.lead && !me ? btn('kick ' + p, kit.sure() === 'kick' + p ? 'Точно прибрати?' : 'Прибрати з острова') : ''}${me ? btn('hall feats', 'Мої досягнення') : ''}${btn('open team', 'Усі гравці')}</div>`;
		},
	};
	T.ACT = {
		enter: () => { const code = cleanCode(form.code); if (code.length !== 6) { say('Код острова має шість знаків.', true); return; } if (!store.user && prefs.nick && net?.me.guest) net.me.name = prefs.nick; task('Заходимо на острів…', () => enter(code)); },
		come: code => { task('Заходимо на острів…', () => enter(code)); }, nocome: code => { hub?.dropInvite(code); },
		norm: code => { if (!kit.confirm('norm' + code)) return true; task('Прибираємо…', async () => { const m = await net.db.get(`rooms/${code}/meta`).catch(() => null); if (m?.lead === net.me.uid) await net.db.set('rooms/' + code, null); else await net.db.set(`rooms/${code}/members/${net.me.uid}`, null).catch(() => null); await hub.dropRoom(code); }); },
		copy: async text => { try { await navigator.clipboard.writeText(text); kit.tell(`Скопійовано: ${text}`); } catch { kit.tell(`Код: ${text}`); } },
		befriend: () => { const who = form.who.trim(); if (who) task('Шукаємо…', async () => { const t = await hub.ask(who); bad = /не знайдено|самі/.test(t); word = t; if (!bad) form.who = ''; }); }, yes: uid => { task('', () => hub.accept(uid)); }, no: uid => { hub.refuse(uid); }, unmate: uid => { if (!kit.confirm('unmate' + uid)) return true; hub.remove(uid); },
		call: uid => { const r = T.room, q = hub?.list.get(uid); if (!r || !q) return; q.called = r.code; hub.invite(uid, r.code, r.meta.name).then(() => kit.tell(`${q.name}: запрошення надіслано`), () => { q.called = ''; kit.tell('Запрошення не надіслано'); }); },
		teamrule: v => { const [k, q] = v.split(':'); T.room.send('team', [k, q]); if (k === 'free') T.room.setMeta('free', q === 'y'); }, door: () => { T.room.setMeta('open', !T.room.meta.open); },
		gift: v => { const [p, n] = v.split(':'), sum = Math.floor(+(n ?? document.getElementById('sum').value)); if (sum > 0) T.room.send('gift', [+p, sum]); }, kick: p => { if (!kit.confirm('kick' + p)) return true; T.room.kick(+p); kit.open(['team']); },
	};
	/** Відкрито екран спільної гри: під'єднуємося заздалегідь. */
	T.ready = () => { word = ''; if (store.user) connect().then(() => kit.redraw(), e => { console.warn('together', e?.code || e); say(WHY(e), true); }); };
	T.input = (id, v) => { if (id === 'room') form.code = v; else if (id === 'who') form.who = v; else if (id === 'nick') { prefs.nick = v.trim().slice(0, 20); if (net?.me.guest) net.me.name = guestName(); keepPrefs(); } };
	T.changed = (id, v) => { if (id === 'mynick' && hub) task('', async () => { const t = await hub.rename(v); if (t) { word = t; bad = true; } else { word = 'Нік збережено.'; bad = false; } }); };
	T.use = f => { link = f; net = null; hub = null; }; // для перевірок: інша база замість справжньої
	T.badge = () => (hub ? hub.invites.length + hub.asks.length : 0);
	return T;
}

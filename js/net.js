// Кімната спільного острова. Острів у кожного гравця рахується окремо й однаково: усі роблять ті самі кроки по 0.05 с,
// а дії гравців ідуть спільним журналом. Один із гравців веде гру (host): ставить діям номер і крок та каже, доки можна рахувати (pulse).
// Коли ведучий зникає, його місце займає інший. Стан острова (snap) лежить у базі, тож кімната живе й без гравців.
import { Sim } from './sim.js';
import { isCommand, sane } from './team.js';

const STEP = 0.05, TICKS = 20, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // без схожих між собою O і 0, I і 1
export const makeCode = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => LETTERS[v & 31]).join('');
export const cleanCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
/** Короткий відбиток тексту: однакові острови мають однаковий. */
export function print(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return (h >>> 0) + ':' + text.length; }

export class Room {
	/** db: база (account.js), me: {uid, name}, on: {sim(острів, перший), did(дія, результат), closed(причина), change()}. */
	constructor(db, me, code, ver, on) {
		Object.assign(this, { db, me, code, ver, on, sim: null, tick: 0, done: 0, reach: 0, log: new Map(), pulse: { t: 0, n: 0 }, host: null, live: {}, cur: {}, meta: null, leading: false, waiting: false, online: false, closed: false, pending: new Map(), seen: new Set(), offs: [], acc: 0, sent: {}, count: 0 });
		this.session = makeCode(10); this.at = performance.now(); this.lastPulse = this.lastCheck = this.lastStore = this.thought = 0; this.first = 1; this.drift = 0;
	}
	path(p) { return `rooms/${this.code}/${p}`; }
	set(p, v) { return this.db.set(this.path(p), v).catch(e => console.warn('room', p, e?.code || e)); }
	get lead() { return this.meta?.lead === this.me.uid; }
	/** Чи можна зараз діяти. */
	get ready() { return !!this.sim && !this.waiting && this.online && !this.closed; }

	/** Створює кімнату з острова sim і повертає її код. */
	static async create(db, me, sim, name, rules) {
		sim.startTeam(me.uid, me.name, rules); const free = sim.team.free; let code = '';
		for (let i = 0; i < 5 && !code; i++) { const c = makeCode(); if (!(await db.get(`rooms/${c}/meta`))) code = c; } if (!code) throw new Error('no free code');
		const at = p => `rooms/${code}/${p}`; await db.set(at('meta'), { lead: me.uid, name, at: Date.now(), open: true, free }); await db.set(at('members/' + me.uid), me.name);
		await db.set(at('host'), { uid: me.uid, s: 'new', e: 0 }); await db.set(at('snap'), { t: 0, n: 0, text: sim.save() }); await db.set(at('pulse'), { t: 0, n: 0 }); return code;
	}
	/** Заходить у кімнату. Кидає 'none', коли такої немає, або 'closed', коли лідер зачинив вхід. */
	async open() {
		const { db } = this; this.meta = await db.get(this.path('meta')); if (!this.meta) throw new Error('none');
		try { await db.set(this.path('members/' + this.me.uid), this.me.name); } catch { throw new Error('closed'); } if (this.closed) return;
		await db.set(this.path('no/' + this.me.uid), null).catch(() => null);
		const on = (p, ev, f) => this.offs.push(db.on(this.path(p), ev, f)), me = this.me.uid;
		on('meta', 'value', v => { if (!v) { this.end('gone'); return; } this.meta = v; this.on.change(); });
		on('host', 'value', v => { this.host = v; if (this.leading && (v?.uid !== me || v.s !== this.session)) { this.leading = false; this.offAsk?.(); this.waiting = true; this.asked = -1e9; } });
		on('live', 'value', v => { this.live = v || {}; if (this.online && !this.closed) { if (!this.live[me]) this.arrive(); else if (this.live[me] !== this.session && this.settled) this.end('twice'); else if (this.live[me] === this.session) this.settled = true; } this.on.change(); });
		on('members/' + me, 'value', v => { if (v === null && this.settled) this.end('kick'); }); on('no/' + me, 'value', v => { if (v) this.end(v); });
		on('cur', 'value', v => this.trace(v || {})); on('pulse', 'value', v => { if (v && !this.leading) this.pulse = v; });
		on('log', 'added', (v, k) => { if (this.leading) return; if (+k > this.done) this.log.set(+k, v); while (this.log.has(this.reach + 1)) this.reach++; if (v.c === 'sync' && this.waiting && JSON.parse(v.a)[0] === this.helloKey) this.fetchSnap(this.helloKey, +k); });
		this.offs.push(db.state(v => { this.online = v; if (v) this.arrive(); this.on.change(); }));
	}
	arrive() { const p = this.path('live/' + this.me.uid); this.db.gone(p); this.db.gone(this.path('cur/' + this.me.uid)); this.db.set(p, this.session).catch(() => null); }
	end(why) { if (this.closed) return; this.closed = true; this.leading = false; this.offAsk?.(); for (const f of this.offs) f(); this.on.closed(why); }
	async leave() {
		if (this.closed) return; const mine = this.live[this.me.uid] === this.session, jobs = []; if (this.leading) { this.beat(true); jobs.push(this.store()); } this.closed = true; this.leading = false; this.offAsk?.(); for (const f of this.offs) f();
		if (mine) jobs.push(this.set('cur/' + this.me.uid, null), this.set('live/' + this.me.uid, null)); await Promise.all(jobs);
	}

	// --- Хто веде гру --------------------------------------------------------------------------
	/** Раз на пів секунди: чи є ведучий, чи не застрягли ми. */
	think(now) {
		const h = this.host, me = this.me.uid; if (this.busy || this.leading || !this.settled) return;
		if (h?.uid === me || !h || !this.live[h.uid]) {
			this.lost ??= now; this.away = !(this.meta.free !== false || this.lead); if (!this.away && now - this.lost > (h && h.uid !== me ? 1500 : 0)) this.claim(h); return;
		}
		this.lost = null; this.away = false; if (!this.sim) this.waiting = true;
		if (this.pulse.n > this.reach && !this.waiting) { this.hole ??= now; if (now - this.hole > 4000) { this.waiting = true; this.asked = -1e9; } } else this.hole = null; // журнал дійшов не весь
		if (this.waiting && !(now - this.asked < 9000)) this.hello(now);
	}
	hello(now = performance.now()) { this.asked = now; this.helloKey = `${this.session}:${++this.count}`; this.db.push(this.path('ask'), { u: this.me.uid, k: this.helloKey, c: 'hello', a: JSON.stringify([this.me.name, this.ver]) }).catch(e => console.warn('hello', e?.code || e)); }
	async claim(old) {
		this.busy = true;
		try {
			const mine = { uid: this.me.uid, s: this.session, e: (old?.e || 0) + 1 }, ok = await this.db.tx(this.path('host'), v => (!v || v.uid === old?.uid || v.uid === mine.uid ? { ...mine, e: (v?.e || 0) + 1 } : undefined));
			if (ok && !this.closed) await this.takeOver();
		} catch (e) { console.warn('claim', e?.code || e); } this.busy = false; this.lost = null;
	}
	/** Дораховує острів до місця, де зупинився попередній ведучий, і веде далі. */
	async takeOver() {
		const [log, pulse] = await Promise.all([this.db.get(this.path('log')), this.db.get(this.path('pulse'))]), fresh = !this.sim || this.waiting;
		if (fresh) { const s = await this.db.get(this.path('snap')); this.sim = Sim.open(s.text); this.tick = s.t; this.done = this.reach = s.n; this.log.clear(); }
		for (const [k, v] of Object.entries(log || {})) if (v && +k > this.done) this.log.set(+k, v); this.reach = this.done; while (this.log.has(this.reach + 1)) this.reach++;
		const end = Math.max(pulse?.t || 0, this.log.get(this.reach)?.t || 0); this.waiting = false;
		for (let i = 1; !this.closed; i++) { this.applyReady(); if (this.tick >= end) break; this.sim.step(STEP); this.tick++; if (i % 200 === 0) await new Promise(r => setTimeout(r)); }
		if (this.closed) return; this.leading = true; this.log.clear(); this.lastCheck = this.lastStore = performance.now(); this.kept = 0; this.first = Math.min(...Object.keys(log || {}).map(Number), this.done + 1);
		if (this.sim.seatOf(this.me.uid) < 0 && this.sim.roomFor(this.me.uid)) this.stamp('join', [this.me.uid, this.me.name]); this.on.sim(this.sim, !this.shown); this.shown = true;
		if (fresh && Object.keys(this.live).length > 1) this.stamp('sync', ['all']); else this.store(); this.beat(true); this.offAsk = this.db.on(this.path('ask'), 'added', (v, k) => this.answer(v, k)); this.on.change();
	}
	/** Ведучий приймає прохання гравця. */
	answer(v, key) {
		this.db.set(this.path('ask/' + key), null).catch(() => null); if (!this.leading || !v || this.seen.has(v.k)) return; this.seen.add(v.k);
		let a; try { a = JSON.parse(v.a); } catch { return; } if (!sane(a)) return;
		if (v.c === 'hello') {
			if (a[1] !== this.ver) { this.set('no/' + v.u, 'ver'); return; } const name = String(a[0]).slice(0, 24) || 'Гравець', p = this.sim.seatOf(v.u);
			if (!this.sim.roomFor(v.u)) { this.set('no/' + v.u, 'full'); return; } if (p < 0 || this.sim.team.players[p].name !== name) this.stamp('join', [v.u, name]); this.stamp('sync', [v.k]); return;
		}
		const p = this.sim.seatOf(v.u); if (p >= 0 && isCommand(v.c)) this.stamp(v.c, a, p, v.k);
	}
	/** Записує дію в журнал і одразу виконує. */
	stamp(c, a = [], p = 0, k = '') { const n = this.done + 1, e = { t: this.tick, p, c, a: JSON.stringify(a), k }; this.set('log/' + n, e); this.apply(n, e); }
	apply(n, e) {
		this.done = n; this.reach = Math.max(this.reach, n); const a = JSON.parse(e.a), { sim } = this;
		if (e.c === 'join') { sim.joinTeam(a[0], a[1]); this.on.change(); return; }
		if (e.c === 'sync') { // усі, хто грає, перечитують острів зі збереження: так він до біта однаковий із тим, що отримає новий гравець
			const text = sim.save(); this.sim = Sim.load(text); if (this.leading) { this.set('snap', { t: this.tick, n, text, who: a[0] }); this.prune(n); this.lastStore = this.lastCheck = performance.now(); } this.on.sim(this.sim, false); return;
		}
		if (e.c === 'check') { if (!this.leading && print(sim.save()) !== a[0]) { console.warn('островів різні, беремо острів ведучого'); this.drift++; this.waiting = true; this.asked = -1e9; } return; }
		const out = sim.act(e.p, e.c, a), then = this.pending.get(e.k); if (then) { this.pending.delete(e.k); then(out); } else this.on.did({ ...e, a }, out);
	}
	applyReady() { while (!this.waiting && this.reach > this.done && this.log.get(this.done + 1).t <= this.tick) { const n = this.done + 1, e = this.log.get(n); this.log.delete(n); this.apply(n, e); } }
	/** Чекає на острів, збережений під час спільного перечитування: свого з номером n або ще новішого. */
	async fetchSnap(key, n0) {
		for (let i = 0; i < 12 && this.waiting && !this.closed && key === this.helloKey; i++) {
			const v = await this.db.get(this.path('snap')).catch(() => null);
			if (v?.who && v.n >= n0 && this.waiting) { this.sim = Sim.open(v.text); this.tick = v.t; this.done = v.n; for (const n of [...this.log.keys()]) if (n <= v.n) this.log.delete(n); this.reach = this.done; while (this.log.has(this.reach + 1)) this.reach++; this.waiting = false; this.on.sim(this.sim, !this.shown); this.shown = true; return; }
			await new Promise(r => setTimeout(r, 400));
		}
	}

	// --- Час ---------------------------------------------------------------------------------------
	/** Викликати щокадру й із таймера, коли вкладку сховано. */
	drive(now) {
		const dt = Math.min(1.5, (now - this.at) / 1000); this.at = now; if (this.closed) return; if (now - this.thought > 500) { this.thought = now; if (this.online) this.think(now); }
		if (!this.sim || !this.online || this.waiting || this.busy) return; const speed = this.sim.team.speed, t0 = performance.now(), quick = ms => performance.now() - t0 < ms;
		if (this.leading) {
			this.acc = Math.min(this.acc + dt * speed * TICKS, 40 * speed); if (!speed) this.acc = 0; while (this.acc >= 1 && quick(45)) { this.sim.step(STEP); this.tick++; this.acc--; }
			this.beat(); const many = Object.keys(this.live).length > 1;
			if (many && now - this.lastCheck > 20000 && this.tick !== this.sent.check) { this.lastCheck = now; this.sent.check = this.tick; this.stamp('check', [print(this.sim.save())]); }
			if (now - this.lastStore > 45000) this.store(); return;
		}
		const far = this.pulse.t - this.tick, pace = Math.max(1, speed) * TICKS, want = 0.4 * pace; // тримаємося трохи позаду ведучого, щоб рух був рівним
		this.acc += far > 4 * pace ? 1e9 : dt * pace * Math.max(0.75, Math.min(1.6, 1 + (far - want) / (3 * want)));
		for (;;) { this.applyReady(); if (this.waiting || this.acc < 1 || this.tick >= this.pulse.t || this.reach < this.pulse.n || !quick(30)) break; this.sim.step(STEP); this.tick++; this.acc--; }
		if (this.acc > 1) this.acc = 1;
	}
	/** Частка наступного кроку, яку вже можна показати. */
	get glide() { return this.sim && this.sim.team.speed && this.ready ? Math.min(1, this.acc) * STEP : 0; }
	beat(now) { const t = performance.now(); if (!now && (t - this.lastPulse < 180 || (this.sent.t === this.tick && this.sent.n === this.done))) return; this.lastPulse = t; this.sent.t = this.tick; this.sent.n = this.done; this.pulse = { t: this.tick, n: this.done }; this.set('pulse', this.pulse); }
	/** Зберігає острів у кімнаті, щоб до нього можна було повернутися. */
	store() { if (this.sent.store === this.tick + ':' + this.done) return null; this.sent.store = this.tick + ':' + this.done; this.lastStore = performance.now(); const n = this.done, job = this.set('snap', { t: this.tick, n, text: this.sim.save(), who: '' }); this.prune(n); return job; }
	/** Старі записи журналу більше не потрібні: вони вже в збереженні. */
	prune(n) { const old = this.kept || 0; this.kept = n; const cut = {}; for (; this.first <= Math.min(old, n); this.first++) cut[this.first] = null; if (Object.keys(cut).length) this.db.update(this.path('log'), cut).catch(() => null); }

	// --- Дії ------------------------------------------------------------------------------------------
	/** Дія гравця. then отримає результат, коли дія справді станеться. */
	send(c, a = [], then = null) {
		if (!this.ready) return false; const k = `${this.session}:${++this.count}`; if (then) this.pending.set(k, then);
		if (this.leading) this.stamp(c, a, this.sim.seatOf(this.me.uid), k); else this.db.push(this.path('ask'), { u: this.me.uid, k, c, a: JSON.stringify(a) }).catch(e => { this.pending.delete(k); console.warn('ask', e?.code || e); }); return true;
	}
	/** Показує іншим, де зараз курсор: точка острова [x, z]. Викликати щокадру: зайве відкидає сама. */
	point(p) {
		const now = performance.now(); if (!p || now - (this.pointAt || 0) < 90 || !this.online || Object.keys(this.live).length < 2) return;
		const v = Math.round((p[0] + 1) * 64) * 1048576 + Math.round((p[1] + 1) * 64); if (v === this.pointed) return; this.pointed = v; this.pointAt = now; this.set('cur/' + this.me.uid, v); // правила бази дозволяють тут лише число
	}
	/** Запам'ятовує останні точки чужих курсорів, щоб вести їх плавно. */
	trace(all) {
		const now = performance.now(); this.cur = all; this.trails ||= new Map(); for (const u of this.trails.keys()) if (!(u in all)) this.trails.delete(u);
		for (const u in all) {
			const v = all[u]; let q = this.trails.get(u); if (!q) this.trails.set(u, q = { v: null, list: [] }); if (q.v === v || !(v >= 0)) continue; q.v = v;
			const p = { t: now, x: Math.floor(v / 1048576) / 64 - 1, z: v % 1048576 / 64 - 1 }, last = q.list[q.list.length - 1];
			if (last && now - last.t > 200) q.list.push({ ...last, t: now - 120 }); q.list.push(p); while (q.list.length > 12) q.list.shift(); // після паузи рушаємо з місця, а не доганяємо здалеку
		}
	}
	/** Де малювати курсор гравця: [x, z, скільки мс він стоїть] або null. Показуємо з невеликим запізненням, зате без ривків. */
	spot(uid) {
		const p = this.track(uid); if (!p) return null; const q = this.trails.get(uid), now = performance.now(), k = q.at ? 1 - Math.exp((q.seen - now) / 55) : 1; q.seen = now; // мережа приносить точки нерівно, тому ще трохи згладжуємо
		q.at = q.at ? [q.at[0] + (p[0] - q.at[0]) * k, q.at[1] + (p[1] - q.at[1]) * k] : [p[0], p[1]]; return [...q.at, p[2]];
	}
	track(uid) {
		const l = this.trails?.get(uid)?.list; if (!l?.length) return null; const now = performance.now(), t = now - 150, end = l[l.length - 1]; if (t >= end.t) return [end.x, end.z, now - end.t];
		let i = l.length - 1; while (i > 0 && l[i - 1].t > t) i--; if (!i) return [l[0].x, l[0].z, 0]; const a = l[i - 1], b = l[i], k = (t - a.t) / (b.t - a.t || 1); return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, 0];
	}
	kick(p) { const uid = this.sim.team.players[p]?.id; if (!uid || !this.lead) return; this.send('drop', [p]); this.set('ban/' + uid, true); this.set('members/' + uid, null); }
	setMeta(k, v) { if (this.lead) this.set('meta/' + k, v); }
}

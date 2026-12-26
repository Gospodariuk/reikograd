// Друзі гравця з акаунтом: нік, код, запити, запрошення та список спільних островів. Дані лежать у базі, доступ обмежує database.rules.json.
import { makeCode, cleanCode } from './net.js';

const BAD = /[.#$[\]/\u0000-\u001f\u007f]/g;
/** Ключ пошти в базі: крапки там заборонені. Порожній, якщо пошту не записати. */
export const mailKey = m => { const k = String(m || '').trim().toLowerCase().replace(/\./g, ','); return /^[^#$[\]/\s]+@[^#$[\]/\s]+$/.test(k) ? k : ''; };
export const nickKey = n => String(n).trim().toLowerCase().replace(/\s+/g, ' ').replace(BAD, '');

export class Friends {
	constructor(db, me, change) { Object.assign(this, { db, me, change, name: me.name, code: '', list: new Map(), asks: [], invites: [], rooms: [], offs: [], watch: new Map() }); }
	async open() {
		const { db, me } = this, u = me.uid, mine = await db.get('people/' + u);
		if (mine) { this.name = mine.name; this.code = mine.code; } else {
			for (let i = 0; i < 5 && !this.code; i++) { const c = makeCode(8); try { await db.set('tags/' + c, u); this.code = c; } catch { /* код зайнятий, беремо інший */ } }
			let name = me.name; for (let i = 2; i < 40; i++) { try { await db.set('nicks/' + nickKey(name), u); break; } catch { name = `${me.name} ${i}`; } } this.name = name; await db.set('people/' + u, { name, code: this.code });
		}
		const mail = mailKey(me.email); if (mail) await db.set('mails/' + mail, u).catch(() => null);
		const on = (p, f) => this.offs.push(db.on(p, 'value', v => { f(v || {}); this.change(); })), here = () => { db.gone('on/' + u); db.set('on/' + u, true).catch(() => null); };
		this.offs.push(db.state(v => { if (v) here(); }));
		on('friends/' + u, v => this.follow(Object.keys(v))); on('requests/' + u, v => { this.asks = Object.entries(v).map(([uid, name]) => ({ uid, name })); });
		on('invites/' + u, v => { this.invites = Object.entries(v).map(([code, e]) => ({ code, ...e })).sort((a, b) => b.at - a.at); }); on('mine/' + u, v => { this.rooms = Object.entries(v).map(([code, e]) => ({ code, ...e })).sort((a, b) => b.at - a.at); });
	}
	close() { for (const f of [...this.offs, ...this.watch.values()]) f(); this.offs = []; this.watch.clear(); this.db.set('on/' + this.me.uid, null).catch(() => null); }
	follow(ids) {
		for (const [i, off] of this.watch) if (!ids.includes(i)) { off(); this.watch.delete(i); this.list.delete(i); }
		for (const i of ids) if (!this.watch.has(i)) {
			this.list.set(i, { uid: i, name: '…', on: false }); this.watch.set(i, this.db.on('on/' + i, 'value', v => { const e = this.list.get(i); if (e) e.on = !!v; this.change(); }));
			this.db.get('people/' + i).then(p => { const e = this.list.get(i); if (e && p) { e.name = p.name; e.code = p.code; } this.change(); }).catch(() => null);
		}
	}
	/** Знаходить гравця за поштою, кодом або ніком: {uid, name} або null. */
	async find(text) {
		const t = String(text).trim(), code = cleanCode(t), get = p => this.db.get(p).catch(() => null); let uid = null;
		if (t.includes('@')) { const k = mailKey(t); uid = k && await get('mails/' + k); } else { if (code.length === 8 && code.length >= t.replace(/[\s-]/g, '').length) uid = await get('tags/' + code); const k = nickKey(t); if (!uid && k) uid = await get('nicks/' + k); }
		const p = uid && await get('people/' + uid); return p ? { uid, name: p.name } : null;
	}
	/** Надсилає запит у друзі. Повертає пояснення для гравця. */
	async ask(text) {
		const p = await this.find(text); if (!p) return 'Такого гравця не знайдено. Він має хоча б раз увійти в гру через Google.'; if (p.uid === this.me.uid) return 'Це ви самі.'; if (this.list.has(p.uid)) return `${p.name} уже у вас у друзях.`;
		if (this.asks.some(q => q.uid === p.uid)) { await this.accept(p.uid); return `Тепер ви друзі: ${p.name}.`; } await this.db.set(`requests/${p.uid}/${this.me.uid}`, this.name); return `Запит надіслано: ${p.name}. Коли гравець погодиться, він з'явиться у списку.`;
	}
	async accept(uid) { const u = this.me.uid; await this.db.set(`friends/${uid}/${u}`, true); await this.db.set(`friends/${u}/${uid}`, true); await this.db.set(`requests/${u}/${uid}`, null); }
	refuse(uid) { return this.db.set(`requests/${this.me.uid}/${uid}`, null); }
	async remove(uid) { const u = this.me.uid; await this.db.set(`friends/${u}/${uid}`, null); await this.db.set(`friends/${uid}/${u}`, null).catch(() => null); }
	/** Новий нік, єдиний на всю гру. Порожній рядок: усе вийшло. */
	async rename(text) {
		const name = String(text).trim().replace(/\s+/g, ' ').slice(0, 24), k = nickKey(name), old = nickKey(this.name); if (k.length < 2) return 'Нік закороткий.'; if (name === this.name) return '';
		if (k !== old) { try { await this.db.set('nicks/' + k, this.me.uid); } catch { return 'Цей нік уже зайнятий.'; } } await this.db.set(`people/${this.me.uid}/name`, name); if (k !== old) await this.db.set('nicks/' + old, null).catch(() => null); this.name = this.me.name = name; return '';
	}
	invite(uid, code, isle) { return this.db.set(`invites/${uid}/${code}`, { from: this.name, isle, at: Date.now() }); }
	dropInvite(code) { return this.db.set(`invites/${this.me.uid}/${code}`, null); }
	keepRoom(code, name) { return this.db.set(`mine/${this.me.uid}/${code}`, { name, at: Date.now() }); }
	dropRoom(code) { return this.db.set(`mine/${this.me.uid}/${code}`, null); }
}

// Збереження: кілька островів, завжди в браузері, а якщо можна, то ще й в акаунті гравця.
// Кожен острів лежить окремим записом: {name, text, info, at}, видалений: {gone, at}.
import { FIREBASE, warm, remembered, current, signIn, signOut, why } from './account.js';
const GUEST = 'reikograd-save:', PAUSE = 60000; // у Firebase пишемо не частіше ніж раз на хвилину
let KEY = GUEST; // гравець з акаунтом має в браузері окрему полицю
const OLD = 'reikograd-save', FIRST = 'rails'; // до версії 1.2 збереження було одне
const limit = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(() => r(null), ms))]);
const slots = new Map(), dirty = new Set();
let cloud = null, busy = false, google = false, pushed = 0;
export const store = { where: 'browser', user: null, canLogin: false, trouble: '' };
export const MAX_SAVES = 10;
/** Книга досягнень лежить поруч з островами окремим записом. Дві її копії не заступають одна одну, а зливаються (feats.js). */
const BOOK = 'my-feats'; let blend = (a, b) => b;
export const book = { read: () => slots.get(BOOK)?.text || '', write(text) { if (text !== book.read()) save(BOOK, 'Досягнення', text, null); }, merge: f => { blend = f; } };
/** Кладе запис e з іншого місця, якщо він новіший. Повертає, чи відрізняється тепер наш від нього. */
function take(id, e) {
	const mine = slots.get(id); if (id === BOOK && mine && typeof e.text === 'string' && typeof mine.text === 'string') { const text = blend(mine.text, e.text); slots.set(id, { ...e, text, at: text === e.text ? e.at : Date.now() }); return text !== e.text; }
	if (!mine || e.at > mine.at) { slots.set(id, { ...e }); return false; } return e.at < mine.at;
}

const good = e => e && typeof e === 'object' && (e.gone || typeof e.text === 'string') && Number.isFinite(e.at);
function local(id) {
	try { localStorage.setItem(KEY + id, JSON.stringify(slots.get(id))); return true; } catch { return false; }
}
function readLocal() {
	try {
		for (let i = 0; i < localStorage.length; i++) {
			const k = localStorage.key(i); if (!k.startsWith(KEY)) continue;
			try { const e = JSON.parse(localStorage.getItem(k)); if (good(e)) slots.set(k.slice(KEY.length), e); } catch { /* пошкоджений запис пропускаємо */ }
		}
		const e = JSON.parse(localStorage.getItem(OLD));
		if (good(e)) { const have = slots.get(FIRST); if (!have || have.at < e.at) slots.set(FIRST, e); if (local(FIRST)) localStorage.removeItem(OLD); }
	} catch { /* без сховища граємо далі */ }
}
export async function openStore() {
	readLocal();
	if (!window.claude?.use) {
		if (!FIREBASE) return; store.canLogin = true;
		if (remembered()) { const p = await limit(current(), 8000); if (p) await attach(p); else store.trouble = 'Не вдалося зв\'язатися з акаунтом. Острови з нього з\'являться, коли буде зв\'язок.'; } else warm().catch(() => null);
		return;
	}
	const db = await limit(window.claude?.use?.('db'), 6000), user = db && await limit(window.claude.use('user'), 3000), uid = user && await limit(user.id(), 3000);
	if (!db || !uid) return;
	const base = `data/users/${uid}`, snap = await limit(db.collection(base).get(), 8000);
	if (!snap || snap.metadata?.fromCache) return; // без певної відповіді не пишемо, щоб не затерти старі острови
	for (const d of snap.docs) {
		const id = d.id === FIRST ? FIRST : d.id.startsWith(FIRST + '-') ? d.id.slice(FIRST.length + 1) : null, e = id && d.data(); if (!id || !good(e)) continue;
		if (take(id, e) && (slots.get(id).gone ? !e.gone : id === BOOK)) dirty.add(id); local(id);
	}
	cloud = id => db.doc(`${base}/${id === FIRST ? FIRST : FIRST + '-' + id}`); store.where = 'account'; push();
}
/** Підключає акаунт: гостьові острови переїжджають до нього, з двох копій лишається новіша. */
export async function attach(p) {
	const guest = [...slots], mark = 'reikograd-acc:' + p.uid + ':'; google = true; KEY = mark; slots.clear(); dirty.clear(); store.user = { name: p.name }; store.trouble = '';
	try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith(mark)) continue; try { const e = JSON.parse(localStorage.getItem(k)); if (good(e)) slots.set(k.slice(mark.length), e); } catch { /* пошкоджений запис пропускаємо */ } } } catch { /* без сховища граємо далі */ }
	for (const [id, e] of guest) { if (!e.gone) take(id, e); const kept = local(id); if (kept || e.gone) try { localStorage.removeItem(GUEST + id); } catch { /* лишиться копія гостя */ } }
	const all = await limit(p.all(), 10000); if (!all) { store.trouble = 'Акаунт зараз недоступний. Острови поки зберігаються в цьому браузері.'; return; } // не прочитавши хмару, нічого в неї не пишемо
	const seen = new Map(all.filter(([, e]) => good(e)));
	for (const [id, e] of seen) { take(id, e); local(id); }
	for (const [id, e] of slots) if (!seen.has(id) ? !e.gone : e.at > seen.get(id).at) dirty.add(id);
	cloud = id => ({ set: e => p.set(id, e) }); store.where = 'account'; await push(true);
}
export async function login() { store.trouble = ''; try { await attach(await signIn()); } catch (e) { store.trouble = why(e); console.warn('login', e?.code || e); } }
export async function logout() { await push(true); try { await signOut(); location.reload(); } catch (e) { store.trouble = 'Вийти не вдалося. Перевірте інтернет і спробуйте ще раз.'; console.warn('logout', e?.code || e); } }
/** Острови, найновіший перший. */
export const list = () => [...slots].filter(([id, e]) => !e.gone && id !== BOOK).map(([id, e]) => ({ id, ...e })).sort((a, b) => (b.info?.last ?? b.at) - (a.info?.last ?? a.at));
export function save(id, name, text, info) { slots.set(id, { name, text, info, at: Date.now() }); dirty.add(id); return local(id) || !!cloud; }
export function rename(id, name) { const e = slots.get(id); if (e && !e.gone) save(id, name, e.text, e.info ? { ...e.info, last: e.info.last ?? e.at } : null); } // перейменувати не означає зіграти
export function drop(id) {
	slots.set(id, { gone: true, at: Date.now() }); dirty.add(id); local(id);
	if (id === FIRST) try { localStorage.removeItem(OLD); } catch { /* нічого прибирати */ }
}
/** now: записати одразу, не чекаючи хвилини. */
export async function push(now) {
	if (!cloud || busy || !dirty.size || (google && !now && Date.now() - pushed < PAUSE)) return; busy = true; pushed = Date.now();
	for (const id of [...dirty]) {
		dirty.delete(id);
		try { await cloud(id).set(JSON.parse(JSON.stringify(slots.get(id)))); store.where = 'account'; } catch (e) { console.warn('cloud save', e); store.where = 'browser'; dirty.add(id); }
	}
	busy = false;
}

// Збереження: кілька островів, завжди в браузері, а якщо можна, то ще й в акаунті гравця.
// Кожен острів лежить окремим записом: {name, text, info, at}, видалений: {gone, at}.
const KEY = 'reikograd-save:', OLD = 'reikograd-save', FIRST = 'rails'; // до версії 1.2 збереження було одне
const limit = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(() => r(null), ms))]);
const slots = new Map(), dirty = new Set();
let cloud = null, busy = false;
export const store = { where: 'browser' };
export const MAX_SAVES = 10;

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
	const db = await limit(window.claude?.use?.('db'), 6000), user = db && await limit(window.claude.use('user'), 3000), uid = user && await limit(user.id(), 3000);
	if (!db || !uid) return;
	const base = `data/users/${uid}`, snap = await limit(db.collection(base).get(), 8000);
	if (!snap || snap.metadata?.fromCache) return; // без певної відповіді не пишемо, щоб не затерти старі острови
	for (const d of snap.docs) {
		const id = d.id === FIRST ? FIRST : d.id.startsWith(FIRST + '-') ? d.id.slice(FIRST.length + 1) : null, e = id && d.data(); if (!id || !good(e)) continue;
		const mine = slots.get(id);
		if (!mine || e.at > mine.at) { slots.set(id, { ...e }); local(id); } else if (mine.gone && !e.gone) dirty.add(id);
	}
	cloud = id => db.doc(`${base}/${id === FIRST ? FIRST : FIRST + '-' + id}`); store.where = 'account'; push();
}
/** Острови, найновіший перший. */
export const list = () => [...slots].filter(([, e]) => !e.gone).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.at - a.at);
export function save(id, name, text, info) { slots.set(id, { name, text, info, at: Date.now() }); dirty.add(id); return local(id) || !!cloud; }
export function rename(id, name) { const e = slots.get(id); if (e && !e.gone) save(id, name, e.text, e.info || null); }
export function drop(id) {
	slots.set(id, { gone: true, at: Date.now() }); dirty.add(id); local(id);
	if (id === FIRST) try { localStorage.removeItem(OLD); } catch { /* нічого прибирати */ }
}
export async function push() {
	if (!cloud || busy) return; busy = true;
	for (const id of [...dirty]) {
		dirty.delete(id);
		try { await cloud(id).set(JSON.parse(JSON.stringify(slots.get(id)))); store.where = 'account'; } catch (e) { console.warn('cloud save', e); store.where = 'browser'; dirty.add(id); }
	}
	busy = false;
}

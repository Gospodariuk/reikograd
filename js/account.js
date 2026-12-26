// Вхід через Google і збереження в хмарі (Firebase). Працює лише там, де заповнено FIREBASE; без нього гра зберігає острови в браузері.
/** Налаштування вебзастосунку з консолі Firebase. Це не пароль: доступ до даних обмежують правила у firestore.rules. */
export const FIREBASE = { apiKey: 'AIzaSyBNuo10qkOKFWgj7p0CkX9rVJtcTBmIM-k', authDomain: 'reikograd.firebaseapp.com', projectId: 'reikograd', appId: '1:663262446131:web:8c670437e09de06e421946', databaseURL: 'https://reikograd-default-rtdb.europe-west1.firebasedatabase.app' };

const SDK = 'https://www.gstatic.com/firebasejs/12.7.0/', FLAG = 'reikograd-google';
let ready = null;
/** Завантажує бібліотеку заздалегідь, щоб вікно входу відкрилося одразу після натискання. */
export function warm() {
	return ready ||= (async () => {
		const [A, U, F] = await Promise.all(['app', 'auth', 'firestore-lite'].map(m => import(SDK + 'firebase-' + m + '.js'))), app = A.initializeApp(FIREBASE), auth = U.getAuth(app); auth.languageCode = 'uk';
		await auth.authStateReady(); return { U, F, auth, app, db: F.getFirestore(app) };
	})().catch(e => { ready = null; throw e; });
}
/** Сховище гравця: острови лежать у users/{uid}/saves/{острів}. */
function player({ F, db }, user) {
	const path = 'users/' + user.uid + '/saves';
	return { uid: user.uid, name: user.displayName || 'гравець', all: async () => (await F.getDocs(F.collection(db, path))).docs.map(d => [d.id, d.data()]), set: (id, e) => F.setDoc(F.doc(db, path, id), e) };
}
/** Спільна гра: база з миттєвим зв'язком і гравець {uid, name, email, guest}. Без входу через Google гравець стає гостем. */
export async function together(name) {
	const k = await warm(), D = k.D ||= await import(SDK + 'firebase-database.js'), d = D.getDatabase(k.app), ref = p => D.ref(d, p);
	if (!k.auth.currentUser) await k.U.signInAnonymously(k.auth); const u = k.auth.currentUser, on = { value: (r, f) => D.onValue(r, s => f(s.val()), () => {}), added: (r, f) => D.onChildAdded(r, s => f(s.val(), s.key), () => {}) };
	const db = {
		get: async p => (await D.get(ref(p))).val(), set: (p, v) => D.set(ref(p), v), update: (p, v) => D.update(ref(p), v), push: async (p, v) => { await D.push(ref(p), v); }, on: (p, ev, f) => on[ev](ref(p), f),
		tx: async (p, f) => (await D.runTransaction(ref(p), f, { applyLocally: false })).committed, gone: p => { D.onDisconnect(ref(p)).remove().catch(() => null); }, state: f => D.onValue(ref('.info/connected'), s => f(!!s.val())),
	};
	return { db, me: { uid: u.uid, name: u.isAnonymous ? name : (u.displayName || '').split(' ')[0] || 'Гравець', email: u.isAnonymous ? '' : u.email, guest: u.isAnonymous } };
}
export const remembered = () => { try { return localStorage.getItem(FLAG) === '1'; } catch { return false; } };
const remember = on => { try { if (on) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch { /* без сховища вхід діє до закриття вкладки */ } };
/** Гравець, який уже входив у цьому браузері, або null. */
export async function current() { const k = await warm(); return k.auth.currentUser && !k.auth.currentUser.isAnonymous ? player(k, k.auth.currentUser) : null; }
export async function signIn() {
	const k = await warm(), p = new k.U.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
	const got = await k.U.signInWithPopup(k.auth, p); remember(true); return player(k, got.user);
}
export async function signOut() { const k = await warm(); await k.U.signOut(k.auth); remember(false); }
/** Пояснення помилки входу звичайними словами. */
export const why = e => ({ 'auth/popup-blocked': 'Браузер заблокував вікно входу. Дозвольте спливні вікна для цього сайту й спробуйте ще раз.', 'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/network-request-failed': 'Немає зв\'язку. Перевірте інтернет і спробуйте ще раз.' }[e?.code] ?? 'Увійти не вдалося. Спробуйте ще раз трохи пізніше.');
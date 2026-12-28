// Звіти про помилки: гра сама надсилає короткий опис помилки, зависання чи раптового закриття. Розробник читає їх у Realtime Database, гілка reports.
// У звіті немає імен, пошти, назв і самих островів: лише що зламалося, версія, браузер, розмір острова й останні кнопки. Вимикається в налаштуваннях.
import { FIREBASE } from './account.js';
import { VERSION } from './update.js';

const HOME = 'gospodariuk.github.io', ALIVE = 'reikograd-alive', MOST = 5, FREEZE = 3, HANG = 15; // MOST: різних звітів за один запуск; секунди мовчання сторінки
/** Текст помилки без усього, що міг написати гравець: чужі літери, пошта, адреси й текст у подвійних лапках зникають. */
export const clean = (t, n = 300) => String(t ?? '').replace(/[a-z]+:\/\/\S*?([\w.-]+\.js)\S*/gi, '$1').replace(/[a-z]+:\/\/\S+/gi, '~').replace(/\S+@\S+/g, '~').replace(/"[^"]*("|$)/g, '"~"').replace(/[^\x20-\x7e]+/g, '~').slice(0, n);
/** Рядки гри зі стека: «draw main:750:42». Порожньо, якщо помилка не з гри, а, скажімо, з розширення браузера. */
export function trace(stack) {
	const out = []; for (const l of String(stack || '').split('\n')) { const m = l.match(/\/js\/(\w+)\.js[^:\s]*:(\d+)(?::(\d+))?/); if (!m) continue; const f = l.match(/at (?:async )?([\w.$<>]+) \(/) || l.match(/^([\w.$<>/]+)@/); out.push(`${f ? f[1].slice(0, 40) + ' ' : ''}${m[1]}:${m[2]}${m[3] ? ':' + m[3] : ''}`); if (out.length === 8) break; }
	return out.join('\n');
}
function hash(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36).padStart(7, '0'); }
/** Браузер і система одним рядком, без решти подробиць. */
export function browser(ua) {
	const b = ua.match(/(Edg|OPR|Firefox|SamsungBrowser|CriOS|FxiOS|Chrome)\/(\d+)/) || (/Safari/.test(ua) && ua.match(/(Version)\/(\d+)/)) || [], s = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '?';
	return `${b[1] === 'Version' ? 'Safari' : b[1] || '?'} ${b[2] || ''} ${s}`;
}
/** Однакові помилки однієї версії лягають в один запис, а n рахує, скільки разів вони сталися. */
export function entry(kind, message, stack, about) {
	const m = clean(message), s = trace(stack), q = { k: kind, m, s, v: VERSION, c: JSON.stringify(about).slice(0, 900), at: { '.sv': 'timestamp' }, n: { '.sv': { increment: 1 } } };
	return [`${VERSION.replace(/\W/g, '_')}-${hash(kind + m.replace(/\d+/g, '#') + s.split('\n')[0])}`, q];
}
/** Журнал одного запуску: кожну помилку надсилає один раз. */
export function makeLog(send, about, allowed = () => true) {
	const seen = new Set();
	return (kind, message, stack) => {
		if (!allowed() || seen.size >= MOST || /ResizeObserver loop/.test(message)) return false; if (kind === 'error' && !trace(stack)) return false;
		const [id, q] = entry(kind, message, stack, about()); if (seen.has(id)) return false; seen.add(id); send(id, q); return true;
	};
}

let base = FIREBASE.databaseURL; const url = id => `${base}/reports/${id}.json?print=silent`, acts = [], born = Date.now();
const allowed = () => { try { return JSON.parse(localStorage.getItem('reikograd-prefs'))?.report !== false; } catch { return true; } };
/** Що відбувалося: лише числа й назви кнопок. */
export function about() {
	const o = { on: browser(navigator.userAgent), wide: innerWidth, up: Math.round((Date.now() - born) / 60000) }, g = window.game, s = g?.sim;
	try { if (s) Object.assign(o, g.state, { page: g.page?.[0] || '', size: s.opts.size, age: s.era?.n ?? -1, min: Math.round(s.time / 60), cars: s.cars.length, trains: s.trains.length, ships: s.ships.length, planes: s.planes.length, room: g.T.room ? 1 : 0 }); } catch { /* гра саме запускається */ }
	const mem = performance.memory?.usedJSHeapSize; if (mem) o.mb = Math.round(mem / 1048576); o.acts = acts.join(' '); return o;
}
const send = (id, q) => { fetch(url(id), { method: 'PATCH', body: JSON.stringify(q), keepalive: true }).catch(() => null); };
/** Повідомити про помилку, яку гра перехопила сама. На своєму комп'ютері під час розробки мовчить. */
export let tell = () => false;

/** Сторож в окремому потоці: помічає, що сторінка мовчить, і сам надсилає звіт, навіть коли вона вже не оживе. */
const GUARD = `let on = false, miss = 0, last = null;
onmessage = e => { if (e.data.rest) { on = false; miss = 0; return; } if (on && miss >= ${FREEZE * 4}) postMessage(miss / 4); if (e.data.url) last = e.data; on = true; miss = 0; };
setInterval(() => { if (on && ++miss === ${HANG * 4} && last) fetch(last.url, { method: 'PATCH', body: last.body }).catch(() => null); }, 250);`;

/** to: інша адреса для перевірок. */
export function watch(page = window, to = base) {
	base = to; 	tell = makeLog(send, about, allowed);
	page.addEventListener('error', e => { if (e.error || e.filename) tell('error', e.message, e.error?.stack || `/js/${e.filename.split('/js/')[1]}:${e.lineno}`); });
	page.addEventListener('unhandledrejection', e => tell('error', e.reason?.message || e.reason, e.reason?.stack));
	document.addEventListener('webglcontextlost', () => tell('gpu', 'context lost', ''), true);
	try { const was = JSON.parse(localStorage.getItem(ALIVE)); localStorage.removeItem(ALIVE); if (was?.[0] && allowed()) send(was[0], was[1]); } catch { /* минулого разу все закрилося як слід */ }
	let guard = null; try { guard = new Worker(URL.createObjectURL(new Blob([GUARD], { type: 'text/javascript' }))); guard.onmessage = e => { if (e.data < HANG) tell('freeze', 'after ' + (acts.at(-1) || 'nothing'), ''); }; } catch { /* без сторожа лишаються звичайні помилки */ }
	const brief = () => { if (!guard || document.hidden || !allowed()) return; const [id, q] = entry('hang', 'after ' + (acts.at(-1) || 'nothing'), '', about()); guard.postMessage({ url: url(id), body: JSON.stringify(q) }); };
	const note = a => { acts.push(a.slice(0, 24)); if (acts.length > 14) acts.shift(); brief(); };
	document.addEventListener('click', e => { const b = e.target.closest?.('[data-act]'); if (b) note(b.dataset.act.split(' ')[0]); else if (e.target.id === 'view') note('@island'); }, true);
	document.addEventListener('keydown', e => { if (!e.repeat && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !/^(Key[WASD]|Arrow)/.test(e.code)) note('#' + e.code); }, true); // те, що набирають у полях, не записуємо
	const away = () => { try { localStorage.removeItem(ALIVE); } catch { /* сховища немає */ } }, rest = () => { guard?.postMessage({ rest: true }); away(); };
	setInterval(() => { if (!document.hidden && allowed()) guard?.postMessage({}); }, 250);
	setInterval(() => { if (document.hidden) return; brief(); if (allowed() && page.game?.state?.playing) try { localStorage.setItem(ALIVE, JSON.stringify(entry('crash', 'page died after ' + (acts.at(-1) || 'nothing'), '', about()))); } catch { /* сховище повне */ } }, 5000);
	document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); }); page.addEventListener('pagehide', rest);
}
if (location.hostname === HOME) watch();

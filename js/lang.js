// Мови гри. Увесь інтерфейс написано українською, а цей файл перекладає вже готові написи на сторінці.
// Словники лежать у lang/*.json: ключ це український текст, {} місце для числа, назви чи іншого тексту. Нові ключі збирає lang/collect.ps1.
// Правила острова (Sim) завжди українські, тому у спільній грі кожен може мати свою мову.
const W = 30, H = 20, bar = (...c) => c.map((q, i) => `<rect x="${W / c.length * i}" width="${W / c.length + 0.1}" height="${H}" fill="${q}"/>`).join(''), row = (...c) => c.map((q, i) => `<rect y="${H / c.length * i}" width="${W}" height="${H / c.length + 0.1}" fill="${q}"/>`).join('');
const star = (x, y, r, c, a = 0) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.4 : r, b = (i * 36 - 90 + a) * Math.PI / 180; return (x + q * Math.cos(b)).toFixed(2) + ' ' + (y + q * Math.sin(b)).toFixed(2); }).join('L')}z" fill="${c}"/>`;
const gram = (x, y, a, l) => `<g transform="translate(${x} ${y}) rotate(${a})" fill="#111">${l.map((q, i) => (q ? `<rect x="-2.500" y="${i * 1.3 - 2}" width="5" height=".8"/>` : `<rect x="-2.500" y="${i * 1.3 - 2}" width="2.200" height=".8"/><rect x=".3" y="${i * 1.3 - 2}" width="2.200" height=".8"/>`)).join('')}</g>`;
/** Мови: код, власна назва, мітка для чисел, прапорець. */
export const LANGS = [
	['uk', 'Українська', row('#0057b7', '#ffd700')],
	['en', 'English', `<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.600"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6.600"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="4"/>`],
	['de', 'Deutsch', row('#111', '#dd0000', '#ffce00')],
	['fr', 'Français', bar('#0055a4', '#fff', '#ef4135')],
	['es', 'Español', `<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>`],
	['pt', 'Português (Brasil)', `<rect width="30" height="20" fill="#009c3b"/><path d="M15 2.500L27 10 15 17.500 3 10z" fill="#ffdf00"/><circle cx="15" cy="10" r="4" fill="#002776"/><path d="M11.200 9.200q4-1 7.500 2" stroke="#fff" stroke-width=".9" fill="none"/>`],
	['it', 'Italiano', bar('#009246', '#fff', '#ce2b37')],
	['pl', 'Polski', row('#fff', '#dc143c')],
	['tr', 'Türkçe', `<rect width="30" height="20" fill="#e30a17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.300" cy="10" r="4" fill="#e30a17"/>${star(17.6, 10, 2.5, '#fff', -90)}`],
	['zh', '简体中文', `<rect width="30" height="20" fill="#de2910"/>${star(5.5, 5.5, 3, '#ffde00')}${star(11, 2.5, 1, '#ffde00', 20)}${star(13, 4.7, 1, '#ffde00', 45)}${star(13, 7.5, 1, '#ffde00')}${star(11, 9.5, 1, '#ffde00', 20)}`],
	['ja', '日本語', `<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>`],
	['ko', '한국어', `<rect width="30" height="20" fill="#fff"/><g transform="rotate(33 15 10)"><path d="M10 10a5 5 0 0110 0z" fill="#cd2e3a"/><path d="M10 10a5 5 0 0010 0z" fill="#0047a0"/><circle cx="12.500" cy="10" r="2.500" fill="#cd2e3a"/><circle cx="17.500" cy="10" r="2.500" fill="#0047a0"/></g>${gram(5.5, 4.5, -56, [1, 1, 1])}${gram(24.5, 15.5, -56, [0, 0, 0])}${gram(24.5, 4.5, 56, [0, 1, 0])}${gram(5.5, 15.5, 56, [1, 0, 1])}`],
];
export const flag = k => `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${LANGS.find(l => l[0] === k)[2]}</svg>`;

const UK = /[а-яіїєґ]/i, CJK = /^(zh|ja)$/, PAIRS = { "зг": 'zgh', "ЗГ": 'ZGH', "Зг": 'Zgh' };
const PLAIN = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia' }, FIRST = { є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya' };
/** Українська назва латинкою за державним правилом (постанова № 55). */
export function latin(name) {
	return name.split(/([\s-]+)/).map(w => { const t = w.replace(/[’']/g, ''); let o = ''; for (let i = 0; i < t.length; i++) { const two = PAIRS[t.slice(i, i + 2)]; if (two) { o += two; i++; continue; } const c = t[i], l = c.toLowerCase(), q = (i === 0 && FIRST[l]) || PLAIN[l]; o += q === undefined ? c : c === l || !q ? q : q[0].toUpperCase() + q.slice(1); } return o; }).join('');
}

let now = 'uk', words = new Map(), shapes = [], cache = new Map(), towns = new Set();
export const lang = () => now;
/** Назви міст поточного острова: їх пишемо латинкою, а не перекладаємо. */
export function townsAre(list) { towns = new Set(list); cache.clear(); }
export const missing = new Set(); // для перевірок: чого немає у словнику
const low = s => s.toLowerCase(), cap = s => (now === 'tr' ? s.charAt(0).toLocaleUpperCase('tr') : s.charAt(0).toUpperCase()) + s.slice(1), small = c => now === 'tr' ? c.toLocaleLowerCase('tr') : low(c), first = s => s.search(/[^\s«"'(+]/);
/** Велика чи мала перша літера, як в оригіналі. */
function dress(from, key, to) {
	const a = from[first(from)] || '', b = key[first(key)] || ''; if (a === b || low(a) !== low(b)) return to; const i = first(to); if (i < 0) return to;
	return a !== low(a) ? to.slice(0, i) + cap(to.slice(i)) : now === 'de' ? to : to.slice(0, i) + small(to[i]) + to.slice(i + 1);
}
function learn(dict) {
	words = new Map(); shapes = []; cache.clear(); const add = (k, v) => { if (!k || !v || !UK.test(k)) return; if (k.includes('{}')) shapes.push([k, v]); else if (!words.has(low(k))) words.set(low(k), [k, v]); };
	for (const k in dict) add(k, dict[k]);
	for (const k in dict) { // напис міг розірватися на малюнку чи жирному тексті: тоді переклад шукаємо за частиною
		let a = k, b = dict[k]; const tail = /[\s:.,(+]*\{\}$/, head = /^\{\}[\s:.,)]*/; if (tail.test(a) && tail.test(b)) { a = a.replace(tail, ''); b = b.replace(tail, ''); add(a, b); } if (head.test(a) && head.test(b)) add(a.replace(head, ''), b.replace(head, ''));
	}
	shapes = shapes.map(([k, v]) => ({ k, v, n: k.replace(/\{\}/g, '').length, r: new RegExp('^' + k.split('{}').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*?)') + '$', 'i') })).sort((a, b) => b.n - a.n);
}
const fill = (v, args) => { let i = 0; return v.replace(/\{(\d?)\}/g, (_, n) => args[n ? n - 1 : i++] ?? ''); };
/** Частини, на які ділимо довгий напис: спершу речення, далі дрібніше. */
const CUTS = [/([.!?…]\s+)/, /(;\s+)/, /(\s+→\s+)/, /(:\s+)/, /(\s+–\s+)/, /(,\s+)/, /(\s+\()/, /(\s+\+\s+)/, /((?:(?<=^віддає)|(?<=^приймає))\s+)/i, /(\s+і\s+)/];
const QUOTES = { fr: "\u00ab\u00bb", es: "\u00ab\u00bb", it: "\u00ab\u00bb", de: "\u201e\u201c", pl: "\u201e\u201d", ja: "\u300c\u300d", ko: '""' };
/** Перекладає text. ok: чи все знайшлося. */
function look(text, deep = 0) {
	const m = /^([\s.,:;)(→✓]*)([^]*?)([\s.,:;)(→+✓]*)$/.exec(text), a = m[1], t = m[2], z = m[3]; if (!UK.test(t)) return { s: text, ok: true };
	const end = CJK.test(now) ? z.replace(/^\./, '。') : z, done = (s, ok = true) => ({ s: a + s + end, ok });
	const w = words.get(low(t)); if (w) return done(dress(t, w[0], w[1]));
	if (towns.has(t)) return done(latin(t));
	const num = /^(.*?\D)(\s\d+)$/.exec(t); if (num) { const q = look(num[1], deep + 1); if (q.ok) return done(q.s + num[2]); }
	const quoted = /^«([^«»]*)»$/.exec(t); if (quoted) { const q = look(quoted[1], deep + 1), [l, r] = QUOTES[now] || "\u201c\u201d"; return done(l + q.s + r, q.ok); }
	if (deep < 6) {
		let best = null;
		for (const { k, v, r } of shapes) { const g = r.exec(t); if (!g) continue; const args = g.slice(1).map(x => look(x, deep + 1)), out = { s: dress(t, k, fill(v, args.map(q => q.s))), ok: args.every(q => q.ok) }; if (out.ok) return done(out.s); best ||= out; }
		for (const cut of CUTS) {
			const p = t.split(cut); if (p.length < 3) continue; let s = '', ok = true;
			for (let i = 0; i < p.length;) { let hit = null, j = p.length; for (; j > i; j -= 2) { if (i === 0 && j === p.length) continue; const q = look(p.slice(i, j).join(''), deep + 1); if (q.ok || j === i + 1) { hit = q; break; } } s += hit.s; ok &&= hit.ok; i = j; if (i < p.length) { s += joint(p[i]); i++; } }
			if (ok) return done(s); if (!best) best = { s, ok };
			if (deep === 0 || !best.ok) best = { s, ok }; break;
		}
		if (best) return done(best.s, false);
	}
	return done(t, false);
}
const JOIN = { ' і ': { en: ' and ', de: ' und ', fr: ' et ', es: ' y ', pt: ' e ', it: ' e ', pl: ' i ', tr: ' ve ', zh: '、', ja: '、', ko: ', ' } };
const joint = s => JOIN[s]?.[now] ?? (CJK.test(now) ? s.replace(/^\.\s+/, '。').replace(/^,\s+/, '、').replace(/^;\s+/, ';').replace(/^:\s+/, ':') : s);
/** Переклад напису поточною мовою. */
export function tr(text) {
	if (now === 'uk' || !UK.test(text)) return text; const had = cache.get(text); if (had !== undefined) return had;
	const t = text.replace(/\s+/g, ' '), q = look(t); if (!q.ok) missing.add(t.trim()); if (cache.size > 6000) cache.clear(); q.s = q.s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0'); cache.set(text, q.s); return q.s;
}
// --- Сторінка ------------------------------------------------------------------------------
const ATTR = ['title', 'aria-label', 'placeholder'], source = new WeakMap(); // source: вузол → [український напис, показаний]
function node(n) {
	if (n.nodeType === 3) { const had = source.get(n), text = had && n.data === had[1] ? had[0] : n.data; if (!had && !UK.test(text)) return; if (n.parentNode?.closest?.('[data-raw]')) return; const to = tr(text); source.set(n, [text, to]); if (n.data !== to) n.data = to; return; }
	if (n.nodeType !== 1 || /^(SCRIPT|STYLE|svg)$/.test(n.nodeName) && !n.hasAttribute('aria-label')) return;
	for (const k of ATTR) if (n.hasAttribute(k)) { const v = n.getAttribute(k), all = source.get(n) || {}, text = all[k] && v === all[k][1] ? all[k][0] : v; if (!all[k] && !UK.test(text)) continue; const to = tr(text); all[k] = [text, to]; source.set(n, all); if (v !== to) n.setAttribute(k, to); }
	for (let c = n.firstChild; c; c = c.nextSibling) node(c);
}
const watch = new MutationObserver(list => { for (const m of list) if (m.type === 'childList') m.addedNodes.forEach(node); else node(m.target); });
/** Вмикає мову. Повертає false, якщо словник не завантажився. */
export async function setLang(k) {
	if (!LANGS.some(l => l[0] === k)) k = 'en';
	if (k !== 'uk') try { const r = await fetch(`./lang/${k}.json`, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); const d = await r.json(); now = k; learn(d); } catch (e) { console.warn('language', k, e); return false; }
	else now = k;
	missing.clear(); document.documentElement.lang = { pt: 'pt-BR', zh: 'zh-CN' }[k] || k; document.title = k === 'uk' ? 'Рейкоград' : tr('Рейкоград'); node(document.body);
	if (k === 'uk') watch.disconnect(); else watch.observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTR }); return true;
}
/** Мова браузера, якщо гра її знає. */
export function guess() { for (const l of navigator.languages || [navigator.language || 'uk']) { const k = l.slice(0, 2).toLowerCase(); if (LANGS.some(q => q[0] === k)) return k; } return 'en'; }
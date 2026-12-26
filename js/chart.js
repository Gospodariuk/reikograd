// Графіки розвитку: сторінка «Фінанси», вкладка «Графіки». Дані збирає team.js (chron): рядок кожні три місяці для кожного гравця.
import { MONTH } from './sim.js';

const YEAR = MONTH * 12, L = 44, T = 12, B = 24;
/** Показники: [назва, стовпець chron, чи рахувати приріст за останній рік]. */
export const METRICS = { income: ['Дохід за рік', 1, true], net: ['Прибуток за рік', 2, true], cargo: ['Вантаж за рік', 3, true], fleet: ['Транспорт', 4, false], money: ['Гроші', 5, false] };
/** Значення стовпця k у момент t: між записами рівномірно. */
function at(rows, k, t) {
	let i = rows.length - 1; if (t >= rows[i][0]) return rows[i][k]; if (t <= rows[0][0]) return rows[0][k];
	while (rows[i][0] > t) i--; const a = rows[i], b = rows[i + 1]; return a[k] + (b[k] - a[k]) * (t - a[0]) / (b[0] - a[0] || 1);
}
/** Показник m гравця в момент t. */
export function value(rows, m, t) { const [, k, rate] = METRICS[m]; return rate ? at(rows, k, t) - at(rows, k, t - YEAR) : at(rows, k, t); }
/** Приріст показника m від часу a до b. */
export const growth = (rows, m, a, b) => at(rows, METRICS[m][1], b) - at(rows, METRICS[m][1], a);
/** Круглий крок поділок, щоб їх було не більше n. */
function nice(span, n) { let s = 1; while (span / s > n) s *= String(s)[0] === '2' ? 2.5 : 2; return s; }
const short = v => { const a = Math.abs(v), f = (q, u) => (Math.round(v / q * 10) / 10).toLocaleString('uk-UA') + u; return a >= 1e6 ? f(1e6, 'M') : a >= 1e3 ? f(1e3, 'k') : String(Math.round(v)); };
/** Межі часу графіка для кількох гравців. */
export function range(list) { return [Math.min(...list.map(q => q.rows[0][0])), Math.max(...list.map(q => q.rows[q.rows.length - 1][0]))]; }
/** list: [{rows, hue, name}]. probe: 0..1, де стоїть указівник, або null. W, H: розмір поля. esc: захист імен. */
export function plot(list, m, probe, esc, W = 320, H = 190) {
	const [t0, t1] = range(list), many = list.length > 1, R = many ? 66 : 14, w = W - L - R, h = H - T - B, x = t => L + (t - t0) / (t1 - t0) * w;
	const lines = list.map(q => { const ts = [...new Set([...q.rows.map(r => r[0]), t1])].sort((a, b) => a - b); return { ...q, pts: ts.map(t => [t, value(q.rows, m, t)]) }; }), all = lines.flatMap(q => q.pts.map(p => p[1]));
	let lo = Math.min(0, ...all), hi = Math.max(1, ...all); const s = nice(hi - lo, 4); lo = Math.floor(lo / s) * s; hi = Math.ceil(hi / s) * s; const y = v => T + (hi - v) / (hi - lo) * h, n = v => v.toFixed(1); let out = '';
	for (let v = lo; v <= hi + s / 2; v += s) out += `<path d="M${L} ${n(y(v))}H${W - R}" stroke="${Math.abs(v) < s / 9 ? '#9aa5c0' : '#e3e9f4'}" stroke-width="1"/><text x="${L - 6}" y="${n(y(v) + 4)}" text-anchor="end">${short(v)}</text>`;
	const years = (t1 - t0) / YEAR, step = Math.max(1, Math.ceil(years / (W / 64))); let marks = 0; for (let q = Math.ceil(t0 / YEAR); q * YEAR <= t1; q++) if (q % step === 0) { marks++; out += `<path d="M${n(x(q * YEAR))} ${T + h}v4" stroke="#9aa5c0"/><text x="${n(x(q * YEAR))}" y="${H - 6}" text-anchor="middle">${1950 + q}</text>`; }
	if (!marks) out += `<text x="${L + w / 2}" y="${H - 6}" text-anchor="middle">${1950 + Math.floor(t0 / YEAR)}</text>`;
	const ends = lines.map(q => ({ q, y: y(q.pts[q.pts.length - 1][1]) })).sort((a, b) => a.y - b.y); ends.forEach((e, i) => { e.at = Math.max(T + 4, e.y, i ? ends[i - 1].at + 13 : 0); }); const over = Math.max(0, (ends[ends.length - 1]?.at || 0) - (T + h + 2)); // підписи ліній не налізають один на одного
	for (const q of lines) { const d = q.pts.map((p, i) => `${i ? 'L' : 'M'}${n(x(p[0]))} ${n(y(p[1]))}`).join(''); if (!many) out += `<path d="${d}L${n(x(t1))} ${n(y(0))}L${n(x(q.pts[0][0]))} ${n(y(0))}Z" fill="${q.hue}" opacity=".1"/>`; out += `<path d="${d}" fill="none" stroke="${q.hue}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`; }
	for (const e of ends) { out += `<circle cx="${n(x(t1))}" cy="${n(e.y)}" r="4" fill="${e.q.hue}" stroke="#fff" stroke-width="2"/>`; if (many) out += `<text class="who" x="${n(x(t1) + 9)}" y="${n(e.at - over + 4)}">${esc(e.q.name.length > 8 ? e.q.name.slice(0, 7) + '…' : e.q.name)}</text>`; }
	if (probe !== null) { const t = t0 + (t1 - t0) * probe; out += `<path d="M${n(x(t))} ${T}V${T + h}" stroke="#1f2b56" stroke-width="1"/>`; for (const q of lines) out += `<circle cx="${n(x(t))}" cy="${n(y(value(q.rows, m, t)))}" r="4.500" fill="${q.hue}" stroke="#fff" stroke-width="2"/>`; }
	return `<svg class="plot" data-raw viewBox="0 0 ${W} ${H}" data-from="${L / W}" data-to="${(W - R) / W}" role="img" aria-label="${METRICS[m][0]}">${out}</svg>`;
}

// Мапа всього острова на сторінці «Мапа»: земля, міста, станції, лінії струму й місце камери.
// Під час пошуку на великому острові показує лише околицю з найближчими парами.
import { N, cx, cz, mid } from './sim.js';
import { midOf } from './gates.js';

const S = 300; let base = null, sheet = null, grip = null, owner = null, at = 0, win = { x: 0, z: 0, w: 1 }, shown = '';
/** Яку частину острова видно: увесь або квадрат довкола камери, куди вміщаються знайдені пари. */
function frame(view, find) {
	if (!find || N <= 260) return { x: 0, z: 0, w: N }; const { x, z } = view.look, all = find.pairs.slice(0, 3).flat().filter(q => q.id >= 0); let r = 50; for (const s of all) r = Math.max(r, Math.abs(s.x - x) + 12, Math.abs(s.z - z) + 12);
	const w = Math.min(N, Math.ceil(r / 25) * 50), t = w / 20, fit = v => Math.max(0, Math.min(N - w, Math.round((v - w / 2) / t) * t)); return { x: fit(x), z: fit(z), w };
}
/** Земля малюється раз на пів хвилини: на великому острові це мільйони клітинок, тому беремо лише кожну n-ту. */
function land(sim) {
	const key = `${win.x},${win.z},${win.w}`; if (owner === sim && shown === key && performance.now() - at < 30000) return base; owner = sim; shown = key; at = performance.now(); base ||= Object.assign(document.createElement('canvas'), { width: S, height: S });
	const g = base.getContext('2d'), img = g.createImageData(S, S), p = img.data;
	for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
		const c = Math.floor(win.z + (v + 0.5) * win.w / S) * N + Math.floor(win.x + (u + 0.5) * win.w / S), h = sim.H[c], i = (v * S + u) * 4, t = sim.tree[c] ? 1 : 0;
		const [r, a, b] = h < -0.5 ? [38, 122, 199] : h < 0 ? [84, 178, 224] : h < 0.15 ? [246, 222, 150] : h > 2.6 ? [236, 240, 246] : h > 1.6 ? [152, 148, 140] : t ? [66, 150, 72] : [132 - h * 18, 203 - h * 26, 74];
		p[i] = r; p[i + 1] = a; p[i + 2] = b; p[i + 3] = 255;
	}
	g.putImageData(img, 0, 0); return base;
}
export function drawMap(canvas, sim, view, find) {
	sheet ||= Object.assign(document.createElement('canvas'), { width: S, height: S }); if (!grip) win = frame(view, find); const g = sheet.getContext('2d'), k = S / win.w, dot = (c, r, color, line) => { g.beginPath(); g.arc((cx(c) + 0.5) * k, (cz(c) + 0.5) * k, r, 0, 7); g.fillStyle = color; g.fill(); if (line) { g.lineWidth = 1; g.strokeStyle = line; g.stroke(); } };
	g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(land(sim), 0, 0); g.translate(-win.x * k, -win.z * k); const small = win.w < N ? 2.6 : sim.sites.length > 1500 ? 1 : sim.sites.length > 300 ? 1.6 : 2.6;
	for (const s of sim.sites) if (!s.dead && !s.veil) { if (s.kind === 'town') dot(s.cells[0], small, '#ffffff', small > 1.5 ? '#1f2b56' : ''); else if (small > 1) dot(s.cells[0], small * 0.75, sim.shut(s) ? '#8a92ab' : '#3b4268'); }
	g.strokeStyle = '#ffe14d'; g.lineWidth = 1.2; g.beginPath(); for (const [c, q] of sim.poles) for (const e of q.to) if (e > c) { g.moveTo(cx(c) * k, cz(c) * k); g.lineTo(cx(e) * k, cz(e) * k); } g.stroke();
	for (const st of [...sim.stations, ...sim.halts]) dot(mid(st), 3, '#ff5a4e', '#fff'); for (const t of sim.fleet()) if (t.state === 'run') { const [x, z] = sim.place(t); g.fillStyle = '#ffc83d'; g.fillRect(x * k - 1.5, z * k - 1.5, 3, 3); }
	if (find) { // шукаємо вантаж: стрілки до найближчих, кола віддають, квадрати приймають
		const p = s => midOf(s).map(v => (v + 0.5) * k);
		for (const s of find.give) { const [x, z] = p(s); g.beginPath(); g.arc(x, z, 5, 0, 7); g.fillStyle = find.color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
		for (const s of find.take) { const [x, z] = p(s); g.fillStyle = '#fff'; g.fillRect(x - 5.5, z - 5.5, 11, 11); g.fillStyle = find.color; g.fillRect(x - 3.5, z - 3.5, 7, 7); }
		for (const [a, b] of find.pairs) { const [x, z] = p(a), [u, v] = p(b), q = Math.atan2(v - z, u - x), e = [u - Math.cos(q) * 6, v - Math.sin(q) * 6]; for (const [w, c] of [[4.5, '#fff'], [2.2, '#1f2b56']]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, z); g.lineTo(...e); for (const d of [2.6, -2.6]) { g.moveTo(...e); g.lineTo(e[0] + Math.cos(q + d) * 6, e[1] + Math.sin(q + d) * 6); } g.stroke(); } }
	}
	drawEye(canvas, view);
}
/** Мапа з рамкою камери. Дешева, тому малюється щокадру: рамка рухається плавно. Поки її тягнуть, вона стоїть рівно під пальцем. */
export function drawEye(canvas, view) {
	if (!canvas || !sheet) return; const px = Math.max(S, Math.min(900, Math.round(canvas.clientWidth * (globalThis.devicePixelRatio || 1)))); if (canvas.height !== px) canvas.width = canvas.height = px;
	const g = canvas.getContext('2d'), q = px / S, k = px / win.w, at = grip ? view.goal : view.look, x = (at.x - win.x) * k, z = (at.z - win.z) * k, r = Math.max(5 * q, view.dist * 0.6 * k); g.drawImage(sheet, 0, 0, px, px);
	g.strokeStyle = '#fff'; g.lineWidth = 3.5 * q; g.strokeRect(x - r, z - r, r * 2, r * 2); g.strokeStyle = '#ff2f6d'; g.lineWidth = 1.8 * q; g.strokeRect(x - r, z - r, r * 2, r * 2);
}
/** Взяли мапу: за рамку тягнемо її саму, повз рамку камера спершу летить туди. */
export function grabMap(canvas, e, view) {
	const [x, z] = spotOn(canvas, e), r = Math.max(5 / S * win.w, view.dist * 0.6), dx = view.goal.x - x, dz = view.goal.z - z, on = Math.max(Math.abs(dx), Math.abs(dz)) <= r; grip = { canvas, dx: on ? dx : 0, dz: on ? dz : 0 };
	if (!on) view.jump(x, z, Math.max(24, view.distGoal));
}
/** Веде камеру за пальцем. Повертає false, якщо мапу не тримають. */
export function dragMap(e, view) {
	if (!grip) return false; if (!grip.canvas.isConnected) { grip = null; return false; } const [x, z] = spotOn(grip.canvas, e), fit = v => Math.max(0, Math.min(N - 1, v)); view.jump(fit(x + grip.dx), fit(z + grip.dz)); return true;
}
export const dropMap = () => { const had = !!grip; grip = null; return had; };
/** Клітинка під точкою мапи. */
export const spotOn = (canvas, e) => { const b = canvas.getBoundingClientRect(); return [win.x + (e.clientX - b.left) / b.width * win.w, win.z + (e.clientY - b.top) / b.height * win.w]; };

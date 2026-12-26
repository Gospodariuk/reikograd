// Мапа всього острова на сторінці «Мапа»: земля, міста, станції, лінії струму й місце камери.
import { N, cx, cz, mid } from './sim.js';

const S = 300; let base = null, owner = null, at = 0;
/** Земля малюється раз на пів хвилини: на великому острові це мільйони клітинок, тому беремо лише кожну n-ту. */
function land(sim) {
	if (owner === sim && performance.now() - at < 30000) return base; owner = sim; at = performance.now(); base ||= Object.assign(document.createElement('canvas'), { width: S, height: S });
	const g = base.getContext('2d'), img = g.createImageData(S, S), p = img.data;
	for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
		const c = Math.floor((v + 0.5) * N / S) * N + Math.floor((u + 0.5) * N / S), h = sim.H[c], i = (v * S + u) * 4, t = sim.tree[c] ? 1 : 0;
		const [r, a, b] = h < -0.5 ? [38, 122, 199] : h < 0 ? [84, 178, 224] : h < 0.15 ? [246, 222, 150] : h > 2.6 ? [236, 240, 246] : h > 1.6 ? [152, 148, 140] : t ? [66, 150, 72] : [132 - h * 18, 203 - h * 26, 74];
		p[i] = r; p[i + 1] = a; p[i + 2] = b; p[i + 3] = 255;
	}
	g.putImageData(img, 0, 0); return base;
}
export function drawMap(canvas, sim, view) {
	if (canvas.height !== S) canvas.width = canvas.height = S; const g = canvas.getContext('2d'), k = S / N, dot = (c, r, color, line) => { g.beginPath(); g.arc((cx(c) + 0.5) * k, (cz(c) + 0.5) * k, r, 0, 7); g.fillStyle = color; g.fill(); if (line) { g.lineWidth = 1; g.strokeStyle = line; g.stroke(); } };
	g.drawImage(land(sim), 0, 0); const small = sim.sites.length > 1500 ? 1 : sim.sites.length > 300 ? 1.6 : 2.6;
	for (const s of sim.sites) if (!s.dead) { if (s.kind === 'town') dot(s.cells[0], small, '#ffffff', small > 1.5 ? '#1f2b56' : ''); else if (small > 1) dot(s.cells[0], small * 0.75, sim.shut(s) ? '#8a92ab' : '#3b4268'); }
	g.strokeStyle = '#ffe14d'; g.lineWidth = 1.2; g.beginPath(); for (const [c, q] of sim.poles) for (const e of q.to) if (e > c) { g.moveTo(cx(c) * k, cz(c) * k); g.lineTo(cx(e) * k, cz(e) * k); } g.stroke();
	for (const st of [...sim.stations, ...sim.halts]) dot(mid(st), 3, '#ff5a4e', '#fff'); for (const t of sim.fleet()) if (t.state === 'run') { const [x, z] = sim.place(t); g.fillStyle = '#ffc83d'; g.fillRect(x * k - 1.5, z * k - 1.5, 3, 3); }
	const x = view.look.x * k, z = view.look.z * k, r = Math.max(5, view.dist * 0.6 * k); g.strokeStyle = '#fff'; g.lineWidth = 3.5; g.strokeRect(x - r, z - r, r * 2, r * 2); g.strokeStyle = '#ff2f6d'; g.lineWidth = 1.8; g.strokeRect(x - r, z - r, r * 2, r * 2);
}
/** Клітинка під точкою мапи. */
export const spotOn = (canvas, e) => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * N, (e.clientY - b.top) / b.height * N]; };

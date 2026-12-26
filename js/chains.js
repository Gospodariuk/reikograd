// Пошук ланцюжків: хто віддає вантаж, хто приймає, які об'єкти найближчі. Стрілки між ними на карті додаються до класу View у кінці view.js.
import * as THREE from 'three';
import { SITES } from './sim.js';
import { wants } from './ages.js';

const far = (a, b) => Math.hypot(a.x + a.size / 2 - b.x - b.size / 2, a.z + a.size / 2 - b.z - b.size / 2), here = (sim, s) => !s.dead && !s.veil && !sim.shut(s);
/** Скільки клітинок між двома об'єктами. */
export const between = (a, b) => Math.round(far(a, b));
export const gives = (kind, c) => SITES[kind].turn === c || c in SITES[kind].make;
/** Найближчі до s об'єкти, які беруть (out) або віддають вантаж c: до n штук. */
export function partners(sim, s, c, out, n = 3) {
	const l = []; for (const q of sim.sites) if (q !== s && here(sim, q) && (out ? wants(q.kind, c) : gives(q.kind, c))) l.push([far(s, q), q]);
	return l.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).slice(0, n).map(q => q[1]);
}
/** Вантаж c довкола точки look: {give, take, pairs}. Пари: найближчі до камери джерела й найближчі до них приймачі. */
export function search(sim, c, look, n = 6) {
	const near = s => Math.hypot(s.x - look.x, s.z - look.z), give = [], take = []; for (const s of sim.sites) if (here(sim, s)) { if (gives(s.kind, c)) give.push(s); if (wants(s.kind, c)) take.push(s); }
	const from = give.length > 40 ? give.map(s => [near(s), s]).sort((a, b) => a[0] - b[0]).slice(0, n * 2).map(q => q[1]) : give, seen = new Set(), pairs = [];
	for (const a of from) { const b = partners(sim, a, c, true, 1)[0], key = b && (a.kind === b.kind ? [a.id, b.id].sort().join() : `${a.id},${b.id}`); if (!b || seen.has(key)) continue; seen.add(key); pairs.push([a, b, between(a, b)]); }
	const cost = p => p[2] + Math.min(near(p[0]), near(p[1])) * (give.length > 40 ? 1.5 : 0.35); return { give, take, pairs: pairs.map(p => [cost(p), p]).sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]) };
}

const MOST = 700, UP = new THREE.Vector3(0, 1, 0);
export const chainMethods = {
	/** Стрілки, що летять дугою від a до b: [{a, b, color}]. Порожній список прибирає їх. */
	drawChain(list) {
		const key = list.map(q => `${q.a.id}>${q.b.id}${q.color}`).join(); if (key === (this.chain?.key || '')) return;
		if (!list.length) { this.chain = null; for (const m of this.darts || []) m.count = 0; return; }
		if (!this.darts) {
			const g = new THREE.ConeGeometry(0.5, 1.25, 7); this.darts = [['#ffffff', 7, 1.5], ['#ffffff', 8, 1]].map(([color, order, k]) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, fog: false }), MOST); m.frustumCulled = false; m.renderOrder = order; m.count = 0; m.k = k; this.scene.add(m); return m; });
			for (let i = 0; i < MOST; i++) this.darts[0].setColorAt(i, new THREE.Color('#ffffff'));
		}
		const mid = s => new THREE.Vector3(s.x + (s.size - 1) / 2, Math.max(0, this.sim.ground(s.x + (s.size - 1) / 2, s.z + (s.size - 1) / 2)) + 0.9, s.z + (s.size - 1) / 2);
		this.chain = { key, links: list.map(q => { const a = mid(q.a), b = mid(q.b), len = a.distanceTo(b); return { a, b, len, top: 0.8 + len * 0.14, color: new THREE.Color(q.color).lerp(new THREE.Color('#ffffff'), 0.12) }; }) };
	},
	stepChain() {
		if (!this.chain) return; const size = Math.max(0.14, Math.min(2.4, this.dist * 0.0095)), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p = new THREE.Vector3(), d = new THREE.Vector3(), one = new THREE.Vector3(); let n = 0;
		for (const l of this.chain.links) {
			const k = Math.max(4, Math.min(60, Math.round(l.len / size / 2.6)));
			for (let i = 0; i < k && n < MOST; i++, n++) {
				const t = (i + this.time * 0.9 / Math.max(1, l.len / k / size / 1.4) % 1) / k, e = Math.min(1, t * 8, (1 - t) * 8); p.lerpVectors(l.a, l.b, t); p.y += Math.sin(t * Math.PI) * l.top;
				d.subVectors(l.b, l.a); d.y += Math.cos(t * Math.PI) * Math.PI * l.top; q4.setFromUnitVectors(UP, d.normalize());
				for (const m of this.darts) m.setMatrixAt(n, m4.compose(p, q4, one.setScalar(size * e * m.k))); this.darts[1].setColorAt(n, l.color);
			}
		}
		for (const m of this.darts) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
	},
};
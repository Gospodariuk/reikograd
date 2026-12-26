// Маленькі сцени для меню: рельєфи, міста, економіка, правила. Складені з тих самих моделей, що й острів; фотографує їх pictures.js.
import * as THREE from 'three';
import { Kit, trees, houses, blocks, townHall, site, loco, wagon, car, ship, plane, shed, mast, platform, port, airport, halt } from './models.js';

const ZERO = { speed: 0, pack: 0, reach: 0, store: 0, quality: 0 };
/** Збирає кілька моделей в одну. */
class Stage extends Kit {
	put(geo, x = 0, y = 0, z = 0, s = 1, ry = 0) {
		const a = geo.attributes.position, c = geo.attributes.color, v = new THREE.Vector3(), i = geo.index, sin = Math.sin(ry) * s, cos = Math.cos(ry) * s;
		for (let n = 0; n < (i ? i.count : a.count); n++) { const k = i ? i.getX(n) : n; v.fromBufferAttribute(a, k); this.p.push(x + v.x * cos + v.z * sin, y + v.y * s, z - v.x * sin + v.z * cos); this.c.push(c.getX(k), c.getY(k), c.getZ(k)); }
		return this;
	}
	site(kind, x, z, s = 1, ry = 0, y = 0) { const o = site(kind); this.put(o.geo, x, y, z, s, ry); for (const q of o.spin) if (q.geo && q.pos) this.put(q.geo, x + (q.pos[0] * Math.cos(ry) + q.pos[2] * Math.sin(ry)) * s, y + q.pos[1] * s, z + (q.pos[2] * Math.cos(ry) - q.pos[0] * Math.sin(ry)) * s, s, ry); return this; }
	tree(i, x, z, s = 1, y = 0) { return this.put(trees()[i % 3], x, y, z, s, x * 9); }
	/** Монети стовпчиком. */
	coins(n, x, z, y = 0) { for (let i = 0; i < n; i++) this.cyl(0.2, 0.2, 0.05, i % 2 ? '#ffd95a' : '#f2ae1c', x + Math.sin(i * 2.3) * 0.012, y + i * 0.055, z + Math.cos(i * 1.7) * 0.012, 14); return this; }
	crate(x, y, z, c = '#e8a55c', s = 0.34) { return this.box(s, s, s, c, x, y, z).box(s * 1.05, s * 0.16, s * 1.05, '#7a4c34', x, y + s * 0.42, z); }
	pad(w, d, c = '#8fd35a') { return this.box(w, 0.1, d, c, 0, -0.1).box(w * 0.98, 0.12, d * 0.98, '#b98a5a', 0, -0.22); }
	/** Стрілка вздовж x на висоті y; to: -1 або 1. */
	arrow(x, y, z, l, to, c) { return this.box(l, 0.1, 0.1, c, x, y - 0.05, z).add(new THREE.ConeGeometry(0.15, 0.24, 8), c, x + to * (l / 2 + 0.1), y, z, 0, 0, -to * Math.PI / 2); }
	track(len, z = 0) { this.box(len, 0.03, 0.42, '#b9ab95', 0, 0, z); for (let i = 0; i < len / 0.22; i++) this.box(0.07, 0.03, 0.36, '#8a5a3c', -len / 2 + 0.11 + i * 0.22, 0.03, z); for (const s of [-1, 1]) this.box(len, 0.035, 0.035, '#8a92ab', 0, 0.055, z + s * 0.12); return this; }
}
/** Висота рельєфу в точці x, z від -1 до 1. Нижче нуля вода. */
const LOW = {
	m: (x, z, r) => 0.16 - r * r * 0.18 + 0.62 * hill(x, z, -0.32, -0.36, 0.3) + 0.3 * hill(x, z, 0.42, -0.3, 0.24) - 0.34 * hill(x, z, 0.72, 0.3, 0.26),
	flat: (x, z, r) => 0.17 - Math.max(0, r - 0.72) * 0.62,
	peaks: (x, z, r) => 0.12 - r * r * 0.14 + 0.95 * hill(x, z, -0.42, -0.28, 0.21) + 1.12 * hill(x, z, 0.12, -0.42, 0.23) + 0.72 * hill(x, z, 0.52, -0.02, 0.19) + 0.5 * hill(x, z, -0.08, 0.18, 0.15),
	lakes: (x, z, r) => 0.17 - Math.max(0, r - 0.7) * 0.6 - 0.32 * hill(x, z, -0.32, 0.05, 0.19) - 0.3 * hill(x, z, 0.32, -0.36, 0.16) - 0.3 * hill(x, z, 0.36, 0.34, 0.18) + 0.25 * hill(x, z, -0.3, -0.56, 0.16),
	volcano: (x, z, r) => { const d = Math.hypot(x, z + 0.08); return 0.13 - r * r * 0.15 + Math.max(0, 0.98 - d * 1.75) * 1.05 - (d < 0.17 ? (0.17 - d) * 4.2 : 0); },
	isles: (x, z) => -0.2 + 0.52 * hill(x, z, -0.5, -0.42, 0.3) + 0.46 * hill(x, z, 0.44, -0.5, 0.25) + 0.5 * hill(x, z, 0.46, 0.4, 0.29) + 0.42 * hill(x, z, -0.42, 0.52, 0.23) + 0.3 * hill(x, z, 0, 0, 0.15),
};
const hill = (x, z, a, b, w) => Math.exp(-((x - a) * (x - a) + (z - b) * (z - b)) / (2 * w * w));
function land(k, kind) {
	const n = 30, R = 1.7, f = LOW[kind], H = (i, j) => { const x = i / n * 2 - 1, z = j / n * 2 - 1, r = Math.hypot(x, z); return r > 0.98 ? -0.2 : f(x, z, r) + Math.sin(i * 12.9 + j * 78.2) * 0.012; };
	k.cyl(R * 1.12, R * 1.12, 0.13, '#2f9fd8', 0, -0.15, 0, 36).cyl(R * 1.04, R * 1.04, 0.02, '#62cdea', 0, -0.03, 0, 36);
	const paint = (h, slope, i, j) => (kind === 'volcano' && Math.hypot(i / n * 2 - 1, j / n * 2 - 0.92) < 0.17 ? '#ff7a1f' : h > 0.82 && kind !== 'volcano' ? '#ffffff' : h > 0.5 || slope > 0.2 ? (kind === 'volcano' ? '#7d5a56' : '#a39a94') : h < 0.05 ? '#f6dc97' : (i + j) % 2 ? '#8fd35a' : '#85ca50');
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
		const h = [H(i, j), H(i, j + 1), H(i + 1, j + 1), H(i + 1, j)], top = Math.max(...h); if (top < -0.02) continue; const at = (a, b, y) => [(a / n * 2 - 1) * R, Math.max(-0.1, y) * 1.05, (b / n * 2 - 1) * R], c = paint((h[0] + h[1] + h[2] + h[3]) / 4, top - Math.min(...h), i + 0.5, j + 0.5);
		k.quad(at(i, j, h[0]), at(i, j + 1, h[1]), at(i + 1, j + 1, h[2]), at(i + 1, j, h[3]), c);
	}
	const on = (x, z) => Math.max(0, f(x, z, Math.hypot(x, z))) * 1.05, tree = (i, x, z) => k.tree(i, x * R, z * R, 0.5, on(x, z)), home = (i, x, z) => k.put(houses()[i], x * R, on(x, z), z * R, 0.42, x * 3);
	const [T, B] = { m: [[[0.1, 0.1], [-0.1, 0.42], [0.2, 0.62], [-0.55, 0.3], [0.62, -0.55], [-0.66, 0.05]], [[0.32, 0.36], [0.08, 0.38]]], flat: [[[-0.6, -0.2], [0.6, 0.2], [-0.5, 0.42], [0.1, -0.62]], [[-0.1, 0.1], [0.14, 0.22], [0.1, -0.12], [-0.3, 0.3], [0.44, -0.3]]], peaks: [[[-0.5, 0.3], [-0.3, 0.55], [0.3, 0.42], [0.56, 0.4], [-0.7, 0.1], [0.05, 0.62]], [[0.1, 0.44]]], lakes: [[[0, 0.02], [0.02, 0.56], [-0.62, 0.35], [0.66, 0], [-0.05, -0.36]], [[0.04, 0.28], [0.36, 0.0]]], volcano: [[[-0.6, 0.42], [0.62, 0.36], [0.3, 0.66], [-0.72, -0.2], [0.7, -0.25]], [[-0.1, 0.68], [-0.32, 0.6]]], isles: [[[-0.62, -0.5], [0.56, -0.52], [0.62, 0.42], [-0.5, 0.55]], [[-0.42, -0.36], [0.4, 0.36], [0.38, -0.46]]] }[kind];
	T.forEach((q, i) => tree(i, ...q)); B.forEach((q, i) => home(i, ...q)); if (kind === 'volcano') { for (const [x, y, z, r] of [[0, 1.12, -0.1, 0.13], [0.12, 1.32, -0.16, 0.17], [0.3, 1.54, -0.2, 0.2]]) k.ball(r, '#f4f1ee', x, y, z, 1); }
	if (kind === 'isles') k.put(ship(0, 'pax', 1), -0.05, -0.02, 0.98, 0.42, 1.9);
}
/** Паливна колонка. */
const pump = (k, c, x = 0) => k.box(0.62, 0.08, 0.5, '#cfd5e2', x).box(0.46, 0.86, 0.34, c, x, 0.08).box(0.36, 0.22, 0.02, '#d3f3ff', x, 0.62, 0.17).box(0.5, 0.07, 0.38, '#ffffff', x, 0.94).box(0.36, 0.1, 0.02, '#ffffff', x, 0.36, 0.17).box(0.05, 0.42, 0.05, '#2a2f4f', x + 0.29, 0.3, 0.05).box(0.13, 0.07, 0.07, '#2a2f4f', x + 0.3, 0.7, 0.05);
const barrel = (k, x, z, c) => k.cyl(0.17, 0.17, 0.44, c, x, 0, z, 12).cyl(0.178, 0.178, 0.04, '#2a2f4f', x, 0.12, z, 12).cyl(0.178, 0.178, 0.04, '#2a2f4f', x, 0.28, z, 12);
const cross = (k, x, y, z, c = '#ff4238') => { for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(0.62, 0.13, 0.08), c, x, y, z, 0, 0, s * Math.PI / 4); return k; };
const tick = (k, x, y, z) => k.add(new THREE.BoxGeometry(0.24, 0.12, 0.08), '#2f9d57', x - 0.17, y - 0.07, z, 0, 0, -Math.PI / 4).add(new THREE.BoxGeometry(0.5, 0.12, 0.08), '#2f9d57', x + 0.08, y + 0.02, z, 0, 0, Math.PI / 4);
const clock = (k, x, y, z, r) => { k.tube(r, 0.14, '#ff5a4e', x, y, z, false, 24).tube(r * 0.84, 0.16, '#ffffff', x, y, z, false, 24); for (let i = 0; i < 12; i++) k.add(new THREE.BoxGeometry(r * 0.06, r * 0.16, 0.02), '#2a2f4f', x + Math.sin(i * Math.PI / 6) * r * 0.7, y + Math.cos(i * Math.PI / 6) * r * 0.7, z + 0.085, 0, 0, -i * Math.PI / 6); return k.add(new THREE.BoxGeometry(r * 0.09, r * 0.6, 0.02), '#2a2f4f', x, y + r * 0.28, z + 0.095).add(new THREE.BoxGeometry(r * 0.48, r * 0.09, 0.02), '#ff5a4e', x + r * 0.2, y, z + 0.1); };

const H90 = Math.PI / 2, engineOn = (k, m, x, z, to = 1, s = 1) => k.put(loco(m), x, 0.09, z, s, to * H90);
const LOOK = {
	'mode-n': k => { k.pad(3.3, 1.5).track(3.3, 0.36).track(3.3, -0.36); engineOn(k, 0, -0.75, 0.36); k.put(wagon('coal', true), -1.32, 0.09, 0.36, 1, H90); engineOn(k, 11, 0.95, -0.36); k.tree(1, -0.6, -0.55, 0.9).tree(0, 1.3, 0.62, 0.8); },
	'mode-y': k => { const [f, t] = blocks(); k.pad(2.7, 1.9).put(t[0], -0.75, 0, -0.35).put(f[1], 0.05, 0, -0.45).put(houses()[2], -0.5, 0, 0.5).box(0.12, 1.75, 0.12, '#ffc83d', 0.85, 0, -0.3).box(1.5, 0.1, 0.1, '#ffc83d', 0.45, 1.75, -0.3).box(0.22, 0.2, 0.2, '#ff5a4e', 1.12, 1.6, -0.3).box(0.02, 0.6, 0.02, '#2a2f4f', -0.1, 1.17, -0.3).crate(-0.1, 0.9, -0.3, '#5db4ff', 0.28).put(car(1, 'planks', true), 0.55, 0, 0.55, 1.2, H90).put(plane(0, 'pax', true), 0.45, 1.35, 0.75, 0.8, H90 + 0.3); },
	'towns-s': k => k.pad(2.4, 1.7).put(houses()[0], -0.45, 0, 0).put(houses()[1], 0.4, 0, 0.3).tree(0, 0.1, -0.5).tree(1, -0.9, -0.5).tree(2, 0.95, -0.35).tree(0, -0.9, 0.55, 0.8),
	'towns-m': k => { const h = houses(); k.pad(2.4, 1.7).put(townHall(), 0, 0, -0.3).put(h[0], -0.85, 0, -0.35).put(h[3], 0.85, 0, -0.35).put(h[2], -0.8, 0, 0.45).put(h[4], 0.8, 0, 0.45).put(h[1], 0, 0, 0.5).tree(0, 0.42, 0.62, 0.7); },
	'towns-l': k => { const h = houses(), [f, t] = blocks(); k.pad(2.4, 1.7).put(t[0], -0.42, 0, -0.42).put(t[1], 0.42, 0, -0.42).put(f[0], -0.98, 0, -0.35, 0.85).put(f[1], 0.98, 0, -0.35, 0.85).put(f[2], 0, 0, 0.36).put(h[4], -0.8, 0, 0.45).put(h[3], 0.8, 0, 0.45); },
	'sites-s': k => k.pad(2.7, 2).site('coalmine', 0.1, -0.1, 0.75).tree(0, -1.05, 0.5).tree(1, -1.05, -0.4).tree(2, 1.1, 0.6).tree(1, 1.1, -0.6),
	'sites-m': k => k.pad(2.7, 2).site('coalmine', -0.7, -0.35, 0.62).site('power', 0.65, -0.3, 0.62).tree(0, -0.3, 0.68).tree(1, 0.4, 0.75).tree(2, 1.15, 0.7),
	'sites-l': k => k.pad(2.7, 2).site('coalmine', -0.85, -0.52, 0.45).site('power', 0, -0.52, 0.45).site('steelworks', 0.86, -0.52, 0.45).site('sawmill', -0.85, 0.42, 0.45).site('toyfactory', 0, 0.42, 0.45).site('farm', 0.86, 0.42, 0.3),
	'eco-calm': k => k.pad(1.9, 1.3).coins(9, -0.45, -0.2).coins(7, 0, 0.1).coins(10, 0.45, -0.25).coins(4, -0.42, 0.38).tree(2, 0.75, 0.4, 0.9),
	'eco-norm': k => k.pad(1.9, 1.3, '#cfd5e2').coins(5, -0.3, 0).coins(5, 0.2, 0).crate(0.7, 0, -0.1, '#e8a55c', 0.36),
	'eco-market': k => { k.pad(1.9, 1.1, '#cfe6ff'); [0.3, 0.62, 0.42, 0.95].forEach((h, i) => k.box(0.28, h, 0.28, ['#5db4ff', '#4fd08a', '#ff5a4e', '#4fd08a'][i], -0.66 + i * 0.44, 0, -0.1)); k.add(new THREE.BoxGeometry(0.62, 0.07, 0.07), '#ffc83d', 0.35, 1.02, 0.25, 0, 0, 0.7).add(new THREE.ConeGeometry(0.13, 0.24, 8), '#ffc83d', 0.64, 1.27, 0.25, 0, 0, -0.87); },
	'eco-orders': k => { k.pad(1.9, 1.2, '#ffe9b8').crate(0.38, 0, 0.05, '#e8a55c', 0.62).box(0.12, 0.3, 0.02, '#ff4238', 0.38, 0.24, 0.375).box(0.12, 0.1, 0.02, '#ff4238', 0.38, 0.08, 0.375); clock(k, -0.45, 0.5, 0, 0.42); },
	'eco-credit': k => { k.pad(1.9, 1.4, '#cfd5e2').box(1.4, 0.12, 0.95, '#e9edf5', 0, 0).box(1.05, 0.62, 0.6, '#fff3d6', 0, 0.12, -0.08).box(0.24, 0.42, 0.02, '#7a4430', 0, 0.12, 0.23); for (const x of [-0.52, -0.22, 0.22, 0.52]) k.cyl(0.075, 0.065, 0.6, '#ffffff', x, 0.12, 0.36, 10); k.box(1.35, 0.1, 1, '#e9edf5', 0, 0.72).add(new THREE.CylinderGeometry(0.7, 0.7, 0.9, 3), '#2f7fd1', 0, 0.98, 0, H90, Math.PI, 0).coins(4, 0.72, 0.52); },
	'eco-hard': k => k.pad(1.9, 1.2, '#b7bccb').box(1.1, 0.5, 0.7, '#6f7a94', -0.1, 0, -0.05).box(1.14, 0.12, 0.74, '#4a5270', -0.1, 0.5, -0.05).box(0.3, 0.3, 0.1, '#ffc83d', -0.1, 0.2, 0.34).box(0.06, 0.12, 0.02, '#2a2f4f', -0.1, 0.27, 0.4).add(new THREE.TorusGeometry(0.1, 0.035, 6, 12, Math.PI), '#dfe5ee', -0.1, 0.5, 0.34).coins(2, 0.7, 0.3),
	'fuel-free': k => { pump(k.pad(1.7, 1.1), '#4fb04a', -0.2); k.ball(0.17, '#6cc655', 0.55, 0.3, 0, 1).tree(0, 0.55, 0, 1); },
	'fuel-norm': k => { pump(k.pad(1.7, 1.1, '#cfd5e2'), '#ff5a4e', -0.25); barrel(k, 0.5, 0, '#5db4ff'); },
	'fuel-hard': k => { pump(k.pad(1.7, 1.1, '#b7bccb'), '#4a3a5e', -0.35); barrel(k, 0.25, -0.15, '#ff8a2b'); barrel(k, 0.62, 0.05, '#ff5a4e'); k.coins(9, 0.22, 0.34); },
	'next-auto': k => { k.pad(1.9, 1.2, '#cfe6ff'); clock(k, 0, 0.62, -0.1, 0.52); k.arrow(-0.62, 0.2, 0.42, 0.5, 1, '#2f9d57').arrow(0.35, 0.2, 0.42, 0.5, 1, '#2f9d57'); },
	'next-hand': k => k.pad(1.9, 1.3, '#ffe9b8').cyl(0.6, 0.55, 0.2, '#6f7a94', 0, 0, 0, 24).cyl(0.44, 0.4, 0.22, '#ff4238', 0, 0.2, 0, 24).cyl(0.36, 0.3, 0.05, '#ff7a6e', 0, 0.42, 0, 24).box(0.17, 0.44, 0.17, '#ffd6c2', 0.06, 0.48, 0.02).box(0.42, 0.3, 0.3, '#ffd6c2', 0.16, 0.86, -0.02).box(0.46, 0.2, 0.34, '#2f7fd1', 0.17, 1.14, -0.02),
	'next-buy': k => k.pad(2, 1.3, '#d9f3d0').coins(8, -0.7, 0.1).coins(5, -0.32, 0.36).crate(0.2, 0, -0.12, '#e8a55c', 0.46).crate(0.7, 0, -0.1, '#7f97b2', 0.42).crate(0.44, 0.47, -0.12, '#ff7aa8', 0.36),
	'rules-real': k => { k.pad(3, 1.5).track(3, 0.35).track(3, -0.35); engineOn(k, 1, -0.85, 0.35); engineOn(k, 3, 0.85, -0.35, -1); k.put(mast(), 0.2, 0, 0.66, 1.5, -H90).box(0.09, 0.09, 0.09, '#ff4238', 0.16, 0.75, 0.66); },
	'rules-easy': k => { k.pad(3, 1.1).track(3); engineOn(k, 1, -0.7, 0); engineOn(k, 3, 0.7, 0, -1); k.arrow(-0.5, 0.75, 0, 0.4, 1, '#2f9d57').arrow(0.5, 0.75, 0, 0.4, -1, '#2f9d57'); },
	'spin-y': k => { k.pad(2, 1.4).track(2); engineOn(k, 0, 0, 0); k.add(new THREE.TorusGeometry(0.62, 0.05, 6, 20, 4.6), '#2f9d57', 0, 0.62, 0, H90).add(new THREE.ConeGeometry(0.14, 0.26, 8), '#2f9d57', -0.07, 0.62, -0.62, 0, 0, -H90); },
	'spin-n': k => { k.pad(2, 1.4).track(2); engineOn(k, 0, 0, 0); cross(k, 0, 0.92, 0); },
	'back-y': k => { k.pad(2.4, 1.2).track(2.4); engineOn(k, 1, 0.35, 0); k.put(wagon('coal', true), -0.35, 0.09, 0, 1, H90).arrow(-0.1, 0.8, 0, 0.7, -1, '#2f9d57'); },
	'back-n': k => { k.pad(2.4, 1.2).track(2.4); engineOn(k, 1, 0.35, 0); k.put(wagon('coal', true), -0.35, 0.09, 0, 1, H90); cross(k, 0, 0.88, 0); },
	'shed-y': k => { k.pad(1.9, 1.6).put(shed(1), -0.1, 0, -0.1).put(loco(0), -0.1, 0.03, 0.42, 0.9).tree(1, 0.7, -0.4); },
	'shed-n': k => { k.pad(1.9, 1.8).put(platform(3, 'house'), -0.15, 0, -0.1, 0.8).put(loco(0), -0.15, 0.03, 0.1, 0.9); tick(k, -0.5, 1, 0); },
	town1: k => { const h = houses(); k.pad(1.8, 1.3).put(h[0], -0.42, 0, 0).put(h[3], 0.4, 0, -0.15).tree(0, 0, 0.42, 0.8); },
	town2: k => { const [f] = blocks(), h = houses(); k.pad(1.9, 1.4).put(f[0], -0.45, 0, -0.2).put(f[2], 0.4, 0, -0.25).put(h[1], 0, 0, 0.4); },
	town3: k => { const [f, t] = blocks(); k.pad(2, 1.5).put(t[0], -0.5, 0, -0.3).put(t[1], 0.35, 0, -0.35).put(f[1], -0.05, 0, 0.38); },
	home: k => { k.pad(1, 1).put(houses()[2]); }, hall: k => { k.pad(1.2, 1.2).put(townHall()); }, stop: k => { k.pad(1.1, 1).box(0.5, 0.012, 1, '#8a8fa8').put(halt()).put(car(0, 'pax', true), 0, 0.012, 0); },
	station: k => { k.pad(1.8, 2.5).put(platform(3, 'house'), 0.05, 0, 0).put(loco(1), -0.05, 0.03, 0.3).put(wagon('pax', true), -0.05, 0.03, -0.42); }, shed: k => { k.put(shed(2)); }, port: k => { k.put(port({ ...ZERO, pack: 2 })).put(ship(1, 'toys', 2), 0.95, -0.12, 0.05, 0.9); },
	airport: k => { k.put(airport({ ...ZERO, speed: 2 })).put(plane(2, 'pax', true), 0.4, 0.15, -1, 1.3, H90); }, mast: k => { k.pad(1.4, 0.8).track(1.4).put(mast(), 0, 0, 0.32, 1.6).box(0.1, 0.1, 0.05, '#3ddc84', 0, 0.86, 0.38); },
	pole: k => { k.pad(1.8, 1).put(houses()[1], 0.5, 0, 0); for (const x of [-0.7, 0]) k.cyl(0.04, 0.03, 1.1, '#8a5a3c', x, 0, 0, 6).box(0.06, 0.05, 0.5, '#8a5a3c', x, 0.92, 0); for (const z of [-0.2, 0.2]) k.box(1.2, 0.015, 0.015, '#2a2f4f', -0.1, 0.99, z); },
	earth: k => { k.box(1.6, 0.2, 1.2, '#b98a5a', 0, -0.2).box(1.6, 0.06, 1.2, '#8fd35a').box(1, 0.2, 0.8, '#b98a5a', -0.2, 0.06, -0.1).box(1, 0.06, 0.8, '#8fd35a', -0.2, 0.26, -0.1).box(0.5, 0.2, 0.4, '#b98a5a', -0.35, 0.32, -0.2).box(0.5, 0.06, 0.4, '#8fd35a', -0.35, 0.52, -0.2).tree(1, -0.35, -0.2, 0.8, 0.58); },
	help: k => { k.pad(2.1, 1).put(houses()[0], -0.6, 0, -0.1).box(0.95, 0.34, 0.4, '#ff4238', 0.45, 0.12, 0.1).box(0.3, 0.42, 0.4, '#ff5a4e', 0.8, 0.12, 0.1).box(0.02, 0.17, 0.34, '#d3f3ff', 0.955, 0.33, 0.1).box(0.96, 0.05, 0.41, '#ffffff', 0.45, 0.24, 0.1).box(0.12, 0.09, 0.3, '#5db4ff', 0.8, 0.54, 0.1).box(0.8, 0.05, 0.12, '#dfe5ee', 0.3, 0.52, 0.1, 0, 0, 0.12); for (const x of [0.2, 0.75]) for (const z of [-0.1, 0.3]) k.tube(0.12, 0.08, '#2a2f4f', x, 0.12, z, false, 12); },
	coins1: k => { k.coins(6, -0.2, 0).coins(3, 0.25, 0.12); }, coins2: k => { k.coins(12, -0.42, 0).coins(8, 0, 0.12).coins(15, 0.42, -0.05); },
	chest: k => { k.box(1.1, 0.45, 0.7, '#a8683a').box(1.14, 0.08, 0.74, '#ffc83d', 0, 0.02).box(1.14, 0.08, 0.74, '#ffc83d', 0, 0.4).add(new THREE.BoxGeometry(1.1, 0.08, 0.7), '#8a5230', 0, 0.86, -0.42, -1.1).box(0.18, 0.2, 0.05, '#ffc83d', 0, 0.26, 0.36); for (let i = 0; i < 14; i++) k.add(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), i % 3 ? '#ffd95a' : '#f2ae1c', -0.38 + (i % 5) * 0.19, 0.5 + (i * 7 % 3) * 0.05, -0.16 + (i % 3) * 0.16, i % 2 * 0.7, 0, i % 3 * 0.4); },
	cargo: k => { ['#e8a55c', '#ff7aa8', '#5db4ff', '#4fd08a', '#ffc83d', '#8a5cf0'].forEach((c, i) => k.crate([-0.5, 0, 0.5, -0.25, 0.25, 0][i], [0, 0, 0, 0.47, 0.47, 0.94][i], 0, c, 0.45)); },
	flag: k => { k.pad(1.2, 0.9).cyl(0.045, 0.035, 1.5, '#dfe5ee', -0.35, 0, 0, 8).ball(0.07, '#ffc83d', -0.35, 1.52, 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) k.box(0.2, 0.18, 0.03, (i + j) % 2 ? '#2a2f4f' : '#ffffff', -0.22 + j * 0.2, 0.92 + i * 0.18, 0); },
	paint: k => { k.cyl(0.3, 0.3, 0.55, '#dfe5ee', -0.35, 0, 0, 16).cyl(0.27, 0.27, 0.02, '#ff5a4e', -0.35, 0.55, 0, 16).cyl(0.26, 0.26, 0.45, '#dfe5ee', 0.32, 0, 0.12, 16).cyl(0.23, 0.23, 0.02, '#5db4ff', 0.32, 0.45, 0.12, 16).box(0.09, 0.7, 0.09, '#e8a55c', 0.3, 0.5, 0.1, 0, 0, -0.4).box(0.24, 0.24, 0.12, '#ffc83d', 0.16, 0.32, 0.1, 0, 0, -0.4); },
	gear: k => { k.add(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 20), '#8fa3bf', 0, 0.62, 0, H90).add(new THREE.CylinderGeometry(0.2, 0.2, 0.27, 16), '#ffc83d', 0, 0.62, 0, H90); for (let i = 0; i < 8; i++) k.add(new THREE.BoxGeometry(0.2, 0.2, 0.24), '#8fa3bf', Math.cos(i * Math.PI / 4) * 0.52, 0.62 + Math.sin(i * Math.PI / 4) * 0.52, 0, 0, 0, i * Math.PI / 4); k.box(1.4, 0.1, 0.7, '#cfd5e2', 0, -0.1); },
	gift: k => { k.box(0.8, 0.6, 0.8, '#8a5cf0').box(0.88, 0.16, 0.88, '#a27bff', 0, 0.6).box(0.16, 0.78, 0.9, '#ffc83d').box(0.9, 0.78, 0.16, '#ffc83d').add(new THREE.TorusGeometry(0.15, 0.05, 6, 12), '#ffc83d', -0.17, 0.9, 0, 0, 0, 0.5).add(new THREE.TorusGeometry(0.15, 0.05, 6, 12), '#ffc83d', 0.17, 0.9, 0, 0, 0, -0.5); },
	friends: k => { k.pad(3, 1.5).track(3, 0.35).track(3, -0.35); engineOn(k, 1, -0.3, 0.35); engineOn(k, 2, 0.4, -0.35); k.box(0.02, 0.5, 0.02, '#2a2f4f', -1, 0.1, 0.35).box(0.3, 0.2, 0.02, '#2f86f0', -0.84, 0.42, 0.35).box(0.02, 0.5, 0.02, '#2a2f4f', -0.45, 0.1, -0.35).box(0.3, 0.2, 0.02, '#ff4238', -0.29, 0.42, -0.35); },
	road: k => { k.pad(2.2, 1.4).box(2.2, 0.03, 0.56, '#5f6580'); for (let i = 0; i < 5; i++) k.box(0.22, 0.035, 0.04, '#ffffff', -0.9 + i * 0.45, 0); k.put(car(3, 'coal', true), -0.4, 0.03, 0.14, 1, H90).put(car(0, 'pax', true), 0.55, 0.03, -0.14, 1, -H90).tree(0, -0.8, -0.5, 0.8).tree(1, 0.7, 0.55, 0.8); },
	rails: k => { k.pad(2.4, 1.4).track(2.4, 0.3).track(2.4, -0.3).tree(1, -0.8, -0.58, 0.7).tree(2, 0.9, 0.6, 0.6); engineOn(k, 1, 0.2, 0.3); },
	cup: k => { k.cyl(0.4, 0.34, 0.14, '#7a4c34', 0, 0, 0, 16).cyl(0.3, 0.26, 0.1, '#8a5a3c', 0, 0.14, 0, 16).cyl(0.07, 0.07, 0.3, '#f2ae1c', 0, 0.24, 0, 10).cyl(0.12, 0.42, 0.5, '#ffc83d', 0, 0.5, 0, 18).cyl(0.45, 0.45, 0.07, '#ffdf80', 0, 1, 0, 18); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.2, 0.045, 6, 14), '#f2ae1c', s * 0.43, 0.8, 0); k.box(0.2, 0.08, 0.02, '#ffffff', 0, 0.2, 0.31); },
};
export const hasScene = kind => kind.startsWith('land-') || !!LOOK[kind];
/** Геометрія сцени за назвою: 'land-m', 'eco-calm', 'towns-l'… */
export function scenery(kind) { const k = new Stage(); if (kind.startsWith('land-')) land(k, kind.slice(5)); else if (kind.startsWith('site-')) k.site(kind.slice(5), 0, 0); else LOOK[kind](k); return k.geo(); }

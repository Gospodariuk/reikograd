// Маленькі сцени для меню: рельєфи, міста, економіка, правила. Складені з тих самих моделей, що й острів; фотографує їх pictures.js.
import * as THREE from 'three';
import { Kit, trees, houses, blocks, townHall, loco, wagon, car, ship, plane, shed, mast, dwarf, platform, port, pier, airport, halt, dock, wing, depot, lightPole } from './models.js';
import { site } from './plots.js';
import { homesOf, tallOf } from './homes.js';
import { pylon } from './pylons.js';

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
// --- Кнопки нижнього меню: дрібні картинки, тому все велике й без зайвого -----------------------------------
/** Стрілка вгору (to = 1) або вниз (to = -1), низ на висоті y. */
const lift = (k, x, y, z, to, c) => k.cyl(0.1, 0.1, 0.42, c, x, y + (to > 0 ? 0 : 0.3), z, 10).add(new THREE.ConeGeometry(0.24, 0.32, 12), c, x, y + (to > 0 ? 0.56 : 0.16), z, to > 0 ? 0 : Math.PI);
/** Шматок колії виду kind уздовж x. */
function railBit(k, kind, len = 1.5) {
	k.box(len, 0.07, 0.62, kind ? '#8f959f' : '#a89a83', 0, -0.07).box(len, 0.03, 0.47, kind ? '#b4bac4' : '#c4b69e');
	if (kind === 4) { k.box(len, 0.09, 0.36, '#eef1fa', 0, 0.03).box(len, 0.05, 0.08, '#6a5cf0', 0, 0.12); for (const s of [-1, 1]) k.box(len, 0.07, 0.05, '#7ce0ff', 0, 0.12, s * 0.15); return k; }
	if (kind === 3) { k.box(len, 0.03, 0.36, '#d5dae4', 0, 0.03); for (const s of [-1, 1]) k.box(len, 0.05, 0.04, '#d3263b', 0, 0.03, s * 0.23); }
	const n = Math.round(len / 0.19); for (let i = 0; i < n; i++) k.box(0.09, 0.04, 0.38, kind ? '#f4f2ea' : '#7d5236', (i + 0.5) / n * len - len / 2, 0.05); for (const s of [-1, 1]) k.box(len, 0.05, 0.035, kind ? '#dbe4f2' : '#b4bdd0', 0, 0.09, s * 0.12);
	if (kind === 2 || kind === 3) { k.box(len, 0.022, 0.022, '#3b4268', 0, 0.62).box(len, 0.018, 0.018, '#59617e', 0, 0.74); for (const x of [-0.45, 0.45]) k.box(0.05, 0.86, 0.05, '#8a92ab', x, 0, -0.38).box(0.03, 0.03, 0.42, '#8a92ab', x, 0.76, -0.18).box(0.02, 0.12, 0.02, '#59617e', x, 0.63, 0); }
	return k;
}
/** Шматок дороги виду kind уздовж x. */
function roadBit(k, kind, len = 1.5) {
	k.box(len, 0.1, 0.84, ['#c2a878', '#cfc4ae', '#efe6cf', '#dfe5ee', '#c9d6f2'][kind], 0, -0.08).box(len, 0.03, 0.68, ['#b3885a', '#8d8886', '#7a809c', '#5b6280', '#3a4268'][kind], 0, 0.02);
	if (!kind) { for (const z of [-0.17, 0.17]) k.box(len, 0.012, 0.12, '#96703f', 0, 0.05, z); for (let i = 0; i < 6; i++) k.ball(0.035, '#d9b983', -0.62 + i * 0.25, 0.05, [0.02, -0.29, 0.3][i % 3], 0); }
	else if (kind === 1) for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) k.box(0.14, 0.035, 0.14, ['#b9b2ab', '#aaa39e', '#d0c8bc', '#a89d9c'][(i * 7 + j * 3) % 4], -0.66 + i * 0.165, 0.04, -0.25 + j * 0.168);
	else if (kind === 2) for (const x of [-0.5, 0, 0.5]) k.box(0.28, 0.012, 0.05, '#ffffff', x, 0.05);
	else { const c = kind === 4 ? '#7ce0ff' : '#ffffff'; for (const s of [-1, 1]) k.box(len, 0.014, 0.04, c, 0, 0.05, s * 0.29).box(len, 0.014, 0.03, kind === 4 ? '#7ce0ff' : '#ffc83d', 0, 0.05, s * 0.04).box(len, 0.1, 0.03, kind === 4 ? '#8a5cf0' : '#aab3c7', 0, 0.06, s * 0.4); }
	return k;
}
const slab = (k, w = 1.5, d = 1.1, c = '#8fd35a') => k.box(w, 0.09, d, c, 0, -0.09).box(w * 0.98, 0.16, d * 0.98, '#b98a5a', 0, -0.25);
/** Сигнал із запаленими вогнями. */
const sign5 = (k, look, s, low = 0) => { k.put(look === 'mast' ? mast() : dwarf(), 0, low, 0, s); (look === 'mast' ? [[0.745, '#ff4238'], [0.67, '#ffc21a'], [0.595, '#35e06a']] : [[0.2, '#ff4238'], [0.1, '#35e06a']]).forEach(([y, c]) => k.ball(0.026 * s, c, 0, y * s + low, 0.04 * s)); return k; };
Object.assign(LOOK, {
	'ui-look': k => { const a = new THREE.Shape([[0, 0], [0, -1.5], [0.36, -1.16], [0.6, -1.7], [0.86, -1.58], [0.62, -1.06], [1.1, -1.02]].map(q => new THREE.Vector2(q[0] * 0.4, q[1] * 0.4))); k.add(new THREE.ExtrudeGeometry(a, { depth: 0.12, bevelEnabled: false }), '#ffc83d', 0, 0.7, 0, -0.35, 0.35); },
	'ui-list': k => { k.box(1.1, 1.4, 0.1, '#c98544').box(0.92, 1.16, 0.04, '#ffffff', 0, 0.1, 0.06).box(0.46, 0.16, 0.12, '#7a809c', 0, 1.28, 0.05); ['#ff5a4e', '#3f8fd9', '#2f9d57'].forEach((c, i) => k.box(0.16, 0.16, 0.04, c, -0.28, 0.92 - i * 0.32, 0.09).box(0.46, 0.08, 0.03, '#3b4268', 0.12, 0.96 - i * 0.32, 0.09)); },
	'ui-rail': k => railBit(k, 0, 1.3),
	'ui-station': k => { railBit(k, 0, 1.7); k.put(platform(2, 'house'), 0, 0, -0.02, 0.95, H90); },
	'ui-signal': k => sign5(k.box(0.7, 0.07, 0.5, '#a89a83', 0, -0.07), 'mast', 2, -0.75),
	'ui-dwarf': k => sign5(k.box(0.7, 0.07, 0.5, '#a89a83', 0, -0.07), 'dwarf', 2.6),
	'ui-way': k => { railBit(k, 0, 1.5); k.box(0.8, 0.16, 0.2, '#2f9d57', -0.15, 0.3, 0).add(new THREE.ConeGeometry(0.3, 0.42, 4), '#2f9d57', 0.45, 0.38, 0, 0, 0, -H90); },
	'ui-shed': k => k.put(shed(0), 0, 0, 0, 1, 0.35),
	'ui-train': k => { railBit(k, 0, 1.6); engineOn(k, 1, 0.4, 0); k.put(wagon('coal', true), -0.4, 0.09, 0, 1, H90); },
	'ui-road': k => { roadBit(k, 2, 1.3); },
	'ui-halt': k => k.box(0.6, 0.03, 0.9, '#7a809c', 0, -0.01).put(halt(), 0, 0, 0, 1),
	'ui-dock': k => k.box(0.6, 0.03, 0.9, '#7a809c', 0, -0.01).put(dock(true, ZERO), 0, 0, 0),
	'ui-depot': k => k.put(depot(0), 0, 0, 0, 1, 0.35),
	'ui-light': k => { k.box(0.6, 0.07, 0.5, '#cfd5e2', 0, -0.07).put(lightPole(), 0, -0.5, 0, 2.6); ['#ff3b30', '#ffc21a', '#35e06a'].forEach((c, i) => k.ball(0.062, c, 0, 0.74 - i * 0.135, 0.1)); },
	'ui-car': k => { roadBit(k, 2, 0.95); k.put(car(3, 'coal', true), 0, 0.05, 0, 1.35, H90); },
	'ui-port': k => k.box(2.2, 0.05, 1.3, '#3fa9e0', 0.5, -0.12).put(port(ZERO), 0, 0, 0).put(pier(ZERO), 1, 0, 0),
	'ui-ship': k => { k.cyl(0.66, 0.66, 0.05, '#3fa9e0', 0, -0.06, 0, 24).put(ship(1, 'pax', 1), 0, 0, 0, 1, 1.1); },
	'ui-airport': k => { k.box(2, 0.06, 1.3, '#86d24e', 0, -0.06).box(2, 0.02, 0.42, '#5f6580', 0, 0, 0.36); for (const x of [-0.7, -0.23, 0.23, 0.7]) k.box(0.26, 0.012, 0.05, '#ffffff', x, 0.02, 0.36); k.box(1.1, 0.34, 0.4, '#fff6e2', -0.35, 0, -0.36).box(1, 0.18, 0.02, '#8fd3ee', -0.35, 0.08, -0.15).box(1.2, 0.07, 0.52, '#2f7fd1', -0.35, 0.34, -0.34).cyl(0.14, 0.11, 0.86, '#ffffff', 0.62, 0, -0.36, 10).cyl(0.17, 0.25, 0.22, '#8fd3ee', 0.62, 0.86, -0.36, 10).cyl(0.29, 0.2, 0.09, '#ff5a4e', 0.62, 1.08, -0.36, 10); },
	'ui-plane': k => { k.box(1, 0.05, 0.7, '#5f6580', 0, -0.05); for (const x of [-0.33, 0, 0.33]) k.box(0.2, 0.012, 0.06, '#ffffff', x, 0, 0); k.put(plane(3, 'pax', true), 0, 0.02, 0, 1, 0.9); },
	'ui-town': k => { const q = homesOf(3); slab(k, 1.9, 1.1, '#cfd3df').put(q.tower[0], 0.02, 0, -0.1).put(q.flat[0], 0.62, 0, 0.05, 0.9).put(q.low[0], -0.6, 0, 0.1).tree(0, -0.25, 0.42, 0.7); },
	'ui-dozer': k => { for (const z of [-0.3, 0.3]) { k.box(1, 0.26, 0.2, '#3b4268', 0, 0, z); for (const x of [-0.34, 0, 0.34]) k.tube(0.1, 0.22, '#aab3c7', x, 0.13, z, false, 10); } k.box(0.95, 0.3, 0.44, '#ffc83d', 0.02, 0.22).box(0.42, 0.42, 0.46, '#d3f3ff', -0.22, 0.5).box(0.5, 0.08, 0.54, '#ffc83d', -0.22, 0.92).cyl(0.045, 0.045, 0.3, '#454b66', 0.3, 0.5, 0.1, 8); for (const z of [-0.3, 0.3]) k.box(0.45, 0.07, 0.06, '#ff8a2b', 0.55, 0.16, z); k.box(0.1, 0.48, 0.98, '#ff8a2b', 0.8, 0, 0, 0, 0, 0.12); },
	'ui-clear': k => { slab(k, 1.5, 1).put(homesOf(1).low[0], -0.12, 0, -0.1, 1.05); cross(k, 0.1, 0.42, 0.52); },
	'ui-fell': k => { slab(k, 1.5, 1).tree(1, 0.36, -0.15, 1.35).cyl(0.17, 0.15, 0.22, '#a8683a', -0.34, 0, 0.12, 10).cyl(0.15, 0.15, 0.02, '#ffe0a8', -0.34, 0.22, 0.12, 10).box(0.07, 0.72, 0.07, '#e8a55c', -0.2, 0.24, 0.12, 0, 0, -0.6).box(0.3, 0.2, 0.05, '#dfe5ee', 0.02, 0.76, 0.12, 0, 0, -0.6); },
	'ui-level': k => { slab(k, 1.6, 1.1); k.arrow(-0.36, 0.22, 0, 0.36, -1, '#ffc83d').arrow(0.36, 0.22, 0, 0.36, 1, '#ffc83d').box(1.2, 0.03, 0.16, '#6cbf3f', 0, 0, 0.36).box(1.2, 0.03, 0.16, '#6cbf3f', 0, 0, -0.36); },
	'ui-up': k => { slab(k, 1.6, 1.1).box(1.1, 0.2, 0.8, '#b98a5a').box(1.1, 0.07, 0.8, '#8fd35a', 0, 0.2); lift(k, 0, 0.32, 0, 1, '#2f9d57'); },
	'ui-down': k => { for (const x of [-0.6, 0.6]) k.box(0.4, 0.34, 1.1, '#b98a5a', x, -0.34).box(0.4, 0.08, 1.1, '#8fd35a', x, 0); k.box(0.8, 0.34, 0.24, '#b98a5a', 0, -0.34, -0.43).box(0.8, 0.08, 0.24, '#8fd35a', 0, 0, -0.43).box(0.8, 0.08, 0.86, '#a37547', 0, -0.34, 0.12); lift(k, 0, -0.1, 0.1, -1, '#ff5a4e'); },
	'ui-fill': k => { k.box(1.6, 0.26, 1.1, '#3fa9e0', 0, -0.26).box(0.5, 0.02, 0.05, '#bfeaff', 0.42, 0, 0.3).box(0.34, 0.02, 0.05, '#bfeaff', 0.5, 0, -0.1).cyl(0.62, 0.12, 0.44, '#f6dc97', -0.25, -0.02, 0, 12).cyl(0.2, 0.09, 0.16, '#8fd35a', -0.25, 0.4, 0, 12); lift(k, 0.5, 0.05, 0.05, -1, '#ffc83d'); },
});
for (let i = 0; i < 5; i++) { LOOK['ui-rail' + i] = k => railBit(k, i); LOOK['ui-road' + i] = k => roadBit(k, i); }
for (let i = 0; i < 3; i++) LOOK['ui-dock' + i] = k => { k.box(0.6, 0.03, 0.96 * (i + 1), '#7a809c', 0, -0.01, i === 1 ? 0.49 : 0).put(dock(true, ZERO)); for (let j = 0; j < i; j++) k.put(wing(j, ZERO), 0, 0, j ? -0.98 : 0.98); };
/** Житло розміру i у стилі епохи n: 'ui-home1-4'. */
for (let n = 0; n < 10; n++) ['low', 'flat', 'tower'].forEach((t, i) => { LOOK[`ui-home${i}-${n}`] = k => k.put(homesOf(n)[t][0]); });
/** Опора виду i: 'ui-line0'. */
for (let i = 0; i < 4; i++) LOOK['ui-line' + i] = k => { const y = [0.95, 1.1, 1.25, 1.4][i], o = [0.08, 0.13, 0.24, 0.36][i]; k.box(0.9, 0.07, 0.7, '#8fd35a', 0, -0.07); pylon(k, i, 0, 0, 0, y); for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(1.1, 0.025, 0.025), '#2a2f4f', s * o, y, -s * o, 0, -0.785, 0); };
/** Міська вулиця: дорога виду i з тротуарами, ліхтарем і деревцем. */
for (const i of [1, 2]) LOOK['ui-street' + i] = k => {
	roadBit(k, i, 1.4); for (const s of [-1, 1]) k.box(1.4, 0.13, 0.24, '#d3d6df', 0, -0.05, s * 0.44).box(1.4, 0.135, 0.04, '#f3f4f8', 0, -0.05, s * 0.32);
	k.cyl(0.035, 0.025, 0.72, '#2f3a5c', -0.45, 0.08, -0.46, 7).box(0.05, 0.04, 0.24, '#2f3a5c', -0.45, 0.78, -0.37).box(0.1, 0.05, 0.1, '#ffe9a0', -0.45, 0.73, -0.27).cyl(0.03, 0.025, 0.24, '#8a5a34', 0.4, 0.08, -0.46, 7).ball(0.2, '#5fae46', 0.4, 0.46, -0.46).ball(0.13, '#7cc945', 0.46, 0.62, -0.42);
};
LOOK['ui-street'] = LOOK['ui-street2']; LOOK['ui-line'] = LOOK['ui-line2'];
/** Картинки налаштувань, фоторежиму й навчання. */
const speaker = (k, x = 0, y = 0) => k.box(0.5, 0.56, 0.44, '#3b4268', x - 0.35, y + 0.36).add(new THREE.CylinderGeometry(0.62, 0.26, 0.56, 20), '#5db4ff', x + 0.14, y + 0.64, 0, 0, 0, -H90).add(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 20), '#ffc83d', x + 0.43, y + 0.64, 0, 0, 0, -H90);
const note5 = (k, x, y, s, c) => { for (const u of [0, 0.62]) k.ball(0.2 * s, c, x + u * s, y + 0.18 * s, 0).box(0.08 * s, 0.86 * s, 0.08 * s, c, x + (u + 0.15) * s, y + 0.2 * s); return k.box(0.72 * s, 0.17 * s, 0.09 * s, c, x + 0.46 * s, y + 1 * s, 0); };
const sun5 = (k, x, y, z, r, c = '#ffc83d') => { k.ball(r, c, x, y, z, 2); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; k.add(new THREE.BoxGeometry(r * 0.16, r * 0.42, r * 0.16), c, x + Math.sin(a) * r * 1.5, y + Math.cos(a) * r * 1.5, z, 0, 0, -a); } return k; };
const screen5 = (k, n) => { k.box(2, 1.3, 0.12, '#3b4268', 0, 0.3).box(0.3, 0.3, 0.12, '#7a809c', 0, 0.02).box(1, 0.07, 0.5, '#7a809c', 0, -0.05).box(1.82, 1.12, 0.03, ['#cfe6f2', '#a9def5', '#8fd6f7', '#6cc8ff'][n], 0, 0.39, 0.07); k.box(1.82, 0.4, 0.05, ['#a9c89a', '#94cf6e', '#86d24e', '#7cc945'][n], 0, 0.39, 0.09); for (let i = 0; i <= n; i++) k.tree(i, -0.62 + i * 0.4, 0.2, 0.62, 0.7); if (n) k.ball(0.13 + n * 0.02, '#ffc83d', 0.62, 1.3, 0.12, n); if (n > 1) k.ball(0.12, '#ffffff', -0.5, 1.3, 0.12, 1).ball(0.16, '#ffffff', -0.32, 1.33, 0.12, 1); };
Object.assign(LOOK, {
	'set-sound': k => { speaker(k.pad(2.2, 1.3, '#cfe6ff'), -0.3); [0.34, 0.6].forEach(r => k.add(new THREE.TorusGeometry(r, 0.05, 6, 16, 1.7), '#ff5a4e', 0.42, 0.64, 0, 0, 0, -0.85)); },
	'set-music': k => { note5(k.pad(1.9, 1.2, '#ffe1ee'), -0.62, 0.05, 1, '#a24bff'); k.ball(0.13, '#ffc83d', 0.62, 0.3, 0.3); },
	'set-bell': k => { k.pad(1.7, 1.2, '#fff3cf').cyl(0.62, 0.3, 0.66, '#ffc83d', 0, 0.28, 0, 18).ball(0.31, '#ffc83d', 0, 0.94, 0, 2).cyl(0.7, 0.7, 0.1, '#e09a1c', 0, 0.2, 0, 18).ball(0.14, '#7a4c34', 0, 0.14, 0).ball(0.09, '#e09a1c', 0, 1.28, 0); },
	'set-world': k => k.pad(2.3, 1.5).box(0.9, 0.04, 1.44, '#3fa9e0', 0.66, 0).box(0.4, 0.05, 0.06, '#ffffff', 0.7, 0.02, 0.3).box(0.34, 0.05, 0.06, '#ffffff', 0.55, 0.02, -0.3).tree(1, -0.72, -0.3, 1.2).tree(0, -0.3, 0.32, 1).put(houses()[1], -0.85, 0, 0.4, 0.8),
	'set-gfx': k => screen5(k, 2), 'set-gfx0': k => screen5(k, 0), 'set-gfx1': k => screen5(k, 1), 'set-gfx2': k => screen5(k, 2), 'set-gfx3': k => screen5(k, 3),
	'set-game': k => { k.pad(2.2, 1.3, '#d9d2ff').box(1.5, 0.3, 0.72, '#6a5be0', 0, 0.02).cyl(0.36, 0.36, 0.3, '#6a5be0', -0.7, 0.02, 0.12, 18).cyl(0.36, 0.36, 0.3, '#6a5be0', 0.7, 0.02, 0.12, 18).box(0.4, 0.1, 0.13, '#ffffff', -0.5, 0.31).box(0.13, 0.1, 0.4, '#ffffff', -0.5, 0.31); ['#ff5a4e', '#ffc83d', '#4fd08a', '#5db4ff'].forEach((c, i) => k.cyl(0.085, 0.085, 0.1, c, 0.5 + [0, 0.18, 0, -0.18][i], 0.31, [0.18, 0, -0.18, 0][i], 12)); },
	'set-lang': k => { k.pad(1.8, 1.3, '#cfe6ff').ball(0.66, '#3fa9e0', 0, 0.72, 0, 2); for (const [x, y, z, r] of [[-0.3, 0.98, 0.42, 0.24], [0.28, 0.72, 0.5, 0.27], [-0.06, 0.38, 0.46, 0.22], [0.46, 1.06, 0.18, 0.2]]) k.ball(r, '#86d24e', x, y, z, 1); },
	'set-road': k => k.pad(2.4, 1.4).box(2.4, 0.03, 0.6, '#5f6580', 0, 0).box(0.36, 0.035, 0.05, '#ffffff', -0.7, 0).box(0.36, 0.035, 0.05, '#ffffff', 0.7, 0).put(car(2, 'coal', true), 0, 0.04, 0, 1.3, H90).tree(1, -0.85, -0.52, 0.8).tree(0, 0.9, 0.55, 0.7),
	'set-future': k => { const q = homesOf(8); k.pad(2.3, 1.4, '#cfd3df').put(q.tower[0], -0.6, 0, -0.1).put(q.flat[0], 0.1, 0, -0.1).put(q.low[0], 0.75, 0, 0.1); },
	'set-space': k => { k.pad(1.8, 1.4, '#4b45a8').cyl(0.3, 0.3, 0.8, '#ffffff', 0, 0.32, 0, 16).add(new THREE.ConeGeometry(0.31, 0.5, 16), '#ff5a4e', 0, 1.37, 0).tube(0.13, 0.62, '#5db4ff', 0, 0.86, 0, false, 14).cyl(0.2, 0.28, 0.16, '#7a809c', 0, 0.17, 0, 14); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.box(0.08, 0.46, 0.3, '#ff5a4e', Math.sin(a) * 0.36, 0.1, Math.cos(a) * 0.36, a); } for (const [x, y] of [[-0.7, 1.4], [0.72, 1.1], [0.55, 1.65]]) k.ball(0.06, '#ffc83d', x, y, 0); },
	'set-sun': k => sun5(k.pad(1.9, 1.2), 0, 0.92, 0, 0.42), 'set-dawn': k => sun5(k.pad(2.1, 1.2, '#ffe1c9').box(2.1, 0.3, 0.6, '#8fd35a', 0, 0, 0.32), 0, 0.42, -0.1, 0.42, '#ffb04a'), 'set-dusk': k => sun5(k.pad(2.1, 1.2, '#c98fb0').box(2.1, 0.3, 0.6, '#5a6fb0', 0, 0, 0.32), 0, 0.42, -0.1, 0.42, '#ff6a3d'),
	'set-moon': k => { const a = new THREE.Shape(); a.absarc(0, 0, 0.62, 0.9, 5.4, false); a.absarc(0.34, 0, 0.5, 4.9, 1.4, true); k.pad(1.9, 1.2, '#3b4a8a').add(new THREE.ExtrudeGeometry(a, { depth: 0.2, bevelEnabled: false }), '#ffe08a', 0, 0.8, -0.1); for (const [x, y] of [[0.55, 1.2], [0.75, 0.7], [0.3, 0.85]]) k.ball(0.07, '#ffffff', x, y, 0); },
	'set-season': k => { k.pad(2.2, 1.4); ['#ffb3d1', '#5fae46', '#ff9a2e', '#ffffff'].forEach((c, i) => { const x = -0.78 + i * 0.52; k.cyl(0.06, 0.05, 0.34, '#8a5a34', x, 0, 0, 8).ball(0.29, c, x, 0.56, 0, 1); }); },
	'set-rain': k => { k.pad(1.9, 1.2, '#9fc6a0'); for (const [x, y, r] of [[-0.4, 1.2, 0.3], [0, 1.32, 0.4], [0.42, 1.2, 0.3]]) k.ball(r, '#dfe8f5', x, y, 0, 2); for (let i = 0; i < 6; i++) k.box(0.05, 0.24, 0.05, '#3fa9e0', -0.5 + i * 0.2, 0.3 + (i % 2) * 0.3, 0.1, 0, 0, -0.2); },
	'set-cloud': k => { k.pad(2, 1.4).box(1.1, 0.02, 0.5, '#5c9c3a', 0.1, 0.005, 0.2); for (const [x, y, r] of [[-0.42, 1, 0.3], [0, 1.12, 0.42], [0.45, 1, 0.3]]) k.ball(r, '#ffffff', x, y, 0, 2); },
	'set-smoke': k => { k.pad(2.2, 1.1).track(2.2); engineOn(k, 0, 0.1, 0, 1, 1.25); for (const [x, y, r] of [[0.42, 0.85, 0.12], [0.26, 1.08, 0.17], [0.02, 1.32, 0.22]]) k.ball(r, '#f2f4f8', x, y, 0, 1); },
	'set-meter': k => clock(k.pad(1.7, 1.1, '#cfe6ff'), 0, 0.74, 0, 0.6), 'set-goal': k => { k.pad(1.9, 1.3).box(0.08, 1.5, 0.08, '#7a4c34', -0.42, 0).box(0.95, 0.52, 0.05, '#ff5a4e', 0.08, 0.94).ball(0.09, '#ffc83d', -0.42, 1.56, 0); k.ball(0.12, '#c9c2b6', 0.5, 0.05, 0.3); },
	'set-label': k => k.pad(1.9, 1.3).put(houses()[2], 0.5, 0, -0.2, 0.9).box(0.1, 0.9, 0.1, '#7a4c34', -0.4, 0, 0.2).box(1.1, 0.5, 0.08, '#ffffff', -0.3, 0.75, 0.24).box(0.78, 0.09, 0.03, '#3b4268', -0.3, 1.04, 0.29).box(0.5, 0.09, 0.03, '#aab3c7', -0.3, 0.87, 0.29),
	'ui-up': k => { k.pad(2.1, 1.3, '#d9f3d0'); for (const [x, h] of [[-0.62, 0.55], [0, 0.9], [0.62, 1.3]]) { k.box(0.34, h, 0.34, '#2f9d57', x, 0, 0).add(new THREE.ConeGeometry(0.36, 0.36, 4), '#4fd08a', x, h + 0.18, 0, 0, H90 / 2); } },
	'set-photo': k => { k.pad(1.9, 1.3, '#ffe9b8').box(1.35, 0.8, 0.5, '#3b4268', 0, 0.05).box(1.37, 0.2, 0.52, '#ff5a4e', 0, 0.34).box(0.46, 0.18, 0.36, '#3b4268', 0, 0.85).tube(0.34, 0.36, '#aab3c7', 0, 0.45, 0.36, false, 20).tube(0.25, 0.4, '#5fe0ff', 0, 0.45, 0.37, false, 20).box(0.2, 0.12, 0.04, '#ffffff', 0.48, 0.66, 0.26); },
	'lesson-y': k => { k.pad(2.1, 1.4, '#d9f3d0').box(1.5, 0.16, 1, '#2f7fd1', 0, 0).box(1.42, 0.14, 0.94, '#ffffff', 0, 0.1).box(1.5, 0.05, 1, '#2f7fd1', 0, 0.23).cyl(0.36, 0.4, 0.26, '#2a2f4f', 0, 0.28, 0, 18).box(0.95, 0.07, 0.95, '#2a2f4f', 0, 0.54, 0, 0.6).box(0.03, 0.03, 0.5, '#ffc83d', 0.28, 0.62, 0.2, 0.7).cyl(0.07, 0.05, 0.24, '#ffc83d', 0.46, 0.4, 0.42, 8); },
	'lesson-n': k => { k.pad(2.6, 1.2).track(2.6); engineOn(k, 0, 0.1, 0, 1, 1.2); k.arrow(-0.1, 1.05, 0, 0.9, 1, '#2f9d57'); },
});
export const hasScene = kind => kind.startsWith('land-') || !!LOOK[kind];
/** Геометрія сцени за назвою: 'land-m', 'eco-calm', 'towns-l'… */
/** Місця будинків на картинці міста від ратуші назовні: x, z. Вулиця між рядами. */
const LOTS = [[0, -0.4], [-0.74, -0.42], [0.74, -0.42], [0.37, -1.14], [-0.37, -1.14], [0.74, 0.86], [-0.74, 0.86], [0, 0.86], [-1.1, -1.14], [1.1, -1.14], [1.48, -0.42], [-1.48, -0.42], [1.48, 0.86], [-1.48, 0.86]];
/** Місто рівня level у стилі style: 'city-3-4'. */
function town(k, style, level) {
	const q = homesOf(style), n = Math.min(LOTS.length, 3 + level + (level > 3)), wide = Math.max(...LOTS.slice(0, n).map(l => Math.abs(l[0]))), W = wide * 2 + 0.95, w = W - 0.02;
	k.box(W, 0.1, 2.95, level > 4 ? '#cfd3df' : '#8fd35a', 0, -0.1, -0.14).box(W * 0.98, 0.12, 2.9, '#b98a5a', 0, -0.22, -0.14);
	k.box(w, 0.02, 0.5, level > 3 ? '#5f6580' : level > 1 ? '#b9ab95' : '#c79a63', 0, 0, 0.23); if (level > 3) for (let i = 0, m = Math.round(W / 0.4); i < m; i++) k.box(0.17, 0.025, 0.035, '#ffffff', (i + 0.5) / m * w - w / 2, 0, 0.23);
	LOTS.slice(0, n).forEach(([x, z], i) => { const t = Math.min(tallOf(level, i), z > 0.5 ? 1 : 2), l = q[['low', 'flat', 'tower'][t]]; k.put(i ? l[(i * 7 + style) % l.length] : q.hall, x, 0, z, 1, z > 0.5 ? Math.PI : 0); }); // спереду низькі, щоб не закривали центр
	for (const [i, x, z] of [[0, -0.37, 0.72], [1, 0.37, 0.72], [2, -wide - 0.3, -1.1], [0, wide + 0.3, -0.9], [1, -wide - 0.36, 0.72]]) if (level < 6 || z > 0) k.tree(i, x, z, 0.62); if (level < 4) k.tree(0, 0, -1.2, 0.8).tree(1, 0.75, -1.2, 0.8).tree(2, -0.9, -1.25, 0.8);
	if (level > 2) k.put(car(0, 'pax', true), -0.3, 0.02, 0.34, 0.95, H90); if (level > 5) k.put(car(3, 'planks', true), 0.62, 0.02, 0.12, 0.95, -H90);
}
export const hasCity = kind => /^city-\d-([1-9]|10)$/.test(kind);
export function scenery(kind) { const k = new Stage(); if (kind.startsWith('land-')) land(k, kind.slice(5)); else if (hasCity(kind)) town(k, ...kind.slice(5).split('-').map(Number)); else if (kind.startsWith('site-')) k.site(kind.slice(5), 0, 0); else LOOK[kind](k); return k.geo(); }

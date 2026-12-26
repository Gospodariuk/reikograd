// Опори електроліній: дерев'яна, бетонна, металева й магістральна вежі. Малює їх view.js на острові та scenes.js у меню.
import * as THREE from 'three';

/** Металевий прут між двома точками. */
function bar(k, a, b, r, c) {
	const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.BoxGeometry(r, l, r); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
	k.add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
/** Решітчаста вежа: чотири ноги, що сходяться догори, і навхрест прути. foot, neck: половина ширини внизу та вгорі. */
function lattice(k, u, low, v, y, foot, neck, floors, c) {
	const h = y - low, at = (i, sx, sz) => { const t = i / floors, w = foot + (neck - foot) * Math.pow(t, 0.7); return [u + sx * w, low + h * t, v + sz * w]; };
	for (const [sx, sz, nx, nz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < floors; i++) { bar(k, at(i, sx, sz), at(i + 1, sx, sz), 0.03, c); bar(k, at(i, sx, sz), at(i + 1, nx, nz), 0.018, c); bar(k, at(i + 1, sx, sz), at(i + 1, nx, nz), 0.018, c); }
}
/** Плече впоперек лінії під 45 градусів, як і дроти: розведені на o вздовж x та -o вздовж z. */
const arm = (k, u, y, v, o, r, c) => bar(k, [u - o, y, v + o], [u + o, y, v - o], r, c);
/** Ставить у Kit k опору виду kind: основа (u, low, v), дроти на висоті y. tone: колір власника. */
export function pylon(k, kind, u, low, v, y, tone = '') {
	const glass = (o, h, c = '#dfe9fb') => { for (const e of [-o, o]) k.box(0.035, h, 0.035, c, u + e, y, v - e); };
	if (kind === 1) { // бетонна: сірий стовп, два плеча
		k.box(0.15, 0.1, 0.15, '#aeb6c8', u, low - 0.05, v, 0.785).cyl(0.05, 0.032, y - low + 0.12, '#d9dee8', u, low, v, 8).cyl(0.052, 0.05, 0.05, tone || '#5b6484', u, low + (y - low) * 0.55, v, 8); arm(k, u, y - 0.03, v, 0.17, 0.04, '#8a92ab'); arm(k, u, y - 0.2, v, 0.1, 0.03, '#8a92ab'); glass(0.13, 0.05, '#8fd3ee'); return;
	}
	if (kind === 2) { // металева вежа
		for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.07, 0.08, 0.07, '#aeb6c8', u + a * 0.13, low - 0.05, v + b * 0.13);
		lattice(k, u, low, v, y + 0.18, 0.13, 0.028, 5, '#7f8aa8'); k.box(0.1, 0.06, 0.1, tone || '#ff8a2b', u, y + 0.16, v); arm(k, u, y + 0.05, v, 0.28, 0.035, '#6a7594'); arm(k, u, y + 0.12, v, 0.12, 0.025, '#6a7594'); glass(0.24, 0.05); return;
	}
	if (kind === 3) { // магістральна: висока, три плеча, червоно-білий верх і вогник
		for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.08, 0.09, 0.08, '#aeb6c8', u + a * 0.15, low - 0.05, v + b * 0.15);
		lattice(k, u, low, v, y + 0.42, 0.15, 0.03, 8, '#8d97b3'); for (let i = 0; i < 3; i++) k.box(0.09, 0.09, 0.09, i % 2 ? '#ffffff' : tone || '#ff4238', u, y + 0.16 + i * 0.09, v); k.ball(0.045, '#ff4238', u, y + 0.48, v, 1);
		arm(k, u, y + 0.05, v, 0.41, 0.04, '#6a7594'); arm(k, u, y - 0.32, v, 0.3, 0.035, '#6a7594'); glass(0.36, 0.05); return;
	}
	k.box(0.06, y - low + 0.1, 0.06, '#9a6b45', u, low - 0.05, v).box(0.075, 0.05, 0.075, tone || '#5b6484', u, y - 0.42, v).box(0.3, 0.03, 0.035, '#7d5236', u, y - 0.07, v, 0.785); glass(0.077, 0.06);
}

// Вигляд депо, яке росте, і допомоги на дорозі: СТО, заправка, евакуатор, заміна колеса, аварійний знак. Лише показ: правила в js/repair.js.
import * as THREE from 'three';
import { CARS, cx, cz, DX, DZ } from './sim.js';
import { FLAT, LIFT } from './repair.js';
import { Kit, toon, ink } from './models.js';

const DARK = '#2a2f4f', GLASS = '#a8e3f7', PAD = '#b9bccb', WORK = '#ff8a1f';
/** Відкриті ворота майстерні завширшки w: темний проріз, рама й піднята роллета. */
function bay(k, x, z, w, h, color) { k.box(w, h, 0.02, '#1d2140', x, 0.035, z).box(w + 0.07, 0.045, 0.035, color, x, 0.035 + h, z).box(w, 0.06, 0.03, '#d9dee8', x, h - 0.03, z + 0.004); for (const s of [-1, 1]) k.box(0.035, h, 0.035, color, x + s * (w / 2 + 0.017), 0.035, z); }
const tyre = (k, x, y, z, up) => k.add(new THREE.TorusGeometry(0.045, 0.02, 5, 9), DARK, x, y, z, up ? 0 : Math.PI / 2);
function van(k, x, z, color, y = 0.035, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c]; const put = (w, h, d, col, up, b) => { const [u, v] = at(0, b); k.box(w, h, d, col, u, y + up, v, ry); }; put(0.14, 0.03, 0.32, DARK, 0.02, 0); put(0.145, 0.11, 0.1, color, 0.04, 0.105); put(0.135, 0.045, 0.075, GLASS, 0.105, 0.12); put(0.15, 0.13, 0.2, '#f4f6fb', 0.045, -0.055); put(0.153, 0.03, 0.12, color, 0.09, -0.055); for (const b of [-0.1, 0.1]) put(0.155, 0.05, 0.055, DARK, 0, b); }

/** Прибудова депо на сусідній клітинці: перед уздовж +z, так само, як у самого депо. n: котра стоянка або рівень СТО чи заправки. */
export function annexe(kind, n) {
	const k = new Kit().box(1, 0.5, 1, PAD, 0, -0.465);
	if (kind === 'shop') {
		k.box(0.9, 0.42, 0.56, '#f4f6fb', 0, 0.035, -0.16).box(0.91, 0.09, 0.57, '#e0453d', 0, 0.035, -0.16).box(0.96, 0.05, 0.64, '#3b4268', 0, 0.455, -0.15); bay(k, -0.22, 0.125, 0.32, 0.3, '#ffc83d'); if (n > 1) bay(k, 0.21, 0.125, 0.32, 0.3, '#ffc83d'); else k.box(0.13, 0.13, 0.02, GLASS, 0.12, 0.18, 0.125).box(0.12, 0.24, 0.02, '#2f7fd1', 0.32, 0.035, 0.125);
		k.box(0.44, 0.15, 0.04, '#e0453d', 0, 0.5, 0.13).box(0.2, 0.035, 0.05, '#ffffff', 0, 0.557, 0.135, 0, 0, 0.5); for (const s of [-1, 1]) k.box(0.05, 0.05, 0.05, '#ffffff', s * 0.095, 0.55 + s * 0.05, 0.135, 0, 0, 0.5); // вивіска з гайковим ключем
		for (const s of [-1, 1]) k.box(0.035, 0.27, 0.035, '#2f7fd1', -0.22 + s * 0.105, 0.035, 0.27); k.box(0.24, 0.025, 0.03, '#2f7fd1', -0.22, 0.165, 0.27); van(k, -0.22, 0.27, '#4fd08a', 0.175); // машина на підйомнику
		for (let i = 0; i < 3; i++) tyre(k, 0.42, 0.055 + i * 0.04, 0.2); for (let i = 0; i < 2; i++) tyre(k, 0.42, 0.055 + i * 0.04, 0.32); k.box(0.08, 0.13, 0.12, '#e0453d', -0.42, 0.035, 0.2).box(0.085, 0.015, 0.1, '#ffffff', -0.42, 0.1, 0.2);
		if (n > 1) k.box(0.3, 0.05, 0.2, GLASS, 0.2, 0.5, -0.2).box(0.12, 0.08, 0.14, '#8f95aa', -0.25, 0.5, -0.28);
		if (n > 2) k.box(0.42, 0.24, 0.34, '#f4f6fb', -0.2, 0.505, -0.24).box(0.43, 0.09, 0.35, GLASS, -0.2, 0.59, -0.24).box(0.47, 0.04, 0.39, '#e0453d', -0.2, 0.745, -0.24).cyl(0.01, 0.01, 0.3, DARK, -0.32, 0.785, -0.3, 6).ball(0.022, '#ff5a4e', -0.32, 1.1, -0.3);
	} else if (kind === 'pump') {
		k.box(0.86, 0.02, 0.6, '#8f95aa', 0, 0.035, 0.1); for (const x of [-0.3, 0.3]) for (const z of [-0.02, 0.26]) k.box(0.035, 0.42, 0.035, '#ffffff', x, 0.035, z); k.box(0.88, 0.075, 0.5, '#ffffff', 0, 0.455, 0.12).box(0.89, 0.035, 0.51, '#2f9e62', 0, 0.475, 0.12);
		for (const x of [-0.18, 0.18]) k.box(0.16, 0.03, 0.34, '#e7ebf3', x, 0.055, 0.12).box(0.09, 0.17, 0.07, '#2f9e62', x, 0.085, 0.12).box(0.092, 0.05, 0.072, '#ffffff', x, 0.18, 0.12).box(0.05, 0.03, 0.075, DARK, x, 0.19, 0.12).box(0.012, 0.09, 0.012, DARK, x + 0.055, 0.1, 0.12);
		k.box(0.42, 0.22, 0.22, '#fff3d6', -0.22, 0.035, -0.34).box(0.46, 0.035, 0.26, '#2f9e62', -0.22, 0.255, -0.34).box(0.26, 0.11, 0.01, GLASS, -0.22, 0.1, -0.227); k.box(0.03, 0.62, 0.03, '#8f95aa', 0.43, 0.035, 0.42).box(0.11, 0.17, 0.035, '#2f9e62', 0.43, 0.6, 0.42).box(0.07, 0.05, 0.04, '#ffffff', 0.43, 0.68, 0.42);
		if (n > 1) { for (const x of [0.17, 0.37]) k.cyl(0.085, 0.085, 0.32, '#f4f6fb', x, 0.035, -0.34, 12).cyl(0.088, 0.088, 0.05, '#ff8a2b', x, 0.17, -0.34, 12).cyl(0.085, 0.02, 0.04, '#d9dee8', x, 0.355, -0.34, 12); for (let i = 0; i < 3; i++) k.box(0.2, 0.012, 0.3, '#2f5fae', -0.28 + i * 0.28, 0.54, 0.12, 0, 0.12); }
	} else if (n % 3 === 1) { // стоянка під навісом
		for (const x of [-0.44, 0.44]) for (const z of [-0.36, 0.16]) k.box(0.035, 0.33, 0.035, '#5b6785', x, 0.035, z); k.box(0.96, 0.04, 0.62, '#2f7fd1', 0, 0.36, -0.1, 0, 0.06); for (let i = 0; i < 4; i++) k.box(0.02, 0.006, 0.5, '#ffffff', -0.42 + i * 0.28, 0.035, -0.08); van(k, -0.28, -0.1, '#ff5a4e'); van(k, 0, -0.1, '#ffc83d'); van(k, 0.28, -0.1, '#5db4ff');
		k.box(0.26, 0.13, 0.12, '#8d8886', 0.3, 0.035, 0.4).box(0.27, 0.02, 0.13, '#6b7190', 0.3, 0.165, 0.4);
	} else if (n % 3 === 2) { // великий гараж на двоє воріт
		k.box(0.92, 0.38, 0.62, '#ffd25e', 0, 0.035, -0.15).roof(0.72, 0.17, 1, '#2f7fd1', 0, 0.415, -0.15, Math.PI / 2); for (const x of [-0.22, 0.22]) k.box(0.3, 0.27, 0.02, DARK, x, 0.035, 0.165).box(0.3, 0.13, 0.025, '#d9dee8', x, 0.175, 0.166).box(0.35, 0.04, 0.03, '#ffffff', x, 0.305, 0.168); van(k, 0.24, 0.33, '#8a5cf0');
	} else { // диспетчерська: хто куди їде
		k.box(0.5, 0.52, 0.44, '#fff3d6', -0.16, 0.035, -0.2).box(0.56, 0.045, 0.5, '#2f7fd1', -0.16, 0.555, -0.2).box(0.36, 0.17, 0.32, GLASS, -0.16, 0.6, -0.2).box(0.44, 0.04, 0.4, '#2f7fd1', -0.16, 0.77, -0.2).cyl(0.012, 0.008, 0.34, DARK, -0.16, 0.81, -0.2, 6).ball(0.024, '#ff5a4e', -0.16, 1.17, -0.2);
		for (let f = 0; f < 2; f++) for (const x of [-0.31, -0.16, -0.01]) k.box(0.09, 0.09, 0.012, GLASS, x, 0.13 + f * 0.2, 0.024); van(k, 0.3, -0.22, '#4fd08a'); van(k, 0.3, 0.22, '#ff9d3f'); for (const z of [-0.42, 0, 0.42]) k.box(0.28, 0.006, 0.02, '#ffffff', 0.31, 0.035, z);
	}
	return k.geo();
}
/** Евакуатор: кабіна спереду, низька платформа ззаду. Перед уздовж +z. */
export function towTruck() {
	const k = new Kit(); for (const z of [-0.2, -0.13, 0.18]) for (const s of [-1, 1]) k.tube(0.034, 0.03, DARK, s * 0.068, 0.034, z, true, 9).tube(0.016, 0.032, '#d9dee8', s * 0.068, 0.034, z, true, 6);
	k.box(0.13, 0.025, 0.56, DARK, 0, 0.038).box(0.152, 0.13, 0.13, WORK, 0, 0.045, 0.21).box(0.142, 0.06, 0.1, GLASS, 0, 0.125, 0.225).box(0.154, 0.022, 0.13, WORK, 0, 0.183, 0.21).box(0.156, 0.025, 0.12, '#ffffff', 0, 0.075, 0.21);
	k.box(0.172, 0.018, 0.42, '#c3cbdc', 0, 0.066, -0.075); for (const s of [-1, 1]) { k.box(0.012, 0.028, 0.42, WORK, s * 0.088, 0.066, -0.075); for (let i = 0; i < 4; i++) k.box(0.014, 0.029, 0.05, DARK, s * 0.088, 0.066, -0.24 + i * 0.105); }
	k.box(0.15, 0.09, 0.02, WORK, 0, 0.07, 0.135).tube(0.02, 0.06, DARK, 0, 0.1, 0.12, true, 8); for (const s of [-1, 1]) k.box(0.025, 0.02, 0.01, '#fff6c9', s * 0.05, 0.06, 0.277).box(0.03, 0.02, 0.01, '#ff3b30', s * 0.06, 0.045, -0.287); return k.geo();
}
/** Аварійний знак: червоний трикутник, видно з обох боків. */
function warning() { const k = new Kit(), w = 0.062, h = 0.108; for (const [z, s, col] of [[0, 1, '#ff2d20'], [0.005, 0.56, '#ffffff'], [-0.005, 0.56, '#ffffff']]) { const g = new THREE.CylinderGeometry(w * s, w * s, 0.007, 3); k.add(g, col, 0, 0.012 + h * 0.42, z, Math.PI / 2, 0, 0); } return k.box(0.07, 0.01, 0.045, DARK, 0, 0).geo(); }
const spare = () => new Kit().add(new THREE.TorusGeometry(0.026, 0.013, 5, 9), DARK).geo();

export const roadsideMethods = {
	/** Депо q з усіма прибудовами. put: як у drawStations. */
	drawDepot(q, put, depot) {
		const ry = Math.atan2(DX[q.dir], DZ[q.dir]), land = q.land || [], tall = Math.max(0, (q.lvl || 0) - land.filter(l => l[1] === 'park').length); let n = 0; put('depot' + tall, () => depot(tall), q.cell, ry, 0.02);
		for (const [c, kind] of land) { const lvl = kind === 'park' ? ++n : q[kind]; put(`annex:${kind}${lvl}`, () => annexe(kind, lvl), c, ry, 0.02); }
	},
	/** Деталь допомоги на дорозі з контуром. */
	prop(key, make) { const [g, o] = this.model(key, make), m = new THREE.Mesh(g, toon); m.castShadow = true; m.add(new THREE.Mesh(o, ink)); return m; },
	lampOf(m, x, y, z) { const g = this.lampGeo ||= new THREE.SphereGeometry(0.019, 8, 6); g.keep = true; const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffb400' })); b.position.set(x, y, z); m.add(b); return b; },
	/** Поломки, евакуатори й ті, хто чекає біля СТО. out: люди, яких малює drawPeople. */
	drawRoadside(dt, out) {
		const s = this.sim, all = this.aid ||= new Map(), seen = new Set(), blink = Math.floor(this.time * 3) % 2, get = (key, make) => { seen.add(key); let e = all.get(key); if (!e || e.world !== this.world) { if (e) this.world.remove(e.g); e = make(); e.world = this.world; this.world.add(e.g); all.set(key, e); } return e; };
		const truck = () => { const g = this.prop('tow', towTruck); return { g, lamps: [this.lampOf(g, -0.04, 0.215, 0.2), this.lampOf(g, 0.04, 0.215, 0.2)] }; }, glow = (l, on) => l.forEach((b, i) => b.material.color.set(!on ? '#8a7a4a' : (blink ^ i) ? '#ffcf3a' : '#ff7a00'));
		for (const t of s.cars) {
			if (t.state !== 'broken' || !t.path) continue; const m = this.trainMeshes.get(t.id)?.cars[0]; if (!m) continue; const f = t.fix, flat = f.kind === 'flat', u = f.tow && s.tows.find(q => q.id === f.tow), lift = u?.state === 'lift' ? Math.min(1, u.t / LIFT) : 0, half = (CARS[t.type].len || (t.type > 3 ? 0.47 : t.type > 1 ? 0.42 : 0.32)) / 2;
			const [x, z] = s.at(t.path, t.s), [ax, az] = s.at(t.path, t.s + 0.1), [bx, bz] = s.at(t.path, Math.max(0, t.s - 0.1)), l = Math.hypot(ax - bx, az - bz) || 1, fx = (ax - bx) / l, fz = (az - bz) / l, place = (on, side) => [x + fx * on - fz * side, z + fz * on + fx * side], T = f.t, end = flat ? FLAT : 1e9;
			const e = get('w' + t.id, () => { const g = new THREE.Group(), sign = this.prop('warn', warning), wheel = this.prop('spare', spare); g.add(sign, wheel); return { g, sign, wheel, lamps: [this.lampOf(g, 0, 0, 0), this.lampOf(g, 0, 0, 0)], puff: 0, side: 0 }; });
			e.side += ((lift ? 0 : 0.05) - e.side) * (1 - Math.exp(-3 * dt)); m.position.x -= fz * e.side; m.position.z += fx * e.side; const deck = m.position.y, yaw = Math.atan2(fx, fz);
			if (flat) { const up = Math.min(1, Math.max(0, T - 5), Math.max(0, end - 2 - T)); m.rotation.z += 0.05 - 0.13 * up; m.position.y += 0.012 * up; } // спершу осів на спущене колесо, потім стоїть на домкраті
			const back = -half - 0.42, gone = lift > 0.05; e.sign.visible = !gone && T > 3 && T < end - 1.2; { const [u5, v5] = place(back, 0.03); e.sign.position.set(u5, s.deck(u5, v5) + 0.06, v5); e.sign.rotation.y = yaw; }
			e.lamps.forEach((b, i) => { const [u5, v5] = place(-half - 0.005, e.side + (i ? 0.05 : -0.05)); b.visible = !!blink && !gone; b.position.set(u5, deck + 0.075, v5); b.scale.setScalar(0.7); });
			const side = 0.15 + e.side, wz = -half + 0.09, man = (on, off, ry, walk) => { const [u5, v5] = place(on, off); out.push([[u5, s.deck(u5, v5) + 0.05, v5], ry, WORK, t.id, walk]); }, go = (a, b, k) => man(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, yaw + Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 1), door = [half - 0.06, side], far = [back + 0.06, side - 0.05], at = [wz, side + 0.01];
			e.wheel.visible = flat && T > 5.5 && T < end - 2; if (e.wheel.visible) { const on = T > end * 0.62, [u5, v5] = place(on ? wz : wz - 0.1, on ? e.side + 0.09 : side + 0.03); e.wheel.position.set(u5, s.deck(u5, v5) + (on ? 0.095 : 0.065), v5); e.wheel.rotation.set(on ? 0 : Math.PI / 2, yaw + Math.PI / 2, on ? T * 5 : 0, 'YXZ'); }
			if (!gone && this.dist < 60) {
				if (T < 0.8) { /* ще сидить у кабіні */ } else if (T < 3) go(door, far, (T - 0.8) / 2.2); else if (T < 3.7) man(far[0], far[1], yaw + Math.PI, 0); else if (T < 5) go(far, flat ? at : [half + 0.09, 0.03], (T - 3.7) / 1.3);
				else if (!flat) man(half + 0.09, 0.03, yaw + Math.PI, T % 4 < 2 ? 1 : 0); else if (T < end - 3) man(at[0], at[1], yaw + Math.PI / 2, 1); else if (T < end - 1.6) go(at, far, (T - end + 3) / 1.4); else if (T < end - 0.2) go(far, door, (T - end + 1.6) / 1.4);
			}
			if (!flat && !lift) { e.puff -= dt; if (e.puff < 0) { e.puff = 0.28; const [u5, v5] = place(half - 0.05, e.side); this.emit(u5, deck + 0.2, v5, 0, 0.032); } } // дим з-під капота
		}
		for (const u of s.tows) {
			const e = get('t' + u.id, truck), m = e.g, p = u.path, S = Math.min(u.s, p.len), [x, z] = s.at(p, S), [ax, az] = s.at(p, Math.min(p.len, S + 0.1)), [bx, bz] = s.at(p, Math.max(0, S - 0.1)); this.seat(m, x, z, ax, az, bx, bz); glow(e.lamps, true);
			const t = s.car(u.car), c = t && this.trainMeshes.get(t.id), b = c?.cars[0]; if (!b || t.fix?.tow !== u.id || (u.state !== 'lift' && u.state !== 'home')) continue;
			const k = u.state === 'home' ? 1 : Math.max(0, Math.min(1, u.t / LIFT)), w = k * k * (3 - 2 * k), v = this.towV ||= new THREE.Vector3(); c.g.visible = true; v.set(0, 0.086 * Math.min(1, w * 1.7), u.state === 'home' ? -0.09 : -(NEAR(t) + (0.09 - NEAR(t)) * w)); m.updateMatrix(); v.applyMatrix4(m.matrix); b.position.copy(v); b.rotation.copy(m.rotation); if (u.state === 'lift') b.rotation.x -= 0.22 * Math.sin(Math.PI * Math.min(1, w * 1.25)) * (w < 0.8 ? 1 : 0); b.visible = true;
			if (u.state === 'lift' && this.dist < 60) { const yaw = m.rotation.y, a = Math.sin(yaw), d = Math.cos(yaw); out.push([[x - a * 0.1 - d * 0.17, s.deck(x, z) + 0.05, z - d * 0.1 + a * 0.17], yaw + Math.PI / 2, '#2f7fd1', u.id, u.t % 2 < 1 ? 1 : 0]); }
		}
		for (const q of s.depots) { // вільний евакуатор стоїть перед СТО
			const lot = q.shop && q.land?.find(l => l[1] === 'shop'); if (!lot) continue; const free = Math.min(1, s.towsOf(q) - s.tows.filter(u => u.depot === q.id).length);
			for (let i = 0; i < free; i++) { const e = get(`p${q.id}:${i}`, truck), a = DX[q.dir], d = DZ[q.dir], x = cx(lot[0]) + a * (0.36 - i * 0.02) + d * 0.14, z = cz(lot[0]) + d * (0.36 - i * 0.02) - a * 0.14; e.g.position.set(x, s.deck(cx(lot[0]), cz(lot[0])) + 0.055, z); e.g.rotation.set(0, Math.atan2(a, d) + Math.PI / 2, 0); glow(e.lamps, false); }
		}
		for (const [k, e] of all) if (!seen.has(k)) { e.world.remove(e.g); all.delete(k); }
	},
};
/** Відстань між серединами евакуатора й машини перед завантаженням. */
const NEAR = t => 0.6 + ((CARS[t.type]?.len || 0.48) - 0.48) / 2;

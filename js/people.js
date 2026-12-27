// Життя міст на екрані: люди на вулицях і зупинках, спецмашини, пожежі. На правила гри не впливає: лише показує стан Sim.
import * as THREE from 'three';
import { DX, DZ, CALLS, SITES, N, CULTURE, id, cx, cz } from './sim.js';
import { Kit, toon, ink, shell } from './models.js';

const SHIRTS = ['#ff5a4e', '#3f8fd9', '#ffc83d', '#2f9d57', '#8a5cf0', '#ff7aa8', '#17b3b0', '#ff9d3f', '#f4f1e6', '#5b6484'], MAX = 700, IN = 0.25, OUT = 0.41, SIDE = 0.335, TOP = 0.078, PAVE = '#d3d6df', CURB = '#f3f4f8', SEAM = '#b4b9c7'; // тротуар: від IN до OUT, ходять по SIDE
/** Повертає чотирикутник лицем догори. */
const upward = q => ((q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0 ? q : [q[3], q[2], q[1], q[0]]);
const UNIFORM = { fire: '#e0352b', police: '#2456b8', hospital: '#ffffff', thief: '#3b3f52' };

// --- Моделі ---------------------------------------------------------------------------
/** Людина заввишки 0.13: одяг окремо, щоб кожному свій колір. */
function cloth() { return new Kit().box(0.046, 0.05, 0.03, '#ffffff', 0, 0.045).box(0.014, 0.042, 0.02, '#ffffff', -0.029, 0.05).box(0.014, 0.042, 0.02, '#ffffff', 0.029, 0.05).geo(); }
function skin() { return new Kit().box(0.016, 0.047, 0.02, '#3b4268', -0.012, 0).box(0.016, 0.047, 0.02, '#3b4268', 0.012, 0).ball(0.021, '#ffcf9e', 0, 0.115, 0).add(new THREE.SphereGeometry(0.0225, 8, 4, 0, 7, 0, 1.5), '#6b4a34', 0, 0.118, -0.003).geo(); }

/** Будівлі служб: ворота дивляться вздовж +z. */
export function civicHouse(kind) {
	const k = new Kit().box(0.94, 0.5, 0.94, '#cfd3df', 0, -0.47);
	if (kind === 'fire') {
		k.box(0.84, 0.36, 0.56, '#e0453d', 0, 0.03, -0.12).box(0.9, 0.05, 0.62, '#fff3d6', 0, 0.39, -0.12);
		for (const x of [-0.2, 0.16]) { k.box(0.28, 0.25, 0.02, '#fff3d6', x, 0.03, 0.165).box(0.24, 0.22, 0.02, '#59617e', x, 0.03, 0.172); for (let i = 0; i < 3; i++) k.box(0.24, 0.012, 0.024, '#c3cbe0', x, 0.08 + i * 0.055, 0.173); }
		k.box(0.2, 0.72, 0.2, '#c9382f', 0.31, 0.03, -0.27).box(0.26, 0.04, 0.26, '#fff3d6', 0.31, 0.75, -0.27).cyl(0.17, 0, 0.16, '#3b4268', 0.31, 0.79, -0.27, 4).box(0.09, 0.12, 0.21, '#a8e3f7', 0.31, 0.58, -0.27);
		k.box(0.5, 0.07, 0.02, '#ffc83d', -0.02, 0.31, 0.168).cyl(0.03, 0.03, 0.08, '#ff5a4e', -0.4, 0.03, 0.36, 8).ball(0.03, '#ff5a4e', -0.4, 0.12, 0.36);
	} else if (kind === 'police') {
		k.box(0.82, 0.34, 0.54, '#dfe9fb', 0, 0.03, -0.12).box(0.83, 0.07, 0.55, '#2456b8', 0, 0.13, -0.12).box(0.88, 0.05, 0.6, '#2456b8', 0, 0.37, -0.12).box(0.4, 0.18, 0.4, '#dfe9fb', -0.12, 0.42, -0.14).box(0.46, 0.04, 0.46, '#2456b8', -0.12, 0.6, -0.14);
		k.box(0.26, 0.23, 0.02, '#59617e', 0.22, 0.03, 0.156).box(0.12, 0.18, 0.02, '#2a2f4f', -0.14, 0.03, 0.156); for (const x of [-0.31, 0.01]) k.box(0.1, 0.09, 0.02, '#a8e3f7', x, 0.22, 0.156); for (const x of [-0.24, 0]) k.box(0.1, 0.09, 0.02, '#a8e3f7', x, 0.46, 0.065);
		k.add(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 5), '#ffc83d', -0.14, 0.31, 0.168, Math.PI / 2, 0, 0).box(0.07, 0.05, 0.05, '#ff3b30', -0.17, 0.64, -0.14).box(0.07, 0.05, 0.05, '#3f8fff', -0.08, 0.64, -0.14).cyl(0.012, 0.01, 0.6, '#ffffff', 0.4, 0.03, 0.36, 6).box(0.14, 0.08, 0.01, '#3f8fd9', 0.33, 0.54, 0.36).box(0.14, 0.04, 0.012, '#ffc83d', 0.33, 0.54, 0.36);
	} else {
		k.box(0.84, 0.52, 0.52, '#ffffff', 0, 0.03, -0.14).box(0.9, 0.05, 0.58, '#7fd0c4', 0, 0.55, -0.14).box(0.26, 0.24, 0.16, '#eef4fb', -0.16, 0.03, 0.18).box(0.32, 0.03, 0.22, '#e0453d', -0.16, 0.27, 0.19).box(0.18, 0.17, 0.02, '#8fd3ee', -0.16, 0.03, 0.262).box(0.24, 0.23, 0.02, '#59617e', 0.24, 0.03, 0.126);
		for (let f = 0; f < 2; f++) for (const x of [-0.32, 0, 0.32]) if (f || x === -0.32) k.box(0.13, 0.1, 0.02, '#a8e3f7', x, 0.12 + f * 0.25, 0.122).box(0.13, 0.1, 0.02, '#a8e3f7', x, 0.12 + f * 0.25, -0.402);
		k.box(0.24, 0.24, 0.03, '#e0453d', 0, 0.6, -0.1).box(0.05, 0.16, 0.036, '#ffffff', 0, 0.64, -0.1).box(0.16, 0.05, 0.036, '#ffffff', 0, 0.695, -0.1);
	}
	return k.geo();
}
/** Спецмашини: перед уздовж +z. */
export function rescue(kind) {
	const k = new Kit(), L = kind === 'fire' ? 0.4 : kind === 'police' ? 0.27 : 0.31, f = L / 2, wheels = kind === 'fire' ? [-f + 0.07, -f + 0.14, f - 0.08] : [-f + 0.06, f - 0.06];
	for (const z of wheels) for (const s of [-1, 1]) k.tube(0.032, 0.028, '#2a2f4f', s * 0.066, 0.032, z, true, 9).tube(0.015, 0.03, '#d9dee8', s * 0.066, 0.032, z, true, 6);
	if (kind === 'fire') {
		k.box(0.15, 0.1, L, '#e0352b', 0, 0.035).box(0.146, 0.06, 0.12, '#a8e3f7', 0, 0.135, f - 0.065).box(0.15, 0.02, 0.13, '#e0352b', 0, 0.193, f - 0.065).box(0.152, 0.02, L, '#ffffff', 0, 0.07).box(0.14, 0.05, 0.24, '#c22a21', 0, 0.135, -0.07);
		for (const s of [-1, 1]) k.box(0.012, 0.014, 0.32, '#e7ebf3', s * 0.03, 0.2, -0.04); for (let i = 0; i < 7; i++) k.box(0.06, 0.01, 0.01, '#e7ebf3', 0, 0.202, -0.18 + i * 0.045);
	} else if (kind === 'police') {
		k.box(0.145, 0.055, L, '#ffffff', 0, 0.035).box(0.148, 0.025, L - 0.1, '#2456b8', 0, 0.05).box(0.13, 0.05, 0.14, '#a8e3f7', 0, 0.09, -0.015).box(0.132, 0.014, 0.12, '#ffffff', 0, 0.138, -0.015);
	} else {
		k.box(0.15, 0.08, L, '#ffffff', 0, 0.035).box(0.15, 0.08, 0.19, '#ffffff', 0, 0.113, -0.055).box(0.142, 0.055, 0.08, '#a8e3f7', 0, 0.113, 0.075).box(0.153, 0.022, L, '#e0352b', 0, 0.072); for (const s of [-1, 1]) k.box(0.01, 0.06, 0.018, '#e0352b', s * 0.074, 0.122, -0.055).box(0.01, 0.018, 0.06, '#e0352b', s * 0.074, 0.143, -0.055);
	}
	for (const s of [-1, 1]) k.box(0.025, 0.02, 0.01, '#fff6c9', s * 0.05, 0.06, f + 0.002); return k.geo();
}
const BEACON = { fire: [0.205, 0.14], police: [0.155, -0.015], hospital: [0.185, 0.02] };

// --- Сцена ------------------------------------------------------------------------------
export const peopleMethods = {
	resetPeople() {
		for (const m of this.folk || []) { this.scene.remove(m); m.dispose(); } const a = this.person ||= [cloth(), skin()].map(g => [g, shell(g, 0.0045)]);
		this.folk = a.flatMap(([g, o]) => [new THREE.InstancedMesh(g, toon, MAX), new THREE.InstancedMesh(o, ink, MAX)]); this.folk[0].castShadow = this.folk[2].castShadow = true;
		for (const m of this.folk) { m.frustumCulled = false; m.count = 0; this.scene.add(m); } for (let i = 0; i < MAX; i++) this.folk[0].setColorAt(i, new THREE.Color('#ffffff'));
		this.walkers = new Map(); this.walkRev = 0; this.movers = []; this.crowd = new Map(); this.was = new Map(); this.unitMesh = new Map(); this.crowdAt = 0; this.decks = [];
	},
	/** Нова пара «звідки, куди» для людини, що сідає або виходить. */
	stroll(from, to, color, wait = 0, speed = 0.55) { if (this.movers.length < 120) this.movers.push({ from, to, color, t: -wait * speed, l: Math.max(0.12, Math.hypot(to[0] - from[0], to[2] - from[2])), speed }); },
	// --- Тротуари -------------------------------------------------------------------------
	/** Номер міста, якщо вздовж цієї дороги є тротуар, інакше -1. */
	walkway(c) {
		const s = this.sim, st = s.haltAt[c] && s.stop(s.haltAt[c]); if (!s.road[c] || s.rail[c] || s.depotAt[c] || s.H[c] < 0.12 || (st && ((st.cargo && st.gate === undefined) || st.port || st.air))) return -1;
		const town = k => { const q = k >= 0 && s.sites[s.siteAt[k]]; return q && q.kind === 'town' && !q.dead ? q.id : -1; }; let i = town(c); for (let d = 0; d < 4 && i < 0; d++) { const e = s.next(c, d); if (e >= 0 && !s.road[e]) i = town(e); } return i;
	},
	/** Куди від клітинки тягнеться дорога; ворота депо не рахуються, повз них іде тротуар. */
	arms(c) { return [0, 1, 2, 3].filter(d => this.sim.road[c] >> d & 1 && !this.sim.depotAt[this.sim.next(c, d)]); },
	/** Ріг клітинки між напрямками q та q + 1: де стоять, чекаючи переходу. */
	corner(c, q, arms = this.arms(c)) {
		const a = q, b = (q + 1) & 3, A = arms.includes(a), B = arms.includes(b), u = A ? 0.375 : SIDE, v = B ? 0.375 : SIDE; return [cx(c) + DX[a] * u + DX[b] * v, cz(c) + DZ[a] * u + DZ[b] * v];
	},
	/** Плитка, що лягає на землю: верх і боки. */
	pave(k, x0, z0, x1, z1, y, depth, color) {
		const s = this.sim, cuts = (a, b) => { const o = [a]; if (this.hill) for (let i = Math.floor(a * 8) + 1; i / 8 < b - 1e-6; i++) if (i / 8 > a + 1e-6) o.push(i / 8); o.push(b); return o; }, X = cuts(x0, x1), Z = cuts(z0, z1), P = (x, z, e = y) => [x, s.deck(x, z) + e, z];
		for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) k.quad(P(X[i], Z[j]), P(X[i], Z[j + 1]), P(X[i + 1], Z[j + 1]), P(X[i + 1], Z[j]), color);
		if (!depth) return; const e = y - depth;
		for (let i = 0; i + 1 < X.length; i++) { const [a, b] = [X[i], X[i + 1]]; k.quad(P(a, z1), P(a, z1, e), P(b, z1, e), P(b, z1), CURB).quad(P(b, z0), P(b, z0, e), P(a, z0, e), P(a, z0), CURB); }
		for (let j = 0; j + 1 < Z.length; j++) { const [a, b] = [Z[j], Z[j + 1]]; k.quad(P(x1, b), P(x1, b, e), P(x1, a, e), P(x1, a), CURB).quad(P(x0, a), P(x0, a, e), P(x0, b, e), P(x0, b), CURB); }
	},
	/** Тротуари й зебри однієї клітинки. */
	walkCell(k, c, x, z) {
		if (this.walkway(c) < 0) return; const s = this.sim, arms = this.arms(c), has = d => arms.includes(d & 3); this.hill = this.tilted(c); const doors = this.doorAt(c); if (s.addedAt(c) && !s.haltAt[c]) this.alley(k, c, x, z, arms.concat(doors.map(q => q.side)));
		if (arms.length === 2 && has(arms[0] + 1) !== has(arms[0] + 3)) this.pave(k, x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.043, 0, PAVE); // поворот: заповнюємо зовнішній ріг
		const straight = d => doors.some(q => q.side === (d & 3) && s.headOn(q)); // дорога впирається у ворота: асфальт іде просто в них, а тротуари доходять до стовпів
		for (let d = 0; d < 4; d++) {
			if (!has(d) && !straight(d)) { // суцільна смуга вздовж краю без виїзду
				const e = (d + 1) & 3, n = s.next(c, d), gate = n >= 0 && (s.depotAt[n] && s.road[c] >> d & 1 || s.civicAt(n)?.side === (d + 2 & 3)), way = doors.some(q => q.side === d), y = way ? 0.07 : gate ? 0.057 : TOP, lo = has(d + 3) || straight(d + 3) ? 0.5 : OUT, hi = has(d + 1) || straight(d + 1) ? 0.5 : OUT; // перед воротами тротуар знижений, щоб через нього заїжджали
				const box = (l0, l1, o0, o1, h, dep, col) => { const p = [x + DX[d] * o0 + DX[e] * l0, z + DZ[d] * o0 + DZ[e] * l0], q = [x + DX[d] * o1 + DX[e] * l1, z + DZ[d] * o1 + DZ[e] * l1]; this.pave(k, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), h, dep, col); };
				box(-lo, hi, IN, OUT, y, 0.35, PAVE); for (let i = -3; i <= 3; i++) if (i / 8 > -lo && i / 8 < hi) box(i / 8 - 0.004, i / 8 + 0.004, IN + 0.02, OUT, y + 0.004, 0, SEAM); if (!way) box(-lo, hi, IN, IN + 0.02, y + 0.004, 0, CURB);
				if (gate && !s.depotAt[n]) this.apron(k, x, z, d, s.civicAt(n).kind);
			}
			if (has(d) && has(d + 1)) { // округлений ріг між двома вулицями
				const e = (d + 1) & 3, X = x + (DX[d] + DX[e]) * 0.5, Z = z + (DZ[d] + DZ[e]) * 0.5, n = 6, R = 0.5 - IN, P = (r, i, y) => { const a = Math.PI / 2 * i / n, u = Math.cos(a) * r, v = Math.sin(a) * r, px = X - DX[d] * u - DX[e] * v, pz = Z - DZ[d] * u - DZ[e] * v; return [px, s.deck(px, pz) + y, pz]; };
				for (let i = 0; i < n; i++) for (const [r0, r1, y, col] of [[0, R / 2, TOP, PAVE], [R / 2, R, TOP, PAVE], [R - 0.02, R, TOP + 0.004, CURB]]) { const q = [P(r0, i, y), P(r1, i, y), P(r1, i + 1, y), P(r0, i + 1, y)]; k.quad(...upward(q), col); if (r1 === R && y === TOP) { const w = [P(R, i, y), P(R, i + 1, y), P(R, i + 1, -0.25), P(R, i, -0.25)]; k.quad(...w, CURB).quad(w[3], w[2], w[1], w[0], CURB); } }
			}
			if (arms.length > 2 && has(d)) for (let i = -2; i <= 2; i++) { const e = (d + 1) & 3, o = i * 0.095, ux = DX[d], uz = DZ[d], a = [x + ux * 0.31 + DX[e] * (o - 0.027), z + uz * 0.31 + DZ[e] * (o - 0.027)], b = [x + ux * 0.445 + DX[e] * (o + 0.027), z + uz * 0.445 + DZ[e] * (o + 0.027)]; this.pave(k, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), this.hill ? 0.074 : 0.067, 0, '#ffffff'); }
		}
	},
	/** З'їзд від двору міської будівлі до проїжджої частини: через тротуар, без просвіту. Для служб на всю ширину двору. */
	apron(k, x, z, d, kind) {
		const full = /^(fire|police|hospital)$/.test(kind); if (!full && !CULTURE[kind]) return; const s = this.sim, e = (d + 1) & 3, w = full ? 0.45 : 0.16, n = this.hill ? 8 : 1, P = (l, o, y) => { const u = x + DX[d] * o + DX[e] * l, v = z + DZ[d] * o + DZ[e] * l; return [u, s.deck(u, v) + y, v]; };
		const strip = (a, b, up, col) => { for (let i = 0; i < n; i++) for (const [o0, o1, y0, y1] of [[IN - 0.004, OUT, 0.064, 0.064], [OUT, 0.55, 0.064, 0.034]]) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; k.quad(...upward([P(p, o0, y0 + up), P(p, o1, y1 + up), P(q, o1, y1 + up), P(q, o0, y0 + up)]), col); } };
		strip(-w, w, 0, full ? '#cfd3df' : PAVE); for (const q of [-1, 1]) { strip(Math.min(q * w, q * (w + 0.02)), Math.max(q * w, q * (w + 0.02)), 0.004, CURB); const A = P(q * (w + 0.02), OUT, 0.066), B = P(q * (w + 0.02), 0.55, 0.036), C = P(q * (w + 0.02), 0.55, -0.2), D = P(q * (w + 0.02), OUT, -0.2); k.quad(A, B, C, D, CURB).quad(D, C, B, A, CURB); }
	},
	/** Ліхтарі й деревця на тротуарах вулиць, які додав гравець. */
	alley(k, c, x, z, arms) {
		const s = this.sim; for (let d = 0; d < 4; d++) { if (arms.includes(d)) continue; const n = s.next(c, d); if (n >= 0 && s.civicAt(n)?.side === (d + 2 & 3)) continue; const u = x + DX[d] * 0.385, v = z + DZ[d] * 0.385, y = s.deck(u, v) + TOP;
			if ((x + z + d) & 1) k.cyl(0.05, 0.05, 0.02, '#8a5a34', u, y, v, 8).cyl(0.014, 0.011, 0.12, '#8a5a34', u, y, v, 6).ball(0.075, '#5fae46', u, y + 0.17, v).ball(0.05, '#7cc945', u + 0.02, y + 0.235, v + 0.01);
			else k.cyl(0.02, 0.012, 0.36, '#2f3a5c', u, y, v, 6).box(0.13 * Math.abs(DX[d]) + 0.02, 0.016, 0.13 * Math.abs(DZ[d]) + 0.02, '#2f3a5c', u - DX[d] * 0.05, y + 0.35, v - DZ[d] * 0.05).box(0.05, 0.02, 0.05, '#ffe9a0', u - DX[d] * 0.1, y + 0.33, v - DZ[d] * 0.1);
		}
	},
	/** Перемальовує вулиці навколо міста, коли воно змінилося. */
	repave(s) { if (this.dirty) for (const c of s.cells) for (let d = -1; d < 4; d++) { const e = d < 0 ? c : this.sim.next(c, d); if (e >= 0 && this.sim.road[e]) this.dirty.add((cz(e) / 16 | 0) * this.K + (cx(e) / 16 | 0)); } },

	// --- Перехожі ---------------------------------------------------------------------------
	/** Усі вулиці з тротуаром, що належать місту. */
	paths(s) { const own = new Set(); for (const c of s.cells) for (let d = -1; d < 4; d++) { const e = d < 0 ? c : this.sim.next(c, d); if (e >= 0 && this.walkway(e) === s.id) own.add(e); } return own; },
	/** Куди можна піти з рогу: [клітинка, ріг, напрямок переходу або -1]. */
	steps(c, q, own) {
		const arms = this.arms(c), out = [];
		for (const [d, near, far] of [[q, (q + 3) & 3, (q + 1) & 3], [(q + 1) & 3, (q + 1) & 3, (q + 3) & 3]]) {
			if (!arms.includes(d)) { out.push([c, near, -1]); continue; }
			if (arms.length > 2) out.push([c, near, d]); const n = this.sim.next(c, d); if (own.has(n)) out.push([n, far, -1]);
		}
		return out;
	},
	/** Чи порожньо біля переходу: пішоходи не виходять під колеса. */
	clearRoad(p, far) { const s = this.sim; for (const t of [...s.cars, ...s.units]) { if (!t.path || t.state === 'depot' || t.state === 'home') continue; const [x, z] = s.at(t.path, t.s); if (Math.hypot(x - p[0], z - p[1]) < far) return false; } return true; },
	nextStep(w, own) {
		const all = this.steps(w.c, w.q, own), go = all.filter(o => !(o[0] === w.pc && o[1] === w.pq)), l = go.length ? go : all; if (!l.length) return false; const o = l[Math.random() * l.length | 0];
		w.from = this.corner(w.c, w.q); w.pc = w.c; w.pq = w.q; [w.c, w.q, w.over] = o; w.to = this.corner(w.c, w.q); w.l = Math.max(0.05, Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1])); w.t = 0; w.wait = w.over >= 0 ? 0.01 : 0;
		w.zebra = w.over >= 0 ? [cx(w.c) + DX[w.over] * 0.375, cz(w.c) + DZ[w.over] * 0.375] : null; return true;
	},
	drawWalkers(dt, out) {
		const s = this.sim, busy = [];
		for (const q of s.sites) {
			if (q.kind !== 'town' || q.dead) continue; const near = Math.hypot(q.x - this.look.x, q.z - this.look.z) < this.dist * 1.3 + 8; if (!near) continue;
			let e = this.walkers.get(q.id); if (!e || e.rev !== this.walkRev) { const own = this.paths(q); e = { rev: this.walkRev, own, list: (e?.list || []).filter(w => own.has(w.pc) && this.steps(w.pc, w.pq, own).some(o => o[0] === w.c && o[1] === w.q && o[2] === w.over)) }; this.walkers.set(q.id, e); }
			if (!e.own.size) continue; const cells = [...e.own], want = Math.min(34, 3 + Math.round(q.houses * 0.7));
			while (e.list.length > want) e.list.pop();
			for (let i = e.list.length; i < want; i++) { const w = { c: cells[Math.random() * cells.length | 0], q: Math.random() * 4 | 0, pc: -1, pq: -1, color: SHIRTS[Math.random() * SHIRTS.length | 0], v: 0.15 + Math.random() * 0.12, a: Math.random() * 6, jx: (Math.random() - 0.5) * 0.07, jz: (Math.random() - 0.5) * 0.07 }; if (!this.nextStep(w, e.own)) break; if (w.over < 0) w.t = Math.random(); e.list.push(w); }
			for (const w of e.list) {
				if (w.wait) { w.wait += dt; if (this.clearRoad(w.zebra, w.wait > 6 ? 0.6 : 1.1)) w.wait = 0; }
				if (!w.wait) { w.t += dt * w.v * (w.over >= 0 ? 1.7 : 1) / w.l; if (w.over >= 0 && w.t < 0.85) busy.push(w.zebra); }
				if (w.t >= 1 && !this.nextStep(w, e.own)) { w.t = 1; continue; }
				const x = w.from[0] + (w.to[0] - w.from[0]) * w.t + w.jx, z = w.from[1] + (w.to[1] - w.from[1]) * w.t + w.jz, c = id(Math.round(x), Math.round(z)), low = w.over >= 0 && w.t > 0.14 && w.t < 0.86;
				out.push([[x, s.deck(x, z) + (low ? 0.062 : s.haltAt[c] && Math.max(Math.abs(x - cx(c)), Math.abs(z - cz(c))) < 0.38 ? 0.106 : TOP + 0.003), z], Math.atan2(w.to[0] - w.from[0], w.to[1] - w.from[1]), w.color, w.a, w.wait ? 0 : 1]);
			}
		}
		s.walk = busy;
	},
	// --- Зупинки ---------------------------------------------------------------------------
	/** Де на зупинці стоять люди: [x, y, z, поворот]. */
	places(st) {
		const s = this.sim, out = [];
		if (st.tracks) { for (const q of this.decks) if (q.st === st.id) for (let i = 0; i < q.l * 4; i++) { const lz = ((i * 0.618 + 0.2) % 1 - 0.5) * q.l * 0.88, lx = 0.285 + (i % 3) * (Math.abs(lz) > 0.7 ? 0.06 : 0.022); out.push([q.x + Math.cos(q.ry) * lx + Math.sin(q.ry) * lz, q.y + 0.152, q.z - Math.sin(q.ry) * lx + Math.cos(q.ry) * lz, q.ry - Math.PI / 2]); } return out; }
		if (st.air) { const ry = Math.atan2(DX[st.side], DZ[st.side]); const L = st.len || 6; for (let i = 0; i < 8 + L; i++) { const lx = 0.7 - L / 2 + ((i * 0.618 + 0.1) % 1) * (L - 2.4), lz = 0.72 - (i % 2) * 0.06; out.push([st.mid[0] + Math.cos(ry) * lx + Math.sin(ry) * lz, s.fieldY(st), st.mid[1] - Math.sin(ry) * lx + Math.cos(ry) * lz, ry + Math.PI]); } return out; }
		const c = st.cells[0], x = cx(c), z = cz(c), y = s.deck(x, z); if (st.port) { for (let i = 0; i < 8; i++) { const a = x - 0.3 + (i % 4) * 0.2, b = z - 0.3 + (i >> 2) * 0.6; out.push([a, y + 0.04, b, i]); } return out; }
		for (let i = 0; i < 12; i++) { const e = i % 2 ? 1 : -1, lx = e * (0.325 + (i % 3) * 0.02), lz = -0.32 + (i >> 1) * 0.125, ry = st.axis ? Math.PI / 2 : 0; out.push([x + Math.cos(ry) * lx + Math.sin(ry) * lz, y + 0.105, z - Math.sin(ry) * lx + Math.cos(ry) * lz, ry - e * Math.PI / 2]); } return out;
	},
	/** Раз на пів секунди рахує, скільки людей чекає на кожній зупинці з пасажирським рухом. */
	countCrowd() {
		const s = this.sim, use = new Map(); for (const t of s.fleet()) if (s.allow(t, 'pax')) for (const i of t.stops) use.set(i, true);
		const share = new Map(), list = []; for (const i of use.keys()) { const st = s.stop(i); if (!st) continue; const to = s.serves(st).filter(q => q.kind === 'town'); if (!to.length) continue; const twin = s.fleet().some(t => s.allow(t, 'pax') && t.stops.includes(i) && t.stops.some(k => k !== i && s.serves(s.stop(k)).some(q => q.kind === 'town' && !to.includes(q)))); if (!twin) continue; for (const q of to) share.set(q.id, (share.get(q.id) || 0) + 1); list.push([st, to]); }
		const seen = new Set(); for (const [st, to] of list) { seen.add(st.id); const n = to.reduce((k, q) => k + (q.stock.pax || 0) / share.get(q.id), 0), spots = this.places(st), old = this.crowd.get(st.id); this.crowd.set(st.id, { n: Math.min(spots.length, Math.ceil(n / 2.5 - 0.2)), shown: old ? old.shown : null, spots }); }
		for (const i of this.crowd.keys()) if (!seen.has(i)) this.crowd.delete(i);
	},
	/** Де двері транспорту: середина пасажирського вагона номер i. */
	door(t, i) { const e = this.trainMeshes.get(t.id), m = e && (e.cars[t.type === undefined && t.ship === undefined && t.plane === undefined ? i + 1 : 0] || e.cars[0]); return m && e.g.visible ? [m.position.x, m.position.y - 0.02, m.position.z] : null; },
	boarding() {
		const s = this.sim;
		for (const t of s.fleet()) {
			const n = t.cars.reduce((k, w) => k + (w.cargo === 'pax' ? w.n : 0), 0), had = this.was.get(t.id); this.was.set(t.id, { n, next: t.next, left: had?.left ?? n }); if (!had) continue;
			const st = s.stop(t.stops[t.next]); if (!st || Math.hypot(cx(st.cells[0]) - this.look.x, cz(st.cells[0]) - this.look.z) > this.dist + 8) { this.was.get(t.id).left = n; continue; }
			const spots = this.crowd.get(st.id)?.spots || this.places(st), now = this.was.get(t.id); if (!spots.length) continue;
			const near = d => spots.map(q => [Math.hypot(q[0] - d[0], q[2] - d[2]), q]).sort((a, b) => a[0] - b[0]).slice(0, 5)[Math.random() * Math.min(5, spots.length) | 0][1];
			if (had.n - n > 1 && t.state === 'load') { const k = Math.min(10, Math.ceil((had.n - n) / 3)); for (let i = 0; i < k; i++) { const d = this.door(t, i % t.cars.length); if (d) { const a = near(d); this.stroll(d, a, SHIRTS[Math.random() * SHIRTS.length | 0], i * 0.12); const s2 = s.serves(st).find(q => q.kind === 'town'); if (s2) { const l = Math.hypot(s2.x - a[0], s2.z - a[2]) || 1, far = Math.min(1.2, l); let u = a[0] + (s2.x - a[0]) / l * far, v = a[2] + (s2.z - a[2]) / l * far, y = s.ground(u, v) + 0.03; if (st.halt && !st.air && !st.port) { const c = st.cells[0], e = Math.random() < 0.5 ? -0.6 : 0.6, X = cx(c), Z = cz(c); u = st.axis ? X + e : X + Math.sign(a[0] - X) * 0.35; v = st.axis ? Z + Math.sign(a[2] - Z) * 0.35 : Z + e; y = s.deck(u, v) + TOP; } this.stroll(a, [u, y, v], this.movers[this.movers.length - 1]?.color || SHIRTS[0], i * 0.12 + this.movers[this.movers.length - 1].l / 0.55, 0.4); } } } now.left = n; }
			else if (n - now.left >= 2.5 && t.state === 'load') { const k = Math.min(3, Math.floor((n - now.left) / 2.5)); now.left += k * 2.5; const i = t.cars.findIndex(w => w.cargo === 'pax' && w.n > 0 && w.n < 9.99), d = this.door(t, Math.max(0, i)); if (d) for (let j = 0; j < k; j++) this.stroll(near(d), d, SHIRTS[Math.random() * SHIRTS.length | 0], j * 0.1); }
			if (n < now.left) now.left = n;
		}
	},

	/** Висота даху будинку в клітинці. */
	roofOf(s, c) { const m = this.homes.get(s.id)?.children[s.homes.indexOf(c)], g = m?.geometry; if (!g) return 0.5; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.max.y * m.scale.y; },
	// --- Спецмашини та виклики ------------------------------------------------------------------
	drawUnits(dt, out) {
		const s = this.sim, seen = new Set(), blink = Math.floor(this.time * 5) % 2;
		for (const u of s.units) {
			seen.add(u.id); let m = this.unitMesh.get(u.id);
			if (!m) { const [g, o] = this.model('unit:' + u.kind, () => rescue(u.kind)); m = new THREE.Mesh(g, toon); m.castShadow = m.receiveShadow = true; m.add(new THREE.Mesh(o, ink)); const lamp = this.lampGeo ||= new THREE.SphereGeometry(0.019, 8, 6), [y, z] = BEACON[u.kind]; lamp.keep = true; for (const e of [-1, 1]) { const b = new THREE.Mesh(lamp, new THREE.MeshBasicMaterial({ color: '#3f8fff' })); b.position.set(e * 0.035, y, z); m.add(b); } this.world.add(m); this.unitMesh.set(u.id, m); }
			m.visible = !!u.path; if (!m.visible) { m.userData.side = 0; continue; }
			const p = u.path, S = Math.min(u.s, p.len), [x, z] = s.at(p, S), [ax, az] = s.at(p, Math.min(p.len, S + 0.1)), [bx, bz] = s.at(p, Math.max(0, S - 0.1)), l = Math.hypot(ax - bx, az - bz) || 1, fx = (ax - bx) / l, fz = (az - bz) / l;
			const side = m.userData.side = (m.userData.side || 0) + ((u.state === 'work' ? 0.13 : 0) - (m.userData.side || 0)) * (1 - Math.exp(-3 * dt)), px = x - fz * side, pz = z + fx * side;
			this.seat(m, px, pz, ax - fz * side, az + fx * side, bx - fz * side, bz + fx * side); const y = m.position.y;
			const on = u.state === 'go' || u.state === 'work' || u.load; m.children[1].material.color.set(!on ? '#7f8bb5' : blink ? (u.kind === 'police' ? '#ff3b30' : '#ffffff') : '#2f6bff'); m.children[2].material.color.set(!on ? '#7f8bb5' : blink ? '#2f6bff' : u.kind === 'police' ? '#ff3b30' : '#ffffff');
			if (u.state !== 'work') continue; const q = s.calls.find(k => k.id === u.call); if (!q) continue; const hx = cx(q.cell), hz = cz(q.cell), d = Math.hypot(hx - px, hz - pz) || 1, k = u.t / CALLS[q.kind].work, tx = hx - (hx - px) / d * 0.36, tz = hz - (hz - pz) / d * 0.36, sx = px + (hx - px) / d * 0.13, sz = pz + (hz - pz) / d * 0.13;
			const put = (t, color, off = 0) => { const X = sx + (tx - sx) * t - (hz - pz) / d * off, Z = sz + (tz - sz) * t + (hx - px) / d * off; out.push([[X, s.ground(X, Z) + 0.03, Z], Math.atan2(k < 0.5 ? hx - px : px - hx, k < 0.5 ? hz - pz : pz - hz), color, u.id, 1]); };
			if (q.kind === 'fire') { put(0.25, UNIFORM.fire, 0.05); put(0.25, UNIFORM.fire, -0.05); m.userData.jet = (m.userData.jet || 0) - dt; if (m.userData.jet < 0 && this.smoke.length < 200) { m.userData.jet = 0.03; const h = s.ground(hx, hz) + this.roofOf(s.sites[q.site], q.cell) * 0.85, w = () => (Math.random() - 0.5) * 0.25; this.smoke.push({ jet: [[px, y + 0.2, pz], [hx + w(), h + w() * 0.5, hz + w()]], t: 0, a: 0, size: 0.03 }); } }
			else { const go = k < 0.35 ? k / 0.35 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; if (k < 0.35 || k > 0.6) { put(go, UNIFORM[u.kind], 0.035); if (k > 0.6 || u.kind === 'hospital') put(go, k > 0.6 ? (u.kind === 'police' ? UNIFORM.thief : '#8fd3ee') : UNIFORM.hospital, -0.035); } }
		}
		for (const [i, m] of this.unitMesh) if (!seen.has(i)) { this.world.remove(m); this.unitMesh.delete(i); }
		for (const q of s.calls) if (q.kind === 'fire') { // полум'я й дим; згасає, поки ллють воду
			const u = s.units.find(k => k.id === q.unit && k.state === 'work'), power = Math.min(1, q.age / 4) * (u ? Math.max(0, 1 - u.t / CALLS.fire.work) : 1); q.puff = undefined; this.flame = (this.flame || 0) - dt; if (this.flame > 0 || this.smoke.length > 190) continue; this.flame = 0.045;
			const top = this.roofOf(s.sites[q.site], q.cell), up = Math.random() < 0.55, e = Math.random() < 0.5 ? -1 : 1, k = (Math.random() - 0.5) * 0.5, f = Math.random() < 0.5, x = cx(q.cell) + (up ? k : f ? e * 0.33 : k), z = cz(q.cell) + (up ? (Math.random() - 0.5) * 0.45 : f ? k : e * 0.31), y = s.ground(cx(q.cell), cz(q.cell)); // на даху та з вікон
			if (Math.random() < power) this.smoke.push({ x, y: y + (up ? top * 0.95 : top * (0.3 + Math.random() * 0.5)), z, fire: true, size: 0.06 + 0.06 * power, t: 0, a: Math.random() * 6 }); if (Math.random() < 0.16) this.emit(x, y + top + 0.25, z, 0, 0.07);
		}
	},

	drawPeople(dt) {
		const s = this.sim, out = [], close = this.dist < 42; this.drawUnits(dt, out); this.drawRoadside(dt, out);
		if (this.time > this.crowdAt || this.crowdAt > this.time + 1) { this.crowdAt = this.time + 0.5; this.countCrowd(); }
		if (close) {
			this.drawWalkers(dt, out); this.boarding();
			for (const q of this.crowd.values()) for (let i = 0; i < q.n; i++) { const [x, y, z, ry] = q.spots[i]; out.push([[x, y, z], ry + Math.sin(this.time * 0.35 + i * 2.1) * 0.5, SHIRTS[(i * 7 + q.spots.length) % SHIRTS.length], i, 0]); }
			this.movers = this.movers.filter(m => (m.t += dt * m.speed / m.l) < 1);
			for (const m of this.movers) { if (m.t < 0) continue; const k = m.t; out.push([[m.from[0] + (m.to[0] - m.from[0]) * k, m.from[1] + (m.to[1] - m.from[1]) * k, m.from[2] + (m.to[2] - m.from[2]) * k], Math.atan2(m.to[0] - m.from[0], m.to[2] - m.from[2]), m.color, m.l * 9, 1]); }
		} else { this.movers = []; s.walk = []; }
		const n = Math.min(MAX, out.length), M = this.manM ||= new THREE.Matrix4(), E = this.manE ||= new THREE.Euler(0, 0, 0, 'YXZ'), K = this.manK ||= new THREE.Color();
		for (let i = 0; i < n; i++) { const [p, ry, color, a, walk] = out[i], w = walk ? Math.sin(this.time * 9 + a * 5) : 0; E.set(0, ry, w * 0.07); M.makeRotationFromEuler(E).setPosition(p[0], p[1] + Math.abs(w) * 0.007, p[2]); for (const m of this.folk) m.setMatrixAt(i, M); this.folk[0].setColorAt(i, K.set(color)); }
		for (const m of this.folk) { m.count = n; m.instanceMatrix.needsUpdate = true; } this.folk[0].instanceColor.needsUpdate = true;
	},
};

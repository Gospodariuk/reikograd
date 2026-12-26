// Берег за краєм мапи. Земля великого острова може дійти до самого краю: тут вона плавно сходить у море, а не обривається рівною лінією.
// Це лише вигляд: у правилах гри цих клітинок немає, тому й старі острови мають гарний берег. Методи додаються до класу View у кінці view.js.
import * as THREE from 'three';
import { N } from './sim.js';
import { Kit, ground } from './models.js';

export const RIM = 16; // на скільки клітинок за край сягають берег і мілина
const PART = 32, LOW = -1.3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dice = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
function wave(x, z) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (dice(i, j) * (1 - a) + dice(i + 1, j) * a) * (1 - b) + (dice(i, j + 1) * (1 - a) + dice(i + 1, j + 1) * a) * b; }

export const shoreMethods = {
	/** Висота землі в точці, зокрема й за краєм мапи. */
	shore(x, z) {
		const X = clamp(x, 0, N - 1), Z = clamp(z, 0, N - 1), out = Math.hypot(x - X, z - Z), h = this.sim.ground(X, Z); if (!out) return h;
		const bumps = wave(x / 3.1 + 7, z / 3.1) * 0.65 + wave(x / 1.3, z / 1.3 + 40) * 0.35; return Math.max(-2, h - out * Math.min(1, out / 3.5) * (0.1 + bumps * 0.42) * (1 + Math.max(0, h) * 0.8) - Math.max(0, out - 7) * 0.22);
	},
	/** Готує частини берега; на великих островах вони з'являються, коли камера поруч. */
	shores() {
		this.banks = []; for (let z = -RIM; z < N + RIM; z += PART) for (let x = -RIM; x < N + RIM; x += PART) if (x < 0 || z < 0 || x + PART > N - 1 || z + PART > N - 1) this.banks.push({ x, z, made: false }); if (!this.big) for (const b of this.banks) this.bank(b);
	},
	nearShores() { const R = this.reach() + PART; for (const b of this.banks) { const close = Math.hypot(b.x + PART / 2 - this.look.x, b.z + PART / 2 - this.look.z) < R; if (close && !b.made) this.bank(b); if (b.mesh) b.mesh.visible = close; } },
	bank(b) {
		b.made = true; const k = new Kit(), at = (x, z) => [x, this.shore(x, z), z], paint = (h, r) => (h < 0.24 ? (h < -0.7 ? '#4fb3b0' : '#f7e3a1') : h > 2.7 ? (r < 0.5 ? '#b8a58f' : '#a8957f') : ['#86d24e', '#7cc945', '#93d957', '#8bd04a'][r * 4 | 0]); let any = false;
		const x1 = Math.min(b.x + PART, N - 1 + RIM), z1 = Math.min(b.z + PART, N - 1 + RIM), s = 0.5;
		for (let z = b.z; z < z1; z += s) for (let x = b.x; x < x1; x += s) {
			if (x >= 0 && z >= 0 && x < N - 1 && z < N - 1) continue; const p = at(x, z), q = at(x + s, z), r = at(x + s, z + s), t = at(x, z + s); if (Math.max(p[1], q[1], r[1], t[1]) < LOW) continue; any = true;
			for (const [e, f, g] of [[p, t, q], [q, t, r]]) k.tri(e, f, g, paint((e[1] + f[1] + g[1]) / 3, dice(x * 3 + e[0], z)));
		}
		if (!any) return; const m = b.mesh = new THREE.Mesh(k.geo(), ground); m.receiveShadow = true; this.world.add(m);
	},
	/** Глибини для моря: мапа разом із берегом за краєм. */
	depths() {
		const W = N + RIM * 2, d = new Uint8Array(W * W); for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { const X = x - RIM, Z = z - RIM, inside = X >= 0 && Z >= 0 && X < N && Z < N; if (!inside || X === N - 1 || Z === N - 1) d[z * W + x] = this.deep(this.shore(X, Z)); else d[z * W + x] = this.deep(this.sim.H[Z * N + X]); } return d;
	},
	deep: h => clamp((h + 2) / 4 * 255, 0, 255),
	depthAt: c => (Math.floor(c / N) + RIM) * (N + RIM * 2) + c % N + RIM,
};

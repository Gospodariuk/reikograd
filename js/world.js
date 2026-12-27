// Великі острови (від 100 на 100): рельєф із материками й озерами, стартовий район з усіма заводами та містечка довкола.
// Методи додаються до класу Sim у кінці sim.js. Звичайні розміри s, m, l будує lay() у sim.js.
import { N, DX, DZ, DECK, SITES, id, cx, cz, random, noise } from './sim.js';
import { Exact } from './exact.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** Стартовий район: вид, біля якого за номером об'єкта (-1 середина), найближче й найдальше. */
export const HOME = [['coalmine', -1, 0, 16], ['power', 0, 10, 17], ['town', 1, 8, 18], ['town', 2, 12, 22], ['farm', 2, 9, 20], ['bakery', 4, 9, 18], ['lumber', 3, 9, 22], ['sawmill', 6, 9, 18], ['town', 2, 14, 30], ['ironmine', 3, 10, 26], ['steelworks', 9, 9, 20], ['toyfactory', 10, 9, 22]];
export const FRESH = [['furniture', 7, 9, 20], ['oilwell', 8, 10, 26], ['refinery', 13, 9, 20], ['coppermine', 11, 9, 28], ['cableworks', 15, 9, 20], ['bauxite', 14, 9, 30], ['smelter', 17, 9, 20], ['techworks', 18, 9, 24]];
/** Що стоїть разом навколо інших міст: сировина поруч зі своїм заводом. */
const CLUSTERS = [['coalmine', 'power'], ['lumber', 'sawmill'], ['farm', 'bakery'], ['ironmine', 'coalmine', 'steelworks'], ['lumber', 'sawmill', 'toyfactory'], ['farm', 'bakery', 'coalmine']];
const MODERN = [['oilwell', 'refinery'], ['coppermine', 'cableworks'], ['bauxite', 'smelter'], ['lumber', 'sawmill', 'furniture'], ['oilwell', 'refinery', 'power'], ['smelter', 'techworks']];
const STEMS = 'Верб Сон Лип Яблун Зор Калин Озер Дуб Вишн Клен Берез Мед Соснов Річк Журавл Лелек Сокол Орл Лис Бобр Терн Малин Грушк Горіх'.split(' ');
const ENDS = [['івка', 0], ['ичі', 1], ['инці', 1], ['ове', 2], ['ськ', 3], ['енки', 1]], FORE = [['Нова', 'Нові', 'Нове', 'Новий'], ['Стара', 'Старі', 'Старе', 'Старий'], ['Велика', 'Великі', 'Велике', 'Великий'], ['Мала', 'Малі', 'Мале', 'Малий']];
/** Назва міста за номером: спершу прості, потім «Нова Липівка». */
export function townName(i) {
	const n = STEMS.length * ENDS.length, k = i % n, [end, kind] = ENDS[(k + (k / STEMS.length | 0)) % ENDS.length], name = STEMS[k * 7 % STEMS.length] + end, more = i / n | 0;
	return more ? `${FORE[(more - 1) % 4][kind]} ${name}${more > 4 ? ' ' + (1 + (more - 1) / 4 | 0) : ''}` : name;
}
let base = null; // останній збудований великий острів: щоб завантаження й спільна гра не будували його наново

export const worldMethods = {
	generateWide() {
		const key = [this.seed, this.opts.size, this.opts.towns, this.opts.sites, this.opts.land, this.modern, this.varied, this.opts.works === 'l'].join();
		if (base?.key === key) {
			this.H = base.H.slice(); this.H0 = base.H; this.tree = base.tree.slice(); this.tree0 = base.tree; this.lane0 = base.lane; this.crater = base.crater; this.sites = JSON.parse(base.sites);
			for (const s of this.sites) for (const c of s.cells) this.siteAt[c] = s.id; for (const [c, v] of base.lane) { this.road[c] = v & 15; this.roadKind[c] = v >> 4; } return;
		}
		base = null; this.H = new Float32Array(N * N); this.tree = new Uint8Array(N * N); this.layWide(this.seed); this.H0 = this.H.slice(); this.tree0 = this.tree.slice(); this.lane0 = new Map();
		for (const s of this.sites) if (s.kind === 'town') for (const c of s.cells) if (this.road[c]) this.lane0.set(c, this.road[c] | this.roadKind[c] << 4);
		for (const s of this.sites) for (const c in SITES[s.kind].make) s.stock[c] = Math.round(this.capacity(s) / 2); // доки поруч немає станції, об'єкт чекає з повним складом і нічого не рахує
		base = { key, H: this.H0, tree: this.tree0, lane: this.lane0, crater: this.crater, sites: JSON.stringify(this.sites) };
	},
	/** Плавне поле, пораховане через кожні вісім клітинок: для материків і гірських країв більшого не треба. */
	broad(f, size) { const n = (N >> 3) + 3, a = new Float32Array(n * n); for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) a[z * n + x] = f(x * 8 / size, z * 8 / size) - 0.5; return (x, z) => { const i = x >> 3, j = z >> 3, u = (x & 7) / 8, v = (z & 7) / 8, k = j * n + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + n] * (1 - u) + a[k + n + 1] * u) * v; }; },
	relief(seed) {
		const n1 = noise(seed), n2 = noise(seed + 101), H = this.H, land = this.opts.land, bays = this.broad(noise(seed + 404), 58), coast = this.broad(noise(seed + 505), Math.max(60, N / 5)), high = this.broad(noise(seed + 606), 90);
		this.crater = null; if (land === 'volcano') { const q = random(seed + 303), far = N * 0.1; this.crater = { x: Math.round(N / 2 + (q() - 0.5) * far), z: Math.round(N / 2 + (q() - 0.5) * far), r: Math.min(N * 0.17, 28) }; }
		const hill = { m: 2.2, flat: 0.5, peaks: 2.4, lakes: 1, isles: 1.2, volcano: 1 }[land], lift = { m: 0.03, flat: 0.1, peaks: 0.06, lakes: 0.1, isles: 0.09, volcano: 0.04 }[land], q = this.crater;
		for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
			const u = (x - N / 2 + 0.5) / (N / 2), v = (z - N / 2 + 0.5) / (N / 2), r = Math.sqrt(u * u + v * v), edge = r > 0.6 ? (r - 0.6) * 2.3 : 0, inland = clamp((0.88 - r) * 4, 0, 1);
			let n = edge > 1.3 ? -1 : n1(x / 13, z / 13) - 0.33 - edge * edge * 0.6 + lift * inland + bays(x, z) * 0.42 + coast(x, z) * 0.3, more = 0;
			if (land === 'lakes') n -= clamp((n2(x / 6.5, z / 6.5) - 0.57) * 9, 0, 1) * 0.5 * inland; else if (land === 'isles') n -= clamp((0.05 - Math.abs(n2(x / 17, z / 17) - 0.5)) * 30, 0, 1) * 0.55;
			else if ((land === 'm' || land === 'peaks') && n > 0) { const wild = clamp((high(x, z) + (land === 'peaks' ? 0.12 : -0.05)) * 9, 0, 1); if (wild) { const m = clamp((n2(x / 10, z / 10) - (land === 'peaks' ? 0.5 : 0.56)) * 5, 0, 1) * wild * inland; more = m * m * (land === 'peaks' ? 5 : 3.6); } }
			if (q) { const d = Math.sqrt((x - q.x) * (x - q.x) + (z - q.z) * (z - q.z)) / q.r; if (d < 1.25) { n = Math.max(n, 0.17 * clamp((1.25 - d) * 4, 0, 1)); if (d < 1) { const c = 1 - Math.max(d, 0.16); more = 7 * c * Math.sqrt(c * Math.sqrt(c * c * c)) - Math.max(0, 0.16 - d) * 9; } } }
			H[z * N + x] = n > 0 ? 0.32 + Math.pow(n, 1.4) * hill + more * clamp(n * 6, 0, 1) : Math.max(-1.9, n * 7 - 0.12);
		}
	},
	layWide(seed) {
		this.relief(seed); const rnd = random(seed + 77), count = {}, H = this.H;
		const level = (x, z, size, R, tol) => { let min = 9, max = -9, sum = 0, k = 0; for (let b = -R; b < size + R; b++) for (let a = -R; a < size + R; a++) { const h = H[(z + b) * N + x + a]; if (h < 0.3) return -1; if (h < min) min = h; if (h > max) max = h; sum += h; k++; } return max - min > tol ? -1 : sum / k; };
		const free = (x, z, size, r) => { for (let b = -r; b < size + r; b++) for (let a = -r; a < size + r; a++) { const u = x + a, v = z + b; if (u >= 0 && v >= 0 && u < N && v < N && this.siteAt[v * N + u] >= 0) return false; } return true; };
		const put = (kind, x0, z0, lo, hi, tries = 90) => {
			const size = this.plotOf(kind), R = kind === 'town' ? 3 : 2;
			for (let i = 0; i < tries; i++) {
				const a = rnd() * 6.283, d = (lo + (hi - lo) * rnd()) * (1 + i / tries * 0.5), x = Math.round(x0 + Exact.cos(a) * d), z = Math.round(z0 + Exact.sin(a) * d); if (x < 7 || z < 7 || x > N - 8 - size || z > N - 8 - size) continue;
				const avg = level(x, z, size, R, 0.45 + i / tries * 0.7); if (avg < 0 || !free(x, z, size, kind === 'town' ? 6 : 4)) continue;
				count[kind] = (count[kind] || 0) + 1; const s = this.found(kind, x, z, avg, R, rnd, count[kind] - 1); if (kind === 'town' && !this.varied) s.name = townName(count.town - 1); return s;
			}
			return null;
		};
		const home = this.modern ? [...HOME, ...FRESH] : HOME;
		for (let i = 0; i < 24; i++) { // шукаємо місце, де стартовий район поміститься весь і ніхто не замкнений горами
			for (const s of this.sites) for (const c of s.cells) { this.siteAt[c] = -1; this.road[c] = this.roadKind[c] = 0; } this.sites = []; for (const k in count) delete count[k];
			const far = i ? N * 0.07 + N * 0.012 * i : 0, x = N / 2 + (rnd() - 0.5) * 2 * far, z = N / 2 + (rnd() - 0.5) * 2 * far, list = [];
			for (const [kind, near, lo, hi] of home) { const b = list[near] || { x, z }, s = put(kind, b.x, b.z, lo, i > 18 ? hi * 2.5 : hi, i > 18 ? 900 : 260); if (!s && i < 23) break; list.push(s || b); }
			if (this.sites.length === home.length && (i > 20 || this.linked(this.sites))) break;
		}
		const want = Math.min(N * N / 520, 6000) * { s: 0.6, m: 1, l: 1.5 }[this.opts.sites] + home.length * 0.5, sets = this.modern ? [...CLUSTERS, ...MODERN] : CLUSTERS;
		for (let i = 0, k = 0; i < want * 5 && this.sites.length < want; i++) {
			const x = 10 + (rnd() * (N - 20)) | 0, z = 10 + (rnd() * (N - 20)) | 0; if (H[z * N + x] < 0.3 || !free(x, z, 1, 11)) continue; const t = put('town', x, z, 0, 5, 14); if (!t) continue;
			let from = t; for (const kind of sets[k++ % sets.length]) from = put(kind, from.x, from.z, 9, 19, 30) || from;
		}
		const n3 = noise(seed + 202), woods = this.broad(noise(seed + 707), 44), tree = this.tree;
		for (let c = 0, z = 0; z < N; z++) for (let x = 0; x < N; x++, c++) {
			const h = H[c]; if (h <= 0.3 || h >= 2.7 || this.siteAt[c] >= 0) continue; const w = woods(x, z) * 0.45, d = w < -0.13 ? 0 : n3(x / 7, z / 7) + w; if (d > 0.55 && rnd() < 0.8) tree[c] = 1 + ((d - 0.5) * 9 | 0) % 3; else if (h < 2.4 && rnd() < 0.03) tree[c] = 1;
		}
		for (const s of this.sites) if (s.kind === 'lumber') for (let b = -4; b < 6; b++) for (let a = -4; a < 6; a++) { const c = id(s.x + a, s.z + b); if (H[c] > 0.3 && H[c] < 2.7 && this.siteAt[c] < 0 && !tree[c] && rnd() < 0.6) tree[c] = 1 + (rnd() * 3 | 0); }
	},
	/** Чи можна з'єднати ці об'єкти коліями й мостами, не далеко відходячи від них. */
	linked(list) {
		const x0 = Math.max(2, Math.min(...list.map(s => s.x)) - 8), x1 = Math.min(N - 3, Math.max(...list.map(s => s.x)) + 10), z0 = Math.max(2, Math.min(...list.map(s => s.z)) - 8), z1 = Math.min(N - 3, Math.max(...list.map(s => s.z)) + 10);
		const seen = new Set([list[0].cells[0]]), todo = [...seen], h = c => Math.max(DECK, this.H[c]);
		for (let i = 0; i < todo.length; i++) { const c = todo[i], x = cx(c), z = cz(c); for (let d = 0; d < 4; d++) { const u = x + DX[d], v = z + DZ[d], e = id(u, v); if (u >= x0 && u <= x1 && v >= z0 && v <= z1 && !seen.has(e) && Math.abs(h(c) - h(e)) <= 0.45) { seen.add(e); todo.push(e); } } }
		return list.every(s => seen.has(s.cells[0]));
	},
	/** Раз на секунду: об'єкти, біля яких з'явилася станція, прокидаються й починають працювати. */
	stir(dt) { if (!this.vast || Math.floor(this.time) === Math.floor(this.time - dt)) return; for (const st of [...this.stations, ...this.halts]) for (const s of this.serves(st)) s.live = true; },
	/** Чи рахувати цей об'єкт: на великому острові далекі міста й заводи сплять. */
	asleep(s) { return this.vast && !s.live; },
};

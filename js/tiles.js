// Великий острів на екрані: земля, дерева, міста й заводи є лише довкола камери, далеке ховає серпанок.
// Методи додаються до класу View у кінці view.js. Один шматок (tile) це CH на CH клітинок.
import * as THREE from 'three';
import { N, id, random } from './sim.js';
import { Kit, leaf, leafInk, leafShade, roof, ink, shell, trees } from './models.js';

const CH = 16, FINE = 72, CAPS = [14000, 14000, 7000, 1500]; // FINE: далі земля з більших трикутників; CAPS: найбільше дерев кожного виду й каменів на екрані
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const tileMethods = {
	tileOf(x, z) { return (z / CH | 0) * this.K + (x / CH | 0); },
	openTiles() {
		this.live = new Map(); this.queue = []; this.tileKey = ''; this.grovesOn = ''; this.groveRev = 0; this.fresh = true; this.siteIn = new Map();
		for (const s of this.sim.sites) { const q = this.tileOf(s.x, s.z), l = this.siteIn.get(q); if (l) l.push(s); else this.siteIn.set(q, [s]); }
		const make = (geo, look, outline, line, cap) => {
			const a = new THREE.InstancedMesh(geo, look, cap), b = new THREE.InstancedMesh(shell(geo, outline), line, cap); b.instanceMatrix = a.instanceMatrix; a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
			a.castShadow = a.receiveShadow = true; for (const m of [a, b]) { m.frustumCulled = false; m.count = 0; this.world.add(m); } return [a, b];
		};
		this.groveMesh = trees().map((g, i) => { const [a, b] = make(g, leaf, 0.014, leafInk, CAPS[i]); a.customDepthMaterial = leafShade; b.geometry.setAttribute('crown', g.attributes.crown); return [a, b]; });
		this.groveMesh.push(make(new Kit().ball(1, '#c9c2b6', 0, 0.3, 0, 0).geo(), roof, 0.1, ink, CAPS[3]));
		this.treeAt = { get: c => this.live.get((c / N / CH | 0) * this.K + (c % N / CH | 0))?.cells.get(c) }; this.stoneAt = new Map();
	},
	/** Дерева й камені одного шматка: готові матриці для відеокарти. */
	grove(q) {
		const e = this.live.get(q); if (!e) return; const s = this.sim, x0 = (q % this.K) * CH, z0 = (q / this.K | 0) * CH, out = [[], [], [], []]; e.cells = new Map();
		const put = (kind, x, y, z, r, k) => { const c = Math.cos(r) * k, t = Math.sin(r) * k; out[kind].push(c, 0, -t, 0, 0, k, 0, 0, t, 0, c, 0, x, y, z, 1); };
		for (let z = z0; z < Math.min(N, z0 + CH); z++) for (let x = x0; x < Math.min(N, x0 + CH); x++) {
			const c = id(x, z), n = s.tree[c]; if (!n || s.siteAt[c] >= 0) continue; const rnd = random(s.seed * 31 + c), own = [];
			for (let i = 0; i < n; i++) {
				const u = x + (rnd() - 0.5) * 0.85, v = z + (rnd() - 0.5) * 0.85, h = s.ground(u, v), kind = h > 1.3 ? 1 : (Math.sin(x * 0.4) + Math.cos(z * 0.37) + rnd() * 0.8 > 0.5 ? 0 : rnd() < 0.7 ? 1 : 2), r = rnd() * 6, k = 0.75 + rnd() * 0.55;
				own.push([kind, 0, u, v, r, k]); put(kind, u, h - 0.02, v, r, k);
			}
			e.cells.set(c, own);
		}
		const rnd = random(s.seed + 9 + q * 7); for (let i = 0; i < 3; i++) { const x = Math.min(N - 2, x0 + 1 + rnd() * (CH - 1)), z = Math.min(N - 2, z0 + 1 + rnd() * (CH - 1)), r = rnd() * 6, k = 0.05 + rnd() * 0.1, h = s.ground(x, z), c = id(Math.round(x), Math.round(z)); if (h > 0.05 && !s.busy(c) && !s.touched(c)) put(3, x, h, z, r, k); }
		e.mats = out.map(l => new Float32Array(l)); this.groveRev++;
	},
	regrove(cells) { const all = new Set(cells.map(c => (c / N / CH | 0) * this.K + (c % N / CH | 0))); for (const q of all) this.grove(q); },
	loadTile(q, step) {
		const old = this.live.get(q); if (old) { old.step = step; this.soilChunk(q, step); return; }
		this.live.set(q, { step, cells: new Map(), mats: null }); this.soilChunk(q, step); this.buildChunk(q); this.grove(q); for (const s of this.siteIn.get(q) || []) if (!s.dead && !s.veil) this.building(s);
	},
	dropTile(q) {
		this.live.delete(q); this.groveRev++; for (const l of [this.soils, this.chunks]) if (l[q]) { this.world.remove(l[q]); l[q].geometry.dispose(); delete l[q]; }
		for (const s of this.siteIn.get(q) || []) {
			for (const map of [this.siteMesh, this.addons, this.homes]) { const m = map.get(s.id); if (!m) continue; this.world.remove(m); m.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); map.delete(s.id); }
			this.spins = this.spins.filter(o => o.s !== s); this.vents = this.vents.filter(o => o.s !== s);
		}
	},
	/** Скільки клітинок довкола погляду показувати. */
	reach() { return this.cab ? 90 : clamp(this.dist * 1.7 + 38, 60, Math.max(this.fast ? 110 : this.gfx?.far === 2 ? 270 : 190, this.dist * (this.fast ? 1.25 : this.gfx?.far === 2 ? 2 : 1.6))); },
	/** Щокадру: довантажує шматки поруч, прибирає далекі, збирає видимі дерева. */
	stream() {
		const R = this.reach(), K = this.K, x0 = Math.floor(this.look.x / CH), z0 = Math.floor(this.look.z / CH), key = `${x0},${z0},${Math.round(R / 10)}`, near = this.dist + R * 0.22, far = this.dist * 0.8 + R * 0.88;
		this.scene.fog.near = near; this.scene.fog.far = far; this.sea.uniforms.fog.value.set(near, far); for (const m of this.sheets) m.position.set(this.look.x, m.position.y, this.look.z);
		const away = q => Math.hypot((q % K + 0.5) * CH - this.look.x, ((q / K | 0) + 0.5) * CH - this.look.z);
		if (key !== this.tileKey) {
			this.tileKey = key; const n = Math.ceil(R / CH), want = []; for (const q of [...this.live.keys()]) if (away(q) > R + 26) this.dropTile(q);
			for (let z = Math.max(0, z0 - n); z <= Math.min(K - 1, z0 + n); z++) for (let x = Math.max(0, x0 - n); x <= Math.min(K - 1, x0 + n); x++) { const q = z * K + x, d = away(q), e = this.live.get(q); if (d <= R + 10 && (!e || (e.step > 1 && d < FINE - 8))) want.push([d, q]); }
			this.queue = want.sort((a, b) => b[0] - a[0]);
		}
		const t0 = performance.now(); while (this.queue.length) { const [d, q] = this.queue[this.queue.length - 1]; if (!(this.fresh && d < 50) && performance.now() - t0 > 6) break; this.queue.pop(); this.loadTile(q, d < FINE ? 1 : 2); } this.fresh = false;
		this.cam.updateMatrixWorld(); const f = this.frustum ||= new THREE.Frustum(), m = this.mat4 ||= new THREE.Matrix4(), ball = this.ball ||= new THREE.Sphere(new THREE.Vector3(), 17); f.setFromProjectionMatrix(m.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse));
		const seen = []; for (const q of this.live.keys()) { ball.center.set((q % K + 0.5) * CH, 0.8, ((q / K | 0) + 0.5) * CH); if (f.intersectsSphere(ball)) seen.push(q); }
		const plain = this.dist > 66, now = `${this.groveRev}${plain}:${seen}`; if (now === this.grovesOn) return; this.grovesOn = now; // здалеку контур дерев не видно, то й не малюємо
		 seen.sort((a, b) => away(a) - away(b)); // коли дерев забагато, пропускаємо найдальші
		this.groveMesh.forEach(([a, b], i) => { let n = 0; for (const q of seen) { const l = this.live.get(q).mats?.[i]; if (!l?.length) continue; if (n + l.length / 16 > CAPS[i]) break; a.instanceMatrix.array.set(l, n * 16); n += l.length / 16; } a.count = n; b.count = plain ? 0 : n; a.instanceMatrix.clearUpdateRanges(); if (n) a.instanceMatrix.addUpdateRange(0, n * 16); a.instanceMatrix.needsUpdate = true; });
	},
};

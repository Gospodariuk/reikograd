// Тривимірна сцена: показує стан Sim і нічого в ньому не змінює.
import * as THREE from 'three';
import { N, SITES, MONTH, DX, DZ, DECK, WAGON_CAP, opp, id, cx, cz, mid, trackPoint, carOffset, pushOffset, random, bend, bitsOf, opp8, railPoint } from './sim.js';
import { POLES } from './grid.js';
import { base, loading, annex, compact, outskirts, frame } from './plots.js';
import { trades, midOf, longOf } from './gates.js';
import { pylon } from './pylons.js';
import { Kit, toon, ground, leaf, leafInk, leafShade, roof, season, both, ink, shell, solid, trees, shed, depot, lightPole, loco, wagon, car, boat, ship, plane, propeller, PROPS } from './models.js';

import { peopleMethods } from './people.js';
import { ghostMethods, cityHouse } from './ghost.js';
import { homesOf, styleOf, tallOf } from './homes.js';
import { tileMethods } from './tiles.js';
import { chainMethods } from './chains.js';
import { lightMethods } from './light.js';
import { RIM, shoreMethods } from './shore.js';

const WIRE = 0.565; // висота дроту над колією: якраз над струмоприймачем електровоза
const DIR = (a, b) => DX.findIndex((x, i) => x === a && DZ[i] === b); // номер напрямку
const SMOKY = new Set([0, 1, 3, 5, 6, 12, 13, 14, 15, 17, 18, 19]), STEAM = m => m === 0 || m === 12 || m === 13; // паровоз і тепловози димлять
const CH = 16, SKY = '#a9e2f5', HALF = Math.PI / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class View {
	constructor(canvas) {
		this.canvas = canvas;
		const r = this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
		r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
		this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(SKY); this.scene.fog = new THREE.Fog(SKY, 60, 150);
		this.cam = new THREE.PerspectiveCamera(38, 1, 0.05, 700);
		this.hemi = new THREE.HemisphereLight('#e8f6ff', '#b7d38a', 1.55); this.scene.add(this.hemi);
		this.mood = { season: true, weather: true }; this.wet = 0; this.wetKind = 'rain'; this.precipitation();
		const sun = this.sun = new THREE.DirectionalLight('#fff0d0', 2.5);
		sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
		this.scene.add(sun, sun.target); this.hour = null; this.offset = new THREE.Vector3(-18, 34, 14); this.forced = {}; // forced: пора року й погода, вибрані у фоторежимі
		this.look = new THREE.Vector3(N / 2, 0, N / 2); this.goal = this.look.clone();
		this.dist = this.distGoal = 30; this.yaw = this.yawGoal = 0.6; this.pitch = this.pitchGoal = 0.86;
		this.follow = null; this.cab = false; this.time = 0;
		this.kinds = {}; this.world = null; this.fast = true;
		const puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshToonMaterial({ gradientMap: toon.gradientMap }), 260);
		puff.frustumCulled = false; puff.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.puffs = puff; this.smoke = [];
		for (let i = 0; i < 260; i++) puff.setColorAt(i, new THREE.Color('#ffffff'));
		this.scene.add(puff);
		const tile = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.9).rotateX(-HALF), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false }), 400);
		tile.count = 0; tile.frustumCulled = false; tile.renderOrder = 3; this.tiles = tile; this.scene.add(tile);
	}
	// --- Пори року й погода: лише вигляд, на правила не впливають --------------------------
	precipitation() {
		const rnd = random(77), make = (n, snow) => {
			const p = [], e = []; for (let i = 0; i < n; i++) { const a = [rnd(), rnd(), rnd()]; p.push(...a); e.push(0); if (!snow) { p.push(...a); e.push(1); } }
			const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tail', new THREE.Float32BufferAttribute(e, 1));
			const m = new THREE.ShaderMaterial({
				transparent: true, depthWrite: false, uniforms: { mid: { value: new THREE.Vector3() }, box: { value: 20 }, time: { value: 0 }, power: { value: 0 }, dot: { value: 3 } },
				vertexShader: `attribute float tail; uniform vec3 mid; uniform float box, time, dot; varying float a;
					void main(){ vec3 s = position; ${snow ? 's += vec3(sin(time*.5 + position.x*40.)*.02, -time*.085*(.7 + position.z*.6), cos(time*.4 + position.y*40.)*.02);' : 's += vec3(-time*.12, -time*(1.15 + position.x*.3), 0.);'}
					vec3 f = fract(s - mid/box) - .5; a = smoothstep(.5, .36, max(abs(f.x), abs(f.z))) * smoothstep(.5, .4, abs(f.y));
					vec3 w = mid + f*box; ${snow ? '' : 'w += tail*vec3(.0032, .03, 0.)*box;'} gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); gl_PointSize = dot*(.6 + position.x*.8); }`,
				fragmentShader: `uniform float power; varying float a; void main(){ ${snow ? 'if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vec4(1., 1., 1., a*power*.85);' : 'gl_FragColor = vec4(.8, .91, 1., a*power*.34);'} }`,
			});
			const o = snow ? new THREE.Points(g, m) : new THREE.LineSegments(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 6; this.scene.add(o); return o;
		};
		this.rain = make(650, false); this.snow = make(550, true);
	}
	/** Погода місяця: раз на кілька місяців іде дощ або сніг, завжди однаково для того самого острова. */
	weatherAt(t) { const m = t / MONTH, i = Math.floor(m), f = m - i, wet = random(this.sim.seed * 31 + i * 101)() < 0.3; return wet ? clamp(Math.min(f, 1 - f) * 6, 0, 1) : 0; }
	atmosphere(dt) {
		const m = this.forced.month ?? (this.sim.time / MONTH) % 12, near = c => { const d = Math.abs(m - c); return clamp(2 - Math.min(d, 12 - d), 0, 1); }, on = this.mood.season || this.forced.month !== undefined ? 1 : 0, k = 1 - Math.exp(-2.5 * dt);
		const bare = m < 2 ? 1 : m < 3.4 ? 1 - (m - 2) / 1.4 : clamp((m - 9.7) / 1.5, 0, 1); // листя опадає в жовтні й листопаді, росте в березні
		const aim = { snow: near(0.5) * on, spring: near(3.5) * on, autumn: near(9.5) * on, bare: bare * on };
		for (const s in aim) season[s].value += ((this.calm ? aim[s] : aim[s]) - season[s].value) * (this.calm ? k : 1); this.calm = true;
		const cold = season.snow.value, wet = this.forced.wet ?? (this.mood.weather ? this.weatherAt(this.sim.time) : 0);
		if (this.wet < 0.03 || this.forced.wet) this.wetKind = on && (m >= 11 || m < 2) ? 'snow' : 'rain';
		this.wet += (wet - this.wet) * k;
		const span = this.cab ? 9 : clamp(this.dist * 1.25, 8, 70);
		for (const [o, kind] of [[this.rain, 'rain'], [this.snow, 'snow']]) {
			const u = o.material.uniforms, p = this.wetKind === kind ? this.wet : 0; o.visible = p > 0.02; if (!o.visible) continue;
			u.power.value = p; u.time.value = this.time; u.box.value = span; u.mid.value.set(this.look.x, this.look.y + span * 0.22, this.look.z); u.dot.value = 4.2 * this.gl.getPixelRatio();
			o.geometry.setDrawRange(0, (kind === 'rain' ? 1300 : 550) * (this.fast ? 0.5 : 1));
		}
		const c = this.scene.background.set(SKY).lerp(this.grey ||= new THREE.Color('#a9c3d2'), this.wet * 0.7).lerp(this.frost ||= new THREE.Color('#cfe6f2'), cold * 0.5);
		this.scene.fog.color.copy(c); this.sea.uniforms.sky.value.copy(c); this.sun.intensity = 2.5 - this.wet * 0.55 - cold * 0.25; this.hemi.intensity = 1.55 + this.wet * 0.1;
		this.sun.color.set('#fff0d0').lerp(this.pale ||= new THREE.Color('#f2f4ff'), cold * 0.7); this.daylight(dt, c); this.scene.fog.color.copy(c); this.sea.uniforms.sky.value.copy(c);
	}

	// --- Світ -------------------------------------------------------------------------
	setSim(sim) {
		this.sim = sim; this.calm = false; sim.wake(); this.big = sim.vast; this.K = Math.ceil(N / CH); this.scene.fog.near = 60 * N / 64; this.scene.fog.far = 150 * N / 64; this.lines = null; this.follow = null; this.cab = false; this.ghost(null);
		if (this.world) { this.scene.remove(this.world); this.world.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
		this.world = new THREE.Group(); this.scene.add(this.world);
		this.soils = []; this.siteMesh = new Map(); this.fronts = new Map(); this.chunks = []; this.spins = []; this.vents = []; this.trainMeshes = new Map(); this.homes = new Map(); this.addons = new Map(); this.pop = null; this.stops = null; this.smoke = []; this.risers = []; this.hold = false; this.chain = null;
		this.dirty = new Set(this.big ? [] : Array(this.K ** 2).keys()); this.terrain(); this.water(); this.shores(); if (this.big) this.openTiles(); else this.forest(); this.buildings(); this.sky();
		this.stationsDirty = true; this.resetPeople();
	}
	/** Земля шматками CH на CH клітинок: бульдозер перебудовує лише ті, яких торкнувся. */
	terrain() {
		const s = this.sim, lava = s.crater; this.soilDirty = new Set(this.big ? [] : Array(this.K ** 2).keys());
		if (lava && s.ground(lava.x, lava.z) > 1.8) for (const d of [-0.5, 0.5]) this.vents.push({ s: { busy: true }, x: lava.x + d, y: s.ground(lava.x, lava.z) + 0.4, z: lava.z, white: true, size: 0.3, t: 0.4 + d, crater: true });
	}
	/** step: 2 дає вчетверо менше трикутників, для далекої землі. */
	soilChunk(q, step = this.live?.get(q)?.step || 1) {
		const s = this.sim, k = new Kit(), G = (N - 1) * 2, half = 0.5, lava = s.crater && s.ground(s.crater.x, s.crater.z) > 1.8 ? s.crater : null, K = this.K, i0 = (q % K) * CH * 2, j0 = (q / K | 0) * CH * 2;
		let seed = 0; const rnd = () => { const v = Math.sin(seed += 12.9898) * 43758.5453; return v - Math.floor(v); };
		const col = new THREE.Color(), grass = ['#86d24e', '#7cc945', '#93d957', '#8bd04a'], farm = s.sites.filter(f => f.kind === 'farm' && !f.dead && Math.abs(f.x - i0 / 2 - 8) < 16 && Math.abs(f.z - j0 / 2 - 8) < 16);
		const paint = (x, z, h, slope) => {
			if (h < 0.24) return h < -0.7 ? '#4fb3b0' : '#f7e3a1';
			if (lava && h > 1.8 && Math.hypot(lava.x - x, lava.z - z) < lava.r * 0.13) return rnd() < 0.4 ? '#ffb52e' : '#ff5a2b';
			if (h > 3.3 && !lava) return '#ffffff';
			if (lava && h > 2.2) return rnd() < 0.5 ? '#7d6a68' : '#6d5c60';
			if (slope > 0.62 || h > 2.7) return rnd() < 0.5 ? '#b8a58f' : '#a8957f';
			const t = Math.sin(x * 0.55) + Math.sin(z * 0.47 + 1.3) + Math.sin((x + z) * 0.3);
			col.set(grass[rnd() * 4 | 0]); if (t > 0.9) col.lerp(new THREE.Color('#b9e35a'), 0.55); else if (t < -1) col.lerp(new THREE.Color('#5dbb55'), 0.5);
			if (h > 1.8) col.lerp(new THREE.Color('#a9b86a'), 0.5);
			for (const f of farm) if (Math.hypot(f.x + 1 - x, f.z + 1 - z) < 3.6) col.lerp(new THREE.Color('#d9d65a'), 0.6);
			return '#' + col.getHexString();
		};
		const way = c => s.road[c] | s.rail[c], links = (x, z, d) => x >= 0 && z >= 0 && x < N && z < N && way(id(x, z)) >> d & 1;
		const under = (i, j) => { const x = i >> 1, z = j >> 1; return i & 1 ? (j & 1 ? links(x, z, DIR(1, 1)) || links(x + 1, z, DIR(-1, 1)) : links(x, z, DIR(1, 0))) : j & 1 ? links(x, z, DIR(0, 1)) : way(id(x, z)); };
		const pad = new Map(); for (const st of s.halts) if (st.air) for (const c of st.cells) pad.set(c, Math.max(0.25, s.H[c])); // аеропорт рівний до самого краю: земля не накриває смугу
		const flat = (i, j) => { if (!pad.size) return; for (const z of [j >> 1, j + 1 >> 1]) for (const x of [i >> 1, i + 1 >> 1]) { const h = x < N && z < N ? pad.get(id(x, z)) : undefined; if (h !== undefined) return h; } };
		const P = (i, j) => [i * half, flat(i, j) ?? s.ground(i * half, j * half) - (under(i, j) && this.tilted(id(Math.min(N - 1, i >> 1), Math.min(N - 1, j >> 1))) ? 0.1 : 0), j * half]; // під дорогою на схилі земля трохи нижча, щоб не пробивалася крізь покриття
		for (let j = j0; j < Math.min(G, j0 + CH * 2); j += step) for (let i = i0; i < Math.min(G, i0 + CH * 2); i += step) {
			seed = i % 997 * 3.17 + j % 991 * 211.3; const I = Math.min(G, i + step), J = Math.min(G, j + step), a = P(i, j), b = P(I, j), c = P(I, J), d = P(i, J), T = (i + j) / step & 1 ? [[a, d, b], [b, d, c]] : [[a, d, c], [a, c, b]];
			for (const [p, q, r] of T) {
				const h = (p[1] + q[1] + r[1]) / 3, sl = (Math.max(p[1], q[1], r[1]) - Math.min(p[1], q[1], r[1])) / half / step;
				k.tri(p, q, r, paint((p[0] + r[0]) / 2, (p[2] + r[2]) / 2, h, sl));
			}
		}
		if (this.soils[q]) { this.world.remove(this.soils[q]); this.soils[q].geometry.dispose(); }
		const m = this.soils[q] = new THREE.Mesh(k.geo(), ground); m.receiveShadow = true; m.castShadow = true; this.world.add(m);
	}
	/** Висоти змінилися: перемальовуємо землю, воду, дерева й колії поруч. */
	soilChanged(cells) {
		const s = this.sim, K = this.K, near = new Set();
		for (const c of cells) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = cx(c) + a, z = cz(c) + b; if (x >= 0 && z >= 0 && x < N && z < N) near.add(id(x, z)); }
		for (const c of near) { const q = (cz(c) / CH | 0) * K + (cx(c) / CH | 0); this.soilDirty.add(q); if (s.rail[c] || s.hasRoad(c)) { this.dirty.add(q); this.stationsDirty = true; } }
		const t = this.sea.uniforms.map.value; for (const c of cells) t.image.data[this.depthAt(c)] = this.deep(s.H[c]); t.needsUpdate = true;
		this.clearTrees(cells);
		if (this.big) this.regrove([...near]); else for (const c of near) {
			for (const [k, i, x, z, r, e] of this.treeAt.get(c) || []) this.trees[k].set(i, this.pose(x, s.ground(x, z) - 0.02, z, r, e));
			for (const [i, x, z, r, e] of this.stoneAt.get(c) || []) this.stones.set(i, this.pose(x, s.ground(x, z), z, r, e));
		}
		if (s.crater && s.ground(s.crater.x, s.crater.z) <= 1.8) this.vents = this.vents.filter(v => !v.crater);
	}
	/** Об'єкт знесено повністю або частково. */
	razed(s, cells) {
		if (s.kind === 'town') this.town(s, true);
		else {
			for (const m of [this.siteMesh.get(s.id), this.addons.get(s.id)]) if (m) { this.world.remove(m); m.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); }
			this.siteMesh.delete(s.id); this.addons.delete(s.id); this.spins = this.spins.filter(q => q.s !== s); this.vents = this.vents.filter(v => v.s !== s);
			if (s.kind === 'farm') { const all = []; for (let b = -5; b < 8; b++) for (let a = -5; a < 8; a++) { const x = s.x + a, z = s.z + b; if (x >= 0 && z >= 0 && x < N && z < N) all.push((z / CH | 0) * this.K + (x / CH | 0)); } all.forEach(q => this.soilDirty.add(q)); }
		}
		for (const c of cells) this.burst(c, 0.5);
	}
	water() {
		const d = this.depths(), W = N + RIM * 2;
		const t = new THREE.DataTexture(d, W, W, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
		const m = this.sea = new THREE.ShaderMaterial({
			uniforms: { map: { value: t }, time: { value: 0 }, sky: { value: new THREE.Color(SKY) }, fog: { value: new THREE.Vector2(60 * N / 64, 150 * N / 64) }, tone: { value: new THREE.Vector3(1, 1, 1) } }, transparent: true,
			vertexShader: 'varying vec3 p; varying float far; void main(){ vec4 w = modelMatrix*vec4(position,1.); p = w.xyz; vec4 v = viewMatrix*w; far = -v.z; gl_Position = projectionMatrix*v; }',
			fragmentShader: `varying vec3 p; varying float far; uniform sampler2D map; uniform float time; uniform vec3 sky, tone; uniform vec2 fog;
			float h(vec2 a){ return fract(sin(dot(a, vec2(12.98,78.23)))*43758.5); }
			float n(vec2 a){ vec2 i=floor(a), f=fract(a); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
			void main(){
				vec2 uv = (p.xz+${RIM}.5)/${W}.; float out1 = step(0., min(min(uv.x,uv.y), min(1.-uv.x,1.-uv.y)));
				float d = mix(2., 2. - texture2D(map, uv).r*4., out1), wob = n(p.xz*2.2 + time*.25)*.16;
				vec3 c = mix(vec3(.36,.86,.84), vec3(.10,.62,.83), smoothstep(.1,.9,d)); c = mix(c, vec3(.07,.47,.76), smoothstep(.8,1.9,d));
				float g = n(p.xz*1.3 + vec2(time*.22, time*.1)) * n(p.xz*1.7 - vec2(time*.16, -time*.2)); c += step(.47, g)*.12;
				float ring = d + wob - .08; float foam = 1.-smoothstep(.10,.12, ring);
				float w = fract(d*2.4 + wob*2. - time*.16); foam = max(foam, step(.86, w)*step(d,.85)*.55);
				c = mix(c, vec3(1.), foam);
				gl_FragColor = vec4(mix(c, sky, smoothstep(fog.x,fog.y,far)), mix(.86,.98, smoothstep(.1,.7,d)));
				#include <colorspace_fragment>
			}`,
		});
		// кольори в шейдері задано як екранні, тому переводимо їх у лінійні
		m.fragmentShader = m.fragmentShader.replace('gl_FragColor = vec4(mix(c, sky,', 'c = pow(c, vec3(2.2))*tone; gl_FragColor = vec4(mix(c, sky,');
		const w = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100).rotateX(-HALF), m); w.position.set(N / 2, 0, N / 2); this.world.add(w);
		const bed = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100).rotateX(-HALF), this.bed = new THREE.MeshBasicMaterial({ color: '#2f9fc0' })); bed.position.set(N / 2, -2.2, N / 2); this.world.add(bed); this.sheets = [w, bed];
	}
	/** Багато однакових моделей одним викликом, разом із контуром. */
	many(geo, list, outline = 0.012, shadow = true, look = roof) {
		const n = Math.max(1, list.length), a = new THREE.InstancedMesh(geo, look, n), group = new THREE.Group(), all = [a];
		a.castShadow = shadow; a.receiveShadow = true;
		if (outline) all.push(new THREE.InstancedMesh(shell(geo, outline), ink, n));
		for (const m of all) { list.forEach((q, i) => m.setMatrixAt(i, q)); m.count = list.length; m.frustumCulled = false; group.add(m); }
		this.world.add(group); group.set = (i, q) => { for (const m of all) { m.setMatrixAt(i, q); m.instanceMatrix.needsUpdate = true; } };
		return group;
	}
	pose(x, y, z, ry = 0, s = 1) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)); }
	forest() {
		const s = this.sim, lists = [[], [], []]; this.treeAt = new Map();
		for (let c = 0; c < N * N; c++) {
			if (!s.tree[c] || s.siteAt[c] >= 0) continue;
			const own = [], rnd = random(s.seed * 31 + c); // вигляд залежить лише від клітинки, тож зрубані дерева не міняють решту
			for (let i = 0; i < s.tree[c]; i++) {
				const x = cx(c) + (rnd() - 0.5) * 0.85, z = cz(c) + (rnd() - 0.5) * 0.85, h = s.ground(x, z), kind = h > 1.3 ? 1 : (Math.sin(cx(c) * 0.4) + Math.cos(cz(c) * 0.37) + rnd() * 0.8 > 0.5 ? 0 : rnd() < 0.7 ? 1 : 2);
				const r = rnd() * 6, e = 0.75 + rnd() * 0.55; own.push([kind, lists[kind].length, x, z, r, e]); lists[kind].push(this.pose(x, h - 0.02, z, r, e));
			}
			this.treeAt.set(c, own);
		}
		this.trees = trees().map((g, i) => { const q = this.many(g, lists[i], 0.014, true, leaf), [a, b] = q.children; a.customDepthMaterial = leafShade; b.geometry.setAttribute('crown', g.attributes.crown); b.material = leafInk; return q; });
		const stones = [], rnd = random(s.seed + 9); this.stoneAt = new Map(); for (let i = 0; i < 160; i++) { const x = 2 + rnd() * (N - 4), z = 2 + rnd() * (N - 4), r = rnd() * 6, e = 0.05 + rnd() * 0.1, h = s.ground(x, z), c = id(Math.round(x), Math.round(z)); if (h > 0.05 && !s.busy(c) && !s.touched(c)) this.stoneAt.set(c, [...this.stoneAt.get(c) || [], [stones.length, x, z, r, e]]), stones.push(this.pose(x, h, z, r, e)); }
		this.stones = this.many(new Kit().ball(1, '#c9c2b6', 0, 0.3, 0, 0).geo(), stones, 0.1);
	}
	clearTrees(cells) {
		if (this.big) { this.regrove(cells); return; } const s = this.sim, none = new THREE.Matrix4().makeScale(0, 0, 0);
		for (const c of cells) if (this.stoneAt.has(c) && (s.busy(c) || s.touched(c))) { for (const [i] of this.stoneAt.get(c)) this.stones.set(i, none); this.stoneAt.delete(c); }
		for (const c of cells) if (!this.sim.tree[c] && this.treeAt.has(c)) { for (const [k, i] of this.treeAt.get(c)) this.trees[k].set(i, none); this.treeAt.delete(c); }
	}
	buildings() {
		if (!this.big) for (const s of this.sim.sites) if (!s.dead && !s.veil) this.building(s);
	}
	/** Моделі міста t: кожен рівень має свій стиль. old: стиль попереднього рівня, для околиць. */
	homeKit(t, old = false) {
		const n = Math.max(0, styleOf(this.sim, t) - (old && !this.sim.era?.pick ? 1 : 0)), all = this.kits ||= {}; return all[n] ||= { id: n, ...homesOf(n) };
	}
	/** Творчий режим показує іншу епоху: міста перебудовуються в її стилі. */
	restyle() { for (const s of this.sim.sites) if (s.kind === 'town' && !s.dead && !s.veil) this.town(s, true); }
	/** Переліт: далеко одразу, поруч плавно. */
	jump(x, z, dist) { this.focus(x, z, dist); if (this.big && Math.hypot(x - this.look.x, z - this.look.z) > 90) { this.look.copy(this.goal); this.fresh = true; } }
	building(s) {
			const [x, z] = midOf(s), y = this.sim.ground(cx(s.cells[0]), cz(s.cells[0]));
			if (s.kind === 'town') { this.town(s); return; }
			const g = new THREE.Group(), doors = this.doorsOf(s), [ry, off, , W, D] = doors[0], at = trades(s) ? off : null, small = Math.min(W, D) < 3; g.position.set(x, y, z); g.userData.ry = ry;
			const add = (key, make, turn, scale, px = 0, pz = 0) => {
				const d = this.plotPart(key, make); if (!d) return; const q = new THREE.Group(), sin = Math.sin(turn), cos = Math.cos(turn), place = (u, w) => [(px + u * scale) * cos + (pz + w * scale) * sin, (pz + w * scale) * cos - (px + u * scale) * sin]; q.position.set(px * cos + pz * sin, 0, pz * cos - px * sin); q.rotation.y = turn; q.scale.setScalar(scale); q.add(this.keptSolid(d.geo, 0.016)); g.add(q);
				for (const o of d.spin) { const w = this.keptSolid(o.geo, 0.012); w.position.set(...o.pos); q.add(w); this.spins.push({ w, q: o, s }); }
				for (const v of d.smoke) { const [u, w] = place(v[0], v[2]); this.vents.push({ s, x: x + u, y: y + v[1] * scale, z: z + w, white: v[3], t: Math.random() }); }
			};
			const u = s.up || {}, ups = `${u.store || 0}${u.speed || 0}${u.quality || 0}`, lvl = SITES[s.kind].plant ? u.quality || 0 : u.store || 0, short = this.sim.deepOf({ gate: s.id }) - 0.5;
			const holes = at === null ? [] : doors.map(([turn, o, , , d]) => { const q = turn - ry, r = (d - 1) / 2, sin = Math.sin(q), cos = Math.cos(q); return [Math.round((o * cos + r * sin) * 2) / 2, Math.round((r * cos - o * sin) * 2) / 2, Math.round(sin), Math.round(cos)]; }), sort = `${W}:${D}:${holes.join('_')}`; // двері в системі головних воріт: клітинка й куди виходять
			add(`frame:${s.kind}:${sort}`, () => frame(s.kind, W, D, holes), ry, 1);
			if (small) add(`small:${s.kind}:${W}:${D}:${at}:${ups}`, () => compact(s.kind, W, D, at, u), ry, 1);
			else {
				const room = (W - 3) / 2, ox = at === null ? -room : Math.abs(at + room) <= 1 ? -room : Math.abs(at - room) <= 1 ? room : at, oz = (D - 3) / 2, in3 = at === null ? null : Math.round(at - ox); // серце заводу 3 на 3 стоїть біля воріт, решту займають прибудови
				add(`base:${s.kind}:${in3}`, () => base(s.kind, in3), ry, 1, ox, oz); add(`annex:${s.kind}:${in3}:${ups}`, () => annex(s.kind, in3, u), ry, 1, ox, oz);
				if (W * D > 9) add(`more:${s.kind}:${ox}:${sort}`, () => outskirts(s.kind, W, D, ox, holes), ry, 1);
			}
			if (at !== null) for (const [turn, o, straight, , d] of doors) add(`load:${s.kind}:${straight}:${short}:${Math.min(2, lvl)}`, () => loading(s.kind, straight ? 0.13 : 0.22, short, lvl), turn, 1, o, (d - 1) / 2);
			const f = new THREE.Mesh(this.footing ||= (() => { const q = new THREE.BoxGeometry(1, 0.8, 1); q.keep = true; return q; })(), this.footLook ||= new THREE.MeshToonMaterial({ color: '#b8a57c' })); f.scale.set(s.size - 0.03, 1, longOf(s) - 0.03); f.position.y = -0.43; g.add(f);
			this.siteMesh.set(s.id, g); this.world.add(g); const front = this.frontOf(s), key = front ? front.cells[0] * 8 + front.side * 2 + front.axis : -1, was = this.fronts.get(s.id); this.fronts.set(s.id, key); if (was !== undefined && was !== key) for (const q of [was, key]) if (q >= 0) this.dirty.add((cz(q >> 3) / CH | 0) * this.K + (cx(q >> 3) / CH | 0));
	}
	/** Куди дивляться ворота заводу: [поворот, зсув уздовж стіни, чи дорога впирається, ширина вздовж воріт, глибина]. Доки воріт немає, дивимося на найближчу дорогу. */
	doorsOf(s) {
		const [mx, mz] = midOf(s), size = (side, turn, o, straight) => [turn, o, straight, side & 1 ? longOf(s) : s.size, side & 1 ? s.size : longOf(s)], at = (c, side, straight) => { const f = opp(side), ry = Math.atan2(DX[f], DZ[f]); return size(DX[side] ? 1 : 0, ry, Math.round(((cx(c) - mx) * Math.cos(ry) - (cz(c) - mz) * Math.sin(ry)) * 2) / 2, straight); };
		const { face, main, stop } = this.sim.looksTo(s); if (main) return [main, ...this.sim.gatesAt(s).filter(q => q !== main)].map(q => at(q.cells[0], q.side, this.sim.headOn(q))); if (stop) return [at(stop.cells[0], stop.side, this.sim.headOn(stop))];
		return [size(face & 1, Math.atan2(DX[face], DZ[face]), (face & 1 ? longOf(s) : s.size) & 1 ? 0 : 0.5, false)];
	}
	/** Частини заводів однакові для однакових заводів, тож складаємо кожну раз. */
	plotPart(key, make) { const all = this.plots ||= new Map(); if (!all.has(key)) { const d = make(); if (d) for (const g of [d.geo, ...d.spin.map(q => q.geo)]) g.keep = true; all.set(key, d); } return all.get(key); }
	keptSolid(geo, t) { const m = new THREE.Mesh(geo, roof), line = geo.outline ||= shell(geo, t); line.keep = true; m.castShadow = m.receiveShadow = true; m.add(new THREE.Mesh(line, ink)); return m; }
	/** Завод змінився: інші ворота або добудова. */
	resite(s) {
		const old = this.siteMesh.get(s.id); if (!old) return; this.world.remove(old); this.siteMesh.delete(s.id); this.spins = this.spins.filter(q => q.s !== s); this.vents = this.vents.filter(v => v.s !== s); if (!s.dead && !s.veil) { this.building(s); const g = this.siteMesh.get(s.id); g.scale.copy(old.scale); const d = old.userData.ry - g.userData.ry, a = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(a) > 0.1) { g.rotation.y = a; (this.turners ||= []).push({ g, a, t: 0 }); } }
	}
	/** Територія заводу s виросла на клітинки fresh: рівняємо землю, прибираємо дерева й перебудовуємо. */
	spread(s, fresh) {
		this.soilChanged(s.cells); if (this.big) { for (const l of this.siteIn.values()) { const k = l.indexOf(s); if (k >= 0) l.splice(k, 1); } const q = this.tileOf(s.x, s.z), l = this.siteIn.get(q); if (l) l.push(s); else this.siteIn.set(q, [s]); if (this.live.has(q) && !this.siteMesh.get(s.id)) this.building(s); }
		this.resite(s); for (const c of fresh) this.burst(c);
	}
	/** Завод плавно довертається до нового боку. */
	twist(dt) { if (this.turners?.length) this.turners = this.turners.filter(q => { q.t += dt / 0.35; const k = Math.max(0, 1 - q.t); q.g.rotation.y = q.a * k * k; return k > 0; }); }
	/** Нові заводи виростають із землі один за одним. Поки hold, чекають: вікно нової епохи ще відкрите. */
	rise(list, hold = false) {
		this.hold = hold; this.risers ||= []; let i = 0;
		for (const s of list) {
			this.soilChanged(s.cells); if (this.big) { for (const l of this.siteIn.values()) { const k = s.moved ? l.indexOf(s) : -1; if (k >= 0) l.splice(k, 1); } const q = this.tileOf(s.x, s.z), l = this.siteIn.get(q); if (!l) this.siteIn.set(q, [s]); else if (!l.includes(s)) l.push(s); if (!this.live.has(q)) continue; }
			this.building(s); const g = this.siteMesh.get(s.id); g.scale.setScalar(0.001); this.risers.push({ g, s, t: -0.3 - 0.22 * i++ });
		}
	}
	stepRisers(dt) {
		if (!this.risers?.length || this.hold) return;
		this.risers = this.risers.filter(r => { const was = r.t; r.t += dt; if (r.t < 0) return true; if (was < 0) r.s.cells.forEach(c => this.burst(c)); const t = Math.min(1, r.t / 0.9), k = 1 + Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * 2.1); r.g.scale.set(Math.max(0.001, Math.min(1.15, t * 4) * (t < 1 ? 1 + (k - 1) * 0.3 : 1)), Math.max(0.001, t < 1 ? k : 1), Math.max(0.001, Math.min(1.15, t * 4) * (t < 1 ? 1 + (k - 1) * 0.3 : 1))); if (t < 1) return true; r.g.scale.setScalar(1); return false; });
	}
	upgrade(s) { this.resite(s); }
	/** Чи нерівна земля навколо клітинки. */
	tilted(c) { const H = this.sim.H, h = Math.max(DECK, H[c]), x = cx(c), z = cz(c); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && z + b >= 0 && x + a < N && z + b < N && Math.abs(Math.max(DECK, H[id(x + a, z + b)]) - h) > 0.02) return true; return false; }
	town(s, still = false) {
		if (this.big && !this.live.has(this.tileOf(s.x, s.z))) return;
		const old = this.homes.get(s.id); if (old) { this.world.remove(old); old.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); }
		const g = new THREE.Group(), h = c => this.sim.ground(cx(c), cz(c)), pick = l => c => l[(c * 7 + s.id) % l.length];
		const kit = this.homeKit(s), past = this.homeKit(s, true), edge = Math.max(4, s.homes.length * 0.65); // околиця ще в стилі попереднього рівня
		s.homes.forEach((c, i) => { // перший дім біля перехрестя: ратуша; з рівнем центр росте вгору
			const geo = i === 0 ? kit.hall : pick((i < edge ? kit : past)[['low', 'flat', 'tower'][Math.max(s.flats[c] || 0, tallOf(s.level, i))]])(c); geo.keep = true;
			const outline = geo.outline ||= shell(geo, 0.016); outline.keep = true;
			const m = new THREE.Mesh(geo, s.burnt?.[c] ? this.sooty ||= (() => { const q = toon.clone(); q.color.set('#6d625c'); return q; })() : roof); m.castShadow = m.receiveShadow = true; m.add(new THREE.Mesh(outline, ink));
			const dx = s.x - cx(c), dz = s.z - cz(c), door = s.form ? [0, 1, 2, 3].filter(d => { const e = this.sim.next(c, d); return e >= 0 && this.sim.road[e]; }).sort((a, b) => DX[b] * dx + DZ[b] * dz - DX[a] * dx - DZ[a] * dz)[0] : undefined; // двері дивляться на вулицю
			m.position.set(cx(c), h(c), cz(c)); m.rotation.y = door !== undefined ? Math.atan2(DX[door], DZ[door]) : Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? HALF : -HALF) : (dz > 0 ? 0 : Math.PI); m.scale.setScalar(i ? 1.12 : 0.92 + Math.min(5, s.level) * 0.03); g.add(m);
			if (old && !still && i && i === s.homes.length - 1) { m.scale.setScalar(0.01); this.pop = { m, t: 0 }; }
		});
		for (const q of s.civic) { const [geo] = this.model('civic:' + q.kind, () => cityHouse(q.kind)), m = new THREE.Mesh(geo, roof); m.castShadow = m.receiveShadow = true; m.add(this.rim('civic:' + q.kind, this.hues?.[this.sim.whose(q)])); m.position.set(cx(q.cell), h(q.cell), cz(q.cell)); m.rotation.y = Math.atan2(DX[q.side], DZ[q.side]); g.add(m); }
		this.homes.set(s.id, g); this.world.add(g); this.walkRev++; this.repave(s);
	}
	sky() {
		const rnd = random(3), fluff = this.fluff = new THREE.MeshBasicMaterial({ color: '#ffffff' }), cloud = shadowOnly => {
			const k = new Kit(); for (let i = 0; i < 6; i++) k.ball(0.8 + rnd() * 0.9, '#ffffff', (i - 2.5) * 1.05, rnd() * 0.5, (rnd() - 0.5) * 1.6);
			const m = new THREE.Mesh(k.geo(), shadowOnly ? new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) : fluff); m.castShadow = shadowOnly; if (shadowOnly) m.visible = this.gfx?.clouds !== false; return m;
		};
		this.clouds = []; // над островом лише тіні хмар, щоб не закривати гру; справжні хмари на обрії
		const W = this.big ? 120 : N; for (let i = 0; i < 6; i++) { const m = cloud(true); m.position.set(rnd() * W, 11, rnd() * W); this.world.add(m); this.clouds.push(m); }
		if (this.big) { this.boats = []; return; } // берег може бути за сотні клітинок
		for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + rnd() * 0.3, r = 75 * Math.max(1, N / 64) + rnd() * 25, m = cloud(false); m.scale.setScalar(1.6 + rnd() * 1.6); m.position.set(N / 2 + Math.cos(a) * r, 5 + rnd() * 12, N / 2 + Math.sin(a) * r); this.world.add(m); }
		const g = boat(); this.boats = [0, 1, 2, 3].map(i => { const m = solid(g, 0.02); m.userData.a = i * 1.7; this.world.add(m); return m; });
	}

	// --- Колії й станції -----------------------------------------------------------------
	railsChanged(cells) {
		this.walkRev++; if (cells.length < 400) cells = [...new Set(cells.flatMap(c => [c, ...[0, 1, 2, 3].map(d => this.sim.next(c, d)).filter(e => e >= 0)]))].filter(c => cells.includes(c) || this.sim.road[c]);
		for (const c of cells) { this.dirty.add((cz(c) / CH | 0) * this.K + (cx(c) / CH | 0)); if (this.tilted(c)) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) this.soilDirty.add((clamp(cz(c) + b, 0, N - 1) / CH | 0) * this.K + (clamp(cx(c) + a, 0, N - 1) / CH | 0)); }
		this.clearTrees(cells); if (cells.length < 400) this.reface(cells);
	}
	slab(k, c, h, d, t0, t1, o0, o1, y, depth, color, segs, point = trackPoint) {
		const s = this.sim, P = (t, o, e) => { const [x, z] = point(c, h, d, t, o); return [x, s.deck(x, z) + e, z]; };
		const hill = this.hill, wide = hill && o1 - o0 > 0.1, m = wide ? (h !== d ? 8 : 2) : 1, dn = p => [p[0], p[1] - depth, p[2]]; // на схилі поверхню ділимо дрібніше, щоб лежала точно по землі
		if (hill) segs = Math.max(1, Math.ceil((t1 - t0) * (h !== d ? 12 : 8)));
		const at = i => { const t = t0 + (t1 - t0) * i / segs; return hill && i && i < segs && Math.abs(t - 0.5) <= (t1 - t0) / segs / 2 ? 0.5 : t; };
		for (let i = 0; i < segs; i++) for (let j = 0; j < m; j++) {
			const a = at(i), b = at(i + 1), u = o0 + (o1 - o0) * j / m, v = o0 + (o1 - o0) * (j + 1) / m;
			const A = P(a, u, y), B = P(b, u, y), C = P(b, v, y), D = P(a, v, y);
			k.quad(A, D, C, B, color); if (j === 0) k.quad(A, B, dn(B), dn(A), color); if (j === m - 1) k.quad(D, dn(D), dn(C), C, color);
			if (i === 0) k.quad(A, dn(A), dn(D), D, color); if (i === segs - 1) k.quad(B, C, dn(C), dn(B), color);
		}
	}
	roadCell(k, c, x, z) {
		this.hill = this.tilted(c); const s = this.sim, m = s.road[c], st = s.haltAt[c] && s.stop(s.haltAt[c]); if ((!m && !st) || (st && s.yardAt(st, c)) || st?.port || st?.air) return;
		const ds = [0, 1, 2, 3].filter(d => m >> d & 1), pairs = [], rail = s.rail[c] > 0, bridge = s.H[c] < 0.12 && !rail, kind = s.roadKind[c];
		const end = !rail && !bridge ? this.gateEnd(c) : -1; if (end >= 0) pairs.push([end, end, 0.5]); // дорога кінчається біля воріт: далі плавний поворот у них
		else if (st) pairs.push([st.axis ? 1 : 2, st.axis ? 1 : 2, 0]);
		else if (ds.length === 1) pairs.push([ds[0], ds[0], s.depotAt[c] ? 0.62 : 0.24]);
		else for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) pairs.push([opp(ds[i]), ds[j], 0]);
		const main = ds.length > 2 ? pairs.find(q => q[0] === q[1]) : pairs[0]; // на перехресті колії й каміння малюємо лише вздовж однієї вулиці
		for (const pair of pairs) {
			const [h, d, t0] = pair, own = pair === main, n = h !== d ? 7 : 2, S = (a, b, o0, o1, y, dep, col, seg) => this.slab(k, c, h, d, a, b, o0, o1, y, dep, col, seg);
			if (bridge) { S(t0, 1, -0.31, 0.31, 0.03, 0.1, '#cfd5e2', n); if (ds.length < 3) for (const o of [-0.33, 0.29]) S(t0, 1, o, o + 0.04, 0.14, 0.14, '#ffffff', n); }
			else if (!rail) S(t0, 1, -0.3, 0.3, 0.035, 0.45, ['#c2a878', '#cfc4ae', '#efe6cf', '#dfe5ee', '#c9d6f2'][kind], n);
			S(t0, 1, -0.24, 0.24, 0.055, rail ? 0.4 : 0.03, rail ? '#b98a5c' : ['#b3885a', '#8d8886', '#7a809c', '#5b6280', '#3a4268'][kind], n);
			const top = (a, b, o0, o1, col) => { const P = (t, o) => { const [u, v] = trackPoint(c, h, d, t, o); return [u, s.deck(u, v) + (this.hill ? 0.068 : 0.061), v]; }; k.quad(P(a, o0), P(a, o1), P(b, o1), P(b, o0), col); };
			if (!rail && !kind && own) { for (const o of [-0.17, -0.09, 0.09, 0.17]) for (let i = 0; i < 6; i++) { const a = t0 + (1 - t0) * i / 6; top(a, a + (1 - t0) / 6, o - 0.024, o + 0.024, '#96703f'); } for (let i = 0; i < 3; i++) { const q = ((x * 7 + z * 13 + i * 5) % 11) / 11; top(Math.max(t0, q * 0.9), Math.max(t0, q * 0.9) + 0.05, -0.03 + i * 0.02, 0.02 + i * 0.02, '#cda673'); } }
			if (!rail && kind === 1 && own) for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const a = (i + 0.08) / 8, o = -0.235 + j * 0.115 + (i % 2) * 0.03, hue = (x * 5 + z * 3 + i * 7 + j * 11) % 4; if (a >= t0) top(a, a + 0.105, o, o + 0.1, ['#b9b2ab', '#aaa39e', '#c6beb2', '#b0a7a6'][hue]); }
			if (ds.length < 3 && !rail && kind > 2) { const turn = h !== d ? 7 : 2, up = this.hill ? 0.068 : 0.06, c1 = kind === 4 ? '#7ce0ff' : '#ffffff'; for (const o of [-0.225, 0.211]) S(t0, 1, o, o + 0.014, up, 0.012, c1, turn); for (const o of [-0.016, 0.008]) S(t0, 1, o, o + 0.009, up, 0.012, kind === 4 ? '#7ce0ff' : '#ffc83d', turn); } // автострада: суцільні лінії, розумна дорога: сяйливі
			if (ds.length < 3 && !rail && kind === 2) for (const a of [0.08, 0.42, 0.76]) if (a >= t0) S(a, a + 0.16, -0.013, 0.013, this.hill ? 0.068 : 0.06, 0.012, '#ffffff', h !== d ? 2 : 1);
		}
		const tone = !rail && !st && pairs.length === 1 && this.tone(c); if (tone) for (const o of bridge ? [-0.33, 0.29] : [-0.3, 0.262]) this.slab(k, c, pairs[0][0], pairs[0][1], pairs[0][2], 1, o, o + (bridge ? 0.04 : 0.038), bridge ? 0.152 : 0.05, 0.03, tone, pairs[0][0] !== pairs[0][1] ? 7 : 2); // бордюр кольору власника
		if (m && !rail && !bridge) for (const st of this.doorAt(c)) this.mouth(k, c, st, x, z, ['#c2a878', '#cfc4ae', '#efe6cf', '#dfe5ee', '#c9d6f2'][kind], ['#b3885a', '#8d8886', '#7a809c', '#5b6280', '#3a4268'][kind]);
		if (bridge) { const y = s.deck(x, z); for (const [a, b] of [[-0.2, -0.2], [0.2, 0.2], [-0.2, 0.2], [0.2, -0.2]]) k.box(0.1, y + 2, 0.1, '#a9b1c6', x + a, -2.05, z + b); }
		if (rail) for (const e of [-1, 1]) { // переїзд: знаки перед коліями
			const d = m & 2 ? 1 : 2, px = x + DX[d] * e * 0.46 - DZ[d] * e * 0.33, pz = z + DZ[d] * e * 0.46 + DX[d] * e * 0.33, y = s.deck(px, pz);
			k.box(0.025, 0.36, 0.025, '#ffffff', px, y, pz).box(d & 1 ? 0.02 : 0.17, 0.035, d & 1 ? 0.17 : 0.02, '#ff5a4e', px, y + 0.31, pz, 0, d & 1 ? 0.7 : 0, d & 1 ? 0 : 0.7).box(d & 1 ? 0.02 : 0.17, 0.035, d & 1 ? 0.17 : 0.02, '#ff5a4e', px, y + 0.31, pz, 0, d & 1 ? -0.7 : 0, d & 1 ? 0 : -0.7);
		}
	}
	/** Ворота, які виходять на дорогу c: справжні або ті, що відкриються тут, коли приїде перша вантажівка. */
	doorAt(c) {
		const s = this.sim, st = s.haltAt[c] && s.stop(s.haltAt[c]); if (st) return st.gate !== undefined ? [st] : []; const out = []; for (let d = 0; d < 4; d++) { const q = s.worksAt(s.next(c, d)); if (q && !out.some(o => o.gate === q.id)) { const f = this.frontOf(q); if (f?.cells[0] === c) out.push(f); } }
		return out;
	}
	/** Дорога, що кінчається збоку від воріт у клітинці c: напрям, у якому вона йде від них, або -1. */
	gateEnd(c) {
		const s = this.sim, l = this.doorAt(c), st = l[0]; if (l.length !== 1 || s.headOn(st) || s.depotAt[c]) return -1; const ds = [0, 1, 2, 3].filter(d => d !== st.side && s.road[c] >> d & 1); return ds.length === 1 && ds[0] !== opp(st.side) ? ds[0] : -1;
	}
	/** Куди виходить завод без воріт. */
	frontOf(q) { return trades(q) ? this.sim.looksTo(q).stop : null; }
	/** Дороги змінилися: завод без воріт повертається до найзручнішої з них, а з'їзд переїжджає разом із ним. */
	reface(cells) {
		const s = this.sim, seen = new Set();
		for (const c of cells) for (let d = 0; d < 4; d++) { const n = s.next(c, d), q = n >= 0 ? s.worksAt(n) : null; if (!q || seen.has(q)) continue; seen.add(q); const f = this.frontOf(q), key = f ? f.cells[0] * 8 + f.side * 2 + f.axis : -1, was = this.fronts.get(q.id) ?? -1; if (key !== was && this.siteMesh.get(q.id)) this.resite(q); }
	}
	/** З'їзд із дороги у ворота заводу: асфальт розширюється заокругленими краями й сходиться з двором без проміжку. edge, top: кольори узбіччя та покриття. */
	mouth(k, c, st, x, z, edge, top) {
		const s = this.sim, q = s.sites[st.gate], yard = s.ground(cx(q.cells[0]), cz(q.cells[0])), u = [DX[st.side], DZ[st.side]], w = [-u[1], u[0]], head = s.headOn(st), from = head ? 0 : 0.205, N = 9;
		const end = head ? -1 : this.gateEnd(c), free = e => { if (head) return 1; const d = [0, 1, 2, 3].find(i => DX[i] === w[0] * e && DZ[i] === w[1] * e), o = id(x + DX[d], z + DZ[d]), r = s.road[o]; if (end >= 0 && end !== d) return 0; return s.road[c] >> d & 1 && r >> d & 1 && r >> opp(d) & 1 && !s.rail[o] ? 1 : 0.35; }, side = [free(-1), free(1)]; // на повороті чи в кінці дороги заокруглення вужче
		/* край на відстані a від осі дороги: grow робить його ширшим для узбіччя */
		const half = (a, grow, i) => (head ? 0.24 + grow + 0.1 * (t => t * t * (3 - 2 * t))(Math.min(1, a / 0.5)) : (t => 0.4 + grow + (0.27 - grow) * side[i] * (1 - Math.sqrt(Math.max(0, 1 - t * t))))(Math.min(1, Math.max(0, (0.5 - a) / (0.26 - grow)))));
		const P = (a, b, y) => { const X = x + u[0] * a + w[0] * b, Z = z + u[1] * a + w[1] * b, t = Math.min(1, Math.max(0, (a - 0.24) / 0.26)); return [X, (s.deck(x + u[0] * Math.min(a, 0.3) + w[0] * b, z + u[1] * Math.min(a, 0.3) + w[1] * b) + 0.063) * (1 - t) + (yard + 0.036) * t + y, Z]; };
		if (end >= 0) { // зовнішній кут повороту: заокруглений край від воріт до дороги
			const e = DX[end] * w[0] + DZ[end] * w[1] > 0 ? -1 : 1, M = 14, R = 0.34;
			for (const [grow, y, col] of [[0.06, -0.012, edge], [0, 0, top]]) {
				const W = 0.4 + grow, r = R + grow, up = 0.205 + grow, rim = b => -(0.24 + grow) + r - Math.sqrt(Math.max(0, r * r - Math.max(0, b - (W - r)) ** 2)), at = i => (i < 2 ? (W - r) * i / 2 : W - r + r * Math.sin((i - 2) / (M - 2) * Math.PI / 2));
				const face = (p, q, u1, v) => (e > 0 ? k.quad(p, v, u1, q, col) : k.quad(p, q, u1, v, col));
				for (let i = 0; i < M; i++) { const b0 = at(i), b1 = at(i + 1), a0 = rim(b0), a1 = rim(b1); for (const [f, g] of [[0, 0.5], [0.5, 1]]) { const m = (a, t) => a + (up - a) * t; face(P(m(a0, f), b0 * e, y), P(m(a1, f), b1 * e, y), P(m(a1, g), b1 * e, y), P(m(a0, g), b0 * e, y)); } if (grow) for (const flip of [0, 1]) { const p = P(a0, b0 * e, y), q = P(a1, b1 * e, y), dn = v => [v[0], v[1] - 0.3, v[2]]; if (flip === (e > 0 ? 1 : 0)) k.quad(p, dn(p), dn(q), q, edge); } }
				if (grow) { const p = P(rim(W), W * e, y), q = P(up, W * e, y), dn = v => [v[0], v[1] - 0.3, v[2]]; e > 0 ? k.quad(p, q, dn(q), dn(p), edge) : k.quad(p, dn(p), dn(q), q, edge); }
			}
		}
		for (const [grow, y, col] of [[0.06, -0.012, edge], [0, 0, top]]) for (let i = 0; i < N; i++) {
			const at = n => { const t = n / N, a0 = from + (head ? 0 : grow); return n === N ? 0.53 : a0 + (0.5 - a0) * (head ? t : 1 - Math.cos(t * Math.PI / 2)); }, a = at(i), b = at(i + 1), l0 = -half(a, grow, 0), r0 = half(a, grow, 1), l1 = -half(b, grow, 0), r1 = half(b, grow, 1);
			k.quad(P(a, l0, y), P(a, r0, y), P(b, r1, y), P(b, l1, y), col); if (!grow) continue;
			k.quad(P(a, r0, y), P(a, r0, y - 0.3), P(b, r1, y - 0.3), P(b, r1, y), edge).quad(P(a, l0, y - 0.3), P(a, l0, y), P(b, l1, y), P(b, l1, y - 0.3), edge);
		}
	}
	/** Одна колія: баласт, шпали, рейки; стрілка складається з накладених шляхів. */
	railCell(k, c, x, z) {
		this.hill = this.tilted(c); const s = this.sim, m = s.rail[c]; if (!m) return; const ds = bitsOf(m), pairs = [], bridge = s.H[c] < 0.12, st = s.stationAt[c], shed = s.shedAt[c], used = new Set();
		for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) if (bend(opp8(ds[i]), ds[j]) < 3 && s.joins(c, opp8(ds[i]), ds[j])) { pairs.push([opp8(ds[i]), ds[j], 0]); used.add(ds[i]).add(ds[j]); }
		for (const d of ds) if (!used.has(d)) pairs.push([d, d, shed ? 0.12 : st ? 0.06 : 0.3]);
		const kind = s.railKind[c], all = (t0, h, d, n, f) => f((a, b, o0, o1, y, dep, col, seg) => this.slab(k, c, h, d, Math.max(t0, a), b, o0, o1, y, dep, col, seg, railPoint), n);
		for (const [h, d, t0] of pairs) all(t0, h, d, h !== d ? 7 : d > 3 ? 3 : 2, (S, n) => {
			if (bridge) { S(0, 1, -0.25, 0.25, 0.03, 0.11, '#c8693f', n); if (ds.length < 3) for (const o of [-0.27, 0.23]) S(0, 1, o, o + 0.035, 0.17, 0.17, '#ff9a5c', n); }
			else { S(0, 1, -0.3, 0.3, 0.008, 0.5, kind ? '#8f959f' : '#a89a83', n); S(0, 1, -0.225, 0.225, 0.034, 0.03, kind ? '#b4bac4' : '#c4b69e', n); }
			if (kind === 4) { S(0, 1, -0.17, 0.17, 0.062, 0.035, '#eef1fa', n); for (const o of [-0.165, 0.14]) S(0, 1, o, o + 0.025, 0.07, 0.03, '#7ce0ff', n); S(0, 1, -0.03, 0.03, 0.068, 0.03, '#6a5cf0', n); } // магнітна колія: бетонний жолоб із котушками замість шпал
			else if (kind === 3) { S(0, 1, -0.17, 0.17, 0.042, 0.03, '#d5dae4', n); for (const o of [-0.215, 0.195]) S(0, 1, o, o + 0.02, 0.05, 0.03, '#d3263b', n); }
			const w = kind === 4 ? 0 : h > 3 && d > 3 ? 11 : h > 3 || d > 3 ? 10 : 8; for (let i = 0; i < w; i++) { const t = (i + 0.5) / w; if (t > t0) S(t - 0.026, t + 0.026, -0.17, 0.17, 0.05, 0.026, kind ? '#e8e6df' : '#7d5236', 1); }
			for (const r of [-0.1, 0.1]) { S(0, 1, r - 0.017, r + 0.017, 0.06, 0.012, '#6b4a3c', n); S(0, 1, r - 0.009, r + 0.009, 0.086, 0.028, kind ? '#dbe4f2' : '#b4bdd0', n); }
			if ((kind === 2 || kind === 3) && !shed) { S(0, 1, -0.007, 0.007, WIRE, 0.012, '#3b4268', n); S(0, 1, -0.006, 0.006, WIRE + 0.1, 0.01, '#59617e', n); for (const t of [0.25, 0.75]) S(t - 0.005, t + 0.005, -0.004, 0.004, WIRE + 0.09, 0.09, '#59617e', 1); }
		});
		const tone = pairs.length === 1 && !st && !shed && this.tone(c); if (tone) { const [h, d, t0] = pairs[0]; for (const o of bridge ? [-0.27, 0.23] : [-0.3, 0.262]) this.slab(k, c, h, d, t0, 1, o, o + 0.038, bridge ? 0.182 : 0.03, 0.03, tone, h !== d ? 7 : d > 3 ? 3 : 2, railPoint); }
		const y0 = s.deck(x, z);
		if ((kind === 2 || kind === 3) && ds.length === 2 && !shed && !st && !s.hasRoad(c)) { // стовпи контактної мережі: через клітинку, на поворотах щоразу
			const h = opp8(ds[0]), d = ds[1], every = h !== d || !((h > 3 || h & 1 ? x : z) & 1), busy = o => { const [u, v] = railPoint(c, h, d, 0.5, o); return [0, 1, 2, 3, 4, 5, 6, 7].some(e => { const q = s.next(c, e); return q >= 0 && !ds.includes(e) && (s.rail[q] || s.hasRoad(q)) && (cx(q) - x) * (u - x) + (cz(q) - z) * (v - z) > 0.2; }); };
			if (every) {
				const side = busy(-0.36) && !busy(0.36) ? 0.36 : -0.36, [u, v] = railPoint(c, h, d, 0.5, side), [a, b] = railPoint(c, h, d, 0.5, -side * 0.12), ry = Math.atan2(a - u, b - v), l = Math.hypot(a - u, b - v), y = s.deck(u, v) - 0.05;
				k.box(0.07, 0.07, 0.07, '#c9ccd6', u, y, v).box(0.028, y0 + WIRE + 0.17 - y, 0.028, '#8a92ab', u, y, v, ry).box(0.016, 0.016, l, '#8a92ab', (a + u) / 2, y0 + WIRE + 0.1, (b + v) / 2, ry).box(0.012, 0.012, l * 0.8, '#8a92ab', u + (a - u) * 0.4, y0 + WIRE + 0.005, v + (b - v) * 0.4, ry).box(0.03, 0.04, 0.03, '#a8553a', u + (a - u) * 0.2, y0 + WIRE + 0.09, v + (b - v) * 0.2, ry);
			}
		}
		if (ds.length === 1 && !shed) { // тупиковий упор
			const d = ds[0], ry = Math.atan2(DX[d], DZ[d]), l = Math.hypot(DX[d], DZ[d]), o = st ? 0.42 : 0.17, bx = x - DX[d] / l * o, bz = z - DZ[d] / l * o; for (let i = 0; i < 4; i++) { const e = (i - 1.5) * 0.09; k.box(0.09, 0.07, 0.05, i % 2 ? '#ffffff' : '#ff5a4e', bx + Math.cos(ry) * e, y0 + 0.11, bz - Math.sin(ry) * e, ry); } for (const e of [-0.1, 0.1]) k.box(0.03, 0.15, 0.09, '#454b66', bx + Math.cos(ry) * e, y0 + 0.03, bz - Math.sin(ry) * e, ry);
		}
		if (ds.length > 2 && pairs.length * 2 > ds.length && !bridge) { // привід стрілки збоку
			const free = [0, 1, 2, 3, 4, 5, 6, 7].filter(d => !ds.includes(d)).sort((a, b) => Math.min(...ds.map(e => bend(b, e))) - Math.min(...ds.map(e => bend(a, e))))[0];
			if (free !== undefined) { const l = Math.hypot(DX[free], DZ[free]), px = x + DX[free] / l * 0.33, pz = z + DZ[free] / l * 0.33, y = s.deck(px, pz); k.box(0.11, 0.05, 0.09, '#59617e', px, y + 0.01, pz).box(0.02, 0.15, 0.02, '#ffffff', px, y + 0.05, pz).box(0.07, 0.07, 0.02, '#ffc83d', px, y + 0.19, pz, Math.atan2(DX[free], DZ[free])); }
		}
		const way = s.only(c); if (way !== undefined && ds.length === 2) { const h = opp8(ds.find(d => d !== way)), P = (t, o) => { const [a, b] = railPoint(c, h, way, t, o); return [a, s.deck(a, b) + 0.1, b]; }; for (const t of [0.12, 0.42, 0.72]) k.quad(P(t, -0.13), P(t + 0.16, 0), P(t + 0.28, 0), P(t + 0.12, -0.13), '#ffd21f').quad(P(t, 0.13), P(t + 0.12, 0.13), P(t + 0.28, 0), P(t + 0.16, 0), '#ffd21f'); }
		if (bridge) { for (const [a, b] of [[-0.18, -0.18], [0.18, 0.18], [-0.18, 0.18], [0.18, -0.18]]) k.box(0.09, y0 + 2, 0.09, '#c25f3a', x + a, -2.05, z + b); k.box(0.46, 0.1, 0.46, '#c25f3a', x, y0 - 0.17, z); }
	}
	/** Опора в кутку клітинки та дроти до сусідніх опор і до будівель поруч. */
	poleCell(k, c, x, z) {
		const s = this.sim, sort = e => POLES[s.poles.get(e)?.kind || 0], top = e => { const u = cx(e) + 0.43, v = cz(e) + 0.43; return [u, s.deck(u, v) + sort(e).high, v]; }, [u, y, v] = top(c), q = s.poles.get(c), low = Math.min(s.ground(u, v), s.deck(u, v));
		pylon(k, q.kind || 0, u, low, v, y, this.tone(c));
		const wire = (b, o, sag, n, end = o) => { for (let i = 0; i < n; i++) { const P = (t, h) => { const w = o + (end - o) * t, X = u + (b[0] - u) * t + w, Z = v + (b[2] - v) * t - w; return [X, Math.max(y + (b[1] - y) * t - Math.sin(t * Math.PI) * sag, s.ground(X, Z) + 0.2) + h, Z]; }, a = i / n, e = (i + 1) / n; k.quad(P(a, 0), P(e, 0), P(e, 0.026), P(a, 0.026), '#2a2f4f'); } };
		for (const e of q.to) if (e > c) { const b = top(e), l = Math.hypot(b[0] - u, b[2] - v); for (const o of [-1, 1]) wire(b, o * sort(c).wide, Math.min(0.5, 0.05 + l * 0.022), Math.max(6, Math.ceil(l * 1.2)), o * sort(e).wide); }
		for (const i of s.wired5(c)) { const t = s.sites[i], b = t.cells.reduce((p, e) => { const d = Math.hypot(cx(e) - x, cz(e) - z); return s.road[e] || d >= p[0] ? p : [d, e]; }, [9, -1])[1]; if (b >= 0) wire([cx(b), s.ground(cx(b), cz(b)) + 0.45, cz(b)], 0, 0.06, 6); }
	}
	/** Лінію струму змінено: перемальовуємо опори разом із сусідніми. */
	gridChanged(cells) { const s = this.sim, all = new Set(cells); for (const c of cells) { for (const e of s.poles.get(c)?.to || []) all.add(e); for (let b = -5; b <= 5; b += 5) for (let a = -5; a <= 5; a += 5) all.add(id(clamp(cx(c) + a, 0, N - 1), clamp(cz(c) + b, 0, N - 1))); } for (const c of all) this.dirty.add((cz(c) / CH | 0) * this.K + (cx(c) / CH | 0)); this.clearTrees(cells); }
	buildChunk(q) {
		const s = this.sim, k = new Kit(), K = this.K, x0 = (q % K) * CH, z0 = (q / K | 0) * CH;
		for (let z = z0; z < Math.min(N, z0 + CH); z++) for (let x = x0; x < Math.min(N, x0 + CH); x++) {
			const c = id(x, z); if (s.poles.size && s.poles.has(c)) this.poleCell(k, c, x, z); if (!s.road[c] && !s.rail[c] && !s.haltAt[c]) continue; this.roadCell(k, c, x, z); this.walkCell(k, c, x, z); this.railCell(k, c, x, z);
		}
		if (this.chunks[q]) { this.world.remove(this.chunks[q]); this.chunks[q].geometry.dispose(); this.chunks[q] = null; }
		if (k.p.length) { const m = this.chunks[q] = new THREE.Mesh(k.geo(), both); m.receiveShadow = m.castShadow = true; this.world.add(m); }
	}
	drawStations() {
		if (this.stops) this.world.remove(this.stops);
		this.decks = []; const g = this.stops = new THREE.Group(), s = this.sim;
		const set = (p, hue) => { const [q] = this.model(p.key, p.make), m = new THREE.Mesh(q, roof); m.castShadow = m.receiveShadow = true; m.add(this.rim(p.key, hue)); m.position.set(p.x, p.y, p.z); m.rotation.order = 'YXZ'; m.rotation.set(p.rx || 0, p.ry, 0); g.add(m); return m; };
		const put = (key, make, c, ry, lift) => set(this.part(key, make, c, ry, lift), this.tone(c));
		for (const st of s.stations) for (const p of this.platforms(st.tracks, st.axis)) { set(p, this.hues?.[s.whose(st)]); this.decks.push({ st: st.id, l: p.l, x: p.x, y: p.y, z: p.z, ry: p.ry }); }
		for (const q of s.halts) for (const p of this.stopParts(q)) set(p, this.tone(q.cells[0]));
		for (const q of s.sheds) { put('shed' + (q.lvl || 0), () => shed(q.lvl), q.cell, Math.atan2(DX[q.dir], DZ[q.dir]), 0.02); if (s.tight(q.cell)) { const m = g.children[g.children.length - 1]; m.scale.set(0.76, 0.85, 0.8); m.position.x -= DX[q.dir] * 0.1; m.position.z -= DZ[q.dir] * 0.1; } } // давнє депо впритул до навскісної колії: вужче й далі від рейок
		this.rows = []; this.aspects = []; this.aspectAt = 0; // залізничні світлофори: стоять праворуч від колії, лицем до потяга
		for (const [key, q] of s.sigMap) {
			const c = key >> 3, h = key & 7, d = bitsOf(s.rail[c]).find(e => e !== opp8(h)); if (d === undefined) continue; const tall = q.look === 'mast', [x, z] = railPoint(c, h, d, 0.1, 0.33), ry = Math.atan2(-DX[h], -DZ[h]); put(q.look, tall ? mast : dwarf, c, ry, 0);
			const m = g.children[g.children.length - 1]; m.position.set(x, s.deck(x, z) - 0.01, z); const o = tall ? 0.04 : 0.045, i = this.aspects.length; this.aspects.push([c, h, 'r']);
			for (const [lit, y] of tall ? [['y', 0.75], ['g', 0.675], ['r', 0.6]] : [['y', 0.215], ['g', 0.15], ['r', 0.085]]) this.rows.push([i, lit, x + Math.sin(ry) * o, m.position.y + y, z + Math.cos(ry) * o, tall]);
		}
		if (this.dots) this.dots.dispose(); this.dots = null;
		if (this.rows.length) { const b = this.dots = new THREE.InstancedMesh(this.dotGeo ||= new THREE.SphereGeometry(0.03, 10, 8), this.bulbLook ||= new THREE.MeshBasicMaterial(), this.rows.length); this.dotGeo.keep = true; b.frustumCulled = false; this.rows.forEach((l, i) => { b.setMatrixAt(i, new THREE.Matrix4().makeTranslation(l[2], l[3], l[4])); b.setColorAt(i, new THREE.Color()); }); g.add(b); }
		for (const q of this.sim.depots) put('depot' + (q.lvl || 0), () => depot(q.lvl), q.cell, Math.atan2(DX[q.dir], DZ[q.dir]), 0.02);
		this.lamps = [];
		for (const q of this.sim.lights) for (let d = 0; d < 4; d++) if (this.sim.road[q.cell] >> d & 1) { // стовп праворуч перед перехрестям
			const h = opp(d), x = DX[d] * 0.44 - DZ[h] * 0.37, z = DZ[d] * 0.44 + DX[h] * 0.37; put('light', lightPole, q.cell, Math.atan2(DX[d], DZ[d]), 0.03);
			const m = g.children[g.children.length - 1]; m.position.x += x; m.position.z += z; this.lamps.push([q, d & 1, m.position.x + DX[d] * 0.035, m.position.y + 0.425, m.position.z + DZ[d] * 0.035]);
		}
		if (this.bulbs) this.bulbs.dispose(); this.bulbs = null;
		if (this.lamps.length) {
			const b = this.bulbs = new THREE.InstancedMesh(this.bulbGeo ||= new THREE.SphereGeometry(0.042, 10, 8), this.bulbLook ||= new THREE.MeshBasicMaterial(), this.lamps.length); this.bulbGeo.keep = true; b.frustumCulled = false;
			this.lamps.forEach((l, i) => { b.setMatrixAt(i, new THREE.Matrix4().makeTranslation(l[2], l[3], l[4])); b.setColorAt(i, new THREE.Color()); }); g.add(b);
		}
		this.world.add(g);
	}

	/** Кольорові лінії маршрутів: [{color, lines}]. */
	drawRoutes(list) {
		if (this.lines) { this.world.remove(this.lines); this.lines.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.lines = null; }
		if (!list.length) return;
		const g = this.lines = new THREE.Group(), s = this.sim;
		list.forEach(({ color, lines }, j) => {
			const p = [], put = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w, y = q => q[2] ?? s.deck(q[0], q[1]) + 0.16; p.push(a[0] - nx, y(a), a[1] - nz, b[0] - nx, y(b), b[1] - nz, b[0] + nx, y(b), b[1] + nz, a[0] - nx, y(a), a[1] - nz, b[0] + nx, y(b), b[1] + nz, a[0] + nx, y(a), a[1] + nz); };
			for (const q of lines) for (let i = 0; i < q.n - (q.loop ? 0 : 1); i += 3) { const e = q.loop ? (i + 3 >= q.n ? 0 : i + 3) : Math.min(i + 3, q.n - 1); put([q.X[i], q.Z[i], q.Y?.[i]], [q.X[e], q.Z[e], q.Y?.[e]], 0.06 + (j % 3) * 0.015); }
			const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
			const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthTest: false, fog: false })); m.renderOrder = 5; m.frustumCulled = false; g.add(m);
		});
		this.world.add(g);
	}

	// --- Потяги ----------------------------------------------------------------------------
	model(key, make) { return this.kinds[key] ||= (() => { const g = make(), o = shell(g, 0.0085); g.keep = o.keep = true; return [g, o]; })(); }
	/** Кольори гравців для обведення споруд і транспорту або null, коли обводити не треба. */
	paintOwners(hues) {
		if (String(hues) === String(this.hues ?? null)) return; this.hues = hues; for (const q of this.big ? this.live.keys() : Array(this.K ** 2).keys()) this.dirty.add(q); this.stationsDirty = true;
		for (const s of this.sim.sites) if (s.kind === 'town' && !s.dead && s.civic.length) this.town(s, true);
	}
	/** Колір власника клітинки або порожньо. */
	tone(c) { const p = this.hues ? this.sim.ownerAt(c) : -1; return p < 0 ? '' : this.hues[p]; }
	/** Контур моделі key: темний, а у спільній грі ширший і кольору власника. */
	rim(key, hue, on = null) {
		const e = this.kinds[key], m = on || new THREE.Mesh(); let look = ink, geo = e[1];
		if (hue) { look = (this.rims ||= {})[hue] ||= new THREE.MeshBasicMaterial({ color: hue, side: THREE.BackSide }); if (!e[2]) { e[2] = shell(e[0], 0.024); e[2].keep = true; } geo = e[2]; }
		if (m.material !== look) m.material = look; if (m.geometry !== geo) m.geometry = geo; return m;
	}
	/** Ставить машину на дорогу колесами: нахил уздовж і впоперек схилу. */
	/** Ставить машину на дорогу з нахилом. flat: рівень двору складу, де земля нерівна, а асфальт рівний. */
	seat(m, x, z, ax, az, bx, bz, flat) {
		if (flat !== undefined) { m.position.set(x, flat + 0.057, z); m.rotation.order = 'YXZ'; m.rotation.set(0, Math.atan2(ax - bx, az - bz), 0); return; }
		const s = this.sim, l = Math.hypot(ax - bx, az - bz) || 1, ay = s.deck(ax, az), by = s.deck(bx, bz), rx = (az - bz) / l * 0.07, rz = -(ax - bx) / l * 0.07, r = s.deck(x + rx, z + rz), q = s.deck(x - rx, z - rz), mid = s.deck(x, z);
		m.position.set(x, Math.max(mid, (ay + by) / 2, (r + q) / 2) + (Math.abs(ay - by) + Math.abs(r - q) > 0.002 ? 0.064 : 0.057), z); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan2(ay - by, l), Math.atan2(ax - bx, az - bz), Math.atan2(r - q, 0.14));
	}
	drawTrains(dt) {
		const s = this.sim, seen = new Set();
		for (const t of s.trains) {
			seen.add(t.id); let e = this.trainMeshes.get(t.id);
			if (!e) { e = { g: new THREE.Group(), cars: [], puff: 0 }; this.world.add(e.g); this.trainMeshes.set(t.id, e); }
			e.g.visible = t.state !== 'depot' && !!t.path; if (!e.g.visible) continue; const paint = s.route(t.route)?.color, n = t.cars.length;
			for (let i = 0; i <= t.cars.length; i++) {
				const w = t.cars[i - 1], key = i ? `w:${w.cargo}:${w.n >= 1 ? 1 : 0}${w.cargo === 'pax' ? paint : ''}` : `l:${t.model}${paint}`; let m = e.cars[i];
				if (!m || m.userData.key !== key) {
					const [geo, out] = this.model(key, () => (i ? wagon(w.cargo, w.n >= 1, paint) : loco(t.model, paint)));
					if (!m) { m = e.cars[i] = new THREE.Mesh(geo, toon); m.castShadow = m.receiveShadow = true; m.add(new THREE.Mesh(out, ink)); e.g.add(m); } else { m.geometry = geo; m.children[0].geometry = out; }
					m.userData.key = key;
				}
				const o = t.s - (t.rev ? pushOffset(i, n) : carOffset(i)), r = i ? 0.15 : 0.2, w2 = t.rev ? -r : r, [ax, az] = s.at(t.path, o + w2), [bx, bz] = s.at(t.path, o - w2), ay = s.deck(ax, az), by = s.deck(bx, bz);
				m.visible = o > 0.05 && o < t.path.len - 0.05; if (Math.hypot(ax - bx, az - bz) < 0.01) continue; // ще або вже в депо
				m.position.set((ax + bx) / 2, (ay + by) / 2 + 0.086, (az + bz) / 2);
				if (t.v > 0.1) m.position.y += Math.sin(this.time * 14 + i * 2) * 0.004;
				m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(ax - bx, az - bz); m.rotation.x = -Math.atan2(ay - by, Math.hypot(ax - bx, az - bz));
			}
			while (e.cars.length > t.cars.length + 1) e.g.remove(e.cars.pop());
			if (SMOKY.has(t.model) && !(this.cab && this.follow === t.id) && e.g.visible && t.state !== 'lost') { e.puff -= dt * (0.6 + t.v * 1.4); if (e.puff < 0) { e.puff = STEAM(t.model) ? 0.3 : 0.55; const old = STEAM(t.model), p = e.cars[0].position, r = e.cars[0].rotation.y; if (e.cars[0].visible) this.emit(p.x + Math.sin(r) * (old ? 0.29 : -0.17), p.y + (old ? 0.42 : 0.3), p.z + Math.cos(r) * (old ? 0.29 : -0.17), old ? 1 : 0.6, old ? 0.045 : 0.03); } }
		}
		for (const t of s.cars) { // машини лежать у тому самому списку: номери спільні з потягами
			seen.add(t.id); let e = this.trainMeshes.get(t.id);
			if (!e) { e = { g: new THREE.Group(), cars: [], puff: 0 }; this.world.add(e.g); this.trainMeshes.set(t.id, e); }
			const w = t.cars[0], paint = s.route(t.route)?.color, key = `c:${t.type}:${w.cargo}:${w.n >= 1 ? 1 : 0}${paint}`; let m = e.cars[0];
			if (!m || m.userData.key !== key) {
				const [geo, out] = this.model(key, () => car(t.type, w.cargo, w.n >= 1, paint));
				if (!m) { m = e.cars[0] = new THREE.Mesh(geo, toon); m.castShadow = m.receiveShadow = true; m.add(new THREE.Mesh(out, ink)); e.g.add(m); } else { m.geometry = geo; m.children[0].geometry = out; }
				m.userData.key = key;
			}
			const p = t.path, inn = p?.yard & 2 && t.s > p.in1 - 0.32, off = p?.yard & 1 && t.s < p.out0 + 0.32; e.g.visible = t.state !== 'depot' && !!p && !(inn && t.s > p.dark) && !(off && t.s < 0.08); if (!e.g.visible) continue; // у гаражі машину не видно
			const yard = inn ? p.states[p.states.length - 1] >> 2 : off ? p.states[0] >> 2 : -1, [x, z] = s.at(t.path, t.s), [ax, az] = s.at(t.path, t.s + 0.1), [bx, bz] = s.at(t.path, t.s - 0.1), ay = s.deck(ax, az), by = s.deck(bx, bz);
			this.seat(m, x, z, ax, az, bx, bz, yard < 0 ? undefined : s.deck(cx(yard), cz(yard))); if (t.v > 0.1) m.position.y += Math.sin(this.time * 18 + t.id) * 0.003;
			if (t.v > 0.5 && !this.wet && s.roadKind[id(Math.round(x), Math.round(z))] === 0) { e.puff -= dt; if (e.puff < 0) { e.puff = 0.3; this.emit(bx, by + 0.04, bz, -1, 0.02); } } // курява з ґрунтівки
		}
		for (const t of s.ships) {
			seen.add(t.id); let e = this.trainMeshes.get(t.id);
			if (!e) { e = { g: new THREE.Group(), cars: [], puff: 0 }; this.world.add(e.g); this.trainMeshes.set(t.id, e); }
			const n = t.cars.reduce((a, w) => a + w.n, 0), w = t.cars.reduce((a, b) => (b.n > a.n ? b : a)), level = n < 1 ? 0 : Math.ceil(n / (t.cars.length * WAGON_CAP) * 3), paint = s.route(t.route)?.color, key = `s:${t.ship}:${level ? w.cargo : ''}${level}${paint}`; let m = e.cars[0];
			if (!m || m.userData.key !== key) {
				const [geo, out] = this.model(key, () => ship(t.ship, w.cargo, level, paint));
				if (!m) { m = e.cars[0] = new THREE.Mesh(geo, toon); m.castShadow = m.receiveShadow = true; m.add(new THREE.Mesh(out, ink)); e.g.add(m); } else { m.geometry = geo; m.children[0].geometry = out; }
				m.userData.key = key;
			}
			e.g.visible = t.state !== 'depot'; if (!e.g.visible) continue;
			let x, z, yaw;
			if (t.path) { [x, z] = s.at(t.path, t.s); const [ax, az] = s.at(t.path, Math.min(t.path.len, t.s + 0.25)), [bx, bz] = s.at(t.path, Math.max(0, Math.min(t.s, t.path.len - 0.1) - 0.25)); yaw = Math.atan2(ax - bx, az - bz); }
			else if (t.state === 'lost' && t.from) { [x, z] = t.from; yaw = e.yaw ?? 0.8; } // після завантаження чекає там, де зупинився
			else { const q = s.stop(t.stops[t.next]), b = s.berth(q); x = cx(b); z = cz(b); yaw = Math.atan2(-DX[q.side], -DZ[q.side]); }
			const turn = Math.atan2(Math.sin(yaw - (e.yaw ?? yaw)), Math.cos(yaw - (e.yaw ?? yaw))); e.yaw = (e.yaw ?? yaw) + turn * (1 - Math.exp(-1.6 * dt)); // корабель повертає плавно
			m.position.set(x, 0.05 + Math.sin(this.time * 1.4 + t.id) * 0.015, z); m.rotation.order = 'YXZ'; m.rotation.set(Math.sin(this.time * 1.1 + t.id) * 0.012, e.yaw, Math.sin(this.time * 0.9 + t.id) * 0.02 - turn * 0.06);
			if (t.v > 0.2) { e.puff -= dt; if (e.puff < 0) { e.puff = 0.28; const back = [0.45, 0.62, 0.85, 0.85, 0.75, 0.92, 0.95, 0.66, 0.68, 0.85, 0.7, 0.97, 0.62, 1.05][t.ship]; this.emit(x - Math.sin(e.yaw) * back, 0.03, z - Math.cos(e.yaw) * back, 1, 0.03); if (t.ship === 1) this.emit(x - Math.sin(e.yaw) * 0.33, 0.7, z - Math.cos(e.yaw) * 0.33, 0.6, 0.05); } }
		}
		for (const t of s.planes) {
			seen.add(t.id); let e = this.trainMeshes.get(t.id);
			if (!e) { e = { g: new THREE.Group(), cars: [], puff: 0 }; this.world.add(e.g); this.trainMeshes.set(t.id, e); }
			e.g.visible = t.state !== 'depot'; if (!e.g.visible) continue;
			const q = s.pose(t), w = t.cars.reduce((a, b) => (b.n > a.n ? b : a)), full = w.n >= 1, paint = s.route(t.route)?.color, high = q.air && (!t.path || (t.s > t.path.marks.lift + 1.2 && t.s < t.path.marks.touch - 3)), key = `a:${t.plane}:${full ? w.cargo : ''}${paint}${high ? 'up' : ''}`; let m = e.cars[0];
			if (!m || m.userData.key !== key) {
				const [geo, out] = this.model(key, () => plane(t.plane, w.cargo, full, paint, !high));
				if (!m) { m = e.cars[0] = new THREE.Mesh(geo, toon); m.castShadow = m.receiveShadow = true; m.add(new THREE.Mesh(out, ink)); e.g.add(m); } else { m.geometry = geo; m.children[0].geometry = out; }
				if (m.userData.model !== t.plane) { for (const p of m.userData.props || []) m.remove(p); m.userData.model = t.plane; m.userData.props = PROPS[t.plane].map(p => { const o = new THREE.Mesh(this.model('prop', propeller)[0], toon); o.position.set(...p); m.add(o); return o; }); }
				m.userData.key = key;
			}
			for (const p of m.userData.props) p.rotation.z += dt * (t.path ? 22 : t.state === 'run' ? 8 : 0);
			m.position.set(q.x, q.y, q.z); m.rotation.order = 'YXZ'; m.rotation.set(-q.pitch, q.yaw, q.roll);
			if (!PROPS[t.plane].length && t.plane !== 14 && high) { e.puff -= dt; if (e.puff < 0) { e.puff = 0.1; for (const o of [-0.3, 0.3]) this.emit(q.x - Math.sin(q.yaw) * 0.6 + Math.cos(q.yaw) * o, q.y + 0.1, q.z - Math.cos(q.yaw) * 0.6 - Math.sin(q.yaw) * o, 1, 0.018); } }
		}
		for (const [i, e] of this.trainMeshes) if (!seen.has(i)) { this.world.remove(e.g); this.trainMeshes.delete(i); }
		if (this.hues || this.rimmed) { this.rimmed = !!this.hues; for (const t of s.fleet()) for (const m of this.trainMeshes.get(t.id)?.cars || []) this.rim(m.userData.key, this.hues?.[s.whose(t)], m.children[0]); }
	}
	emit(x, y, z, white, size) { if (this.smoke.length < 250 && this.gfx?.smoke !== false) this.smoke.push({ x, y, z, white, size, t: 0, a: Math.random() * 6 }); }
	burst(c, color = 1) { for (let i = 0; i < 3; i++) this.emit(cx(c) + Math.random() - 0.5, this.sim.deck(cx(c), cz(c)) + 0.05, cz(c) + Math.random() - 0.5, color, 0.045); }
	/** Листочки, що падають із дерев біля камери. */
	leaves(dt) {
		const m = this.forced.month ?? (this.sim.time / MONTH) % 12; if (!(this.mood.season || this.forced.month !== undefined) || m < 9.8 || m > 11.2 || this.dist > 45) return;
		for (let i = Math.min(12, dt * 700); i > Math.random(); i--) {
			const r = this.dist * 0.55, x = Math.round(this.look.x + (Math.random() - 0.5) * 2 * r), z = Math.round(this.look.z + (Math.random() - 0.5) * 2 * r); if (x < 0 || z < 0 || x >= N || z >= N) continue;
			const own = (this.treeAt.get(id(x, z)) || []).filter(q => q[0] !== 1), q = own[Math.random() * own.length | 0]; if (!q || this.smoke.length > 200) continue;
			const y = this.sim.ground(q[2], q[3]); this.smoke.push({ x: q[2] + (Math.random() - 0.5) * 0.3, y: y + 0.25 + Math.random() * 0.25, z: q[3] + (Math.random() - 0.5) * 0.3, low: y + 0.03, t: 0, a: Math.random() * 6, leaf: ['#f0912a', '#e2622a', '#f5bd3a'][Math.random() * 3 | 0] });
		}
	}
	drawSmoke(dt) {
		const m = new THREE.Matrix4(), k = new THREE.Color(); let i = 0;
		this.smoke = this.smoke.filter(p => (p.t += dt) < 2.2);
		for (const p of this.smoke) {
			if (p.leaf) { const e = 0.026 * Math.min(1, (2.2 - p.t) * 4); m.makeScale(e, e * 0.45, e * 0.75).setPosition(p.x + Math.sin(p.a + p.t * 4) * 0.07 + p.t * 0.06, Math.max(p.low, p.y - p.t * 0.28), p.z + Math.cos(p.a + p.t * 3) * 0.05); this.puffs.setMatrixAt(i, m); this.puffs.setColorAt(i, k.set(p.leaf)); i++; continue; }
			if (p.jet) { const e = p.t / 0.5, [a, b] = p.jet; if (e > 1) { p.t = 9; continue; } const r = p.size * (1 + e * 0.6); m.makeScale(r, r, r).setPosition(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(e * 3.14) * 0.16, a[2] + (b[2] - a[2]) * e); this.puffs.setMatrixAt(i, m); this.puffs.setColorAt(i, k.set('#bfeaff')); i++; continue; }
			if (p.fire) { const e = p.t / 0.75; if (e > 1) { p.t = 9; continue; } const r = p.size * (1.1 - e); m.makeScale(r, r * 1.7, r).setPosition(p.x + Math.sin(p.a + p.t * 9) * 0.03, p.y + e * 0.3, p.z); this.puffs.setMatrixAt(i, m); this.puffs.setColorAt(i, k.set(e < 0.3 ? '#ffe36b' : e < 0.65 ? '#ff9d2e' : '#ff5a2b')); i++; continue; }
			const t = p.t / 2.2, r = p.size * (0.6 + t * 2.4) * (t > 0.6 ? (1 - t) / 0.4 : 1);
			m.makeScale(r, r, r).setPosition(p.x + t * 0.35 + Math.sin(p.a + t * 4) * 0.05, p.y + t * 0.9, p.z + t * 0.12);
			this.puffs.setMatrixAt(i, m); this.puffs.setColorAt(i, k.set(p.white < 0 ? '#cfb084' : p.white > 0.8 ? '#ffffff' : p.white > 0.3 ? '#c5c9d6' : '#8f94a8')); i++;
		}
		this.puffs.count = i; this.puffs.instanceMatrix.needsUpdate = true; this.puffs.instanceColor.needsUpdate = true;
	}
	/** Підсвітка клітинок: [[клітинка, колір]]. */
	mark(list) {
		const m = new THREE.Matrix4(), k = new THREE.Color(), n = this.tiles.count = Math.min(400, list.length);
		for (let i = 0; i < n; i++) { const [c, col] = list[i]; m.setPosition(cx(c), this.sim.deck(cx(c), cz(c)) + 0.13, cz(c)); this.tiles.setMatrixAt(i, m); this.tiles.setColorAt(i, k.set(col)); }
		this.tiles.instanceMatrix.needsUpdate = true; if (this.tiles.instanceColor) this.tiles.instanceColor.needsUpdate = true;
	}

	// --- Камера ---------------------------------------------------------------------------
	pan(dx, dy) { // у пікселях екрана
		const k = this.dist * 0.0011 * 900 / this.canvas.clientHeight, c = Math.cos(this.yawGoal), s = Math.sin(this.yawGoal), f = dy / Math.sin(this.pitch);
		this.goal.x = clamp(this.goal.x - (dx * c + f * s) * k, 0, N); this.goal.z = clamp(this.goal.z - (f * c - dx * s) * k, 0, N); this.follow = null; this.cab = false;
	}
	zoom(f) { this.distGoal = clamp(this.distGoal * f, this.free ? 2.2 : 4.5, this.big ? 180 : 150 * Math.max(1, N / 64)); }
	turn(a, b = 0) { this.yawGoal += a; this.pitchGoal = clamp(this.pitchGoal + b, this.free ? 0.04 : 0.3, 1.45); }
	focus(x, z, d) { this.goal.set(x, 0, z); if (d) this.distGoal = d; this.follow = null; this.cab = false; }
	size() {
		const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (w === this.w && h === this.h && this.side === this.sided) return;
		// side: скільки пікселів ліворуч закриває меню
		this.w = w; this.h = h; this.sided = this.side; if (this.side) this.cam.setViewOffset(w, h, -this.side / 2, 0, w, h); else this.cam.clearViewOffset(); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
	}
	camera(dt) {
		const t = this.follow !== null && this.sim.mover(this.follow), e = t && this.trainMeshes.get(t.id), a = 1 - Math.exp(-9 * dt);
		if (!t) { this.follow = null; this.cab = false; }
		if (e && this.cab && e.g.visible) {
			const L = e.cars[0], y = L.rotation.y; let d = y - (this.cabYaw ?? y); d = Math.atan2(Math.sin(d), Math.cos(d)); this.cabYaw = (this.cabYaw ?? y) + d * (1 - Math.exp(-5 * dt));
			const sx = Math.sin(this.cabYaw), sz = Math.cos(this.cabYaw); this.cam.fov = 62; this.cam.updateProjectionMatrix();
			this.cam.position.set(L.position.x - sx * 0.1, L.position.y + (t.plane !== undefined ? 0.55 : t.ship !== undefined ? 0.95 : t.type === undefined ? 0.46 : 0.31), L.position.z - sz * 0.1); if (t.plane !== undefined) { this.cam.position.x -= sx * 1.1; this.cam.position.z -= sz * 1.1; } this.cam.lookAt(L.position.x + sx * 1.6, L.position.y + 0.16, L.position.z + sz * 1.6);
			this.look.copy(L.position); this.goal.copy(L.position); this.shade(16); return;
		}
		this.cabYaw = undefined; if (this.cam.fov !== (this.lens || 38)) { this.cam.fov = this.lens || 38; this.cam.updateProjectionMatrix(); }
		if (e && e.cars[0] && e.g.visible) this.goal.copy(e.cars[0].position);
		this.look.x += (this.goal.x - this.look.x) * a; this.look.z += (this.goal.z - this.look.z) * a;
		this.look.y += ((e && t.plane !== undefined && e.cars[0] && e.g.visible ? e.cars[0].position.y : Math.max(0, this.sim.ground(this.look.x, this.look.z))) - this.look.y) * a;
		this.dist += (this.distGoal - this.dist) * a; this.yaw += (this.yawGoal - this.yaw) * a; this.pitch += (this.pitchGoal - this.pitch) * a;
		const r = Math.cos(this.pitch) * this.dist, p = this.cam.position.set(this.look.x + Math.sin(this.yaw) * r, this.look.y + Math.sin(this.pitch) * this.dist, this.look.z + Math.cos(this.yaw) * r);
		p.y = Math.max(p.y, this.sim.ground(p.x, p.z) + 0.6); this.cam.lookAt(this.look);
		if (!this.big) { const k = Math.max(N / 64, this.dist / 62), f = this.scene.fog; if (f.far !== 150 * k) { f.near = 60 * k; f.far = 150 * k; this.sea.uniforms.fog.value.set(f.near, f.far); } } // здалеку серпанок відступає, щоб острів було видно весь
		this.shade(clamp(this.dist * 0.85, 7, this.dist > 90 ? 74 : 46));
	}
	shade(r) { // тінь лише там, куди дивиться камера
		const c = this.sun.shadow.camera, step = r / 32, x = Math.round(this.look.x / step) * step, z = Math.round(this.look.z / step) * step;
		this.sun.target.position.set(x, 0, z); this.sun.position.set(x + this.offset.x, this.offset.y, z + this.offset.z); this.sun.target.updateMatrixWorld();
		if (Math.abs(c.right - r) > r * 0.06) { c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); }
	}
	ray(px, py) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(px / this.canvas.clientWidth * 2 - 1, 1 - py / this.canvas.clientHeight * 2), this.cam); return r.ray; }
	/** Клітинка під курсором або -1. */
	pick(px, py) { const p = this.spot(px, py); return p ? id(Math.round(p[0]), Math.round(p[1])) : -1; }
	/** Точка острова під курсором [x, z] або null. */
	spot(px, py) {
		const { origin: o, direction: d } = this.ray(px, py); let t = 0;
		for (let i = 0; i < 900; i++) {
			const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, inside = x > -0.5 && z > -0.5 && x < N - 0.5 && z < N - 0.5, h = inside ? Math.max(0, this.sim.ground(x, z)) : 0;
			if (y <= h) return inside ? [x, z] : null;
			t += Math.max(0.04, Math.min(1.5, (y - (y > 6 ? 5 : h)) * 0.5)); if (t > 600) break;
		}
		return null;
	}
	/** Екранні координати точки світу або null, якщо вона позаду камери. */
	screen(x, y, z) { const v = (this.tmp ||= new THREE.Vector3()).set(x, y, z).project(this.cam); return v.z > 1 ? null : [(v.x + 1) / 2 * this.canvas.clientWidth, (1 - v.y) / 2 * this.canvas.clientHeight]; }
	pickTrain(px, py) {
		let best = 26, hit = null;
		for (const [i, e] of this.trainMeshes) if (e.g.visible) for (const c of e.cars) { if (!c.visible) continue; const p = this.screen(c.position.x, c.position.y + 0.15, c.position.z); if (p) { const d = Math.hypot(p[0] - px, p[1] - py); if (d < best) { best = d; hit = i; } } }
		return hit;
	}

	frame(dt, play) {
		this.twist(dt);
		this.time += dt; this.size(); this.sea.uniforms.time.value = this.time;
		const here = q => !this.big || this.live.has(q); for (const q of this.soilDirty) if (here(q)) this.soilChunk(q); this.soilDirty.clear();
		for (const q of this.dirty) if (here(q)) this.buildChunk(q); this.dirty.clear();
		if (this.stationsDirty) { this.drawStations(); this.stationsDirty = false; }
		if (this.bulbs) { const c = this.tint ||= new THREE.Color(); this.lamps.forEach(([q, a], i) => this.bulbs.setColorAt(i, c.set(q.green !== a ? '#ff3b30' : q.gap > 0 ? '#ffc21a' : '#35e06a'))); this.bulbs.instanceColor.needsUpdate = true; }
		if (this.dots && this.time > this.aspectAt) {
			this.aspectAt = this.time + 0.15; const c = this.tint ||= new THREE.Color(), on = { g: '#35e06a', y: '#ffc21a', r: '#ff3b30' }, off = { g: '#12402a', y: '#4a3a10', r: '#4a1614' };
			for (const a of this.aspects) a[2] = this.sim.aspect(a[0], a[1]); this.rows.forEach(([i, lit], k) => { const now = this.aspects[i][2], is = now === lit; this.dots.setColorAt(k, c.set(is ? on[lit] : off[lit])); }); this.dots.instanceColor.needsUpdate = true;
		}
		this.drawTrains(dt * play); this.drawPeople(dt * play);
		for (const { w, q, s } of this.spins) if (play && (s.busy !== false)) w.rotation[q.axis] += q.speed * dt * Math.min(play, 2);
		for (const v of this.vents) { v.t -= dt * play; if (v.t < 0) { v.t = 0.55 + Math.random() * 0.3; if (v.s.busy || SITES[v.s.kind].plant) this.emit(v.x, v.y, v.z, v.white, v.size || 0.075); } }
		if (play) this.leaves(dt); this.drawSmoke(dt * Math.max(play, 0.5));
		if (this.big) for (const c of this.clouds) { const w = (v, m) => m - 60 + (((v - m + 60) % 120) + 120) % 120; c.position.set(w(c.position.x + dt * 0.35, this.look.x), 11, w(c.position.z, this.look.z)); }
		else this.clouds.forEach((c, i) => { c.position.x += dt * 0.35; if (c.position.x > N + 8) { c.position.x = -8; c.position.z = (c.position.z + 17) % N; } });
		this.boats.forEach((b, i) => { const a = b.userData.a + this.time * 0.012 * (i % 2 ? 1 : -1), r = N / 2 + 4 + i * 2; b.position.set(N / 2 + Math.cos(a) * r, Math.sin(this.time * 1.3 + i) * 0.04, N / 2 + Math.sin(a) * r); b.rotation.set(Math.sin(this.time + i) * 0.06, -a + (i % 2 ? 0 : Math.PI), Math.cos(this.time * 0.8 + i) * 0.06); });
		this.stepRisers(dt); this.stepChain(dt); if (this.pop) { this.pop.t += dt; const t = Math.min(1, this.pop.t / 0.7); this.pop.m.scale.setScalar(1.12 * (1 + Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * 2.1)) || 0.01); if (t === 1) this.pop = null; }
		this.camera(dt); this.atmosphere(dt); if (this.big) { this.stream(); if (this.time > (this.bankAt || 0)) { this.bankAt = this.time + 0.4; this.nearShores(); } } this.gl.render(this.scene, this.cam);
	}
}
Object.assign(View.prototype, peopleMethods, ghostMethods, tileMethods, chainMethods, lightMethods, shoreMethods);

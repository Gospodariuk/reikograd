// Мультяшні моделі: усе складено з простих форм у коді, без зовнішніх файлів.
import * as THREE from 'three';
import { CARGO, random } from './sim.js';
import { works, engine, freight } from './works.js';
import { lateLoco, lateCar, lateShip, dart } from './rides.js';
import { newLoco, newCar, newShip, newPlane } from './fleet.js';

const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
export const both = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
/** Спільні для всього острова сили пір року, 0..1. */
export const season = { snow: { value: 0 }, autumn: { value: 0 }, spring: { value: 0 }, bare: { value: 0 } };
/** Крона (crown = 1) стискається до гілок, коли опадає листя; у кожного дерева свій час. */
const SHED = 'attribute float crown; uniform float uBare;\n', DROP = `
	#ifdef USE_INSTANCING
		float late = fract(sin(dot(floor(instanceMatrix[3].xz * 40.), vec2(12.98,78.23))) * 43758.5) * .5;
		transformed = mix(transformed, vec3(0., .36, 0.), crown * smoothstep(late, late + .5, uBare));
	#endif
`;
function shedding(m) {
	m.customProgramCacheKey = () => 'shed-' + m.type;
	m.onBeforeCompile = s => { s.uniforms.uBare = season.bare; s.vertexShader = SHED + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + DROP); };
	return m;
}
/** Ті самі мальовані кольори, але земля, листя й дахи змінюються з порою року. */
function seasonal(kind, look) {
	const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
	m.customProgramCacheKey = () => 'season-' + kind;
	m.onBeforeCompile = s => {
		Object.assign(s.uniforms, { uSnow: season.snow, uAutumn: season.autumn, uSpring: season.spring, uBare: season.bare });
		if (kind === 'leaf') s.vertexShader = SHED + s.vertexShader;
		s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp; varying vec2 vSeed;').replace('#include <begin_vertex>', `#include <begin_vertex>${kind === 'leaf' ? DROP : ''}
			vec4 sw = vec4(transformed, 1.); vec3 sn = objectNormal; vSeed = vec2(0.);
			#ifdef USE_INSTANCING
				sw = instanceMatrix * sw; sn = mat3(instanceMatrix) * sn; vSeed = instanceMatrix[3].xz;
			#endif
			vW = (modelMatrix * sw).xyz; vUp = normalize(mat3(modelMatrix) * sn).y;`);
		s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
			varying vec3 vW; varying float vUp; varying vec2 vSeed; uniform float uSnow, uAutumn, uSpring;
			float sh(vec2 a){ return fract(sin(dot(a, vec2(12.98,78.23)))*43758.5); }
			float sno(vec2 a){ vec2 i=floor(a), f=fract(a); f=f*f*(3.-2.*f); return mix(mix(sh(i),sh(i+vec2(1,0)),f.x), mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x), f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
			{ vec3 q = diffuseColor.rgb; float green = smoothstep(.03, .14, q.g - max(q.r, q.b)); ${look} diffuseColor.rgb = q; }`);
	};
	return m;
}
export const ground = seasonal('ground', `
	float n = sno(vW.xz * .55);
	q = mix(q, mix(vec3(.62,.44,.07), vec3(.46,.42,.09), n), green * uAutumn * .62);
	vec2 cell = floor(vW.xz * 7.); float dot1 = step(.975, sh(cell)) * step(length(fract(vW.xz * 7.) - .5), .33);
	q = mix(q, sh(cell + 3.) > .6 ? vec3(1.,.42,.6) : sh(cell + 5.) > .5 ? vec3(1.,.8,.12) : vec3(1.), green * uSpring * dot1);
	q = mix(q, vec3(.74,.86,.97), smoothstep(n - .12, n + .12, uSnow * 1.25 - .12) * smoothstep(.45, .75, vUp) * mix(.55, .92, green) * step(.12, vW.y));`);
export const leaf = seasonal('leaf', `
	float h = sh(floor(vSeed * 40.)), pine = step(.28, q.b / max(q.g, .01)), soft = green * (1. - pine);
	q = mix(q, (h > .66 ? vec3(.86,.25,.03) : h > .3 ? vec3(.92,.5,.04) : vec3(.66,.09,.04)) * (.75 + q.g * .5), soft * uAutumn * .9);
	q = mix(q, vec3(1.,.5,.66), soft * uSpring * step(.72, h) * .85);
	q = mix(q, vec3(.5,.62,.66), soft * uSnow * .55);
	q = mix(q, vec3(.86,.94,1.), smoothstep(.15, .45, vUp) * uSnow * .9);`);
export const roof = seasonal('roof', 'q = mix(q, vec3(.86,.94,1.), smoothstep(.35, .6, vUp) * uSnow * .82);');
export const ink = new THREE.MeshBasicMaterial({ color: '#2a2f4f', side: THREE.BackSide });
export const leafInk = shedding(new THREE.MeshBasicMaterial({ color: '#2a2f4f', side: THREE.BackSide })), leafShade = shedding(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));

/** Збирає форми з кольором в одну геометрію. */
/** Сипучі вантажі та колір їхніх вагонів. */
const BULK = { coal: '#6f86a6', iron: '#b5794f', grain: '#69b04a', copper: '#8a6f5c', bauxite: '#7a829f', stone: '#c9812a', sand: '#5f86b8', quartz: '#7f5fb0', uranium: '#5a7a3a', lithium: '#2f8f88', titan: '#5b56a8', moon: '#4b45a8', rubber: '#8a6a4a' };
export class Kit {
	constructor() { this.p = []; this.c = []; this.m = new THREE.Matrix4(); this.k = new THREE.Color(); }
	add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
		const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, v = new THREE.Vector3();
		this.m.makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z); this.k.set(color);
		for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(this.m); this.p.push(v.x, v.y, v.z); this.c.push(this.k.r, this.k.g, this.k.b); }
		return this;
	}
	/** Брусок: центр основи в (x, y, z). */
	box(w, h, d, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, rx, ry, rz); }
	cyl(r0, r1, h, color, x = 0, y = 0, z = 0, n = 10) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n), color, x, y + h / 2, z); }
	/** Циліндр уздовж осі z або x. */
	tube(r, len, color, x, y, z, alongX = false, n = 10) { return this.add(new THREE.CylinderGeometry(r, r, len, n), color, x, y, z, alongX ? 0 : Math.PI / 2, 0, alongX ? Math.PI / 2 : 0); }
	ball(r, color, x, y, z, detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, x, y, z); }
	/** Двосхилий дах, гребінь уздовж z. */
	roof(w, h, d, color, x = 0, y = 0, z = 0, ry = 0) {
		const a = w / 2, b = d / 2, g = new THREE.BufferGeometry();
		const A = [-a, 0, -b], B = [a, 0, -b], C = [0, h, -b], D = [-a, 0, b], E = [a, 0, b], F = [0, h, b];
		g.setAttribute('position', new THREE.Float32BufferAttribute([A, C, B, D, E, F, A, D, F, A, F, C, B, C, F, B, F, E, A, B, E, A, E, D].flat(), 3));
		return this.add(g, color, x, y, z, 0, ry);
	}
	tri(a, b, c, color) { this.k.set(color); this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.c.push(this.k.r, this.k.g, this.k.b); return this; }
	quad(a, b, c, d, color) { return this.tri(a, b, c, color).tri(a, c, d, color); }
	geo() {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
		g.computeVertexNormals(); return g;
	}
}
/** Та сама форма, роздута назовні: темний контур мальованого стилю. */
export function shell(geo, t = 0.014) {
	const p = geo.attributes.position, n = geo.attributes.normal, sum = new Map(), key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
	for (let i = 0; i < p.count; i++) {
		const k = key(i), s = sum.get(k) || sum.set(k, { v: new THREE.Vector3(), seen: new Set() }).get(k), q = `${n.getX(i).toFixed(1)},${n.getY(i).toFixed(1)},${n.getZ(i).toFixed(1)}`;
		if (!s.seen.has(q)) { s.seen.add(q); s.v.x += n.getX(i); s.v.y += n.getY(i); s.v.z += n.getZ(i); }
	}
	const out = new Float32Array(p.count * 3);
	for (let i = 0; i < p.count; i++) {
		const v = sum.get(key(i)).v, l = v.length() || 1;
		out[i * 3] = p.getX(i) + v.x / l * t * 1.4; out[i * 3 + 1] = p.getY(i) + v.y / l * t * 1.4; out[i * 3 + 2] = p.getZ(i) + v.z / l * t * 1.4;
	}
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); return g;
}
export function solid(geo, t) {
	const m = new THREE.Mesh(geo, roof); m.castShadow = m.receiveShadow = true;
	if (t !== 0) m.add(new THREE.Mesh(shell(geo, t), ink));
	return m;
}

// --- Рослини й будинки -----------------------------------------------------------
export function trees() {
	const bough = (k, color, y, len, tilt) => { // гілки ховаються в кроні й видні, коли листя опало
		const g = () => new THREE.CylinderGeometry(0.009, 0.019, len, 4), u = Math.sin(tilt) * len / 2, v = y + Math.cos(tilt) * len / 2;
		return k.add(g(), color, -u, v, 0, 0, 0, tilt).add(g(), color, u, v + 0.03, 0, 0, 0, -tilt).add(g(), color, 0, v + 0.05, u, tilt).add(g(), color, 0, v + 0.01, -u, -tilt);
	};
	const crown = (k, add) => { const n = k.p.length / 3, g = add(k).geo(); g.setAttribute('crown', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, (_, i) => (i < n ? 0 : 1)), 1)); return g; };
	const a = crown(bough(new Kit().cyl(0.045, 0.035, 0.22, '#8a5a3c', 0, 0, 0, 5).cyl(0.032, 0.012, 0.26, '#8a5a3c', 0, 0.2, 0, 5), '#8a5a3c', 0.24, 0.2, 0.75), k => k.ball(0.2, '#4fb04a', 0, 0.36, 0).ball(0.14, '#6cc655', 0.09, 0.47, 0.05));
	const b = crown(new Kit().cyl(0.04, 0.035, 0.16, '#7a4c34', 0, 0, 0, 5).cyl(0.2, 0.02, 0.32, '#2f8f5b', 0, 0.12, 0, 7).cyl(0.16, 0.01, 0.28, '#3aa368', 0, 0.3, 0, 7).cyl(0.11, 0, 0.24, '#4bb877', 0, 0.46, 0, 7), k => k); // ялинка стоїть зеленою весь рік
	const c = crown(bough(new Kit().cyl(0.03, 0.025, 0.26, '#f3ead8', 0, 0, 0, 5).cyl(0.024, 0.01, 0.26, '#f3ead8', 0, 0.24, 0, 5), '#e2d6c0', 0.29, 0.16, 0.65), k => k.ball(0.15, '#a4d64a', 0, 0.38, 0).ball(0.12, '#c0e35c', -0.06, 0.52, 0.03));
	return [a, b, c];
}
function windows(k, w, h, d, y, color = '#ffe9a3') {
	for (const s of [-1, 1]) { k.box(0.07, 0.09, 0.02, color, s * w * 0.24, y, d / 2); k.box(0.07, 0.09, 0.02, color, s * w * 0.24, y, -d / 2); k.box(0.02, 0.09, 0.07, color, s * w / 2, y, 0); }
}
export function houses() {
	const list = [], one = (wall, roof, tall) => {
		const k = new Kit(), h = tall ? 0.52 : 0.3;
		k.box(0.62, 0.04, 0.62, '#d9d2bd').box(0.46, h, 0.42, wall, 0, 0.04, 0);
		windows(k, 0.46, h, 0.42, 0.15); if (tall) windows(k, 0.46, h, 0.42, 0.38);
		k.box(0.09, 0.15, 0.02, '#7a4430', 0, 0.04, 0.215).roof(0.56, 0.24, 0.52, roof, 0, 0.04 + h, 0).box(0.07, 0.17, 0.07, '#b5563f', 0.13, 0.1 + h, -0.1);
		list.push(k.geo());
	};
	one('#fff3d6', '#f2574a'); one('#ffd6c2', '#3f8fd9'); one('#e4f4ff', '#f59a2e'); one('#ffeaa8', '#8a5cf0', true); one('#d8f3dc', '#e0457b', true);
	const s = new Kit().box(0.7, 0.04, 0.7, '#d9d2bd').box(0.56, 0.22, 0.44, '#ffffff', 0, 0.04).box(0.6, 0.05, 0.5, '#2fb5a5', 0, 0.26);
	for (let i = 0; i < 6; i++) s.box(0.092, 0.03, 0.16, i % 2 ? '#ffffff' : '#ff5a4e', -0.23 + i * 0.092, 0.17, 0.28, 0, 0.35);
	s.box(0.44, 0.09, 0.02, '#a8e3f7', 0, 0.07, 0.22); list.push(s.geo());
	return list;
}
/** Вищі будинки, що з'являються в центрі міста з рівнем: [багатоповерхівки, вежі]. */
export function blocks() {
	const one = (wall, trim, floors, w) => {
		const k = new Kit(), h = floors * 0.2;
		k.box(0.72, 0.04, 0.72, '#d9d2bd').box(w, h + 0.06, w * 0.9, wall, 0, 0.04).box(w + 0.05, 0.05, w * 0.9 + 0.05, trim, 0, h + 0.1).box(0.12, 0.15, 0.02, '#5b3a7a', 0, 0.04, w * 0.45);
		for (let f = 0; f < floors; f++) for (const s of [-1, 0, 1]) {
			const y = 0.1 + f * 0.2, c = (f * 3 + s + 7) % 4 ? '#a8e3f7' : '#ffe27a';
			if (f || s) k.box(0.09, 0.1, 0.02, c, s * w * 0.3, y, w * 0.45);
			k.box(0.09, 0.1, 0.02, c, s * w * 0.3, y, -w * 0.45).box(0.02, 0.1, 0.09, c, w / 2, y, s * w * 0.27).box(0.02, 0.1, 0.09, c, -w / 2, y, s * w * 0.27);
		}
		return [k, h + 0.15];
	};
	const flat = (a, b) => { const [k, y] = one(a, b, 3, 0.54); return k.box(0.14, 0.09, 0.14, '#c9ccd6', 0.12, y, -0.08).cyl(0.06, 0.06, 0.1, '#b5563f', -0.13, y, 0.05, 8).geo(); };
	const tower = (a, b) => { const [k, y] = one(a, b, 5, 0.5); return k.box(0.28, 0.12, 0.26, a, 0, y).box(0.32, 0.03, 0.3, b, 0, y + 0.12).cyl(0.012, 0.006, 0.26, '#2a2f4f', 0, y + 0.15, 0, 5).ball(0.03, '#ff5a4e', 0, y + 0.42, 0).geo(); };
	return [[flat('#ffd0a8', '#e0533d'), flat('#cfe6ff', '#2f7fd1'), flat('#ffeaa8', '#2fb5a5')], [tower('#f4f1e6', '#8a5cf0'), tower('#bfe3f7', '#1f6fb0')]];
}
export function townHall() {
	const k = new Kit();
	k.box(0.92, 0.05, 0.92, '#d9d2bd').box(0.6, 0.42, 0.5, '#fff3d6', 0, 0.05).roof(0.72, 0.22, 0.6, '#2f7fd1', 0, 0.47).box(0.24, 0.78, 0.24, '#ffe3b0', 0, 0.05, 0.2);
	k.cyl(0.2, 0, 0.3, '#ff5a4e', 0, 0.83, 0.2, 4).tube(0.075, 0.02, '#ffffff', 0, 0.7, 0.33).box(0.012, 0.055, 0.01, '#2a2f4f', 0, 0.695, 0.342).box(0.04, 0.012, 0.01, '#2a2f4f', 0.015, 0.692, 0.342);
	k.box(0.1, 0.17, 0.02, '#7a4430', 0, 0.05, 0.325); windows(k, 0.6, 0.4, 0.5, 0.22);
	return k.geo();
}

// --- Виробництва: {geo, spin:[{geo, pos, axis}], smoke:[[x,y,z,колір]]} -------------
export function site(kind) {
	const k = new Kit(), out = { spin: [], smoke: [] };
	const pad = (s, c) => k.box(s, 0.05, s, c, 0, -0.01);
	if (kind === 'coalmine' || kind === 'ironmine') {
		const coal = kind === 'coalmine', ore = coal ? '#3b3f52' : '#c65a3c', ore2 = coal ? '#565b73' : '#e07a52';
		pad(1.92, coal ? '#b9a98c' : '#d9a274');
		for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.07, 1.25, 0.07, '#c0473c', -0.4 + x * 0.2, 0, -0.35 + z * 0.2, 0, z * -0.1, x * 0.1);
		k.box(0.36, 0.06, 0.36, '#8f3730', -0.4, 1.12, -0.35).box(0.5, 0.36, 0.5, '#ffe3b0', 0.45, 0.03, -0.5).roof(0.62, 0.22, 0.6, coal ? '#4a6fa5' : '#3f9d8f', 0.45, 0.39, -0.5);
		k.box(0.12, 0.05, 0.9, '#8a8fa8', -0.1, 0.42, 0.15, 0, 0.5).cyl(0.36, 0.05, 0.36, ore, -0.1, 0.03, 0.62, 7).cyl(0.26, 0.04, 0.24, ore2, 0.4, 0.03, 0.62, 6).cyl(0.18, 0.03, 0.18, ore, 0.68, 0.03, 0.3, 6);
		const w = new Kit(); w.add(new THREE.TorusGeometry(0.17, 0.028, 5, 12), '#2a2f4f'); for (let i = 0; i < 3; i++) w.add(new THREE.BoxGeometry(0.33, 0.025, 0.025), '#ffc83d', 0, 0, 0, 0, 0, i * Math.PI / 3);
		out.spin.push({ geo: w.geo(), pos: [-0.4, 1.32, -0.35], axis: 'z', speed: 2 });
	} else if (kind === 'power') {
		pad(1.92, '#c9ccd6');
		k.box(0.85, 0.55, 0.7, '#f4f1e6', -0.4, 0.03, 0.4).box(0.9, 0.06, 0.75, '#ff5a4e', -0.4, 0.58, 0.4).box(0.3, 0.3, 0.45, '#8fa3bf', 0.25, 0.03, 0.55);
		for (const [x, z] of [[-0.45, -0.45], [0.42, -0.35]]) k.cyl(0.36, 0.23, 0.5, '#eef1f6', x, 0.03, z, 14).cyl(0.23, 0.29, 0.38, '#dfe5ee', x, 0.53, z, 14).cyl(0.3, 0.3, 0.06, '#ff5a4e', x, 0.87, z, 14);
		k.cyl(0.07, 0.05, 1.15, '#c0473c', 0.68, 0.03, 0.62, 8).cyl(0.075, 0.075, 0.1, '#ffffff', 0.68, 0.85, 0.62, 8);
		for (let i = 0; i < 4; i++) k.box(0.1, 0.12, 0.02, '#ffd95a', -0.7 + i * 0.2, 0.28, 0.755);
		out.smoke.push([-0.45, 1, -0.45, 1], [0.42, 1, -0.35, 1], [0.68, 1.25, 0.62, 0]);
	} else if (kind === 'lumber' || kind === 'sawmill') {
		pad(1.92, '#cfae7c');
		const log = (x, y, z, l) => { k.tube(0.09, l, '#9a6038', x, y, z, true, 8); for (const s of [-1, 1]) k.tube(0.07, 0.01, '#f0c98d', x + s * l / 2, y, z, true, 8); };
		for (const [y, n] of [[0.12, 3], [0.27, 2], [0.42, 1]]) for (let i = 0; i < n; i++) log(-0.35, y, 0.45 + (i - (n - 1) / 2) * 0.18, 0.85);
		if (kind === 'lumber') {
			k.box(0.6, 0.32, 0.5, '#b5713f', 0.45, 0.03, -0.45).roof(0.76, 0.3, 0.64, '#3aa368', 0.45, 0.35, -0.45).box(0.12, 0.2, 0.02, '#5a3524', 0.45, 0.03, -0.19);
			for (const [x, z] of [[-0.6, -0.55], [-0.2, -0.7], [0.65, 0.3]]) k.cyl(0.1, 0.09, 0.12, '#a8683a', x, 0.03, z, 7).cyl(0.075, 0.075, 0.01, '#f0c98d', x, 0.15, z, 7);
		} else {
			k.box(1.3, 0.42, 0.6, '#ffd28a', 0, 0.03, -0.45).roof(0.76, 0.28, 1.42, '#e0533d', 0, 0.45, -0.45, Math.PI / 2);
			for (let i = 0; i < 4; i++) k.box(0.5, 0.05, 0.34, i % 2 ? '#f5c27a' : '#e8a55c', 0.55, 0.03 + i * 0.055, 0.45);
			const w = new Kit(); w.add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14), '#c7d3e0', 0, 0, 0, Math.PI / 2); w.box(0.3, 0.05, 0.03, '#8fa3bf', 0, -0.025); out.spin.push({ geo: w.geo(), pos: [0.1, 0.22, -0.1], axis: 'z', speed: 6 });
		}
	} else if (kind === 'farm') {
		pad(2.9, '#d9b86c');
		k.box(0.8, 0.5, 0.95, '#e0453d', -0.8, 0.03, -0.75).roof(1, 0.42, 1.08, '#fff3d6', -0.8, 0.53, -0.75).box(0.34, 0.34, 0.02, '#ffffff', -0.8, 0.03, -0.27);
		k.cyl(0.24, 0.24, 0.95, '#dfe5ee', 0.02, 0.03, -0.95, 12).add(new THREE.SphereGeometry(0.25, 12, 6, 0, 7, 0, 1.57), '#3f8fd9', 0.02, 0.98, -0.95);
		for (let r = 0; r < 5; r++) { k.box(2.5, 0.05, 0.2, '#a8763f', 0, 0.03, 0.05 + r * 0.29); for (let i = 0; i < 12; i++) k.box(0.1, 0.17 + (i * 7 + r * 5) % 3 * 0.03, 0.12, (i + r) % 2 ? '#ffc83d' : '#f2a922', -1.16 + i * 0.21, 0.07, 0.05 + r * 0.29); }
		k.cyl(0.17, 0.1, 0.8, '#fff3d6', 0.95, 0.03, -0.8, 8).cyl(0.15, 0, 0.2, '#e0453d', 0.95, 0.83, -0.8, 8);
		const w = new Kit(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; w.add(new THREE.BoxGeometry(0.13, 0.5, 0.02), '#ffffff', -Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0, 0, 0, a); } w.ball(0.05, '#e0453d', 0, 0, 0);
		out.spin.push({ geo: w.geo(), pos: [0.95, 0.82, -0.62], axis: 'z', speed: 1 });
	} else if (kind === 'bakery') {
		pad(1.92, '#e6d3b0');
		k.box(1.3, 0.55, 0.8, '#ffe3b0', 0, 0.03, -0.3).roof(0.96, 0.32, 1.42, '#d9782b', 0, 0.58, -0.3, Math.PI / 2).box(0.16, 0.75, 0.16, '#c0573f', -0.45, 0.45, -0.45).box(1.1, 0.24, 0.03, '#a8e3f7', 0, 0.16, 0.1);
		for (let i = 0; i < 8; i++) k.box(0.162, 0.04, 0.24, i % 2 ? '#ffffff' : '#ff9f3f', -0.57 + i * 0.162, 0.38, 0.2, 0, 0.35);
		k.add(new THREE.SphereGeometry(0.2, 10, 7).scale(1.5, 0.75, 0.9), '#d98a2b', 0.25, 1.02, -0.3); for (let i = -1; i < 2; i++) k.box(0.03, 0.02, 0.2, '#ffd98a', 0.25 + i * 0.12, 1.15, -0.3, 0.5);
		k.cyl(0.18, 0.18, 0.5, '#f4f1e6', 0.6, 0.03, 0.5, 10).cyl(0.19, 0, 0.16, '#d9782b', 0.6, 0.53, 0.5, 10).box(0.3, 0.16, 0.3, '#f2bd2c', -0.5, 0.03, 0.55);
		out.smoke.push([-0.45, 1.25, -0.45, 1]);
	} else if (kind === 'steelworks') {
		pad(1.92, '#a9adbb');
		k.box(1.4, 0.5, 0.75, '#6f86a6', -0.1, 0.03, 0.35); for (let i = 0; i < 4; i++) k.roof(0.36, 0.2, 0.78, '#4a5f80', -0.62 + i * 0.35, 0.53, 0.35);
		k.cyl(0.3, 0.2, 0.75, '#c0573f', -0.4, 0.03, -0.5, 10).cyl(0.2, 0.26, 0.22, '#8f3730', -0.4, 0.78, -0.5, 10).cyl(0.2, 0.2, 0.02, '#ffb02e', -0.4, 0.995, -0.5, 10);
		for (const x of [0.25, 0.6]) k.cyl(0.09, 0.07, 1.2, '#d9dee8', x, 0.03, -0.55, 8).cyl(0.085, 0.085, 0.1, '#ff5a4e', x, 1.08, -0.55, 8);
		for (let i = 0; i < 4; i++) k.box(0.18, 0.16, 0.02, '#ffb02e', -0.62 + i * 0.33, 0.14, 0.73);
		out.smoke.push([0.25, 1.3, -0.55, 0], [0.6, 1.3, -0.55, 0], [-0.4, 1.05, -0.5, 1]);
	} else if (kind === 'toyfactory') {
		pad(1.92, '#ffd9ec');
		k.box(1.2, 0.5, 0.75, '#8a5cf0', 0, 0.03, -0.3).box(1.28, 0.08, 0.83, '#ffc83d', 0, 0.53, -0.3).box(0.26, 0.3, 0.02, '#ff5a4e', 0, 0.03, 0.085);
		for (const x of [-0.4, 0.4]) k.box(0.2, 0.18, 0.02, '#a8e3f7', x, 0.2, 0.085);
		k.box(0.26, 0.26, 0.26, '#ff5a4e', -0.35, 0.61, -0.3).box(0.26, 0.26, 0.26, '#2fb5a5', -0.05, 0.61, -0.3).box(0.26, 0.26, 0.26, '#3f8fd9', -0.2, 0.87, -0.3, 0.3).ball(0.17, '#ff7aa8', 0.38, 0.78, -0.3, 2);
		k.add(new THREE.ConeGeometry(0.16, 0.5, 10), '#ff7aa8', 0.6, 0.28, 0.5).add(new THREE.ConeGeometry(0.16, 0.5, 10), '#ffc83d', -0.6, 0.28, 0.5);
		const w = new Kit(); w.add(new THREE.TorusGeometry(0.2, 0.05, 5, 8), '#ffc83d'); for (let i = 0; i < 8; i++) w.add(new THREE.BoxGeometry(0.07, 0.09, 0.09), '#ffc83d', Math.cos(i * Math.PI / 4) * 0.27, Math.sin(i * Math.PI / 4) * 0.27, 0, 0, 0, i * Math.PI / 4);
		out.spin.push({ geo: w.geo(), pos: [0.38, 0.32, 0.12], axis: 'z', speed: 1.2 });
	} else works(kind, k, out);
	out.geo = k.geo(); return out;
}

/** Видимі сліди покращень: ящики й бочки складу, генератори верстатів, прапор якості. h = половина майданчика. */
export function extras(up, h) {
	const k = new Kit(), e = h - 0.13;
	for (let i = 0; i < up.store; i++) k.box(0.2, 0.18, 0.2, i % 2 ? '#e8a55c' : '#c98544', e, 0.03, e - i * 0.24, i * 0.2).box(0.21, 0.03, 0.21, '#7a4c34', e, 0.1, e - i * 0.24, i * 0.2);
	if (up.store > 2) k.box(0.18, 0.16, 0.18, '#f5c27a', e, 0.21, e - 0.12, 0.5);
	for (let i = 0; i < up.speed; i++) { const x = -e + i * 0.24; k.box(0.18, 0.16, 0.16, '#3f8fd9', x, 0.03, e).box(0.19, 0.035, 0.17, '#ffc83d', x, 0.19, e).cyl(0.03, 0.022, 0.14, '#454b66', x, 0.22, e, 6); }
	if (up.quality) {
		k.cyl(0.02, 0.015, 1.25, '#ffffff', -e, 0, -e, 6).ball(0.035, '#ffc83d', -e, 1.27, -e);
		for (let i = 0; i < up.quality; i++) k.box(0.3, 0.13, 0.015, ['#ff5a4e', '#ffc83d', '#2fb5a5'][i], -e + 0.16, 1.08 - i * 0.16, -e);
	}
	return k.p.length ? k.geo() : null;
}

/** Зупинка машин: дорога вздовж осі z, майданчики обабіч. */
export function halt() {
	const k = new Kit();
	for (const s of [-1, 1]) {
		k.box(0.18, 0.075, 0.74, '#e9e2cf', s * 0.375, 0).box(0.02, 0.012, 0.74, '#ffc83d', s * 0.295, 0.075);
		for (const z of [-0.2, 0.12]) k.box(0.025, 0.28, 0.025, '#2a6f97', s * 0.44, 0.075, z);
		k.box(0.2, 0.03, 0.44, s > 0 ? '#2f9fd1' : '#38b6a4', s * 0.4, 0.35, -0.04, 0, 0, s * 0.12).box(0.015, 0.2, 0.32, '#c9efff', s * 0.455, 0.12, -0.04).box(0.06, 0.05, 0.24, '#a8683a', s * 0.41, 0.075, -0.04);
		k.box(0.02, 0.36, 0.02, '#2a2f4f', s * 0.33, 0.075, s * 0.3).box(0.025, 0.12, 0.13, '#ffc83d', s * 0.33, 0.4, s * 0.3).box(0.028, 0.04, 0.07, '#2a2f4f', s * 0.33, 0.44, s * 0.3);
	}
	return k.geo();
}
/** Вантажна станція: дорога вздовж осі z, у сусідній клітинці з боку +x гараж із двома воротами: заїзд і виїзд. Без складу лишається рампа. tall: скільки додаткових поверхів. */
export function dock(yard, up, tall = 0) {
	const k = new Kit(), stripe = (x, z, d) => { for (let i = 0; i < 6; i++) k.box(0.02, 0.014, d / 6, i % 2 ? '#2a2f4f' : '#ffc83d', x, 0.095, z - d / 2 + (i + 0.5) * d / 6); };
	for (const s of yard ? [-1] : [-1, 1]) { k.box(0.18, 0.095, 0.8, '#cfd3df', s * 0.385, 0); stripe(s * 0.305, 0, 0.8); }
	k.box(0.02, 0.4, 0.02, '#2a2f4f', -0.42, 0.09, 0.32).box(0.03, 0.13, 0.17, '#ff8a2b', -0.42, 0.45, 0.32).box(0.032, 0.06, 0.08, '#ffffff', -0.42, 0.485, 0.32);
	const crate = (x, y, z, c, a = 0) => k.box(0.15, 0.14, 0.15, c, x, y, z, a).box(0.156, 0.025, 0.156, '#7a4c34', x, y + 0.055, z, a);
	crate(-0.39, 0.095, -0.22, '#e8a55c', 0.2); crate(-0.39, 0.095, -0.03, '#c98544');
	if (!yard) return k.geo();
	garage(k, '#ff9d3f', '#ffb768'); const up9 = tall * 0.34;
	for (let i = 0; i < tall; i++) { const y = 0.485 + i * 0.34; k.box(0.76, 0.32, 0.92, i ? '#6d8fe0' : '#4fb3a6', 1.09, y, 0).box(0.78, 0.03, 0.94, i ? '#a9c0f5' : '#8fd8cc', 1.09, y + 0.31, 0); for (const z of [-0.28, 0, 0.28]) k.box(0.02, 0.13, 0.18, '#cfe9ff', 0.705, y + 0.09, z).box(0.02, 0.13, 0.18, '#cfe9ff', 1.475, y + 0.09, z); for (const x of [0.9, 1.28]) for (const s of [-1, 1]) k.box(0.18, 0.13, 0.02, '#cfe9ff', x, y + 0.09, s * 0.465); } // поверхи для станції, якій бракує місця вздовж дороги
	k.roof(0.84, 0.17, 0.98, '#3b5f9e', 1.09, 0.5 + up9, 0).box(0.1, 0.1, 0.16, '#cfe0f4', 1.09, 0.63 + up9, -0.22).box(0.1, 0.1, 0.16, '#cfe0f4', 1.09, 0.63 + up9, 0.22);
	k.box(0.05, 0.13, 0.17, '#ffc83d', 0.7, 0.55, 0).box(0.054, 0.075, 0.1, '#a8683a', 0.7, 0.577, 0); // вивіска: ящик
	for (let i = 0; i < up.speed; i++) { const z = [0.4, -0.4, 0][i]; k.box(0.04, 0.3, 0.04, '#ff5a4e', 1.38, 0.5 + up9, z).box(0.42, 0.035, 0.045, '#ff5a4e', 1.24, 0.8 + up9, z).box(0.012, 0.1, 0.012, '#2a2f4f', 1.06, 0.7 + up9, z).box(0.06, 0.04, 0.05, '#8a92ab', 1.06, 0.67 + up9, z); } // крани на даху
	for (let i = 0; i < up.pack; i++) k.box(0.12, 0.13, 0.13, ['#2fb5a5', '#8a5cf0', '#ff7aa8'][i], -0.39, i > 1 ? 0.225 : 0.095, i > 1 ? 0.13 : 0.1 + i * 0.12 - 0.02, i * 0.12).box(0.124, 0.132, 0.025, '#ffffff', -0.39, i > 1 ? 0.225 : 0.095, i > 1 ? 0.13 : 0.1 + i * 0.12 - 0.02, i * 0.12);
	for (let i = 0; i < up.reach; i++) { const z = 0.3 - i * 0.6; k.cyl(0.014, 0.01, 0.42, '#ffffff', 1.09, 0.62 + up9, z, 6).ball(0.035, '#ff5a4e', 1.09, 1.06 + up9, z).tube(0.06, 0.015, '#dfe5ee', 1.05, 0.88 + up9, z, true, 10); }
	return k.geo();
}
/** Двір і гараж однієї секції: асфальт до самої дороги, зелені ворота заїзду (z = 0.22) й жовті виїзду. */
function garage(k, wall, light) {
	k.box(1.2, 0.5, 0.98, '#8f95aa', 0.87, -0.468).box(0.2, 0.012, 0.03, '#ffffff', 0.5, 0.03, 0).box(0.76, 0.46, 0.92, wall, 1.09, 0.03, 0).box(0.78, 0.07, 0.94, '#5b6785', 1.09, 0.02, 0).box(0.78, 0.035, 0.94, light, 1.09, 0.45, 0);
	for (const [z, c, way] of [[0.22, '#35b56a', 1], [-0.22, '#ffc83d', -1]]) {
		k.box(0.02, 0.33, 0.3, '#1d2140', 0.703, 0.032, z).box(0.03, 0.05, 0.36, c, 0.7, 0.36, z); for (const s of [-1, 1]) k.box(0.03, 0.33, 0.03, c, 0.7, 0.032, z + s * 0.165);
		for (let i = 0; i < 2; i++) k.box(0.022, 0.028, 0.3, i ? '#c3cbdc' : '#e7ebf3', 0.701, 0.332 - i * 0.03, z); // піднята роллета
		for (const s of [-1, 1]) k.box(0.1, 0.008, 0.022, '#ffffff', 0.53, 0.031, z + s * 0.028, way * s * 0.7); // стрілка на асфальті
	}
	k.box(0.05, 0.12, 0.05, '#ff5a4e', 0.64, 0.03, 0).box(0.052, 0.03, 0.052, '#ffffff', 0.64, 0.075, 0);
}
/** Додаткова секція вантажної станції: ще один гараж. kind 0: контейнери під козловим краном на даху, 1: резервуари на даху. */
export function wing(kind, up) {
	const k = new Kit(); k.box(0.18, 0.095, 0.98, '#cfd3df', -0.385, 0); for (let i = 0; i < 6; i++) k.box(0.02, 0.014, 0.16, i % 2 ? '#2a2f4f' : '#ffc83d', -0.305, 0.095, -0.41 + i * 0.164);
	garage(k, kind ? '#4fb3a6' : '#6d8fe0', kind ? '#8fd8cc' : '#a9c0f5');
	if (kind) for (const z of [-0.25, 0.12]) k.cyl(0.15, 0.15, 0.24, '#f4f6fb', 1.16, 0.485, z, 14).cyl(0.155, 0.155, 0.045, '#2fb5a5', 1.16, 0.58, z, 14).cyl(0.15, 0.03, 0.06, '#e7ebf3', 1.16, 0.725, z, 14).tube(0.02, 0.3, '#ff8a2b', 0.9, 0.55, z, true, 7);
	else {
		const C = ['#ff5a4e', '#3f8fd9', '#ffc83d', '#2f9d57']; for (let i = 0; i < 4; i++) { const x = 0.96 + (i % 2) * 0.26, z = -0.17 + (i >> 1) * 0.3; for (let j = 0; j < (i === 1 ? 2 : 1); j++) k.box(0.22, 0.13, 0.26, C[(i + j * 2) % 4], x, 0.485 + j * 0.13, z).box(0.226, 0.012, 0.266, '#ffffff', x, 0.545 + j * 0.13, z); }
		for (const z of [-0.42, 0.42]) { for (const x of [0.78, 1.4]) k.box(0.035, 0.42, 0.035, '#ffc83d', x, 0.485, z); k.box(0.68, 0.045, 0.045, '#ffc83d', 1.09, 0.9, z); } k.box(0.06, 0.045, 0.86, '#ff5a4e', 1.0, 0.94).box(0.12, 0.07, 0.14, '#2a2f4f', 1.0, 0.87, 0.1);
	}
	k.box(0.12, 0.14, 0.16, '#e8a55c', -0.39, 0.095, 0.2).box(0.126, 0.025, 0.166, '#7a4c34', -0.39, 0.15, 0.2);
	for (let i = 0; i < up.speed; i++) k.box(0.04, 0.34, 0.04, '#ff5a4e', 1.42, 0.485, -0.3 + i * 0.3).box(0.2, 0.03, 0.04, '#ff5a4e', 1.34, 0.8, -0.3 + i * 0.3); return k.geo();
}
/** Колія завдовжки len клітинок для прозорого перегляду майбутньої станції. */
export function trackbed(len) {
	const k = new Kit().box(0.44, 0.03, len, '#b9ab95'); for (let i = 0; i < len * 5; i++) k.box(0.34, 0.03, 0.08, '#8a5a3c', 0, 0.03, -len / 2 + 0.1 + i * 0.2); for (const s of [-1, 1]) k.box(0.03, 0.035, len, '#8a92ab', s * 0.12, 0.06); return k.geo();
}
/** Клітинка дороги для прозорого перегляду. */
export function roadbed() { const k = new Kit().box(0.6, 0.035, 1, '#efe6cf').box(0.48, 0.03, 1, '#8d8886', 0, 0.026); for (let i = 0; i < 3; i++) k.box(0.02, 0.006, 0.16, '#ffffff', 0, 0.056, -0.33 + i * 0.33); return k.geo(); }
export function depot(lvl = 0) { // кожен рівень додає поверх стоянки
	const k = new Kit().box(0.94, 0.045, 0.94, '#b9bccb', 0, -0.01), up = lvl * 0.2;
	k.box(0.84, 0.4 + up, 0.62, '#ffd25e', 0, 0.035, -0.14).roof(0.72, 0.2, 0.92, '#2f7fd1', 0, 0.435 + up, -0.14, Math.PI / 2);
	for (let i = 0; i < lvl; i++) { k.box(0.86, 0.03, 0.64, '#fff3d6', 0, 0.42 + i * 0.2, -0.14); for (const x of [-0.27, 0, 0.27]) k.box(0.2, 0.1, 0.02, '#2a2f4f', x, 0.485 + i * 0.2, 0.175).box(0.14, 0.05, 0.03, ['#ff5a4e', '#4fd08a', '#5db4ff'][(i + x * 4 + 3 | 0) % 3], x, 0.487 + i * 0.2, 0.18); }
	k.box(0.5, 0.31, 0.02, '#2a2f4f', 0, 0.035, 0.175).box(0.56, 0.05, 0.03, '#ffffff', 0, 0.345, 0.175).box(0.5, 0.07, 0.03, '#d9dee8', 0, 0.275, 0.18);
	k.box(0.09, 0.12, 0.02, '#a8e3f7', -0.34, 0.17, 0.175).box(0.09, 0.12, 0.02, '#a8e3f7', 0.34, 0.17, 0.175);
	k.cyl(0.05, 0.05, 0.13, '#ff5a4e', -0.38, 0.035, 0.36, 8).cyl(0.05, 0.05, 0.13, '#ff5a4e', -0.27, 0.035, 0.4, 8);
	k.add(new THREE.TorusGeometry(0.05, 0.022, 5, 9), '#2a2f4f', 0.36, 0.06, 0.36, Math.PI / 2).add(new THREE.TorusGeometry(0.05, 0.022, 5, 9), '#2a2f4f', 0.36, 0.1, 0.36, Math.PI / 2);
	return k.geo();
}
/** Автобус або вантажівка: перед уздовж +z, низ коліс на y = 0. */
/** Кузов вантажівки довжиною l із серединою в z. */
function load5(k, cargo, full, l, z) {
	const col = CARGO[cargo].color;
	if (freight(k, cargo, full, 0.13, l - 0.01, 0.062, z)) { /* вантажі нових епох */ } else if (BULK[cargo]) {
		for (const s of [-1, 1]) k.box(0.012, 0.07, l, '#ffc83d', s * 0.069, 0.06, z).box(0.15, 0.07, 0.012, '#ffc83d', 0, 0.06, z + s * l / 2);
		k.box(0.13, 0.01, l, '#454b66', 0, 0.06, z);
		if (full) for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.042, 0), i % 2 ? col : new THREE.Color(col).lerp(new THREE.Color('#fff'), 0.2), (i % 2 - 0.5) * 0.06, 0.125, z + ((i >> 1) - 1) * l * 0.28);
	} else if (cargo === 'wood') {
		if (full) for (const [x, y] of [[-0.036, 0.095], [0.036, 0.095], [0, 0.15]]) k.tube(0.034, l, col, x, y, z, false, 7);
	} else if (cargo === 'planks') {
		if (full) for (let i = 0; i < 3; i++) k.box(0.13, 0.03, l - 0.01, i % 2 ? '#f5c27a' : '#e8a55c', 0, 0.062 + i * 0.033, z);
	} else if (cargo === 'steel') {
		if (full) k.tube(0.055, 0.1, '#b9c9dc', 0, 0.115, z, true, 11).tube(0.022, 0.104, '#5b6d86', 0, 0.115, z, true, 7);
	} else k.box(0.15, 0.135, l, col, 0, 0.06, z).box(0.153, 0.04, l * 0.6, full ? '#ffe27a' : '#fff3d6', 0, 0.11, z);
}
export function car(type, cargo, full, paint) {
	const k = new Kit(); if (type > 13) return newCar(type, full, paint, k, (l, z) => load5(k, cargo, full, l, z)); if (type > 5) return lateCar(type, cargo, full, paint, k, (l, z) => load5(k, cargo, full, l, z));
	const big = type > 1, top = type > 3, bus = type % 2 === 0, L = top ? 0.47 : big ? 0.42 : 0.32, f = L / 2;
	if (top) k.box(0.09, 0.03, 0.1, bus ? '#7fe0c3' : '#2a2f4f', 0, bus ? 0.225 : 0.183, bus ? 0.11 : f - 0.06).box(0.158, 0.012, L - 0.04, '#ffffff', 0, 0.082);
	for (const z of big ? [-f + 0.07, -f + 0.14, f - 0.08] : [-f + 0.07, f - 0.07]) for (const s of [-1, 1]) k.tube(0.032, 0.028, '#2a2f4f', s * 0.068, 0.032, z, true, 9).tube(0.015, 0.03, '#d9dee8', s * 0.068, 0.032, z, true, 6);
	if (bus) {
		const a = paint || (big ? '#8a5cf0' : '#ffb52e'), b = big ? '#ffffff' : '#fff3d6';
		k.box(0.155, 0.075, L, a, 0, 0.035).box(0.15, 0.075, L - 0.01, b, 0, 0.11).box(0.155, 0.022, L, a, 0, 0.185).box(0.13, 0.055, 0.01, '#8fd3ee', 0, 0.118, f).box(0.1, 0.02, 0.12, '#d9dee8', 0, 0.207, -0.03);
		const n = big ? 4 : 3; for (let i = 0; i < n; i++) k.box(0.156, 0.05, 0.055, full ? '#ffe27a' : '#8fd3ee', 0, 0.12, (i - (n - 1) / 2) * 0.085);
	} else {
		const a = paint || (big ? '#2f9e8f' : '#ff5a4e');
		k.box(0.13, 0.025, L, '#2a2f4f', 0, 0.035).box(0.145, 0.12, 0.1, a, 0, 0.045, f - 0.055).box(0.135, 0.05, 0.075, '#a8e3f7', 0, 0.12, f - 0.04).box(0.147, 0.02, 0.105, a, 0, 0.165, f - 0.055);
		load5(k, cargo, full, L - 0.13, -f + (L - 0.13) / 2);
	}
	for (const s of [-1, 1]) k.box(0.025, 0.02, 0.01, '#fff6c9', s * 0.05, 0.06, f + 0.002);
	return k.geo();
}

/** Платформа вздовж осі z праворуч від колії (+x). kind: house з вокзалом, side проста, island між двома коліями. */
export function platform(len, kind) {
	const k = new Kit(), L = len - 0.12, isle = kind === 'island', w = isle ? 0.5 : 0.27, x = isle ? 0.5 : 0.375, n = Math.max(2, len - 1);
	k.box(w, 0.13, L, '#d8d2c4', x, 0.01).box(w + 0.02, 0.022, L + 0.02, '#f1ebdc', x, 0.13);
	for (const s of isle ? [-1, 1] : [-1]) k.box(0.022, 0.006, L, '#ffc83d', x + s * (w / 2 - 0.035), 0.152);
	for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * (L - 0.5) / Math.max(1, n - 1); if (kind !== 'house' || Math.abs(z) > 0.75) k.box(0.05, 0.03, 0.2, '#a8683a', x + (isle ? 0 : 0.06), 0.19, z).box(0.03, 0.04, 0.03, '#454b66', x + (isle ? 0 : 0.06), 0.152, z - 0.07).box(0.03, 0.04, 0.03, '#454b66', x + (isle ? 0 : 0.06), 0.152, z + 0.07); }
	for (const s of [-1, 1]) { const z = s * (L / 2 - 0.12); k.cyl(0.012, 0.01, 0.42, '#2a2f4f', x + (isle ? 0 : 0.09), 0.15, z, 6).box(0.1, 0.022, 0.05, '#2a2f4f', x + (isle ? 0 : 0.05), 0.565, z).box(0.07, 0.014, 0.036, '#fff6c9', x + (isle ? 0 : 0.045), 0.552, z); }
	if (kind === 'house') {
		k.box(0.2, 0.32, 1.1, '#fff0cf', 0.4, 0.15).box(0.206, 0.06, 1.106, '#d9774a', 0.4, 0.15).roof(0.32, 0.17, 1.26, '#e2574c', 0.4, 0.47).box(0.23, 0.3, 0.3, '#ffe3ad', 0.39, 0.3).roof(0.38, 0.17, 0.36, '#c9463d', 0.39, 0.6, 0, Math.PI / 2);
		k.add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 14), '#ffffff', 0.27, 0.53, 0, 0, 0, Math.PI / 2).box(0.012, 0.045, 0.01, '#2a2f4f', 0.258, 0.53, 0).box(0.012, 0.01, 0.035, '#2a2f4f', 0.258, 0.526, 0.014);
		for (const z of [-0.42, -0.26, 0.26, 0.42]) k.box(0.21, 0.12, 0.085, '#8fd3ee', 0.4, 0.26, z).box(0.216, 0.014, 0.11, '#ffffff', 0.4, 0.25, z); k.box(0.21, 0.2, 0.11, '#7a4c34', 0.4, 0.15, 0);
		k.box(0.2, 0.018, 0.92, '#2f7fd1', 0.31, 0.435, 0, 0, 0, 0.16);
	} else {
		const c = isle ? '#2f7fd1' : '#2fa08c', l = L * 0.62; for (const z of [-l * 0.36, 0, l * 0.36]) k.box(0.028, 0.32, 0.028, '#454b66', x + (isle ? 0 : 0.08), 0.15, z);
		if (isle) for (const s of [-1, 1]) k.box(0.25, 0.022, l, c, x + s * 0.115, 0.475, 0, 0, 0, s * 0.16).box(0.012, 0.04, l, '#ffffff', x + s * 0.235, 0.48, 0); else k.box(0.26, 0.022, l, c, x, 0.465, 0, 0, 0, -0.12).box(0.012, 0.04, l, '#ffffff', x - 0.125, 0.47, 0);
	}
	return k.geo();
}
/** Депо потягів: ворота дивляться вздовж +z, колія доходить до середини. */
export function shed(lvl = 0) { // кожен рівень додає вежу з годинником, трубу або прапор
	const k = new Kit().box(0.96, 0.05, 0.96, '#b9ab95', 0, -0.03);
	if (lvl > 0) k.box(0.16, 0.98, 0.16, '#e8c48a', -0.37, 0.02, 0.34).roof(0.24, 0.14, 0.24, '#c9644c', -0.37, 1.0, 0.34).box(0.1, 0.1, 0.02, '#ffffff', -0.37, 0.83, 0.425).box(0.012, 0.045, 0.024, '#2a2f4f', -0.37, 0.875, 0.426);
	if (lvl > 1) k.cyl(0.07, 0.05, 0.75, '#a14f3c', 0.34, 0.4, -0.3, 9).cyl(0.062, 0.062, 0.05, '#fff3d6', 0.34, 1.1, -0.3, 9);
	if (lvl > 2) { k.box(0.16, 0.98, 0.16, '#e8c48a', 0.37, 0.02, 0.34).roof(0.24, 0.14, 0.24, '#c9644c', 0.37, 1.0, 0.34); for (const s of [-1, 1]) k.box(0.014, 0.2, 0.014, '#2a2f4f', s * 0.37, 1.12, 0.34).box(0.12, 0.07, 0.01, '#ffc83d', s * 0.37 + 0.065, 1.24, 0.34); }
	for (const s of [-1, 1]) { k.box(0.1, 0.52, 0.9, '#c9644c', s * 0.37, 0.02, -0.02).box(0.106, 0.05, 0.906, '#8f4536', s * 0.37, 0.02, -0.02); for (const z of [-0.28, 0, 0.26]) k.box(0.108, 0.17, 0.14, '#a8e3f7', s * 0.37, 0.24, z).box(0.112, 0.016, 0.16, '#fff3d6', s * 0.37, 0.225, z).box(0.112, 0.17, 0.014, '#fff3d6', s * 0.37, 0.24, z); k.box(0.02, 0.4, 0.24, '#2f7f6d', s * 0.36, 0.03, 0.52, s * 0.25); }
	k.box(0.84, 0.52, 0.06, '#c9644c', 0, 0.02, -0.44).box(0.64, 0.5, 0.02, '#23273f', 0, 0.02, -0.4).box(0.84, 0.1, 0.06, '#e8c48a', 0, 0.48, 0.41);
	k.roof(0.96, 0.24, 1.0, '#5b6484', 0, 0.54, -0.02).box(0.2, 0.09, 0.62, '#dfe5ee', 0, 0.72, -0.05).roof(0.28, 0.07, 0.68, '#454b66', 0, 0.81, -0.05).box(0.2, 0.13, 0.02, '#ffc83d', 0, 0.585, 0.47).box(0.1, 0.03, 0.024, '#2a2f4f', 0, 0.635, 0.472);
	k.cyl(0.05, 0.05, 0.14, '#3f8fd9', -0.42, 0, 0.44, 8); return k.geo();
}
/** Залізничний світлофор: лицем уздовж +z, вогники малює сцена. */
export function mast() {
	const k = new Kit().box(0.09, 0.05, 0.09, '#8a92ab').cyl(0.016, 0.013, 0.62, '#59617e', 0, 0.04, 0, 7);
	k.box(0.1, 0.27, 0.035, '#1f2440', 0, 0.55, 0.01).box(0.12, 0.02, 0.09, '#1f2440', 0, 0.82, 0.03); for (const y of [0.745, 0.67, 0.595]) k.box(0.066, 0.012, 0.045, '#1f2440', 0, y + 0.026, 0.045);
	for (const s of [-1, 1]) k.box(0.006, 0.5, 0.006, '#aab3c7', s * 0.022, 0.06, -0.035); for (let i = 0; i < 6; i++) k.box(0.05, 0.006, 0.006, '#aab3c7', 0, 0.12 + i * 0.075, -0.035);
	return k.box(0.07, 0.05, 0.012, '#ffffff', 0, 0.46, 0.018).geo();
}
export function dwarf() { return new Kit().box(0.15, 0.04, 0.11, '#8a92ab').box(0.11, 0.22, 0.07, '#1f2440', 0, 0.04).box(0.13, 0.016, 0.1, '#1f2440', 0, 0.26, 0.01).box(0.115, 0.022, 0.074, '#ffffff', 0, 0.045, 0.001).geo(); }

// --- Потяги: перед дивиться вздовж +z, низ коліс на y = 0 -----------------------------
/** Візок із колесами, буфери та зчеплення спільні для всіх. */
const bogie = (k, z, r = 0.04, gap = 0.12) => { k.box(0.17, 0.03, gap + 0.1, '#30354f', 0, r - 0.005, z); for (const s of [-1, 1]) { k.box(0.014, 0.034, gap + 0.07, '#59617e', s * 0.118, r - 0.012, z); for (const d of [-1, 1]) k.tube(r, 0.026, '#8d97b3', s * 0.1, r, z + d * gap / 2, true, 10).tube(r * 0.45, 0.032, '#30354f', s * 0.1, r, z + d * gap / 2, true, 6); } };
const buffers = (k, half) => { for (const e of [-1, 1]) { k.box(0.045, 0.028, 0.05, '#30354f', 0, 0.062, e * (half + 0.012)); for (const s of [-1, 1]) k.tube(0.013, 0.036, '#59617e', s * 0.072, 0.09, e * (half + 0.012)).tube(0.023, 0.01, '#8d97b3', s * 0.072, 0.09, e * (half + 0.029)); } };
export function loco(m, paint) {
	const k = new Kit(), glass = '#a8e3f7'; if (m > 11) return newLoco(m, k, paint, bogie, buffers); if (m > 4) return lateLoco(m, k, paint, bogie, buffers); if (m > 2) return engine(m, k, paint, bogie, buffers);
	if (m === 0) { // паровоз із тендером
		const c = '#2c7f70'; for (const z of [0, 0.115, 0.23]) for (const s of [-1, 1]) k.tube(0.054, 0.026, '#d8402f', s * 0.1, 0.054, z, true, 14).tube(0.02, 0.034, '#fff3d6', s * 0.1, 0.054, z, true, 8);
		for (const s of [-1, 1]) k.box(0.01, 0.016, 0.26, '#e4e9f2', s * 0.124, 0.035, 0.115).box(0.045, 0.05, 0.09, '#d8402f', s * 0.105, 0.07, 0.285).tube(0.028, 0.026, '#30354f', s * 0.1, 0.028, 0.31, true, 9);
		k.box(0.2, 0.024, 0.44, '#30354f', 0, 0.098, 0.125).box(0.012, 0.012, 0.42, '#ffc83d', 0.1, 0.12, 0.125).box(0.012, 0.012, 0.42, '#ffc83d', -0.1, 0.12, 0.125);
		k.tube(0.084, 0.3, c, 0, 0.205, 0.12, false, 16).tube(0.088, 0.07, '#30354f', 0, 0.205, 0.292, false, 16).tube(0.06, 0.014, '#59617e', 0, 0.205, 0.33, false, 14).tube(0.014, 0.022, '#ffc83d', 0, 0.205, 0.336, false, 8);
		for (const z of [0.02, 0.11, 0.2]) k.tube(0.0865, 0.012, '#ffc83d', 0, 0.205, z, false, 16);
		k.cyl(0.025, 0.036, 0.11, '#30354f', 0, 0.28, 0.29, 12).cyl(0.04, 0.04, 0.014, '#d8402f', 0, 0.385, 0.29, 12).ball(0.034, '#ffc83d', 0, 0.29, 0.17, 1).ball(0.027, c, 0, 0.288, 0.08, 1).cyl(0.009, 0.009, 0.05, '#ffc83d', 0.03, 0.28, 0.03, 6);
		k.box(0.21, 0.19, 0.12, c, 0, 0.12, -0.055).box(0.215, 0.075, 0.07, glass, 0, 0.205, -0.055).box(0.25, 0.022, 0.18, paint || '#d8402f', 0, 0.31, -0.06).box(0.21, 0.03, 0.125, '#ffc83d', 0, 0.12, -0.055);
		k.tube(0.024, 0.026, '#fff6c9', 0, 0.3, 0.325, false, 9); for (const s of [-1, 1]) k.tube(0.017, 0.02, '#fff6c9', s * 0.075, 0.125, 0.342, false, 8); k.box(0.2, 0.045, 0.02, paint || '#d8402f', 0, 0.068, 0.335);
		bogie(k, -0.245, 0.036, 0.11); k.box(0.19, 0.028, 0.24, '#30354f', 0, 0.075, -0.24).box(0.2, 0.125, 0.22, c, 0, 0.1, -0.24).box(0.206, 0.024, 0.226, paint || '#d8402f', 0, 0.13, -0.24).box(0.205, 0.016, 0.225, '#ffc83d', 0, 0.21, -0.24);
		for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.045, 0), i % 2 ? '#30354f' : '#454b66', (i % 2 - 0.5) * 0.08, 0.232, -0.31 + (i >> 1) * 0.07); buffers(k, 0.335);
	} else if (m === 1) { // тепловоз
		const c = paint || '#f58a1f', d = '#30354f'; bogie(k, -0.2, 0.042, 0.13); bogie(k, 0.2, 0.042, 0.13); k.box(0.21, 0.035, 0.66, d, 0, 0.082).box(0.14, 0.045, 0.16, '#59617e', 0, 0.042);
		k.box(0.165, 0.15, 0.33, c, 0, 0.117, -0.15).box(0.17, 0.03, 0.332, '#fff3d6', 0, 0.165, -0.15).box(0.13, 0.016, 0.31, d, 0, 0.267, -0.15); for (let i = 0; i < 5; i++) k.box(0.172, 0.05, 0.022, d, 0, 0.202, -0.28 + i * 0.045); for (const z of [-0.23, -0.12]) k.cyl(0.034, 0.034, 0.014, '#8d97b3', 0, 0.282, z, 10); k.box(0.05, 0.04, 0.05, d, 0, 0.28, -0.03);
		k.box(0.208, 0.2, 0.15, c, 0, 0.117, 0.09).box(0.213, 0.07, 0.1, glass, 0, 0.225, 0.09).box(0.17, 0.07, 0.156, glass, 0, 0.225, 0.09).box(0.22, 0.02, 0.18, d, 0, 0.315, 0.09).box(0.165, 0.095, 0.15, c, 0, 0.117, 0.24).box(0.17, 0.03, 0.152, '#fff3d6', 0, 0.15, 0.24);
		for (const s of [-1, 1]) { k.box(0.006, 0.006, 0.31, '#ffffff', s * 0.103, 0.18, -0.16); for (const z of [-0.31, -0.16, -0.01]) k.box(0.006, 0.07, 0.006, '#ffffff', s * 0.103, 0.115, z); k.tube(0.017, 0.012, '#fff6c9', s * 0.05, 0.19, 0.318).tube(0.013, 0.012, '#ff5a4e', s * 0.055, 0.21, -0.318); }
		for (let i = 0; i < 4; i++) k.box(0.052, 0.034, 0.008, i % 2 ? d : '#ffc83d', -0.078 + i * 0.052, 0.083, 0.331); buffers(k, 0.33);
	} else { // електровоз
		const c = paint || '#3f6fe0', d = '#30354f'; bogie(k, -0.2, 0.042, 0.13); bogie(k, 0.2, 0.042, 0.13); k.box(0.2, 0.04, 0.62, d, 0, 0.078);
		k.box(0.212, 0.19, 0.46, c, 0, 0.11).box(0.217, 0.03, 0.46, '#ffffff', 0, 0.145).box(0.217, 0.05, 0.26, '#26304f', 0, 0.215);
		for (const e of [-1, 1]) {
			k.add(new THREE.CylinderGeometry(0.075, 0.15, 0.11, 4, 1, false, Math.PI / 4), c, 0, 0.2, e * 0.284, e * Math.PI / 2, 0, 0).box(0.206, 0.085, 0.1, c, 0, 0.11, e * 0.272).box(0.21, 0.03, 0.1, '#ffffff', 0, 0.145, e * 0.274);
			k.box(0.17, 0.075, 0.02, glass, 0, 0.215, e * 0.278, 0, -e * 0.62).box(0.216, 0.055, 0.05, glass, 0, 0.215, e * 0.19); for (const s of [-1, 1]) k.box(0.034, 0.022, 0.012, '#fff6c9', s * 0.07, 0.15, e * 0.324);
			k.box(0.1, 0.014, 0.08, '#59617e', 0, 0.302, e * 0.13).box(0.01, 0.1, 0.01, d, 0, 0.31, e * 0.15, 0, -e * 0.7).box(0.01, 0.1, 0.01, d, 0, 0.37, e * 0.15, 0, e * 0.7).box(0.17, 0.01, 0.022, d, 0, 0.45, e * 0.12);
		}
		k.box(0.15, 0.022, 0.4, '#d9dee8', 0, 0.295); for (const z of [-0.05, 0.05]) k.cyl(0.03, 0.03, 0.014, '#8d97b3', 0, 0.317, z, 10); buffers(k, 0.325);
	}
	return k.geo();
}
export function wagon(cargo, full, paint) {
	const k = new Kit(), col = CARGO[cargo].color, rnd = random(3), pale = new THREE.Color(col).lerp(new THREE.Color('#fff'), 0.2);
	if (cargo === 'pax') { bogie(k, -0.15, 0.036, 0.1); bogie(k, 0.15, 0.036, 0.1); } else for (const z of [-0.14, 0.14]) for (const s of [-1, 1]) k.tube(0.042, 0.026, '#8d97b3', s * 0.1, 0.042, z, true, 11).tube(0.018, 0.034, '#30354f', s * 0.1, 0.042, z, true, 6).box(0.012, 0.04, 0.07, '#30354f', s * 0.12, 0.034, z);
	k.box(0.19, 0.03, 0.49, '#30354f', 0, 0.075); buffers(k, 0.245);
	if (cargo === 'pax') {
		const c = paint || '#ff5a7f'; k.box(0.208, 0.18, 0.48, '#fff3d6', 0, 0.1).box(0.213, 0.055, 0.484, c, 0, 0.103).box(0.213, 0.014, 0.484, c, 0, 0.255).box(0.215, 0.018, 0.5, '#59617e', 0, 0.28).box(0.16, 0.018, 0.48, '#7a829f', 0, 0.297);
		for (let i = -2; i <= 2; i++) k.box(0.214, 0.06, 0.055, full ? '#ffe27a' : '#8fd3ee', 0, 0.178, i * 0.078); for (const e of [-1, 1]) k.box(0.212, 0.13, 0.034, '#e9cfa0', 0, 0.112, e * 0.215).box(0.09, 0.15, 0.02, '#454b66', 0, 0.1, e * 0.248); for (const z of [-0.12, 0.12]) k.cyl(0.018, 0.018, 0.012, '#454b66', 0, 0.315, z, 8);
	} else if (freight(k, cargo, full, 0.19, 0.45, 0.105)) { /* вантажі нових епох */ } else if (BULK[cargo]) {
		const body = BULK[cargo], dark = new THREE.Color(body).multiplyScalar(0.72); k.box(0.17, 0.02, 0.45, '#30354f', 0, 0.105);
		for (const s of [-1, 1]) { k.box(0.018, 0.125, 0.48, body, s * 0.1, 0.103).box(0.2, 0.125, 0.018, body, 0, 0.103, s * 0.231).box(0.026, 0.014, 0.49, dark, s * 0.1, 0.225); for (let i = -2; i <= 2; i++) k.box(0.012, 0.12, 0.018, dark, s * 0.112, 0.104, i * 0.105); }
		if (full) for (let i = 0; i < 15; i++) k.add(new THREE.IcosahedronGeometry(0.046 + rnd() * 0.018, 0), i % 3 ? col : pale, (i % 3 - 1) * 0.056, 0.205 + (i % 3 === 1 ? 0.03 : 0), ((i / 3 | 0) - 2) * 0.092);
	} else if (cargo === 'wood') {
		for (const z of [-0.18, 0, 0.18]) for (const s of [-1, 1]) k.box(0.014, 0.17, 0.02, '#ffc83d', s * 0.1, 0.1, z); if (full) for (const [x, y] of [[-0.056, 0.15], [0.056, 0.15], [0, 0.235]]) { k.tube(0.05, 0.46, col, x, y, 0, false, 9); for (const s of [-1, 1]) k.tube(0.037, 0.01, '#f0c98d', x, y, s * 0.23, false, 9); }
	} else if (cargo === 'planks') {
		for (const e of [-1, 1]) k.box(0.19, 0.1, 0.014, '#ffc83d', 0, 0.1, e * 0.236); if (full) for (let i = 0; i < 4; i++) k.box(0.18, 0.036, 0.44 - (i % 2) * 0.03, i % 2 ? '#f5c27a' : '#e8a55c', 0, 0.106 + i * 0.04); if (full) for (const z of [-0.12, 0.12]) k.box(0.19, 0.17, 0.012, '#59617e', 0, 0.103, z);
	} else if (cargo === 'steel') {
		for (const z of [-0.15, 0, 0.15]) k.box(0.17, 0.028, 0.03, '#a8683a', 0, 0.103, z + 0.04); if (full) for (const z of [-0.15, 0, 0.15]) k.tube(0.074, 0.12, '#b9c9dc', 0, 0.19, z, true, 14).tube(0.028, 0.125, '#5b6d86', 0, 0.19, z, true, 8);
	} else {
		k.box(0.208, 0.185, 0.47, col, 0, 0.103).roof(0.226, 0.045, 0.49, '#dfe5ee', 0, 0.288).box(0.214, 0.15, 0.14, full ? '#ffe27a' : '#fff3d6', 0, 0.115).box(0.218, 0.012, 0.3, '#30354f', 0, 0.268, 0); for (const z of [-0.2, -0.12, 0.12, 0.2]) k.box(0.213, 0.18, 0.01, '#fff3d6', 0, 0.105, z);
	}
	return k.geo();
}
/** Світлофор: стовп із коробкою; самі вогники малює сцена. Перед уздовж +z. */
export function lightPole() { return new Kit().cyl(0.018, 0.014, 0.34, '#454b66', 0, 0, 0, 6).box(0.085, 0.17, 0.07, '#2a2f4f', 0, 0.34).box(0.1, 0.02, 0.1, '#ffc83d', 0, 0.51).geo(); }
/** Порт на березі: набережна, склад, ящики. Вода з боку +x. */
export function port(up) {
	const k = new Kit().box(0.98, 1.2, 0.98, '#cfd5e2', 0, -1.17).box(1, 0.05, 1, '#e9edf5', 0, 0.03);
	k.box(0.46, 0.3, 0.62, '#fff3d6', -0.2, 0.08, -0.08).roof(0.54, 0.17, 0.7, '#2f7fd1', -0.2, 0.38, -0.08).box(0.02, 0.2, 0.24, '#8a5a3c', 0.035, 0.08, -0.08);
	const box = ['#ff5a4e', '#ffc83d', '#2fb5a5', '#8a5cf0', '#f58a1f']; for (let i = 0; i < 2 + up.pack; i++) k.box(0.14, 0.13, 0.14, box[i], 0.16 + (i % 2) * 0.17, 0.08 + (i > 3 ? 0.13 : 0), 0.38 - (i >> 1) % 2 * 0.17);
	k.cyl(0.015, 0.012, 0.55, '#454b66', -0.42, 0.08, 0.4, 6).box(0.22 + up.reach * 0.05, 0.13, 0.015, '#ff5a4e', -0.3 + up.reach * 0.025, 0.48, 0.4);
	return k.geo();
}
/** Причал на палях із краном; більше швидкості, більше кранів. */
export function pier(up) {
	const k = new Kit().box(0.68, 0.06, 0.62, '#c98f5a', -0.16, 0.12), n = Math.min(2, 1 + up.speed); for (const x of [-0.42, 0.12]) for (const z of [-0.24, 0.24]) k.cyl(0.045, 0.045, 1.6, '#8a5a3c', x, -1.4, z, 6);
	for (let i = 0; i < n; i++) { const z = n > 1 ? (i ? 0.2 : -0.2) : 0; k.box(0.07, 0.5, 0.07, i ? '#ff8a2b' : '#ffc83d', -0.05, 0.18, z).box(0.55, 0.05, 0.05, i ? '#ff8a2b' : '#ffc83d', 0.12, 0.66, z).box(0.012, 0.2, 0.012, '#2a2f4f', 0.34, 0.47, z).box(0.13, 0.12, 0.13, '#7a809c', -0.05, 0.36, z); }
	if (up.speed > 2) k.box(0.2, 0.1, 0.24, '#2fb5a5', -0.35, 0.18, 0); return k.geo();
}
/** Кораблі: ніс уздовж +z, вода на y = 0. level 0..3 скільки вантажу на палубі. */
/** Аеропорт завдовжки len клітинок: смуга (z = -1), стоянки, термінал (z = 1). Друга смуга за терміналом (z = 3), третя з власним терміналом (z = 4). */
export function airport(up, len = 6, strips = 1) {
	const h = len / 2, W = len - 0.02, bays = Array.from({ length: h }, (_, i) => (i - (h - 1) / 2) * 1.7), rows = [3, 5, 8][strips - 1], all = new Kit().box(W, 0.95, rows - 0.02, '#c9cedb', 0, -0.965, (rows - 3) / 2);
	const join = (k, g, o) => { for (let n = 0; n < k.p.length; n += 3) all.p.push(k.p[n] * g, k.p[n + 1], k.p[n + 2] * g + o); all.c.push(...k.c); };
	{ const k = new Kit(); // половина: смуга й стоянки
	k.box(W, 0.02, 0.98, '#86d24e', 0, -0.016, -1).box(len - 0.1, 0.012, 0.76, '#5f6580', 0, 0, -1.08).box(W, 0.02, 0.98, '#b3b9ca', 0, -0.012, 0); const n = Math.round((len - 2) / 0.62); for (let i = 0; i <= n; i++) k.box(0.4, 0.005, 0.035, '#ffffff', (i - n / 2) * 0.62, 0.012, -1.08); // розмітка смуги
	for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.box(0.3, 0.005, 0.05, '#ffffff', s * (h - 0.3), 0.012, -1.34 + i * 0.13); for (let i = 0; i <= (len - 0.4) / 0.7; i++) k.box(0.05, 0.05, 0.05, i % 2 ? '#ffffff' : '#ffc83d', -h + 0.2 + i * 0.7, 0, -1.03 + s * 0.42); }
	for (const x of bays) k.box(0.03, 0.006, 0.95, '#ffc83d', x, 0.008, -0.1).box(0.36, 0.006, 0.03, '#ffc83d', x, 0.008, 0.38);
	for (const x of bays.slice(0, -1)) k.box(0.13, 0.13, 0.3, '#e7ebf3', x + 0.42, 0.14, 0.74).box(0.05, 0.14, 0.05, '#7a809c', x + 0.42, 0, 0.64); // трапи
	k.cyl(0.012, 0.012, 0.42, '#ffffff', -h + 0.2, 0, -0.36, 6).add(new THREE.CylinderGeometry(0.03, 0.06, 0.22, 8), '#ff8a2b', -h + 0.31, 0.4, -0.36, 0, 0, Math.PI / 2);
	const cart = (x, z, c) => k.box(0.12, 0.09, 0.2, c, x, 0.025, z).box(0.11, 0.06, 0.08, '#8fd3ee', x, 0.11, z + 0.05).box(0.13, 0.04, 0.05, '#2a2f4f', x, 0, z - 0.06).box(0.13, 0.04, 0.05, '#2a2f4f', x, 0, z + 0.06);
	for (let i = 0; i <= up.speed; i++) cart((h % 2 ? [0.85, -0.85, 2.55, -2.55] : [0, 1.7, -1.7, h - 0.45])[i], 0.42, ['#ffc83d', '#ff5a4e', '#2fb5a5', '#8a5cf0'][i]);
	for (let r = 0; r < strips; r++) join(k, r === 1 ? -1 : 1, [0, 1.95, 5.1][r]); }
	{ const k = new Kit(), cx = -0.55, w = len - 1.9, n = Math.round((w - 0.1) / 0.4); // термінал: скляні фасади дивляться на стоянки
	k.box(w, 0.4, 0.5, '#fff6e2', cx, 0, 1.12); for (const z of strips > 1 ? [0.865, 1.375] : [0.865]) { k.box(w - 0.1, 0.2, 0.02, '#8fd3ee', cx, 0.12, z).box(w - 0.1, 0.07, 0.02, '#ff5a4e', cx, 0.33, z); for (let i = 0; i <= n; i++) k.box(0.03, 0.22, 0.03, '#ffffff', cx - (w - 0.1) / 2 + i * (w - 0.1) / n, 0.11, z); }
	k.box(w + 0.14, 0.05, 0.68, '#2f7fd1', cx, 0.4, 1.1).box(w * 0.32, 0.2, 0.54, '#fff6e2', cx, 0.44, 1.12).box(w * 0.3, 0.11, 0.02, '#8fd3ee', cx, 0.49, 0.845).box(w * 0.35, 0.05, 0.68, '#ff5a4e', cx, 0.64, 1.1);
	const x = h - 0.75; k.cyl(0.17, 0.12, 0.85, '#ffffff', x, 0, 1.12, 10).cyl(0.13, 0.13, 0.06, '#ff5a4e', x, 0.5, 1.12, 10).cyl(0.17, 0.25, 0.2, '#8fd3ee', x, 0.85, 1.12, 10).cyl(0.28, 0.2, 0.06, '#ff5a4e', x, 1.05, 1.12, 10).cyl(0.012, 0.008, 0.25, '#454b66', x, 1.1, 1.12, 5).ball(0.03, '#ff5a4e', x, 1.36, 1.12, 0);
	const box = ['#ff5a4e', '#ffc83d', '#2fb5a5', '#8a5cf0', '#f58a1f']; for (let i = 0; i < 2 + up.pack; i++) k.box(0.17, 0.15, 0.17, box[i], h - 0.38 + (i % 2) * 0.19, i > 1 && i < 4 ? 0.15 : 0, i > 3 ? 0.72 : 0.92);
	for (let i = 0; i < up.reach; i++) k.cyl(0.03, 0.02, 0.12, '#ffffff', 0.8 - h + i * 0.4, 0.45, 1.1, 6).add(new THREE.CylinderGeometry(0.13, 0.04, 0.07, 12), '#ffffff', 0.8 - h + i * 0.4, 0.6, 1.08, -0.7).ball(0.025, '#ff5a4e', 0.8 - h + i * 0.4, 0.68, 1.01, 0);
	join(k, 1, 0); if (strips > 2) join(k, 1, 5.1); }
	return all.geo();
}
/** Де на крилах гвинти: [x, y, z]. */
export const PROPS = [[[-0.24, 0.17, 0.27], [0.24, 0.17, 0.27]], [[-0.28, 0.31, 0.24], [0.28, 0.31, 0.24]], [], [], [], [], [], [], [], [], [[-0.27, 0.13, 0.27], [0.27, 0.13, 0.27]], [], [], [], [], [[-0.44, 0.37, 0.24], [-0.22, 0.37, 0.27], [0.22, 0.37, 0.27], [0.44, 0.37, 0.24]], [], [], []];
export function propeller() { return new Kit().box(0.23, 0.026, 0.008, '#454b66', 0, -0.013).box(0.026, 0.23, 0.008, '#454b66', 0, -0.115).ball(0.022, '#ffc83d', 0, 0, 0.008).geo(); }
/** Літак носом уздовж +z, колеса на y = 0. */
export function plane(m, cargo, full, paint, gear = true) {
	if (m === 14 || m === 18) return newPlane(m, cargo, full, paint || '#ff8a2b', CARGO[cargo]?.color || '#ffc83d', gear, new Kit()); if (m === 6 || m === 8 || m === 9) return dart(m, cargo, full, paint || (m > 7 ? '#6a5cf0' : '#ff5a4e'), CARGO[cargo]?.color || '#ffc83d', gear, new Kit());
	const k = new Kit(), jet = !PROPS[m].length, pax = m % 2 === 0 ? m < 15 : m === 11 || m === 13, own = paint || (m > 9 ? ['#2f9e8f', '#8a5cf0', '#2f7fd1', '#e0455c', '', '#f0832e', '#3ba55d', '#b8860b'][m - 10] : '#ff5a4e'), r = [0.1, 0.12, 0.125, 0.15, 0.155, 0.18, 0, 0.2, 0, 0, 0.11, 0.095, 0.15, 0.19, 0, 0.14, 0.16, 0.185][m], L = [0.92, 0.98, 1.35, 1.4, 1.58, 1.62, 0, 1.78, 0, 0, 1.12, 1.12, 1.72, 1.74, 0, 1.16, 1.46, 1.74][m], y = 0.09 + r, white = pax ? '#ffffff' : '#f1f3f8';
	const wing = (x0, z0, c0, x1, z1, c1, h0, h1, t, color) => { for (const s of [-1, 1]) { // пряме або стрілоподібне крило з обох боків
		const p = (x, h, z) => [s * x, h, z], A = p(x0, h0 + t, z0 + c0 / 2), B = p(x1, h1 + t * 0.6, z1 + c1 / 2), C = p(x1, h1 + t * 0.6, z1 - c1 / 2), D = p(x0, h0 + t, z0 - c0 / 2), E = p(x0, h0, z0 + c0 / 2), F = p(x1, h1, z1 + c1 / 2), G = p(x1, h1, z1 - c1 / 2), H = p(x0, h0, z0 - c0 / 2);
		for (const f of [[A, B, C, D], [E, H, G, F], [A, E, F, B], [D, C, G, H], [B, F, G, C]]) if (s > 0) k.quad(...f, color); else k.quad(f[3], f[2], f[1], f[0], color);
	} };
	k.tube(r, L * 0.5, white, 0, y, L * 0.06, false, 12).add(new THREE.SphereGeometry(r, 12, 8).scale(1, 1, 1.7), white, 0, y, L * 0.31).add(new THREE.CylinderGeometry(r, r * 0.3, L * 0.32, 12), white, 0, y + r * 0.25, -L * 0.345, Math.PI / 2 - 0.1);
	k.tube(r * 1.015, L * 0.09, own, 0, y, -L * 0.13, false, 12).box(r * 1.35, r * 0.5, r * 0.5, '#5fb7dc', 0, y + r * 0.3, L * 0.31 + r * 0.95, 0, -0.5);
	k.box(0.022, 0.24 + r * 0.6, L * 0.15, own, 0, y + r * 0.3, -L * 0.45, 0, -0.35); // кіль
	if (m === 1 || m === 10 || m === 11 || m === 15) wing(0, -L * 0.47, 0.13, 0.26, -L * 0.49, 0.09, y + r * 0.3 + 0.27, y + r * 0.3 + 0.27, 0.02, own); else wing(0, -L * 0.44, 0.15, jet ? 0.27 : 0.23, -L * (jet ? 0.5 : 0.46), 0.08, y + r * 0.4, y + r * 0.4 + 0.02, 0.018, own);
	if (jet) { // стрілоподібні крила й двигуни під ними
		wing(0, 0.06, 0.36, 0.72, -0.24, 0.12, y - r * 0.55, y - r * 0.55 + 0.05, 0.026, '#dfe5ee');
		for (const s of [-1, 1]) for (const [x, z] of m === 11 ? [] : m === 7 ? [[0.27, 0.08], [0.43, 0], [0.59, -0.09]] : m === 3 || m === 5 || m === 13 || m === 17 ? [[0.25, 0.08], [0.46, -0.03]] : [[0.3, 0.07]]) k.tube(0.05, 0.2, own, s * x, y - r * 0.55 - 0.025, z, false, 10).tube(0.038, 0.205, '#2a2f4f', s * x, y - r * 0.55 - 0.025, z, false, 8).box(0.012, 0.12, 0.012, '#ff5a4e', s * 0.72, y - r * 0.55 + 0.05, -0.27);
	} else {
		const h = PROPS[m][0][1], z = 0.08; wing(0, z, 0.21, 0.56, z - 0.02, 0.14, h - 0.01, h + 0.02, 0.024, '#dfe5ee');
		for (const [x, v, w] of PROPS[m]) k.tube(0.042, 0.22, own, x, v, w - 0.12, false, 9);
	}
	if (m === 11) for (const s of [-1, 1]) k.tube(0.045, 0.24, own, s * (r + 0.05), y + r * 0.45, -L * 0.24, false, 10).tube(0.034, 0.245, '#2a2f4f', s * (r + 0.05), y + r * 0.45, -L * 0.24, false, 8); if (m === 12 || m === 13 || m === 17) for (const s of [-1, 1]) k.box(0.014, 0.13, 0.1, own, s * 0.72, y - r * 0.5, -0.25, 0, -0.4);
	if (m === 13) { k.tube(r * 0.86, L * 0.4, white, 0, y + r * 0.55, L * 0.08, false, 12).add(new THREE.SphereGeometry(r * 0.86, 12, 8).scale(1, 1, 1.5), white, 0, y + r * 0.55, L * 0.28).add(new THREE.SphereGeometry(r * 0.86, 12, 8).scale(1, 1, 1.8), white, 0, y + r * 0.5, -L * 0.12); for (let i = 0; i < 8; i++) k.box(r * 1.78, 0.034, 0.034, full ? '#ffe27a' : '#5fb7dc', 0, y + r * 0.72, L * 0.25 - i * L * 0.055); }
	if (m === 4) { k.add(new THREE.SphereGeometry(r * 0.8, 12, 8).scale(0.9, 0.9, 2.2), white, 0, y + r * 0.62, L * 0.2); for (let i = 0; i < 4; i++) k.box(r * 1.5, 0.03, 0.03, full ? '#ffe27a' : '#5fb7dc', 0, y + r * 0.8, L * 0.24 - i * 0.07); }
	if (m === 7) for (const s of [-1, 1]) k.box(0.02, 0.26, 0.17, own, s * 0.27, y + r * 0.3, -L * 0.49, 0, -0.3);
	if (pax) { const n = jet ? 9 : 5; for (let i = 0; i < n; i++) k.box(r * 2.03, 0.035, 0.034, full ? '#ffe27a' : '#5fb7dc', 0, y + r * 0.12, L * 0.27 - i * L * (jet ? 0.058 : 0.09)); } else k.box(r * 2.04, r * 1.05, L * 0.13, full ? CARGO[cargo]?.color || '#ffc83d' : '#b9c3d6', 0, y - r * 0.45, L * 0.17).box(r * 2.06, 0.012, L * 0.13, '#59617e', 0, y - r * 0.02, L * 0.17);
	if (gear) for (const [x, z] of [[0, L * 0.3], [-0.09, -0.03], [0.09, -0.03]]) k.box(0.018, 0.1, 0.018, '#8a92ab', x, 0.03, z).tube(0.032, 0.035, '#2a2f4f', x, 0.032, z, true, 9);
	return jet ? k.geo().scale(0.82, 0.82, 0.82) : k.geo();
}

export function ship(m, cargo, level, paint) {
	const k = new Kit(), hull = (w, l, h, c) => k.add(new THREE.CylinderGeometry(w / 1.732, w / 2.6, h, 6).scale(1, 1, l * 1.732 / w / 2), c, 0, h / 2 - 0.1, 0).box(w * 0.86, h * 0.98, l * 0.3, c, 0, -0.1, -l * 0.27);
	const col = CARGO[cargo]?.color || '#ff7aa8', lid = ['#ff5a4e', '#3f8fd9', '#ffc83d', '#2f9d57', '#8a5cf0'], own = paint || '#ff5a4e';
	if (m > 6) return newShip(m, col, level, own, k, hull, lid); if (m > 2) return lateShip(m, col, level, own, k, hull, lid);
	if (m === 0) {
		hull(0.36, 0.92, 0.2, '#ffffff'); k.box(0.3, 0.035, 0.3, own, 0, 0.09, -0.25).box(0.24, 0.17, 0.26, '#fff3d6', 0, 0.1, 0.02).box(0.25, 0.07, 0.27, '#8fd3ee', 0, 0.17, 0.02).box(0.28, 0.03, 0.32, own, 0, 0.27, 0.01).cyl(0.01, 0.008, 0.2, '#454b66', 0, 0.3, 0.05, 5);
		for (let i = 0; i < level; i++) k.box(0.1, 0.08, 0.1, col, (i - 1) * 0.1, 0.12, -0.27);
	} else if (m === 1) {
		hull(0.44, 1.3, 0.26, '#3b4a7a'); k.box(0.36, 0.03, 0.8, '#c98f5a', 0, 0.15, -0.08).box(0.3, 0.16, 0.26, '#ffffff', 0, 0.17, -0.3).box(0.31, 0.06, 0.27, '#8fd3ee', 0, 0.24, -0.3).box(0.34, 0.03, 0.3, '#fff3d6', 0, 0.33, -0.3).cyl(0.06, 0.055, 0.22, own, 0, 0.36, -0.33, 10).cyl(0.062, 0.06, 0.05, '#2a2f4f', 0, 0.55, -0.33, 10);
		for (let i = 0; i < level * 2; i++) k.box(0.13, 0.11, 0.14, col, i % 2 ? 0.08 : -0.08, 0.18, 0.24 - (i >> 1) * 0.16);
	} else {
		hull(0.54, 1.75, 0.3, own); k.box(0.46, 0.03, 1.2, '#454b66', 0, 0.19, -0.08).box(0.42, 0.34, 0.2, '#ffffff', 0, 0.21, -0.55).box(0.43, 0.07, 0.21, '#8fd3ee', 0, 0.43, -0.55).box(0.5, 0.03, 0.24, '#fff3d6', 0, 0.55, -0.55).cyl(0.05, 0.05, 0.14, '#ffc83d', 0.1, 0.58, -0.58, 8);
		for (let i = 0; i < level * 6; i++) k.box(0.14, 0.12, 0.24, i % 3 === 1 ? col : lid[(i * 3 + 1) % 5], (i % 3 - 1) * 0.15, 0.22 + (i / 9 | 0) * 0.125, 0.3 - (i / 3 | 0) % 3 * 0.26);
	}
	return k.geo();
}
export function boat() {
	const g = new THREE.CylinderGeometry(0.3, 0.18, 0.18, 6).scale(0.6, 1, 1.5);
	return new Kit().add(g, '#ff5a4e', 0, 0.07, 0).box(0.03, 0.9, 0.03, '#8a5a3c', 0, 0.12, 0).tri([0.01, 0.25, -0.04], [0.01, 0.95, -0.04], [0.01, 0.25, -0.42], '#ffffff').tri([-0.01, 0.25, -0.42], [-0.01, 0.95, -0.04], [-0.01, 0.25, -0.04], '#ffffff')
		.tri([0.01, 0.25, 0.05], [0.01, 0.25, 0.36], [0.01, 0.85, 0.05], '#ffc83d').tri([-0.01, 0.85, 0.05], [-0.01, 0.25, 0.36], [-0.01, 0.25, 0.05], '#ffc83d').geo();
}

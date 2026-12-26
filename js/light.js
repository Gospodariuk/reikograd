// Якість графіки, час доби у фоторежимі, вогники вночі та знімок екрана. Методи додаються до класу View у кінці view.js.
import * as THREE from 'three';
import { N } from './sim.js';

/** Готові набори графіки. res: чіткість, shade: тіні, far: наскільки далеко видно дерева й будинки, fps: межа кадрів (0 без межі). */
export const GFX = {
	low: { res: 0, shade: 0, far: 0, fps: 30, clouds: false, smoke: false }, mid: { res: 1, shade: 1, far: 0, fps: 60, clouds: true, smoke: true },
	high: { res: 2, shade: 2, far: 1, fps: 0, clouds: true, smoke: true }, max: { res: 3, shade: 3, far: 2, fps: 0, clouds: true, smoke: true },
};
/** Час доби: небо, сонце (колір, сила, напрямок), розсіяне світло, відтінок моря. */
export const HOURS = {
	dawn: { sky: '#ffd6c4', sun: '#ffbe8a', power: 2.2, hemi: 1.15, up: '#ffe3ea', down: '#b7c79a', sea: [1.02, 0.88, 0.92], dir: [-30, 15, 20], glow: 0.35 },
	noon: { sky: '#8fd6f7', sun: '#fff6e0', power: 2.75, hemi: 1.6, up: '#e8f6ff', down: '#b7d38a', sea: [1, 1, 1], dir: [-10, 38, 9], glow: 0 },
	dusk: { sky: '#f6ad80', sun: '#ffa463', power: 2.3, hemi: 1.15, up: '#c9c0ea', down: '#8f9a94', sea: [0.9, 0.76, 0.86], dir: [32, 12, 14], glow: 0.7 },
	night: { sky: '#18244d', sun: '#a9c0ff', power: 0.85, hemi: 0.5, up: '#6d84d8', down: '#28335e', sea: [0.17, 0.25, 0.46], dir: [-16, 34, -14], glow: 1 },
};
const C = v => new THREE.Color(v), LAMPS = 5000, MOVING = 400;

export const lightMethods = {
	/** Налаштування графіки, див. GFX. */
	detail(g) {
		this.gfx = g; this.fast = g.far === 0; this.gl.setPixelRatio([Math.min(devicePixelRatio, 0.7), 1, Math.min(devicePixelRatio, 2), Math.min(2.5, Math.max(1.5, devicePixelRatio * 1.5))][g.res] ?? 1); this.w = 0;
		const s = [512, 1024, 2048, 4096][g.shade] || 2048, S = this.sun.shadow; this.sun.castShadow = g.shade > 0; if (S.mapSize.x !== s) { if (S.map) { S.map.dispose(); S.map = null; } S.mapSize.set(s, s); }
		for (const c of this.clouds || []) c.visible = g.clouds; if (!g.smoke) this.smoke = [];
	},
	/** Плавно переводить світло до вибраного часу доби. sky: колір неба звичайного дня. */
	daylight(dt, sky) {
		for (const c of this.clouds || []) c.visible = this.gfx?.clouds !== false && this.hour !== 'night';
		const k = 1 - Math.exp(-3 * dt), h = HOURS[this.hour], L = this.lit ||= { k: 0, sky: C('#a9e2f5'), sun: C('#ffffff'), power: 2.5, hemi: 1.55, up: C('#e8f6ff'), down: C('#b7d38a'), sea: new THREE.Vector3(1, 1, 1), dir: new THREE.Vector3(-18, 34, 14), glow: 0 };
		if (h) { const q = L.k < 0.02 ? 1 : k; L.sky.lerp(C(h.sky), q); L.sun.lerp(C(h.sun), q); L.power += (h.power - L.power) * q; L.hemi += (h.hemi - L.hemi) * q; L.up.lerp(C(h.up), q); L.down.lerp(C(h.down), q); L.sea.lerp(new THREE.Vector3(...h.sea), q); L.dir.lerp(new THREE.Vector3(...h.dir), q); }
		L.k += ((h ? 1 : 0) - L.k) * k; L.glow += ((h?.glow || 0) - L.glow) * k; if (!h && L.k < 0.01) { if (L.k) { L.k = L.glow = 0; this.hemi.color.set('#e8f6ff'); this.hemi.groundColor.set('#b7d38a'); this.sea.uniforms.tone.value.set(1, 1, 1); this.offset.set(-18, 34, 14); this.bed?.color.set('#2f9fc0'); this.fluff?.color.set('#ffffff'); } this.lamps5(0); return; }
		const p = L.k, gloom = 1 - this.wet * 0.35; sky.lerp(this.tone5 ||= C('#fff'), 0).lerp(L.sky, p); this.sun.color.lerp(L.sun, p); this.sun.intensity += (L.power * gloom - this.sun.intensity) * p; this.hemi.intensity += (L.hemi - this.hemi.intensity) * p; this.hemi.color.set('#e8f6ff').lerp(L.up, p); this.hemi.groundColor.set('#b7d38a').lerp(L.down, p);
		const tone = this.sea.uniforms.tone.value.set(1, 1, 1).lerp(L.sea, p); this.offset.set(-18, 34, 14).lerp(L.dir, p).setLength(41); this.bed?.color.set('#2f9fc0').multiply(this.tone5.setRGB(tone.x, tone.y, tone.z)); this.fluff?.color.set('#ffffff').lerp(L.sky, p * 0.75); this.lamps5(L.glow * p);
	},
	/** Теплі вогники: вікна, станції, заводи й фари. power 0 ховає їх. */
	lamps5(power) {
		if (power < 0.02) { if (this.beads) this.beads.visible = false; return; }
		if (!this.beads) {
			const g = new THREE.BufferGeometry(), n = LAMPS + MOVING; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('hue', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
			this.beads = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { power: { value: 0 }, scale: { value: 1 } },
				vertexShader: 'attribute vec4 hue; varying vec3 c; uniform float scale; void main(){ c = hue.rgb; vec4 v = modelViewMatrix*vec4(position,1.); v.z += .55; gl_Position = projectionMatrix*v; gl_PointSize = clamp(hue.a*scale/max(.2,-v.z), 1.5, 260.); }',
				fragmentShader: 'varying vec3 c; uniform float power; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1.,0.,d); gl_FragColor = vec4(c*(a*a*.55 + smoothstep(.22,.05,d))*power, 1.); }' }));
			this.beads.frustumCulled = false; this.beads.renderOrder = 5; this.scene.add(this.beads); this.beadsFor = null;
		}
		const m = this.beads, P = m.geometry.attributes.position, H = m.geometry.attributes.hue, s = this.sim, key = this.big ? `${this.look.x >> 4},${this.look.z >> 4}` : 'all'; m.visible = true; m.material.uniforms.power.value = power; m.material.uniforms.scale.value = this.canvas.clientHeight * this.gl.getPixelRatio() * 1.45;
		if (this.beadsFor?.sim !== s || this.beadsFor.key !== key) {
			let n = 0; const put = (x, y, z, c, r) => { if (n >= LAMPS) return; P.setXYZ(n, x, y, z); H.setXYZW(n, ...c, r); n++; }, up = c => Math.max(0, s.ground(c % N, c / N | 0)), R = this.big ? 60 : 1e9, near = c => Math.abs(c % N - this.look.x) < R && Math.abs((c / N | 0) - this.look.z) < R;
			for (const q of s.sites) { if (q.dead || q.veil || Math.abs(q.x - this.look.x) > R + 12 || Math.abs(q.z - this.look.z) > R + 12) continue; if (q.homes) for (const c of q.homes) { if (near(c)) { const tall = q.flats?.[c] || 0; for (let i = 0; i <= tall; i++) put(c % N + ((c * 7 + i * 3) % 5 - 2) * 0.09, up(c) + 0.26 + i * 0.36, (c / N | 0) + ((c * 3 + i) % 5 - 2) * 0.09, c % 3 ? [1, 0.72, 0.32] : [1, 0.86, 0.55], 0.62); } } else { const x = q.x + (q.size - 1) / 2, z = q.z + (q.size - 1) / 2, y = up(Math.round(z) * N + Math.round(x)); put(x - 0.4, y + 0.6, z + 0.4, [1, 0.6, 0.25], 1); put(x + 0.5, y + 1.05, z - 0.2, [1, 0.35, 0.25], 0.5); } }
			for (const q of [...s.stations, ...s.halts]) (q.cells || []).forEach((c, i) => { if (near(c) && i % 2 === 0) put(c % N, up(c) + 0.5, c / N | 0, [1, 0.92, 0.7], 0.75); }); for (let i = n; i < LAMPS; i++) P.setXYZ(i, 0, -90, 0); this.beadsFor = { sim: s, key };
		}
		let k = LAMPS; for (const [i, e] of this.trainMeshes) { const L = e.cars[0]; if (!L || !e.g.visible || k >= LAMPS + MOVING) continue; const t = s.mover(i), w = t?.plane !== undefined ? 0.6 : t?.type !== undefined ? 0.2 : 0.42; P.setXYZ(k, L.position.x + Math.sin(L.rotation.y) * w, L.position.y + 0.2, L.position.z + Math.cos(L.rotation.y) * w); H.setXYZW(k, 1, 0.95, 0.75, 0.8); k++; }
		for (; k < LAMPS + MOVING && P.getY(k) > -80; k++) P.setXYZ(k, 0, -90, 0); P.needsUpdate = H.needsUpdate = true;
	},
	/** Знімок того, що видно, без кнопок і підписів. Довший бік до 3840 точок. */
	snap() {
		const w = this.canvas.clientWidth, h = this.canvas.clientHeight, was = this.gl.getPixelRatio(), most = Math.min(3840, this.gl.capabilities.maxTextureSize); this.gl.setPixelRatio(Math.min(most / Math.max(w, h), Math.max(2, was))); this.gl.setSize(w, h, false); this.gl.render(this.scene, this.cam);
		let out = this.canvas; if (this.bright && this.bright !== 1) { out = document.createElement('canvas'); out.width = this.canvas.width; out.height = this.canvas.height; const c = out.getContext('2d'); c.filter = `brightness(${this.bright})`; c.drawImage(this.canvas, 0, 0); }
		const done = new Promise(r => out.toBlob(r, 'image/png')); this.gl.setPixelRatio(was); this.w = 0; this.size(); this.gl.render(this.scene, this.cam); return done;
	},
	/** Яскравість картинки: 1 звичайна. */
	shine(v) { this.bright = v; this.canvas.style.filter = v === 1 ? '' : `brightness(${v})`; },
};

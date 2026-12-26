// Картинки транспорту для меню: ті самі моделі, що їздять островом, сфотографовані один раз.
import * as THREE from 'three';
import { toon, ink, shell, car, loco, ship, plane, propeller, PROPS } from './models.js';

const W = 208, H = 144, done = new Set();
let gl = null, scene, cam, sheet;

function studio() {
	gl = new THREE.WebGLRenderer({ alpha: true, antialias: true }); gl.setSize(W, H, false);
	scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#f4faff', '#c9d2ea', 1.9));
	const sun = new THREE.DirectionalLight('#fff4de', 2.4); sun.position.set(1.5, 3, 1.2); scene.add(sun);
	cam = new THREE.OrthographicCamera(); cam.position.set(3, 1.7, 2.1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
	document.head.append(sheet = document.createElement('style'));
}
/** Клас CSS із картинкою: kind 'car' або 'loco', model номер моделі, cargo вантаж у кузові. */
export function picture(kind, model, cargo = '') {
	const name = `pic-${kind}${model}${cargo}`; if (done.has(name)) return name;
	done.add(name);
	try {
		if (!gl) studio();
		const geo = kind === 'car' ? car(model, cargo, true) : kind === 'ship' ? ship(model, cargo, 2) : kind === 'plane' ? plane(model, cargo, true) : loco(model), line = shell(geo, 0.006), m = new THREE.Mesh(geo, toon); m.add(new THREE.Mesh(line, ink)); scene.add(m);
		if (kind === 'plane') for (const [x, y, z] of PROPS[model]) { const w = new THREE.Mesh(propeller(), toon); w.position.set(x, y, z); w.rotation.z = 0.6; m.add(w); }
		const p = geo.attributes.position, v = new THREE.Vector3(); let l = 9, r = -9, b = 9, t = -9;
		for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(cam.matrixWorldInverse); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); }
		const half = Math.max((r - l) / W, (t - b) / H) * 0.54, x = (l + r) / 2, y = (b + t) / 2;
		Object.assign(cam, { left: x - half * W, right: x + half * W, bottom: y - half * H, top: y + half * H, near: 0.1, far: 10 }); cam.updateProjectionMatrix();
		gl.render(scene, cam); sheet.append(`.${name}{background-image:url(${gl.domElement.toDataURL()})}\n`);
		scene.remove(m); geo.dispose(); line.dispose();
	} catch (e) { console.warn('no picture', e); } // без картинки меню працює далі
	return name;
}

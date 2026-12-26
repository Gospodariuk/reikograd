// Картинки для меню: ті самі моделі, що на острові, сфотографовані один раз. Окремий транспорт і цілі сцени (scenes.js).
import * as THREE from 'three';
import { both, toon, ink, shell, car, loco, ship, plane, propeller, PROPS } from './models.js';
import { cityHouse } from './ghost.js';
import { scenery } from './scenes.js';

const done = new Set(), queue = []; let gl = null, scene, cam, sheet, busy = false;

function studio() {
	gl = new THREE.WebGLRenderer({ alpha: true, antialias: true });
	scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#f4faff', '#c9d2ea', 1.9));
	const sun = new THREE.DirectionalLight('#fff4de', 2.4); sun.position.set(1.5, 3, 1.2); scene.add(sun);
	cam = new THREE.OrthographicCamera();
	document.head.append(sheet = document.createElement('style'));
}
/** Знімає модель geo і створює клас CSS name з картинкою W на H. */
function shoot(name, geo, W, H, line, eye, props = [], mat = toon) {
	if (!gl) studio(); gl.setSize(W, H, false); cam.position.set(...eye); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
	const edge = shell(geo, line), m = new THREE.Mesh(geo, mat); m.add(new THREE.Mesh(edge, ink)); scene.add(m);
	for (const [x, y, z] of props) { const w = new THREE.Mesh(propeller(), toon); w.position.set(x, y, z); w.rotation.z = 0.6; m.add(w); }
	const p = geo.attributes.position, v = new THREE.Vector3(); let l = 99, r = -99, b = 99, t = -99;
	for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(cam.matrixWorldInverse); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); }
	const half = Math.max((r - l) / W, (t - b) / H) * 0.54, x = (l + r) / 2, y = (b + t) / 2;
	Object.assign(cam, { left: x - half * W, right: x + half * W, bottom: y - half * H, top: y + half * H, near: 0.1, far: 30 }); cam.updateProjectionMatrix();
	gl.render(scene, cam); sheet.append(`.${name}{background-image:url(${gl.domElement.toDataURL()})}\n`); scene.remove(m); geo.dispose(); edge.dispose();
}
/** Підвалина під спорудою потрібна лише на схилі: на картинці лишаємо тонку плиту. */
function slim(geo) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.03) p.setY(i, -0.03); return geo; }
const safe = f => { try { f(); } catch (e) { console.warn('no picture', e); } }; // без картинки меню працює далі
/** Клас CSS із картинкою: kind 'car', 'loco', 'ship' або 'plane', model номер моделі, cargo вантаж у кузові. later: зняти трохи згодом. */
export function picture(kind, model, cargo = '', later = false) {
	const name = `pic-${kind}${model}${cargo}`; if (done.has(name)) return name; done.add(name);
	const f = () => safe(() => shoot(name, kind === 'car' ? car(model, cargo, true) : kind === 'ship' ? ship(model, cargo, 2) : kind === 'plane' ? plane(model, cargo, true) : kind === 'city' ? slim(cityHouse(model)) : loco(model), 208, 144, 0.006, [3, 1.7, 2.1], kind === 'plane' ? PROPS[model] : []));
	if (later) put(f); else f(); return name;
}
/** Клас CSS із картинкою сцени. Сцени знімаємо по черзі, щоб меню відкривалося одразу. */
export function vista(kind) { const name = 'pic-' + kind, ui = kind.startsWith('ui-'); if (!done.has(name)) { done.add(name); put(() => safe(() => shoot(name, /^ui-(home|shed|depot|dock|port|clear|signal|light)/.test(kind) ? slim(scenery(kind)) : scenery(kind), ui ? 208 : 336, ui ? 144 : 232, ui ? 0.014 : kind.startsWith('land') ? 0.005 : 0.008, kind.startsWith('land') ? [2.2, 5, 7.4] : [3.4, 3.5, 6.4], [], both))); } return name; }
function put(f) { queue.push(f); if (busy) return; busy = true; const go = () => { const t = performance.now(); while (queue.length && performance.now() - t < 9) queue.shift()(); if (queue.length) setTimeout(go, 16); else busy = false; }; setTimeout(go, 0); }

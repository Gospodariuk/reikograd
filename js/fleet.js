// Моделі транспорту версії 6.2: паровози, тепловози, електровози, автобуси, вантажівки й кораблі. k це набір Kit із models.js.
// Кожна модель описана коротким записом (довжина, форма, кольори), а малюють їх спільні будівники.
import * as THREE from 'three';

const DARK = '#30354f', INK = '#2a2f4f', GLASS = '#a8e3f7', LAMP = '#fff6c9', NIGHT = '#26304f', STEEL = '#8d97b3', PALE = '#d9dee8', CYAN = '#7ce0ff';

// --- Локомотиви 12-27 -------------------------------------------------------------------------------
/** Струмоприймач: складений лікоть із лижею. */
const arm = (k, y, z, e = 1) => k.box(0.1, 0.014, 0.08, '#59617e', 0, y, z).box(0.01, 0.1, 0.01, DARK, 0, y + 0.006, z + 0.01 * e, 0, -0.7 * e).box(0.01, 0.1, 0.01, DARK, 0, y + 0.062, z + 0.01 * e, 0, 0.7 * e).box(0.17, 0.01, 0.022, DARK, 0, y + 0.142, z - 0.02 * e);
const fan = (k, y, z, r = 0.04) => k.cyl(r, r, 0.014, STEEL, 0, y, z, 10).box(r * 1.5, 0.006, 0.01, DARK, 0, y + 0.014, z);
const lamps = (k, y, z, w = 0.06) => { for (const s of [-1, 1]) k.tube(0.017, 0.014, LAMP, s * w, y, z); };
const warn = (k, c, z) => { for (let i = 0; i < 4; i++) k.box(0.05, 0.034, 0.008, i % 2 ? DARK : c, -0.075 + i * 0.05, 0.083, z); };
/** Обтічний ніс: long довжина, h висота. */
const nose = (k, e, z, long, c, h = 0.82, r = 0.105) => { k.add(new THREE.SphereGeometry(r, 14, 8).scale(1, h, long), c, 0, 0.185, e * z).add(new THREE.SphereGeometry(r * 1.02, 14, 5, 0, 7, 0.55, 0.5).scale(0.9, h * 1.02, long), NIGHT, 0, 0.187, e * z); for (const s of [-1, 1]) k.ball(0.014, LAMP, s * 0.06, 0.16, e * (z + r * long * 0.84), 1); };

/** Довгий капот із ґратами: c колір, z0 і z1 межі, h висота. */
function hood(k, c, z0, z1, h, trim, fans = 2) {
	const l = z1 - z0, z = (z0 + z1) / 2; k.box(0.165, h, l, c, 0, 0.117, z).box(0.17, 0.028, l + 0.002, trim, 0, 0.15, z).box(0.13, 0.016, l - 0.02, DARK, 0, 0.117 + h, z); const n = Math.max(2, Math.round(l / 0.07));
	for (let i = 0; i < n; i++) k.box(0.171, h * 0.33, 0.02, DARK, 0, 0.117 + h * 0.52, z0 + (i + 0.5) * l / n); for (let i = 0; i < fans; i++) fan(k, 0.133 + h, z0 + (i + 0.5) * l / fans, 0.034);
}
function cab(k, c, z, l, h, roofed) { k.box(0.208, h, l, c, 0, 0.117, z).box(0.213, 0.07, l * 0.66, GLASS, 0, 0.117 + h * 0.54, z).box(0.17, 0.07, l + 0.006, GLASS, 0, 0.117 + h * 0.54, z).box(0.222, 0.022, l + 0.03, roofed, 0, 0.117 + h, z); }
/** Коробка з кабінами по краях: L довжина, лоб похилий на tilt. */
function boxy(k, c, L, o) {
	const f = L / 2; k.box(0.2, 0.04, L, DARK, 0, 0.078).box(0.212, 0.19, L - 0.16, c, 0, 0.11).box(0.18, 0.026, L - 0.2, o.roof || PALE, 0, 0.3); if (o.band) k.box(0.217, o.wide || 0.04, L - 0.158, o.band, 0, o.at || 0.14);
	const n = o.slots ?? 5; for (let i = 0; i < n; i++) k.box(0.217, 0.045, (L - 0.34) / n * 0.72, i % 2 ? NIGHT : '#59617e', 0, 0.225, (i - (n - 1) / 2) * (L - 0.34) / n);
	for (const e of [-1, 1]) { k.box(0.206, 0.12, 0.09, o.face || c, 0, 0.11, e * (f - 0.045)).box(0.2, 0.085, 0.07, c, 0, 0.215, e * (f - 0.075)).box(0.176, 0.075, 0.02, GLASS, 0, 0.225, e * (f - 0.042), 0, -e * (o.tilt ?? 0.45)).box(0.216, 0.05, 0.045, GLASS, 0, 0.225, e * (f - 0.11)); lamps(k, 0.175, e * f, 0.07); if (o.nose) k.box(0.208, 0.04, 0.092, o.nose, 0, 0.115, e * (f - 0.045)); }
}
/** Вагонний потяг: вікна вздовж боків і обтічні носи. */
function railcar(k, L, white, c, o) {
	const f = L / 2; k.box(0.2, 0.05, L - 0.12, INK, 0, 0.065).box(0.208, 0.17, f * 1.15, white, 0, 0.1).box(0.19, 0.03, f * 1.15, o.top || white, 0, 0.268).box(0.213, o.belt || 0.045, f * 1.16, c, 0, 0.1); const n = o.panes || 6;
	if (o.strip) k.box(0.213, 0.052, f * 1.08, NIGHT, 0, 0.195); else for (let i = 0; i < n; i++) k.box(0.213, 0.06, 0.034, '#8fd3ee', 0, 0.188, (i - (n - 1) / 2) * f * 1.05 / n); if (o.line) k.box(0.2135, 0.014, f * 1.16, o.line, 0, 0.163);
	for (const e of [-1, 1]) { nose(k, e, f - 0.105 * o.long, o.long, o.tip || white, o.high); k.add(new THREE.SphereGeometry(0.108, 14, 6, 0, 7, 1.75, 0.6).scale(1, o.high || 0.8, o.long), c, 0, 0.187, e * (f - 0.105 * o.long)); }
}
function steam(m, k, paint, bogie, buffers) {
	const big = m === 12, c = big ? '#343b5e' : paint || '#2f6fd0', red = big ? paint || '#e0483a' : '#f4f6fb', n = big ? 4 : 3; // Ведмідь і Фазан
	for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.tube(big ? 0.05 : 0.054, 0.026, big ? '#d8402f' : '#59617e', s * 0.1, big ? 0.05 : 0.054, -0.03 + i * 0.1, true, 14).tube(0.02, 0.034, '#fff3d6', s * 0.1, 0.052, -0.03 + i * 0.1, true, 8);
	k.box(0.2, 0.024, 0.46, DARK, 0, 0.098, 0.125); bogie(k, -0.25, 0.036, 0.11); k.box(0.19, 0.028, 0.24, DARK, 0, 0.075, -0.245).box(0.2, big ? 0.15 : 0.18, 0.22, c, 0, 0.1, -0.245).box(0.206, 0.026, 0.226, red, 0, 0.13, -0.245);
	for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.045, 0), i % 2 ? DARK : '#454b66', (i % 2 - 0.5) * 0.08, big ? 0.257 : 0.283, -0.315 + (i >> 1) * 0.07);
	if (big) { for (const s of [-1, 1]) k.box(0.01, 0.016, 0.32, '#e4e9f2', s * 0.124, 0.035, 0.11).box(0.05, 0.055, 0.1, '#d8402f', s * 0.105, 0.07, 0.3).box(0.012, 0.15, 0.13, '#454b66', s * 0.112, 0.16, 0.3);
		k.tube(0.095, 0.32, c, 0, 0.215, 0.12, false, 16).tube(0.099, 0.075, INK, 0, 0.215, 0.3, false, 16).tube(0.066, 0.016, STEEL, 0, 0.215, 0.342, false, 14).tube(0.018, 0.026, '#ffc83d', 0, 0.215, 0.35, false, 8); for (const z of [0, 0.08, 0.16, 0.24]) k.tube(0.0975, 0.01, '#ffc83d', 0, 0.215, z, false, 16);
		k.cyl(0.036, 0.04, 0.07, INK, 0, 0.3, 0.3, 12).box(0.09, 0.035, 0.14, c, 0, 0.3, 0.17).ball(0.03, '#ffc83d', 0, 0.31, 0.05, 1); cab(k, c, -0.06, 0.12, 0.2, red); k.box(0.2, 0.05, 0.02, red, 0, 0.064, 0.345); lamps(k, 0.13, 0.35, 0.075);
	} else { k.box(0.206, 0.12, 0.4, c, 0, 0.1, 0.11).add(new THREE.CylinderGeometry(0.103, 0.103, 0.4, 16, 1, false, -Math.PI / 2, Math.PI), c, 0, 0.215, 0.11, Math.PI / 2, 0, Math.PI).add(new THREE.SphereGeometry(0.104, 16, 9).scale(1, 1.05, 0.72), c, 0, 0.205, 0.31).box(0.212, 0.022, 0.42, red, 0, 0.17, 0.11).box(0.212, 0.012, 0.42, '#ffc83d', 0, 0.14, 0.11);
		k.box(0.05, 0.03, 0.24, INK, 0, 0.31, 0.16).tube(0.028, 0.03, LAMP, 0, 0.235, 0.375, false, 10).box(0.214, 0.075, 0.07, GLASS, 0, 0.205, -0.055).box(0.19, 0.075, 0.13, INK, 0, 0.24, -0.06); }
	buffers(k, 0.345);
}
/** Локомотив m (12-27) кольору маршруту paint. */
export function newLoco(m, k, paint, bogie, buffers) {
	const two = (z = 0.2, gap = 0.13) => { bogie(k, -z, 0.042, gap); bogie(k, z, 0.042, gap); };
	if (m < 14) steam(m, k, paint, bogie, buffers);
	else if (m === 14) { const c = paint || '#ffb52e'; two(0.15, 0.1); k.box(0.21, 0.035, 0.52, DARK, 0, 0.082); hood(k, c, -0.25, -0.055, 0.105, DARK, 1); hood(k, c, 0.075, 0.25, 0.105, DARK, 1); cab(k, c, 0.01, 0.13, 0.2, DARK); for (const e of [-1, 1]) { lamps(k, 0.18, e * 0.255, 0.05); warn(k, '#ffe27a', e * 0.262); } k.cyl(0.018, 0.018, 0.06, INK, 0.04, 0.23, 0.12, 8); buffers(k, 0.26); // Борсук
	} else if (m === 15) { const c = paint || '#2f7f8f'; for (const z of [-0.25, 0.22]) bogie(k, z, 0.042, 0.15); k.box(0.21, 0.035, 0.7, DARK, 0, 0.082).box(0.15, 0.05, 0.2, '#59617e', 0, 0.04, -0.02); hood(k, c, -0.345, 0.1, 0.165, '#ffd25e', 3); cab(k, c, 0.175, 0.15, 0.21, '#ffd25e'); k.box(0.17, 0.11, 0.1, c, 0, 0.117, 0.295).box(0.174, 0.028, 0.102, '#ffd25e', 0, 0.15, 0.295); lamps(k, 0.2, 0.35, 0.045); warn(k, '#ffd25e', 0.352); for (const s of [-1, 1]) k.box(0.006, 0.006, 0.44, '#ffffff', s * 0.103, 0.18, -0.12); buffers(k, 0.348); // Вовк
	} else if (m === 16) { const c = paint || '#e2543c'; two(0.21); railcar(k, 0.7, '#fff3d6', c, { long: 1.05, high: 0.9, panes: 7, belt: 0.06 }); k.box(0.1, 0.03, 0.16, STEEL, 0, 0.292, -0.08).cyl(0.014, 0.014, 0.05, INK, 0.05, 0.29, 0.1, 7); buffers(k, 0.335); // Куниця
	} else if (m === 17) { const c = paint || '#1f8a5b'; two(0.22, 0.15); k.box(0.2, 0.05, 0.62, DARK, 0, 0.07).box(0.21, 0.19, 0.42, c, 0, 0.1, 0).box(0.214, 0.06, 0.42, '#ffe27a', 0, 0.13, 0).box(0.17, 0.02, 0.4, DARK, 0, 0.29); for (let i = 0; i < 5; i++) k.box(0.215, 0.05, 0.028, DARK, 0, 0.22, -0.14 + i * 0.07); for (const z of [-0.12, 0, 0.12]) fan(k, 0.31, z); for (const e of [-1, 1]) { nose(k, e, 0.21, 1.35, '#ffe27a', 0.95); k.box(0.2, 0.05, 0.12, c, 0, 0.09, e * 0.24); } buffers(k, 0.335); // Пума
	} else if (m === 18) { const c = paint || '#c23b4c'; for (const z of [-0.27, -0.13, 0.13, 0.27]) bogie(k, z, 0.044, 0.075); boxy(k, c, 0.74, { band: '#ffffff', wide: 0.026, at: 0.165, slots: 9, roof: '#454b66', nose: '#ffffff', tilt: 0.25 }); for (const z of [-0.2, -0.07, 0.07, 0.2]) fan(k, 0.325, z, 0.05); for (const z of [-0.135, 0.135]) k.box(0.05, 0.05, 0.05, INK, 0.045, 0.32, z); buffers(k, 0.365); // Буревій
	} else if (m === 19) { const c = paint || '#58b947'; two(0.21, 0.15); boxy(k, '#f4f7fc', 0.68, { band: c, wide: 0.07, at: 0.112, slots: 4, roof: '#59617e', face: c, tilt: 0.55 }); k.box(0.15, 0.05, 0.2, c, 0, 0.32, -0.1).box(0.155, 0.014, 0.202, '#c6f03a', 0, 0.34, -0.1); fan(k, 0.325, 0.09, 0.05); buffers(k, 0.335); // Єнот
	} else if (m === 20) { const c = paint || '#f0832e'; two(0.15, 0.1); k.box(0.2, 0.04, 0.52, DARK, 0, 0.078); hood(k, c, -0.25, -0.09, 0.1, '#ffffff', 0); hood(k, c, 0.09, 0.25, 0.1, '#ffffff', 0); cab(k, c, 0, 0.18, 0.19, '#ffffff'); arm(k, 0.327, 0); for (const e of [-1, 1]) lamps(k, 0.17, e * 0.255, 0.05); buffers(k, 0.26); // Білка
	} else if (m === 21) { const c = paint || '#2f7fd1'; two(0.21); railcar(k, 0.68, '#f4f7fc', c, { long: 0.75, high: 0.92, panes: 7, belt: 0.075, line: '#ffc83d' }); for (const e of [-1, 1]) k.box(0.215, 0.14, 0.05, '#ffc83d', 0, 0.105, e * 0.12); arm(k, 0.3, -0.06); buffers(k, 0.325); // Газель
	} else if (m === 22) { const c = paint || '#7b4fd0'; two(0.21, 0.15); boxy(k, c, 0.68, { band: '#ffd25e', wide: 0.022, at: 0.185, slots: 5, tilt: 0.7, nose: '#ffd25e' }); arm(k, 0.326, -0.17); arm(k, 0.326, 0.17, -1); k.box(0.09, 0.03, 0.12, '#59617e', 0, 0.326, 0); buffers(k, 0.335); // Соболь
	} else if (m === 23) { const c = paint || '#23766b'; for (const z of [-0.27, -0.12, 0.12, 0.27]) bogie(k, z, 0.042, 0.075); boxy(k, c, 0.74, { band: '#ff8a2b', wide: 0.045, at: 0.12, slots: 8, tilt: 0.35 }); k.box(0.222, 0.2, 0.022, INK, 0, 0.1).box(0.17, 0.04, 0.03, INK, 0, 0.29); arm(k, 0.326, -0.2); arm(k, 0.326, 0.2, -1); for (const z of [-0.07, 0.07]) fan(k, 0.326, z, 0.035); buffers(k, 0.365); // Кобра
	} else if (m === 24) { const c = paint || '#f2a51e'; two(0.21); railcar(k, 0.74, '#f7f9fc', c, { long: 1.45, high: 0.8, strip: true, belt: 0.03, line: INK }); k.box(0.12, 0.03, 0.2, INK, 0, 0.29, -0.02); arm(k, 0.3, -0.13); buffers(k, 0.345); // Леопард
	} else if (m === 25) { const c = paint || '#1f4f9e'; for (const z of [-0.27, -0.09, 0.09, 0.27]) bogie(k, z, 0.046, 0.085); boxy(k, c, 0.76, { band: CYAN, wide: 0.02, at: 0.19, slots: 7, roof: '#c9ccd6', face: '#f4f7fc', tilt: 0.6 }); k.box(0.222, 0.05, 0.6, '#f4f7fc', 0, 0.112); arm(k, 0.326, -0.24); arm(k, 0.326, 0.24, -1); k.box(0.12, 0.05, 0.2, '#59617e', 0, 0.326, 0); buffers(k, 0.375); // Тайфун
	} else if (m === 26) { const c = paint || '#12a5b8'; two(0.19); railcar(k, 0.78, '#ffffff', c, { long: 1.95, high: 0.76, strip: true, belt: 0.022, line: c }); k.box(0.03, 0.045, 0.22, c, 0, 0.285, 0.02); arm(k, 0.296, -0.12); buffers(k, 0.34); // Метеор
	} else { const c = paint || '#2fa4d8'; two(0.21, 0.15); boxy(k, '#f4f7fc', 0.7, { band: c, wide: 0.085, at: 0.112, slots: 3, face: c, tilt: 0.75, roof: '#59617e' }); for (const z of [-0.12, 0.02, 0.16]) k.tube(0.045, 0.12, '#ffffff', 0, 0.345, z, false, 12).tube(0.047, 0.016, CYAN, 0, 0.345, z, false, 12); for (const s of [-1, 1]) k.ball(0.022, CYAN, s * 0.107, 0.155, 0, 1); buffers(k, 0.345); } // Вулкан
	return k.geo();
}

// --- Автобуси 14-21 і вантажівки 22-30 --------------------------------------------------------------
const wheels = (k, list, r = 0.033, x = 0.068, hub = PALE) => { for (const z of list) for (const s of [-1, 1]) k.tube(r, 0.028, INK, s * x, r, z, true, 9).tube(r * 0.48, 0.03, hub, s * x, r, z, true, 6); };
const BUS = {
	14: { L: 0.31, h: 0.13, c: '#ff8a5c', top: '#fff3d6', w: [-0.09, 0.09], n: 3, van: 1 }, 15: { L: 0.46, h: 0.165, c: '#17908d', top: '#f4f7fc', w: [-0.16, -0.09, 0.15], n: 5, dark: 1, ac: 1 },
	16: { L: 0.58, h: 0.15, c: '#e0455c', top: '#fff3d6', w: [-0.23, -0.03, 0.22], n: 6, joints: [-0.05] }, 17: { L: 0.46, h: 0.15, c: '#6fbf3f', top: '#ffffff', w: [-0.15, 0.15], n: 5, tanks: 1 },
	18: { L: 0.5, h: 0.15, c: '#ff7aa8', top: '#ffffff', w: [-0.17, -0.1, 0.17], n: 5, deck: 1 }, 19: { L: 0.5, h: 0.155, c: '#2f7fd1', top: '#f4f7fc', w: [-0.17, 0.16], n: 5, dark: 1, h2: 1, glow: 1 },
	20: { L: 0.62, h: 0.15, c: '#3ba55d', top: '#f4f7fc', w: [-0.25, -0.1, 0.09, 0.25], n: 7, joints: [-0.105, 0.105], glow: 1, ac: 1 }, 21: { L: 0.6, h: 0.15, c: '#6a5cf0', top: '#f4f5ff', w: [], n: 6, dark: 1, float: 1, glow: 1 },
};
function newBus(o, full, paint, k) {
	const L = o.L, f = L / 2, c = paint || o.c, pane = full ? '#ffe27a' : o.dark ? '#5b8fb8' : '#8fd3ee', y = o.float ? 0.055 : 0.035, H = o.h, step = (L - 0.05) / o.n; wheels(k, o.w, 0.033, 0.068, o.glow ? CYAN : PALE);
	if (o.float) k.box(0.15, 0.022, L - 0.05, INK, 0, 0.026).box(0.158, 0.01, L - 0.03, CYAN, 0, 0.044); k.box(0.157, H * 0.46, L, c, 0, y).box(0.152, H * 0.5, L - 0.012, o.top, 0, y + H * 0.44).box(0.157, 0.02, L, c, 0, y + H * 0.92);
	for (let i = 0; i < o.n; i++) k.box(0.158, H * 0.36, step * 0.76, pane, 0, y + H * 0.5, (i - (o.n - 1) / 2) * step); k.box(0.134, H * 0.42, 0.012, '#8fd3ee', 0, y + H * 0.46, f);
	for (const z of o.joints || []) for (let i = -1; i < 2; i++) k.box(0.162, H * 0.98, 0.012, i ? DARK : '#59617e', 0, y, z + i * 0.014); const roof = y + H * 0.92 + 0.02;
	if (o.van) k.box(0.15, 0.05, 0.05, c, 0, 0.04, f + 0.012).box(0.13, 0.012, 0.012, PALE, 0, 0.05, f + 0.038); if (o.ac) k.box(0.11, 0.024, 0.13, PALE, 0, roof, -L * 0.2).box(0.09, 0.008, 0.09, '#59617e', 0, roof + 0.022, -L * 0.2);
	if (o.tanks) { k.box(0.13, 0.012, 0.3, PALE, 0, roof, -0.02); for (const s of [-1, 0, 1]) k.tube(0.024, 0.26, '#35c6c0', s * 0.044, roof + 0.03, -0.02, false, 9); } if (o.h2) { for (const z of [-0.12, 0.03]) k.tube(0.032, 0.12, '#ffffff', 0, roof + 0.026, z, false, 10).tube(0.034, 0.016, CYAN, 0, roof + 0.026, z, false, 10); }
	if (o.deck) { k.box(0.152, 0.03, L, c, 0, roof - 0.004).box(0.154, 0.05, 0.12, '#ffffff', 0, roof + 0.02, f - 0.065).box(0.132, 0.034, 0.012, '#8fd3ee', 0, roof + 0.026, f); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.044, 0.034, 0.024, i % 2 ? '#ffc83d' : '#3f8fd9', s * 0.036, roof + 0.026, -f + 0.05 + i * 0.062); for (const s of [-1, 1]) k.box(0.006, 0.05, L - 0.13, '#ffffff', s * 0.075, roof + 0.02, -0.06); }
	if (o.glow) k.box(0.12, 0.01, 0.014, CYAN, 0, y + 0.03, f + 0.004); else k.box(0.14, 0.014, 0.012, INK, 0, y + 0.004, f + 0.004); for (const s of [-1, 1]) k.box(0.025, 0.02, 0.01, LAMP, s * 0.05, y + 0.025, f + 0.003); return k.geo();
}
const TRUCK = {
	22: { L: 0.31, cab: 'pick', c: '#3f8fd9', w: [-0.09, 0.09], beds: [[-0.155, 0.13]] }, 23: { L: 0.44, cab: 'flat', c: '#ffb52e', w: [-0.15, -0.08, 0.14], beds: [[-0.22, 0.31]] }, 24: { L: 0.58, cab: 'flat', c: '#c9812a', w: [-0.23, -0.12, 0.05, 0.22], beds: [[-0.29, 0.2], [-0.05, 0.2]] },
	25: { L: 0.5, cab: 'flat', c: '#35a852', w: [-0.18, -0.1, 0.17], beds: [[-0.25, 0.33]], tank: 1 }, 26: { L: 0.54, cab: 'long', c: '#d23f4d', w: [-0.21, -0.14, 0.06, 0.21], beds: [[-0.27, 0.31]] }, 27: { L: 0.46, cab: 'giant', c: '#ffc21f', w: [], beds: [[-0.23, 0.31]], big: 1.24 },
	28: { L: 0.54, cab: 'pod', c: '#2fa4d8', w: [-0.21, -0.14, 0.19], beds: [[-0.27, 0.36]], h2: 1 }, 29: { L: 0.68, cab: 'long', c: '#8a5cf0', w: [-0.29, -0.2, -0.07, 0.03, 0.17, 0.28], beds: [[-0.34, 0.215], [-0.105, 0.215]] }, 30: { L: 0.62, cab: 'pod', c: '#e0459a', w: [], beds: [[-0.31, 0.22], [-0.075, 0.22]], float: 1 },
};
/** Вантажівка: body(довжина, середина) малює кузов із вантажем. */
function newTruck(o, paint, k, body) {
	const L = o.L, f = L / 2, c = paint || o.c, pod = o.cab === 'pod', big = o.cab === 'giant'; if (big) wheels(k, [-0.14, 0.14], 0.05, 0.066, '#ffe27a'); else wheels(k, o.w, 0.033, 0.068, pod ? CYAN : PALE);
	k.box(0.13, 0.025, L, INK, 0, 0.035); if (o.float) k.box(0.15, 0.024, L - 0.04, INK, 0, 0.018).box(0.158, 0.01, L - 0.02, CYAN, 0, 0.03);
	if (o.cab === 'pick') k.box(0.147, 0.05, 0.09, c, 0, 0.045, f - 0.045).box(0.147, 0.1, 0.085, c, 0, 0.045, f - 0.125).box(0.138, 0.045, 0.07, GLASS, 0, 0.1, f - 0.115).box(0.149, 0.016, 0.07, c, 0, 0.143, f - 0.13).box(0.12, 0.014, 0.01, PALE, 0, 0.06, f + 0.002);
	else if (o.cab === 'long') { k.box(0.105, 0.07, 0.1, c, 0, 0.05, f - 0.05).box(0.08, 0.045, 0.01, PALE, 0, 0.06, f + 0.002).box(0.15, 0.03, 0.09, c, 0, 0.045, f - 0.05).box(0.147, 0.14, 0.1, c, 0, 0.045, f - 0.145).box(0.137, 0.05, 0.08, GLASS, 0, 0.12, f - 0.132).box(0.15, 0.022, 0.104, c, 0, 0.182, f - 0.147).box(0.06, 0.016, 0.03, '#ff8a2b', 0, 0.203, f - 0.145); for (const s of [-1, 1]) k.cyl(0.011, 0.011, 0.17, PALE, s * 0.076, 0.07, f - 0.2, 7); }
	else if (pod) k.box(0.147, 0.11, 0.1, '#f4f7fc', 0, 0.045, f - 0.06).box(0.143, 0.075, 0.05, '#1b2145', 0, 0.075, f - 0.018, 0, -0.35).box(0.149, 0.024, 0.115, c, 0, 0.15, f - 0.065).box(0.12, 0.012, 0.012, CYAN, 0, 0.06, f + 0.006);
	else if (big) k.box(0.15, 0.06, 0.13, c, 0, 0.06, f - 0.065).box(0.07, 0.075, 0.075, c, -0.036, 0.12, f - 0.06).box(0.072, 0.04, 0.06, GLASS, -0.036, 0.145, f - 0.048).box(0.15, 0.014, 0.12, '#ffffff', 0, 0.118, f - 0.07).box(0.11, 0.035, 0.01, INK, 0, 0.068, f + 0.002).box(0.16, 0.014, 0.1, c, 0, 0.198, f - 0.075).cyl(0.012, 0.012, 0.07, INK, 0.05, 0.12, f - 0.1, 7);
	else k.box(0.147, 0.13, 0.11, c, 0, 0.045, f - 0.057).box(0.137, 0.052, 0.085, GLASS, 0, 0.118, f - 0.042).box(0.149, 0.02, 0.115, c, 0, 0.172, f - 0.058).box(0.15, 0.024, 0.02, '#ffffff', 0, 0.05, f - 0.006);
	if (o.tank) for (const s of [-1, 1]) k.tube(0.02, 0.1, '#35c6c0', s * 0.07, 0.055, 0.04, false, 9); if (o.h2) k.tube(0.026, 0.11, '#ffffff', 0, 0.19, f - 0.07, true, 10).tube(0.028, 0.02, CYAN, 0, 0.19, f - 0.07, true, 10);
	for (const [z, l] of o.beds) { body(l, z + l / 2); if (o.beds.length > 1) k.box(0.05, 0.02, 0.03, STEEL, 0, 0.04, z + l + 0.01); if (pod) for (const s of [-1, 1]) k.box(0.008, 0.02, l, c, s * 0.074, 0.045, z + l / 2); }
	for (const s of [-1, 1]) k.box(0.025, 0.02, 0.01, LAMP, s * 0.05, 0.06, f + 0.004); const g = k.geo(); return o.big ? g.scale(o.big, o.big, 1.06) : g;
}
export const newCar = (type, full, paint, k, body) => (BUS[type] ? newBus(BUS[type], full, paint, k) : newTruck(TRUCK[type], paint, k, body));

// --- Кораблі 7-13 -----------------------------------------------------------------------------------
export function newShip(m, col, level, own, k, hull, lid) {
	const boxes = (n, wide, y, z0, l, w = 0.14) => { for (let i = 0; i < n; i++) k.box(w, 0.12, l - 0.02, i % 3 === 1 ? col : lid[(i * 3 + 1) % 5], (i % wide - (wide - 1) / 2) * (w + 0.01), y + (i / (wide * 5) | 0) * 0.125, z0 - ((i / wide | 0) % 5) * l); };
	const house = (w, h, l, y, z, roof) => k.box(w, h, l, '#ffffff', 0, y, z).box(w + 0.01, 0.06, l + 0.01, '#8fd3ee', 0, y + h * 0.6, z).box(w + 0.06, 0.03, l + 0.04, roof, 0, y + h, z), rail = (w, y, l, z) => { for (const s of [-1, 1]) k.box(0.012, 0.012, l, '#ffffff', s * w / 2, y, z); };
	if (m === 7) { // Качка: буксир штовхає баржу
		k.box(0.4, 0.16, 0.74, '#59617e', 0, -0.08, 0.26).box(0.42, 0.03, 0.76, own, 0, 0.08, 0.26).box(0.34, 0.012, 0.68, '#454b66', 0, 0.11, 0.26).add(new THREE.CylinderGeometry(0.2, 0.15, 0.24, 7).scale(1, 1, 1.35), own, 0, 0.03, -0.42).box(0.3, 0.03, 0.4, '#c98f5a', 0, 0.15, -0.42); house(0.2, 0.17, 0.18, 0.17, -0.38, own); k.cyl(0.045, 0.04, 0.14, '#ffc83d', 0, 0.36, -0.47, 9).cyl(0.047, 0.045, 0.03, INK, 0, 0.48, -0.47, 9);
		for (let i = 0; i < level * 2; i++) k.box(0.15, 0.11, 0.18, i % 2 ? col : lid[i % 5], i % 2 ? 0.085 : -0.085, 0.12, 0.48 - (i >> 1) * 0.21);
	} else if (m === 8) { // Лебідь: білий теплохід із двома палубами
		hull(0.42, 1.4, 0.24, '#ffffff'); k.box(0.43, 0.04, 0.95, own, 0, 0.08, -0.1).box(0.36, 0.12, 0.92, '#ffffff', 0, 0.14, -0.06).box(0.3, 0.11, 0.62, '#ffffff', 0, 0.29, -0.08).box(0.4, 0.022, 0.98, '#c98f5a', 0, 0.26, -0.06).box(0.34, 0.022, 0.7, own, 0, 0.4, -0.08); for (let i = 0; i < 8; i++) k.box(0.365, 0.05, 0.07, level ? '#ffe27a' : '#8fd3ee', 0, 0.18, 0.33 - i * 0.11); for (let i = 0; i < 5; i++) k.box(0.305, 0.05, 0.07, level ? '#ffe27a' : '#8fd3ee', 0, 0.32, 0.16 - i * 0.11);
		rail(0.38, 0.32, 0.9, -0.06); k.cyl(0.05, 0.045, 0.13, own, 0, 0.42, -0.2, 10).box(0.2, 0.08, 0.1, '#ffffff', 0, 0.42, 0.14).box(0.21, 0.04, 0.11, '#8fd3ee', 0, 0.44, 0.14);
	} else if (m === 9) { // Морж: суховантаж із кранами й трюмами
		hull(0.54, 1.75, 0.32, '#7a3b3b'); k.box(0.56, 0.04, 1.2, own, 0, 0.17, -0.06).box(0.46, 0.03, 1.25, '#454b66', 0, 0.2, -0.04); house(0.42, 0.34, 0.2, 0.22, -0.58, own); k.cyl(0.06, 0.05, 0.13, own, 0, 0.59, -0.6, 9);
		for (let i = 0; i < 4; i++) { const z = 0.5 - i * 0.26; k.box(0.32, 0.07, 0.2, '#c9812a', 0, 0.22, z); if (i < level + 1 && level) k.add(new THREE.ConeGeometry(0.14, 0.12, 8), col, 0, 0.34, z); } for (const z of [0.37, -0.15]) k.cyl(0.022, 0.018, 0.42, '#ffc83d', 0.2, 0.22, z, 7).box(0.035, 0.03, 0.34, '#ffc83d', 0.2, 0.58, z + 0.1, 0, -0.35);
	} else if (m === 10) { // Пінгвін: пором із машинами на палубі
		k.box(0.56, 0.22, 1.35, '#2a3358', 0, -0.1).box(0.57, 0.05, 1.36, '#ffffff', 0, 0.06).box(0.5, 0.02, 1.32, '#59617e', 0, 0.12); for (const e of [-1, 1]) k.box(0.42, 0.24, 0.03, own, 0, 0.1, e * 0.71, 0, e * 0.45); for (const s of [-1, 1]) k.box(0.07, 0.24, 1.1, '#ffffff', s * 0.245, 0.12).box(0.075, 0.06, 0.95, '#8fd3ee', s * 0.246, 0.22);
		k.box(0.56, 0.04, 0.5, own, 0, 0.36).box(0.34, 0.13, 0.26, '#ffffff', 0, 0.4).box(0.35, 0.06, 0.27, '#8fd3ee', 0, 0.44).box(0.4, 0.025, 0.32, own, 0, 0.53); for (const s of [-1, 1]) k.cyl(0.04, 0.035, 0.14, own, s * 0.22, 0.4, -0.12, 8); for (let i = 0; i < level * 2; i++) { const z = (i < 2 ? 0.4 : i < 4 ? -0.4 : 0.58) + 0, s = i % 2 ? 1 : -1; k.box(0.11, 0.07, 0.15, i % 2 ? col : lid[i % 5], s * 0.085, 0.14, z).box(0.09, 0.04, 0.08, '#a8e3f7', s * 0.085, 0.21, z); }
	} else if (m === 11) { // Акула: танкер із трубами вздовж палуби
		hull(0.6, 2, 0.34, '#2f3a63'); k.box(0.62, 0.05, 1.4, own, 0, 0.17, -0.06).box(0.5, 0.03, 1.5, '#a3473b', 0, 0.21, -0.02); house(0.5, 0.4, 0.2, 0.23, -0.7, own); k.cyl(0.07, 0.06, 0.15, own, 0, 0.66, -0.74, 10); for (const x of [-0.05, 0.05]) k.tube(0.022, 1.15, PALE, x, 0.27, 0.05, false, 8); k.box(0.46, 0.05, 0.05, '#ffc83d', 0, 0.25, 0.05);
		for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.cyl(0.075, 0.075, 0.05, i < level * 2 ? col : '#c9ccd6', s * 0.16, 0.235, 0.56 - i * 0.25, 12).cyl(0.02, 0.02, 0.035, INK, s * 0.16, 0.285, 0.56 - i * 0.25, 6);
	} else if (m === 12) { // Марлін: катамаран на двох корпусах
		for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.09, 0.05, 0.22, 6).scale(1, 1, 7.4), '#ffffff', s * 0.21, 0.02, 0).box(0.13, 0.04, 1.05, own, s * 0.21, 0.09, -0.05); k.box(0.54, 0.05, 1.05, '#ffffff', 0, 0.13, -0.08).box(0.44, 0.15, 0.68, '#ffffff', 0, 0.18, -0.02).box(0.45, 0.065, 0.62, NIGHT, 0, 0.23, 0).box(0.42, 0.09, 0.14, NIGHT, 0, 0.21, 0.33, 0, -0.6).box(0.4, 0.03, 0.66, own, 0, 0.33, -0.05).box(0.2, 0.07, 0.16, '#ffffff', 0, 0.36, 0.08).box(0.05, 0.16, 0.12, own, 0, 0.36, -0.25, 0, -0.4);
		for (let i = 0; i < level * 2; i++) k.box(0.13, 0.1, 0.13, col, (i % 3 - 1) * 0.15, 0.18, -0.44 - (i / 3 | 0) * 0.14);
	} else { // Восьминіг: контейнерний велетень із двома надбудовами
		hull(0.7, 2.15, 0.36, '#1f5f6b'); k.box(0.72, 0.05, 1.5, own, 0, 0.19, -0.05).box(0.6, 0.03, 1.6, '#454b66', 0, 0.23, -0.02); house(0.6, 0.5, 0.13, 0.25, 0.4, own); k.box(0.76, 0.03, 0.07, '#ffffff', 0, 0.7, 0.4).box(0.4, 0.3, 0.14, '#ffffff', 0, 0.25, -0.82).cyl(0.09, 0.075, 0.16, own, 0, 0.55, -0.82, 10).cyl(0.092, 0.09, 0.03, INK, 0, 0.69, -0.82, 10); boxes(level * 13, 4, 0.26, 0.2, 0.2, 0.13); for (let i = 0; i < level * 2; i++) k.box(0.13, 0.12, 0.18, i % 2 ? col : lid[i % 5], (i % 4 - 1.5) * 0.14, 0.26 + (i > 3 ? 0.125 : 0), 0.62);
	}
	return k.geo();
}
/** Електричний лайнер (14) і літаюче крило (18). */
export function newPlane(m, cargo, full, own, col, gear, k) {
	const white = '#ffffff', slab = (s, A, B, C, D, t, top, edge) => { const u = p => [p[0], p[1] + t, p[2]], q = s > 0 ? [A, B, C, D] : [D, C, B, A]; k.quad(...q.map(u), top).quad(...[...q].reverse(), '#c9ccd6'); for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; k.quad(a, b, u(b), u(a), edge); } };
	if (m === 14) { // Колібрі: довгі вузькі крила із сонячними панелями
		const r = 0.12, y = 0.22; k.tube(r, 0.75, white, 0, y, 0.05, false, 14).add(new THREE.SphereGeometry(r, 14, 9).scale(1, 1, 2), white, 0, y, 0.42).add(new THREE.CylinderGeometry(r, r * 0.25, 0.5, 14), white, 0, y + 0.03, -0.56, Math.PI / 2 - 0.1).tube(r * 1.015, 0.08, own, 0, y, -0.2, false, 14).box(r * 1.3, r * 0.5, r * 0.7, '#5fb7dc', 0, y + r * 0.35, 0.56, 0, 0.5);
		for (const s of [-1, 1]) { slab(s, [0, y + 0.04, 0.2], [s * 0.86, y + 0.12, -0.02], [s * 0.86, y + 0.12, -0.1], [0, y + 0.04, -0.12], 0.024, '#3a63c8', own); slab(s, [0, y + 0.05, -0.66], [s * 0.26, y + 0.24, -0.76], [s * 0.26, y + 0.24, -0.84], [0, y + 0.05, -0.82], 0.02, own, own); for (let i = 0; i < 4; i++) k.tube(0.026, 0.12, own, s * (0.2 + i * 0.17), y + 0.05 + i * 0.016, 0.16 - i * 0.043, false, 9).tube(0.04, 0.008, CYAN, s * (0.2 + i * 0.17), y + 0.05 + i * 0.016, 0.224 - i * 0.043, false, 12); }
		for (let i = 0; i < 9; i++) k.box(r * 2.03, 0.034, 0.034, full ? '#ffe27a' : '#5fb7dc', 0, y + 0.015, 0.36 - i * 0.078);
	} else { // Ворон: саме крило, вантаж усередині
		const y = 0.17; for (const s of [-1, 1]) { slab(s, [0, y, 0.52], [s * 0.34, y, 0.12], [s * 0.34, y, -0.38], [0, y, -0.46], 0.12, '#39426e', own); slab(s, [s * 0.34, y + 0.03, 0.12], [s * 0.92, y + 0.07, -0.3], [s * 0.92, y + 0.07, -0.44], [s * 0.34, y + 0.03, -0.32], 0.05, '#4a5590', own); k.box(0.02, 0.18, 0.16, own, s * 0.92, y + 0.07, -0.38, 0, -0.35).tube(0.055, 0.22, '#59617e', s * 0.17, y + 0.16, -0.3, false, 11).tube(0.044, 0.225, CYAN, s * 0.17, y + 0.16, -0.3, false, 9); }
		k.add(new THREE.SphereGeometry(0.14, 14, 8).scale(1, 0.75, 2), '#39426e', 0, y + 0.09, 0.2).box(0.2, 0.05, 0.1, '#5fb7dc', 0, y + 0.13, 0.38, 0, 0.4).box(0.3, 0.02, 0.26, full ? col : '#b9c3d6', 0, y + 0.118, -0.1).box(0.31, 0.006, 0.02, CYAN, 0, y + 0.135, -0.24);
	}
	if (gear) for (const [x, z] of [[0, 0.34], [-0.13, -0.12], [0.13, -0.12]]) k.box(0.018, 0.12, 0.018, '#8a92ab', x, 0.03, z).tube(0.032, 0.035, INK, x, 0.032, z, true, 9); return k.geo().scale(0.86, 0.86, 0.86);
}

// Моделі другої й третьої епох: потяги та вантажі. k це набір Kit із models.js.
import * as THREE from 'three';
import { lateFreight } from './rides.js';

/** Два потужні локомотиви: 3 важкий тепловоз, 4 швидкісний електровоз. */
export function engine(m, k, paint, bogie, buffers) {
	const d = '#30354f', glass = '#a8e3f7';
	if (m === 3) {
		const c = paint || '#b5462f', y = '#ffd25e'; for (const z of [-0.235, -0.12, 0.12, 0.235]) bogie(k, z, 0.04, 0.075); k.box(0.215, 0.04, 0.68, d, 0, 0.08);
		k.box(0.2, 0.18, 0.47, c, 0, 0.118, -0.1).box(0.206, 0.03, 0.472, y, 0, 0.16, -0.1).box(0.16, 0.03, 0.45, d, 0, 0.297, -0.1); for (let i = 0; i < 7; i++) k.box(0.206, 0.06, 0.022, d, 0, 0.215, -0.29 + i * 0.048);
		for (const z of [-0.24, -0.12, 0]) k.cyl(0.045, 0.045, 0.02, '#8d97b3', 0, 0.327, z, 10); k.box(0.05, 0.06, 0.09, d, 0, 0.32, -0.18);
		k.box(0.215, 0.225, 0.13, c, 0, 0.118, 0.2).box(0.22, 0.07, 0.08, glass, 0, 0.245, 0.205).box(0.18, 0.07, 0.136, glass, 0, 0.245, 0.2).box(0.23, 0.022, 0.17, d, 0, 0.343, 0.2).box(0.19, 0.12, 0.08, c, 0, 0.118, 0.295).box(0.195, 0.03, 0.082, y, 0, 0.16, 0.295);
		for (const s of [-1, 1]) k.tube(0.02, 0.014, '#fff6c9', s * 0.055, 0.21, 0.336); for (let i = 0; i < 4; i++) k.box(0.053, 0.036, 0.008, i % 2 ? d : y, -0.08 + i * 0.053, 0.083, 0.342); buffers(k, 0.338);
	} else {
		const c = paint || '#17b3b0'; bogie(k, -0.2, 0.042, 0.13); bogie(k, 0.2, 0.042, 0.13); k.box(0.2, 0.05, 0.6, d, 0, 0.07).box(0.21, 0.13, 0.44, '#ffffff', 0, 0.1).box(0.2, 0.06, 0.44, '#ffffff', 0, 0.23).box(0.216, 0.035, 0.46, c, 0, 0.125).box(0.212, 0.055, 0.36, '#26304f', 0, 0.21).box(0.15, 0.02, 0.42, c, 0, 0.29);
		for (const e of [-1, 1]) { // довгий гострий ніс
			k.add(new THREE.SphereGeometry(0.105, 14, 8).scale(1, 0.82, 1.35), '#ffffff', 0, 0.185, e * 0.215).add(new THREE.SphereGeometry(0.107, 14, 5, 0, 7, 0.55, 0.5).scale(0.9, 0.84, 1.36), '#26304f', 0, 0.187, e * 0.215).box(0.18, 0.035, 0.1, c, 0, 0.115, e * 0.265); for (const s of [-1, 1]) k.ball(0.014, '#fff6c9', s * 0.06, 0.165, e * 0.325, 1);
		}
		k.box(0.11, 0.014, 0.08, '#59617e', 0, 0.31, -0.08).box(0.01, 0.1, 0.01, d, 0, 0.315, -0.07, 0, -0.7).box(0.01, 0.1, 0.01, d, 0, 0.37, -0.07, 0, 0.7).box(0.17, 0.01, 0.022, d, 0, 0.45, -0.1); buffers(k, 0.315);
	}
	return k.geo();
}

/** Нові вантажі на платформі або в кузові довжиною l. y: висота підлоги, w: ширина. Повертає false, коли вантаж їде у звичайному фургоні. */
export function freight(k, cargo, full, w, l, y, z = 0) {
	if (cargo === 'oil' || cargo === 'fuel') { const r = w * 0.46, c = cargo === 'oil' ? '#4a3a5e' : '#e0457b'; k.tube(r, l, '#eef1f6', 0, y + r, z, false, 14).tube(r * 1.03, l * 0.3, c, 0, y + r, z, false, 14).cyl(r * 0.35, r * 0.35, r * 0.3, '#59617e', 0, y + r * 1.9, z, 8); for (const s of [-1, 1]) k.tube(r * 1.03, 0.012, full ? c : '#8d97b3', 0, y + r, z + s * l * 0.42, false, 14); return true; }
	if (cargo === 'cable') { if (full) for (const s of l > 0.3 ? [-1, 0, 1] : [0]) { const r = w * 0.44; k.tube(r * 0.72, w * 0.62, '#ff8a2b', 0, y + r, z + s * l * 0.32, true, 12); for (const e of [-1, 1]) k.tube(r, 0.014, '#e8a55c', e * w * 0.34, y + r, z + s * l * 0.32, true, 12); } return true; }
	if (cargo === 'alu') { if (full) for (let i = 0; i < 9; i++) k.box(w * 0.29, w * 0.17, l * 0.9, i % 2 ? '#dbe7f3' : '#a9cbe2', (i % 3 - 1) * w * 0.31, y + (i / 3 | 0) * w * 0.185, z); return true; }
	return lateFreight(k, cargo, full, w, l, y, z);
}

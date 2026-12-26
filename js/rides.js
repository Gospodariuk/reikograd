// Моделі транспорту від четвертої до десятої епохи та нові вантажі на платформах. k це набір Kit із models.js.
import * as THREE from 'three';

const DARK = '#30354f', INK = '#2a2f4f', GLASS = '#a8e3f7', LAMP = '#fff6c9', NIGHT = '#26304f';
/** Локомотиви 5-11: колір, смуга та форма. */
export function lateLoco(m, k, paint, bogie, buffers) {
	const nose = (e, c, long, h = 0.82, r = 0.105) => { k.add(new THREE.SphereGeometry(r, 14, 8).scale(1, h, long), c, 0, 0.185, e * 0.205).add(new THREE.SphereGeometry(r * 1.02, 14, 5, 0, 7, 0.55, 0.5).scale(0.9, h * 1.02, long), NIGHT, 0, 0.187, e * 0.205); for (const s of [-1, 1]) k.ball(0.014, LAMP, s * 0.06, 0.16, e * (0.2 + r * long * 0.84), 1); };
	const arm = z => k.box(0.1, 0.014, 0.08, '#59617e', 0, 0.31, z).box(0.01, 0.1, 0.01, DARK, 0, 0.315, z + 0.01, 0, -0.7).box(0.01, 0.1, 0.01, DARK, 0, 0.37, z + 0.01, 0, 0.7).box(0.17, 0.01, 0.022, DARK, 0, 0.45, z - 0.02);
	if (m === 5) { // Бізон: дві кабіни, два дизелі
		const c = paint || '#3b8f4e', y = '#ffd25e'; for (const z of [-0.26, -0.15, 0.15, 0.26]) bogie(k, z, 0.04, 0.07); k.box(0.215, 0.04, 0.7, DARK, 0, 0.08).box(0.18, 0.17, 0.42, c, 0, 0.118).box(0.186, 0.03, 0.422, y, 0, 0.16).box(0.15, 0.03, 0.4, DARK, 0, 0.287);
		for (let i = 0; i < 7; i++) k.box(0.186, 0.055, 0.02, DARK, 0, 0.21, -0.17 + i * 0.056); for (const z of [-0.12, 0.12]) k.cyl(0.05, 0.05, 0.02, '#8d97b3', 0, 0.317, z, 10).box(0.045, 0.07, 0.06, INK, 0.04, 0.31, z * 0.4);
		for (const e of [-1, 1]) { k.box(0.215, 0.225, 0.11, c, 0, 0.118, e * 0.265).box(0.22, 0.07, 0.07, GLASS, 0, 0.25, e * 0.265).box(0.18, 0.07, 0.116, GLASS, 0, 0.25, e * 0.265).box(0.23, 0.022, 0.14, y, 0, 0.343, e * 0.265); for (const s of [-1, 1]) k.tube(0.019, 0.014, LAMP, s * 0.06, 0.165, e * 0.323); for (let i = 0; i < 4; i++) k.box(0.053, 0.036, 0.008, i % 2 ? DARK : y, -0.08 + i * 0.053, 0.083, e * 0.346); } buffers(k, 0.342);
	} else if (m === 6) { // Рись: газова турбіна з великим повітрозабірником
		const c = paint || '#f0832e'; bogie(k, -0.21, 0.042, 0.13); bogie(k, 0.21, 0.042, 0.13); k.box(0.2, 0.05, 0.62, DARK, 0, 0.07).box(0.21, 0.19, 0.42, c, 0, 0.1, -0.08).box(0.214, 0.03, 0.42, '#35c6c0', 0, 0.14, -0.08).tube(0.075, 0.3, '#c9ccd6', 0, 0.31, -0.12, false, 14).tube(0.08, 0.03, INK, 0, 0.31, 0.03, false, 14).tube(0.06, 0.05, '#ff5a4e', 0, 0.31, -0.29, false, 12);
		for (let i = 0; i < 4; i++) k.box(0.215, 0.05, 0.03, DARK, 0, 0.21, -0.24 + i * 0.07); nose(1, c, 1.45, 0.95); buffers(k, 0.325);
	} else if (m === 7) { // Вепр: вантажний електровоз, шість осей
		const c = paint || '#b23a48'; for (const z of [-0.25, 0, 0.25]) bogie(k, z, 0.042, 0.09); k.box(0.21, 0.04, 0.7, DARK, 0, 0.078).box(0.216, 0.2, 0.56, c, 0, 0.11).box(0.221, 0.05, 0.56, '#ffd25e', 0, 0.14).box(0.18, 0.03, 0.5, '#c9ccd6', 0, 0.31); for (let i = 0; i < 6; i++) k.box(0.221, 0.04, 0.05, i % 2 ? NIGHT : '#59617e', 0, 0.235, -0.19 + i * 0.076);
		for (const e of [-1, 1]) { k.box(0.205, 0.13, 0.08, c, 0, 0.11, e * 0.31).box(0.18, 0.08, 0.02, GLASS, 0, 0.225, e * 0.3, 0, -e * 0.5).box(0.21, 0.04, 0.02, '#ffd25e', 0, 0.12, e * 0.345); for (const s of [-1, 1]) k.box(0.036, 0.024, 0.012, LAMP, s * 0.07, 0.185, e * 0.352); arm(e * 0.17); } buffers(k, 0.35);
	} else if (m === 8) { // Яструб: гострий ніс і смуга від краю до краю
		const c = paint || '#d3263b'; bogie(k, -0.2, 0.042, 0.13); bogie(k, 0.2, 0.042, 0.13); k.box(0.2, 0.05, 0.6, INK, 0, 0.065).box(0.208, 0.17, 0.4, '#f7f9fc', 0, 0.1).box(0.19, 0.03, 0.4, '#f7f9fc', 0, 0.268).box(0.213, 0.05, 0.42, c, 0, 0.1).box(0.212, 0.05, 0.36, NIGHT, 0, 0.2);
		for (const e of [-1, 1]) { nose(e, '#f7f9fc', 1.62, 0.78); k.add(new THREE.SphereGeometry(0.108, 14, 6, 0, 7, 1.75, 0.6).scale(1, 0.8, 1.62), c, 0, 0.187, e * 0.205); } k.box(0.03, 0.05, 0.16, c, 0, 0.29, 0.05); arm(-0.1); buffers(k, 0.32);
	} else if (m === 9) { // Атлант: важкий, із куполом реактора
		const c = paint || '#5a9e2f', y = '#c6f03a'; for (const z of [-0.27, -0.16, 0.16, 0.27]) bogie(k, z, 0.044, 0.07); k.box(0.22, 0.05, 0.72, DARK, 0, 0.08).box(0.21, 0.17, 0.42, '#f1f4ec', 0, 0.125, -0.13).box(0.216, 0.035, 0.42, c, 0, 0.14, -0.13).cyl(0.1, 0.1, 0.04, c, 0, 0.29, -0.12, 16).add(new THREE.SphereGeometry(0.092, 14, 7, 0, 7, 0, 1.57), y, 0, 0.33, -0.12);
		for (const z of [-0.28, 0.02]) k.cyl(0.05, 0.035, 0.09, '#ffffff', 0, 0.29, z, 12); k.box(0.222, 0.24, 0.16, c, 0, 0.12, 0.2).box(0.227, 0.075, 0.1, GLASS, 0, 0.255, 0.205).box(0.19, 0.075, 0.166, GLASS, 0, 0.255, 0.2).box(0.235, 0.024, 0.2, '#f1f4ec', 0, 0.36, 0.2).box(0.2, 0.12, 0.08, '#f1f4ec', 0, 0.12, 0.31).box(0.206, 0.03, 0.082, y, 0, 0.155, 0.31); for (const s of [-1, 1]) k.tube(0.022, 0.014, LAMP, s * 0.055, 0.21, 0.352); buffers(k, 0.355);
	} else if (m === 10) { // Промінь: сонячні панелі на даху
		const c = paint || '#12a36b'; bogie(k, -0.2, 0.042, 0.13); bogie(k, 0.2, 0.042, 0.13); k.box(0.2, 0.05, 0.6, INK, 0, 0.065).box(0.21, 0.17, 0.42, '#ffffff', 0, 0.1).box(0.215, 0.035, 0.42, c, 0, 0.115).box(0.214, 0.055, 0.34, NIGHT, 0, 0.195); for (const e of [-1, 1]) { nose(e, '#ffffff', 1.4, 0.88); k.box(0.19, 0.035, 0.12, c, 0, 0.113, e * 0.25); }
		k.box(0.2, 0.014, 0.46, '#dfe5ee', 0, 0.285); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.088, 0.012, 0.078, i % 2 ? '#2c4fa8' : '#3a63c8', s * 0.047, 0.298, -0.18 + i * 0.09); buffers(k, 0.32);
	} else { // Комета: магнітний експрес висить над колією
		const c = paint || '#6a5cf0'; k.box(0.23, 0.05, 0.62, INK, 0, 0.03).box(0.236, 0.016, 0.6, '#7ce0ff', 0, 0.05).box(0.212, 0.15, 0.4, '#f4f5ff', 0, 0.085).box(0.19, 0.03, 0.4, '#f4f5ff', 0, 0.234).box(0.217, 0.024, 0.42, c, 0, 0.115).box(0.216, 0.05, 0.38, '#1b2145', 0, 0.165);
		for (const e of [-1, 1]) { k.add(new THREE.SphereGeometry(0.107, 16, 8).scale(1, 0.78, 2.05), '#f4f5ff', 0, 0.165, e * 0.17).add(new THREE.SphereGeometry(0.109, 16, 5, 0, 7, 0.5, 0.55).scale(0.88, 0.79, 2.04), '#1b2145', 0, 0.167, e * 0.17).add(new THREE.SphereGeometry(0.11, 16, 5, 0, 7, 1.7, 0.7).scale(1, 0.78, 2.04), c, 0, 0.165, e * 0.17); for (const s of [-1, 1]) k.box(0.05, 0.01, 0.02, '#7ce0ff', s * 0.045, 0.13, e * 0.365); } k.box(0.05, 0.012, 0.3, '#7ce0ff', 0, 0.262);
	}
	return k.geo();
}

/** Машини 6-13: парні номери автобуси, непарні вантажівки. body: малює кузов із вантажем. */
export function lateCar(type, cargo, full, paint, k, body) {
	const bus = type % 2 === 0, g = (type - 6) >> 1, L = [0.46, 0.5, 0.47, 0.52][g], f = L / 2, own = paint || (bus ? ['#e0455c', '#2f7fd1', '#ffb52e', '#12a36b'] : ['#e08a2b', '#5a53b8', '#17b3b0', '#3ddc84'])[g], pane = full && bus ? '#ffe27a' : '#8fd3ee';
	for (const z of [-f + 0.07, -f + 0.145, f - 0.08]) for (const s of [-1, 1]) k.tube(0.033, 0.028, INK, s * 0.068, 0.033, z, true, 9).tube(0.016, 0.03, g > 1 ? '#7ce0ff' : '#d9dee8', s * 0.068, 0.033, z, true, 6);
	if (bus) {
		const tall = g === 0 ? 0.085 : 0; k.box(0.157, 0.07, L, own, 0, 0.035).box(0.152, 0.085 + tall, L - 0.01, '#ffffff', 0, 0.105).box(0.157, 0.02, L, own, 0, 0.19 + tall).box(0.134, 0.06, 0.012, '#8fd3ee', 0, 0.112, f); const n = g === 3 ? 5 : 4; for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * L * 0.19; k.box(0.158, 0.05, 0.062, pane, 0, 0.12, z); if (tall) k.box(0.158, 0.045, 0.062, pane, 0, 0.198, z); }
		if (tall) k.box(0.134, 0.05, 0.012, '#8fd3ee', 0, 0.2, f).box(0.159, 0.012, L, own, 0, 0.18);
		if (g === 1) k.box(0.16, 0.03, L * 0.5, '#ffc83d', 0, 0.06, -0.04).box(0.12, 0.025, 0.14, '#59617e', 0, 0.21, -0.1).box(0.17, 0.02, 0.02, INK, 0, 0.17, f + 0.012);
		if (g === 2) k.box(0.134, 0.1, 0.014, '#1b2145', 0, 0.09, f + 0.002).box(0.1, 0.012, 0.016, '#7ce0ff', 0, 0.075, f + 0.004).cyl(0.03, 0.025, 0.03, '#1b2145', 0, 0.21, 0.08, 10).cyl(0.032, 0.032, 0.008, '#7ce0ff', 0, 0.22, 0.08, 10);
		if (g === 3) { for (let i = 0; i < 4; i++) k.box(0.13, 0.012, 0.09, i % 2 ? '#2c4fa8' : '#3a63c8', 0, 0.211, -0.16 + i * 0.105); for (const z of [-0.012, 0.012]) k.box(0.161, 0.17, 0.01, INK, 0, 0.037, z - 0.03); }
	} else {
		k.box(0.13, 0.025, L, INK, 0, 0.035);
		if (g < 2) { k.box(0.147, 0.14, 0.11, own, 0, 0.045, f - 0.06).box(0.137, 0.055, 0.085, GLASS, 0, 0.125, f - 0.045).box(0.149, 0.02, 0.115, own, 0, 0.182, f - 0.06); if (g === 1) k.box(0.13, 0.05, 0.07, own, 0, 0.2, f - 0.08, 0, -0.3).box(0.15, 0.03, 0.05, '#ffffff', 0, 0.05, f - 0.03); else k.box(0.1, 0.02, 0.03, '#ff8a2b', 0, 0.202, f - 0.06).box(0.15, 0.025, 0.02, INK, 0, 0.05, f); for (const s of [-1, 1]) k.cyl(0.01, 0.01, 0.14, '#c9ccd6', s * 0.066, 0.08, f - 0.122, 6); }
		else k.box(0.147, 0.12, 0.1, '#f4f7fc', 0, 0.045, f - 0.055).box(0.149, 0.05, 0.07, '#1b2145', 0, 0.11, f - 0.035).box(0.12, 0.012, 0.012, '#7ce0ff', 0, 0.075, f - 0.002).box(0.149, 0.02, 0.105, own, 0, 0.163, f - 0.055).box(0.03, 0.02, 0.03, '#7ce0ff', 0, 0.183, f - 0.05);
		const l = L - 0.135; body(l, -f + l / 2); if (g === 3) for (const s of [-1, 1]) k.box(0.008, 0.02, l, '#3ddc84', s * 0.074, 0.045, -f + l / 2);
	}
	for (const s of [-1, 1]) k.box(0.025, 0.02, 0.01, LAMP, s * 0.05, 0.06, f + 0.003); return k.geo();
}

/** Кораблі 3-6. hull: корпус із models.js. */
export function lateShip(m, col, level, own, k, hull, lid) {
	const boxes = (n, wide, y, z0, l) => { for (let i = 0; i < n; i++) k.box(0.14, 0.12, l - 0.02, i % 3 === 1 ? col : lid[(i * 3 + 1) % 5], (i % wide - (wide - 1) / 2) * 0.15, y + (i / (wide * 4) | 0) * 0.125, z0 - ((i / wide | 0) % 4) * l); };
	if (m === 3) { // Касатка: круглі газові резервуари
		hull(0.56, 1.75, 0.3, own); k.box(0.48, 0.03, 1.25, '#454b66', 0, 0.19, -0.05).box(0.42, 0.36, 0.2, '#ffffff', 0, 0.21, -0.6).box(0.43, 0.07, 0.21, '#8fd3ee', 0, 0.45, -0.6).box(0.5, 0.03, 0.24, '#fff3d6', 0, 0.57, -0.6).cyl(0.06, 0.05, 0.14, '#35c6c0', 0, 0.6, -0.63, 9); for (let i = 0; i < 3; i++) { const z = 0.42 - i * 0.37; k.ball(0.18, i < level ? col : '#eef1f6', 0, 0.28, z, 2).cyl(0.186, 0.186, 0.03, '#59617e', 0, 0.25, z, 16); }
	} else if (m === 4) { // Скат: корпус над водою на крилах
		k.add(new THREE.CylinderGeometry(0.23, 0.12, 0.2, 6).scale(1, 1, 3.1), '#ffffff', 0, 0.22, 0).box(0.4, 0.04, 1.05, own, 0, 0.29, -0.08).box(0.32, 0.15, 0.55, '#ffffff', 0, 0.33, 0.02).box(0.33, 0.07, 0.5, NIGHT, 0, 0.38, 0.05).box(0.3, 0.03, 0.6, own, 0, 0.48, 0).box(0.03, 0.2, 0.2, own, 0, 0.5, -0.42, 0, -0.4).box(0.34, 0.03, 0.12, own, 0, 0.68, -0.48); for (const z of [0.35, -0.4]) for (const s of [-1, 1]) k.box(0.03, 0.26, 0.08, '#c9ccd6', s * 0.24, -0.04, z, 0, 0, s * 0.5).box(0.2, 0.02, 0.1, '#c9ccd6', s * 0.24, -0.02, z);
		for (let i = 0; i < level; i++) k.box(0.13, 0.1, 0.14, col, (i - 1) * 0.14, 0.33, -0.35);
	} else if (m === 5) { // Нарвал: атомний, з рогом і високою рубкою
		hull(0.6, 1.9, 0.34, '#2f4858'); k.box(0.62, 0.05, 1.3, own, 0, 0.17, -0.05).box(0.5, 0.03, 1.35, '#454b66', 0, 0.23, -0.05).add(new THREE.ConeGeometry(0.03, 0.34, 8), '#ffc83d', 0, 0.2, 1.0, Math.PI / 2).box(0.46, 0.42, 0.2, '#ffffff', 0, 0.25, -0.66).box(0.47, 0.07, 0.21, '#8fd3ee', 0, 0.55, -0.66).box(0.54, 0.03, 0.25, '#c6f03a', 0, 0.67, -0.66).cyl(0.1, 0.1, 0.05, '#5a9e2f', 0, 0.7, -0.68, 14).add(new THREE.SphereGeometry(0.09, 12, 6, 0, 7, 0, 1.57), '#c6f03a', 0, 0.75, -0.68); boxes(level * 8, 3, 0.26, 0.42, 0.25);
	} else { // Левіафан: без рубки, лише датчики й вантаж
		hull(0.64, 2, 0.34, '#f4f7fc'); k.box(0.655, 0.05, 1.35, own, 0, 0.13, -0.05).box(0.54, 0.03, 1.5, '#1b2145', 0, 0.23, -0.05).box(0.56, 0.012, 1.52, '#7ce0ff', 0, 0.225, -0.05).box(0.4, 0.1, 0.18, '#f4f7fc', 0, 0.25, 0.72).box(0.41, 0.03, 0.19, '#7ce0ff', 0, 0.29, 0.72).cyl(0.03, 0.02, 0.32, '#f4f7fc', 0, 0.34, 0.72, 8).ball(0.05, '#7ce0ff', 0, 0.7, 0.72, 1); for (let i = 0; i < 3; i++) k.box(0.16, 0.02, 0.2, i % 2 ? '#2c4fa8' : '#3a63c8', (i - 1) * 0.17, 0.26, -0.72, 0, 0.3); boxes(level * 8, 3, 0.26, 0.45, 0.26);
	}
	return k.geo();
}

/** Надзвуковий літак (6) і космоплани (8, 9): тонкий фюзеляж і трикутне крило. */
export function dart(m, cargo, full, own, col, gear, k) {
	const pax = m % 2 === 0, space = m > 7, r = m === 9 ? 0.14 : 0.105, L = m === 6 ? 1.7 : 1.55, y = 0.1 + r, white = '#ffffff';
	k.tube(r, L * 0.5, white, 0, y, -0.05, false, 14).add(new THREE.ConeGeometry(r, L * 0.3, 14), space ? INK : white, 0, y, L * 0.5 - 0.05 - L * 0.1, Math.PI / 2).add(new THREE.CylinderGeometry(r * 0.72, r, L * 0.2, 14), white, 0, y, -L * 0.35 - 0.05, -Math.PI / 2);
	for (const s of [-1, 1]) { // трикутне крило
		const h = y - r * 0.6, t = 0.028, A = [0, h, L * 0.22], B = [s * 0.56, h, -L * 0.36], C = [0, h, -L * 0.4], up = p => [p[0], p[1] + t, p[2]], tri = s > 0 ? [A, B, C] : [C, B, A]; k.tri(...tri.map(up), space ? '#2a3466' : '#eef1f8').tri(...[...tri].reverse(), '#c9ccd6'); const e = s < 0 ? [A, up(A), up(B), B] : [B, up(B), up(A), A], b = s < 0 ? [B, up(B), up(C), C] : [C, up(C), up(B), B]; k.quad(...e, own).quad(...b, own);
		k.tube(0.055, 0.3, space ? '#c9ccd6' : own, s * 0.2, h - 0.03, -L * 0.28, false, 11).tube(0.042, 0.31, space ? '#7ce0ff' : INK, s * 0.2, h - 0.03, -L * 0.28, false, 9); if (space) k.box(0.02, 0.2, 0.18, own, s * 0.5, h + 0.02, -L * 0.33, 0, -0.35);
	}
	if (!space) k.box(0.022, 0.32, 0.26, own, 0, y + r * 0.4, -L * 0.36, 0, -0.45); else k.tube(0.07, 0.12, '#59617e', 0, y, -L * 0.46, false, 12).tube(0.05, 0.125, '#7ce0ff', 0, y, -L * 0.46, false, 10);
	k.tube(r * 1.02, 0.07, own, 0, y, -L * 0.12, false, 14).box(r * 1.2, r * 0.45, r * 0.6, '#5fb7dc', 0, y + r * 0.35, L * 0.24, 0, 0.35);
	if (pax) for (let i = 0; i < 9; i++) k.box(r * 2.03, 0.03, 0.03, full ? '#ffe27a' : '#5fb7dc', 0, y + r * 0.1, L * 0.18 - i * 0.085); else k.box(r * 2.05, r, 0.3, full ? col : '#b9c3d6', 0, y - r * 0.4, 0.06).box(r * 2.07, 0.012, 0.3, '#59617e', 0, y + r * 0.05, 0.06);
	if (gear) for (const [x, z] of [[0, L * 0.28], [-0.12, -0.18], [0.12, -0.18]]) k.box(0.018, 0.11, 0.018, '#8a92ab', x, 0.03, z).tube(0.032, 0.035, INK, x, 0.032, z, true, 9); return k.geo().scale(0.82, 0.82, 0.82);
}

const TANK = { gas: '#35c6c0', cement: '#c9812a', fert: '#7fb53a' }, SLAB = { panels: ['#e2d5bd', '#cdbfa5'], glass: ['#b9f0f8', '#8fdcec'], solar: ['#2c4fa8', '#5f86d8'], alloy: ['#e6ebf7', '#b4bedb'] }, DRUM = { atomfuel: ['#c6f03a', '#2a2f4f'], battery: ['#2a2f4f', '#3ddc84'] };
/** Вантажі нових епох на платформі довжиною l, шириною w; y висота підлоги. false: їде у звичайному фургоні. */
export function lateFreight(k, cargo, full, w, l, y, z) {
	const n = l > 0.4 ? 3 : 2, at = i => z + (i - (n - 1) / 2) * l / n;
	if (TANK[cargo]) { const r = w * 0.46, c = TANK[cargo]; k.tube(r, l, '#f1f4f8', 0, y + r, z, false, 14).tube(r * 1.03, l * 0.2, c, 0, y + r, z, false, 14); for (const s of [-1, 1]) k.tube(r * 1.03, 0.014, full ? c : '#8d97b3', 0, y + r, z + s * l * 0.4, false, 14).cyl(r * 0.3, r * 0.3, r * 0.3, c, 0, y + r * 1.9, z + s * l * 0.25, 8); return true; }
	if (SLAB[cargo]) { for (const e of [-1, 1]) k.box(w, w * 0.75, 0.014, '#59617e', 0, y, z + e * l * 0.49); if (full) for (let i = 0; i < 5; i++) k.box(w * 0.12, w * 0.85, l * 0.88, SLAB[cargo][i % 2], (i - 2) * w * 0.175, y, z); return true; }
	if (cargo === 'autos' || cargo === 'ecar') { // автовоз: по дві машини на поверх
		for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(0.012, w * 0.95, 0.014, '#59617e', s * w * 0.48, y, z + e * l * 0.47); k.box(w, 0.012, l, '#8d97b3', 0, y + w * 0.5, z); if (full) for (const h of [0, w * 0.55]) for (const e of [-1, 1]) { const c = cargo === 'ecar' ? ['#ffffff', '#22a7e8', '#3ddc84', '#8ff0ff'][(h ? 2 : 0) + (e > 0 ? 1 : 0)] : ['#e8483f', '#ffc83d', '#3fb8e8', '#6fd06a'][(h ? 2 : 0) + (e > 0 ? 1 : 0)]; k.box(w * 0.62, w * 0.2, l * 0.42, c, 0, y + h + 0.012, z + e * l * 0.24).box(w * 0.52, w * 0.17, l * 0.22, GLASS, 0, y + h + 0.012 + w * 0.2, z + e * l * 0.24); } return true;
	}
	if (cargo === 'tyres') { if (full) for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) k.add(new THREE.TorusGeometry(w * 0.3, w * 0.14, 5, 11), j % 2 ? '#3a3f54' : INK, 0, y + w * 0.14 + j * w * 0.26, at(i), Math.PI / 2); return true; }
	if (cargo === 'motors') { if (full) for (let i = 0; i < n; i++) { k.box(w * 0.7, w * 0.4, l / n * 0.72, '#8796ad', 0, y + 0.01, at(i)); for (const s of [-1, 1]) k.cyl(w * 0.1, w * 0.1, w * 0.2, '#d9433f', s * w * 0.18, y + w * 0.4, at(i), 7); } return true; }
	if (DRUM[cargo]) { if (full) for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.cyl(w * 0.2, w * 0.2, w * 0.72, DRUM[cargo][0], s * w * 0.24, y, at(i), 10).cyl(w * 0.215, w * 0.215, w * 0.14, DRUM[cargo][1], s * w * 0.24, y + w * 0.3, at(i), 10); return true; }
	if (cargo === 'robots') { if (full) for (let i = 0; i < n; i++) k.box(w * 0.5, w * 0.45, w * 0.32, '#ffb02e', 0, y, at(i)).box(w * 0.4, w * 0.28, w * 0.28, '#dfe5ee', 0, y + w * 0.47, at(i)).box(w * 0.3, w * 0.1, w * 0.3, '#3fe0ff', 0, y + w * 0.56, at(i)).cyl(0.004, 0.004, w * 0.15, INK, 0, y + w * 0.75, at(i), 4); return true; }
	if (cargo === 'sats') { if (full) for (let i = 0; i < n - 1; i++) { const u = z + (i - (n - 2) / 2) * l * 0.5; k.box(w * 0.36, w * 0.36, w * 0.36, '#f2c33c', 0, y + w * 0.12, u).box(w * 0.98, 0.01, w * 0.3, '#2c4fa8', 0, y + w * 0.3, u).add(new THREE.SphereGeometry(w * 0.17, 8, 5, 0, 7, 0, 1.5), '#ffffff', 0, y + w * 0.62, u, Math.PI); } return true; }
	return false;
}

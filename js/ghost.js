// Розміщення споруд: з чого складається кожна, де стоїть і куди дивиться. Звідси й справжні споруди, і їхній прозорий вигляд під час будівництва.
// Частина споруди: { key, make, x, y, z, ry, rx, lift } — назва моделі, як її скласти та де поставити.
import * as THREE from 'three';
import { DX, DZ, opp8, bitsOf, railPoint, cx, cz } from './sim.js';
import { toon, platform, trackbed, roadbed, halt, apron, dock, wing, depot, shed, mast, dwarf, port, pier, airport, lightPole } from './models.js';
import { civicHouse } from './people.js';
import { cultureHouse } from './homes.js';

const HALF = Math.PI / 2, ZERO = { speed: 0, pack: 0, reach: 0 }, GOOD = '#7fe9ff', FAR = '#ffe08a', BAD = '#ff8f86';
/** Модель міської служби або культурної будівлі. */
export const cityHouse = kind => (/^(fire|police|hospital)$/.test(kind) ? civicHouse(kind) : cultureHouse(kind));

export const ghostMethods = {
	/** Частина key у клітинці c, піднята на lift. */
	part(key, make, c, ry, lift = 0) { return { key, make, x: cx(c), y: this.sim.deck(cx(c), cz(c)) + lift, z: cz(c), ry, cell: c }; },
	/** Платформи станції: tracks рядами, axis напрямок. own: лише ті, що стоять біля цих колій. */
	platforms(tracks, axis, own = null, level) { // level: висота майбутнього майданчика
		const s = this.sim, up = c => level ?? s.deck(cx(c), cz(c)), out = [], row = t => (axis ? cz(t[0]) : cx(t[0])), next = i => i + 1 < tracks.length && row(tracks[i + 1]) - row(tracks[i]) === 1;
		const lay = (t, kind, far, near = t) => { // far: з боку більшої координати
			if (own && !own.includes(t) && !own.includes(near)) return; const a = t[0], b = t[t.length - 1], flip = far === !!axis, tilt = Math.atan2(up(b) - up(a), t.length - 1);
			out.push({ key: `plat:${t.length}${kind}`, make: () => platform(t.length, kind), x: (cx(a) + cx(b)) / 2, y: t.reduce((n, c) => n + up(c), 0) / t.length, z: (cz(a) + cz(b)) / 2, ry: (axis ? HALF : 0) + (flip ? Math.PI : 0), rx: flip ? tilt : -tilt, l: t.length });
		};
		lay(tracks[0], 'house', false); let done = 0; // колія, що вже має платформу
		for (let i = 1; i < tracks.length; i++) if (done < i) { if (next(i)) { lay(tracks[i], 'island', true, tracks[i + 1]); done = i + 1; } else { lay(tracks[i], 'side', true); done = i; } }
		return out;
	},
	/** З чого складається зупинка, вантажна станція, порт або аеропорт q. */
	stopParts(q) {
		const s = this.sim, u = q.up || ZERO, side = Math.atan2(-DZ[q.side], DX[q.side]);
		if (q.air) return [{ ...this.part(`air:${u.speed}${u.pack}${u.reach}:${q.len || 6}:${q.strips || 1}`, () => airport(u, q.len || 6, q.strips || 1), q.cells[0], Math.atan2(DX[q.side], DZ[q.side])), x: q.mid[0], y: (q.level !== undefined ? q.level + 0.05 : s.fieldY(q)) - 0.012, z: q.mid[1] }];
		if (q.port) return [this.part(`port:${u.pack}${u.reach}`, () => port(u), q.cells[0], side), { ...this.part(`pier:${u.speed}`, () => pier(u), q.yard, side), y: 0 }];
		if (q.gate !== undefined) return s.headOn(q) ? [] : [this.part('apron', apron, q.cells[0], side, 0.03)];
		if (!q.cargo) return [this.part('halt', halt, q.cells[0], q.axis ? HALF : 0, 0.03)];
		const yard = q.yard >= 0, ry = yard ? side : q.axis ? HALF : 0, tall = yard ? Math.max(0, (q.size || 0) - (q.wing || []).length / 2) : 0, out = [this.part(`dock:${yard}:${u.speed}${u.pack}${u.reach}${tall || ''}`, () => dock(yard, u, tall), q.cells[0], ry, 0.03)];
		(q.wing || []).forEach((c, i) => { if (i % 2 === 0) { const n = i / 2 % 2; out.push(this.part(`wing:${n}${u.speed}`, () => wing(n, u), c, ry, 0.03)); } }); return out;
	},
	/** Споруда, яку ставить інструмент tool за планом p. extra: look сигналу або розмір житла. */
	planParts(tool, p, extra) {
		const s = this.sim, c = p.cells?.[0]; if (!p.cells || p.cells.some(k => k < 0)) return null; const road = k => (s.road[k] ? [] : [this.part('roadbed', roadbed, k, p.axis ? HALF : 0, 0.02)]);
		if (tool === 'station') {
			const row = t => (p.axis ? cz(t[0]) : cx(t[0])), all = [...(p.join && !p.why ? p.join.tracks : []), ...p.tracks].sort((a, b) => row(a) - row(b)), up = k => p.level ?? s.deck(cx(k), cz(k));
			return [...this.platforms(all, p.axis, p.tracks, p.level), ...p.tracks.map(t => { const a = t[0], b = t[t.length - 1], tilt = Math.atan2(up(b) - up(a), t.length - 1), flip = !!p.axis; return { key: 'trackbed:' + t.length, make: () => trackbed(t.length), x: (cx(a) + cx(b)) / 2, y: t.reduce((n, k) => n + up(k), 0) / t.length + 0.02, z: (cz(a) + cz(b)) / 2, ry: p.axis ? HALF : 0, rx: -tilt }; })];
		}
		if (tool === 'halt') return [...road(c), this.part('halt', halt, c, p.axis === 1 ? HALF : 0, 0.03)];
		if (tool === 'dock') return p.side === undefined ? [...road(c), this.part('dock:false:000', () => dock(false, ZERO), c, p.axis === 1 ? HALF : 0, 0.03)] : [c, ...(p.wing || []).filter((_, i) => i % 2 === 0)].flatMap(road).concat(this.stopParts({ cells: [c], cargo: true, yard: p.yard >= 0 ? p.yard : c, side: p.side, axis: p.axis, wing: p.wing, size: p.grow ? p.size : 0, up: p.grow && s.stop(p.grow)?.up }));
		if (tool === 'port') return p.side === undefined ? null : this.stopParts({ cells: p.cells, port: true, yard: p.yard, side: p.side });
		if (tool === 'airport') return this.stopParts({ cells: p.cells, air: true, side: p.side, mid: p.mid, level: p.level, len: p.len, strips: p.strips });
		if (tool === 'depot') return [this.part('depot0', () => depot(0), c, Math.atan2(DX[p.dir], DZ[p.dir]), 0.02)];
		if (tool === 'shed') return [this.part('shed0', () => shed(0), c, Math.atan2(DX[p.dir], DZ[p.dir]), 0.02)];
		if (tool === 'light') return [0, 1, 2, 3].filter(d => s.road[c] >> d & 1).map(d => { const h = (d + 2) & 3, q = this.part('light', lightPole, c, Math.atan2(DX[d], DZ[d]), 0.03); q.x += DX[d] * 0.44 - DZ[h] * 0.37; q.z += DZ[d] * 0.44 + DX[h] * 0.37; return q; });
		if (tool === 'home') { const kit = this.homeKit(p.site), l = [kit.low, kit.flat, kit.tower][extra], i = c * 7 % l.length; return [{ ...this.part(`home:${kit.id}:${extra}:${i}`, () => l[i], c, Math.atan2(DX[p.side], DZ[p.side])), size: 1.12 }]; }
		return [this.part('civic:' + tool, () => cityHouse(tool), c, Math.atan2(DX[p.side], DZ[p.side]))];
	},
	/** Світлофор біля колії в клітинці c, який бачить потяг, що під'їжджає з боку side. */
	signalPart(c, side, look) {
		const s = this.sim, h = opp8(side), d = bitsOf(s.rail[c]).find(e => e !== side); if (d === undefined) return null; const [x, z] = railPoint(c, h, d, 0.1, 0.33);
		return [{ ...this.part(look, look === 'mast' ? mast : dwarf, c, Math.atan2(-DX[h], -DZ[h])), x, y: s.deck(x, z) - 0.01, z }];
	},
	/** Показує прозору споруду: parts частини або null, mood: '' добре, 'far' нікого поруч, 'bad' не можна. */
	ghost(parts, mood = '') {
		const sign = parts?.length ? mood + parts.map(p => `${p.key}|${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)},${p.ry.toFixed(2)}`).join(';') : ''; if (sign === this.ghostSign) return; this.ghostSign = sign;
		if (this.phantom) { this.scene.remove(this.phantom); this.phantom = null; } if (!sign) return;
		const g = this.phantom = new THREE.Group(), look = (this.veils ||= {})[mood] ||= (() => { const m = toon.clone(); m.color.set(mood === 'bad' ? BAD : mood === 'far' ? FAR : GOOD).lerp(new THREE.Color('#ffffff'), mood === 'bad' ? 0.1 : 0.45); m.transparent = true; m.opacity = mood === 'bad' ? 0.6 : 0.8; m.emissive = new THREE.Color(mood === 'bad' ? '#7a1712' : '#0c3550'); return m; })();
		const edge = this.veilEdge ||= new THREE.MeshBasicMaterial({ color: '#2a2f4f', side: THREE.BackSide, transparent: true, opacity: 0.75, depthWrite: false });
		for (const p of parts) { const [geo, rim] = this.model(p.key, p.make), m = new THREE.Mesh(geo, look); m.position.set(p.x, p.y + 0.012, p.z); m.rotation.order = 'YXZ'; m.rotation.set(p.rx || 0, p.ry, 0); if (p.size) m.scale.setScalar(p.size); m.renderOrder = 5; const e = new THREE.Mesh(rim, edge); e.renderOrder = 4; m.add(e); g.add(m); }
		this.scene.add(g);
	},
};

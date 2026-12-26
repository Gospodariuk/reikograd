// Плани міст: різні розкладки вулиць, які ростуть із рівнем. Методи додаються до класу Sim у кінці sim.js.
// Номери планів збережено в островах: нові плани додавайте лише в кінець FORMS.
import { N, id, cx, cz, random } from './sim.js';
import { townNames } from './names.js';

/** Вулиці плану: [звідки x, z, куди x, z, з якого рівня]. Центр міста (0, 0) завжди на вулиці. Кожна наступна починається на вже прокладеній. */
const FORMS = [
	[[-2, 0, 2, 0, 1], [0, 0, 0, -2, 1], [0, 0, 0, 2, 1], [2, 0, 3, 0, 3], [-2, 0, -3, 0, 3], [0, 2, 0, 3, 3], [0, -2, 0, -4, 3], [0, 3, 2, 3, 5], [0, -3, -3, -3, 5]], // перехрестя
	[[-3, 0, 3, 0, 1], [0, 0, 0, 3, 1], [3, 0, 4, 0, 3], [2, 0, 2, -3, 3], [-2, 0, -2, -3, 5], [0, 3, 0, 4, 5]], // три дороги сходяться
	[[-3, 0, 0, 0, 1], [0, 0, 0, 3, 1], [0, 3, 3, 3, 3], [-3, 0, -3, -3, 3], [0, 0, 3, 0, 5], [-3, -3, 0, -3, 5]], // вулиця з поворотом
	[[-3, 0, 3, 0, 1], [-2, 0, -2, 3, 3], [2, 0, 2, -3, 3], [3, 0, 4, 0, 5], [-3, 0, -4, 0, 5], [0, 0, 0, -3, 5]], // одна довга вулиця
	[[-2, 0, 1, 0, 1], [1, 0, 1, -3, 1], [1, -3, -2, -3, 1], [-2, -3, -2, 0, 1], [0, 0, 0, 2, 1], [1, 0, 3, 0, 3], [0, 2, 0, 4, 3], [-2, -3, -4, -3, 5], [0, 2, -3, 2, 5]], // квартал навколо площі
	[[-2, 0, 2, 0, 1], [-2, 0, -2, -2, 1], [-2, 0, -2, 2, 1], [2, 0, 2, -2, 1], [2, 0, 2, 2, 1], [-2, 2, -2, 3, 3], [2, -2, 2, -3, 3], [2, 0, 4, 0, 3], [-2, 0, -4, 0, 5], [-2, -2, -2, -4, 5], [2, 2, 2, 4, 5]], // дві паралельні вулиці
	[[-3, 0, 3, 0, 1], [-1, 0, -1, -3, 1], [1, 0, 1, 3, 1], [1, 3, 3, 3, 3], [-1, -3, -3, -3, 3], [3, 0, 3, -3, 5], [-3, 0, -3, 3, 5]], // зміщені перехрестя
	[[-2, 0, 2, 0, 1], [2, 0, 2, 3, 1], [-2, 0, -2, -3, 1], [2, 3, 4, 3, 3], [-2, -3, -4, -3, 3], [0, 0, 0, 3, 5], [0, 0, 0, -3, 5]], // зиґзаґ
	[[-3, 0, 3, 0, 1], [-2, 0, -2, 2, 1], [0, 0, 0, 3, 1], [2, 0, 2, 2, 1], [0, 0, 0, -3, 3], [2, 2, 2, 4, 3], [-2, 0, -2, -3, 5], [2, 0, 2, -3, 5]], // гребінець
	[[-2, 0, 2, 0, 1], [-2, 0, -2, 3, 1], [2, 0, 2, 3, 1], [0, 0, 0, -3, 3], [-2, 3, 2, 3, 3], [0, -3, 3, -3, 5], [-2, 0, -4, 0, 5]], // підкова
	[[-3, 0, 3, 0, 1], [3, 0, 3, -2, 1], [-3, 0, -3, 2, 1], [0, 0, 0, 3, 3], [-3, 2, -3, 4, 3], [3, -2, 0, -2, 5], [0, 3, 3, 3, 5]], // хвиля
	[[0, -3, 0, 3, 1], [0, 3, 2, 3, 1], [0, -3, -2, -3, 1], [0, 0, 3, 0, 1], [0, 0, -3, 0, 3], [2, 3, 4, 3, 3], [-3, 0, -3, 2, 5], [3, 0, 3, -3, 5]], // вулиця з гаками
];
const spin = (k, x, z) => { if (k & 4) x = -x; for (let i = k & 3; i; i--) [x, z] = [-z, x]; return [x + 0, z + 0]; };
/** Вулиці міста s до рівня level: списки клітинок підряд. */
function lanes(s, level) {
	const [form, turn] = s.form;
	return FORMS[form].filter(q => q[4] <= level).map(([a, b, c, d]) => { const n = Math.abs(c - a) + Math.abs(d - b), out = []; for (let i = 0; i <= n; i++) { const [x, z] = spin(turn, a + (c - a) * i / n, b + (d - b) * i / n); out.push(id(s.x + x, s.z + z)); } return out; });
}

export const townMethods = {
	/** Готує назви й плани для острова: сусідні міста не схожі, назви не повторюються. */
	register() { const rnd = random(this.seed * 31 + 911), bag = []; this.names = townNames(rnd); while (bag.length < 480) { const a = FORMS.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const k = rnd() * (i + 1) | 0; [a[i], a[k]] = [a[k], a[i]]; } bag.push(...a); } this.forms = bag; },
	/** Місто номер no з власним планом вулиць. */
	layVaried(s, rnd, no) {
		if (!this.names) this.register();
		const all = this.names, n = all.length; s.name = all[no % n] + (no < n ? '' : ' ' + (1 + no / n | 0));
		s.form = [this.forms[no % this.forms.length], rnd() * 8 | 0];
		const now = [...new Set(lanes(s, 1).flat())], ever = new Set(lanes(s, 5).flat()), plan = [];
		for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) {
			const x = s.x + a, z = s.z + b, c = id(x, z); if (x < 2 || z < 2 || x > N - 3 || z > N - 3 || ever.has(c)) continue;
			let near = 9, some = 9; for (const e of ever) { const d = Math.abs(cx(e) - x) + Math.abs(cz(e) - z); if (d < some) some = d; if (d < near && now.includes(e)) near = d; }
			if (some < 3) plan.push([near * 1.5 + Math.sqrt(a * a + b * b) * 0.45 + rnd() * 0.9, c]);
		}
		s.plan = plan.sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(p => p[1]);
		for (const c of now) this.claim(s, c);
	},
	/** Прокладає вулиці, на які місто доросло. Повертає змінені клітинки. */
	growStreets(s) {
		const out = [], kind = s.level >= 4 ? 2 : 1, pave = c => { if (!this.road[c]) this.roadKind[c] = kind; else if (this.roadKind[c] < kind) { this.roadKind[c] = kind; out.push(c); } };
		for (const list of lanes(s, s.level)) {
			if (this.siteAt[list[0]] !== s.id) continue;
			for (let i = 1; i < list.length; i++) {
				const a = list[i - 1], b = list[i], x = cx(b), z = cz(b); if (x < 2 || z < 2 || x > N - 3 || z > N - 3) break;
				const own = this.siteAt[b] === s.id && !s.homes.includes(b) && !this.civicAt(b), free = this.siteAt[b] < 0 && !this.rail[b] && !this.haltAt[b] && !this.depotAt[b] && !this.shedAt[b] && this.H[b] > 0.25 && Math.abs(this.H[b] - this.H[a]) <= 0.5;
				if (!own && !free) break;
				if (!own) this.claim(s, b); pave(a); pave(b);
				const d = this.dir(a, b); if (!(this.road[a] >> d & 1)) { this.linkRoad(a, b); out.push(a, b); }
			}
		}
		return out;
	},
	/** Творчий режим: одразу додає місту осель. */
	boom(s, n = 8) {
		if (!this.free || !s || s.kind !== 'town' || s.dead) return false; s.live = true; let k = 0;
		while (k < n && this.addHouse(s)) { k++; this.promote(s); } if (k) this.listen('house', s); return k > 0;
	},
};
// Редагування маршруту: зупинки можна додавати, прибирати й переставляти, а транспорт їде далі без повернення в депо. Методи додаються до класу Sim у кінці sim.js.
import { LOCOS, cx, cz, mid } from './sim.js';

export const MOST_STOPS = 6;
export const detourMethods = {
	/** Чи годиться зупинка st маршрутові виду kind. */
	suits(kind, st) { return !!st && (kind === 'rail' ? !st.halt : kind === 'sea' ? !!st.port : kind === 'air' ? !!st.air : !!st.halt && !st.port && !st.air); },
	/** Чому маршрут r не може мати такі зупинки, або порожній текст. */
	noStops(r, stops) {
		const riders = this.riders(r), st = stops.map(i => this.stop(i)), n = st.length; if (n < 2) return 'У маршруті має лишитися хоча б дві зупинки'; if (n > MOST_STOPS) return 'У маршруті може бути до шести зупинок';
		if (st.some(q => !this.suits(r.kind, q))) return 'Ця зупинка не для такого транспорту'; if (stops.some((k, i) => k === stops[(i + 1) % n])) return 'Однакові зупинки не можуть іти поспіль';
		if (r.kind === 'sea') return this.shipStart(stops); if (r.kind === 'air') return this.planeStart(stops);
		if (r.kind === 'road') { if (riders.some(t => !this.models(t)[0][t.type].bus) && st.some(q => !q.cargo)) return 'Вантажівка зупиняється лише на вантажних станціях'; return st.some((q, i) => !this.roadRoute(this.goalsOf(q)[0], st[(i + 1) % n])) ? 'Ці зупинки не з\'єднані дорогою' : ''; }
		if (!this.circuit(stops)) return st.some((q, i) => this.gap(this.rail, q.cells, st[(i + 1) % n].cells)) ? 'Ці станції не з\'єднані колією' : 'Потяг не проїде цим шляхом: заважає напрямок, світлофор або ніде розвернутися';
		if (riders.some(t => LOCOS[t.model].wire) && !this.wired(stops)) return 'Електровоз їздить лише під дротами, а на цьому шляху вони не всюди';
		return riders.some(t => t.cars.length > this.fit(stops)) ? 'Потяг задовгий для цієї станції' : '';
	},
	/** Міняє зупинки маршруту i. Увесь його транспорт переходить на них: хто їхав до прибраної, прямує до наступної. */
	restop(i, stops) {
		const r = this.route(i); if (!r || !Array.isArray(stops) || r.stops.join() === stops.join()) return false; const no = this.noStops(r, stops); if (no) { this.listen('note', no); return false; }
		const riders = this.riders(r), auto = r.name === this.routeName(r); r.stops = [...stops]; if (auto) r.name = this.routeName(r); this.turnMemo = new Map();
		for (const t of riders) {
			const was = t.stops, here = was[t.next], n = was.length; let to = 0; for (let k = 0; k < n; k++) { const j = stops.indexOf(was[(t.next + k) % n]); if (j >= 0) { to = j; break; } }
			t.stops = [...stops]; t.next = to; const same = stops[to] === here, kind = this.kindOf(t); if (same) continue;
			if (kind === 'plane' && t.state !== 'depot' && !t.trip && stops[to] === t.park) t.next = (to + 1) % stops.length; // уже стоїть там, куди мав би летіти
			const left = t.state === 'load'; if (left) { t.state = 'run'; t.wait = 0; }
			if (kind === 'car') { if (left) this.dispatch(t); else if (t.state === 'lost' || (t.state === 'run' && !t.home)) this.turnCar(t); }
			else if (kind === 'ship') { if (left) { const b = this.berth(this.stop(here)); t.from = [cx(b), cz(b)]; this.sail(t); } else if (t.state === 'run') { t.from = this.at(t.path, t.s); this.sail(t); } else if (t.state === 'lost') this.sail(t); }
			else if (kind === 'train' && left) { t.due = true; t.ask = 0; t.stuck = 0; }
		}
		if (r.kind === 'rail') this.reroute(); this.listen('trains'); return r;
	},
	/** Зупинки з новою i там, де гак найменший. */
	withStop(stops, i) {
		const at = k => { const c = mid(this.stop(k)); return [cx(c), cz(c)]; }, far = (a, b) => Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1]); let best = null, low = 1e9;
		for (let k = 1; k <= stops.length; k++) { const a = stops[k - 1], b = stops[k % stops.length]; if (a === i || b === i) continue; const d = far(a, i) + far(i, b) - far(a, b); if (d < low) { low = d; best = k; } } return best === null ? null : [...stops.slice(0, best), i, ...stops.slice(best)];
	},
	/** Зупинки, які можна додати до маршруту r, найближчі спершу. */
	spare(r) { const c = r.stops.map(i => mid(this.stop(i))), d = st => { const m = mid(st); return Math.min(...c.map(k => Math.hypot(cx(k) - cx(m), cz(k) - cz(m)))); }; return (r.kind === 'rail' ? this.stations : this.halts).filter(st => this.suits(r.kind, st) && !r.stops.includes(st.id)).map(st => [d(st), st]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).map(q => q[1]); },
};

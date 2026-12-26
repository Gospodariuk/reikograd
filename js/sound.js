// Музика й звуки. Готових записів немає: усе складає браузер із простих хвиль і шуму, тому гра не важчає.
// Чотири гучності: усе разом (all), музика (music), сигнали гри (fx) і довкілля (world).
import { SITES, N, id } from './sim.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hz = m => 440 * 2 ** ((m - 69) / 12);
export const VOLUME = { all: 0.8, music: 0.5, fx: 0.8, world: 0.6 };
/** Настрої музики: назва, темп, долі в такті, лад, акорди двох частин, хто грає. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
export const TUNES = {
	village: { name: 'Село', bpm: 92, beats: 3, root: 55, scale: MAJOR, a: [0, 0, 3, 0, 5, 3, 4, 4], b: [3, 0, 3, 0, 1, 5, 4, 4], comp: 'guitar', lead: 'flute', pad: 0.35, drum: 0, swing: 0 },
	town: { name: 'Місто', bpm: 104, beats: 4, root: 53, scale: MAJOR, a: [0, 5, 1, 4, 0, 5, 1, 4], b: [3, 3, 2, 5, 1, 4, 0, 4], comp: 'piano', lead: 'vibes', pad: 0.25, drum: 0.5, swing: 0.16 },
	road: { name: 'Дорога', bpm: 88, beats: 4, root: 57, scale: MINOR, a: [0, 5, 2, 6, 0, 5, 2, 6], b: [3, 0, 5, 6, 3, 0, 5, 4], comp: 'guitar', lead: 'piano', pad: 0.5, drum: 0.35, swing: 0 },
	future: { name: 'Майбутнє', bpm: 96, beats: 4, root: 52, scale: MAJOR, a: [5, 3, 0, 4, 5, 3, 0, 4], b: [3, 3, 5, 4, 1, 3, 5, 4], comp: 'arp', lead: 'vibes', pad: 0.8, drum: 0.4, swing: 0 },
	space: { name: 'Космос', bpm: 60, beats: 4, root: 50, scale: LYDIAN, a: [0, 0, 1, 1, 5, 5, 4, 4], b: [2, 2, 5, 5, 1, 1, 4, 4], comp: 'none', lead: 'bell', pad: 1, drum: 0, swing: 0 },
};
/** Яка музика в якій епосі. */
export const tuneOf = era => ['village', 'village', 'town', 'town', 'road', 'road', 'future', 'future', 'space', 'space'][clamp(era | 0, 0, 9)];
const RHYTHM = { 3: [[0, 2], [0, 1, 2], [0, 1.5, 2], [0], [0, 2, 2.5]], 4: [[0, 2], [0, 1.5, 2, 3], [0, 1, 2], [0, 2.5, 3], [0, 3], [0.5, 1, 2]] };

const seeded = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function noise(ctx, kind, sec = 4) {
	const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), rnd = seeded(5); let low = 0, a = 0, c = 0;
	for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; if (kind === 'brown') { low = (low + 0.02 * w) / 1.02; d[i] = low * 3.2; } else if (kind === 'pink') { a = 0.997 * a + 0.03 * w; c = 0.96 * c + 0.12 * w; d[i] = (a + c + w * 0.12) * 0.9; } else d[i] = w * 0.6; }
	const m = Math.min(4000, n >> 2); for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[n - m + i] * (1 - k); } const out = ctx.createBuffer(1, n - m, ctx.sampleRate); out.copyToChannel(d.subarray(0, n - m), 0); return out; // кінець переходить у початок без клацання
}

/** Складає музику на ходу. ctx може бути й OfflineAudioContext: так її перевіряють тести. */
export class Music {
	constructor(ctx, out, seed = Date.now() & 0xffff) {
		this.ctx = ctx; this.rnd = seeded(seed); this.gate = ctx.createGain(); this.gate.connect(out); this.dry = ctx.createGain(); this.dry.connect(this.gate); this.hiss = noise(ctx, 'white', 0.5);
		const room = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (this.rnd() * 2 - 1) * (1 - i / len) ** 3; } room.buffer = ir;
		this.wet = ctx.createGain(); this.wet.gain.value = 0.32; this.wet.connect(room).connect(this.gate); this.style = null; this.bar = 0; this.at = 0;
	}
	/** Інший настрій: стара мелодія стихає, нова починається спочатку. */
	play(key) {
		if (this.style === key) return; const t = this.ctx.currentTime, had = this.style; this.style = key; this.compose(); const g = this.gate.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); if (had) g.linearRampToValueAtTime(0, t + 1.2); g.setValueAtTime(1, t + (had ? 3.6 : 0.05)); this.at = t + (had ? 3.6 : 0.3);
	}
	compose() {
		const T = TUNES[this.style], pick = l => l[this.rnd() * l.length | 0], phrase = () => { const one = pick(RHYTHM[T.beats]), two = pick(RHYTHM[T.beats]); return Array.from({ length: 8 }, (_, i) => (i === 7 ? [0] : i % 2 ? two : one).map(b => [b, this.rnd() * 5 - 2.2 | 0])); };
		this.shift = pick([0, 2, -2, 5, -3]); this.parts = { a: phrase(), b: phrase() }; this.form = pick([['i', 'a', 'a', 'b', 'a'], ['i', 'a', 'b', 'a', 'b', 'a'], ['i', 'b', 'a', 'a', 'b']]); this.bar = 0; this.line = 9;
	}
	/** Ставить ноти наперед до часу until. */
	run(until) {
		while (this.style && this.at < until) {
			const T = TUNES[this.style], beat = 60 / T.bpm, part = this.form[this.bar >> 3]; if (!part) { this.at += 9 + this.rnd() * 12; this.compose(); continue; } // між мелодіями тиша: чути острів
			this.measure(T, part, this.bar & 7, this.at, beat); this.at += beat * T.beats; this.bar++;
		}
	}
	/** Нота ступеня k ладу: 0 це тоніка, 7 вона ж на октаву вище. */
	tone(T, k) { return T.root + this.shift + T.scale[((k % 7) + 7) % 7] + 12 * Math.floor(k / 7); }
	measure(T, part, i, t, beat) {
		const deg = (part === 'b' ? T.b : T.a)[i], ch = [0, 2, 4].map(k => this.tone(T, deg + k)), loud = part === 'i' ? 0.7 : 1, len = beat * T.beats, last = this.bar === this.form.length * 8 - 1, sw = b => t + beat * (b + (b % 1 ? T.swing : 0));
		this.pad(ch, t, len * (last ? 2 : 1), T.pad * loud); this.bass(this.tone(T, deg) - 12, t, beat * 1.6, 0.5 * loud); if (T.beats === 4 && !last && T.comp !== 'none') this.bass(this.tone(T, deg + (this.rnd() < 0.5 ? 4 : 0)) - 12, sw(2), beat, 0.34 * loud);
		if (last) { for (const [k, m] of ch.entries()) this.note(T.comp === 'arp' || T.comp === 'none' ? 'vibes' : T.comp, m, t + k * 0.05, len * 1.6, 0.3); return; }
		if (T.comp === 'arp') { const up = [0, 1, 2, 1, 0, 2, 1, 2]; for (let k = 0; k < 8; k++) this.note('arp', ch[up[k]] + 12, t + beat * k / 2, beat * 0.9, (k % 4 ? 0.16 : 0.24) * loud); }
		else if (T.comp !== 'none') for (let b = T.beats === 3 ? 1 : 1; b < T.beats; b += T.beats === 3 ? 1 : 2) ch.forEach((m, k) => this.note(T.comp, m, sw(b) + k * 0.012, beat * 0.9, 0.17 * loud)); if (T.beats === 4 && T.comp === 'guitar') [0, 1.5, 2.5].forEach((b, k) => this.note('guitar', ch[k], sw(b), beat, 0.16 * loud));
		if (T.drum && part !== 'i') for (let b = 0; b < T.beats * 2; b++) this.brush(sw(b / 2), (b % 4 === 2 ? 0.05 : b % 2 ? 0.014 : 0.024) * T.drum);
		if (part === 'i') return; // мелодія: на сильну долю нота акорду, далі кроками поруч
		for (const [b, step] of this.parts[part][i]) {
			let k = this.line + step; if (b === 0) { let best = 99; for (const q of [0, 2, 4]) for (const o of [0, 7, 14]) if (Math.abs(deg + q + o - k) < Math.abs(best - k)) best = deg + q + o; k = best; } if (k > 15) k -= 7; if (k < 5) k += 7; this.line = k;
			this.note(T.lead, this.tone(T, k), sw(b) + this.rnd() * 0.012, beat * (T.lead === 'flute' ? 1.5 : 2), 0.42 * (b ? 0.8 : 1));
		}
	}
	env(t, vol, up, dur, send = 1) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + up); g.gain.setTargetAtTime(0.0001, t + up + 0.01, dur / 3.2); g.connect(this.dry); if (send) g.connect(this.wet); return g; }
	osc(type, f, t, dur, to, k = 1) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; if (k === 1) o.connect(to); else { const g = this.ctx.createGain(); g.gain.value = k; o.connect(g).connect(to); } o.start(t); o.stop(t + dur); return o; }
	note(who, m, t, dur, vol) {
		const f = hz(m), end = dur * 1.6 + 0.3, c = this.ctx; vol *= 0.3;
		if (who === 'flute') { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * 0.8, t + 0.07); g.gain.setValueAtTime(vol * 0.8, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur); g.connect(this.dry); g.connect(this.wet); const o = this.osc('sine', f, t, dur + 0.05, g), v = c.createOscillator(), d = c.createGain(); v.frequency.value = 5; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * 0.007, t + 0.4); v.connect(d).connect(o.frequency); v.start(t); v.stop(t + dur + 0.05); this.osc('triangle', f * 2, t, dur + 0.05, g, 0.12); return; }
		if (who === 'guitar') { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(Math.min(6000, f * 7), t); l.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.5); l.connect(this.env(t, vol, 0.006, dur * 0.8)); this.osc('sawtooth', f, t, end, l, 0.45); this.osc('triangle', f * 1.003, t, end, l, 0.9); return; }
		if (who === 'arp') { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1900; l.connect(this.env(t, vol, 0.01, dur * 0.5)); this.osc('square', f, t, end * 0.6, l, 0.4); this.osc('triangle', f, t, end * 0.6, l, 0.6); return; }
		const [ratio, depth, fall, long] = { piano: [1, 1.1, 0.5, 1], vibes: [4, 0.7, 0.18, 1.5], bell: [3.5, 1.6, 0.9, 2.6] }[who], g = this.env(t, vol, 0.006, dur * long), o = this.osc('sine', f, t, end * long, g), q = c.createOscillator(), d = c.createGain(); // дзвінкий тембр: одна хвиля гойдає другу
		q.frequency.value = f * ratio; d.gain.setValueAtTime(f * depth, t); d.gain.exponentialRampToValueAtTime(Math.max(0.01, f * 0.02), t + fall); q.connect(d).connect(o.frequency); q.start(t); q.stop(t + end * long);
	}
	bass(m, t, dur, vol) { const g = this.env(t, vol * 0.34, 0.02, dur, 0); this.osc('sine', hz(m), t, dur * 1.8, g); this.osc('triangle', hz(m), t, dur * 1.8, g, 0.25); }
	pad(ch, t, len, vol) {
		if (!vol) return; const c = this.ctx, l = c.createBiquadFilter(), g = c.createGain(); l.type = 'lowpass'; l.frequency.setValueAtTime(420, t); l.frequency.linearRampToValueAtTime(900, t + len * 0.6); l.frequency.linearRampToValueAtTime(500, t + len * 1.3);
		g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * 0.03, t + Math.min(1.2, len * 0.45)); g.gain.setValueAtTime(vol * 0.03, t + len * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + len * 1.35); l.connect(g); g.connect(this.dry); g.connect(this.wet); for (const m of ch) for (const d of [0.997, 1.004]) this.osc('sawtooth', hz(m) * d, t, len * 1.4, l);
	}
	brush(t, vol) { const s = this.ctx.createBufferSource(), h = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.hiss; h.type = 'highpass'; h.frequency.value = 5200; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); s.connect(h).connect(g).connect(this.dry); s.start(t, this.rnd() * 0.3); s.stop(t + 0.1); }
}

/** Що чути довкола камери: частки води й дерев, місто, заводи, найближчий потяг. Кожне число від 0 до 1. */
export function surround(sim, view, moving = true) {
	const { x, z } = view.look, far = view.dist, near = clamp(1.15 - far / 62, 0.06, 1), step = clamp(far / 9, 1.5, 9), a = { sea: 0, wood: 0, town: 0, work: 0, train: 0, steam: false, speed: 0, car: 0, wind: clamp(far / 90, 0.12, 0.7), wet: view.wetKind === 'rain' ? view.wet : 0, near }; let n = 0;
	for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = Math.round(x + u * step), Z = Math.round(z + v * step); n++; if (X < 0 || Z < 0 || X >= N || Z >= N) { a.sea++; continue; } const c = id(X, Z); if (sim.H[c] < 0.05) a.sea++; else if (sim.tree[c]) a.wood++; }
	a.sea = clamp(a.sea / n * 1.6, 0, 1); a.wood = clamp(a.wood / n * 2, 0, 1) * near; const hear = clamp(far * 0.8, 9, 34);
	for (const s of view.big ? sim.near([sim.H.length > 0 ? id(clamp(Math.round(x), 0, N - 1), clamp(Math.round(z), 0, N - 1)) : 0], 14) : sim.sites) { if (s.dead || s.veil) continue; const d = Math.hypot(s.x - x, s.z - z), k = clamp(1 - d / hear, 0, 1); if (!k) continue; if (s.kind === 'town') a.town = Math.max(a.town, k * clamp(0.35 + s.houses / 60, 0, 1)); else if (s.busy || SITES[s.kind].plant) a.work = Math.max(a.work, k); }
	a.town *= near; a.work *= near;
	if (moving) for (const [i, e] of view.trainMeshes) { const p = e.cars[0]?.position, t = p && e.g.visible && sim.mover(i); if (!t || !(t.v > 0.1)) continue; const k = clamp(1 - Math.hypot(p.x - x, p.z - z) / clamp(far * 0.7, 7, 22), 0, 1) * near; if (t.model !== undefined && t.type === undefined && t.ship === undefined && t.plane === undefined) { if (k > a.train) { a.train = k; a.steam = t.model === 0 || t.model === 12 || t.model === 13; a.speed = t.v; } } else a.car = Math.max(a.car, k); }
	return a;
}

/** Звук гри. Браузер дозволяє його лише після першого натискання: тоді main.js кличе start. */
export function makeSound() {
	const S = { on: true, vol: { ...VOLUME }, away: false, choice: 'auto', era: 0 }; let ctx = null, bus, music, bed = null, last = 0, chuff = 0, chirp = 0, clank = 0, gull = 0;
	const curve = k => S.vol[k] ** 2 * { all: 1, music: 1.1, fx: 1.5, world: 1 }[k];
	S.apply = () => { if (!ctx) return; const t = ctx.currentTime; bus.all.gain.setTargetAtTime(S.on ? curve('all') : 0, t, 0.05); for (const k of ['music', 'fx', 'world']) bus[k].gain.setTargetAtTime(curve(k), t, 0.05); };
	S.start = () => {
		if (ctx) { if (ctx.state === 'suspended' && !(document.hidden && S.away)) ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ctx = new A(); } catch { return; }
		const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -14; soft.ratio.value = 5; soft.connect(ctx.destination); bus = {}; for (const k of ['all', 'music', 'fx', 'world']) { bus[k] = ctx.createGain(); bus[k].gain.value = 0; bus[k].connect(k === 'all' ? soft : bus.all); } S.apply();
		music = new Music(ctx, bus.music); S.tune(); setInterval(() => { if (ctx.state === 'running' && S.on && S.vol.music > 0 && S.vol.all > 0) { if (music.at < ctx.currentTime) music.at = ctx.currentTime + 0.1; music.run(ctx.currentTime + 2.5); } }, 400);
	};
	/** Обирає мелодію: за епохою острова або ту, що вибрав гравець. */
	S.tune = (era = S.era) => { S.era = era; music?.play(TUNES[S.choice] ? S.choice : tuneOf(era)); };
	S.hidden = off => { if (!ctx) return; if (off && S.away) ctx.suspend(); else if (!off) ctx.resume(); };
	S.beep = (notes, type = 'triangle', vol = 0.05) => {
		if (!S.on || !ctx) return; for (const [f, t, d] of notes) { const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(g).connect(bus.fx); o.start(at); o.stop(at + d); }
	};
	const burst = (buf, type, f, q, t, dur, vol, to = bus.world) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02); };
	const slide = (f, g, t, dur, vol) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(g, t + dur); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + dur * 0.3); e.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(e).connect(bus.world); o.start(t); o.stop(t + dur + 0.02); };
	S.shutter = () => { if (!S.on || !ctx) return; ready(); const t = ctx.currentTime; burst(bed.white, 'bandpass', 3200, 1, t, 0.05, 0.4, bus.fx); burst(bed.white, 'bandpass', 2100, 1, t + 0.09, 0.07, 0.3, bus.fx); };
	function ready() {
		if (bed) return; bed = { white: noise(ctx, 'white', 2.5), layers: {} }; const pink = noise(ctx, 'pink', 5), brown = noise(ctx, 'brown', 6);
		const layer = (k, buf, type, f, q, slow = 0, deep = 0) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); let out = b; if (slow) { const w = ctx.createGain(), o = ctx.createOscillator(), d = ctx.createGain(); w.gain.value = 1 - deep / 2; o.frequency.value = slow; d.gain.value = deep / 2; o.connect(d).connect(w.gain); o.start(); b.connect(w); out = w; } out.connect(g).connect(bus.world); s.start(0, Math.random() * 2); bed.layers[k] = g; };
		layer('sea', brown, 'lowpass', 700, 0.3, 0.11, 0.7); layer('surf', pink, 'bandpass', 1500, 0.5, 0.083, 0.95); layer('wind', pink, 'bandpass', 420, 0.8, 0.07, 0.6); layer('town', pink, 'bandpass', 640, 0.9, 0.19, 0.35); layer('work', brown, 'lowpass', 190, 1.2, 1.7, 0.5); layer('rain', bed.white, 'highpass', 1700, 0.3); layer('roll', brown, 'bandpass', 260, 0.7, 3.1, 0.3); layer('car', brown, 'bandpass', 130, 1.1);
	}
	/** Довкілля: main.js кличе чотири рази на секунду. a: surround(...) або null, коли грати нічого. */
	S.world = a => {
		if (!ctx || ctx.state !== 'running' || !S.on || !S.vol.world) return; ready(); const t = ctx.currentTime, l = bed.layers, set = (k, v) => l[k].gain.setTargetAtTime(v, t, 0.5), z = a || {}, close = z.near || 0;
		set('sea', (z.sea || 0) * 0.34); set('surf', (z.sea || 0) * close * 0.07); set('wind', (z.wind || 0) * 0.16); set('town', (z.town || 0) * 0.16); set('work', (z.work || 0) * 0.5); set('rain', (z.wet || 0) * 0.07); set('roll', (z.train || 0) * clamp((z.speed || 0) / 3, 0.2, 1) * 0.5); set('car', (z.car || 0) * 0.35); if (!a) return;
		if (a.train > 0.05 && a.steam) { const gap = clamp(0.62 / Math.max(0.5, a.speed), 0.13, 0.6); chuff = Math.max(chuff, t); while (chuff < t + 0.3) { burst(bed.white, 'bandpass', 520, 0.8, chuff, gap * 0.8, 0.16 * a.train); chuff += gap; } } else if (a.train > 0.05) { chuff = Math.max(chuff, t); while (chuff < t + 0.3) { for (const o of [0, 0.09]) burst(bed.white, 'bandpass', 950, 3, chuff + o, 0.05, 0.07 * a.train); chuff += clamp(2.2 / Math.max(0.6, a.speed), 0.4, 1.6); } }
		if (a.wood > 0.1 && t > chirp && a.wet < 0.3) { chirp = t + 0.8 + Math.random() * 5 / a.wood; const f = 2300 + Math.random() * 1900, n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) slide(f * (1 + Math.random() * 0.1), f * (0.8 + Math.random() * 0.5), t + i * 0.13, 0.08, 0.035 * a.wood); }
		if (a.sea > 0.35 && t > gull) { if (gull) for (let i = 0; i < 3; i++) slide(1300, 850, t + i * 0.32, 0.25, 0.022 * a.sea * (0.3 + close)); gull = t + 9 + Math.random() * 18; }
		if (a.work > 0.15 && t > clank) { clank = t + 0.9 + Math.random() * 1.8; burst(bed.white, 'bandpass', 1500 + Math.random() * 900, 9, t, 0.22, 0.14 * a.work); }
	};
	S.state = () => ({ ctx: ctx?.state, at: music?.at, style: music?.style, now: ctx?.currentTime, gains: bus && Object.fromEntries(Object.entries(bus).map(([k, g]) => [k, +g.gain.value.toFixed(3)])), last }); return S;
}
/** Для перевірок: кілька секунд музики без звуку. Повертає найгучнішу точку й середню гучність. */
export async function listen(style, sec = 24, seed = 3) {
	const c = new OfflineAudioContext(2, 22050 * sec, 22050), m = new Music(c, c.destination, seed); m.play(style); m.run(sec); const b = await c.startRendering(); let top = 0, sum = 0, bad = 0, still = 0, run = 0; const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (!(v < 9)) bad++; top = Math.max(top, v); sum += v * v; if (v < 0.0004) { run++; still = Math.max(still, run); } else run = 0; } return { top, rms: Math.sqrt(sum / d.length), bad, still: still / 22050 };
}

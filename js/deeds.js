// Особистий облік: що зробив саме цей гравець. З нього рахуються досягнення (feats.js). Методи додаються до класу Sim у кінці sim.js.
// Один гравець: this.deeds. Спільна гра: у кожного свій запис stat.deeds, тому чужа робота нікому іншому не зараховується.
// Лічильники лише ростуть: feats.js бере з кожного острова найбільше значення, і повторний перерахунок острова нічого не додає вдруге.

import { CULTURE, DECOR } from './city.js';

/** Які команди гравця рахуємо: назва лічильника й скільки додати. */
const BUILT = {
	station: ['stops'], halt: ['stops'], dock: ['stops'], gate: ['stops'], port: ['stops', 'ports'], airport: ['stops', 'airports'], depot: ['yards'], shed: ['yards'], slots: ['yards'], equip: ['yards'], signal: ['signals'], light: ['signals'],
	up: ['ups'], boost: ['ups'], dockup: ['ups'], swap: ['swaps'], gift: ['gifts'], paint: ['names'], name: ['names'],
};

export const deedMethods = {
	/** Записи того, чия зараз черга: у спільній грі гравця, від імені якого йде дія. */
	mine() { return this.team ? this.hand && (this.hand.deeds ||= {}) : this.deeds; },
	/** Додає n до лічильника k. */
	log(k, n = 1) { const d = this.mine(); if (d && n > 0) d[k] = (d[k] || 0) + n; },
	/** Запам'ятовує найбільше значення. */
	top(k, v) { const d = this.mine(); if (d && v > (d[k] || 0)) d[k] = v; },
	/** Записує вдалу команду гравця. */
	logAct(name, a, out) {
		if (!out) return; for (const k of BUILT[name] || []) this.log(k);
		if (name === 'civic') { if (!DECOR[a[1]]) this.log(a[1] === 'home' ? 'homes' : CULTURE[a[1]] ? 'culture' : 'service'); } else if (name === 'line') this.log('poles', out.length); else if (name === 'soil') this.log('soil', out.length);
		else if (name === 'renew') this.log('swaps', out); else if (name === 'yard') this.log('signals', out); else if (/^(train|car|ship|plane|dup)$/.test(name)) this.log('buy.' + this.kindOf(out));
	},
	/** Чиї записи отримають спільну подію, наприклад нову епоху: в одного гравця його, у спільній грі тих, хто сам перевіз у цій епосі хоч половину рівної частки. */
	crew() {
		if (!this.team) return [this.deeds]; const l = this.team.players.filter(Boolean).map(q => (q.stat.deeds ||= {})), all = l.reduce((s, d) => s + (d.ep || 0), 0);
		return all > 0 ? l.filter(d => (d.ep || 0) * 2 * l.length >= all) : [];
	},
	/** Записи гравця, який дивиться на екран. */
	myDeeds() { return this.team ? this.team.players[this.me]?.stat.deeds || {} : this.deeds; },
	/** Острів одного гравця до версії 5.1: зараховуємо те, що пам'ятає саме збереження. */
	recallDeeds(d) { this.deeds = d.deeds || (this.team || this.free ? {} : { ...Object.fromEntries(Object.entries(d.done || {}).map(([c, n]) => ['c.' + c, n])), era: this.era?.n || 0 }); },
};

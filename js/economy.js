// Економіка острова: шість варіантів, які вибирають перед початком гри. Методи додаються до класу Sim у кінці sim.js.
// Ціни в магазині однакові всюди; різняться стартові гроші, оплата перевезень, утримання, кредит, нагороди й попит.
import { CARGO, SITES, MONTH, random } from './sim.js';

/** start: гроші на початку, pay: оплата перевезень, keep: утримання, limit і rate: кредит, prize: нагороди, ease: у скільки разів місто чи завод терплячіші до надлишку, low: найнижча ціна через надлишок (без low ціна не падає), study: у скільки разів дорожче дерево розвитку, strict: борг дорожчає, а паливо не можна зробити безкоштовним, prices: 'wave' ціни міняються щомісяця, 'order' щотри місяці міста доплачують за один вантаж. */
export const ECO = {
	calm: { name: 'Спокійна', text: 'На початку 12 000 монет, платять на чверть більше, утримання дешеве, кредит під 3%. Найпростіше почати.', start: 12000, pay: 1.25, keep: 0.7, limit: 12000, rate: 0.03, prize: 1, study: 0.7 },
	norm: { name: 'Звичайна', text: 'На початку 4 000 монет, сталі ціни, кредит до 6 000 під 6%.', start: 4000, pay: 1, keep: 1, limit: 6000, rate: 0.06, prize: 1, ease: 2.5, low: 0.7 },
	market: { name: 'Ринкова', text: 'Ціна кожного вантажу щомісяця інша: від 60% до 150%. Стежте за ринком і міняйте маршрути.', start: 5000, pay: 1, keep: 1, limit: 8000, rate: 0.06, prize: 1, ease: 2.5, low: 0.7, prices: 'wave' },
	orders: { name: 'Замовлення', text: 'Щотри місяці один вантаж потрібен терміново, і за нього платять утричі більше. Решта на 15% дешевша, нагороди за цілі подвійні.', start: 4000, pay: 1, keep: 1, limit: 6000, rate: 0.06, prize: 2, ease: 2.5, low: 0.7, prices: 'order' },
	credit: { name: 'Кредитна', text: 'Своїх лише 1 500 монет, зате банк дає до 30 000 під 10%. Для тих, хто любить будувати одразу багато.', start: 1500, pay: 1.1, keep: 1, limit: 30000, rate: 0.1, prize: 1, ease: 2.5, low: 0.7 },
	hard: { name: 'Сувора', text: 'Платять на чверть менше, утримання в 1,8 раза дорожче, нагороди вдвічі менші. Коли в одне місце возити забагато, ціна там падає до третини. Кредит до 3 000 під 15%, борг швидко росте. Для досвідчених.', start: 3500, pay: 0.75, keep: 1.8, limit: 3000, rate: 0.15, prize: 0.5, ease: 1, low: 0.33, strict: true, study: 1.4 },
};
let NAMES = null, SINCE = null; // вантажі та з якої епохи буває кожен; рахуємо під час першого запитання, коли sim.js уже завантажено
function ready() { if (NAMES) return; NAMES = Object.keys(CARGO); SINCE = Object.fromEntries(NAMES.map(c => [c, Math.min(...Object.values(SITES).filter(k => k.turn === c || c in k.make).map(k => k.age || 0))])); }

export const economyMethods = {
	/** У скільки разів ціна вантажу зараз відрізняється від звичайної: сезон ринку або термінове замовлення. */
	demand(c) {
		if (this.free || !this.eco.prices) return 1; ready(); const i = NAMES.indexOf(c); if (this.eco.prices === 'order') return this.ordered() === c ? 3 : 0.85;
		return 0.6 + 0.9 * random(this.seed * 29 + i * 1013 + Math.floor(this.time / MONTH) * 7919)();
	},
	/** Вантаж, який зараз потрібен терміново, або порожній текст. */
	ordered() {
		if (this.free || this.eco.prices !== 'order') return ''; ready(); const l = NAMES.filter(c => this.trades(c) && (this.era ? Object.keys(SITES).some(k => (SITES[k].turn === c || c in SITES[k].make) && !this.shut({ kind: k })) : !SINCE[c]));
		return l[Math.floor(random(this.seed * 31 + Math.floor(this.time / (MONTH * 3)) * 104729)() * l.length)];
	},
	/** Скільки вантажу c місце s купує за рік за повну ціну. Більше місто й вищий рівень заводу купують більше. */
	buysOf(s, c) { return (s.kind === 'town' ? (c === 'pax' ? 25 + 2.5 * s.houses : 30 + 3 * s.houses) : 60 + 40 * s.level) * (this.eco.ease || 1); },
	/** Частка звичайної ціни, яку місце s зараз платить за вантаж c: 1, доки не привезли забагато. */
	fresh(s, c) { const k = this.eco, g = s.glut?.[c] || 0; if (this.free || !k.low || !g) return 1; const r = this.buysOf(s, c); return g <= r ? 1 : Math.max(k.low, r / g); },
	/** Привезене n поволі споживають: за рік лишається близько третини. */
	sate(s, c, n) { if (!this.free && this.eco.low) { s.glut ||= {}; s.glut[c] = (s.glut[c] || 0) + n; } },
	eat(s, dt) { for (const c in s.glut) { s.glut[c] -= s.glut[c] * dt / (MONTH * 12); if (s.glut[c] < 0.5) delete s.glut[c]; } },
	/** Скільки монет дають за нагороду sum на цьому острові. */
	prizeOf(sum) { return Math.round(sum * this.eco.prize); },
};

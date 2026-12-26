// Економіка острова: шість варіантів, які вибирають перед початком гри. Методи додаються до класу Sim у кінці sim.js.
// Ціни в магазині однакові всюди; різняться стартові гроші, оплата перевезень, утримання, кредит, нагороди й попит.
import { CARGO, SITES, MONTH, random } from './sim.js';

/** start: гроші на початку, pay: оплата перевезень, keep: утримання, limit і rate: кредит, prize: нагороди, prices: 'wave' ціни міняються щомісяця, 'order' щотри місяці міста доплачують за один вантаж. */
export const ECO = {
	calm: { name: 'Спокійна', text: 'На початку 12 000 монет, платять на чверть більше, утримання дешеве, кредит під 3%. Найпростіше почати.', start: 12000, pay: 1.25, keep: 0.7, limit: 12000, rate: 0.03, prize: 1 },
	norm: { name: 'Звичайна', text: 'На початку 4 000 монет, сталі ціни, кредит до 6 000 під 6%.', start: 4000, pay: 1, keep: 1, limit: 6000, rate: 0.06, prize: 1 },
	market: { name: 'Ринкова', text: 'Ціна кожного вантажу щомісяця інша: від 60% до 150%. Стежте за ринком і міняйте маршрути.', start: 5000, pay: 1, keep: 1, limit: 8000, rate: 0.06, prize: 1, prices: 'wave' },
	orders: { name: 'Замовлення', text: 'Щотри місяці один вантаж потрібен терміново, і за нього платять утричі більше. Решта на 15% дешевша, нагороди за цілі подвійні.', start: 4000, pay: 1, keep: 1, limit: 6000, rate: 0.06, prize: 2, prices: 'order' },
	credit: { name: 'Кредитна', text: 'Своїх лише 1 500 монет, зате банк дає до 30 000 під 10%. Для тих, хто любить будувати одразу багато.', start: 1500, pay: 1.1, keep: 1, limit: 30000, rate: 0.1, prize: 1 },
	hard: { name: 'Сувора', text: 'Платять на чверть менше, утримання в півтора раза дорожче, кредит до 3 000 під 12%. Для досвідчених.', start: 4000, pay: 0.75, keep: 1.5, limit: 3000, rate: 0.12, prize: 1 },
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
		if (this.free || this.eco.prices !== 'order') return ''; ready(); const age = this.era ? this.era.n : 0, l = NAMES.filter(c => this.trades(c) && SINCE[c] <= age);
		return l[Math.floor(random(this.seed * 31 + Math.floor(this.time / (MONTH * 3)) * 104729)() * l.length)];
	},
	/** Скільки монет дають за нагороду sum на цьому острові. */
	prizeOf(sum) { return Math.round(sum * this.eco.prize); },
};

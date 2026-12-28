// Налаштування з картинками: звук, графіка, гра й мова. Те саме вікно відкривається з головного екрана і з меню гри.
import { GFX } from './light.js';
import { TUNES, VOLUME } from './sound.js';

const TABS = { sound: ['Звук', 'set-sound'], gfx: ['Графіка', 'set-gfx'], game: ['Гра', 'set-game'], lang: ['Мова', 'set-lang'] };
const TUNE_PIC = { auto: 'next-auto', village: 'towns-s', town: 'towns-l', road: 'set-road', future: 'set-future', space: 'set-space' };
const LEVELS = { low: ['Швидка', 'Для слабких пристроїв і телефонів'], mid: ['Звичайна', 'Рівна гра без зайвого'], high: ['Гарна', 'М\'які тіні й чітка картинка'], max: ['Найкраща', 'Для потужних комп\'ютерів'] };
const FINE = { res: ['Чіткість', ['Низька', 'Звичайна', 'Висока', 'Найвища']], shade: ['Тіні', ['Без тіней', 'Прості', 'М\'які', 'Найкращі']], far: ['Дальність', ['Близько', 'Далеко', 'Найдалі']] };
export const SLIDERS = { all: ['Загальна гучність', 'set-sound'], music: ['Музика', 'set-music'], fx: ['Сигнали гри', 'set-bell'], world: ['Звуки острова', 'set-world'] };

/** Графіка з налаштувань; до версії 5.9 була лише «гарна» або «швидка». */
export const gfxOf = prefs => ({ ...(prefs.high === false ? GFX.mid : GFX.high), ...prefs.gfx });

/** kit: {btn, vista, prefs, langs, playing(), room(), view, sound}. */
export function makeSettings(kit) {
	const { btn, vista, prefs, sound, view } = kit, S = { tab: 'sound' }, pct = v => Math.round(v * 100) + '%';
	const shot = (act, pic, name, text, on) => `<button class="shot${on ? ' on' : ''}" data-act="${act}" aria-pressed="${!!on}"><i class="pic ${vista(pic)}" aria-hidden="true"></i><b>${name}</b>${text ? `<span>${text}</span>` : ''}</button>`;
	const flip = (key, pic, name, on) => shot('set ' + key, pic, name, on ? 'Увімкнено' : 'Вимкнено', on);
	const block = (name, inner, cls = 'three') => `<section class="pickers">${name ? `<h3>${name}</h3>` : ''}<div class="shots ${cls}">${inner}</div></section>`;
	const slider = (key, name, pic, v, lo, hi) => `<label class="slide"><i class="pic ${vista(pic)}" aria-hidden="true"></i><span>${name}</span><output>${pct(v)}</output><input type="range" data-slide="${key}" min="${lo * 100}" max="${hi * 100}" step="5" value="${Math.round(v * 100)}" aria-label="${name}"></label>`;
	const seg = (key, name, list, now) => `<div class="rule"><b>${name}</b><div class="seg n${list.length}">${list.map(([v, t]) => btn(`set ${key}:${v}`, t, String(now) === String(v) ? 'on' : '')).join('')}</div></div>`;
	const PAGES = {
		sound: () => block('', flip('sound', 'set-sound', 'Звук', sound.on) + flip('away', 'set-moon', 'Тиша у згорнутій грі', sound.away), 'two')
			+ `<section class="slides${sound.on ? '' : ' still5'}">${Object.entries(SLIDERS).map(([k, [n, pic]]) => slider(k, n, pic, sound.vol[k], 0, 1)).join('')}</section>`
			+ block('Яка грає музика', shot('set tune:auto', TUNE_PIC.auto, 'За епохою', '', sound.choice === 'auto') + Object.entries(TUNES).map(([k, t]) => shot('set tune:' + k, TUNE_PIC[k], t.name, '', sound.choice === k)).join('')),
		gfx: () => {
			const g = gfxOf(prefs), same = k => Object.keys(GFX[k]).every(q => GFX[k][q] === g[q]);
			return block('Якість одним натисканням', Object.entries(LEVELS).map(([k, [n, t]], i) => shot('set level:' + k, 'set-gfx' + i, n, t, same(k))).join(''), 'two four4')
				+ `<section class="slides">${slider('bright', 'Яскравість', 'set-sun', prefs.bright || 1, 0.7, 1.3)}</section>`
				+ `<section class="pickers"><h3>Точніше</h3><div class="list5">${Object.entries(FINE).map(([k, [n, l]]) => seg(k, n, l.map((t, i) => [i, t]), g[k])).join('')}${seg('fps', 'Кадрів за секунду', [[30, '30'], [60, '60'], [0, 'Без межі']], g.fps)}</div></section>`
				+ block('Краса', flip('season', 'set-season', 'Пори року', view.mood.season) + flip('weather', 'set-rain', 'Дощ і сніг', view.mood.weather) + flip('clouds', 'set-cloud', 'Тіні хмар', g.clouds) + flip('smoke', 'set-smoke', 'Дим і пара', g.smoke) + flip('meter', 'set-meter', 'Лічильник кадрів', !!prefs.meter));
		},
		game: () => block('Що показувати', flip('goals', 'set-goal', 'Цілі', prefs.goals !== false) + flip('labels', 'set-label', 'Підписи на карті', prefs.labels !== false) + flip('owners', 'friends', 'Кольори гравців', prefs.owners !== false))
			+ block('Допомога грі', flip('report', 'set-bell', 'Звіти про помилки', prefs.report !== false)) + '<p class="muted">Коли гра ламається або зависає, вона сама надсилає розробникові короткий звіт: що сталося, версія, браузер і останні кнопки. Імен, пошти й островів у ньому немає.</p>'
			+ seg('cam', 'Камера з клавіш', [[0.6, 'Повільна'], [1, 'Звичайна'], [1.7, 'Швидка']], prefs.cam || 1)
			+ (kit.playing() ? block('Ще', shot('photo', 'set-photo', 'Фоторежим', 'Гарний знімок острова', false) + (kit.room() ? '' : shot('teach', 'lesson-y', 'Навчання', kit.taught() ? 'Продовжити' : 'Почати', false)), 'two') : '<p class="muted">Навчання вмикають, коли створюють острів, або в меню під час гри.</p>'),
		lang: () => kit.langs(),
	};
	S.html = () => `<nav class="stepper sets5">${Object.entries(TABS).map(([k, [n, pic]]) => `<button data-act="settab ${k}" class="${k === S.tab ? 'on' : ''}" aria-pressed="${k === S.tab}"><i class="pic ${vista(pic)}" aria-hidden="true"></i><span>${n}</span></button>`).join('')}</nav><div class="stage sets">${PAGES[S.tab]()}${S.tab === 'lang' ? '' : btn('set reset', 'Повернути звичайні')}</div>`;
	/** Застосовує збережене до звуку й картинки. */
	S.apply = () => { sound.on = prefs.sound !== false; Object.assign(sound.vol, VOLUME, prefs.vol); sound.away = prefs.away !== false; sound.choice = TUNES[prefs.tune] ? prefs.tune : 'auto'; sound.apply(); sound.tune(); view.detail(gfxOf(prefs)); view.shine(prefs.bright || 1); view.mood = { season: prefs.season !== false, weather: prefs.weather ?? !matchMedia('(prefers-reduced-motion:reduce)').matches }; };
	/** Кнопка налаштувань: «ключ» перемикає, «ключ:значення» вибирає. */
	S.set = v => {
		const [k, q] = v.split(':'), g = gfxOf(prefs), flip5 = (key, was) => { prefs[key] = !was; };
		if (k === 'level') { prefs.gfx = { ...GFX[q] }; prefs.high = q !== 'low'; } else if (/^(res|shade|far|fps)$/.test(k)) prefs.gfx = { ...g, [k]: +q }; else if (k === 'clouds' || k === 'smoke') prefs.gfx = { ...g, [k]: !g[k] };
		else if (k === 'tune') prefs.tune = q; else if (k === 'cam') prefs.cam = +q; else if (k === 'season' || k === 'weather') flip5(k, view.mood[k]); else if (k === 'meter') flip5(k, prefs.meter);
		else if (k === 'reset') { for (const key of S.tab === 'sound' ? ['sound', 'vol', 'tune', 'away'] : S.tab === 'gfx' ? ['gfx', 'high', 'bright', 'season', 'weather', 'meter'] : ['goals', 'labels', 'owners', 'cam']) delete prefs[key]; } else flip5(k, prefs[k] !== false);
		kit.keep(); S.apply();
	};
	S.slide = (k, v) => { v /= 100; if (k === 'bright') prefs.bright = v; else prefs.vol = { ...sound.vol, [k]: v }; kit.keep(); S.apply(); return pct(v); };
	return S;
}

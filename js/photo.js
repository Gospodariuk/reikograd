// Фоторежим: ховає меню, дає вибрати час доби, пору року, погоду й наближення та зберігає знімок.
const HOUR = { auto: ['Як у грі', 'set-label'], dawn: ['Ранок', 'set-dawn'], noon: ['День', 'set-sun'], dusk: ['Вечір', 'set-dusk'], night: ['Ніч', 'set-moon'] };
const SEASON = { auto: 'Як у грі', 3.5: 'Весна', 6: 'Літо', 9.7: 'Осінь', 0.5: 'Зима' }, WEATHER = { auto: 'Як у грі', 0: 'Ясно', 1: 'Опади' }, LENS = { 20: 'Здалеку', 38: 'Звичайний', 62: 'Широкий' };

/** kit: {btn, vista, view, sound, pace(), room(), name()}. */
export function makePhoto(kit) {
	const { btn, vista, view, sound } = kit, P = { on: false, hour: 'noon', season: 'auto', weather: 'auto', lens: '38', more: false, busy: false };
	const seg = (key, list, now, order = Object.keys(list)) => `<div class="seg n${order.length}">${order.map(k => btn(`shot ${key}:${k}`, list[k], now === k ? 'on' : '')).join('')}</div>`;
	P.html = () => (P.more ? `<div class="more5"><b>Пора року</b>${seg('season', SEASON, P.season, ['auto', '3.5', '6', '9.7', '0.5'])}<b>Погода</b>${seg('weather', WEATHER, P.weather, ['auto', '0', '1'])}<b>Об'єктив</b>${seg('lens', LENS, P.lens)}</div>` : '')
		+ `<div class="hours">${Object.entries(HOUR).map(([k, [n, pic]]) => `<button data-act="shot hour:${k}" class="${P.hour === k ? 'on' : ''}" aria-pressed="${P.hour === k}"><i class="pic ${vista(pic)}" aria-hidden="true"></i><span>${n}</span></button>`).join('')}</div>`
		+ `<div class="wrap">${btn('shot more', P.more ? 'Менше' : 'Більше', P.more ? 'on' : '')}${kit.room() ? '' : btn('shot pause', kit.pace() ? 'Зупинити час' : 'Пустити час')}${btn('snap', P.busy ? 'Зберігаємо…' : 'Зберегти фото', 'main', P.busy)}${btn('unphoto', 'Вийти')}</div>`;
	P.apply = () => {
		const on = P.on; view.hour = on && P.hour !== 'auto' ? P.hour : null; view.forced = {}; view.lens = on ? +P.lens : 38; view.free = on; if (!on) return;
		if (P.season !== 'auto') view.forced.month = +P.season; if (P.weather !== 'auto') view.forced.wet = +P.weather;
	};
	P.start = () => { P.on = true; P.more = false; P.apply(); }; P.stop = () => { P.on = false; P.apply(); view.turn(0); };
	P.set = v => { const [k, q] = v.split(':'); if (k === 'more') P.more = !P.more; else P[k] = q; P.apply(); };
	/** Знімає й віддає файл: на телефоні через вікно «Поділитися», інакше завантаженням. */
	P.snap = async () => {
		P.busy = true; sound.shutter(); const flash = document.getElementById('flash'); flash.className = ''; void flash.offsetWidth; flash.className = 'go';
		try {
			const blob = await view.snap(); if (!blob) return false; P.last = blob; const d = new Date(), two = n => String(n).padStart(2, '0'), file = new File([blob], `Reikograd-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.png`, { type: 'image/png' });
			if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return null; }
			const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
		} catch (e) { console.warn('photo', e); return false; } finally { P.busy = false; }
	};
	return P;
}

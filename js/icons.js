// Значки вантажів від четвертої до десятої епохи. I: колір обводу.
export function lateIcons(I) {
	const s = (w = 1.6) => `stroke="${I}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, p = (d, fill, w) => `<path d="${d}" fill="${fill}" ${s(w)}/>`, r = (x, y, w, h, fill, e = 1, k) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${e}" fill="${fill}" ${s(k)}/>`, o = (x, y, q, fill, k) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${fill}" ${s(k)}/>`, line = (d, c = '#fff', w = 1.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
	const rock = (a, b) => p('M3 17l3-8 6-4 7 4 2 8-6 4H7z', a) + `<path d="M8 10l4-2 3 3-4 2z" fill="${b}"/>`, bolt = (x, y, c = '#ffd42e') => `<path d="M${x + 3} ${y}l-4 6h3l-1 5 5-7h-3z" fill="${c}" ${s(1.1)}/>`;
	const auto = c => p('M2 17v-5l3-1 3-5h8l3 5 3 1v5z', c) + p('M9 7.500h2.500V11H7zM13 7.500h2.500l2 3.500H13z', '#d3f3ff', 1.1) + o(7, 17.5, 2.6, '#fff') + o(17, 17.5, 2.6, '#fff');
	return {
		stone: p('M2 20v-7h8v7zM12 20v-9h10v9zM5 13V5h9v6h-2v2z', '#efe4cb') + line('M4 16h3M14.5 14h4M7.5 8h3', '#b9a888'),
		sand: p('M1.5 20.500L10 6q2-2.5 4 0l8.5 14.500z', '#ecc766') + line('M7 17h.1M11 13h.1M13 17.500h.1M16.5 16h.1M12 9.500h.1', '#a9791f', 1.9),
		cement: p('M4 6l3-3.500h10L20 6v15.500H4z', '#d3d6dc') + line('M4 6.500h16', I, 1.4) + r(7, 10, 10, 7, '#c9812a') + line('M9 13.500h6', '#fff', 2),
		glass: r(4, 2.5, 16, 19, '#a5ebf7') + line('M7 11l6-6M7.5 16.500L17 7M12 18l5-5', '#fff', 2),
		panels: r(2, 4, 13, 16, '#e2d5bd') + r(5, 8, 7, 6, '#7fd0ee', 0.5, 1.3) + p('M15 5l3-1.500v15L15 20zM18.5 4.500l3-1.500v15l-3 1.500z', '#c2ae8c', 1.4),
		gas: p('M5 9q0-5 7-5t7 5v9q0 3-7 3t-7-3z', '#35c6c0') + r(9.5, 1.5, 5, 3, '#ffc83d') + p('M12 9c2.5 3 4 4 4 6a4 3.5 0 01-8 0c0-2 2-3 4-6z', '#fff', 1.2),
		fert: p('M5 7l2-4h10l2 4-1 14H6z', '#f4edd8') + line('M6 7h12', I, 1.4) + p('M12 18v-6c-4 0-5-2-5-3.5 3 0 5 1 5 3.5 0-3 2-4.5 5-4.5 0 3-1.5 4.5-5 4.5', '#7fb53a', 1.3),
		plastic: p('M9 2h6v4l3 3.500V20q0 2-2 2H8q-2 0-2-2V9.500L9 6z', '#ff8fc3') + r(8.5, 1.5, 7, 3, '#fff') + r(6, 12, 12, 5, '#fff', 0.5, 1.2),
		meds: `<g transform="rotate(-40 12 12)">` + p('M6 7.500h6v9H6a4.5 4.5 0 010-9z', '#ef5350') + p('M12 7.500h6a4.5 4.5 0 010 9h-6z', '#fff') + '</g>' + line('M7.5 13l3-2.5', '#ffb3b0', 1.8),
		rubber: p('M8 1.500h8V13c0 5-8 5-8 0z', '#8a6a4a') + p('M4 13h16l-2 8.500H6z', '#fffaf0') + line('M12 4v8', '#fff', 2.4),
		tyres: o(12, 12, 10, '#3a3f54') + o(12, 12, 5, '#dfe5ee') + o(12, 12, 1.4, I) + line('M12 2.500v2.500M12 19v2.500M2.5 12H5M19 12h2.500M5.3 5.300L7 7M17 17l1.7 1.700M18.7 5.300L17 7M7 17l-1.7 1.7', '#8d97b3', 1.5),
		motors: p('M3 9h3V7h12v2h3v8h-3v2H6v-2H3z', '#a9b8cc') + r(7, 3, 3, 4, '#d9433f') + r(14, 3, 3, 4, '#d9433f') + o(12, 13, 3.2, '#ffc83d'),
		autos: auto('#e8483f'), ecar: auto('#22a7e8') + bolt(10, 10.5),
		quartz: p('M5 21l-2-6 3-5 3 4v7zM9 21V7l4-5.5 4 5.500v14zM17 21v-8l3-3 2 5-2 6z', '#d6b8f2') + line('M11.5 8.500v9', '#fff', 2),
		chips: line('M8 1.500V22M12 1.500V22M16 1.500V22M1.5 8H22M1.5 12H22M1.5 16H22', '#d9a21b', 1.7) + r(5, 5, 14, 14, '#2f9d57', 2) + r(9, 9, 6, 6, '#c9f5d9', 1, 1.2),
		computers: r(2, 3, 20, 13, '#5d7cf0', 2) + r(4.5, 5.5, 15, 8, '#dff3ff', 1, 1) + p('M9 16h6l1 4H8z', '#dfe5ee', 1.4) + line('M5.5 21.500h13', I, 2) + line('M7 8h5M7 11h8', '#5d7cf0', 1.6),
		robots: r(5, 8, 14, 11, '#ffb02e', 3) + r(7.5, 11, 9, 4, '#23304f', 2, 1) + `<circle cx="10" cy="13" r="1.2" fill="#3fe0ff"/><circle cx="14" cy="13" r="1.2" fill="#3fe0ff"/>` + line('M12 8V4M2.5 11.500v4M21.5 11.500v4M9 21.500h6', I, 2) + o(12, 3, 1.7, '#ff5a4e', 1.2),
		uranium: rock('#8fbf3f', '#dff59a') + line('M12 15.500h.1M16 14h.1', '#f4ffc9', 2.4),
		atomfuel: o(12, 12, 10.3, '#ffd42e') + `<g fill="${I}"><path d="M12 12L7.2 3.800a9.5 9.5 0 019.6 0z"/><path d="M12 12h9.500a9.5 9.5 0 01-4.7 8.200z"/><path d="M12 12l-4.8 8.200A9.5 9.5 0 012.5 12z"/></g>` + o(12, 12, 2, '#ffd42e', 1.4),
		scanners: o(14, 11, 8.8, '#fff') + o(14, 11, 4.6, '#4fc3c9') + p('M1.5 13h13v3h-13z', '#ff8a9a', 1.3) + p('M4 16h5v5.500H4z', '#dfe5ee', 1.3) + line('M9 21.500h11', I, 2),
		lithium: rock('#a9e6df', '#fff') + `<text x="12" y="18" font-size="8" font-weight="800" text-anchor="middle" fill="${I}" font-family="sans-serif">Li</text>`,
		battery: r(9, 1, 6, 3.5, '#dfe5ee') + r(5, 4, 14, 18, '#2bb673', 2.5) + bolt(9.5, 7.5),
		solar: p('M5 4h14l3.5 13h-21z', '#2c4fa8') + line('M9 4L7.5 17M15 4l1.5 13M3.5 10.500h17', '#8fb4ff', 1.3) + line('M12 17v4M8 21.500h8', I, 2),
		titan: rock('#77728c', '#c9c5da') + line('M8 17.500l3-3M13 18l3-3', '#a8a3c0', 1.5),
		alloy: `<g fill="#dbe2f4" ${s(1.5)}><path d="M1.5 20l1.5-6h7l1.5 6zM12.5 20l1.5-6h7l1.5 6zM7 13l1.5-6h7l1.5 6z"/></g>` + p('M19 1l1 2.700L22.7 5 20 6l-1 2.700L18 6l-2.7-1L18 3.700z', '#ffc83d', 1),
		sats: `<g transform="rotate(-35 12 12)">` + r(0.5, 9, 7, 6, '#2c4fa8', 0.5, 1.3) + r(16.5, 9, 7, 6, '#2c4fa8', 0.5, 1.3) + r(8.5, 7.5, 7, 9, '#f2c33c', 1.5) + line('M4 9v6M20 9v6', '#8fb4ff', 1.2) + '</g>' + line('M15.5 17.500q3 1 5 4', I, 1.6),
		moon: o(12, 12, 10, '#d5d3ea') + `<g fill="#a9a6c8"><circle cx="8.5" cy="8.5" r="2.5"/><circle cx="15" cy="14" r="3"/><circle cx="8" cy="15.5" r="1.5"/><circle cx="15.5" cy="7" r="1.3"/></g>`,
	};
}

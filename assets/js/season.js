/* Rasta seasonal themes (تم‌های مناسبتی): Yalda, Christmas, Nowruz… Shared by the store (index.html) and the panel (admin.html).
   Every theme finds its own days: nobody types a date. Solar days (یلدا، نوروز) come from the Jalali calendar, Christmas and
   Valentine from the Gregorian one, lunar days (روز پدر، روز مادر، عید فطر، محرم…) from the Hijri calendar as Iran keeps it.
   When two themes are on at once the one whose day is nearest wins; mourning always wins and turns the others off.
   A theme changes only: the top strip of the computer site (colour, line, link), a box under the homepage slides
   (title, line, button; a drawing of the occasion, the gallery's photo, or plain colour), falling things on the homepage
   (not over «سفارش اختصاصی»), optional music, and an optional first slide. Everything else keeps the store's own design.
   Panel: فروشگاه ← تم‌های مناسبتی (assets/js/season-admin.js). Data: «rasta2-db».seasons = { v: 2, mode, fixed, list }.
   Effects are drawn on one canvas (no pictures); the built-in music is generated in the browser (Web Audio: original
   melodies from a seeded random walk on a scale), so the demo needs no music file. Sound never starts by itself on load. */
const SSN = (() => {
  'use strict';
  const fa = (x) => (typeof toFa === 'function' ? toFa(x) : String(x));
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const MN = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const HM = ['محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه'];
  const GM = ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'];

  /* ---------- calendars: day numbers (Julian day) for Jalali and Gregorian dates (Borkowski, as in jalaali-js) ---------- */
  const dv = (a, b) => ~~(a / b), md = (a, b) => a - ~~(a / b) * b;
  function jalCal(jy) {
    const br = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
    const gy = jy + 621; let leapJ = -14, jp = br[0], jump = 0;
    for (let i = 1; i < br.length; i++) { const jm = br[i]; jump = jm - jp; if (jy < jm) break; leapJ += dv(jump, 33) * 8 + dv(md(jump, 33), 4); jp = jm; }
    let n = jy - jp; leapJ += dv(n, 33) * 8 + dv(md(n, 33) + 3, 4); if (md(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    const leapG = dv(gy, 4) - dv((dv(gy, 100) + 1) * 3, 4) - 150, march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + dv(jump + 4, 33) * 33;
    let leap = md(md(n + 1, 33) - 1, 4); if (leap === -1) leap = 4;
    return { leap, gy, march };
  }
  const g2d = (gy, gm, gd) => { const d = dv((gy + dv(gm - 8, 6) + 100100) * 1461, 4) + dv(153 * md(gm + 9, 12) + 2, 5) + gd - 34840408; return d - dv(dv(gy + 100100 + dv(gm - 8, 6), 100) * 3, 4) + 752; };
  function d2g(jdn) { let j = 4 * jdn + 139361631; j = j + dv(dv(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908; const i = dv(md(j, 1461), 4) * 5 + 308; const gd = dv(md(i, 153), 5) + 1, gm = md(dv(i, 153), 12) + 1; return [dv(j, 1461) - 100100 + dv(8 - gm, 6), gm, gd]; }
  const mlen = (jy, jm) => (jm <= 6 ? 31 : jm <= 11 ? 30 : jalCal(jy).leap === 0 ? 30 : 29);
  const j2d = (jy, jm, jd) => { const r = jalCal(jy); return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - dv(jm, 7) * (jm - 7) + Math.min(jd, mlen(jy, jm)) - 1; };
  function d2j(jdn) {
    const g = d2g(jdn); let jy = g[0] - 621; const r = jalCal(jy), f = g2d(g[0], 3, r.march); let k = jdn - f;
    if (k >= 0) { if (k <= 185) return [jy, 1 + dv(k, 31), md(k, 31) + 1]; k -= 186; } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
    return [jy, 7 + dv(k, 30), md(k, 30) + 1];
  }
  /* today in Tehran */
  const tparts = (t) => (typeof jparts === 'function' ? jparts(new Date(t || Date.now())) : null);
  const todayN = (t) => { const q = tparts(t); return q ? j2d(q[0], q[1], q[2]) : j2d(1405, 9, 25); };
  /* Hijri: Iran's official calendar usually starts each lunar month one day after Umm al-Qura (checked on 13 Rajab
     1447 and 1448, 1 Shawwal 1447 and 1448, 20 Jumada II 1447, 10 Muharram 1448), so a Hijri day here is Umm al-Qura's day + 1.
     If Iran's calendar differs by a day in some year, HSHIFT is the one number to change (or, in the final store, the server
     sends the official dates). */
  const HSHIFT = 1;
  let hfmt = null;
  const hOf = (n) => { if (hfmt === null) { try { hfmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' }); } catch (e) { hfmt = false; } } if (!hfmt) return null; const g = d2g(n - HSHIFT), p = hfmt.formatToParts(new Date(Date.UTC(g[0], g[1] - 1, g[2], 12))), v = (t) => parseInt((p.find((x) => x.type === t) || {}).value, 10); return [v('year'), v('month'), v('day')]; };
  /* the Hijri days from 40 days ago to 400 days ahead, worked out once */
  let hmap = null;
  function hdays(t) { const t0 = todayN(t); if (hmap && hmap.t0 === t0) return hmap; const m = {}; for (let i = -40; i <= 400; i++) { const q = hOf(t0 + i); if (!q) break; const k = q[1] * 100 + q[2]; (m[k] = m[k] || []).push(t0 + i); } hmap = { t0, m }; return hmap; }
  /* every day number on which an occasion falls, near today */
  function occ(e, t) {
    const t0 = todayN(t), out = [];
    if (e.c === 'j') { const y = d2j(t0)[0]; [y - 1, y, y + 1].forEach((yy) => out.push(j2d(yy, e.m, Math.min(e.d, mlen(yy, e.m))))); }
    else if (e.c === 'g') { const y = d2g(t0)[0]; [y - 1, y, y + 1].forEach((yy) => out.push(g2d(yy, e.m, e.d))); }
    else if (e.c === 'h') { (hdays(t).m[e.m * 100 + e.d] || []).forEach((n) => out.push(n)); /* a 29-day month: day 30 is the 1st of the next */ if (e.d === 30) (hdays(t).m[(e.m % 12 + 1) * 100 + 1] || []).forEach((n) => { if (!out.includes(n - 1) && !out.some((x) => Math.abs(x - n) < 5)) out.push(n); }); }
    return out;
  }
  /* windows {s: first day, e: last day, d: the occasion's day} near today, for a theme */
  /* the panel may move a theme's start and end (days before and after the occasion); a mourning theme keeps its own days */
  const evOf = (th) => (th.ev || []).map((e) => (th.win && th.kind !== 'mourn' && (th.ev || []).length === 1 ? Object.assign({}, e, { b: Math.max(0, Math.min(40, +th.win.b || 0)), a: Math.max(0, Math.min(40, +th.win.a || 0)) }) : e));
  const wins = (th, t) => evOf(th).flatMap((e) => occ(e, t).map((d) => ({ s: d - (e.b || 0), e: d + (e.a || 0), d })));
  const fmtJ = (n, y) => { const q = d2j(n); return fa(q[2]) + ' ' + MN[q[1] - 1] + (y ? ' ' + fa(q[0]) : ''); };
  /* the year is written only when it is not this year */
  const range = (w) => { const y = d2j(w.e)[0] !== d2j(todayN())[0]; return w.s === w.e ? fmtJ(w.s, y) : `${fmtJ(w.s, y && d2j(w.s)[0] !== d2j(w.e)[0])} تا ${fmtJ(w.e, y)}`; };
  /* the rule in words, for the panel */
  const evTxt = (e) => (e.c === 'j' ? `${fa(e.d)} ${MN[e.m - 1]}` : e.c === 'g' ? `${fa(e.d)} ${GM[e.m - 1]}` : `${fa(e.d)} ${HM[e.m - 1]}`) + (e.b || e.a ? ` (${e.b ? fa(e.b) + ' روز پیش از آن' : 'از همان روز'}${e.a ? ` تا ${fa(e.a)} روز بعد` : ' تا خود روز'})` : '');

  /* ---------- the effects and the built-in music styles ---------- */
  const FXS = [['', 'بدون افکت'], ['seeds', 'دانه‌ی انار'], ['snow', 'برف'], ['blossom', 'شکوفه'], ['hearts', 'قلب'], ['sparkle', 'درخشش طلایی'], ['petals', 'گلبرگ']];
  const STYLES = [['santur', 'سنتوری (یلدا)'], ['musicbox', 'جعبه‌موسیقی و زنگوله (کریسمس)'], ['harp', 'چنگ (نوروز)'], ['piano', 'پیانوی آرام'], ['bells', 'زنگ‌های ملایم']];
  const fxName = (k) => (FXS.find((x) => x[0] === k) || FXS[0])[1];

  /* ---------- drawings for the box: line art in the colour of the text, no pictures ---------- */
  const P = (d, x) => `<path d="${d}"${x ? ' ' + x : ''}/>`;
  const C = (x, y, r, a) => `<circle cx="${x}" cy="${y}" r="${r}"${a ? ' ' + a : ''}/>`;
  const E = (x, y, rx, ry, rot, a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})"${a ? ' ' + a : ''}/>`;
  const star = (x, y, r) => P(`M${x} ${y - r}Q${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y}Q${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r}Q${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y}Q${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}Z`, 'fill="currentColor" stroke="none"');
  const flake = (x, y, r) => { let s = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), sn = Math.sin(a); s += `M${x} ${y}L${(x + c * r).toFixed(1)} ${(y + sn * r).toFixed(1)}`; const bx = x + c * r * 0.6, by = y + sn * r * 0.6; [0.5, -0.5].forEach((k) => { s += `M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(a + k) * r * 0.3).toFixed(1)} ${(by + Math.sin(a + k) * r * 0.3).toFixed(1)}`; }); } return P(s); };
  /* needles along a branch (quadratic from a to b through c) */
  function branch(a, c, b, n, len) {
    let s = `M${a[0]} ${a[1]}Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
    for (let i = 1; i < n; i++) {
      const t = i / n, x = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1];
      const dx = 2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), dy = 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1]), L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, l = len * (0.55 + 0.45 * Math.sin(Math.PI * t));
      [1, -1].forEach((sd) => { const ex = x + (ux * 0.55 - uy * sd * 0.85) * l, ey = y + (uy * 0.55 + ux * sd * 0.85) * l; s += `M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`; });
    }
    return P(s);
  }
  const flower = (x, y, r, rot) => { let s = ''; for (let i = 0; i < 5; i++) s += `<ellipse cx="${x}" cy="${(y - r * 0.62).toFixed(1)}" rx="${(r * 0.42).toFixed(1)}" ry="${(r * 0.62).toFixed(1)}" transform="rotate(${rot + i * 72} ${x} ${y})"/>`; return s + C(x, y, (r * 0.16).toFixed(1), 'fill="currentColor" stroke="none"'); };
  const heart = (x, y, s) => P(`M${x} ${y + s * 0.9}C${x - s * 1.6} ${y - s * 0.1} ${x - s * 0.7} ${y - s * 1.2} ${x} ${y - s * 0.35}C${x + s * 0.7} ${y - s * 1.2} ${x + s * 1.6} ${y - s * 0.1} ${x} ${y + s * 0.9}Z`);
  const ART = {
    /* Yalda: a whole pomegranate with its crown and a leaf, an open half full of seeds, a slice of watermelon, night stars */
    yalda: () => [
      C(172, 92, 40), P('M160 54l3-11 5 7 4-10 4 10 5-7 3 11'), P('M158 55Q172 60 186 55'), P('M146 78Q150 64 164 60'),
      P('M186 52C200 36 222 34 234 40C224 54 204 58 186 52Z'), P('M186 52Q210 46 234 40'),
      E(98, 118, 34, 28, -8), P('M70 112Q98 100 126 110M82 132Q98 118 118 136M98 92Q92 116 96 144'),
      ...[[80, 104, -20], [90, 112, 10], [104, 106, -30], [116, 114, 15], [84, 124, 30], [96, 126, -10], [110, 126, 20], [120, 102, -5], [102, 136, 5], [76, 116, 40], [112, 140, -25], [88, 136, 0]].map(([x, y, r]) => E(x, y, 2.6, 3.8, r, 'fill="currentColor" stroke="none" opacity=".8"')),
      P('M206 150A46 46 0 0 1 252 104'), P('M212 150A40 40 0 0 1 252 110'), ...[[226, 134, 40], [236, 124, 50], [222, 146, 30]].map(([x, y, r]) => E(x, y, 1.6, 3, r, 'fill="currentColor" stroke="none"')),
      star(38, 32, 6), star(70, 20, 3.5), star(238, 22, 4), star(20, 70, 3)
    ].join(''),
    /* Christmas: a pine branch, two baubles, snowflakes */
    xmas: () => [
      branch([258, 6], [190, 30], [96, 34], 26, 13), branch([200, 26], [190, 52], [160, 66], 9, 9),
      P('M150 36v34'), C(150, 88, 18), P('M144 70h12v6h-12z'), P('M133 86Q150 94 167 86'),
      P('M214 28v46'), C(214, 86, 12), P('M210 74h8v4h-8z'), P('M203 84Q214 90 225 84'),
      flake(60, 70, 12), flake(96, 128, 8), flake(244, 126, 10), flake(30, 128, 6), star(116, 104, 4), star(186, 128, 3), star(40, 30, 4)
    ].join(''),
    /* Nowruz: a blossom branch and sabzeh in a bowl, tied with a ribbon */
    nowruz: () => [
      P('M258 12Q206 20 170 44Q150 58 128 60M206 22Q212 40 230 46M176 40Q170 26 152 22'),
      flower(232, 48, 13, 8), flower(150, 22, 11, 30), flower(126, 60, 12, -12), flower(196, 50, 8, 20), E(178, 30, 3, 5, 40), E(214, 18, 3, 5, -30),
      P('M48 150Q90 166 132 150L128 128H52Z'), P('M50 136Q90 146 130 136'),
      ...Array.from({ length: 15 }, (_, i) => { const x = 58 + i * 5, h = 26 + ((i * 37) % 17), lean = ((i * 13) % 7) - 3; return P(`M${x} 128Q${x + lean} ${128 - h / 2} ${x + lean * 2} ${128 - h}`); }),
      P('M84 141q-12-10-16 0q8 6 16 0zM96 141q12-10 16 0q-8 6-16 0zM88 142l-6 12M92 142l6 12'),
      star(30, 40, 4), star(250, 96, 3.5)
    ].join(''),
    /* love: two interlocked rings with a small stone, and hearts */
    love: () => [
      C(150, 92, 34), C(150, 92, 27), C(196, 100, 34), C(196, 100, 27),
      P('M144 50l6-8 6 8-6 6z'), P('M144 50h12M150 42v14'),
      heart(70, 52, 11), heart(96, 118, 7), heart(246, 40, 9), heart(40, 112, 5), star(236, 140, 3.5), star(116, 30, 3)
    ].join(''),
    /* Eid al-Fitr: a crescent, stars and a lantern */
    fitr: () => [
      P('M196 34A44 44 0 1 0 236 104A36 36 0 1 1 196 34Z'),
      P('M112 0V30'), P('M104 30h16'), P('M100 36h24l-4 46h-16z'), P('M100 36l12-6 12 6M104 82l8 12 8-12M104 50h16M106 66h12'), C(112, 58, 4, 'fill="currentColor" stroke="none" opacity=".7"'),
      star(150, 40, 6), star(250, 30, 4), star(146, 124, 4), star(60, 60, 3.5), star(70, 126, 5), star(244, 140, 3)
    ].join('')
  };
  const art = (k) => (ART[k] ? `<svg class="ssn-art" viewBox="0 0 260 160" preserveAspectRatio="xMinYMid meet" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ART[k]()}</svg>` : '');
  const ARTS = [['yalda', 'یلدا: انار و هندوانه'], ['xmas', 'کریسمس: شاخه‌ی کاج و گوی'], ['nowruz', 'نوروز: شکوفه و سبزه'], ['love', 'روز عشق: دو حلقه و قلب'], ['fitr', 'عید فطر: ماه و فانوس']];

  /* ---------- the themes ---------- */
  const T = (o) => Object.assign({
    on: true, color: '#820D1F', ev: [],
    strip: { on: true, text: '', label: '', link: '#gifts-list' },
    box: { on: true, t: '', s: '', c: 'دیدن هدیه‌ها', link: '#gifts-list', bg: 'art', art: '', img: '' },
    fx: { type: '', n: 'mid', phone: true }, snd: { src: '', style: 'santur', file: '', fname: '', vol: 45, auto: false },
    slide: { on: false, t: '', s: '', c: 'دیدن قطعه‌ها', href: '#gifts-list', d: '', m: '', alt: '' }, ribbon: true,
    /* win: days before and after the occasion (null = the default); disc: the occasion's own discount, on in the theme's days */
    win: null, disc: { on: false, title: '', sub: '', pct: 30, items: [] }, nodisc: true,
    /* feat: pieces of this occasion shown at their usual price (no discount), with the discounted ones, on the home row and #ssn */
    feat: { title: '', sub: '', items: [] }
  }, o);
  const DEF_LIST = [
    /* mourning: the first decade of Muharram, Arbaeen, the end of Safar, Fatimiyeh, the nights of Qadr, 25 Shawwal */
    T({ id: 'mourn', name: 'سوگواری', kind: 'mourn', color: '#111111',
      ev: [{ c: 'h', m: 1, d: 1, b: 0, a: 11 }, { c: 'h', m: 2, d: 20 }, { c: 'h', m: 2, d: 28, a: 2 }, { c: 'h', m: 6, d: 3 }, { c: 'h', m: 9, d: 19, a: 2 }, { c: 'h', m: 10, d: 25 }],
      strip: { on: false, text: '', label: '', link: '' }, box: { on: false }, ribbon: true }),
    T({ id: 'yalda', name: 'شب یلدا', color: '#7D1528', ev: [{ c: 'j', m: 9, d: 30, b: 10 }],
      strip: { on: true, text: 'تا شب یلدا: تخفیف اجرت روی قطعه‌های منتخب', label: 'دیدن تخفیف‌ها', link: '#offers' },
      box: { on: true, t: 'شب یلدا', s: 'بلندترین شب سال، با هدیه‌ای که تا همیشه می‌ماند.', c: 'ویژه‌ی شب یلدا', link: '#ssn', bg: 'art', art: 'yalda', img: '' },
      feat: { title: 'ویژه‌ی شب یلدا', sub: '', items: [33, 3] },
      fx: { type: 'seeds', n: 'mid', phone: true }, snd: { src: 'gen', style: 'santur', file: '', fname: '', vol: 45, auto: false },
      disc: { on: true, title: 'تخفیف‌های یلدا', sub: 'تخفیف اجرت روی قطعه‌های منتخب، تا شب یلدا', pct: 30, items: [{ id: 29, pct: '' }, { id: 23, pct: 40 }, { id: 13, pct: '' }, { id: 26, pct: '' }, { id: 17, pct: '' }, { id: 35, pct: 50 }, { id: 19, pct: '' }, { id: 30, pct: '' }] } }),
    T({ id: 'father', name: 'روز پدر و روز مرد', color: '#1C2B45', ev: [{ c: 'h', m: 7, d: 13, b: 5 }],
      strip: { on: true, text: 'روز پدر مبارک؛ هدیه‌ای که سال‌ها می‌ماند', label: 'دیدن هدیه‌ها', link: '#gifts-list' },
      box: { on: true, t: 'روز پدر مبارک', s: 'هدیه‌ای از طلا، برای کسی که همیشه تکیه‌گاه بوده.', c: 'دیدن هدیه‌ها', link: '#gifts-list', bg: 'none', art: '', img: '' },
      fx: { type: 'sparkle', n: 'low', phone: true }, snd: { src: '', style: 'bells', file: '', fname: '', vol: 40, auto: false } }),
    T({ id: 'xmas', name: 'کریسمس و سال نو میلادی', color: '#1E4A35', ev: [{ c: 'g', m: 12, d: 25, b: 5, a: 7 }],
      strip: { on: true, text: 'هدیه‌های کریسمس و سال نو، در جعبه‌ی رستا و با کارت پیام', label: 'دیدن هدیه‌ها', link: '#gifts-list' },
      box: { on: true, t: 'کریسمس و سال نو', s: 'هدیه‌ای کوچک که می‌درخشد و می‌ماند.', c: 'دیدن هدیه‌ها', link: '#gifts-list', bg: 'art', art: 'xmas', img: '' },
      fx: { type: 'snow', n: 'mid', phone: true }, snd: { src: 'gen', style: 'musicbox', file: '', fname: '', vol: 40, auto: false },
      disc: { on: false, title: 'هدیه‌های کریسمس', sub: 'تخفیف اجرت روی هدیه‌های منتخب، تا سال نو', pct: 20, items: [] } }),
    T({ id: 'love', name: 'ولنتاین و سپندارمذگان', color: '#A3203D', ev: [{ c: 'g', m: 2, d: 14, b: 5, a: 4 }],
      strip: { on: true, text: 'روز عشق؛ یک قطعه‌ی طلا، یک یادگاری همیشگی', label: 'دیدن هدیه‌ها', link: '#gifts-list' },
      box: { on: true, t: 'روز عشق', s: 'ولنتاین و سپندارمذگان؛ یک قطعه‌ی طلا، یک یادگاری همیشگی.', c: 'دیدن هدیه‌ها', link: '#gifts-list', bg: 'art', art: 'love', img: '' },
      fx: { type: 'hearts', n: 'low', phone: true }, snd: { src: 'gen', style: 'piano', file: '', fname: '', vol: 40, auto: false } }),
    T({ id: 'mother', name: 'روز مادر و روز زن', color: '#B0476A', ev: [{ c: 'h', m: 6, d: 20, b: 5 }],
      strip: { on: true, text: 'روز مادر مبارک؛ هدیه‌ای به درخشش مهرش', label: 'دیدن هدیه‌ها', link: '#gifts-list' },
      box: { on: true, t: 'روز مادر مبارک', s: 'هدیه‌ای به درخشش مهرش، که سال‌ها با او می‌ماند.', c: 'دیدن هدیه‌ها', link: '#gifts-list', bg: 'none', art: '', img: '' },
      fx: { type: 'petals', n: 'low', phone: true }, snd: { src: 'gen', style: 'piano', file: '', fname: '', vol: 40, auto: false } }),
    T({ id: 'fitr', name: 'عید فطر', on: false, color: '#0F5D57', ev: [{ c: 'h', m: 10, d: 1, b: 1, a: 1 }],
      strip: { on: true, text: 'عید فطر مبارک', label: 'دیدن هدیه‌ها', link: '#gifts-list' },
      box: { on: true, t: 'عید فطر مبارک', s: 'با هدیه‌ای که شادی این روز را ماندگار کند.', c: 'دیدن هدیه‌ها', link: '#gifts-list', bg: 'art', art: 'fitr', img: '' },
      fx: { type: 'sparkle', n: 'low', phone: true } }),
    T({ id: 'nowruz', name: 'نوروز', color: '#2F6B3F', ev: [{ c: 'j', m: 1, d: 1, b: 15, a: 12 }],
      strip: { on: true, text: 'عیدی طلا از رستا؛ نوروز پیروز', label: 'دیدن هدیه‌ها', link: '#gifts-list' },
      box: { on: true, t: 'نوروز پیروز', s: 'عیدی طلا از رستا، برای شروعی درخشان.', c: 'دیدن هدیه‌ها', link: '#gifts-list', bg: 'art', art: 'nowruz', img: '' },
      fx: { type: 'blossom', n: 'mid', phone: true }, snd: { src: 'gen', style: 'harp', file: '', fname: '', vol: 45, auto: false },
      disc: { on: false, title: 'عیدی رستا', sub: 'تخفیف اجرت نوروزی روی قطعه‌های منتخب', pct: 25, items: [] } })
  ];
  const DEF = { v: 2, mode: 'auto', fixed: 'yalda', list: DEF_LIST };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  /* a saved theme keeps every field a newer version added; its days always come from the code */
  const fill = (t) => { const d = DEF_LIST.find((x) => x.id === t.id) || T({}), b = clone(d); return Object.assign(b, t, { ev: b.ev, kind: b.kind, strip: Object.assign(b.strip, t.strip), box: Object.assign(b.box, t.box), fx: Object.assign(b.fx, t.fx), snd: Object.assign(b.snd, t.snd), slide: Object.assign(b.slide, t.slide), disc: Object.assign(b.disc, t.disc), feat: Object.assign(b.feat, t.feat), win: t.win && t.win.b != null ? { b: +t.win.b || 0, a: +t.win.a || 0 } : null }); };
  function load(src) {
    const s = src || (typeof RDB !== 'undefined' && RDB.seasons) || null;
    if (!s || s.v !== 2 || !Array.isArray(s.list)) return clone(DEF);
    const list = DEF_LIST.map((d) => fill(s.list.find((x) => x.id === d.id) || clone(d)));
    return { v: 2, mode: s.mode || 'auto', fixed: s.fixed || '', list };
  }

  /* ---------- when is a theme on ---------- */
  const winNow = (th, t) => { const n = todayN(t); return wins(th, t).filter((w) => n >= w.s && n <= w.e).sort((a, b) => Math.abs(a.d - n) - Math.abs(b.d - n))[0] || null; };
  const isOn = (th, t) => !!winNow(th, t);
  /* days until the next start (0 = on now; null = nothing within a year) and that window */
  function next(th, t) { const n = todayN(t), w = winNow(th, t); if (w) return { in: 0, w }; const f = wins(th, t).filter((x) => x.s > n).sort((a, b) => a.s - b.s)[0]; return f ? { in: f.s - n, w: f } : null; }
  const nextIn = (th, t) => { const x = next(th, t); return x ? x.in : null; };
  const when = (th, t) => { const x = next(th, t); return x ? range(x.w) : ''; };
  const rule = (th) => evOf(th).map(evTxt).join('، ');
  /* the theme to show now: ?theme=<id>|try|none in the address (previews from the panel), then the panel's mode;
     among the themes on today, mourning first, then the one whose day is nearest */
  function pick(cfg, t) {
    cfg = cfg || load();
    const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('theme') : null;
    if (qs === 'none') return null;
    if (qs === 'try') { try { const x = JSON.parse(localStorage.getItem('rasta2-ssn-try') || 'null'); if (x) return Object.assign(fill(x), { preview: true }); } catch (e) { /* no draft */ } }
    if (qs) { const x = cfg.list.find((y) => y.id === qs); if (x) return Object.assign(clone(x), { preview: true }); }
    if (cfg.mode === 'off') return null;
    if (cfg.mode === 'fixed') { const x = cfg.list.find((y) => y.id === cfg.fixed); if (x) return x; }
    const n = todayN(t), on = cfg.list.filter((x) => x.on).map((x) => ({ x, w: winNow(x, t) })).filter((o) => o.w);
    const m = on.find((o) => o.x.kind === 'mourn'); if (m) return m.x;
    on.sort((a, b) => Math.abs(a.w.d - n) - Math.abs(b.w.d - n));
    return on.length ? on[0].x : null;
  }

  /* ---------- colour helpers: text on the theme colour stays readable ---------- */
  const rgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '').trim()); if (!m) return [130, 13, 31]; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const lum = (h) => { const c = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const inkOn = (h) => (lum(h) > 0.42 ? '#111111' : '#FFFFFF');
  /* the colour as text on white: darkened until it reads (contrast ≥ 4.5) */
  const textOn = (h) => { let c = rgb(h); for (let i = 0; i < 12 && 1.05 / (0.2126 * Math.pow(c[0] / 255, 2.2) + 0.7152 * Math.pow(c[1] / 255, 2.2) + 0.0722 * Math.pow(c[2] / 255, 2.2) + 0.05) < 4.5; i++) c = c.map((v) => Math.round(v * 0.82)); return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''); };

  /* ======================================================================
     Effects: one canvas, sprites drawn once per kind, then moved each frame
     ====================================================================== */
  const DENS = { low: 22, mid: 40, high: 64 };
  function sprite(w, h, draw) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); draw(c.getContext('2d'), w, h); return c; }
  function sprites(type, color) {
    const S = 3; /* sprites are drawn 3× and scaled down when used */
    if (type === 'snow') return [
      ...[3, 4, 5].map((r) => sprite(r * 2 * S, r * 2 * S, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); })),
      sprite(14 * S, 14 * S, (g, w) => { g.translate(w / 2, w / 2); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.1 * S; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -6.2 * S); g.moveTo(0, -3.6 * S); g.lineTo(-1.8 * S, -5.2 * S); g.moveTo(0, -3.6 * S); g.lineTo(1.8 * S, -5.2 * S); g.stroke(); } })
    ];
    if (type === 'seeds') return [0, 1, 2].map((v) => sprite(9 * S, 11 * S, (g, w, h) => {
      /* a pomegranate seed: a rounded, slightly faceted drop, ruby with a light on top */
      const cx = w / 2; g.beginPath(); g.moveTo(cx, 0.6 * S); g.bezierCurveTo(w - 0.4 * S, 3 * S, w - 0.8 * S, h - 2.4 * S, cx + 0.6 * S, h - 0.6 * S); g.bezierCurveTo(0.6 * S, h - 1.6 * S, 0.3 * S, 3.4 * S, cx, 0.6 * S); g.closePath();
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, ['#E2304F', '#D21F43', '#C8163A'][v]); gr.addColorStop(1, ['#7A0A1F', '#6A0619', '#8A1024'][v]); g.fillStyle = gr; g.fill();
      g.beginPath(); g.ellipse(cx - 1.2 * S, 3.6 * S, 1.1 * S, 2.1 * S, -0.4, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
    })).concat([sprite(6 * S, 6 * S, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,226,150,1)'); gr.addColorStop(1, 'rgba(233,180,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); })]);
    if (type === 'blossom' || type === 'petals') {
      const pet = (fill) => sprite(8 * S, 11 * S, (g, w, h) => { g.beginPath(); g.moveTo(w / 2, h - 0.5 * S); g.bezierCurveTo(-0.5 * S, h * 0.55, w * 0.2, 0.4 * S, w / 2, 1.8 * S); g.bezierCurveTo(w * 0.8, 0.4 * S, w + 0.5 * S, h * 0.55, w / 2, h - 0.5 * S); g.closePath(); const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, fill[0]); gr.addColorStop(1, fill[1]); g.fillStyle = gr; g.fill(); });
      const petals = [pet(['#F4A7BC', '#FFE8EF']), pet(['#F7C0CF', '#FFFFFF']), pet(['#EE8FA8', '#FCD7E1'])];
      if (type === 'petals') return petals;
      const flower = (c1, c2) => sprite(16 * S, 16 * S, (g, w) => { g.translate(w / 2, w / 2); for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.ellipse(0, -3.8 * S, 2.9 * S, 3.9 * S, 0, 0, Math.PI * 2); const gr = g.createRadialGradient(0, -1 * S, 0, 0, -3.8 * S, 4.2 * S); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill(); } g.beginPath(); g.arc(0, 0, 1.7 * S, 0, Math.PI * 2); g.fillStyle = '#F2B84B'; g.fill(); });
      return [flower('#F6B3C6', '#FFF1F5'), flower('#FFFFFF', '#FBDDE6')].concat(petals);
    }
    if (type === 'hearts') return ['#D7264B', '#EE6B86', '#B3143A', '#F4A0B4'].map((c) => sprite(12 * S, 11 * S, (g, w, h) => { const x = w / 2; g.beginPath(); g.moveTo(x, h - 0.6 * S); g.bezierCurveTo(-2 * S, h * 0.45, 1.6 * S, -1.2 * S, x, 2.8 * S); g.bezierCurveTo(w - 1.6 * S, -1.2 * S, w + 2 * S, h * 0.45, x, h - 0.6 * S); g.closePath(); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c); gr.addColorStop(1, c + 'CC'); g.fillStyle = gr; g.fill(); g.beginPath(); g.ellipse(x - 2.4 * S, 3.6 * S, 1.2 * S, 0.8 * S, -0.6, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); }));
    if (type === 'sparkle') return ['#F3D58A', '#E5B95C', '#FFF3CF'].map((c) => sprite(14 * S, 14 * S, (g, w) => { const m = w / 2; g.translate(m, m); const gr = g.createRadialGradient(0, 0, 0, 0, 0, m); gr.addColorStop(0, 'rgba(255,248,220,.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(-m, -m, w, w); g.beginPath(); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.moveTo(0, -m * 0.95); g.quadraticCurveTo(m * 0.1, -m * 0.1, m * 0.95, 0); } g.fillStyle = c; g.fill(); }));
    return [];
  }
  function FX(canvas, o) {
    /* o: { type, n: 'low'|'mid'|'high', box: true for a small preview } */
    const g = canvas.getContext('2d'), type = o.type, spr = sprites(type, o.color), parts = [];
    let W = 0, H = 0, raf = 0, last = 0, dead = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const phone = !o.box && Math.min(innerWidth, innerHeight) < 600;
    const count = Math.round((DENS[o.n] || DENS.mid) * (o.box ? 0.55 : phone ? 0.6 : 1) * (o.box ? 1 : Math.min(1.4, Math.max(0.7, innerWidth / 1280))));
    const R = Math.random;
    function size() { const r = o.box ? canvas.getBoundingClientRect() : { width: innerWidth, height: innerHeight }; W = Math.max(1, r.width); H = Math.max(1, r.height); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function make(fresh) {
      const k = type === 'snow' ? (R() < 0.18 ? 3 : (R() * 3) | 0) : type === 'seeds' ? (R() < 0.2 ? 3 : (R() * 3) | 0) : type === 'blossom' ? (R() < 0.35 ? (R() * 2) | 0 : 2 + ((R() * 3) | 0)) : (R() * spr.length) | 0;
      const s = spr[k]; let sc = 1 / 3;
      if (type === 'snow') sc *= k === 3 ? 0.75 + R() * 0.5 : 0.7 + R() * 0.6;
      else if (type === 'sparkle') sc *= 0.5 + R() * 0.8;
      else if (type === 'blossom' && k < 2) sc *= 0.7 + R() * 0.45;
      else if (type === 'seeds') sc *= k === 3 ? 1 : 1.15 + R() * 0.55;
      else sc *= 0.75 + R() * 0.5;
      const rise = type === 'hearts', still = type === 'sparkle';
      const p = { s, w: s.width * sc, h: s.height * sc, x: R() * W, y: fresh ? R() * H : rise ? H + 20 : -20,
        vy: (type === 'snow' ? 22 + R() * 34 : type === 'seeds' ? 30 + R() * 26 : type === 'hearts' ? -(16 + R() * 18) : still ? 0 : 20 + R() * 22) * (o.box ? 0.7 : 1),
        sw: type === 'snow' ? 10 + R() * 18 : type === 'seeds' ? 4 + R() * 6 : 14 + R() * 22, ph: R() * 6.28, fr: 0.4 + R() * 0.8,
        rot: R() * 6.28, vr: (type === 'snow' ? 0.3 : type === 'seeds' ? 1.2 : type === 'sparkle' ? 0 : 0.9) * (R() - 0.5) * 2,
        a: type === 'snow' ? 0.55 + R() * 0.45 : 0.85, life: 0, tw: 1.5 + R() * 2.5, mx: 0 };
      if (still) { p.y = R() * H; p.life = R() * 10; }
      return p;
    }
    function step(t) {
      if (dead) return;
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      g.clearRect(0, 0, W, H);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]; p.life += dt; p.ph += dt * p.fr; p.rot += p.vr * dt; p.y += p.vy * dt;
        const x = p.x + Math.sin(p.ph) * p.sw;
        let a = p.a;
        if (type === 'sparkle') { a = Math.max(0, Math.sin(p.life / p.tw * Math.PI)); if (p.life > p.tw) { parts[i] = make(true); parts[i].life = 0; continue; } }
        if (type === 'seeds' && p.s === spr[3]) a = 0.5 + 0.5 * Math.sin(p.life * 3 + p.ph);
        if (p.y > H + 24 || p.y < -30 || x < -40 || x > W + 40) { parts[i] = make(false); continue; }
        g.globalAlpha = a;
        if (type === 'snow' && p.s !== spr[3]) g.drawImage(p.s, x - p.w / 2, p.y - p.h / 2, p.w, p.h);
        else { g.save(); g.translate(x, p.y); g.rotate(p.rot); g.drawImage(p.s, -p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
      }
      g.globalAlpha = 1;
      /* nothing falls over these parts of the page (the homepage's «سفارش اختصاصی») */
      if (o.mask) o.mask().forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < H && r.width) g.clearRect(Math.floor(r.left) - 1, Math.floor(r.top) - 1, Math.ceil(r.width) + 2, Math.ceil(r.height) + 2); });
      raf = requestAnimationFrame(step);
    }
    const onResize = () => size();
    size(); for (let i = 0; i < count; i++) parts.push(make(true));
    if (!spr.length) return { stop() {}, resize() {} };
    if (!o.box) addEventListener('resize', onResize);
    const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !dead) { last = 0; raf = requestAnimationFrame(step); } };
    document.addEventListener('visibilitychange', vis);
    raf = requestAnimationFrame(step);
    return { stop() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', vis); g.clearRect(0, 0, W, H); }, resize: size };
  }

  /* ======================================================================
     Music. «gen»: an original tune made in the browser (Web Audio): a seeded
     random walk on the style's scale, A A' B A, soft voices, a little echo.
     «file»: the gallery's own music file (uploaded in the panel; one they have the right to play).
     ====================================================================== */
  const ST = {
    santur: { root: 62, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 84, voice: 'pluck', riz: 0.32, chords: [0, 3, 4, 0], low: false },
    musicbox: { root: 72, scale: [0, 2, 4, 7, 9], bpm: 100, voice: 'box', jingle: true, chords: [0, 3, 1, 4], low: true },
    harp: { root: 67, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 96, voice: 'harp', arp: true, chords: [0, 3, 4, 0], low: true },
    piano: { root: 65, scale: [0, 2, 4, 7, 9, 11], bpm: 66, voice: 'piano', chords: [0, 4, 3, 1], low: true },
    bells: { root: 70, scale: [0, 2, 4, 7, 9], bpm: 72, voice: 'bell', chords: [0, 2, 3, 1], low: false }
  };
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  /* one loop of 16 bars: events { b: beat, m: midi, d: beats, v: velocity, k: kind } */
  function compose(style, seed) {
    const S = ST[style] || ST.santur, r = mulberry(hash(style + '|' + seed)), sc = S.scale, L = sc.length;
    const deg2m = (dg) => S.root + 12 * Math.floor(dg / L) + sc[((dg % L) + L) % L];
    const RH = [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [1.5, 0.5, 2], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [2, 2], [1, 1, 1, 0.5, 0.5]];
    const bar = (start, endTonic) => { const rh = RH[(r() * RH.length) | 0], out = []; let b = 0; rh.forEach((d, i) => { const last = i === rh.length - 1; let dg = cur; if (endTonic && last) dg = r() < 0.5 ? 0 : L; else { const st = [-2, -1, -1, 1, 1, 2, 3, -3][(r() * 8) | 0]; dg = Math.max(-2, Math.min(L + 4, cur + st)); } cur = dg; out.push({ b: start + b, m: deg2m(dg), d, v: 0.55 + r() * 0.3 }); b += d; }); return out; };
    let cur = 2;
    const A = [0, 1, 2, 3].map((i) => bar(i * 4, i === 3)).flat();
    cur = 4; const A2 = A.slice(0, A.filter((e) => e.b < 12).length).concat(bar(12, true));
    cur = L; const B = [0, 1, 2, 3].map((i) => bar(i * 4, i === 3)).flat();
    const mel = [].concat(A, A2.map((e) => Object.assign({}, e, { b: e.b + 16 })), B.map((e) => Object.assign({}, e, { b: e.b + 32 })), A.map((e) => Object.assign({}, e, { b: e.b + 48 })));
    const ev = mel.map((e) => Object.assign(e, { k: S.voice }));
    /* santur: a quick tremolo (ریز) on some long notes */
    if (S.riz) mel.filter((e) => e.d >= 2 && r() < S.riz).forEach((e) => { for (let i = 1; i < 6; i++) ev.push({ b: e.b + i * 0.25, m: e.m, d: 0.25, v: e.v * (0.75 - i * 0.08), k: 'pluck' }); });
    /* low notes and harp arpeggios on each bar */
    for (let bi = 0; bi < 16; bi++) {
      const ch = S.chords[bi % 4], root = deg2m(ch) - 12;
      if (S.low) ev.push({ b: bi * 4, m: root - 12, d: 4, v: 0.35, k: 'low' });
      if (S.arp) [0, 2, 4, 7].forEach((x, i) => ev.push({ b: bi * 4 + 2 + i * 0.5, m: deg2m(ch + x) - 12, d: 1.5, v: 0.28, k: 'harp' }));
      if (S.jingle) [1, 3].forEach((x) => ev.push({ b: bi * 4 + x, m: 0, d: 0.2, v: 0.22, k: 'jingle' }));
      if (S.voice === 'pluck' && bi % 2 === 0) ev.push({ b: bi * 4, m: root, d: 3, v: 0.3, k: 'pluck' });
    }
    return { ev: ev.sort((a, b) => a.b - b.b), len: 64, bpm: S.bpm };
  }
  const MUS = (() => {
    let ctx = null, bus = null, master = null, timer = 0, loop = null, ptr = 0, t0 = 0, cyc = 0, el = null, on = false, cfg = null, noise = null;
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function graph() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.connect(master);
      const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = 0.32; fb.gain.value = 0.3; wet.gain.value = 0.26; dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(lp);
      bus = ctx.createGain(); bus.gain.value = 0.32; bus.connect(lp); bus.connect(dl);
      const n = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = n;
    }
    function osc(type, f, t, gain, dec, dest) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dec + 0.05); }
    function note(e, t) {
      const f = mtof(e.m), v = e.v;
      if (e.k === 'jingle') { const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 7000; g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); s.connect(hp); hp.connect(g); g.connect(bus); s.start(t); s.stop(t + 0.2); return; }
      if (e.k === 'pluck') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3800, t); lp.frequency.exponentialRampToValueAtTime(900, t + 0.35); lp.connect(bus); osc('triangle', f, t, v * 0.5, 1.3, lp); osc('sawtooth', f * 1.004, t, v * 0.16, 0.9, lp); osc('sine', f * 2, t, v * 0.12, 0.6, lp); return; }
      if (e.k === 'box') { osc('sine', f, t, v * 0.45, 1.6, bus); osc('sine', f * 2, t, v * 0.14, 0.9, bus); osc('sine', f * 3, t, v * 0.05, 0.5, bus); return; }
      if (e.k === 'harp') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(bus); osc('triangle', f, t, v * 0.5, 2, lp); osc('sine', f * 2, t, v * 0.12, 1.1, lp); return; }
      if (e.k === 'piano') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.connect(bus); osc('triangle', f, t, v * 0.42, 2.4, lp); osc('sine', f * 1.002, t, v * 0.25, 2.2, lp); osc('sine', f * 2, t, v * 0.08, 1, lp); return; }
      if (e.k === 'bell') { osc('sine', f, t, v * 0.36, 3, bus); osc('sine', f * 2.76, t, v * 0.12, 1.4, bus); osc('sine', f * 5.4, t, v * 0.05, 0.7, bus); return; }
      if (e.k === 'low') { osc('sine', f, t, v * 0.32, 3.6, bus); osc('sine', f * 1.5, t, v * 0.1, 2.6, bus); }
    }
    function tick() {
      if (!ctx || !loop) return;
      const spb = 60 / loop.bpm, ahead = ctx.currentTime + 0.3;
      for (;;) {
        if (ptr >= loop.ev.length) { ptr = 0; cyc++; }
        const e = loop.ev[ptr], t = t0 + (cyc * loop.len + e.b) * spb;
        if (t > ahead) break;
        if (t > ctx.currentTime - 0.05) note(e, t);
        ptr++;
      }
    }
    const fade = (to, s) => { if (!master) return; const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(to, t + s); };
    function play(c) {
      cfg = c; on = true;
      if (c.src === 'file' && c.url) {
        if (!el || el.dataset.src !== c.url) { if (el) el.pause(); el = new Audio(c.url); el.loop = true; el.dataset.src = c.url; }
        el.volume = 0; const target = Math.min(1, (+c.vol || 45) / 100);
        const p = el.play(); if (p && p.catch) p.catch(() => { on = false; if (c.onfail) c.onfail(); });
        let v = 0; clearInterval(el._f); el._f = setInterval(() => { v = Math.min(target, v + target / 15); el.volume = v; if (v >= target) clearInterval(el._f); }, 100);
        return true;
      }
      graph(); if (!ctx) return false;
      if (ctx.state === 'suspended') ctx.resume();
      loop = compose(c.style || 'santur', c.seed || 'rasta'); ptr = 0; cyc = 0; t0 = ctx.currentTime + 0.12;
      clearInterval(timer); timer = setInterval(tick, 60); tick();
      fade(Math.min(1, (+c.vol || 45) / 100) * 0.9, 1.6);
      return true;
    }
    function stop() {
      on = false;
      if (el) { clearInterval(el._f); const a = el; let v = a.volume; a._f = setInterval(() => { v = Math.max(0, v - 0.08); a.volume = v; if (!v) { clearInterval(a._f); a.pause(); } }, 40); }
      if (ctx) { fade(0, 0.4); clearInterval(timer); setTimeout(() => { if (!on && ctx && ctx.state === 'running') ctx.suspend(); }, 500); }
    }
    document.addEventListener('visibilitychange', () => {
      if (!on) return;
      if (document.hidden) { if (el) el.pause(); if (ctx) ctx.suspend(); }
      else { if (el && cfg && cfg.src === 'file') el.play().catch(() => {}); if (ctx && (!cfg || cfg.src !== 'file')) ctx.resume(); }
    });
    return { play, stop, get on() { return on; }, compose };
  })();
  const sndUrl = (s) => (s.src === 'file' && s.file ? (s.file.startsWith('m:') ? (typeof MEDIA !== 'undefined' && MEDIA[s.file.slice(2)]) || '' : s.file) : '');
  const sndCfg = (t) => (t && t.snd && t.snd.src ? { src: t.snd.src === 'file' && sndUrl(t.snd) ? 'file' : 'gen', url: sndUrl(t.snd), style: t.snd.style, vol: t.snd.vol, seed: t.id } : null);

  /* ======================================================================
     The store: top strip, the box under the slides, first slide, effects (homepage only), music button
     ====================================================================== */
  let cur = null, fx = null, onHomeNow = false;
  const PREF = 'rasta2-ssn-pref';
  const prefs = () => { try { return JSON.parse(localStorage.getItem(PREF) || '{}') || {}; } catch (e) { return {}; } };
  const pref = (k, v) => { const p = prefs(), id = cur ? cur.id : '_'; p[id] = Object.assign({}, p[id], { [k]: v }); try { localStorage.setItem(PREF, JSON.stringify(p)); } catch (e) { /* private mode */ } };
  const prefOf = (k) => { const p = prefs()[cur ? cur.id : '_']; return p ? p[k] : undefined; };
  const isPv = () => typeof document !== 'undefined' && document.documentElement.classList.contains('pv') && !/[?&]theme=/.test(location.search);
  const reducedM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phoneW = () => matchMedia('(max-width: 899px)').matches;
  const mediaUrl = (k) => (!k ? '' : typeof IMG === 'function' ? IMG(k) : k);
  const I = {
    music: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
    fx: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M10 4.5 12 6l2-1.5M10 19.5 12 18l2 1.5M5.6 10.2l.3-2.5L3.7 6.6M20.3 17.4l-2.2-1.1.3-2.5M5.6 13.8l.3 2.5-2.2 1.1M20.3 6.6l-2.2 1.1.3 2.5"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 2.5c.4 4.9 4.6 9.1 9.5 9.5-4.9.4-9.1 4.6-9.5 9.5-.4-4.9-4.6-9.1-9.5-9.5 4.9-.4 9.1-4.6 9.5-9.5z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>',
    ribbon: '<svg viewBox="0 0 40 56" width="26" height="36" aria-hidden="true"><path d="M20 4c-7 0-11 5-11 11 0 5 3 10 6 15L5 50l7 3 8-15 8 15 7-3-10-20c3-5 6-10 6-15 0-6-4-11-11-11zm0 6c3 0 5 2 5 5 0 3-2 7-5 11-3-4-5-8-5-11 0-3 2-5 5-5z" fill="#111"/></svg>'
  };
  /* the theme's own first slide (two pictures: wide for computers, tall for phones) */
  function slides(list) {
    const s = cur && cur.kind !== 'mourn' && cur.slide;
    if (!s || !s.on || !(s.d || s.m) || !s.t) return list;
    return [{ t: s.t, s: s.s, c: s.c || 'دیدن', href: s.href || '#gifts-list', d: s.d || s.m, m: s.m || s.d, alt: s.alt || s.t, on: true, ssn: true }].concat(list);
  }
  /* the box under the homepage slides: title, a line, a button; behind it a drawing of the occasion, a photo, or nothing */
  function boxHTML(t, o) {
    const b = t && t.box; if (!b || !b.on || !b.t || t.kind === 'mourn') return '';
    const ph = b.bg === 'photo' && b.img ? mediaUrl(b.img) : '', dr = b.bg === 'art' ? art(b.art || t.id) : '';
    const tag = b.link && !(o && o.mini) ? 'a' : 'div';
    return `<${tag} class="ssn-box${ph ? ' ph' : dr ? ' dr' : ''}"${tag === 'a' ? ` href="${esc(b.link)}"` : ''} style="--ssn:${esc(t.color)};--ssn-ink:${inkOn(t.color)};--ssn-tx:${textOn(t.color)}${ph ? `;background-image:url('${esc(ph)}')` : ''}" data-blk="ssn">${dr}<span class="tx"><b>${esc(b.t)}</b>${b.s ? `<span>${esc(b.s)}</span>` : ''}${b.c && b.link ? `<span class="ssn-bt">${esc(b.c)}${I.arrow}</span>` : ''}</span></${tag}>`;
  }
  function strip() {
    const el = document.getElementById('strip'); if (!el || !cur || !cur.strip || !cur.strip.on || !cur.strip.text || cur.kind === 'mourn' && !cur.strip.text) return;
    const x = el.querySelector('.x');
    el.classList.add('ssn');
    el.innerHTML = `<em class="ssn-st">${cur.kind === 'mourn' ? '' : `<i>${I.star}</i>`}${esc(cur.strip.text)}</em>${cur.strip.link && cur.strip.label ? `<a href="${esc(cur.strip.link)}">${esc(cur.strip.label)}</a>` : ''}`;
    if (x) el.appendChild(x);
  }
  function startFx() {
    stopFx();
    if (!cur || !cur.fx || !cur.fx.type || cur.kind === 'mourn' || !onHomeNow || isPv()) return;
    if (phoneW() && cur.fx.phone === false) return;
    const want = prefOf('fx'); if (want === false || (want === undefined && reducedM())) return;
    let c = document.getElementById('ssn-fx'); if (!c) { c = document.createElement('canvas'); c.id = 'ssn-fx'; c.className = 'ssn-fx'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); }
    c.hidden = false; fx = FX(c, { type: cur.fx.type, n: cur.fx.n, color: cur.color, mask: () => document.querySelectorAll('[data-blk="bo"]') });
  }
  function stopFx() { if (fx) { fx.stop(); fx = null; } const c = document.getElementById('ssn-fx'); if (c) c.hidden = true; }
  function sndPlay() {
    const c = sndCfg(cur); if (!c) return;
    c.onfail = () => { paintPill(); };
    if (MUS.play(c)) { pref('snd', true); paintPill(); }
  }
  function sndStop(remember) { MUS.stop(); if (remember) pref('snd', false); paintPill(); }
  /* the small buttons: on the homepage effect and music; elsewhere only the music button, and only while it plays */
  function paintPill() {
    let p = document.getElementById('ssn-pill');
    const hasFx = !!(onHomeNow && cur && cur.kind !== 'mourn' && cur.fx && cur.fx.type && !(phoneW() && cur.fx.phone === false));
    const hasSnd = !!(cur && cur.kind !== 'mourn' && sndCfg(cur) && (onHomeNow || MUS.on));
    if (!cur || isPv() || (!hasFx && !hasSnd)) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement('div'); p.id = 'ssn-pill'; p.className = 'ssn-pill'; document.body.appendChild(p); p.addEventListener('click', onPill); }
    const fxOn = !!fx, mOn = MUS.on, nm = cur.name.split(/[(،]| و /)[0].trim();
    p.innerHTML = (hasFx ? `<button type="button" data-ssn="fx" aria-pressed="${fxOn}" aria-label="${fxOn ? 'توقف' : 'نمایش'} ${esc(fxName(cur.fx.type))}" title="${fxOn ? 'توقف' : 'نمایش'} ${esc(fxName(cur.fx.type))}">${I.fx}</button>` : '')
      + (hasSnd ? `<button type="button" data-ssn="snd" aria-pressed="${mOn}" aria-label="${mOn ? 'قطع موسیقی' : 'پخش موسیقی ' + esc(nm)}" title="${mOn ? 'قطع موسیقی' : 'پخش موسیقی ' + esc(nm)}">${I.music}${mOn ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</button>` : '')
      + (hasSnd && onHomeNow && !mOn && prefOf('snd') === undefined && !prefOf('seen') ? `<span class="ssn-tip" role="status">موسیقی ${esc(nm)} را بشنوید</span>` : '');
    if (p.querySelector('.ssn-tip')) { pref('seen', true); setTimeout(() => { const t = p.querySelector('.ssn-tip'); if (t) t.classList.add('out'); }, 5200); }
  }
  function onPill(e) {
    const b = e.target.closest('[data-ssn]'); if (!b) return;
    if (b.dataset.ssn === 'fx') { if (fx) { stopFx(); pref('fx', false); } else { pref('fx', true); startFx(); } paintPill(); }
    else if (MUS.on) sndStop(true); else sndPlay();
  }
  function prevChip() {
    if (!cur || !cur.preview) return;
    const d = document.createElement('div'); d.className = 'ssn-prev'; d.innerHTML = `پیش‌نمایش تم «${esc(cur.name)}» <a href="${location.pathname}">بستن</a>`; document.body.appendChild(d);
  }
  function init() {
    cur = pick();
    if (!cur) return;
    const root = document.documentElement;
    root.style.setProperty('--ssn', cur.color); root.style.setProperty('--ssn-ink', inkOn(cur.color)); root.style.setProperty('--ssn-tx', textOn(cur.color));
    root.classList.add('ssn-on'); root.dataset.ssn = cur.id;
    if (cur.kind === 'mourn') { root.classList.add('ssn-mourn'); if (cur.ribbon !== false) { const r = document.createElement('span'); r.className = 'ssn-ribbon'; r.title = 'ایام سوگواری'; r.innerHTML = I.ribbon; document.body.appendChild(r); } }
    strip(); prevChip();
    /* «with the visitor's first click»: browsers allow sound only after a tap or click on the page */
    if (cur.snd && cur.snd.auto && sndCfg(cur) && prefOf('snd') !== false && !isPv() && cur.kind !== 'mourn') {
      const go = (e) => { if (e.target.closest && e.target.closest('#ssn-pill')) return; removeEventListener('pointerdown', go, true); if (!MUS.on) sndPlay(); };
      addEventListener('pointerdown', go, true);
    }
  }
  /* after each page of the store: the box and the effects only on the homepage */
  function after(h) {
    if (!cur) return;
    onHomeNow = document.body.classList.contains('is-home');
    if (onHomeNow && !document.querySelector('#view .ssn-box')) {
      const html = boxHTML(cur);
      if (html) { const a = document.getElementById('mhero') || document.querySelector('#view [data-blk="rate"]') || document.getElementById('hero'); if (a) a.insertAdjacentHTML('afterend', phoneW() || !document.querySelector('#view [data-blk="rate"]') ? html : `<div class="wrap ssn-bw">${html}</div>`); }
    }
    if (onHomeNow && !fx) startFx(); else if (!onHomeNow && fx) stopFx();
    paintPill();
  }
  /* the discount on now, for data.js: undefined = the panel's own «ردیف تخفیف»; null = no discount (mourning);
     else the occasion's discount, ending with the theme's last day */
  let campC;
  function campNow() {
    if (campC !== undefined) return campC.v;
    let v; const t = cur;
    if (t && t.kind === 'mourn') v = t.nodisc !== false ? null : undefined;
    else if (t && t.disc && t.disc.on && (t.disc.items || []).length) {
      const x = next(t), w = x && x.w;
      if (w) { const ge = d2g(w.e), gs = d2g(w.s), z = (n) => String(n).padStart(2, '0'); v = { on: true, ssn: t.id, title: t.disc.title || t.name, sub: t.disc.sub || '', pct: +t.disc.pct || 0, items: t.disc.items.map((i) => ({ id: +i.id, pct: i.pct === '' || i.pct == null ? '' : +i.pct })), start: `${gs[0]}-${z(gs[1])}-${z(gs[2])}T00:00:00+03:30`, end: `${ge[0]}-${z(ge[1])}-${z(ge[2])}T23:59:00+03:30` }; if (t.preview) v.start = ''; }
    }
    campC = { v }; return v;
  }
  /* the occasion's own pieces for the home row and #ssn: its discounted ones first, then the ones at their usual price;
     null when the theme on now has none (the home row is then the discount row as before) */
  let featC;
  function featNow() {
    if (featC !== undefined) return featC;
    const t = cur, f = t && t.kind !== 'mourn' && t.feat, fi = f ? (f.items || []).map(Number).filter(Boolean) : [];
    if (!fi.length) return (featC = null);
    const c = campNow(), mine = c && c.ssn === t.id ? c : null, ids = [];
    (mine ? mine.items.map((x) => +x.id) : []).concat(fi).forEach((id) => { if (!ids.includes(id)) ids.push(id); });
    return (featC = { ssn: t.id, title: f.title || 'ویژه‌ی ' + t.name, sub: f.sub || (mine ? mine.sub : ''), ids, disc: !!mine, end: mine ? mine.end : '' });
  }
  if (typeof document !== 'undefined' && document.getElementById('view')) init();

  return { DEF, MN, FXS, STYLES, ARTS, fxName, load, fill, clone, pick, isOn, next, nextIn, when, rule, range, wins, evOf, campNow, featNow, todayN, j2d, d2j, g2d, d2g, hOf, inkOn, textOn, FX, MUS, sndCfg, art, boxHTML,
    get cur() { return cur; }, slides, after };
})();

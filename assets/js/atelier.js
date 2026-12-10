/* Rasta atelier («آتلیه‌ی رستا»): the customer builds the piece — stone and stone colour, gold colour, chain — and designs a
   written pendant with a Persian or English font, alone or on a plate.
   Shared by the store (index.html) and the panel (admin.html); loaded right after data.js.
   Real photographs only: a stone or the gold is recoloured inside the product's own photo, a chain is cut out of a real
   chain photo and hung on the pendant cut out of its photo, pearls come from a photographed pearl. Only the written pendant,
   which does not exist until it is made, is drawn — from its true size in millimetres, the way the workshop will cut it.
   Settings live in localStorage «rasta2-atl»; in the final store they come from the server. */
const ATL = (() => {
  const KEY = 'rasta2-atl';
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- catalogue: fonts, shapes, stones, chains ---------- */
  /* ref: the letter whose height is «letter height» (alef or capital H); thick: line added so hairlines can be cut (mm) */
  const FONTS = [
    { k: 'nastaliq', n: 'نستعلیق', fam: 'Noto Nastaliq Urdu', file: 'nastaliq', fa: 1, ref: 'ا', thick: 0.32, sample: 'مهسا', w: 700, hk: 1.45 },
    { k: 'lalezar', n: 'لاله‌زار', fam: 'Lalezar', file: 'lalezar', fa: 1, ref: 'ا', thick: 0.1, sample: 'آرمان' },
    { k: 'ruqaa', n: 'رقعه', fam: 'Aref Ruqaa', file: 'ruqaa', fa: 1, ref: 'ا', thick: 0.26, sample: 'نیلوفر', w: 700 },
    { k: 'naskh', n: 'نسخ', fam: 'Amiri', file: 'amiri', fa: 1, ref: 'ا', thick: 0.24, sample: 'رها', w: 700 },
    { k: 'kufi', n: 'کوفی', fam: 'Reem Kufi', file: 'reemkufi', fa: 1, ref: 'ا', thick: 0.12, sample: 'پارسا', w: 600 },
    { k: 'katibeh', n: 'کتیبه', fam: 'Katibeh', file: 'katibeh', fa: 1, ref: 'ا', thick: 0.12, sample: 'کیان' },
    { k: 'parastoo', n: 'پرستو', fam: 'Parastoo', file: 'parastoo', fa: 1, ref: 'ا', thick: 0.18, sample: 'شیدا', w: 700 },
    { k: 'gulzar', n: 'نستعلیق گلزار', fam: 'Gulzar', file: 'gulzar', fa: 1, ref: 'ا', thick: 0.3, sample: 'ترانه', off: 1, hk: 1.45 },
    { k: 'greatvibes', n: 'Great Vibes', fam: 'Great Vibes', file: 'great-vibes', fa: 0, ref: 'H', thick: 0.34, sample: 'Sara' },
    { k: 'alexbrush', n: 'Alex Brush', fam: 'Alex Brush', file: 'alex-brush', fa: 0, ref: 'H', thick: 0.32, sample: 'Nika' },
    { k: 'allura', n: 'Allura', fam: 'Allura', file: 'allura', fa: 0, ref: 'H', thick: 0.34, sample: 'Ava' },
    { k: 'parisienne', n: 'Parisienne', fam: 'Parisienne', file: 'parisienne', fa: 0, ref: 'H', thick: 0.3, sample: 'Lili' },
    { k: 'pinyon', n: 'Pinyon Script', fam: 'Pinyon Script', file: 'pinyon-script', fa: 0, ref: 'H', thick: 0.34, sample: 'Mina' },
    { k: 'dancing', n: 'Dancing Script', fam: 'Dancing Script', file: 'dancing-script', fa: 0, ref: 'H', thick: 0.14, sample: 'Dena', w: 700 },
    { k: 'italianno', n: 'Italianno', fam: 'Italianno', file: 'italianno', fa: 0, ref: 'H', thick: 0.34, sample: 'Roya', off: 1 },
    { k: 'cinzel', n: 'Cinzel', fam: 'Cinzel', file: 'cinzel', fa: 0, ref: 'H', thick: 0.1, sample: 'NOOR', w: 600 },
    { k: 'playfair', n: 'Playfair', fam: 'Playfair Display', file: 'playfair-italic', fa: 0, ref: 'H', thick: 0.12, sample: 'Arya', w: 700 }
  ];
  /* shapes for «on a plate»; side: chain rings left and right instead of one bail on top */
  const SHAPES = [
    { k: 'circle', n: 'دایره', w: 18, h: 18 }, { k: 'oval', n: 'بیضی', w: 15, h: 20 }, { k: 'square', n: 'مربع', w: 16, h: 16 },
    { k: 'heart', n: 'قلب', w: 19, h: 17 }, { k: 'hexagon', n: 'شش‌ضلعی', w: 18, h: 18 }, { k: 'drop', n: 'اشک', w: 14, h: 20 },
    { k: 'bar', n: 'مستطیل افقی', w: 32, h: 8, side: 1 }, { k: 'tag', n: 'پلاک عمودی', w: 10, h: 26 }
  ];
  const SHAPE_SVG = {
    circle: '<circle cx="12" cy="12" r="8"/>', oval: '<ellipse cx="12" cy="12" rx="6.5" ry="8.5"/>', square: '<rect x="4.5" y="4.5" width="15" height="15" rx="2"/>',
    heart: '<path d="M12 19.5s-7.5-4.6-7.5-10A4 4 0 0 1 12 7.2a4 4 0 0 1 7.5 2.3c0 5.4-7.5 10-7.5 10z"/>', hexagon: '<path d="M12 3.5 19.4 7.8v8.4L12 20.5 4.6 16.2V7.8z"/>',
    drop: '<path d="M12 3.5c2 3.2 6.5 7 6.5 10.5a6.5 6.5 0 0 1-13 0C5.5 10.5 10 6.7 12 3.5z"/>', bar: '<rect x="2.5" y="9" width="19" height="6" rx="1.6"/>', tag: '<rect x="8" y="2.5" width="8" height="19" rx="2"/>'
  };
  const shapeSvg = (k) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">${SHAPE_SVG[k] || SHAPE_SVG.circle}</svg>`;
  const METAL_F0 = { zard: [1.0, 0.66, 0.25], sefid: [0.86, 0.87, 0.89], roz: [1.0, 0.56, 0.42] };
  const DENSITY = { zard: 15.6, sefid: 15.9, roz: 15.2 }; /* 18k, g/cm³ */

  /* stones: «clear» stones are recoloured from the photographed diamonds; opaque ones need their own photo */
  const STONES_DEF = [
    { k: 'brilliant', n: 'برلیان', clear: 1, colors: [{ k: 'white', n: 'بی‌رنگ', c: '', on: 1 }] },
    { k: 'atomi', n: 'نگین اتمی', clear: 1, colors: [{ k: 'white', n: 'سفید', c: '', on: 1 }, { k: 'pink', n: 'صورتی', c: '#F06A9B', on: 1 }, { k: 'blue', n: 'آبی', c: '#2F6FE0', on: 1 }, { k: 'green', n: 'سبز', c: '#1FA35B', on: 1 }, { k: 'red', n: 'قرمز', c: '#D3132C', on: 1 }, { k: 'violet', n: 'بنفش', c: '#8A3FD1', on: 1 }, { k: 'champ', n: 'شامپاینی', c: '#D9A25B', on: 1 }] },
    { k: 'ruby', n: 'یاقوت سرخ', clear: 1, colors: [{ k: 'red', n: 'سرخ', c: '#B0102A', on: 1 }] },
    { k: 'sapphire', n: 'یاقوت کبود', clear: 1, colors: [{ k: 'blue', n: 'آبی', c: '#173FA8', on: 1 }, { k: 'pink', n: 'صورتی', c: '#E0558C', on: 1 }] },
    { k: 'emerald', n: 'زمرد', clear: 1, colors: [{ k: 'green', n: 'سبز', c: '#0E8A4E', on: 1 }] },
    { k: 'amethyst', n: 'آمتیست', clear: 1, colors: [{ k: 'violet', n: 'بنفش', c: '#7B3FB8', on: 1 }] },
    { k: 'turquoise', n: 'فیروزه', clear: 0, colors: [{ k: 'blue', n: 'فیروزه‌ای', c: '#3CB4B2', on: 1 }] }
  ];
  /* chains: cut out of real chain photos (pr/<id>), anchor = where the pendant hangs; pearls from the photographed pearl */
  const CHAINS_DEF = [
    { k: 'cable', n: 'زنجیر کابلی ظریف', kind: 'photo', src: 'pr/30', on: 1, gpc: 0.045, metal: 'zard',
      poly: [[0.25, 0.0], [0.77, 0.0], [0.552, 0.748], [0.472, 0.748]], anchor: [0.512, 0.757] },
    { k: 'link', n: 'زنجیر حلقه‌ای درشت', kind: 'photo', src: 'pr/21', on: 1, gpc: 0.62, metal: 'zard',
      poly: [[0.02, 0.0], [0.98, 0.0], [0.98, 0.99], [0.02, 0.99]], anchor: [0.502, 0.848] },
    { k: 'pearl', n: 'رشته‌ی مروارید', kind: 'pearl', src: 'pr/22', on: 1, gpc: 0, metal: '', pearl: [0.504, 0.834, 0.0265], path: 'cable', d: 4.6, spread: 1.3 }
  ];
  const PLATE_DEF = {
    on: true, fonts: FONTS.map((f) => ({ k: f.k, on: !f.off, n: f.n })), shapes: SHAPES.map((s) => ({ k: s.k, on: true, n: s.n })),
    heights: [8, 10, 12], hDef: 10, thick: 0.8, maxFa: 10, maxEn: 12, metals: ['zard', 'sefid', 'roz'], karat: 18,
    chains: [{ k: 'cable', len: [40, 45, 50], on: 1 }, { k: 'cableB', len: [40, 45, 50], on: 1 }, { k: 'none', on: 1 }],
    oj: { t: 'pct', v: 22 }, minW: 1.2, days: 7, styles: { cut: 1, plate: 1 }, modes: { engrave: 1, raised: 1 }
  };
  const PAGE_DEF = { title: 'آتلیه‌ی رستا', kick: 'به سلیقه‌ی خودتان', txt: 'نگین، رنگ طلا و زنجیر قطعه را خودتان انتخاب کنید، یا پلاکی با نوشته‌ی دلخواهتان طراحی کنید. رستا همان را در کارگاه می‌سازد.', img: 'pr/23m', pos: 'center 40%' };

  /* demo items: the knot ring with diamonds (pr/3) and the open heart pendant (pr/29); regions marked on their photos */
  const ITEMS_DEF = {
    3: { on: 1, stone: { region: [[[0.346, 0.431], [0.366, 0.421], [0.432, 0.468], [0.418, 0.502], [0.39, 0.497], [0.33, 0.456]], [[0.445, 0.452], [0.472, 0.428], [0.54, 0.424], [0.587, 0.428], [0.603, 0.455], [0.588, 0.52], [0.562, 0.56], [0.5, 0.577], [0.455, 0.576], [0.43, 0.55], [0.426, 0.5]], [[0.575, 0.522], [0.6, 0.508], [0.626, 0.506], [0.687, 0.543], [0.676, 0.571], [0.645, 0.572], [0.588, 0.556]]],
      opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }, { s: 'atomi', c: 'white', add: -6400000 }, { s: 'atomi', c: 'pink', add: -6400000 }, { s: 'atomi', c: 'blue', add: -6400000 }, { s: 'atomi', c: 'green', add: -6400000 }, { s: 'ruby', c: 'red', add: 4200000 }, { s: 'sapphire', c: 'blue', add: 3600000 }, { s: 'emerald', c: 'green', add: 5100000 }] }, metal: { recolor: 1 } },
    29: { on: 1, chain: { cut: [[0.355, 0.685], [0.44, 0.662], [0.478, 0.626], [0.494, 0.617], [0.536, 0.617], [0.568, 0.62], [0.632, 0.645], [0.634, 0.885], [0.355, 0.885]], bail: [0.511, 0.621], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'cable', add: 0, dw: 0 }, { k: 'link', add: 0, dw: 13.6 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } }
  };
  const DEF = { v: 1, on: true, page: PAGE_DEF, stones: STONES_DEF, chains: CHAINS_DEF, plate: PLATE_DEF, items: ITEMS_DEF };
  /* the two atelier pages get banners like every other page (panel → بنرها) */
  if (typeof CATDEF === 'object') {
    CATDEF.atelier = CATDEF.atelier || [PAGE_DEF.img, PAGE_DEF.pos, PAGE_DEF.txt];
    CATDEF.plate = CATDEF.plate || ['pr/32m', 'center 45%', 'نوشته‌ی فارسی یا انگلیسی با فونت دلخواه؛ تنها، یا روی پلاکی به شکل دایره، قلب، مربع و… . پیش‌نمایش به اندازه‌ی واقعی است و رستا همان را در کارگاه می‌سازد.'];
  }
  if (typeof BANPAGES === 'object' && Array.isArray(BANPAGES) && !BANPAGES.some((x) => x[0] === 'atelier')) BANPAGES.push(['atelier', 'آتلیه', '#atelier', '']);

  function load() {
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    const d = clone(DEF);
    if (!o || o.v !== 1) return d;
    const r = Object.assign(d, o);
    r.page = Object.assign(clone(PAGE_DEF), o.page || {});
    r.plate = Object.assign(clone(PLATE_DEF), o.plate || {});
    ['styles', 'modes', 'oj'].forEach((k) => { r.plate[k] = Object.assign(clone(PLATE_DEF[k]), (o.plate || {})[k] || {}); });
    /* fonts and shapes added in a later version appear in an older saved list too */
    FONTS.forEach((f) => { if (!r.plate.fonts.some((x) => x.k === f.k)) r.plate.fonts.push({ k: f.k, on: !f.off, n: f.n }); });
    SHAPES.forEach((s) => { if (!r.plate.shapes.some((x) => x.k === s.k)) r.plate.shapes.push({ k: s.k, on: true, n: s.n }); });
    return r;
  }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch (e) { return false; } }
  let C = load();

  const fontOf = (k) => FONTS.find((f) => f.k === k);
  const shapeOf = (k) => SHAPES.find((s) => s.k === k);
  const stoneOf = (k, c) => (c || C).stones.find((s) => s.k === k);
  const chainOf = (k, c) => (c || C).chains.find((s) => s.k === k);
  const colorOf = (s, ck) => (s ? s.colors.find((x) => x.k === ck) : null);
  const itemOf = (id, c) => { const it = ((c || C).items || {})[id]; return it && it.on ? it : null; };
  const isFa = (t) => /[؀-ۿ]/.test(t || '');

  /* ---------- fonts: loaded only when the designer opens ---------- */
  const fontLoads = {};
  function loadFont(k) {
    const f = fontOf(k); if (!f) return Promise.resolve(false);
    if (fontLoads[k]) return fontLoads[k];
    const base = (typeof ATL_BASE === 'string' ? ATL_BASE : '') + 'assets/fonts/atl/';
    fontLoads[k] = (async () => {
      try { const ff = new FontFace('atl-' + f.k, `url(${base}${f.file}.woff2) format("woff2")`, { weight: String(f.w || 400), display: 'swap' }); await ff.load(); document.fonts.add(ff); return true; } catch (e) { return false; }
    })();
    return fontLoads[k];
  }
  const fontCss = (f, px) => `${f.w || 400} ${px}px "atl-${f.k}"`;

  /* ---------- pixel helpers ---------- */
  const INF = 1e20;
  function edt1(f, n, d, v, z) { /* Felzenszwalb & Huttenlocher squared distance, 1D */
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const dq = q - v[k]; d[q] = dq * dq + f[v[k]]; }
  }
  /* distance (px) from each pixel to the nearest «source» pixel (src[i] = 1) */
  function edt(src, w, h) {
    const g = new Float32Array(w * h), n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let i = 0; i < w * h; i++) g[i] = src[i] ? 0 : INF;
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; edt1(f, h, d, v, z); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
    for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) f[x] = g[o + x]; edt1(f, w, d, v, z); for (let x = 0; x < w; x++) g[o + x] = Math.sqrt(d[x]); }
    return g;
  }
  function blur(a, w, h, r, passes = 3) { /* box blur ×3 ≈ gaussian */
    r = Math.max(1, Math.round(r)); let s = a, t = new Float32Array(w * h);
    const out = new Float32Array(w * h);
    for (let p = 0; p < passes; p++) {
      for (let y = 0; y < h; y++) { const o = y * w; let acc = 0; for (let x = -r; x <= r; x++) acc += s[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[o + x] = acc / (2 * r + 1); acc += s[o + Math.min(w - 1, x + r + 1)] - s[o + Math.max(0, x - r)]; } }
      for (let x = 0; x < w; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = acc / (2 * r + 1); acc += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
      s = out.slice();
    }
    return s;
  }
  function components(m, w, h, minA) { /* 8-connected parts of a binary mask */
    const lab = new Int32Array(w * h), comps = [], st = new Int32Array(w * h); let id = 0;
    for (let i = 0; i < w * h; i++) {
      if (!m[i] || lab[i]) continue;
      id++; let sp = 0, area = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; st[sp++] = i; lab[i] = id;
      while (sp) {
        const j = st[--sp], x = j % w, y = (j / w) | 0; area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const k = yy * w + xx; if (m[k] && !lab[k]) { lab[k] = id; st[sp++] = k; } }
      }
      comps.push({ id, area, x0, y0, x1, y1 });
    }
    return { lab, comps: comps.filter((c) => c.area >= (minA || 1)).sort((a, b) => b.area - a.area) };
  }
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) LIN[i] = lin(i);
  const srgbF = (x) => { x = Math.min(1, Math.max(0, x)); return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; };
  const srgb = (x) => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); };
  const hex2lin = (hx) => { const m = /^#?([0-9a-f]{6})$/i.exec(hx || ''); if (!m) return null; const n = parseInt(m[1], 16); return [LIN[(n >> 16) & 255], LIN[(n >> 8) & 255], LIN[n & 255]]; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2 = (c) => c.getContext('2d', { willReadFrequently: true });

  /* studio light as it reflects in polished gold on a white table: a white tent around, a bright card in front with a
     darker lens area, a big soft box top left, a strip on the right and two black flags that give the dark lines */
  function env(rx, ry, rz) {
    const up = -ry;
    let e = 0.62 + 0.3 * Math.max(0, up) + 0.18 * Math.max(0, -up);
    const front = sstep(0.78, 0.97, rz);
    e = e * (1 - front) + front * (0.78 + 0.42 * Math.max(-0.4, up + rx * -0.25));
    e *= 1 - 0.55 * sstep(0.975, 0.999, rz) * sstep(-0.05, 0.05, -up);              /* the lens */
    const k1 = -0.5 * rx + 0.6 * up + 0.62 * rz; e += 1.7 * sstep(0.8, 0.93, k1);     /* key soft box, top left */
    const k2 = 0.88 * rx - 0.05 * up + 0.47 * rz; e += 0.9 * sstep(0.86, 0.95, k2) * (1 - sstep(0.4, 0.65, Math.abs(up)));
    const f1 = -0.82 * rx - 0.3 * up + 0.48 * rz; e *= 1 - 0.8 * sstep(0.84, 0.92, f1); /* flag, bottom left */
    const f2 = 0.7 * rx + 0.62 * up + 0.35 * rz; e *= 1 - 0.7 * sstep(0.86, 0.93, f2);  /* flag, top right */
    return e;
  }

  /* ---------- the written pendant ---------- */
  /* o: { text, text2, font, style: 'cut'|'plate', shape, mode: 'engrave'|'raised', metal, hmm (letter height), size: scale of the plate,
          chain: 'cable'|'cableB'|'none', px (canvas side) }  →  draws on cv, returns size, weight and notes */
  const refCache = {};
  function refRatio(f) {
    if (refCache[f.k]) return refCache[f.k];
    const c = mk(10, 10).getContext('2d'); c.font = fontCss(f, 200); const m = c.measureText(f.ref);
    const r = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 200 || 0.7;
    if (document.fonts.check(fontCss(f, 20))) refCache[f.k] = r;
    return r;
  }
  function drawCapsule(ctx, ax, ay, bx, by, wd) { ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.restore(); }
  function shapePath(ctx, k, cx, cy, w, h) {
    ctx.beginPath();
    if (k === 'circle' || k === 'oval') ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    else if (k === 'square' || k === 'bar' || k === 'tag') { const r = Math.min(w, h) * (k === 'square' ? 0.12 : 0.22); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, r); }
    else if (k === 'hexagon') { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; ctx.lineTo(cx + (w / 2) * Math.cos(a), cy + (h / 2) * Math.sin(a)); } ctx.closePath(); }
    else if (k === 'heart') { const x = cx - w / 2, y = cy - h / 2; ctx.moveTo(cx, y + h * 0.27); ctx.bezierCurveTo(cx, y + h * 0.02, x, y - h * 0.02, x, y + h * 0.3); ctx.bezierCurveTo(x, y + h * 0.58, cx - w * 0.18, y + h * 0.78, cx, y + h); ctx.bezierCurveTo(cx + w * 0.18, y + h * 0.78, x + w, y + h * 0.58, x + w, y + h * 0.3); ctx.bezierCurveTo(x + w, y - h * 0.02, cx, y + h * 0.02, cx, y + h * 0.27); ctx.closePath(); }
    else if (k === 'drop') { const y = cy - h / 2; ctx.moveTo(cx, y); ctx.bezierCurveTo(cx + w * 0.18, y + h * 0.28, cx + w / 2, y + h * 0.45, cx + w / 2, y + h * 0.68); ctx.arc(cx, y + h * 0.68, w / 2, 0, Math.PI); ctx.bezierCurveTo(cx - w / 2, y + h * 0.45, cx - w * 0.18, y + h * 0.28, cx, y); ctx.closePath(); }
  }

  function renderPlate(cv, o) {
    const f = fontOf(o.font) || FONTS[0], plate = o.style === 'plate', sh = shapeOf(o.shape) || SHAPES[0], P = o.px || 900;
    const text = (o.text || '').trim() || f.sample, text2 = plate ? (o.text2 || '').trim() : '';
    const notes = [];
    /* 1. the piece in millimetres → frame; chain goes out of the top of the frame */
    const meas = mk(10, 10).getContext('2d'); const rr = refRatio(f);
    const unit = 100, fpx = unit / rr; meas.font = fontCss(f, fpx); meas.direction = isFa(text) ? 'rtl' : 'ltr';
    const tm = meas.measureText(text), inkW = Math.max(0.4, (tm.actualBoundingBoxLeft + tm.actualBoundingBoxRight) / unit);
    /* size: small / medium / large = about 26 / 32 / 38 mm wide, letters no taller than 9 / 11 / 13 mm, never wider than 45 mm */
    const SZ = { s: [26, 9, 0.85], m: [32, 11, 1], l: [38, 13, 1.18] }, [tw, mh, pk] = SZ[o.sizeK] || SZ.m;
    let hmm = +o.hmm || Math.min(mh * (f.hk || 1), tw / inkW);
    if (!plate && inkW * hmm > 45) { hmm = 45 / inkW; notes.push('نوشته بلند است؛ حروف کمی کوچک‌تر شدند تا پهنای پلاک از ۴۵ میلی‌متر بیشتر نشود.'); }
    if (!plate && hmm < 5.5) { hmm = 5.5; }
    const sz = plate ? (+o.size || pk) : 1;
    let pieceW, pieceH;
    if (!plate) { pieceW = (tm.actualBoundingBoxLeft + tm.actualBoundingBoxRight) / unit * hmm + 7; pieceH = (tm.actualBoundingBoxAscent + tm.actualBoundingBoxDescent) / unit * hmm; }
    else { pieceW = sh.w * sz; pieceH = sh.h * sz; }
    const frame = Math.max(plate ? 46 : 52, (sh.side || !plate ? pieceW : pieceH * 1.2) * 1.42);
    const s = P / frame; /* px per mm */
    const W = P, H = P;
    const cy0 = plate && !sh.side ? H * 0.58 : H * 0.6;
    /* 2. masks */
    const mc = mk(W, H), m = ctx2(mc); m.fillStyle = m.strokeStyle = '#fff'; m.lineJoin = 'round';
    const tc = mk(W, H), t = ctx2(tc); t.fillStyle = t.strokeStyle = '#fff'; t.lineJoin = 'round';
    let ends = null, bail = null, baseline = 0;
    const putText = (ctx, str, cx, cyBase, hpx, maxW) => {
      let px = (hpx / rr); ctx.font = fontCss(f, px); ctx.direction = isFa(str) ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      let mm = ctx.measureText(str), wd = mm.actualBoundingBoxLeft + mm.actualBoundingBoxRight;
      if (maxW && wd > maxW) { px *= maxW / wd; ctx.font = fontCss(f, px); mm = ctx.measureText(str); wd = mm.actualBoundingBoxLeft + mm.actualBoundingBoxRight; }
      /* centre the ink, not the advance box */
      const ox = (mm.actualBoundingBoxLeft - mm.actualBoundingBoxRight) / 2, oy = (mm.actualBoundingBoxAscent - mm.actualBoundingBoxDescent) / 2;
      return { px, x: cx + ox, y: cyBase + oy, mm };
    };
    if (!plate) {
      const p = putText(m, text, W / 2, cy0, hmm * s, (frame - 8) * s);
      baseline = p.y;
      m.fillText(text, p.x, p.y);
      const th = Math.max(0.1, f.thick) * s; m.lineWidth = th; m.strokeText(text, p.x, p.y);
    } else {
      const pw = sh.w * sz * s, ph = sh.h * sz * s, cx = W / 2, cy = cy0;
      shapePath(m, sh.k, cx, cy, pw, ph); m.fill();
      /* text area: the plate minus a margin; two lines share it */
      const inset = sh.k === 'heart' ? 0.56 : sh.k === 'drop' ? 0.58 : sh.k === 'hexagon' || sh.k === 'circle' ? 0.7 : 0.76;
      const aw = pw * inset, ah = ph * (sh.k === 'heart' ? 0.5 : sh.k === 'drop' ? 0.5 : 0.62), lines = text2 ? [text, text2] : [text];
      const two = lines.length === 2, lh = ah * (two ? 0.46 : 0.86);
      const ty = sh.k === 'heart' ? cy - ph * 0.06 : sh.k === 'drop' ? cy + ph * 0.12 : cy;
      lines.forEach((str, i) => {
        const yy = ty + (two ? (i ? 0.6 : -0.6) * lh : 0);
        const p = putText(t, str, cx, yy, lh * (isFa(str) ? 0.74 : 0.72), aw);
        t.fillText(str, p.x, p.y); t.lineWidth = Math.max(0.05, f.thick * 0.5) * s; t.strokeText(str, p.x, p.y);
      });
      if (sh.side) ends = [[cx - pw / 2, cy], [cx + pw / 2, cy]];
      else { const top = sh.k === 'heart' ? cy - ph * 0.5 + ph * 0.27 : cy - ph / 2; bail = [cx, top]; }
    }
    let A = m.getImageData(0, 0, W, H).data, mask = new Uint8Array(W * H), cov = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { cov[i] = A[i * 4 + 3] / 255; mask[i] = cov[i] > 0.5 ? 1 : 0; }
    /* 3. one piece of metal: dots and loose letters are moved onto the body or joined, as the workshop does */
    if (!plate) {
      let moved = false, bridged = false;
      for (let iter = 0; iter < 14; iter++) {
        const { lab, comps } = components(mask, W, H, Math.max(4, (0.12 * s) ** 2));
        if (comps.length <= 1) break;
        const main = comps[0], un = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) un[i] = lab[i] === main.id ? 1 : 0;
        const D = edt(un, W, H);
        const c = comps[1]; let best = INF, bi = -1;
        for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) { const i = y * W + x; if (lab[i] === c.id && D[i] < best) { best = D[i]; bi = i; } }
        if (bi < 0) break;
        const px = bi % W, py = (bi / W) | 0, rad = Math.ceil(best) + 2; let qx = px, qy = py, qd = INF;
        for (let y = Math.max(0, py - rad); y <= Math.min(H - 1, py + rad); y++) for (let x = Math.max(0, px - rad); x <= Math.min(W - 1, px + rad); x++) { if (!un[y * W + x]) continue; const dd = (x - px) ** 2 + (y - py) ** 2; if (dd < qd) { qd = dd; qx = x; qy = y; } }
        const gap = Math.sqrt(qd), small = c.area < main.area * 0.1;
        if (small && gap < 3.2 * s) {
          /* a dot or a small mark: slide it until it touches the letter (0.25 mm overlap) */
          const k = (gap + 0.25 * s) / Math.max(1, gap), dx = Math.round((qx - px) * k), dy = Math.round((qy - py) * k);
          const pick = []; for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) { const i = y * W + x; if (lab[i] === c.id) pick.push(i); }
          const cv2 = pick.map((i) => cov[i]); pick.forEach((i) => { mask[i] = 0; cov[i] = 0; });
          pick.forEach((i, j) => { const x = (i % W) + dx, y = ((i / W) | 0) + dy; if (x >= 0 && y >= 0 && x < W && y < H) { const n = y * W + x; mask[n] = 1; cov[n] = Math.max(cov[n], cv2[j]); } });
          moved = true;
        } else if (gap < 2.4 * s) {
          /* a near letter: a short bridge, as thick as a line of the letter */
          m.lineWidth = 0.75 * s; m.lineCap = 'round'; m.beginPath(); m.moveTo(px, py); m.lineTo(qx, qy); m.stroke(); bridged = true;
          A = m.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) { const a = A[i * 4 + 3] / 255; if (a > cov[i]) cov[i] = a; if (a > 0.5) mask[i] = 1; }
        } else {
          /* a separate word: a bar along the line of writing joins the two words */
          const yb = baseline - 0.45 * s, xa = Math.min(c.x1, main.x1) < Math.max(c.x0, main.x0) ? Math.min(c.x1, main.x1) - 0.6 * s : px, xb = Math.min(c.x1, main.x1) < Math.max(c.x0, main.x0) ? Math.max(c.x0, main.x0) + 0.6 * s : qx;
          m.lineWidth = 0.9 * s; m.lineCap = 'round'; m.beginPath(); m.moveTo(xa, yb); m.lineTo(xb, yb); m.stroke(); bridged = true;
          A = m.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) { const a = A[i * 4 + 3] / 255; if (a > cov[i]) cov[i] = a; if (a > 0.5) mask[i] = 1; }
        }
      }
      if (moved) notes.push('نقطه‌ها کمی جابه‌جا شدند تا به حرف بچسبند؛ یک‌تکه بودن پلاک لازم است.');
      if (bridged) notes.push('یک اتصال ظریف بین حروف اضافه شد تا پلاک یک‌تکه بماند.');
      /* the two ends: where the chain rings sit */
      let L = null, R = null;
      const band0 = Math.round(baseline - hmm * s * 0.85), band1 = Math.round(baseline + hmm * s * 0.15);
      for (let x = 0; x < W && !L; x++) { let sy = 0, n = 0; for (let y = Math.max(0, band0); y < Math.min(H, band1); y++) if (mask[y * W + x]) { sy += y; n++; } if (n) L = [x, sy / n]; }
      for (let x = W - 1; x >= 0 && !R; x--) { let sy = 0, n = 0; for (let y = Math.max(0, band0); y < Math.min(H, band1); y++) if (mask[y * W + x]) { sy += y; n++; } if (n) R = [x, sy / n]; }
      if (L && R) ends = [L, R];
    }
    /* 4. height (mm): rounded edge on the metal, engraved or raised writing on a plate */
    const T = +o.thick || 0.8, er = plate ? 0.45 : 0.3, Din = edt(Uint8Array.from(mask, (v) => 1 - v), W, H);
    const hgt = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { if (!mask[i]) continue; const d = Math.min(Din[i] / s, er); hgt[i] = T - er + Math.sqrt(Math.max(0, er * er - (er - d) * (er - d))); }
    let tmask = null;
    if (plate) {
      const TA = t.getImageData(0, 0, W, H).data; tmask = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) tmask[i] = TA[i * 4 + 3] > 127 && mask[i] && Din[i] > 0.6 * s ? 1 : 0;
      const Dt = edt(Uint8Array.from(tmask, (v) => 1 - v), W, H);
      if (o.rim) { for (let i = 0; i < W * H; i++) if (mask[i]) { const d = Din[i] / s; if (d > 0.5 && d < 1.3) hgt[i] += 0.22 * Math.sin(((d - 0.5) / 0.8) * Math.PI); } }
      for (let i = 0; i < W * H; i++) {
        if (!tmask[i]) continue; const d = Dt[i] / s;
        if (o.mode === 'raised') hgt[i] += 0.32 * Math.sqrt(Math.min(1, d / 0.16)); else hgt[i] -= 0.3 * Math.min(1, d / 0.13);
      }
    }
    /* rings (jump rings) and the chain, as round wire */
    const wire = (x0, y0, r0, tube, base) => {
      const rr2 = r0 + tube; for (let y = Math.max(0, Math.floor(y0 - rr2)); y <= Math.min(H - 1, Math.ceil(y0 + rr2)); y++) for (let x = Math.max(0, Math.floor(x0 - rr2)); x <= Math.min(W - 1, Math.ceil(x0 + rr2)); x++) {
        const d = Math.abs(Math.hypot(x - x0, y - y0) - r0); if (d >= tube) continue; const i = y * W + x, hh = base + Math.sqrt(tube * tube - d * d) / s; if (hh > hgt[i]) { hgt[i] = hh; mask[i] = 1; cov[i] = Math.max(cov[i], Math.min(1, tube - d)); }
      }
    };
    const seg = (ax, ay, bx, by, tube, base) => { /* a straight wire */
      const x0 = Math.floor(Math.min(ax, bx) - tube), x1 = Math.ceil(Math.max(ax, bx) + tube), y0 = Math.floor(Math.min(ay, by) - tube), y1 = Math.ceil(Math.max(ay, by) + tube), vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1;
      for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
        const tt = Math.min(1, Math.max(0, ((x - ax) * vx + (y - ay) * vy) / L2)), d = Math.hypot(x - ax - tt * vx, y - ay - tt * vy); if (d >= tube) continue;
        const i = y * W + x, hh = base + Math.sqrt(tube * tube - d * d) / s; if (hh > hgt[i]) { hgt[i] = hh; mask[i] = 1; cov[i] = Math.max(cov[i], Math.min(1, tube - d)); }
      }
    };
    const oval = (cx, cy, ang, a, b, tube, base) => { /* a flat oval link: two half-rings and two straight sides */
      const ca = Math.cos(ang), sa = Math.sin(ang), hl = Math.max(0, a - b);
      const ex = Math.abs(ca) * (a + tube) + Math.abs(sa) * (b + tube), ey = Math.abs(sa) * (a + tube) + Math.abs(ca) * (b + tube);
      for (let y = Math.max(0, Math.floor(cy - ey)); y <= Math.min(H - 1, Math.ceil(cy + ey)); y++) for (let x = Math.max(0, Math.floor(cx - ex)); x <= Math.min(W - 1, Math.ceil(cx + ex)); x++) {
        const u = (x - cx) * ca + (y - cy) * sa, v = -(x - cx) * sa + (y - cy) * ca, uu = Math.max(0, Math.abs(u) - hl), d = Math.abs(Math.hypot(uu, v) - b);
        if (d >= tube) continue; const i = y * W + x, hh = base + Math.sqrt(tube * tube - d * d) / s; if (hh > hgt[i]) { hgt[i] = hh; mask[i] = 1; cov[i] = Math.max(cov[i], Math.min(1, tube - d)); }
      }
    };
    const ringR = 1.25 * s, ringT = 0.34 * s, chainOn = o.chain && o.chain !== 'none';
    const lw = o.chain === 'cableB' ? 0.3 : 0.19, ll = o.chain === 'cableB' ? 2.2 : 1.6; /* wire radius, link length (mm) */
    const chainFrom = (x0, y0, x1, y1, sag) => { /* links along a gentle curve, alternately flat and edge-on */
      const cxm = (x0 + x1) / 2 + sag[0], cym = (y0 + y1) / 2 + sag[1], pts = [];
      for (let k = 0; k <= 400; k++) { const q = k / 400, a = (1 - q) * (1 - q), b = 2 * q * (1 - q), c = q * q; pts.push([a * x0 + b * cxm + c * x1, a * y0 + b * cym + c * y1]); }
      const step = ll * 0.78 * s; let acc = 0, n = 0;
      for (let k = 1; k < pts.length; k++) {
        const [ax, ay] = pts[k - 1], [bx, by] = pts[k], dl = Math.hypot(bx - ax, by - ay); acc += dl;
        while (acc >= step) {
          acc -= step; const q = 1 - acc / dl, x = ax + (bx - ax) * q, y = ay + (by - ay) * q, ang = Math.atan2(by - ay, bx - ax);
          if (y < -ll * s || x < -ll * s || x > W + ll * s) return;
          if (n % 2 === 0) oval(x, y, ang, (ll / 2) * s, (ll * 0.3) * s, lw * s, 0.1);
          else { const hx = Math.cos(ang) * (ll / 2 - lw) * s, hy = Math.sin(ang) * (ll / 2 - lw) * s; seg(x - hx, y - hy, x + hx, y + hy, lw * s * 1.05, 0.28); }
          n++;
        }
      }
    };
    if (ends) {
      const [L, R] = ends, off = ringR + ringT * 0.2;
      const rl = [L[0] - off, L[1]], rr2 = [R[0] + off, R[1]];
      wire(rl[0], rl[1], ringR, ringT, 0.18); wire(rr2[0], rr2[1], ringR, ringT, 0.18);
      if (chainOn) { chainFrom(rl[0] - ringR, rl[1], -0.06 * W, -0.06 * H, [-0.02 * W, 0.16 * H]); chainFrom(rr2[0] + ringR, rr2[1], 1.06 * W, -0.06 * H, [0.02 * W, 0.16 * H]); }
    } else if (bail) {
      const bx = bail[0], by = bail[1] - ringR * 0.75;
      wire(bx, by, ringR * 1.05, ringT, 0.25);
      if (chainOn) { chainFrom(bx - ringR * 0.4, by - ringR, 0.12 * W, -0.06 * H, [-0.03 * W, 0.08 * H]); chainFrom(bx + ringR * 0.4, by - ringR, 0.88 * W, -0.06 * H, [0.03 * W, 0.08 * H]); }
    }
    /* 5. light: normal from the height, reflection of the studio in the metal (Schlick fresnel), soft occlusion */
    const F0 = METAL_F0[o.metal] || METAL_F0.zard, ao = blur(hgt, W, H, 0.5 * s, 2);
    const out = cv.getContext('2d'); cv.width = W; cv.height = H;
    const img = out.createImageData(W, H), px = img.data;
    /* soft shadow on a white table, light from the top left */
    const sh1 = blur(cov, W, H, 1.1 * s, 3), sh2 = blur(cov, W, H, 0.22 * s, 2), o1x = Math.round(0.55 * s), o1y = Math.round(1.0 * s), o2x = Math.round(0.08 * s), o2y = Math.round(0.18 * s);
    const inv = 1 / (2 / s), exp = o.exposure || 1.5, camZ = W * 1.6;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, j = i * 4;
      /* background: white paper with a faint fall-off */
      const vg = 1 - 0.035 * ((x / W - 0.5) ** 2 + (y / H - 0.45) ** 2) * 4;
      let s1 = 0, s2 = 0; const a1 = (y - o1y) * W + (x - o1x), a2 = (y - o2y) * W + (x - o2x);
      if (y - o1y >= 0 && x - o1x >= 0) s1 = sh1[a1]; if (y - o2y >= 0 && x - o2x >= 0) s2 = sh2[a2];
      const bgv = vg * (1 - 0.2 * s1 - 0.28 * s2);
      let r = bgv, g = bgv * 0.998, b = bgv * 0.994;
      const c = cov[i];
      if (c > 0.003) {
        const hx = (hgt[Math.min(W * H - 1, i + 1)] - hgt[Math.max(0, i - 1)]) * inv, hy = (hgt[Math.min(W * H - 1, i + W)] - hgt[Math.max(0, i - W)]) * inv;
        let nx = -hx, ny = -hy, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
        /* a camera at a finite distance: flat faces see a slightly different part of the studio across the piece */
        let vx = (W * 0.5 - x) / camZ, vy = (H * 0.42 - y) / camZ, vz = 1; const vl = Math.hypot(vx, vy, vz); vx /= vl; vy /= vl; vz /= vl;
        const nv = nx * vx + ny * vy + nz * vz, rx = 2 * nv * nx - vx, ry = 2 * nv * ny - vy, rz = 2 * nv * nz - vz, e = env(rx, ry, rz);
        const fr = Math.pow(1 - Math.max(0, nv), 5), occ = Math.min(1, Math.max(0.3, 1 - 3.2 * Math.max(0, ao[i] - hgt[i])));
        let mr = (F0[0] + (1 - F0[0]) * fr) * e * occ, mg = (F0[1] + (1 - F0[1]) * fr) * e * occ, mb = (F0[2] + (1 - F0[2]) * fr) * e * occ;
        mr = 1 - Math.exp(-mr * exp); mg = 1 - Math.exp(-mg * exp); mb = 1 - Math.exp(-mb * exp);
        mr = srgbF(mr); mg = srgbF(mg); mb = srgbF(mb);
        r = r * (1 - c) + mr * c; g = g * (1 - c) + mg * c; b = b * (1 - c) + mb * c;
        px[j] = Math.round(255 * Math.min(1, r)); px[j + 1] = Math.round(255 * Math.min(1, g)); px[j + 2] = Math.round(255 * Math.min(1, b)); px[j + 3] = 255;
        continue;
      }
      px[j] = Math.round(255 * r); px[j + 1] = Math.round(255 * g); px[j + 2] = Math.round(255 * b); px[j + 3] = 255;
    }
    out.putImageData(img, 0, 0);
    /* 6. weight from the true area: metal area × thickness × density (+ rings) */
    let area = 0; for (let i = 0; i < W * H; i++) if (mask[i] && hgt[i] >= (T - er) * 0.98 && !(hgt[i] < T * 0.5)) area += 1;
    let pieceA = 0; const D2 = Din; for (let i = 0; i < W * H; i++) if (D2[i] > 0) pieceA++;
    const mm2 = pieceA / (s * s), dens = (DENSITY[o.metal] || 15.6) / 1000;
    const wPiece = mm2 * T * dens * (plate && o.mode === 'engrave' ? 0.97 : 1) + (ends ? 2 : 1) * 0.06;
    let bb = { x0: W, y0: H, x1: 0, y1: 0 }; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Din[y * W + x] > 0) { if (x < bb.x0) bb.x0 = x; if (x > bb.x1) bb.x1 = x; if (y < bb.y0) bb.y0 = y; if (y > bb.y1) bb.y1 = y; }
    return { wMM: (bb.x1 - bb.x0) / s, hMM: (bb.y1 - bb.y0) / s, mm2, w: Math.round(wPiece * 100) / 100, notes, s, text };
  }

  /* ---------- real photographs ---------- */
  const imgCache = {};
  function loadImg(src) {
    if (!src) return Promise.reject(new Error('no image'));
    if (imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => { delete imgCache[src]; rej(new Error('img ' + src)); }; im.src = src; });
    return imgCache[src];
  }
  const URLOF = (k) => (typeof IMG === 'function' ? IMG(k) : k);
  function polyMask(W, H, polys, feather) {
    const c = mk(W, H), x = c.getContext('2d'); x.fillStyle = '#fff';
    (polys || []).forEach((pl) => { if (!pl || pl.length < 3) return; x.beginPath(); pl.forEach(([u, v], i) => (i ? x.lineTo(u * W, v * H) : x.moveTo(u * W, v * H))); x.closePath(); x.fill(); });
    if (feather) x.filter = 'none';
    const d = x.getImageData(0, 0, W, H).data, m = new Float32Array(W * H); for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] / 255;
    return feather ? blur(m, W, H, feather, 2) : m;
  }
  function draw(im, W, H) { const c = mk(W || im.naturalWidth || im.width, H || im.naturalHeight || im.height); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }
  /* the gold of a photo becomes white or rose gold (from yellow) or yellow (from rose); stones, pearls and the white paper stay */
  function recolorMetal(cv, from, to) {
    if (!to || to === from) return cv;
    const W = cv.width, H = cv.height, x = cv.getContext('2d'), id = x.getImageData(0, 0, W, H), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
      if (sat < 0.1) continue;
      let hue = 0; const dd = mx - mn || 1; if (mx === r) hue = ((g - b) / dd) % 6; else if (mx === g) hue = (b - r) / dd + 2; else hue = (r - g) / dd + 4; hue *= 60; if (hue < 0) hue += 360;
      const wgt = sstep(0.1, 0.24, sat) * (from === 'roz' ? sstep(-8, 4, hue) * (1 - sstep(44, 58, hue)) + (hue > 340 ? 1 : 0) : sstep(14, 24, hue) * (1 - sstep(62, 76, hue)));
      if (wgt <= 0) continue;
      let nr, ng, nb;
      if (to === 'sefid') { const L = 0.5 * (0.2126 * r + 0.7152 * g + 0.0722 * b) + 0.5 * mx * 0.96; nr = L * 0.985; ng = L * 0.99; nb = L * 1.0; }
      else {
        /* HSV hue swap keeping value; rose ≈ 15°, yellow ≈ 42° */
        const hT = to === 'roz' ? 14 : 41, sT = to === 'roz' ? sat * 0.62 : Math.min(1, sat * 1.45 + 0.08), v = mx, c2 = v * sT, h6 = hT / 60, xx = c2 * (1 - Math.abs((h6 % 2) - 1)), m2 = v - c2;
        let rr = 0, gg = 0, bb = 0; if (h6 < 1) { rr = c2; gg = xx; } else if (h6 < 2) { rr = xx; gg = c2; } else { gg = c2; bb = xx; }
        nr = rr + m2; ng = gg + m2; nb = bb + m2;
      }
      d[i] = r + (nr - r) * wgt; d[i + 1] = g + (ng - g) * wgt; d[i + 2] = b + (nb - b) * wgt;
    }
    x.putImageData(id, 0, 0); return cv;
  }
  /* stones: inside the marked area, the colourless facets (low saturation) take the new colour; sparkle stays white */
  /* how much each pixel is a colourless stone inside the marked area (0…1) */
  function stoneWeights(d, W, H, region) {
    const M = polyMask(W, H, region, 1.2), out = new Float32Array(W * H);
    /* the light edge where metal meets the white paper is not a stone */
    /* the paper is the white that reaches the edge of the photo; white facets inside the metal are stones */
    const isW = (p) => { const i = p * 4, mn = Math.min(d[i], d[i + 1], d[i + 2]), mx = Math.max(d[i], d[i + 1], d[i + 2]); return mn > 212 && mx - mn < 28; };
    const bgm = new Float32Array(W * H), st = new Int32Array(W * H); let sp = 0;
    const seed = (p) => { if (!bgm[p] && isW(p)) { bgm[p] = 1; st[sp++] = p; } };
    for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); } for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
    while (sp) { const p = st[--sp], x = p % W; if (x > 0) seed(p - 1); if (x < W - 1) seed(p + 1); if (p >= W) seed(p - W); if (p < W * (H - 1)) seed(p + W); }
    const near = blur(bgm, W, H, 2, 1);
    for (let i = 0, p = 0; p < W * H; i += 4, p++) {
      const a = M[p] * (1 - sstep(0.02, 0.12, near[p])); if (a <= 0.01) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
      out[p] = (1 - sstep(0.16, 0.32, sat)) * a * sstep(40, 90, mx);
    }
    return out;
  }
  function recolorStones(cv, region, hex, depth) {
    const T = hex2lin(hex); if (!T) return cv;
    const W = cv.width, H = cv.height, x = cv.getContext('2d', { willReadFrequently: true }), id = x.getImageData(0, 0, W, H), d = id.data, k = depth || 1, SW = stoneWeights(d, W, H, region);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      const wS = SW[p]; if (wS <= 0.01) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const L = 0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b];
      /* dark facets → deep colour, mid → colour, brightest glints → white */
      const sp = sstep(0.62, 0.95, L), base = Math.min(1, Math.pow(L, 0.85) * 1.55 * k);
      const cr = T[0] * base * (1 - sp) + L * sp, cg = T[1] * base * (1 - sp) + L * sp, cb = T[2] * base * (1 - sp) + L * sp;
      d[i] = r + (srgb(cr) - r) * wS; d[i + 1] = g + (srgb(cg) - g) * wS; d[i + 2] = b + (srgb(cb) - b) * wS;
    }
    x.putImageData(id, 0, 0); return cv;
  }
  /* cut a piece out of its white background (flood fill from outside the marked area, so white glints inside stay) */
  function cutout(cv, poly) {
    const W = cv.width, H = cv.height, x = cv.getContext('2d'), id = x.getImageData(0, 0, W, H), d = id.data, M = polyMask(W, H, [poly], 0);
    const bg = new Uint8Array(W * H), st = new Int32Array(W * H); let sp = 0;
    const isBg = (p) => { const i = p * 4, mn = Math.min(d[i], d[i + 1], d[i + 2]), mx = Math.max(d[i], d[i + 1], d[i + 2]); return mn > 214 && (mx - mn) < 26; };
    for (let p = 0; p < W * H; p++) if (M[p] < 0.5) { bg[p] = 1; }
    for (let p = 0; p < W * H; p++) if (bg[p]) { const xx = p % W, yy = (p / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = xx + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (!bg[q] && isBg(q)) { bg[q] = 1; st[sp++] = q; } } }
    while (sp) { const p = st[--sp], xx = p % W, yy = (p / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = xx + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (!bg[q] && isBg(q)) { bg[q] = 1; st[sp++] = q; } } }
    /* soft edge: pixels next to the background get alpha from how far they are from white */
    const al = new Float32Array(W * H); for (let p = 0; p < W * H; p++) al[p] = bg[p] ? 0 : 1;
    const sm = blur(al, W, H, 1, 1);
    for (let p = 0; p < W * H; p++) {
      const i = p * 4; if (bg[p]) { d[i + 3] = 0; continue; }
      if (sm[p] < 0.999) { const mn = Math.min(d[i], d[i + 1], d[i + 2]), wv = sstep(255, 175, mn); d[i + 3] = Math.round(255 * Math.min(1, Math.max(sm[p], wv))); }
    }
    x.putImageData(id, 0, 0); return cv;
  }
  /* the two strands of a chain photo: x of the chain on each row, left and right of the anchor */
  function strands(cv, anchor) {
    const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data, ay = Math.round(anchor[1] * H), ax = anchor[0] * W, L = [], R = [];
    for (let y = 0; y < ay; y += 2) {
      let sl = 0, nl = 0, sr = 0, nr = 0;
      for (let x = 0; x < W; x++) { const a = d[(y * W + x) * 4 + 3]; if (a < 120) continue; if (x < ax) { sl += x; nl++; } else { sr += x; nr++; } }
      if (nl) L.push([sl / nl, y]); if (nr) R.push([sr / nr, y]);
    }
    return { L, R };
  }
  /* pearls: one photographed pearl, cut round, laid along the strands of a real chain photo (light stays the same on each, as in a photo) */
  async function pearlStrand(W, H, ch, scale) {
    const im = await loadImg(URLOF(ch.src)), pc = draw(im), [u, v, r] = ch.pearl, R0 = r * pc.width;
    const pw = Math.ceil(R0 * 2), pcv = mk(pw, pw), px = pcv.getContext('2d');
    px.beginPath(); px.arc(pw / 2, pw / 2, R0 * 0.97, 0, Math.PI * 2); px.closePath(); px.clip(); px.drawImage(pc, u * pc.width - R0, v * pc.height - R0, pw, pw, 0, 0, pw, pw);
    const path = chainOf(ch.path) || CHAINS_DEF[0], pim = await loadImg(URLOF(path.src)), pcut = cutout(draw(pim), path.poly), st = strands(pcut, path.anchor);
    const out = mk(W, H), o = out.getContext('2d'), dia = Math.max(8, (ch.d || 6.5) * (W / 90) * (scale || 1));
    const place = (pts) => {
      const res = []; let acc = dia * 0.5; for (let k = pts.length - 1; k > 0; k--) { const [ax, ay] = pts[k], [bx, by] = pts[k - 1], dl = Math.hypot(bx - ax, by - ay); acc += dl; if (acc >= dia * 1.02) { acc = 0; res.push([bx, by]); } }
      return res;
    };
    const sx = W / pcut.width, sy = H / pcut.height, ax0 = path.anchor[0] * pcut.width, spr = ch.spread || 1.3;
    /* a pearl strand sits wider than a fine chain: open the V around the hanging point */
    const widen = (pts) => pts.map(([x, y]) => [ax0 + (x - ax0) * spr, y]);
    const seq = place(widen(st.L)).concat(place(widen(st.R)));
    seq.sort((a, b) => a[1] - b[1]);
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    seq.forEach(([x, y]) => { const k = 0.96 + rnd() * 0.08; o.save(); o.shadowColor = 'rgba(0,0,0,.16)'; o.shadowBlur = dia * 0.18; o.shadowOffsetX = dia * 0.05; o.shadowOffsetY = dia * 0.1; o.drawImage(pcv, x * sx - (dia * k) / 2, y * sy - (dia * k) / 2, dia * k, dia * k); o.restore(); });
    return { cv: out, anchor: path.anchor };
  }

  /* ---------- an item as the customer chose it ---------- */
  /* sel: { stone: index in it.stone.opts, chain: index in it.chain.opts, metal }  →  canvas of the real photo, worked on */
  async function renderItem(p, it, sel, W) {
    const base = await loadImg(URLOF(p.imgs ? p.imgs[0].src : p.img)), size = W || base.naturalWidth || 900;
    let cv = draw(base, size, size);
    const from = p.metal || 'zard';
    const so = it.stone && it.stone.opts[sel.stone || 0], co = it.chain && it.chain.opts[sel.chain || 0];
    /* a real photo of this exact choice wins */
    const own = (so && !so.def && so.img) || (co && !co.def && co.img);
    if (own) { cv = draw(await loadImg(URLOF(own)), size, size); return recolorMetal(cv, from, it.metal && it.metal.recolor ? sel.metal : from); }
    if (so && !so.def) { const st = stoneOf(so.s), col = colorOf(st, so.c); if (col && col.c) recolorStones(cv, it.stone.region, col.c, col.depth); }
    if (co && co.k !== 'orig') {
      const ch = chainOf(co.k);
      if (ch) {
        const pend = cutout(draw(base, size, size), it.chain.cut), out = mk(size, size), x = out.getContext('2d'), bx = it.chain.bail[0] * size, by = it.chain.bail[1] * size;
        x.fillStyle = '#fff'; x.fillRect(0, 0, size, size);
        if (ch.kind === 'pearl') {
          const ps = await pearlStrand(size, size, ch, it.chain.scale);
          const ax = ps.anchor[0] * size, ay = ps.anchor[1] * size; x.drawImage(ps.cv, bx - ax, by - ay);
        } else {
          const cim = await loadImg(URLOF(ch.src)); let cc = cutout(draw(cim, size, size), ch.poly);
          if (ch.metal && sel.metal && it.metal && it.metal.recolor) cc = recolorMetal(cc, ch.metal, sel.metal);
          const k = (it.chain.scale || 1) * (ch.scale || 1), ax = ch.anchor[0] * size * k, ay = ch.anchor[1] * size * k;
          x.drawImage(cc, bx - ax, by - ay, size * k, size * k);
        }
        x.drawImage(pend, 0, 0);
        cv = out;
      }
    }
    if (it.metal && it.metal.recolor && sel.metal && sel.metal !== from) recolorMetal(cv, from, sel.metal);
    return cv;
  }
  /* price of a chosen item: the product's own price formula on the weight with the chain change, plus stone/chain amounts */
  function itemPrice(p, it, sel, v) {
    const so = it.stone && it.stone.opts[sel.stone || 0], co = it.chain && it.chain.opts[sel.chain || 0];
    const dw = (+((co || {}).dw) || 0) + (+((so || {}).dw) || 0), add = (+((co || {}).add) || 0) + (+((so || {}).add) || 0);
    const vv = Object.assign({}, v || varsOf(p)[0]); vv.w = Math.max(0.1, (+vv.w || 0) + dw);
    const pc = priceCalc(p, vv);
    return { total: Math.max(0, pc.total + add), w: vv.w, k: vv.k, d: pc.d };
  }
  const isDefault = (it, sel, p) => !(sel.stone && it.stone && !it.stone.opts[sel.stone].def) && !(sel.chain && it.chain && !it.chain.opts[sel.chain].def) && (!sel.metal || sel.metal === p.metal);
  const optName = (it, kind, i) => {
    if (kind === 'stone') { const o = it.stone.opts[i]; const s = stoneOf(o.s), c = colorOf(s, o.c); return s ? s.n + (c && s.colors.length > 1 ? ' ' + c.n : '') : ''; }
    const o = it.chain.opts[i]; if (o.k === 'orig') return 'زنجیر خود قطعه'; const ch = chainOf(o.k); return ch ? ch.n : '';
  };
  /* written pendant price: weight from the design + chain by length, through the store's price formula */
  function platePrice(r, o, S) {
    const P = (S || C).plate, ch = o.chain && o.chain !== 'none' ? (o.chain === 'cableB' ? 0.075 : 0.045) * (+o.len || 45) : 0;
    const w = Math.max(+P.minW || 0, r.w) + ch;
    const pseudo = { id: -1, karat: +P.karat || 18, w, ojrat: P.oj.v, ojratT: P.oj.t, acc: 0 };
    const pc = priceCalc(pseudo, { k: +P.karat || 18, w, size: '' }, undefined, null, true);
    return { total: pc.total, w: Math.round(w * 100) / 100, piece: Math.round(Math.max(+P.minW || 0, r.w) * 10) / 10, chain: Math.round(ch * 10) / 10 };
  }

  return {
    KEY, DEF, FONTS, SHAPES, METAL_F0, get C() { return C; }, set C(v) { C = v; }, load, save, reload() { C = load(); return C; },
    shapeSvg, fontOf, shapeOf, stoneOf, chainOf, colorOf, itemOf, isFa, loadFont, fontCss,
    renderPlate, renderItem, itemPrice, platePrice, isDefault, optName,
    loadImg, draw, recolorMetal, recolorStones, stoneWeights, cutout, polyMask, pearlStrand, mk, URLOF, PAGE_DEF, PLATE_DEF, STONES_DEF, CHAINS_DEF
  };
})();
window.ATL = ATL;

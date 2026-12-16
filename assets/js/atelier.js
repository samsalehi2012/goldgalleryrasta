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
    { k: 'pearl', n: 'رشته‌ی مروارید', kind: 'pearl', src: 'pr/22', on: 1, gpc: 0.012, ppc: 218000, metal: '', pearl: [0.504, 0.834, 0.0265], path: 'cable', d: 4.6, spread: 1.3 }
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
    29: { on: 1, chain: { cut: [[0.355, 0.685], [0.44, 0.662], [0.478, 0.626], [0.494, 0.617], [0.536, 0.617], [0.568, 0.62], [0.632, 0.645], [0.634, 0.885], [0.355, 0.885]], bail: [0.511, 0.621], scale: 1, pw: 1.6,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'cable', add: 0, dw: 0 }, { k: 'link', add: 0, dw: 13.6 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    /* more pendants: their outline and where the chain passes, so the chain can change here and in the builder */
    30: { on: 1, chain: { cut: [[0.4422, 0.7622], [0.5711, 0.7622], [0.5711, 0.8778], [0.4422, 0.8778]], bail: [0.5122, 0.7644], scale: 1, pw: 0.6,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'link', add: 0, dw: 13.6 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    32: { on: 1, chain: { cut: [[0.4244, 0.7556], [0.5756, 0.7556], [0.5756, 0.8667], [0.4244, 0.8667]], bail: [0.4911, 0.7556], scale: 1, pw: 0.5,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'link', add: 0, dw: 13.6 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    /* one-by-one stones: a bezel solitaire (stone, colour and cut) and a band of sapphires and diamonds (each group on its own) */
    36: { on: 1, gems: { slots: [[0.495, 0.4994, 0.0367, 0.0367]], bz: 1.167, cutSlot: 0,
      groups: [{ n: 'نگین', slots: [0], src: 'clear', opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }, { s: 'atomi', c: 'white', add: -5200000 }, { s: 'atomi', c: 'pink', add: -5200000 }, { s: 'atomi', c: 'blue', add: -5200000 }, { s: 'atomi', c: 'champ', add: -5200000 }, { s: 'ruby', c: 'red', add: 2800000 }, { s: 'sapphire', c: 'blue', add: 2100000 }, { s: 'sapphire', c: 'pink', add: 2100000 }, { s: 'emerald', c: 'green', add: 3400000 }, { s: 'amethyst', c: 'violet', add: -3900000 }] }],
      cuts: [{ k: 'round', add: 0, def: 1 }, { k: 'oval', add: 0 }, { k: 'cushion', add: 0 }, { k: 'square', add: 0 }, { k: 'heart', add: 1500000 }, { k: 'pear', add: 0 }, { k: 'marquise', add: 800000 }] },
      metal: { recolor: 1, area: [[[0.2511, 0.5289], [0.2622, 0.5133], [0.2911, 0.4989], [0.3333, 0.4867], [0.3889, 0.4778], [0.4222, 0.4756], [0.4422, 0.4722], [0.4556, 0.4644], [0.4722, 0.4544], [0.4944, 0.4489], [0.5178, 0.4511], [0.5356, 0.4622], [0.5467, 0.4733], [0.5889, 0.48], [0.6444, 0.4889], [0.6889, 0.4978], [0.7222, 0.5089], [0.7422, 0.5222], [0.7444, 0.5378], [0.7333, 0.5467], [0.7111, 0.54], [0.6667, 0.5289], [0.6111, 0.5211], [0.5611, 0.5178], [0.5444, 0.5244], [0.5311, 0.5422], [0.5133, 0.5533], [0.4944, 0.5556], [0.4756, 0.5489], [0.4611, 0.5333], [0.45, 0.52], [0.4222, 0.52], [0.3667, 0.5222], [0.3222, 0.5289], [0.2867, 0.5422], [0.2644, 0.5511], [0.2533, 0.5444]]] } },
    37: { on: 1, gems: { slots: [[0.3094, 0.5028, 0.0233, 0.0344], [0.363, 0.5067, 0.0278, 0.0328], [0.4272, 0.5067, 0.0333, 0.0339], [0.5, 0.5072, 0.0317, 0.0344], [0.5717, 0.5089, 0.0339, 0.0339], [0.6344, 0.5067, 0.0272, 0.0328], [0.6894, 0.5067, 0.0233, 0.0339]], refl: [0.55, 0.625],
      groups: [{ n: '۴ نگین یکی در میان', slots: [0, 2, 4, 6], src: 'color', opts: [{ s: 'sapphire', c: 'blue', add: 0, def: 1 }, { s: 'ruby', c: 'red', add: 6400000 }, { s: 'emerald', c: 'green', add: 7800000 }, { s: 'sapphire', c: 'pink', add: 0 }, { s: 'amethyst', c: 'violet', add: -5600000 }, { s: 'brilliant', c: 'white', add: 9200000 }] },
        { n: '۳ نگین بین آن‌ها', slots: [1, 3, 5], src: 'clear', opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }, { s: 'atomi', c: 'white', add: -4800000 }, { s: 'sapphire', c: 'blue', add: -1500000 }, { s: 'ruby', c: 'red', add: 2600000 }, { s: 'emerald', c: 'green', add: 3500000 }] }] },
      metal: { recolor: 1, area: [[[0.2544, 0.4889], [0.2622, 0.4722], [0.28, 0.4644], [0.3333, 0.4611], [0.5, 0.46], [0.6667, 0.4611], [0.7222, 0.4644], [0.7378, 0.4722], [0.7456, 0.4911], [0.7444, 0.5222], [0.7356, 0.54], [0.7111, 0.5489], [0.6667, 0.5489], [0.5, 0.5489], [0.3333, 0.5489], [0.2833, 0.5489], [0.2644, 0.54], [0.2544, 0.52]]] } },
    /* more pieces: the scattered-stones bracelet, the knot necklaces (their small stones and the chain), the smile, link and bean
       necklaces (the chain: a bar takes the chain at both ends, «ends»; a bean or a link hangs from both its ends too; pearls follow
       the drape of the piece's own chain; a photographed chain is not offered on these yet: cut at the ends it shows) */
    12: { on: 1, gems: { slots: [[0.2167, 0.5822, 0.015, 0.0139], [0.7822, 0.5811, 0.015, 0.0133], [0.5011, 0.65, 0.015, 0.0133], [0.2033, 0.4189, 0.0122, 0.0067], [0.8011, 0.42, 0.0133, 0.0078]],
      groups: [{ n: 'نگین‌ها', slots: [0, 1, 2, 3, 4], src: 'clear', opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }, { s: 'ruby', c: 'red', add: 4200000 }, { s: 'sapphire', c: 'blue', add: 3600000 }, { s: 'emerald', c: 'green', add: 5100000 }, { s: 'amethyst', c: 'violet', add: -2000000 }, { s: 'sapphire', c: 'pink', add: 3600000 }] }] }, metal: { recolor: 1 } },
    23: { on: 1, stone: { region: [[[0.4804, 0.8078], [0.4867, 0.8033], [0.4989, 0.8022], [0.5089, 0.8018], [0.5178, 0.8067], [0.5289, 0.82], [0.5378, 0.8333], [0.5367, 0.8433], [0.5311, 0.8478], [0.5222, 0.8478], [0.5156, 0.8489], [0.5089, 0.8467], [0.5022, 0.84], [0.4956, 0.8311], [0.4878, 0.82], [0.4818, 0.8144]], [[0.5289, 0.8144], [0.5322, 0.8078], [0.5389, 0.8], [0.5467, 0.7956], [0.55, 0.8], [0.5478, 0.8067], [0.5422, 0.8133], [0.5344, 0.8189], [0.53, 0.8189]], [[0.4544, 0.8433], [0.4667, 0.8389], [0.48, 0.8356], [0.4889, 0.8367], [0.49, 0.8444], [0.4822, 0.85], [0.4689, 0.8533], [0.4589, 0.8544], [0.4544, 0.85]]],
      opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }, { s: 'atomi', c: 'white', add: -6400000 }, { s: 'atomi', c: 'pink', add: -6400000 }, { s: 'atomi', c: 'blue', add: -6400000 }, { s: 'atomi', c: 'green', add: -6400000 }, { s: 'ruby', c: 'red', add: 4200000 }, { s: 'sapphire', c: 'blue', add: 3600000 }, { s: 'emerald', c: 'green', add: 5100000 }] },
      chain: { cut: [[0.3967, 0.8067], [0.4444, 0.8033], [0.48, 0.8], [0.4944, 0.7956], [0.5333, 0.7933], [0.5511, 0.7889], [0.5689, 0.7956], [0.5667, 0.8044], [0.5956, 0.8078], [0.6022, 0.8122], [0.6011, 0.8267], [0.5556, 0.83], [0.5311, 0.8356], [0.5222, 0.8511], [0.5, 0.8511], [0.4778, 0.8489], [0.4556, 0.86], [0.4444, 0.8511], [0.4467, 0.8411], [0.4667, 0.8356], [0.4778, 0.8267], [0.4444, 0.8222], [0.3978, 0.82]], ends: [[0.3967, 0.8078], [0.6, 0.8111]], bail: [0.4983, 0.8094], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    24: { on: 1, stone: { region: [[[0.4819, 0.7889], [0.4889, 0.7856], [0.5, 0.7867], [0.5139, 0.7883], [0.5278, 0.7972], [0.5389, 0.8139], [0.5444, 0.8306], [0.5417, 0.8417], [0.5333, 0.8472], [0.5222, 0.8472], [0.5111, 0.8456], [0.5028, 0.8389], [0.4956, 0.8222], [0.4889, 0.8056], [0.4828, 0.7956]], [[0.5556, 0.8122], [0.5722, 0.8044], [0.6, 0.7933], [0.6278, 0.7822], [0.6556, 0.7667], [0.6667, 0.76], [0.6733, 0.7622], [0.6733, 0.7711], [0.6556, 0.78], [0.6278, 0.7911], [0.6, 0.8011], [0.5778, 0.8089], [0.5589, 0.8144]], [[0.4278, 0.8333], [0.4417, 0.8289], [0.4556, 0.8267], [0.4694, 0.8267], [0.4778, 0.8289], [0.4778, 0.8344], [0.4639, 0.84], [0.4472, 0.8433], [0.4333, 0.8433], [0.4267, 0.8394]]],
      opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }, { s: 'atomi', c: 'white', add: -6400000 }, { s: 'atomi', c: 'pink', add: -6400000 }, { s: 'atomi', c: 'blue', add: -6400000 }, { s: 'atomi', c: 'green', add: -6400000 }, { s: 'ruby', c: 'red', add: 4200000 }, { s: 'sapphire', c: 'blue', add: 3600000 }, { s: 'emerald', c: 'green', add: 5100000 }] },
      chain: { cut: [[0.3289, 0.7644], [0.3533, 0.7622], [0.4778, 0.7933], [0.4944, 0.7822], [0.5222, 0.7811], [0.5556, 0.7889], [0.6556, 0.7578], [0.6733, 0.76], [0.6933, 0.7667], [0.6889, 0.7756], [0.6222, 0.8022], [0.5778, 0.8156], [0.6222, 0.8178], [0.6578, 0.8278], [0.6533, 0.8333], [0.6, 0.8356], [0.5333, 0.8356], [0.5222, 0.85], [0.4944, 0.8511], [0.4778, 0.8422], [0.4389, 0.8378], [0.4133, 0.8533], [0.4067, 0.8489], [0.4222, 0.8311], [0.4389, 0.82], [0.3778, 0.8], [0.3311, 0.7778]], ends: [[0.3322, 0.7667], [0.6889, 0.7667]], bail: [0.5106, 0.7667], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    25: { on: 1, chain: { cut: [[0.4022, 0.8022], [0.4133, 0.7889], [0.4389, 0.7911], [0.4889, 0.7978], [0.5222, 0.7911], [0.5556, 0.7911], [0.5722, 0.7911], [0.5833, 0.7956], [0.5922, 0.8111], [0.5889, 0.8333], [0.5667, 0.8467], [0.5111, 0.8533], [0.5, 0.8578], [0.4778, 0.8556], [0.4333, 0.8467], [0.4067, 0.8333], [0.4011, 0.8167]], ends: [[0.4089, 0.7933], [0.5711, 0.7922]], bail: [0.49, 0.7928], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    26: { on: 1, chain: { cut: [[0.3322, 0.7656], [0.3478, 0.7644], [0.3533, 0.7778], [0.3778, 0.7956], [0.4333, 0.8156], [0.5, 0.8233], [0.5667, 0.8156], [0.6222, 0.7956], [0.6467, 0.7789], [0.6511, 0.7644], [0.6667, 0.7633], [0.6733, 0.7711], [0.6867, 0.7822], [0.6833, 0.7933], [0.6644, 0.7956], [0.6333, 0.8167], [0.5667, 0.8411], [0.5, 0.8489], [0.4333, 0.8411], [0.3667, 0.8178], [0.3333, 0.7978], [0.3189, 0.7933], [0.3211, 0.78], [0.3267, 0.7722]], ends: [[0.3244, 0.7711], [0.6789, 0.7667]], bail: [0.5017, 0.7689], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    27: { on: 1, chain: { cut: [[0.3, 0.7844], [0.3378, 0.7456], [0.3567, 0.7622], [0.3467, 0.7733], [0.3667, 0.7933], [0.4111, 0.8167], [0.4667, 0.8289], [0.5, 0.8311], [0.5333, 0.8289], [0.5889, 0.8167], [0.6311, 0.7933], [0.6533, 0.7733], [0.6444, 0.7622], [0.66, 0.7444], [0.7022, 0.7822], [0.6911, 0.7956], [0.6778, 0.7911], [0.6556, 0.8089], [0.6222, 0.8289], [0.5556, 0.8489], [0.5, 0.8556], [0.4444, 0.8489], [0.3778, 0.8289], [0.3389, 0.8089], [0.3222, 0.7911], [0.3133, 0.8011]], ends: [[0.3122, 0.7622], [0.6878, 0.7622]], bail: [0.5, 0.7622], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    28: { on: 1, chain: { cut: [[0.1944, 0.7311], [0.2144, 0.7278], [0.2111, 0.7389], [0.2222, 0.7556], [0.2889, 0.7911], [0.3667, 0.8244], [0.4444, 0.8444], [0.5, 0.85], [0.5667, 0.8444], [0.6444, 0.8244], [0.7222, 0.7944], [0.7778, 0.7644], [0.7911, 0.7422], [0.7867, 0.73], [0.8022, 0.7333], [0.8244, 0.7667], [0.8222, 0.7778], [0.7978, 0.7778], [0.7333, 0.8089], [0.6556, 0.8422], [0.5667, 0.8611], [0.5, 0.8644], [0.4333, 0.8578], [0.3556, 0.84], [0.2778, 0.8089], [0.2, 0.7756], [0.1778, 0.7744], [0.1844, 0.7556]], ends: [[0.1844, 0.7422], [0.8144, 0.7444]], bail: [0.4994, 0.7433], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    33: { on: 1, chain: { cut: [[0.4378, 0.7833], [0.4422, 0.7689], [0.4556, 0.7589], [0.4778, 0.7578], [0.5, 0.7667], [0.5278, 0.76], [0.5667, 0.7522], [0.5933, 0.7578], [0.6044, 0.7733], [0.6044, 0.7911], [0.5956, 0.8222], [0.5778, 0.8444], [0.5444, 0.8578], [0.5111, 0.86], [0.4778, 0.8533], [0.4556, 0.8311], [0.44, 0.8056]], ends: [[0.4444, 0.7711], [0.5933, 0.7644]], bail: [0.5189, 0.7678], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } },
    34: { on: 1, chain: { cut: [[0.4622, 0.8244], [0.4667, 0.8111], [0.4778, 0.8044], [0.4889, 0.8033], [0.5, 0.8089], [0.5167, 0.8044], [0.5311, 0.8044], [0.5433, 0.8111], [0.5489, 0.8244], [0.5444, 0.8389], [0.5289, 0.8511], [0.5022, 0.8589], [0.4778, 0.8533], [0.4667, 0.8411]], ends: [[0.4678, 0.8089], [0.5422, 0.81]], bail: [0.505, 0.8094], scale: 1,
      opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }, { k: 'pearl', add: 9800000, dw: -1.9 }] }, metal: { recolor: 1 } }
  };
  /* the necklace and bracelet builder: pendants are the pieces whose outline is marked (chain), bracelets carry a charm at «hang» */
  const BUILD_DEF = { on: 1, karat: 18, days: 7, oj: { t: 'pct', v: 20 },
    neck: { lens: [40, 42, 45, 50, 55], def: 45 },
    wrist: { sizes: [15, 16, 17, 18, 19, 20], def: 17, bases: [{ pid: 7, hang: [0.5122, 0.7967], cs: 1, on: 1 }, { pid: 12, hang: [0.4489, 0.6511], cs: 1, on: 1 }] } };
  const DEF = { v: 1, on: true, page: PAGE_DEF, build: BUILD_DEF, stones: STONES_DEF, chains: CHAINS_DEF, plate: PLATE_DEF, items: ITEMS_DEF, cuts: [], gone: [] };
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
    r.build = Object.assign(clone(BUILD_DEF), o.build || {}); ['neck', 'wrist', 'oj'].forEach((k) => { r.build[k] = Object.assign(clone(BUILD_DEF[k]), (o.build || {})[k] || {}); });
    ['styles', 'modes', 'oj'].forEach((k) => { r.plate[k] = Object.assign(clone(PLATE_DEF[k]), (o.plate || {})[k] || {}); });
    /* fonts and shapes added in a later version appear in an older saved list too */
    FONTS.forEach((f) => { if (!r.plate.fonts.some((x) => x.k === f.k)) r.plate.fonts.push({ k: f.k, on: !f.off, n: f.n }); });
    SHAPES.forEach((s) => { if (!r.plate.shapes.some((x) => x.k === s.k)) r.plate.shapes.push({ k: s.k, on: true, n: s.n }); });
    /* pieces, stones and cuts added in a later version appear too, unless the panel took that piece out */
    r.items = r.items || {}; r.gone = r.gone || [];
    Object.keys(ITEMS_DEF).forEach((id) => { if (!r.items[id] && !r.gone.includes(+id)) r.items[id] = clone(ITEMS_DEF[id]); });
    CHAINS_DEF.forEach((c) => { const have = (r.chains || []).find((x) => x.k === c.k); if (have) Object.keys(c).forEach((k) => { if (have[k] === undefined) have[k] = clone(c[k]); }); });
    STONES_DEF.forEach((st) => { const have = r.stones.find((x) => x.k === st.k); if (!have) r.stones.push(clone(st)); else st.colors.forEach((c) => { if (!have.colors.some((x) => x.k === c.k)) have.colors.push(clone(c)); }); });
    return r;
  }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch (e) { return false; } }
  let C = null;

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


  /* the path of the piece's own chain in its photo, from each end of a bar up to the top: per row, where the chain's pixels are
     (outside the piece's outline), left and right of the middle; so a new strand drapes exactly as the photographed chain */
  function ownStrands(cv, cut, ends) {
    const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data, M = polyMask(W, H, [cut], 0);
    const [l, r] = ends.map(([u, v]) => [u * W, v * H]), mid = (l[0] + r[0]) / 2, out = [[l], [r]];
    const row = (y, side) => { let s = 0, n = 0; for (let x = side ? Math.ceil(mid) : 0; x < (side ? W : mid); x++) { const p = y * W + x, i = p * 4; if (M[p] > 0.5) continue; if (Math.min(d[i], d[i + 1], d[i + 2]) < 205) { s += x; n++; } } return n ? s / n : null; };
    [0, 1].forEach((side) => {
      const e = side ? r : l; let last = e[0];
      for (let y = Math.floor(e[1]) - 3; y >= 0; y -= 3) {
        const x = row(y, side); if (x == null || Math.abs(x - last) > 0.05 * W) continue; /* a gap between links, or something else */
        last = last * 0.5 + x * 0.5; out[side].push([last, y]);
      }
    });
    return out;
  }
  /* pearls along given strands (each starting at its end), from the photographed pearl */
  async function pearlsAlong(W, H, ch, paths, scale) {
    const im = await loadImg(URLOF(ch.src)), pc = draw(im), [u, v, r] = ch.pearl, R0 = r * pc.width;
    const pw = Math.ceil(R0 * 2), pcv = mk(pw, pw), px = pcv.getContext('2d');
    px.beginPath(); px.arc(pw / 2, pw / 2, R0 * 0.97, 0, Math.PI * 2); px.closePath(); px.clip(); px.drawImage(pc, u * pc.width - R0, v * pc.height - R0, pw, pw, 0, 0, pw, pw);
    const out = mk(W, H), o = out.getContext('2d'), dia = Math.max(8, (ch.d || 6.5) * (W / 90) * (scale || 1)), seq = [];
    /* the first pearl touches the end of the piece, the next ones touch each other */
    paths.forEach((pts) => { let need = dia * 0.55; for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k], dl = Math.hypot(bx - ax, by - ay); let pos = 0;
      while (dl - pos >= need) { pos += need; seq.push([ax + ((bx - ax) * pos) / dl, ay + ((by - ay) * pos) / dl]); need = dia * 1.02; }
      need -= dl - pos; } });
    seq.sort((a, b) => a[1] - b[1]);
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    seq.forEach(([x, y]) => { const k = 0.96 + rnd() * 0.08; o.save(); o.shadowColor = 'rgba(0,0,0,.16)'; o.shadowBlur = dia * 0.18; o.shadowOffsetX = dia * 0.05; o.shadowOffsetY = dia * 0.1; o.drawImage(pcv, x - (dia * k) / 2, y - (dia * k) / 2, dia * k, dia * k); o.restore(); });
    return out;
  }

  /* ---------- stones one by one: each stone an ellipse on the photo («slot»), slots in groups (e.g. the coloured and the white
     stones of a band), a group's stones changed together. Everything comes from the same photo:
     · a coloured stone (sapphire) takes another colour by moving its hue, keeping its own facets and light;
     · a stone that has to become another kind (sapphire → diamond, diamond → sapphire) is replaced by a real stone of that kind
       from the same photo, the nearest one, fitted into the slot; only if the photo has none is the colour drawn over;
     · a stone in a bezel can change cut: the stone and the bezel around it are bent from the round into the new outline,
       the bezel keeping its thickness and light, the shank meeting it where it did. ---------- */
  const CUTS = [
    { k: 'round', n: 'گرد' }, { k: 'oval', n: 'بیضی' }, { k: 'cushion', n: 'کوشن' }, { k: 'square', n: 'مربع' },
    { k: 'heart', n: 'قلب' }, { k: 'pear', n: 'اشکی' }, { k: 'marquise', n: 'مارکیز' }
  ];
  /* icons: the outline with a few facet lines */
  const CUT_SVG = {
    round: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v16.4M3.8 12h16.4M6.2 6.2l11.6 11.6M17.8 6.2 6.2 17.8" opacity=".35"/><circle cx="12" cy="12" r="3.6" opacity=".5"/>',
    oval: '<ellipse cx="12" cy="12" rx="6.4" ry="9"/><path d="M12 3v18M5.6 12h12.8" opacity=".35"/><ellipse cx="12" cy="12" rx="2.8" ry="4" opacity=".5"/>',
    cushion: '<rect x="4" y="4" width="16" height="16" rx="5.2"/><path d="M5.5 5.5l13 13M18.5 5.5l-13 13" opacity=".35"/><rect x="8.6" y="8.6" width="6.8" height="6.8" rx="2" opacity=".5"/>',
    square: '<rect x="4.2" y="4.2" width="15.6" height="15.6" rx=".8"/><path d="M4.2 4.2 19.8 19.8M19.8 4.2 4.2 19.8M12 4.2v15.6M4.2 12h15.6" opacity=".35"/>',
    heart: '<path d="M12 20.2S3.6 14.6 3.6 8.9A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8.4 1.5c0 5.7-8.4 11.3-8.4 11.3z"/><path d="M12 7.4v12.8M6.5 11.5 12 14l5.5-2.5" opacity=".4"/>',
    pear: '<path d="M12 2.8c2.6 3.4 6.6 7.2 6.6 11.1a6.6 6.6 0 0 1-13.2 0c0-3.9 4-7.7 6.6-11.1z"/><path d="M12 2.8v18M6.4 14h11.2" opacity=".35"/>',
    marquise: '<path d="M12 2.5c4.4 3 6 6.4 6 9.5s-1.6 6.5-6 9.5c-4.4-3-6-6.4-6-9.5s1.6-6.5 6-9.5z"/><path d="M12 2.5v19M6 12h12" opacity=".35"/>'
  };
  const cutSvg = (k, sz) => `<svg viewBox="0 0 24 24" width="${sz || 30}" height="${sz || 30}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true">${CUT_SVG[k] || CUT_SVG.round}</svg>`;
  const CUTS_DEF = CUTS.map((c) => ({ k: c.k, n: c.n, on: 1 }));
  /* outline of a cut, around the stone's centre, y down; scaled so the line through the centre (where the shank meets the
     bezel) is exactly as wide as the round stone */
  const cutCache = {};
  function cutPoly(k) {
    if (cutCache[k]) return cutCache[k];
    const N = 360, P = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      if (k === 'oval') P.push([c, 1.36 * s]);
      else if (k === 'cushion' || k === 'square') { const e = k === 'square' ? 2 / 14 : 2 / 3.3; P.push([Math.sign(c) * Math.pow(Math.abs(c), e), Math.sign(s) * Math.pow(Math.abs(s), e)]); }
      else if (k === 'heart') { const x = 16 * Math.pow(Math.sin(t), 3), y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); P.push([x, y * 1.06]); }
      else if (k === 'marquise') { const L = 1.85, cc = (L * L - 1) / 2, R = cc + 1, a0 = Math.asin(L / R), u = i / N; /* right arc then left arc */
        if (u < 0.5) { const a = -a0 + (u / 0.5) * 2 * a0; P.push([-cc + R * Math.cos(a), R * Math.sin(a)]); } else { const a = -a0 + ((u - 0.5) / 0.5) * 2 * a0; P.push([cc - R * Math.cos(a), -R * Math.sin(a)]); } }
      else if (k === 'pear') { /* round bottom, shoulders tapering to the point at the top */
        const u = i / N;
        if (u < 0.5) { const a = u / 0.5 * Math.PI; P.push([Math.cos(a), Math.sin(a)]); }
        else { const v = (u - 0.5) / 0.5, side = v < 0.5 ? -1 : 1, sv = v < 0.5 ? v / 0.5 : 1 - (v - 0.5) / 0.5; P.push([side * Math.pow(1 - Math.pow(sv, 1.55), 0.82), -1.65 * sv]); } }
      else P.push([c, s]);
    }
    /* centre: the middle of the outline's area, so the new stone sits where the round one was */
    let A = 0, gx = 0, gy = 0; for (let i = 0; i < N; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % N], cr = x0 * y1 - x1 * y0; A += cr; gx += (x0 + x1) * cr; gy += (y0 + y1) * cr; }
    gx /= 3 * A; gy /= 3 * A;
    const Q = P.map(([x, y]) => [x - gx, y - gy]), w = (rayHit(Q, 0) + rayHit(Q, Math.PI)) / 2;
    return (cutCache[k] = Q.map(([x, y]) => [x / w, y / w]));
  }
  function rayHit(P, th) { /* distance from the centre to the outline along an angle (farthest crossing) */
    const dx = Math.cos(th), dy = Math.sin(th); let best = 0;
    for (let i = 0, n = P.length; i < n; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % n], ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
      const t = (ax * ey - ay * ex) / den, s = (ax * dy - ay * dx) / den; if (t > 0 && s >= -1e-7 && s <= 1 + 1e-7 && t > best) best = t; /* a ray through a corner of the outline must not slip between its two edges */
    }
    return best;
  }
  function segDist(P, x, y) {
    let m = Infinity;
    for (let i = 0, n = P.length; i < n; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % n], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / l2));
      const qx = ax + t * ex - x, qy = ay + t * ey - y, dd = qx * qx + qy * qy; if (dd < m) m = dd;
    }
    return Math.sqrt(m);
  }
  /* bilinear sample of an RGBA buffer */
  function samp(s, W, H, x, y, out) {
    x = Math.min(W - 1.001, Math.max(0, x - 0.5)); y = Math.min(H - 1.001, Math.max(0, y - 0.5));
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i00 = (y0 * W + x0) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4;
    for (let c = 0; c < 3; c++) out[c] = (s[i00 + c] * (1 - fx) + s[i10 + c] * fx) * (1 - fy) + (s[i01 + c] * (1 - fx) + s[i11 + c] * fx) * fy;
    return out;
  }
  /* slot [u, v, rx, ry] in pixels */
  const slotPx = (sl, W, H) => ({ cx: sl[0] * W, cy: sl[1] * H, rx: sl[2] * W, ry: (sl[3] || sl[2]) * W });
  /* weight of a pixel inside a slot (soft edge of ~1px), k = size factor */
  function slotW(S, x, y, k) { const r = rN(S, x, y) / k, e = 1 / Math.max(2, Math.min(S.rx, S.ry) * k); return 1 - sstep(1 - e, 1 + e, r); }
  /* ---------- a stone of any shape ----------
     A slot may carry its own outline (q[4]: points on the photo, 0…1, joined by a smooth curve), and the bezel stone takes the
     shape of the photo's own cut («همان عکس», heart, pear, …) fitted to its box when it has none. S.poly is that outline around
     its centre (S.cx, S.cy = the middle of its area); rx, ry are its reach, so every box and mask still covers it. */
  function smoothClosed(pts, n) {
    const out = [], m = pts.length;
    for (let i = 0; i < m; i++) {
      const p0 = pts[(i + m - 1) % m], p1 = pts[i], p2 = pts[(i + 1) % m], p3 = pts[(i + 2) % m];
      for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3))); }
    }
    return out;
  }
  function setPoly(S, poly) {
    let A = 0, gx = 0, gy = 0; const n = poly.length;
    for (let i = 0; i < n; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % n], cr = x0 * y1 - x1 * y0; A += cr; gx += (x0 + x1) * cr; gy += (y0 + y1) * cr; }
    if (Math.abs(A) < 1e-6) return S; gx /= 3 * A; gy /= 3 * A;
    S.cx = gx; S.cy = gy; S.poly = poly.map(([x, y]) => [x - gx, y - gy]); S.rx = Math.max(1, ...S.poly.map((q) => Math.abs(q[0]))); S.ry = Math.max(1, ...S.poly.map((q) => Math.abs(q[1]))); S._rt = null; return S;
  }
  /* a cut's outline in the box of an oval slot */
  function fitCut(k, S) {
    const U = cutPoly(k).filter((_, i) => i % 4 === 0); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    U.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const sx = (2 * S.rx) / (x1 - x0), sy = (2 * S.ry) / (y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    return U.map(([x, y]) => [S.cx + (x - mx) * sx, S.cy + (y - my) * sy]);
  }
  /* the cut that is the photo's own (def) */
  const photoCut = (G) => { const l = G.cuts || [], c = l.find((x) => x.def) || l[0]; return c ? c.k : ''; };
  function slotsOf(G, W, H) {
    const k0 = photoCut(G), cs = +G.cutSlot || 0;
    return (G.slots || []).map((q, i) => {
      const S = slotPx(q, W, H);
      if (Array.isArray(q[4]) && q[4].length >= 3) setPoly(S, smoothClosed(q[4].map(([u, v]) => [u * W, v * H]), 6));
      else if (i === cs && k0 && k0 !== 'round' && k0 !== 'oval') setPoly(S, fitCut(k0, S));
      return S;
    });
  }
  /* distance from the centre in stone radii along that direction (1 = on the outline) */
  function radTab(S) { if (S._rt) return S._rt; const t = new Float32Array(361); for (let i = 0; i < 360; i++) t[i] = rayHit(S.poly, (i / 360) * Math.PI * 2) || 1; t[360] = t[0]; return (S._rt = t); }
  function rN(S, x, y) {
    const dx = x + 0.5 - S.cx, dy = y + 0.5 - S.cy; if (!S.poly) return Math.sqrt((dx / S.rx) ** 2 + (dy / S.ry) ** 2);
    let th = Math.atan2(dy, dx); if (th < 0) th += Math.PI * 2; const t = radTab(S), f = (th / (Math.PI * 2)) * 360, i = f | 0, g = f - i;
    return Math.hypot(dx, dy) / Math.max(0.5, t[i] * (1 - g) + t[i + 1] * g);
  }
  /* the bezel's outer edge in pixels: its own points (G.bzo), else an even band of thickness half-width × (bz − 1) */
  /* n points around an outline at even angles from its centre (for points the panel lets you drag) */
  function outlineAt(S, n) { const out = []; for (let j = 0; j < n; j++) { const th = (j / n) * Math.PI * 2, r = S.poly ? rayHit(S.poly, th) : 1 / Math.hypot(Math.cos(th) / S.rx, Math.sin(th) / S.ry); out.push([S.cx + r * Math.cos(th), S.cy + r * Math.sin(th)]); } return out; }
  function polyAt(pts, cx, cy, n) { const P = pts.map(([x, y]) => [x - cx, y - cy]), out = []; for (let j = 0; j < n; j++) { const th = (j / n) * Math.PI * 2, r = rayHit(P, th); out.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]); } return out; }
  function bezelPoly(G, S, W, H, bz) {
    if (Array.isArray(G.bzo) && G.bzo.length >= 3) return smoothClosed(G.bzo.map(([u, v]) => [u * W, v * H]), 6);
    const N = 120, out = [], E = (th) => (S.poly ? rayHit(S.poly, th) : 1 / Math.hypot(Math.cos(th) / S.rx, Math.sin(th) / S.ry)), rs = (E(0) + E(Math.PI)) / 2, t = rs * ((bz || +G.bz || 1.17) - 1);
    for (let i = 0; i < N; i++) { const th = (i / N) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); let r;
      if (!S.poly) r = 1 / Math.hypot(c / (S.rx + t), s / (S.ry + t)); else { r = E(th); while (r < E(th) + t * 4 && segDist(S.poly, r * c, r * s) < t) r += 0.35; }
      out.push([S.cx + r * c, S.cy + r * s]); }
    return out;
  }
  const bbox = (S, k, W, H) => [Math.max(0, Math.floor(S.cx - S.rx * k - 2)), Math.max(0, Math.floor(S.cy - S.ry * k - 2)), Math.min(W, Math.ceil(S.cx + S.rx * k + 2)), Math.min(H, Math.ceil(S.cy + S.ry * k + 2))];
  const rgb2hsv = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx / 255]; };
  const hsv2rgb = (h, s, v) => { const c = v * s, hh = (h / 60) % 6, x = c * (1 - Math.abs((hh % 2) - 1)), m = v - c; let r = 0, g = 0, b = 0; if (hh < 1) { r = c; g = x; } else if (hh < 2) { r = x; g = c; } else if (hh < 3) { g = c; b = x; } else if (hh < 4) { g = x; b = c; } else if (hh < 5) { r = x; b = c; } else { r = c; b = x; } return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; };
  const hexRgb = (hx) => { const m = /^#?([0-9a-f]{6})$/i.exec(hx || ''); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  /* a colourless stone takes a colour (dark facets deep, glints stay white) — the same light as recolorStones */
  function tintSlot(d, W, H, S, hex, depth) {
    const T = hex2lin(hex); if (!T) return; const k = depth || 1, [x0, y0, x1, y1] = bbox(S, 1, W, H);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const a = slotW(S, x, y, 0.985); if (a <= 0.01) continue;
      const i = (y * W + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
      const wS = a * (1 - sstep(0.16, 0.32, sat)) * sstep(30, 80, mx); if (wS <= 0.01) continue;
      const L = 0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b], sp = sstep(0.62, 0.95, L), base = Math.min(1, Math.pow(L, 0.85) * 1.55 * k);
      d[i] = r + (srgb(T[0] * base * (1 - sp) + L * sp) - r) * wS; d[i + 1] = g + (srgb(T[1] * base * (1 - sp) + L * sp) - g) * wS; d[i + 2] = b + (srgb(T[2] * base * (1 - sp) + L * sp) - b) * wS;
    }
  }
  /* a coloured stone takes another colour: hue to the new one, saturation and brightness scaled from the stone's own
     typical values to the new stone's, so every facet keeps its light; white glints stay */
  function stats(d, W, H, S) {
    const [x0, y0, x1, y1] = bbox(S, 0.9, W, H), sv = [], vv = [], hs = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (slotW(S, x, y, 0.9) < 0.5) continue; const i = (y * W + x) * 4, [h, s, v] = rgb2hsv(d[i], d[i + 1], d[i + 2]); if (s > 0.3) { sv.push(s); vv.push(v); hs.push(h); } }
    const med = (a) => (a.length ? a.sort((p, q) => p - q)[a.length >> 1] : 0.5);
    return { s: med(sv), v: med(vv), h: med(hs) };
  }
  function hueSlot(d, W, H, S, hex, st0) {
    const t = hexRgb(hex); if (!t) return; const [hT, sT, vT] = rgb2hsv(t[0], t[1], t[2]), st = st0 || stats(d, W, H, S), [x0, y0, x1, y1] = bbox(S, 1.06, W, H);
    const ks = sT / Math.max(0.2, st.s), kv = vT / Math.max(0.15, st.v);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const a = slotW(S, x, y, 1.04); if (a <= 0.01) continue;
      const i = (y * W + x) * 4, [h, s, v] = rgb2hsv(d[i], d[i + 1], d[i + 2]);
      /* only the stone's own colour (and the dark facets); metal and glints are not coloured */
      const dh = Math.min(Math.abs(h - st.h), 360 - Math.abs(h - st.h)), w = a * sstep(0.1, 0.24, s) * (1 - sstep(40, 70, dh)); if (w <= 0.01) continue;
      const v2 = Math.min(1, v * kv * (1 - 0.12 * sstep(0.7, 1, v)) + 0.0), s2 = Math.min(1, s * ks), [r, g, b] = hsv2rgb(hT, s2, v2);
      d[i] = d[i] + (r - d[i]) * w; d[i + 1] = d[i + 1] + (g - d[i + 1]) * w; d[i + 2] = d[i + 2] + (b - d[i + 2]) * w;
    }
  }
  /* the faint coloured reflection under a coloured stone follows its colour (or turns neutral for a diamond) */
  function reflSlot(d, W, H, S, refl, st, hex) {
    if (!refl) return; const t = hex ? hexRgb(hex) : null, hT = t ? rgb2hsv(t[0], t[1], t[2])[0] : 0;
    const y0 = Math.max(0, Math.floor(refl[0] * H)), y1 = Math.min(H, Math.ceil(refl[1] * H)), x0 = Math.max(0, Math.floor(S.cx - S.rx * 1.3)), x1 = Math.min(W, Math.ceil(S.cx + S.rx * 1.3));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * W + x) * 4, [h, s, v] = rgb2hsv(d[i], d[i + 1], d[i + 2]); if (s < 0.008) continue;
      const dh = Math.min(Math.abs(h - st.h), 360 - Math.abs(h - st.h)); if (dh > 60) continue;
      const fx = 1 - sstep(0.8, 1.3, Math.abs(x + 0.5 - S.cx) / S.rx);
      if (!t) { const L = (d[i] + d[i + 1] + d[i + 2]) / 3; d[i] += (L - d[i]) * fx; d[i + 1] += (L - d[i + 1]) * fx; d[i + 2] += (L - d[i + 2]) * fx; continue; }
      const [r, g, b] = hsv2rgb(hT, s, v); d[i] += (r - d[i]) * fx; d[i + 1] += (g - d[i + 1]) * fx; d[i + 2] += (b - d[i + 2]) * fx;
    }
  }
  /* put a real stone from the same photo into a slot (fitted to its ellipse, soft edge, prongs come with it) */
  function pasteSlot(d, W, H, src, Sf, St) {
    const [x0, y0, x1, y1] = bbox(St, 1.06, W, H), o = [0, 0, 0];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dx = (x + 0.5 - St.cx) / St.rx, dy = (y + 0.5 - St.cy) / St.ry, r = rN(St, x, y), a = 1 - sstep(0.94, 1.05, r); if (a <= 0.01) continue;
      samp(src, W, H, Sf.cx + dx * Sf.rx, Sf.cy + dy * Sf.ry, o); const i = (y * W + x) * 4;
      d[i] += (o[0] - d[i]) * a; d[i + 1] += (o[1] - d[i + 1]) * a; d[i + 2] += (o[2] - d[i + 2]) * a;
    }
  }
  /* after a coloured stone is replaced: its colour left at the edge, on the prongs and metal around, turns neutral */
  function neutralRim(d, W, H, S, st) {
    const [x0, y0, x1, y1] = bbox(S, 1.32, W, H);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const r = rN(S, x, y); if (r < 0.86 || r > 1.32) continue;
      const i = (y * W + x) * 4, [h, sa, v] = rgb2hsv(d[i], d[i + 1], d[i + 2]), dh = Math.min(Math.abs(h - st.h), 360 - Math.abs(h - st.h)); if (sa < 0.06 || dh > 50) continue;
      const w = sstep(0.06, 0.2, sa) * (1 - sstep(1.2, 1.32, r)), L = 255 * Math.min(1, v * (0.78 + 0.22 * v) + 0.06);
      d[i] += (L - d[i]) * w; d[i + 1] += (L - d[i + 1]) * w; d[i + 2] += (L - d[i + 2]) * w;
    }
  }
  /* no stone of that kind in the photo: a coloured stone made colourless (bright, its facets kept) */
  function clearSlot(d, W, H, S) {
    const [x0, y0, x1, y1] = bbox(S, 1.04, W, H);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const a = slotW(S, x, y, 1.02); if (a <= 0.01) continue; const i = (y * W + x) * 4, [, s, v] = rgb2hsv(d[i], d[i + 1], d[i + 2]), w = a * sstep(0.1, 0.24, s);
      const L = 255 * Math.pow(Math.min(1, v * 1.05), 0.55) * 0.97; d[i] += (L - d[i]) * w; d[i + 1] += (L - d[i + 1]) * w; d[i + 2] += (L * 1.01 - d[i + 2]) * w;
    }
  }
  /* a stone in a bezel takes another cut: for each pixel, where it would have been on the round stone and bezel.
     stone: along each ray, 0…outline → 0…radius; bezel: outline…outline+thickness (measured square to the outline) →
     radius…bezel; beyond: the photo around the bezel, pulled in or pushed out to meet the new bezel. sm: stone mask out */
  /* the bezel stone in a new cut. The stone in the photo is the marked oval (round, or an oval of any proportion) with a bezel of
     the same thickness all round (thickness = half-width × (bz − 1)); the new cut keeps the photo stone's width across the
     finger, so the shank still meets the bezel where it did. Along every angle, the new stone takes the photo stone's pixels,
     the new bezel the photo bezel's, and what lies beyond is pulled in or pushed out to meet it. */
  /* the bezel stone in a new cut. The photo's stone is its outline (an oval, or any shape), its bezel the band out to the bezel's
     own edge, which may be thick in one direction and nothing in another (a bezel only above and below, the shank meeting the
     stone at the sides). The new cut keeps the photo stone's width across the finger; along every angle the new stone takes
     the photo stone's pixels, the new bezel the photo bezel's at that angle with the same thickness, and what lies beyond is
     pulled in or pushed out to meet it. */
  function reshapeSlot(d, W, H, S, cutK, bz, sm, bzo) {
    const src = new Uint8ClampedArray(d), NA = 720, A = () => new Float32Array(NA + 1), Es = A(), Eo = A(), Ts = A(), Bs = A(), Bo = A();
    const SP = S.poly || null, BP = bzo && bzo.length > 2 ? bzo.map(([x, y]) => [x - S.cx, y - S.cy]) : null, ey = S.ry || S.rx;
    for (let i = 0; i < NA; i++) { const th = (i / NA) * Math.PI * 2; Es[i] = SP ? rayHit(SP, th) : 1 / Math.hypot(Math.cos(th) / S.rx, Math.sin(th) / ey); }
    for (let i = 0; i < NA; i++) if (!(Es[i] > 0)) Es[i] = (Es[(i + NA - 1) % NA] + Es[(i + 1) % NA]) / 2 || S.rx;
    const rs = (Es[0] + Es[NA / 2]) / 2, t = rs * ((bz || 1.17) - 1), U = cutPoly(cutK), P = U.map(([a, b]) => [a * rs, b * rs]);
    let mxO = 0, mxE = 0, mxT = 0;
    for (let i = 0; i < NA; i++) {
      const th = (i / NA) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      if (BP) Eo[i] = Math.max(Es[i], rayHit(BP, th) || Es[i]);
      else if (SP) { let r = Es[i]; while (r < Es[i] + t * 4 && segDist(SP, r * c, r * s) < t) r += 0.35; Eo[i] = r; }
      else Eo[i] = 1 / Math.hypot(c / (S.rx + t), s / (ey + t));
      Ts[i] = Math.max(0, Eo[i] - Es[i]); if (Ts[i] > mxT) mxT = Ts[i];
    }
    /* the new bezel is never much thicker than the bezel usually is: metal standing tall in one place (the V in a heart's
       notch) is pressed into the band instead of being stretched into a tower */
    const tz = Array.from(Ts.subarray(0, NA)).filter((v) => v > 0.5).sort((a, b) => a - b), tCap = tz.length ? tz[tz.length >> 1] * 1.35 + 1 : Infinity;
    for (let i = 0; i < NA; i++) {
      const th = (i / NA) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), tt = Math.min(Ts[i], tCap), b0 = rayHit(P, th); let r = b0;
      while (r < b0 + mxT * 5 + t * 5 && segDist(P, r * c, r * s) < tt) r += 0.35;
      Bs[i] = b0; Bo[i] = r;
    }
    for (let i = 0; i < NA; i++) if (!(Bs[i] > 0)) { const a = Bs[(i + NA - 1) % NA], b = Bs[(i + 1) % NA]; Bs[i] = (a + b) / 2 || a || b; Bo[i] = (Bo[(i + NA - 1) % NA] + Bo[(i + 1) % NA]) / 2; } /* never a hole in the outline */
    for (let i = 0; i < NA; i++) { mxO = Math.max(mxO, Bo[i], Eo[i]); mxE = Math.max(mxE, Es[i]); }
    [Es, Eo, Bs, Bo].forEach((X) => { X[NA] = X[0]; });
    const Rm = mxO + (mxE + t) * 0.75, x0 = Math.max(0, Math.floor(S.cx - Rm)), x1 = Math.min(W, Math.ceil(S.cx + Rm)), y0 = Math.max(0, Math.floor(S.cy - Rm)), y1 = Math.min(H, Math.ceil(S.cy + Rm)), o = [0, 0, 0];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dx = x + 0.5 - S.cx, dy = y + 0.5 - S.cy, dd = Math.hypot(dx, dy); if (dd >= Rm) continue;
      let th = Math.atan2(dy, dx); if (th < 0) th += Math.PI * 2;
      const fi = (th / (Math.PI * 2)) * NA, i0 = fi | 0, f = fi - i0, lerp = (X) => X[i0] * (1 - f) + X[i0 + 1] * f, B = lerp(Bs), Bout = lerp(Bo), e = lerp(Es), eo = lerp(Eo);
      let r;
      if (dd <= B) r = (dd / B) * e;
      else if (dd <= Bout) r = e + ((dd - B) / Math.max(0.01, Bout - B)) * (eo - e);
      else r = eo + (dd - Bout) * (Rm - eo) / Math.max(0.01, Rm - Bout);
      samp(src, W, H, S.cx + (r / Math.max(dd, 1e-6)) * dx, S.cy + (r / Math.max(dd, 1e-6)) * dy, o);
      const i = (y * W + x) * 4; d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2];
      if (sm) sm[y * W + x] = Math.max(sm[y * W + x], Math.min(1, Math.max(0, B - dd + 0.5)));
    }
  }
  /* the bezel from the photo: along each direction from the stone, metal that soon reaches the paper is bezel (its thickness
     is how far); metal that goes on (the shank) means no bezel there, so the shank meets the stone as in the photo */
  function bgMask(d, W, H) {
    const bg = new Uint8Array(W * H), st = new Int32Array(W * H); let sp = 0;
    const isW = (p) => { const i = p * 4; return Math.min(d[i], d[i + 1], d[i + 2]) > 232; };
    const seed = (p) => { if (!bg[p] && isW(p)) { bg[p] = 1; st[sp++] = p; } };
    for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); } for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
    while (sp) { const p = st[--sp], x = p % W; if (x > 0) seed(p - 1); if (x < W - 1) seed(p + 1); if (p >= W) seed(p - W); if (p < W * H - W) seed(p + W); }
    return bg;
  }
  function bezelFromPhoto(cv, G) {
    const W = cv.width, H = cv.height, d = ctx2(cv).getImageData(0, 0, W, H).data, bg = bgMask(d, W, H), S = slotsOf(G, W, H)[+G.cutSlot || 0]; if (!S) return null;
    const N = 36, E = (th) => (S.poly ? rayHit(S.poly, th) : 1 / Math.hypot(Math.cos(th) / S.rx, Math.sin(th) / S.ry)), rs = (E(0) + E(Math.PI)) / 2, raw = [];
    for (let j = 0; j < N; j++) {
      const th = (j / N) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), e = E(th); let hit = -1;
      for (let k = e + 1; k < e + rs * 0.9; k += 0.5) { const x = Math.round(S.cx + k * c), y = Math.round(S.cy + k * s); if (x < 0 || y < 0 || x >= W || y >= H) break; if (bg[y * W + x]) { hit = k - e; break; } }
      raw.push(hit);
    }
    /* a bezel is one band around the top and the bottom of the stone (across the finger from the shank): start there and go
       round while the metal still reaches the paper soon; it thins towards its ends, and where it grows again it is the shank */
    const Tk = new Array(N).fill(0), seed = (deg) => { const j0 = Math.round((deg / 360) * N) % N; for (let k = 0; k <= 3; k++) for (const j of [(j0 + k) % N, (j0 - k + N) % N]) if (raw[j] >= 0 && raw[j] < rs * 0.6) return j; return -1; };
    [90, 270].forEach((deg) => {
      const j0 = seed(deg); if (j0 < 0) return; const c0 = raw[j0]; Tk[j0] = c0;
      [1, -1].forEach((dir) => { let prev = c0, down = false;
        for (let k = 1; k < N / 2; k++) { const j = (j0 + dir * k + N) % N, v = raw[j];
          if (v < 0 || v > Math.max(c0, prev) * 1.6 + 3 || v < c0 * 0.12) break;
          if (v < prev * 0.92) down = true; else if (down && v > prev * 1.25 + 2) break;
          Tk[j] = Math.max(Tk[j], v); prev = v; } });
    });
    for (let j = 0; j < N; j++) Tk[j] = Math.max(0, Tk[j] - 0.5);
    return Tk.map((v, j) => { const th = (j / N) * Math.PI * 2, r = E(th) + v; return [Math.round(((S.cx + r * Math.cos(th)) / W) * 10000) / 10000, Math.round(((S.cy + r * Math.sin(th)) / H) * 10000) / 10000]; });
  }
  /* white gold → yellow or rose: inside the marked metal area, everything that is not the white paper or a stone takes the
     colour of polished gold at the same brightness (highlights stay pale, dark reflections go deep) */
  /* colour of polished gold for each brightness (linear rgb ÷ luminance), measured on the store's own yellow and rose gold
     photos: deep and saturated in the dark reflections, paler towards the highlights */
  const GOLD_RAMP = {
    L: [0.04, 0.1, 0.22, 0.4, 0.6, 0.8, 0.95],
    zard: [[2.1, 1.85, 1.65, 1.48, 1.35, 1.21, 1.08], [0.76, 0.83, 0.89, 0.92, 0.95, 0.98, 0.99], [0.14, 0.19, 0.25, 0.33, 0.45, 0.6, 0.78]],
    roz: [[2.7, 2.1, 1.73, 1.54, 1.37, 1.2, 1.07], [0.56, 0.73, 0.83, 0.88, 0.92, 0.96, 0.99], [0.2, 0.37, 0.51, 0.6, 0.69, 0.78, 0.9]]
  };
  const DIM = { zard: 0.86, roz: 0.84 }; /* gold reflects less light than white gold under the same lamps */
  function rampAt(k, L) {
    const X = GOLD_RAMP.L, Y = GOLD_RAMP[k]; let i = 0; while (i < X.length - 2 && L > X[i + 1]) i++;
    const f = Math.min(1, Math.max(0, (L - X[i]) / (X[i + 1] - X[i]))); return [0, 1, 2].map((c) => Y[c][i] + (Y[c][i + 1] - Y[c][i]) * f);
  }
  function whiteMetalTo(cv, to, area, stoneM) {
    if (!GOLD_RAMP[to]) return cv;
    const W = cv.width, H = cv.height, x = cv.getContext('2d'), id = x.getImageData(0, 0, W, H), d = id.data;
    const A = area && area.length ? polyMask(W, H, area, 1) : null;
    /* the paper: white that reaches the edge of the photo */
    const bg = new Uint8Array(W * H), st = new Int32Array(W * H); let sp = 0;
    const isW = (p) => { const i = p * 4; return Math.min(d[i], d[i + 1], d[i + 2]) > 236; };
    const seed = (p) => { if (!bg[p] && isW(p)) { bg[p] = 1; st[sp++] = p; } };
    for (let i = 0; i < W; i++) { seed(i); seed((H - 1) * W + i); } for (let j = 0; j < H; j++) { seed(j * W); seed(j * W + W - 1); }
    while (sp) { const p = st[--sp], xx = p % W; if (xx > 0) seed(p - 1); if (xx < W - 1) seed(p + 1); if (p >= W) seed(p - W); if (p < W * (H - 1)) seed(p + W); }
    const bgs = blur(Float32Array.from(bg), W, H, 1, 1), dim = DIM[to] || 0.85;
    for (let p = 0; p < W * H; p++) {
      const a = (A ? A[p] : 1) * (1 - bgs[p]) * (1 - (stoneM ? stoneM[p] : 0)); if (a <= 0.01) continue;
      const i = p * 4, r = d[i], g = d[i + 1], b = d[i + 2], L0 = 0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b];
      const L = L0 * (dim + (1 - dim) * sstep(0.75, 1, L0)), k = rampAt(to, L);
      d[i] = r + (srgb(L * k[0]) - r) * a; d[i + 1] = g + (srgb(L * k[1]) - g) * a; d[i + 2] = b + (srgb(L * k[2]) - b) * a;
    }
    x.putImageData(id, 0, 0); return cv;
  }
  /* an item's stone groups: the one-by-one stones, or the older «area» stones (one group) */
  function groupsOf(it) {
    if (it.gems && it.gems.groups) return it.gems.groups;
    if (it.stone) return [{ n: 'نگین', region: it.stone.region, src: 'clear', opts: it.stone.opts, legacy: 1 }];
    return [];
  }
  const selG = (it, sel, gi) => { const gs = groupsOf(it), g = gs[gi]; if (!g) return 0; const v = sel.g ? sel.g[gi] : gi === 0 ? sel.stone : undefined; return v == null || !g.opts[v] ? Math.max(0, g.opts.findIndex((o) => o.def)) : v; };
  const cutsOf = (it) => (it.gems && it.gems.cuts && it.gems.cuts.length ? it.gems.cuts.filter((c) => { const cc = (C.cuts || []).find((x) => x.k === c.k); return !cc || cc.on !== false; }) : []);
  const selCut = (it, sel) => { const cs = cutsOf(it); if (!cs.length) return -1; const v = sel.cut; return v == null || !cs[v] ? Math.max(0, cs.findIndex((c) => c.def)) : v; };
  const cutName = (k) => { const c = (C.cuts || []).find((x) => x.k === k) || CUTS.find((x) => x.k === k); return c ? c.n : ''; };
  /* the stones of a one-by-one item as the customer chose them, drawn into cv (base: the untouched photo at the same size) */
  /* a photo of a loose stone (from the panel: آتلیه ← نگین‌ها): the stone is found on its plain background (the border's
     colour; Otsu on the distance to it; the biggest part, holes filled; ellipse from its moments) and kept as a texture */
  const TEX = new Map();
  function gemTex(src) {
    if (TEX.has(src)) return TEX.get(src);
    const pr = loadImg(src).then((im) => {
      const k = Math.min(1, 360 / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height)), w = Math.max(8, Math.round((im.naturalWidth || im.width) * k)), h = Math.max(8, Math.round((im.naturalHeight || im.height) * k));
      const c = mk(w, h), x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data;
      /* background: median of the border */
      const bx = [[], [], []]; for (let i = 0; i < w; i++) [i, (h - 1) * w + i].forEach((j) => { for (let q = 0; q < 3; q++) bx[q].push(d[j * 4 + q]); }); for (let i = 0; i < h; i++) [i * w, i * w + w - 1].forEach((j) => { for (let q = 0; q < 3; q++) bx[q].push(d[j * 4 + q]); });
      const bg = bx.map((a) => a.sort((p, q) => p - q)[a.length >> 1]);
      const dist = new Float32Array(w * h), hist = new Float64Array(256);
      for (let i = 0; i < w * h; i++) { const v = Math.min(255, Math.max(Math.abs(d[i * 4] - bg[0]), Math.abs(d[i * 4 + 1] - bg[1]), Math.abs(d[i * 4 + 2] - bg[2]))); dist[i] = v; hist[v | 0]++; }
      let sum = 0, sB = 0, wB = 0, best = 0, th = 30; for (let i = 0; i < 256; i++) sum += i * hist[i];
      for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; th = i; } }
      th = Math.max(22, th);
      const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = dist[i] > th ? 1 : 0;
      const cc = components(m, w, h, (w * h) * 0.004); if (!cc.comps.length) return null;
      const big = cc.comps[0], keep = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) keep[i] = cc.lab[i] === big.id ? 1 : 0;
      /* holes (glints as bright as the background) belong to the stone: what the border cannot reach */
      const out = new Uint8Array(w * h), st = []; for (let i = 0; i < w; i++) st.push(i, (h - 1) * w + i); for (let i = 0; i < h; i++) st.push(i * w, i * w + w - 1);
      while (st.length) { const j = st.pop(); if (out[j] || keep[j]) continue; out[j] = 1; const xx = j % w, yy = (j / w) | 0; if (xx > 0) st.push(j - 1); if (xx < w - 1) st.push(j + 1); if (yy > 0) st.push(j - w); if (yy < h - 1) st.push(j + w); }
      let n = 0, sx = 0, sy = 0; for (let i = 0; i < w * h; i++) if (!out[i]) { keep[i] = 1; n++; sx += i % w; sy += (i / w) | 0; }
      const cx = sx / n, cy = sy / n; let xx2 = 0, yy2 = 0; for (let i = 0; i < w * h; i++) if (keep[i]) { const dx = (i % w) - cx, dy = ((i / w) | 0) - cy; xx2 += dx * dx; yy2 += dy * dy; }
      /* a filled ellipse has variance r²/4 */
      const rx = Math.max(3, 2 * Math.sqrt(xx2 / n)), ry = Math.max(3, 2 * Math.sqrt(yy2 / n));
      return { d, m: keep, w, h, cx, cy, rx, ry, bg, area: n / (w * h) };
    }).catch(() => null);
    TEX.set(src, pr); return pr;
  }
  /* the photographed stone into a slot: scaled onto the slot's ellipse; the light of the stone in the product photo
     (its brightness against the slot's mean) shades it a little and its brightest glints stay, so it sits in the piece */
  function photoSlot(d, W, H, S, tx, src) {
    const [x0, y0, x1, y1] = bbox(S, 1.04, W, H), Lof = (a, i) => 0.2126 * LIN[a[i]] + 0.7152 * LIN[a[i + 1]] + 0.0722 * LIN[a[i + 2]];
    let lm = 0, ln = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (rN(S, x, y) < 0.9) { lm += Lof(src, (y * W + x) * 4); ln++; }
    lm = ln ? lm / ln : 0.4;
    const smp = (u, v, o) => { u = Math.max(0, Math.min(tx.w - 1.001, u)); v = Math.max(0, Math.min(tx.h - 1.001, v)); const ix = u | 0, iy = v | 0, fx = u - ix, fy = v - iy; for (let q = 0; q < 3; q++) { const a = tx.d[(iy * tx.w + ix) * 4 + q], b = tx.d[(iy * tx.w + ix + 1) * 4 + q], c = tx.d[((iy + 1) * tx.w + ix) * 4 + q], e = tx.d[((iy + 1) * tx.w + ix + 1) * 4 + q]; o[q] = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy; } return tx.m[(Math.round(v) * tx.w + Math.round(u))] || 0; };
    const o = [0, 0, 0];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const r = rN(S, x, y), a = 1 - sstep(0.93, 1.03, r); if (a <= 0.01) continue;
      const dx = (x + 0.5 - S.cx) / S.rx, dy = (y + 0.5 - S.cy) / S.ry, i = (y * W + x) * 4;
      let inside = smp(tx.cx + dx * tx.rx * 0.97, tx.cy + dy * tx.ry * 0.97, o);
      if (!inside) smp(tx.cx + dx * tx.rx * 0.8, tx.cy + dy * tx.ry * 0.8, o);
      const L0 = Lof(src, i), k = Math.max(0.78, Math.min(1.18, 1 + 0.28 * (L0 - lm) / Math.max(0.15, lm))), hl = sstep(0.8, 0.97, L0) * 0.5;
      for (let q = 0; q < 3; q++) { const v = Math.min(255, o[q] * k) * (1 - hl) + src[i + q] * hl; d[i + q] += (v - d[i + q]) * a; }
    }
  }
  function drawGems(cv, base, it, sel, tex) {
    const G = it.gems, W = cv.width, H = cv.height, x = ctx2(cv), id = x.getImageData(0, 0, W, H), d = id.data, src = ctx2(base).getImageData(0, 0, W, H).data;
    const S = slotsOf(G, W, H), kind = [], st = [];
    G.groups.forEach((g) => (g.slots || []).forEach((si) => { kind[si] = g.src || 'clear'; }));
    /* the best real stone to borrow: close in size first (less scaling, sharper), then close by (same angle to the camera) */
    const score = (a, to) => Math.abs(Math.log(a.rx / to.rx)) * 3 + Math.abs(Math.log(a.ry / to.ry)) * 3 + Math.hypot(a.cx - to.cx, a.cy - to.cy) / (to.rx * 10);
    const donors = (k, to) => S.map((s, i) => [s, i]).filter(([, i]) => kind[i] === k).sort((a, b) => score(a[0], to) - score(b[0], to));
    const defOf = (g) => g.opts.find((o) => o.def) || g.opts[0];
    G.groups.forEach((g, gi) => {
      const o = g.opts[selG(it, sel, gi)]; if (!o || o.def) return;
      const s0 = stoneOf(o.s), col = colorOf(s0, o.c), hex = col && col.c ? col.c : '', d0 = defOf(g);
      /* a photo of this stone from the panel wins: the real stone goes into every slot of the group */
      const tx = col && col.img && tex ? tex[col.img] : null;
      if (tx) { (g.slots || []).forEach((si) => { const T = S[si]; if (!T) return; const sc = stats(src, W, H, T); photoSlot(d, W, H, T, tx, src); if (kind[si] === 'color') neutralRim(d, W, H, T, sc); reflSlot(d, W, H, T, G.refl, sc, hex); }); return; }
      (g.slots || []).forEach((si) => {
        const T = S[si]; if (!T) return; const from = kind[si];
        if (!hex) { /* to a colourless stone */
          if (from === 'clear') return;
          const [dn] = donors('clear', T); const sc = stats(src, W, H, T);
          if (dn) pasteSlot(d, W, H, src, dn[0], T); else clearSlot(d, W, H, T);
          neutralRim(d, W, H, T, sc);
          reflSlot(d, W, H, T, G.refl, sc, '');
          return;
        }
        if (from === 'color') { const sc = stats(src, W, H, T); if (!(o.s === d0.s && o.c === d0.c)) { hueSlot(d, W, H, T, hex, sc); reflSlot(d, W, H, T, G.refl, sc, hex); } return; }
        /* a colourless stone becomes coloured: a real coloured stone of the photo, moved to the new colour; else tinted */
        const [dn] = donors('color', T);
        if (dn) {
          pasteSlot(d, W, H, src, dn[0], T); const dg = G.groups.find((gg) => (gg.slots || []).includes(dn[1])), dd = dg ? defOf(dg) : null, sc = stats(src, W, H, dn[0]);
          if (!(dd && dd.s === o.s && dd.c === o.c)) hueSlot(d, W, H, T, hex, sc);
        } else tintSlot(d, W, H, T, hex, col.depth);
      });
    });
    /* the cut of the bezel stone */
    /* «همان عکس» (the photo's own cut, def) shows the photo; any other cut is drawn from the marked stone */
    const sm = new Float32Array(W * H), ci = selCut(it, sel), cl = cutsOf(it), cut = ci >= 0 ? cl[ci] : null, cs = G.cutSlot || 0, c0 = cl.find((c) => c.def) || cl[0];
    const reshape = !!(cut && S[cs] && !cut.def && !(c0 && cut.k === c0.k));
    if (reshape) reshapeSlot(d, W, H, S[cs], cut.k, G.bz, sm, Array.isArray(G.bzo) && G.bzo.length >= 3 ? bezelPoly(G, S[cs], W, H) : null);
    S.forEach((T, i) => { if (reshape && i === cs) return; const [x0, y0, x1, y1] = bbox(T, 1.04, W, H); for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) sm[yy * W + xx] = Math.max(sm[yy * W + xx], slotW(T, xx, yy, 1.02)); });
    x.putImageData(id, 0, 0);
    return sm;
  }

  /* the settings, now that every catalogue is defined (cuts: renamed or switched off in the panel) */
  function withCuts(r) { r.cuts = Array.isArray(r.cuts) ? r.cuts : []; CUTS_DEF.forEach((c) => { if (!r.cuts.some((x) => x.k === c.k)) r.cuts.push(clone(c)); }); return r; }
  C = withCuts(load());

  /* a photo the panel gave for one whole combination (stones of each group, cut, chain, gold colour); matched by the options'
     stone, colour and kind, not their place in the list, so reordering options keeps it */
  function photoFor(it, sel, toM) {
    const list = (it.photos || []).filter((f) => f && f.img); if (!list.length) return null;
    const gs = groupsOf(it), cs = cutsOf(it), ci = selCut(it, sel), cu = ci >= 0 ? cs[ci] : null, co = it.chain && it.chain.opts[sel.chain || 0];
    const pick = gs.map((g, gi) => g.opts[selG(it, sel, gi)]);
    const hit = list.find((f) => (f.metal || '') === (toM || '')
      && gs.every((g, gi) => { const w = (f.g || [])[gi], o = pick[gi]; return w && o && w.s === o.s && w.c === o.c; })
      && (!cs.length || (f.cut || '') === (cu ? cu.k : ''))
      && (!it.chain || (f.chain || '') === (co ? co.k : '')));
    return hit ? hit.img : null;
  }

  /* ---------- an item as the customer chose it ---------- */
  /* sel: { stone: index in it.stone.opts, chain: index in it.chain.opts, metal }  →  canvas of the real photo, worked on */
  async function renderItem(p, it, sel, W) {
    const base = await loadImg(URLOF(p.imgs ? p.imgs[0].src : p.img)), size = W || base.naturalWidth || 900;
    let cv = draw(base, size, size);
    const from = p.metal || 'zard', toM = it.metal && it.metal.recolor && sel.metal ? sel.metal : from;
    const metal = (c, sm) => (toM === from ? c : from === 'sefid' ? whiteMetalTo(c, toM, it.metal.area, sm) : recolorMetal(c, from, toM));
    const gs = groupsOf(it), co = it.chain && it.chain.opts[sel.chain || 0], ci = selCut(it, sel), cut = ci >= 0 ? cutsOf(it)[ci] : null;
    /* real photos the panel gave win over everything made here: first a photo of this whole combination, then a photo of the
       one option that changed, then a photo of the piece in this gold colour */
    const ph = photoFor(it, sel, toM);
    if (ph) return draw(await loadImg(URLOF(ph)), size, size);
    const changed = gs.map((g, gi) => g.opts[selG(it, sel, gi)]).concat(co ? [co] : [], cut ? [cut] : []).filter((o) => o && !o.def);
    if (changed.length === 1 && changed[0].img) { cv = draw(await loadImg(URLOF(changed[0].img)), size, size); return metal(cv, null); }
    const mImg = !changed.length && toM !== from && it.metal && it.metal.imgs && it.metal.imgs[toM];
    if (mImg) return draw(await loadImg(URLOF(mImg)), size, size);
    let sm = null;
    if (it.gems && it.gems.groups) {
      const tex = {};
      for (const [gi, g] of gs.entries()) { const o = g.opts[selG(it, sel, gi)]; if (!o || o.def) continue; const col = colorOf(stoneOf(o.s), o.c); if (col && col.img && !(col.img in tex)) tex[col.img] = await gemTex(URLOF(col.img)); }
      sm = drawGems(cv, draw(base, size, size), it, sel, tex);
    }
    else if (it.stone) { const so = it.stone.opts[selG(it, sel, 0)]; if (so && !so.def) { const st = stoneOf(so.s), col = colorOf(st, so.c); if (col && col.c) recolorStones(cv, it.stone.region, col.c, col.depth); } }
    if (co && co.k !== 'orig') {
      const ch = chainOf(co.k);
      if (ch) {
        /* the piece is cut out of the photo as it is now (stones already recoloured), then laid over the new chain */
        const pend = cutout(cv, it.chain.cut), out = mk(size, size), x = out.getContext('2d'), E = it.chain.ends;
        x.fillStyle = '#fff'; x.fillRect(0, 0, size, size);
        /* art: the chain (a V of two strands) and where its strands meet, at scale k of the canvas */
        let art, ax, ay, k = 1; const pearlEnds = Array.isArray(E) && E.length === 2 && ch.kind === 'pearl';
        if (pearlEnds) { /* pearls follow the piece's own chain, see below */ }
        else if (ch.kind === 'pearl') { const ps = await pearlStrand(size, size, ch, it.chain.scale); art = ps.cv; ax = ps.anchor[0]; ay = ps.anchor[1]; }
        else {
          const cim = await loadImg(URLOF(ch.src)); art = cutout(draw(cim, size, size), ch.poly);
          if (ch.metal && sel.metal && it.metal && it.metal.recolor) art = recolorMetal(art, ch.metal, sel.metal);
          k = (it.chain.scale || 1) * (ch.scale || 1); ax = ch.anchor[0]; ay = ch.anchor[1];
        }
        /* hang the V with its point at (px, py); a point lower than the chain photo's own grows it a little so it still
           reaches the top of the picture; clip: only one strand (a bar takes the left strand at its left end, the right at its right) */
        const hang = (px, py, clip) => {
          const kk = py > ay * size * k ? py / (ay * size) : k, s = size * kk;
          x.save(); if (clip) { x.beginPath(); x.rect(clip[0], 0, clip[1] - clip[0], size); x.clip(); }
          x.drawImage(art, px - ax * s, py - ay * s, s, s); x.restore();
        };
        if (pearlEnds) x.drawImage(await pearlsAlong(size, size, ch, ownStrands(draw(base, size, size), it.chain.cut, E), it.chain.scale), 0, 0);
        else if (Array.isArray(E) && E.length === 2) {
          const lx = E[0][0] * size, ly = E[0][1] * size, rx = E[1][0] * size, ry = E[1][1] * size;
          hang(lx, ly, [0, lx]); hang(rx, ry, [rx, size]);
        } else hang(it.chain.bail[0] * size, it.chain.bail[1] * size, null);
        x.drawImage(pend, 0, 0);
        cv = out;
      }
    }
    return metal(cv, sm);
  }
  /* every choice of an item: its stone groups, the cut, the chain */
  function choices(it, sel) {
    const gs = groupsOf(it), co = it.chain && it.chain.opts[sel.chain || 0], ci = selCut(it, sel), cu = ci >= 0 ? cutsOf(it)[ci] : null;
    return gs.map((g, gi) => g.opts[selG(it, sel, gi)] || {}).concat(co ? [co] : [], cu ? [cu] : []);
  }
  /* price of a chosen item: the product's own price formula on the weight with the changes, plus the stone/chain/cut amounts */
  function itemPrice(p, it, sel, v) {
    const all = choices(it, sel), dw = all.reduce((a, o) => a + (+o.dw || 0), 0), add = all.reduce((a, o) => a + (+o.add || 0), 0);
    const vv = Object.assign({}, v || varsOf(p)[0]); vv.w = Math.max(0.1, (+vv.w || 0) + dw);
    const pc = priceCalc(p, vv);
    return { total: Math.max(0, pc.total + add), w: vv.w, k: vv.k, d: pc.d };
  }
  const isDefault = (it, sel, p) => choices(it, sel).every((o) => !o || o.def) && (!it.metal || !it.metal.recolor || !sel.metal || sel.metal === p.metal);
  /* names: one stone option, a group's choice, the whole stone choice in one line */
  const gemName = (it, gi, i) => { const g = groupsOf(it)[gi], o = g && g.opts[i]; if (!o) return ''; const s = stoneOf(o.s), c = colorOf(s, o.c); return s ? s.n + (c && s.colors.length > 1 ? ' ' + c.n : '') : ''; };
  const optName = (it, kind, i) => {
    if (kind === 'stone') return gemName(it, 0, i);
    const o = it.chain.opts[i]; if (o.k === 'orig') return 'زنجیر خود قطعه'; const ch = chainOf(o.k); return ch ? ch.n : '';
  };
  function stoneLine(it, sel) {
    const gs = groupsOf(it), parts = gs.map((g, gi) => (gs.length > 1 ? g.n + ': ' : '') + gemName(it, gi, selG(it, sel, gi)));
    const ci = selCut(it, sel); if (ci >= 0) parts.push('تراش ' + cutName(cutsOf(it)[ci].k));
    return parts.join('، ');
  }
  /* ---------- finding the stones of a photo, for the panel: coloured stones by their colour, colourless ones by the dense
     sparkle of their facets (smooth metal has light, but not that many sharp changes close together); each found stone
     becomes an ellipse from its own pixels. A proposal: the panel shows it and the stones can be moved or removed. ---------- */
  /* circles in the photo (a bezel, a stone's round outline): every strong edge votes for centres along its gradient,
     at quarter size; the votes for a radius are compared with its circumference */
  function circles(L, W, H, r0, r1) {
    const Q = 4, w = Math.ceil(W / Q), h = Math.ceil(H / Q), gx = new Float32Array(W * H), gy = new Float32Array(W * H), mg = new Float32Array(W * H), vals = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const p = y * W + x, a = L[p - W - 1], b = L[p - W], c = L[p - W + 1], dd = L[p - 1], f = L[p + 1], g = L[p + W - 1], hh = L[p + W], k = L[p + W + 1];
      const X = c + 2 * f + k - a - 2 * dd - g, Y = g + 2 * hh + k - a - 2 * b - c; gx[p] = X; gy[p] = Y; mg[p] = Math.hypot(X, Y); if (mg[p] > 0 && (p & 7) === 0) vals.push(mg[p]);
    }
    vals.sort((a2, b2) => a2 - b2); const thr = vals[Math.floor(vals.length * 0.97)] || 1e9, edges = [];
    for (let p = 0; p < W * H; p++) if (mg[p] > thr) edges.push(p);
    const R = [], rs = Math.max(1, Math.round(r1 / 60)); for (let r = Math.max(4, Math.round(r0)); r <= Math.round(r1); r += rs) R.push(r);
    const acc = R.map(() => new Float32Array(w * h));
    edges.forEach((p) => { const x = p % W, y = (p / W) | 0, ux = gx[p] / mg[p], uy = gy[p] / mg[p];
      R.forEach((r, i) => { for (const sg of [1, -1]) { const cx = Math.round((x + sg * r * ux) / Q), cy = Math.round((y + sg * r * uy) / Q); if (cx >= 0 && cy >= 0 && cx < w && cy < h) acc[i][cy * w + cx] += 1; } }); });
    const sm = acc.map((A, i) => { const B = blur(A, w, h, 1, 1), k = 1 / (2 * Math.PI * R[i]); for (let j = 0; j < B.length; j++) B[j] *= k; return B; });
    const peaks = [];
    for (let i = 0; i < R.length; i++) { const B = sm[i]; for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { const v = B[y * w + x]; if (v <= 0.02) continue;
      let ok = true; for (let j = Math.max(0, i - 2); j <= Math.min(R.length - 1, i + 2) && ok; j++) for (let dy = -3; dy <= 3 && ok; dy++) for (let dx = -3; dx <= 3; dx++) { if (sm[j][(y + dy) * w + x + dx] > v) { ok = false; break; } }
      if (ok) peaks.push({ x: x * Q + Q / 2, y: y * Q + Q / 2, r: R[i], v }); } }
    peaks.sort((a2, b2) => b2.v - a2.v); return peaks;
  }
  function detectGems(cv) {
    const W = cv.width, H = cv.height, d = ctx2(cv).getImageData(0, 0, W, H).data, N = W * H;
    const L = new Float32Array(N), sat = new Float32Array(N), hue = new Float32Array(N), bg = new Uint8Array(N), st = new Int32Array(N); let sp = 0;
    for (let p = 0, i = 0; p < N; p++, i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], [h, s] = rgb2hsv(r, g, b); L[p] = 0.299 * r + 0.587 * g + 0.114 * b; sat[p] = s; hue[p] = h; }
    const isW = (p) => { const i = p * 4; return Math.min(d[i], d[i + 1], d[i + 2]) > 232; };
    const seed = (p) => { if (!bg[p] && isW(p)) { bg[p] = 1; st[sp++] = p; } };
    for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); } for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
    while (sp) { const p = st[--sp], x = p % W; if (x > 0) seed(p - 1); if (x < W - 1) seed(p + 1); if (p >= W) seed(p - W); if (p < N - W) seed(p + W); }
    const nearBg = blur(Float32Array.from(bg), W, H, 4, 1), found = [];
    /* 1. coloured stones: their own colour (not the hues of yellow and rose gold). A big faceted stone breaks into dark facets,
       white sparkles and coloured parts: its holes are filled and pieces of one stone are joined before its oval is fitted. */
    const col = new Uint8Array(N);
    for (let p = 0; p < N; p++) { if (bg[p] || nearBg[p] > 0.02) continue; const h = hue[p], s = sat[p]; if (s > 0.38 && !(h >= 12 && h <= 68) && !(s < 0.6 && h < 12)) col[p] = 1; }
    { const cl = blur(Float32Array.from(col), W, H, 2, 1), m = new Uint8Array(N); for (let p = 0; p < N; p++) m[p] = cl[p] > 0.45 ? 1 : 0;
      const { lab, comps } = components(m, W, H, Math.round(N * 0.0001)), cand = [];
      comps.forEach((c) => {
        /* inside = the component and the holes it closes (what cannot be reached from the edge of its box) */
        const bx0 = Math.max(0, c.x0 - 1), by0 = Math.max(0, c.y0 - 1), bx1 = Math.min(W - 1, c.x1 + 1), by1 = Math.min(H - 1, c.y1 + 1), bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
        const out = new Uint8Array(bw * bh), q = new Int32Array(bw * bh); let qn = 0;
        const own = (x, y) => lab[y * W + x] === c.id, push = (x, y) => { const k = (y - by0) * bw + (x - bx0); if (!out[k] && !own(x, y)) { out[k] = 1; q[qn++] = k; } };
        for (let x = bx0; x <= bx1; x++) { push(x, by0); push(x, by1); } for (let y = by0; y <= by1; y++) { push(bx0, y); push(bx1, y); }
        while (qn) { const k = q[--qn], x = (k % bw) + bx0, y = ((k / bw) | 0) + by0; if (x > bx0) push(x - 1, y); if (x < bx1) push(x + 1, y); if (y > by0) push(x, y - 1); if (y < by1) push(x, y + 1); }
        let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, hx = 0, hy = 0, ss = 0;
        for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { if (out[(y - by0) * bw + (x - bx0)]) continue; const p = y * W + x; n++; sx += x; sy += y; sxx += x * x; syy += y * y;
          if (col[p]) { const a = (hue[p] * Math.PI) / 180; hx += Math.cos(a) * sat[p]; hy += Math.sin(a) * sat[p]; ss += sat[p]; } }
        /* its edge in every direction, from the middle of its area (for a stone that is not an oval) */
        const gx = sx / n, gy = sy / n, NR = 48, rays = [];
        for (let k = 0; k < NR; k++) { const th = (k / NR) * Math.PI * 2, c = Math.cos(th), s2 = Math.sin(th); let r = 0;
          for (let t = 0.5; t < Math.max(bw, bh); t += 0.5) { const x = Math.round(gx + t * c), y = Math.round(gy + t * s2); if (x < bx0 || y < by0 || x > bx1 || y > by1 || out[(y - by0) * bw + (x - bx0)]) break; r = t; }
          rays.push(r); }
        cand.push({ n, sx, sy, sxx, syy, hx, hy, ss, rays, gx, gy });
      });
      const fit = (c) => { const cx = c.sx / c.n, cy = c.sy / c.n; return { cx, cy, ax: 2 * Math.sqrt(Math.max(1, c.sxx / c.n - cx * cx)), ay: 2 * Math.sqrt(Math.max(1, c.syy / c.n - cy * cy)) }; };
      const hueOf = (c) => { let h = (Math.atan2(c.hy, c.hx) * 180) / Math.PI; if (h < 0) h += 360; return h; };
      /* pieces of one stone: one lies within the other's oval, or they touch and have the same colour */
      for (let merged = true; merged;) {
        merged = false;
        for (let a = 0; a < cand.length && !merged; a++) for (let b = a + 1; b < cand.length && !merged; b++) {
          const A = fit(cand[a]), B = fit(cand[b]), dh = Math.abs(((hueOf(cand[a]) - hueOf(cand[b]) + 540) % 360) - 180);
          const inA = ((B.cx - A.cx) / (A.ax * 1.1)) ** 2 + ((B.cy - A.cy) / (A.ay * 1.1)) ** 2 <= 1, inB = ((A.cx - B.cx) / (B.ax * 1.1)) ** 2 + ((A.cy - B.cy) / (B.ay * 1.1)) ** 2 <= 1;
          const touch = Math.hypot(A.cx - B.cx, A.cy - B.cy) < (Math.max(A.ax, A.ay) + Math.max(B.ax, B.ay)) * 0.62 && dh < 35;
          if (inA || inB || touch) { const P = cand[a], Q = cand[b]; ['n', 'sx', 'sy', 'sxx', 'syy', 'hx', 'hy', 'ss'].forEach((k) => { P[k] += Q[k]; }); P.rays = null; cand.splice(b, 1); merged = true; }
        }
      }
      cand.forEach((c) => {
        const { cx, cy, ax, ay } = fit(c), fill = c.n / (Math.PI * ax * ay), asp = Math.max(ax, ay) / Math.min(ax, ay);
        if (fill < 0.6 || asp > 2.2 || Math.min(ax, ay) < 5 || Math.max(ax, ay) > W * 0.42) return;
        const g = { x: cx, y: cy, rx: ax + 1.5, ry: ay + 1.5, color: true, how: 'colour', hue: Math.round(hueOf(c)), sat: Math.round((Math.hypot(c.hx, c.hy) / Math.max(1e-6, c.ss)) * (c.ss / Math.max(1, c.n)) * 100) / 100 };
        /* not an oval (a heart, a pear, a marquise …): its own edge becomes its outline, and the cut it looks like is named */
        if (c.rays && Math.min(ax, ay) > W * 0.045) {
          const NR = c.rays.length, pts = c.rays.map((r, k) => [c.gx + (r + 0.5) * Math.cos((k / NR) * Math.PI * 2), c.gy + (r + 0.5) * Math.sin((k / NR) * Math.PI * 2)]);
          const re = c.rays.map((r, k) => 1 / Math.hypot(Math.cos((k / NR) * Math.PI * 2) / (ax + 1.5), Math.sin((k / NR) * Math.PI * 2) / (ay + 1.5))), mr = re.reduce((a2, b2) => a2 + b2, 0) / NR;
          const off = Math.max(...c.rays.map((r, k) => Math.abs(r + 0.5 - re[k]))) / mr;
          if (off > 0.14) {
            const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), B = { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, rx: (Math.max(...xs) - Math.min(...xs)) / 2, ry: (Math.max(...ys) - Math.min(...ys)) / 2 };
            let best = '', bs = Infinity;
            ['heart', 'pear', 'marquise', 'cushion', 'square', 'oval'].forEach((k) => { const F = fitCut(k, B).map(([x, y]) => [x - c.gx, y - c.gy]); let e = 0;
              for (let j = 0; j < NR; j++) e += Math.abs((rayHit(F, (j / NR) * Math.PI * 2) || 0) - (c.rays[j] + 0.5)); e /= NR * mr; if (e < bs) { bs = e; best = k; } });
            g.shape = best; g.poly = pts.filter((_, k) => k % 2 === 0).map(([x, y]) => [Math.round((x / W) * 10000) / 10000, Math.round((y / H) * 10000) / 10000]);
            g.x = B.cx; g.y = B.cy; g.rx = B.rx; g.ry = B.ry;
          }
        }
        found.push(g);
      }); }
    const near = (x, y, r) => found.some((g) => Math.hypot(g.x - x, g.y - y) < (Math.max(g.rx, g.ry) + r) * 0.8);
    /* 2. a row where coloured stones alternate: the colourless ones sit in the gaps, as big as their neighbours */
    if (found.length >= 2) {
      const row = found.slice().sort((a, b) => a.x - b.x);
      for (let i = 0; i + 1 < row.length; i++) {
        const A = row[i], B = row[i + 1], gap = B.x - A.x - A.rx - B.rx, dia = (A.rx + B.rx);
        if (Math.abs(A.y - B.y) < (A.ry + B.ry) * 0.5 && gap > dia * 0.6 && gap < dia * 1.6) {
          const x = (A.x + B.x) / 2, y = (A.y + B.y) / 2; if (!near(x, y, 4)) found.push({ x, y, rx: Math.min(gap / 2 - 1, (A.rx + B.rx) / 2 * 0.92), ry: (A.ry + B.ry) / 2, color: false, how: 'gap' });
        }
      }
    }
    /* 3. round outlines (a bezel, a stone in a cup), as big as the stones already found, or any size when none were */
    const cs = found.filter((g) => g.color), mr = cs.length ? cs.map((g) => (g.rx + g.ry) / 2).sort((a, b) => a - b)[cs.length >> 1] : 0;
    const pk = circles(L, W, H, mr ? mr * 0.7 : W * 0.013, mr ? mr * 1.3 : W * 0.067), top = pk.length ? pk[0].v : 0;
    pk.forEach((c) => {
      if (c.v < top * 0.55 || found.length >= 24 || near(c.x, c.y, c.r)) return;
      let n = 0, ss = 0; for (let y = Math.round(c.y - c.r * 0.6); y <= c.y + c.r * 0.6; y += 2) for (let x = Math.round(c.x - c.r * 0.6); x <= c.x + c.r * 0.6; x += 2) { const p = y * W + x; if (p < 0 || p >= N || bg[p]) { n = -1e9; break; } ss += sat[p]; n++; }
      if (n < 4) return; found.push({ x: c.x, y: c.y, rx: c.r, ry: c.r, color: ss / n > 0.3, how: 'circle' });
    });
    found.sort((a, b) => a.x - b.x);
    /* one stone alone in a ring: how far its bezel goes, measured upwards where the photo is clean */
    let bz = 0;
    if (found.length === 1) {
      const g = found[0], ds = [];
      for (let a = 60; a <= 120; a += 6) { const t = (a * Math.PI) / 180, E = 1 / Math.hypot(Math.cos(t) / g.rx, Math.sin(t) / g.ry);
        for (let k = E; k < E + g.rx * 1.2; k += 0.5) { const yy = Math.round(g.y - k * Math.sin(t)), xx = Math.round(g.x + k * Math.cos(t)); if (yy < 0 || yy >= H || xx < 0 || xx >= W) break; if (bg[yy * W + xx]) { ds.push(k - E); break; } } }
      if (ds.length) { ds.sort((a, b) => a - b); bz = Math.min(1.5, Math.max(1.03, 1 + (ds[ds.length >> 1] - 0.5) / g.rx)); }
    }
    return { gems: found.map((g) => ({ s: [g.x / W, g.y / H, g.rx / W, g.ry / W].map((v) => Math.round(v * 10000) / 10000).concat(g.poly ? [g.poly] : []), color: g.color, how: g.how, hue: g.hue, sat: g.sat, shape: g.shape || '' })), bz };
  }
  /* ---------- the builder: a pendant on a chain of the customer's choice, or a charm on a bracelet ---------- */
  const pendants = (c) => Object.entries((c || C).items || {}).filter(([id, it]) => it && it.on && it.chain && (it.chain.cut || []).length > 2 && it.chain.bail && !it.chain.ends && typeof byId === 'function' && byId(+id)).map(([id, it]) => ({ pid: +id, it, p: byId(+id) }));
  const bases = (c) => ((c || C).build.wrist.bases || []).filter((b) => b.on !== false && b.hang && typeof byId === 'function' && byId(b.pid)).map((b) => Object.assign({ p: byId(b.pid) }, b));
  const pieceW = (pe) => (pe ? (+pe.it.chain.pw > 0 ? +pe.it.chain.pw : Math.max(0.4, Math.round((pe.p.w || 1) * 0.45 * 10) / 10)) : 0);
  /* b: { t: 'neck'|'wrist', pend, chain, len, base, wrist, metal } → canvas from the real photos */
  async function renderBuild(b, W) {
    W = W || 900; const out = mk(W, W), x = out.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, W);
    const pe = pendants().find((q) => q.pid === +b.pend), metal = b.metal || 'zard';
    let pend = null, bx = 0, by = 0;
    if (pe) {
      const im = await loadImg(URLOF(pe.p.imgs ? pe.p.imgs[0].src : pe.p.img)); pend = cutout(draw(im, W, W), pe.it.chain.cut);
      if (pe.p.metal !== metal) pend = recolorMetal(pend, pe.p.metal || 'zard', metal);
      bx = pe.it.chain.bail[0] * W; by = pe.it.chain.bail[1] * W;
    }
    if (b.t === 'wrist') {
      const ba = bases().find((q) => q.pid === +b.base) || bases()[0]; if (!ba) return out;
      const im = await loadImg(URLOF(ba.p.imgs ? ba.p.imgs[0].src : ba.p.img)); let bc = draw(im, W, W);
      if (ba.p.metal !== metal) bc = recolorMetal(bc, ba.p.metal || 'zard', metal);
      x.drawImage(bc, 0, 0);
      if (pend) { const k = +ba.cs || 1, hx = ba.hang[0] * W, hy = ba.hang[1] * W; x.save(); x.shadowColor = 'rgba(0,0,0,.12)'; x.shadowBlur = W * 0.008; x.shadowOffsetY = W * 0.004; x.drawImage(pend, hx - bx * k, hy - by * k, W * k, W * k); x.restore(); }
      return out;
    }
    const ch = chainOf(b.chain) || CHAINS_DEF[0];
    if (!pe) return out;
    if (ch.kind === 'pearl') { const ps = await pearlStrand(W, W, ch, 1); x.drawImage(ps.cv, bx - ps.anchor[0] * W, by - ps.anchor[1] * W); }
    else { const cim = await loadImg(URLOF(ch.src)); let cc = cutout(draw(cim, W, W), ch.poly); if (ch.metal && ch.metal !== metal) cc = recolorMetal(cc, ch.metal, metal); const k = ch.scale || 1; x.drawImage(cc, bx - ch.anchor[0] * W * k, by - ch.anchor[1] * W * k, W * k, W * k); }
    x.drawImage(pend, 0, 0);
    return out;
  }
  function buildPrice(b, S) {
    const B = (S || C).build, pe = pendants(S).find((q) => q.pid === +b.pend);
    let w = 0, acc = 0;
    if (b.t === 'wrist') { const ba = bases(S).find((q) => q.pid === +b.base); if (ba) w += (+ba.p.w || 0) * ((+b.wrist || 17) / 17); if (pe) { w += pieceW(pe); acc += +pe.p.acc || 0; } }
    else { const ch = chainOf(b.chain, S) || CHAINS_DEF[0], L = +b.len || B.neck.def || 45; w += (+ch.gpc || 0) * L; acc += (+ch.ppc || 0) * L; if (pe) { w += pieceW(pe); acc += +pe.p.acc || 0; } }
    const pseudo = { id: -2, karat: +B.karat || 18, w, ojrat: B.oj.v, ojratT: B.oj.t, acc };
    const pc = priceCalc(pseudo, { k: +B.karat || 18, w, size: '' }, undefined, null, true);
    return { total: pc.total, w: Math.round(w * 100) / 100 };
  }
  /* written pendant price: weight from the design + chain by length, through the store's price formula */
  function platePrice(r, o, S) {
    const P = (S || C).plate, ch = o.chain && o.chain !== 'none' ? (o.chain === 'cableB' ? 0.075 : 0.045) * (+o.len || 45) : 0;
    const w = Math.max(+P.minW || 0, r.w) + ch;
    const pseudo = { id: -1, karat: +P.karat || 18, w, ojrat: P.oj.v, ojratT: P.oj.t, acc: 0 };
    const pc = priceCalc(pseudo, { k: +P.karat || 18, w, size: '' }, undefined, null, true);
    return { total: pc.total, w: Math.round(w * 100) / 100, piece: Math.round(Math.max(+P.minW || 0, r.w) * 10) / 10, chain: Math.round(ch * 10) / 10 };
  }

  return {
    KEY, DEF, FONTS, SHAPES, METAL_F0, get C() { return C; }, set C(v) { C = v; }, load: () => withCuts(load()), save, reload() { C = withCuts(load()); return C; },
    shapeSvg, fontOf, shapeOf, stoneOf, chainOf, colorOf, itemOf, isFa, loadFont, fontCss,
    renderPlate, renderItem, itemPrice, platePrice, isDefault, optName, gemName, stoneLine, groupsOf, selG, cutsOf, selCut, cutName, cutSvg, CUTS, CUTS_DEF, cutPoly, choices,
    drawGems, gemTex, photoSlot, whiteMetalTo, reshapeSlot, slotPx, slotsOf, bezelPoly, bezelFromPhoto, smoothClosed, outlineAt, polyAt, detectGems, renderBuild, buildPrice, pendants, bases, pieceW, BUILD_DEF,
    loadImg, draw, recolorMetal, recolorStones, stoneWeights, cutout, polyMask, pearlStrand, mk, URLOF, PAGE_DEF, PLATE_DEF, STONES_DEF, CHAINS_DEF
  };
})();
window.ATL = ATL;

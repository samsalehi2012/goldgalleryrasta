/* Rasta store data, shared by the store (index.html) and the admin panel (admin.html).
   The defaults below are demo content. Whatever the admin panel saves lives in localStorage «rasta2-db»;
   uploaded pictures live in IndexedDB «rasta-media». In the final store all of this comes from the server. */
const RDB_KEY = 'rasta2-db';
/* one-time wording update (Dec 2026) in what this browser already saved: the customer sees a plain «تخفیف»
   (it still comes off the making charge) and Rasta's stones are «الماس», not «برلیان» */
(() => { try {
  if (localStorage.getItem('rasta2-txt1')) return;
  const fix = (v) => v.split('تخفیف اجرت').join('تخفیف').split('برلیان').join('الماس');
  ['rasta2-db', 'rasta2-cms', 'rasta2-atl', 'rasta2-atl-draft', 'rasta2-atl-build', 'rasta2-designs', 'rasta2-requests', 'rasta2-orders'].forEach((k) => {
    const v = localStorage.getItem(k); if (v) { const w = fix(v); if (w !== v) localStorage.setItem(k, w); }
  });
  localStorage.setItem('rasta2-txt1', '1');
} catch (e) { /* storage blocked: nothing to update */ } })();
const RDB = (() => { try { return JSON.parse(localStorage.getItem(RDB_KEY) || 'null') || {}; } catch (e) { return {}; } })();

/* ---------- pictures: assets, uploads (IndexedDB) ---------- */
const MEDIA = {};
const RMedia = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res) => {
      try { const r = indexedDB.open('rasta-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => res(null); } catch (e) { res(null); }
    });
  },
  async load() {
    const db = await this.open(); if (!db) return;
    await new Promise((res) => {
      try { const rq = db.transaction('m', 'readonly').objectStore('m').openCursor(); rq.onsuccess = () => { const c = rq.result; if (c) { MEDIA[c.key] = URL.createObjectURL(c.value); c.continue(); } else res(); }; rq.onerror = () => res(); } catch (e) { res(); }
    });
  },
  /* store a picture; returns a key like «m:abc123» to put in the data */
  async put(blob) {
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), db = await this.open();
    if (!db) return await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(''); fr.readAsDataURL(blob); });
    await new Promise((res, rej) => { try { const tx = db.transaction('m', 'readwrite'); tx.objectStore('m').put(blob, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); } catch (e) { rej(e); } });
    MEDIA[id] = URL.createObjectURL(blob);
    return 'm:' + id;
  },
  async del(key) { if (!key || !key.startsWith('m:')) return; const db = await this.open(); if (!db) return; try { db.transaction('m', 'readwrite').objectStore('m').delete(key.slice(2)); } catch (e) { /* ignore */ } }
};
const mediaReady = RMedia.load();
const IMG = (k) => (!k ? '' : k.startsWith('m:') ? (MEDIA[k.slice(2)] || '') : /^(data:|https?:|blob:)/.test(k) ? k : 'assets/img/' + k + '.webp');

/* ---------- small helpers ---------- */
const FA_D = '۰۱۲۳۴۵۶۷۸۹';
const toFa = (x) => String(x).replace(/\d/g, (d) => FA_D[d]);
const toEn = (x) => String(x || '').replace(/[۰-۹]/g, (d) => FA_D.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const JM = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const jparts = (d) => { try { const f = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(d), g = (t) => parseInt(f.find((x) => x.type === t).value, 10); return [g('year'), g('month'), g('day')]; } catch (e) { return null; } };
const jdate = (t, year) => { const q = jparts(new Date(t)); return q ? toFa(q[2]) + ' ' + JM[q[1] - 1] + (year ? ' ' + toFa(q[0]) : '') : ''; };
/* Persian name → latin slug for addresses (finglish) */
const TR = { 'ا': 'a', 'آ': 'a', 'أ': 'a', 'ب': 'b', 'پ': 'p', 'ت': 't', 'ث': 's', 'ج': 'j', 'چ': 'ch', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'ژ': 'zh', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'z', 'ط': 't', 'ظ': 'z', 'ع': '', 'غ': 'gh', 'ف': 'f', 'ق': 'gh', 'ک': 'k', 'ك': 'k', 'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n', 'و': 'v', 'ه': 'h', 'ة': 'h', 'ی': 'i', 'ي': 'i', 'ئ': 'i', 'ء': '', '‌': '-', ' ': '-' };
const slugify = (t) => toEn(t).split('').map((ch) => (ch in TR ? TR[ch] : /[a-z0-9-]/i.test(ch) ? ch.toLowerCase() : '-')).join('').replace(/-+/g, '-').replace(/^-|-$/g, '');

/* ---------- defaults (demo content) ---------- */
const CATS_DEF = [
  { slug: 'halghe', name: 'حلقه', img: 'pr/1' }, { slug: 'angoshtar', name: 'انگشتر', img: 'pr/3' },
  { slug: 'dastband', name: 'دستبند', img: 'pr/6' }, { slug: 'bangle', name: 'بنگل', img: 'pr/14' },
  { slug: 'alangoo', name: 'النگو', img: 'pr/16' }, { slug: 'goshvare', name: 'گوشواره', img: 'pr/17' },
  { slug: 'gardanband', name: 'گردنبند', img: 'pr/20' }, { slug: 'pelak', name: 'پلاک', img: 'pr/29' },
  { slug: 'accessory', name: 'اکسسوری', img: 'pr/35' }
];
/* [id, name, category, note, ring sizes?] — photo pr/<id>.webp on white, on-model pr/<id>m.webp */
const P_RAW = [
  [1, 'حلقه‌ی گره دوردیفه', 'halghe', 'دو رشته‌ی طلای زرد که در میانه گره می‌خورند.', 1],
  [2, 'حلقه‌ی سیمی دوسر', 'halghe', 'حلقه‌ی ظریف سیمی با دو سر تخت.', 1],
  [3, 'انگشتر گره نگین‌دار', 'angoshtar', 'گره‌ی طلای زرد با ردیفی از نگین روی آن.', 1],
  [4, 'انگشتر گره', 'angoshtar', 'گره‌ی ساده و براق طلای زرد.', 1],
  [5, 'انگشتر ضربدری دورنگ', 'angoshtar', 'ضربدرهای طلای زرد روی رکاب طلای سفید.', 1],
  [6, 'دستبند زنجیر', 'dastband', 'حلقه‌های زنجیری درشت با گوی‌های طلا.'],
  [7, 'دستبند زنجیر ریز', 'dastband', 'زنجیر ظریف با حلقه‌های گوی‌دار.'],
  [8, 'دستبند زنجیر دوردور', 'dastband', 'زنجیر درشت که دو دور دور مچ می‌چرخد.'],
  [9, 'دستبند خط', 'dastband', 'میله‌ی باریک طلا روی زنجیر ظریف.'],
  [10, 'دستبند خط طلای رز', 'dastband', 'میله‌ی باریک طلای رز روی زنجیر ظریف.'],
  [11, 'دستبند گره طلای رز', 'dastband', 'گره‌ی کوچک طلای رز روی زنجیر ظریف.'],
  [12, 'دستبند نگین‌های پراکنده', 'dastband', 'زنجیر ظریف با نگین‌هایی در فاصله‌های برابر.'],
  [13, 'دستبند قلب باز', 'dastband', 'آویز قلب باز روی زنجیر ظریف.'],
  [14, 'بنگل سیمی پهن', 'bangle', 'بنگل سیمی با دو سر تخت و پهن.'],
  [15, 'بنگل گره', 'bangle', 'بنگل سیمی با گره‌ی طلا در میانه.'],
  [16, 'النگوی سیمی', 'alangoo', 'النگوی دوسیمه‌ی ظریف با دو سر تخت.'],
  [17, 'گوشواره‌ی زنجیری', 'goshvare', 'دو حلقه‌ی زنجیری با گوی‌های طلا.'],
  [18, 'گوشواره‌ی زنجیری بزرگ', 'goshvare', 'حلقه‌های زنجیری درشت با گوی‌های طلا.'],
  [19, 'گوشواره‌ی قطره', 'goshvare', 'قطره‌ی براق طلا که دور لاله‌ی گوش می‌پیچد.'],
  [20, 'گردنبند زنجیر درشت', 'gardanband', 'حلقه‌های زنجیری که به سمت میانه درشت‌تر می‌شوند.'],
  [21, 'گردنبند زنجیر', 'gardanband', 'حلقه‌های زنجیری هم‌اندازه با گوی‌های طلا.'],
  [22, 'گردنبند قلب و مروارید', 'gardanband', 'قلب باز و آویز مروارید روی زنجیر بلند.'],
  [23, 'گردنبند گره نگین‌دار', 'gardanband', 'گره‌ی نگین‌دار روی زنجیر ظریف.'],
  [24, 'گردنبند گره بلند', 'gardanband', 'گره‌ی طلا با دو سر نگین‌دار.'],
  [25, 'گردنبند زنجیری طلای رز', 'gardanband', 'حلقه‌ی زنجیری طلای رز روی زنجیر دوتایی.'],
  [26, 'گردنبند لبخند', 'gardanband', 'خط خمیده‌ی ظریف، مثل یک لبخند.'],
  [27, 'گردنبند لبخند پهن', 'gardanband', 'خط خمیده‌ی پهن‌تر با دو سر تخت.'],
  [28, 'گردنبند لبخند طلای رز', 'gardanband', 'خط خمیده‌ی طلای رز با دو سر تخت.'],
  [29, 'پلاک قلب باز', 'pelak', 'قلب باز طلای زرد روی زنجیر ظریف.'],
  [30, 'پلاک قلب باز کوچک', 'pelak', 'قلب باز کوچک روی زنجیر ظریف.'],
  [31, 'پلاک دوحلقه', 'pelak', 'دو حلقه‌ی زنجیری در هم، روی زنجیر دوتایی.'],
  [32, 'پلاک حرف', 'pelak', 'حرف دلخواه شما با طلای زرد.'],
  [33, 'پلاک دانه', 'pelak', 'دانه‌ی توپر و براق طلا.'],
  [34, 'پلاک دانه‌ی کوچک', 'pelak', 'دانه‌ی کوچک و براق طلا.'],
  [35, 'دستبند بند قرمز با قلب', 'accessory', 'بند قرمز با قلب باز طلا.'],
  [36, 'انگشتر تک‌نگین قاب‌دار', 'angoshtar', 'رکاب باریک طلای سفید با یک نگین الماس در قاب گرد.', 1],
  [37, 'انگشتر ردیفی یاقوت کبود و الماس', 'angoshtar', 'هفت نگین گرد روی رکاب طلای سفید؛ یاقوت کبود و الماس یکی در میان.', 1]
].map(([id, name, cat, note, sizes]) => ({ id, name, cat, note, sizes: !!sizes, img: 'pr/' + id, alt: id === 29 ? null : 'pr/' + id + 'm' }));
const WT = [0, 3.4, 1.9, 4.1, 3.6, 4.8, 14.5, 5.2, 18.6, 2.4, 2.4, 2.9, 2.1, 3.3, 9.8, 8.7, 6.4, 6.2, 9.4, 3.1, 24.5, 16.8, 5.6, 4.4, 5.1, 7.9, 3.2, 4.6, 3.4, 4.2, 2.3, 5.7, 1.8, 2.6, 1.4, 1.1, 1.6, 3.2];
/* photographed in white gold; stones paid apart from the gold (متعلقات, toman, sample amounts) */
const WHITE = [36, 37], P_STONEPR = { 36: 14800000, 37: 21600000 };
const STONED = [3, 12, 22, 23, 24, 36, 37], ALLCOLORS = [2, 9, 12, 16, 19, 23, 26, 29, 30, 32, 33, 34], TO_ORDER = [5, 6, 8, 14, 18, 20, 21];
P_RAW.forEach((p) => {
  p.w = WT[p.id];
  p.stone = STONED.includes(p.id);
  p.metal = WHITE.includes(p.id) ? 'sefid' : /رز/.test(p.name) ? 'roz' : /دورنگ/.test(p.name) ? 'sefid' : 'zard';
  p.metals = WHITE.includes(p.id) ? ['sefid', 'zard', 'roz'] : ALLCOLORS.includes(p.id) ? ['zard', 'sefid', 'roz'] : /دورنگ/.test(p.name) ? ['zard', 'sefid'] : [p.metal];
  p.ready = !TO_ORDER.includes(p.id);
  if (P_STONEPR[p.id]) p.acc = P_STONEPR[p.id];
});
const COLS_DEF = [
  { slug: 'iran-bastan', name: 'ایران باستان', img: 'feature_iran', ids: [14, 20, 8, 18, 33, 5, 6], feat: true, featText: 'نقش‌ها و فرم‌های کهن ایران، با طلای ۱۸ عیار.', featImg: 'feature_iran', featAlt: 'دو انگشتر زنجیری طلا روی ساتن فیروزه‌ای', story: ['الهام این کالکشن از نقش‌برجسته‌ها، زنجیرها و زیورهای ایران باستان است؛ فرم‌هایی که هزاران سال پیش نشانه‌ی جایگاه و هویت بودند.', 'طراحان رستا این نقش‌ها را ساده‌تر و سبک‌تر کرده‌اند تا بشود هر روز به تن کرد. همه‌ی قطعه‌ها با طلای ۱۸ عیار در کارگاه رستا ساخته می‌شوند.'] },
  { slug: 'baluchestan', name: 'بلوچستان', img: 'feature_baluch', ids: [35, 22, 12, 19, 30, 25, 13], feat: true, featText: 'بافت و رنگ سوزن‌دوزی بلوچ، در قطعه‌هایی از طلای ۱۸ عیار.', featImg: 'feature_baluch', featAlt: 'دستبند بافت طلا با سگک نگین‌دار و گل‌های زرد', story: ['رنگ‌ها و نقش‌های سوزن‌دوزی بلوچ، هنری که نسل به نسل دست‌به‌دست شده، الهام این کالکشن است.', 'بافت‌های ریز و تکرار نقش‌ها در طلا ترجمه شده‌اند؛ ظریف، دست‌ساز و ماندگار.'] },
  { slug: 'zanjir', name: 'زنجیر', img: 'banner_m', ids: [6, 17, 20, 7, 18, 21, 8, 25, 31], story: ['زنجیر ساده‌ترین و قدیمی‌ترین فرم جواهر است. در این کالکشن حلقه‌ها درشت و ریز می‌شوند، گوی می‌گیرند و دور مچ و گردن می‌پیچند.'] },
  { slug: 'gereh', name: 'گره', img: 'pr/4m', ids: [3, 23, 1, 24, 15, 4, 11], story: ['گره نشانه‌ی پیوند است. قطعه‌های این کالکشن با یک گره‌ی طلا، ساده یا نگین‌دار، شکل گرفته‌اند.'] },
  { slug: 'ghalb', name: 'قلب', img: 'p4', ids: [29, 22, 13, 30, 35], story: ['قلب‌های باز و سبک روی زنجیرهای ظریف؛ برای هدیه دادن، یا برای به یاد داشتن کسی که دوستش دارید.'] },
  { slug: 'minimal', name: 'مینیمال', img: 'pr/26m', ids: [26, 9, 2, 33, 16, 27, 12, 19, 14, 32, 28, 10, 34, 5], story: ['خط‌های ساده و فرم‌های کوچک و براق؛ قطعه‌هایی که هر روز به تن می‌کنید و کنار هم خوب می‌نشینند.'] }
];
const LISTS_DEF = {
  loved: [23, 29, 6, 17, 3, 20, 19, 13, 33, 14, 22, 12],
  best: [26, 29, 17, 3, 6, 16, 32, 19, 13, 24, 2],
  fresh: [37, 36, 24, 25, 15, 11, 10, 28, 18, 31, 1],
  gifts: [29, 26, 13, 35, 32, 17, 19, 23, 30, 12],
  wedding: [1, 2, 36, 37, 3, 4, 5, 23, 24, 15, 19, 12]
};
const PLURAL_DEF = { halghe: 'حلقه‌ها', angoshtar: 'انگشترها', dastband: 'دستبندها', bangle: 'بنگل‌ها', alangoo: 'النگوها', goshvare: 'گوشواره‌ها', gardanband: 'گردنبندها', pelak: 'پلاک‌ها', accessory: 'اکسسوری‌ها' };
const CATIMG_DEF = { wedding: 'pr/2m', angoshtar: 'pr/3m', gardanband: 'pr/21m', goshvare: 'pr/17m', dastband: 'pr/9m', halghe: 'pr/1m', bangle: 'pr/14m', alangoo: 'pr/16m', pelak: 'pr/30m', accessory: 'pr/35m' };
/* what kind of size a category's pieces take; the panel changes it per category (none = no size, e.g. earrings) */
const SIZEK_DEF = { halghe: 'ring', angoshtar: 'ring', dastband: 'wrist', bangle: 'bangle', alangoo: 'bangle' };
const CAT2TYPE_DEF = { angoshtar: 'انگشتر', halghe: 'حلقه', gardanband: 'گردنبند', pelak: 'آویز', dastband: 'دستبند', bangle: 'بنگل', alangoo: 'النگو', goshvare: 'گوشواره', accessory: 'سایر' };
/* default banner per category: image, focus, short text (all editable in the panel) */
const CATDEF = {
  wedding: ['pr/2m', 'center 40%', 'حلقه‌های ست، انگشتر و سرویس عقد از طلای ۱۸ عیار. ست دلخواهتان را اینجا نمی‌بینید؟ رستا آن را برایتان می‌سازد.'],
  shop: ['edit_life', 'center 38%', 'همه‌ی جواهرات طلای ۱۸ عیار رستا، از انگشتر و گردنبند تا دستبند و گوشواره؛ با فاکتور رسمی و قیمت بر اساس نرخ روز.', 'center 22%'],
  halghe: ['pr/2m', 'center 38%', 'حلقه‌های ساده و گره‌دار طلای ۱۸ عیار؛ برای هر روز، یا برای پیوندی که می‌ماند.'],
  angoshtar: ['pr/1m', 'center 45%', 'انگشترهای طلای ۱۸ عیار، ساده یا نگین‌دار، ساخت کارگاه رستا. سایز یا طرح دیگری می‌خواهید؟ سفارش دهید.'],
  dastband: ['pr/12m', 'center 55%', 'از زنجیرهای ظریف تا حلقه‌های درشت؛ دستبندهای طلای ۱۸ عیار با فاکتور رسمی.'],
  bangle: ['pr/14m', 'center 60%', 'بنگل‌های سیمی و پهن طلا که تنها یا کنار هم به دست می‌آیند.'],
  alangoo: ['pr/16m', 'center 55%', 'النگوهای ظریف طلای ۱۸ عیار؛ برای هر روز، یا کنار بنگل و دستبند.'],
  goshvare: ['pr/18m', 'center 40%', 'گوشواره‌های حلقه‌ای، زنجیری و قطره‌ای طلای ۱۸ عیار.'],
  gardanband: ['pr/20m', 'center 42%', 'گردنبندهای زنجیری، آویزدار و ظریف طلای ۱۸ عیار؛ قیمت هر قطعه بر اساس وزن و نرخ روز طلا.'],
  pelak: ['pr/30m', 'center 45%', 'آویزهای طلای ۱۸ عیار؛ قلب، دانه، حلقه و طرح‌های دلخواه شما.'],
  accessory: ['pr/35m', 'center 55%', 'بندها و قطعه‌های سبک با جزئیات طلا، برای هدیه یا هر روز.'],
  /* banners of the other store pages (lists, blog, portfolio, text pages) */
  'gifts-list': ['gift_heart', 'center 50%', 'هدیه‌هایی از طلای ۱۸ عیار برای تولد، سالگرد و هر روزی که می‌خواهید به یاد بماند.'],
  'new-list': ['p4', 'center 45%', 'تازه‌ترین قطعه‌های کارگاه رستا.'],
  'loved-list': ['hero_d', 'center 40%', 'قطعه‌هایی که بیشتر از همه پسندیده شده‌اند.'],
  'best-list': ['pr/21m', 'center 40%', 'پرفروش‌ترین جواهرات طلای رستا.'],
  offers: ['banner_m', 'center 45%', ''],
  blog: ['edit_life', 'center 30%', 'راهنمای خرید، سایز و نگهداری طلا؛ پاسخ پرسش‌هایی که مشتری‌ها از ما می‌پرسند.'],
  work: ['feature_iran', 'center 50%', 'قطعه‌هایی که رستا برای مشتری‌ها ساخته است، با اجازه‌ی خودشان. طرحی مثل این‌ها در ذهن دارید؟ سفارش دهید.'],
  'page-about': ['hero_bespoke_d', 'center 50%', 'گالری و کارگاه ساخت جواهرات طلای ۱۸ عیار.'],
  'page-faq': ['pr/21m', 'center 40%', 'پاسخ پرسش‌های رایج درباره‌ی قیمت، سفارش اختصاصی و ارسال.'],
  'page-shipping': ['banner_m', 'center 50%', 'ارسال بیمه‌شده، و شرایط بازگشت و تعویض.'],
  'page-warranty': ['pr/1m', 'center 45%', 'اصالت طلا و فاکتور رسمی برای هر قطعه.'],
  'page-terms': ['pr/7m', 'center 50%', 'شرایط استفاده از فروشگاه اینترنتی رستا.'],
  'page-privacy': ['pr/16m', 'center 50%', 'اطلاعاتی که از شما می‌گیریم و چطور نگه داشته می‌شود.'],
  /* size guide pages: the banner text is the one line under the title */
  'page-size-guide': ['pr/1m', 'center 40%', 'سایز انگشتر، دستبند و النگوی خودتان را در خانه، با گوشی یا لپ‌تاپ پیدا کنید.'],
  'page-ring-size': ['pr/3m', 'center 50%', 'سایزتان را در یک دقیقه با گوشی یا لپ‌تاپ پیدا کنید؛ با یک انگشتر یا یک نوار کاغذ.'],
  'page-bracelet-size': ['pr/13m', 'center 55%', 'دور مچتان را با یک نوار کاغذ و صفحه‌ی گوشی اندازه بگیرید و طول دستبند را ببینید.'],
  'page-bangle-size': ['pr/15m', 'center 50%', 'قطر النگو را با یک نوار کاغذ دور دست و صفحه‌ی گوشی پیدا کنید.']
};
/* store pages with their own banner (besides categories, collections and text pages): key, name, link, product list */
const BANPAGES = [
  ['shop', 'فروشگاه و همه‌ی جواهرات', '#shop', ''], ['wedding', 'عقد و عروسی', '#wedding', 'wedding'], ['gifts-list', 'هدیه‌ها', '#gifts-list', 'gifts'],
  ['new-list', 'تازه‌ها', '#new-list', 'fresh'], ['loved-list', 'محبوب‌ترین‌ها', '#loved-list', 'loved'], ['best-list', 'پرفروش‌ترین‌ها', '#best-list', 'best'],
  ['offers', 'تخفیف‌ها (ردیف تخفیف)', '#offers', ''], ['blog', 'مجله', '#blog', ''], ['work', 'نمونه‌کارها', '#work', '']
];
const SLIDES = [
  { t: 'هدیه‌های یلدا', s: 'قطعه‌های منتخب برای بلندترین شب سال، در جعبه‌ی رستا و با کارت پیام.', c: 'دیدن هدیه‌ها', href: '#gifts-list', d: 'hero_d', m: 'poster_hero', video: true, alt: 'گردنبند طلا با آویز پرنده‌ی نگین‌دار' },
  { t: 'کالکشن ایران باستان', s: 'نقش‌ها و فرم‌های کهن، با طلای ۱۸ عیار.', c: 'دیدن کالکشن', href: '#col-iran-bastan', d: 'hero_iran_d', m: 'feature_iran', mp: '64% 50%', alt: 'دو انگشتر زنجیری طلا روی ساتن فیروزه‌ای' },
  { t: 'سفارش اختصاصی', s: 'طرح یا ایده‌ی شما، با اسکچ و مدل سه‌بعدی، ساخته‌شده در کارگاه رستا.', c: 'شروع سفارش', href: '#bespoke', d: 'hero_bespoke_d', m: 'hero_bespoke_m', mp: '54% 50%', alt: 'دستبند پهن طلا روی پارچه‌ی زرشکی' }
];
const METALS = [{ k: 'zard', n: 'زرد', c: 'linear-gradient(135deg,#F3DA9B,#C9A24F)' }, { k: 'sefid', n: 'سفید', c: 'linear-gradient(135deg,#F6F6F7,#BFC1C6)' }, { k: 'roz', n: 'رز', c: 'linear-gradient(135deg,#F4C9B6,#C98C74)' }];
const DEF_TRUST = ['فاکتور رسمی', 'ارسال بیمه‌شده', 'ضمانت اصالت طلا'];
const DEF_MAIN = ['angoshtar', 'gardanband', 'dastband', 'goshvare'];

/* store settings: prices, contact, delivery */
const SETTINGS_DEF = {
  name: 'گالری طلای رستا', domain: 'rastagold.ir',
  /* 18k gold, toman per gram. rateSrc: where it comes from (manual or a price web service) */
  rate: 25834000, rateY: 25786000, rateAt: '۱۱:۲۰', rateTs: 0,
  rateSrc: { mode: 'manual', provider: 'brsapi', url: 'https://api.brsapi.ir/Market/Gold_Currency.php?key={کلید}', key: '', hdr: '', path: 'gold[symbol=IR_GOLD_18K].price', unit: 'toman', every: 5, adj: 0, err: '', okAt: 0 },
  /* making charge used when a product has none of its own: percent of the gold price, or toman per gram */
  ojratDef: { t: 'pct', v: 18 },
  profit: 7, vat: 10,
  ship: { courier: '', post: '', free: '' },
  contact: { tel: '', wa: '', address: '', hours: '', instagram: '', enamad: '', manager: '' },
  about: { title: 'گالری طلای رستا', body: 'رستا گالری ساخت جواهرات سفارشی و طلای ۱۸ عیار است. هر قطعه با فاکتور رسمی عرضه می‌شود و قیمتش بر اساس نرخ لحظه‌ای طلا محاسبه می‌شود. از میان کالکشن‌ها خرید کنید یا طرح خودتان را سفارش دهید.' },
  /* homepage row of published portfolio pieces, right after the custom-order block */
  works: { on: true, title: 'ساخته‌شده برای مشتریان رستا', sub: 'قطعه‌های سفارشی که صاحبانشان اجازه‌ی نمایششان را داده‌اند.', n: 4 },
  /* the information tabs under every product (story, specs, box, shipping, size, consult, questions, reviews): the shared texts */
  pinfo: { boxT: 'جعبه‌ی رستا', boxB: 'هر قطعه در جعبه‌ی اختصاصی رستا و همراه فاکتور رسمی به دستتان می‌رسد. اگر هدیه است بگویید تا کارت پیام با متن خودتان را کنارش بگذاریم.\n\n[جنس و رنگ جعبه، کیسه‌ی پارچه‌ای، دستمال تمیزکننده و هر چیز دیگری که داخل جعبه است]', boxImg: '', consult: 'برای انتخاب سایز، وزن و رنگ طلا، هدیه‌ی مناسب یک مناسبت، یا ساخت همین طرح با تغییرات، با کارشناس رستا صحبت کنید. پیش از خرید هم می‌توانید قطعه را در گالری ببینید.', makeDays: '', reviews: true },
  bo: { title: 'سفارش اختصاصی', body: 'نوع طلا، رنگ، نگین و وزن دلخواهتان را انتخاب کنید و اگر عکس نمونه دارید بفرستید. طراحان رستا پیش از ساخت، طرح نهایی را برای تأیید شما می‌فرستند.', img: 'hero_bespoke_m', alt: 'دستبند پهن طلا ساخت کارگاه رستا' }
};
/* the discount row above the categories on the homepage: a percent off the making charge (اجرت) */
const CAMP_DEF = {
  /* the panel's own row; in an occasion's days its discount (season.js) takes this row's place */
  on: true, title: 'پیشنهادهای ویژه‌ی رستا', sub: 'تخفیف روی قطعه‌های منتخب', pct: 20, start: '', end: '2027-01-20T23:59:00+03:30',
  items: [{ id: 13, pct: '' }, { id: 26, pct: '' }, { id: 17, pct: '' }, { id: 19, pct: 25 }, { id: 30, pct: '' }, { id: 29, pct: '' }]
};
/* content pages (footer links); [ ] marks text Rasta still has to give */
const PAGES_DEF = [
  { slug: 'about', title: 'داستان رستا', body: 'رستا گالری و کارگاه ساخت جواهرات طلای ۱۸ عیار است. بیشتر قطعه‌های ما سفارشی ساخته می‌شوند: طرح یا ایده‌ی شما، با اسکچ و مدل سه‌بعدی، در کارگاه رستا به طلا تبدیل می‌شود.\n\n## گالری رستا\n[چند خط درباره‌ی شروع کار رستا، کارگاه و کسانی که در آن کار می‌کنند.]', seoTitle: '', seoDesc: '' },
  { slug: 'faq', title: 'پرسش‌های متداول', body: '', faq: [
    { q: 'قیمت هر قطعه چطور حساب می‌شود؟', a: 'قیمت = وزن طلا × (قیمت روز طلا + اجرت) + ۷٪ سود + متعلقات + ۱۰٪ مالیات از سود و اجرت. قیمت روز طلا خودکار به‌روز می‌شود، پس قیمت قطعه‌ها هم هر روز تازه است.' },
    { q: 'فاکتور رسمی می‌دهید؟', a: 'بله، همه‌ی قطعه‌ها با فاکتور رسمی فروخته می‌شوند. فاکتور هر خرید همیشه در حساب رستای شما هم هست، پس برای فروش یا تعویض طلا نگران گم شدنش نباشید.' },
    { q: 'سفارش اختصاصی چطور کار می‌کند؟', a: 'فرم سفارش اختصاصی را پر می‌کنید؛ کارشناس رستا تماس می‌گیرد، طرح را برای تأیید شما می‌فرستد، بعد از پیش‌پرداخت ساخت شروع می‌شود و پیش از ارسال از قطعه عکس می‌گیریم.' },
    { q: 'ارسال چطور است؟', a: 'ارسال بیمه‌شده است. [زمان و هزینه‌ی ارسال به شهرهای مختلف]' }
  ], seoTitle: '', seoDesc: '' },
  { slug: 'shipping', title: 'ارسال و بازگشت', body: '## ارسال\nهمه‌ی قطعه‌ها بیمه‌شده ارسال می‌شوند. [روش‌ها، زمان و هزینه‌ی ارسال]\n\n## بازگشت و تعویض\n[شرایط و مهلت بازگشت یا تعویض]', seoTitle: '', seoDesc: '' },
  { slug: 'warranty', title: 'ضمانت و اصالت', body: 'همه‌ی قطعه‌های رستا از طلای ۱۸ عیار (۷۵۰) ساخته می‌شوند و با فاکتور رسمی فروخته می‌شوند.\n\n[شرایط ضمانت]', seoTitle: '', seoDesc: '' },
  { slug: 'terms', title: 'شرایط استفاده', body: '[متن شرایط استفاده]', seoTitle: '', seoDesc: '' },
  { slug: 'privacy', title: 'حریم خصوصی', body: '[متن حریم خصوصی: چه اطلاعاتی از مشتری گرفته می‌شود و چطور نگه داشته می‌شود]', seoTitle: '', seoDesc: '' },
  /* size guide pages (fixed addresses, the size finder on top; size table and picture guides come from the code):
     one page per search («سایز انگشتر», «سایز دستبند», «سایز النگو») instead of size text on the homepage */
  { slug: 'size-guide', size: 'hub', title: 'راهنمای سایز', body: '', faq: [], seoTitle: 'راهنمای سایز طلا: انگشتر، دستبند و النگو | رستا', seoDesc: 'سایز انگشتر، طول دستبند و قطر النگوی خودتان را در خانه با گوشی یا لپ‌تاپ پیدا کنید؛ رایگان و بدون رفتن به گالری.' },
  { slug: 'ring-size', size: 'ring', title: 'سایز انگشتر و حلقه', body: '', faq: [
    { q: 'انگشتر ندارم؛ سایزم را چطور پیدا کنم؟', a: 'با «نوار کاغذ دور انگشت»: یک نوار باریک کاغذ را دور پایین انگشت بپیچید، جای رسیدن سرِ نوار را با خودکار علامت بزنید و طولش را روی خط‌کش سایزیاب بگیرید. نتیجه تا یک سایز بالا یا پایین تقریبی است و کارشناس رستا پیش از ساخت، سایز را با شما چک می‌کند.' },
    { q: 'سایز انگشتر اروپایی یعنی چه؟ با سایز ایرانی فرق دارد؟', a: 'فرقی ندارد: طلافروشی‌های ایران هم با همین سایز اروپایی (استاندارد ISO 8653) کار می‌کنند. عدد سایز همان دور داخلی انگشتر به میلی‌متر است؛ سایز ۵۴ یعنی دور داخلی ۵۴ میلی‌متر و قطر داخلی حدود ۱۷٫۲ میلی‌متر. اگر سایزتان را آمریکایی می‌دانید (مثل ۶ یا ۷)، جدول همین صفحه معادل اروپایی‌اش را دارد.' },
    { q: 'سایز حلقه‌ی ازدواج یا هدیه‌ی سورپرایز را چطور بفهمم؟', a: 'یکی از انگشترهای او را که به همان انگشت می‌خورد قرض بگیرید و روی دایره‌ی سایزیاب بگذارید. برای حلقه‌ی ست، سایز هر نفر جدا گرفته می‌شود.' },
    { q: 'چه وقتی اندازه بگیرم؟', a: 'انگشت عصرها و در هوای گرم کمی درشت‌تر است و صبح و در سرما کمی باریک‌تر. عصر و در دمای معمولی اندازه بگیرید. اگر بند انگشتتان درشت است، انگشتر باید از روی بند رد شود.' },
    { q: 'سایزیاب روی لپ‌تاپ هم کار می‌کند؟', a: 'بله؛ یک بار صفحه را با کارت بانکی یا کارت ملی تنظیم می‌کنید. دقیق‌ترین نتیجه روی گوشی است که روی میز خوابیده باشد.' },
    { q: 'بعد از خرید می‌شود سایز انگشتر را عوض کرد؟', a: '[شرایط کوچک و بزرگ کردن انگشتر در رستا: هزینه و زمان]' }
  ], seoTitle: 'سایز انگشتر: اندازه‌گیری آنلاین + جدول سایز | رستا', seoDesc: 'سایز انگشتر و حلقه‌تان را در یک دقیقه با گوشی پیدا کنید؛ با یک انگشتر یا یک نوار کاغذ. جدول سایز اروپایی با دور و قطر داخلی.' },
  { slug: 'bracelet-size', size: 'wrist', title: 'سایز دستبند طلا', body: '', faq: [
    { q: 'طول دستبند با دور مچ چه فرقی دارد؟', a: 'دستبند کمی از دور مچ بلندتر است تا راحت روی مچ بنشیند. سایزیاب رستا ۱٫۵ سانتی‌متر به دور مچ اضافه می‌کند و آن را به نزدیک‌ترین نیم سانتی‌متر گرد می‌کند؛ مثلاً دور مچ ۱۶ سانتی‌متر یعنی دستبند ۱۷٫۵ سانتی‌متر.' },
    { q: 'نوار کاغذ را کجای مچ بپیچم؟', a: 'درست کنار برآمدگی استخوان مچ، همان جایی که دستبند می‌نشیند. نوار باید صاف و چسبیده به پوست باشد، نه شل و نه سفت.' },
    { q: 'دستبند آزادتر یا تنگ‌تر بخواهم چه کنم؟', a: 'برای دستبند تنگ‌تر حدود نیم سانتی‌متر کم کنید و برای دستبندی که آویزان‌تر بنشیند نیم تا یک سانتی‌متر اضافه کنید. در سفارش اختصاصی، طول دلخواهتان را بنویسید.' },
    { q: 'نوار از صفحه‌ی گوشی بلندتر است؛ چه کنم؟', a: 'نوار را از وسط تا کنید و «دولا» را بزنید؛ سایزیاب طول را خودش دو برابر حساب می‌کند. روی گوشی کوچک، «چهارلا» هم هست.' },
    { q: 'بعد از خرید می‌شود طول دستبند را عوض کرد؟', a: '[شرایط کوتاه و بلند کردن دستبند در رستا]' }
  ], seoTitle: 'سایز دستبند طلا: اندازه‌گیری دور مچ در خانه | رستا', seoDesc: 'دور مچتان را با یک نوار کاغذ و صفحه‌ی گوشی اندازه بگیرید و طول مناسب دستبند طلا را ببینید؛ با جدول دور مچ و طول دستبند.' },
  { slug: 'bangle-size', size: 'bangle', title: 'سایز النگو و بنگل', body: '', faq: [
    { q: 'چرا النگو دو اندازه لازم دارد؟', a: 'النگو بسته است و باید از پهن‌ترین قسمت دست رد شود؛ قطر داخلی‌اش از دور دست درمی‌آید. دور مچ هم گرفته می‌شود تا معلوم شود النگو روی مچ چقدر جا دارد. سایزیاب هر دو را پشت سر هم می‌پرسد.' },
    { q: 'نوار را دور دست چطور بپیچم؟', a: 'شست را به سمت کف دست جمع کنید، مثل وقتی که النگو را دست می‌کنید، و نوار را دور پهن‌ترین قسمت دست بپیچید. اگر شست باز بماند، قطر کوچک‌تر از اندازه‌ی واقعی درمی‌آید.' },
    { q: 'سایز النگو در ایران یعنی چه؟', a: 'النگو در ایران با شماره فروخته می‌شود، از صفر تا ۶؛ هر شماره یک قطر داخلی است، مثلاً سایز ۲ حدود ۵۷ و سایز ۳ حدود ۶۰ میلی‌متر. جدول همین صفحه قطر هر سایز را دارد. اگر قطر شما بین دو سایز افتاد، بزرگ‌تر را بگیرید، چون النگو باید از دست رد شود.' },
    { q: 'قطر النگوی خودم را چطور اندازه بگیرم؟', a: 'النگویی را که اندازه‌تان است روی یک خط‌کش بگذارید و فاصله‌ی لبه‌ی داخلی تا لبه‌ی داخلی روبه‌رو را، از پهن‌ترین جا، به میلی‌متر بخوانید. این همان قطر داخلی است.' },
    { q: 'بعد از خرید می‌شود سایز النگو را عوض کرد؟', a: '[شرایط تعویض یا تغییر سایز النگو و بنگل در رستا]' }
  ], seoTitle: 'سایز النگو و بنگل: قطر النگو را در خانه پیدا کنید | رستا', seoDesc: 'قطر داخلی النگو و بنگل را با یک نوار کاغذ دور دست و صفحه‌ی گوشی پیدا کنید؛ با جدول دور دست و قطر النگو.' }
];
/* size guide pages by address → kind of size. They always exist: a panel that saved its pages before they were added gets them too */
const SIZEPG = { 'size-guide': 'hub', 'ring-size': 'ring', 'bracelet-size': 'wrist', 'bangle-size': 'bangle' };
const SIZEPG_OF = { ring: 'ring-size', wrist: 'bracelet-size', bangle: 'bangle-size' };
const withSizePages = (list) => { const l = Array.isArray(list) ? list.slice() : []; PAGES_DEF.filter((d) => SIZEPG[d.slug] && !l.some((x) => x && x.slug === d.slug)).forEach((d) => l.push(JSON.parse(JSON.stringify(d)))); return l; };
const SEO_DEF = {
  tProduct: 'خرید و قیمت {نام} | رستا',
  dProduct: 'خرید {نام} از طلای {عیار} عیار، وزن {وزن} گرم، با قیمت روز طلا، فاکتور رسمی و ارسال بیمه‌شده از گالری طلای رستا.',
  tCategory: '{دسته} طلا: خرید و قیمت {دسته} طلا امروز {تاریخ} + طراحی سفارشی | رستا',
  dCategory: 'خرید {دسته} طلای ۱۸ عیار با قیمت روز؛ {تعداد} مدل، فاکتور رسمی و امکان ساخت سفارشی در گالری طلای رستا.',
  robots: 'User-agent: *\nDisallow: /*?*\nAllow: /\n\nSitemap: https://{دامنه}/sitemap.xml',
  redirects: []
};

/* ---------- merge defaults with what the admin saved ---------- */
function normC(c) {
  return Object.assign({ plural: PLURAL_DEF[c.slug] || c.name, tile: CATIMG_DEF[c.slug] || c.img, btype: CAT2TYPE_DEF[c.slug] || 'سایر', sizeKind: SIZEK_DEF[c.slug] || 'none', content: '', faq: [], seoTitle: '', seoDesc: '' }, c);
}
function normP(p) {
  const q = Object.assign({ slug: '', desc: '', karat: 18, ojrat: '', tags: [], stock: p.ready === false ? 'order' : 'ready', status: 'pub', seoTitle: '', seoDesc: '', added: 0 }, p);
  if (!Array.isArray(q.imgs) || !q.imgs.length) q.imgs = [{ src: p.img, alt: p.name + '، طلای ۱۸ عیار' }].concat(p.alt ? [{ src: p.alt, alt: p.name + ' روی مدل' }] : []);
  if (!q.slug) q.slug = slugify(q.name);
  q.img = q.imgs[0].src; q.alt = q.imgs[1] ? q.imgs[1].src : null; q.imgAlt = q.imgs[0].alt || '';
  q.ready = q.stock === 'ready';
  if (!q.metals || !q.metals.length) q.metals = [q.metal || 'zard'];
  if (!q.metal || !q.metals.includes(q.metal)) q.metal = q.metals[0];
  return q;
}
const CATS = (RDB.cats || CATS_DEF).map(normC);
/* products added in a later version join a catalogue the panel already saved, unless the panel deleted them */
const P_LATER = [36, 37];
const laterP = (list, gone) => P_LATER.filter((id) => !(list || []).some((p) => p.id === id) && !(gone || []).includes(id)).map((id) => P_RAW.find((p) => p.id === id)).filter(Boolean);
/* Lists saved by the panel before a product in P_LATER existed do not hold it: put it where the default list has it (once; laterSeen records that the panel has saved it, so removing it in the panel sticks). */
const laterLists = (lists, r) => {
  const out = Object.assign({}, lists), skip = (r.laterSeen || []).concat(r.gone || []);
  P_LATER.filter((id) => !skip.includes(id)).forEach((id) => Object.keys(LISTS_DEF).forEach((k) => {
    const d = LISTS_DEF[k], at = d.indexOf(id);
    if (at < 0 || !Array.isArray(out[k]) || out[k].includes(id)) return;
    const prev = d.slice(0, at).reverse().find((x) => out[k].includes(x));
    out[k] = out[k].slice(); out[k].splice(prev === undefined ? 0 : out[k].indexOf(prev) + 1, 0, id);
  }));
  return out;
};
const PALL = (RDB.products ? RDB.products.concat(laterP(RDB.products, RDB.gone)) : P_RAW).map(normP);
const P = PALL.filter((p) => p.status !== 'draft');
const byId = (id) => P.find((p) => p.id === +id);
const keep = (ids) => (ids || []).map(Number).filter((id) => byId(id));
const COLS = (RDB.cols || COLS_DEF).filter((c) => c.status !== 'draft').map((c) => Object.assign({ story: [], seoTitle: '', seoDesc: '' }, c, { ids: keep(c.ids) }));
const LISTS = Object.fromEntries(Object.entries(Object.assign({}, LISTS_DEF, RDB.lists ? laterLists(RDB.lists, RDB) : {})).map(([k, v]) => [k, keep(v)]));
const colOf = (slug) => COLS.find((c) => c.slug === slug);
const catOf = (slug) => CATS.find((c) => c.slug === slug);
const PLURAL = Object.fromEntries(CATS.map((c) => [c.slug, c.plural]));
const CATIMG = Object.assign({ wedding: 'pr/2m' }, Object.fromEntries(CATS.map((c) => [c.slug, c.tile])));
const CAT2TYPE = Object.fromEntries(CATS.map((c) => [c.slug, c.btype]));
const SETTINGS = Object.assign({}, SETTINGS_DEF, RDB.settings || {}, { ship: Object.assign({}, SETTINGS_DEF.ship, (RDB.settings || {}).ship || {}), works: Object.assign({}, SETTINGS_DEF.works, (RDB.settings || {}).works || {}), contact: Object.assign({}, SETTINGS_DEF.contact, (RDB.settings || {}).contact || {}), about: Object.assign({}, SETTINGS_DEF.about, (RDB.settings || {}).about || {}), bo: Object.assign({}, SETTINGS_DEF.bo, (RDB.settings || {}).bo || {}), pinfo: Object.assign({}, SETTINGS_DEF.pinfo, (RDB.settings || {}).pinfo || {}), rateSrc: Object.assign({}, SETTINGS_DEF.rateSrc, (RDB.settings || {}).rateSrc || {}), ojratDef: Object.assign({}, SETTINGS_DEF.ojratDef, (RDB.settings || {}).ojratDef || {}) });
const CAMP = Object.assign({}, CAMP_DEF, RDB.camp || {});
const PAGES = withSizePages(RDB.pages || PAGES_DEF);
/* the sample post «سایز انگشتر را در خانه…» competed with the ring size page for the same search; the panel swaps it for another sample */
const POSTS = (RDB.posts || []).filter((x) => !(x && x.sample && x.slug === 'size-angoshtar-dar-khane'));
/* sample portfolio pieces (marked sample, removable in the panel's settings): a browser whose panel never saved still sees them */
const WORKS_SEED = [
  { t: 'پلاک طلا طرح هخامنشی', slug: 'pelak-tala-hakhamaneshi', imgs: [['feature_iran', 'پلاک طلای زرد با نقش سرباز هخامنشی، ساخت سفارشی رستا']], w: 4.2, bt: 'آویز', story: 'مشتری عکس یک نقش برجسته‌ی تخت‌جمشید را فرستاد و پلاکی برای هدیه‌ی سالگرد پدرش می‌خواست. طراحان رستا نقش را ساده‌تر و قابل‌ساخت کردند و پس از تأیید مدل سه‌بعدی، پلاک با طلای زرد ۱۸ عیار ساخته شد.', st: 'pub', d: 12 },
  { t: 'دستبند بافت طلا طرح بلوچ', slug: 'dastband-baft-baluch', imgs: [['feature_baluch', 'دستبند بافت پهن طلا با نقش سوزن‌دوزی بلوچ']], w: 11.8, bt: 'دستبند', story: 'الهام از سوزن‌دوزی بلوچ؛ مشتری دستبندی پهن ولی سبک می‌خواست. بافت را توخالی ساختیم تا وزن پایین بماند و سگک نگین‌دار به آن اضافه شد.', st: 'pub', d: 30 },
  { t: 'حلقه‌ی ست عقد طلای سفید و زرد', slug: 'halghe-set-aghd', imgs: [['pr/2m', 'دو حلقه‌ی ست عقد طلای سفید و زرد در دست'], ['pr/1', 'حلقه‌ی گره دوردیفه‌ی طلای زرد']], w: 6.4, bt: 'حلقه', story: 'یک زوج حلقه‌هایی می‌خواستند که کنار هم یک طرح بسازند: یکی از طلای سفید و یکی زرد، با گره‌ای که در هر دو تکرار می‌شود.', st: 'pub', d: 45 },
  { t: 'گوشواره‌ی قطره با نگین', slug: 'goshvare-ghatre-negin', imgs: [['pr/19m', '']], w: 3.6, bt: 'گوشواره', story: '', st: 'draft', d: 3 }
];
const worksSeed = (now = Date.now()) => WORKS_SEED.map((x, i) => ({ id: 'sw' + i, slug: x.slug, title: x.t, imgs: x.imgs.map(([src, alt]) => ({ src, alt })), w: x.w, btype: x.bt, story: x.story, reqId: i === 1 ? '900104' : '', permission: x.st === 'pub', status: x.st, at: now - x.d * 864e5, seoTitle: '', seoDesc: '', sample: true }));
const WORKS = RDB.works || worksSeed();
const SEO = Object.assign({}, SEO_DEF, RDB.seo || {});
/* customers never see the making charge: older saved templates that mention it fall back to the default */
['tProduct', 'dProduct'].forEach((k) => { if (/\{اجرت\}/.test(SEO[k] || '')) SEO[k] = SEO_DEF[k]; });

/* ---------- price ---------- */
/* rate: 18k gold per gram, toman. Other karats follow by purity: 24k = 18k × 24 / 18 */
const KARATS = [[18, '۱۸ عیار'], [21, '۲۱ عیار'], [22, '۲۲ عیار'], [24, '۲۴ عیار']];
const RATE = +SETTINGS.rate || 25834000, RATE_Y = +SETTINGS.rateY || RATE, RATE_AT = SETTINGS.rateAt || '', PROFIT = (+SETTINGS.profit || 0) / 100, VAT = (+SETTINGS.vat || 0) / 100;
const rnd = (x) => Math.round(x / 1000) * 1000;
const rateFor = (k, S) => rnd((+(S || SETTINGS).rate || 0) * (+k || 18) / 18);
/* variants: one row per size (or karat) with its own weight; a product without sizes has one row */
const RING_SIZES = [48, 50, 52, 54, 56, 58, 60];
/* size kinds: ring = European size (inside round, mm); wrist = bracelet length in cm; bangle = inside diameter in mm.
   sizer: [kind, mode] for the store's size finder; tol: two sizes this close are the same size */
const faDec = (x) => toFa(String(+(+x).toFixed(1))).replace('.', '٫');
/* Sizes in Iran (checked 16 Dec 2026): a ring size is the European/ISO 8653 one, the inside circumference in mm (54 = 54 mm,
   inside diameter 17.2 mm), as here; a bracelet is its length in cm; a bangle is sold by a number, 0 to 6, for its inside
   diameter. Shops agree up to size 3 (60 mm) and differ a little above it (size 4: 63 or 64 mm), so the gallery's own table is
   set in the panel (settings.bangleIr: [[size, mm], …]). Inside, a bangle is always kept as its diameter in mm. */
const BANGLE_IR_DEF = [[0, 51], [1, 54], [2, 57], [3, 60], [4, 63], [5, 66], [6, 69]];
const bangleTbl = () => { const t = typeof SETTINGS !== 'undefined' && Array.isArray(SETTINGS.bangleIr) && SETTINGS.bangleIr.length ? SETTINGS.bangleIr : BANGLE_IR_DEF; return t.map((r) => [+r[0], +r[1]]).filter((r) => r[1] > 0).sort((a, b) => a[1] - b[1]); };
/* the Iranian size of a diameter: exact (within 0.6 mm), or the two it falls between; up = the size that still passes the hand */
const bangleIr = (d) => { const t = bangleTbl(), x = +d, hit = t.find((r) => Math.abs(r[1] - x) <= 0.6); if (hit) return { n: hit[0], d: hit[1] }; const lo = [...t].reverse().find((r) => r[1] < x), hi = t.find((r) => r[1] > x); return { lo: lo ? lo[0] : null, hi: hi ? hi[0] : null, up: hi || null }; };
const bangleOfIr = (n) => { const r = bangleTbl().find((q) => q[0] === +n); return r ? r[1] : NaN; };
const bangleLab = (d) => { const r = bangleIr(d); return r.n != null ? `سایز ${toFa(r.n)} (قطر ${faDec(d)} میلی‌متر)` : `قطر ${faDec(d)} میلی‌متر${r.lo != null && r.hi != null ? `، بین سایز ${toFa(r.lo)} و ${toFa(r.hi)}` : ''}`; };
/* US ring size from the inside circumference in mm, to the nearest quarter (for people who know theirs from a foreign site) */
const ringUS = (c) => { const q = Math.round(((+c / Math.PI) - 11.63) / 0.8128 * 4) / 4; if (!(q > 0)) return ''; const w = Math.floor(q), f = q - w; return toFa(w) + (f === 0.25 ? '¼' : f === 0.5 ? '½' : f === 0.75 ? '¾' : ''); };
const SIZEK = {
  ring: { n: 'سایز انگشتر', lab: 'سایز شما', unit: '', ph: 'مثلاً ۵۴', min: 40, max: 75, tol: 0.01, quick: RING_SIZES, qn: 'سایزهای انگشتر (۴۸ تا ۶۰)', head: 'سایز', show: (x) => 'سایز ' + faDec(x), short: (x) => faDec(x), sizer: ['ring', ''], opt: 'سایز انگشتر (اروپایی: دور داخلی به میلی‌متر، مثل ۵۴)' },
  wrist: { n: 'طول دستبند', lab: 'طول دستبند شما', unit: 'سانتی‌متر', ph: 'مثلاً ۱۷٫۵', min: 12, max: 25, tol: 0.05, quick: [16, 17, 18, 19, 20], qn: 'طول‌های دستبند (۱۶ تا ۲۰ سانتی‌متر)', head: 'طول (سانتی‌متر)', show: (x) => 'طول ' + faDec(x) + ' سانتی‌متر', short: (x) => faDec(x), sizer: ['wrist', 'wrist'], opt: 'طول دستبند (سانتی‌متر، مثل ۱۷٫۵)' },
  bangle: { n: 'سایز النگو', lab: 'سایز النگو یا قطر داخلی', unit: '', ph: 'مثلاً سایز ۳، یا قطر ۶۰ میلی‌متر', min: 40, max: 80, tol: 0.01, get quick() { return bangleTbl().filter((r) => r[0] >= 1 && r[0] <= 5).map((r) => r[1]); }, qn: 'سایزهای النگو (سایز ۱ تا ۵)', head: 'قطر (میلی‌متر)', show: (x) => bangleLab(x), short: (x) => { const r = bangleIr(x); return r.n != null ? toFa(r.n) : faDec(x); }, chip: (x) => { const r = bangleIr(x); return r.n != null ? 'سایز ' + toFa(r.n) : faDec(x) + ' م‌م'; }, sizer: ['wrist', 'bangle'], opt: 'قطر داخلی النگو و بنگل به میلی‌متر؛ فروشگاه کنارش سایز ایرانی را نشان می‌دهد (جدول در تنظیمات ← سایز النگو)' }
};
const sizeKindOfCat = (c) => (c && SIZEK[c.sizeKind || SIZEK_DEF[c.slug]] ? c.sizeKind || SIZEK_DEF[c.slug] : '');
/* a size typed by a person: Persian or Latin digits, «٫» «/» «,» or «.» as the decimal mark; a bracelet written in mm becomes cm */
function sizeNum(x, kind) {
  const t = toEn(String(x == null ? '' : x)).replace(/[٫/,،]/g, '.').replace(/[^\d.]/g, '');
  let n = t && /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN;
  if (kind === 'wrist' && n >= 100) n /= 10;
  if (kind === 'bangle' && n >= 0 && n < 10) n = bangleOfIr(Math.round(n)); /* «سایز ۳» → its diameter */
  return n;
}
/* a size as people read it: «سایز ۵۴», «طول ۱۷٫۵ سانتی‌متر», «سایز ۳ (قطر ۶۰ میلی‌متر)» */
const sizeTxt = (kind, x) => { const n = sizeNum(x, kind); if (!(n > 0)) return x ? 'سایز ' + toFa(x) : ''; return kind === 'bangle' ? bangleLab(n) : kind === 'wrist' ? 'طول ' + faDec(n) + ' سانتی‌متر' : 'سایز ' + faDec(n); };
/* ---------- stock ----------
   Every size row of a ready-made piece has a count n (a row saved before counts existed: 1 if it was available, else 0).
   Orders placed in this browser that the panel has not counted yet (no o.stk) are held back here, so the last piece cannot be
   bought twice; the panel takes them off the count when it opens and puts them back if the order is cancelled. A made-to-order
   piece (stock 'order') has no count. */
const nOf = (v) => (v.n == null || v.n === '' ? (v.out ? 0 : 1) : Math.max(0, Math.round(+toEn(v.n)) || 0));
const sizeKey = (x) => toEn(String(x == null ? '' : x)).trim();
const resvKey = (id, size, k) => +id + '|' + sizeKey(size) + '|' + (+k || 18);
let RESV = {};
function stockResv() {
  const m = {}; let os = []; try { os = JSON.parse(localStorage.getItem('rasta2-orders') || '[]'); } catch (e) { os = []; }
  (Array.isArray(os) ? os : []).forEach((o) => { if (!o || o.sample || o.stk || o.status === 'cancel') return; (o.items || []).forEach((it) => { const key = resvKey(it.id, it.size, it.k); m[key] = (m[key] || 0) + (+it.qty || 1); }); });
  RESV = m; return m;
}
stockResv();
function varsOf(p) {
  const base = { size: '', k: +p.karat || 18, w: +p.w || 0, out: false };
  /* left: what can still be bought (the count less orders held back); none left = out */
  const left = (v) => { if (p.stock === 'order') return v; v.left = Math.max(0, nOf(v) - (RESV[resvKey(p.id, v.size, v.k)] || 0)); if (v.left <= 0) v.out = true; return v; };
  if (Array.isArray(p.vars) && p.vars.length) return p.vars.map((v) => left(Object.assign({}, base, v, { k: +v.k || base.k, w: +v.w || 0 })));
  if (p.sizes) return [50, 52, 54, 56, 58, 60].map((s) => left(Object.assign({}, base, { size: String(s) })));
  return [left(Object.assign({}, base))];
}
/* a ready-made piece whose every size has run out shows as out of stock (its page stays; the button becomes «سفارش ساخت مشابه») */
P.forEach((p) => { if (p.stock === 'ready' && varsOf(p).every((v) => v.out)) { p.stock = 'out'; p.ready = false; p.soldOut = 1; } });
const campOn = (C) => !!(C && C.on && C.items && C.items.length && (!C.end || Date.parse(C.end) > Date.now()) && (!C.start || Date.parse(C.start) <= Date.now()));
/* the discount on now: an occasion's own (season.js) while its theme is on, else the panel's «ردیف تخفیف»; null in mourning days */
const campCur = () => { const s = typeof SSN !== 'undefined' && SSN.campNow ? SSN.campNow() : undefined; return s === undefined ? CAMP : s; };
const campLive = () => { const C = campCur(); return campOn(C) ? C : null; };
const campDiscC = (p, C) => { if (!campOn(C)) return 0; const it = C.items.find((x) => +x.id === p.id); return it ? Math.min(100, Math.max(0, it.pct !== '' && it.pct != null ? +it.pct : +C.pct || 0)) / 100 : 0; };
const campDisc = (p) => campDiscC(p, campCur());
/* making charge per gram: the product's own (percent of the gold price or toman per gram), else the store default */
function ojPerGram(p, R, S) {
  const own = p.ojrat !== '' && p.ojrat != null, t = own ? p.ojratT || 'pct' : (S.ojratDef || {}).t || 'pct', v = own ? +p.ojrat : +(S.ojratDef || {}).v || 0;
  return t === 'amt' ? v : (R * v) / 100;
}
/* price = weight × (gold rate + making charge) + profit + accessories + VAT on making charge and profit
   (the making charge is never shown to customers; only the formula is) */
function priceCalc(p, v, S, C, noDisc) {
  S = S || SETTINGS; v = v || varsOf(p)[0];
  const R = rateFor(v.k, S), w = +v.w || 0, PR = (+S.profit || 0) / 100, VT = (+S.vat || 0) / 100, d = noDisc ? 0 : campDiscC(p, C === undefined ? campCur() : C);
  const gold = rnd(w * R), ojFull = rnd(w * ojPerGram(p, R, S)), ojrat = rnd(ojFull * (1 - d)), acc = rnd(+p.acc || 0);
  const part = (oj) => { const pf = rnd((gold + oj) * PR); return { profit: pf, tax: rnd((oj + pf) * VT) }; };
  const a = part(ojrat), total = gold + ojrat + a.profit + acc + a.tax;
  let full = total; if (d) { const b = part(ojFull); full = gold + ojFull + b.profit + acc + b.tax; }
  return { gold, ojrat, ojFull, profit: a.profit, tax: a.tax, acc, d, total, full, w, k: v.k, rate: R };
}
/* the cheapest available variant decides the listing price; range = sizes cost differently */
function priceMin(p, S, C) {
  const vs = varsOf(p), av = vs.filter((v) => !v.out), list = (av.length ? av : vs).map((v) => priceCalc(p, v, S, C));
  const min = list.reduce((a, b) => (b.total < a.total ? b : a));
  return Object.assign({}, min, { range: list.some((x) => x.total !== min.total) });
}
const priceParts = (p) => priceMin(p);
const priceOf = (p) => p._pr || (p._pr = priceMin(p).total);
const varPrice = (p, i) => priceCalc(p, varsOf(p)[i] || varsOf(p)[0]);
/* what customers see instead of the making charge */
const priceFormula = (S) => `وزن طلا × (قیمت روز طلا + اجرت) + ${toFa((S || SETTINGS).profit)}\u00a0% سود + متعلقات + ${toFa((S || SETTINGS).vat)}\u00a0% مالیات از سود و اجرت`;

/* ---------- SEO helpers: shared by the store and the admin preview ---------- */
const escH = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fillT = (t, m) => String(t || '').replace(/\{([^{}]+)\}/g, (x, k) => (m[k] != null && m[k] !== '' ? m[k] : x));
const fwFa = (w) => toFa(String(w)).replace('.', '٫');
const seoP = (p) => {
  const c = catOf(p.cat) || {}, v = varsOf(p)[0], m = { 'نام': p.name, 'وزن': fwFa(v.w), 'عیار': toFa(v.k), 'دسته': c.name || '', 'دامنه': SETTINGS.domain };
  return { title: p.seoTitle || fillT(SEO.tProduct, m), desc: p.seoDesc || fillT(SEO.dProduct, m) };
};
const seoC = (c) => {
  const m = { 'دسته': c.name, 'تاریخ': jdate(Date.now()), 'تعداد': toFa(P.filter((p) => p.cat === c.slug).length), 'دامنه': SETTINGS.domain };
  return { title: c.seoTitle || fillT(SEO.tCategory, m), desc: c.seoDesc || fillT(SEO.dCategory, m) };
};
const SITE = () => 'https://' + String(SETTINGS.domain || 'rastagold.ir').replace(/^https?:\/\//, '').replace(/\/+$/, '');
/* stable id + readable slug; the canonical address is tied to the id so a rename never breaks links */
const pPath = (p) => '/product/' + p.id + '/' + (p.slug || slugify(p.name));
const todayISO = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } };
const AVAIL = { ready: 'InStock', order: 'MadeToOrder', out: 'OutOfStock' };
/* Product + Offer; price in rials with currency IRR (never IRT), valid until the end of today because the gold rate changes daily */
/* customer reviews of a product («rasta2-reviews»): only those the gallery approved in the panel are shown or go to Google */
const revAll = () => { try { return JSON.parse(localStorage.getItem('rasta2-reviews') || '[]') || []; } catch (e) { return []; } };
const revOk = (pid) => revAll().filter((r) => +r.pid === +pid && r.st === 'ok').sort((a, b) => b.at - a.at);
const revAvg = (l) => (l.length ? Math.round(l.reduce((a, r) => a + +r.rate, 0) / l.length * 10) / 10 : 0);
function ldProduct(p) {
  const pp = priceParts(p), c = catOf(p.cat) || {}, s = seoP(p), rv = revOk(p.id);
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.desc || s.desc, sku: 'RASTA-' + p.id,
    image: p.imgs.map((x) => (/^https?:/.test(IMG(x.src)) ? IMG(x.src) : SITE() + '/' + IMG(x.src))).filter((u) => !/^data:|^blob:/.test(u)),
    brand: { '@type': 'Brand', name: SETTINGS.name }, category: c.name, material: 'طلای ' + toFa(pp.k) + ' عیار',
    weight: { '@type': 'QuantitativeValue', value: pp.w, unitCode: 'GRM' },
    offers: { '@type': 'Offer', url: SITE() + pPath(p), priceCurrency: 'IRR', price: pp.total * 10, priceValidUntil: todayISO(), availability: 'https://schema.org/' + (AVAIL[p.stock] || 'InStock'), itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: SETTINGS.name } },
    /* real, approved reviews only */
    aggregateRating: rv.length ? { '@type': 'AggregateRating', ratingValue: revAvg(rv), reviewCount: rv.length, bestRating: 5, worstRating: 1 } : undefined,
    review: rv.length ? rv.slice(0, 5).map((r) => ({ '@type': 'Review', author: { '@type': 'Person', name: r.name || 'مشتری رستا' }, datePublished: new Date(r.at).toISOString().slice(0, 10), reviewBody: r.text, reviewRating: { '@type': 'Rating', ratingValue: +r.rate, bestRating: 5, worstRating: 1 } })) : undefined
  };
}
const ldCrumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE() + u })) });
const ldFaq = (faq) => (faq && faq.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.filter((f) => f.q && f.a).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) } : null);
const ldStore = () => {
  const k = SETTINGS.contact || {};
  return { '@context': 'https://schema.org', '@type': 'JewelryStore', name: SETTINGS.name, url: SITE(), telephone: k.tel || undefined, address: k.address ? { '@type': 'PostalAddress', streetAddress: k.address, addressCountry: 'IR' } : undefined, openingHours: k.hours || undefined, sameAs: k.instagram ? ['https://instagram.com/' + String(k.instagram).replace(/^@/, '')] : undefined };
};

/* simple text format used by pages, posts and category text: "## " heading, "- " list item, blank line = new paragraph */
function mdLite(t) {
  const out = []; let list = null;
  const inl = (s) => escH(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((#[^)\s]+|https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  String(t || '').split(/\n/).forEach((ln) => {
    const s = ln.trim();
    if (/^- /.test(s)) { if (!list) { list = []; out.push(list); } list.push(inl(s.slice(2))); return; }
    list = null;
    if (!s) out.push('\n'); else if (/^## /.test(s)) out.push(`<h2>${inl(s.slice(3))}</h2>`); else if (/^### /.test(s)) out.push(`<h3>${inl(s.slice(4))}</h3>`); else out.push(`<p>${inl(s)}</p>`);
  });
  return out.map((x) => (Array.isArray(x) ? `<ul>${x.map((i) => `<li>${i}</li>`).join('')}</ul>` : x)).join('').replace(/<\/p><p>/g, '<br>').replace(/\n/g, '');
}
const pubPosts = () => POSTS.filter((x) => x.status === 'pub').sort((a, b) => (b.at || 0) - (a.at || 0));
const pubWorks = () => WORKS.filter((x) => x.status === 'pub').sort((a, b) => (b.at || 0) - (a.at || 0));
const pageOf = (slug) => PAGES.find((x) => x.slug === slug);

/* ---------- statuses and contact helpers shared with the admin ---------- */
/* custom-order path: review, design and approve come from Rasta automation; make, done and sent are the store admin's; cancel sits outside the path */
const RSTAT = [['review', 'در حال بررسی'], ['design', 'طراحی و مدل سه‌بعدی'], ['approve', 'در انتظار تأیید شما'], ['make', 'در حال ساخت'], ['done', 'آماده‌ی تحویل'], ['sent', 'ارسال شد']];
const OSTAT = [['new', 'ثبت شد'], ['paid', 'پرداخت شد'], ['prep', 'در حال آماده‌سازی'], ['sent', 'ارسال شد'], ['done', 'تحویل شد'], ['cancel', 'لغو شد']];
const telNum = (t) => toEn(t).replace(/[^\d+]/g, '');
const waNum = (t) => { const d = toEn(t).replace(/\D/g, ''); return /^09\d{9}$/.test(d) ? '98' + d.slice(1) : /^9\d{9}$/.test(d) ? '98' + d : d; };
const numT = (v) => { const n = +toEn(v).replace(/[^\d.]/g, ''); return Number.isFinite(n) ? n : 0; };
/* shipping cost in toman for a method; null = to be agreed by phone */
/* delivery methods (panel ← تنظیمات ← روش‌های ارسال). kind: courier = in town, the card reader rides with it;
   post = to any city; gallery = picked up in the gallery, no address. price '' = «با هماهنگی»; free = free above this sum;
   cities = only these cities (comma separated), empty = everywhere */
const SHIP_DEF = [
  { id: 'courier', on: true, n: 'پیک بیمه‌شده', sub: 'داخل شهر', kind: 'courier', price: '', free: '', days: 'همان روز یا فردا', cities: '' },
  { id: 'post', on: true, n: 'پست پیشتاز بیمه‌شده', sub: 'همه‌ی شهرها', kind: 'post', price: '', free: '', days: '۲ تا ۴ روز کاری', cities: '' },
  { id: 'tipax', on: false, n: 'تیپاکس', sub: 'همه‌ی شهرها', kind: 'post', price: '', free: '', days: '۱ تا ۳ روز کاری', cities: '' },
  { id: 'gallery', on: true, n: 'تحویل در گالری', sub: 'از خود گالری رستا، با هماهنگی', kind: 'gallery', price: '0', free: '', days: '', cities: '' }
];
/* the saved list, or the defaults with the prices of the older three fields */
const shipList = () => { const S = SETTINGS.ship || {}; if (Array.isArray(S.list) && S.list.length) return S.list; return SHIP_DEF.map((m) => Object.assign({}, m, m.kind === 'gallery' ? {} : { price: S[m.id] != null && S[m.id] !== '' ? S[m.id] : m.price, free: S.free || '' })); };
const SHIP_OLD = { courier: 'پیک بیمه‌شده', post: 'پست بیمه‌شده', gallery: 'تحویل در گالری' };
const shipOf = (id) => shipList().find((m) => m.id === id) || null;
const shipKind = (id) => { const m = shipOf(id); return m ? m.kind : id === 'gallery' ? 'gallery' : id === 'courier' ? 'courier' : 'post'; };
const shipName = (id) => { const m = shipOf(id); return m ? m.n : SHIP_OLD[id] || id || ''; };
const shipCities = (m) => String(m && m.cities || '').split(/[،,]/).map((x) => x.trim()).filter(Boolean);
const shipCost = (k, sum) => { const m = shipOf(k); if (!m) return k === 'gallery' ? 0 : null; if (m.kind === 'gallery') return 0; const free = numT(m.free); if (free && sum >= free) return 0; return m.price === '' || m.price == null ? null : numT(m.price); };
/* the lowest «free above» of the methods on, for a line on product pages */
const shipFreeMin = () => { const l = shipList().filter((m) => m.on && m.kind !== 'gallery').map((m) => numT(m.free)).filter((x) => x > 0); return l.length ? Math.min(...l) : 0; };

/* ---------- customer accounts and the store's outgoing SMS ----------
   One account per verified mobile number. Demo: kept in this browser. Final version: on the server. */
const ACC_KEY = 'rasta2-accounts', SMS_KEY = 'rasta2-sms';
const lsJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const accAll = () => { const a = lsJSON(ACC_KEY, {}); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; };
const accGet = (phone) => accAll()[phone] || null;
function accPut(a) { const all = accAll(); all[a.phone] = a; try { localStorage.setItem(ACC_KEY, JSON.stringify(all)); return true; } catch (e) { return false; } }
/* what an account needs before a custom piece is made and sent. birth: Jalali, «1370-05-12» */
/* nid (national code) only when the panel asks for it at checkout («روش‌های پرداخت»): the official gold invoice carries it.
   The address is the account's default one (a.addr mirrors it; FIN keeps the address book in a.addrs). */
const ACC_NEED = [['name', 'نام و نام خانوادگی'], ['birth', 'تاریخ تولد'], ['nid', 'کد ملی'], ['prov', 'استان'], ['city', 'شهر'], ['address', 'نشانی کامل'], ['postal', 'کد پستی']];
const accMissing = (a) => ACC_NEED.filter(([k]) => {
  if (k === 'nid') return typeof FIN !== 'undefined' && FIN.load().pay.nid && !FIN.nidOk(a ? a.nid : '');
  const v = String((a ? (k === 'name' || k === 'birth' ? a[k] : (a.addr || {})[k]) : '') || '').trim();
  return k === 'postal' ? !/^\d{10}$/.test(v) : k === 'birth' ? !/^1[34]\d\d-\d\d-\d\d$/.test(v) : k === 'address' ? v.length < 9 : !v;
}).map((x) => x[1]);
const JMONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const birthFa = (b) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b || ''); return m ? `${toFa(+m[3])} ${JMONTHS[+m[2] - 1]} ${toFa(m[1])}` : ''; };
const smsLog = () => { const l = lsJSON(SMS_KEY, []); return Array.isArray(l) ? l : []; };
function smsSend(to, text, kind, ref) { const l = [{ at: Date.now(), to: to || '', text, kind, ref }].concat(smsLog()).slice(0, 200); try { localStorage.setItem(SMS_KEY, JSON.stringify(l)); } catch (e) { /* demo log only */ } }
/* SMS to the store manager when a customer approves the design Rasta automation sent */
const smsDesignOk = (r, name) => `محصول «${(r.design || {}).title || r.type}» توسط مشتری ${name || r.name || ''} تأیید شد. درخواست ${toFa(r.id)}`;

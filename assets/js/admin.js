/* Rasta admin panel. Reads and writes the same data the store uses (assets/js/data.js):
   rasta2-db (catalogue, content, settings), rasta2-cms (slides, banners, trust), and the store's own
   records: rasta2-requests, rasta2-orders, rasta2-alerts, rasta2-news. In the final store these become server APIs. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = escH, fa = toFa;
const clone = (o) => JSON.parse(JSON.stringify(o));
const LS = {
  get(k, d) { try { const v = localStorage.getItem('rasta2-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('rasta2-' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
const tmn = (n) => { try { return new Intl.NumberFormat('fa-IR').format(Math.round(n)); } catch (e) { return fa(Math.round(n)); } };
const money = (n) => tmn(n) + ' تومان';
const fw = (w) => fa(String(w)).replace('.', '٫');
const when = (t) => { try { return new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(t); } catch (e) { return jdate(t); } };
const ago = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'همین حالا' : m < 60 ? fa(m) + ' دقیقه پیش' : m < 1440 ? fa(Math.round(m / 60)) + ' ساعت پیش' : m < 2880 ? 'دیروز' : fa(Math.round(m / 1440)) + ' روز پیش'; };
const phoneFa = (p) => fa(String(p || '').replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3'));
const normPhone = (v) => { let p = toEn(v).replace(/\D/g, ''); if (/^98\d{10}$/.test(p)) p = '0' + p.slice(2); if (/^9\d{9}$/.test(p)) p = '0' + p; return p; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const placeholders = (t) => (String(t || '').match(/\[[^\]\n]{2,}\](?!\()/g) || []);

/* ---------- icons ---------- */
const sv = (d, w = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  dash: sv('<rect x="3.5" y="3.5" width="7" height="8" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect x="3.5" y="14.5" width="7" height="6" rx="1.5"/>'),
  pen: sv('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>'),
  bag: sv('<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  users: sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>'),
  bell: sv('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z"/><path d="M10 21h4"/>'),
  ring: sv('<circle cx="12" cy="14" r="6.5"/><path d="m9 4 3 3 3-3-1.5-1.5h-3z"/>'),
  folder: sv('<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7z"/>'),
  layers: sv('<path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/>'),
  home: sv('<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>'),
  file: sv('<path d="M6 3.5h8l4.5 4.5v12.5H6z"/><path d="M14 3.5V8h4.5M9 13h6M9 16.5h6"/>'),
  book: sv('<path d="M4 5.5A2 2 0 0 1 6 3.5h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20.5A2 2 0 0 1 6 18.5h13"/>'),
  image: sv('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
  seo: sv('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M8.5 11.5l1.8 1.8 3.2-3.6"/>'),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  more: sv('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', 2),
  search: sv('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>', 2),
  x: sv('<path d="M6 6l12 12M18 6 6 18"/>', 2),
  trash: sv('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  up: sv('<path d="m6 15 6-6 6 6"/>', 2), down: sv('<path d="m6 9 6 6 6-6"/>', 2),
  right: sv('<path d="m9 6 6 6-6 6"/>', 2), left: sv('<path d="m15 6-6 6 6 6"/>', 2),
  ext: sv('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  check: sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 2.2), warn: sv('<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>'),
  info: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.3"/>'),
  phone: sv('<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5C10.4 20 4 13.6 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>'),
  chat: sv('<path d="M4 18.5 5.3 15A7.5 7.5 0 1 1 8.6 18z"/>'), sms: sv('<rect x="3.5" y="5" width="17" height="13" rx="2"/><path d="m4 6.5 8 6 8-6"/>'),
  copy: sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  upload: sv('<path d="M12 16V4M7 9l5-5 5 5M4.5 15.5V19a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3.5"/>'),
  download: sv('<path d="M12 4v12M7 11l5 5 5-5M4.5 15.5V19a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3.5"/>'),
  spark: sv('<path d="M12 3.5 13.8 10l6.7 2-6.7 2L12 20.5 10.2 14l-6.7-2 6.7-2z"/>'), eye: sv('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  print: sv('<path d="M7 9V4h10v5M7 17H5a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 5 9h14a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 19 17h-2"/><path d="M7 14h10v6H7z"/>'),
  tag: sv('<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.4"/>'),
  monitor: sv('<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 16.5V20"/>'),
  mobile: sv('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.5h2"/>'),
  banner: sv('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 13.5 8 9.5l4 3.5 3-2.5 5.5 4.5"/><path d="M6.5 17h6"/>'),
  clock: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>')
};

/* ---------- editable data: a full copy of what the store reads ---------- */
const RAWP = (p) => { const q = clone(p); ['img', 'alt', 'imgAlt', 'ready', '_pr'].forEach((k) => delete q[k]); return q; };
function freshDB() {
  const r = LS.get('db', {}) || {};
  return {
    products: clone(r.products ? r.products.concat(laterP(r.products, r.gone).map((p) => RAWP(normP(p)))) : P_RAW.map((p) => RAWP(normP(p)))),
    gone: clone(r.gone || []),
    cats: clone(r.cats || CATS_DEF.map(normC)),
    cols: clone(r.cols || COLS_DEF),
    lists: Object.assign(clone(LISTS_DEF), clone(r.lists ? laterLists(r.lists, r) : {})),
    laterSeen: P_LATER.slice(),
    stockLog: clone(r.stockLog || []),
    settings: (() => { const s = Object.assign(clone(SETTINGS_DEF), clone(r.settings || {})); ['ship', 'contact', 'about', 'bo', 'rateSrc', 'ojratDef'].forEach((k) => { s[k] = Object.assign(clone(SETTINGS_DEF[k]), (r.settings || {})[k] || {}); }); return s; })(),
    camp: Object.assign(clone(CAMP_DEF), clone(r.camp || {})),
    pages: clone(withSizePages(r.pages || PAGES_DEF)),
    posts: clone(r.posts || []),
    works: clone(r.works || []),
    seo: (() => { const o = Object.assign(clone(SEO_DEF), clone(r.seo || {})); ['tProduct', 'dProduct'].forEach((k) => { if (/\{اجرت\}/.test(o[k] || '')) o[k] = SEO_DEF[k]; }); return o; })()
  };
}
function freshCMS() {
  const o = LS.get('cms', {}) || {};
  return {
    v: 2,
    slides: clone(o.v === 2 && Array.isArray(o.slides) ? o.slides : SLIDES.map((s, k) => Object.assign({ on: true }, s, (o.slides || [])[k] || {}))),
    trust: clone(o.trust && o.trust.length ? o.trust : DEF_TRUST),
    sizeLink: o.sizeLink !== false,
    main: clone(o.main && o.main.length === 4 ? o.main : DEF_MAIN),
    cats: clone(o.cats || {})
  };
}
let db = freshDB(), cms = freshCMS();
function persist() {
  const ok = LS.set('db', db) && LS.set('cms', cms);
  if (!ok) toast('ذخیره نشد: فضای مرورگر پر است. عکس‌های بزرگ را کوچک‌تر کنید یا از تنظیمات، پشتیبان بگیرید.', true);
  return ok;
}
/* store records */
const REC = {
  reqs: () => { const r = LS.get('requests', []); return Array.isArray(r) ? r.map((x) => (x && x.status === 'new' ? Object.assign(x, { status: 'review' }) : x)) : []; },
  orders: () => { const r = LS.get('orders', []); return Array.isArray(r) ? r : []; },
  alerts: () => { const r = LS.get('alerts', []); return Array.isArray(r) ? r : []; },
  news: () => { const r = LS.get('news', []); return Array.isArray(r) ? r : []; },
  crm: () => LS.get('crm', {}) || {}
};
const prod = (id) => db.products.find((p) => p.id === +id);
const catName = (slug) => (db.cats.find((c) => c.slug === slug) || {}).name || (slug === 'wedding' ? 'عقد و عروسی' : slug || '—');
const pimg = (p) => (p && p.imgs && p.imgs[0] ? IMG(p.imgs[0].src) : '');

/* price with the settings being edited (data.js prices use the settings saved at page load) */
/* price with the settings being edited (data.js constants hold the values saved when the page loaded) */
const priceOfDraft = (p, S = db.settings, C = db.camp) => priceMin(p, S, C);

/* ---------- toast, modal, confirm ---------- */
let toastT;
function toast(msg, bad) {
  const t = $('#toast'); t.innerHTML = (bad ? '' : I.check) + `<span>${esc(msg)}</span>`; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), bad ? 6000 : 3200);
}
let modalEl = null, modalFocus = null;
function modal(title, body, foot, o = {}) {
  closeModal(true);
  modalFocus = document.activeElement;
  const s = document.createElement('div'); s.className = 'scrim'; s.dataset.act = 'modal-scrim';
  s.innerHTML = `<div class="modal${o.wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mdl-t"><header><h2 id="mdl-t">${title}</h2><button class="ib" type="button" data-act="modal-close" aria-label="بستن">${I.x}</button></header><div class="bd">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`;
  document.body.appendChild(s); modalEl = s;
  requestAnimationFrame(() => s.classList.add('on'));
  setTimeout(() => { const f = s.querySelector('[autofocus]') || s.querySelector('.bd input, .bd textarea, .bd select, footer .btn'); if (f) f.focus(); }, 40);
  return s;
}
function closeModal(now) {
  if (!modalEl) return; const s = modalEl; modalEl = null; s.classList.remove('on');
  setTimeout(() => s.remove(), now ? 0 : 200);
  if (modalFocus && modalFocus.focus) try { modalFocus.focus({ preventScroll: true }); } catch (e) { /* gone */ }
}
/* promise-based confirm: window.confirm is blocked inside the artifact viewer */
function ask(title, text, okLabel = 'تأیید', danger) {
  return new Promise((res) => {
    const s = modal(title, `<p style="line-height:1.9">${text}</p>`, `<button class="btn${danger ? ' bad' : ''}" type="button" data-ok>${okLabel}</button><button class="btn o" type="button" data-no>انصراف</button>`);
    s.querySelector('[data-ok]').onclick = () => { closeModal(); res(true); };
    s.querySelector('[data-no]').onclick = () => { closeModal(); res(false); };
    s._onclose = () => res(false);
  });
}

/* ---------- field helpers ---------- */
/* inputs carry data-f="path" into the open editor's draft; data-t="n" stores numbers, data-t="list" comma lists */
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function setPath(o, p, v) { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach((k) => { if (a[k] == null) a[k] = /^\d+$/.test(k) ? [] : {}; a = a[k]; }); a[ks[ks.length - 1]] = v; }
const lab = (label, o) => `<span class="fl">${label}${o.opt ? ' <span class="opt">(اختیاری)</span>' : ''}${o.max ? `<span class="cnt" data-cnt="${o.f}" data-min="${o.min || 0}" data-max="${o.max}"></span>` : ''}</span>`;
const fIn = (label, f, val, o = {}) => `<label class="f${o.cls ? ' ' + o.cls : ''}">${lab(label, Object.assign({ f }, o))}${o.unit ? '<span class="unit">' : ''}<input data-f="${f}"${o.t ? ` data-t="${o.t}"` : ''} value="${esc(val == null ? '' : val)}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.ltr ? ' class="ltr" dir="ltr"' : ''}${o.type ? ` type="${o.type}"` : ''}${o.im ? ` inputmode="${o.im}"` : ''}${o.phc ? ' data-phc' : ''}${o.attrs ? ' ' + o.attrs : ''}>${o.unit ? `<span>${o.unit}</span></span>` : ''}${o.hint ? `<small class="fh">${o.hint}</small>` : ''}<small class="err" data-err="${f}"></small></label>`;
const fTa = (label, f, val, o = {}) => `<label class="f">${lab(label, Object.assign({ f }, o))}${o.md ? mdBar(f) : ''}<textarea data-f="${f}"${o.t ? ` data-t="${o.t}"` : ''}${o.tall ? ' class="tall"' : ''}${o.phc ? ' data-phc' : ''}${o.rows ? ` rows="${o.rows}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${esc(val == null ? '' : val)}</textarea>${o.hint ? `<small class="fh">${o.hint}</small>` : ''}<small class="err" data-err="${f}"></small></label>`;
const fSel = (label, f, val, opts, o = {}) => `<label class="f">${lab(label, o)}<select data-f="${f}"${o.t ? ` data-t="${o.t}"` : ''}>${opts.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>${o.hint ? `<small class="fh">${o.hint}</small>` : ''}</label>`;
const fSw = (label, f, on, sub) => `<label class="sw"><input type="checkbox" data-f="${f}" data-t="b"${on ? ' checked' : ''}><i></i><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span></label>`;
const fSeg = (label, f, val, opts) => `<div class="f">${label ? `<span class="fl">${label}</span>` : ''}<div class="seg" role="radiogroup">${opts.map(([v, n]) => `<label><input type="radio" name="seg-${f}" data-f="${f}" value="${esc(v)}"${String(v) === String(val) ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div></div>`;
const mdBar = (f) => `<div class="mdbar" data-md="${f}"><button type="button" data-md-ins="h2">عنوان</button><button type="button" data-md-ins="li">فهرست</button><button type="button" data-md-ins="b">پررنگ</button><button type="button" data-md-ins="a">پیوند</button><button type="button" data-md-ins="prev">پیش‌نمایش</button></div>`;
const card = (title, sub, body, o = {}) => `<section class="card"${o.id ? ` id="${o.id}"` : ''}>${title ? `<div class="chd"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${o.act || ''}</div>` : ''}${body}</section>`;
const noteBox = (t, w) => `<div class="note${w ? ' w' : ''}">${w ? I.warn : I.info}<span>${t}</span></div>`;
const chip = (cls, t) => `<span class="chip ${cls}">${t}</span>`;
const empty = (t, sub, cta) => `<div class="empty"><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}${cta || ''}</div>`;
const thumb = (src, cls = 'th') => (src ? `<img class="${cls}" src="${src}" alt="" loading="lazy">` : `<span class="${cls}" style="display:block"></span>`);

/* ---------- pictures: resize to WebP, keep in IndexedDB ---------- */
async function toWebp(file, max = 1600) {
  if (!/^image\//.test(file.type)) throw new Error('type');
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
    const blob = await new Promise((res) => c.toBlob(res, 'image/webp', 0.84));
    return blob || file;
  } finally { URL.revokeObjectURL(url); }
}
async function savePics(files, max) {
  const out = [];
  for (const f of files) { try { out.push(await RMedia.put(await toWebp(f, max))); } catch (e) { toast('«' + f.name + '» عکس نیست یا خوانده نشد.', true); } }
  return out;
}
const dataUrlToBlob = async (u) => (await fetch(u)).blob();

/* ---------- shell: navigation, router, editor, save bar ---------- */
const NAV = [
  ['فروش', [['dash', 'داشبورد', I.dash], ['requests', 'سفارش‌های اختصاصی', I.pen, () => REC.reqs().filter((r) => designOkd(r) || r.status === 'done').length], ['orders', 'سفارش‌های فروشگاه', I.bag, () => REC.orders().filter((o) => o.status === 'new').length], ['customers', 'مشتریان', I.users], ['alerts', 'هشدارهای قیمت', I.bell]]],
  ['فروشگاه', [['products', 'محصولات', I.ring], ['cats', 'دسته‌ها', I.folder], ['cols', 'کالکشن‌ها', I.layers], ['home', 'صفحه‌ی اصلی', I.home], ['bans', 'بنرها', I.banner]]],
  ['محتوا', [['pages', 'صفحه‌ها', I.file], ['blog', 'مجله', I.book], ['works', 'نمونه‌کارها', I.image]]],
  ['رشد', [['seo', 'سئو (گوگل)', I.seo], ['settings', 'تنظیمات', I.gear]]]
];
const BNAV = [['dash', 'داشبورد', I.dash], ['requests', 'اختصاصی', I.pen, NAV[0][1][1][3]], ['orders', 'سفارش‌ها', I.bag, NAV[0][1][2][3]], ['products', 'محصولات', I.ring]];
const SECTION = { req: 'requests', order: 'orders', cust: 'customers', p: 'products', cat: 'cats', col: 'cols', page: 'pages', post: 'blog', work: 'works' };
const secOf = (h) => { const m = h.match(/^([a-z]+)-/); return m && SECTION[m[1]] ? SECTION[m[1]] : h; };
function paintNav() {
  const cur = secOf(H), bd = (f) => { const n = f ? f() : 0; return n ? `<span class="bd" aria-label="${fa(n)} تازه">${fa(n)}</span>` : ''; };
  $('#nav').innerHTML = NAV.map(([g, items]) => `<h3>${g}</h3>${items.map(([k, n, ic, f]) => `<a href="#${k}"${k === cur ? ' class="on" aria-current="page"' : ''}>${ic}<span>${n}</span>${bd(f)}</a>`).join('')}`).join('');
  $('#bnav').innerHTML = BNAV.map(([k, n, ic, f]) => `<a href="#${k}"${k === cur ? ' class="on" aria-current="page"' : ''}>${ic}<span>${n}</span>${bd(f)}</a>`).join('') + `<button type="button" data-act="drawer"${BNAV.some((x) => x[0] === cur) ? '' : ' class="on"'}>${I.more}<span>بیشتر</span></button>`;
}

let H = 'dash', ED = null, VIEWSTATE = {};
const pageEl = () => $('#page');
function head(title, crumb, acts) {
  $('#title').innerHTML = (crumb ? `<span class="crumb"><a href="#${crumb[0]}">${crumb[1]}</a> / </span>` : '') + esc(title);
  document.title = title + ' · پنل رستا';
  $('#topact').innerHTML = acts || '';
}
function show(html) { ED = null; setDirty(false); pageEl().innerHTML = html; }
/* an editor keeps a draft copy; the save bar appears on the first change */
function editor(cfg) {
  ED = Object.assign({ dirty: false }, cfg); ED.draft = clone(cfg.data);
  setDirty(false); paint();
}
function paint(keep) {
  if (!ED) return; const y = scrollY, a = document.activeElement, af = a && a.dataset ? a.dataset.f : null;
  /* boxes that scroll inside the page (a zoomed photo) keep their place when the page is drawn again */
  const box = {}; $$('[data-sc]', pageEl()).forEach((e) => { box[e.dataset.sc + '@' + (e.dataset.scz || '')] = [e.scrollLeft, e.scrollTop]; });
  pageEl().innerHTML = ED.view(ED.draft);
  live();
  $$('[data-sc]', pageEl()).forEach((e) => { const v = box[e.dataset.sc + '@' + (e.dataset.scz || '')]; if (!v) return; const put = () => { e.scrollLeft = v[0]; e.scrollTop = v[1]; }; put(); const im = e.querySelector('img'); if (im && !im.complete) im.addEventListener('load', put, { once: true }); });
  if (keep) { scrollTo(0, y); if (af) { const el = pageEl().querySelector(`[data-f="${af}"]`); if (el) el.focus({ preventScroll: true }); } }
}
function setDirty(v) { if (ED) ED.dirty = v; $('#savebar').classList.toggle('on', !!v); }
function live() {
  $$('[data-cnt]', pageEl()).forEach((c) => {
    const el = pageEl().querySelector(`[data-f="${c.dataset.cnt}"]`); if (!el) return;
    const n = (el.value || (el.hasAttribute('data-phc') ? el.placeholder : '') || '').length, mn = +c.dataset.min, mx = +c.dataset.max;
    c.textContent = fa(n) + ' / ' + fa(mx); c.className = 'cnt ' + (n === 0 ? '' : n < mn || n > mx ? 'bad' : 'ok');
  });
  if (ED && ED.live) ED.live(ED.draft);
}
async function doSave() {
  if (!ED || !ED.dirty) return true;
  $$('[data-err]', pageEl()).forEach((e) => { e.textContent = ''; }); $$('[aria-invalid]', pageEl()).forEach((e) => e.removeAttribute('aria-invalid'));
  const r = await ED.save(ED.draft);
  if (r && r.err) {
    const el = r.f && pageEl().querySelector(`[data-f="${r.f}"]`), er = r.f && pageEl().querySelector(`[data-err="${r.f}"]`);
    if (er) er.textContent = r.err; if (el) { el.setAttribute('aria-invalid', 'true'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true }); }
    toast(r.err, true); return false;
  }
  setDirty(false); paintNav();
  toast(r && r.msg ? r.msg : 'ذخیره شد و روی فروشگاه اعمال شد.');
  if (r && r.go) { if (location.hash === r.go) route(); else { skipGuard = true; location.hash = r.go; } }
  else if (ED) { ED.data = clone(ED.draft); paint(true); }
  return true;
}
function discard() { if (!ED) return; ED.draft = clone(ED.data); setDirty(false); paint(true); toast('تغییرات لغو شد.'); }

/* input → draft */
function readVal(el) {
  const t = el.dataset.t;
  if (t === 'b') return el.checked;
  if (t === 'n') { const v = toEn(el.value).replace(/[^\d.\-]/g, ''); return v === '' ? '' : +v; }
  if (t === 'list') return el.value.split(/[،,]/).map((x) => x.trim()).filter(Boolean);
  if (t === 'lines') return el.value.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  return el.value;
}
function onField(e) {
  const el = e.target; if (!ED || !el.dataset || !el.dataset.f) return;
  if (el.type === 'radio' && !el.checked) return;
  if (e.type === 'input' && (el.type === 'radio' || el.type === 'checkbox' || el.tagName === 'SELECT')) return;
  setPath(ED.draft, el.dataset.f, readVal(el));
  if (el.dataset.f[0] !== '$') setDirty(true); /* $fields only change the view */
  if (ED.onChange) ED.onChange(el.dataset.f, ED.draft);
  if (el.dataset.re != null || (ED.re && ED.re.test(el.dataset.f))) paint(true); else live();
}

/* navigation guard for unsaved edits */
let skipGuard = false, lastHash = location.hash;
async function guard() {
  if (skipGuard) { skipGuard = false; lastHash = location.hash; route(); return; }
  if (ED && ED.dirty) {
    const to = location.hash; skipGuard = true; history.replaceState(null, '', lastHash || '#dash'); skipGuard = false;
    const s = modal('تغییرات ذخیره نشده‌اند', '<p>تغییرهای این صفحه هنوز ذخیره نشده‌اند. اگر بدون ذخیره بروید از دست می‌روند.</p>', '<button class="btn" type="button" data-k="save">ذخیره و ادامه</button><button class="btn o" type="button" data-k="drop">بدون ذخیره برو</button><button class="btn g" type="button" data-k="stay">بمان</button>');
    s.querySelectorAll('[data-k]').forEach((b) => { b.onclick = async () => { const k = b.dataset.k; closeModal(); if (k === 'stay') return; if (k === 'save' && !(await doSave())) return; setDirty(false); ED = null; skipGuard = true; location.hash = to; }; });
    return;
  }
  lastHash = location.hash; route();
}
addEventListener('beforeunload', (e) => { if (ED && ED.dirty) { e.preventDefault(); e.returnValue = ''; } });

function route() {
  stockApply();
  H = (location.hash || '#dash').slice(1) || 'dash';
  document.body.classList.remove('drawer'); closeModal(true);
  const [k, ...rest] = H.split('-'), id = rest.join('-');
  const R = VIEWS[H] || (id && VIEWS[k + '-']);
  paintNav();
  if (!R) { location.replace('#dash'); return; }
  try { R(id); } catch (err) { console.error(err); show(empty('این صفحه باز نشد.', esc(err.message), '<a class="btn o" href="#dash">برگشت به داشبورد</a>')); }
  fixBar();
  const isHome = H === 'home'; document.body.classList.toggle('with-pv', isHome); if (!isHome) document.body.classList.remove('pv-open'); else setTimeout(() => { const f = $('#hpv-if'); if (f && !f.src && innerWidth >= 1180) pvLoad(); else pvSize(); }, 30);
  scrollTo(0, 0);
  pageEl().focus({ preventScroll: true });
}
const VIEWS = {};

/* ---------- global events ---------- */
document.addEventListener('input', onField);
document.addEventListener('change', onField);
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { if (ED) { e.preventDefault(); doSave(); } }
  if (e.key === 'Escape') { if (modalEl) { const s = modalEl; closeModal(); if (s._onclose) s._onclose(); } else document.body.classList.remove('drawer'); }
});
const ACT = {
  drawer: () => document.body.classList.toggle('drawer'),
  'drawer-close': () => document.body.classList.remove('drawer'),
  save: () => doSave(), discard: () => discard(),
  'modal-close': () => { const s = modalEl; closeModal(); if (s && s._onclose) s._onclose(); },
  'modal-scrim': (b, e) => { if (e.target === b) { const s = modalEl; closeModal(); if (s && s._onclose) s._onclose(); } },
  zoom: (b) => modal('تصویر', `<img class="lightbox" src="${b.dataset.src}" alt="">`, '', { wide: true }),
  copy: async (b) => { try { await navigator.clipboard.writeText(b.dataset.copy); toast('کپی شد.'); } catch (e) { modal('کپی کنید', `<textarea class="in" rows="6" readonly>${esc(b.dataset.copy)}</textarea>`); } }
};
document.addEventListener('click', (e) => {
  const md = e.target.closest('[data-md-ins]'); if (md) { mdInsert(md); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const f = ACT[b.dataset.act]; if (f) { if (b.tagName === 'A' && b.getAttribute('href') === '#') e.preventDefault(); f(b, e); }
});
/* text-format toolbar */
function mdInsert(btn) {
  const f = btn.closest('[data-md]').dataset.md, ta = pageEl().querySelector(`textarea[data-f="${f}"]`) || (modalEl && modalEl.querySelector(`textarea[data-f="${f}"]`)); if (!ta) return;
  const k = btn.dataset.mdIns;
  if (k === 'prev') {
    let pv = ta.parentElement.querySelector('.mdprev');
    if (pv) { pv.remove(); ta.hidden = false; btn.textContent = 'پیش‌نمایش'; return; }
    pv = document.createElement('div'); pv.className = 'mdprev'; pv.innerHTML = mdLite(ta.value).replace(/\[([^\]\n]{2,})\](?!\()/g, '<span class="ph">[$1]</span>') || '<p class="mute">متنی نوشته نشده است.</p>';
    ta.after(pv); ta.hidden = true; btn.textContent = 'ویرایش'; return;
  }
  const s = ta.selectionStart, en = ta.selectionEnd, sel = ta.value.slice(s, en);
  const lineStart = ta.value.lastIndexOf('\n', s - 1) + 1;
  let v = ta.value, pos;
  if (k === 'h2' || k === 'li') { const pre = k === 'h2' ? '## ' : '- '; v = v.slice(0, lineStart) + pre + v.slice(lineStart); pos = en + pre.length; }
  else if (k === 'b') { v = v.slice(0, s) + '**' + (sel || 'متن') + '**' + v.slice(en); pos = s + 2 + (sel || 'متن').length; }
  else if (k === 'a') { v = v.slice(0, s) + '[' + (sel || 'متن پیوند') + '](#bespoke)' + v.slice(en); pos = s + 1 + (sel || 'متن پیوند').length; }
  ta.value = v; ta.focus(); ta.setSelectionRange(pos, pos); ta.dispatchEvent(new Event('input', { bubbles: true }));
}

/* ---------- list toolbar + pages, shared by requests, orders, customers and products ----------
   Each list keeps its own state in VIEWSTATE['L'+key]: q (search), pg (page), n (rows per page), so (order)
   and one value per filter. Changing anything goes back to page 1 and repaints the current view. */
const LDAYS = [['1', 'امروز'], ['7', '۷ روز اخیر'], ['30', '۳۰ روز اخیر'], ['90', '۳ ماه اخیر']];
const LSIZES = [10, 20, 50];
const LST = (k, def) => VIEWSTATE['L' + k] || (VIEWSTATE['L' + k] = Object.assign({ q: '', pg: 1, n: 10 }, def || {}));
const since = (d) => { if (!d) return 0; if (d === '1') { const t = new Date(); t.setHours(0, 0, 0, 0); return +t; } return Date.now() - d * 864e5; };
const nz = (s) => toEn(String(s == null ? '' : s)).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[‌‏]/g, ' ').replace(/\s+/g, ' ').toLowerCase();
/* search text against any fields; digits also match with spaces or dashes left out (phone numbers, order numbers) */
const hit = (q, ...f) => { const n = nz(q).trim(); if (!n) return true; const h = nz(f.join(' ')); if (h.includes(n)) return true; const dq = n.replace(/\D/g, ''); return dq.length >= 3 && h.replace(/\D/g, '').includes(dq); };

/* o: { ph, filters: [{ f, label, all, opts: [[value, name, count?]] }], sorts: [[value, name]] } */
function lbar(k, o) {
  const s = LST(k), sel = (f, label, opts, all) => `<label class="lsel"><span class="vh">${label}</span><select data-lk="${k}" data-lf="${f}" aria-label="${label}"${s[f] && f !== 'so' ? ' class="on"' : ''}>${all ? `<option value="">${all}</option>` : ''}${opts.map(([v, n, c]) => `<option value="${v}"${String(s[f] || '') === String(v) ? ' selected' : ''}>${n}${c != null ? ` (${fa(c)})` : ''}</option>`).join('')}</select></label>`;
  const on = (o.filters || []).filter((x) => s[x.f]).length + (s.q ? 1 : 0);
  return `<div class="tools lbar" role="search"><label class="search"><span class="vh">جست‌وجو</span>${I.search}<input id="ls-${k}" data-lk="${k}" data-lf="q" type="search" placeholder="${o.ph}" value="${esc(s.q)}" autocomplete="off"></label>
${(o.filters || []).map((x) => sel(x.f, x.label, x.opts, x.all)).join('')}${o.sorts ? sel('so', 'ترتیب', o.sorts) : ''}${on ? `<button class="btn g sm lclr" type="button" data-act="lclear" data-lk="${k}">${I.x || ''}پاک کردن فیلترها</button>` : ''}</div>`;
}
/* one page of the list plus the pager under it */
function lpage(k, list, noun) {
  const s = LST(k), tot = list.length, pages = Math.max(1, Math.ceil(tot / s.n));
  if (s.pg > pages) s.pg = pages; if (s.pg < 1) s.pg = 1;
  const a = (s.pg - 1) * s.n, rows = list.slice(a, a + s.n);
  if (!tot || (pages === 1 && tot <= LSIZES[0])) return { rows, html: '' };
  const nums = [...new Set([1, s.pg - 1, s.pg, s.pg + 1, pages].filter((x) => x >= 1 && x <= pages))].sort((x, y) => x - y);
  const btn = (p, label, o = {}) => `<button type="button" class="pg${o.cur ? ' on' : ''}" data-act="pg" data-lk="${k}" data-p="${p}"${o.cur ? ' aria-current="page"' : ''}${o.dis ? ' disabled' : ''}${o.aria ? ` aria-label="${o.aria}"` : ''}>${label}</button>`;
  let links = ''; nums.forEach((p, i) => { if (i && p - nums[i - 1] > 1) links += '<span class="gap" aria-hidden="true">…</span>'; links += btn(p, fa(p), { cur: p === s.pg, aria: 'صفحه‌ی ' + fa(p) }); });
  const html = `<nav class="pager" aria-label="صفحه‌های ${noun}"><span class="pinfo">${pages > 1 ? `نمایش ${fa(a + 1)} تا ${fa(a + rows.length)} از ${fa(tot)} ${noun}` : `${fa(tot)} ${noun}`}</span>
${pages > 1 ? `<div class="pbtns">${btn(s.pg - 1, `${I.right}<span>قبلی</span>`, { dis: s.pg === 1, aria: 'صفحه‌ی قبلی' })}${links}${btn(s.pg + 1, `<span>بعدی</span>${I.left}`, { dis: s.pg === pages, aria: 'صفحه‌ی بعدی' })}</div>` : ''}
${tot > LSIZES[0] ? `<label class="psize">در هر صفحه<select data-lk="${k}" data-lf="n" aria-label="تعداد در هر صفحه">${LSIZES.map((n) => `<option value="${n}"${n === s.n ? ' selected' : ''}>${fa(n)}</option>`).join('')}</select></label>` : ''}</nav>`;
  return { rows, html };
}
/* summary line above the table: how many match, out of how many */
const lcount = (k, shown, all, noun) => { const s = LST(k); return shown === all ? '' : `<p class="lcount">${fa(shown)} ${noun} از ${fa(all)} با این فیلترها${s.q ? `، جست‌وجوی «${esc(s.q)}»` : ''}</p>`; };
const lrepaint = (k, focusQ) => { const R = VIEWS[H] || VIEWS[H.split('-')[0]]; if (R) R(); if (focusQ) { const n = $('#ls-' + k); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } };
document.addEventListener('change', (e) => {
  const el = e.target; if (!el.dataset || !el.dataset.lk || el.dataset.lf === 'q') return;
  const s = LST(el.dataset.lk); s[el.dataset.lf] = el.dataset.lf === 'n' ? +el.value : el.value; s.pg = 1; lrepaint(el.dataset.lk);
});
document.addEventListener('input', (e) => {
  const el = e.target; if (!el.dataset || !el.dataset.lk || el.dataset.lf !== 'q') return;
  clearTimeout(el._t); el._t = setTimeout(() => { const s = LST(el.dataset.lk); s.q = el.value; s.pg = 1; lrepaint(el.dataset.lk, true); }, 250);
});
ACT.pg = (b) => { const s = LST(b.dataset.lk); s.pg = +b.dataset.p; lrepaint(b.dataset.lk); const t = $('.lbar'); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
ACT.lclear = (b) => { const s = LST(b.dataset.lk), keep = { n: s.n, so: s.so }; Object.keys(s).forEach((x) => { delete s[x]; }); Object.assign(s, { q: '', pg: 1 }, keep); lrepaint(b.dataset.lk); };

/* ---------- sales: dashboard, custom-order requests, orders, customers, price alerts ---------- */
const RST = RSTAT.map(([k, n]) => [k, k === 'approve' ? 'در انتظار تأیید مشتری' : n]).concat([['cancel', 'لغو شد']]);
/* review and design move only on Rasta automation's events; the store admin takes over from «approve» */
const R_AUTO = { review: ['design', 'کار در اتوماسیون رستا پذیرفته شد'], design: ['approve', 'طرح در اتوماسیون رستا برای مشتری فرستاده شد'] };
const R_ADMIN = ['make', 'done', 'sent'];
/* demo picture for a design with no render yet; in the final version the renders come from Rasta automation */
const DESIGN_PH = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#F6F6F6"/><circle cx="300" cy="320" r="150" fill="none" stroke="#C9A55C" stroke-width="30"/><circle cx="300" cy="320" r="150" fill="none" stroke="#E8D3A2" stroke-width="6"/><path d="M300 128l40 46-40 46-40-46z" fill="#fff" stroke="#9AA0A6" stroke-width="4"/><text x="300" y="560" font-family="Vazirmatn, Tahoma, sans-serif" font-size="26" fill="#6B6B6B" text-anchor="middle">رندر طرح، نمایشی</text></svg>');
const designImgs = (r) => { const p = r.ref && prod(r.ref); return p && pimg(p) ? [pimg(p)] : (r.photos || []).length ? r.photos.slice(0, 2) : [DESIGN_PH]; };
const freshReq = (r) => REC.reqs().find((q) => q.id === r.id) || r;
const designOkd = (r) => r.status === 'approve' && !!r.design && !!r.design.approvedAt;
const reqChip = (r) => (designOkd(r) ? chip('st-ok', 'طرح تأیید شد') : chip(`st-${r.status}`, rstName(r.status)));
/* the customer's account, as the store keeps it */
const accRows = (phone) => {
  const a = accGet(normPhone(phone)); if (!a) return '<dt>حساب</dt><dd class="mute">ثبت‌نام نکرده</dd>';
  const m = accMissing(a), book = FIN.addrs(a), def = FIN.addrDef(a) || {};
  return `<dt>حساب</dt><dd>${m.length ? `${chip('st-draft', 'ناقص')}<small class="mute" style="display:block;margin-top:4px;line-height:1.8">مانده: ${m.join('، ')}</small>` : chip('st-ok', 'کامل')}</dd>${a.birth ? `<dt>تاریخ تولد</dt><dd>${birthFa(a.birth)}</dd>` : ''}${a.nid ? `<dt>کد ملی</dt><dd class="ltr" style="text-align:right">${fa(a.nid)}${FIN.nidOk(a.nid) ? '' : ' ' + chip('st-draft', 'نادرست')}</dd>` : ''}${book.map((x) => `<dt>${esc(x.title || 'نشانی')}</dt><dd style="line-height:1.9">${esc(FIN.addrLine(x))}${x.postal ? `<br><span class="mute small">کد پستی ${fa(x.postal)}${x.name ? '، گیرنده: ' + esc(x.name) : ''}${x.phone ? '، ' + phoneFa(x.phone) : ''}</span>` : ''}${x.id === def.id && book.length > 1 ? ' ' + chip('st-ok', 'پیش‌فرض') : ''}</dd>`).join('')}`;
};
/* Rasta automation's «design sent to the customer» comes with a product name, renders and a note; the demo asks for them */
function designModal(r) {
  return new Promise((res) => {
    const first = String(r.name || '').trim().split(/\s+/)[0] || '', base = r.type === 'طبق عکس نمونه' || r.type === 'سایر' ? 'طرح' : r.type, imgs = designImgs(r);
    const s = modal('طرح از اتوماسیون رستا', `<div class="stack"><p class="fh" style="margin:0">نمایشی: در نسخه‌ی نهایی، اتوماسیون رستا اسم محصول، رندرها و توضیح طرح را همراه همین خبر می‌فرستد. مشتری طرح را در حسابش می‌بیند و همان‌جا تأیید می‌کند.</p>
<label class="f"><span class="fl">اسم محصول</span><input id="dm-t" maxlength="80" value="${esc(base + (first ? ' ' + first : ''))}"></label>
<label class="f"><span class="fl">توضیح برای مشتری</span><textarea id="dm-n" rows="3">${esc(`${r.metal || ''}، ${r.karat || ''}، طبق خواسته‌ی شما. اگر تغییری لازم است، پیش از تأیید با ما در میان بگذارید.`)}</textarea></label>
<div><span class="fl">تصویرهای طرح</span><div class="photos" style="margin-top:6px">${imgs.map((u) => `<img src="${esc(u)}" alt="">`).join('')}</div></div></div>`,
      '<button class="btn" type="button" data-ok>فرستادن طرح برای مشتری</button><button class="btn o" type="button" data-no>انصراف</button>');
    s.querySelector('[data-ok]').onclick = () => { const t = s.querySelector('#dm-t'); if (!t.value.trim()) { t.focus(); return; } const note = s.querySelector('#dm-n').value.trim(); closeModal(); res({ title: t.value.trim(), note, imgs, sentAt: Date.now() }); };
    s.querySelector('[data-no]').onclick = () => { closeModal(); res(null); };
    s._onclose = () => res(null);
  });
}
function reqDesignCard(r) {
  const x = freshReq(r), D = x.design; if (!D) return '';
  const sms = smsLog().find((m) => m.kind === 'design-ok' && m.ref === x.id), st = x.shipTo;
  return card('طرح فرستاده‌شده برای مشتری', `از اتوماسیون رستا، ${when(D.sentAt)}`, `<p style="margin:0 0 10px"><b>${esc(D.title)}</b></p>${(D.imgs || []).length ? `<div class="photos">${D.imgs.map((u) => `<a href="#" data-act="zoom" data-src="${esc(u)}"><img src="${esc(u)}" alt="${esc(D.title)}"></a>`).join('')}</div>` : ''}${D.note ? `<p class="small" style="line-height:2;margin-top:10px;white-space:pre-wrap">${esc(D.note)}</p>` : ''}<div style="margin-top:12px">${D.approvedAt
    ? noteBox(`مشتری طرح را ${when(D.approvedAt)} در حسابش تأیید کرد.${sms ? ` پیامک به ${sms.to ? phoneFa(sms.to) : 'مدیر (شماره‌ی مدیر در تنظیمات خالی است)'}: «${esc(sms.text)}»` : ''}`)
    : noteBox('منتظر تأیید مشتری؛ مشتری طرح را در حسابش می‌بیند و همان‌جا تأیید می‌کند.', 1)}</div>${st && st.address ? `<div class="sep"></div><dl class="kv" style="grid-template-columns:88px 1fr"><dt>ارسال به</dt><dd style="line-height:1.9">${esc(st.name || '')}، <span class="ltr">${phoneFa(st.phone)}</span><br>${esc([st.prov, st.city, st.address].filter(Boolean).join('، '))}، کد پستی ${fa(st.postal || '')}</dd></dl>` : ''}`);
}
const reqEvents = (r) => {
  const x = freshReq(r), D = x.design;
  return (x.history || []).map((h) => ({ at: h.at, t: `${rstName(h.s)}${h.by === 'auto' ? '، از اتوماسیون رستا' : h.by === 'admin' ? '، با دست ادمین' : ''}` }))
    .concat(D && D.approvedAt ? [{ at: D.approvedAt, t: 'مشتری طرح را در حسابش تأیید کرد' }] : []).sort((a, b) => b.at - a.at);
};

const rstName = (k) => (RST.find((x) => x[0] === k) || RST[0])[1];
const ostName = (k) => (OSTAT.find((x) => x[0] === k) || OSTAT[0])[1];
const RHINT = { review: 'درخواست به اتوماسیون رستا رفته است. وقتی کار آنجا پذیرفته شود، وضعیت خودکار «طراحی و مدل سه‌بعدی» می‌شود.', design: 'طراحی در اتوماسیون رستا انجام می‌شود. وقتی طرح برای مشتری فرستاده شود، وضعیت خودکار «در انتظار تأیید مشتری» می‌شود.', approve: 'طرح برای مشتری فرستاده شده و او آن را در حسابش می‌بیند و تأیید می‌کند. بعد از تأیید و پیش‌پرداخت، «در حال ساخت» را بزنید.', make: 'قطعه در کارگاه ساخته می‌شود. پیش از ارسال از آن عکس بگیرید و برای مشتری بفرستید.', done: 'قطعه آماده است. بعد از ارسال یا تحویل در گالری، «ارسال شد» را بزنید.', sent: 'قطعه به مشتری رسیده یا در راه است. اگر مشتری اجازه داد، آن را در نمونه‌کارها منتشر کنید.', cancel: 'این درخواست لغو شده است.' };
const OHINT = { new: 'پرداخت هنوز تأیید نشده؛ با مشتری هماهنگ کنید.', paid: 'پرداخت انجام شده. قطعه را آماده و بسته‌بندی کنید.', prep: 'پس از ارسال، کد رهگیری را وارد کنید و وضعیت را «ارسال شد» بگذارید.', sent: 'قطعه در راه است.', done: 'سفارش تحویل شده است.', cancel: 'سفارش لغو شده است.' };
const waLink = (phone, text) => `https://wa.me/${waNum(phone)}?text=${encodeURIComponent(text)}`;
const contactBtns = (phone, text) => `<div class="contact"><a class="btn o sm" href="tel:${phone}">${I.phone}تماس</a><a class="btn o sm" href="${waLink(phone, text)}" target="_blank" rel="noopener">${I.chat}واتس‌اپ</a><a class="btn o sm" href="sms:${phone}?body=${encodeURIComponent(text)}">${I.sms}پیامک</a><button class="btn g sm" type="button" data-act="copy" data-copy="${phone}">${I.copy}کپی شماره</button></div>`;
const putReqs = (l) => LS.set('requests', l), putOrders = (l) => LS.set('orders', l);

/* ---------- stock (انبار) ----------
   A ready-made piece has a count on every size row (vars[].n). A store order takes its pieces off the count the first time the
   panel opens after it (o.stk), and a cancelled order puts them back (o.stkBack); every change is kept in db.stockLog. */
I.box = I.box || sv('<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>');
const rawRows = (p) => varsOf(Object.assign({}, p, { stock: 'order' })); /* the rows as saved, without orders held back */
const stockTot = (p) => rawRows(p).reduce((a, v) => a + nOf(v), 0);
const cntOf = (v) => Math.max(0, Math.round(+toEn(v.n)) || 0); /* a draft row: an empty box is 0 */
function ensureVars(p) { if (!p.vars || !p.vars.length) { p.vars = rawRows(p).map((v) => ({ size: v.size || '', k: v.k, w: v.w, out: !!v.out })); delete p.sizes; } return p.vars; }
function stockLogAdd(e) { (db.stockLog = db.stockLog || []).unshift(Object.assign({ at: Date.now() }, e)); if (db.stockLog.length > 400) db.stockLog.length = 400; }
const rowOf = (p, size, k) => { const vs = ensureVars(p); return vs.find((v) => sizeKey(v.size) === sizeKey(size) && (+v.k || +p.karat || 18) === (+k || 18)) || (vs.length === 1 ? vs[0] : null); };
function stockApply() {
  const os = REC.orders(); let ch = false;
  os.forEach((o) => {
    if (!o || o.sample) return;
    const take = !o.stk && o.status !== 'cancel', back = o.stk === 1 && o.status === 'cancel' && !o.stkBack;
    if (!take && !back) return;
    (o.items || []).forEach((it) => {
      const pr = db.products.find((x) => x.id === +it.id); if (!pr || pr.stock === 'order') return; const v = rowOf(pr, it.size, it.k); if (!v) return;
      const before = nOf(v), after = Math.max(0, before + (take ? -1 : 1) * (+it.qty || 1)); v.n = after; v.out = after <= 0;
      stockLogAdd({ pid: pr.id, size: v.size || '', k: +v.k || 18, d: after - before, n: after, why: take ? 'sale' : 'cancel', ref: o.id });
    });
    if (take) o.stk = 1; if (back) o.stkBack = 1; ch = true;
  });
  if (ch) { putOrders(os); persist(); }
  stockResv();
}
function stockSet(pid, i, n) {
  const pr = db.products.find((x) => x.id === pid); if (!pr) return false; const vs = ensureVars(pr), v = vs[i]; if (!v) return false;
  const before = nOf(v), after = Math.max(0, Math.round(+n) || 0); if (after === before) return false;
  v.n = after; v.out = pr.stock !== 'order' && after <= 0;
  stockLogAdd({ pid, size: v.size || '', k: +v.k || 18, d: after - before, n: after, why: 'edit' }); persist(); stockResv(); return true;
}
const stockChip = (p) => (p.stock === 'order' ? chip('st-order', 'سفارشی') : p.stock === 'out' ? chip('st-out', 'ناموجود') : stockTot(p) ? chip('st-ready', `آماده، ${fa(stockTot(p))} عدد`) : chip('st-out', 'تمام شد'));
const rowName = (p, v) => [v.size ? (kindOfCat(p.cat) === 'bangle' ? sizeTxt('bangle', v.size) : 'سایز ' + fa(v.size)) : '', fa(+v.k || 18) + ' عیار', +v.w > 0 ? fw(+v.w) + ' گرم' : ''].filter(Boolean).join('، ');
const WHY = { sale: 'فروش', cancel: 'لغو سفارش', edit: 'تغییر در انبار', pedit: 'تغییر در صفحه‌ی محصول', new: 'محصول تازه', in_ws: 'ورود از کارگاه', in_buy: 'خرید از همکار', ret: 'مرجوعی مشتری', melt: 'ذوب یا تبدیل', dmg: 'آسیب یا مفقودی', lend: 'امانت یا نمونه', count: 'انبارگردانی' };
/* movements entered by hand: + comes in, − goes out */
const MOVES = [['in_ws', 'ورود از کارگاه', 1], ['in_buy', 'خرید از همکار یا بنکدار', 1], ['ret', 'مرجوعی مشتری', 1], ['melt', 'ذوب یا تبدیل', -1], ['dmg', 'آسیب یا مفقودی', -1], ['lend', 'امانت یا نمونه (بیرون از گالری)', -1]];
const stockLow = () => Math.max(0, Math.round(+db.settings.stockLow) || 1);
const rowVal = (p, v) => nOf(v) * Math.round((+v.w || 0) * rateFor(v.k || 18, db.settings));
const rowSale = (p, v) => nOf(v) * priceCalc(p, v, db.settings, db.camp).total;
VIEWS.stock = () => {
  const s = LST('stk', {}), LOW = stockLow();
  head('انبار و موجودی', null, `<button class="btn o sm" type="button" data-act="stk-csv">${I.download || ''}<span class="d-only">خروجی اکسل</span></button><a class="btn o sm" href="#stock-count">${I.check || ''}<span>انبارگردانی</span></a><button class="btn sm" type="button" data-act="stk-move">${I.plus}<span>ورود و خروج</span></button>`);
  const all = db.products, ready = all.filter((p) => p.stock === 'ready'), kind = (p) => (p.stock !== 'ready' ? p.stock : !stockTot(p) ? 'zero' : stockTot(p) <= LOW ? 'low' : 'in');
  const tot = ready.reduce((a, p) => a + stockTot(p), 0), byK = {}; ready.forEach((p) => rawRows(p).forEach((v) => { byK[+v.k || 18] = (byK[+v.k || 18] || 0) + nOf(v) * (+v.w || 0); }));
  const gw = Object.values(byK).reduce((a, x) => a + x, 0), nZero = ready.filter((p) => kind(p) === 'zero').length, nLow = ready.filter((p) => kind(p) === 'low').length;
  const gVal = ready.reduce((a, p) => a + rawRows(p).reduce((b, v) => b + rowVal(p, v), 0), 0), sVal = ready.reduce((a, p) => a + rawRows(p).reduce((b, v) => b + rowSale(p, v), 0), 0);
  let list = all.filter((p) => (!s.c || p.cat === s.c) && (!s.f || kind(p) === s.f) && hit(s.q, p.name, (p.tags || []).join(' '), p.slug, p.id));
  const order = { zero: 0, low: 1, in: 2, out: 3, order: 4 }; list.sort((a, b) => order[kind(a)] - order[kind(b)] || a.name.localeCompare(b.name, 'fa'));
  const pg = lpage('stk', list, 'محصول');
  const tile = (n, t, sub, f) => `<button type="button" class="stk-t${s.f === f && f ? ' on' : ''}" data-act="stk-f" data-f="${f || ''}"><b>${n}</b><span>${t}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const rowsHTML = (p) => (p.stock === 'order' ? '<span class="mute small">ساخت پس از سفارش؛ شمارش ندارد</span>' : `<div class="stk-vs">${rawRows(p).map((v, i) => `<div class="stk-v${nOf(v) ? '' : ' z'}"><span class="small">${esc(rowName(p, v))} <input class="stk-code" data-stkcode="${p.id}:${i}" value="${esc(((p.vars || [])[i] || {}).code || '')}" placeholder="کد یا بارکد" aria-label="کد قطعه، ${esc(p.name)}، ${esc(rowName(p, v))}"></span><span class="stk-n"><button class="ib" type="button" data-act="stk-d" data-id="${p.id}" data-i="${i}" data-d="-1" aria-label="یکی کمتر"${nOf(v) ? '' : ' disabled'}>−</button><input data-stk="${p.id}:${i}" value="${fa(nOf(v))}" inputmode="numeric" aria-label="موجودی ${esc(p.name)}، ${esc(rowName(p, v))}"><button class="ib" type="button" data-act="stk-d" data-id="${p.id}" data-i="${i}" data-d="1" aria-label="یکی بیشتر">+</button></span></div>`).join('')}</div>`);
  const log = (db.stockLog || []).slice(0, 40);
  show(`${noteBox('هر ردیف یک سایز و عیار از یک قطعه‌ی آماده است. با هر خرید از فروشگاه، موجودی خودکار کم می‌شود و اگر سفارش لغو شود برمی‌گردد. وقتی همه‌ی سایزهای یک قطعه تمام شود، فروشگاه آن را «ناموجود» نشان می‌دهد و مشتری می‌تواند سفارش ساخت بدهد. قطعه‌های «سفارشی» شمارش ندارند. نوع فروش هر قطعه در صفحه‌ی همان محصول، کارت «انتشار»، عوض می‌شود.')}
<div class="stk-ts">${tile(fa(tot), 'قطعه‌ی آماده در انبار', `در ${fa(ready.filter((p) => stockTot(p)).length)} محصول`, '')}${tile(fw(Math.round(gw * 10) / 10), 'گرم طلای انبار', Object.keys(byK).length > 1 ? Object.entries(byK).map(([k, w]) => `${fa(k)} عیار: ${fw(Math.round(w * 10) / 10)}`).join('، ') : '', '')}${tile(tmn(gVal), 'ارزش طلای انبار (تومان)', 'با نرخ امروز، بدون اجرت', '')}${tile(tmn(sVal), 'ارزش فروش انبار (تومان)', 'با قیمت امروز فروشگاه', '')}${tile(fa(nLow), LOW > 1 ? `${fa(LOW)} عدد یا کمتر مانده` : 'فقط یک عدد مانده', '', 'low')}${tile(fa(nZero), 'تمام شده', 'در فروشگاه «ناموجود»', 'zero')}</div>
<p class="fh" style="margin:-4px 0 12px">هشدار کمبود وقتی موجودی یک قطعه <label style="display:inline-flex;align-items:center;gap:6px">به <input id="stk-low" value="${fa(LOW)}" inputmode="numeric" style="width:44px;text-align:center;border:1px solid var(--line);border-radius:7px;padding:2px 4px" aria-label="حد هشدار کمبود"> عدد یا کمتر</label> برسد.</p>
${lbar('stk', { ph: 'نام یا شماره‌ی محصول', filters: [
    { f: 'f', label: 'موجودی', all: 'همه', opts: [['in', 'موجود', all.filter((p) => kind(p) === 'in').length], ['low', 'رو به اتمام', nLow], ['zero', 'تمام شده', nZero], ['out', 'ناموجود (دستی)', all.filter((p) => p.stock === 'out').length], ['order', 'سفارشی', all.filter((p) => p.stock === 'order').length]] },
    { f: 'c', label: 'دسته', all: 'همه‌ی دسته‌ها', opts: db.cats.map((c) => [c.slug, esc(c.name), all.filter((p) => p.cat === c.slug).length]) }] })}
${list.length ? `${lcount('stk', list.length, all.length, 'محصول')}<div class="stk-l">${pg.rows.map((p) => `<div class="stk-r"><a class="stk-p" href="#p-${p.id}">${thumb(pimg(p))}<span class="tx"><b>${esc(p.name)}</b><small>${esc(catName(p.cat))}${p.status === 'draft' ? '، پیش‌نویس' : ''}</small></span></a><span class="stk-c">${stockChip(p)}</span>${rowsHTML(p)}</div>`).join('')}</div>${pg.html}` : empty('محصولی با این فیلترها نیست.', '', '')}
${card('گردش انبار', 'آخرین تغییرهای موجودی', log.length ? `<table class="tbl stk-log"><thead><tr><th>زمان</th><th>محصول</th><th>ردیف</th><th>تغییر</th><th>علت</th><th>موجودی بعد</th></tr></thead><tbody>${log.map((e) => { const pr = prod(e.pid); return `<tr><td class="small">${when(e.at)}</td><td>${pr ? `<a href="#p-${pr.id}">${esc(pr.name)}</a>` : '—'}</td><td class="small">${pr ? esc(rowName(pr, e)) : ''}</td><td class="num ${e.d > 0 ? 'up' : 'dn'}">${e.d > 0 ? '+' : '−'}${fa(Math.abs(e.d))}</td><td class="small">${WHY[e.why] || ''}${e.ref ? `${e.why === 'sale' ? '، سفارش' : ''} <a href="#order-${e.ref}">${fa(e.ref)}</a>` : ''}${e.note ? `<div class="mute">${esc(e.note)}</div>` : ''}</td><td class="num">${fa(e.n)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="mute small">هنوز تغییری ثبت نشده. خریدها، لغوها و تغییرهای دستی اینجا می‌آیند.</p>')}`);
};
ACT['stk-f'] = (b) => { const s = LST('stk', {}); s.f = s.f === b.dataset.f ? '' : b.dataset.f; s.pg = 1; route(); };
ACT['stk-d'] = (b) => { const pr = db.products.find((x) => x.id === +b.dataset.id); if (!pr) return; const v = ensureVars(pr)[+b.dataset.i]; if (stockSet(pr.id, +b.dataset.i, nOf(v) + (+b.dataset.d))) { const y = scrollY; route(); scrollTo(0, y); } };
document.addEventListener('change', (e) => { const el = e.target; if (!el.dataset || !el.dataset.stk) return; const [id, i] = el.dataset.stk.split(':').map(Number); const n = +toEn(el.value); if (!(n >= 0)) { toast('عدد موجودی را بنویسید.', true); route(); return; } if (stockSet(id, i, n)) { const y = scrollY; route(); scrollTo(0, y); toast('موجودی ذخیره شد.'); } });
ACT['stk-csv'] = () => {
  const rows = [['محصول', 'شماره', 'کد قطعه', 'دسته', 'نوع فروش', 'سایز', 'عیار', 'وزن (گرم)', 'موجودی', 'ارزش طلا با نرخ امروز (تومان)', 'ارزش فروش امروز (تومان)']];
  db.products.forEach((p) => rawRows(p).forEach((v, i) => rows.push([p.name, p.id, ((p.vars || [])[i] || {}).code || '', catName(p.cat), { ready: 'آماده', order: 'سفارشی', out: 'ناموجود' }[p.stock || 'ready'], v.size || '', +v.k || 18, +v.w || 0, p.stock === 'order' ? '' : nOf(v), p.stock === 'order' ? '' : rowVal(p, v), p.stock === 'order' ? '' : rowSale(p, v)])));
  const csv = '\ufeff' + rows.map((r) => r.map((v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'rasta-stock.csv'; document.body.appendChild(a); a.click(); a.remove();
};
/* a row's own code (barcode or tag): kept on vars[i].code */
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'stk-low') { const n = Math.round(+toEn(el.value)); if (!(n >= 0)) { toast('یک عدد بنویسید.', true); return; } db.settings.stockLow = n || 1; persist(); route(); toast('حد هشدار کمبود ذخیره شد.'); return; }
  if (!el.dataset || !el.dataset.stkcode) return;
  const [id, i] = el.dataset.stkcode.split(':').map(Number), pr = db.products.find((x) => x.id === id); if (!pr) return;
  const v = ensureVars(pr)[i]; if (!v) return; const code = toEn(el.value).trim();
  if (code && db.products.some((p) => (p.vars || []).some((w, j) => w.code === code && !(p.id === id && j === i)))) { toast('این کد برای قطعه‌ی دیگری ثبت شده است.', true); el.value = v.code || ''; return; }
  v.code = code; persist(); toast('کد قطعه ذخیره شد.');
});
/* goods in and out by hand: from the workshop, bought from a trader, a customer's return, melted, damaged, lent */
function moveModal(st) {
  st = st || { why: 'in_ws', pid: '', i: 0, n: 1, note: '', amt: '', acct: 'bank' };
  const ready = db.products.filter((p) => p.stock !== 'order').sort((a, b) => a.name.localeCompare(b.name, 'fa')), pr = ready.find((p) => p.id === +st.pid), rows = pr ? rawRows(pr) : [];
  const out = (MOVES.find((m) => m[0] === st.why) || [])[2] < 0, F = FIN.load();
  const s = modal('ورود و خروج انبار', `<div class="stack">
<label class="f"><span class="fl">نوع</span><select id="mv-why">${MOVES.map(([k, n, d]) => `<option value="${k}"${k === st.why ? ' selected' : ''}>${d > 0 ? '+' : '−'} ${n}</option>`).join('')}</select></label>
<label class="f"><span class="fl">قطعه</span><select id="mv-pid"><option value="">انتخاب کنید</option>${ready.map((p) => `<option value="${p.id}"${p.id === +st.pid ? ' selected' : ''}>${esc(p.name)} (${fa(stockTot(p))} عدد)</option>`).join('')}</select></label>
${pr ? `<label class="f"><span class="fl">سایز و عیار</span><select id="mv-i">${rows.map((v, i) => `<option value="${i}"${i === +st.i ? ' selected' : ''}>${esc(rowName(pr, v))}، موجودی ${fa(nOf(v))}${((pr.vars || [])[i] || {}).code ? '، کد ' + esc(pr.vars[i].code) : ''}</option>`).join('')}</select></label>` : '<p class="fh">برای قطعه‌ای که هنوز در فروشگاه نیست، اول از «محصولات» آن را بسازید.</p>'}
<div class="cols2"><label class="f"><span class="fl">تعداد</span><input id="mv-n" inputmode="numeric" value="${fa(st.n)}"></label>
${!out ? `<label class="f"><span class="fl">مبلغ پرداختی <small class="mute">اختیاری</small></span><input id="mv-amt" inputmode="numeric" value="${st.amt ? tmn(st.amt) : ''}" placeholder="اجرت کارگاه یا بهای خرید"></label>` : '<span></span>'}</div>
${!out ? `<label class="f"><span class="fl">از حساب <small class="mute">اگر مبلغ نوشتید، به‌عنوان هزینه در «دریافت‌ها و هزینه‌ها» می‌آید</small></span><select id="mv-acct">${F.accts.filter((a) => a.k !== 'gold').map((a) => `<option value="${a.id}"${a.id === st.acct ? ' selected' : ''}>${esc(a.n)}</option>`).join('')}</select></label>` : ''}
<label class="f"><span class="fl">توضیح <small class="mute">اختیاری</small></span><input id="mv-note" value="${esc(st.note)}" placeholder="مثلاً: فاکتور کارگاه ۱۲۳، یا نام مشتری"></label></div>`,
    `<button class="btn" type="button" data-mv="ok">ثبت</button><button class="btn o" type="button" data-mv="no">انصراف</button>`);
  const read = () => ({ why: s.querySelector('#mv-why').value, pid: s.querySelector('#mv-pid').value, i: +((s.querySelector('#mv-i') || {}).value || 0), n: Math.round(+toEn(s.querySelector('#mv-n').value)) || 0, note: s.querySelector('#mv-note').value.trim(), amt: +toEn((s.querySelector('#mv-amt') || {}).value || '').replace(/\D/g, '') || 0, acct: (s.querySelector('#mv-acct') || {}).value || 'bank' });
  s.querySelector('#mv-why').onchange = s.querySelector('#mv-pid').onchange = () => moveModal(Object.assign(read(), { i: 0 }));
  s.querySelector('[data-mv="no"]').onclick = () => closeModal();
  s.querySelector('[data-mv="ok"]').onclick = () => {
    const x = read(), p = db.products.find((q) => q.id === +x.pid), m = MOVES.find((q) => q[0] === x.why);
    if (!p) { toast('قطعه را انتخاب کنید.', true); return; } if (!(x.n > 0)) { toast('تعداد را بنویسید.', true); return; }
    const v = ensureVars(p)[x.i]; if (!v) return; const before = nOf(v);
    if (m[2] < 0 && x.n > before) { toast(`از این ردیف فقط ${fa(before)} عدد در انبار است.`, true); return; }
    const after = before + m[2] * x.n; v.n = after; v.out = p.stock !== 'order' && after <= 0;
    stockLogAdd({ pid: p.id, size: v.size || '', k: +v.k || 18, d: after - before, n: after, why: x.why, note: x.note });
    if (x.amt > 0) { const F2 = FIN.load(); F2.ledger.unshift({ id: uid(), at: Date.now(), t: 'exp', cat: x.why === 'in_buy' ? 'خرید طلا و قطعه' : 'ساخت و کارگاه', amt: x.amt, acct: x.acct, note: `${m[1]}: ${p.name}، ${fa(x.n)} عدد${x.note ? '، ' + x.note : ''}` }); FIN.save(F2); }
    persist(); stockResv(); closeModal(); toast(`${m[1]} ثبت شد؛ موجودی تازه ${fa(after)}.`); route();
  };
}
ACT['stk-move'] = () => moveModal();
/* stocktake: count every ready row, then save; each difference is logged as «انبارگردانی» */
const TAKE = {};
VIEWS['stock-count'] = () => {
  head('انبارگردانی', ['stock', 'انبار']);
  const rows = []; db.products.filter((p) => p.stock !== 'order').sort((a, b) => a.name.localeCompare(b.name, 'fa')).forEach((p) => rawRows(p).forEach((v, i) => rows.push({ p, v, i, key: p.id + ':' + i })));
  const diff = rows.filter((r) => TAKE[r.key] != null && TAKE[r.key] !== nOf(r.v));
  show(`${noteBox('قطعه‌ها را بشمارید و عدد هر ردیف را بنویسید. ردیف‌هایی که خالی بمانند عوض نمی‌شوند. با «ثبت انبارگردانی» هر اختلاف با علت «انبارگردانی» در گردش انبار ثبت می‌شود. کد قطعه (اگر دارد) کنار هر ردیف آمده است.')}
<section class="card"><div class="chd"><div><h2>${fa(rows.length)} ردیف در انبار</h2><p>${diff.length ? `${fa(diff.length)} ردیف با سیستم فرق دارد` : 'هنوز اختلافی نیست'}</p></div><div class="row" style="gap:8px"><button class="btn o sm" type="button" data-act="take-clear">پاک کردن شمارش</button><button class="btn sm" type="button" data-act="take-save"${diff.length ? '' : ' disabled'}>ثبت انبارگردانی</button></div></div>
<div class="stk-take" style="font-weight:600;color:var(--mute)"><span>قطعه</span><span style="text-align:center">در سیستم</span><span style="text-align:center">شمارش</span><span style="text-align:center">فرق</span></div>
${rows.map((r) => { const c = TAKE[r.key], d = c == null ? null : c - nOf(r.v); return `<div class="stk-take"><span><b style="font-weight:500">${esc(r.p.name)}</b><br><small class="mute">${esc(rowName(r.p, r.v))}${((r.p.vars || [])[r.i] || {}).code ? '، کد ' + esc(r.p.vars[r.i].code) : ''}</small></span><span style="text-align:center">${fa(nOf(r.v))}</span><input data-take="${r.key}" inputmode="numeric" value="${c == null ? '' : fa(c)}" aria-label="شمارش ${esc(r.p.name)}، ${esc(rowName(r.p, r.v))}"><span class="df ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d == null || d === 0 ? '—' : (d > 0 ? '+' : '−') + fa(Math.abs(d))}</span></div>`; }).join('')}</section>`);
};
document.addEventListener('change', (e) => { const el = e.target; if (!el.dataset || !el.dataset.take) return; const v = toEn(el.value).trim(); if (v === '') delete TAKE[el.dataset.take]; else if (+v >= 0) TAKE[el.dataset.take] = Math.round(+v); const y = scrollY; VIEWS['stock-count'](); scrollTo(0, y); });
ACT['take-clear'] = () => { Object.keys(TAKE).forEach((k) => delete TAKE[k]); VIEWS['stock-count'](); };
ACT['take-save'] = async () => {
  const keys = Object.keys(TAKE); let n = 0;
  if (!(await ask('ثبت انبارگردانی', 'موجودی ردیف‌هایی که شمرده‌اید با عدد شمارش جایگزین می‌شود و اختلاف‌ها در گردش انبار ثبت می‌شوند.', 'ثبت'))) return;
  keys.forEach((k) => { const [id, i] = k.split(':').map(Number), p = db.products.find((x) => x.id === id); if (!p) return; const v = ensureVars(p)[i]; if (!v) return; const before = nOf(v), after = TAKE[k]; if (after === before) return; v.n = after; v.out = p.stock !== 'order' && after <= 0; stockLogAdd({ pid: id, size: v.size || '', k: +v.k || 18, d: after - before, n: after, why: 'count' }); n++; });
  keys.forEach((k) => delete TAKE[k]); persist(); stockResv(); toast(n ? `${fa(n)} ردیف اصلاح شد.` : 'اختلافی نبود.'); location.hash = '#stock';
};
SECTION.stock = 'stock';
{ const g = NAV.find((x) => x[1].some((y) => y[0] === 'products')); if (g && !g[1].some((y) => y[0] === 'stock')) g[1].splice(g[1].findIndex((y) => y[0] === 'products') + 1, 0, ['stock', 'انبار', I.box, () => db.products.filter((p) => p.stock === 'ready' && !stockTot(p)).length]); }
const sameJMonth = (t) => { const a = jparts(new Date(t)), b = jparts(new Date()); return a && b && a[0] === b[0] && a[1] === b[1]; };

function customers() {
  const m = new Map(), crm = REC.crm();
  const get = (ph) => { const p = normPhone(ph); if (!/^09\d{9}$/.test(p)) return null; if (!m.has(p)) m.set(p, { phone: p, name: '', city: '', reqs: [], orders: [], alerts: [], news: false, first: Infinity, last: 0, spent: 0, sample: false }); return m.get(p); };
  const seen = (c, t) => { c.first = Math.min(c.first, t || Date.now()); c.last = Math.max(c.last, t || 0); };
  REC.reqs().forEach((r) => { const c = get(r.phone); if (!c) return; c.reqs.push(r); if (!c.name) c.name = r.name || ''; c.sample = c.sample || !!r.sample; seen(c, r.at); });
  REC.orders().forEach((o) => { const c = get(o.phone); if (!c) return; c.orders.push(o); c.name = c.name || o.name || ''; c.city = c.city || o.city || ''; if (o.status !== 'cancel') c.spent += o.total || 0; c.sample = c.sample || !!o.sample; seen(c, o.at); });
  REC.alerts().forEach((a) => { const c = get(a.phone); if (!c) return; c.alerts.push(a); seen(c, a.at); });
  REC.news().forEach((n) => { const c = get(n.phone); if (!c) return; c.news = true; seen(c, n.at); });
  Object.values(accAll()).forEach((a) => { const c = get(a.phone); if (!c) return; c.acct = a; if (a.name) c.name = a.name; c.city = c.city || (a.addr || {}).city || ''; c.sample = c.sample || !!a.sample; seen(c, a.at); });
  return [...m.values()].map((c) => Object.assign(c, { note: (crm[c.phone] || {}).note || '', tags: (crm[c.phone] || {}).tags || [] })).sort((a, b) => b.last - a.last);
}

/* dashboard */
/* the store's outgoing SMS (demo: a log; final: the SMS panel) */
const smsCard = (S) => { const sm = smsLog().slice(0, 5), mgr = S.contact.manager; return card('پیامک‌های فروشگاه', mgr ? `به مدیر: ${phoneFa(mgr)}` : '', `${mgr ? '' : noteBox('موبایل مدیر فروشگاه ثبت نشده؛ پیامک تأیید طرح‌ها به کسی نمی‌رسد. <a href="#settings">ثبت در تنظیمات</a>', 1)}${sm.length ? `<div class="todo">${sm.map((m) => `<a href="${m.ref ? (/^(design-ok|depAsk)$/.test(m.kind) || /^9\d{5}$/.test(m.ref) ? '#req-' : '#order-') + esc(m.ref) : '#dash'}"><span class="tx"><b style="font-weight:400;line-height:1.9">${esc(m.text)}${m.sample ? '<span class="sample">نمونه</span>' : ''}</b><small>${m.to ? phoneFa(m.to) : 'بدون گیرنده'}، ${ago(m.at)}</small></span></a>`).join('')}</div>` : '<p class="mute small">هنوز پیامکی فرستاده نشده است.</p>'}<p class="fh" style="margin-top:8px">نمایشی: پیامک واقعاً فرستاده نمی‌شود؛ در نسخه‌ی نهایی از پنل پیامک می‌رود.</p>`); };
VIEWS.dash = () => {
  head('داشبورد', null, `<a class="btn o sm d-only" href="index.html" target="_blank" rel="noopener">${I.ext}دیدن فروشگاه</a>`);
  const rs = REC.reqs(), os = REC.orders(), al = REC.alerts(), S = db.settings, C = db.camp, rate = numT(S.rate), ry = numT(S.rateY) || rate;
  const nR = rs.filter((r) => ['review', 'design'].includes(r.status)).length, aR = rs.filter((r) => r.status === 'approve').length, aOk = rs.filter(designOkd).length, mR = rs.filter((r) => r.status === 'make').length, dR = rs.filter((r) => r.status === 'done').length;
  const nO = os.filter((o) => o.status === 'new').length, sO = os.filter((o) => ['paid', 'prep'].includes(o.status)).length;
  const monthSales = os.filter((o) => o.status !== 'cancel' && sameJMonth(o.at)).reduce((a, o) => a + (o.total || 0), 0);
  const hit = al.filter((a) => rate && rate <= a.target).length, issues = seoIssues(), errs = issues.filter((x) => x.lv === 'e').length;
  const ph = db.pages.reduce((a, p) => a + placeholders(p.body).length + (p.faq || []).reduce((b, f) => b + placeholders(f.a).length, 0), 0), miss = ['tel', 'address'].filter((k) => !S.contact[k]).length;
  let today = jdate(Date.now(), true); try { today = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', weekday: 'long' }).format(new Date()) + '، ' + today; } catch (e) { /* date only */ }
  const live = C.on && C.items.length && (!C.end || Date.parse(C.end) > Date.now()), left = C.end ? Math.ceil((Date.parse(C.end) - Date.now()) / 864e5) : 0;
  const todo = [
    [nO, 'سفارش تازه‌ی فروشگاه', 'پرداخت و هماهنگی ارسال', '#orders', 1],
    [sO, 'سفارش آماده‌ی ارسال', 'بسته‌بندی و ارسال بیمه‌شده', '#orders'],
    [aOk, 'طرحی که مشتری در حسابش تأیید کرده', 'بعد از پیش‌پرداخت، «در حال ساخت» را بزنید', '#requests', 1],
    [aR - aOk, 'طرح در انتظار تأیید مشتری', 'مشتری طرح را در حسابش می‌بیند و تأیید می‌کند', '#requests'],
    [dR, 'سفارش اختصاصی آماده‌ی تحویل', 'ارسال یا تحویل در گالری', '#requests', 1],
    [mR, 'سفارش اختصاصی در دست ساخت', '', '#requests'],
    [nR, 'سفارش اختصاصی در اتوماسیون رستا', 'بررسی و طراحی؛ وضعیت خودکار به‌روز می‌شود', '#requests'],
    [hit, 'هشدار قیمتی که به نرخ هدف رسیده', 'به این مشتری‌ها خبر بدهید', '#alerts', 1],
    [errs, 'مورد سئو که امتیاز را پایین آورده', 'توضیح محصول، توضیح عکس یا متن صفحه‌ها', '#seo'],
    [ph + miss, 'متن یا اطلاعاتی که هنوز باید نوشته شود', ph ? 'متن‌های داخل [ ] در صفحه‌ها' : 'تلفن یا نشانی گالری', ph ? '#pages' : '#settings'],
    ...(window.FINA ? FINA.todo() : []),
    ...(window.SEASA ? SEASA.todo() : []),
    ...(window.PINA ? PINA.todo() : [])
  ].filter((x) => x[0] > 0);
  const recent = rs.map((r) => ({ t: r.at, h: '#req-' + r.id, b: `${esc(r.name || 'مشتری')}، ${esc(r.type)}`, s: 'سفارش اختصاصی', c: reqChip(r), sm: r.sample }))
    .concat(os.map((o) => ({ t: o.at, h: '#order-' + o.id, b: `${esc(o.name)}، ${fa(o.items.reduce((a, b) => a + b.qty, 0))} قطعه`, s: money(o.total), c: chip('st-' + o.status, ostName(o.status)), sm: o.sample }))).sort((a, b) => b.t - a.t).slice(0, 6);
  show(`<div class="hello"><div><h2>سلام</h2><p>${today}</p></div></div>
<div class="kpis">
<a class="kpi${aOk + dR ? ' hot' : ''}" href="#requests"><small>سفارش اختصاصی در جریان</small><b>${fa(nR + aR + mR + dR)}</b><span>${fa(aOk + dR)} منتظر کار شما، ${fa(rs.length)} در کل</span></a>
<a class="kpi${nO ? ' hot' : ''}" href="#orders"><small>سفارش فروشگاه در جریان</small><b>${fa(nO + sO)}</b><span>${fa(os.length)} سفارش در کل</span></a>
<a class="kpi" href="#fin"><small>فروش این ماه</small><b style="font-size:20px">${tmn(monthSales)}</b><span>تومان، بدون لغوشده‌ها</span></a>
<a class="kpi" href="#customers"><small>مشتریان</small><b>${fa(customers().length)}</b><span>از سفارش‌ها، درخواست‌ها و هشدارها</span></a>
</div>
<div class="grid2"><div class="col">
${card('کارهای امروز', todo.length ? '' : 'کار عقب‌افتاده‌ای نیست.', todo.length ? `<div class="todo">${todo.map(([n, t, s, h, hot]) => `<a href="${h}"><span class="n${hot ? ' hot' : ''}">${fa(n)}</span><span class="tx"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${I.left}</a>`).join('')}</div>` : '')}
${card('آخرین فعالیت‌ها', '', recent.length ? `<div class="todo">${recent.map((x) => `<a href="${x.h}"><span class="tx"><b>${x.b}${x.sm ? '<span class="sample">نمونه</span>' : ''}</b><small>${x.s}، ${ago(x.t)}</small></span>${x.c}</a>`).join('')}</div>` : `<p class="mute small">هنوز سفارش یا درخواستی ثبت نشده است. برای دیدن پنل با داده‌ی نمونه، از <a href="#settings" style="text-decoration:underline">تنظیمات</a> «افزودن داده‌ی نمونه» را بزنید.</p>`)}
</div><div class="col">
${smsCard(S)}
${S.rateSrc.mode === 'auto' ? card('نرخ طلای ۱۸ عیار', `خودکار از ${esc((RATE_PRESETS[S.rateSrc.provider] || {}).n || 'وب‌سرویس')}`, `<div class="rnow"><b>${tmn(rate)}</b><span>تومان برای هر گرم</span></div><p class="small mute" style="margin-top:4px">${S.rateSrc.okAt ? 'به‌روزرسانی ' + ago(S.rateSrc.okAt) : 'هنوز از وب‌سرویس دریافت نشده'}${ry && rate !== ry ? `، ${rate > ry ? 'بالاتر' : 'پایین‌تر'} از دیروز` : ''}</p>${S.rateSrc.pending ? `<div class="note w" style="margin-top:10px">${I.warn}<span>نرخ تازه‌ی وب‌سرویس (${tmn(S.rateSrc.pending)}) بیش از ۸٪ با نرخ فعلی فرق دارد و منتظر تأیید شماست.</span></div><button class="btn sm" type="button" data-act="rate-accept" style="margin-top:8px">تأیید نرخ تازه</button>` : S.rateSrc.err ? `<div style="margin-top:10px">${noteBox(esc(S.rateSrc.err), 1)}</div>` : ''}<div class="row" style="margin-top:12px"><button class="btn o sm" type="button" data-act="rate-now">${I.clock}به‌روزرسانی الان</button><a class="btn g sm" href="#settings">تنظیمات نرخ</a></div>`)
  : card('نرخ طلای ۱۸ عیار', `دستی؛ آخرین ثبت: ${esc(fa(S.rateAt || '—'))}${ry && rate !== ry ? `، ${rate > ry ? 'بالاتر' : 'پایین‌تر'} از دیروز` : ''}`, `<form class="rateq" id="rate-q"><label class="f"><span class="fl">هر گرم، به تومان</span><span class="unit"><input id="rq" inputmode="numeric" value="${tmn(rate)}" aria-describedby="rq-h"><span>تومان</span></span></label><button class="btn" type="submit">ثبت نرخ امروز</button></form><small class="fh" id="rq-h" style="display:block;margin-top:8px">قیمت همه‌ی قطعه‌ها با این نرخ حساب می‌شود. <a href="#settings" style="text-decoration:underline">اتصال به وب‌سرویس قیمت طلا</a> تا نرخ خودکار به‌روز شود.</small>`)}
${card('ردیف تخفیف صفحه‌ی اصلی', live ? `${esc(C.title)}، ${left > 0 ? fa(left) + ' روز مانده' : 'امروز تمام می‌شود'}` : C.on ? 'روشن است ولی زمانش تمام شده یا قطعه‌ای ندارد' : 'خاموش است', `<div class="row sb">${fSwQuick('camp-on', 'نمایش در صفحه‌ی اصلی', C.on)}<a class="btn o sm" href="#home" data-act="go-camp">ویرایش</a></div>`)}
${card('فروشگاه', '', `<div class="todo"><a href="#products"><span class="tx"><b>${fa(db.products.filter((p) => p.status !== 'draft').length)} محصول منتشرشده</b><small>${fa(db.products.filter((p) => p.status === 'draft').length)} پیش‌نویس، ${fa(db.products.filter((p) => p.stock === 'out').length)} ناموجود</small></span>${I.left}</a><a href="#stock"><span class="tx"><b>انبار: ${fa(db.products.filter((p) => p.stock === 'ready').reduce((a, p) => a + stockTot(p), 0))} قطعه‌ی آماده</b><small>${fa(db.products.filter((p) => p.stock === 'ready' && stockTot(p) === 1).length)} محصول فقط یک عدد، ${fa(db.products.filter((p) => p.stock === 'ready' && !stockTot(p)).length)} تمام شده</small></span>${I.left}</a><a href="#seo"><span class="tx"><b>امتیاز سئو ${fa(seoScoreAll())}٪</b><small>${fa(issues.length)} مورد برای بهتر شدن</small></span>${I.left}</a></div>`)}
</div></div>`);
  const rq = $('#rate-q'); if (rq) rq.onsubmit = (e) => {
    e.preventDefault(); const v = numT($('#rq').value);
    if (v < 1e6 || v > 2e9) { toast('نرخ را به تومان و برای هر گرم بنویسید؛ مثل ۲۵٬۸۰۰٬۰۰۰.', true); $('#rq').focus(); return; }
    applyRate(v, 'manual'); toast('نرخ ثبت شد. قیمت همه‌ی قطعه‌ها با نرخ تازه حساب می‌شود.'); VIEWS.dash();
  };
};
const fSwQuick = (id, label, on) => `<label class="sw"><input type="checkbox" id="${id}"${on ? ' checked' : ''}><i></i><span><b>${label}</b></span></label>`;
document.addEventListener('change', (e) => {
  if (e.target.id === 'camp-on') { db.camp.on = e.target.checked; persist(); toast(db.camp.on ? 'ردیف تخفیف در صفحه‌ی اصلی نمایش داده می‌شود.' : 'ردیف تخفیف از صفحه‌ی اصلی برداشته شد.'); if (H === 'dash') VIEWS.dash(); }
});
ACT['go-camp'] = () => { VIEWSTATE.focus = 'camp'; };

/* custom-order requests */
VIEWS.requests = () => {
  const all = REC.reqs(), s = LST('r', { so: 'new' });
  head('سفارش‌های اختصاصی');
  const types = [...new Set(all.map((r) => r.type).filter(Boolean))];
  let list = all.filter((r) => (!s.st || r.status === s.st) && (!s.ty || r.type === s.ty) && (!s.d || r.at >= since(s.d)) && hit(s.q, r.name, r.phone, r.id, r.type, r.desc, r.metal));
  list.sort((x, y) => (s.so === 'old' ? x.at - y.at : y.at - x.at));
  const pg = lpage('r', list, 'درخواست');
  show(`${lbar('r', { ph: 'نام، موبایل یا شماره‌ی درخواست', filters: [
    { f: 'st', label: 'وضعیت', all: 'همه‌ی وضعیت‌ها', opts: RST.map(([k, n]) => [k, n, all.filter((r) => r.status === k).length]) },
    { f: 'ty', label: 'نوع قطعه', all: 'همه‌ی قطعه‌ها', opts: types.map((t) => [t, t]) },
    { f: 'd', label: 'زمان ثبت', all: 'همه‌ی زمان‌ها', opts: LDAYS }], sorts: [['new', 'جدیدترین'], ['old', 'قدیمی‌ترین']] })}
${list.length ? `${lcount('r', list.length, all.length, 'درخواست')}<table class="tbl"><thead><tr><th>درخواست</th><th>مشتری</th><th>قطعه</th><th>وضعیت</th><th>زمان</th></tr></thead><tbody>${pg.rows.map((r) => `<tr data-href="#req-${r.id}"><td class="num">${fa(r.id)}${r.sample ? '<span class="sample">نمونه</span>' : ''}</td><td><b class="nm">${esc(r.name || '—')}</b><div class="mute small ltr" style="text-align:right">${phoneFa(r.phone)}</div></td><td>${esc(r.type)}${r.metal ? '، ' + esc(r.metal) : ''}${r.kind === 'size' ? `<small style="display:block;color:var(--mute)">با سایز دلخواه: ${esc(r.size || '')}</small>` : ''}${r.photos && r.photos.length ? ` <span class="mute small">(${fa(r.photos.length)} عکس)</span>` : ''}</td><td>${reqChip(r)}</td><td class="mute small" title="${esc(when(r.at))}">${ago(r.at)}</td></tr>`).join('')}</tbody></table>
<div class="list m-only">${pg.rows.map((r) => `<a class="li" href="#req-${r.id}"><span class="tx"><b>${esc(r.name || 'مشتری')}، ${esc(r.type)}${r.kind === 'size' ? '، سایز دلخواه' : ''}${r.sample ? '<span class="sample">نمونه</span>' : ''}</b><small>درخواست ${fa(r.id)}، ${ago(r.at)}</small></span><span class="end">${reqChip(r)}</span></a>`).join('')}</div>${pg.html}`
    : empty(all.length ? 'درخواستی با این فیلترها نیست.' : 'هنوز درخواست سفارش اختصاصی نرسیده است.', all.length ? 'فیلترها را عوض کنید یا پاکشان کنید.' : 'درخواست‌هایی که مشتری‌ها از فرم «سفارش اختصاصی» می‌فرستند اینجا می‌آیند.', all.length ? `<button class="btn o" type="button" data-act="lclear" data-lk="r">پاک کردن فیلترها</button>` : '<a class="btn o" href="index.html#bespoke" target="_blank" rel="noopener">دیدن فرم در فروشگاه</a>')}`);
};
document.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a,button,input,select')) location.hash = tr.dataset.href; });

VIEWS['req-'] = (id) => {
  const r = REC.reqs().find((x) => x.id === id); if (!r) { show(empty('این درخواست پیدا نشد.', '', '<a class="btn o" href="#requests">همه‌ی درخواست‌ها</a>')); head('درخواست', ['requests', 'سفارش‌های اختصاصی']); return; }
  head('درخواست ' + fa(r.id), ['requests', 'سفارش‌های اختصاصی'], `<button class="btn g sm" type="button" data-act="req-del" data-id="${r.id}">${I.trash}<span class="d-only">حذف</span></button>`);
  /* the product, or for a custom-size order whose product was later deleted, the copy saved with the order */
  const p = (r.ref && prod(r.ref)) || (r.product ? { id: r.product.id, name: r.product.name, cat: r.product.cat, w: r.product.w, imgs: [{ src: r.product.img }] } : null), msg = `سلام ${r.name || ''}، از گالری رستا تماس می‌گیریم درباره‌ی درخواست سفارش اختصاصی شماره‌ی ${fa(r.id)} (${r.type}).`;
  const rows = [['نوع درخواست', r.kind === 'size' ? 'همین طرح با سایز دلخواه مشتری' : ''], ['نوع قطعه', r.type], ['عیار', r.karat], ['رنگ طلا', r.metal], ['نگین', r.stone], ['وزن تقریبی', r.weight], ['سایز', r.size], ['طول زنجیر', r.chain], ['زمان لازم', r.when]].filter((x) => x[1]);
  editor({
    data: { status: r.status || 'review', adminNote: r.adminNote || '', quote: r.quote || '', depAsk: r.depAsk || '', fin: Object.assign({ w: '', k: 18, oj: '', ojT: 'pct', acc: '' }, r.fin || {}) },
    re: /^(status|fin\..*)$/,
    view: (d) => `<div class="grid2"><div class="col">
${card('جزئیات درخواست', `ثبت‌شده ${when(r.at)}${r.sample ? '، داده‌ی نمونه' : ''}`, `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${r.desc ? `<div class="sep"></div><p style="line-height:2;white-space:pre-wrap">${esc(r.desc)}</p>` : ''}`)}
${r.photos && r.photos.length ? card('عکس‌های مشتری', 'برای دیدن بزرگ‌تر روی عکس بزنید.', `<div class="photos">${r.photos.map((u) => `<a href="#" data-act="zoom" data-src="${esc(u)}"><img src="${esc(u)}" alt="عکس نمونه‌ی مشتری"></a>`).join('')}</div>`) : r.noPhotos ? card('عکس‌های مشتری', '', noteBox('مشتری عکس فرستاده بود ولی حجمش برای ذخیره در مرورگر زیاد بود. در نسخه‌ی نهایی عکس‌ها روی سرور ذخیره می‌شوند.', 1)) : ''}
${reqDesignCard(r)}
${p ? card(r.kind === 'size' ? 'محصول (با سایز دلخواه)' : 'بر اساس این محصول', r.kind === 'size' && r.product ? `سایز موجود در فروشگاه: ${r.product.size ? fa(r.product.size) : 'بدون سایز'}؛ سایز خواسته‌شده: ${esc(r.size || '')}` : '', `<a class="li" style="border:1px solid var(--line);border-radius:10px" href="index.html#p-${p.id}" target="_blank" rel="noopener">${thumb(pimg(p))}<span class="tx"><b>${esc(p.name)}</b><small>${catName(p.cat)}، ${fw(p.w)} گرم</small></span>${I.ext}</a>`) : ''}
${window.FINA ? FINA.reqPriceCard(r, d) : ''}
${card('یادداشت داخلی', 'فقط مدیر و کارشناس‌ها این بخش را می‌بینند.', fTa('', 'adminNote', d.adminNote, { ph: 'مثلاً: وزن نهایی ۶ گرم، طرح دوم را پسندید، پنجشنبه تماس دوباره.', rows: 4 }))}
${reqEvents(r).length ? card('تاریخچه', '', `<ul class="hist">${reqEvents(r).map((e) => `<li>${e.t}، ${when(e.at)}</li>`).join('')}<li>ثبت درخواست، ${when(r.at)}</li></ul>`) : ''}
</div><div class="col">
${card('وضعیت', R_AUTO[d.status] ? 'این مرحله را اتوماسیون رستا جلو می‌برد' : '', reqStatusBody(r, d))}
${window.FINA ? FINA.payCard(r.id, 'r') + FINA.invCard(r.id, 'r') : ''}
${card('مشتری', '', `<dl class="kv" style="grid-template-columns:88px 1fr"><dt>نام</dt><dd>${esc(r.name || '—')}</dd><dt>موبایل</dt><dd class="ltr" style="text-align:right">${phoneFa(r.phone)}</dd>${r.channel ? `<dt>راه تماس</dt><dd>${esc(r.channel)}</dd>` : ''}${r.ctime ? `<dt>زمان تماس</dt><dd>${esc(r.ctime)}</dd>` : ''}${accRows(r.phone)}</dl><div class="sep"></div>${contactBtns(r.phone, msg)}<a class="btn g sm" style="margin-top:8px" href="#cust-${normPhone(r.phone)}">${I.users}پرونده‌ی مشتری</a>`)}
${card('نمونه‌کار', 'قطعه‌های تمام‌شده، با اجازه‌ی مشتری، بهترین محتوای سایت‌اند.', shareLine(r) + (r.workId && db.works.some((w) => w.id === r.workId) ? `<a class="btn o sm" href="#work-${r.workId}">${I.image}دیدن نمونه‌کار</a>${r.share && r.share.ok === false && r.share.by === 'customer' && (db.works.find((w) => w.id === r.workId) || {}).status === 'pub' ? ` <button class="btn sm" type="button" data-act="work-hide" data-id="${r.workId}">پنهان کردن نمونه‌کار</button>` : ''}` : `<button class="btn o sm" type="button" data-act="req-work" data-id="${r.id}"${!['done', 'sent'].includes(d.status) ? ' disabled' : ''}>${I.image}انتشار به‌عنوان نمونه‌کار</button>${!['done', 'sent'].includes(d.status) ? '<p class="fh" style="margin-top:8px">وقتی وضعیت «آماده‌ی تحویل» شد فعال می‌شود.</p>' : ''}`))}
</div></div>`,
    save: (d) => {
      const l = REC.reqs(), x = l.find((q) => q.id === id); if (!x) return { err: 'این درخواست دیگر وجود ندارد.' };
      if (+d.depAsk && +d.quote && +d.depAsk > +d.quote) return { err: 'پیش‌پرداخت از قیمت نهایی بیشتر است.', f: 'depAsk' };
      if (+d.depAsk && !+d.quote) return { err: 'برای درخواست پیش‌پرداخت، اول قیمت نهایی را بنویسید.', f: 'quote' };
      if (x.status !== d.status) (x.history = x.history || []).push({ at: Date.now(), s: d.status, by: 'admin' });
      const ask = +d.depAsk && +d.depAsk !== +x.depAsk;
      if (!Array.isArray(x.pays)) { x.pays = FIN.paysOf(x).slice(); delete x.deposit; }
      Object.assign(x, { status: d.status, adminNote: d.adminNote, quote: d.quote, depAsk: d.depAsk, fin: d.fin });
      if (!putReqs(l)) return { err: 'ذخیره نشد؛ فضای مرورگر پر است.' };
      if (ask) FIN.sms('depAsk', x.phone, { نام: x.name || '', سفارش: fa(x.id), مبلغ: tmn(x.quote), پیش: tmn(x.depAsk), لینک: location.href.replace(/admin\.html.*$/, 'index.html#req-' + x.id) }, x.id);
      return { msg: ask ? 'ذخیره شد و پیامک پیش‌پرداخت برای مشتری رفت؛ در حسابش هم می‌تواند بپردازد.' : 'ذخیره شد. مشتری وضعیت تازه را در «سفارش‌های من» می‌بیند.' };
    }
  });
};
/* the record as stored now: automation events and saves add history after the view was built */
const reqHist = (r) => ((REC.reqs().find((q) => q.id === r.id) || r).history || []);
/* status card: read-only while Rasta automation owns the request, then the admin's own steps */
function reqStatusBody(r, d) {
  const s = d.status, ok = s === 'approve' && designOkd(freshReq(r)), hint = `<p class="fh" style="margin-top:8px"><b>کار بعدی:</b> ${ok ? 'مشتری طرح را در حسابش تأیید کرد. بعد از دریافت پیش‌پرداخت، «در حال ساخت» را بزنید.' : RHINT[s] || ''}</p>`;
  if (R_AUTO[s]) {
    const [, ev] = R_AUTO[s];
    return `<p style="margin:0 0 4px">${chip('st-' + s, rstName(s))}</p>${hint}`
      + `<div class="sep"></div><p class="fh"><b>نمایشی:</b> در نسخه‌ی نهایی این خبر از اتوماسیون رستا می‌رسد. برای امتحان:</p><button class="btn o sm" type="button" data-act="req-auto" data-id="${r.id}" style="margin-top:6px">${I.refresh || ''}${ev}</button>`
      + `<div class="sep"></div><button class="btn g sm" type="button" data-act="req-cancel" data-id="${r.id}">${I.x || ''}لغو درخواست</button>`;
  }
  const i = R_ADMIN.indexOf(s), nx = s === 'approve' ? 'make' : i >= 0 && i < R_ADMIN.length - 1 ? R_ADMIN[i + 1] : null;
  const opts = s === 'cancel' ? RST : RST.filter(([k]) => k === s || R_ADMIN.includes(k) || k === 'cancel');
  return `${nx ? `<button class="btn block" type="button" data-act="req-next" data-s="${nx}" data-id="${r.id}" style="margin-bottom:12px">رفتن به مرحله‌ی بعد: ${rstName(nx)}</button>` : ''}${fSel(nx ? 'یا انتخاب دستی' : 'انتخاب دستی', 'status', s, opts)}${hint}<p class="fh">مشتری وضعیت را در «سفارش‌های من» می‌بیند. ${nx ? 'دکمه‌ی مرحله‌ی بعد پس از تأیید شما خودکار ذخیره می‌شود؛ انتخاب دستی را با «ذخیره» ثبت کنید.' : 'انتخاب دستی را با «ذخیره» ثبت کنید.'}</p>`;
}
/* a step changes what the customer sees: ask first, then save at once, so a stray tap never moves a request */
ACT['req-next'] = async (b) => {
  if (!ED) return; const from = ED.draft.status, to = b.dataset.s;
  if (!(await ask('رفتن به مرحله‌ی بعد', `وضعیت درخواست ${fa(b.dataset.id)} از «${rstName(from)}» به «${rstName(to)}» تغییر می‌کند و مشتری آن را در «سفارش‌های من» می‌بیند. مطمئنید؟`, `بله، «${rstName(to)}»`)) || !ED) return;
  ED.draft.status = to; setDirty(true); await doSave();
};
ACT['req-cancel'] = async (b) => {
  if (!ED) return;
  if (!(await ask('لغو درخواست', `درخواست ${fa(b.dataset.id)} لغو می‌شود و مشتری «لغو شد» را در «سفارش‌های من» می‌بیند. مطمئنید؟`, 'بله، لغو شود', 1)) || !ED) return;
  ED.draft.status = 'cancel'; setDirty(true); await doSave();
};
/* demo stand-in for Rasta automation's event: writes the record directly, as the server would, and keeps any unsaved notes */
ACT['req-auto'] = async (b) => {
  const x0 = REC.reqs().find((q) => q.id === b.dataset.id); if (!x0 || !R_AUTO[x0.status]) return;
  const design = x0.status === 'design' ? await designModal(x0) : null; if (x0.status === 'design' && !design) return;
  const l = REC.reqs(), x = l.find((q) => q.id === b.dataset.id); if (!x || x.status !== x0.status) return;
  const to = R_AUTO[x.status][0];
  x.status = to; (x.history = x.history || []).push({ at: Date.now(), s: to, by: 'auto' }); if (design) x.design = design;
  if (!putReqs(l)) { toast('ذخیره نشد؛ فضای مرورگر پر است.', true); return; }
  if (ED) { ED.data.status = to; ED.draft.status = to; paint(true); }
  paintNav(); toast('اتوماسیون رستا: وضعیت شد «' + rstName(to) + '».');
};
ACT['req-del'] = async (b) => {
  if (!(await ask('حذف درخواست', 'این درخواست و عکس‌هایش برای همیشه حذف می‌شوند.', 'حذف', 1))) return;
  putReqs(REC.reqs().filter((r) => r.id !== b.dataset.id)); setDirty(false); ED = null; toast('درخواست حذف شد.'); location.hash = '#requests';
};
/* what the customer said about showing the piece: when the order was placed, or changed later on their request page */
const shareLine = (r) => { const sh = r.share; if (!sh) return '<p class="fh" style="margin:0 0 10px">مشتری درباره‌ی نمایش در نمونه‌کارها چیزی نگفته است (درخواست قدیمی). پیش از انتشار از او بپرسید.</p>';
  const when = sh.at ? jdate(sh.at) : '', wk = r.workId && db.works.find((w) => w.id === r.workId);
  return sh.ok ? `<p class="fh" style="margin:0 0 10px;color:var(--good,#2E7D4F)">✓ مشتری اجازه‌ی نمایش در نمونه‌کارها را داده است${when ? ` (${when})` : ''}.</p>`
    : `<p class="fh" style="margin:0 0 10px;color:var(--bad)">مشتری اجازه‌ی نمایش نداده است${when ? ` (${when})` : ''}.${wk && wk.status === 'pub' ? ' این نمونه‌کار هنوز در سایت است؛ پنهانش کنید.' : ' اگر بعداً تلفنی اجازه داد، موقع انتشار تیکش را بزنید.'}</p>`; };
ACT['work-hide'] = (b) => { const w = db.works.find((x) => x.id === b.dataset.id); if (!w) return; w.status = 'draft'; persist(); paint(); toast('نمونه‌کار پنهان شد.'); };
ACT['req-work'] = (b) => {
  const r = REC.reqs().find((x) => x.id === b.dataset.id); if (!r) return;
  const ph = (r.photos || []).concat(r.product && r.product.img ? [r.product.img] : []).concat(r.design && r.design.imgs ? r.design.imgs : []), sugg = [r.type, 'طلا', r.metal && r.metal !== 'زرد' ? r.metal : ''].filter(Boolean).join(' ');
  const s = modal('انتشار به‌عنوان نمونه‌کار', `${noteBox('عکس واقعی و داستان کوتاه هر قطعه، صفحه‌ای یکتا می‌سازد که در گوگل دیده می‌شود. نام را همان‌طور بنویسید که مردم جست‌وجو می‌کنند؛ مثل «پلاک طلا طرح هخامنشی».')}
<label class="f"><span class="fl">عنوان نمونه‌کار</span><input id="wk-t" value="${esc(sugg)}" autofocus></label>
${ph.length ? `<div class="f"><span class="fl">عکس‌ها</span><div class="photos">${ph.map((u, k) => `<label style="position:relative;display:block;aspect-ratio:1;border-radius:8px;overflow:hidden"><img src="${esc(/^(data:|blob:|https?:)/.test(u) ? u : IMG(u))}" alt=""" style="width:100%;height:100%;object-fit:cover"><input type="checkbox" class="wk-ph" data-k="${k}" checked style="position:absolute;top:6px;right:6px;width:18px;height:18px;accent-color:#111"></label>`).join('')}</div><small class="fh">عکس‌های قطعه‌ی ساخته‌شده را بعداً در صفحه‌ی نمونه‌کار اضافه کنید.</small></div>` : noteBox('این درخواست عکسی ندارد. بعد از ساختن نمونه‌کار، عکس قطعه‌ی ساخته‌شده را اضافه کنید.', 1)}
<label class="chk"><input type="checkbox" id="wk-ok"${r.share && r.share.ok ? ' checked' : ''}><span>مشتری اجازه‌ی انتشار عکس و داستان قطعه را داده است.${r.share && r.share.ok ? ' (در سایت، خودش اجازه داده است)' : ''}</span></label><small class="err" id="wk-e" style="color:var(--bad);font-size:12px"></small>`, `<button class="btn" type="button" id="wk-go">ساختن نمونه‌کار</button><button class="btn o" type="button" data-act="modal-close">انصراف</button>`);
  s.querySelector('#wk-go').onclick = async () => {
    if (!s.querySelector('#wk-ok').checked) { s.querySelector('#wk-e').textContent = 'بدون اجازه‌ی مشتری نمی‌شود منتشر کرد.'; return; }
    const title = s.querySelector('#wk-t').value.trim() || sugg, imgs = [];
    for (const c of s.querySelectorAll('.wk-ph:checked')) { const u = ph[+c.dataset.k]; if (!/^data:/.test(u)) { imgs.push({ src: u, alt: title }); continue; } try { imgs.push({ src: await RMedia.put(await dataUrlToBlob(u)), alt: title }); } catch (e) { /* skip */ } }
    const w = { id: uid(), slug: uniqueSlug(slugify(title) || 'work', db.works), title, imgs, w: numT(r.weight) || '', story: r.desc || '', btype: r.type || '', reqId: r.id, permission: true, status: 'draft', at: Date.now(), seoTitle: '', seoDesc: '' };
    db.works.unshift(w); persist();
    const l = REC.reqs(), x = l.find((q) => q.id === r.id); if (x) { x.workId = w.id; putReqs(l); }
    closeModal(); setDirty(false); ED = null; toast('نمونه‌کار به‌صورت پیش‌نویس ساخته شد. متن و عکس‌ها را کامل کنید و منتشر کنید.'); location.hash = '#work-' + w.id;
  };
};

/* store orders */
VIEWS.orders = () => {
  const all = REC.orders(), s = LST('o', { so: 'new' });
  head('سفارش‌های فروشگاه', null, window.FINA ? `<a class="btn sm" href="#orders-pos">${I.plus}فروش حضوری</a>` : '');
  const PSK = (o) => FIN.payState(o).k, PSO = [['unpaid', 'پرداخت‌نشده'], ['review', 'رسید منتظر تأیید'], ['part', 'بخشی پرداخت‌شده'], ['paid', 'پرداخت کامل'], ['refund', 'باید بازگردانده شود']];
  let list = all.filter((o) => (!s.st || o.status === s.st) && (!s.sh || o.ship === s.sh) && (!s.ps || PSK(o) === s.ps) && (!s.ch || (o.ch === 'shop') === (s.ch === 'shop')) && (!s.d || o.at >= since(s.d)) && hit(s.q, o.name, o.phone, o.id, o.city, o.nid, o.items.map((i) => i.name).join(' ')));
  list.sort((x, y) => (s.so === 'old' ? x.at - y.at : s.so === 'hi' ? y.total - x.total : s.so === 'lo' ? x.total - y.total : y.at - x.at));
  const pg = lpage('o', list, 'سفارش');
  show(`${lbar('o', { ph: 'نام، موبایل، شهر، قطعه یا شماره‌ی سفارش', filters: [
    { f: 'st', label: 'وضعیت', all: 'همه‌ی وضعیت‌ها', opts: OSTAT.map(([k, n]) => [k, n, all.filter((o) => o.status === k).length]) },
    { f: 'ps', label: 'پرداخت', all: 'همه‌ی پرداخت‌ها', opts: PSO.map(([k, n]) => [k, n, all.filter((o) => PSK(o) === k).length]) },
    { f: 'sh', label: 'روش ارسال', all: 'همه‌ی روش‌های ارسال', opts: shipList().map((m) => [m.id, esc(m.n)]) },
    { f: 'ch', label: 'کانال فروش', all: 'سایت و حضوری', opts: [['web', 'سایت'], ['shop', 'حضوری در گالری']] },
    { f: 'd', label: 'زمان ثبت', all: 'همه‌ی زمان‌ها', opts: LDAYS }], sorts: [['new', 'جدیدترین'], ['old', 'قدیمی‌ترین'], ['hi', 'بیشترین مبلغ'], ['lo', 'کمترین مبلغ']] })}
${list.length ? `${lcount('o', list.length, all.length, 'سفارش')}<table class="tbl"><thead><tr><th>سفارش</th><th>مشتری</th><th>قطعه‌ها</th><th>مبلغ</th><th>پرداخت</th><th>وضعیت</th><th>زمان</th></tr></thead><tbody>${pg.rows.map((o) => `<tr data-href="#order-${o.id}"><td class="num">${fa(o.id)}${o.sample ? '<span class="sample">نمونه</span>' : ''}</td><td><b class="nm">${esc(o.name)}</b><div class="mute small">${esc(o.ch === 'shop' ? 'حضوری در گالری' : o.city || (o.ship === 'gallery' ? 'تحویل در گالری' : ''))}</div></td><td>${o.items.map((i) => esc(i.name)).join('، ')}</td><td class="num">${tmn(o.total)}</td><td>${window.FINA ? FINA.psChip(o) : ''}</td><td>${chip('st-' + o.status, ostName(o.status))}</td><td class="mute small" title="${esc(when(o.at))}">${ago(o.at)}</td></tr>`).join('')}</tbody></table>
<div class="list m-only">${pg.rows.map((o) => `<a class="li" href="#order-${o.id}">${thumb(IMG(o.items[0] && o.items[0].img))}<span class="tx"><b>${esc(o.name)}${o.sample ? '<span class="sample">نمونه</span>' : ''}</b><small>${fa(o.id)}، ${tmn(o.total)} تومان، ${ago(o.at)}</small></span><span class="end" style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">${chip('st-' + o.status, ostName(o.status))}${window.FINA ? FINA.psChip(o) : ''}</span></a>`).join('')}</div>${pg.html}`
    : empty(all.length ? 'سفارشی با این فیلترها نیست.' : 'هنوز سفارشی از فروشگاه ثبت نشده است.', all.length ? 'فیلترها را عوض کنید یا پاکشان کنید.' : 'خریدهایی که مشتری‌ها از سبد خرید ثبت می‌کنند اینجا می‌آیند.', all.length ? `<button class="btn o" type="button" data-act="lclear" data-lk="o">پاک کردن فیلترها</button>` : '')}`);
};
const SHIPN = { courier: 'پیک بیمه‌شده', post: 'پست بیمه‌شده', gallery: 'تحویل در گالری' }, PAYN = FIN.MN;
VIEWS['order-'] = (id) => {
  const o = REC.orders().find((x) => x.id === id); if (!o) { head('سفارش', ['orders', 'سفارش‌ها']); show(empty('این سفارش پیدا نشد.', '', '<a class="btn o" href="#orders">همه‌ی سفارش‌ها</a>')); return; }
  head('سفارش ' + fa(o.id), ['orders', 'سفارش‌های فروشگاه'], `<button class="btn g sm" type="button" onclick="print()">${I.print}<span class="d-only">چاپ</span></button>`);
  const msg = `سلام ${o.name}، سفارش ${fa(o.id)} شما در گالری رستا ثبت شده است.`;
  editor({
    data: { status: o.status, adminNote: o.adminNote || '', track: o.track || '' },
    view: (d) => `<div class="grid2"><div class="col">
${card('قطعه‌ها', `${when(o.at)}، با نرخ ${tmn(o.rate || 0)} تومان${o.sample ? '، داده‌ی نمونه' : ''}`, `<div class="items">${o.items.map((i) => `<div class="it"><img src="${IMG(i.img)}" alt=""><div><b>${esc(i.name)}</b><small>طلای ${esc((METALS.find((m) => m.k === i.metal) || {}).n || 'زرد')} ${fa(i.k || 18)} عیار${i.size ? '، سایز ' + fa(i.size) : ''}${i.wrist ? '، دور مچ ' + faDec(i.wrist) + ' سانتی‌متر' : ''}${i.w ? '، ' + fw(i.w) + ' گرم' : ''}${i.qty > 1 ? '، ' + fa(i.qty) + ' عدد' : ''}</small></div><span class="num">${tmn(i.price * i.qty)}</span></div>`).join('')}</div>
<div class="sum"><div><span class="mute">جمع قطعه‌ها</span><span>${money(o.sum)}</span></div>${o.disc ? `<div><span class="mute">کد تخفیف ${esc(o.coupon || '')}</span><span><bdi dir="ltr">−${tmn(o.disc)}</bdi> تومان</span></div>` : ''}<div><span class="mute">ارسال (${SHIPN[o.ship] || o.ship})</span><span>${o.shipCost === null ? 'با هماهنگی' : o.shipCost ? money(o.shipCost) : 'رایگان'}</span></div><div class="t"><span>جمع کل</span><span>${money(o.total)}</span></div></div>`)}
${window.FINA ? FINA.brCard(o.id) : ''}
${card('ارسال', o.ch === 'shop' ? 'فروش حضوری در گالری' : '', `<dl class="kv"><dt>روش</dt><dd>${esc(shipName(o.ship))}</dd><dt>پرداخت</dt><dd>${esc((FIN.load().pay[o.pay] || {}).title || PAYN[o.pay] || o.pay || '—')}</dd>${o.ship !== 'gallery' ? `${o.addrTitle ? `<dt>عنوان نشانی</dt><dd>${esc(o.addrTitle)}</dd>` : ''}<dt>نشانی</dt><dd>${esc([o.prov, o.city, o.address].filter(Boolean).join('، '))}</dd><dt>کد پستی</dt><dd>${fa(o.postal || '—')}</dd>${o.rname || o.rphone ? `<dt>گیرنده</dt><dd>${esc(o.rname || o.name)}، <span class="ltr">${phoneFa(o.rphone || o.phone)}</span></dd>` : ''}` : ''}${o.note ? `<dt>یادداشت مشتری</dt><dd>${esc(o.note)}</dd>` : ''}</dl><div style="margin-top:14px">${fIn('کد رهگیری مرسوله', 'track', d.track, { opt: 1, ltr: 1, ph: 'بعد از ارسال وارد کنید' })}</div>`)}
${card('یادداشت داخلی', '', fTa('', 'adminNote', d.adminNote, { rows: 3, ph: 'مثلاً: سایز را تلفنی تأیید کرد.' }))}
</div><div class="col">
${card('وضعیت', '', `${fSel('', 'status', d.status, OSTAT)}<p class="fh" style="margin-top:8px">${OHINT[d.status] || ''}</p>${d.status === 'sent' && !d.track && shipKind(o.ship) !== 'gallery' ? '<p class="fh" style="color:var(--warn)">کد رهگیری مرسوله را در کارت «ارسال» بنویسید تا در پیامک مشتری بیاید.</p>' : ''}`)}
${window.FINA ? FINA.payCard(o.id) + FINA.invCard(o.id) : ''}
${card('مشتری', '', `<dl class="kv" style="grid-template-columns:70px 1fr"><dt>نام</dt><dd>${esc(o.name)}</dd><dt>موبایل</dt><dd class="ltr" style="text-align:right">${phoneFa(o.phone)}</dd>${o.nid ? `<dt>کد ملی</dt><dd class="ltr" style="text-align:right">${fa(o.nid)}</dd>` : ''}</dl><div class="sep"></div>${contactBtns(o.phone, msg)}<a class="btn g sm" style="margin-top:8px" href="#cust-${normPhone(o.phone)}">${I.users}پرونده‌ی مشتری</a>`)}
${(o.history || []).length ? card('تاریخچه', '', `<ul class="hist">${o.history.slice().reverse().map((x) => `<li>${ostName(x.s)}، ${when(x.at)}</li>`).join('')}<li>ثبت سفارش، ${when(o.at)}</li></ul>`) : ''}
</div></div>`,
    re: /^status$/,
    save: (d) => {
      const l = REC.orders(), x = l.find((q) => q.id === id); if (!x) return { err: 'این سفارش دیگر وجود ندارد.' };
      const to = x.status !== d.status ? d.status : '';
      if (to && !Array.isArray(x.pays)) x.pays = FIN.paysOf(x).slice(); /* an order from before the payment book keeps what it was paid */
      if (to) (x.history = x.history || []).push({ at: Date.now(), s: d.status });
      Object.assign(x, d); if (!putOrders(l)) return { err: 'ذخیره نشد؛ فضای مرورگر پر است.' };
      if (to === 'sent' || to === 'done') FIN.sms(to, x.phone, { نام: x.name, سفارش: fa(x.id), کدرهگیری: x.track ? fa(x.track) : '—' }, x.id);
      return { msg: to === 'sent' || to === 'done' ? 'سفارش ذخیره شد و به مشتری پیامک رفت.' : 'سفارش ذخیره شد.' };
    }
  });
};

/* customers */
VIEWS.customers = () => {
  const all = customers(), s = LST('c', { so: 'last' }), tags = [...new Set(all.flatMap((c) => c.tags))];
  head('مشتریان', null, all.length ? `<button class="btn o sm" type="button" data-act="csv">${I.download}<span>خروجی اکسل</span></button>` : '');
  const kinds = [['buy', 'خرید از فروشگاه', (c) => c.orders.length], ['req', 'سفارش اختصاصی', (c) => c.reqs.length], ['alert', 'هشدار قیمت', (c) => c.alerts.length], ['news', 'عضو خبرنامه', (c) => c.news], ['acct', 'حساب کاربری دارد', (c) => c.acct]];
  const kf = (kinds.find((x) => x[0] === s.kd) || [])[2];
  let list = all.filter((c) => (!s.tg || c.tags.includes(s.tg)) && (!kf || kf(c)) && (!s.d || c.last >= since(s.d)) && hit(s.q, c.name, c.city, c.phone));
  list.sort((x, y) => (s.so === 'spent' ? y.spent - x.spent : s.so === 'name' ? String(x.name || 'ی').localeCompare(String(y.name || 'ی'), 'fa') : y.last - x.last));
  const pg = lpage('c', list, 'مشتری');
  show(`${noteBox('مشتری‌ها از روی شماره‌ی موبایل، از سفارش‌ها، درخواست‌های اختصاصی، هشدار قیمت و عضویت خبرنامه جمع می‌شوند.')}
<div style="margin-top:14px">${lbar('c', { ph: 'نام، شهر یا موبایل', filters: [
    { f: 'kd', label: 'نوع مشتری', all: 'همه‌ی مشتری‌ها', opts: kinds.map(([k, n, f]) => [k, n, all.filter(f).length]) },
    ...(tags.length ? [{ f: 'tg', label: 'برچسب', all: 'همه‌ی برچسب‌ها', opts: tags.map((t) => [esc(t), esc(t)]) }] : []),
    { f: 'd', label: 'آخرین فعالیت', all: 'همه‌ی زمان‌ها', opts: LDAYS }], sorts: [['last', 'آخرین فعالیت'], ['spent', 'بیشترین خرید'], ['name', 'نام (الفبا)']] })}</div>
${list.length ? `${lcount('c', list.length, all.length, 'مشتری')}<table class="tbl"><thead><tr><th>مشتری</th><th>موبایل</th><th>سفارش</th><th>اختصاصی</th><th>خرید</th><th>آخرین فعالیت</th></tr></thead><tbody>${pg.rows.map((c) => `<tr data-href="#cust-${c.phone}"><td><b class="nm">${esc(c.name || 'بی‌نام')}</b>${c.sample ? '<span class="sample">نمونه</span>' : ''}${c.tags.length ? `<div class="row" style="gap:4px;margin-top:2px">${c.tags.map((t) => chip('plain', esc(t))).join('')}</div>` : ''}</td><td class="num ltr" style="text-align:right">${phoneFa(c.phone)}</td><td class="num">${fa(c.orders.length)}</td><td class="num">${fa(c.reqs.length)}</td><td class="num">${c.spent ? tmn(c.spent) : '—'}</td><td class="mute small">${ago(c.last)}</td></tr>`).join('')}</tbody></table>
<div class="list m-only">${pg.rows.map((c) => `<a class="li" href="#cust-${c.phone}"><span class="tx"><b>${esc(c.name || 'بی‌نام')}${c.sample ? '<span class="sample">نمونه</span>' : ''}</b><small class="ltr" style="text-align:right">${phoneFa(c.phone)}</small></span><span class="end small mute">${fa(c.orders.length + c.reqs.length)} سفارش</span></a>`).join('')}</div>${pg.html}`
    : empty(all.length ? 'مشتری‌ای با این فیلترها نیست.' : 'هنوز مشتری‌ای ثبت نشده است.', all.length ? 'فیلترها را عوض کنید یا پاکشان کنید.' : 'با اولین سفارش یا درخواست، مشتری اینجا دیده می‌شود.', all.length ? `<button class="btn o" type="button" data-act="lclear" data-lk="c">پاک کردن فیلترها</button>` : '')}`);
};
ACT.csv = () => {
  const rows = [['نام', 'موبایل', 'شهر', 'تعداد سفارش', 'سفارش اختصاصی', 'جمع خرید (تومان)', 'هشدار قیمت', 'خبرنامه', 'برچسب‌ها', 'یادداشت']].concat(customers().map((c) => [c.name, c.phone, c.city, c.orders.length, c.reqs.length, c.spent, c.alerts.length, c.news ? 'بله' : '', c.tags.join('، '), c.note]));
  const csv = '﻿' + rows.map((r) => r.map((v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'rasta-customers.csv'; document.body.appendChild(a); a.click(); a.remove();
  toast('فایل مشتریان دانلود شد؛ در اکسل باز می‌شود.');
};
VIEWS['cust-'] = (phone) => {
  const c = customers().find((x) => x.phone === phone); head(c ? c.name || phoneFa(phone) : 'مشتری', ['customers', 'مشتریان']);
  if (!c) { show(empty('این مشتری پیدا نشد.', '', '<a class="btn o" href="#customers">همه‌ی مشتریان</a>')); return; }
  const lastO = c.orders[0];
  editor({
    data: { note: c.note, tags: c.tags },
    view: (d) => `<div class="grid2"><div class="col">
${card('سفارش‌ها و درخواست‌ها', '', c.orders.length + c.reqs.length ? `<div class="todo">${c.orders.map((o) => `<a href="#order-${o.id}"><span class="tx"><b>سفارش ${fa(o.id)}، ${tmn(o.total)} تومان</b><small>${o.items.map((i) => esc(i.name)).join('، ')}، ${when(o.at)}</small></span>${chip('st-' + o.status, ostName(o.status))}</a>`).join('')}${c.reqs.map((r) => `<a href="#req-${r.id}"><span class="tx"><b>سفارش اختصاصی ${fa(r.id)}، ${esc(r.type)}</b><small>${when(r.at)}</small></span>${reqChip(r)}</a>`).join('')}</div>` : '<p class="mute small">سفارشی ندارد.</p>')}
${c.alerts.length ? card('هشدار قیمت', '', `<div class="todo">${c.alerts.map((a) => `<a href="#alerts"><span class="tx"><b>هر گرم ${tmn(a.target)} تومان</b><small>${fa(a.pct)}٪ زیر نرخ روز ثبت، ${when(a.at)}</small></span></a>`).join('')}</div>`) : ''}
${card('یادداشت و برچسب', 'برچسب‌ها برای دسته‌بندی مشتری‌هاست؛ مثل «مشتری ویژه» یا «عروس».', `${fIn('برچسب‌ها', 'tags', d.tags.join('، '), { t: 'list', ph: 'با ویرگول جدا کنید', opt: 1 })}<div style="margin-top:14px">${fTa('یادداشت', 'note', d.note, { rows: 4, opt: 1, ph: 'سلیقه، سایز انگشتر، مناسبت‌ها…' })}</div>`)}
</div><div class="col">
${card('اطلاعات تماس', '', `<dl class="kv" style="grid-template-columns:90px 1fr"><dt>نام</dt><dd>${esc(c.name || '—')}</dd><dt>موبایل</dt><dd class="ltr" style="text-align:right">${phoneFa(c.phone)}</dd>${accRows(c.phone)}${!(c.acct && FIN.addrs(c.acct).length) && lastO && lastO.address ? `<dt>نشانی</dt><dd>${esc([lastO.city, lastO.address].filter(Boolean).join('، '))}</dd>` : ''}<dt>اولین آشنایی</dt><dd>${jdate(c.first, true)}</dd><dt>جمع خرید</dt><dd>${c.spent ? money(c.spent) : '—'}</dd><dt>خبرنامه</dt><dd>${c.news ? 'عضو است' : 'عضو نیست'}</dd></dl><div class="sep"></div>${contactBtns(c.phone, `سلام ${c.name || ''}، از گالری رستا پیام می‌دهیم.`)}`)}
</div></div>`,
    save: (d) => { const crm = REC.crm(); crm[phone] = { note: d.note, tags: d.tags }; LS.set('crm', crm); return { msg: 'یادداشت مشتری ذخیره شد.' }; }
  });
};

/* price alerts */
VIEWS.alerts = () => {
  const al = REC.alerts(), rate = numT(db.settings.rate), hit = al.filter((a) => rate <= a.target);
  head('هشدارهای قیمت', null, hit.length ? `<button class="btn o sm" type="button" data-act="copy" data-copy="${hit.map((a) => a.phone).join('\n')}">${I.copy}<span>کپی شماره‌های رسیده</span></button>` : '');
  show(`${noteBox('مشتری‌ها در صفحه‌ی اصلی، کنار نرخ روز، «خبرم کن» را می‌زنند و نرخ هدفشان را انتخاب می‌کنند. در نسخه‌ی نهایی وقتی نرخ به هدف برسد پیامک خودکار فرستاده می‌شود؛ فعلاً از همین فهرست به آن‌ها خبر بدهید.')}
<div style="margin-top:14px">${al.length ? `<div class="list">${al.map((a) => `<div class="li"><span class="tx"><b class="ltr" style="text-align:right">${phoneFa(a.phone)}</b><small>هدف: هر گرم ${tmn(a.target)} تومان، ثبت ${ago(a.at)}</small></span><span class="end">${rate <= a.target ? chip('st-ok', 'به هدف رسیده') : chip('st-draft', fa(Math.max(1, Math.round((rate - a.target) / rate * 100))) + '٪ مانده')}</span><a class="ib" href="${waLink(a.phone, `سلام، نرخ طلای ۱۸ عیار در گالری رستا به هر گرم ${tmn(rate)} تومان رسید.`)}" target="_blank" rel="noopener" aria-label="پیام واتس‌اپ">${I.chat}</a><button class="ib" type="button" data-act="al-del" data-id="${a.id}" aria-label="حذف هشدار">${I.trash}</button></div>`).join('')}</div>`
    : empty('هشدار قیمتی ثبت نشده است.', 'وقتی مشتری‌ای «خبرم کن» را بزند، اینجا دیده می‌شود.')}</div>`);
};
ACT['al-del'] = async (b) => { if (!(await ask('حذف هشدار', 'این هشدار قیمت حذف می‌شود.', 'حذف', 1))) return; LS.set('alerts', REC.alerts().filter((a) => a.id !== b.dataset.id)); toast('هشدار حذف شد.'); VIEWS.alerts(); };

/* ---------- catalogue: products, categories, collections, homepage ---------- */
const uniqueSlug = (base, list, self) => { let s = base || 'item', n = 2; while (list.some((x) => x.slug === s && x !== self && (self == null || x.id !== self.id))) s = base + '-' + n++; return s; };
const latinSlug = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s || '');
const metalN = (k) => (METALS.find((m) => m.k === k) || {}).n || k;
const BTYPES = [...new Set(Object.values(CAT2TYPE_DEF).concat(['آویز', 'سایر']))];
const LISTN = { fresh: 'تازه‌ها', loved: 'محبوب‌ترین‌ها', best: 'پرفروش‌ترین‌ها', gifts: 'هدیه‌ها', wedding: 'عقد و عروسی' };

/* SEO for the draft being edited (uses the templates and settings in the panel) */
function pSeo(p) {
  const v = varsOf(p)[0], m = { 'نام': p.name || 'نام محصول', 'وزن': v.w ? fw(v.w) : '…', 'عیار': fa(v.k), 'دسته': catName(p.cat), 'دامنه': db.settings.domain };
  return { title: p.seoTitle || fillT(db.seo.tProduct, m), desc: p.seoDesc || fillT(db.seo.dProduct, m), tT: fillT(db.seo.tProduct, m), tD: fillT(db.seo.dProduct, m) };
}
function cSeo(c) {
  const m = { 'دسته': c.name || 'دسته', 'تاریخ': jdate(Date.now()), 'تعداد': fa(db.products.filter((p) => p.cat === c.slug && p.status !== 'draft').length), 'دامنه': db.settings.domain };
  return { title: c.seoTitle || fillT(db.seo.tCategory, m), desc: c.seoDesc || fillT(db.seo.dCategory, m), tT: fillT(db.seo.tCategory, m), tD: fillT(db.seo.dCategory, m) };
}
function pChecks(p) {
  const s = pSeo(p), tl = s.title.length, dl = s.desc.length, imgs = p.imgs || [];
  return [
    [tl >= 30 && tl <= 65, 'عنوان سئو بین ۳۰ تا ۶۵ حرف', `الان ${fa(tl)} حرف`],
    [dl >= 70 && dl <= 165, 'توضیح متا بین ۷۰ تا ۱۶۵ حرف', `الان ${fa(dl)} حرف`],
    [(p.desc || '').length >= 120, 'توضیح محصول دست‌کم ۱۲۰ حرف', 'جنس، طرح، اندازه و کاربرد را بنویسید'],
    [imgs.length >= 2, 'دست‌کم دو عکس', 'عکس روی زمینه‌ی سفید و عکس روی مدل'],
    [imgs.length > 0 && imgs.every((x) => (x.alt || '').trim().length >= 8), 'توضیح برای همه‌ی عکس‌ها', 'برای گوگل و نابیناها'],
    [latinSlug(p.slug || slugify(p.name || '')), 'نشانی انگلیسی و کوتاه', ''],
    [!db.products.some((x) => x.id !== p.id && x.status !== 'draft' && pSeo(x).title === s.title), 'عنوان تکراری نیست', '']
  ];
}
const pScore = (p) => { const c = pChecks(p); return Math.round((c.filter((x) => x[0]).length / c.length) * 100); };
const dotFor = (n) => `<span class="dot${n >= 85 ? '' : n >= 60 ? ' m' : ' b'}" title="امتیاز سئو ${fa(n)}٪"></span>`;
const scoreBox = (checks) => { const n = Math.round((checks.filter((x) => x[0]).length / checks.length) * 100); return `<div class="score"><span class="ring" style="--v:${n};--c:${n >= 85 ? 'var(--ok)' : n >= 60 ? '#D99A2B' : 'var(--bad)'}"><b>${fa(n)}٪</b></span><span class="small mute">${n >= 85 ? 'عالی؛ آماده‌ی دیده شدن در گوگل.' : 'با رفع موارد قرمز، شانس دیده شدن در گوگل بیشتر می‌شود.'}</span></div><ul class="checks">${checks.map(([ok, t, h]) => `<li class="${ok ? 'y' : 'n'}">${ok ? I.check : I.x}<span>${t}${!ok && h ? `<small class="mute" style="display:block">${h}</small>` : ''}</span></li>`).join('')}</ul>`; };
const snippet = (url, t, d) => `<div class="snip" aria-label="پیش‌نمایش در نتایج گوگل"><div class="u">${esc(url)}</div><div class="t">${esc(t)}</div><div class="d">${esc(d)}</div></div>`;
const seoFields = (d, s, path) => `${fIn('عنوان در گوگل', 'seoTitle', d.seoTitle, { max: 60, min: 30, ph: s.tT, phc: 1, hint: 'خالی بماند، از قالب ساخته می‌شود. عبارت اصلی جست‌وجو را اول بیاورید.' })}<div style="margin-top:12px">${fTa('توضیح در گوگل', 'seoDesc', d.seoDesc, { max: 160, min: 70, ph: s.tD, phc: 1, rows: 3, hint: 'خالی بماند، از قالب ساخته می‌شود.' })}</div><div class="row" style="margin-top:10px"><button class="btn o sm" type="button" data-act="seo-fill">${I.spark}پیشنهاد از قالب</button><a class="btn g sm" href="#seo">ویرایش قالب‌ها</a></div><div style="margin-top:14px" id="snip">${snippet(path, s.title, s.desc)}</div>`;
ACT['seo-fill'] = () => { if (!ED || !ED.seo) return; const s = ED.seo(ED.draft); ED.draft.seoTitle = s.tT; ED.draft.seoDesc = s.tD; setDirty(true); paint(true); toast('عنوان و توضیح از قالب پر شد؛ اگر لازم است ویرایش کنید.'); };

/* picture pickers */
const imgsEditor = (path, imgs, o = {}) => `<div class="imgs" data-imgs="${path}">${imgs.map((x, i) => `<div class="imgc"><div class="pic">${IMG(x.src) ? `<img src="${IMG(x.src)}" alt="">` : ''}${i === 0 ? `<span class="lb">${o.first || 'عکس اصلی'}</span>` : ''}</div><div class="alt"><input data-f="${path}.${i}.alt" value="${esc(x.alt || '')}" placeholder="توضیح عکس: چه چیزی در عکس است" aria-label="متن جایگزین عکس ${fa(i + 1)}"${(x.alt || '').trim() ? '' : ' class="miss"'}><button class="btn g sm" type="button" data-act="alt-sugg" data-path="${path}" data-i="${i}">${I.spark}پیشنهاد متن</button></div><div class="ops"><button class="ib" type="button" data-act="img-mv" data-path="${path}" data-i="${i}" data-d="-1" aria-label="جلوتر"${i ? '' : ' disabled'}>${I.right}</button><button class="ib" type="button" data-act="img-mv" data-path="${path}" data-i="${i}" data-d="1" aria-label="عقب‌تر"${i < imgs.length - 1 ? '' : ' disabled'}>${I.left}</button><span class="grow"></span><button class="ib" type="button" data-act="img-del" data-path="${path}" data-i="${i}" aria-label="حذف عکس">${I.trash}</button></div></div>`).join('')}<label class="upl">${I.upload}<span><b>افزودن عکس</b><br>بکشید و رها کنید یا بزنید</span><input type="file" accept="image/*" multiple data-up="${path}"></label></div>${o.hint ? `<small class="fh" style="display:block;margin-top:8px">${o.hint}</small>` : ''}`;
const oneImg = (label, path, src, hint) => `<div class="f"><span class="fl">${label}</span><div class="one-img">${src ? `<span class="pic"><img src="${IMG(src)}" alt=""></span>` : ''}<label class="upl">${I.upload}<span>${src ? 'عوض کردن' : 'انتخاب عکس'}</span><input type="file" accept="image/*" data-up="${path}" data-one="1"></label>${src ? `<button class="btn g sm" type="button" data-act="img-clear" data-path="${path}">حذف</button>` : ''}</div>${hint ? `<small class="fh">${hint}</small>` : ''}</div>`;
async function onUpload(inp, files) {
  if (!ED || !files.length) return;
  const path = inp.dataset.up, one = inp.dataset.one, max = one ? 2000 : 1600;
  toast('در حال آماده‌سازی عکس…');
  const keys = await savePics(one ? [files[0]] : [...files], max); if (!keys.length) return;
  if (one) setPath(ED.draft, path, keys[0]); else { const arr = getPath(ED.draft, path) || []; keys.forEach((k) => arr.push({ src: k, alt: '' })); setPath(ED.draft, path, arr); }
  setDirty(true); paint(true); toast(keys.length > 1 ? fa(keys.length) + ' عکس اضافه شد. زیر هر عکس بنویسید چه چیزی در آن است.' : 'عکس اضافه شد.');
}
document.addEventListener('change', (e) => { if (e.target.matches('input[type=file][data-up]')) { onUpload(e.target, e.target.files); e.target.value = ''; } });
document.addEventListener('dragover', (e) => { const u = e.target.closest && e.target.closest('.upl'); if (u) { e.preventDefault(); u.classList.add('drag'); } });
document.addEventListener('dragleave', (e) => { const u = e.target.closest && e.target.closest('.upl'); if (u) u.classList.remove('drag'); });
document.addEventListener('drop', (e) => { const u = e.target.closest && e.target.closest('.upl'); if (!u) return; e.preventDefault(); u.classList.remove('drag'); const inp = u.querySelector('input[type=file]'); if (inp) onUpload(inp, [...e.dataTransfer.files].filter((f) => /^image\//.test(f.type))); });
ACT['img-mv'] = (b) => { const a = getPath(ED.draft, b.dataset.path), i = +b.dataset.i, j = i + +b.dataset.d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setDirty(true); paint(true); };
ACT['img-del'] = (b) => { const a = getPath(ED.draft, b.dataset.path); a.splice(+b.dataset.i, 1); setDirty(true); paint(true); };
ACT['img-clear'] = (b) => { setPath(ED.draft, b.dataset.path, ''); setDirty(true); paint(true); };
ACT['alt-sugg'] = (b) => {
  const d = ED.draft, i = +b.dataset.i, nm = d.name || d.title || '', mt = d.metal ? 'طلای ' + metalN(d.metal) : 'طلا';
  const alt = d.cat ? (i === 0 ? `${nm} از ${mt} ۱۸ عیار` : i === 1 ? `${nm} روی مدل` : `${nm}، نمای ${fa(i + 1)}`) : (i === 0 ? `${nm}، ساخته‌شده در کارگاه رستا` : `${nm}، نمای ${fa(i + 1)}`);
  setPath(d, `${b.dataset.path}.${i}.alt`, alt); setDirty(true); paint(true);
};

/* product picker (lists, collections, campaign) */
function pickProducts(sel, done, title = 'انتخاب محصول‌ها') {
  const set = new Set(sel.map(Number));
  const s = modal(title, `<label class="search" style="max-width:none"><span class="vh">جست‌وجو</span>${I.search}<input id="pk-q" placeholder="نام یا دسته" autofocus></label><div class="pick" id="pk-l" style="max-height:52vh;overflow:auto"></div>`, `<button class="btn" type="button" id="pk-ok">تأیید</button><button class="btn o" type="button" data-act="modal-close">انصراف</button><span class="mute small" id="pk-n" style="margin-inline-start:auto"></span>`, { wide: true });
  const draw = () => {
    const q = s.querySelector('#pk-q').value.trim();
    s.querySelector('#pk-l').innerHTML = db.products.filter((p) => !q || (p.name + ' ' + catName(p.cat)).includes(q)).map((p) => `<label class="pk"><input type="checkbox" data-id="${p.id}"${set.has(p.id) ? ' checked' : ''} style="width:18px;height:18px;accent-color:#111">${thumb(pimg(p), '')}<span class="tx">${esc(p.name)} <span class="mute small">، ${catName(p.cat)}${p.status === 'draft' ? '، پیش‌نویس' : ''}</span></span></label>`).join('') || '<p class="mute small">محصولی پیدا نشد.</p>';
    s.querySelector('#pk-n').textContent = fa(set.size) + ' انتخاب‌شده';
  };
  draw();
  s.querySelector('#pk-q').oninput = draw;
  s.querySelector('#pk-l').onchange = (e) => { const id = +e.target.dataset.id; if (e.target.checked) set.add(id); else set.delete(id); s.querySelector('#pk-n').textContent = fa(set.size) + ' انتخاب‌شده'; };
  s.querySelector('#pk-ok').onclick = () => { const keep = sel.map(Number).filter((id) => set.has(id)); set.forEach((id) => { if (!keep.includes(id)) keep.push(id); }); closeModal(); done(keep); };
}
const pickList = (path, ids, o = {}) => `<div class="pick" data-pick="${path}">${ids.map((id, i) => { const p = prod(id); return p ? `<div class="pk">${thumb(pimg(p), '')}<span class="tx">${esc(p.name)}${p.status === 'draft' ? ' <span class="mute small">(پیش‌نویس؛ دیده نمی‌شود)</span>' : p.stock === 'out' ? ' <span class="mute small">(ناموجود)</span>' : ''}</span>${o.pct ? `<input class="pct" data-f="${o.pct}.${i}.pct" data-t="n" value="${esc(getPath(ED.draft, o.pct + '.' + i + '.pct') ?? '')}" placeholder="${fa(o.def || '')}" inputmode="numeric" aria-label="درصد تخفیف ${esc(p.name)}"><span class="mute small">٪</span>` : ''}<button class="ib" type="button" data-act="pk-mv" data-path="${path}" data-i="${i}" data-d="-1" aria-label="بالاتر"${i ? '' : ' disabled'}>${I.up}</button><button class="ib" type="button" data-act="pk-mv" data-path="${path}" data-i="${i}" data-d="1" aria-label="پایین‌تر"${i < ids.length - 1 ? '' : ' disabled'}>${I.down}</button><button class="ib" type="button" data-act="pk-rm" data-path="${path}" data-i="${i}" aria-label="برداشتن">${I.x}</button></div>` : ''; }).join('')}<button class="btn o sm" type="button" data-act="pk-add" data-path="${path}"${o.pct ? ' data-obj="1"' : ''} style="align-self:flex-start">${I.plus}افزودن یا برداشتن محصول</button></div>`;
ACT['pk-mv'] = (b) => { const a = getPath(ED.draft, b.dataset.path), i = +b.dataset.i, j = i + +b.dataset.d; [a[i], a[j]] = [a[j], a[i]]; setDirty(true); paint(true); };
ACT['pk-rm'] = (b) => { getPath(ED.draft, b.dataset.path).splice(+b.dataset.i, 1); setDirty(true); paint(true); };
ACT['pk-add'] = (b) => {
  const path = b.dataset.path, a = getPath(ED.draft, path) || [], obj = !!b.dataset.obj;
  pickProducts(obj ? a.map((x) => x.id) : a, (ids) => { setPath(ED.draft, path, obj ? ids.map((id) => a.find((x) => +x.id === id) || { id, pct: '' }) : ids); setDirty(true); paint(true); });
};

/* products */
VIEWS.products = () => {
  const s = LST('p', { so: '' });
  head('محصولات', null, `<a class="btn sm" href="#p-new">${I.plus}محصول تازه</a>`);
  const all = db.products, stOk = (p) => !s.st || (s.st === 'pub' ? p.status !== 'draft' : s.st === 'draft' ? p.status === 'draft' : p.stock === s.st);
  let list = all.filter((p) => (!s.c || p.cat === s.c) && stOk(p) && hit(s.q, p.name, (p.tags || []).join(' '), p.slug, p.id));
  if (s.so === 'seo') list.sort((a, b) => pScore(a) - pScore(b)); else if (s.so === 'hi' || s.so === 'lo') list.sort((a, b) => (priceOfDraft(a).total - priceOfDraft(b).total) * (s.so === 'hi' ? -1 : 1)); else if (s.so === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
  const STK = { ready: ['st-ready', 'آماده'], order: ['st-order', 'سفارشی'], out: ['st-out', 'ناموجود'] }, pg = lpage('p', list, 'محصول');
  show(`${lbar('p', { ph: 'نام، برچسب یا شماره‌ی محصول', filters: [
    { f: 'c', label: 'دسته', all: 'همه‌ی دسته‌ها', opts: db.cats.map((c) => [c.slug, esc(c.name), all.filter((p) => p.cat === c.slug).length]) },
    { f: 'st', label: 'وضعیت', all: 'همه‌ی وضعیت‌ها', opts: [['pub', 'منتشرشده'], ['draft', 'پیش‌نویس'], ['ready', 'آماده‌ی ارسال'], ['order', 'ساخت پس از سفارش'], ['out', 'ناموجود']] }],
    sorts: [['', 'ترتیب: پیش‌فرض'], ['name', 'نام (الفبا)'], ['hi', 'گران‌ترین'], ['lo', 'ارزان‌ترین'], ['seo', 'اول کم‌امتیازها در سئو']] })}
${list.length ? `${lcount('p', list.length, all.length, 'محصول')}<table class="tbl"><thead><tr><th></th><th>محصول</th><th>دسته</th><th>وزن / سایز</th><th>قیمت امروز</th><th>موجودی</th><th>سئو</th></tr></thead><tbody>${pg.rows.map((p) => { const sc = pScore(p); return `<tr data-href="#p-${p.id}"><td style="width:64px">${thumb(pimg(p))}</td><td><b class="nm">${esc(p.name)}</b>${p.status === 'draft' ? ' ' + chip('st-draft', 'پیش‌نویس') : ''}<div class="mute small ltr" style="text-align:right">${esc(p.slug || '')}</div></td><td>${esc(catName(p.cat))}</td><td class="num">${varsOf(p).length > 1 ? fa(varsOf(p).length) + ' سایز' : fw(p.w || 0) + ' گرم'}</td><td class="num">${priceOfDraft(p).range ? 'از ' : ''}${tmn(priceOfDraft(p).total)}</td><td>${stockChip(p)}</td><td>${dotFor(sc)} <span class="small mute">${fa(sc)}٪</span></td></tr>`; }).join('')}</tbody></table>
<div class="list m-only">${pg.rows.map((p) => `<a class="li" href="#p-${p.id}">${thumb(pimg(p))}<span class="tx"><b>${esc(p.name)}</b><small>${esc(catName(p.cat))}، ${priceOfDraft(p).range ? 'از ' : ''}${tmn(priceOfDraft(p).total)} تومان</small></span><span class="end">${p.status === 'draft' ? chip('st-draft', 'پیش‌نویس') : stockChip(p)}${dotFor(pScore(p))}</span></a>`).join('')}</div>${pg.html}`
    : empty('محصولی پیدا نشد.', s.q || s.c || s.st ? 'فیلترها را عوض کنید یا پاکشان کنید.' : '', s.q || s.c || s.st ? `<button class="btn o" type="button" data-act="lclear" data-lk="p">پاک کردن فیلترها</button>` : `<a class="btn" href="#p-new">${I.plus}محصول تازه</a>`)}
<p class="small mute" style="margin-top:12px">قیمت‌ها با نرخ امروز (${tmn(numT(db.settings.rate))} تومان) حساب شده‌اند.</p>`);
};
/* admin-only price breakdown; customers only see the total and the formula */
const ppBox = (d) => {
  const vs = d._v.filter((v) => +v.w > 0), v = vs.find((x) => d.stock === 'order' || cntOf(x) > 0) || vs[0];
  if (!v) return '<p class="mute small">وزن را وارد کنید تا قیمت حساب شود.</p>';
  const p = draftAsProduct(d), x = priceCalc(p, { size: v.size, k: +v.k || 18, w: +v.w }, db.settings, db.camp), S = db.settings;
  return `<div class="pp">${vs.length > 1 ? `<div><span>برای ${v.size ? 'سایز ' + fa(v.size) : fa(v.k) + ' عیار'}</span><span></span></div>` : ''}<div><span>طلا (${fw(v.w)} گرم × ${tmn(x.rate)})</span><span>${tmn(x.gold)}</span></div><div><span>اجرت${x.d ? ` (با ${fa(Math.round(x.d * 100))}٪ تخفیف)` : ''}</span><span>${tmn(x.ojrat)}</span></div><div><span>سود ${fa(+S.profit || 0)}٪</span><span>${tmn(x.profit)}</span></div>${x.acc ? `<div><span>متعلقات</span><span>${tmn(x.acc)}</span></div>` : ''}<div><span>مالیات ${fa(+S.vat || 0)}٪ (از سود و اجرت)</span><span>${tmn(x.tax)}</span></div><div class="t"><span>قیمت امروز</span><span>${money(x.total)}</span></div></div><p class="fh" style="margin-top:10px">این جزئیات فقط برای شماست. مشتری قیمت را می‌بیند و با زدن «نحوه محاسبه قیمت» فقط این فرمول را: <span style="color:var(--ink)">${esc(priceFormula(S))}</span></p>`;
};
/* the draft keeps editing helpers (_v rows, _oj mode); this turns it into what the price function reads */
const draftAsProduct = (d) => { const p = Object.assign({}, d); p.vars = (d._v || []).map((v) => ({ size: String(v.size || '').trim(), k: +v.k || 18, w: +v.w || 0, n: cntOf(v), out: d.stock !== 'order' && cntOf(v) <= 0 })); p.ojrat = d._oj === 'def' ? '' : d.ojrat; p.ojratT = d._oj === 'def' ? '' : d._oj; return p; };
const ojDefText = () => { const o = db.settings.ojratDef || {}; return o.t === 'amt' ? `${tmn(o.v)} تومان برای هر گرم` : `${fa(o.v)}٪ قیمت طلا`; };
const vRow = (v, i, n, ord) => `<div class="vr" role="row"><label class="f"><span class="fl m-only">سایز</span><input data-f="_v.${i}.size" value="${esc(v.size || '')}" placeholder="—" inputmode="decimal" aria-label="سایز ردیف ${fa(i + 1)}"></label><label class="f"><span class="fl m-only">عیار</span><select data-f="_v.${i}.k" data-t="n" aria-label="عیار ردیف ${fa(i + 1)}">${KARATS.map(([k, t]) => `<option value="${k}"${k === +v.k ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="f"><span class="fl m-only">وزن (گرم)</span><input data-f="_v.${i}.w" data-t="n" value="${esc(v.w === '' || v.w == null ? '' : v.w)}" inputmode="decimal" placeholder="مثلاً ۳٫۲" aria-label="وزن ردیف ${fa(i + 1)} به گرم"></label><label class="f vav vn"><span class="fl m-only">موجودی</span>${ord ? '<span class="mute small">سفارشی</span>' : `<span class="vnum"><input data-f="_v.${i}.n" data-t="n" value="${esc(v.n === '' || v.n == null ? '' : v.n)}" inputmode="numeric" placeholder="۰" aria-label="موجودی ردیف ${fa(i + 1)}، عدد"><small>عدد</small></span>`}</label><span class="vp num" data-vp="${i}"></span><button class="ib" type="button" data-act="v-rm" data-i="${i}" aria-label="حذف ردیف ${fa(i + 1)}"${n > 1 ? '' : ' disabled'}>${I.trash}</button></div>`;
ACT['v-add'] = () => { const l = ED.draft._v, last = l[l.length - 1] || { k: 18, w: '' }; l.push({ size: '', k: last.k, w: last.w, n: 1 }); setDirty(true); paint(true); };
ACT['v-rm'] = (b) => { if (ED.draft._v.length < 2) return; ED.draft._v.splice(+b.dataset.i, 1); setDirty(true); paint(true); };
/* the size kind of a category in the panel's own data (saved choice, else the default for its address) */
const kindOfCat = (slug) => sizeKindOfCat(db.cats.find((c) => c.slug === slug) || { slug });
ACT['v-rings'] = () => {
  const K = SIZEK[kindOfCat(ED.draft.cat)] || SIZEK.ring, l = ED.draft._v, base = l.find((v) => +v.w > 0) || l[0] || { k: 18, w: '' }, have = new Set(l.map((v) => toEn(String(v.size || ''))));
  const add = K.quick.filter((s) => !have.has(String(s))).map((s) => ({ size: String(s), k: base.k, w: base.w, n: 1 }));
  ED.draft._v = l.filter((v) => String(v.size || '').trim() || +v.w !== +base.w || l.length > 1).concat(add).sort((a, b) => (+toEn(String(a.size)) || 0) - (+toEn(String(b.size)) || 0));
  if (!ED.draft._v.length) ED.draft._v = add; setDirty(true); paint(true); toast(K.qn.replace(/^[^(]*\(|\)$/g, '') + ' اضافه شد. وزن هر ردیف را درست کنید.');
};

/* extra specification rows of a product (label, value); suggestions add a row with its label */
const SPEC_SUG = ['ابعاد', 'طول زنجیر', 'نوع قفل', 'نوع اتصال', 'نگین', 'تعداد نگین', 'وزن نگین (قیراط)', 'بافت سطح', 'سبک', 'مناسب برای'];
const specRows = (l) => `<div class="rows">${l.map((x, i) => `<div class="rw"><div class="hd"><b>ردیف ${fa(i + 1)}</b><button class="ib" type="button" data-act="row-mv" data-path="specs" data-i="${i}" data-d="-1" aria-label="بالاتر"${i ? '' : ' disabled'}>${I.up}</button><button class="ib" type="button" data-act="row-mv" data-path="specs" data-i="${i}" data-d="1" aria-label="پایین‌تر"${i < l.length - 1 ? '' : ' disabled'}>${I.down}</button><button class="ib" type="button" data-act="row-rm" data-path="specs" data-i="${i}" aria-label="حذف ردیف">${I.trash}</button></div><div class="cols2">${fIn('عنوان', `specs.${i}.k`, x.k, { ph: 'مثلاً: نوع قفل' })}${fIn('مقدار', `specs.${i}.v`, x.v, { ph: 'مثلاً: قفل ماهی' })}</div></div>`).join('')}<div class="row" style="gap:6px;flex-wrap:wrap">${SPEC_SUG.filter((k) => !l.some((x) => x.k === k)).map((k) => `<button class="btn o sm" type="button" data-act="row-add" data-path="specs" data-tpl='${JSON.stringify({ k, v: '' }).replace(/'/g, '&#39;')}'>${I.plus}${k}</button>`).join('')}<button class="btn o sm" type="button" data-act="row-add" data-path="specs" data-tpl='{"k":"","v":""}'>${I.plus}ردیف دیگر</button></div></div>`;
VIEWS['p-'] = (id) => {
  const isNew = id === 'new', src = isNew ? null : prod(id);
  if (!isNew && !src) { head('محصول', ['products', 'محصولات']); show(empty('این محصول پیدا نشد.', '', '<a class="btn o" href="#products">همه‌ی محصولات</a>')); return; }
  const nid = isNew ? Math.max(0, ...db.products.map((p) => p.id)) + 1 : src.id;
  const base = src ? clone(src) : { id: nid, name: '', cat: (db.cats[0] || {}).slug || '', w: '', karat: 18, ojrat: '', ojratT: '', acc: '', stone: false, metal: 'zard', metals: ['zard'], imgs: [], desc: '', note: '', tags: [], stock: 'ready', status: 'draft', slug: '', seoTitle: '', seoDesc: '', added: Date.now() };
  base._v = (src ? rawRows(src) : [{ size: '', k: 18, w: '', out: false, n: 1 }]).map((v, i) => ({ size: v.size || '', k: v.k, w: v.w || '', n: nOf(v), code: (((src || {}).vars || [])[i] || {}).code || '' }));
  base._oj = base.ojrat === '' || base.ojrat == null ? 'def' : base.ojratT || 'pct';
  base.story = base.story || ''; base.specs = Array.isArray(base.specs) ? base.specs : []; base.faq = Array.isArray(base.faq) ? base.faq : [];
  base._m = Object.fromEntries(METALS.map((m) => [m.k, (base.metals || []).includes(m.k)]));
  base._l = Object.fromEntries(Object.keys(LISTN).map((k) => [k, (db.lists[k] || []).includes(nid)]));
  base._c = Object.fromEntries(db.cols.map((c) => [c.slug, (c.ids || []).includes(nid)]));
  const ci = db.camp.items.find((x) => +x.id === nid); base._k = { on: !!ci, pct: ci ? ci.pct : '' };
  head(isNew ? 'محصول تازه' : src.name, ['products', 'محصولات'], isNew ? '' : `<a class="btn o sm" href="index.html#p-${nid}" target="_blank" rel="noopener">${I.eye}<span class="d-only">دیدن در فروشگاه</span></a>`);
  editor({
    data: base,
    seo: (d) => pSeo(draftAsProduct(d)),
    re: /^(_m\.|_k\.on|_oj$|stock|status|cat|metal$|bopen$)/,
    view: (d) => {
      const s = pSeo(draftAsProduct(d)), on = METALS.filter((m) => d._m[m.k]);
      return `<div class="grid2"><div class="col">
${card('اطلاعات اصلی', '', `<div class="stack">${fIn('نام محصول', 'name', d.name, { ph: 'مثلاً: انگشتر گره نگین‌دار', hint: 'نامی که مشتری جست‌وجو می‌کند: نوع قطعه + ویژگی اصلی.' })}
<div class="cols2">${fSel('دسته', 'cat', d.cat, db.cats.map((c) => [c.slug, c.name]))}${fIn('برچسب‌ها', 'tags', (d.tags || []).join('، '), { t: 'list', opt: 1, ph: 'هدیه، ظریف، روزمره', hint: 'برای جست‌وجوی داخل فروشگاه.' })}</div>
${fTa('توضیح محصول', 'desc', d.desc, { max: 600, min: 120, rows: 5, ph: 'جنس، طرح، اندازه، حس و کاربرد قطعه. مثلاً: «دو رشته‌ی طلای زرد که در میانه گره می‌خورند…»', hint: 'در صفحه‌ی محصول نمایش داده می‌شود؛ دست‌کم دو سه جمله (۱۲۰ حرف). مهم‌ترین متن برای گوگل.' })}
${fIn('یک خط معرفی', 'note', d.note, { opt: 1, ph: 'جمله‌ی کوتاه برای بخش «جزئیات قطعه»' })}</div>`)}
${card('عکس‌ها', 'اولین عکس در فهرست‌ها دیده می‌شود. عکس‌ها خودکار کوچک و سبک می‌شوند.', imgsEditor('imgs', d.imgs, { hint: 'پیشنهاد: اول عکس روی زمینه‌ی سفید، بعد عکس روی مدل. زیر هر عکس بنویسید چه چیزی در آن است.' }))}
${card('زیر صفحه‌ی محصول', 'بخش‌های «داستان و جزئیات»، «مشخصات» و «پرسش‌ها» زیر عکس و دکمه‌ی خرید. بقیه‌ی بخش‌ها (جعبه، ارسال، سایز، مشاوره، نظرها) خودکار یا از تنظیمات است.', `<div class="stack">
${fTa('داستان و جزئیات', 'story', d.story, { rows: 6, md: 1, opt: 1, ph: 'داستان طرح، الهام، جزئیات ساخت و حسی که دارد. چند پاراگراف کوتاه.', hint: 'اگر خالی بماند، همان «توضیح محصول» نشان داده می‌شود.' })}
<div class="f"><span class="fl">مشخصات <span class="opt">(به‌جز آن‌چه خودکار می‌آید)</span></span><small class="fh" style="margin:0 0 8px">خودکار: نوع قطعه، کالکشن، عیار و خلوص، رنگ‌های طلا، وزن، سایزها، نگین‌دار بودن، آماده یا سفارشی، کد قطعه و فاکتور رسمی.</small>
${specRows(d.specs)}</div>
<div class="f"><span class="fl">پرسش‌های این قطعه <span class="opt">(اختیاری)</span></span><small class="fh" style="margin:0 0 8px">چند پرسش عمومی (قیمت، فاکتور، سایز، زمان ارسال، ساخت با تغییرات) خودکار می‌آید؛ این‌جا پرسش‌های خاص همین قطعه را بنویسید.</small>${faqEditor('faq', d.faq)}</div>
</div>`)}
${card('وزن، سایز و عیار', (SIZEK[kindOfCat(d.cat)] ? `سایزهای آماده‌ی این قطعه؛ برای هر سایز یک ردیف با وزن خودش. ستون سایز: ${SIZEK[kindOfCat(d.cat)].opt}. مشتری سایزش را در صفحه‌ی محصول می‌نویسد: اگر ردیفی با همان سایز «موجود» باشد همان انتخاب می‌شود و می‌تواند بخرد؛ اگر نباشد، سفارش ساخت با سایز او به «سفارش‌های اختصاصی» می‌رود. ` : 'هر ردیف یک حالت از این قطعه است. این دسته سایز ندارد (از «دسته‌ها» عوض می‌شود)؛ پس معمولاً یک ردیف با سایز خالی کافی است. ') + 'اگر قطعه چند عیار دارد، برای هر عیار هم یک ردیف بگذارید. «موجودی»: چند عدد از این ردیف در انبار است؛ با هر خرید از فروشگاه خودکار کم می‌شود و صفر یعنی تمام شده (همه‌ی موجودی‌ها در «انبار»).', `${kindOfCat(d.cat) === 'bangle' ? `<div style="margin-bottom:14px">${fSw('باز می‌شود (لولایی، قفل‌دار یا باز)', 'bopen', !!d.bopen, 'روشن: در صفحه‌ی محصول فقط دور مچ پرسیده می‌شود، چون قطعه لازم نیست از دست رد شود؛ سایزهای آماده (اگر باشند) فقط برای انتخاب نشان داده می‌شوند. خاموش، برای النگو و بنگل بسته: سایز یا قطر داخلی و دور مچ.')}</div>` : ''}<div class="vtbl" role="table" aria-label="سایزها و وزن‌ها"><div class="vhd d-only" role="row"><span>${(SIZEK[kindOfCat(d.cat)] || { head: 'سایز' }).head}</span><span>عیار</span><span>وزن (گرم)</span><span>موجودی (عدد)</span><span>قیمت امروز</span><span></span></div>${d._v.map((v, i) => vRow(v, i, d._v.length, d.stock === 'order')).join('')}</div><div class="row" style="margin-top:12px"><button class="btn o sm" type="button" data-act="v-add">${I.plus}ردیف تازه</button>${SIZEK[kindOfCat(d.cat)] ? `<button class="btn g sm" type="button" data-act="v-rings">${I.ring}${SIZEK[kindOfCat(d.cat)].qn}</button>` : ''}</div><small class="err" data-err="_v" style="display:block;margin-top:6px"></small>`)}
${card('اجرت و قیمت', 'اجرت و ریز قیمت هیچ‌جا به مشتری نشان داده نمی‌شود.', `<div class="stack">${fSeg('اجرت ساخت', '_oj', d._oj, [['def', 'پیش‌فرض فروشگاه'], ['pct', 'درصد از قیمت طلا'], ['amt', 'مبلغ برای هر گرم']])}
${d._oj === 'def' ? `<small class="fh">پیش‌فرض فروشگاه: ${ojDefText()}. از <a href="#settings" style="text-decoration:underline">تنظیمات</a> عوض می‌شود.</small>` : `<div style="max-width:300px">${fIn(d._oj === 'pct' ? 'درصد اجرت' : 'اجرت هر گرم', 'ojrat', d._oj === 'amt' && d.ojrat !== '' ? tmn(d.ojrat) : d.ojrat, { t: 'n', unit: d._oj === 'pct' ? '٪' : 'تومان', im: 'decimal' })}</div>`}
<div style="max-width:300px">${fIn('متعلقات', 'acc', d.acc ? tmn(d.acc) : '', { t: 'n', unit: 'تومان', im: 'numeric', opt: 1, hint: 'نگین، زنجیر، بند یا هر چیزی که جدا قیمت دارد؛ به قیمت اضافه می‌شود.' })}</div>
<div class="sep" style="margin:4px 0"></div>${fSw('نگین‌دار', 'stone', d.stone, 'برای فیلتر «نگین‌دار» در فروشگاه.')}
<div class="f"><span class="fl">رنگ‌های طلا</span><div class="row" style="gap:18px">${METALS.map((m) => `<label class="chk"><input type="checkbox" data-f="_m.${m.k}" data-t="b"${d._m[m.k] ? ' checked' : ''}><span>${m.n}</span></label>`).join('')}</div></div>
${on.length > 1 ? `<div style="max-width:260px">${fSel('رنگ پیش‌فرض', 'metal', d.metal, on.map((m) => [m.k, m.n]))}</div>` : ''}</div>`)}
${card('سئو', 'این‌که در نتایج گوگل چطور دیده شود. اگر خالی بماند، خودکار از نام، وزن و عیار ساخته می‌شود.', `${fIn('نشانی صفحه (انگلیسی)', 'slug', d.slug, { ltr: 1, ph: slugify(d.name || '') || 'angoshtar-gereh', hint: `حروف کوچک انگلیسی و خط تیره. نشانی کامل: ${esc(SITE())}/product/${nid}/${esc(d.slug || slugify(d.name || '') || '…')}${!isNew && src.slug && d.slug && d.slug !== src.slug ? '؛ نشانی قدیمی خودکار به نشانی تازه منتقل می‌شود.' : ''}` })}<div class="row" style="margin:8px 0 14px"><button class="btn g sm" type="button" data-act="slug-gen">${I.spark}ساختن از نام</button></div>${seoFields(d, s, SITE().replace('https://', '') + ' › product › ' + nid)}`)}
</div><div class="col">
${card('انتشار', '', `<div class="stack">${fSeg('', 'status', d.status === 'draft' ? 'draft' : 'pub', [['pub', 'منتشرشده'], ['draft', 'پیش‌نویس']])}<small class="fh">${d.status === 'draft' ? 'پیش‌نویس در فروشگاه دیده نمی‌شود.' : 'در فروشگاه دیده می‌شود.'}</small>${fSeg('نوع فروش', 'stock', d.stock || 'ready', [['ready', 'آماده (از انبار)'], ['order', 'سفارشی'], ['out', 'ناموجود']])}<small class="fh">${{ ready: `از انبار فروخته می‌شود: ${fa(d._v.reduce((a, v) => a + cntOf(v), 0))} عدد در جدول «وزن، سایز و عیار». با هر خرید کم می‌شود و وقتی همه تمام شود، فروشگاه «ناموجود» نشان می‌دهد. <a href="#stock">انبار</a>`, order: 'بعد از سفارش در کارگاه ساخته می‌شود؛ شمارش ندارد.', out: 'صفحه می‌ماند (برای گوگل)، ولی دکمه‌ی خرید به «سفارش ساخت مشابه» تبدیل می‌شود.' }[d.stock || 'ready']}</small></div>`)}
${card('قیمت امروز', `نرخ هر گرم طلای ۱۸ عیار: ${tmn(numT(db.settings.rate))} تومان`, `<div id="pp">${ppBox(d)}</div>`)}
${card('امتیاز سئوی این محصول', '', `<div id="score">${scoreBox(pChecks(draftAsProduct(d)))}</div>`)}
${card('جای نمایش', 'این محصول در کدام فهرست‌ها دیده شود.', `<div class="stack" style="gap:2px">${Object.entries(LISTN).map(([k, n]) => fSw(n, '_l.' + k, d._l[k])).join('')}</div>${db.cols.length ? `<div class="sep"></div><span class="fl" style="margin-bottom:6px">کالکشن‌ها</span>${db.cols.map((c) => `<label class="chk"><input type="checkbox" data-f="_c.${c.slug}" data-t="b"${d._c[c.slug] ? ' checked' : ''}><span>${esc(c.name)}</span></label>`).join('')}` : ''}<div class="sep"></div>${fSw('در ردیف تخفیف', '_k.on', d._k.on, esc(db.camp.title))}${d._k.on ? `<div style="margin-top:8px">${fIn('درصد تخفیف اجرت', '_k.pct', d._k.pct, { t: 'n', unit: '٪', im: 'numeric', ph: fa(db.camp.pct) + ' (پیش‌فرض)', opt: 1 })}</div>` : ''}`)}
${isNew ? '' : `<div class="row"><button class="btn o sm" type="button" data-act="p-dup">${I.copy}کپی محصول</button><button class="btn bad sm" type="button" data-act="p-del">${I.trash}حذف</button></div>`}
</div></div>`;
    },
    live: (d) => {
      const p = draftAsProduct(d);
      const pp = $('#pp'); if (pp) pp.innerHTML = ppBox(d);
      const sc = $('#score'); if (sc) sc.innerHTML = scoreBox(pChecks(p));
      d._v.forEach((v, i) => { const el = pageEl().querySelector(`[data-vp="${i}"]`); if (el) el.textContent = +v.w > 0 ? tmn(priceCalc(p, { k: +v.k || 18, w: +v.w }, db.settings, db.camp).total) : '—'; });
      const s = pSeo(p), sn = $('#snip'); if (sn) sn.innerHTML = snippet(SITE().replace('https://', '') + ' › product › ' + nid, s.title, s.desc);
      const t = pageEl().querySelector('[data-f="seoTitle"]'); if (t) t.placeholder = s.tT; const ds = pageEl().querySelector('[data-f="seoDesc"]'); if (ds) ds.placeholder = s.tD;
    },
    save: (d) => {
      if (!d.name.trim()) return { err: 'نام محصول را بنویسید.', f: 'name' };
      const rows = d._v.map((v) => Object.assign({ size: toEn(String(v.size || '')).trim(), k: +v.k || 18, w: +v.w || 0, n: cntOf(v), out: d.stock !== 'order' && cntOf(v) <= 0 }, v.code ? { code: v.code } : {}));
      const bad = rows.findIndex((v) => !(v.w > 0)); if (bad >= 0) return { err: `وزن ردیف ${fa(bad + 1)} را به گرم بنویسید.`, f: `_v.${bad}.w` };
      if (rows.length > 1 && new Set(rows.map((v) => v.size + '|' + v.k)).size < rows.length) return { err: 'دو ردیف با سایز و عیار یکسان دارید.', f: '_v' };
      if (d.status !== 'draft' && !d.imgs.length) return { err: 'برای انتشار دست‌کم یک عکس لازم است. یا آن را پیش‌نویس نگه دارید.' };
      if (d._oj !== 'def') { if (!(+d.ojrat >= 0) || d.ojrat === '') return { err: d._oj === 'pct' ? 'درصد اجرت را بنویسید.' : 'اجرت هر گرم را به تومان بنویسید.', f: 'ojrat' }; if (d._oj === 'pct' && d.ojrat > 100) return { err: 'درصد اجرت باید زیر ۱۰۰ باشد.', f: 'ojrat' }; }
      let slug = (d.slug || '').trim().toLowerCase() || slugify(d.name) || 'p-' + nid;
      if (!latinSlug(slug)) return { err: 'نشانی فقط حروف کوچک انگلیسی، عدد و خط تیره.', f: 'slug' };
      slug = uniqueSlug(slug, db.products, { id: nid });
      const metals = METALS.filter((m) => d._m[m.k]).map((m) => m.k); if (!metals.length) return { err: 'دست‌کم یک رنگ طلا را انتخاب کنید.' };
      const p = RAWP(d); ['_m', '_l', '_c', '_k', '_v', '_oj', 'sizes'].forEach((k) => delete p[k]);
      p.story = String(d.story || '').trim(); p.specs = (d.specs || []).map((x) => ({ k: String(x.k || '').trim(), v: String(x.v || '').trim() })).filter((x) => x.k && x.v); p.faq = (d.faq || []).filter((x) => x && String(x.q || '').trim() && String(x.a || '').trim());
      Object.assign(p, { id: nid, name: d.name.trim(), slug, metals, metal: metals.includes(d.metal) ? d.metal : metals[0], status: d.status === 'draft' ? 'draft' : 'pub', vars: rows, w: rows[0].w, karat: rows[0].k, ojrat: d._oj === 'def' ? '' : +d.ojrat, ojratT: d._oj === 'def' ? '' : d._oj, acc: +d.acc || '', bopen: kindOfCat(d.cat) === 'bangle' && !!d.bopen });
      if (src && src.slug && src.slug !== slug && src.status !== 'draft') db.seo.redirects.push({ from: `/product/${nid}/${src.slug}`, to: `/product/${nid}/${slug}`, at: Date.now() });
      if (d.stock !== 'order') { const old = src && !isNew ? rawRows(src) : []; rows.forEach((r) => { const o = old.find((x) => sizeKey(x.size) === sizeKey(r.size) && (+x.k || 18) === r.k), before = o ? nOf(o) : 0; if (r.n !== before) stockLogAdd({ pid: nid, size: r.size, k: r.k, d: r.n - before, n: r.n, why: isNew ? 'new' : 'pedit' }); }); }
      const i = db.products.findIndex((x) => x.id === nid); if (i >= 0) db.products[i] = p; else db.products.unshift(p);
      Object.keys(LISTN).forEach((k) => { const l = (db.lists[k] = db.lists[k] || []), has = l.includes(nid); if (d._l[k] && !has) l.unshift(nid); if (!d._l[k] && has) l.splice(l.indexOf(nid), 1); });
      db.cols.forEach((c) => { const has = c.ids.includes(nid); if (d._c[c.slug] && !has) c.ids.push(nid); if (!d._c[c.slug] && has) c.ids.splice(c.ids.indexOf(nid), 1); });
      const ki = db.camp.items.findIndex((x) => +x.id === nid); if (d._k.on) { if (ki >= 0) db.camp.items[ki].pct = d._k.pct; else db.camp.items.push({ id: nid, pct: d._k.pct }); } else if (ki >= 0) db.camp.items.splice(ki, 1);
      if (!persist()) return { err: 'ذخیره نشد؛ فضای مرورگر پر است.' };
      return isNew ? { go: '#p-' + nid, msg: 'محصول ساخته شد.' } : { msg: p.status === 'draft' ? 'ذخیره شد (پیش‌نویس؛ در فروشگاه دیده نمی‌شود).' : 'ذخیره شد و در فروشگاه به‌روز شد.' };
    }
  });
};
ACT['slug-gen'] = () => { ED.draft.slug = slugify(ED.draft.name || ED.draft.title || '') || ''; setDirty(true); paint(true); };
ACT['p-del'] = async () => {
  const id = ED.draft.id; if (!(await ask('حذف محصول', `«${esc(ED.draft.name)}» از فروشگاه، فهرست‌ها، کالکشن‌ها و ردیف تخفیف حذف می‌شود. اگر فقط موقتاً نمی‌خواهید دیده شود، آن را «پیش‌نویس» یا «ناموجود» کنید.`, 'حذف محصول', 1))) return;
  db.products = db.products.filter((p) => p.id !== id); if (P_LATER.includes(id) && !db.gone.includes(id)) db.gone.push(id); Object.values(db.lists).forEach((l) => { const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); }); db.cols.forEach((c) => { c.ids = c.ids.filter((x) => x !== id); }); db.camp.items = db.camp.items.filter((x) => +x.id !== id);
  persist(); setDirty(false); ED = null; toast('محصول حذف شد.'); location.hash = '#products';
};
ACT['p-dup'] = () => {
  const d = clone(ED.data), nid = Math.max(0, ...db.products.map((p) => p.id)) + 1; ['_m', '_l', '_c', '_k', '_v', '_oj'].forEach((k) => delete d[k]);
  Object.assign(d, { id: nid, name: d.name + ' (کپی)', slug: '', status: 'draft', seoTitle: '', seoDesc: '', added: Date.now() });
  db.products.unshift(d); persist(); setDirty(false); ED = null; toast('کپی به‌صورت پیش‌نویس ساخته شد.'); location.hash = '#p-' + nid;
};

/* categories */
const CATSKEL = (n) => `## انواع ${n} طلا\n[مدل‌های رایج: ساده، نگین‌دار، زنجیری… هر کدام یک جمله]\n\n## چطور ${n} طلا انتخاب کنیم؟\n- [وزن و ظرافت]\n- [رنگ طلا: زرد، سفید، رز]\n- [مناسبت و استفاده‌ی روزمره]\n\n## قیمت ${n} طلا چقدر است؟\nقیمت هر قطعه از وزن طلا × نرخ روز طلای ۱۸ عیار، به‌اضافه‌ی اجرت ساخت، سود و مالیات بر ارزش افزوده روی اجرت و سود حساب می‌شود. ریز قیمت هر قطعه در صفحه‌ی همان قطعه آمده است.\n\n## سفارش ${n} طلای اختصاصی\nطرح دلخواهتان را اینجا نمی‌بینید؟ [سفارش اختصاصی](#bespoke) بدهید؛ طرح را پیش از ساخت برای تأییدتان می‌فرستیم.`;
VIEWS.cats = () => {
  head('دسته‌ها', null, `<a class="btn sm" href="#cat-new">${I.plus}دسته‌ی تازه</a>`);
  show(`<div class="list">${db.cats.map((c) => { const n = db.products.filter((p) => p.cat === c.slug).length, sc = catChecks(c); return `<a class="li" href="#cat-${c.slug}">${thumb(IMG(c.tile || c.img))}<span class="tx"><b>${esc(c.name)}</b><small>${fa(n)} محصول، /${esc(c.slug)}${c.content ? '' : '، بدون متن معرفی'}</small></span><span class="end">${dotFor(sc)}</span></a>`; }).join('')}</div>
<p class="small mute" style="margin-top:12px">ترتیب دسته‌ها در منوی فروشگاه همین ترتیب است. چهار دسته‌ی صفحه‌ی اصلی را از «صفحه‌ی اصلی» انتخاب کنید.</p>`);
};
const catChecks = (c) => { const s = cSeo(c); return Math.round(([s.title.length >= 30 && s.title.length <= 70, s.desc.length >= 70 && s.desc.length <= 165, (c.content || '').length >= 300, (c.faq || []).filter((f) => f.q && f.a).length >= 2, latinSlug(c.slug)].filter(Boolean).length / 5) * 100); };
const faqEditor = (path, faq) => `<div class="rows">${faq.map((x, i) => `<div class="rw"><div class="hd"><b>پرسش ${fa(i + 1)}</b><button class="ib" type="button" data-act="row-mv" data-path="${path}" data-i="${i}" data-d="-1" aria-label="بالاتر"${i ? '' : ' disabled'}>${I.up}</button><button class="ib" type="button" data-act="row-mv" data-path="${path}" data-i="${i}" data-d="1" aria-label="پایین‌تر"${i < faq.length - 1 ? '' : ' disabled'}>${I.down}</button><button class="ib" type="button" data-act="row-rm" data-path="${path}" data-i="${i}" aria-label="حذف پرسش">${I.trash}</button></div>${fIn('پرسش', `${path}.${i}.q`, x.q)}${fTa('پاسخ', `${path}.${i}.a`, x.a, { rows: 2 })}</div>`).join('')}<button class="btn o sm" type="button" data-act="row-add" data-path="${path}" data-tpl='{"q":"","a":""}' style="align-self:flex-start">${I.plus}افزودن پرسش</button></div>`;
ACT['row-mv'] = (b) => { const a = getPath(ED.draft, b.dataset.path), i = +b.dataset.i, j = i + +b.dataset.d; [a[i], a[j]] = [a[j], a[i]]; setDirty(true); paint(true); };
ACT['row-rm'] = (b) => { getPath(ED.draft, b.dataset.path).splice(+b.dataset.i, 1); setDirty(true); paint(true); };
ACT['row-add'] = (b) => { const a = getPath(ED.draft, b.dataset.path) || []; a.push(JSON.parse(b.dataset.tpl)); setPath(ED.draft, b.dataset.path, a); setDirty(true); paint(true); };
VIEWS['cat-'] = (slug) => {
  const isNew = slug === 'new', src = isNew ? null : db.cats.find((c) => c.slug === slug);
  if (!isNew && !src) { head('دسته', ['cats', 'دسته‌ها']); show(empty('این دسته پیدا نشد.')); return; }
  const ban = (src && cms.cats[src.slug]) || {};
  const base = Object.assign(src ? clone(src) : normC({ slug: '', name: '', img: '' }), { _b: { img: ban.img || '', txt: ban.txt || (CATDEF[slug] || [])[2] || '', pos: ban.pos || '' } });
  head(isNew ? 'دسته‌ی تازه' : src.name, ['cats', 'دسته‌ها'], isNew ? '' : `<a class="btn o sm" href="index.html#cat-${slug}" target="_blank" rel="noopener">${I.eye}<span class="d-only">دیدن در فروشگاه</span></a>`);
  editor({
    data: base, seo: cSeo,
    view: (d) => { const s = cSeo(d); return `<div class="grid2"><div class="col">
${card('نام و نشانی', '', `<div class="cols2">${fIn('نام دسته', 'name', d.name, { ph: 'مثلاً: انگشتر' })}${fIn('نام جمع', 'plural', d.plural, { ph: 'مثلاً: انگشترها' })}</div><div class="cols2" style="margin-top:14px">${fIn('نشانی صفحه (انگلیسی)', 'slug', d.slug, { ltr: 1, ph: 'angoshtar', hint: isNew ? 'حروف کوچک انگلیسی.' : 'اگر عوض شود، نشانی قدیمی به تازه منتقل می‌شود.' })}${fSel('نوع در فرم سفارش اختصاصی', 'btype', d.btype, BTYPES.map((t) => [t, t]))}</div>`)}
${card('سایز', 'صفحه‌ی هر محصول این دسته کادر «سایز شما» و راه اندازه‌گیری همین نوع را نشان می‌دهد. اگر سایز مشتری آماده نباشد، سفارش ساخت با سایز او به سفارش‌های اختصاصی می‌رود.', fSel('سایز قطعه‌های این دسته', 'sizeKind', d.sizeKind || SIZEK_DEF[d.slug] || 'none', [['none', 'بدون سایز (مثل گوشواره و گردنبند)']].concat(Object.entries(SIZEK).map(([k, x]) => [k, x.opt]))))}
${card('بنر بالای صفحه‌ی دسته', 'روی دسکتاپ متن کنار عکس است و روی گوشی عنوان روی عکس.', `${banFields('_b', d._b, d.slug)}<div id="bprev" style="margin-top:14px">${banPrev(d.slug, d._b.img, d._b.pos, 'جواهرات', d.name || 'نام دسته', d._b.txt)}</div><div class="sep"></div>${oneImg('عکس کاشی (صفحه‌ی اصلی و فروشگاه)', 'tile', d.tile, 'عکس مربعی یا عمودی.')}`)}
${card('متن معرفی پایین صفحه', 'برای گوگل مهم است: انواع، راهنمای انتخاب، قیمت و سفارش اختصاصی. زیر محصولات نمایش داده می‌شود.', `${fTa('', 'content', d.content, { md: 1, tall: 1, max: 3000, min: 300, ph: 'روی «پیشنهاد ساختار» بزنید تا اسکلت متن ساخته شود.' })}<div class="row" style="margin-top:10px"><button class="btn o sm" type="button" data-act="cat-skel">${I.spark}پیشنهاد ساختار</button><span class="fh">## عنوان، - فهرست، **پررنگ**، [متن](#bespoke) پیوند</span></div>`)}
${card('پرسش‌های متداول', 'دست‌کم دو سه پرسش واقعی مشتری‌ها؛ در گوگل هم نمایش داده می‌شوند.', faqEditor('faq', d.faq || []))}
${card('سئو', '', seoFields(d, s, SITE().replace('https://', '') + ' › ' + (d.slug || '…')))}
</div><div class="col">
${card('امتیاز سئو', '', `<div id="score">${scoreBox([[s.title.length >= 30 && s.title.length <= 70, 'عنوان سئو مناسب', ''], [s.desc.length >= 70 && s.desc.length <= 165, 'توضیح متا مناسب', ''], [(d.content || '').length >= 300, 'متن معرفی دست‌کم ۳۰۰ حرف', ''], [(d.faq || []).filter((f) => f.q && f.a).length >= 2, 'دست‌کم دو پرسش متداول', ''], [latinSlug(d.slug), 'نشانی انگلیسی', '']])}</div>`)}
${isNew ? '' : `<button class="btn bad sm" type="button" data-act="cat-del" style="align-self:flex-start">${I.trash}حذف دسته</button>`}
</div></div>`; },
    re: /^_b\.pos$/,
    live: (d) => { const s = cSeo(d), sn = $('#snip'); if (sn) sn.innerHTML = snippet(SITE().replace('https://', '') + ' › ' + (d.slug || '…'), s.title, s.desc); const bp = $('#bprev'); if (bp) bp.innerHTML = banPrev(d.slug, d._b.img, d._b.pos, 'جواهرات', d.name || 'نام دسته', d._b.txt); },
    save: (d) => {
      if (!d.name.trim()) return { err: 'نام دسته را بنویسید.', f: 'name' };
      const ns = (d.slug || '').trim().toLowerCase() || slugify(d.name);
      if (!latinSlug(ns)) return { err: 'نشانی فقط حروف کوچک انگلیسی، عدد و خط تیره.', f: 'slug' };
      if (db.cats.some((c) => c.slug === ns && c !== src) || ns === 'wedding') return { err: 'این نشانی برای دسته‌ی دیگری است.', f: 'slug' };
      const c = clone(d); delete c._b; Object.assign(c, { slug: ns, name: d.name.trim(), plural: d.plural.trim() || d.name.trim(), img: c.img || c.tile || '', sizeKind: d.sizeKind || SIZEK_DEF[ns] || 'none' });
      if (src && src.slug !== ns) { db.products.forEach((p) => { if (p.cat === src.slug) p.cat = ns; }); delete cms.cats[src.slug]; cms.main = cms.main.map((x) => (x === src.slug ? ns : x)); db.seo.redirects.push({ from: '/' + src.slug, to: '/' + ns, at: Date.now() }); }
      cms.cats[ns] = { img: d._b.img || '', txt: d._b.txt || '', pos: d._b.pos || '' };
      if (src) db.cats[db.cats.indexOf(src)] = c; else db.cats.push(c);
      if (!persist()) return { err: 'ذخیره نشد.' };
      return src && src.slug === ns ? { msg: 'دسته ذخیره شد.' } : { go: '#cat-' + ns, msg: isNew ? 'دسته ساخته شد.' : 'دسته ذخیره شد و نشانی قدیمی منتقل شد.' };
    }
  });
};
ACT['cat-skel'] = () => { const d = ED.draft; if (d.content && d.content.trim()) { ask('جایگزینی متن', 'متن فعلی با اسکلت پیشنهادی جایگزین شود؟', 'جایگزین کن').then((ok) => { if (ok) { d.content = CATSKEL(d.name || 'این دسته'); setDirty(true); paint(true); } }); return; } d.content = CATSKEL(d.name || 'این دسته'); setDirty(true); paint(true); toast('اسکلت متن ساخته شد. جاهای داخل [ ] را با متن واقعی پر کنید.'); };
ACT['cat-del'] = async () => {
  const slug = ED.data.slug, n = db.products.filter((p) => p.cat === slug).length;
  if (n) { modal('این دسته خالی نیست', `<p>${fa(n)} محصول در این دسته است. اول دسته‌ی آن‌ها را عوض کنید یا حذفشان کنید.</p>`, `<a class="btn o" href="#products" data-act="modal-close" onclick="location.hash='#products'">دیدن محصولات</a>`); LST('p').c = slug; LST('p').pg = 1; return; }
  if (!(await ask('حذف دسته', 'این دسته حذف می‌شود.', 'حذف', 1))) return;
  db.cats = db.cats.filter((c) => c.slug !== slug); delete cms.cats[slug]; if (cms.main.includes(slug)) cms.main = cms.main.map((x) => (x === slug ? (db.cats.find((c) => !cms.main.includes(c.slug)) || {}).slug || 'wedding' : x));
  persist(); setDirty(false); ED = null; toast('دسته حذف شد.'); location.hash = '#cats';
};

/* collections */
VIEWS.cols = () => {
  head('کالکشن‌ها', null, `<a class="btn sm" href="#col-new">${I.plus}کالکشن تازه</a>`);
  show(`<div class="list">${db.cols.map((c) => `<a class="li" href="#col-${c.slug}">${thumb(IMG(c.img))}<span class="tx"><b>${esc(c.name)}${c.status === 'draft' ? ' ' + chip('st-draft', 'پیش‌نویس') : ''}</b><small>${fa((c.ids || []).length)} قطعه${c.feat ? '، ویژه در صفحه‌ی اصلی' : ''}</small></span>${I.left}</a>`).join('') || ''}</div>${db.cols.length ? '' : empty('کالکشنی نیست.')}`);
};
VIEWS['col-'] = (slug) => {
  const isNew = slug === 'new', src = isNew ? null : db.cols.find((c) => c.slug === slug);
  if (!isNew && !src) { head('کالکشن', ['cols', 'کالکشن‌ها']); show(empty('این کالکشن پیدا نشد.')); return; }
  const base = Object.assign({ slug: '', name: '', img: '', ids: [], story: [], feat: false, featText: '', featImg: '', featAlt: '', status: 'pub', seoTitle: '', seoDesc: '' }, src ? clone(src) : {});
  head(isNew ? 'کالکشن تازه' : 'کالکشن ' + src.name, ['cols', 'کالکشن‌ها'], isNew ? '' : `<a class="btn o sm" href="index.html#col-${slug}" target="_blank" rel="noopener">${I.eye}<span class="d-only">دیدن در فروشگاه</span></a>`);
  editor({
    data: base, re: /^(feat|status)$/,
    view: (d) => `<div class="grid2"><div class="col">
${card('کالکشن', '', `<div class="stack"><div class="cols2">${fIn('نام کالکشن', 'name', d.name, { ph: 'مثلاً: ایران باستان' })}${fIn('نشانی صفحه (انگلیسی)', 'slug', d.slug, { ltr: 1, ph: slugify(d.name) || 'iran-bastan' })}</div>${oneImg('عکس کالکشن', 'img', d.img)}${fTa('داستان کالکشن', 'story', (d.story || []).join('\n\n'), { t: 'lines', rows: 5, hint: 'هر پاراگراف را با یک خط خالی جدا کنید.' })}</div>`)}
${card('قطعه‌ها', 'ترتیب همین‌جا در صفحه‌ی کالکشن دیده می‌شود.', pickList('ids', d.ids))}
${card('سئو', '', `${fIn('عنوان در گوگل', 'seoTitle', d.seoTitle, { max: 60, min: 30, ph: `کالکشن ${d.name || '…'}: جواهرات طلای ۱۸ عیار | رستا` })}<div style="margin-top:12px">${fTa('توضیح در گوگل', 'seoDesc', d.seoDesc, { max: 160, min: 70, rows: 3, ph: ((d.story || [])[0] || '').slice(0, 150) })}</div>`)}
</div><div class="col">
${card('انتشار', '', fSeg('', 'status', d.status || 'pub', [['pub', 'منتشرشده'], ['draft', 'پیش‌نویس']]))}
${card('ویژه در صفحه‌ی اصلی', 'دو کالکشن ویژه‌ی اول، با عکس بزرگ در صفحه‌ی اصلی می‌آیند.', `${fSw('نمایش در صفحه‌ی اصلی', 'feat', d.feat)}${d.feat ? `<div class="stack" style="margin-top:10px">${fTa('متن کوتاه', 'featText', d.featText, { rows: 2, max: 140 })}${oneImg('عکس بزرگ', 'featImg', d.featImg || d.img)}${fIn('توضیح عکس (برای گوگل)', 'featAlt', d.featAlt)}</div>` : ''}`)}
${isNew ? '' : `<button class="btn bad sm" type="button" data-act="col-del" style="align-self:flex-start">${I.trash}حذف کالکشن</button>`}
</div></div>`,
    save: (d) => {
      if (!d.name.trim()) return { err: 'نام کالکشن را بنویسید.', f: 'name' };
      const ns = (d.slug || '').trim().toLowerCase() || slugify(d.name);
      if (!latinSlug(ns)) return { err: 'نشانی فقط حروف کوچک انگلیسی، عدد و خط تیره.', f: 'slug' };
      if (db.cols.some((c) => c.slug === ns && c !== src)) return { err: 'این نشانی برای کالکشن دیگری است.', f: 'slug' };
      if (d.feat && db.cols.filter((c) => c.feat && c !== src).length >= 2) toast('بیش از دو کالکشن ویژه است؛ فقط دو تای اول در صفحه‌ی اصلی می‌آیند.', true);
      const c = Object.assign(clone(d), { slug: ns, name: d.name.trim() });
      if (src && src.slug !== ns) db.seo.redirects.push({ from: '/collection/' + src.slug, to: '/collection/' + ns, at: Date.now() });
      if (src) db.cols[db.cols.indexOf(src)] = c; else db.cols.push(c);
      if (!persist()) return { err: 'ذخیره نشد.' };
      return src && src.slug === ns ? { msg: 'کالکشن ذخیره شد.' } : { go: '#col-' + ns, msg: 'کالکشن ذخیره شد.' };
    }
  });
};
ACT['col-del'] = async () => { if (!(await ask('حذف کالکشن', 'کالکشن حذف می‌شود؛ محصولاتش سر جایشان می‌مانند.', 'حذف', 1))) return; db.cols = db.cols.filter((c) => c.slug !== ED.data.slug); persist(); setDirty(false); ED = null; toast('کالکشن حذف شد.'); location.hash = '#cols'; };

/* homepage */
const DESTS = () => [['#bespoke', 'سفارش اختصاصی'], ['#offers', 'تخفیف‌ها'], ['#ssn', 'ویژه‌ی مناسبتی که الان است'], ['#gifts-list', 'هدیه‌ها'], ['#wedding', 'عقد و عروسی'], ['#new-list', 'تازه‌ها'], ['#loved-list', 'محبوب‌ترین‌ها'], ['#all', 'همه‌ی جواهرات'], ['#size-guide', 'راهنمای سایز'], ['#ring-size', 'سایز انگشتر'], ['#bracelet-size', 'سایز دستبند'], ['#bangle-size', 'سایز النگو'], ['#sizer', 'سایزیاب']]
  .concat(db.cols.map((c) => ['#col-' + c.slug, 'کالکشن ' + c.name]), db.cats.map((c) => ['#cat-' + c.slug, 'دسته‌ی ' + c.name]), db.pages.map((p) => ['#page-' + p.slug, 'صفحه‌ی ' + p.title]));
/* Jalali date ↔ ISO (Iran has no daylight saving: +03:30) */
function j2g(jy, jm, jd) {
  let t = Date.UTC(jy + 621, 2, 21, 12) + ((jm - 1) * 30.5 + jd - 1) * 864e5;
  for (let i = 0; i < 40; i++) { const q = jparts(new Date(t)); if (!q) break; const c = (jy - q[0]) * 400 + (jm - q[1]) * 31 + (jd - q[2]); if (!c) break; t += Math.sign(c) * Math.max(1, Math.min(Math.abs(c) > 31 ? 20 : 1, Math.abs(c))) * 864e5; }
  return new Date(t);
}
const endParts = (iso) => { const t = iso ? Date.parse(iso) : Date.now() + 7 * 864e5, q = jparts(new Date(t)) || [1405, 1, 1]; let hm = '23:59'; try { hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(t)); } catch (e) { /* default */ } return { y: q[0], m: q[1], d: q[2], t: hm }; };
const partsISO = (e) => { const g = j2g(+e.y, +e.m, +e.d), z = (n) => String(n).padStart(2, '0'); return `${g.getUTCFullYear()}-${z(g.getUTCMonth() + 1)}-${z(g.getUTCDate())}T${/^\d\d:\d\d$/.test(e.t) ? e.t : '23:59'}:00+03:30`; };
/* ---------- homepage: the page's blocks in order, each with where it shows; a live preview beside them ---------- */
const HBLK = [
  ['slides', 'اسلایدهای بالای صفحه', 'both', 'دسکتاپ: عکس افقی بزرگ با عنوان، زیرعنوان و دکمه. گوشی: عکس عمودی تمام‌صفحه با عنوان؛ کل اسلاید پیوند است. برای هر اسلاید هر دو عکس را بگذارید.'],
  ['rate', 'کارت نرخ طلا', 'both', 'نرخ امروز طلای ۱۸ عیار و دکمه‌ی «خبرم کن». عدد آن از تنظیمات ← نرخ طلا می‌آید و این‌جا چیزی برای ویرایش ندارد.'],
  ['camp', 'ردیف تخفیف', 'both', 'قطعه‌های تخفیف‌دار با شمارش معکوس. وقتی زمانش تمام شود یا خاموشش کنید، از صفحه برداشته می‌شود.'],
  ['cats', 'چهار دسته', 'both', 'چهار کاشی عکس‌دار. عکس هر کاشی از ویرایش همان دسته («عکس کاشی») عوض می‌شود.'],
  ['lists', 'تازه‌ها و محبوب‌ترین‌ها', 'both', 'یک ردیف با دو زبانه. همین فهرست‌ها در صفحه‌های «تازه‌ها» و «محبوب‌ترین‌ها» هم دیده می‌شوند.'],
  ['bo', 'سفارش اختصاصی', 'both', 'دسکتاپ: عکس بزرگ با عنوان، متن و نوع قطعه‌ها. گوشی: فقط کاشی‌های نوع قطعه؛ عنوان، متن و عکس زیر فقط روی دسکتاپ دیده می‌شوند.'],
  ['works', 'نمونه‌کارها', 'both', 'آخرین نمونه‌کارهای منتشرشده، درست بعد از «سفارش اختصاصی»؛ جایی که مشتری تصمیم می‌گیرد سفارش بدهد. دسکتاپ: کارت‌ها کنار هم؛ گوشی: ردیف افقی. عکس، داستان و اجازه‌ی مشتری هر نمونه‌کار در بخش «نمونه‌کارها» ویرایش می‌شود. اگر نمونه‌کار منتشرشده‌ای نباشد، این بخش دیده نمی‌شود.'],
  ['feat', 'کالکشن‌های ویژه', 'd', 'دو کالکشن با عکس بزرگ و متن کوتاه. روی گوشی این بخش جدا نیست؛ همه‌ی کالکشن‌ها در بخش بعد به‌صورت کارت می‌آیند.'],
  ['cols', 'کالکشن‌ها', 'both', 'دسکتاپ: کالکشن‌هایی که ویژه نیستند، با عکس کوچک. گوشی: همه‌ی کالکشن‌ها به‌صورت کارت افقی.'],
  ['trust', 'نشانه‌های اعتماد', 'both', 'سه جمله‌ی کوتاه با آیکون، پایین صفحه؛ و پیوند «راهنمای سایز» کنارشان، تا گوگل و مشتری صفحه‌های سایز را از صفحه‌ی اصلی پیدا کنند بی‌آنکه متن تازه‌ای به صفحه اضافه شود.'],
  ['about', 'معرفی پایین صفحه', 'both', 'عنوان و متن کوتاه درباره‌ی رستا. تنها عنوان اصلی (H1) صفحه است و برای گوگل مهم است.']
];
const devChips = (w) => (w === 'd' ? `<span class="dev">${I.monitor}فقط دسکتاپ</span>` : w === 'm' ? `<span class="dev">${I.mobile}فقط گوشی</span>` : `<span class="dev">${I.monitor}دسکتاپ</span><span class="dev">${I.mobile}گوشی</span>`);
const jdField = (e, pre, lab = 'پایان تخفیف', hint = 'به وقت تهران. بعد از این زمان، ردیف تخفیف خودکار پنهان می‌شود و قیمت‌ها عادی می‌شوند.') => { const y0 = (jparts(new Date()) || [1405])[0]; return `<div class="f"><span class="fl">${lab}</span><div class="jd"><select data-f="${pre}.d" data-t="n" aria-label="روز">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}"${i + 1 === +e.d ? ' selected' : ''}>${fa(i + 1)}</option>`).join('')}</select><select data-f="${pre}.m" data-t="n" aria-label="ماه">${JM.map((m, i) => `<option value="${i + 1}"${i + 1 === +e.m ? ' selected' : ''}>${m}</option>`).join('')}</select><select data-f="${pre}.y" data-t="n" aria-label="سال">${[y0, y0 + 1].map((y) => `<option value="${y}"${y === +e.y ? ' selected' : ''}>${fa(y)}</option>`).join('')}</select><input type="time" data-f="${pre}.t" value="${esc(e.t)}" class="ltr" aria-label="ساعت"></div><small class="fh">${hint}</small></div>`; };

/* preview: the real store in a frame; desktop is drawn small, phone at real size */
function pvSize() {
  const fr = $('#hpv-fr'), ifr = $('#hpv-if'); if (!fr || !ifr) return;
  const dev = VIEWSTATE.pvDev || 'm', W = fr.clientWidth - 28, Hh = fr.clientHeight - 28, iw = dev === 'd' ? 1280 : 390, sc = Math.min(1, W / iw);
  ifr.style.width = iw + 'px'; ifr.style.height = Math.round(Hh / sc) + 'px'; ifr.style.transform = `scale(${sc})`; ifr.style.left = Math.max(14, (fr.clientWidth - iw * sc) / 2) + 'px';
  fr.classList.toggle('phone', dev === 'm');
}
function pvLoad() { const ifr = $('#hpv-if'); if (!ifr) return; pvSize(); ifr.src = 'index.html?preview=1&t=' + Date.now() + '#home'; }
function pvShow(k) {
  VIEWSTATE.pvBlk = k; const ifr = $('#hpv-if'); let d; try { d = ifr.contentDocument; } catch (e) { return; } if (!d || !d.body) return;
  d.querySelectorAll('.pv-hl').forEach((x) => x.classList.remove('pv-hl'));
  const els = d.querySelectorAll(`[data-blk="${k}"]`); if (!els.length) return;
  els.forEach((x) => x.classList.add('pv-hl'));
  const r = els[0].getBoundingClientRect(); ifr.contentWindow.scrollBy({ top: r.top - 16, behavior: 'smooth' });
}
function pvToggle(on) {
  const p = $('#hpv'); p.hidden = !on; document.body.classList.toggle('with-pv', on);
  if (on && !$('#hpv-if').src) pvLoad(); else if (on) pvSize();
}
ACT['pv-dev'] = (b) => { VIEWSTATE.pvDev = b.dataset.d; $$('#hpv [data-act=pv-dev]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); pvLoad(); };
ACT['pv-reload'] = () => pvLoad();
ACT['pv-open'] = () => { document.body.classList.add('pv-open'); pvSize(); if (!$('#hpv-if').src) pvLoad(); };
ACT['pv-close'] = () => document.body.classList.remove('pv-open');
addEventListener('resize', () => { if (!$('#hpv').hidden) pvSize(); });
(() => { const ifr = $('#hpv-if'); if (ifr) ifr.addEventListener('load', () => { if (VIEWSTATE.pvBlk) setTimeout(() => pvShow(VIEWSTATE.pvBlk), 350); }); })();
document.addEventListener('toggle', (e) => {
  const d = e.target; if (!d.matches || !d.matches('details.blk')) return;
  const o = (VIEWSTATE.hopen = VIEWSTATE.hopen || {}); o[d.dataset.k] = d.open;
  if (d.open) pvShow(d.dataset.k);
}, true);

VIEWS.home = () => {
  head('صفحه‌ی اصلی', null, `<button class="btn o sm pv-btn" type="button" data-act="pv-open">${I.eye}پیش‌نمایش</button><a class="btn o sm d-only" href="index.html" target="_blank" rel="noopener">${I.ext}باز کردن صفحه</a>`);
  const L = db.lists;
  editor({
    data: { slides: cms.slides, camp: Object.assign(clone(db.camp), { _end: endParts(db.camp.end), _start: endParts(db.camp.start || new Date(Date.now() - 60000).toISOString()) }), main: cms.main, lists: { fresh: L.fresh || [], loved: L.loved || [] }, trust: cms.trust, sizeLink: cms.sizeLink !== false, bo: db.settings.bo, works: Object.assign({}, SETTINGS_DEF.works, db.settings.works || {}), about: db.settings.about, _feat: Object.fromEntries(db.cols.map((c) => [c.slug, !!c.feat])) },
    re: /^(camp\.on|slides\.\d+\.on|_feat\.)/,
    view: (d) => {
      const C = d.camp, end = Date.parse(partsISO(C._end)), left = Math.ceil((end - Date.now()) / 864e5), dests = DESTS(), open = VIEWSTATE.hopen || { slides: true };
      const campState = !C.on ? 'خاموش' : end <= Date.now() ? 'زمانش گذشته' : !C.items.length ? 'قطعه‌ای ندارد' : 'روشن، ' + fa(left) + ' روز مانده';
      const feats = db.cols.filter((c) => d._feat[c.slug]), nonFeat = db.cols.filter((c) => !d._feat[c.slug] && c.status !== 'draft');
      const SUM = {
        slides: fa(d.slides.filter((s) => s.on !== false).length) + ' اسلاید روشن', rate: tmn(numT(db.settings.rate)) + ' تومان، ' + (db.settings.rateSrc.mode === 'auto' ? 'خودکار' : 'دستی'), camp: campState,
        cats: d.main.map((k) => catName(k)).join('، '), lists: fa(d.lists.fresh.length) + ' تازه، ' + fa(d.lists.loved.length) + ' محبوب', bo: d.bo.title, works: !d.works.on ? 'خاموش' : db.works.filter((w) => w.status === 'pub').length ? `روشن، ${fa(Math.min(+d.works.n || 4, db.works.filter((w) => w.status === 'pub').length))} نمونه‌کار` : 'نمونه‌کار منتشرشده‌ای نیست',
        feat: feats.slice(0, 2).map((c) => c.name).join(' و ') || 'هیچ‌کدام', cols: fa(nonFeat.length) + ' کالکشن روی دسکتاپ، ' + fa(db.cols.filter((c) => c.status !== 'draft').length) + ' روی گوشی', trust: fa(d.trust.filter(Boolean).length) + ' جمله' + (d.sizeLink ? ' و راهنمای سایز' : ''), about: d.about.title
      };
      const BODY = {
        slides: `<div class="rows">${d.slides.map((s, i) => `<div class="rw"><div class="hd"><b>اسلاید ${fa(i + 1)}: ${esc(s.t || 'بی‌عنوان')}</b>${s.on === false ? chip('st-draft', 'پنهان') : ''}<button class="ib" type="button" data-act="row-mv" data-path="slides" data-i="${i}" data-d="-1" aria-label="بالاتر"${i ? '' : ' disabled'}>${I.up}</button><button class="ib" type="button" data-act="row-mv" data-path="slides" data-i="${i}" data-d="1" aria-label="پایین‌تر"${i < d.slides.length - 1 ? '' : ' disabled'}>${I.down}</button><button class="ib" type="button" data-act="row-rm" data-path="slides" data-i="${i}" aria-label="حذف اسلاید">${I.trash}</button></div>
${fSw('نمایش این اسلاید', `slides.${i}.on`, s.on !== false)}<div class="cols2">${fIn('عنوان', `slides.${i}.t`, s.t)}${fIn('متن دکمه', `slides.${i}.c`, s.c, { ph: 'دیدن کالکشن', hint: 'فقط روی دسکتاپ؛ روی گوشی کل اسلاید پیوند است.' })}</div>${fIn('زیرعنوان', `slides.${i}.s`, s.s, { opt: 1, hint: 'فقط روی دسکتاپ.' })}
<div class="cols2">${fSel('با زدن، به کجا برود', `slides.${i}.href`, s.href, (dests.some((x) => x[0] === s.href) ? [] : [[s.href, s.href]]).concat(dests))}${fIn('توضیح عکس (برای گوگل)', `slides.${i}.alt`, s.alt)}</div>
<div class="cols2">${oneImg(`${I.monitor} عکس دسکتاپ (افقی)`, `slides.${i}.d`, s.d)}${oneImg(`${I.mobile} عکس گوشی (عمودی)`, `slides.${i}.m`, s.m, s.video ? 'این اسلاید روی گوشی ویدیو پخش می‌کند؛ این عکس پیش از پخش دیده می‌شود.' : '')}</div></div>`).join('')}<button class="btn o sm" type="button" data-act="row-add" data-path="slides" data-tpl='{"t":"","s":"","c":"دیدن","href":"#all","d":"","m":"","alt":"","on":true}' style="align-self:flex-start">${I.plus}افزودن اسلاید</button></div>`,
        rate: `<div class="row"><a class="btn o sm" href="#settings">تنظیمات نرخ طلا</a><a class="btn g sm" href="#dash">ثبت نرخ امروز در داشبورد</a></div>`,
        camp: `<div class="stack">${fSw('نمایش ردیف تخفیف', 'camp.on', C.on, 'تخفیف یلدا، نوروز و … را از «تم‌های مناسبتی» بگذارید؛ در روزهایشان خودکار جای این ردیف را می‌گیرند.')}<div class="cols2">${fIn('عنوان', 'camp.title', C.title, { ph: 'پیشنهادهای ویژه' })}${fIn('درصد پیش‌فرض تخفیف اجرت', 'camp.pct', C.pct, { t: 'n', unit: '٪', im: 'numeric' })}</div>${fIn('زیرعنوان', 'camp.sub', C.sub, { opt: 1 })}${jdField(C._start, 'camp._start', 'شروع تخفیف', 'به وقت تهران. پیش از این زمان ردیف دیده نمی‌شود؛ برای شروع از همین الان، آن را دست نزنید.')}${jdField(C._end, 'camp._end')}<small class="fh">در روزهای هر <a href="#seasons" style="text-decoration:underline">تم مناسبتی</a> که تخفیف خودش را دارد، تخفیف همان مناسبت جای این ردیف را می‌گیرد؛ در روزهای سوگواری هیچ تخفیفی نشان داده نمی‌شود.</small><div class="f"><span class="fl">قطعه‌های تخفیف‌دار</span><small class="fh">برای هر قطعه می‌توانید درصد جدا بگذارید؛ خالی بماند، درصد پیش‌فرض اعمال می‌شود.</small>${pickList('camp.items', C.items.map((x) => +x.id), { pct: 'camp.items', def: C.pct })}</div><small class="fh">بنر صفحه‌ی «تخفیف‌ها» از <a href="#ban-offers" style="text-decoration:underline">بنرها</a> عوض می‌شود.</small></div>`,
        cats: `<div class="cols4">${[0, 1, 2, 3].map((i) => fSel('کاشی ' + fa(i + 1), `main.${i}`, d.main[i], [['wedding', 'عقد و عروسی']].concat(db.cats.map((c) => [c.slug, c.name])))).join('')}</div><p class="fh" style="margin-top:10px">عکس کاشی‌ها: ${d.main.filter((k) => k !== 'wedding').map((k) => `<a href="#cat-${k}" style="text-decoration:underline">${esc(catName(k))}</a>`).join('، ')}</p>`,
        lists: `<div class="cols2"><div class="f"><span class="fl">تازه‌ها</span>${pickList('lists.fresh', d.lists.fresh)}</div><div class="f"><span class="fl">محبوب‌ترین‌ها</span>${pickList('lists.loved', d.lists.loved)}</div></div>`,
        bo: `<div class="stack">${noteBox('این عنوان، متن و عکس فقط روی دسکتاپ دیده می‌شوند. کاشی‌های نوع قطعه روی هر دو هستند و ثابت‌اند.')}${fIn('عنوان', 'bo.title', d.bo.title)}${fTa('متن', 'bo.body', d.bo.body, { rows: 3 })}<div class="cols2">${oneImg('عکس', 'bo.img', d.bo.img)}${fIn('توضیح عکس (برای گوگل)', 'bo.alt', d.bo.alt)}</div></div>`,
        works: `<div class="stack">${fSw('نمایش نمونه‌کارها در صفحه‌ی اصلی', 'works.on', d.works.on !== false)}<div class="cols2">${fIn('عنوان', 'works.title', d.works.title)}${fSel('چند نمونه‌کار', 'works.n', String(d.works.n || 4), [['3', 'سه'], ['4', 'چهار'], ['6', 'شش'], ['8', 'هشت']])}</div>${fIn('متن کوتاه زیر عنوان', 'works.sub', d.works.sub, { hint: 'فقط روی دسکتاپ.' })}<p class="fh">جدیدترین نمونه‌کارهای منتشرشده نشان داده می‌شوند. <a href="#works" style="text-decoration:underline">نمونه‌کارها</a> را آن‌جا اضافه، ویرایش یا پنهان کنید.</p></div>`,
        feat: `<div class="stack"><span class="fl">کدام کالکشن‌ها ویژه باشند؟ (دو تای اول نمایش داده می‌شوند)</span>${db.cols.map((c) => `<label class="chk"><input type="checkbox" data-f="_feat.${c.slug}" data-t="b"${d._feat[c.slug] ? ' checked' : ''}><span>${esc(c.name)}</span><a class="small mute" href="#col-${c.slug}" style="margin-inline-start:auto;text-decoration:underline">عکس و متن ویژه</a></label>`).join('')}${feats.length > 2 ? noteBox('بیش از دو کالکشن ویژه است؛ فقط دو تای اول نمایش داده می‌شوند.', 1) : ''}</div>`,
        cols: `<p class="small">کالکشن‌ها، عکس و ترتیب قطعه‌هایشان در بخش <a href="#cols" style="text-decoration:underline">کالکشن‌ها</a> ویرایش می‌شوند.</p>`,
        trust: `<div class="stack"><div class="cols3">${[0, 1, 2].map((i) => fIn('جمله‌ی ' + fa(i + 1), `trust.${i}`, d.trust[i] || '')).join('')}</div>${fSw('پیوند «راهنمای سایز» کنار این جمله‌ها', 'sizeLink', d.sizeLink, 'چهارمین مورد همین ردیف، با آیکون خط‌کش. متن پیوند همان عنوان صفحه‌ی «راهنمای سایز» است.')}</div>`,
        about: `<div class="stack">${fIn('عنوان', 'about.title', d.about.title)}${fTa('متن', 'about.body', d.about.body, { rows: 4, max: 600, min: 150 })}</div>`
      };
      return `<div class="hintro"><p>صفحه‌ی اصلی از این یازده بخش ساخته شده، به همین ترتیب از بالا به پایین. هر بخش نشان می‌دهد روی دسکتاپ، گوشی یا هر دو دیده می‌شود. با باز کردن هر بخش، جایش در پیش‌نمایش ${'<span class="d-only">کنار صفحه</span><span class="m-only">(دکمه‌ی «پیش‌نمایش» بالا)</span>'} نشان داده می‌شود. پیش‌نمایش بعد از «ذخیره» به‌روز می‌شود.</p></div>
<div class="blks">${HBLK.map(([k, t, w, why], i) => `<details class="blk" data-k="${k}"${open[k] ? ' open' : ''}${k === 'camp' ? ' id="camp"' : ''}><summary><span class="bn">${fa(i + 1)}</span><span class="bt"><b>${t}</b><small>${esc(SUM[k])}</small></span><span class="devs">${devChips(w)}</span>${I.down}</summary><div class="bb"><p class="why">${why}</p>${BODY[k]}</div></details>`).join('')}</div>`;
    },
    save: (d) => {
      if (d.camp.on && !d.camp.items.length) return { err: 'ردیف تخفیف قطعه‌ای ندارد؛ قطعه اضافه کنید یا خاموشش کنید.' };
      if (d.camp.on && !(d.camp.title || '').trim()) return { err: 'عنوان ردیف تخفیف را بنویسید.', f: 'camp.title' };
      if (!(+d.camp.pct >= 0 && +d.camp.pct <= 100)) return { err: 'درصد تخفیف باید بین ۰ تا ۱۰۰ باشد.', f: 'camp.pct' };
      if (d.slides.some((s) => s.on !== false && !(s.d || s.m))) return { err: 'هر اسلاید روشن دست‌کم یک عکس لازم دارد.' };
      if (!d.slides.some((s) => s.on !== false)) return { err: 'دست‌کم یک اسلاید باید روشن باشد.' };
      const camp = clone(d.camp); camp.end = partsISO(camp._end); camp.start = partsISO(camp._start); delete camp._end; delete camp._start; if (camp.on && Date.parse(camp.start) >= Date.parse(camp.end)) return { err: 'شروع تخفیف باید پیش از پایانش باشد.' }; camp.items = camp.items.map((x) => ({ id: +x.id, pct: x.pct === '' || x.pct == null ? '' : +x.pct }));
      cms.slides = d.slides.map((s) => Object.assign({}, s, { d: s.d || s.m, m: s.m || s.d })); cms.main = d.main; cms.trust = d.trust.map((t) => t.trim()).filter(Boolean); cms.sizeLink = !!d.sizeLink;
      db.camp = camp; Object.assign(db.lists, d.lists); db.settings.bo = d.bo; db.settings.works = Object.assign({}, d.works, { n: +d.works.n || 4, title: (d.works.title || '').trim() || SETTINGS_DEF.works.title }); db.settings.about = d.about;
      db.cols.forEach((c) => { c.feat = !!d._feat[c.slug]; });
      if (!persist()) return { err: 'ذخیره نشد.' };
      setTimeout(pvLoad, 60);
      return { msg: 'صفحه‌ی اصلی به‌روز شد.' };
    }
  });
  if (VIEWSTATE.focus === 'camp') { VIEWSTATE.focus = null; (VIEWSTATE.hopen = VIEWSTATE.hopen || {}).camp = true; paint(); setTimeout(() => { const c = $('#camp'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); pvShow('camp'); }, 400); }
};

/* ---------- banners: the picture and short text at the top of every store page ---------- */
const POSA = { top: 'center 15%', center: 'center 50%', bottom: 'center 85%' };
const banDef = (k) => CATDEF[k] || [CATIMG_DEF[k] || 'edit_life', 'center 50%', ''];
const banOf = (k) => Object.assign({ img: '', pos: '', txt: '' }, cms.cats[k] || {});
/* the same banner drawn small: desktop (text beside the picture) and phone (title over the picture) */
const banPrev = (k, img, pos, kick, title, txt) => {
  const d = banDef(k), src = IMG(img || d[0]), op = POSA[pos] || d[1], mop = POSA[pos] || d[3] || d[1], t = txt || d[2] || '';
  return `<div class="bprev"><figure><figcaption>${I.monitor}دسکتاپ</figcaption><div class="bpd"><div class="tx"><small>${esc(kick)}</small><b>${esc(title)}</b>${t ? `<p>${esc(t)}</p>` : ''}</div><div class="im"><img src="${src}" alt="" style="object-position:${op}"></div></div></figure><figure class="m"><figcaption>${I.mobile}گوشی</figcaption><div class="bpm"><img src="${src}" alt="" style="object-position:${mop}"><div class="tx"><small>${esc(kick)}</small><b>${esc(title)}</b></div></div>${t ? `<p class="bpm-p">${esc(t)}</p>` : ''}</figure></div>`;
};
const banFields = (pre, b, k) => `<div class="stack">${oneImg('عکس بنر', pre + '.img', b.img || banDef(k)[0], 'عکس افقی و باکیفیت، ترجیحاً روی مدل. روی گوشی همین عکس با عنوان روی آن نشان داده می‌شود.')}${fSeg('سوژه‌ی عکس کجاست؟', pre + '.pos', b.pos || '', [['', 'پیش‌فرض'], ['top', 'بالا'], ['center', 'وسط'], ['bottom', 'پایین']])}<small class="fh">اگر روی گوشی سر یا قطعه بریده شده، جای سوژه را عوض کنید.</small>${fTa('متن کوتاه بنر', pre + '.txt', b.txt, { rows: 2, max: 200, ph: banDef(k)[2] || 'یک یا دو جمله درباره‌ی این صفحه', hint: 'خالی بماند، متن پیش‌فرض نمایش داده می‌شود.' })}</div>`;
/* every banner in one place */
function banList() {
  const pageRows = BANPAGES.map(([k, n, h]) => ({ k, n, h, edit: '#ban-' + k, img: banOf(k).img || banDef(k)[0] }));
  const catRows = db.cats.map((c) => ({ k: c.slug, n: c.name, h: '#cat-' + c.slug, edit: '#ban-' + c.slug, img: banOf(c.slug).img || banDef(c.slug)[0] }));
  const colRows = db.cols.map((c) => ({ k: 'col', n: 'کالکشن ' + c.name, h: '#col-' + c.slug, edit: '#col-' + c.slug, img: c.img, note: 'در ویرایش کالکشن' }));
  const txtRows = db.pages.map((p) => ({ k: 'page-' + p.slug, n: p.title, h: '#page-' + p.slug, edit: '#ban-page-' + p.slug, img: banOf('page-' + p.slug).img || banDef('page-' + p.slug)[0] }));
  const postRows = db.posts.map((p) => ({ k: 'post', n: p.title, h: '#post-' + p.slug, edit: '#post-' + p.id, img: p.cover || 'edit_life', note: 'عکس اصلی مطلب' }));
  return [['صفحه‌های فروشگاه', pageRows], ['دسته‌ها', catRows], ['کالکشن‌ها', colRows], ['صفحه‌ها', txtRows], ['مطالب مجله', postRows]];
}
VIEWS.bans = () => {
  head('بنرها');
  show(`${noteBox('بالای هر صفحه‌ی فروشگاه یک بنر هست: عکس، عنوان صفحه و یک متن کوتاه. روی دسکتاپ متن کنار عکس است و روی گوشی عنوان روی عکس. هر بنر را از این‌جا عوض کنید.')}
${banList().filter(([, rows]) => rows.length).map(([g, rows]) => `<h2 class="gh">${g}</h2><div class="bgrid">${rows.map((r) => `<a class="bcard" href="${r.edit}"><span class="im"><img src="${IMG(r.img)}" alt="" loading="lazy"></span><span class="tx"><b>${esc(r.n)}</b><small>${r.note || 'ویرایش بنر'}</small></span></a>`).join('')}</div>`).join('')}`);
};
const banMeta = (k) => {
  const bp = BANPAGES.find((x) => x[0] === k); if (bp) return { n: bp[1], h: bp[2], list: bp[3], kick: k === 'offers' ? 'تخفیف اجرت' : k === 'blog' ? 'راهنمای خرید و نگهداری طلا' : k === 'work' ? 'ساخت سفارشی' : 'جواهرات', title: k === 'offers' ? db.camp.title : k === 'blog' ? 'مجله‌ی رستا' : k === 'shop' ? 'فروشگاه' : bp[1] };
  const c = db.cats.find((x) => x.slug === k); if (c) return { n: 'دسته‌ی ' + c.name, h: '#cat-' + k, kick: 'جواهرات', title: c.name, cat: 1 };
  if (k.startsWith('page-')) { const p = db.pages.find((x) => x.slug === k.slice(5)); if (p) return { n: 'صفحه‌ی ' + p.title, h: '#' + k, kick: 'گالری طلای رستا', title: p.title }; }
  return null;
};
VIEWS['ban-'] = (k) => {
  const m = banMeta(k); if (!m) { head('بنر', ['bans', 'بنرها']); show(empty('این بنر پیدا نشد.', '', '<a class="btn o" href="#bans">همه‌ی بنرها</a>')); return; }
  head('بنر ' + m.n, ['bans', 'بنرها'], `<a class="btn o sm" href="index.html${m.h}" target="_blank" rel="noopener">${I.eye}<span class="d-only">دیدن صفحه</span></a>`);
  editor({
    data: { b: banOf(k), ids: m.list ? clone(db.lists[m.list] || []) : [] },
    re: /^b\.pos$/,
    view: (d) => `<div class="grid2 wide-side"><div class="col">
${card('بنر', '', banFields('b', d.b, k))}
${m.list ? card('قطعه‌های این صفحه', m.list === 'fresh' || m.list === 'loved' ? 'همین فهرست در صفحه‌ی اصلی هم نشان داده می‌شود.' : '', pickList('ids', d.ids)) : ''}
${k === 'offers' ? noteBox('قطعه‌ها، درصد و زمان پایان تخفیف از «صفحه‌ی اصلی ← ردیف تخفیف» عوض می‌شوند. اگر متن بنر خالی بماند، زیرعنوان ردیف تخفیف نمایش داده می‌شود.') : ''}
${m.cat ? `<p class="small mute">نام، متن معرفی و پرسش‌های این دسته در <a href="#cat-${k}" style="text-decoration:underline">ویرایش دسته</a> است.</p>` : ''}
</div><div class="col">${card('پیش‌نمایش', 'همان‌طور که در فروشگاه دیده می‌شود.', `<div id="bprev">${banPrev(k, d.b.img, d.b.pos, m.kick, m.title, d.b.txt || (k === 'offers' ? db.camp.sub : ''))}</div>`)}</div></div>`,
    live: (d) => { const el = $('#bprev'); if (el) el.innerHTML = banPrev(k, d.b.img, d.b.pos, m.kick, m.title, d.b.txt || (k === 'offers' ? db.camp.sub : '')); },
    save: (d) => {
      cms.cats[k] = Object.assign({}, cms.cats[k] || {}, { img: d.b.img || '', pos: d.b.pos || '', txt: (d.b.txt || '').trim() });
      if (m.list) db.lists[m.list] = d.ids.map(Number);
      if (!persist()) return { err: 'ذخیره نشد.' };
      return { msg: 'بنر ذخیره شد و در فروشگاه نمایش داده می‌شود.' };
    }
  });
};

/* ---------- content: pages, blog, portfolio ---------- */
const SYSPAGES = ['about', 'faq', 'shipping', 'warranty', 'terms', 'privacy'].concat(Object.keys(SIZEPG));
const phWarn = (t) => { const n = placeholders(t).length; return n ? noteBox(`${fa(n)} جای خالی داخل [ ] مانده است؛ قبل از راه‌اندازی سایت، آن‌ها را با متن واقعی رستا عوض کنید.`, 1) : ''; };
VIEWS.pages = () => {
  head('صفحه‌ها', null, `<a class="btn sm" href="#page-new">${I.plus}صفحه‌ی تازه</a>`);
  const li = (p) => { const n = placeholders(p.body).length + (p.faq || []).reduce((a, f) => a + placeholders(f.a).length, 0); return `<a class="li" href="#page-${p.slug}"><span class="tx"><b>${esc(p.title)}</b><small class="ltr" style="text-align:right">/${esc(p.slug)}</small></span><span class="end">${n ? chip('st-warn', fa(n) + ' جای خالی') : chip('st-ok', 'کامل')}</span></a>`; };
  show(`<div class="list">${db.pages.filter((p) => !SIZEPG[p.slug]).map(li).join('')}</div>
<p class="small mute" style="margin-top:12px">پیوند این صفحه‌ها در پایین سایت و صفحه‌ی «حساب من» است.</p>
<h3 style="margin:28px 0 6px;font-size:15px">راهنمای سایز</h3><p class="small mute" style="margin-bottom:12px">چهار صفحه برای جست‌وجوهای «سایز انگشتر»، «سایز دستبند» و «سایز النگو». سایزیاب بالای هر صفحه است؛ جدول سایز و راهنمای تصویری خودکارند. عنوان، متن کوتاه بنر، پرسش‌ها و سئو از اینجا عوض می‌شوند.</p>
<div class="list">${Object.keys(SIZEPG).map((k) => db.pages.find((p) => p.slug === k)).filter(Boolean).map(li).join('')}</div>`);
};
VIEWS['page-'] = (slug) => {
  const isNew = slug === 'new', src = isNew ? null : db.pages.find((p) => p.slug === slug);
  if (!isNew && !src) { head('صفحه', ['pages', 'صفحه‌ها']); show(empty('این صفحه پیدا نشد.')); return; }
  const sys = src && SYSPAGES.includes(src.slug), szp = src && SIZEPG[src.slug];
  head(isNew ? 'صفحه‌ی تازه' : src.title, ['pages', 'صفحه‌ها'], isNew ? '' : `<a class="btn o sm" href="index.html#${szp ? '' : 'page-'}${slug}" target="_blank" rel="noopener">${I.eye}<span class="d-only">دیدن در سایت</span></a>`);
  editor({
    data: Object.assign({ slug: '', title: '', body: '', faq: [], seoTitle: '', seoDesc: '' }, src ? clone(src) : {}, { _b: banOf('page-' + (src ? src.slug : '')) }),
    re: /^_b\.pos$/,
    live: (d) => { const bp = $('#bprev'); if (bp) bp.innerHTML = banPrev('page-' + d.slug, d._b.img, d._b.pos, 'گالری طلای رستا', d.title || 'عنوان صفحه', d._b.txt); },
    view: (d) => `<div class="grid2"><div class="col">
${szp ? noteBox(szp === 'hub' ? 'این صفحه سه کارت به راهنمای سایز انگشتر، دستبند و النگو دارد و سایزهایی که مشتری روی دستگاهش ذخیره کرده است. متن صفحه (اختیاری) زیر کارت‌ها می‌آید.' : 'بالای این صفحه، زیر بنر، دکمه‌های سایزیاب است؛ بعد جدول سایز و راهنمای تصویری «درست / غلط» که خودکار ساخته می‌شوند. متن صفحه (اختیاری) بعد از آن‌ها می‌آید و پرسش‌ها تاشده‌اند تا صفحه خلوت بماند و گوگل باز هم همه را بخواند.') : ''}
${card('', '', `<div class="stack">${phWarn(d.body)}<div class="cols2">${fIn(szp ? 'عنوان (H1، روی بنر)' : 'عنوان', 'title', d.title)}${fIn('نشانی', 'slug', d.slug, { ltr: 1, attrs: sys ? 'readonly' : '', hint: sys ? 'نشانی صفحه‌های اصلی ثابت است.' : 'حروف کوچک انگلیسی.' })}</div>${fTa('متن صفحه', 'body', d.body, { md: 1, tall: !szp, rows: szp ? 4 : undefined, hint: szp ? 'اختیاری و کوتاه. زیر جدول و راهنمای تصویری می‌آید.' : '## عنوان، - فهرست، **پررنگ**، [متن](#bespoke) پیوند. یک خط خالی، پاراگراف تازه.' })}</div>`)}
${card('بنر بالای صفحه', szp ? 'روی دسکتاپ متن کنار عکس است و روی گوشی عنوان روی عکس. «متن بنر» همان یک جمله‌ی زیر عنوان است.' : 'روی دسکتاپ متن کنار عکس است و روی گوشی عنوان روی عکس.', `${banFields('_b', d._b, 'page-' + d.slug)}<div id="bprev" style="margin-top:14px">${banPrev('page-' + d.slug, d._b.img, d._b.pos, 'گالری طلای رستا', d.title || 'عنوان صفحه', d._b.txt)}</div>`)}
${card('پرسش‌های متداول', d.slug === 'faq' ? 'پرسش‌های اصلی این صفحه.' : 'اختیاری؛ زیر متن صفحه می‌آید.', faqEditor('faq', d.faq || []))}
</div><div class="col">
${card('سئو', '', `${fIn('عنوان در گوگل', 'seoTitle', d.seoTitle, { max: 60, min: 30, phc: 1, ph: (d.title || '…') + ' | گالری طلای رستا' })}<div style="margin-top:12px">${fTa('توضیح در گوگل', 'seoDesc', d.seoDesc, { max: 160, min: 70, rows: 4 })}</div>`)}
${isNew || sys ? '' : `<button class="btn bad sm" type="button" data-act="page-del" style="align-self:flex-start">${I.trash}حذف صفحه</button>`}
</div></div>`,
    save: (d) => {
      if (!d.title.trim()) return { err: 'عنوان را بنویسید.', f: 'title' };
      const ns = sys ? src.slug : (d.slug || '').trim().toLowerCase() || slugify(d.title);
      if (!latinSlug(ns)) return { err: 'نشانی فقط حروف کوچک انگلیسی، عدد و خط تیره.', f: 'slug' };
      if (db.pages.some((p) => p.slug === ns && p !== src)) return { err: 'این نشانی برای صفحه‌ی دیگری است.', f: 'slug' };
      const p = Object.assign(clone(d), { slug: ns, title: d.title.trim(), faq: (d.faq || []).filter((f) => f.q || f.a) }); delete p._b;
      cms.cats['page-' + ns] = { img: d._b.img || '', pos: d._b.pos || '', txt: (d._b.txt || '').trim() };
      if (src) db.pages[db.pages.indexOf(src)] = p; else db.pages.push(p);
      if (!persist()) return { err: 'ذخیره نشد.' };
      return src && src.slug === ns ? { msg: 'صفحه ذخیره شد.' } : { go: '#page-' + ns, msg: 'صفحه ذخیره شد.' };
    }
  });
};
ACT['page-del'] = async () => { if (!(await ask('حذف صفحه', 'این صفحه حذف می‌شود.', 'حذف', 1))) return; db.pages = db.pages.filter((p) => p.slug !== ED.data.slug); persist(); setDirty(false); ED = null; location.hash = '#pages'; };

/* blog */
VIEWS.blog = () => {
  head('مجله', null, `<a class="btn o sm" href="#ban-blog">${I.banner}<span class="d-only">بنر صفحه‌ی مجله</span></a><a class="btn sm" href="#post-new">${I.plus}مطلب تازه</a>`);
  show(`${noteBox('مطلب‌های آموزشی برای جست‌وجوهای پرسشی‌اند؛ مثل «انگشتر طلا چه عیاری بخرم» یا «نگهداری طلا». هر مطلب به دسته یا سفارش اختصاصی پیوند بدهد. پیوند «مجله» با اولین مطلب منتشرشده در سایت پیدا می‌شود.')}
<div style="margin-top:14px">${db.posts.length ? `<div class="list">${db.posts.map((p) => `<a class="li" href="#post-${p.id}">${thumb(IMG(p.cover))}<span class="tx"><b>${esc(p.title || 'بی‌عنوان')}</b><small>${p.at ? jdate(p.at, true) : ''}</small></span><span class="end">${chip(p.status === 'pub' ? 'st-pub' : 'st-draft', p.status === 'pub' ? 'منتشرشده' : 'پیش‌نویس')}</span></a>`).join('')}</div>` : empty('هنوز مطلبی ننوشته‌اید.', 'چند ایده: «راهنمای انتخاب سایز انگشتر»، «فرق طلای زرد، سفید و رز»، «قیمت طلا چطور حساب می‌شود».', `<a class="btn" href="#post-new">${I.plus}اولین مطلب</a>`)}</div>`);
};
VIEWS['post-'] = (id) => {
  const isNew = id === 'new', src = isNew ? null : db.posts.find((p) => p.id === id);
  if (!isNew && !src) { head('مطلب', ['blog', 'مجله']); show(empty('این مطلب پیدا نشد.')); return; }
  const pid = src ? src.id : uid();
  head(isNew ? 'مطلب تازه' : src.title || 'مطلب', ['blog', 'مجله'], src && src.status === 'pub' ? `<a class="btn o sm" href="index.html#post-${src.slug}" target="_blank" rel="noopener">${I.eye}<span class="d-only">دیدن در سایت</span></a>` : '');
  editor({
    data: Object.assign({ id: pid, slug: '', title: '', cover: '', coverAlt: '', pos: '', excerpt: '', body: '', status: 'draft', at: 0, seoTitle: '', seoDesc: '' }, src ? clone(src) : {}),
    re: /^pos$/,
    live: (d) => { const bp = $('#bprev'); if (bp) bp.innerHTML = banPrev('blog', d.cover || 'edit_life', d.pos, 'مجله‌ی رستا', d.title || 'عنوان مطلب', d.excerpt); },
    view: (d) => `<div class="grid2"><div class="col">
${card('', '', `<div class="stack">${fIn('عنوان', 'title', d.title, { max: 70, min: 20, ph: 'مثلاً: انگشتر طلا چه عیاری بخرم؟' })}${fTa('خلاصه', 'excerpt', d.excerpt, { rows: 2, max: 200, min: 60, hint: 'زیر عنوان در فهرست مجله می‌آید.' })}${fTa('متن', 'body', d.body, { md: 1, tall: 1 })}</div>`)}
</div><div class="col">
${card('انتشار', '', fSeg('', 'status', d.status, [['pub', 'منتشرشده'], ['draft', 'پیش‌نویس']]))}
${card('عکس اصلی (بنر مطلب)', 'بالای مطلب، مثل بنر بقیه‌ی صفحه‌ها.', `<div class="stack">${oneImg('', 'cover', d.cover)}${fSeg('سوژه‌ی عکس کجاست؟', 'pos', d.pos || '', [['', 'وسط'], ['top', 'بالا'], ['bottom', 'پایین']])}${fIn('توضیح عکس (برای گوگل)', 'coverAlt', d.coverAlt)}<div id="bprev">${banPrev('blog', d.cover || 'edit_life', d.pos, 'مجله‌ی رستا', d.title || 'عنوان مطلب', d.excerpt)}</div></div>`)}
${card('سئو', '', `<div class="stack">${fIn('نشانی', 'slug', d.slug, { ltr: 1, ph: slugify(d.title) || 'angoshtar-tala-che-ayari' })}${fIn('عنوان در گوگل', 'seoTitle', d.seoTitle, { max: 60, min: 30, phc: 1, ph: d.title })}${fTa('توضیح در گوگل', 'seoDesc', d.seoDesc, { max: 160, min: 70, rows: 3, phc: 1, ph: d.excerpt })}</div>`)}
${isNew ? '' : `<button class="btn bad sm" type="button" data-act="post-del" style="align-self:flex-start">${I.trash}حذف مطلب</button>`}
</div></div>`,
    save: (d) => {
      if (!d.title.trim()) return { err: 'عنوان را بنویسید.', f: 'title' };
      if (d.status === 'pub' && d.body.trim().length < 200) return { err: 'متن برای انتشار کوتاه است (کمتر از ۲۰۰ حرف).', f: 'body' };
      let ns = (d.slug || '').trim().toLowerCase() || slugify(d.title); if (!latinSlug(ns)) return { err: 'نشانی فقط حروف کوچک انگلیسی، عدد و خط تیره.', f: 'slug' };
      ns = uniqueSlug(ns, db.posts, { id: pid });
      const p = Object.assign(clone(d), { slug: ns, title: d.title.trim(), at: d.at || (d.status === 'pub' ? Date.now() : 0) });
      if (src && src.slug && src.slug !== ns && src.status === 'pub') db.seo.redirects.push({ from: '/blog/' + src.slug, to: '/blog/' + ns, at: Date.now() });
      const i = db.posts.findIndex((x) => x.id === pid); if (i >= 0) db.posts[i] = p; else db.posts.unshift(p);
      if (!persist()) return { err: 'ذخیره نشد.' };
      return isNew ? { go: '#post-' + pid, msg: 'مطلب ذخیره شد.' } : { msg: p.status === 'pub' ? 'مطلب منتشر شد.' : 'پیش‌نویس ذخیره شد.' };
    }
  });
};
ACT['post-del'] = async () => { if (!(await ask('حذف مطلب', 'این مطلب حذف می‌شود.', 'حذف', 1))) return; db.posts = db.posts.filter((p) => p.id !== ED.data.id); persist(); setDirty(false); ED = null; location.hash = '#blog'; };

/* portfolio */
VIEWS.works = () => {
  head('نمونه‌کارها', null, `<a class="btn o sm" href="#ban-work">${I.banner}<span class="d-only">بنر صفحه‌ی نمونه‌کارها</span></a><a class="btn sm" href="#work-new">${I.plus}نمونه‌کار تازه</a>`);
  show(`${noteBox('هر قطعه‌ی سفارشی تمام‌شده، با اجازه‌ی مشتری، یک صفحه می‌شود: عکس واقعی، وزن و داستان کوتاه. عنوان را همان‌طور بنویسید که مردم جست‌وجو می‌کنند؛ مثل «گردنبند فروهر طلا». از صفحه‌ی هر سفارش اختصاصی هم با یک دکمه ساخته می‌شود.')}
<div style="margin-top:14px">${db.works.length ? `<div class="list">${db.works.map((w) => `<a class="li" href="#work-${w.id}">${thumb(IMG((w.imgs[0] || {}).src))}<span class="tx"><b>${esc(w.title || 'بی‌عنوان')}</b><small>${w.w ? fw(w.w) + ' گرم، ' : ''}${w.reqId ? 'از درخواست ' + fa(w.reqId) : 'ثبت دستی'}</small></span><span class="end">${chip(w.status === 'pub' ? 'st-pub' : 'st-draft', w.status === 'pub' ? 'منتشرشده' : 'پیش‌نویس')}</span></a>`).join('')}</div>` : empty('هنوز نمونه‌کاری ثبت نشده است.', 'وقتی سفارش اختصاصی «آماده‌ی تحویل» شد، از صفحه‌ی همان سفارش «انتشار به‌عنوان نمونه‌کار» را بزنید.', `<a class="btn o" href="#work-new">${I.plus}ثبت دستی</a>`)}</div>`);
};
VIEWS['work-'] = (id) => {
  const isNew = id === 'new', src = isNew ? null : db.works.find((w) => w.id === id);
  if (!isNew && !src) { head('نمونه‌کار', ['works', 'نمونه‌کارها']); show(empty('این نمونه‌کار پیدا نشد.')); return; }
  const wid = src ? src.id : uid();
  head(isNew ? 'نمونه‌کار تازه' : src.title || 'نمونه‌کار', ['works', 'نمونه‌کارها'], src && src.status === 'pub' ? `<a class="btn o sm" href="index.html#work-${src.slug}" target="_blank" rel="noopener">${I.eye}<span class="d-only">دیدن در سایت</span></a>` : '');
  editor({
    data: Object.assign({ id: wid, slug: '', title: '', imgs: [], w: '', btype: '', story: '', reqId: '', permission: false, status: 'draft', at: Date.now(), seoTitle: '', seoDesc: '' }, src ? clone(src) : {}),
    view: (d) => `<div class="grid2"><div class="col">
${card('', '', `<div class="stack">${fIn('عنوان', 'title', d.title, { max: 60, min: 12, ph: 'مثلاً: پلاک طلا طرح هخامنشی', hint: 'نوع قطعه + طرح، همان‌طور که مردم جست‌وجو می‌کنند.' })}<div class="cols2">${fIn('وزن', 'w', d.w, { t: 'n', unit: 'گرم', im: 'decimal', opt: 1 })}${fSel('نوع قطعه', 'btype', d.btype, [['', '—']].concat(BTYPES.map((t) => [t, t])))}</div>${fTa('داستان قطعه', 'story', d.story, { md: 1, rows: 7, hint: 'مشتری چه می‌خواست، طرح چطور شکل گرفت، چه ریزه‌کاری‌ای دارد. چند جمله‌ی واقعی کافی است.' })}</div>`)}
${card('عکس‌ها', 'عکس واقعی قطعه‌ی ساخته‌شده.', imgsEditor('imgs', d.imgs))}
</div><div class="col">
${card('انتشار', '', `<div class="stack"><label class="chk"><input type="checkbox" data-f="permission" data-t="b"${d.permission ? ' checked' : ''}><span>مشتری اجازه‌ی انتشار داده است</span></label>${fSeg('', 'status', d.status, [['pub', 'منتشرشده'], ['draft', 'پیش‌نویس']])}${d.reqId ? `<a class="btn g sm" href="#req-${d.reqId}">${I.pen}درخواست ${fa(d.reqId)}</a>` : ''}</div>`)}
${card('سئو', '', `<div class="stack">${fIn('نشانی', 'slug', d.slug, { ltr: 1, ph: slugify(d.title) || 'pelak-tala-hakhamaneshi' })}${fIn('عنوان در گوگل', 'seoTitle', d.seoTitle, { max: 60, min: 30, phc: 1, ph: (d.title || '…') + ' | ساخت سفارشی رستا' })}${fTa('توضیح در گوگل', 'seoDesc', d.seoDesc, { max: 160, min: 70, rows: 3 })}</div>`)}
${isNew ? '' : `<button class="btn bad sm" type="button" data-act="work-del" style="align-self:flex-start">${I.trash}حذف نمونه‌کار</button>`}
</div></div>`,
    save: (d) => {
      if (!d.title.trim()) return { err: 'عنوان را بنویسید.', f: 'title' };
      if (d.status === 'pub' && !d.permission) return { err: 'بدون اجازه‌ی مشتری نمی‌شود منتشر کرد. تیک اجازه را بزنید یا پیش‌نویس نگه دارید.' };
      if (d.status === 'pub' && !d.imgs.length) return { err: 'برای انتشار دست‌کم یک عکس لازم است.' };
      let ns = (d.slug || '').trim().toLowerCase() || slugify(d.title); if (!latinSlug(ns)) return { err: 'نشانی فقط حروف کوچک انگلیسی، عدد و خط تیره.', f: 'slug' };
      ns = uniqueSlug(ns, db.works, { id: wid });
      const w = Object.assign(clone(d), { slug: ns, title: d.title.trim() });
      const i = db.works.findIndex((x) => x.id === wid); if (i >= 0) db.works[i] = w; else db.works.unshift(w);
      if (!persist()) return { err: 'ذخیره نشد.' };
      return isNew ? { go: '#work-' + wid, msg: 'نمونه‌کار ذخیره شد.' } : { msg: w.status === 'pub' ? 'نمونه‌کار منتشر شد.' : 'پیش‌نویس ذخیره شد.' };
    }
  });
};
ACT['work-del'] = async () => { if (!(await ask('حذف نمونه‌کار', 'این نمونه‌کار حذف می‌شود.', 'حذف', 1))) return; db.works = db.works.filter((w) => w.id !== ED.data.id); persist(); setDirty(false); ED = null; location.hash = '#works'; };

/* ---------- SEO centre ---------- */
const STATIC_ROUTES = ['home', 'shop', 'all', 'search', 'bespoke', 'offers', 'gifts-list', 'wedding', 'new-list', 'loved-list', 'best-list', 'sizer', 'visit', 'orders', 'blog', 'work', 'bag', 'wish', 'account'].concat(Object.keys(SIZEPG));
const linkOk = (h) => { h = h.replace(/^#/, ''); return STATIC_ROUTES.includes(h) || (h.startsWith('p-') && !!prod(h.slice(2))) || (h.startsWith('cat-') && db.cats.some((c) => c.slug === h.slice(4))) || (h.startsWith('col-') && db.cols.some((c) => c.slug === h.slice(4))) || (h.startsWith('page-') && db.pages.some((p) => p.slug === h.slice(5))) || (h.startsWith('post-') && db.posts.some((p) => p.slug === h.slice(5) && p.status === 'pub')) || (h.startsWith('work-') && db.works.some((w) => w.slug === h.slice(5) && w.status === 'pub')); };
const brokenLinks = (t) => (String(t || '').match(/\]\((#[^)\s]+)\)/g) || []).map((m) => m.slice(2, -1)).filter((h) => !linkOk(h));
function ldP(p) {
  const x = priceOfDraft(p), site = 'https://' + String(db.settings.domain || 'rastagold.ir').replace(/^https?:\/\//, '');
  return { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.desc || pSeo(p).desc, sku: 'RASTA-' + p.id, image: (p.imgs || []).filter((i) => !/^m:|^data:/.test(i.src)).map((i) => site + '/' + IMG(i.src)), brand: { '@type': 'Brand', name: db.settings.name }, category: catName(p.cat), weight: { '@type': 'QuantitativeValue', value: +varsOf(p)[0].w, unitCode: 'GRM' }, offers: { '@type': 'Offer', url: `${site}/product/${p.id}/${p.slug}`, priceCurrency: 'IRR', price: x.total * 10, priceValidUntil: todayISO(), availability: 'https://schema.org/' + (AVAIL[p.stock] || 'InStock'), seller: { '@type': 'Organization', name: db.settings.name } } };
}
function sitemap() {
  const site = 'https://' + String(db.settings.domain || 'rastagold.ir').replace(/^https?:\/\//, ''), d = todayISO(), u = (p, f = 'weekly') => `  <url><loc>${site}${p}</loc><lastmod>${d}</lastmod><changefreq>${f}</changefreq></url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[u('/', 'daily'), u('/bespoke', 'monthly')].concat(db.cats.map((c) => u('/' + c.slug, 'daily')), db.cols.filter((c) => c.status !== 'draft').map((c) => u('/collection/' + c.slug)), db.products.filter((p) => p.status !== 'draft').map((p) => u(`/product/${p.id}/${p.slug}`, 'daily')), db.pages.map((p) => u('/' + p.slug, 'monthly')), db.posts.filter((p) => p.status === 'pub').map((p) => u('/blog/' + p.slug, 'monthly')), db.works.filter((w) => w.status === 'pub').map((w) => u('/work/' + w.slug, 'monthly'))).join('\n')}\n</urlset>`;
}
const TOKENS_P = ['{نام}', '{وزن}', '{عیار}', '{دسته}'], TOKENS_C = ['{دسته}', '{تاریخ}', '{تعداد}'];
let lastTpl = null;
document.addEventListener('focusin', (e) => { if (e.target.dataset && /^seo\.(t|d)(Product|Category)$/.test(e.target.dataset.f || '')) lastTpl = e.target.dataset.f; });
ACT.tok = (b) => { const f = b.dataset.for, el = pageEl().querySelector(`[data-f="${lastTpl && lastTpl.endsWith(f) ? lastTpl : 'seo.t' + f}"]`); if (!el) return; const s = el.selectionStart ?? el.value.length; el.value = el.value.slice(0, s) + b.dataset.t + el.value.slice(el.selectionEnd ?? s); el.focus(); el.setSelectionRange(s + b.dataset.t.length, s + b.dataset.t.length); el.dispatchEvent(new Event('input', { bubbles: true })); };
/* ---------- SEO: a guided checklist. Each step is worth points; together they make the store score ---------- */
const firstMissAlt = (p) => Math.max(0, (p.imgs || []).findIndex((x) => (x.alt || '').trim().length < 8));
function seoSteps() {
  const pub = db.products.filter((p) => p.status !== 'draft'), k = db.settings.contact, out = [];
  const step = (o) => { o.done = Math.min(o.done, o.total); o.got = o.total ? Math.round((o.pts * o.done) / o.total) : o.pts; out.push(o); };
  const trustMiss = [['contact.tel', 'تلفن گالری', k.tel], ['contact.address', 'نشانی گالری', k.address], ['contact.enamad', 'نماد اعتماد (اینماد)', k.enamad]].filter((x) => !x[2]);
  step({ id: 'trust', pts: 10, t: 'اطلاعات اعتماد فروشگاه', why: 'گوگل و مشتری به فروشگاهی اعتماد می‌کنند که تلفن، نشانی و نماد اعتماد دارد. این اطلاعات در صفحه‌ی گالری و داده‌ای که گوگل از فروشگاه نشان می‌دهد می‌آید.', unit: 'مورد', done: 3 - trustMiss.length, total: 3, todo: trustMiss.map((x) => ({ h: '#settings', f: x[0], n: x[1] })) });
  const pg = db.pages.map((p) => ({ p, n: placeholders(p.body).length + (p.faq || []).reduce((a, f) => a + placeholders(f.a).length, 0) }));
  step({ id: 'pages', pts: 15, t: 'متن صفحه‌های اصلی', why: 'صفحه‌هایی مثل «ارسال و بازگشت»، «ضمانت» و «داستان رستا» جاهای خالی داخل [ ] دارند. صفحه‌ی ناقص اعتماد را کم می‌کند و گوگل آن را کم‌ارزش می‌داند.', unit: 'صفحه', done: pg.filter((x) => !x.n).length, total: pg.length, todo: pg.filter((x) => x.n).map((x) => ({ h: '#page-' + x.p.slug, f: 'body', n: x.p.title })) });
  const pd = pub.filter((p) => (p.desc || '').trim().length < 120);
  step({ id: 'desc', pts: 25, t: 'توضیح محصولات', why: 'بیشترین امتیاز اینجاست. گوگل صفحه‌ای را بالا می‌آورد که درباره‌ی محصول حرفی برای گفتن دارد. برای هر محصول دو سه جمله بنویسید: جنس، طرح، اندازه، حس و کاربرد.', unit: 'محصول', done: pub.length - pd.length, total: pub.length, todo: pd.map((p) => ({ h: '#p-' + p.id, f: 'desc', n: p.name })) });
  const pa = pub.filter((p) => !(p.imgs || []).length || p.imgs.some((x) => (x.alt || '').trim().length < 8));
  step({ id: 'alt', pts: 15, t: 'توضیح عکس‌ها', why: 'گوگل عکس را نمی‌بیند؛ از توضیح زیر هر عکس می‌فهمد چیست. با توضیح خوب در جست‌وجوی تصویری گوگل هم پیدا می‌شوید.', unit: 'محصول', done: pub.length - pa.length, total: pub.length, todo: pa.map((p) => ({ h: '#p-' + p.id, f: `imgs.${firstMissAlt(p)}.alt`, n: p.name })) });
  const cc = db.cats.filter((c) => (c.content || '').length < 300 || (c.faq || []).filter((f) => f.q && f.a).length < 2);
  step({ id: 'cats', pts: 15, t: 'متن و پرسش‌های دسته‌ها', why: 'صفحه‌ی هر دسته (مثل «انگشتر طلا») مهم‌ترین صفحه برای جست‌وجوهای پرتکرار است. زیر محصولات، یک متن راهنما و دست‌کم دو پرسش متداول بنویسید؛ دکمه‌ی «پیشنهاد ساختار» اسکلتش را می‌سازد.', unit: 'دسته', done: db.cats.length - cc.length, total: db.cats.length, todo: cc.map((c) => ({ h: '#cat-' + c.slug, f: (c.content || '').length < 300 ? 'content' : 'faq.0.q', n: c.name })) });
  const w = db.works.filter((x) => x.status === 'pub').length, b = db.posts.filter((x) => x.status === 'pub').length;
  step({ id: 'content', pts: 10, t: 'نمونه‌کار و مجله', why: 'هر نمونه‌کار واقعی (با اجازه‌ی مشتری) و هر مطلب آموزشی یک صفحه‌ی تازه است که در گوگل پیدا می‌شود. برای شروع: ۳ نمونه‌کار و ۲ مطلب.', unit: 'صفحه', done: Math.min(w, 3) + Math.min(b, 2), total: 5, todo: (w < 3 ? [{ h: '#works', n: 'نمونه‌کار تازه', go: 1 }] : []).concat(b < 2 ? [{ h: '#post-new', n: 'مطلب تازه برای مجله', go: 1 }] : []) });
  const tech = seoTech();
  step({ id: 'tech', pts: 10, t: 'خطاهای فنی', why: 'این‌ها را سیستم خودکار پیدا می‌کند: عنوان تکراری، پیوند خراب، نمونه‌کار بدون اجازه، عنوان خیلی کوتاه یا بلند. معمولاً با یک ویرایش کوچک درست می‌شوند.', unit: 'مورد', done: Math.max(0, 6 - tech.length), total: 6, todo: tech });
  return out;
}
function seoTech() {
  const out = [], titles = new Map(), note = (t, n, h) => { if (!titles.has(t)) titles.set(t, []); titles.get(t).push([n, h]); };
  db.products.filter((p) => p.status !== 'draft').forEach((p) => { const s = pSeo(p); note(s.title, p.name, '#p-' + p.id); if (s.title.length > 65 || s.title.length < 25) out.push({ h: '#p-' + p.id, f: 'seoTitle', n: `«${p.name}»: عنوان گوگل ${s.title.length > 65 ? 'بلند' : 'کوتاه'} است` }); });
  db.cats.forEach((c) => { note(cSeo(c).title, 'دسته‌ی ' + c.name, '#cat-' + c.slug); brokenLinks(c.content).forEach((x) => out.push({ h: '#cat-' + c.slug, f: 'content', n: `پیوند خراب در دسته‌ی ${c.name}: ${x}` })); });
  db.pages.forEach((p) => brokenLinks(p.body).forEach((x) => out.push({ h: '#page-' + p.slug, f: 'body', n: `پیوند خراب در صفحه‌ی ${p.title}: ${x}` })));
  db.posts.filter((p) => p.status === 'pub').forEach((p) => brokenLinks(p.body).forEach((x) => out.push({ h: '#post-' + p.id, f: 'body', n: `پیوند خراب در مطلب ${p.title}` })));
  db.works.filter((w) => w.status === 'pub' && !w.permission).forEach((w) => out.push({ h: '#work-' + w.id, f: 'permission', n: `نمونه‌کار «${w.title}» اجازه‌ی مشتری ندارد` }));
  titles.forEach((l, t) => { if (l.length > 1) out.push({ h: l[1][1], f: 'seoTitle', n: `عنوان تکراری: ${l.map((x) => x[0]).join(' و ')}` }); });
  if (!/Disallow:\s*\/\*\?\*/.test(db.seo.robots)) out.push({ h: '#seo', n: 'خط Disallow: /*?* از robots.txt حذف شده است', adv: 1 });
  return out;
}
function seoIssues() { return seoSteps().flatMap((s) => s.todo.filter((x) => !x.go).map((x) => ({ lv: ['trust', 'pages', 'tech'].includes(s.id) ? 'e' : 'w', t: x.n, s: s.t, h: x.h }))); }
function seoScoreAll() { return seoSteps().reduce((a, s) => a + s.got, 0); }

/* fix-one-by-one: walks through a step's items and focuses the field to fill */
function startFix(id) {
  const s = seoSteps().find((x) => x.id === id); if (!s) return;
  const items = s.todo.filter((x) => !x.go && !x.adv); if (!items.length) { const g = s.todo[0]; if (g) location.hash = g.h; return; }
  VIEWSTATE.fix = { t: s.t, items, i: 0 }; location.hash = items[0].h; if (location.hash === items[0].h) route();
}
function fixBar() {
  const bar = $('#fixbar'), F = VIEWSTATE.fix, it = F && F.items[F.i];
  if (!F || !it || ('#' + H) !== it.h) { bar.hidden = true; return; }
  bar.hidden = false;
  bar.innerHTML = `<span class="fx-t"><b>${esc(F.t)}</b><span>${fa(F.i + 1)} از ${fa(F.items.length)}: ${esc(it.n)}</span></span><span class="grow"></span><button class="btn g sm" type="button" data-act="fix-go" data-d="-1"${F.i ? '' : ' disabled'}>قبلی</button><button class="btn sm" type="button" data-act="fix-go" data-d="1">${F.i < F.items.length - 1 ? 'بعدی' : 'تمام'}</button><button class="ib" type="button" data-act="fix-end" aria-label="پایان رفع یکی‌یکی">${I.x}</button>`;
  if (it.f) setTimeout(() => { const el = pageEl().querySelector(`[data-f="${it.f}"]`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true }); el.closest('.f, .imgc, .chk, .card')?.classList.add('fx-hl'); } }, 80);
}
ACT['fix-start'] = (b) => startFix(b.dataset.id);
ACT['fix-go'] = (b) => {
  const F = VIEWSTATE.fix; if (!F) return; const j = F.i + +b.dataset.d;
  if (j >= F.items.length) { VIEWSTATE.fix = null; $('#fixbar').hidden = true; toast('همه‌ی موارد این قدم را دیدید. امتیاز تازه را در صفحه‌ی سئو ببینید.'); location.hash = '#seo'; return; }
  F.i = Math.max(0, j); location.hash = F.items[F.i].h;
};
ACT['fix-end'] = () => { VIEWSTATE.fix = null; $('#fixbar').hidden = true; };
ACT['seo-tab'] = (b) => { VIEWSTATE.seoTab = b.dataset.k; paint(true); };

VIEWS.seo = () => {
  head('سئو (دیده شدن در گوگل)');
  editor({
    data: { seo: clone(db.seo), $ld: (db.products.find((p) => p.status !== 'draft') || {}).id },
    re: /^\$ld$/,
    view: (d) => {
      const steps = seoSteps(), sc = steps.reduce((a, s) => a + s.got, 0), next = steps.filter((s) => s.got < s.pts).sort((a, b) => (b.pts - b.got) - (a.pts - a.got))[0];
      const col = sc >= 85 ? 'var(--ok)' : sc >= 60 ? '#D99A2B' : 'var(--bad)';
      const stepsHTML = steps.map((s, i) => { const ok = s.got >= s.pts, pct = s.total ? Math.round((s.done / s.total) * 100) : 100, list = s.todo.filter((x) => !x.adv); return `<section class="step${ok ? ' ok' : ''}" aria-labelledby="st-${s.id}"><span class="sn" aria-hidden="true">${ok ? I.check : fa(i + 1)}</span><div class="sb">
<div class="sh"><h3 id="st-${s.id}">${s.t}</h3><span class="pts">${fa(s.got)} از ${fa(s.pts)} امتیاز</span></div>
<p>${s.why}</p>
<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${s.t}"><i style="width:${pct}%"></i></div><small class="mute">${fa(s.done)} از ${fa(s.total)} ${s.unit} کامل است</small>
${ok ? '' : `<div class="row" style="margin-top:10px">${list.some((x) => !x.go) ? `<button class="btn sm" type="button" data-act="fix-start" data-id="${s.id}">${list.filter((x) => !x.go).length > 1 ? 'شروع، یکی‌یکی' : 'درست کردن'}</button>` : list.map((x) => `<a class="btn sm" href="${x.h}">${esc(x.n)}</a>`).join('')}${list.filter((x) => !x.go).length > 1 ? `<details class="todo-l"><summary>دیدن فهرست (${fa(list.filter((x) => !x.go).length)})</summary><div class="todo">${list.filter((x) => !x.go).map((x) => `<a href="${x.h}"><span class="tx"><b>${esc(x.n)}</b></span>${I.left}</a>`).join('')}</div></details>` : ''}</div>`}
</div></section>`; }).join('');
      const sp = db.products.find((p) => p.status !== 'draft') || db.products[0] || { name: 'انگشتر نمونه', w: 4, cat: '' }, sc0 = db.cats[0] || { name: 'انگشتر', slug: '' };
      const prevP = (t) => fillT(t, { 'نام': sp.name, 'وزن': fw(sp.w || 0), 'عیار': fa(varsOf(sp)[0].k), 'دسته': catName(sp.cat), 'دامنه': db.settings.domain }), prevC = (t) => fillT(t, { 'دسته': sc0.name, 'تاریخ': jdate(Date.now()), 'تعداد': fa(db.products.filter((p) => p.cat === sc0.slug).length), 'دامنه': db.settings.domain });
      const tab = VIEWSTATE.seoTab || 'tpl', tabs = [['tpl', 'قالب عنوان‌ها'], ['redir', 'انتقال نشانی‌ها'], ['robots', 'robots و نقشه‌ی سایت'], ['ld', 'داده‌ی ساختاریافته']];
      let adv = '';
      if (tab === 'tpl') adv = `<p class="small mute" style="margin-bottom:12px">وقتی عنوان یا توضیح گوگلِ یک محصول یا دسته خالی بماند، از این قالب ساخته می‌شود. لازم نیست دست بزنید؛ اگر خواستید، روی برچسب‌ها بزنید تا در جای مکان‌نما بنشینند.</p><div class="cols2">${card('محصول', '', `<div class="stack"><div class="tok">${TOKENS_P.map((t) => `<button type="button" data-act="tok" data-for="Product" data-t="${t}">${t}</button>`).join('')}</div>${fIn('عنوان', 'seo.tProduct', d.seo.tProduct)}${fTa('توضیح', 'seo.dProduct', d.seo.dProduct, { rows: 3 })}<div id="tp-p">${snippet(db.settings.domain + ' › product', prevP(d.seo.tProduct), prevP(d.seo.dProduct))}</div></div>`)}${card('دسته', 'تاریخ امروز در عنوان، برای جست‌وجوهای «قیمت امروز».', `<div class="stack"><div class="tok">${TOKENS_C.map((t) => `<button type="button" data-act="tok" data-for="Category" data-t="${t}">${t}</button>`).join('')}</div>${fIn('عنوان', 'seo.tCategory', d.seo.tCategory)}${fTa('توضیح', 'seo.dCategory', d.seo.dCategory, { rows: 3 })}<div id="tp-c">${snippet(db.settings.domain + ' › ' + sc0.slug, prevC(d.seo.tCategory), prevC(d.seo.dCategory))}</div></div>`)}</div>`;
      else if (tab === 'redir') adv = `<p class="small mute" style="margin-bottom:12px">وقتی نشانی یک محصول، دسته یا مطلب عوض می‌شود، نشانی قدیمی خودکار اینجا ثبت می‌شود تا کسی که از گوگل یا پیوند قدیمی می‌آید به صفحه‌ی درست برسد (انتقال ۳۰۱). معمولاً لازم نیست کاری کنید.</p><div class="rows">${d.seo.redirects.map((r, i) => `<div class="rw"><div class="hd"><b>${fa(i + 1)}</b><button class="ib" type="button" data-act="row-rm" data-path="seo.redirects" data-i="${i}" aria-label="حذف">${I.trash}</button></div><div class="cols2">${fIn('از', `seo.redirects.${i}.from`, r.from, { ltr: 1, ph: '/old-address' })}${fIn('به', `seo.redirects.${i}.to`, r.to, { ltr: 1, ph: '/new-address' })}</div></div>`).join('') || '<p class="mute small">هنوز انتقالی ثبت نشده است.</p>'}<button class="btn o sm" type="button" data-act="row-add" data-path="seo.redirects" data-tpl='{"from":"","to":""}' style="align-self:flex-start">${I.plus}افزودن انتقال</button></div>`;
      else if (tab === 'robots') adv = `<p class="small mute" style="margin-bottom:12px">robots.txt به ربات گوگل می‌گوید کدام صفحه‌ها را نخواند (مثلاً صفحه‌های فیلتر). نقشه‌ی سایت فهرست همه‌ی صفحه‌هاست تا گوگل زودتر پیدایشان کند. هر دو خودکارند.</p><div class="cols2">${card('robots.txt', '', `${fTa('', 'seo.robots', d.seo.robots, { rows: 7 })}<pre class="code" style="margin-top:10px">${esc(fillT(d.seo.robots, { 'دامنه': db.settings.domain }))}</pre>`)}${card('sitemap.xml', 'از همه‌ی صفحه‌های منتشرشده.', `<pre class="code">${esc(sitemap())}</pre><button class="btn o sm" type="button" data-act="copy" data-copy="${esc(sitemap())}" style="margin-top:10px">${I.copy}کپی</button>`)}</div>`;
      else { const p = prod(d.$ld) || sp, j = p.id ? JSON.stringify(ldP(p), null, 2) : '{}'; adv = `<p class="small mute" style="margin-bottom:12px">با این داده، گوگل می‌تواند قیمت، موجودی و عکس محصول را مستقیم در نتایج نشان دهد. خودکار ساخته می‌شود.</p><div style="max-width:360px;margin-bottom:12px">${fSel('محصول', '$ld', p.id, db.products.filter((x) => x.status !== 'draft').map((x) => [x.id, x.name]), { t: 'n' })}</div><ul class="checks" style="margin-bottom:12px"><li class="y">${I.check}<span>واحد پول IRR و قیمت به ریال (${tmn(priceOfDraft(p).total * 10)} ریال)</span></li><li class="y">${I.check}<span>اعتبار قیمت تا پایان امروز، چون نرخ طلا روزانه عوض می‌شود</span></li><li class="y">${I.check}<span>اجرت در این داده نیست</span></li></ul><pre class="code">${esc(j)}</pre><a class="btn o sm" href="https://search.google.com/test/rich-results" target="_blank" rel="noopener" style="margin-top:10px">${I.ext}آزمون نتایج غنی گوگل</a>`; }
      return `<div class="seohead card"><span class="ring big" style="--v:${sc};--c:${col}"><b>${fa(sc)}</b></span><div><h2>امتیاز سئوی فروشگاه: ${fa(sc)} از ۱۰۰</h2><p>یعنی صفحه‌های فروشگاه چقدر برای دیده شدن در جست‌وجوی گوگل آماده‌اند. هر قدم پایین چند امتیاز دارد؛ با تمام کردن هر قدم، امتیاز بالا می‌رود.</p>${next ? `<p class="nexts">بیشترین امتیاز باقی‌مانده: <b>${next.t}</b> (${fa(next.pts - next.got)} امتیاز) <button class="btn sm" type="button" data-act="fix-start" data-id="${next.id}">شروع</button></p>` : '<p class="nexts"><b>همه‌ی قدم‌ها کامل است.</b></p>'}</div></div>
<div class="steps">${stepsHTML}</div>
${card('کارهای همیشگی', 'سئو یک‌باره نیست؛ این عادت‌ها امتیاز را بالا نگه می‌دارند.', `<ul class="checks"><li class="y">${I.check}<span>هر محصول تازه: نام دقیق (نوع قطعه + ویژگی)، دو عکس با توضیح، و دو سه جمله توضیح.</span></li><li class="y">${I.check}<span>هر سفارش اختصاصی تمام‌شده: اگر مشتری اجازه داد، از صفحه‌ی همان سفارش «انتشار به‌عنوان نمونه‌کار».</span></li><li class="y">${I.check}<span>هر ماه یک مطلب کوتاه برای مجله؛ پرسش‌هایی که مشتری‌ها تلفنی می‌پرسند بهترین موضوع‌اند.</span></li><li class="y">${I.check}<span>نشانی صفحه‌ها را بی‌دلیل عوض نکنید.</span></li></ul>`)}
<details class="adv card"${VIEWSTATE.openAdv ? ' open' : ''}><summary><span><b>تنظیمات پیشرفته</b><small>قالب عنوان‌ها، انتقال نشانی‌ها، robots، داده‌ی ساختاریافته. همه خودکارند و معمولاً لازم نیست دست بزنید.</small></span>${I.down}</summary>
<div class="tabs" role="tablist" style="margin-top:14px">${tabs.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-act="seo-tab" data-k="${k}">${n}</button>`).join('')}</div>${adv}</details>`;
    },
    live: (d) => {
      const sp = db.products.find((p) => p.status !== 'draft') || db.products[0], sc0 = db.cats[0]; if (!sp || !sc0) return;
      const mp = { 'نام': sp.name, 'وزن': fw(sp.w), 'عیار': fa(varsOf(sp)[0].k), 'دسته': catName(sp.cat) }, mc = { 'دسته': sc0.name, 'تاریخ': jdate(Date.now()), 'تعداد': fa(3) };
      const a = $('#tp-p'), b = $('#tp-c');
      if (a) a.innerHTML = snippet(db.settings.domain + ' › product', fillT(d.seo.tProduct, mp), fillT(d.seo.dProduct, mp));
      if (b) b.innerHTML = snippet(db.settings.domain + ' › ' + sc0.slug, fillT(d.seo.tCategory, mc), fillT(d.seo.dCategory, mc));
    },
    save: (d) => {
      if (!d.seo.tProduct.includes('{نام}')) return { err: 'قالب عنوان محصول باید {نام} داشته باشد.', f: 'seo.tProduct' };
      if (/\{اجرت\}/.test(d.seo.tProduct + d.seo.dProduct)) return { err: 'اجرت نباید به مشتری نشان داده شود؛ {اجرت} را از قالب بردارید.', f: 'seo.dProduct' };
      d.seo.redirects = d.seo.redirects.filter((r) => r.from && r.to);
      db.seo = clone(d.seo); if (!persist()) return { err: 'ذخیره نشد.' };
      return { msg: 'تنظیمات سئو ذخیره شد.' };
    }
  });
};
document.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('details.adv')) VIEWSTATE.openAdv = e.target.open; }, true);

/* ---------- live gold rate from a price web service ----------
   In the final store a server job does this every few minutes and keeps the key secret;
   in this demo the open panel fetches it and saves it for the store. */
const RATE_PRESETS = {
  brsapi: { n: 'BrsApi', sub: 'رایگان تا ۱۵۰۰ درخواست در روز، با کلید رایگان', url: 'https://api.brsapi.ir/Market/Gold_Currency.php?key={کلید}', hdr: '', path: 'gold[symbol=IR_GOLD_18K].price', unit: 'toman' },
  tala: { n: 'tala.ir', sub: 'سرویس تجاری؛ کلید در هدر x-api-key', url: 'https://api.tala.ir/v1/rates', hdr: 'x-api-key', path: 'rates[key=gold18].value', unit: 'rial' },
  custom: { n: 'سرویس دیگر', sub: 'نشانی و مسیر عدد را خودتان وارد کنید', url: '', hdr: '', path: '', unit: 'toman' }
};
/* path like  data.items[0].price  or  gold[symbol=IR_GOLD_18K].price */
function pickPath(o, path) {
  const re = /([^.[\]]+)|\[(\d+)\]|\[([^=\]]+)=([^\]]+)\]/g; let m, cur = o;
  while ((m = re.exec(path)) && cur != null) {
    if (m[1] != null) cur = cur[m[1]];
    else if (m[2] != null) cur = cur[+m[2]];
    else { const k = m[3].trim(), v = m[4].trim(); cur = Array.isArray(cur) ? cur.find((x) => x && String(x[k]) === v) : undefined; }
  }
  return cur;
}
async function fetchRate(src) {
  if (!src.url) throw new Error('نشانی وب‌سرویس خالی است.');
  const url = src.url.replace('{کلید}', encodeURIComponent(src.key || '')), headers = {};
  if (src.hdr && src.key) headers[src.hdr] = src.key;
  let r;
  try { r = await fetch(url, { headers, cache: 'no-store' }); } catch (e) { throw new Error('به وب‌سرویس وصل نشد. اینترنت، نشانی، یا اجازه‌ی دسترسی مرورگر (CORS) را بررسی کنید.'); }
  if (r.status === 401 || r.status === 403) throw new Error('کلید وب‌سرویس پذیرفته نشد (' + r.status + ').');
  if (r.status === 429) throw new Error('سقف درخواست‌های این کلید پر شده است (429). فاصله‌ی به‌روزرسانی را بیشتر کنید.');
  if (!r.ok) throw new Error('وب‌سرویس خطا داد (' + r.status + ').');
  const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch (e) { throw Object.assign(new Error('پاسخ وب‌سرویس JSON نیست.'), { raw: txt.slice(0, 400) }); }
  const v = pickPath(j, src.path || ''); let n = numT(v);
  if (!n) throw Object.assign(new Error('عدد نرخ در این مسیر پیدا نشد: ' + (src.path || '—')), { raw: txt.slice(0, 600) });
  if (src.unit === 'rial') n /= 10;
  n = Math.round(n + (+src.adj || 0));
  if (n < 1e6 || n > 2e9) throw Object.assign(new Error(`عدد ${tmn(n)} تومان برای هر گرم طلای ۱۸ عیار منطقی نیست. واحد (تومان یا ریال) یا مسیر را بررسی کنید.`), { raw: txt.slice(0, 600) });
  return { rate: n, raw: txt.slice(0, 600) };
}
const hm = () => fa(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()));
const sameDay = (a, b) => { const x = jparts(new Date(a)), y = jparts(new Date(b)); return x && y && x.join() === y.join(); };
/* store a new rate: yesterday's rate moves along when the day changes; a big jump waits for a human */
function applyRate(n, how) {
  const S = db.settings, old = numT(S.rate);
  if (!S.rateTs || !sameDay(S.rateTs, Date.now())) S.rateY = old;
  S.rate = n; S.rateTs = Date.now(); S.rateAt = hm();
  if (how === 'auto') { S.rateSrc.err = ''; S.rateSrc.okAt = Date.now(); }
  persist();
}
let rateBusy = false;
async function autoRate(force) {
  const S = db.settings, R = S.rateSrc; if (rateBusy || (!force && R.mode !== 'auto')) return;
  if (!force && R.okAt && Date.now() - R.okAt < Math.max(1, +R.every || 5) * 6e4) return;
  rateBusy = true;
  try {
    const { rate } = await fetchRate(R), old = numT(S.rate), jump = old ? Math.abs(rate - old) / old : 0;
    if (jump > 0.08 && !force) { R.err = `نرخ تازه (${tmn(rate)}) بیش از ۸٪ با نرخ قبلی فرق دارد؛ برای اطمینان دستی تأیید کنید.`; R.pending = rate; persist(); }
    else { delete R.pending; applyRate(rate, 'auto'); if (force) toast('نرخ تازه گرفته شد: هر گرم ' + tmn(rate) + ' تومان.'); }
  } catch (e) { R.err = e.message; persist(); if (force) toast(e.message, true); }
  rateBusy = false;
  if (H === 'dash' && (!ED || !ED.dirty)) VIEWS.dash();
}
setInterval(() => autoRate(), 60000);
ACT['rate-now'] = () => autoRate(true);
ACT['rate-accept'] = () => { const R = db.settings.rateSrc; if (!R.pending) return; applyRate(R.pending, 'auto'); delete R.pending; persist(); toast('نرخ تازه تأیید شد.'); if (H === 'dash') VIEWS.dash(); };
ACT['rate-test'] = async (b) => {
  if (!ED || !ED.draft.rateSrc) return; const box = $('#rate-test'); b.disabled = true; box.innerHTML = '<p class="mute small">در حال اتصال…</p>';
  try { const { rate, raw } = await fetchRate(ED.draft.rateSrc); box.innerHTML = `<div class="note">${I.check}<span>وصل شد. نرخ دریافتی: <b>هر گرم ۱۸ عیار ${tmn(rate)} تومان</b>. اگر درست است، «ذخیره» را بزنید.</span></div><details style="margin-top:8px"><summary class="small mute">پاسخ خام وب‌سرویس</summary><pre class="code">${esc(raw)}</pre></details>`; }
  catch (e) { box.innerHTML = `<div class="note w">${I.warn}<span>${esc(e.message)}</span></div>${e.raw ? `<details style="margin-top:8px" open><summary class="small mute">پاسخ خام وب‌سرویس (برای پیدا کردن مسیر عدد)</summary><pre class="code">${esc(e.raw)}</pre></details>` : ''}`; }
  b.disabled = false;
};

/* ---------- settings, backup, sample data ---------- */
VIEWS.settings = () => {
  head('تنظیمات');
  const S = db.settings;
  editor({
    data: Object.assign(clone(S), { ship: { list: clone(shipList()) }, pinfo: Object.assign({}, SETTINGS_DEF.pinfo, S.pinfo || {}), bangleIr: (Array.isArray(S.bangleIr) && S.bangleIr.length ? S.bangleIr : BANGLE_IR_DEF).map((r) => ({ n: +r[0], d: +r[1] })) }),
    re: /^(rateSrc\.mode|rateSrc\.provider|ojratDef\.t|ship\.list\.\d+\.kind)$/,
    onChange: (f, d) => { if (f === 'rateSrc.provider') { const p = RATE_PRESETS[d.rateSrc.provider] || RATE_PRESETS.custom; Object.assign(d.rateSrc, { url: p.url, hdr: p.hdr, path: p.path, unit: p.unit }); } },
    view: (d) => {
      const R = d.rateSrc, auto = R.mode === 'auto', pre = RATE_PRESETS[R.provider] || RATE_PRESETS.custom;
      const ex = priceOfDraft({ id: -1, w: 5, ojrat: '' }, d, { on: false, items: [] });
      return `<div class="stack" style="gap:16px;max-width:900px">
<nav class="jump" aria-label="بخش‌های تنظیمات"><a href="#" data-act="jump" data-to="st-rate">نرخ طلا</a><a href="#" data-act="jump" data-to="st-price">اجرت و قیمت</a><a href="#" data-act="jump" data-to="st-ship">ارسال</a><a href="#" data-act="jump" data-to="st-contact">تماس</a><a href="#" data-act="jump" data-to="st-store">فروشگاه</a><a href="#" data-act="jump" data-to="st-bangle">سایز النگو</a><a href="#" data-act="jump" data-to="st-pinfo">صفحه‌ی محصول</a><a href="#" data-act="jump" data-to="st-backup">پشتیبان</a><a href="#fin-set">پرداخت، فاکتور و پیامک</a></nav>
${card('نرخ طلا', 'مبنای قیمت همه‌ی قطعه‌ها: قیمت یک گرم طلای ۱۸ عیار. عیارهای دیگر خودکار از همین حساب می‌شوند.', `<div class="stack">
${fSeg('نرخ از کجا بیاید؟', 'rateSrc.mode', R.mode, [['auto', 'خودکار از وب‌سرویس قیمت طلا'], ['manual', 'دستی، خودم وارد می‌کنم']])}
${auto ? `${noteBox('در نسخه‌ی نهایی، سرور فروشگاه هر چند دقیقه نرخ را از وب‌سرویس می‌گیرد و کلید هیچ‌وقت به مرورگر مشتری نمی‌رسد. در این نسخه‌ی نمایشی، تا وقتی پنل باز است نرخ گرفته می‌شود. اگر نرخ تازه بیش از ۸٪ با قبلی فرق کند، تا تأیید شما منتظر می‌ماند.')}
${fSel('سرویس', 'rateSrc.provider', R.provider, Object.entries(RATE_PRESETS).map(([k, p]) => [k, p.n + '؛ ' + p.sub]))}
${fIn('کلید وب‌سرویس (API key)', 'rateSrc.key', R.key, { ltr: 1, type: 'password', attrs: 'autocomplete="off"', hint: 'از سایت همان سرویس می‌گیرید.' })}
<details class="adv-in"${R.provider === 'custom' ? ' open' : ''}><summary>تنظیمات اتصال (برای طراح سایت)</summary><div class="stack" style="margin-top:12px">
${fIn('نشانی وب‌سرویس', 'rateSrc.url', R.url, { ltr: 1, hint: 'به‌جای {کلید}، کلید بالا گذاشته می‌شود.' })}
<div class="cols2">${fIn('نام هدر کلید', 'rateSrc.hdr', R.hdr, { ltr: 1, opt: 1, ph: 'x-api-key', hint: 'اگر کلید در نشانی است، خالی بماند.' })}${fIn('مسیر عدد در پاسخ', 'rateSrc.path', R.path, { ltr: 1, ph: 'gold[symbol=IR_GOLD_18K].price', hint: 'با «آزمایش اتصال» پاسخ خام را ببینید.' })}</div>
${fSeg('واحد عدد', 'rateSrc.unit', R.unit, [['toman', 'تومان'], ['rial', 'ریال']])}
<small class="fh">مسیر و قالب‌های آماده را با مستندات همان سرویس تطبیق دهید.</small></div></details>
<div class="cols2">${fIn('هر چند دقیقه به‌روز شود', 'rateSrc.every', R.every, { t: 'n', unit: 'دقیقه', im: 'numeric', hint: 'BrsApi رایگان: ۲ دقیقه یا بیشتر.' })}${fIn('تعدیل نرخ', 'rateSrc.adj', R.adj ? tmn(R.adj) : '', { t: 'n', unit: 'تومان', im: 'numeric', opt: 1, hint: 'مبلغی که به نرخ وب‌سرویس اضافه یا کم می‌شود (با منفی).' })}</div>
<div class="row"><button class="btn o sm" type="button" data-act="rate-test">${I.spark}آزمایش اتصال</button><span class="small mute">${S.rateSrc.okAt ? 'آخرین دریافت موفق: ' + ago(S.rateSrc.okAt) : 'هنوز نرخی دریافت نشده'}</span></div><div id="rate-test"></div>${S.rateSrc.err ? noteBox('خطای آخرین تلاش: ' + esc(S.rateSrc.err), 1) : ''}`
  : `<div class="cols3">${fIn('نرخ امروز', 'rate', tmn(d.rate), { t: 'n', unit: 'تومان', im: 'numeric', hint: 'هر گرم طلای ۱۸ عیار.' })}${fIn('نرخ دیروز', 'rateY', tmn(d.rateY), { t: 'n', unit: 'تومان', im: 'numeric', hint: 'برای نشان دادن بالا یا پایین رفتن.' })}${fIn('ساعت ثبت', 'rateAt', d.rateAt, { ph: '۱۴:۳۰' })}</div><small class="fh">نرخ روزانه را سریع‌تر از داشبورد ثبت کنید.</small>`}
<div class="f"><span class="fl">قیمت هر گرم با نرخ فعلی</span><div class="kgrid">${KARATS.map(([k, t]) => `<div><small>${t}</small><b>${tmn(rateFor(k, d))}</b></div>`).join('')}</div></div></div>`, { id: 'st-rate' })}
${card('اجرت و قیمت‌گذاری', 'اجرت و سود هیچ‌جا به مشتری نشان داده نمی‌شوند؛ مشتری فقط قیمت و فرمول را می‌بیند.', `<div class="stack">
<div class="f"><span class="fl">اجرت پیش‌فرض</span><small class="fh">برای هر محصولی که اجرت جداگانه ندارد.</small><div class="row" style="align-items:flex-start;gap:12px">${fSeg('', 'ojratDef.t', d.ojratDef.t, [['pct', 'درصد از قیمت طلا'], ['amt', 'مبلغ برای هر گرم']])}<div style="min-width:200px">${fIn('', 'ojratDef.v', d.ojratDef.t === 'amt' ? tmn(d.ojratDef.v) : d.ojratDef.v, { t: 'n', unit: d.ojratDef.t === 'amt' ? 'تومان' : '٪', im: 'decimal' })}</div></div></div>
<div class="cols2">${fIn('سود فروشنده', 'profit', d.profit, { t: 'n', unit: '٪', im: 'decimal' })}${fIn('مالیات بر ارزش افزوده', 'vat', d.vat, { t: 'n', unit: '٪', im: 'decimal', hint: 'از سود و اجرت.' })}</div>
<div class="f"><span class="fl">آنچه مشتری زیر «نحوه محاسبه قیمت» می‌بیند</span><div class="howprev">${esc(priceFormula(d))}</div></div>
${noteBox(`نمونه: قطعه‌ی ۵ گرمی ۱۸ عیار با اجرت پیش‌فرض امروز <b>${money(ex.total)}</b> می‌شود (طلا ${tmn(ex.gold)}، اجرت ${tmn(ex.ojrat)}، سود ${tmn(ex.profit)}، مالیات ${tmn(ex.tax)}).`)}</div>`, { id: 'st-price' })}
${card('روش‌های ارسال', 'هر روشی که روشن باشد در «تکمیل خرید» با قیمتش نشان داده می‌شود. قیمت خالی یعنی «با هماهنگی». «پیک داخل شهر» کارتخوان همراه دارد؛ «تحویل در گالری» نشانی نمی‌خواهد.', `<div class="rows">${d.ship.list.map((m, i) => `<div class="rw"><div class="hd"><b>${esc(m.n || 'روش ارسال')}</b>${fSw('روشن', `ship.list.${i}.on`, m.on !== false)}<button class="ib" type="button" data-act="row-mv" data-path="ship.list" data-i="${i}" data-d="-1" aria-label="بالاتر"${i ? '' : ' disabled'}>${I.up}</button><button class="ib" type="button" data-act="row-mv" data-path="ship.list" data-i="${i}" data-d="1" aria-label="پایین‌تر"${i < d.ship.list.length - 1 ? '' : ' disabled'}>${I.down}</button><button class="ib" type="button" data-act="row-rm" data-path="ship.list" data-i="${i}" aria-label="حذف روش">${I.trash}</button></div>
<div class="cols2">${fIn('نام', `ship.list.${i}.n`, m.n, { ph: 'مثلاً پست پیشتاز' })}${fSel('نوع', `ship.list.${i}.kind`, m.kind, [['courier', 'پیک داخل شهر (کارتخوان همراه دارد)'], ['post', 'پست یا باربری به همه‌ی شهرها'], ['gallery', 'تحویل حضوری در گالری']])}</div>
${m.kind === 'gallery' ? `<div class="cols2">${fIn('یک خط زیر نام', `ship.list.${i}.sub`, m.sub, { opt: 1 })}</div>` : `<div class="cols3">${fIn('قیمت', `ship.list.${i}.price`, m.price === '' || m.price == null ? '' : tmn(numT(m.price)), { t: 'n', unit: 'تومان', im: 'numeric', opt: 1, hint: 'خالی: «با هماهنگی»' })}${fIn('رایگان برای خرید بالای', `ship.list.${i}.free`, m.free === '' || m.free == null ? '' : tmn(numT(m.free)), { t: 'n', unit: 'تومان', im: 'numeric', opt: 1 })}${fIn('زمان رسیدن', `ship.list.${i}.days`, m.days, { opt: 1, ph: 'مثلاً ۲ تا ۴ روز کاری' })}</div>
<div class="cols2">${fIn('یک خط زیر نام', `ship.list.${i}.sub`, m.sub, { opt: 1, ph: 'مثلاً همه‌ی شهرها' })}${fIn('فقط این شهرها', `ship.list.${i}.cities`, m.cities, { opt: 1, ph: 'مثلاً بندرعباس، قشم', hint: 'خالی: همه‌ی شهرها. با ویرگول جدا کنید.' })}</div>`}</div>`).join('')}<button class="btn o sm" type="button" data-act="row-add" data-path="ship.list" data-tpl='{"id":"","on":true,"n":"","sub":"","kind":"post","price":"","free":"","days":"","cities":""}'>${I.plus}روش ارسال تازه</button></div>`, { id: 'st-ship' })}
${card('اطلاعات تماس گالری', 'در صفحه‌ی گالری، دکمه‌های تماس و واتس‌اپ و اطلاعاتی که گوگل از فروشگاه نشان می‌دهد.', `<div class="stack"><div class="cols2">${fIn('تلفن گالری', 'contact.tel', d.contact.tel, { ltr: 1, type: 'tel', ph: '۰۷۶ ۰۰۰۰ ۰۰۰۰' })}${fIn('شماره‌ی واتس‌اپ', 'contact.wa', d.contact.wa, { ltr: 1, type: 'tel', ph: '۰۹۱۲ ۰۰۰ ۰۰۰۰' })}</div>${fIn('موبایل مدیر فروشگاه', 'contact.manager', d.contact.manager, { ltr: 1, type: 'tel', ph: '۰۹۱۲ ۰۰۰ ۰۰۰۰', hint: 'پیامک‌های فروشگاه به این شماره می‌رود؛ مثلاً وقتی مشتری طرحی را در حسابش تأیید می‌کند. به مشتری نشان داده نمی‌شود.' })}${fTa('نشانی گالری', 'contact.address', d.contact.address, { rows: 2 })}<div class="cols2">${fIn('ساعات کار', 'contact.hours', d.contact.hours, { ph: 'شنبه تا پنجشنبه، ۱۰ تا ۲۱' })}${fIn('اینستاگرام', 'contact.instagram', d.contact.instagram, { ltr: 1, ph: '@rastagold', opt: 1 })}</div>${fTa('کد نماد اعتماد الکترونیکی (اینماد)', 'contact.enamad', d.contact.enamad, { rows: 2, opt: 1, hint: 'کدی که سایت اینماد می‌دهد؛ پایین سایت نمایش داده می‌شود.' })}</div>`, { id: 'st-contact' })}
${card('سایز النگو (ایران)', 'در طلافروشی‌های ایران النگو با شماره فروخته می‌شود و هر شماره یک قطر داخلی است. تا سایز ۳ همه یکی‌اند؛ بالاتر کمی فرق دارد (سایز ۴: ۶۳ یا ۶۴ میلی‌متر). قطرهای گالری خودتان را بنویسید؛ فروشگاه، سایزیاب و جدول سایز همین را نشان می‌دهند. انگشتر همان سایز اروپایی است و دستبند طول به سانتی‌متر.', `<div class="cols4">${d.bangleIr.map((r, i) => fIn('سایز ' + fa(r.n), `bangleIr.${i}.d`, r.d, { t: 'n', unit: 'میلی‌متر', im: 'decimal' })).join('')}</div>`, { id: 'st-bangle' })}
${card('صفحه‌ی محصول (همه‌ی محصولات)', 'زیر هر محصول چند بخش هست: داستان و جزئیات، مشخصات، جعبه‌ی رستا، ارسال و بازگشت، راهنمای سایز، مشاوره، پرسش‌ها و نظرها. داستان، مشخصات و پرسش‌های هر قطعه در صفحه‌ی همان محصول نوشته می‌شود؛ این‌ها برای همه یکی است.', `<div class="stack">
<div class="cols2">${fIn('عنوان بخش جعبه', 'pinfo.boxT', d.pinfo.boxT, { max: 24 })}${fIn('زمان ساخت قطعه‌های سفارشی', 'pinfo.makeDays', d.pinfo.makeDays, { opt: 1, ph: 'مثلاً: ۷ تا ۱۰ روز کاری', hint: 'در «ارسال و بازگشت» و «پرسش‌ها»ی قطعه‌هایی که پس از سفارش ساخته می‌شوند.' })}</div>
${fTa('متن بخش جعبه', 'pinfo.boxB', d.pinfo.boxB, { rows: 4, md: 1, hint: 'بسته‌بندی، کارت پیام، هر چه داخل جعبه است. متن‌های داخل [ ] را با اطلاعات رستا عوض کنید.' })}
${oneImg('عکس جعبه', 'pinfo.boxImg', d.pinfo.boxImg, 'اختیاری؛ عکس واقعی جعبه‌ی رستا.')}
${fTa('متن بخش مشاوره', 'pinfo.consult', d.pinfo.consult, { rows: 3 })}
${fSw('بخش «نظرها» زیر محصولات', 'pinfo.reviews', d.pinfo.reviews !== false, 'مشتری با کد پیامکی نظر می‌نویسد و نظر فقط بعد از تأیید شما در «نظرها»ی پنل منتشر می‌شود.')}
</div>`, { id: 'st-pinfo' })}
${card('فروشگاه', '', `<div class="cols2">${fIn('نام فروشگاه', 'name', d.name)}${fIn('دامنه', 'domain', d.domain, { ltr: 1, ph: 'rastagold.ir' })}</div>`, { id: 'st-store' })}
${card('پشتیبان‌گیری و داده‌ها', 'همه‌ی داده‌های این نسخه‌ی نمایشی در همین مرورگر است. پیش از پاک کردن مرورگر یا رفتن به دستگاه دیگر، پشتیبان بگیرید.', `<div class="row"><button class="btn o sm" type="button" data-act="bk-out">${I.download}گرفتن پشتیبان</button><label class="btn o sm" style="position:relative;overflow:hidden">${I.upload}بازگرداندن پشتیبان<input type="file" accept="application/json,.json" id="bk-in" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div><div class="sep"></div><div class="row"><button class="btn o sm" type="button" data-act="sample-add">${I.spark}پر کردن دوباره با داده‌ی نمونه</button><button class="btn g sm" type="button" data-act="sample-rm">پاک کردن داده‌ی نمونه</button><span class="grow"></span><button class="btn bad sm" type="button" data-act="reset">برگرداندن محتوا به پیش‌فرض</button></div><small class="fh" style="display:block;margin-top:8px">داده‌ی نمونه (سفارش، درخواست، مشتری، مطلب و نمونه‌کار با برچسب «نمونه») برای امتحان پنل است و مشتری‌ها در «سفارش‌های من» آن را نمی‌بینند.</small>`, { id: 'st-backup' })}
</div>`;
    },
    save: (d) => {
      const R = d.rateSrc;
      if (R.mode === 'manual' && !(d.rate >= 1e6 && d.rate <= 2e9)) return { err: 'نرخ را به تومان و برای هر گرم بنویسید.', f: 'rate' };
      if (R.mode === 'auto' && !R.url) return { err: 'نشانی وب‌سرویس خالی است.', f: 'rateSrc.url' };
      if (R.mode === 'auto' && !(+R.every >= 1)) return { err: 'فاصله‌ی به‌روزرسانی را به دقیقه بنویسید.', f: 'rateSrc.every' };
      if (!(+d.ojratDef.v >= 0) || (d.ojratDef.t === 'pct' && d.ojratDef.v > 100)) return { err: 'اجرت پیش‌فرض را درست بنویسید.', f: 'ojratDef.v' };
      if (!(d.profit >= 0 && d.profit <= 50)) return { err: 'سود باید بین ۰ تا ۵۰ درصد باشد.', f: 'profit' };
      if (!(d.vat >= 0 && d.vat <= 30)) return { err: 'مالیات باید بین ۰ تا ۳۰ درصد باشد.', f: 'vat' };
      { const b = d.bangleIr.map((r) => [+r.n, +toEn(String(r.d)).replace(/[^\d.]/g, '')]), bad = b.findIndex((r, i) => !(r[1] >= 35 && r[1] <= 90) || (i && r[1] <= b[i - 1][1]));
        if (bad >= 0) return { err: `قطر سایز ${fa(b[bad][0])} را به میلی‌متر بنویسید؛ هر سایز از قبلی بزرگ‌تر.`, f: `bangleIr.${bad}.d` }; d.bangleIr = b; }
      if (d.contact.wa && !/^09\d{9}$/.test(normPhone(d.contact.wa))) return { err: 'شماره‌ی واتس‌اپ را کامل بنویسید؛ مثل ۰۹۱۲۰۰۰۰۰۰۰.', f: 'contact.wa' };
      if (d.contact.manager && !/^09\d{9}$/.test(normPhone(d.contact.manager))) return { err: 'موبایل مدیر را کامل بنویسید؛ مثل ۰۹۱۲۰۰۰۰۰۰۰.', f: 'contact.manager' };
      { const L = d.ship.list; if (!L.some((m) => m.on !== false)) return { err: 'دست‌کم یک روش ارسال روشن بگذارید.', f: 'ship.list.0.on' };
        const bad = L.findIndex((m) => !String(m.n || '').trim()); if (bad >= 0) return { err: 'نام روش ارسال را بنویسید.', f: `ship.list.${bad}.n` };
        d.ship = { list: L.map((m) => ({ id: m.id || 'sh' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), on: m.on !== false, n: String(m.n).trim(), sub: String(m.sub || '').trim(), kind: m.kind, price: m.kind === 'gallery' ? '0' : m.price === '' || m.price == null ? '' : String(numT(m.price)), free: m.kind === 'gallery' || m.free === '' || m.free == null ? '' : String(numT(m.free)), days: String(m.days || '').trim(), cities: m.kind === 'gallery' ? '' : String(m.cities || '').trim() })) }; }
      d.contact.manager = d.contact.manager ? normPhone(d.contact.manager) : '';
      d.domain = String(d.domain || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
      const cur = db.settings, keep = R.mode === 'auto' ? { rate: cur.rate, rateY: cur.rateY, rateAt: cur.rateAt, rateTs: cur.rateTs } : { rateTs: d.rate !== cur.rate ? Date.now() : cur.rateTs };
      const wasAuto = cur.rateSrc.mode === 'auto';
      db.settings = Object.assign(clone(d), keep, { rateSrc: Object.assign(clone(R), { okAt: cur.rateSrc.okAt, err: cur.rateSrc.err }) });
      if (!persist()) return { err: 'ذخیره نشد.' };
      if (R.mode === 'auto' && (!wasAuto || !db.settings.rateSrc.okAt)) setTimeout(() => autoRate(true), 50);
      return { msg: 'تنظیمات ذخیره شد.' };
    }
  });
};
ACT.jump = (b, e) => { e.preventDefault(); const t = document.getElementById(b.dataset.to); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
document.addEventListener('change', (e) => { if (e.target.id === 'bk-in') { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); } });
ACT['bk-out'] = async () => {
  const keys = ['db', 'cms', 'requests', 'orders', 'alerts', 'news', 'crm', 'atl', 'fin', 'accounts', 'sms', 'reviews'], out = { app: 'rasta-admin', v: 1, at: new Date().toISOString(), data: {}, media: {} };
  keys.forEach((k) => { out.data[k] = LS.get(k, null); });
  const used = JSON.stringify(out.data).match(/m:[a-z0-9]+/g) || [];
  for (const k of new Set(used)) { const u = IMG(k); if (!u) continue; try { const b = await (await fetch(u)).blob(); out.media[k.slice(2)] = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); }); } catch (e) { /* skip */ } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' })); a.download = 'rasta-backup-' + todayISO() + '.json'; document.body.appendChild(a); a.click(); a.remove();
  toast('فایل پشتیبان دانلود شد (همراه عکس‌های بارگذاری‌شده).');
};
async function restore(file) {
  let o; try { o = JSON.parse(await file.text()); } catch (e) { toast('این فایل پشتیبان رستا نیست.', true); return; }
  if (!o || o.app !== 'rasta-admin' || !o.data) { toast('این فایل پشتیبان رستا نیست.', true); return; }
  if (!(await ask('بازگرداندن پشتیبان', `داده‌های فعلی با پشتیبان ${esc(o.at ? jdate(Date.parse(o.at), true) : '')} جایگزین می‌شوند.`, 'جایگزین کن', 1))) return;
  const db0 = await RMedia.open();
  for (const [id, u] of Object.entries(o.media || {})) { try { const b = await dataUrlToBlob(u); await new Promise((res) => { const tx = db0.transaction('m', 'readwrite'); tx.objectStore('m').put(b, id); tx.oncomplete = res; tx.onerror = res; }); } catch (e) { /* skip */ } }
  Object.entries(o.data).forEach(([k, v]) => { if (v == null) localStorage.removeItem('rasta2-' + k); else LS.set(k, v); });
  toast('پشتیبان بازگردانده شد.'); setTimeout(() => location.reload(), 700);
}
ACT.reset = async () => {
  if (!(await ask('برگرداندن به پیش‌فرض', 'محصولات، دسته‌ها، کالکشن‌ها، صفحه‌ها، صفحه‌ی اصلی و تنظیمات به حالت اولیه برمی‌گردند. سفارش‌ها، درخواست‌ها و مشتری‌ها می‌مانند. بهتر است اول پشتیبان بگیرید.', 'برگرداندن', 1))) return;
  localStorage.removeItem('rasta2-db'); localStorage.removeItem('rasta2-cms'); setDirty(false); toast('محتوا به پیش‌فرض برگشت.'); setTimeout(() => location.reload(), 600);
};
/* ---------- sample data: fills every part of the panel so each feature can be tried ----------
   Records (requests, orders, alerts, newsletter, posts, portfolio) carry sample:true and can be removed in one click;
   product texts, sizes and category texts are added only where empty. */
const CATTXT = {
  halghe: 'حلقه‌ای برای هر روز و برای مراسم عقد؛ لبه‌های گرد و صیقلی‌اش راحت روی انگشت می‌نشیند.',
  angoshtar: 'انگشتری که هم با لباس روزمره می‌آید و هم در مهمانی به چشم می‌آید.',
  dastband: 'دستبندی سبک که روی مچ راحت می‌نشیند و با ساعت یا دستبندهای دیگر هم ست می‌شود.',
  bangle: 'بنگلی که بدون قفل روی مچ می‌نشیند و تنها یا چندتایی زیباست.',
  alangoo: 'النگویی ظریف برای هر روز که با النگوهای دیگر هم ترکیب می‌شود.',
  goshvare: 'گوشواره‌ای سبک که از صبح تا شب گوش را خسته نمی‌کند.',
  gardanband: 'گردنبندی که به یقه‌ی باز و بسته می‌آید و هدیه‌ای ماندگار است.',
  pelak: 'پلاکی کوچک و پرمعنا روی زنجیر ظریف؛ تنها یا کنار گردنبندهای دیگر.',
  accessory: 'یادگاری کوچک و دوست‌داشتنی برای هدیه دادن.'
};
const CATCONTENT = {
  halghe: ['حلقه', 'حلقه‌ی ساده‌ی صیقلی، حلقه‌ی گره و دوردیفه، و حلقه‌های ست برای عقد. حلقه‌ی ساده برای هر روز ماندگارتر است و طرح‌دار برای مراسم.', [['حلقه‌ی ست عقد دارید؟', 'بله؛ حلقه‌های ست را در رنگ‌های زرد، سفید و رز می‌سازیم. از «سفارش اختصاصی» طرح و سایز هر دو نفر را بفرستید.'], ['سایز حلقه را چطور بدانم؟', 'از سایزیاب رستا کمک بگیرید یا حلقه‌ای که اندازه‌ی شماست را روی دایره‌های سایزیاب بگذارید.'], ['حلقه‌ی طلا چند گرم است؟', 'بیشتر حلقه‌های ما بین ۲ تا ۵ گرم‌اند؛ وزن هر سایز در صفحه‌ی همان حلقه آمده است.']]],
  angoshtar: ['انگشتر', 'انگشتر ساده، گره، ضربدری و نگین‌دار. برای استفاده‌ی هر روز، طرح‌های کم‌برجسته راحت‌ترند؛ برای مهمانی، نگین‌دار و دورنگ.', [['انگشتر طلا چه عیاری بخرم؟', 'برای انگشتری که هر روز دست می‌کنید، ۱۸ عیار بهتر است: هم محکم‌تر است و هم رنگ‌های سفید و رز فقط در ۱۸ عیار ساخته می‌شوند.'], ['اگر سایز اندازه نبود چه کنم؟', 'در مهلت تعویض، سایز را برایتان عوض می‌کنیم. شرایطش در صفحه‌ی «ارسال و بازگشت» آمده است.']]],
  gardanband: ['گردنبند', 'گردنبند زنجیری، گره، لبخند و گردنبندهای آویزدار. زنجیر ۴۵ سانتی‌متر برای بیشتر یقه‌ها مناسب است.', [['طول زنجیر را چطور انتخاب کنم؟', '۴۰ سانتی‌متر نزدیک گردن، ۴۵ روی استخوان ترقوه و ۵۰ کمی پایین‌تر می‌نشیند. در سفارش اختصاصی طول را خودتان انتخاب می‌کنید.'], ['گردنبند را با آویز دیگری هم می‌شود ست کرد؟', 'بله؛ بیشتر زنجیرهای ما قفل استاندارد دارند و آویزهای رستا رویشان می‌نشیند.']]],
  dastband: ['دستبند', 'دستبند زنجیری، خط، گره و نگین‌دار. دستبندهای ظریف را می‌شود چندتایی کنار هم بست.', [['دور مچ را چطور اندازه بگیرم؟', 'با راهنمای سایز دستبند رستا و یک نوار کاغذ. سایزیاب ۱٫۵ سانتی‌متر به دور مچ اضافه می‌کند تا دستبند راحت روی مچ بنشیند.'], ['دستبند در آب خراب می‌شود؟', 'طلای ۱۸ عیار در آب خراب نمی‌شود، ولی بهتر است هنگام شنا و استفاده از مواد شوینده آن را باز کنید.']]]
};
const POSTS_SEED = [
  { t: 'انگشتر طلا چه عیاری بخرم؟', slug: 'angoshtar-tala-che-ayari', cover: 'pr/3m', ex: 'فرق طلای ۱۸، ۲۱ و ۲۴ عیار در دوام، رنگ و قیمت انگشتر، به زبان ساده.', body: '## عیار یعنی چه؟\nعیار نشان می‌دهد چه سهمی از قطعه طلای خالص است. طلای ۱۸ عیار یعنی ۷۵۰ از هزار طلای خالص و بقیه فلزهایی که آن را محکم می‌کنند.\n\n## برای انگشتر کدام بهتر است؟\n- **۱۸ عیار:** محکم، مناسب استفاده‌ی هر روز، و تنها عیاری که رنگ‌های سفید و رز در آن ساخته می‌شوند.\n- **۲۱ عیار:** زردتر و نرم‌تر؛ بیشتر برای قطعه‌های سنگین و سنتی.\n- **۲۴ عیار:** تقریباً خالص و نرم؛ برای انگشتری که هر روز دست می‌کنید مناسب نیست.\n\nاگر طرح خاصی در ذهن دارید، [سفارش اختصاصی](#bespoke) بدهید یا [انگشترهای رستا](#cat-angoshtar) را ببینید.', st: 'pub', d: 9 },
  { t: 'سایز حلقه‌ی ازدواج را چطور انتخاب کنیم؟', slug: 'size-halghe-ezdevaj', cover: 'pr/2m', ex: 'سایز دو نفر، حلقه‌ی پهن و حلقه‌ای که قرار است سورپرایز باشد؛ چند نکته پیش از سفارش حلقه‌ی ست.', body: '## سایز هر نفر جدا\nحلقه‌ی ست دو سایز دارد، نه یکی. هر کدام با [راهنمای سایز انگشتر](#ring-size) سایز همان انگشتی را بگیرید که حلقه را دستش می‌کند؛ انگشت حلقه‌ی دست چپ و راست هم همیشه یک سایز نیست.\n\n## حلقه‌ی پهن\nحلقه‌ی پهن روی انگشت تنگ‌تر از حلقه‌ی باریک با همان سایز می‌نشیند. پهنای حلقه را در سفارش بنویسید تا کارشناس رستا سایز را برایش تنظیم کند.\n\n## اگر سورپرایز است\nیکی از انگشترهای او را که به همان انگشت می‌خورد قرض بگیرید و روی دایره‌ی سایزیاب بگذارید.\n\n## پیش از ساخت\n- عصر و در دمای معمولی اندازه بگیرید.\n- کارشناس رستا پیش از ساخت، سایز هر دو حلقه را با شما چک می‌کند.', st: 'pub', d: 21 },
  { t: 'قیمت طلا چطور حساب می‌شود؟', slug: 'mohasebe-gheymat-tala', cover: 'banner_m', ex: 'قیمت یک قطعه‌ی طلا از چه چیزهایی ساخته می‌شود و چرا هر روز عوض می‌شود.', body: '## فرمول قیمت\nقیمت هر قطعه = وزن طلا × (قیمت روز طلا + اجرت) + سود + متعلقات + مالیات از سود و اجرت.\n\n## چرا قیمت هر روز عوض می‌شود؟\nقیمت روز طلا با قیمت جهانی طلا و نرخ ارز بالا و پایین می‌رود. قیمت قطعه‌های رستا با نرخ روز به‌روز می‌شود.\n\n## متعلقات چیست؟\nنگین، مروارید یا هر چیزی که جدا از طلا قیمت دارد.\n\nبرای دیدن نرخ امروز، [صفحه‌ی اصلی](#home) را ببینید.', st: 'pub', d: 40 },
  { t: 'نگهداری از طلا در خانه', slug: 'negahdari-tala', cover: 'pr/21m', ex: 'چطور طلا را تمیز و براق نگه داریم.', body: '## تمیز کردن\nبا آب ولرم و کمی صابون ملایم، و یک برس نرم.\n\n## نگهداری\n- هر قطعه را جدا نگه دارید تا خط نیفتد.\n- پیش از استخر و ورزش، طلا را باز کنید.', st: 'draft', d: 2 }
];
function seedContent() {
  const H = 36e5, now = Date.now();
  db.products.forEach((p) => {
    if (!(p.desc || '').trim() && p.id % 4 !== 0 && CATTXT[p.cat]) p.desc = `${p.note || p.name} ${CATTXT[p.cat]} ساخته‌شده از طلای ${metalN(p.metal || 'zard')} ${fa(p.karat || 18)} عیار در کارگاه رستا، با فاکتور رسمی.`;
    if (!p.vars || !p.vars.length) {
      if (['halghe', 'angoshtar'].includes(p.cat)) p.vars = [50, 52, 54, 56, 58].map((s, i) => ({ size: String(s), k: 18, w: Math.round((p.w - 0.3 + i * 0.15) * 100) / 100, out: p.id === 3 && s === 58 }));
      else if (p.id === 9) p.vars = [{ size: '', k: 18, w: p.w, out: false }, { size: '', k: 21, w: p.w, out: false }];
      else if (p.id === 33) p.vars = [{ size: '', k: 24, w: p.w, out: false }];
      delete p.sizes;
    }
  });
  const set = (id, o) => { const p = prod(id); if (p) Object.assign(p, o); };
  set(22, { acc: 2500000 }); set(23, { ojrat: 3900000, ojratT: 'amt' }); set(6, { ojrat: 12, ojratT: 'pct' }); set(7, { stock: 'out' }); set(34, { status: 'draft' });
  db.cats.forEach((c) => { const x = CATCONTENT[c.slug]; if (!x || (c.content || '').trim()) return; const n = x[0]; c.content = `## انواع ${n} طلا\n${x[1]}\n\n## چطور ${n} طلا انتخاب کنیم؟\n- وزن و ظرافت را با استفاده‌ی روزانه‌تان بسنجید.\n- رنگ طلا را با پوست و بقیه‌ی جواهراتتان هماهنگ کنید: زرد، سفید یا رز.\n- برای هدیه، طرح ساده‌تر انتخاب امن‌تری است.\n\n## قیمت ${n} طلا چقدر است؟\nقیمت هر قطعه = وزن طلا × (قیمت روز طلا + اجرت) + سود + متعلقات + مالیات از سود و اجرت. قیمت‌ها با نرخ روز طلا خودکار به‌روز می‌شوند.\n\n## سفارش ${n} طلای اختصاصی\nطرح دلخواهتان را اینجا نمی‌بینید؟ [سفارش اختصاصی](#bespoke) بدهید؛ طرح را پیش از ساخت برای تأییدتان می‌فرستیم.`; c.faq = x[2].map(([q, a]) => ({ q, a })); });
  db.posts = db.posts.filter((x) => !x.sample).concat(POSTS_SEED.map((x, i) => ({ id: 'sp' + i, slug: x.slug, title: x.t, cover: x.cover, coverAlt: x.t, excerpt: x.ex, body: x.body, status: x.st, at: now - x.d * 24 * H, seoTitle: '', seoDesc: '', sample: true })));
  db.works = db.works.filter((x) => !x.sample).concat(worksSeed(now));
}
function seedRecords() {
  const N = [['سارا محمدی', 'تهران'], ['نگار احمدی', 'شیراز'], ['مریم رضایی', 'اصفهان'], ['علی کریمی', 'بندرعباس'], ['پریسا موسوی', 'تهران'], ['حمید نوری', 'مشهد'], ['الهام صادقی', 'کرج'], ['رضا حسینی', 'تبریز'], ['آیدا فرهادی', 'رشت']];
  const ph = (i) => '0912' + String(4300000 + i * 13579).padStart(7, '0'), now = Date.now(), H = 36e5, R = numT(db.settings.rate);
  const RQ = [['آویز', 'پلاک طلا با نقش فروهر، حدود ۴ گرم، برای هدیه‌ی تولد همسرم.', 'زرد', 'review', 'pr/30m', ''], ['انگشتر', 'انگشتر نگین‌دار شبیه عکس، فقط نگین کوچک‌تر باشد.', 'سفید', 'review', 'pr/3m', '۵۴'], ['حلقه', 'دو حلقه‌ی ست برای عقد؛ یکی زرد و یکی سفید، ساده و ظریف.', 'زرد', 'approve', 'pr/2m', '۵۲ و ۶۰'], ['گردنبند', 'گردنبند با نقش گل دوازده‌پر، زنجیر ظریف.', 'رز', 'make', 'pr/21m', ''], ['دستبند', 'دستبند بافت پهن مثل کالکشن بلوچستان، کمی سبک‌تر.', 'زرد', 'sent', 'pr/12m', ''], ['گوشواره', 'گوشواره‌ی قطره‌ای بلند برای عروسی.', 'زرد', 'design', 'pr/19m', ''], ['بنگل', 'بنگل ساده برای هدیه، اگر بشود تا آخر هفته.', 'سفید', 'done', 'pr/14m', ''], ['انگشتر', 'انگشتر مردانه با سنگ عقیق؛ منصرف شدم.', 'زرد', 'cancel', 'pr/5m', '۶۴']];
  const reqs = RQ.map(([type, desc, metal, status, img, size], i) => ({ id: String(900100 + i), at: now - (i * 17 + 2) * H, status, type, karat: '۱۸ عیار', metal, stone: i === 1 ? 'برلیان' : '', weight: ['۴ گرم', '۳ گرم', '۵ گرم', '۶ گرم', '۱۲ گرم', '۴ گرم', '۸ گرم', '۷ گرم'][i], size, chain: type === 'گردنبند' || type === 'آویز' ? '۴۵ سانتی‌متر' : '', desc, when: i === 2 ? 'تا دو هفته‌ی دیگر' : i === 6 ? 'هرچه زودتر' : '', channel: ['تماس تلفنی', 'واتس‌اپ', 'تلگرام'][i % 3], ctime: ['عصر', 'صبح', 'فرقی نمی‌کند'][i % 3], name: N[i][0], phone: ph(i), ref: i === 1 ? 3 : null, photos: ['assets/img/' + img + '.webp'], sample: true, quote: i >= 2 && i <= 4 ? [98000000, 182000000, 345000000][i - 2] : '', deposit: i === 4 ? 150000000 : i === 3 ? 90000000 : '', adminNote: i === 2 ? 'طرح دوم را پسندیدند؛ منتظر پیش‌پرداخت.' : '', history: status === 'cancel' ? [{ at: now - (i * 17) * H, s: status, by: 'admin' }] : RSTAT.slice(1, RSTAT.findIndex((x) => x[0] === status) + 1).map(([s], k, a) => ({ at: now - (i * 17 + 2) * H + (k + 1) * ((i * 17 + 2) * H / (a.length + 1)), s, by: R_AUTO.review[0] === s || R_AUTO.design[0] === s ? 'auto' : 'admin' })), workId: i === 4 ? 'sw1' : undefined }));
  const OP = [[[29, 0]], [[26, 0], [13, 0]], [[3, 2]], [[23, 0]], [[6, 0]], [[19, 0], [32, 0]], [[1, 3]]], OS = ['new', 'paid', 'prep', 'sent', 'done', 'done', 'cancel'];
  const orders = OP.map((its, i) => { const c = N[(i + 2) % N.length], items = its.map(([id, vi]) => { const p = prod(id) || db.products[0], v = varsOf(p)[vi] || varsOf(p)[0]; return { id: p.id, name: p.name, img: (p.imgs[0] || {}).src, metal: p.metal, size: v.size || null, qty: 1, price: priceCalc(p, v, db.settings, db.camp).total, w: v.w, k: v.k }; }), sum = items.reduce((a, b) => a + b.price, 0), ship = i === 4 ? 'gallery' : i % 2 ? 'post' : 'courier', sc = ship === 'gallery' ? 0 : null;
    return { id: String(800200 + i), at: now - (i * 29 + 1) * H, status: OS[i], items, sum, ship, shipCost: sc, pay: i === 4 ? 'gallery' : 'gateway', total: sum, name: c[0], phone: ph((i + 2) % N.length), prov: '', city: c[1], address: 'خیابان نمونه، کوچه‌ی ۳، پلاک ۱۲', postal: '1234567890', note: i === 1 ? 'لطفاً بسته‌بندی هدیه' : '', track: i === 3 ? '284019573641' : '', rate: R, sample: true, history: OS[i] === 'new' ? [] : [{ at: now - (i * 29) * H, s: OS[i] }] }; });
  /* more history (last ~2 months) so filters and pages have something to work on */
  const FN = ['زهرا کاظمی', 'محمد جعفری', 'نازنین رحیمی', 'امیر اکبری', 'کیانا قاسمی', 'مهدی مرادی', 'سمیرا شریفی', 'یاسمن یزدانی', 'حسین عباسی', 'نیلوفر نصیری', 'بهاره طاهری', 'آرش کامرانی', 'شیما فلاحی', 'پویا رستمی'];
  const CT = ['تهران', 'اصفهان', 'شیراز', 'بندرعباس', 'کیش', 'مشهد', 'اهواز', 'قشم'], MT = ['زرد', 'سفید', 'رز'], SS = ['review', 'design', 'approve', 'make', 'done', 'sent', 'cancel', 'sent', 'make', 'review'];
  const xp = (i) => '0935' + String(1200000 + i * 7919).padStart(7, '0');
  for (let i = 0; i < 26; i++) {
    const b = RQ[i % RQ.length], nm = FN[i % FN.length];
    reqs.push({ id: String(900108 + i), at: now - (150 + i * 52 + (i % 4) * 11) * H, status: SS[i % SS.length], type: b[0], karat: '۱۸ عیار', metal: MT[i % 3], stone: '', weight: ['۳ گرم', '۵ گرم', '۷ گرم', '۱۰ گرم'][i % 4], size: b[5], chain: b[0] === 'گردنبند' || b[0] === 'آویز' ? '۴۵ سانتی‌متر' : '', desc: b[1], when: '', channel: ['تماس تلفنی', 'واتس‌اپ', 'تلگرام'][i % 3], ctime: ['عصر', 'صبح', 'فرقی نمی‌کند'][i % 3], name: nm, phone: xp(i % FN.length), ref: null, photos: i % 3 ? ['assets/img/' + b[4] + '.webp'] : [], sample: true, quote: '', deposit: '', adminNote: '', history: [{ at: now - (140 + i * 52) * H, s: SS[i % SS.length], by: 'admin' }] });
  }
  for (let i = 0; i < 18; i++) {
    const its = OP[i % OP.length], k = (i + 3) % FN.length, items = its.map(([id, vi]) => { const p = prod(id) || db.products[0], v = varsOf(p)[vi] || varsOf(p)[0]; return { id: p.id, name: p.name, img: (p.imgs[0] || {}).src, metal: p.metal, size: v.size || null, qty: 1, price: priceCalc(p, v, db.settings, db.camp).total, w: v.w, k: v.k }; }), sum = items.reduce((a, b) => a + b.price, 0), ship = i % 5 === 0 ? 'gallery' : i % 2 ? 'post' : 'courier', st = ['done', 'sent', 'done', 'prep', 'paid', 'done', 'cancel', 'done', 'sent'][i % 9];
    orders.push({ id: String(800207 + i), at: now - (210 + i * 71) * H, status: st, items, sum, ship, shipCost: ship === 'gallery' ? 0 : null, pay: ship === 'gallery' ? 'gallery' : 'gateway', total: sum, name: FN[k], phone: xp(k), prov: '', city: CT[i % CT.length], address: 'خیابان نمونه، کوچه‌ی ۵، پلاک ۸', postal: '1234567890', note: '', track: st === 'sent' || st === 'done' ? String(284019573700 + i) : '', rate: R, sample: true, history: [{ at: now - (200 + i * 71) * H, s: st }] });
  }
  const alerts = [[0, 3, 1.01], [5, 5, 0.95], [6, 10, 0.9], [8, 2, 1.02]].map(([i, pct, f], k) => ({ id: String(700300 + k), at: now - (k + 1) * 40 * H, pct, target: Math.round((R * f) / 1e5) * 1e5, phone: ph(i), sample: true }));
  const news = [6, 7, 8, 1].map((i) => ({ phone: ph(i), at: now - i * 50 * H, sample: true }));
  reqs.forEach((r) => {
    if (!['approve', 'make', 'done', 'sent'].includes(r.status)) return;
    const ap = r.history.find((h) => h.s === 'approve'), nx = r.history.find((h) => h.s === 'make'), sent = ap ? ap.at : r.at;
    r.design = { title: r.type + ' ' + r.name.split(' ')[0], imgs: r.photos.slice(0, 1), note: `طلای ${r.metal}، ۱۸ عیار، طبق خواسته‌ی شما.`, sentAt: sent, approvedAt: nx ? (sent + nx.at) / 2 : Math.min(now - H, sent + 3 * H), approvedBy: r.phone };
  });
  const accs = accAll(); Object.keys(accs).forEach((k) => { if (accs[k].sample) delete accs[k]; });
  [0, 1, 2, 3, 4].forEach((i) => { const p = ph(i); if (accs[p]) return; accs[p] = { phone: p, name: N[i][0], at: now - (i * 17 + 40) * H, verifiedAt: now - (i * 17 + 2) * H, birth: ['1368-11-04', '1372-02-19', '1370-07-08', '1365-04-27', ''][i], addr: i === 4 ? {} : { prov: ['تهران', 'فارس', 'اصفهان', 'هرمزگان'][i], city: N[i][1], address: `خیابان نمونه، کوچه‌ی ${fa(i + 2)}، پلاک ${fa(10 + i)}`, postal: i === 1 ? '' : String(7134567890 + i) }, sample: true }; });
  try { localStorage.setItem(ACC_KEY, JSON.stringify(accs)); } catch (e) { /* demo */ }
  const r2 = reqs[2]; try { localStorage.setItem(SMS_KEY, JSON.stringify(smsLog().filter((m) => !m.sample).concat([{ at: r2.design.approvedAt, to: db.settings.contact.manager || '', text: smsDesignOk(r2, r2.name), kind: 'design-ok', ref: r2.id, sample: true }]).sort((a, b) => b.at - a.at))); } catch (e) { /* demo */ }
  const keep = (k) => REC[k]().filter((x) => !x.sample);
  LS.set('requests', keep('reqs').concat(reqs)); LS.set('orders', keep('orders').concat(orders)); LS.set('alerts', keep('alerts').concat(alerts)); LS.set('news', keep('news').concat(news));
  const crm = REC.crm(); crm[ph(0)] = { tags: ['مشتری ویژه'], note: 'سایز انگشتر ۵۴. سالگرد ازدواجشان اسفند است.', sample: true }; crm[ph(2)] = { tags: ['عروس'], note: 'عقد اردیبهشت؛ حلقه‌ی ست و سرویس می‌خواهند.', sample: true }; crm[ph(4)] = { tags: ['مشتری ویژه', 'همکار'], note: '', sample: true }; LS.set('crm', crm);
}
function seedDemo() { seedContent(); persist(); seedRecords(); localStorage.setItem('rasta2-seed2', '1'); localStorage.setItem('rasta2-seed3', '1'); }
ACT['sample-add'] = async () => {
  if (!(await ask('پر کردن با داده‌ی نمونه', 'سفارش‌ها، درخواست‌ها، هشدارها، مطالب و نمونه‌کارهای نمونه دوباره ساخته می‌شوند. برای محصولات و دسته‌هایی که توضیح ندارند متن نمونه نوشته می‌شود.', 'پر کن'))) return;
  setDirty(false); ED = null; seedDemo(); paintNav(); toast('داده‌ی نمونه اضافه شد؛ همه با برچسب «نمونه».'); route();
};
ACT['sample-rm'] = async () => {
  if (!(await ask('پاک کردن داده‌ی نمونه', 'سفارش‌ها، درخواست‌ها، هشدارها، مطالب و نمونه‌کارهای نمونه پاک می‌شوند. متن محصولات و دسته‌ها می‌ماند (برای برگرداندن آن‌ها «برگرداندن محتوا به پیش‌فرض» را بزنید).', 'پاک کن'))) return;
  LS.set('requests', REC.reqs().filter((x) => !x.sample)); LS.set('orders', REC.orders().filter((x) => !x.sample)); LS.set('alerts', REC.alerts().filter((x) => !x.sample)); LS.set('news', REC.news().filter((x) => !x.sample));
  const crm = REC.crm(); Object.keys(crm).forEach((k) => { if (crm[k].sample) delete crm[k]; }); LS.set('crm', crm);
  const accs = accAll(); Object.keys(accs).forEach((k) => { if (accs[k].sample) delete accs[k]; }); try { localStorage.setItem(ACC_KEY, JSON.stringify(accs)); localStorage.setItem(SMS_KEY, JSON.stringify(smsLog().filter((m) => !m.sample))); } catch (e) { /* demo */ }
  db.posts = db.posts.filter((x) => !x.sample); db.works = db.works.filter((x) => !x.sample); persist();
  setDirty(false); ED = null; paintNav(); toast('داده‌ی نمونه پاک شد.'); route();
};

/* ---------- boot ---------- */
addEventListener('hashchange', guard);
addEventListener('storage', (e) => { if (e.key && /^rasta2-(requests|orders|alerts)$/.test(e.key)) { paintNav(); if (!ED || !ED.dirty) { if (['dash', 'requests', 'orders', 'customers', 'alerts'].includes(H)) route(); } } });
const boot = () => {
  try {
    if (!localStorage.getItem('rasta2-seed2')) seedDemo();
    /* top-up: browsers seeded before the longer sample history get it once, if they still keep the samples */
    else if (!localStorage.getItem('rasta2-seed3')) { if (REC.reqs().some((x) => x.sample)) seedRecords(); localStorage.setItem('rasta2-seed3', '1'); }
  } catch (e) { console.error(e); }
  if (window.FINA) FINA.boot();
  try { /* 9 Dec 2026 (18 Azar 1405): the ring size page answers «how to measure at home»; the old sample post would compete with it */
    const k = db.posts.findIndex((x) => x.sample && x.slug === 'size-angoshtar-dar-khane'), x = POSTS_SEED.find((q) => q.slug === 'size-halghe-ezdevaj');
    if (k >= 0 && x) { const o = db.posts[k]; db.posts[k] = Object.assign({}, o, { slug: x.slug, title: x.t, cover: x.cover, coverAlt: x.t, excerpt: x.ex, body: x.body }); persist(); }
  } catch (e) { console.error(e); }
  route(); autoRate();
};
/* ---------- the atelier section (assets/js/atelier-admin.js) builds on these ---------- */
window.RADMIN = { pickList, jdField, endParts, partsISO, NAV, BNAV, VIEWS, ACT, SECTION, REC, LS, card, fIn, fTa, fSel, fSw, fSeg, noteBox, chip, empty, thumb, toast, modal, closeModal, ask, show, head, editor, setDirty, paint, doSave, paintNav, route, persist, I, esc, fa, tmn, money, fw, when, ago, phoneFa, normPhone, uid, oneImg, pickProducts, getPath, setPath, clone, prod, pimg, catName, metalN, LST, lbar, lpage, lcount, hit, since, LDAYS, putOrders, putReqs, stockApply, stockTot, rawRows, ensureVars, stockLogAdd, rowName, customers, contactBtns, ostName, rstName, get ED() { return ED; }, get db() { return db; }, get H() { return H; } };
/* boot once the pictures are read and every panel script (atelier, finance, themes, reviews) has added its pages:
   a deep link such as #season-yalda would otherwise fall back to the dashboard */
const domReady = new Promise((r) => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r, { once: true }) : r()));
Promise.all([mediaReady.catch(() => {}), domReady]).then(boot);
})();

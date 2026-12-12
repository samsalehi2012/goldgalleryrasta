/* Rasta atelier — storefront. Loaded after the store's own script (index.html), so it uses the store's helpers
   (banHTML, abar, money, openSheet, otpStart, …). Three places:
   1. product page: a piece the panel opened to the atelier gets «نگین»، «زنجیر» and its photo follows every choice;
   2. #atelier: the atelier page (written pendant + the pieces that can be changed);
   3. #plate: the written-pendant designer.
   A changed piece or a written pendant is made to order: it joins the custom orders (SMS code, the preview, every detail). */
const ATLS = (() => {
  const R = window.RASTA; if (!R || !window.ATL) return null;
  const { fa, esc, money, tmn, fw, banHTML, pcard, pboxHTML, metalName, openSheet, closeSheet, toast, buzz, otpStart, logIn, session, me, phFa, normPh, allReqs, putReqs, app, reduced } = R;
  const A = ATL, C = () => A.C;
  const q = (s, r) => (r || document).querySelector(s), qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const DRAFT = 'rasta2-atl-draft';
  const BLD = {}; /* the necklace and bracelet builder fills this (describe, open, active, act) */
  const on = () => C().on !== false;
  const itemsList = () => Object.keys(C().items || {}).map(Number).filter((id) => A.itemOf(id) && byId(id));
  const plateOn = () => on() && C().plate.on !== false;
  const ic = {
    plate: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M5 4.5 12 11l7-6.5"/><circle cx="12" cy="15" r="4.5"/><path d="M10.2 15.4c.6-.9 1.3-1.3 1.8-1.3.8 0 .8.9 0 1.5"/></svg>',
    gem: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true"><path d="M7 4.5h10l3.5 5L12 20 3.5 9.5z"/><path d="M3.5 9.5h17M9.5 4.5 8 9.5l4 10.5 4-10.5-1.5-5"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    hand: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16M6 20v-6l4-3 4 3v6M10 20v-4h4v4M14 7l2-3 2 3-2 2z"/></svg>'
  };
  const shapeIcon = (k) => A.shapeSvg(k);
  const gemCss = (hex) => `--g:${hex || '#E9ECF1'}`;
  const toast2 = (t) => toast(t);
  const fmm = (x) => faDec(Math.round(x * 2) / 2);
  /* the picture saved with an order: square, the piece filling it (a small ring in a big photo is cropped closer) */
  const dataUrl = (cv, max, tight) => {
    let sx = 0, sy = 0, sw = cv.width, sh = cv.height;
    if (tight) {
      const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; if (Math.min(d[i], d[i + 1], d[i + 2]) < 228) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      if (x1 > x0 && y1 > y0) { const side = Math.min(W, Math.max(x1 - x0, y1 - y0) * 1.3), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; sw = sh = side; sx = Math.min(W - side, Math.max(0, cx - side / 2)); sy = Math.min(H - side, Math.max(0, cy - side / 2)); }
    }
    const M = max || 640, c = A.mk(M, Math.round(M * sh / sw)), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, sx, sy, sw, sh, 0, 0, c.width, c.height);
    try { return c.toDataURL('image/jpeg', 0.86); } catch (e) { return ''; }
  };

  /* ============ 1. product page ============ */
  let PS = null; /* { pid, it, sel:{stone,chain,metal,len}, ctaSave, availSave, tok } */
  const curMetal = () => { const b = q('.metal [aria-checked="true"]'); return b ? b.dataset.m : null; };
  const curVar = (p) => { const vs = varsOf(p); return vs[typeof R.pdpVi === 'number' && R.pdpPid === p.id ? R.pdpVi : 0] || vs[0]; };
  /* a group's options → stone types (in order), each with its colour options */
  function stoneTypes(g) {
    const t = []; g.opts.forEach((o, i) => { const st = A.stoneOf(o.s); if (!st) return; let e = t.find((x) => x.s === o.s); if (!e) t.push(e = { s: o.s, n: st.n, opts: [] }); e.opts.push({ i, c: o.c, col: A.colorOf(st, o.c) }); });
    return t;
  }
  const groups = (it) => A.groupsOf(it);
  const gSel = (gi) => A.selG(PS.it, PS.sel, gi);
  /* a close-up of the real photo, centred on the point (fx, fy), k times larger */
  const zoom = (src, fx, fy, k) => `<i class="zm" style="background-image:url('${src}');background-size:${k * 100}%;background-position:${Math.min(100, Math.max(0, ((fx * k - 0.5) / (k - 1)) * 100))}% ${Math.min(100, Math.max(0, ((fy * k - 0.5) / (k - 1)) * 100))}%"></i>`;
  function chainThumb(p, it, o) {
    if (o.k === 'orig') { const [bx, by] = it.chain.ends ? it.chain.ends[0] : it.chain.bail; return zoom(IMG(p.img), bx, Math.max(0, by - 0.12), 3.2); }
    const ch = A.chainOf(o.k); if (!ch) return '';
    if (ch.kind === 'pearl') return zoom(IMG(ch.src), ch.pearl[0], ch.pearl[1], 0.5 / Math.max(0.01, ch.pearl[2]) * 0.62);
    const [ax, ay] = ch.anchor; return zoom(IMG(ch.src), ax, Math.max(0, ay - 0.12), 3.2);
  }
  /* a little map of the piece's stones, left to right as in the photo, in their chosen colours; this group's ringed */
  function gemMap(it, gi) {
    const G = it.gems; if (!G || !G.slots) return '';
    const col = {}; G.groups.forEach((g, k) => { const o = g.opts[gSel(k)], c = o ? A.colorOf(A.stoneOf(o.s), o.c) : null; (g.slots || []).forEach((si) => { col[si] = [k, c && c.c]; }); });
    return `<span class="atl-map" aria-hidden="true">${G.slots.map((s, i) => [s[0], i]).sort((a, b) => b[0] - a[0]).map(([, i]) => `<i class="gem${col[i] && col[i][0] === gi ? ' me' : ''}" style="${gemCss(col[i] && col[i][1])}"></i>`).join('')}</span>`;
  }
  function studioHTML(p, it) {
    const sel = PS.sel, gs = groups(it), many = gs.length > 1; let h = '';
    gs.forEach((g, gi) => {
      if (g.opts.length < 2) return;
      const cur = g.opts[gSel(gi)] || g.opts[0], ts = stoneTypes(g), cg = ts.find((x) => x.s === cur.s) || ts[0], lab = many ? g.n : 'نگین', sid = `atl-sl${gi}`;
      h += `<div class="atl-g" role="group" aria-labelledby="${sid}"><span class="kick" id="${sid}">${many ? gemMap(it, gi) : ''}${esc(lab)}: <b id="atl-sn${gi}">${esc(A.gemName(it, gi, gSel(gi)))}</b></span>
<div class="atl-ops" role="radiogroup" aria-label="${esc(lab)}، نوع نگین">${ts.map((x) => { const c0 = x.opts.find((y) => y.i === gSel(gi)) || x.opts[0]; return `<button class="atl-op${x.s === cg.s ? ' on' : ''}" type="button" role="radio" aria-checked="${x.s === cg.s}" data-atl="st" data-g="${gi}" data-i="${c0.i}"><i class="gem" style="${gemCss(c0.col && c0.col.c)}"></i>${esc(x.n)}</button>`; }).join('')}</div>
${cg.opts.length > 1 ? `<div class="atl-dots" role="radiogroup" aria-label="رنگ ${esc(cg.n)}">${cg.opts.map((y) => `<button class="atl-dot${y.i === gSel(gi) ? ' on' : ''}" type="button" role="radio" aria-checked="${y.i === gSel(gi)}" data-atl="st" data-g="${gi}" data-i="${y.i}" aria-label="${esc(y.col ? y.col.n : '')}" title="${esc(y.col ? y.col.n : '')}"><i class="gem" style="${gemCss(y.col && y.col.c)}"></i></button>`).join('')}</div>` : ''}</div>`;
    });
    const cuts = A.cutsOf(it);
    if (cuts.length > 1) {
      const ci = A.selCut(it, sel), g0 = gs[0], o0 = g0 ? g0.opts[gSel(0)] : null, col = o0 ? A.colorOf(A.stoneOf(o0.s), o0.c) : null;
      h += `<div class="atl-g" role="group" aria-labelledby="atl-cutl"><span class="kick" id="atl-cutl">تراش نگین: <b id="atl-cutn">${esc(A.cutName(cuts[ci].k))}</b></span>
<div class="atl-cuts" role="radiogroup" aria-label="تراش نگین" style="${gemCss(col && col.c)}">${cuts.map((c, i) => `<button class="atl-cut${i === ci ? ' on' : ''}" type="button" role="radio" aria-checked="${i === ci}" data-atl="cut" data-i="${i}">${A.cutSvg(c.k, 30)}<small>${esc(A.cutName(c.k))}</small></button>`).join('')}</div>
<p class="atl-sub2">قاب دور نگین هم به شکل همان تراش ساخته می‌شود.</p></div>`;
    }
    if (it.chain && it.chain.opts.length > 1) {
      h += `<div class="atl-g" role="group" aria-labelledby="atl-cl"><span class="kick" id="atl-cl">زنجیر: <b id="atl-cn">${esc(A.optName(it, 'chain', sel.chain))}</b></span>
<div class="atl-chs" role="radiogroup" aria-label="زنجیر">${it.chain.opts.map((o, i) => `<button class="atl-ch${i === sel.chain ? ' on' : ''}" type="button" role="radio" aria-checked="${i === sel.chain}" data-atl="ch" data-i="${i}"><span class="th">${chainThumb(p, it, o)}</span><span class="nm">${esc(o.k === 'orig' ? 'خود قطعه' : (A.chainOf(o.k) || {}).n || '')}</span></button>`).join('')}</div></div>`;
    }
    if (buildOn() && A.pendants().some((pe) => pe.pid === p.id)) h += `<a class="atl-tobuild" href="#d-${enc({ k: 'b', d: { t: 'neck', pend: p.id } })}">${ic.gem}<span>این آویز را در <b>سازنده</b> با زنجیر و طول دلخواه، یا روی دستبند ببینید</span>${R.I.left || ''}</a>`;
    const what = [gs.some((g) => g.opts.length > 1) && 'نگین', cuts.length > 1 && 'تراش نگین', it.metal && it.metal.recolor && (p.metals || []).length > 1 && 'رنگ طلا', it.chain && 'زنجیر'].filter(Boolean).join('، ').replace(/، ([^،]+)$/, ' و $1');
    return h ? `<div class="atl-studio" id="atl-studio">${h}${studioActs()}<p class="atl-fine">${ic.eye}<span>عکس بالا عکس واقعی همین قطعه است؛ ${what} روی همان عکس عوض می‌شود.</span></p></div>` : '';
  }
  function enhanceProduct(p) {
    const it = A.itemOf(p.id); if (!on() || !it || q('#atl-studio')) return;
    const gs = groups(it), g0 = gs.map((g) => Math.max(0, g.opts.findIndex((o) => o.def))), cut0 = A.selCut(it, {}), ch0 = it.chain ? Math.max(0, it.chain.opts.findIndex((o) => o.def)) : 0;
    PS = { pid: p.id, it, sel: { g: g0.slice(), cut: cut0, chain: ch0, metal: curMetal() || p.metal }, def: { g: g0.slice(), cut: cut0, chain: ch0 }, tok: 0, ctas: {} };
    let opened = null; if (PEND && PEND.k === 'p' && +PEND.i === p.id) { opened = selOf(PEND, it); PS.sel.g = opened.g; PS.sel.cut = opened.cut; PS.sel.chain = opened.chain; } PEND = null;
    const metalRow = q('.pd-i .metal'), anchor = metalRow ? metalRow.parentElement : q('.pd-i #pbox');
    if (!anchor) return;
    anchor.insertAdjacentHTML('afterend', studioHTML(p, it));
    /* the live picture sits over the first photo */
    const im = q('#gal .im'); if (im && !q('#atl-live')) { im.classList.add('atl-host'); im.insertAdjacentHTML('beforeend', '<canvas id="atl-live" class="atl-live" aria-hidden="true"></canvas><span class="atl-busy" id="atl-busy" aria-hidden="true"></span>' + (it.gems ? '<span class="atl-loupe" id="atl-loupe" aria-hidden="true"><canvas></canvas></span>' : '')); }
    ['#pd-cta', '#pb-cta'].forEach((id) => { const el = q(id); if (el) PS.ctas[id] = el.innerHTML; });
    const av = q('.pd-i .avail'); if (av) PS.avail = [av.className, av.textContent];
    if (opened && opened.metal && opened.metal !== curMetal() && (p.metals || []).includes(opened.metal)) { const mb = q(`.metal [data-m="${opened.metal}"]`); if (mb) mb.click(); }
    refresh(p, false);
    if (opened) { toast('طرح باز شد؛ هر چیزی را خواستید عوض کنید یا سفارش دهید.'); const st = q('#atl-studio'); if (st && !app.matches) st.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' }); }
  }
  const isDef = () => PS && PS.sel.g.every((v, i) => v === PS.def.g[i]) && PS.sel.cut === PS.def.cut && PS.sel.chain === PS.def.chain && (!PS.it.metal || !PS.it.metal.recolor || PS.sel.metal === byId(PS.pid).metal);
  async function refresh(p, draw = true) {
    if (!PS || PS.pid !== p.id) return;
    const it = PS.it, s = PS.sel; s.metal = curMetal() || p.metal;
    /* labels */
    groups(it).forEach((g, gi) => { const n = q('#atl-sn' + gi); if (n) n.textContent = A.gemName(it, gi, gSel(gi)); });
    const cn = q('#atl-cutn'), cuts = A.cutsOf(it); if (cn && cuts.length) cn.textContent = A.cutName(cuts[A.selCut(it, s)].k);
    if (it.chain) { const n = q('#atl-cn'); if (n) n.textContent = A.optName(it, 'chain', s.chain); }
    /* price and weight */
    const v = curVar(p), pr = A.itemPrice(p, it, s, v), bx = q('#pbox');
    if (bx) { const pc = priceCalc(p, v); bx.innerHTML = pboxHTML(Object.assign({}, v, { w: Math.round(pr.w * 100) / 100 }), Object.assign({}, pc, { total: pr.total, d: isDef() ? pc.d : 0 })); }
    /* buttons: the photographed piece is bought as usual; any change is made to order */
    const def = isDef(), av = q('.pd-i .avail'), acts = q('#atl-acts'); if (acts) acts.hidden = def;
    if (def) { Object.entries(PS.ctas).forEach(([id, h]) => { const el = q(id); if (el && el.dataset.atl) { el.innerHTML = h; delete el.dataset.atl; } }); if (av && PS.avail) { av.className = PS.avail[0]; av.textContent = PS.avail[1]; } }
    else {
      [['#pd-cta', 'btn block add-inline'], ['#pb-cta', 'btn']].forEach(([id, cls]) => { const el = q(id); if (!el) return; if (!el.dataset.atl) PS.ctas[id] = el.innerHTML; el.dataset.atl = '1'; el.innerHTML = `<button class="${cls}" type="button" data-atl="order">سفارش ساخت با این انتخاب</button>`; });
      if (av) { av.className = 'avail'; av.textContent = `ساخت در کارگاه رستا پس از سفارش؛ حدود ${fa(+C().plate.days || 7)} روز کاری`; }
    }
    if (!draw) { if (!def) paint(p); return; }
    paint(p);
  }
  async function paint(p) {
    const cv = q('#atl-live'), busy = q('#atl-busy'), host = q('#gal .im.atl-host'); if (!cv || !PS) return;
    const tok = ++PS.tok;
    if (isDef()) { cv.classList.remove('on'); const L = q('#atl-loupe'); if (L) L.classList.remove('on'); return; }
    const g = q('#gal'); if (g && g.scrollLeft !== 0) g.scrollTo({ left: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
    if (busy) busy.classList.add('on');
    try {
      const out = await A.renderItem(p, PS.it, PS.sel, 900);
      if (tok !== PS.tok) return;
      cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0); cv.classList.add('on');
      loupe(out);
    } catch (e) { console.warn(e); }
    if (busy && tok === PS.tok) busy.classList.remove('on');
    if (host) host.classList.add('ld');
  }
  /* the stones, closer: a round close-up of the same worked photo, centred on the stones */
  function loupe(out) {
    const L = q('#atl-loupe'); if (!L || !PS || !PS.it.gems) return;
    const G = PS.it.gems, sl = G.slots || []; if (!sl.length) return;
    const W = out.width, xs = sl.map((s) => s[0]), z = G.zoom || [];
    const cx = (z[0] || (Math.min(...xs) + Math.max(...xs)) / 2) * W, cy = (z[1] || sl.reduce((a, s) => a + s[1], 0) / sl.length) * W;
    const span = Math.max(...sl.map((s) => s[0] + s[2])) - Math.min(...sl.map((s) => s[0] - s[2])), side = (z[2] ? 1 / z[2] : Math.min(0.34, Math.max(0.16, span * 0.62 + 0.11))) * W;
    const c = L.querySelector('canvas'), px = Math.round(Math.min(640, (L.clientWidth || 200) * Math.min(2, devicePixelRatio || 1)));
    c.width = c.height = px; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, px, px); x.imageSmoothingQuality = 'high';
    x.drawImage(out, cx - side / 2, cy - side / 2, side, side, 0, 0, px, px);
    L.classList.add('on');
  }
  function pick(kind, i, gi) {
    const p = byId(PS.pid); if (!p) return;
    if (kind === 'stone') PS.sel.g[gi || 0] = i; else PS.sel[kind] = i;
    const box = q('#atl-studio'); if (box) { box.outerHTML = studioHTML(p, PS.it); }
    buzz(); refresh(p);
  }

  /* ---------- order: name, mobile with SMS code, then a custom order with the preview ---------- */
  let ORD = null;
  function orderSheet(o) {
    ORD = o; const a = me();
    openSheet(o.title, `<form class="login atl-of" id="atl-of" novalidate>
<div class="added"><span class="im"><img src="${o.img}" alt=""></span><div><b>${esc(o.name)}</b>${o.lines.map((l) => `<span>${esc(l)}</span>`).join('')}<span class="atl-op-pr">قیمت تقریبی ${money(o.total)}</span></div></div>
<p>رستا همین طرح را در کارگاه می‌سازد. پیش از ساخت، طرح نهایی و قیمت دقیق را با نرخ روز برایتان می‌فرستیم تا در حسابتان تأیید کنید؛ تا آن موقع پرداختی لازم نیست.</p>
<label for="atl-n">نام و نام خانوادگی<input id="atl-n" name="fullname" autocomplete="name" value="${esc((a && a.name) || '')}"></label><span class="err" id="e-atln" role="alert"></span>
<label for="atl-p">شماره‌ی موبایل<input id="atl-p" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="۰۹۱۲ ۰۰۰ ۰۰۰۰" value="${a ? esc(phFa(a.phone)) : ''}"></label><span class="err" id="e-atlp" role="alert"></span>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<label class="chk share"><input type="checkbox" id="atl-s"><span>اجازه می‌دهم عکس قطعه‌ام بعد از ساخت، بدون نام و شماره‌ام، در «نمونه‌کارها»ی سایت رستا نمایش داده شود.</span></label>
<button class="btn block" type="submit">ثبت سفارش ساخت</button></form>`, !app.matches);
    setTimeout(() => { const i = q(a && a.name ? '#atl-p' : '#atl-n'); if (i && !i.value) i.focus(); }, 150);
  }
  function orderSubmit(f) {
    if (!ORD || f.querySelector('[name="website"]').value) return;
    const name = f.querySelector('#atl-n').value.trim(), phone = normPh(f.querySelector('#atl-p').value);
    q('#e-atln').textContent = name ? '' : 'نام خود را بنویسید.';
    q('#e-atlp').textContent = /^09\d{9}$/.test(phone) ? '' : 'شماره‌ی موبایل را کامل بنویسید؛ مثل ۰۹۱۲۰۰۰۰۰۰۰.';
    if (!name) { f.querySelector('#atl-n').focus(); return; } if (!/^09\d{9}$/.test(phone)) { f.querySelector('#atl-p').focus(); return; }
    const o = ORD, share = !!(f.querySelector('#atl-s') || {}).checked, go = () => saveReq(o, name, phone, share);
    if (session() === phone) { const ac = accGet(phone); if (ac && !ac.name) { ac.name = name; accPut(ac); } closeSheet(); go(); }
    else otpStart(phone, 'برای ثبت سفارش، شماره‌ی موبایلتان را تأیید کنید. حساب رستای شما با همین شماره ساخته می‌شود.', (ph) => { R.setNew(accGet(ph) ? null : ph); logIn(ph, name); go(); });
  }
  function saveReq(o, name, phone, share) {
    const r = Object.assign({ id: String(Date.now()).slice(-6), at: Date.now(), status: 'review', when: '', channel: '', ctime: '', name, phone, share: { ok: share, at: Date.now(), by: 'customer' } }, o.req);
    const list = allReqs(); list.unshift(r);
    if (!putReqs(list)) { r.photos = []; r.noPhotos = true; list[0] = r; if (!putReqs(list)) { toast2('ذخیره‌ی سفارش ممکن نشد. دوباره امتحان کنید.'); return; } }
    ORD = null; R.setSent(r.id); location.hash = '#req-' + r.id;
  }
  async function productOrder() {
    const p = byId(PS.pid), it = PS.it, s = PS.sel; if (!p) return;
    /* a ring or bracelet needs its size first, as with a custom size order */
    const kind = R.pzKind ? R.pzKind(p) : '', K = SIZEK[kind]; let sizeTxt = '';
    if (K) {
      const inp = q('#pz-in'), n = inp ? sizeNum(inp.value, kind) : NaN;
      if (!(n >= K.min && n <= K.max)) { if (inp) { inp.setAttribute('aria-invalid', 'true'); inp.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' }); inp.focus({ preventScroll: true }); const nt = q('#pz-st'); if (nt) { nt.className = 'pz-st bad'; nt.textContent = `برای ساخت، ${K.n} را بنویسید یا با «سایزم را نمی‌دانم» پیدا کنید.`; } } else toast2(`${K.n} را بنویسید.`); return; }
      sizeTxt = K.show(n);
    }
    const v = curVar(p), pr = A.itemPrice(p, it, s, v), cv = q('#atl-live');
    let img = IMG(p.img); if (cv && cv.classList.contains('on')) img = dataUrl(cv, 640, true); else { try { img = dataUrl(await A.renderItem(p, it, s, 900), 640, true); } catch (e) { /* keep photo */ } }
    const gs = groups(it), many = gs.length > 1, stone = gs.length ? A.stoneLine(it, s) : '', chain = it.chain ? A.optName(it, 'chain', s.chain) : '', metal = 'طلای ' + metalName(s.metal);
    const cuts = A.cutsOf(it), ci = A.selCut(it, s), cutN = ci >= 0 ? A.cutName(cuts[ci].k) : '';
    const changes = gs.map((g, gi) => s.g[gi] !== PS.def.g[gi] && (many ? g.n + ' ' : 'نگین ') + A.gemName(it, gi, s.g[gi])).concat([ci >= 0 && s.cut !== PS.def.cut && 'تراش ' + cutN, it.chain && s.chain !== PS.def.chain && chain, s.metal !== p.metal && metal]).filter(Boolean);
    const lines = [`${metal} ${fa(v.k)} عیار، حدود ${fw(Math.round(pr.w * 10) / 10)} گرم`].concat(gs.map((g, gi) => (many ? g.n : 'نگین') + ': ' + A.gemName(it, gi, s.g[gi])), ci >= 0 ? ['تراش نگین: ' + cutN] : [], chain ? ['زنجیر: ' + chain] : [], sizeTxt ? [sizeTxt] : []);
    orderSheet({ title: 'سفارش ساخت با انتخاب شما', name: p.name, img, lines, total: pr.total,
      req: { kind: 'atelier', type: CAT2TYPE[p.cat] || (catOf(p.cat) || {}).name || 'سایر', karat: fa(v.k) + ' عیار', metal, stone, weight: `حدود ${fw(Math.round(pr.w * 10) / 10)} گرم`, size: sizeTxt, chain: it.chain ? chain : '',
        desc: `«${p.name}» با ${changes.join('، ') || 'انتخاب مشتری'}. قیمت تقریبی هنگام سفارش: ${tmn(pr.total)} تومان.`, ref: p.id, photos: img.startsWith('data:') ? [img] : [],
        product: { id: p.id, name: p.name, slug: p.slug, cat: p.cat, img: p.img, karat: v.k, metal: s.metal, w: v.w },
        atl: { pid: p.id, stone: it.stone ? Object.assign({}, it.stone.opts[s.g[0]]) : null, gems: gs.map((g, gi) => ({ n: g.n, opt: Object.assign({}, g.opts[s.g[gi]]), name: A.gemName(it, gi, s.g[gi]) })), cut: ci >= 0 ? { k: cuts[ci].k, n: cutN } : null, chain: it.chain ? Object.assign({}, it.chain.opts[s.chain]) : null, metal: s.metal, price: pr.total, w: pr.w } } });
  }

  /* ============ 2. #atelier ============ */
  function hubView() {
    const pc = C().page, ids = itemsList();
    const pl = plateOn() ? `<a class="atl-feat" href="#plate"><span class="im"><canvas id="atl-hub-cv" aria-hidden="true"></canvas></span><span class="tx"><span class="kick">${ic.plate}طراحی پلاک</span><b>نوشته‌ی شما، از طلا</b><small>یک نام یا یک تاریخ، فارسی یا انگلیسی، با فونت دلخواه؛ تنها یا روی پلاک دایره، قلب، مربع و شکل‌های دیگر. پیش‌نمایش به اندازه‌ی واقعی است.</small><span class="cta">شروع طراحی</span></span></a>` : '';
    const grid = ids.length ? `<section class="sec" aria-labelledby="atl-h2"><h2 class="t-sec" id="atl-h2">قطعه‌هایی که خودتان می‌سازید</h2><p class="atl-sub">نگین، تراش نگین، رنگ طلا یا زنجیر را عوض کنید؛ تغییر را روی عکس واقعی همان قطعه می‌بینید.</p><div class="wrap grid atl-grid">${ids.map((id) => { const p = byId(id), it = A.itemOf(id); const tags = [A.groupsOf(it).some((g) => g.opts.length > 1) && 'نگین', A.cutsOf(it).length > 1 && 'تراش', it.metal && it.metal.recolor && p.metals.length > 1 && 'رنگ طلا', it.chain && it.chain.opts.length > 1 && 'زنجیر'].filter(Boolean); return pcard(p).replace('<span class="sub">', `<span class="atl-tag">${ic.gem}${tags.join('، ')} به انتخاب شما</span><span class="sub">`); }).join('')}</div></section>` : '';
    const how = `<section class="wrap atl-how" aria-label="ساخت در آتلیه"><ol><li><b>انتخاب کنید</b><span>نگین، رنگ طلا، زنجیر یا نوشته‌ی پلاک را خودتان انتخاب می‌کنید.</span></li><li><b>همان را ببینید</b><span>هر تغییر را همان لحظه روی عکس واقعی قطعه یا پیش‌نمایش به اندازه‌ی واقعی می‌بینید.</span></li><li><b>تأیید و ساخت</b><span>طرح نهایی و قیمت دقیق را پیش از ساخت در حسابتان تأیید می‌کنید و رستا آن را در کارگاه می‌سازد.</span></li></ol></section>`;
    const bl = buildOn() ? `<a class="atl-feat atl-feat2" href="#build"><span class="im"><canvas id="atl-hub-bcv" aria-hidden="true"></canvas></span><span class="tx"><span class="kick">${ic.gem}سازنده</span><b>گردنبند و دستبند را خودتان بسازید</b><small>آویز را انتخاب کنید، زنجیر و طولش را عوض کنید، یا آن را روی دستبند بگذارید؛ همه روی عکس واقعی قطعه‌ها، با قیمت امروز.</small><span class="cta">شروع ساختن</span></span></a>` : '';
    return banHTML('atelier', esc(pc.title), esc(pc.kick), null, plateOn() ? '<a class="cta" href="#plate">طراحی پلاک</a>' : '') + `<div class="wrap atl-hub">${pl}${bl}</div>${grid}${how}`;
  }
  async function hubAfter() {
    const bc = q('#atl-hub-bcv'); if (bc) A.renderBuild(bfix(BDEF()), 900).then((o) => { if (!q('#atl-hub-bcv')) return; bc.width = o.width; bc.height = o.height; bc.getContext('2d').drawImage(o, 0, 0); bc.classList.add('on'); }).catch(() => {});
    const cv = q('#atl-hub-cv'); if (!cv) return;
    const d = draft(), on1 = fontsOn(true).concat(fontsOn(false)), f = d.text && on1.some((x) => x.k === d.font) ? d.font : (on1.find((x) => x.k === 'nastaliq') || on1[0] || { k: 'nastaliq' }).k;
    await A.loadFont(f);
    const px = Math.min(1000, Math.round((cv.clientWidth || 480) * Math.min(2, devicePixelRatio || 1)));
    if (!q('#atl-hub-cv')) return;
    A.renderPlate(cv, Object.assign({}, d, { text: d.text || 'نیلوفر', font: f, px }));
    cv.classList.add('on');
  }

  /* ============ 3. #plate — the designer ============ */
  const DEF_D = { text: '', text2: '', font: 'nastaliq', style: 'cut', shape: 'circle', mode: 'engrave', rim: false, sizeK: 'm', metal: 'zard', chain: 'cable', len: 45 };
  const draft = () => { let d = null; try { d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { d = null; } return Object.assign({}, DEF_D, d || {}); };
  const saveDraft = () => { try { localStorage.setItem(DRAFT, JSON.stringify(PD)); } catch (e) { /* demo */ } };
  let PD = null, PR = null, pdT = null, pdTok = 0;
  const fontsOn = (fa1) => { const P = C().plate; return P.fonts.filter((x) => x.on).map((x) => Object.assign({}, A.fontOf(x.k), { n: x.n || (A.fontOf(x.k) || {}).n })).filter((f) => f.k && !!f.fa === !!fa1); };
  const shapesOn = () => C().plate.shapes.filter((x) => x.on && A.shapeOf(x.k)).map((x) => Object.assign({}, A.shapeOf(x.k), { n: x.n || A.shapeOf(x.k).n }));
  const chainsOn = () => C().plate.chains.filter((x) => x.on);
  const CHN = { cable: 'کابلی ظریف', cableB: 'کابلی درشت', none: 'بدون زنجیر' };
  const maxLen = () => ((PD.lang || 'fa') === 'fa' ? +C().plate.maxFa || 10 : +C().plate.maxEn || 12);
  /* only letters, digits, a space, the half-space and a few marks; one script per line */
  const clean = (t) => String(t || '').replace(/[^؀-ۿa-zA-Z0-9۰-۹‌ &.'\-]/g, '').replace(/\s+/g, ' ').slice(0, 24);
  const letters = (t) => String(t || '').replace(/[\s‌.'\-&]/g, '').length;
  function plateView() {
    PD = draft(); const P = C().plate, l = PD.text ? (A.isFa(PD.text) ? 'fa' : 'en') : (A.fontOf(PD.font) || {}).fa ? 'fa' : 'en'; PD.lang = l;
    const st = P.styles || {}, md = P.modes || {}, shapes = shapesOn(), chains = chainsOn();
    const fl = fontsOn(l === 'fa'); if (!fl.some((f) => f.k === PD.font) && fl[0]) PD.font = fl[0].k;
    if (!st.plate) PD.style = 'cut'; if (!st.cut) PD.style = 'plate';
    if (!shapes.some((s) => s.k === PD.shape) && shapes[0]) PD.shape = shapes[0].k;
    if (!P.metals.includes(PD.metal)) PD.metal = P.metals[0] || 'zard';
    if (!chains.some((c) => c.k === PD.chain) && chains[0]) PD.chain = chains[0].k;
    const sec = (n, t, body, id) => `<section class="atl-s" aria-labelledby="atl-s${n}"${id ? ` id="${id}"` : ''}><h2 id="atl-s${n}"><span>${fa(n)}</span>${t}</h2>${body}</section>`;
    const fonts = (lg) => fontsOn(lg === 'fa').map((f) => `<button class="atl-ft${f.k === PD.font ? ' on' : ''}" type="button" role="radio" aria-checked="${f.k === PD.font}" data-atl="font" data-k="${f.k}"><span class="s" style="font-family:'atl-${f.k}';font-weight:${f.w || 400}">${esc(PD.text && A.isFa(PD.text) === !!f.fa ? PD.text : f.sample)}</span><small>${esc(f.n)}</small></button>`).join('');
    const chainLen = (c) => (c && c.len && c.len.length ? `<div class="atl-ops sm" role="radiogroup" aria-label="طول زنجیر">${c.len.map((n) => `<button class="atl-op${+n === +PD.len ? ' on' : ''}" type="button" role="radio" aria-checked="${+n === +PD.len}" data-atl="len" data-v="${n}">${fa(n)} سانتی‌متر</button>`).join('')}</div>` : '');
    const curCh = chains.find((c) => c.k === PD.chain);
    return `<div class="wrap crumbs"><a href="#atelier">${esc(C().page.title)}</a> / <span>طراحی پلاک</span></div>
<div class="wrap atl-pd">
  <div class="atl-stage" id="atl-stage">
    <div class="atl-cvw"><canvas id="atl-cv" role="img" aria-label="پیش‌نمایش پلاک"></canvas><span class="atl-busy" id="atl-pbusy" aria-hidden="true"></span><span class="atl-scale" id="atl-scale" aria-hidden="true"></span></div>
    <p class="atl-dim" id="atl-dim" aria-live="polite"></p>
    <p class="atl-note" id="atl-note" aria-live="polite"></p>
  </div>
  <div class="atl-form">
    <div class="atl-head"><span class="kick">${esc(C().page.title)}</span><h1>طراحی پلاک</h1><p>نوشته‌ی دلخواهتان را بنویسید و فونت و شکل را انتخاب کنید. پیش‌نمایش به اندازه‌ی واقعی است؛ رستا همان را در کارگاه از طلای ${fa(P.karat || 18)} عیار می‌سازد.</p></div>
    ${sec(1, 'نوشته', `<div class="atl-seg atl-lang" role="tablist" aria-label="زبان نوشته"><button type="button" role="tab" aria-selected="${l === 'fa'}" data-atl="lang" data-v="fa">فارسی</button><button type="button" role="tab" aria-selected="${l === 'en'}" data-atl="lang" data-v="en">English</button></div>
<label class="fld atl-in${l === 'en' ? ' en' : ''}" id="atl-inl"><span class="sr">نوشته‌ی پلاک</span><input id="atl-t" value="${esc(PD.text)}" placeholder="${l === 'fa' ? 'مثلاً نیلوفر' : 'e.g. Nilou'}" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="24" dir="${l === 'fa' ? 'rtl' : 'ltr'}" lang="${l}" aria-describedby="atl-tc"><span class="atl-cnt" id="atl-tc"></span></label><span class="err" id="e-atlt" role="alert"></span>`)}
    ${sec(2, 'فونت', `<div class="atl-fts" id="atl-fts" role="radiogroup" aria-label="فونت">${fonts(l)}</div>`)}
    ${st.cut && st.plate ? sec(3, 'شکل', `<div class="atl-seg atl-style" role="radiogroup" aria-label="شکل پلاک"><button type="button" role="radio" aria-checked="${PD.style === 'cut'}" data-atl="style" data-v="cut">فقط نوشته</button><button type="button" role="radio" aria-checked="${PD.style === 'plate'}" data-atl="style" data-v="plate">روی پلاک</button></div><div id="atl-plate-o"${PD.style === 'plate' ? '' : ' hidden'}>
<div class="atl-shps" role="radiogroup" aria-label="شکل پلاک">${shapes.map((s) => `<button class="atl-shp${s.k === PD.shape ? ' on' : ''}" type="button" role="radio" aria-checked="${s.k === PD.shape}" data-atl="shape" data-k="${s.k}">${shapeIcon(s.k)}<small>${esc(s.n)}</small></button>`).join('')}</div>
${md.engrave && md.raised ? `<div class="atl-row"><span class="kick">نوشته روی پلاک</span><div class="atl-ops sm" role="radiogroup" aria-label="نوشته روی پلاک"><button class="atl-op${PD.mode === 'engrave' ? ' on' : ''}" type="button" role="radio" aria-checked="${PD.mode === 'engrave'}" data-atl="mode" data-v="engrave">حکاکی</button><button class="atl-op${PD.mode === 'raised' ? ' on' : ''}" type="button" role="radio" aria-checked="${PD.mode === 'raised'}" data-atl="mode" data-v="raised">برجسته</button></div></div>` : ''}
<label class="chk atl-rim"><input type="checkbox" id="atl-rim"${PD.rim ? ' checked' : ''}><span>حاشیه‌ی برجسته دور پلاک</span></label>
<label class="fld atl-in sm"><span>خط دوم <small>(اختیاری؛ مثلاً یک تاریخ)</small></span><input id="atl-t2" value="${esc(PD.text2)}" placeholder="مثلاً ۱۴۰۳/۰۶/۲۱" autocomplete="off" maxlength="14" dir="auto"></label></div>`, 'atl-sec-shape') : ''}
    ${sec(st.cut && st.plate ? 4 : 3, 'اندازه', `<div class="atl-ops" role="radiogroup" aria-label="اندازه">${[['s', 'کوچک'], ['m', 'متوسط'], ['l', 'بزرگ']].map(([k, n]) => `<button class="atl-op${PD.sizeK === k ? ' on' : ''}" type="button" role="radio" aria-checked="${PD.sizeK === k}" data-atl="size" data-v="${k}">${n}</button>`).join('')}</div><p class="atl-hint" id="atl-szh"></p>`)}
    ${sec(st.cut && st.plate ? 5 : 4, 'رنگ طلا', `<div class="metal atl-metal" role="radiogroup" aria-label="رنگ طلا">${METALS.filter((m) => P.metals.includes(m.k)).map((m) => `<button type="button" role="radio" data-atl="metal" data-m="${m.k}" aria-checked="${m.k === PD.metal}" aria-label="طلای ${m.n}" style="--c:${m.c}"></button>`).join('')}<span class="atl-mn" id="atl-mn">طلای ${metalName(PD.metal)}</span></div>`)}
    ${chains.length ? sec(st.cut && st.plate ? 6 : 5, 'زنجیر', `<div class="atl-ops" role="radiogroup" aria-label="زنجیر">${chains.map((c) => `<button class="atl-op${c.k === PD.chain ? ' on' : ''}" type="button" role="radio" aria-checked="${c.k === PD.chain}" data-atl="chain" data-v="${c.k}">${CHN[c.k] || c.k}</button>`).join('')}</div><div id="atl-lens">${PD.chain !== 'none' ? chainLen(curCh) : ''}</div>`) : ''}
    <div class="atl-sum" id="atl-sum"></div>
    <div class="atl-cta"><button class="btn block" type="button" data-atl="plate-order">ثبت سفارش ساخت</button><div class="atl-acts"><button class="atl-act" type="button" data-atl="save">${R.I.heartS || ''}<span>ذخیره در طرح‌های من</span></button><button class="atl-act" type="button" data-atl="share">${R.I.share || ''}<span>اشتراک طرح</span></button></div><p class="atl-fine">${ic.hand}<span>طرح نهایی و قیمت دقیق را پیش از ساخت برایتان می‌فرستیم تا تأیید کنید. ساخت حدود ${fa(+P.days || 7)} روز کاری.</span></p></div>
  </div>
</div>
<div class="atl-bar" id="atl-bar"><span><small>قیمت تقریبی</small><b id="atl-barp"></b></span><button class="sq atl-bsave" type="button" data-atl="save" aria-label="ذخیره در طرح‌های من">${R.I.heartS || ''}</button><button class="btn" type="button" data-atl="plate-order">ثبت سفارش</button></div>`;
  }
  function pdOpts(px) { return Object.assign({}, PD, { text: PD.text, px, thick: C().plate.thick }); }
  function pdSchedule(fast) { clearTimeout(pdT); pdT = setTimeout(pdRender, fast ? 0 : 140); const b = q('#atl-pbusy'); if (b) b.classList.add('on'); }
  async function pdRender() {
    const cv = q('#atl-cv'); if (!cv || !PD) return;
    const tok = ++pdTok, f = A.fontOf(PD.font);
    await A.loadFont(PD.font); if (tok !== pdTok || !q('#atl-cv')) return;
    const px = Math.min(1000, Math.max(560, Math.round((cv.clientWidth || 420) * Math.min(2, devicePixelRatio || 1))));
    const r = A.renderPlate(cv, pdOpts(px)); PR = r; cv.classList.add('on');
    const b = q('#atl-pbusy'); if (b) b.classList.remove('on');
    const pr = A.platePrice(r, PD);
    const dim = q('#atl-dim'); if (dim) dim.innerHTML = `<b>${fmm(r.wMM)} × ${fmm(r.hMM)}</b> میلی‌متر · حدود <b>${fw(Math.round(pr.w * 10) / 10)}</b> گرم طلای ${fa(C().plate.karat || 18)} عیار${PD.chain !== 'none' ? ' با زنجیر' : ''}`;
    const nt = q('#atl-note'); if (nt) nt.textContent = r.notes.join(' ');
    const sc = q('#atl-scale'); if (sc) { const mm = 10, w = (mm * r.s) * (cv.clientWidth / cv.width); sc.innerHTML = `<i style="width:${w}px"></i>${fa(1)} سانتی‌متر`; }
    const szh = q('#atl-szh'); if (szh) szh.textContent = PD.style === 'cut' ? `پهنای این نوشته در اندازه‌ی ${({ s: 'کوچک', m: 'متوسط', l: 'بزرگ' })[PD.sizeK]}: حدود ${fmm(r.wMM)} میلی‌متر.` : `پلاک: ${fmm(r.wMM)} × ${fmm(r.hMM)} میلی‌متر.`;
    const sum = q('#atl-sum'); if (sum) sum.innerHTML = `<div class="atl-pr"><span class="kick">قیمت تقریبی</span><span class="price">${money(pr.total)}</span><span class="howp"><button class="howb" type="button" data-act="howp" aria-describedby="atl-howt">نحوه محاسبه قیمت</button><span class="howt" id="atl-howt" role="tooltip">${priceFormula()}</span></span></div><p class="atl-hint">با نرخ امروز طلا؛ وزن از اندازه‌ی واقعی طرح حساب شده است.</p>`;
    const bp = q('#atl-barp'); if (bp) bp.innerHTML = money(pr.total);
    if (f) { /* font tiles show the customer's own words */ }
  }
  function pdFonts() {
    const box = q('#atl-fts'); if (!box) return; const l = PD.lang;
    box.innerHTML = fontsOn(l === 'fa').map((f) => `<button class="atl-ft${f.k === PD.font ? ' on' : ''}" type="button" role="radio" aria-checked="${f.k === PD.font}" data-atl="font" data-k="${f.k}"><span class="s" style="font-family:'atl-${f.k}';font-weight:${f.w || 400}">${esc(PD.text && (A.isFa(PD.text) ? 'fa' : 'en') === l ? PD.text : f.sample)}</span><small>${esc(f.n)}</small></button>`).join('');
    fontsOn(l === 'fa').forEach((f) => A.loadFont(f.k));
  }
  function pdLang(l, keepText) {
    if (PD.lang === l && keepText) return;
    PD.lang = l; qa('.atl-lang [data-atl="lang"]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === l)));
    const list = fontsOn(l === 'fa'); if (!list.some((f) => f.k === PD.font) && list[0]) PD.font = list[0].k;
    const t = q('#atl-t'), lb = q('#atl-inl'); if (lb) lb.classList.toggle('en', l === 'en');
    if (t) { t.dir = l === 'fa' ? 'rtl' : 'ltr'; t.lang = l; t.placeholder = l === 'fa' ? 'مثلاً نیلوفر' : 'e.g. Nilou'; if (!keepText && PD.text && (A.isFa(PD.text) ? 'fa' : 'en') !== l) { PD.text = ''; t.value = ''; } }
    pdFonts(); pdCount(); saveDraft(); pdSchedule(true);
  }
  function pdCount() {
    const c = q('#atl-tc'); if (!c) return; const n = letters(PD.text), mx = maxLen();
    c.textContent = `${fa(n)} از ${fa(mx)} حرف`; c.classList.toggle('bad', n > mx);
  }
  function pdText(el) {
    const v = clean(el.value); if (v !== el.value) { const p0 = el.selectionStart; el.value = v; try { el.setSelectionRange(p0 - 1, p0 - 1); } catch (e) { /* */ } }
    const hasFa = /[؀-ۿ]/.test(v), hasEn = /[a-zA-Z]/.test(v), err = q('#e-atlt');
    if (err) err.textContent = hasFa && hasEn ? 'در یک خط فقط فارسی یا فقط انگلیسی بنویسید.' : letters(v) > maxLen() ? `حداکثر ${fa(maxLen())} حرف؛ برای نوشته‌ی بلندتر «روی پلاک» و خط دوم را امتحان کنید.` : '';
    if (hasFa && hasEn) return;
    PD.text = letters(v) > maxLen() ? PD.text : v;
    if (v && (hasFa ? 'fa' : 'en') !== PD.lang) pdLang(hasFa ? 'fa' : 'en', true);
    qa('#atl-fts .s').forEach((s) => { const f = A.fontOf(s.closest('[data-k]').dataset.k); s.textContent = PD.text || (f ? f.sample : ''); });
    pdCount(); saveDraft(); pdSchedule();
  }
  function plateOrder() {
    if (!PD || !PR) return;
    const l = letters(PD.text);
    if (!l) { const t = q('#atl-t'); const e = q('#e-atlt'); if (e) e.textContent = 'اول نوشته‌ی پلاک را بنویسید.'; if (t) { t.focus(); t.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' }); } return; }
    const cv = q('#atl-cv'), img = dataUrl(cv, 640), pr = A.platePrice(PR, PD), f = A.fontOf(PD.font), fn = (C().plate.fonts.find((x) => x.k === PD.font) || {}).n || (f || {}).n, sh = A.shapeOf(PD.shape);
    const shapeN = PD.style === 'plate' ? `روی پلاک ${(C().plate.shapes.find((x) => x.k === PD.shape) || {}).n || (sh || {}).n}، نوشته ${PD.mode === 'raised' ? 'برجسته' : 'حکاکی'}${PD.rim ? '، با حاشیه' : ''}` : 'فقط نوشته (برش‌خورده)';
    const chainN = PD.chain === 'none' ? 'بدون زنجیر' : `زنجیر ${CHN[PD.chain]}، ${fa(PD.len)} سانتی‌متر`;
    const lines = [`«${PD.text}»${PD.text2 && PD.style === 'plate' ? ' / «' + PD.text2 + '»' : ''}، فونت ${fn}`, shapeN, `طلای ${metalName(PD.metal)}، ${fmm(PR.wMM)} × ${fmm(PR.hMM)} میلی‌متر`, chainN];
    orderSheet({ title: 'سفارش ساخت پلاک', name: 'پلاک طراحی‌شده‌ی شما', img, lines, total: pr.total,
      req: { kind: 'plate', type: 'پلاک', karat: fa(C().plate.karat || 18) + ' عیار', metal: 'طلای ' + metalName(PD.metal), stone: '', weight: `حدود ${fw(Math.round(pr.w * 10) / 10)} گرم (پلاک ${fw(pr.piece)}${pr.chain ? '، زنجیر ' + fw(pr.chain) : ''})`, size: `${fmm(PR.wMM)} × ${fmm(PR.hMM)} میلی‌متر`, chain: PD.chain === 'none' ? '' : `${CHN[PD.chain]}، ${fa(PD.len)} سانتی‌متر`,
        desc: `پلاک با نوشته‌ی «${PD.text}»${PD.text2 && PD.style === 'plate' ? ` و خط دوم «${PD.text2}»` : ''}، فونت ${fn}، ${shapeN}، ضخامت ${faDec(+C().plate.thick || 0.8)} میلی‌متر. قیمت تقریبی هنگام سفارش: ${tmn(pr.total)} تومان.${PR.notes.length ? '\n' + PR.notes.join(' ') : ''}`, photos: img ? [img] : [],
        atl: { plate: Object.assign({}, PD), font: f ? f.fam : '', wMM: PR.wMM, hMM: PR.hMM, mm2: PR.mm2, w: pr.w, piece: pr.piece, chainW: pr.chain, price: pr.total, thick: C().plate.thick } } });
  }
  function plateAfter() {
    pdFonts(); pdCount(); pdSchedule(true);
    document.body.classList.add('atl-on');
  }



  /* ============ 4. #build — necklace and bracelet builder: a pendant on the chain you choose, or a charm on a bracelet ============ */
  const BKEY = 'rasta2-atl-build';
  const buildOn = () => on() && (C().build || {}).on !== false && A.pendants().length > 0;
  const BDEF = () => { const B = C().build, pe = A.pendants()[0], ba = A.bases()[0], ch = C().chains.find((c) => c.on); return { t: 'neck', pend: pe ? pe.pid : 0, chain: ch ? ch.k : 'cable', len: +B.neck.def || 45, base: ba ? ba.pid : 0, wrist: +B.wrist.def || 17, metal: 'zard' }; };
  let BS = null, BTok = 0, BR = null;
  const bload = () => { let d = null; try { d = JSON.parse(localStorage.getItem(BKEY) || 'null'); } catch (e) { d = null; } return Object.assign(BDEF(), d || {}); };
  const bsave = () => { try { localStorage.setItem(BKEY, JSON.stringify(BS)); } catch (e) { /* demo */ } };
  /* keep choices that still exist (a pendant or chain taken out in the panel falls back to the first) */
  function bfix(b) {
    const pes = A.pendants(), bas = A.bases(), chs = C().chains.filter((c) => c.on), B = C().build;
    if (!pes.some((x) => x.pid === +b.pend)) b.pend = b.t === 'wrist' ? 0 : (pes[0] || {}).pid || 0;
    if (!chs.some((c) => c.k === b.chain)) b.chain = (chs[0] || {}).k || 'cable';
    if (!bas.some((x) => x.pid === +b.base)) b.base = (bas[0] || {}).pid || 0;
    if (!B.neck.lens.map(Number).includes(+b.len)) b.len = +B.neck.def || +B.neck.lens[0] || 45;
    if (!B.wrist.sizes.map(Number).includes(+b.wrist)) b.wrist = +B.wrist.def || 17;
    if (!['zard', 'sefid', 'roz'].includes(b.metal)) b.metal = 'zard';
    if (!bas.length) b.t = 'neck';
    return b;
  }
  const LEN_N = { 40: 'نزدیک گردن', 42: 'بالای ترقوه', 45: 'روی ترقوه', 50: 'کمی زیر ترقوه', 55: 'روی سینه', 60: 'بلند' };
  const lenName = (L) => LEN_N[L] || (L < 42 ? 'نزدیک گردن' : L < 48 ? 'روی ترقوه' : L < 53 ? 'زیر ترقوه' : 'روی سینه');
  /* where each length falls: a line drawing of neck and shoulders */
  function neckSvg(sel) {
    const lens = C().build.neck.lens.map(Number).sort((a, b) => a - b), depth = (L) => 40 + (L - 38) * 3.4;
    return `<svg class="atl-neck" viewBox="0 0 220 140" aria-hidden="true"><path d="M86 0c0 18 0 30-6 38C64 54 28 60 10 76M134 0c0 18 0 30 6 38 16 16 52 22 70 38" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".55"/>${lens.map((L) => { const d = depth(L), on1 = L === +sel; return `<path d="M82 34Q110 ${2 * d - 34} 138 34" fill="none" stroke="${on1 ? 'var(--ink)' : 'currentColor'}" stroke-width="${on1 ? 1.8 : 1}" opacity="${on1 ? 1 : 0.28}"/>${on1 ? `<circle cx="110" cy="${d + 3}" r="3.2" fill="var(--ink)"/>` : ''}`; }).join('')}</svg>`;
  }
  const pendThumb = (pe) => zoom(IMG(pe.p.img), pe.it.chain.bail[0], Math.min(0.9, pe.it.chain.bail[1] + 0.07), 3);
  const baseThumb = (ba) => zoom(IMG(ba.p.img), 0.5, 0.5, 1.15);
  function buildView() {
    BS = bfix(bload()); const B = C().build, pes = A.pendants(), bas = A.bases(), chs = C().chains.filter((c) => c.on), wr = BS.t === 'wrist';
    const tile = (on1, act, v, th, n) => `<button class="atl-ch${on1 ? ' on' : ''}" type="button" role="radio" aria-checked="${on1}" data-atl="${act}" data-v="${v}"><span class="th">${th}</span><span class="nm">${esc(n)}</span></button>`;
    const sec = (n, t, body) => `<section class="atl-s" aria-labelledby="atl-b${n}"><h2 id="atl-b${n}"><span>${fa(n)}</span>${t}</h2>${body}</section>`;
    const metals = `<div class="metal atl-metal" role="radiogroup" aria-label="رنگ طلا">${METALS.map((m) => `<button type="button" role="radio" data-atl="bmetal" data-m="${m.k}" aria-checked="${m.k === BS.metal}" aria-label="طلای ${m.n}" style="--c:${m.c}"></button>`).join('')}</div><span class="atl-sub2" id="atl-bmn">طلای ${metalName(BS.metal)}</span>`;
    const chainTh = (c) => (c.kind === 'pearl' ? zoom(IMG(c.src), c.pearl[0], c.pearl[1], 0.5 / Math.max(0.01, c.pearl[2]) * 0.62) : zoom(IMG(c.src), c.anchor[0], Math.max(0, c.anchor[1] - 0.12), 3.2));
    const neck = `${sec(1, 'آویز', `<div class="atl-chs atl-bp" role="radiogroup" aria-label="آویز">${pes.map((pe) => tile(pe.pid === +BS.pend, 'bpend', pe.pid, pendThumb(pe), pe.p.name)).join('')}</div>`)}
${sec(2, 'زنجیر', `<div class="atl-chs" role="radiogroup" aria-label="زنجیر">${chs.map((c) => tile(c.k === BS.chain, 'bchain', c.k, chainTh(c), c.n)).join('')}</div>`)}
${sec(3, 'طول', `<div class="atl-len"><div class="atl-ops sm" role="radiogroup" aria-label="طول گردنبند">${B.neck.lens.map(Number).map((L) => `<button class="atl-op${L === +BS.len ? ' on' : ''}" type="button" role="radio" aria-checked="${L === +BS.len}" data-atl="blen" data-v="${L}">${fa(L)}</button>`).join('')}</div><div class="atl-lenv" id="atl-lenv">${neckSvg(BS.len)}<span>${fa(BS.len)} سانتی‌متر: <b>${lenName(+BS.len)}</b></span></div></div>`)}
${sec(4, 'رنگ طلا', metals)}`;
    const wrist = `${sec(1, 'دستبند', `<div class="atl-chs atl-bb" role="radiogroup" aria-label="دستبند">${bas.map((ba) => tile(ba.pid === +BS.base, 'bbase', ba.pid, baseThumb(ba), ba.p.name)).join('')}</div>`)}
${sec(2, 'آویز کوچک', `<div class="atl-chs atl-bp" role="radiogroup" aria-label="آویز کوچک">${tile(!+BS.pend, 'bpend', 0, '<span class="atl-none">بدون آویز</span>', 'فقط دستبند')}${pes.map((pe) => tile(pe.pid === +BS.pend, 'bpend', pe.pid, pendThumb(pe), pe.p.name)).join('')}</div>`)}
${sec(3, 'اندازه‌ی مچ', `<div class="atl-ops sm" role="radiogroup" aria-label="دور مچ">${B.wrist.sizes.map(Number).map((n) => `<button class="atl-op${n === +BS.wrist ? ' on' : ''}" type="button" role="radio" aria-checked="${n === +BS.wrist}" data-atl="bwrist" data-v="${n}">${fa(n)}</button>`).join('')}</div><p class="atl-sub2">دور مچ به سانتی‌متر. نمی‌دانید؟ <a href="#bracelet-size">راهنمای سایز دستبند</a></p>`)}
${sec(4, 'رنگ طلا', metals)}`;
    return `<div class="wrap crumbs"><a href="#atelier">${esc(C().page.title)}</a> / <span>سازنده‌ی گردنبند و دستبند</span></div>
<div class="wrap atl-pd atl-bd">
  <div class="atl-stage" id="atl-stage">
    <div class="atl-cvw atl-bcv"><canvas id="atl-bcv" role="img" aria-label="پیش‌نمایش قطعه"></canvas><span class="atl-busy" id="atl-bbusy" aria-hidden="true"></span><span class="atl-loupe" id="atl-bl" aria-hidden="true"><canvas></canvas></span></div>
    <p class="atl-dim" id="atl-bdim" aria-live="polite"></p>
  </div>
  <div class="atl-form">
    <div class="atl-head"><span class="kick">${esc(C().page.title)}</span><h1>سازنده‌ی گردنبند و دستبند</h1><p>آویز، زنجیر، طول و رنگ طلا را خودتان کنار هم بگذارید؛ هر قطعه از عکس واقعی خودش است و همان را رستا در کارگاه از طلای ${fa(B.karat || 18)} عیار برایتان می‌سازد.</p></div>
    ${bas.length ? `<div class="atl-seg atl-bt" role="tablist" aria-label="نوع قطعه"><button type="button" role="tab" aria-selected="${!wr}" data-atl="btype" data-v="neck">گردنبند</button><button type="button" role="tab" aria-selected="${wr}" data-atl="btype" data-v="wrist">دستبند</button></div>` : ''}
    ${wr ? wrist : neck}
    <div class="atl-bsum" id="atl-bsum"></div>
    <div class="atl-cta"><button class="btn block" type="button" data-atl="border">ثبت سفارش ساخت</button><div class="atl-acts"><button class="atl-act" type="button" data-atl="save">${R.I.heartS || ''}<span>ذخیره در طرح‌های من</span></button><button class="atl-act" type="button" data-atl="share">${R.I.share || ''}<span>اشتراک طرح</span></button></div><p class="atl-fine">${ic.hand}<span>طرح نهایی و قیمت دقیق را پیش از ساخت برایتان می‌فرستیم تا تأیید کنید. ساخت حدود ${fa(+B.days || 7)} روز کاری.</span></p></div>
  </div>
</div>
<div class="atl-bar" id="atl-bar"><span><small>قیمت تقریبی</small><b id="atl-barp"></b></span><button class="sq atl-bsave" type="button" data-atl="save" aria-label="ذخیره در طرح‌های من">${R.I.heartS || ''}</button><button class="btn" type="button" data-atl="border">ثبت سفارش</button></div>`;
  }
  const bLines = (b) => { const pe = A.pendants().find((x) => x.pid === +b.pend), ch = A.chainOf(b.chain), ba = A.bases().find((x) => x.pid === +b.base);
    return b.t === 'wrist' ? [ba ? ba.p.name : 'دستبند', pe ? 'آویز ' + pe.p.name : 'بدون آویز', `دور مچ ${fa(b.wrist)} سانتی‌متر`, 'طلای ' + metalName(b.metal)]
      : [pe ? 'آویز ' + pe.p.name : '', ch ? ch.n : '', `طول ${fa(b.len)} سانتی‌متر`, 'طلای ' + metalName(b.metal)].filter(Boolean); };
  function bSum() {
    const pr = A.buildPrice(BS), el = q('#atl-bsum'), bp = q('#atl-barp'), dm = q('#atl-bdim');
    if (el) el.innerHTML = `<div><small>قیمت تقریبی امروز</small><b>${money(pr.total)}</b></div><div><small>وزن تقریبی طلا</small><b>${fw(Math.round(pr.w * 10) / 10)} گرم</b></div>`;
    if (bp) bp.innerHTML = money(pr.total);
    if (dm) dm.textContent = bLines(BS).join('، ');
    return pr;
  }
  async function bDraw() {
    const cv = q('#atl-bcv'), busy = q('#atl-bbusy'); if (!cv || !BS) return; const tok = ++BTok;
    if (busy) busy.classList.add('on');
    try {
      const out = await A.renderBuild(BS, 900); if (tok !== BTok) return; BR = out;
      cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0); cv.classList.add('on');
      /* close-up on the pendant (or the charm) */
      const L = q('#atl-bl'), pe = A.pendants().find((x) => x.pid === +BS.pend), ba = A.bases().find((x) => x.pid === +BS.base);
      if (L) {
        const c2 = L.querySelector('canvas'), px = Math.round(Math.min(560, (L.clientWidth || 180) * Math.min(2, devicePixelRatio || 1)));
        /* only where the piece is small in the picture: a charm, a small pendant */
        const cw = pe ? Math.max(...pe.it.chain.cut.map((v) => v[0])) - Math.min(...pe.it.chain.cut.map((v) => v[0])) : 1;
        const pt = BS.t === 'wrist' ? (ba && pe ? [ba.hang[0], ba.hang[1] + 0.05] : null) : pe && cw < 0.2 ? [pe.it.chain.bail[0], pe.it.chain.bail[1] + 0.05] : null;
        if (pt) { c2.width = c2.height = px; const x = c2.getContext('2d'), side = 0.26 * out.width; x.fillStyle = '#fff'; x.fillRect(0, 0, px, px); x.imageSmoothingQuality = 'high'; x.drawImage(out, pt[0] * out.width - side / 2, pt[1] * out.width - side / 2, side, side, 0, 0, px, px); L.classList.add('on'); } else L.classList.remove('on');
      }
    } catch (e) { console.warn(e); }
    if (busy && tok === BTok) busy.classList.remove('on');
  }
  /* one choice changed: marks, labels and price at once, the picture after */
  function bPick(k, v) {
    if (!BS) return;
    BS[k] = k === 'chain' || k === 't' || k === 'metal' ? v : +v; bfix(BS); bsave(); buzz();
    if (k === 't') {
      const host = q('.atl-bd'); if (!host) return; const cr = host.previousElementSibling, bar = q('#atl-bar'), tmp = document.createElement('div'); tmp.innerHTML = buildView();
      if (cr && cr.classList.contains('crumbs')) cr.remove(); if (bar) bar.remove(); host.replaceWith(...tmp.childNodes); bSum(); bDraw(); return;
    }
    const act = { pend: 'bpend', chain: 'bchain', len: 'blen', base: 'bbase', wrist: 'bwrist', metal: 'bmetal' }[k];
    qa(`[data-atl="${act}"]`).forEach((x) => { const o = String(x.dataset.v != null ? x.dataset.v : x.dataset.m) === String(BS[k]); x.classList.toggle('on', o); x.setAttribute('aria-checked', String(o)); });
    if (k === 'len') { const lv = q('#atl-lenv'); if (lv) lv.innerHTML = `${neckSvg(BS.len)}<span>${fa(BS.len)} سانتی‌متر: <b>${lenName(+BS.len)}</b></span>`; }
    if (k === 'metal') { const n = q('#atl-bmn'); if (n) n.textContent = 'طلای ' + metalName(BS.metal); }
    bSum(); if (k !== 'len' && k !== 'wrist') bDraw();
  }
  function buildOrder() {
    if (!BS) return; if (BS.t === 'neck' && !+BS.pend) { toast2('اول یک آویز انتخاب کنید.'); return; }
    const pr = bSum(), lines = bLines(BS), cv = q('#atl-bcv'), img = cv && cv.classList.contains('on') ? dataUrl(cv, 640, true) : '', wr = BS.t === 'wrist', ch = A.chainOf(BS.chain);
    orderSheet({ title: wr ? 'سفارش ساخت دستبند' : 'سفارش ساخت گردنبند', name: wr ? 'دستبندی که ساختید' : 'گردنبندی که ساختید', img: img || IMG('pr/23m'), lines, total: pr.total,
      req: { kind: 'atelier', type: wr ? 'دستبند' : 'گردنبند', karat: fa(C().build.karat || 18) + ' عیار', metal: 'طلای ' + metalName(BS.metal), stone: '', weight: `حدود ${fw(Math.round(pr.w * 10) / 10)} گرم`, size: wr ? `دور مچ ${fa(BS.wrist)} سانتی‌متر` : `طول ${fa(BS.len)} سانتی‌متر`, chain: wr ? '' : ch ? ch.n : '',
        desc: `${wr ? 'دستبند' : 'گردنبند'} ساخته‌شده در سازنده: ${lines.join('، ')}. قیمت تقریبی هنگام سفارش: ${tmn(pr.total)} تومان.`, photos: img ? [img] : [],
        atl: { build: Object.assign({}, BS), lines, price: pr.total, w: pr.w } } });
  }
  Object.assign(BLD, {
    active: () => !!(BS && q('#atl-bcv')),
    describe: (d) => { const b = bfix(Object.assign(BDEF(), d)); const pr = A.buildPrice(b); return { name: b.t === 'wrist' ? 'دستبندی که ساختم' : 'گردنبندی که ساختم', lines: bLines(b), price: pr.total }; },
    open: (d) => { try { localStorage.setItem(BKEY, JSON.stringify(Object.assign(BDEF(), d))); } catch (e) { /* demo */ } },
    act: (a) => { const spec = { k: 'b', d: Object.assign({}, BS) }; if (a === 'save') { const cv = q('#atl-bcv'); saveDesign(spec, cv && cv.classList.contains('on') ? cv : BR); } else shareDesign(spec, BS.t === 'wrist' ? 'دستبندی که در رستا ساختم' : 'گردنبندی که در رستا ساختم'); }
  });
  function buildAfter() { bSum(); bDraw(); document.body.classList.add('atl-on'); }

  /* ============ «طرح‌های من»: a design is saved with its picture, opened again, or shared as a link ============ */
  /* spec: what the customer chose, short enough for a link — p: a product's choices, pl: a written pendant, b: a builder piece */
  const DKEY = 'rasta2-designs';
  let PEND = null; /* a design being opened: applied when its page is drawn */
  const designs = () => { try { const a = JSON.parse(localStorage.getItem(DKEY) || '[]'); return Array.isArray(a) ? a.filter((d) => d && d.spec) : []; } catch (e) { return []; } };
  const putDesigns = (a) => { try { localStorage.setItem(DKEY, JSON.stringify(a.slice(0, 40))); return true; } catch (e) { return false; } };
  const nDesigns = () => designs().length;
  const enc = (o) => { const b = new TextEncoder().encode(JSON.stringify(o)); let bin = ''; b.forEach((x) => { bin += String.fromCharCode(x); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const dec = (c) => { try { const b = atob(String(c).replace(/-/g, '+').replace(/_/g, '/')); return JSON.parse(new TextDecoder().decode(Uint8Array.from(b, (ch) => ch.charCodeAt(0)))); } catch (e) { return null; } };
  const linkOf = (code) => location.href.split('#')[0] + '#d-' + code;
  /* name, summary lines and today's price of a design (prices follow the day's gold rate) */
  function describe(spec) {
    if (!spec) return null;
    if (spec.k === 'p') {
      const p = byId(spec.i), it = A.itemOf(spec.i); if (!p || !it) return null;
      const sel = selOf(spec, it), gs = A.groupsOf(it), cuts = A.cutsOf(it), ci = A.selCut(it, sel);
      const lines = gs.map((g, gi) => (gs.length > 1 ? g.n + ': ' : 'نگین ') + A.gemName(it, gi, A.selG(it, sel, gi))).concat(ci >= 0 && cuts.length > 1 ? ['تراش ' + A.cutName(cuts[ci].k)] : [], it.chain ? [A.optName(it, 'chain', sel.chain)] : [], ['طلای ' + metalName(sel.metal || p.metal)]);
      return { name: p.name, lines, price: A.itemPrice(p, it, sel, varsOf(p)[0]).total };
    }
    if (spec.k === 'pl') {
      const d = spec.d || {}, sh = (C().plate.shapes.find((x) => x.k === d.shape) || A.shapeOf(d.shape) || {}).n, f = (C().plate.fonts.find((x) => x.k === d.font) || A.fontOf(d.font) || {}).n;
      const price = spec.w ? A.platePrice({ w: spec.w }, d).total : 0;
      return { name: `پلاک «${d.text || ''}»`, lines: [f && 'فونت ' + f, d.style === 'plate' ? 'روی پلاک ' + (sh || '') : 'فقط نوشته', 'طلای ' + metalName(d.metal || 'zard'), d.chain === 'none' ? 'بدون زنجیر' : `زنجیر ${fa(d.len || 45)} سانتی‌متر`].filter(Boolean), price };
    }
    if (spec.k === 'b' && BLD.describe) return BLD.describe(spec.d || {});
    return null;
  }
  const selOf = (spec, it) => {
    const gs = A.groupsOf(it), g = gs.map((gr, gi) => { const v = (spec.g || [])[gi]; return gr.opts[v] ? v : Math.max(0, gr.opts.findIndex((o) => o.def)); });
    const cuts = A.cutsOf(it), c = cuts[spec.c] ? spec.c : A.selCut(it, {}), ch = it.chain && it.chain.opts[spec.h] ? spec.h : it.chain ? Math.max(0, it.chain.opts.findIndex((o) => o.def)) : 0;
    return { g, cut: c, chain: ch, metal: spec.m || null, stone: g[0] };
  };
  async function saveDesign(spec, cv) {
    const code = enc(spec), all = designs().filter((d) => d.code !== code), info = describe(spec);
    let img = ''; try { img = cv ? dataUrl(cv, 360, spec.k === 'p') : ''; } catch (e) { img = ''; }
    all.unshift({ id: String(Date.now()).slice(-8), at: Date.now(), code, spec, img, name: info ? info.name : 'طرح', w: spec.w || 0 });
    if (!putDesigns(all)) { all[0].img = ''; if (!putDesigns(all)) { toast2('ذخیره نشد: فضای مرورگر پر است.'); return; } }
    if (R.counts) R.counts(); buzz();
    toast(`در «طرح‌های من» ذخیره شد <a href="#designs">دیدن</a>`);
  }
  /* share: the phone's share sheet, else the link copied, else a sheet with the link to copy */
  async function shareDesign(spec, title) {
    const url = linkOf(enc(spec)), text = (title || 'طرحی که در رستا ساختم') + '؛ می‌توانید ببینید یا تغییرش دهید:';
    try { if (navigator.share) { await navigator.share({ title: 'طرح من در رستا', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('لینک طرح کپی شد؛ برای هر کسی بفرستید.'); return; } catch (e) { /* no clipboard */ }
    openSheet('اشتراک طرح', `<div class="atl-shr"><p>این لینک را بفرستید؛ هر کس بازش کند، همین طرح را می‌بیند و می‌تواند تغییرش دهد یا سفارش دهد.</p><input class="atl-shr-in" value="${esc(url)}" readonly dir="ltr" onfocus="this.select()"></div>`, !app.matches);
  }
  const dcard = (d) => {
    const info = describe(d.spec); if (!info) return '';
    return `<article class="atl-dc"><a class="im" href="#d-${d.code}" aria-label="باز کردن طرح ${esc(info.name)}">${d.img ? `<img src="${d.img}" alt="" loading="lazy">` : `<span class="ph">${ic.gem}</span>`}</a>
<div class="tx"><b>${esc(info.name)}</b><small>${esc(info.lines.join('، '))}</small>${info.price ? `<span class="pr">امروز حدود ${money(info.price)}</span>` : ''}</div>
<div class="ac"><a class="btn sm" href="#d-${d.code}">ادامه<span class="atl-hm"> و سفارش</span></a><button class="ib" type="button" data-atl="dshare" data-c="${d.code}" aria-label="اشتراک طرح">${R.I.share || ''}</button><button class="ib" type="button" data-atl="drm" data-c="${d.code}" aria-label="حذف طرح">${R.I.x || '×'}</button></div></article>`;
  };
  function designsBlock() {
    const all = designs(); if (!all.length) return '';
    return `<section class="wrap atl-dz" aria-labelledby="atl-dzh"><div class="atl-dzh"><h2 class="t-sec" id="atl-dzh">طرح‌های من</h2>${all.length > 4 ? `<a href="#designs">همه‌ی ${fa(all.length)} طرح</a>` : ''}</div><div class="atl-dcs">${all.slice(0, 4).map(dcard).join('')}</div></section>`;
  }
  function designsView() {
    const all = designs();
    const head = `<div class="page-head wrap"><h1>طرح‌های من</h1>${all.length ? `<span class="kick" style="font-weight:400">${fa(all.length)} طرح</span>` : ''}</div>`;
    if (!all.length) return head + `<div class="wrap empty atl-dempty"><p>طرحی که در آتلیه می‌سازید (نگین و تراش، زنجیر، پلاک با نوشته‌ی خودتان، گردنبند و دستبند) را با «ذخیره در طرح‌های من» نگه دارید؛ هر وقت خواستید بازش کنید، تغییرش دهید، سفارش دهید یا برای کسی بفرستید.</p><div class="row"><a class="btn" href="#atelier">رفتن به آتلیه</a>${plateOn() ? '<a class="btn o" href="#plate">طراحی پلاک</a>' : ''}</div></div>`;
    return head + `<div class="wrap atl-dcs all">${all.map(dcard).join('')}</div><p class="wrap atl-fine">${ic.eye}<span>قیمت‌ها با نرخ امروز طلا حساب می‌شوند. طرح‌ها روی همین دستگاه نگه داشته می‌شوند؛ با «اشتراک» لینکشان را هر جا بخواهید بفرستید.</span></p>`;
  }
  /* #d-<code>: the design opens on its own page, ready to change or order */
  function openDesign(code) {
    const spec = dec(code);
    if (!spec || !describe(spec)) { toast2('این طرح دیگر در فروشگاه نیست.'); location.replace('#atelier'); return; }
    if (spec.k === 'p') { PEND = spec; location.replace('#p-' + spec.i); }
    else if (spec.k === 'pl') { try { localStorage.setItem(DRAFT, JSON.stringify(Object.assign({}, DEF_D, spec.d))); } catch (e) { /* demo */ } PEND = { k: 'pl' }; location.replace('#plate'); }
    else if (spec.k === 'b' && BLD.open) { BLD.open(spec.d || {}); PEND = { k: 'b' }; location.replace('#build'); }
  }
  /* the product studio: a changed piece can be kept or shared */
  const studioActs = () => `<div class="atl-acts" id="atl-acts"${isDef() ? ' hidden' : ''}><button class="atl-act" type="button" data-atl="save">${R.I.heartS || ''}<span>ذخیره در طرح‌های من</span></button><button class="atl-act" type="button" data-atl="share">${R.I.share || ''}<span>اشتراک طرح</span></button></div>`;
  const specP = () => ({ k: 'p', i: PS.pid, g: PS.sel.g.slice(), c: PS.sel.cut, h: PS.sel.chain, m: PS.sel.metal });
  const specPl = () => ({ k: 'pl', d: Object.assign({}, PD), w: PR ? Math.round(PR.w * 100) / 100 : 0 });

  /* ============ request page: the design the customer ordered ============ */
  function reqBlock(r) {
    if (!r || (r.kind !== 'atelier' && r.kind !== 'plate') || !(r.photos || [])[0]) return '';
    return `<section aria-labelledby="atl-rq"><h2 class="sh" id="atl-rq">${r.kind === 'plate' ? 'پلاکی که طراحی کردید' : 'قطعه با انتخاب شما'}</h2><div class="atl-rq"><img src="${r.photos[0]}" alt="پیش‌نمایش طرح سفارش ${fa(r.id)}"><p class="opt-note">پیش‌نمایش هنگام سفارش. طرح نهایی را رستا پیش از ساخت برایتان می‌فرستد.</p></div></section>`;
  }

  /* ============ router hooks (called from the store's route) ============ */
  function route(h) {
    if (!on()) return null;
    if (h === 'atelier') return { bar: [C().page.title], html: hubView(), title: C().page.title + ' | گالری طلای رستا', desc: C().page.txt };
    if (h === 'build' && buildOn()) return { bar: ['سازنده'], html: buildView(), title: 'سازنده‌ی گردنبند و دستبند طلا | گالری طلای رستا', desc: 'گردنبند و دستبند طلای ۱۸ عیار را خودتان بسازید: آویز، زنجیر، طول و رنگ طلا را انتخاب کنید و روی عکس واقعی ببینید؛ قیمت با نرخ روز.', flow: true };
    if (h === 'designs') return { bar: ['طرح‌های من'], html: designsView(), title: 'طرح‌های من · رستا', desc: '' };
    if (h.startsWith('d-')) return { bar: ['طرح'], html: '<div class="wrap" style="min-height:50vh"></div>', title: 'طرح · رستا', desc: '' };
    if (h === 'plate' && plateOn()) return { bar: ['طراحی پلاک'], html: plateView(), title: 'طراحی پلاک طلا با نوشته‌ی دلخواه | گالری طلای رستا', desc: 'پلاک طلای ۱۸ عیار با نوشته‌ی فارسی یا انگلیسی و فونت دلخواه؛ تنها یا روی پلاک دایره، قلب و مربع. پیش‌نمایش به اندازه‌ی واقعی و قیمت با نرخ روز.', flow: true };
    return null;
  }
  function after(h) {
    document.body.classList.toggle('atl-on', h === 'plate' || h === 'build');
    if (h !== 'build') BS = null;
    if (h === 'build') { buildAfter(); return; }
    if (h.startsWith('d-')) { setTimeout(() => openDesign(h.slice(2)), 0); return; }
    if (h === 'atelier') hubAfter();
    else if (h === 'plate') plateAfter();
    else if (h.startsWith('p-')) { const p = byId(h.slice(2)); if (p) enhanceProduct(p); }
    if (!h.startsWith('p-')) PS = null;
  }

  /* ============ events ============ */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-atl]'); if (!b) return;
    const a = b.dataset.atl;
    if (a === 'st') pick('stone', +b.dataset.i, +(b.dataset.g || 0));
    else if (a === 'cut') pick('cut', +b.dataset.i);
    else if (a === 'ch') pick('chain', +b.dataset.i);
    else if (a === 'order') productOrder();
    else if (a === 'btype') { if (BS && BS.t !== b.dataset.v) { BS.t = b.dataset.v; if (BS.t === 'wrist') BS.pend = 0; else if (!+BS.pend) BS.pend = (A.pendants()[0] || {}).pid || 0; bPick('t', BS.t); } }
    else if (a === 'bpend') bPick('pend', b.dataset.v);
    else if (a === 'bchain') bPick('chain', b.dataset.v);
    else if (a === 'blen') bPick('len', b.dataset.v);
    else if (a === 'bbase') bPick('base', b.dataset.v);
    else if (a === 'bwrist') bPick('wrist', b.dataset.v);
    else if (a === 'bmetal') bPick('metal', b.dataset.m);
    else if (a === 'border') buildOrder();
    else if (a === 'dshare') { const d = designs().find((x) => x.code === b.dataset.c); if (d) shareDesign(d.spec, d.name); }
    else if (a === 'drm') { const all = designs(), i = all.findIndex((x) => x.code === b.dataset.c); if (i < 0) return; const gone = all.splice(i, 1)[0]; putDesigns(all); if (R.counts) R.counts(); R.rerender(); toast('طرح «' + esc(gone.name) + '» حذف شد'); }
    else if (a === 'save' || a === 'share') {
      if (BLD.active && BLD.active()) BLD.act(a);
      else if (PD && q('#atl-cv')) { if (!letters(PD.text)) { const e2 = q('#e-atlt'); if (e2) e2.textContent = 'اول نوشته‌ی پلاک را بنویسید.'; const t = q('#atl-t'); if (t) t.focus(); return; } if (a === 'save') saveDesign(specPl(), q('#atl-cv')); else shareDesign(specPl(), 'پلاکی که در رستا طراحی کردم'); }
      else if (PS) { const cv = q('#atl-live'); if (a === 'save') { if (cv && cv.classList.contains('on')) saveDesign(specP(), cv); else A.renderItem(byId(PS.pid), PS.it, PS.sel, 900).then((c) => saveDesign(specP(), c)); } else shareDesign(specP(), byId(PS.pid).name + ' به انتخاب من'); }
    }
    else if (!PD) return;
    else if (a === 'lang') pdLang(b.dataset.v, false);
    else if (a === 'font') { PD.font = b.dataset.k; qa('#atl-fts .atl-ft').forEach((x) => { const o = x === b; x.classList.toggle('on', o); x.setAttribute('aria-checked', String(o)); }); saveDraft(); pdSchedule(true); }
    else if (a === 'style') { PD.style = b.dataset.v; qa('.atl-style [role="radio"]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); const o = q('#atl-plate-o'); if (o) o.hidden = PD.style !== 'plate'; saveDraft(); pdSchedule(true); }
    else if (a === 'shape' || a === 'mode' || a === 'size' || a === 'chain' || a === 'len') {
      const k = { shape: 'shape', mode: 'mode', size: 'sizeK', chain: 'chain', len: 'len' }[a]; PD[k] = a === 'len' ? +b.dataset.v : b.dataset.k || b.dataset.v;
      b.parentElement.querySelectorAll('[role="radio"]').forEach((x) => { const o = x === b; x.classList.toggle('on', o); x.setAttribute('aria-checked', String(o)); });
      if (a === 'chain') { const c = chainsOn().find((x) => x.k === PD.chain); if (c && c.len && c.len.length && !c.len.map(Number).includes(+PD.len)) PD.len = +c.len[Math.floor(c.len.length / 2)]; const L = q('#atl-lens'); if (L) L.innerHTML = PD.chain === 'none' || !c || !c.len ? '' : `<div class="atl-ops sm" role="radiogroup" aria-label="طول زنجیر">${c.len.map((n) => `<button class="atl-op${+n === +PD.len ? ' on' : ''}" type="button" role="radio" aria-checked="${+n === +PD.len}" data-atl="len" data-v="${n}">${fa(n)} سانتی‌متر</button>`).join('')}</div>`; }
      if (a === 'shape' && PD.style !== 'plate') { PD.style = 'plate'; }
      saveDraft(); pdSchedule(true);
    } else if (a === 'metal') { PD.metal = b.dataset.m; b.parentElement.querySelectorAll('[role="radio"]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); const n = q('#atl-mn'); if (n) n.textContent = 'طلای ' + metalName(PD.metal); saveDraft(); pdSchedule(true); }
    else if (a === 'plate-order') plateOrder();
  });
  /* the product's heart, on a changed piece, keeps the design (the piece as photographed stays a normal wishlist item) */
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-act="wish"]'); if (!b || !PS || isDef() || +b.dataset.id !== PS.pid) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const cv = q('#atl-live'); if (cv && cv.classList.contains('on')) saveDesign(specP(), cv); else A.renderItem(byId(PS.pid), PS.it, PS.sel, 900).then((c) => saveDesign(specP(), c));
  }, true);
  /* the store's own controls on the product page: gold colour, size and size chips change the picture or the price */
  document.addEventListener('click', (e) => {
    if (!PS) return; const b = e.target.closest('[data-act="metal"],[data-act="pvar"]'); if (!b) return;
    const p = byId(PS.pid); if (p) setTimeout(() => refresh(p, b.dataset.act === 'metal'), 0);
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'atl-t') pdText(e.target);
    else if (e.target.id === 'atl-t2' && PD) { PD.text2 = clean(e.target.value).slice(0, 14); saveDraft(); pdSchedule(); }
    else if (e.target.id === 'pz-in' && PS) { const p = byId(PS.pid); if (p) setTimeout(() => refresh(p, false), 0); }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'atl-rim' && PD) { PD.rim = e.target.checked; saveDraft(); pdSchedule(true); } });
  document.addEventListener('submit', (e) => { if (e.target.id === 'atl-of') { e.preventDefault(); orderSubmit(e.target); } });
  addEventListener('resize', () => { if (q('#atl-cv')) pdSchedule(); });

  /* ============ ways in: desktop menu, footer, the phone's «از رستا» row ============ */
  function links() {
    if (!on()) return;
    const tn = q('#topnav'); if (tn && !tn.querySelector('[href="#atelier"]')) { const bz = tn.querySelector('[href="#bespoke"]'); const a = document.createElement('a'); a.href = '#atelier'; a.textContent = 'آتلیه'; if (bz) bz.after(a); else tn.append(a); }
    const fb = q('#foot-cols a[href="#bespoke"]'); if (fb && !q('#foot-cols a[href="#atelier"]')) { const a = document.createElement('a'); a.href = '#atelier'; a.textContent = C().page.title; fb.after(a); if (plateOn()) { const b = document.createElement('a'); b.href = '#plate'; b.textContent = 'طراحی پلاک'; a.after(b); } if (buildOn()) { const b2 = document.createElement('a'); b2.href = '#build'; b2.textContent = 'سازنده‌ی گردنبند و دستبند'; (q('#foot-cols a[href="#plate"]') || a).after(b2); } }
  }
  const has = (h) => (h === 'designs' || h.startsWith('d-')) || (on() && (h === 'atelier' || (h === 'plate' && plateOn()) || (h === 'build' && buildOn())));
  const card = () => (on() ? ['#atelier', esc(C().page.title), (((R.cms ? R.cms().cats : null) || {}).atelier || {}).img || C().page.img || 'pr/23m', plateOn() ? 'طراحی پلاک، نگین و زنجیر' : 'نگین و زنجیر به انتخاب شما'] : null);
  links();
  /* the store may have drawn its first page before this file arrived */
  setTimeout(() => { const c = R.cur; if (c && (has(c) || c.startsWith('p-') || c.startsWith('req-'))) R.rerender(); }, 0);
  if (R.counts) R.counts();
  return { route, after, has, card, reqBlock, hubView, plateView, enhanceProduct, links, nDesigns, designsBlock, designs, enc, dec };
})();
window.ATLS = ATLS;

/* Rasta finance, store pages. Loaded after the store's own script, which shares its tools on window.RASTA.
   #ord-<id>    an order: status, money (paid, left, each payment), pay online, send a bank-transfer receipt, print the receipt
   #addresses   the account's address book: titled addresses, one of them the default
   #invoices    every official invoice of the account (site, in-gallery and custom orders), to see or print whenever the
                customer sells or trades their gold
   and, on a custom order's page, its final price, the deposit Rasta asks for, and paying it.
   Online payment here is a demo page; the final store sends the customer to the bank (Shaparak) or Digipay and back. */
const FINS = (() => {
  'use strict';
  const R = window.RASTA; if (!R || typeof FIN === 'undefined') return null;
  const { esc, fa, money, I, openSheet, closeSheet, toast, store, me, session, otpStart, logIn, fdate, loginForm, empty, phFa, normPh, toLatin } = R;
  const $ = (s, r) => (r || document).querySelector(s);
  const ic = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { shield: ic('<path d="M12 3.5l7 2.6v5.4c0 4.3-2.9 7.9-7 9-4.1-1.1-7-4.7-7-9V6.1z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>'), copy: ic('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'), lock: ic('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'), doc: ic('<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>') };
  const orders = () => { const l = store.get('orders', []); return Array.isArray(l) ? l : []; };
  const getT = (t, id) => (t === 'o' ? orders().find((o) => o.id === id) : R.allReqs().find((q) => q.id === id));
  /* change one order or custom order and save it */
  function withT(t, id, fn) {
    const l = t === 'o' ? orders() : R.allReqs(), x = l.find((q) => q.id === id); if (!x) return null;
    const out = fn(x);
    if (t === 'o') store.set('orders', l); else R.putReqs(l);
    return out;
  }
  const PS = (x) => FIN.payState(x);
  const chipPS = (ps) => `<span class="fn-ps" data-k="${ps.k}">${ps.n}</span>`;
  const STEPS = OSTAT.filter(([k]) => k !== 'cancel');
  const MN = FIN.MN;
  let autoPay = null;

  /* ---------- what to pay now ---------- */
  /* a custom order: the deposit Rasta asked for first, then the rest of the final price */
  const toPay = (x, t) => { const ps = PS(x); if (t === 'r') { const dep = Math.max(0, (+x.depAsk || 0) - ps.net); return dep > 0 ? [dep, 'پیش‌پرداخت'] : [ps.left, 'مانده']; } return [ps.left, ps.net > 0 ? 'مانده' : 'مبلغ سفارش']; };
  const bankBox = (P) => {
    const row = (lab, v, copy) => `<div><span>${lab}</span><b>${v ? esc(fa(v)) : '<i style="font-style:normal;color:#9a5b00">[در پنل، «روش‌های پرداخت» ثبت شود]</i>'}</b>${v && copy ? `<button type="button" data-act="fn-copy" data-copy="${esc(toLatin(v).replace(/\s/g, ''))}" aria-label="کپی ${lab}">${IC.copy}</button>` : ''}</div>`;
    return `<div class="fn-bank">${row('شماره‌ی کارت', P.card, 1)}${row('شماره‌ی شبا', P.sheba ? (/^IR/i.test(P.sheba) ? P.sheba : 'IR' + P.sheba) : '', 1)}${row('بانک', P.bank)}${row('به نام', P.holder)}</div>`;
  };
  const payList = (x) => { const l = FIN.paysOf(x).filter((p) => p.st !== 'fail'); return l.length ? `<ul class="fn-pl">${l.map((p) => `<li><span>${p.kind === 'refund' ? 'بازگشت وجه به شما' : MN[p.m] || p.m}<br><small>${fdate(p.at)}${p.ref ? '، پیگیری ' + esc(fa(p.ref)) : ''}${p.st === 'wait' ? '، منتظر تأیید گالری' : p.st === 'rej' ? '، تأیید نشد' + (p.why ? ': ' + esc(p.why) : '') : ''}</small></span><b${p.st === 'rej' ? ' style="text-decoration:line-through;color:var(--mute)"' : ''}>${money(p.amt)}</b></li>`).join('')}</ul>` : ''; };
  function payActs(x, t) {
    const P = FIN.load().pay, ps = PS(x), [amt, what] = toPay(x, t);
    if (x.status === 'cancel' || amt <= 0) return '';
    /* a credit provider pays the whole order, so it is offered only before any other payment and within its cap */
    const on = ['gateway', 'digipay', 'snapp'].filter((m) => P[m].on && !(FIN.CREDIT[m] && (ps.net > 0 || t === 'r')) && !(FIN.num(P[m].max) && amt > FIN.num(P[m].max))), tr = P.transfer.on, now = FIN.payNow(amt);
    const lab = { gateway: `پرداخت آنلاین ${what}${now < amt ? '، مرحله‌ای' : ''}`, digipay: 'پرداخت با دیجی‌پی', snapp: 'پرداخت اقساطی با اسنپ‌پی' };
    const btns = on.map((m, i) => `<button class="btn${i ? ' o' : ''}" type="button" data-act="fn-pay" data-t="${t}" data-id="${esc(x.id)}" data-m="${m}">${lab[m]}</button>`).join('')
      + (tr ? `<button class="btn o" type="button" data-act="fn-rc" data-t="${t}" data-id="${esc(x.id)}">ارسال رسید کارت به کارت</button>` : '');
    const off = t === 'o' && (x.pay === 'pos' || x.pay === 'gallery') ? `<p class="opt-note">${x.pay === 'pos' ? 'هنگام تحویل با کارتخوان پیک پرداخت می‌کنید.' : 'هنگام تحویل در گالری پرداخت می‌کنید.'}${btns ? ' اگر بخواهید، همین حالا هم می‌توانید پرداخت کنید.' : ''}</p>` : '';
    const wait = ps.wait ? `<p class="opt-note">${fa(ps.wait)} رسید واریز (${money(ps.waitAmt)}) فرستاده‌اید؛ بعد از بررسی گالری تأیید می‌شود.</p>` : '';
    const exp = t === 'o' && FIN.ONLINE[x.pay] && ps.k === 'unpaid' && x.status === 'new' && +P.expire ? `<p class="opt-note">تا ${fdate(x.at + P.expire * 36e5)} پرداخت کنید؛ بعد از آن قطعه‌ها ممکن است به فروش برسند.</p>` : '';
    const split = now < amt ? `<p class="opt-note">پرداخت آنلاین در ${fa(Math.ceil(amt / now))} مرحله؛ هر بار تا ${money(now)}.</p>` : '';
    return `${off}${exp}${wait}${t === 'o' && x.pay === 'transfer' && tr ? `<p class="opt-note">${money(amt)} را به این حساب واریز کنید و عکس رسید را بفرستید:</p>${bankBox(P.transfer)}` : ''}${split}${btns ? `<div class="fn-acts">${btns}</div>` : ''}`;
  }
  /* the official invoice, once the gallery has issued it; until then a quiet line that it will be kept in the account */
  const hasInv = (x) => !!(x.inv && x.inv.no && x.inv.st !== 'void');
  const invBtn = (x, t, ps) => (hasInv(x) ? `<button class="btn block" type="button" data-act="fn-inv" data-t="${t}" data-id="${esc(x.id)}">${IC.shield}<span style="margin-inline-start:6px">فاکتور رسمی ${esc(fa(x.inv.no))}</span></button><p class="fn-keep">${IC.shield}<span>این فاکتور همیشه در «<a href="#invoices">فاکتورهای رسمی من</a>» می‌ماند؛ برای فروش یا تعویض طلا، نگران گم شدنش نباشید.</span></p>` : ps.k === 'paid' && x.status !== 'cancel' ? `<p class="fn-keep">${IC.shield}<span>فاکتور رسمی این خرید بعد از ثبت گالری اینجا و در «<a href="#invoices">فاکتورهای رسمی من</a>» می‌آید و همیشه می‌ماند.</span></p>` : '');
  function payBox(x, t) {
    const ps = PS(x), rows = t === 'o'
      ? [['جمع قطعه‌ها', money(x.sum)], x.disc ? [`کد تخفیف ${esc(x.coupon || '')}`, `<bdi dir="ltr">−${R.tmn(x.disc)}</bdi> تومان`] : null, ['ارسال', x.shipCost === null ? 'با هماهنگی' : x.shipCost ? money(x.shipCost) : 'رایگان'], ['جمع کل', money(x.total), 't']]
      : [['قیمت نهایی', money(x.quote), 't'], +x.depAsk ? ['پیش‌پرداخت برای شروع ساخت', money(x.depAsk)] : null];
    rows.push(['پرداخت‌شده', money(ps.net)]); if (ps.back) rows.push(['بازگشت داده‌شده', money(ps.back)]);
    if (ps.left && x.status !== 'cancel') rows.push(['مانده', money(ps.left), 't']);
    return `<div class="fn-box"><span class="top"><b>پرداخت</b>${chipPS(ps)}</span><div class="fn-rows">${rows.filter(Boolean).map(([k, v, c]) => `<div${c ? ' class="t"' : ''}><span>${k}</span><span>${v}</span></div>`).join('')}</div>${payList(x)}${payActs(x, t)}${invBtn(x, t, ps)}${t === 'o' ? `<button class="btn o block" type="button" data-act="fn-rcpt" data-id="${esc(x.id)}">${IC.doc}<span style="margin-inline-start:6px">رسید سفارش</span></button>` : ''}</div>`;
  }

  /* ---------- #ord-<id> ---------- */
  function ordPage(o) {
    const fresh = R.justOrdered === o.id, P = FIN.load().pay; if (fresh) { R.justOrdered = null; if (FIN.ONLINE[o.pay] && P[o.pay] && P[o.pay].on) autoPay = o.id; }
    const si = STEPS.findIndex(([k]) => k === o.status), cancel = o.status === 'cancel';
    const nx = { gateway: 'برای نهایی شدن سفارش، مبلغ را آنلاین پرداخت کنید.', digipay: 'برای نهایی شدن سفارش، مبلغ را با دیجی‌پی پرداخت کنید.', snapp: 'برای نهایی شدن سفارش، پرداخت را در اسنپ‌پی تمام کنید.', transfer: 'مبلغ را به حساب گالری واریز کنید و عکس رسید را از همین صفحه بفرستید.', pos: 'هنگام تحویل، با کارتخوان پیک پرداخت می‌کنید.', gallery: 'هنگام تحویل در گالری پرداخت می‌کنید.' }[o.pay] || '';
    const dest = o.ship === 'gallery' ? `تحویل در گالری${SETTINGS.contact.address ? '، ' + esc(SETTINGS.contact.address) : ''}` : `${o.addrTitle ? `<b>${esc(o.addrTitle)}</b>: ` : ''}${esc(FIN.addrLine(o))}${o.postal ? '، کد پستی ' + fa(o.postal) : ''}<br><small>گیرنده: ${esc(o.rname || o.name)}، <span dir="ltr">${phFa(o.rphone || o.phone)}</span></small>`;
    return `<div class="page-head wrap"><span class="kick">خرید از فروشگاه</span><h1>سفارش ${fa(o.id)}</h1><span class="rstat" data-s="${o.status}">${R.ostatName(o.status)}</span></div>
<div class="wrap bag-wrap fn-ord" style="display:flex;flex-direction:column;gap:14px;padding-bottom:24px">
${fresh ? `<div class="ordok" role="status"><b>سفارش ${fa(o.id)} ثبت شد</b><span>${nx} کارشناس رستا برای هماهنگی با ${fa(o.phone)} تماس می‌گیرد.</span></div>` : ''}
${cancel ? `<div class="ordok" role="status"><b>این سفارش لغو شده است</b><span>${PS(o).k === 'refund' ? 'مبلغی که پرداخت کرده‌اید به حسابتان بازگردانده می‌شود.' : 'اگر سؤالی دارید با گالری تماس بگیرید.'}</span></div>` : `<section aria-labelledby="ost-h"><h2 class="sh" id="ost-h" style="margin-top:4px">وضعیت</h2><ol class="tline">${STEPS.map(([, n], i) => `<li class="${i < si ? 'past' : i === si ? 'now' : ''}"${i === si ? ' aria-current="step"' : ''}><i></i>${n}</li>`).join('')}</ol>${o.track ? `<p class="opt-note" style="margin-top:8px">کد رهگیری مرسوله: <b dir="ltr">${esc(fa(o.track))}</b> <button class="linkbtn" type="button" data-act="fn-copy" data-copy="${esc(o.track)}">کپی</button></p>` : ''}</section>`}
${payBox(o, 'o')}
<section aria-labelledby="oit-h"><h2 class="sh" id="oit-h">قطعه‌ها</h2><div class="list">${o.items.map((it) => `<div class="lrow" style="align-items:center;padding:10px 0"><img src="${IMG(it.img)}" alt="" style="width:56px;height:56px;object-fit:cover;flex:none"><span style="flex:1;display:flex;flex-direction:column;line-height:1.8"><b style="font-weight:500">${esc(it.name)}</b><small style="color:var(--mute)">طلای ${esc((METALS.find((m) => m.k === it.metal) || {}).n || 'زرد')} ${fa(it.k || 18)} عیار${it.size ? '، سایز ' + fa(it.size) : ''}${it.w ? '، ' + fa(String(it.w)).replace('.', '٫') + ' گرم' : ''}${it.qty > 1 ? '، ' + fa(it.qty) + ' عدد' : ''}</small></span><span>${money(it.price * it.qty)}</span></div>`).join('')}</div></section>
<section aria-labelledby="osh-h"><h2 class="sh" id="osh-h">ارسال</h2><div class="fn-box"><div class="fn-rows"><div><span>روش</span><span>${{ courier: 'پیک بیمه‌شده', post: 'پست بیمه‌شده', gallery: 'تحویل در گالری' }[o.ship] || ''}</span></div><div><span>روش پرداخت</span><span>${esc((FIN.load().pay[o.pay] || {}).title || MN[o.pay] || '')}</span></div></div><p style="font-size:13.5px;line-height:1.9">${dest}</p>${o.note ? `<p class="opt-note">یادداشت شما: ${esc(o.note)}</p>` : ''}</div></section>
<div class="acts" style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn o" href="#orders">سفارش‌های من</a><a class="btn o" href="#visit">تماس با گالری</a></div>
</div>`;
  }

  /* ---------- address book ---------- */
  const addrCard = (x, a) => { const def = (FIN.addrDef(a) || {}).id === x.id; return `<div class="fn-addr"><span class="tx"><b>${esc(x.title || 'نشانی')}${def ? '<span class="fn-tag on">پیش‌فرض</span>' : ''}</b><span>${esc(FIN.addrLine(x))}</span><small>${x.postal ? 'کد پستی ' + fa(x.postal) : ''}${x.name ? '، گیرنده: ' + esc(x.name) : ''}${x.phone ? '، <span dir="ltr">' + phFa(x.phone) + '</span>' : ''}</small></span><span class="acts2"><button class="linkbtn" type="button" data-act="ad-edit" data-id="${esc(x.id)}">ویرایش</button>${def ? '' : `<button class="linkbtn" type="button" data-act="ad-def" data-id="${esc(x.id)}">پیش‌فرض</button>`}<button class="linkbtn" type="button" data-act="ad-del" data-id="${esc(x.id)}">حذف</button></span></div>`; };
  const addrBlock = (a) => `<div class="fn-addrs">${FIN.addrs(a).map((x) => addrCard(x, a)).join('')}<button class="fn-new" type="button" data-act="ad-new">${IC.plus}نشانی تازه</button></div>`;
  function addrPage() {
    const a = me();
    if (!a) return `<div class="page-head wrap"><h1>نشانی‌های من</h1></div><div class="wrap" style="padding-bottom:24px">${loginForm('ورود به حساب', 'برای دیدن و ویرایش نشانی‌هایتان، با شماره‌ی موبایلتان وارد شوید.')}</div>`;
    const n = FIN.addrs(a).length;
    return `<div class="page-head wrap"><h1>نشانی‌های من</h1><span class="kick" style="font-weight:400">${n ? fa(n) + ' نشانی' : 'بدون نشانی'}</span></div><div class="wrap bag-wrap" style="padding-bottom:24px"><p class="opt-note" style="margin-bottom:14px">برای هر نشانی یک عنوان بگذارید، مثل «خانه» یا «محل کار». نشانی پیش‌فرض در خرید و ارسال سفارش‌های اختصاصی اول انتخاب می‌شود.</p><div id="pf-addrs">${addrBlock(a)}</div></div>`;
  }
  function addrSheet(id) {
    const a = me(); if (!a) return; const x = FIN.addrs(a).find((q) => q.id === id) || { title: FIN.ADDR_T[0], name: '', phone: '', prov: '', city: '', address: '', postal: '' }, isNew = !id;
    openSheet(isNew ? 'نشانی تازه' : 'ویرایش نشانی', `<form id="ad-form" class="cofs" novalidate data-id="${esc(id || '')}">
<div class="fld">عنوان نشانی<div class="fn-titles" role="group" aria-label="عنوان نشانی">${FIN.ADDR_T.map((t) => `<button type="button" data-act="ad-at" data-t="${esc(t)}" aria-pressed="${t === x.title ? 'true' : 'false'}">${esc(t)}</button>`).join('')}</div><input name="atitle" maxlength="30" value="${esc(x.title || '')}" aria-label="عنوان نشانی (دلخواه)"></div><span class="err" id="e-ad-title" role="alert"></span>
<div class="two"><label class="fld">استان<input name="prov" autocomplete="address-level1" value="${esc(x.prov)}"></label><label class="fld">شهر<input name="city" autocomplete="address-level2" value="${esc(x.city)}"></label></div><span class="err" id="e-ad-city" role="alert"></span>
<label class="fld">نشانی کامل<textarea name="address" rows="3" autocomplete="street-address" style="min-height:90px" placeholder="خیابان، کوچه، پلاک، واحد">${esc(x.address)}</textarea></label><span class="err" id="e-ad-address" role="alert"></span>
<label class="fld">کد پستی<input name="postal" inputmode="numeric" maxlength="12" dir="ltr" placeholder="۱۰ رقم" value="${esc(x.postal ? fa(x.postal) : '')}"></label><span class="err" id="e-ad-postal" role="alert"></span>
<div class="two"><label class="fld">نام گیرنده (اختیاری)<input name="rname" value="${esc(x.name || '')}" placeholder="اگر خودتان هستید خالی بگذارید"></label><label class="fld">موبایل گیرنده (اختیاری)<input name="rphone" type="tel" inputmode="numeric" value="${esc(x.phone ? fa(x.phone) : '')}" placeholder="۰۹۱۲ ۰۰۰ ۰۰۰۰"></label></div><span class="err" id="e-ad-rphone" role="alert"></span>
${FIN.addrs(a).length && (FIN.addrDef(a) || {}).id !== id ? `<label class="chk"><input type="checkbox" name="def"><span>نشانی پیش‌فرض من باشد</span></label>` : ''}
<div class="acts"><button class="btn o" type="button" data-act="sheet-close">انصراف</button><button class="btn" type="submit">ذخیره‌ی نشانی</button></div></form>`, !R.app.matches);
  }
  function addrSave(f) {
    const a = me(); if (!a) return; const fd = new FormData(f), v = (k) => String(fd.get(k) || '').trim(), postal = toLatin(v('postal')).replace(/\D/g, ''), rphone = v('rphone') ? normPh(v('rphone')) : '';
    let first = null; const check = (id, msg, name) => { const el = f.querySelector(`[name="${name}"]`), e = $('#' + id); if (e) e.textContent = msg; if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg && !first) first = el; };
    check('e-ad-title', v('atitle') ? '' : 'یک عنوان بگذارید؛ مثل خانه یا محل کار.', 'atitle');
    check('e-ad-city', v('prov') && v('city') ? '' : 'استان و شهر را بنویسید.', v('prov') ? 'city' : 'prov');
    check('e-ad-address', v('address').length > 8 ? '' : 'نشانی کامل را بنویسید؛ خیابان، کوچه، پلاک و واحد.', 'address');
    check('e-ad-postal', /^\d{10}$/.test(postal) ? '' : 'کد پستی ۱۰ رقمی را بنویسید.', 'postal');
    check('e-ad-rphone', !v('rphone') || /^09\d{9}$/.test(rphone) ? '' : 'موبایل گیرنده را کامل بنویسید یا خالی بگذارید.', 'rphone');
    if (first) { first.focus(); return; }
    const id = f.dataset.id, list = FIN.addrs(a).slice(), x = { id: id || FIN.uid(), title: v('atitle'), name: v('rname'), phone: rphone, prov: v('prov'), city: v('city'), address: v('address'), postal };
    const i = list.findIndex((q) => q.id === id); if (i >= 0) list[i] = x; else list.push(x);
    FIN.addrSet(a, list, fd.get('def') || list.length === 1 ? x.id : a.addrDef);
    if (!accPut(a)) { toast('ذخیره نشد. دوباره امتحان کنید.'); return; }
    closeSheet(); refreshAddr(); toast(id ? 'نشانی ذخیره شد.' : 'نشانی اضافه شد.');
  }
  const refreshAddr = () => { const w = $('#pf-addrs'), a = me(); if (w && a) { w.innerHTML = addrBlock(a); const e = $('#e-pf-addr'); if (e && FIN.addrs(a).length) e.textContent = ''; } else R.rerender(); };

  /* ---------- #invoices: the account's official invoices ---------- */
  function myInvoices() {
    const ph = session(); if (!ph) return [];
    const os = orders().filter((o) => !o.sample && hasInv(o) && (o.phone === ph || o.buyer === ph)).map((o) => ({ t: 'o', x: o, d: o }));
    const rs = R.allReqs().filter((r) => !r.sample && hasInv(r) && r.phone === ph).map((r) => ({ t: 'r', x: r, d: FIN.reqDoc(r) }));
    return os.concat(rs).sort((a, b) => (b.x.inv.at || 0) - (a.x.inv.at || 0));
  }
  function invPage() {
    if (!me()) return `<div class="page-head wrap"><h1>فاکتورهای رسمی من</h1></div><div class="wrap" style="padding-bottom:24px">${loginForm('ورود به حساب', 'فاکتور رسمی همه‌ی خریدهایتان در حساب رستا نگه داشته می‌شود. با شماره‌ی موبایلتان وارد شوید.')}</div>`;
    const l = myInvoices();
    return `<div class="page-head wrap"><h1>فاکتورهای رسمی من</h1><span class="kick" style="font-weight:400">${l.length ? fa(l.length) + ' فاکتور' : 'هنوز فاکتوری نیست'}</span></div>
<div class="wrap bag-wrap" style="display:flex;flex-direction:column;gap:12px;padding-bottom:24px">
<div class="fn-vault">${IC.shield}<span><b>فاکتورتان هیچ‌وقت گم نمی‌شود</b>فاکتور رسمی همه‌ی خریدهایتان از رستا، از سایت یا حضوری در گالری، اینجا می‌ماند. هر وقت خواستید طلایتان را بفروشید یا عوض کنید، همین‌جا ببینید یا چاپ کنید.</span></div>
${l.length ? l.map(({ t, x, d }) => { const n = FIN.orderNums(d), w = Object.entries(n.wByK).map(([k, g]) => `${fa(String(Math.round(g * 100) / 100)).replace('.', '٫')} گرم ${fa(k)} عیار`).join('، '); return `<div class="rcard fn-invc"><span class="top"><b>فاکتور ${esc(fa(x.inv.no))}</b>${x.inv.st === 'ok' ? '<span class="fn-ps" data-k="paid">ثبت‌شده در سامانه‌ی مالیاتی</span>' : ''}</span><small>${fdate(x.inv.at)}، ${t === 'o' ? (x.ch === 'shop' ? 'خرید حضوری در گالری' : 'سفارش ' + fa(x.id)) : 'سفارش اختصاصی ' + fa(x.id)}</small><p>${d.items.map((i) => esc(i.name)).join('، ')}</p><span style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><small style="color:var(--mute)">${w}</small>${money(n.total)}</span><button class="btn o" type="button" data-act="fn-inv" data-t="${t}" data-id="${esc(x.id)}">دیدن و چاپ فاکتور</button></div>`; }).join('') : `<p class="opt-note">فاکتور رسمی هر خرید، بعد از پرداخت کامل و ثبت گالری، خودش اینجا می‌آید.</p><a class="btn o" href="#shop">دیدن جواهرات</a>`}
</div>`;
  }

  /* ---------- paying ---------- */
  function paySheet(t, id, m) {
    const x = getT(t, id); if (!x) return; const [amt, what] = toPay(x, t); if (amt <= 0) { toast('مبلغی برای پرداخت نمانده است.'); return; }
    const now = m === 'gateway' ? FIN.payNow(amt) : amt, P = FIN.load().pay, who = { gateway: 'بانک (شاپرک)', digipay: 'دیجی‌پی', snapp: 'اسنپ‌پی' }[m] || '';
    const note = m === 'snapp' ? 'قسط اول را در اسنپ‌پی می‌پردازید و بقیه را به اسنپ‌پی؛ گالری کل مبلغ را از اسنپ‌پی می‌گیرد.' : m === 'digipay' ? (P.digipay.credit ? 'با کیف پول، کارت یا اعتبار اقساطی دیجی‌پی.' : 'با کیف پول یا کارت در دیجی‌پی.') : '';
    openSheet(m === 'gateway' ? 'درگاه پرداخت' : 'پرداخت با ' + who, `<div class="fn-gw"><span class="lock">${IC.lock}نمایشی: در نسخه‌ی نهایی، صفحه‌ی ${who} باز می‌شود و بعد از پرداخت به همین صفحه برمی‌گردید.</span><small>${t === 'o' ? 'سفارش' : 'سفارش اختصاصی'} ${fa(id)}، ${what}</small><span class="amt">${money(now)}</span>${now < amt ? `<p class="opt-note">سقف هر پرداخت آنلاین ${money(now)} است؛ بعد از این پرداخت، ${money(amt - now)} می‌ماند.</p>` : ''}${note ? `<p class="opt-note">${note}</p>` : ''}<div class="acts"><button class="btn o" type="button" data-act="fn-pay-no" data-t="${t}" data-id="${esc(id)}" data-m="${m}" data-amt="${now}">انصراف یا ناموفق</button><button class="btn" type="button" data-act="fn-pay-ok" data-t="${t}" data-id="${esc(id)}" data-m="${m}" data-amt="${now}">پرداخت موفق</button></div></div>`, !R.app.matches);
  }
  function payDone(t, id, m, amt, ok) {
    const ref = FIN.refNo();
    const x = withT(t, id, (q) => {
      FIN.payAdd(q, { m, amt, ref, by: 'customer', st: ok ? 'ok' : 'fail' });
      if (ok && t === 'o' && q.status === 'new' && FIN.payState(q).k === 'paid') { q.status = 'paid'; (q.history = q.history || []).push({ at: Date.now(), s: 'paid' }); }
      return q;
    });
    closeSheet();
    if (!x) return;
    if (!ok) { toast('پرداخت انجام نشد. هر وقت خواستید دوباره پرداخت کنید.'); return; }
    FIN.sms('paid', x.phone, { نام: x.name || '', سفارش: fa(x.id), مبلغ: R.tmn(amt) }, x.id);
    toast(`پرداخت انجام شد. کد پیگیری ${fa(ref)}`); R.rerender();
  }
  const shrink = (file) => new Promise((res) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.72)); }; im.onerror = () => { URL.revokeObjectURL(u); res(''); }; im.src = u; });
  function rcptSheet(t, id) {
    const x = getT(t, id); if (!x) return; const [amt] = toPay(x, t), P = FIN.load().pay.transfer;
    openSheet('رسید کارت به کارت', `<form id="rc-form" class="cofs" novalidate data-t="${t}" data-id="${esc(id)}"><p class="opt-note">به این حساب واریز کنید، بعد مبلغ و عکس رسید را بفرستید. گالری رسید را بررسی و تأیید می‌کند.</p>${bankBox(P)}
<label class="fld">مبلغ واریزی (تومان)<input name="amt" inputmode="numeric" dir="ltr" value="${fa(amt)}"></label><span class="err" id="e-rc-amt" role="alert"></span>
<label class="fld">شماره‌ی پیگیری یا ۴ رقم آخر کارت مبدأ<input name="ref" inputmode="numeric" dir="ltr" maxlength="24"></label>
<label class="fld">عکس رسید<input name="img" type="file" accept="image/*"></label><span class="err" id="e-rc-img" role="alert"></span>
<div class="acts"><button class="btn o" type="button" data-act="sheet-close">انصراف</button><button class="btn" type="submit">فرستادن رسید</button></div></form>`, !R.app.matches);
  }
  async function rcptSave(f) {
    const fd = new FormData(f), amt = +toLatin(String(fd.get('amt') || '')).replace(/\D/g, ''), ref = toLatin(String(fd.get('ref') || '')).trim(), file = fd.get('img');
    const ea = $('#e-rc-amt'), ei = $('#e-rc-img'); ea.textContent = amt > 0 ? '' : 'مبلغ واریزی را بنویسید.'; ei.textContent = ref || (file && file.size) ? '' : 'شماره‌ی پیگیری را بنویسید یا عکس رسید را بفرستید.';
    if (!(amt > 0) || !(ref || (file && file.size))) return;
    const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
    const img = file && file.size && /^image\//.test(file.type) ? await shrink(file) : '';
    const t = f.dataset.t, id = f.dataset.id;
    const x = withT(t, id, (q) => { FIN.payAdd(q, { m: 'transfer', st: 'wait', amt, ref, img, by: 'customer' }); return q; });
    closeSheet(); if (!x) return;
    FIN.sms('receipt', SETTINGS.contact.manager, { نام: x.name || '', سفارش: fa(x.id), مبلغ: R.tmn(amt) }, x.id);
    toast('رسید فرستاده شد؛ بعد از بررسی گالری تأیید می‌شود.'); R.rerender();
  }

  /* ---------- a custom order's price and deposit (its own page, #req-…) ---------- */
  function reqBlock(r) {
    if (!(+r.quote > 0) && !FIN.paysOf(r).length) return '';
    const mine = session() === r.phone;
    return `<section aria-labelledby="fq-h"><h2 class="sh" id="fq-h">قیمت و پرداخت</h2>${+r.quote > 0 ? (mine ? payBox(r, 'r') : `<div class="fn-box"><div class="fn-rows"><div class="t"><span>قیمت نهایی</span><span>${money(r.quote)}</span></div></div><button class="btn" type="button" data-act="fn-login" data-id="${esc(r.id)}">برای پرداخت، وارد حساب شوید</button></div>`) : `<div class="fn-box">${payList(r)}<p class="opt-note">قیمت نهایی بعد از تأیید طرح اعلام می‌شود.</p></div>`}</section>`;
  }

  /* ---------- clicks and forms ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'fn-pay') paySheet(b.dataset.t, b.dataset.id, b.dataset.m);
    else if (a === 'fn-pay-ok' || a === 'fn-pay-no') payDone(b.dataset.t, b.dataset.id, b.dataset.m, +b.dataset.amt, a === 'fn-pay-ok');
    else if (a === 'fn-rc') rcptSheet(b.dataset.t, b.dataset.id);
    else if (a === 'fn-inv') { const x = getT(b.dataset.t, b.dataset.id); if (x && hasInv(x)) FIN.printDoc(FIN.invoiceHTML(b.dataset.t === 'o' ? x : FIN.reqDoc(x)), 'فاکتور رسمی ' + fa(x.inv.no)); }
    else if (a === 'fn-rcpt') { const o = getT('o', b.dataset.id); if (o) FIN.printDoc(FIN.receiptHTML(o), 'رسید سفارش ' + fa(o.id)); }
    else if (a === 'fn-copy') { const v = b.dataset.copy || ''; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('کپی شد.'), () => toast(fa(v))); }
    else if (a === 'fn-login') { const r = getT('r', b.dataset.id); if (r) otpStart(r.phone, 'برای پرداخت، شماره‌ی موبایلی را که با آن سفارش داده‌اید تأیید کنید.', (p) => { logIn(p, r.name); R.rerender(); }); }
    else if (a === 'ad-new') addrSheet('');
    else if (a === 'ad-edit') addrSheet(b.dataset.id);
    else if (a === 'ad-at') { const w = b.closest('.fld'), inp = w && w.querySelector('input[name="atitle"]'); if (inp) inp.value = b.dataset.t; w.querySelectorAll('[data-act="ad-at"]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); }
    else if (a === 'ad-def') { const u = me(); if (!u) return; FIN.addrSet(u, FIN.addrs(u).slice(), b.dataset.id); accPut(u); refreshAddr(); toast('نشانی پیش‌فرض عوض شد.'); }
    else if (a === 'ad-del') { const u = me(), x = u && FIN.addrs(u).find((q) => q.id === b.dataset.id); if (!x) return; openSheet('حذف نشانی', `<div class="dconf"><p>نشانی «<b>${esc(x.title || '')}</b>» حذف می‌شود.</p><p class="opt-note">${esc(FIN.addrLine(x))}</p><div class="acts"><button class="btn o" type="button" data-act="sheet-close">انصراف</button><button class="btn" type="button" data-act="ad-del-yes" data-id="${esc(x.id)}">حذف نشانی</button></div></div>`, !R.app.matches); }
    else if (a === 'ad-del-yes') { const u = me(); if (!u) return; FIN.addrSet(u, FIN.addrs(u).filter((q) => q.id !== b.dataset.id), u.addrDef === b.dataset.id ? '' : u.addrDef); accPut(u); closeSheet(); refreshAddr(); toast('نشانی حذف شد.'); }
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'ad-form') { e.preventDefault(); addrSave(e.target); }
    if (e.target.id === 'rc-form') { e.preventDefault(); rcptSave(e.target); }
  });

  const has = (h) => h === 'addresses' || h === 'invoices' || (h.startsWith('ord-') && orders().some((o) => o.id === h.slice(4)));
  function route(h) {
    if (h === 'addresses') return { bar: ['نشانی‌های من'], html: addrPage(), title: 'نشانی‌های من · رستا' };
    if (h === 'invoices') return { bar: ['فاکتورهای رسمی من'], html: invPage(), title: 'فاکتورهای رسمی من · رستا' };
    const o = orders().find((x) => x.id === h.slice(4));
    return { bar: ['سفارش ' + fa(o.id)], html: ordPage(o), title: 'سفارش ' + fa(o.id) + ' · رستا' };
  }
  function after(h) { if (autoPay && h === 'ord-' + autoPay) { const id = autoPay, o = getT('o', id); autoPay = null; if (o) setTimeout(() => paySheet('o', id, o.pay), 450); } }
  /* the store may have drawn its first page before this file arrived */
  setTimeout(() => { const c = R.cur; if (c && (has(c) || c === 'profile' || c.startsWith('req-'))) R.rerender(); }, 0);
  return { has, route, after, reqBlock, addrBlock, payState: PS, invCount: () => myInvoices().length };
})();
window.FINS = FINS;

/* Rasta finance, panel section «مالی و حسابداری». Loaded after admin.js, which shares its tools on window.RADMIN, and finance.js.
   #fin             report: sales, gold, making charge, profit, VAT by month and season, money in by method, expenses, CSV
   #ledger          every payment and refund of orders and custom orders, receipts to confirm, expenses and other money
   #ledger-accts    money accounts (gateway, bank, card reader, cash box, old gold) and their balances
   #invoices        official invoices and their state in the tax system (سامانه‌ی مؤدیان)
   #coupons         discount codes
   #fin-set         payment methods, invoice and seller details, SMS texts
   #staff           panel users and what each role may do (the final store signs them in on the server)
   #orders-pos      a sale in the gallery: pieces from stock, the customer, payments (old gold in trade too)
   and on an order's and a custom order's page: payments, refunds, the invoice and the price split. */
(() => {
  'use strict';
  const R = window.RADMIN; if (!R || typeof FIN === 'undefined') return;
  const { NAV, VIEWS, ACT, SECTION, REC, card, fIn, fTa, fSel, fSw, fSeg, noteBox, chip, empty, thumb, toast, modal, closeModal, ask, show, head, editor, setDirty, paint, paintNav, route, persist, I, esc, fa, tmn, money, fw, when, phoneFa, normPhone, uid, clone, prod, pimg, catName, LST, lbar, lpage, lcount, hit, putOrders, putReqs, stockApply, stockTot, rawRows, rowName } = R;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const sv = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    fin: sv('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    led: sv('<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9.5h17M7.5 14.5h4"/>'),
    inv: sv('<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8.5h6M9 12h6"/>'),
    cp: sv('<path d="M3.5 8.5V6a1.5 1.5 0 0 1 1.5-1.5h14A1.5 1.5 0 0 1 20.5 6v2.5a2.5 2.5 0 0 0 0 5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18v-4.5a2.5 2.5 0 0 0 0-5z"/><path d="M14 5v14" stroke-dasharray="2 2.2"/>'),
    set: sv('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 14.5h3"/>'),
    staff: sv('<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M17 11.5l1.4 1.4 2.6-2.8"/>'),
    print: sv('<path d="M7 9V3.5h10V9M7 17H4.5V10a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v7H17"/><path d="M7 14h10v6.5H7z"/>')
  };
  const F0 = () => FIN.load(), MN = FIN.MN, r1k = FIN.r1k, num = FIN.num;

  /* ---------- nav ---------- */
  if (!NAV.some((g) => g[1].some((x) => x[0] === 'fin'))) NAV.splice(1, 0, ['مالی و حسابداری', [
    ['fin', 'گزارش مالی', IC.fin], ['ledger', 'دریافت‌ها و هزینه‌ها', IC.led, () => waits().length], ['invoices', 'فاکتورها و مؤدیان', IC.inv, () => invRows().filter((x) => x.inv && x.inv.st === 'ready').length],
    ['coupons', 'کدهای تخفیف', IC.cp], ['fin-set', 'پرداخت، فاکتور و پیامک', IC.set], ['staff', 'کاربران و دسترسی‌ها', IC.staff]]]);
  SECTION.ledger = 'ledger'; SECTION.fin = 'fin-set'; SECTION.orders = 'orders';

  /* ---------- records: store orders and custom orders that carry money ---------- */
  const getT = (t, id) => (t === 'o' ? REC.orders() : REC.reqs()).find((q) => q.id === id);
  function withT(t, id, fn) { const l = t === 'o' ? REC.orders() : REC.reqs(), x = l.find((q) => q.id === id); if (!x) return null; const out = fn(x); (t === 'o' ? putOrders : putReqs)(l); return out; }
  const MET = { 'زرد': 'zard', 'سفید': 'sefid', 'رز': 'roz' };
  const pW = (s) => +toEn(String(s || '')).replace(/[^\d.]/g, '') || 0;
  const doneAt = (r) => ((r.history || []).find((h) => h.s === 'done' || h.s === 'sent') || {}).at || 0;
  /* a custom order as an order-like record, for invoices and reports */
  const reqAsOrder = (r) => FIN.reqDoc(r, db().settings);
  const db = () => R.db;
  /* every record with money on it: [{ t: 'o'|'r', x }] */
  const docs = () => REC.orders().map((x) => ({ t: 'o', x })).concat(REC.reqs().filter((r) => +r.quote > 0 || FIN.paysOf(r).length).map((x) => ({ t: 'r', x })));
  const waits = () => docs().flatMap(({ t, x }) => FIN.paysOf(x).filter((p) => p.st === 'wait').map((p) => ({ t, x, p })));
  const PSC = { paid: 'st-ok', refunded: 'st-ok', part: 'st-warn', review: 'st-warn', unpaid: 'st-new', refund: 'st-bad', over: 'st-bad', none: 'st-draft', noquote: 'st-draft' };
  const psChip = (x) => { const s = FIN.payState(x); return chip(PSC[s.k] || 'st-draft', s.k === 'part' ? 'مانده ' + tmn(s.left) : s.n); };
  const refresh = () => { if (R.ED) paint(true); else route(); paintNav(); };
  const sumBy = (l, f) => l.reduce((a, x) => a + (+f(x) || 0), 0);
  const csv = (rows, name) => { const t = '﻿' + rows.map((r) => r.map((v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('فایل دانلود شد؛ در اکسل باز می‌شود.'); };
  const tbl = (heads, rows, foot) => `<div class="fa-scroll"><table class="fa-tbl"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody>${foot ? `<tfoot>${foot}</tfoot>` : ''}</table></div>`;

  /* ---------- invoices ---------- */
  const sellerMissing = (F) => ['seller', 'eco', 'nid', 'postal', 'address'].filter((k) => !String(F.inv[k] || '').trim());
  function invIssue(t, id, F) {
    F = F || F0(); let no = '';
    withT(t, id, (x) => { if (x.inv && x.inv.no) return; no = (F.inv.prefix || '') + toEn(String(F.inv.next)); const nid = t === 'o' ? x.nid : (accGet(normPhone(x.phone)) || {}).nid; x.inv = { no, at: Date.now(), st: 'ready', type: FIN.nidOk(nid) ? 1 : 2 }; F.inv.next = (+toEn(String(F.inv.next)) || 1000) + 1; });
    if (no) {
      FIN.save(F); const x = getT(t, id);
      /* the customer keeps every official invoice in their Rasta account */
      if (x && !x.sample && x.phone) FIN.sms('inv', x.phone, { نام: x.name || '', سفارش: fa(x.id), لینک: location.href.replace(/admin\.html.*$/, 'index.html#invoices') }, x.id);
    }
    return no;
  }
  /* fully paid sales get their invoice number by themselves when «صدور خودکار» is on (sample records excluded) */
  function invAuto() {
    const F = F0(); if (!F.inv.auto) return 0; let n = 0;
    docs().filter(({ t, x }) => !x.sample && !(x.inv && x.inv.no) && x.status !== 'cancel' && (t === 'o' || ['done', 'sent'].includes(x.status)) && FIN.payState(x).k === 'paid')
      .sort((a, b) => a.x.at - b.x.at).forEach(({ t, x }) => { if (invIssue(t, x.id)) n++; });
    return n;
  }
  const invRows = () => docs().map(({ t, x }) => ({ t, x, inv: x.inv, o: t === 'o' ? x : reqAsOrder(x) })).filter((r) => (r.inv && r.inv.no) || (!r.x.sample && r.x.status !== 'cancel' && FIN.payState(r.x).k === 'paid' && (r.t === 'o' || ['done', 'sent'].includes(r.x.status))));
  const INVST = [['ready', 'آماده‌ی ارسال به سامانه'], ['sent', 'ارسال‌شده، منتظر نتیجه'], ['ok', 'تأییدشده در سامانه'], ['rej', 'ردشده؛ اصلاح و ارسال دوباره'], ['void', 'ابطال‌شده']];
  const INVC = { ready: 'st-warn', sent: 'st-sent', ok: 'st-ok', rej: 'st-bad', void: 'st-draft' };
  const invName = (k) => (INVST.find((x) => x[0] === k) || INVST[0])[1];
  const docOf = (t, id) => { const x = getT(t, id); return x ? (t === 'o' ? x : reqAsOrder(x)) : null; };

  function invCard(id, t = 'o') {
    const x = getT(t, id); if (!x) return ''; const F = F0(), v = x.inv, ps = FIN.payState(x), miss = sellerMissing(F), nid = t === 'o' ? x.nid : (accGet(normPhone(x.phone)) || {}).nid;
    if (t === 'r' && !+x.quote) return '';
    const warn = (miss.length ? noteBox(`اطلاعات فروشنده برای فاکتور رسمی کامل نیست. <a href="#fin-set" style="text-decoration:underline">ثبت در «پرداخت، فاکتور و پیامک»</a>`, 1) : '') + (!FIN.nidOk(nid) ? noteBox('کد ملی خریدار ثبت نشده؛ فاکتور «نوع دوم» (بدون مشخصات کامل خریدار) صادر می‌شود.', 1) : '');
    if (!v || !v.no) return card('فاکتور رسمی', ps.k === 'paid' ? 'پرداخت کامل شده؛ آماده‌ی صدور' : 'بعد از پرداخت کامل صادر می‌شود', `${warn}<div class="row" style="gap:8px;margin-top:${warn ? 10 : 0}px"><button class="btn sm" type="button" data-act="fa-inv-new" data-t="${t}" data-id="${esc(id)}"${ps.k === 'paid' ? '' : ' disabled'}>صدور فاکتور</button><button class="btn o sm" type="button" data-act="fa-inv-print" data-t="${t}" data-id="${esc(id)}">${IC.print}پیش‌فاکتور</button></div>`);
    return card('فاکتور رسمی', `شماره‌ی ${esc(fa(v.no))}، ${when(v.at)}، نوع ${v.type === 1 ? 'اول' : 'دوم'}`, `<div class="stack">${warn}
<label class="f"><span class="fl">وضعیت در سامانه‌ی مؤدیان</span><select data-invst="${t}:${esc(id)}">${INVST.map(([k, n]) => `<option value="${k}"${k === v.st ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
<label class="f"><span class="fl">شماره‌ی منحصربه‌فرد مالیاتی <small class="mute">بعد از ارسال، از سامانه یا شرکت معتمد</small></span><input data-invtax="${t}:${esc(id)}" class="ltr" value="${esc(v.taxId || '')}" placeholder="مثلاً A1B2C3…"></label>
<div class="row" style="gap:8px"><button class="btn o sm" type="button" data-act="fa-inv-print" data-t="${t}" data-id="${esc(id)}">${IC.print}چاپ فاکتور رسمی</button></div></div>`);
  }
  document.addEventListener('change', (e) => {
    const el = e.target, a = el.dataset || {};
    if (a.invst || a.invtax) { const [t, id] = (a.invst || a.invtax).split(':'); withT(t, id, (x) => { if (!x.inv) return; if (a.invst) x.inv.st = el.value; else { x.inv.taxId = toEn(el.value).trim(); if (x.inv.taxId && x.inv.st === 'ready') x.inv.st = 'sent'; } }); toast('فاکتور ذخیره شد.'); refresh(); }
  });
  ACT['fa-inv-new'] = (b) => { const no = invIssue(b.dataset.t, b.dataset.id); toast(no ? `فاکتور ${fa(no)} صادر شد.` : 'این فاکتور قبلاً صادر شده است.'); refresh(); };
  ACT['fa-inv-print'] = (b) => { const o = docOf(b.dataset.t, b.dataset.id); if (o) FIN.printDoc(FIN.invoiceHTML(o), (o.inv && o.inv.no ? 'فاکتور ' + fa(o.inv.no) : 'پیش‌فاکتور سفارش ' + fa(o.id))); };

  /* ---------- an order's price split (panel only) ---------- */
  function brCard(id) {
    const o = getT('o', id); if (!o) return ''; const n = FIN.orderNums(o);
    const rows = o.items.map((it) => { const b = FIN.brOf(it, o), q = +it.qty || 1; return `<tr><td>${esc(it.name)}${q > 1 ? ' ×' + fa(q) : ''}</td><td class="num">${fw(+it.w || 0)}</td><td class="num">${tmn(b.gold * q)}</td><td class="num">${tmn(b.oj * q)}</td><td class="num">${tmn(b.profit * q)}</td><td class="num">${tmn(b.tax * q)}</td></tr>`; }).join('');
    return card('ریز قیمت', `فقط در پنل؛ مشتری نمی‌بیند${n.est ? '. سفارش قدیمی: از مبلغ و نرخ روز سفارش حساب شده' : ''}`, tbl(['قطعه', 'وزن', 'ارزش طلا', 'اجرت', 'سود', 'مالیات'], [rows], `<tr><td>جمع</td><td class="num">${fw(Math.round(Object.values(n.wByK).reduce((a, x) => a + x, 0) * 100) / 100)}</td><td class="num">${tmn(n.gold)}</td><td class="num">${tmn(n.oj)}</td><td class="num">${tmn(n.profit)}</td><td class="num">${tmn(n.tax)}</td></tr>`) + (o.disc ? `<p class="fh" style="margin-top:8px">کد تخفیف ${esc(o.coupon)}: ${money(o.disc)} از اجرت کم شده (سود و مالیات دوباره حساب شده‌اند).</p>` : ''));
  }

  /* ---------- payments on an order or a custom order ---------- */
  function payCard(id, t = 'o') {
    const x = getT(t, id); if (!x) return ''; const ps = FIN.payState(x), list = FIN.paysOf(x), F = F0(), acct = (k) => (F.accts.find((a) => a.id === k) || {}).n || '';
    if (t === 'r' && !+x.quote && !list.length) return card('پرداخت‌ها', '', `<p class="fh">بعد از نوشتن قیمت نهایی، پیش‌پرداخت و مانده‌ی مشتری اینجا ثبت می‌شود.</p><button class="btn o sm" type="button" data-act="fa-pay-add" data-t="r" data-id="${esc(id)}" style="margin-top:8px">${I.plus}ثبت دریافت</button>`);
    const rows = [['مبلغ', money(ps.due)], ['پرداخت‌شده', money(ps.paid)], ps.back ? ['بازگشت داده‌شده', money(ps.back)] : null, ps.left && x.status !== 'cancel' ? ['مانده', money(ps.left), 't'] : null].filter(Boolean);
    const item = (p) => `<div class="fa-pay${p.st === 'wait' ? ' wait' : p.st === 'rej' || p.st === 'fail' ? ' rej' : ''}"><span class="tx"><b>${p.kind === 'refund' ? 'بازگشت وجه، ' : ''}${MN[p.m] || p.m}، ${money(p.amt)}</b><small>${when(p.at)}${p.ref ? '، پیگیری ' + esc(fa(p.ref)) : ''}${p.acct ? '، ' + esc(acct(p.acct)) : ''}${p.by === 'customer' ? '، از طرف مشتری' : ''}${p.gold ? `، ${fw(p.gold.w)} گرم ${fa(p.gold.k)} عیار به نرخ ${tmn(p.gold.rate)}` : ''}${p.note ? '، ' + esc(p.note) : ''}${p.why ? '، علت رد: ' + esc(p.why) : ''}${p.old ? '، ثبت‌شده پیش از دفتر پرداخت' : ''}</small></span><span class="end">${p.st === 'wait' ? chip('st-warn', 'منتظر تأیید') : p.st === 'rej' ? chip('st-bad', 'رد شد') : p.st === 'fail' ? chip('st-draft', 'ناموفق') : chip('st-ok', p.kind === 'refund' ? 'بازگردانده شد' : 'دریافت شد')}${p.img ? `<img src="${esc(p.img)}" alt="رسید واریز" data-act="zoom" data-src="${esc(p.img)}">` : ''}</span>
${p.st === 'wait' ? `<span class="acts"><button class="btn sm" type="button" data-act="fa-ok" data-t="${t}" data-id="${esc(id)}" data-p="${esc(p.id)}">تأیید رسید</button><button class="btn o sm" type="button" data-act="fa-rej" data-t="${t}" data-id="${esc(id)}" data-p="${esc(p.id)}">رد رسید</button></span>` : p.by === 'admin' && !p.old ? `<span class="acts"><button class="btn g sm" type="button" data-act="fa-del" data-t="${t}" data-id="${esc(id)}" data-p="${esc(p.id)}">${I.trash || ''}حذف</button></span>` : ''}</div>`;
    return card('پرداخت‌ها', `${FIN.PSN[ps.k]}${ps.wait ? `، ${fa(ps.wait)} رسید منتظر تأیید` : ''}`, `<div>${rows.map(([k, v, c]) => `<div class="fa-sumrow${c ? ' t' : ''}"><span>${k}</span><span>${v}</span></div>`).join('')}</div>${list.length ? `<div class="fa-pays" style="margin-top:12px">${list.slice().reverse().map(item).join('')}</div>` : ''}
<div class="row" style="gap:8px;margin-top:12px"><button class="btn o sm" type="button" data-act="fa-pay-add" data-t="${t}" data-id="${esc(id)}">${I.plus}ثبت دریافت</button>${ps.net > 0 ? `<button class="btn g sm" type="button" data-act="fa-refund" data-t="${t}" data-id="${esc(id)}">بازگشت وجه</button>` : ''}</div>${x.status === 'cancel' && ps.net > 0 ? noteBox(`این ${t === 'o' ? 'سفارش' : 'درخواست'} لغو شده و ${money(ps.net)} باید به مشتری بازگردانده شود.`, 1) : ''}`);
  }
  /* after money comes in: a store order that is now paid in full moves from «ثبت شد» to «پرداخت شد» */
  function afterPay(t, id) {
    let moved = false;
    withT(t, id, (x) => { if (t === 'o' && x.status === 'new' && FIN.payState(x).k === 'paid') { x.status = 'paid'; (x.history = x.history || []).push({ at: Date.now(), s: 'paid' }); moved = true; } });
    if (moved && R.ED && R.ED.draft && R.ED.draft.status === 'new') { R.ED.draft.status = 'paid'; R.ED.data.status = 'paid'; }
    invAuto();
  }
  function payModal(t, id, kind) {
    const x = getT(t, id); if (!x) return; const ps = FIN.payState(x), F = F0(), refund = kind === 'refund';
    const ms = refund ? ['transfer', 'cash', 'pos', 'gateway'] : FIN.ADMIN_M, def = refund ? ps.net : t === 'r' ? Math.max(0, (+x.depAsk || 0) - ps.net) || ps.left : ps.left;
    const s = modal(refund ? 'بازگشت وجه به مشتری' : 'ثبت دریافت', `<div class="stack">
<label class="f"><span class="fl">روش</span><select id="pm-m">${ms.map((m) => `<option value="${m}">${MN[m]}</option>`).join('')}</select></label>
<div id="pm-gold" class="cols2" hidden><label class="f"><span class="fl">وزن طلای کهنه (گرم)</span><input id="pm-gw" inputmode="decimal"></label><label class="f"><span class="fl">عیار</span><select id="pm-gk">${KARATS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}<option value="17">۱۷ عیار (طلای آب‌شده)</option></select></label><label class="f"><span class="fl">نرخ هر گرم (تومان)</span><input id="pm-gr" inputmode="numeric"></label><p class="fh" style="align-self:end">نرخ پیش‌فرض: نرخ روز${+F.pay.oldCut ? ` منهای ${fa(F.pay.oldCut)}٪` : ''}؛ از «پرداخت، فاکتور و پیامک» عوض می‌شود.</p></div>
<div class="cols2"><label class="f"><span class="fl">مبلغ (تومان)</span><input id="pm-amt" inputmode="numeric" value="${def ? tmn(def) : ''}"></label><label class="f"><span class="fl">حساب</span><select id="pm-acct">${F.accts.map((a) => `<option value="${a.id}">${esc(a.n)}</option>`).join('')}</select></label></div>
<label class="f"><span class="fl">شماره‌ی پیگیری <small class="mute">اختیاری</small></span><input id="pm-ref" class="ltr"></label>
<label class="f"><span class="fl">توضیح <small class="mute">اختیاری</small></span><input id="pm-note"></label>
${!refund && x.phone ? `<label class="chk"><input type="checkbox" id="pm-sms"${t === 'o' && x.ch === 'shop' ? '' : ' checked'}><span>پیامک «پرداخت رسید» برای مشتری</span></label>` : ''}</div>`,
      `<button class="btn" type="button" data-pm="ok">${refund ? 'ثبت بازگشت وجه' : 'ثبت دریافت'}</button><button class="btn o" type="button" data-pm="no">انصراف</button>`);
    const m = s.querySelector('#pm-m'), ac = s.querySelector('#pm-acct'), gb = s.querySelector('#pm-gold'), gw = s.querySelector('#pm-gw'), gk = s.querySelector('#pm-gk'), gr = s.querySelector('#pm-gr'), am = s.querySelector('#pm-amt');
    const oldRate = () => Math.round(rateFor(+gk.value, db().settings) * (1 - (+F.pay.oldCut || 0) / 100) / 1000) * 1000;
    const calc = () => { const w = +toEn(gw.value).replace(/[^\d.]/g, '') || 0, r = +toEn(gr.value).replace(/\D/g, '') || 0; if (w && r) am.value = tmn(r1k(w * r)); };
    const sync = () => { ac.value = FIN.acctFor(m.value, F); gb.hidden = m.value !== 'oldgold'; if (m.value === 'oldgold' && !gr.value) { gr.value = tmn(oldRate()); calc(); } };
    m.onchange = sync; gk.onchange = () => { gr.value = tmn(oldRate()); calc(); }; gw.oninput = calc; gr.oninput = calc; sync();
    s.querySelector('[data-pm="no"]').onclick = () => closeModal();
    s.querySelector('[data-pm="ok"]').onclick = () => {
      const amt = +toEn(am.value).replace(/\D/g, '') || 0; if (!(amt > 0)) { toast('مبلغ را بنویسید.', true); am.focus(); return; }
      if (refund && amt > ps.net) { toast(`بیشتر از ${money(ps.net)} پرداخت نشده است.`, true); return; }
      const p = { m: m.value, amt, acct: ac.value, ref: toEn(s.querySelector('#pm-ref').value).trim(), note: s.querySelector('#pm-note').value.trim(), by: 'admin', kind: refund ? 'refund' : 'pay' };
      if (m.value === 'oldgold') { const w = +toEn(gw.value).replace(/[^\d.]/g, '') || 0; if (!w) { toast('وزن طلای کهنه را بنویسید.', true); gw.focus(); return; } p.gold = { w, k: +gk.value, rate: +toEn(gr.value).replace(/\D/g, '') || 0 }; }
      const sms = s.querySelector('#pm-sms'), x2 = withT(t, id, (q) => { FIN.payAdd(q, p); return q; }); closeModal();
      if (!refund) { afterPay(t, id); if (sms && sms.checked) FIN.sms('paid', x2.phone, { نام: x2.name || '', سفارش: fa(x2.id), مبلغ: tmn(amt) }, x2.id); }
      toast(refund ? 'بازگشت وجه ثبت شد.' : 'دریافت ثبت شد.'); refresh();
    };
  }
  ACT['fa-pay-add'] = (b) => payModal(b.dataset.t, b.dataset.id);
  ACT['fa-refund'] = (b) => payModal(b.dataset.t, b.dataset.id, 'refund');
  ACT['fa-ok'] = (b) => {
    const { t, id } = b.dataset; let x2 = null, amt = 0;
    withT(t, id, (q) => { const p = FIN.paysOf(q).find((z) => z.id === b.dataset.p); if (!p) return; p.st = 'ok'; p.okAt = Date.now(); amt = p.amt; x2 = q; });
    if (!x2) return; afterPay(t, id); FIN.sms('paid', x2.phone, { نام: x2.name || '', سفارش: fa(x2.id), مبلغ: tmn(amt) }, x2.id); toast('رسید تأیید شد و پیامک برای مشتری رفت.'); refresh();
  };
  ACT['fa-rej'] = (b) => {
    const { t, id } = b.dataset, s = modal('رد رسید واریز', `<label class="f"><span class="fl">علت (برای مشتری پیامک می‌شود)</span><input id="rj-why" value="مبلغی با این مشخصات به حساب گالری نرسیده است"></label>`, '<button class="btn bad" type="button" data-rj="ok">رد رسید</button><button class="btn o" type="button" data-rj="no">انصراف</button>');
    s.querySelector('[data-rj="no"]').onclick = () => closeModal();
    s.querySelector('[data-rj="ok"]').onclick = () => { const why = s.querySelector('#rj-why').value.trim(); let x2 = null; withT(t, id, (q) => { const p = FIN.paysOf(q).find((z) => z.id === b.dataset.p); if (p) { p.st = 'rej'; p.why = why; x2 = q; } }); closeModal(); if (x2) FIN.sms('rej', x2.phone, { نام: x2.name || '', سفارش: fa(x2.id), علت: why }, x2.id); toast('رسید رد شد.'); refresh(); };
  };
  ACT['fa-del'] = async (b) => { if (!(await ask('حذف پرداخت', 'این ردیف از پرداخت‌ها حذف می‌شود.', 'حذف', 1))) return; withT(b.dataset.t, b.dataset.id, (q) => { q.pays = FIN.paysOf(q).filter((p) => p.id !== b.dataset.p); }); toast('حذف شد.'); refresh(); };

  /* ---------- a custom order's final price and deposit (inside the request editor) ---------- */
  const reqCalc = (f) => {
    const S = db().settings, w = +f.w || 0, k = +f.k || 18, rate = rateFor(k, S), P = (+S.profit || 0) / 100, V = (+S.vat || 0) / 100, rnd = (x) => Math.round(x / 1000) * 1000;
    const gold = rnd(w * rate), oj = rnd(w * (f.ojT === 'amt' ? +f.oj || 0 : rate * (+f.oj || 0) / 100)), profit = rnd((gold + oj) * P), tax = rnd((oj + profit) * V), acc = rnd(+f.acc || 0);
    return { gold, oj, profit, tax, acc, total: gold + oj + profit + tax + acc, rate };
  };
  function reqPriceCard(r, d) {
    const f = d.fin, c = reqCalc(f), ps = FIN.payState(Object.assign({}, r, { quote: d.quote }));
    return card('قیمت و پیش‌پرداخت', 'مشتری قیمت نهایی و پیش‌پرداخت را در صفحه‌ی درخواستش می‌بیند و همان‌جا آنلاین یا با کارت به کارت می‌پردازد. ریز قیمت را نمی‌بیند.', `<div class="stack">
<details class="adv-in"${+f.w ? ' open' : ''}><summary>حساب قیمت از وزن نهایی</summary><div class="stack" style="margin-top:12px">
<div class="cols2">${fIn('وزن نهایی', 'fin.w', f.w, { t: 'n', unit: 'گرم', im: 'decimal' })}${fSel('عیار', 'fin.k', f.k, KARATS, { t: 'n' })}</div>
${fSeg('اجرت ساخت', 'fin.ojT', f.ojT, [['pct', 'درصد از قیمت طلا'], ['amt', 'مبلغ برای هر گرم']])}
<div class="cols2">${fIn(f.ojT === 'amt' ? 'اجرت هر گرم' : 'درصد اجرت', 'fin.oj', f.ojT === 'amt' && f.oj ? tmn(f.oj) : f.oj, { t: 'n', unit: f.ojT === 'amt' ? 'تومان' : '٪', im: 'decimal' })}${fIn('سنگ و متعلقات', 'fin.acc', f.acc ? tmn(f.acc) : '', { t: 'n', unit: 'تومان', im: 'numeric', opt: 1 })}</div>
${+f.w ? `<div>${[['ارزش طلا (نرخ امروز)', c.gold], ['اجرت', c.oj], ['سود فروشنده', c.profit], ['مالیات بر ارزش افزوده', c.tax], c.acc ? ['سنگ و متعلقات', c.acc] : null].filter(Boolean).map(([k, v]) => `<div class="fa-sumrow"><span>${k}</span><span>${money(v)}</span></div>`).join('')}<div class="fa-sumrow t"><span>قیمت با فرمول</span><span>${money(c.total)}</span></div></div><button class="btn o sm" type="button" data-act="fq-use">قرار دادن در قیمت نهایی</button>` : '<p class="fh">وزن را بنویسید تا قیمت با فرمول فروشگاه حساب شود.</p>'}
</div></details>
<div class="cols2">${fIn('قیمت نهایی', 'quote', d.quote ? tmn(d.quote) : '', { t: 'n', unit: 'تومان', im: 'numeric', opt: 1 })}${fIn('پیش‌پرداخت برای شروع ساخت', 'depAsk', d.depAsk ? tmn(d.depAsk) : '', { t: 'n', unit: 'تومان', im: 'numeric', opt: 1 })}</div>
${+d.quote ? `<div class="row" style="gap:6px">${[30, 50, 100].map((p) => `<button class="btn g sm" type="button" data-act="fq-dep" data-p="${p}">${p === 100 ? 'کل مبلغ' : fa(p) + '٪'}</button>`).join('')}</div>` : ''}
${+d.quote ? `<p class="fh">پرداخت‌شده تا حالا: ${money(ps.net)}${ps.left ? `، مانده ${money(ps.left)}` : ''}. با ذخیره‌ی پیش‌پرداخت تازه، پیامک برای مشتری می‌رود.</p>` : ''}</div>`);
  }
  ACT['fq-use'] = () => { const E = R.ED; if (!E) return; const c = reqCalc(E.draft.fin); E.draft.quote = c.total; E.draft.fin.rate = +db().settings.rate; setDirty(true); paint(true); };
  ACT['fq-dep'] = (b) => { const E = R.ED; if (!E || !+E.draft.quote) return; E.draft.depAsk = r1k(+E.draft.quote * +b.dataset.p / 100); setDirty(true); paint(true); };

  /* ---------- report ---------- */
  const PERS = [['d0', 'امروز'], ['d1', 'دیروز'], ['m0', 'این ماه'], ['m1', 'ماه قبل'], ['q0', 'این فصل'], ['q1', 'فصل قبل'], ['y0', 'امسال'], ['y1', 'پارسال'], ['all', 'همه'], ['cu', 'بازه‌ی دلخواه']];
  /* «1405/09/24» → [1405, 9, 24], or null */
  const jParts = (v) => { const m = /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/.exec(toEn(v || '').trim()); if (!m) return null; const a = [+m[1], +m[2], +m[3]]; return a[1] >= 1 && a[1] <= 12 && a[2] >= 1 && a[2] <= 31 ? a : null; };
  const jStr = (a) => (a ? fa(`${a[0]}/${String(a[1]).padStart(2, '0')}/${String(a[2]).padStart(2, '0')}`) : '');
  const perOf = (s) => (s.per === 'cu' && s.from && s.to ? FIN.period('cu', s.from, s.to) : FIN.period(s.per === 'cu' ? 'm0' : s.per));
  /* the period buttons, and for «بازه‌ی دلخواه» two Jalali days */
  const perBar = (s, act, lk) => `<nav class="fa-per" aria-label="بازه">${PERS.map(([k, n]) => `<button type="button" data-act="${act}" data-k="${k}" class="${k === s.per ? 'on' : ''}"${k === s.per ? ' aria-pressed="true"' : ''}>${n}</button>`).join('')}</nav>
${s.per === 'cu' ? `<div class="fa-cu"><label class="f"><span class="fl">از</span><input id="cu-from" inputmode="numeric" class="ltr" placeholder="۱۴۰۵/۰۹/۰۱" value="${jStr(s.from)}"></label><label class="f"><span class="fl">تا</span><input id="cu-to" inputmode="numeric" class="ltr" placeholder="۱۴۰۵/۰۹/۲۶" value="${jStr(s.to)}"></label><button class="btn sm" type="button" data-act="fa-cu" data-lk="${lk}">نمایش</button></div>` : ''}`;
  ACT['fa-cu'] = (b) => {
    const a = jParts($('#cu-from').value), z = jParts($('#cu-to').value); if (!a || !z) { toast('تاریخ‌ها را مثل ۱۴۰۵/۰۹/۰۱ بنویسید.', true); return; }
    const s = LST(b.dataset.lk, { per: 'm0' }); s.from = a; s.to = z; s.pg = 1; route();
  };
  /* sales in a period: store orders by their date, custom orders by the day they were finished; cancelled ones left out */
  function salesIn(per) {
    const os = REC.orders().filter((o) => o.status !== 'cancel' && per.has(o.at)).map((o) => ({ o, t: 'o', ch: o.ch === 'shop' ? 'shop' : 'web' }));
    const rs = REC.reqs().filter((r) => +r.quote > 0 && ['done', 'sent'].includes(r.status) && per.has(doneAt(r) || r.at)).map((r) => ({ o: reqAsOrder(r), t: 'r', ch: 'req' }));
    return os.concat(rs);
  }
  function moneyIn(per) { /* payments and refunds by their own date */
    const L = []; docs().forEach(({ t, x }) => FIN.paysOf(x).forEach((p) => { if (p.st === 'ok' && per.has(p.at)) L.push(Object.assign({ t, x }, p)); })); return L;
  }
  VIEWS.fin = () => {
    const s = LST('fin', { per: 'm0' }), per = perOf(s), F = F0(), sales = salesIn(per), N = sales.map((z) => Object.assign({ ch: z.ch }, FIN.orderNums(z.o)));
    const S = { n: N.length, total: sumBy(N, (n) => n.total), gold: sumBy(N, (n) => n.gold), oj: sumBy(N, (n) => n.oj), profit: sumBy(N, (n) => n.profit), tax: sumBy(N, (n) => n.tax), acc: sumBy(N, (n) => n.acc), disc: sumBy(N, (n) => n.disc), ship: sumBy(N, (n) => n.ship) };
    const wByK = {}; N.forEach((n) => Object.entries(n.wByK).forEach(([k, w]) => { wByK[k] = (wByK[k] || 0) + w; }));
    const ins = moneyIn(per), got = ins.filter((p) => p.kind !== 'refund'), back = ins.filter((p) => p.kind === 'refund'), byM = {}; got.forEach((p) => { byM[p.m] = (byM[p.m] || 0) + (+p.amt || 0); });
    const oldG = {}; got.filter((p) => p.m === 'oldgold' && p.gold).forEach((p) => { oldG[p.gold.k] = (oldG[p.gold.k] || 0) + (+p.gold.w || 0); });
    const led = F.ledger.filter((e) => per.has(e.at)), exp = led.filter((e) => e.t === 'exp'), byCat = {}; exp.forEach((e) => { byCat[e.cat || 'سایر'] = (byCat[e.cat || 'سایر'] || 0) + (+e.amt || 0); });
    const gotT = sumBy(got, (p) => p.amt), backT = sumBy(back, (p) => p.amt), expT = sumBy(exp, (e) => e.amt), oin = sumBy(led.filter((e) => e.t === 'in'), (e) => e.amt), oout = sumBy(led.filter((e) => e.t === 'out'), (e) => e.amt);
    const open = docs().filter(({ x }) => x.status !== 'cancel').map(({ x }) => FIN.payState(x)).filter((q) => q.left > 0 && q.due > 0), recv = sumBy(open, (q) => q.left), refundDue = sumBy(docs().filter(({ x }) => x.status === 'cancel').map(({ x }) => FIN.payState(x)).filter((q) => q.k === 'refund'), (q) => q.net);
    const byCh = { web: N.filter((n) => n.ch === 'web'), shop: N.filter((n) => n.ch === 'shop'), req: N.filter((n) => n.ch === 'req') };
    const tile = (v, t, sub, cls) => `<div class="fa-t${cls ? ' ' + cls : ''}"><b>${v}</b><span>${t}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const bars = (obj, names) => { const tot = Object.values(obj).reduce((a, x) => a + x, 0) || 1; return `<div class="fa-bars">${Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="fa-bar"><span>${esc(names ? names[k] || k : k)}</span><i><b style="width:${Math.max(2, Math.round(v / tot * 100))}%"></b></i><span>${tmn(v)}</span></div>`).join('')}</div>`; };
    /* by month: this Jalali year */
    const [jy] = jparts(new Date()) || [0], months = JM.map((m, i) => ({ m, i, has: (t) => { const a = jparts(new Date(t)); return a && a[0] === jy && a[1] === i + 1; } }));
    const mRows = months.map(({ m, has }) => { const sl = salesIn({ has }).map((z) => FIN.orderNums(z.o)), mi = moneyIn({ has }), ex = F.ledger.filter((e) => e.t === 'exp' && has(e.at)); return [m, sl.length, sumBy(sl, (n) => n.total), sumBy(sl, (n) => n.tax), sumBy(mi.filter((p) => p.kind !== 'refund'), (p) => p.amt) - sumBy(mi.filter((p) => p.kind === 'refund'), (p) => p.amt), sumBy(ex, (e) => e.amt)]; });
    const seasonRows = [0, 1, 2, 3].map((q) => { const r = mRows.slice(q * 3, q * 3 + 3); return [FIN.SEASONS[q], sumBy(r, (x) => x[2]), sumBy(r, (x) => x[3])]; });
    head('گزارش مالی', null, `<button class="btn o sm" type="button" data-act="fa-csv-sales">${I.download || ''}<span>ریز فروش برای حسابدار</span></button>`);
    show(`${perBar(s, 'fa-per', 'fin')}
<h2 style="font-size:15px;font-weight:600;margin:0 0 10px">${esc(per.label)}</h2>
<div class="fa-ts">${tile(tmn(S.total), 'فروش (تومان)', `${fa(S.n)} فروش: سایت ${fa(byCh.web.length)}، حضوری ${fa(byCh.shop.length)}، اختصاصی ${fa(byCh.req.length)}`, 'k')}${tile(tmn(gotT - backT), 'دریافتی خالص (تومان)', backT ? `دریافت ${tmn(gotT)}، بازگشت ${tmn(backT)}` : 'همه‌ی روش‌ها')}${tile(tmn(S.tax), 'مالیات بر ارزش افزوده‌ی فروش', 'از اجرت و سود؛ بدهی به سازمان مالیاتی', 'w')}${tile(tmn(S.oj + S.profit), 'اجرت و سود فروشنده', `اجرت ${tmn(S.oj)}، سود ${tmn(S.profit)}`)}${tile(tmn(S.gold), 'ارزش طلای فروخته', Object.entries(wByK).map(([k, w]) => `${fa(k)} عیار: ${fw(Math.round(w * 100) / 100)} گرم`).join('، ') || '—')}${tile(tmn(expT), 'هزینه‌ها (تومان)', `${fa(exp.length)} ردیف`)}${tile(tmn(recv), 'طلب از مشتری‌ها', `${fa(open.length)} سفارش با مانده، همه‌ی زمان‌ها`)}${refundDue ? tile(tmn(refundDue), 'باید بازگردانده شود', 'سفارش‌های لغوشده‌ی پرداخت‌شده', 'w') : ''}</div>
<div class="grid2" style="margin-top:16px"><div class="col">
${card('دریافتی به تفکیک روش', `${esc(per.label)}${Object.keys(oldG).length ? '؛ طلای کهنه: ' + Object.entries(oldG).map(([k, w]) => `${fw(Math.round(w * 100) / 100)} گرم ${fa(k)} عیار`).join('، ') : ''}`, Object.keys(byM).length ? bars(byM, MN) : '<p class="fh">در این بازه پولی دریافت نشده است.</p>')}
${card(`ماه‌به‌ماه ${fa(jy)}`, 'فروش، مالیات فروش، دریافتی خالص و هزینه', tbl(['ماه', 'تعداد', 'فروش', 'مالیات ب.ا.ا', 'دریافتی خالص', 'هزینه'], mRows.map((r) => `<tr><td>${r[0]}</td><td class="num">${fa(r[1])}</td><td class="num">${tmn(r[2])}</td><td class="num">${tmn(r[3])}</td><td class="num">${tmn(r[4])}</td><td class="num">${tmn(r[5])}</td></tr>`), `<tr><td>جمع</td><td class="num">${fa(sumBy(mRows, (r) => r[1]))}</td><td class="num">${tmn(sumBy(mRows, (r) => r[2]))}</td><td class="num">${tmn(sumBy(mRows, (r) => r[3]))}</td><td class="num">${tmn(sumBy(mRows, (r) => r[4]))}</td><td class="num">${tmn(sumBy(mRows, (r) => r[5]))}</td></tr>`))}
</div><div class="col">
${card('اظهارنامه‌ی فصلی ارزش افزوده', `${fa(jy)}؛ مالیات فروش طلا فقط از اجرت و سود`, tbl(['فصل', 'فروش', 'مالیات فروش'], seasonRows.map((r) => `<tr><td>${r[0]}</td><td class="num">${tmn(r[1])}</td><td class="num">${tmn(r[2])}</td></tr>`)) + '<p class="fh" style="margin-top:8px">مالیات خریدها (اعتبار مالیاتی) در این نسخه ثبت نمی‌شود؛ حسابدار از فاکتورهای خرید اضافه می‌کند.</p>')}
${card('هزینه‌ها به تفکیک دسته', esc(per.label), Object.keys(byCat).length ? bars(byCat) : `<p class="fh">هزینه‌ای ثبت نشده. <a href="#ledger" style="text-decoration:underline">ثبت در دریافت‌ها و هزینه‌ها</a></p>`)}
${card('جریان نقدی', esc(per.label), `${[['دریافت از مشتری‌ها', gotT], ['بازگشت وجه', -backT], ['هزینه‌ها', -expT], oin ? ['دریافت‌های دیگر', oin] : null, oout ? ['پرداخت‌های دیگر', -oout] : null].filter(Boolean).map(([k, v]) => `<div class="fa-sumrow"><span>${k}</span><span>${v < 0 ? `<bdi dir="ltr">−${tmn(-v)}</bdi> تومان` : money(v)}</span></div>`).join('')}<div class="fa-sumrow t"><span>خالص</span><span>${money(gotT - backT - expT + oin - oout)}</span></div>`)}
</div></div>`);
  };
  const cuDef = (s) => { if (!s.from || !s.to) { const t = jparts(new Date()) || [1405, 1, 1]; s.from = [t[0], t[1], 1]; s.to = t; } };
  ACT['fa-per'] = (b) => { const s = LST('fin', { per: 'm0' }); s.per = b.dataset.k; if (s.per === 'cu') cuDef(s); VIEWS.fin(); };
  /* one row per piece sold, for the accountant and the tax system */
  ACT['fa-csv-sales'] = () => {
    const per = perOf(LST('fin', { per: 'm0' })), rows = [['تاریخ', 'نوع فروش', 'شماره', 'خریدار', 'کد ملی', 'موبایل', 'قطعه', 'عیار', 'وزن (گرم)', 'تعداد', 'نرخ هر گرم', 'ارزش طلا', 'اجرت', 'سود فروشنده', 'سنگ و متعلقات', 'مالیات ب.ا.ا', 'تخفیف', 'مبلغ', 'شماره‌ی فاکتور', 'شماره‌ی مالیاتی', 'وضعیت مؤدیان']];
    salesIn(per).forEach(({ o, ch }) => o.items.forEach((it) => { const b = FIN.brOf(it, o), q = +it.qty || 1; rows.push([jdate(o.at, true), { web: 'سایت', shop: 'حضوری', req: 'اختصاصی' }[ch], o.id, o.name, o.nid || '', o.phone, it.name, +it.k || 18, +it.w || 0, q, Math.round((+o.rate || 0) * (+it.k || 18) / 18), b.gold * q, b.oj * q, b.profit * q, (b.acc || 0) * q, b.tax * q, (+it.cd || 0) * q, (b.gold + b.oj + b.profit + b.tax + (b.acc || 0)) * q, (o.inv || {}).no || '', (o.inv || {}).taxId || '', o.inv ? invName(o.inv.st) : 'صادر نشده']); }));
    csv(rows, 'rasta-sales-' + FIN.dayISO(Date.now()) + '.csv');
  };

  /* ---------- ledger: money in and out ---------- */
  const EXP_CATS = ['اجاره و شارژ', 'حقوق و دستمزد', 'ساخت و کارگاه', 'خرید طلا و قطعه', 'بسته‌بندی و ارسال', 'تبلیغات و بازاریابی', 'کارمزد درگاه و بانک', 'مالیات و عوارض', 'بیمه', 'آب، برق و تلفن', 'سایر'];
  const LK = { pay: ['دریافت از مشتری', 1], refund: ['بازگشت وجه', -1], exp: ['هزینه', -1], in: ['دریافت دیگر', 1], out: ['پرداخت دیگر', -1], move: ['جابه‌جایی بین حساب‌ها', 0] };
  function lines() {
    const L = [], F = F0();
    docs().forEach(({ t, x }) => FIN.paysOf(x).forEach((p) => { if (p.st === 'fail') return; L.push({ at: p.at, src: t, rid: x.id, who: x.name, kind: p.kind === 'refund' ? 'refund' : 'pay', m: p.m, acct: p.acct || FIN.ACCT_OF[p.m], amt: +p.amt || 0, st: p.st, ref: p.ref, note: p.note, pid: p.id, gold: p.gold, sample: x.sample }); }));
    F.ledger.forEach((e) => L.push({ at: e.at, src: 'l', lid: e.id, kind: e.t, cat: e.cat, acct: e.acct, to: e.to, amt: +e.amt || 0, st: 'ok', note: e.note, sample: e.sample }));
    return L.sort((a, b) => b.at - a.at);
  }
  const ledTabs = (cur) => `<nav class="tabs" aria-label="دفتر و حساب‌ها">${[['ledger', 'دفتر دریافت و پرداخت'], ['ledger-accts', 'حساب‌ها و مانده']].map(([h, n]) => `<a href="#${h}" class="${h === cur ? 'on' : ''}"${h === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
  VIEWS.ledger = () => {
    const s = LST('led', { per: 'm0' }), F = F0(), per = perOf(s), all = lines(), an = (k) => (F.accts.find((a) => a.id === k) || {}).n || '—';
    const list = all.filter((l) => per.has(l.at) && (!s.k || l.kind === s.k) && (!s.a || l.acct === s.a || l.to === s.a) && (!s.st || l.st === s.st) && hit(s.q, l.who, l.rid, l.note, l.cat, l.ref, MN[l.m]));
    const ok = list.filter((l) => l.st === 'ok'), inT = sumBy(ok.filter((l) => LK[l.kind][1] > 0), (l) => l.amt), outT = sumBy(ok.filter((l) => LK[l.kind][1] < 0), (l) => l.amt), pg = lpage('led', list, 'ردیف'), W = waits();
    head('دریافت‌ها و هزینه‌ها', null, `<button class="btn o sm" type="button" data-act="fa-led-csv">${I.download || ''}<span class="d-only">خروجی اکسل</span></button><button class="btn o sm" type="button" data-act="fa-led-add" data-k="move">جابه‌جایی</button><button class="btn o sm" type="button" data-act="fa-led-add" data-k="in">دریافت یا پرداخت دیگر</button><button class="btn sm" type="button" data-act="fa-led-add" data-k="exp">${I.plus}ثبت هزینه</button>`);
    const desc = (l) => (l.src === 'l' ? `${esc(l.kind === 'exp' ? l.cat || 'هزینه' : LK[l.kind][0])}${l.kind === 'move' ? `: ${esc(an(l.acct))} ← ${esc(an(l.to))}` : ''}${l.note ? `<div class="mute small">${esc(l.note)}</div>` : ''}` : `<a href="#${l.src === 'o' ? 'order' : 'req'}-${esc(l.rid)}">${l.src === 'o' ? 'سفارش' : 'سفارش اختصاصی'} ${fa(l.rid)}</a>، ${esc(l.who || '')}${l.sample ? '<span class="sample">نمونه</span>' : ''}<div class="mute small">${LK[l.kind][0]}، ${MN[l.m] || ''}${l.ref ? '، پیگیری ' + esc(fa(l.ref)) : ''}${l.gold ? `، ${fw(l.gold.w)} گرم ${fa(l.gold.k)} عیار` : ''}</div>`);
    const stc = (l) => (l.st === 'wait' ? chip('st-warn', 'منتظر تأیید') : l.st === 'rej' ? chip('st-bad', 'رد شد') : '');
    show(`${ledTabs('ledger')}
${W.length ? card('رسیدهای واریز منتظر تأیید', 'مشتری بعد از کارت به کارت، رسید را فرستاده است. با حساب بانک تطبیق دهید و تأیید یا رد کنید.', `<div class="fa-pays">${W.map(({ t, x, p }) => `<div class="fa-pay wait"><span class="tx"><b><a href="#${t === 'o' ? 'order' : 'req'}-${esc(x.id)}">${t === 'o' ? 'سفارش' : 'سفارش اختصاصی'} ${fa(x.id)}</a>، ${esc(x.name || '')}، ${money(p.amt)}</b><small>${when(p.at)}${p.ref ? '، پیگیری یا کارت ' + esc(fa(p.ref)) : ''}</small></span><span class="end">${p.img ? `<img src="${esc(p.img)}" alt="رسید" data-act="zoom" data-src="${esc(p.img)}">` : ''}</span><span class="acts"><button class="btn sm" type="button" data-act="fa-ok" data-t="${t}" data-id="${esc(x.id)}" data-p="${esc(p.id)}">تأیید رسید</button><button class="btn o sm" type="button" data-act="fa-rej" data-t="${t}" data-id="${esc(x.id)}" data-p="${esc(p.id)}">رد رسید</button></span></div>`).join('')}</div>`) : ''}
${perBar(s, 'fa-led-per', 'led')}
${lbar('led', { ph: 'نام، شماره‌ی سفارش، پیگیری یا توضیح', filters: [
      { f: 'k', label: 'نوع', all: 'همه‌ی ردیف‌ها', opts: Object.entries(LK).map(([k, [n]]) => [k, n, all.filter((l) => per.has(l.at) && l.kind === k).length]) },
      { f: 'a', label: 'حساب', all: 'همه‌ی حساب‌ها', opts: F.accts.map((a) => [a.id, esc(a.n)]) },
      { f: 'st', label: 'وضعیت', all: 'همه‌ی وضعیت‌ها', opts: [['ok', 'قطعی'], ['wait', 'منتظر تأیید'], ['rej', 'ردشده']] }] })}
<div class="fa-ts" style="margin:12px 0">${[['ورود', inT], ['خروج', outT], ['خالص', inT - outT]].map(([n, v]) => `<div class="fa-t"><b>${v < 0 ? `<bdi dir="ltr">−${tmn(-v)}</bdi>` : tmn(v)}</b><span>${n} (تومان)، ${esc(per.label)}</span></div>`).join('')}</div>
${list.length ? `${lcount('led', list.length, all.filter((l) => per.has(l.at)).length, 'ردیف')}${tbl(['زمان', 'شرح', 'حساب', 'ورود', 'خروج', ''], pg.rows.map((l) => { const sg = LK[l.kind][1]; return `<tr><td class="small">${when(l.at)}</td><td>${desc(l)}</td><td class="small">${esc(an(l.acct))}</td><td class="num pos">${sg > 0 ? tmn(l.amt) : ''}</td><td class="num neg">${sg < 0 ? tmn(l.amt) : l.kind === 'move' ? '<span class="mute">' + tmn(l.amt) + '</span>' : ''}</td><td>${stc(l)}${l.src === 'l' ? `<button class="ib" type="button" data-act="fa-led-del" data-id="${esc(l.lid)}" aria-label="حذف ردیف">${I.trash || '×'}</button>` : ''}</td></tr>`; }))}${pg.html}` : empty('ردیفی در این بازه نیست.', 'پرداخت‌های مشتری‌ها خودکار اینجا می‌آیند؛ هزینه‌ها را با «ثبت هزینه» بنویسید.')}`);
  };
  ACT['fa-led-per'] = (b) => { const s = LST('led', { per: 'm0' }); s.per = b.dataset.k; if (s.per === 'cu') cuDef(s); s.pg = 1; VIEWS.ledger(); };
  ACT['fa-led-add'] = (b) => {
    const k = b.dataset.k, F = F0(), accts = F.accts.map((a) => `<option value="${a.id}">${esc(a.n)}</option>`).join('');
    const s = modal({ exp: 'ثبت هزینه', in: 'دریافت یا پرداخت دیگر', move: 'جابه‌جایی بین حساب‌ها' }[k], `<div class="stack">
${k === 'in' ? `<label class="f"><span class="fl">نوع</span><select id="lg-t"><option value="in">دریافت (مثلاً آورده‌ی شریک، وام)</option><option value="out">پرداخت (مثلاً برداشت شریک، قسط وام)</option></select></label>` : ''}
${k === 'exp' ? `<label class="f"><span class="fl">دسته</span><select id="lg-cat">${EXP_CATS.map((c) => `<option>${c}</option>`).join('')}</select></label>` : ''}
<div class="cols2"><label class="f"><span class="fl">مبلغ (تومان)</span><input id="lg-amt" inputmode="numeric"></label><label class="f"><span class="fl">${k === 'move' ? 'از حساب' : 'حساب'}</span><select id="lg-acct">${accts}</select></label></div>
${k === 'move' ? `<label class="f"><span class="fl">به حساب</span><select id="lg-to">${accts}</select></label>` : ''}
<label class="f"><span class="fl">تاریخ <small class="mute">خالی یعنی امروز؛ مثل ۱۴۰۵/۰۹/۲۴</small></span><input id="lg-day" inputmode="numeric" class="ltr" placeholder="۱۴۰۵/۰۹/۲۴"></label>
<label class="f"><span class="fl">توضیح</span><input id="lg-note" placeholder="${k === 'exp' ? 'مثلاً اجاره‌ی آذر' : k === 'move' ? 'مثلاً واریز صندوق به بانک' : ''}"></label></div>`,
      '<button class="btn" type="button" data-lg="ok">ثبت</button><button class="btn o" type="button" data-lg="no">انصراف</button>');
    if (k === 'move') { const t = s.querySelector('#lg-to'); t.value = 'bank'; s.querySelector('#lg-acct').value = 'cash'; } else s.querySelector('#lg-acct').value = k === 'exp' ? 'bank' : 'cash';
    s.querySelector('[data-lg="no"]').onclick = () => closeModal();
    s.querySelector('[data-lg="ok"]').onclick = () => {
      const amt = +toEn(s.querySelector('#lg-amt').value).replace(/\D/g, '') || 0; if (!(amt > 0)) { toast('مبلغ را بنویسید.', true); return; }
      const acct = s.querySelector('#lg-acct').value, to = k === 'move' ? s.querySelector('#lg-to').value : '';
      if (k === 'move' && to === acct) { toast('دو حساب متفاوت انتخاب کنید.', true); return; }
      const day = jToTs(s.querySelector('#lg-day').value); if (day === null) { toast('تاریخ را مثل ۱۴۰۵/۰۹/۲۴ بنویسید یا خالی بگذارید.', true); return; }
      const F2 = F0(); F2.ledger.unshift({ id: uid(), at: day || Date.now(), t: k === 'in' ? s.querySelector('#lg-t').value : k, cat: k === 'exp' ? s.querySelector('#lg-cat').value : '', amt, acct, to, note: s.querySelector('#lg-note').value.trim() });
      if (!FIN.save(F2)) { toast('ذخیره نشد.', true); return; } closeModal(); toast('ثبت شد.'); route();
    };
  };
  /* a Jalali day «1405/09/24» → noon of that day in Tehran; '' → 0 (now); bad → null */
  function jToTs(v) {
    const m = /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/.exec(toEn(v || '').trim()); if (!toEn(v || '').trim()) return 0; if (!m) return null;
    const [jy, jm, jd] = [+m[1], +m[2], +m[3]]; if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
    /* search near the expected Gregorian day: Jalali year starts around 21 March */
    let t = Date.UTC(jy + 621, 2, 21, 9) + ((jm - 1) * 30.5 + jd - 1) * 864e5;
    for (let i = -6; i <= 6; i++) { const c = t + i * 864e5, a = jparts(new Date(c)); if (a && a[0] === jy && a[1] === jm && a[2] === jd) return c; }
    return null;
  }
  ACT['fa-led-del'] = async (b) => { if (!(await ask('حذف ردیف', 'این ردیف از دفتر حذف می‌شود.', 'حذف', 1))) return; const F = F0(); F.ledger = F.ledger.filter((e) => e.id !== b.dataset.id); FIN.save(F); toast('حذف شد.'); route(); };
  ACT['fa-led-csv'] = () => { const F = F0(), an = (k) => (F.accts.find((a) => a.id === k) || {}).n || ''; csv([['تاریخ', 'نوع', 'سفارش', 'نام', 'روش', 'حساب', 'به حساب', 'ورود', 'خروج', 'وضعیت', 'پیگیری', 'دسته', 'توضیح']].concat(lines().map((l) => { const sg = LK[l.kind][1]; return [jdate(l.at, true), LK[l.kind][0], l.rid || '', l.who || '', MN[l.m] || '', an(l.acct), an(l.to), sg > 0 ? l.amt : '', sg < 0 ? l.amt : l.kind === 'move' ? l.amt : '', { ok: 'قطعی', wait: 'منتظر تأیید', rej: 'رد شده' }[l.st] || '', l.ref || '', l.cat || '', l.note || '']; })), 'rasta-ledger-' + FIN.dayISO(Date.now()) + '.csv'); };

  /* ---------- accounts ---------- */
  VIEWS['ledger-accts'] = () => {
    const F = F0(), L = lines().filter((l) => l.st === 'ok');
    const bal = (a) => { const inn = sumBy(L.filter((l) => (l.acct === a.id && LK[l.kind][1] > 0) || (l.kind === 'move' && l.to === a.id)), (l) => l.amt), out = sumBy(L.filter((l) => (l.acct === a.id && LK[l.kind][1] < 0) || (l.kind === 'move' && l.acct === a.id)), (l) => l.amt); return { inn, out, left: (+a.open || 0) + inn - out }; };
    head('حساب‌ها و مانده', ['ledger', 'دریافت‌ها و هزینه‌ها'], `<button class="btn sm" type="button" data-act="fa-acct" data-id="">${I.plus}حساب تازه</button>`);
    const KN = Object.fromEntries(FIN.ACCT_K), an = (id) => (F.accts.find((x) => x.id === id) || {}).n || '';
    show(`${ledTabs('ledger-accts')}${noteBox('هر کارت، حساب بانکی و کارتخوان گالری را یک حساب جدا با نامی بسازید که همکارها بشناسند؛ مثلاً «ملت، کارت ۱۲۳۴» یا «کارتخوان پیشخوان». هر دریافت به حساب پیش‌فرض روشش می‌رود (در «پرداخت، فاکتور و پیامک» تعیین می‌شود) و هنگام ثبت دستی می‌شود حساب دیگری را انتخاب کرد. مانده = موجودی اول دوره + ورود − خروج؛ موجودی اول دوره را یک بار از روی حساب واقعی بنویسید.')}
<div style="margin-top:14px">${tbl(['حساب', 'مشخصات', 'اول دوره', 'ورود', 'خروج', 'مانده', ''], F.accts.map((a) => { const b = bal(a), inf = FIN.acctInfo(a); return `<tr><td><b>${esc(a.n)}</b><div class="mute small">${KN[a.k] || ''}</div></td><td class="small">${esc(inf || a.note || '')}${a.settle && an(a.settle) ? `<div class="mute">تسویه به ${esc(an(a.settle))}</div>` : ''}</td><td class="num">${tmn(+a.open || 0)}</td><td class="num pos">${tmn(b.inn)}</td><td class="num neg">${tmn(b.out)}</td><td class="num"><b>${b.left < 0 ? `<bdi dir="ltr">−${tmn(-b.left)}</bdi>` : tmn(b.left)}</b></td><td><button class="btn g sm" type="button" data-act="fa-acct" data-id="${esc(a.id)}">ویرایش</button></td></tr>`; }))}</div>`);
  };
  ACT['fa-acct'] = (b) => {
    const F = F0(), a = F.accts.find((x) => x.id === b.dataset.id) || { id: '', n: '', k: 'bank', open: '' };
    const banks = F.accts.filter((x) => x.k === 'bank' && x.id !== a.id), f = (id, lab, v, o = {}) => `<label class="f" data-for="${o.k || ''}"><span class="fl">${lab}${o.opt ? ' <small class="mute">اختیاری</small>' : ''}</span><input id="${id}" value="${esc(v || '')}"${o.ltr ? ' class="ltr" dir="ltr"' : ''}${o.im ? ` inputmode="${o.im}"` : ''}${o.ph ? ` placeholder="${o.ph}"` : ''}></label>`;
    const s = modal(a.id ? 'ویرایش حساب' : 'حساب تازه', `<div class="stack">
<label class="f"><span class="fl">نوع</span><select id="ac-k">${FIN.ACCT_K.map(([k, n]) => `<option value="${k}"${k === a.k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
${f('ac-n', 'نام', a.n, { ph: 'خالی بماند، از بانک و شماره ساخته می‌شود', opt: 1 })}
<div class="cols2">${f('ac-bank', 'بانک یا شرکت', a.bank, { k: 'bank pos psp', ph: 'مثلاً ملت' })}${f('ac-holder', 'به نام', a.holder, { k: 'bank', opt: 1 })}</div>
<div class="cols2">${f('ac-card', 'شماره‌ی کارت', a.card ? fa(a.card) : '', { k: 'bank', ltr: 1, im: 'numeric', opt: 1, ph: '۶۱۰۴ ۰۰۰۰ ۰۰۰۰ ۰۰۰۰' })}${f('ac-sheba', 'شماره‌ی شبا', a.sheba, { k: 'bank', ltr: 1, opt: 1, ph: 'IR…' })}</div>
${f('ac-no', 'شماره‌ی حساب', a.no ? fa(a.no) : '', { k: 'bank', ltr: 1, opt: 1 })}
<div class="cols2">${f('ac-term', 'شماره‌ی پایانه (ترمینال)', a.term ? fa(a.term) : '', { k: 'pos', ltr: 1, im: 'numeric', opt: 1 })}${f('ac-mid', 'شناسه‌ی پذیرنده', a.mid ? fa(a.mid) : '', { k: 'pos psp', ltr: 1, opt: 1 })}</div>
<label class="f" data-for="pos psp"><span class="fl">تسویه به حساب</span><select id="ac-settle"><option value="">—</option>${banks.map((x) => `<option value="${esc(x.id)}"${x.id === a.settle ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select><small class="fh">پول این کارتخوان یا درگاه به کدام حساب بانکی واریز می‌شود.</small></label>
${f('ac-note', 'توضیح', a.note, { opt: 1, ph: 'مثلاً پیشخوان، همراه پیک، صندوق ویترین' })}
${f('ac-open', 'موجودی اول دوره (تومان)', a.open ? tmn(a.open) : '', { im: 'numeric' })}</div>`,
      `<button class="btn" type="button" data-ac="ok">ذخیره</button>${a.id && !lines().some((l) => l.acct === a.id || l.to === a.id) ? '<button class="btn g" type="button" data-ac="del">حذف حساب</button>' : ''}<button class="btn o" type="button" data-ac="no">انصراف</button>`);
    const kSel = s.querySelector('#ac-k'), vis = () => s.querySelectorAll('[data-for]').forEach((el) => { const ks = el.dataset.for; el.hidden = !!ks && !ks.split(' ').includes(kSel.value); });
    kSel.onchange = vis; vis();
    s.querySelector('[data-ac="no"]').onclick = () => closeModal();
    const del = s.querySelector('[data-ac="del"]'); if (del) del.onclick = () => { const F2 = F0(); F2.accts = F2.accts.filter((x) => x.id !== a.id); FIN.save(F2); closeModal(); route(); };
    s.querySelector('[data-ac="ok"]').onclick = () => {
      const v = (id) => s.querySelector('#' + id).value.trim(), dg = (id) => toEn(v(id)).replace(/\D/g, ''), k = kSel.value;
      const x = { id: a.id || uid(), k, bank: v('ac-bank'), holder: k === 'bank' ? v('ac-holder') : '', card: k === 'bank' ? dg('ac-card') : '', sheba: k === 'bank' ? toEn(v('ac-sheba')).replace(/\s/g, '').toUpperCase() : '', no: k === 'bank' ? dg('ac-no') : '', term: k === 'pos' ? dg('ac-term') : '', mid: ['pos', 'psp'].includes(k) ? toEn(v('ac-mid')).trim() : '', settle: ['pos', 'psp'].includes(k) ? s.querySelector('#ac-settle').value : '', note: v('ac-note'), open: +toEn(v('ac-open')).replace(/\D/g, '') || 0 };
      if (x.card && x.card.length !== 16) { toast('شماره‌ی کارت ۱۶ رقم است.', true); return; }
      if (x.sheba) { x.sheba = x.sheba.replace(/^(?!IR)/, 'IR'); if (!/^IR\d{24}$/.test(x.sheba)) { toast('شبا ۲۴ رقم است (با IR یا بدون آن).', true); return; } }
      const KN = Object.fromEntries(FIN.ACCT_K);
      x.n = v('ac-n') || [x.bank || KN[k], x.card ? 'کارت ' + fa(x.card.slice(-4)) : x.sheba ? 'شبا ' + fa(x.sheba.slice(-4)) : x.no ? 'حساب ' + fa(x.no.slice(-4)) : x.term ? 'پایانه ' + fa(x.term.slice(-4)) : ''].filter(Boolean).join('، ');
      const F2 = F0(), i = F2.accts.findIndex((q) => q.id === x.id); if (i >= 0) F2.accts[i] = Object.assign({}, F2.accts[i], x); else F2.accts.push(x);
      FIN.save(F2); closeModal(); toast('حساب ذخیره شد.');
      /* opened from «پرداخت، فاکتور و پیامک»: keep the unsaved edits there, only redraw the transfer part */
      if (location.hash === '#fin-set' && R.ED && R.ED.draft.pay) { const T = R.ED.draft.pay.transfer; if (!T.acct && x.k === 'bank' && (x.card || x.sheba)) T.acct = x.id; paint(true); } else route();
    };
  };

  /* ---------- invoices list ---------- */
  VIEWS.invoices = () => {
    const s = LST('inv', {}), F = F0(), miss = sellerMissing(F), all = invRows().sort((a, b) => ((b.inv || {}).at || b.x.at) - ((a.inv || {}).at || a.x.at));
    const stOf = (r) => (r.inv && r.inv.no ? r.inv.st : 'none'), notIssued = all.filter((r) => stOf(r) === 'none');
    const list = all.filter((r) => (!s.st || stOf(r) === s.st) && hit(s.q, r.o.name, r.o.nid, r.x.id, (r.inv || {}).no, (r.inv || {}).taxId)), pg = lpage('inv', list, 'فاکتور');
    head('فاکتورها و سامانه‌ی مؤدیان', null, `<button class="btn o sm" type="button" data-act="fa-moadian-csv">${I.download || ''}<span>خروجی برای سامانه</span></button>${notIssued.length ? `<button class="btn sm" type="button" data-act="fa-inv-all">صدور ${fa(notIssued.length)} فاکتور</button>` : ''}`);
    show(`${miss.length ? noteBox(`برای فاکتور رسمی، اطلاعات فروشنده کامل نیست (${miss.map((k) => ({ seller: 'نام', eco: 'کد اقتصادی', nid: 'شناسه یا کد ملی', postal: 'کد پستی', address: 'نشانی' })[k]).join('، ')}). <a href="#fin-set" style="text-decoration:underline">ثبت</a>`, 1) : ''}
${noteBox(`فروش طلا باید با «صورتحساب الکترونیکی» در سامانه‌ی مؤدیان ثبت شود. روش فعلی: <b>${{ trusted: 'از طریق شرکت معتمد' + (F.inv.trusted ? ' (' + esc(F.inv.trusted) + ')' : ''), direct: 'ارسال مستقیم با شناسه‌ی حافظه‌ی مالیاتی', portal: 'ثبت دستی در کارپوشه‌ی سامانه' }[F.inv.mode] || ''}</b>. در نسخه‌ی نهایی، سرور فروشگاه فاکتور پرداخت‌شده را خودکار می‌فرستد و شماره‌ی مالیاتی را برمی‌گرداند. در این نسخه، «خروجی برای سامانه» را بگیرید و بعد از ثبت، وضعیت و شماره‌ی مالیاتی هر فاکتور را بنویسید.`)}
<div style="margin-top:14px">${lbar('inv', { ph: 'خریدار، کد ملی، شماره‌ی فاکتور یا مالیاتی', filters: [{ f: 'st', label: 'وضعیت', all: 'همه', opts: [['none', 'صادر نشده', notIssued.length]].concat(INVST.map(([k, n]) => [k, n, all.filter((r) => stOf(r) === k).length])) }] })}</div>
${list.length ? `${lcount('inv', list.length, all.length, 'فاکتور')}${tbl(['شماره', 'تاریخ', 'خریدار', 'کد ملی', 'مبلغ', 'مالیات', 'وضعیت', ''], pg.rows.map((r) => { const n = FIN.orderNums(r.o), v = r.inv || {}; return `<tr><td class="num">${v.no ? esc(fa(v.no)) : '<span class="mute">—</span>'}</td><td class="small">${jdate(v.at || r.x.at, true)}</td><td><a href="#${r.t === 'o' ? 'order' : 'req'}-${esc(r.x.id)}">${esc(r.o.name || '')}</a>${r.x.sample ? '<span class="sample">نمونه</span>' : ''}<div class="mute small">${r.t === 'o' ? (r.x.ch === 'shop' ? 'حضوری' : 'سایت') : 'اختصاصی'}، ${fa(r.x.id)}</div></td><td class="num small">${r.o.nid ? fa(r.o.nid) : '<span class="mute">نوع دوم</span>'}</td><td class="num">${tmn(n.total)}</td><td class="num">${tmn(n.tax)}</td><td>${v.no ? chip(INVC[v.st] || 'st-draft', invName(v.st)) : chip('st-draft', 'صادر نشده')}${v.taxId ? `<div class="mute small ltr">${esc(v.taxId)}</div>` : ''}</td><td><button class="ib" type="button" data-act="fa-inv-print" data-t="${r.t}" data-id="${esc(r.x.id)}" aria-label="چاپ فاکتور">${IC.print}</button></td></tr>`; }))}${pg.html}` : empty(all.length ? 'فاکتوری با این فیلتر نیست.' : 'هنوز فروش پرداخت‌شده‌ای نیست.', 'هر فروشی که کامل پرداخت شود اینجا می‌آید.')}`);
  };
  ACT['fa-inv-all'] = async () => { const l = invRows().filter((r) => !(r.inv && r.inv.no)).sort((a, b) => a.x.at - b.x.at); if (!(await ask('صدور فاکتور', `${fa(l.length)} فاکتور به ترتیب تاریخ شماره می‌گیرند.`, 'صدور'))) return; l.forEach((r) => invIssue(r.t, r.x.id)); toast('فاکتورها صادر شدند.'); route(); };
  ACT['fa-moadian-csv'] = () => {
    const rows = [['شماره‌ی فاکتور', 'تاریخ', 'نوع', 'خریدار', 'کد ملی خریدار', 'کد پستی خریدار', 'شرح کالا', 'عیار', 'وزن (گرم)', 'تعداد', 'ارزش طلا', 'اجرت ساخت', 'سود فروشنده', 'سنگ و متعلقات', 'مالیات ب.ا.ا', 'مبلغ کل', 'وضعیت', 'شماره‌ی مالیاتی']];
    invRows().filter((r) => r.inv && r.inv.no && ['ready', 'rej'].includes(r.inv.st)).forEach((r) => r.o.items.forEach((it) => { const b = FIN.brOf(it, r.o), q = +it.qty || 1; rows.push([r.inv.no, jdate(r.inv.at, true), r.inv.type === 1 ? 'نوع اول' : 'نوع دوم', r.o.name, r.o.nid || '', r.o.postal || '', it.name, +it.k || 18, +it.w || 0, q, b.gold * q, b.oj * q, b.profit * q, (b.acc || 0) * q, b.tax * q, (b.gold + b.oj + b.profit + b.tax + (b.acc || 0)) * q, invName(r.inv.st), r.inv.taxId || '']); }));
    if (rows.length === 1) { toast('فاکتور آماده‌ی ارسالی نیست.', true); return; }
    csv(rows, 'rasta-moadian-' + FIN.dayISO(Date.now()) + '.csv');
  };

  /* ---------- discount codes ---------- */
  VIEWS.coupons = () => {
    const F = F0(), os = REC.orders(), today = FIN.dayISO(Date.now());
    head('کدهای تخفیف', null, `<button class="btn sm" type="button" data-act="fa-cp" data-i="-1">${I.plus}کد تازه</button>`);
    const live = (c) => c.on && (!c.from || today >= c.from) && (!c.to || today <= c.to) && (!+c.uses || FIN.usesOf(c, os) < +c.uses);
    show(`${noteBox('مشتری کد را در «تکمیل خرید» می‌نویسد. کد درصدی، درصدی از اجرت را کم می‌کند (قیمت طلا همیشه نرخ روز است)؛ کد مبلغی، همان مبلغ را از جمع خرید کم می‌کند. سود و مالیات بعد از تخفیف دوباره حساب می‌شوند.')}
<div style="margin-top:14px">${F.coupons.length ? tbl(['کد', 'تخفیف', 'شرط', 'استفاده', 'مهلت', 'وضعیت', ''], F.coupons.map((c, i) => `<tr><td class="ltr" style="text-align:right"><b>${esc(c.code)}</b>${c.sample ? '<span class="sample">نمونه</span>' : ''}${c.note ? `<div class="mute small" style="direction:rtl">${esc(c.note)}</div>` : ''}</td><td>${esc(FIN.couponText(c, 1))}</td><td class="small">${+c.min ? 'خرید از ' + tmn(c.min) : '—'}${c.once ? '<br>هر نفر یک بار' : ''}</td><td class="num">${fa(FIN.usesOf(c, os))}${+c.uses ? ' از ' + fa(c.uses) : ''}</td><td class="small">${c.from ? 'از ' + jdate(Date.parse(c.from + 'T12:00:00+03:30'), true) + '<br>' : ''}${c.to ? 'تا ' + jdate(Date.parse(c.to + 'T12:00:00+03:30'), true) : 'بی‌پایان'}</td><td>${live(c) ? chip('st-ok', 'فعال') : chip('st-draft', c.on ? 'تمام‌شده' : 'خاموش')}</td><td><button class="btn g sm" type="button" data-act="fa-cp" data-i="${i}">ویرایش</button></td></tr>`)) : empty('هنوز کد تخفیفی نساخته‌اید.', 'برای مناسبت‌ها، اولین خرید یا مشتری‌های ویژه کد بسازید.', `<button class="btn" type="button" data-act="fa-cp" data-i="-1">${I.plus}کد تازه</button>`)}</div>`);
  };
  ACT['fa-cp'] = (b) => {
    const F = F0(), i = +b.dataset.i, c = F.coupons[i] || { code: '', t: 'pct', v: '', max: '', min: '', uses: '', once: true, from: '', to: '', on: true, note: '' };
    const s = modal(i >= 0 ? 'ویرایش کد تخفیف' : 'کد تخفیف تازه', `<div class="stack">
<div class="cols2"><label class="f"><span class="fl">کد <small class="mute">حروف انگلیسی و عدد</small></span><input id="cp-code" class="ltr" value="${esc(c.code)}" placeholder="YALDA1405"></label><label class="f"><span class="fl">نوع</span><select id="cp-t"><option value="pct"${c.t === 'pct' ? ' selected' : ''}>درصد از اجرت</option><option value="amt"${c.t === 'amt' ? ' selected' : ''}>مبلغ ثابت از جمع خرید</option></select></label></div>
<div class="cols2"><label class="f"><span class="fl">مقدار <small class="mute" id="cp-u">${c.t === 'amt' ? 'تومان' : 'درصد'}</small></span><input id="cp-v" inputmode="numeric" value="${c.v ? (c.t === 'amt' ? tmn(c.v) : fa(c.v)) : ''}"></label><label class="f"><span class="fl">سقف تخفیف <small class="mute">برای درصدی، اختیاری</small></span><input id="cp-max" inputmode="numeric" value="${c.max ? tmn(c.max) : ''}"></label></div>
<div class="cols2"><label class="f"><span class="fl">حداقل خرید <small class="mute">اختیاری</small></span><input id="cp-min" inputmode="numeric" value="${c.min ? tmn(c.min) : ''}"></label><label class="f"><span class="fl">ظرفیت کل <small class="mute">خالی = بی‌نهایت</small></span><input id="cp-uses" inputmode="numeric" value="${c.uses ? fa(c.uses) : ''}"></label></div>
<div class="cols2"><label class="f"><span class="fl">شروع</span><input id="cp-from" type="date" value="${esc(c.from || '')}"></label><label class="f"><span class="fl">پایان</span><input id="cp-to" type="date" value="${esc(c.to || '')}"></label></div>
<label class="f"><span class="fl">یادداشت <small class="mute">فقط پنل</small></span><input id="cp-note" value="${esc(c.note || '')}"></label>
<label class="chk"><input type="checkbox" id="cp-once"${c.once ? ' checked' : ''}><span>هر شماره‌ی موبایل فقط یک بار</span></label>
<label class="chk"><input type="checkbox" id="cp-on"${c.on ? ' checked' : ''}><span>فعال</span></label></div>`,
      `<button class="btn" type="button" data-cp="ok">ذخیره</button>${i >= 0 ? '<button class="btn g" type="button" data-cp="del">حذف</button>' : ''}<button class="btn o" type="button" data-cp="no">انصراف</button>`);
    s.querySelector('#cp-t').onchange = (e) => { s.querySelector('#cp-u').textContent = e.target.value === 'amt' ? 'تومان' : 'درصد'; };
    s.querySelector('[data-cp="no"]').onclick = () => closeModal();
    const dl = s.querySelector('[data-cp="del"]'); if (dl) dl.onclick = async () => { closeModal(); if (!(await ask('حذف کد تخفیف', `کد ${esc(c.code)} حذف می‌شود. سفارش‌هایی که با آن ثبت شده‌اند تغییری نمی‌کنند.`, 'حذف', 1))) return; const F2 = F0(); F2.coupons.splice(i, 1); FIN.save(F2); route(); };
    s.querySelector('[data-cp="ok"]').onclick = () => {
      const g = (id) => s.querySelector('#' + id), n = (id) => +toEn(g(id).value).replace(/[^\d.]/g, '') || 0, code = FIN.codeKey(g('cp-code').value);
      if (!/^[A-Z0-9_-]{3,20}$/.test(code)) { toast('کد ۳ تا ۲۰ حرف انگلیسی یا عدد باشد.', true); g('cp-code').focus(); return; }
      const F2 = F0(); if (F2.coupons.some((x, j) => j !== i && FIN.codeKey(x.code) === code)) { toast('این کد قبلاً ساخته شده است.', true); return; }
      const t = g('cp-t').value, v = n('cp-v'); if (!(v > 0) || (t === 'pct' && v > 100)) { toast(t === 'pct' ? 'درصد بین ۱ تا ۱۰۰ باشد.' : 'مبلغ تخفیف را بنویسید.', true); return; }
      const x = Object.assign({}, c, { code, t, v, max: n('cp-max'), min: n('cp-min'), uses: n('cp-uses'), from: g('cp-from').value, to: g('cp-to').value, note: g('cp-note').value.trim(), once: g('cp-once').checked, on: g('cp-on').checked });
      if (x.from && x.to && x.from > x.to) { toast('تاریخ پایان پیش از شروع است.', true); return; }
      delete x.sample; if (i >= 0) F2.coupons[i] = x; else F2.coupons.unshift(x); FIN.save(F2); closeModal(); toast('کد تخفیف ذخیره شد.'); route();
    };
  };

  /* ---------- settings: payment methods, invoice, SMS ---------- */
  const SMSN = { placed: ['ثبت سفارش', 'به مشتری'], mgrNew: ['سفارش تازه', 'به مدیر'], paid: ['دریافت پرداخت', 'به مشتری'], receipt: ['رسید واریز رسید', 'به مدیر'], rej: ['رد رسید واریز', 'به مشتری'], sent: ['ارسال سفارش', 'به مشتری'], done: ['تحویل سفارش', 'به مشتری'], depAsk: ['قیمت و پیش‌پرداخت سفارش اختصاصی', 'به مشتری'], inv: ['صدور فاکتور رسمی (در حساب مشتری می‌ماند)', 'به مشتری'] };
  /* the account a payment method lands on (several cards or card readers: pick which) */
  const acctSel = (m, kinds, lab) => { const F = F0(), l = F.accts.filter((a) => kinds.split(' ').includes(a.k)); return l.length > 1 ? fSel(lab, `pay.${m}.acct`, F.pay[m].acct || FIN.acctFor(m, F), l.map((a) => [a.id, a.n])) : ''; };
  VIEWS['fin-set'] = () => {
    head('پرداخت، فاکتور و پیامک');
    const F = F0();
    if (!F.pay.transfer.acct) { const b = F.accts.find((a) => a.k === 'bank' && (a.card || a.sheba)); if (b) F.pay.transfer.acct = b.id; }
    editor({
      data: { pay: F.pay, inv: F.inv, sms: F.sms },
      re: /^(pay\.[a-z]+\.on|sms\.on\.[a-zA-Z]+)$/,
      view: (d) => { const P = d.pay, met = (k, body) => `<div class="fa-pm" style="border-top:1px solid var(--line);padding-top:14px;margin-top:14px">${fSw(esc(FIN.DEF.pay[k].title), `pay.${k}.on`, P[k].on, { gateway: 'درگاه پرداخت اینترنتی بانک یا یک PSP (زرین‌پال، آیدی‌پی، پی‌پینگ و…).', digipay: 'کیف پول و کارت، و اگر روشن کنید اعتبار اقساطی دیجی‌پی.', snapp: 'خرید اقساطی؛ اسنپ‌پی کل مبلغ را به گالری می‌پردازد و اقساط را خودش از مشتری می‌گیرد.', transfer: 'مشتری واریز می‌کند و رسید را می‌فرستد؛ شما در پنل تأیید می‌کنید.', pos: 'پیک با کارتخوان؛ فقط برای ارسال با پیک دیده می‌شود.', gallery: 'فقط وقتی مشتری «تحویل در گالری» را انتخاب کند.' }[k])}${P[k].on ? `<div class="stack" style="margin-top:12px">${body || ''}<div class="cols2">${fIn('عنوان برای مشتری', `pay.${k}.title`, P[k].title)}${fIn('توضیح کوتاه', `pay.${k}.sub`, P[k].sub, { opt: 1 })}</div></div>` : ''}</div>`;
        return `<div class="stack" style="gap:16px;max-width:900px">
<nav class="jump" aria-label="بخش‌ها"><a href="#" data-act="jump" data-to="fs-pay">روش‌های پرداخت</a><a href="#" data-act="jump" data-to="fs-inv">فاکتور و مؤدیان</a><a href="#" data-act="jump" data-to="fs-sms">پیامک‌ها</a></nav>
${card('روش‌های پرداخت', 'آنچه در «تکمیل خرید» به مشتری نشان داده می‌شود.', `
${met('gateway', `<div class="cols2">${fSel('ارائه‌دهنده', 'pay.gateway.psp', P.gateway.psp, [['', 'هنوز انتخاب نشده'], ['zarinpal', 'زرین‌پال'], ['idpay', 'آیدی‌پی'], ['payping', 'پی‌پینگ'], ['sep', 'سامان (سپ)'], ['mellat', 'به‌پرداخت ملت'], ['pec', 'پارسیان'], ['other', 'دیگر']])}${fIn('شناسه‌ی پذیرنده (Merchant ID)', 'pay.gateway.merchant', P.gateway.merchant, { ltr: 1, opt: 1, hint: 'برای طراح سایت؛ کلید محرمانه فقط روی سرور.' })}</div>${fIn('سقف هر پرداخت آنلاین', 'pay.gateway.cap', P.gateway.cap ? tmn(P.gateway.cap) : '', { t: 'n', unit: 'تومان', im: 'numeric', opt: 1, hint: 'اگر درگاه یا کارت‌ها سقف دارند؛ مبلغ بیشتر در چند مرحله پرداخت می‌شود. خالی = بدون سقف.' })}${acctSel('gateway', 'psp', 'پول درگاه در دفتر به کدام حساب برود')}`)}
${met('digipay', `${fSw('اعتبار اقساطی دیجی‌پی', 'pay.digipay.credit', P.digipay.credit, 'خاموش باشد، فقط کیف پول و کارت پذیرفته می‌شود.')}<div class="cols2">${fIn('شناسه‌ی پذیرنده در دیجی‌پی', 'pay.digipay.merchant', P.digipay.merchant, { ltr: 1, opt: 1 })}${fIn('سقف مبلغ سفارش', 'pay.digipay.max', P.digipay.max ? tmn(P.digipay.max) : '', { t: 'n', unit: 'تومان', im: 'numeric', opt: 1, hint: 'سفارش گران‌تر این روش را نمی‌بیند. خالی = بدون سقف.' })}</div>`)}
${met('snapp', `<div class="cols2">${fIn('شناسه‌ی پذیرنده در اسنپ‌پی', 'pay.snapp.merchant', P.snapp.merchant, { ltr: 1, opt: 1 })}${fIn('سقف مبلغ سفارش', 'pay.snapp.max', P.snapp.max ? tmn(P.snapp.max) : '', { t: 'n', unit: 'تومان', im: 'numeric', opt: 1, hint: 'طبق قرارداد اسنپ‌پی. سفارش گران‌تر این روش را نمی‌بیند.' })}</div><p class="fh">در سفارش اختصاصی و برای پرداخت مانده نشان داده نمی‌شود؛ فقط برای کل مبلغ یک سفارش.</p>`)}
${met('transfer', (() => { const AC = F0().accts, bs = AC.filter((a) => a.k === 'bank' && (a.card || a.sheba)), b0 = AC.find((a) => a.k === 'bank'); return bs.length ? `${fSel('حسابی که به مشتری نشان داده می‌شود', 'pay.transfer.acct', P.transfer.acct || bs[0].id, bs.map((a) => [a.id, a.n + (FIN.acctInfo(a) ? ' (' + FIN.acctInfo(a) + ')' : '')]))}<small class="fh">شماره‌ی کارت، شبا، بانک و نام صاحب حساب از <a href="#ledger-accts" style="text-decoration:underline">حساب‌ها</a> می‌آید.</small>` : noteBox('هنوز حساب بانکی با شماره‌ی کارت یا شبا ثبت نشده است. در <a href="#ledger-accts" style="text-decoration:underline">دریافت‌ها و هزینه‌ها ← حساب‌ها</a> یکی بسازید.', 1) + (b0 ? `<button class="btn o sm" type="button" data-act="fa-acct" data-id="${esc(b0.id)}" style="margin-top:8px">${I.plus}کارت یا شبای «${esc(b0.n)}» را همین‌جا بنویسید</button>` : ''); })())}
${met('pos', acctSel('pos', 'pos', 'کارتخوانی که پیک همراه دارد'))}${met('gallery', acctSel('gallery', 'pos cash', 'پرداخت در گالری به کدام حساب برود'))}
<div style="border-top:1px solid var(--line);padding-top:14px;margin-top:14px" class="stack">${fSw('کد ملی خریدار در خرید', 'pay.nid', P.nid, 'برای فاکتور رسمی «نوع اول» در سامانه‌ی مؤدیان لازم است.')}
<div class="cols2">${fIn('مهلت پرداخت سفارش آنلاین', 'pay.expire', P.expire, { t: 'n', unit: 'ساعت', im: 'numeric', hint: 'بعد از آن سفارش پرداخت‌نشده در داشبورد برای لغو می‌آید.' })}${fIn('کسر از نرخ روز برای طلای کهنه', 'pay.oldCut', P.oldCut, { t: 'n', unit: '٪', im: 'decimal', opt: 1, hint: 'در فروش حضوری، وقتی طلای کهنه‌ی مشتری را به‌جای پول می‌گیرید.' })}</div></div>`, { id: 'fs-pay' })}
${card('فاکتور رسمی و سامانه‌ی مؤدیان', 'روی هر فاکتور چاپ می‌شود. «شناسه‌ی یکتای حافظه‌ی مالیاتی» را از کارپوشه‌ی سامانه‌ی مؤدیان می‌گیرید.', `<div class="stack">
<div class="cols2">${fIn('نام فروشنده', 'inv.seller', d.inv.seller, { ph: SETTINGS.name })}${fIn('کد اقتصادی', 'inv.eco', d.inv.eco, { ltr: 1 })}${fIn('شناسه‌ی ملی یا کد ملی', 'inv.nid', d.inv.nid, { ltr: 1 })}${fIn('شماره‌ی ثبت', 'inv.reg', d.inv.reg, { ltr: 1, opt: 1 })}${fIn('کد پستی', 'inv.postal', d.inv.postal, { ltr: 1 })}${fIn('تلفن', 'inv.tel', d.inv.tel, { ltr: 1, opt: 1 })}</div>
${fIn('نشانی', 'inv.address', d.inv.address)}
<div class="cols2">${fIn('پیشوند شماره', 'inv.prefix', d.inv.prefix, { ltr: 1, opt: 1 })}${fIn('شماره‌ی فاکتور بعدی', 'inv.next', d.inv.next, { t: 'n', im: 'numeric' })}</div>
${fSel('ارسال به سامانه‌ی مؤدیان', 'inv.mode', d.inv.mode, [['trusted', 'از طریق شرکت معتمد (پیشنهادی)'], ['direct', 'مستقیم با شناسه‌ی حافظه‌ی مالیاتی'], ['portal', 'ثبت دستی در کارپوشه']])}
<div class="cols2">${fIn('نام شرکت معتمد', 'inv.trusted', d.inv.trusted, { opt: 1 })}${fIn('شناسه‌ی یکتای حافظه‌ی مالیاتی', 'inv.memId', d.inv.memId, { ltr: 1, opt: 1 })}</div>
${fSw('صدور خودکار فاکتور بعد از پرداخت کامل', 'inv.auto', d.inv.auto, 'شماره‌ی فاکتور به ترتیب داده می‌شود.')}
${fTa('متن پای فاکتور', 'inv.foot', d.inv.foot, { rows: 3, opt: 1 })}
<div class="cols2">${R.oneImg('مهر فروشنده', 'inv.seal', d.inv.seal, 'PNG با پس‌زمینه‌ی شفاف یا سفید؛ روی فاکتور در کادر «مهر و امضای فروشنده».')}${R.oneImg('امضای فروشنده', 'inv.sign', d.inv.sign, 'روی کاغذ سفید امضا کنید و عکسش را بگذارید؛ سفیدی کاغذ هنگام چاپ دیده نمی‌شود.')}</div></div>`, { id: 'fs-inv' })}
${card('پیامک‌ها', 'متن پیامک‌ها قالب‌های تأییدشده‌ی کاوه‌نگار است و از پنل عوض نمی‌شود؛ این‌جا فقط روشن یا خاموش می‌شوند.', `<div class="stack">${Object.entries(SMSN).map(([k, [n, to]]) => `<div style="border-top:1px solid var(--line);padding-top:12px">${fSw(`${n} <small class="mute">${to}</small>`, `sms.on.${k}`, d.sms.on[k])}${d.sms.on[k] ? `<p class="fh fa-smst">${esc(d.sms.t[k])}</p>` : ''}</div>`).join('')}</div>`, { id: 'fs-sms' })}
</div>`; },
      save: (d) => {
        if (d.pay.transfer.on) { if (!d.pay.transfer.acct) { const b = F0().accts.find((a) => a.k === 'bank' && (a.card || a.sheba)); if (b) d.pay.transfer.acct = b.id; } const t = FIN.transferOf(Object.assign({}, F0(), { pay: d.pay })); if (!String(t.card || t.sheba).trim()) return { err: 'برای کارت به کارت، اول در «حساب‌ها» یک حساب بانکی با شماره‌ی کارت یا شبا بسازید.', f: 'pay.transfer.on' }; }
        if (d.inv.nid && !/^\d{10,11}$/.test(toEn(d.inv.nid))) return { err: 'شناسه‌ی ملی ۱۱ رقم و کد ملی ۱۰ رقم است.', f: 'inv.nid' };
        if (!(+d.inv.next >= 1)) return { err: 'شماره‌ی فاکتور بعدی را بنویسید.', f: 'inv.next' };
        const F2 = F0(); Object.assign(F2, { pay: d.pay, inv: d.inv, sms: { on: d.sms.on, t: FIN.DEF.sms.t } });
        if (!FIN.save(F2)) return { err: 'ذخیره نشد؛ فضای مرورگر پر است.' };
        if (d.inv.auto) invAuto();
        return { msg: 'ذخیره شد و روی فروشگاه اعمال شد.' };
      }
    });
  };

  /* ---------- staff and roles ---------- */
  const ROLES = [['owner', 'مدیر کل'], ['sales', 'فروش و پشتیبانی'], ['stock', 'انبار'], ['acct', 'حسابدار'], ['content', 'محتوا و سئو']];
  const PERMS = [['سفارش‌ها و مشتری‌ها', ['owner', 'sales']], ['تأیید رسید و ثبت پرداخت', ['owner', 'sales', 'acct']], ['بازگشت وجه', ['owner', 'acct']], ['انبار و انبارگردانی', ['owner', 'stock']], ['فروش حضوری', ['owner', 'sales']], ['گزارش مالی، دفتر و فاکتورها', ['owner', 'acct']], ['محصولات و قیمت‌گذاری', ['owner']], ['صفحه‌ها، مجله و سئو', ['owner', 'content']], ['تنظیمات، پرداخت و کاربران', ['owner']]];
  VIEWS.staff = () => {
    const F = F0();
    head('کاربران و دسترسی‌ها', null, `<button class="btn sm" type="button" data-act="fa-staff" data-i="-1">${I.plus}کاربر تازه</button>`);
    show(`${noteBox('در نسخه‌ی نهایی هر همکار با موبایل خودش و کد پیامکی وارد پنل می‌شود و فقط بخش‌های نقشش را می‌بیند؛ هر کار با نام او در تاریخچه ثبت می‌شود. این فهرست و جدول نقش‌ها مبنای همان است.')}
<div class="grid2" style="margin-top:14px"><div class="col">${card('کاربران پنل', '', F.staff.length ? `<div class="list">${F.staff.map((u, i) => `<div class="li"><span class="tx"><b>${esc(u.name)}</b><small class="ltr" style="text-align:right">${phoneFa(u.phone)}</small></span><span class="end">${chip(u.on === false ? 'st-draft' : 'st-ok', (ROLES.find((r) => r[0] === u.role) || ROLES[0])[1])}</span><button class="btn g sm" type="button" data-act="fa-staff" data-i="${i}">ویرایش</button></div>`).join('')}</div>` : '<p class="fh">هنوز کاربری ثبت نشده. اول خودتان را با نقش «مدیر کل» اضافه کنید.</p>')}</div>
<div class="col">${card('هر نقش چه کاری می‌کند', '', `<div class="fa-scroll"><table class="fa-perm"><thead><tr><th>بخش</th>${ROLES.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${PERMS.map(([n, rs]) => `<tr><td>${n}</td>${ROLES.map(([k]) => rs.includes(k) ? '<td class="y">✓</td>' : '<td class="n">—</td>').join('')}</tr>`).join('')}</tbody></table></div>`)}</div></div>`);
  };
  ACT['fa-staff'] = (b) => {
    const F = F0(), i = +b.dataset.i, u = F.staff[i] || { name: '', phone: '', role: 'sales', on: true };
    const s = modal(i >= 0 ? 'ویرایش کاربر' : 'کاربر تازه', `<div class="stack"><label class="f"><span class="fl">نام</span><input id="st-n" value="${esc(u.name)}"></label><label class="f"><span class="fl">موبایل</span><input id="st-p" class="ltr" inputmode="numeric" value="${esc(u.phone ? fa(u.phone) : '')}" placeholder="۰۹۱۲…"></label><label class="f"><span class="fl">نقش</span><select id="st-r">${ROLES.map(([k, n]) => `<option value="${k}"${k === u.role ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="chk"><input type="checkbox" id="st-on"${u.on !== false ? ' checked' : ''}><span>فعال</span></label></div>`,
      `<button class="btn" type="button" data-st="ok">ذخیره</button>${i >= 0 ? '<button class="btn g" type="button" data-st="del">حذف</button>' : ''}<button class="btn o" type="button" data-st="no">انصراف</button>`);
    s.querySelector('[data-st="no"]').onclick = () => closeModal();
    const dl = s.querySelector('[data-st="del"]'); if (dl) dl.onclick = () => { const F2 = F0(); F2.staff.splice(i, 1); FIN.save(F2); closeModal(); route(); };
    s.querySelector('[data-st="ok"]').onclick = () => { const name = s.querySelector('#st-n').value.trim(), phone = normPhone(s.querySelector('#st-p').value); if (!name) { toast('نام را بنویسید.', true); return; } if (!/^09\d{9}$/.test(phone)) { toast('موبایل را کامل بنویسید.', true); return; } const F2 = F0(), x = { name, phone, role: s.querySelector('#st-r').value, on: s.querySelector('#st-on').checked }; if (i >= 0) F2.staff[i] = x; else F2.staff.push(x); FIN.save(F2); closeModal(); toast('کاربر ذخیره شد.'); route(); };
  };

  /* ---------- a sale in the gallery ---------- */
  let POS = null;
  const posNew = () => ({ phone: '', name: '', nid: '', note: '', lines: [], pays: [], q: '' });
  const posLine = (l) => {
    const p = prod(l.pid), v = p ? rawRows(p)[l.i] : null; if (!p || !v) return null;
    const pc = priceCalc(p, v, db().settings, db().camp), br = FIN.brFrom(pc), ap = +l.off > 0 ? FIN.couponApply([{ br, qty: l.qty }], { t: 'pct', v: +l.off }) : null;
    return { p, v, price: pc.total, br: ap ? ap.lines[0].br : br, cd: ap ? ap.lines[0].cd : 0 };
  };
  const posTotals = () => { POS.lines = POS.lines.filter((l) => posLine(l)); const L = POS.lines.map(posLine), sum = L.reduce((a, x, k) => a + x.price * POS.lines[k].qty, 0), disc = r1k(L.reduce((a, x, k) => a + x.cd * POS.lines[k].qty, 0)), paid = sumBy(POS.pays, (p) => p.amt); return { L, sum, disc, total: sum - disc, paid }; };
  VIEWS['orders-pos'] = () => {
    if (!POS) POS = posNew(); const T = posTotals(), F = F0(), acc = /^09\d{9}$/.test(POS.phone) ? accGet(POS.phone) : null;
    const ready = db().products.filter((p) => p.stock !== 'order' && stockTot(p) > 0 && hit(POS.q, p.name, p.id, (p.vars || []).map((v) => v.code || '').join(' '))).slice(0, 30);
    head('فروش حضوری در گالری', ['orders', 'سفارش‌های فروشگاه']);
    show(`<div class="grid2"><div class="col">
${card('قطعه‌ها', 'قیمت با فرمول و نرخ امروز. برای تخفیف به مشتری، درصدی از اجرت را کم کنید.', `${T.L.length ? `<div class="fa-lines">${POS.lines.map((l, k) => { const x = posLine(l); if (!x) return ''; const rows = rawRows(x.p); return `<div class="fa-pay"><span class="tx"><b>${esc(x.p.name)}</b><small>${money(r1k((x.price - x.cd) * l.qty))}${x.cd ? ` (${money(r1k(x.cd * l.qty))} تخفیف)` : ''}</small></span><span class="end"><button class="ib" type="button" data-act="pos-rm" data-k="${k}" aria-label="برداشتن">${I.trash || '×'}</button></span><span class="acts" style="display:grid;grid-template-columns:1fr 70px 90px;gap:8px;align-items:end"><label class="f"><span class="fl">سایز و عیار</span><select data-pos="i:${k}">${rows.map((v, i) => `<option value="${i}"${i === l.i ? ' selected' : ''}${nOf(v) ? '' : ' disabled'}>${esc(rowName(x.p, v))}، ${fa(nOf(v))} عدد</option>`).join('')}</select></label><label class="f"><span class="fl">تعداد</span><input data-pos="qty:${k}" inputmode="numeric" value="${fa(l.qty)}"></label><label class="f"><span class="fl">تخفیف اجرت٪</span><input data-pos="off:${k}" inputmode="numeric" value="${l.off ? fa(l.off) : ''}"></label></span></div>`; }).join('')}</div>` : '<p class="fh">هنوز قطعه‌ای اضافه نشده.</p>'}
<div style="margin-top:12px"><label class="f"><span class="fl">افزودن قطعه از انبار</span><input data-pos="q" value="${esc(POS.q)}" placeholder="نام، شماره یا کد قطعه"></label><div class="fa-pick" style="margin-top:8px">${ready.map((p) => `<button type="button" data-act="pos-add" data-id="${p.id}"><img src="${pimg(p)}" alt=""><span><b style="font-weight:500">${esc(p.name)}</b><small>${esc(catName(p.cat))}، ${fa(stockTot(p))} عدد</small></span></button>`).join('') || '<p class="fh">قطعه‌ی موجودی با این جست‌وجو نیست.</p>'}</div></div>`)}
</div><div class="col">
${card('خریدار', acc ? `حساب رستا دارد${acc.name ? '؛ ' + esc(acc.name) : ''}` : '', `<div class="stack"><label class="f"><span class="fl">موبایل</span><input data-pos="phone" class="ltr" inputmode="numeric" value="${esc(POS.phone ? fa(POS.phone) : '')}" placeholder="۰۹۱۲…"></label><label class="f"><span class="fl">نام</span><input data-pos="name" value="${esc(POS.name)}"></label><label class="f"><span class="fl">کد ملی <small class="mute">برای فاکتور نوع اول</small></span><input data-pos="nid" class="ltr" inputmode="numeric" value="${esc(POS.nid ? fa(POS.nid) : '')}"></label>${POS.nid && !FIN.nidOk(POS.nid) ? '<p class="fh" style="color:var(--bad)">کد ملی درست نیست.</p>' : ''}</div>`)}
${card('پرداخت', '', `<div>${[['جمع قطعه‌ها', T.sum], T.disc ? ['تخفیف', -T.disc] : null, ['قابل پرداخت', T.total, 't'], ['پرداخت‌شده', T.paid], T.total - T.paid ? ['مانده', T.total - T.paid, 't'] : null].filter(Boolean).map(([k, v, c]) => `<div class="fa-sumrow${c ? ' t' : ''}"><span>${k}</span><span>${v < 0 ? `<bdi dir="ltr">−${tmn(-v)}</bdi> تومان` : money(v)}</span></div>`).join('')}</div>
${POS.pays.length ? `<div class="fa-pays" style="margin-top:10px">${POS.pays.map((p, k) => `<div class="fa-pay"><span class="tx"><b>${MN[p.m]}، ${money(p.amt)}</b><small>${p.gold ? `${fw(p.gold.w)} گرم ${fa(p.gold.k)} عیار به نرخ ${tmn(p.gold.rate)}` : p.ref ? 'پیگیری ' + esc(fa(p.ref)) : ''}</small></span><span class="end"><button class="ib" type="button" data-act="pos-prm" data-k="${k}" aria-label="حذف">${I.trash || '×'}</button></span></div>`).join('')}</div>` : ''}
<button class="btn o sm" type="button" data-act="pos-pay" style="margin-top:10px"${T.total > T.paid ? '' : ' disabled'}>${I.plus}افزودن پرداخت</button>
<label class="f" style="margin-top:12px"><span class="fl">یادداشت <small class="mute">اختیاری</small></span><input data-pos="note" value="${esc(POS.note)}"></label>
<button class="btn block" type="button" data-act="pos-save" style="margin-top:14px"${T.L.length ? '' : ' disabled'}>ثبت فروش</button>${T.total > T.paid && T.L.length ? `<p class="fh" style="margin-top:6px">${money(T.total - T.paid)} مانده؛ به‌عنوان طلب از مشتری ثبت می‌شود.</p>` : ''}<button class="btn g sm" type="button" data-act="pos-reset" style="margin-top:8px">از نو</button>`)}
</div></div>`);
  };
  document.addEventListener('change', (e) => {
    const el = e.target, a = el.dataset && el.dataset.pos; if (!a || !POS) return;
    const [f, k] = a.split(':');
    if (f === 'q') POS.q = el.value; else if (f === 'phone') { POS.phone = normPhone(el.value); const u = /^09\d{9}$/.test(POS.phone) ? accGet(POS.phone) : null; if (u) { if (!POS.name) POS.name = u.name || ''; if (!POS.nid && u.nid) POS.nid = u.nid; } }
    else if (f === 'name' || f === 'note') POS[f] = el.value.trim(); else if (f === 'nid') POS.nid = toEn(el.value).replace(/\D/g, '');
    else if (f === 'i') { POS.lines[+k].i = +el.value; } else if (f === 'qty') { const l = POS.lines[+k], x = posLine(l), n = Math.max(1, Math.round(+toEn(el.value)) || 1); l.qty = x ? Math.min(n, nOf(x.v)) : n; if (x && n > nOf(x.v)) toast(`فقط ${fa(nOf(x.v))} عدد موجود است.`, true); }
    else if (f === 'off') POS.lines[+k].off = Math.min(100, Math.max(0, +toEn(el.value).replace(/[^\d.]/g, '') || 0));
    const y = scrollY; VIEWS['orders-pos'](); scrollTo(0, y);
  });
  ACT['pos-add'] = (b) => { const p = prod(b.dataset.id); if (!p) return; const i = rawRows(p).findIndex((v) => nOf(v) > 0); POS.lines.push({ pid: p.id, i: Math.max(0, i), qty: 1, off: 0 }); POS.q = ''; VIEWS['orders-pos'](); };
  ACT['pos-rm'] = (b) => { POS.lines.splice(+b.dataset.k, 1); VIEWS['orders-pos'](); };
  ACT['pos-prm'] = (b) => { POS.pays.splice(+b.dataset.k, 1); VIEWS['orders-pos'](); };
  ACT['pos-reset'] = async () => { if (POS.lines.length && !(await ask('از نو', 'قطعه‌ها و پرداخت‌های این فروش پاک می‌شوند.', 'پاک کن'))) return; POS = posNew(); VIEWS['orders-pos'](); };
  ACT['pos-pay'] = () => {
    const T = posTotals(), F = F0(), left = T.total - T.paid;
    const s = modal('افزودن پرداخت', `<div class="stack"><label class="f"><span class="fl">روش</span><select id="pp-m">${['pos', 'cash', 'transfer', 'oldgold', 'digipay', 'snapp', 'cheque'].map((m) => `<option value="${m}">${MN[m]}</option>`).join('')}</select></label>
<div id="pp-gold" class="cols2" hidden><label class="f"><span class="fl">وزن (گرم)</span><input id="pp-gw" inputmode="decimal"></label><label class="f"><span class="fl">عیار</span><select id="pp-gk">${KARATS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}<option value="17">۱۷ عیار (آب‌شده)</option></select></label><label class="f"><span class="fl">نرخ هر گرم</span><input id="pp-gr" inputmode="numeric"></label></div>
<label class="f"><span class="fl">مبلغ (تومان)</span><input id="pp-amt" inputmode="numeric" value="${tmn(left)}"></label><label class="f"><span class="fl">پیگیری <small class="mute">اختیاری</small></span><input id="pp-ref" class="ltr"></label></div>`, '<button class="btn" type="button" data-pp="ok">افزودن</button><button class="btn o" type="button" data-pp="no">انصراف</button>');
    const m = s.querySelector('#pp-m'), gb = s.querySelector('#pp-gold'), gw = s.querySelector('#pp-gw'), gk = s.querySelector('#pp-gk'), gr = s.querySelector('#pp-gr'), am = s.querySelector('#pp-amt');
    const rate = () => Math.round(rateFor(+gk.value, db().settings) * (1 - (+F.pay.oldCut || 0) / 100) / 1000) * 1000, calc = () => { const w = +toEn(gw.value).replace(/[^\d.]/g, '') || 0, r = +toEn(gr.value).replace(/\D/g, '') || 0; if (w && r) am.value = tmn(Math.min(left, r1k(w * r))); };
    m.onchange = () => { gb.hidden = m.value !== 'oldgold'; if (!gb.hidden && !gr.value) gr.value = tmn(rate()); }; gk.onchange = () => { gr.value = tmn(rate()); calc(); }; gw.oninput = calc; gr.oninput = calc;
    s.querySelector('[data-pp="no"]').onclick = () => closeModal();
    s.querySelector('[data-pp="ok"]').onclick = () => { const amt = +toEn(am.value).replace(/\D/g, '') || 0; if (!(amt > 0)) { toast('مبلغ را بنویسید.', true); return; } const p = { m: m.value, amt, ref: toEn(s.querySelector('#pp-ref').value).trim() }; if (m.value === 'oldgold') { const w = +toEn(gw.value).replace(/[^\d.]/g, '') || 0; if (!w) { toast('وزن طلای کهنه را بنویسید.', true); return; } p.gold = { w, k: +gk.value, rate: +toEn(gr.value).replace(/\D/g, '') || 0 }; } POS.pays.push(p); closeModal(); VIEWS['orders-pos'](); };
  };
  ACT['pos-save'] = async () => {
    const T = posTotals(); if (!T.L.length) return;
    if (POS.phone && !/^09\d{9}$/.test(POS.phone)) { toast('موبایل خریدار را کامل بنویسید یا خالی بگذارید.', true); return; }
    if (POS.nid && !FIN.nidOk(POS.nid)) { toast('کد ملی درست نیست.', true); return; }
    if (T.paid > T.total) { toast('جمع پرداخت‌ها از مبلغ فروش بیشتر است.', true); return; }
    for (let k = 0; k < T.L.length; k++) { const x = T.L[k], q = POS.lines.filter((l) => l.pid === POS.lines[k].pid && l.i === POS.lines[k].i).reduce((a, l) => a + l.qty, 0); if (q > nOf(x.v)) { toast(`از «${x.p.name}» فقط ${fa(nOf(x.v))} عدد در انبار است.`, true); return; } }
    if (!(await ask('ثبت فروش حضوری', `فروش ${money(T.total)}${T.total > T.paid ? `، با ${money(T.total - T.paid)} مانده` : ''} ثبت و از انبار کم می‌شود.`, 'ثبت فروش'))) return;
    const now = Date.now(), id = String(now).slice(-6), o = { id, at: now, status: 'done', ch: 'shop', items: T.L.map((x, k) => ({ id: x.p.id, name: x.p.name, img: (x.p.imgs[0] || {}).src, metal: x.p.metal || 'zard', size: x.v.size || null, qty: POS.lines[k].qty, price: x.price, w: x.v.w, k: x.v.k, br: x.br, cd: x.cd })),
      sum: T.sum, disc: T.disc, coupon: '', ship: 'gallery', shipCost: 0, pay: (POS.pays[0] || {}).m || 'cash', total: T.total, name: POS.name || 'مشتری حضوری', phone: POS.phone, nid: POS.nid, prov: '', city: '', address: '', postal: '', note: POS.note, rate: +db().settings.rate, buyer: '', pays: [], history: [{ at: now, s: 'done' }] };
    POS.pays.forEach((p) => FIN.payAdd(o, Object.assign({ by: 'admin', acct: FIN.acctFor(p.m) }, p)));
    if (!putOrders([o].concat(REC.orders()))) { toast('ذخیره نشد؛ فضای مرورگر پر است.', true); return; }
    if (POS.phone) { const u = accGet(POS.phone); if (u && POS.nid && !u.nid) { u.nid = POS.nid; accPut(u); } }
    stockApply(); invAuto(); POS = null; toast('فروش ثبت شد و از انبار کم شد.'); location.hash = '#order-' + id;
  };

  /* ---------- dashboard ---------- */
  function todo() {
    const F = F0(), now = Date.now(), W = waits(), refund = docs().filter(({ x }) => x.status === 'cancel' && FIN.payState(x).k === 'refund').length;
    const late = REC.orders().filter((o) => o.status === 'new' && FIN.ONLINE[o.pay] && FIN.payState(o).k === 'unpaid' && +F.pay.expire && now - o.at > F.pay.expire * 36e5).length;
    const ready = invRows().filter((r) => r.inv && r.inv.st === 'ready').length, miss = sellerMissing(F).length;
    return [[W.length, 'رسید واریز منتظر تأیید', 'با حساب بانک تطبیق دهید', '#ledger', 1], [refund, 'سفارش لغوشده که باید مبلغش بازگردانده شود', '', '#orders', 1], [late, 'سفارش آنلاین پرداخت‌نشده بعد از مهلت', 'با مشتری تماس بگیرید یا لغو کنید تا قطعه آزاد شود', '#orders'], [ready, 'فاکتور آماده‌ی ارسال به سامانه‌ی مؤدیان', '', '#invoices'], [miss ? 1 : 0, 'اطلاعات فروشنده برای فاکتور رسمی ثبت نشده', 'کد اقتصادی، شناسه‌ی ملی، نشانی', '#fin-set']];
  }

  /* ---------- sample data for the finance pages ---------- */
  const RCPT = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420"><rect width="300" height="420" rx="18" fill="#fff"/><rect x="0" y="0" width="300" height="70" rx="18" fill="#1E7A4C"/><text x="150" y="45" font-family="Vazirmatn,Tahoma,sans-serif" font-size="20" fill="#fff" text-anchor="middle">انتقال موفق</text><g font-family="Vazirmatn,Tahoma,sans-serif" font-size="15" fill="#333" text-anchor="end"><text x="275" y="120">مبلغ: ۱۲۰٬۰۰۰٬۰۰۰ تومان</text><text x="275" y="160">به: گالری طلای رستا</text><text x="275" y="200">کارت مبدأ: ****۴۴۱۷</text><text x="275" y="240">پیگیری: ۸۳۱۰۲۴</text></g><text x="150" y="395" font-family="Vazirmatn,Tahoma,sans-serif" font-size="13" fill="#999" text-anchor="middle">رسید نمونه</text></svg>');
  function seedFin() {
    const now = Date.now(), H = 36e5, os = REC.orders(), rs = REC.reqs(), F = F0();
    const o0 = os.find((o) => o.sample && o.id === '800200'); if (o0 && !Array.isArray(o0.pays)) { o0.pay = 'transfer'; o0.pays = [{ id: uid(), at: now - 2 * H, amt: Math.min(o0.total, 120000000), m: 'transfer', st: 'wait', kind: 'pay', ref: '831024', img: RCPT, by: 'customer', acct: 'bank' }]; }
    const o5 = os.find((o) => o.sample && o.id === '800205'); if (o5) { o5.pays = [{ id: uid(), at: o5.at + H, amt: o5.total, m: 'gateway', st: 'ok', kind: 'pay', ref: '204918372615', by: 'customer', acct: 'psp' }]; o5.inv = { no: 'نمونه-۱', at: o5.at + 2 * H, st: 'ok', type: 2, taxId: 'A11FX204001B3C9' }; }
    const o4 = os.find((o) => o.sample && o.id === '800204'); if (o4) { o4.pays = [{ id: uid(), at: o4.at + H, amt: o4.total, m: 'pos', st: 'ok', kind: 'pay', ref: '771203', by: 'admin', acct: 'pos' }]; o4.inv = { no: 'نمونه-۲', at: o4.at + 2 * H, st: 'ready', type: 2 }; }
    /* an in-gallery sale paid with a card reader and old gold */
    const p = prod(26) || R.db.products[0], v = rawRows(p)[0], pc = priceCalc(p, v, R.db.settings, R.db.camp), gold = { w: 2.4, k: 18, rate: Math.round(rateFor(18, R.db.settings) * 0.97 / 1000) * 1000 }, gAmt = r1k(gold.w * gold.rate);
    if (!os.some((o) => o.id === '800299')) os.unshift({ id: '800299', at: now - 30 * H, status: 'done', ch: 'shop', items: [{ id: p.id, name: p.name, img: (p.imgs[0] || {}).src, metal: p.metal || 'zard', size: v.size || null, qty: 1, price: pc.total, w: v.w, k: v.k, br: FIN.brFrom(pc), cd: 0, smp: 1 }], sum: pc.total, disc: 0, coupon: '', ship: 'gallery', shipCost: 0, pay: 'pos', total: pc.total, name: 'لیلا رحمانی', phone: '09121234567', nid: '0012345679', prov: '', city: '', address: '', postal: '', note: 'معاوضه با النگوی کهنه', rate: +R.db.settings.rate, pays: [{ id: uid(), at: now - 30 * H, amt: gAmt, m: 'oldgold', st: 'ok', kind: 'pay', acct: 'gold', by: 'admin', gold }, { id: uid(), at: now - 30 * H, amt: pc.total - gAmt, m: 'pos', st: 'ok', kind: 'pay', acct: 'pos', ref: '558120', by: 'admin' }], history: [{ at: now - 30 * H, s: 'done' }], sample: true, stk: 1, inv: { no: 'نمونه-۳', at: now - 29 * H, st: 'sent', type: 1 } });
    /* custom orders: a deposit asked, a deposit paid, and finished ones paid in full */
    const quote = (r) => { const w = pW(r.weight) || 5, c = reqCalc({ w, k: 18, ojT: 'pct', oj: 22, acc: 0 }); return { q: c.total, f: { w, k: 18, ojT: 'pct', oj: 22, acc: '', rate: +R.db.settings.rate } }; };
    rs.filter((r) => r.sample).forEach((r, i) => {
      if (Array.isArray(r.pays) && r.pays.length) return;
      if (r.status === 'approve' && r.design && r.design.approvedAt) { const z = quote(r); Object.assign(r, { quote: z.q, depAsk: r1k(z.q * 0.5), fin: z.f, pays: [] }); }
      else if (r.status === 'make') { const z = quote(r), dep = r1k(z.q * 0.5); Object.assign(r, { quote: z.q, depAsk: dep, fin: z.f, pays: [{ id: uid(), at: r.at + 30 * H, amt: dep, m: i % 2 ? 'transfer' : 'gateway', st: 'ok', kind: 'pay', acct: i % 2 ? 'bank' : 'psp', by: 'customer', ref: String(4810020 + i) }] }); }
      else if (['done', 'sent'].includes(r.status)) { const z = quote(r), dep = r1k(z.q * 0.5), d = doneAt(r) || r.at; Object.assign(r, { quote: z.q, depAsk: dep, fin: z.f, pays: [{ id: uid(), at: r.at + 30 * H, amt: dep, m: 'gateway', st: 'ok', kind: 'pay', acct: 'psp', by: 'customer', ref: String(6610300 + i) }, { id: uid(), at: d - H, amt: z.q - dep, m: i % 3 ? 'pos' : 'cash', st: 'ok', kind: 'pay', acct: i % 3 ? 'pos' : 'cash', by: 'admin' }] }); }
    });
    putOrders(os); putReqs(rs);
    if (!F.coupons.some((c) => c.sample)) F.coupons.push({ code: 'YALDA1405', t: 'pct', v: 20, max: 8000000, min: 0, uses: 100, once: true, from: '', to: '2026-12-21', on: true, note: 'شب یلدا، نمونه', sample: true }, { code: 'WELCOME', t: 'amt', v: 1000000, max: 0, min: 50000000, uses: 0, once: true, from: '', to: '', on: true, note: 'اولین خرید، نمونه', sample: true });
    if (!F.ledger.some((e) => e.sample)) F.ledger.push(
      { id: uid(), at: now - 3 * 24 * H, t: 'exp', cat: 'اجاره و شارژ', amt: 45000000, acct: 'bank', note: 'اجاره‌ی گالری', sample: true },
      { id: uid(), at: now - 6 * 24 * H, t: 'exp', cat: 'ساخت و کارگاه', amt: 18500000, acct: 'bank', note: 'اجرت کارگاه، ۳ قطعه', sample: true },
      { id: uid(), at: now - 8 * 24 * H, t: 'exp', cat: 'بسته‌بندی و ارسال', amt: 3200000, acct: 'cash', note: 'جعبه و کیسه‌ی هدیه', sample: true },
      { id: uid(), at: now - 12 * 24 * H, t: 'exp', cat: 'تبلیغات و بازاریابی', amt: 9000000, acct: 'bank', note: 'تبلیغ اینستاگرام', sample: true },
      { id: uid(), at: now - 2 * 24 * H, t: 'move', amt: 25000000, acct: 'cash', to: 'bank', note: 'واریز صندوق به بانک', sample: true });
    FIN.save(F); localStorage.setItem('rasta2-finseed', '1');
  }
  function unseedFin() { const F = F0(); F.coupons = F.coupons.filter((c) => !c.sample); F.ledger = F.ledger.filter((e) => !e.sample); FIN.save(F); localStorage.removeItem('rasta2-finseed'); }
  { const add = ACT['sample-add'], rm = ACT['sample-rm'];
    if (add) ACT['sample-add'] = async (b) => { await add(b); if (REC.orders().some((o) => o.sample)) { seedFin(); route(); } };
    if (rm) ACT['sample-rm'] = async (b) => { await rm(b); if (!REC.orders().some((o) => o.sample)) { unseedFin(); route(); } }; }

  /* start (here, and again from the panel's own start after it seeds its sample records): sample money on sample orders
     once, and invoices for sales paid while the panel was closed */
  function boot() {
    try { if (!localStorage.getItem('rasta2-finseed') && REC.orders().some((o) => o.sample)) seedFin(); } catch (e) { console.error(e); }
    try { invAuto(); } catch (e) { console.error(e); }
  }
  window.FINA = { payCard, invCard, brCard, reqPriceCard, psChip, todo, invAuto, seedFin, reqAsOrder, boot };
  boot();
  /* the page again if it was drawn before this file arrived */
  setTimeout(() => { if (R.ED && R.ED.dirty) return; const h = (location.hash || '#dash').slice(1); if (/^(fin|ledger|invoices|coupons|fin-set|staff|orders|order-|req-|cust-|dash)/.test(h)) route(); else paintNav(); }, 0);
})();

/* Rasta finance core: shared by the store (index.html) and the panel (admin.html). Loaded after data.js.
   - Settings the panel edits and the store reads (payment methods, invoice and tax details, SMS texts, discount codes) and the
     panel's own books (money accounts, manual ledger lines, staff) live in localStorage «rasta2-fin».
   - The money paid for a store order is kept on the order (o.pays), for a custom order on the request (r.pays).
   - Every order line keeps its price split (it.br: gold, making charge, profit, VAT, extras) for the reports and the official
     invoice. The split is never shown to customers in the store.
   In the final store all of this lives on the server (README, «مالی و حسابداری»). */
const FIN = (() => {
  'use strict';
  const KEY = 'rasta2-fin';
  const cl = (o) => JSON.parse(JSON.stringify(o));
  const num = (v) => { const n = +toEn(v == null ? '' : v).replace(/[^\d.]/g, ''); return Number.isFinite(n) ? n : 0; };
  const r1k = (x) => Math.round(x / 1000) * 1000;
  const tm = (n) => { try { return new Intl.NumberFormat('fa-IR').format(Math.round(n)); } catch (e) { return toFa(Math.round(n)); } };

  /* how money can come in. store: offered at checkout; the rest are for the panel (money taken in the gallery) */
  const MN = { gateway: 'درگاه بانکی', digipay: 'دیجی‌پی', snapp: 'اسنپ‌پی', transfer: 'کارت به کارت / واریز', pos: 'کارتخوان', gallery: 'حضوری در گالری', cash: 'نقد', oldgold: 'طلای کهنه (معاوضه)', cheque: 'چک' };
  const STORE_M = ['gateway', 'digipay', 'snapp', 'transfer', 'pos', 'gallery'];
  const ADMIN_M = ['cash', 'pos', 'transfer', 'gateway', 'digipay', 'snapp', 'oldgold', 'cheque'];
  const ONLINE = { gateway: 1, digipay: 1, snapp: 1 };
  /* installment and credit providers (BNPL): the provider pays the gallery in full and collects the instalments itself */
  const CREDIT = { snapp: 1 };

  const DEF = {
    pay: {
      gateway: { on: true, title: 'پرداخت آنلاین با کارت بانکی', sub: 'درگاه امن شاپرک، همه‌ی کارت‌های عضو شتاب', psp: '', merchant: '', cap: '' },
      digipay: { on: false, title: 'دیجی‌پی', sub: 'کیف پول، کارت یا اعتبار اقساطی دیجی‌پی', merchant: '', credit: true, max: '' },
      snapp: { on: false, title: 'اسنپ‌پی', sub: 'پرداخت در ۴ قسط با اعتبار اسنپ‌پی', merchant: '', max: '' },
      transfer: { on: true, title: 'کارت به کارت یا واریز به حساب', sub: 'بعد از واریز، عکس رسید را از «سفارش‌های من» بفرستید', card: '', sheba: '', bank: '', holder: '' },
      pos: { on: true, title: 'کارتخوان هنگام تحویل', sub: 'پیک بیمه‌شده‌ی رستا کارتخوان همراه دارد' },
      gallery: { on: true, title: 'پرداخت حضوری در گالری', sub: 'هنگام تحویل در گالری' },
      nid: true, /* the buyer's national code is asked at checkout: a type-1 tax invoice for gold needs it */
      expire: 2, /* hours an unpaid online order holds its pieces */
      oldCut: 0 /* percent taken off today's rate when old gold is taken in trade */
    },
    inv: { seller: '', eco: '', nid: '', reg: '', postal: '', address: '', tel: '', memId: '', prefix: 'RS-', next: 1001, mode: 'trusted', trusted: '', auto: true, foot: 'قیمت طلا بر اساس نرخ روز فروش محاسبه شده است. مالیات بر ارزش افزوده فقط از اجرت ساخت و سود فروشنده گرفته شده است.' },
    sms: {
      on: { placed: true, mgrNew: true, paid: true, receipt: true, rej: true, sent: true, done: false, depAsk: true, inv: true },
      t: {
        placed: 'سلام {نام}، سفارش {سفارش} در گالری رستا ثبت شد. مبلغ: {مبلغ} تومان. پیگیری: {لینک}',
        mgrNew: 'سفارش تازه‌ی {سفارش} از {نام}، {مبلغ} تومان، پرداخت: {روش}.',
        paid: '{نام} عزیز، پرداخت {مبلغ} تومان برای سفارش {سفارش} رسید. سپاس از خرید شما. گالری رستا',
        receipt: 'رسید واریز {مبلغ} تومان برای سفارش {سفارش} از {نام} رسید؛ در پنل بررسی و تأیید کنید.',
        rej: '{نام} عزیز، رسید واریز سفارش {سفارش} تأیید نشد: {علت}. لطفاً با گالری رستا تماس بگیرید.',
        sent: '{نام} عزیز، سفارش {سفارش} ارسال شد. کد رهگیری: {کدرهگیری}',
        done: '{نام} عزیز، سفارش {سفارش} تحویل شد. از خرید شما سپاسگزاریم. گالری رستا',
        depAsk: 'سلام {نام}، قیمت نهایی سفارش اختصاصی {سفارش}: {مبلغ} تومان. پیش‌پرداخت {پیش} تومان را از حساب رستا بپردازید: {لینک}',
        inv: '{نام} عزیز، فاکتور رسمی خرید {سفارش} صادر شد و همیشه در حساب رستای شما می‌ماند؛ برای فروش یا تعویض، نگران گم شدنش نباشید: {لینک}'
      }
    },
    coupons: [],
    /* money accounts. Each card, bank account and card reader of the gallery is its own account with a name the staff
       recognise («ملت، کارت ۱۲۳۴»), so payments can be put on the right one and each balance checked against the bank */
    accts: [
      { id: 'psp', n: 'درگاه پرداخت', k: 'psp', no: '', note: 'به حساب بانکی تسویه می‌شود', settle: 'bank' },
      { id: 'bank', n: 'حساب بانکی گالری', k: 'bank', no: '', note: '' },
      { id: 'pos', n: 'کارتخوان گالری', k: 'pos', no: '', note: '', settle: 'bank' },
      { id: 'cash', n: 'صندوق نقدی گالری', k: 'cash', no: '', note: '' },
      { id: 'gold', n: 'طلای کهنه‌ی دریافتی', k: 'gold', no: '', note: 'به تومان، به نرخ روز دریافت' }
    ],
    ledger: [],
    staff: []
  };
  const ACCT_OF = { gateway: 'psp', digipay: 'psp', snapp: 'psp', transfer: 'bank', pos: 'pos', cash: 'cash', gallery: 'cash', oldgold: 'gold', cheque: 'bank' };
  const ACCT_K = [['bank', 'حساب بانکی و کارت'], ['pos', 'کارتخوان'], ['psp', 'درگاه پرداخت'], ['cash', 'صندوق نقدی'], ['gold', 'طلا']];
  const KIND_OF = { gateway: 'psp', digipay: 'psp', snapp: 'psp', transfer: 'bank', pos: 'pos', cash: 'cash', gallery: 'cash', oldgold: 'gold', cheque: 'bank' };
  const last4 = (v) => { const d = String(toEn(v || '')).replace(/\D/g, ''); return d ? d.slice(-4) : ''; };
  /* «ملت · کارت ۱۲۳۴ · شبا ۵۶۷۸» */
  const acctInfo = (a) => [a.bank, a.card ? 'کارت ' + toFa(last4(a.card)) : '', a.sheba ? 'شبا ' + toFa(last4(a.sheba)) : '', a.no && !a.card && !a.sheba ? 'حساب ' + toFa(last4(a.no)) : '', a.term ? 'پایانه ' + toFa(a.term) : '', a.mid ? 'پذیرنده ' + toFa(a.mid) : ''].filter(Boolean).join(' · ');
  /* the account a payment method lands on unless the staff pick another: the one chosen in «پرداخت، فاکتور و پیامک», else the default */
  function acctFor(m, F) { F = F || load(); const P = F.pay[m], ok = (id) => id && F.accts.some((a) => a.id === id); if (P && ok(P.acct)) return P.acct; if (ok(ACCT_OF[m])) return ACCT_OF[m]; const k = F.accts.find((a) => a.k === KIND_OF[m]); return k ? k.id : (F.accts[0] || {}).id || 'cash'; }
  /* the card and IBAN customers pay to by card-to-card: from the bank account chosen for it */
  function transferOf(F) { F = F || load(); const T = F.pay.transfer, a = F.accts.find((x) => x.id === T.acct && x.k === 'bank'); return a ? { card: a.card || '', sheba: a.sheba || '', bank: a.bank || '', holder: a.holder || '' } : T; }

  function load() {
    let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    const o = cl(DEF), sp = s.pay || {};
    STORE_M.forEach((k) => Object.assign(o.pay[k], sp[k] || {}));
    ['nid', 'expire', 'oldCut'].forEach((k) => { if (sp[k] !== undefined) o.pay[k] = sp[k]; });
    Object.assign(o.inv, s.inv || {});
    Object.assign(o.sms.on, (s.sms || {}).on || {}); /* the texts are Kavenegar-approved templates: never edited in the panel */
    ['coupons', 'ledger', 'staff'].forEach((k) => { if (Array.isArray(s[k])) o[k] = s[k]; });
    if (Array.isArray(s.accts) && s.accts.length) o.accts = s.accts;
    /* before accounts had cards: the card-to-card details typed in the payment settings move onto the bank account */
    const T = o.pay.transfer;
    if (!T.acct && (T.card || T.sheba)) { const b = o.accts.find((a) => a.k === 'bank'); if (b && !b.card && !b.sheba) Object.assign(b, { card: T.card, sheba: T.sheba, bank: b.bank || T.bank, holder: b.holder || T.holder }); if (b) T.acct = b.id; }
    return o;
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }

  /* methods offered at checkout for a delivery method: the card reader rides with the courier, gallery payment is for pick-up */
  /* a provider may cap one purchase (max): above it the method is not offered */
  const methodsFor = (ship, F, total) => { const P = (F || load()).pay; return STORE_M.filter((k) => P[k].on && (k !== 'pos' || ship === 'courier') && (k !== 'gallery' || ship === 'gallery') && !(num(P[k].max) && total > num(P[k].max))); };

  /* Iranian national code (کد ملی): 10 digits with a check digit */
  function nidOk(v) {
    const d = toEn(v).replace(/\D/g, '');
    if (!/^\d{10}$/.test(d) || /^(\d)\1{9}$/.test(d)) return false;
    const s = d.split('').slice(0, 9).reduce((a, c, i) => a + +c * (10 - i), 0) % 11, c = +d[9];
    return s < 2 ? c === s : c === 11 - s;
  }

  /* ---------- address book ----------
     a.addrs: [{ id, title, name, phone, prov, city, address, postal }], a.addrDef: the default one's id. a.addr keeps a copy of
     the default, so older code (account checks, design approval) keeps working. An account saved before the book had one
     address in a.addr: it becomes the first entry, titled «خانه». */
  const addrs = (a) => { if (!a) return []; if (Array.isArray(a.addrs)) return a.addrs; const x = a.addr || {}; return x.address ? [{ id: 'a1', title: 'خانه', name: a.name || '', phone: a.phone || '', prov: x.prov || '', city: x.city || '', address: x.address, postal: x.postal || '' }] : []; };
  const addrDef = (a) => { const l = addrs(a); return l.find((x) => x.id === a.addrDef) || l[0] || null; };
  function addrSet(a, list, defId) {
    a.addrs = list; a.addrDef = list.some((x) => x.id === defId) ? defId : (list[0] || {}).id || '';
    const d = addrDef(a); a.addr = d ? { prov: d.prov, city: d.city, address: d.address, postal: d.postal } : {};
    return a;
  }
  const addrLine = (x) => [x.prov, x.city, x.address].filter(Boolean).join('، ');
  const ADDR_T = ['خانه', 'محل کار', 'خانه‌ی پدری', 'گالری / فروشگاه'];

  /* ---------- price split of an order line (per piece) ----------
     New orders save it from priceCalc. An older order line is worked back from its price with the same formula:
     price = gold + oj + profit + VAT, profit = (gold + oj) × P, VAT = (oj + profit) × V. */
  function brOf(it, o) {
    if (it.br) return it.br;
    const P = (+SETTINGS.profit || 0) / 100, V = (+SETTINGS.vat || 0) / 100, rate = (+(o || {}).rate || +SETTINGS.rate || 0) * (+it.k || 18) / 18;
    const gold = Math.round((+it.w || 0) * rate), price = +it.price || 0, oj = Math.max(0, (price - gold * (1 + P + V * P)) / ((1 + P) * (1 + V)));
    const profit = (gold + oj) * P, tax = (oj + profit) * V;
    return { gold, oj: Math.round(oj), profit: Math.round(profit), tax: Math.round(tax), acc: 0, est: 1 };
  }
  const brFrom = (pc) => ({ gold: pc.gold, oj: pc.ojrat, profit: pc.profit, tax: pc.tax, acc: pc.acc, rate: pc.rate });
  /* the money in an order, from its lines */
  function orderNums(o) {
    const n = { gold: 0, oj: 0, profit: 0, tax: 0, acc: 0, disc: +o.disc || 0, ship: +o.shipCost || 0, total: +o.total || 0, pcs: 0, wByK: {}, est: false };
    (o.items || []).forEach((it) => {
      const b = brOf(it, o), q = +it.qty || 1;
      n.gold += b.gold * q; n.oj += b.oj * q; n.profit += b.profit * q; n.tax += b.tax * q; n.acc += (b.acc || 0) * q; n.pcs += q;
      const k = +it.k || 18; n.wByK[k] = (n.wByK[k] || 0) + (+it.w || 0) * q; if (b.est) n.est = true;
    });
    return n;
  }

  /* a custom order (request) as an order-like record, for its invoice and the reports: one line, its final price, the split
     worked back from the weight, karat and the day's rate saved with the price */
  const MET = { 'زرد': 'zard', 'سفید': 'sefid', 'رز': 'roz' };
  const pW = (s) => +toEn(String(s || '')).replace(/[^\d.]/g, '') || 0;
  const doneAt = (r) => ((r.history || []).find((h) => h.s === 'done' || h.s === 'sent') || {}).at || 0;
  function reqDoc(r, S) {
    const f = r.fin || {}, w = +f.w || pW(r.weight), k = +f.k || pW(r.karat) || 18, acc = (typeof accGet === 'function' && accGet(r.phone)) || {}, st = r.shipTo || {}, rate = +f.rate || +(S || SETTINGS).rate;
    const it = { id: 'R' + r.id, name: (r.design && r.design.title) || 'سفارش اختصاصی ' + (r.type || ''), metal: MET[r.metal] || 'zard', size: r.size || null, qty: 1, w, k, price: +r.quote || 0 };
    const accv = Math.min(+f.acc || 0, it.price), b = brOf(Object.assign({}, it, { price: it.price - accv }), { rate }); it.br = { gold: b.gold, oj: b.oj, profit: b.profit, tax: b.tax, acc: accv };
    return { id: r.id, req: 1, at: doneAt(r) || r.at, items: [it], sum: +r.quote || 0, disc: 0, shipCost: 0, ship: st.address ? 'courier' : 'gallery', total: +r.quote || 0, name: r.name || acc.name || '', phone: r.phone, nid: acc.nid || '', prov: st.prov || '', city: st.city || '', address: st.address || '', postal: st.postal || '', pays: paysOf(r), status: r.status === 'cancel' ? 'cancel' : 'done', rate, inv: r.inv, sample: r.sample };
  }

  /* ---------- discount codes ----------
     c: { code, t: 'pct' (percent off the making charge) | 'amt' (toman off the order), v, max (cap for pct), min (order at least),
          uses (all customers), once (one use per mobile), from, to (YYYY-MM-DD, Tehran), on, note } */
  const codeKey = (s) => toEn(s).trim().toUpperCase().replace(/\s+/g, '');
  const dayISO = (t) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(t); } catch (e) { return new Date(t).toISOString().slice(0, 10); } };
  const usesOf = (c, orders, phone) => (orders || []).filter((o) => o && o.status !== 'cancel' && codeKey(o.coupon) === codeKey(c.code) && (!phone || o.phone === phone)).length;
  function couponFind(code, ctx) {
    const F = ctx.F || load(), k = codeKey(code); if (!k) return { err: 'کد تخفیف را بنویسید.' };
    const c = F.coupons.find((x) => codeKey(x.code) === k);
    if (!c || !c.on) return { err: 'این کد تخفیف معتبر نیست.' };
    const today = dayISO(Date.now());
    if (c.from && today < c.from) return { err: 'این کد تخفیف هنوز شروع نشده است.' };
    if (c.to && today > c.to) return { err: 'مهلت این کد تخفیف تمام شده است.' };
    if (+c.min && ctx.sum < +c.min) return { err: `این کد برای خرید از ${tm(+c.min)} تومان به بالاست.` };
    if (+c.uses && usesOf(c, ctx.orders) >= +c.uses) return { err: 'ظرفیت این کد تخفیف تمام شده است.' };
    if (c.once && ctx.phone && usesOf(c, ctx.orders, ctx.phone) > 0) return { err: 'این کد را یک بار استفاده کرده‌اید.' };
    return { c };
  }
  /* the customer sees a plain «٪ تخفیف»; the panel (adm) also says it comes off the making charge */
  const couponText = (c, adm) => (c.t === 'pct' ? `${toFa(+c.v)}٪ تخفیف${adm ? ' اجرت' : ''}${+c.max ? `، تا ${tm(+c.max)} تومان` : ''}` : `${tm(+c.v)} تومان تخفیف`);
  /* lines: [{ br, qty }] with br per piece. Returns the new split of each line and the drop per piece (cd). The code always
     lowers the making charge (the gold price is the day's rate), then profit and VAT follow the formula again. */
  function couponApply(lines, c) {
    const P = (+SETTINGS.profit || 0) / 100, V = (+SETTINGS.vat || 0) / 100, ojAll = lines.reduce((a, l) => a + l.br.oj * l.qty, 0);
    if (!c || !ojAll) return { lines: lines.map((l) => ({ br: l.br, cd: 0 })), disc: 0 };
    let cut = lines.map((l) => (c.t === 'pct' ? l.br.oj * Math.min(100, +c.v || 0) / 100 : Math.min(l.br.oj, (+c.v || 0) / ((1 + P) * (1 + V)) * (l.br.oj * l.qty / ojAll) / l.qty)));
    const drop = (oj, k) => { const pf = (lines[k].br.gold + oj) * P; return oj + pf + (oj + pf) * V; };
    let total = cut.reduce((a, x, k) => a + (drop(lines[k].br.oj, k) - drop(lines[k].br.oj - x, k)) * lines[k].qty, 0);
    if (c.t === 'pct' && +c.max && total > +c.max) { const f = +c.max / total; cut = cut.map((x) => x * f); total = +c.max; }
    const out = lines.map((l, k) => {
      const oj = Math.round(l.br.oj - cut[k]), profit = Math.round((l.br.gold + oj) * P), tax = Math.round((oj + profit) * V);
      const br = Object.assign({}, l.br, { oj, profit, tax }), before = l.br.gold + l.br.oj + l.br.profit + l.br.tax + (l.br.acc || 0);
      return { br, cd: before - (br.gold + oj + profit + tax + (br.acc || 0)) };
    });
    return { lines: out, disc: r1k(out.reduce((a, x, k) => a + x.cd * lines[k].qty, 0)) };
  }

  /* ---------- payments ----------
     p: { id, at, amt, m (method), st: 'ok' | 'wait' (receipt sent, to check) | 'rej' | 'fail', kind: 'pay' | 'refund', ref,
          acct, by: 'customer' | 'admin', img (receipt photo), note, why (rejected because), gold: { w, k, rate } }
     An order saved before payments were kept: a paid status means it was paid in full with its method. */
  function paysOf(x) {
    if (!x) return [];
    if (Array.isArray(x.pays)) return x.pays;
    const PAID = ['paid', 'prep', 'sent', 'done'];
    if (x.items) return PAID.includes(x.status) || (x.status === 'cancel' && (x.history || []).some((h) => PAID.includes(h.s))) ? [{ id: 'old', at: x.at, amt: +x.total || 0, m: x.pay === 'gallery' ? 'cash' : x.pay || 'gateway', st: 'ok', kind: 'pay', acct: ACCT_OF[x.pay] || 'psp', by: 'admin', old: 1 }] : [];
    return +x.deposit ? [{ id: 'old', at: x.at, amt: +x.deposit, m: 'cash', st: 'ok', kind: 'pay', acct: 'cash', by: 'admin', old: 1, note: 'پیش‌پرداخت ثبت‌شده پیش از دفتر پرداخت‌ها' }] : [];
  }
  const PSN = { unpaid: 'پرداخت‌نشده', review: 'رسید منتظر تأیید', part: 'بخشی پرداخت‌شده', paid: 'پرداخت کامل', over: 'بیشتر از مبلغ پرداخت شده', refund: 'باید بازگردانده شود', refunded: 'بازگردانده شد', none: 'بدون پرداخت', noquote: 'قیمت هنوز تعیین نشده' };
  const dueOf = (x) => (x.items ? +x.total || 0 : +x.quote || 0);
  function payState(x) {
    const due = dueOf(x), ps = paysOf(x), ok = ps.filter((p) => p.st === 'ok');
    const paid = ok.filter((p) => p.kind !== 'refund').reduce((a, p) => a + (+p.amt || 0), 0), back = ok.filter((p) => p.kind === 'refund').reduce((a, p) => a + (+p.amt || 0), 0);
    const net = paid - back, wait = ps.filter((p) => p.st === 'wait'), cancel = x.status === 'cancel';
    let k;
    if (cancel) k = net > 0 ? 'refund' : back > 0 ? 'refunded' : 'none';
    else if (!due) k = net > 0 ? 'part' : 'noquote';
    else if (net >= due) k = net > due ? 'over' : 'paid';
    else if (wait.length) k = 'review';
    else if (net > 0) k = 'part';
    else k = 'unpaid';
    return { k, n: PSN[k], paid, back, net, left: Math.max(0, due - net), due, wait: wait.length, waitAmt: wait.reduce((a, p) => a + (+p.amt || 0), 0) };
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function payAdd(x, p) { x.pays = paysOf(x).slice(); const q = Object.assign({ id: uid(), at: Date.now(), kind: 'pay', st: 'ok', acct: acctFor(p.m) }, p); x.pays.push(q); return q; }
  const refNo = () => String(Math.floor(1e11 + Math.random() * 9e11));
  /* the amount one online payment may take: the remaining sum, or the per-payment cap when the gateway has one */
  const payNow = (left, F) => { const cap = num((F || load()).pay.gateway.cap); return cap && left > cap ? cap : left; };

  /* ---------- SMS ---------- */
  function sms(kind, to, vars, ref) {
    const F = load(); if (!F.sms.on[kind] || !to) return;
    let t = F.sms.t[kind] || ''; Object.entries(vars || {}).forEach(([k, v]) => { t = t.split('{' + k + '}').join(v == null ? '' : v); });
    if (typeof smsSend === 'function') smsSend(to, t, kind, ref);
  }

  /* ---------- Jalali periods for reports ---------- */
  const SEASONS = ['بهار', 'تابستان', 'پاییز', 'زمستان'];
  const jp = (t) => jparts(new Date(t)) || [0, 0, 0];
  /* key: d0 today, d1 yesterday, m0/m1 this and last month, q0/q1 seasons, y0/y1 years, all, cu (from…to, Jalali [y, m, d]) */
  const dk = (a) => a[0] * 10000 + a[1] * 100 + a[2];
  const jtxt = (a) => `${toFa(a[2])} ${JM[a[1] - 1]} ${toFa(a[0])}`;
  function period(key, from, to) {
    const [y, m, d] = jp(Date.now()), q = Math.floor((m - 1) / 3), yd = jp(Date.now() - 864e5);
    if (key === 'cu' && from && to) { const a = dk(from), b = dk(to), lo = Math.min(a, b), hi = Math.max(a, b); return { label: dk(from) === dk(to) ? jtxt(from) : `${jtxt(a <= b ? from : to)} تا ${jtxt(a <= b ? to : from)}`, has: (t) => { const k = dk(jp(t)); return k >= lo && k <= hi; } }; }
    const pm = m === 1 ? [y - 1, 12] : [y, m - 1], pq = q === 0 ? [y - 1, 3] : [y, q - 1];
    const P = {
      d0: [`امروز، ${jtxt([y, m, d])}`, (a) => a[0] === y && a[1] === m && a[2] === d],
      d1: [`دیروز، ${jtxt(yd)}`, (a) => a[0] === yd[0] && a[1] === yd[1] && a[2] === yd[2]],
      m0: [`${JM[m - 1]} ${toFa(y)}`, (a) => a[0] === y && a[1] === m],
      m1: [`${JM[pm[1] - 1]} ${toFa(pm[0])}`, (a) => a[0] === pm[0] && a[1] === pm[1]],
      q0: [`${SEASONS[q]} ${toFa(y)}`, (a) => a[0] === y && Math.floor((a[1] - 1) / 3) === q],
      q1: [`${SEASONS[pq[1]]} ${toFa(pq[0])}`, (a) => a[0] === pq[0] && Math.floor((a[1] - 1) / 3) === pq[1]],
      y0: [`سال ${toFa(y)}`, (a) => a[0] === y],
      y1: [`سال ${toFa(y - 1)}`, (a) => a[0] === y - 1],
      all: ['همه‌ی زمان‌ها', () => true]
    };
    const [label, f] = P[key] || P.m0;
    return { label, has: (t) => f(jp(t)) };
  }

  /* ---------- printable documents (official invoice in the panel, purchase receipt in the store) ---------- */
  function printDoc(html, title) {
    let ov = document.getElementById('fin-doc');
    if (!ov) { ov = document.createElement('div'); ov.id = 'fin-doc'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov); }
    ov.innerHTML = `<div class="fd-bar"><b>${escH(title || '')}</b><button type="button" class="fd-b" data-fd="print">چاپ یا ذخیره به PDF</button><button type="button" class="fd-b o" data-fd="close">بستن</button></div><div class="fd-page">${html}</div>`;
    ov.hidden = false; document.body.classList.add('fd-open');
    const close = () => { ov.hidden = true; document.body.classList.remove('fd-open'); document.removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    ov.onclick = (e) => { const b = e.target.closest('[data-fd]'); if (!b) return; if (b.dataset.fd === 'print') print(); else close(); };
    const f = ov.querySelector('[data-fd="print"]'); if (f) f.focus();
  }
  const fdt = (t) => { try { return new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'long', day: 'numeric' }).format(t); } catch (e) { return jdate(t, true); } };
  const metalN = (k) => (METALS.find((m) => m.k === k) || {}).n || 'زرد';
  const lineName = (it) => `${escH(it.name)}<small>طلای ${metalN(it.metal)}${it.size ? '، سایز ' + toFa(it.size) : ''}${it.wrist ? '، دور مچ ' + toFa(it.wrist) : ''}</small>`;
  const SHIPN = { courier: 'پیک بیمه‌شده', post: 'پست بیمه‌شده', gallery: 'تحویل در گالری' };

  /* official sales invoice (gold pattern): weight, karat, the day's rate, gold value, making charge, seller's profit, VAT */
  function invoiceHTML(o, F) {
    F = F || load(); const I0 = F.inv, iv = o.inv || {}, n = orderNums(o), st = payState(o), ps = paysOf(o).filter((p) => p.st === 'ok');
    const buyer = [['نام', o.name], ['کد ملی', o.nid ? toFa(o.nid) : '—'], ['موبایل', toFa(o.phone || '')], ['کد پستی', o.postal ? toFa(o.postal) : '—'], ['نشانی', shipKind(o.ship) === 'gallery' && !o.address ? 'تحویل در گالری' : [o.prov, o.city, o.address].filter(Boolean).join('، ')]];
    const seller = [['فروشنده', I0.seller || SETTINGS.name], ['کد اقتصادی', I0.eco ? toFa(I0.eco) : '[ثبت نشده]'], ['شناسه یا کد ملی', I0.nid ? toFa(I0.nid) : '[ثبت نشده]'], ['شماره‌ی ثبت', I0.reg ? toFa(I0.reg) : '—'], ['کد پستی', I0.postal ? toFa(I0.postal) : '—'], ['نشانی', I0.address || SETTINGS.contact.address || '—'], ['تلفن', I0.tel ? toFa(I0.tel) : SETTINGS.contact.tel ? toFa(SETTINGS.contact.tel) : '—']];
    const kv = (rows) => rows.map(([k, v]) => `<div><span>${k}</span><b>${escH(v)}</b></div>`).join('');
    const rows = (o.items || []).map((it, i) => {
      const b = brOf(it, o), q = +it.qty || 1, rate = Math.round((+o.rate || +SETTINGS.rate) * (+it.k || 18) / 18);
      return `<tr><td>${toFa(i + 1)}</td><td class="nm">${lineName(it)}</td><td>${toFa(+it.k || 18)}</td><td>${toFa(String(+(+it.w || 0).toFixed(3))).replace('.', '٫')}</td><td>${toFa(q)}</td><td>${tm(rate)}</td><td>${tm(b.gold * q)}</td><td>${tm(b.oj * q)}</td><td>${tm(b.profit * q)}</td><td>${tm((b.acc || 0) * q)}</td><td>${tm(b.tax * q)}</td><td><b>${tm((b.gold + b.oj + b.profit + b.tax + (b.acc || 0)) * q)}</b></td></tr>`;
    }).join('');
    const tot = [['جمع ارزش طلا', n.gold], ['جمع اجرت ساخت', n.oj], ['جمع سود فروشنده', n.profit], n.acc ? ['سنگ و متعلقات', n.acc] : null, ['مالیات بر ارزش افزوده', n.tax], n.disc ? ['تخفیف (در اجرت لحاظ شده)', -n.disc] : null, ['هزینه‌ی ارسال', n.ship]].filter(Boolean);
    return `<article class="inv">
<header class="inv-h"><div><h1>صورتحساب فروش کالا</h1><p>${escH(I0.seller || SETTINGS.name)}</p></div><dl><div><dt>شماره</dt><dd>${iv.no ? escH(toFa(iv.no)) : 'پیش‌فاکتور'}</dd></div><div><dt>تاریخ</dt><dd>${fdt(iv.at || o.at)}</dd></div><div><dt>سفارش</dt><dd>${toFa(o.id)}</dd></div>${iv.taxId ? `<div><dt>شماره‌ی مالیاتی</dt><dd dir="ltr">${escH(iv.taxId)}</dd></div>` : ''}</dl></header>
<section class="inv-p"><h2>مشخصات فروشنده</h2><div class="inv-kv">${kv(seller)}</div></section>
<section class="inv-p"><h2>مشخصات خریدار</h2><div class="inv-kv">${kv(buyer)}</div></section>
<table class="inv-t"><thead><tr><th>ردیف</th><th>شرح کالا</th><th>عیار</th><th>وزن (گرم)</th><th>تعداد</th><th>نرخ هر گرم</th><th>ارزش طلا</th><th>اجرت ساخت</th><th>سود فروشنده</th><th>سنگ و متعلقات</th><th>مالیات ب.ا.ا</th><th>مبلغ (تومان)</th></tr></thead><tbody>${rows}</tbody></table>
<div class="inv-s"><div class="inv-tot">${tot.map(([k, v]) => `<div><span>${k}</span><b>${v < 0 ? `<bdi dir="ltr">−${tm(-v)}</bdi>` : tm(v)}</b></div>`).join('')}<div class="g"><span>مبلغ قابل پرداخت</span><b>${tm(n.total)} تومان</b></div><div><span>پرداخت‌شده</span><b>${tm(st.net)}</b></div>${st.left ? `<div><span>مانده</span><b>${tm(st.left)}</b></div>` : ''}</div>
<div class="inv-pay"><h2>پرداخت‌ها</h2>${ps.length ? `<ul>${ps.map((p) => `<li>${p.kind === 'refund' ? 'بازگشت وجه، ' : ''}${MN[p.m] || p.m}، ${tm(p.amt)} تومان، ${fdt(p.at)}${p.ref ? '، پیگیری ' + escH(toFa(p.ref)) : ''}</li>`).join('')}</ul>` : '<p>هنوز پرداختی ثبت نشده است.</p>'}<p class="inv-sh">ارسال: ${shipName(o.ship) || '—'}</p></div></div>
${I0.foot ? `<p class="inv-f">${escH(I0.foot)}</p>` : ''}
<footer class="inv-sig"><div>${I0.seal || I0.sign ? `<span class="inv-ss">${[I0.seal, I0.sign].filter(Boolean).map((k) => `<img src="${escH(typeof IMG === 'function' ? IMG(k) : k)}" alt="">`).join('')}</span>` : ''}مهر و امضای فروشنده</div><div>امضای خریدار</div></footer>
${n.est ? '<p class="inv-est">ریز قیمت این سفارش قدیمی از روی مبلغ و نرخ روز سفارش محاسبه شده است.</p>' : ''}
</article>`;
  }
  /* the customer's receipt in the store: what they bought and paid, never the price split */
  function receiptHTML(o) {
    const st = payState(o), ps = paysOf(o).filter((p) => p.st === 'ok');
    return `<article class="inv rc">
<header class="inv-h"><div><h1>رسید سفارش</h1><p>${escH(SETTINGS.name)}</p></div><dl><div><dt>سفارش</dt><dd>${toFa(o.id)}</dd></div><div><dt>تاریخ</dt><dd>${fdt(o.at)}</dd></div>${o.inv && o.inv.no ? `<div><dt>شماره‌ی فاکتور</dt><dd>${escH(toFa(o.inv.no))}</dd></div>` : ''}</dl></header>
<section class="inv-p"><h2>خریدار</h2><div class="inv-kv"><div><span>نام</span><b>${escH(o.name)}</b></div><div><span>موبایل</span><b>${toFa(o.phone || '')}</b></div><div><span>${shipKind(o.ship) === 'gallery' ? 'تحویل' : 'نشانی'}</span><b>${escH(shipKind(o.ship) === 'gallery' ? 'در گالری رستا' : [o.prov, o.city, o.address].filter(Boolean).join('، '))}</b></div></div></section>
<table class="inv-t"><thead><tr><th>ردیف</th><th>قطعه</th><th>عیار</th><th>وزن (گرم)</th><th>تعداد</th><th>مبلغ (تومان)</th></tr></thead><tbody>${(o.items || []).map((it, i) => `<tr><td>${toFa(i + 1)}</td><td class="nm">${lineName(it)}</td><td>${toFa(+it.k || 18)}</td><td>${toFa(String(+(+it.w || 0).toFixed(3))).replace('.', '٫')}</td><td>${toFa(+it.qty || 1)}</td><td>${tm((+it.price || 0) * (+it.qty || 1))}</td></tr>`).join('')}</tbody></table>
<div class="inv-s"><div class="inv-tot"><div><span>جمع قطعه‌ها</span><b>${tm(o.sum)}</b></div>${o.disc ? `<div><span>کد تخفیف ${escH(o.coupon || '')}</span><b><bdi dir="ltr">−${tm(o.disc)}</bdi></b></div>` : ''}<div><span>ارسال</span><b>${o.shipCost === null ? 'با هماهنگی' : o.shipCost ? tm(o.shipCost) : 'رایگان'}</b></div><div class="g"><span>جمع کل</span><b>${tm(o.total)} تومان</b></div><div><span>پرداخت‌شده</span><b>${tm(st.net)}</b></div>${st.left && o.status !== 'cancel' ? `<div><span>مانده</span><b>${tm(st.left)}</b></div>` : ''}</div>
<div class="inv-pay"><h2>پرداخت‌ها</h2>${ps.length ? `<ul>${ps.map((p) => `<li>${p.kind === 'refund' ? 'بازگشت وجه، ' : ''}${MN[p.m] || p.m}، ${tm(p.amt)} تومان، ${fdt(p.at)}${p.ref ? '، پیگیری ' + escH(toFa(p.ref)) : ''}</li>`).join('')}</ul>` : '<p>هنوز پرداختی ثبت نشده است.</p>'}</div></div>
<p class="inv-f">قیمت هر قطعه = وزن × (نرخ روز طلا + اجرت ساخت) + سود فروشنده + مالیات بر ارزش افزوده از اجرت و سود. فاکتور رسمی همراه قطعه تحویل می‌شود و همیشه در «فاکتورهای رسمی من»، در حساب رستای شما، هست.</p>
</article>`;
  }

  return { reqDoc, doneAt, KEY, DEF, MN, STORE_M, ADMIN_M, ONLINE, CREDIT, ACCT_OF, ACCT_K, acctFor, acctInfo, transferOf, last4, PSN, SEASONS, load, save, num, r1k, tm, methodsFor, nidOk, addrs, addrDef, addrSet, addrLine, ADDR_T, brOf, brFrom, orderNums, codeKey, dayISO, usesOf, couponFind, couponText, couponApply, paysOf, dueOf, payState, payAdd, refNo, payNow, uid, sms, period, printDoc, fdt, invoiceHTML, receiptHTML };
})();

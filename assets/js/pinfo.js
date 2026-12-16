/* Rasta product page: the information under every piece, as tabs on computers and a list that opens on phones.
     داستان و جزئیات   the piece's own story (panel: محصول ← «داستان و جزئیات»), else its description
     مشخصات           made from the product's data (type, collection, karat and fineness, colours, weight, sizes, code,
                      ready or made to order) plus the rows the gallery adds in the panel (dimensions, clasp, stones…)
     جعبه‌ی رستا       the same for every piece (panel: تنظیمات ← صفحه‌ی محصول)
     ارسال و بازگشت    shipping and returns, from the settings and the «ارسال و بازگشت» page
     راهنمای سایز      rings, bracelets and bangles: the size table and a link to the size finder; necklaces: chain lengths
     مشاوره با رستا    WhatsApp with the piece's name, phone, the gallery, custom order
     پرسش‌ها          the piece's own questions (panel) and a few answered from its data
     نظرها            reviews customers wrote after a phone code; shown only once the gallery approves them in the panel.
   No invented reviews: an empty list says so. Making charge and price split are never shown here.
   Loaded after the store's script; uses window.RASTA. Reviews live in «rasta2-reviews». */
(() => {
  'use strict';
  const R = window.RASTA; if (!R) return;
  const { esc, fa, fw, metalName, store, openSheet, closeSheet, toast, otpStart, session, me, logIn, normPh, phFa } = R;
  const $ = (s, r) => (r || document).querySelector(s);
  const PI = () => (typeof SETTINGS !== 'undefined' && SETTINGS.pinfo) || {};
  const FINE = { 18: '۷۵۰ از ۱۰۰۰', 21: '۸۷۵ از ۱۰۰۰', 22: '۹۱۶ از ۱۰۰۰', 24: '۹۹۹ از ۱۰۰۰' };
  const STAR = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 2.8l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 17l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z" fill="currentColor"/></svg>';
  const stars = (v, lab) => `<span class="rv-st" role="img" aria-label="${lab || `${fa(v)} از ۵ ستاره`}">${[1, 2, 3, 4, 5].map((i) => `<i class="${v >= i - 0.25 ? 'on' : v >= i - 0.75 ? 'half' : ''}">${STAR}</i>`).join('')}</span>`;
  const md = (t) => (typeof mdLite === 'function' ? mdLite(t) : `<p>${esc(t)}</p>`);
  const kindOf = (p) => (R.pzKind ? R.pzKind(p) : null);
  const NECK = ['gardanband', 'pelak'];
  const revs = () => { try { return JSON.parse(localStorage.getItem('rasta2-reviews') || '[]') || []; } catch (e) { return []; } };
  const putRevs = (l) => { try { localStorage.setItem('rasta2-reviews', JSON.stringify(l)); return true; } catch (e) { return false; } };
  const okRevs = (pid) => (typeof revOk === 'function' ? revOk(pid) : revs().filter((r) => +r.pid === +pid && r.st === 'ok'));
  const bought = (phone, pid) => !!phone && (store.get('orders', []) || []).some((o) => (o.phone === phone || o.buyer === phone) && o.status !== 'cancel' && (o.items || []).some((it) => +it.id === +pid));

  /* ---------- مشخصات ---------- */
  function specs(p) {
    const vs = varsOf(p), c = catOf(p.cat) || {}, ks = [...new Set(vs.map((v) => +v.k || 18))], kind = kindOf(p);
    const cols = (typeof COLS !== 'undefined' ? COLS : []).filter((x) => (x.ids || []).includes(p.id));
    const ws = vs.map((v) => +v.w).filter((w) => w > 0), wmin = Math.min(...ws), wmax = Math.max(...ws);
    const sizes = vs.filter((v) => v.size).map((v) => (kind === 'bangle' && typeof sizeTxt === 'function' ? sizeTxt('bangle', v.size) : kind === 'wrist' ? fa(v.size) + ' سانتی‌متر' : fa(v.size)));
    const code = (vs.find((v) => v.code) || {}).code;
    const rows = [
      ['نوع قطعه', esc(c.name || '')],
      cols.length ? ['کالکشن', cols.map((x) => `<a href="#col-${esc(x.slug)}">${esc(x.name)}</a>`).join('، ')] : null,
      ['جنس', `طلای ${ks.map(fa).join(' و ')} عیار`],
      ['خلوص طلا', ks.map((k) => FINE[k] || '').filter(Boolean).join('، ')],
      ['رنگ طلا', p.metals.map((m) => metalName(m)).join('، ')],
      ws.length ? ['وزن', wmin === wmax ? `${fw(wmin)} گرم` : `${fw(wmin)} تا ${fw(wmax)} گرم، بسته به ${kind ? 'سایز' : 'مدل'}`] : null,
      sizes.length ? [kind === 'wrist' ? 'طول‌های آماده' : 'سایزهای آماده', [...new Set(sizes)].join('، ') + (kind ? '؛ سایزهای دیگر را رستا می‌سازد' : '')] : null,
      p.stone ? ['نگین', 'دارد'] : null,
      ...(p.specs || []).filter((x) => x && x.k && x.v).map((x) => [esc(x.k), esc(x.v)]),
      ['آماده یا سفارشی', p.stock === 'out' ? 'ناموجود؛ مشابهش ساخته می‌شود' : p.ready ? 'آماده‌ی ارسال' : 'ساخت پس از سفارش در کارگاه رستا'],
      code ? ['کد قطعه', `<span dir="ltr">${esc(code)}</span>`] : null,
      ['فاکتور رسمی', 'دارد؛ همیشه در حساب رستای شما می‌ماند']
    ].filter(Boolean);
    return `<dl class="pi-spec">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  }

  /* ---------- راهنمای سایز ---------- */
  function sizeTab(p) {
    const kind = kindOf(p), c = catOf(p.cat) || {};
    if (kind && R.szpTable) {
      const pg = typeof SIZEPG_OF !== 'undefined' ? SIZEPG_OF[kind] : '';
      return `<p>${kind === 'ring' ? 'سایز انگشتر در ایران همان سایز اروپایی است: عدد سایز دور داخلی انگشتر به میلی‌متر است.' : kind === 'wrist' ? 'دستبند با طولش به سانتی‌متر فروخته می‌شود؛ طول دستبند حدود ۱٫۵ سانتی‌متر بیشتر از دور مچ است.' : 'النگو و بنگل در ایران با شماره فروخته می‌شوند؛ هر شماره یک قطر داخلی است.'} اگر سایزتان را نمی‌دانید، سایزیاب رستا با گوشی یا لپ‌تاپ اندازه می‌گیرد.</p>
<div class="pi-acts">${pg ? `<a class="btn o" href="#${pg}">سایزیاب و راهنمای کامل</a>` : ''}</div>
<div class="pi-szt">${R.szpTable(kind)}</div>`;
    }
    if (NECK.includes(c.slug) && R.BZ_CHAIN) {
      return `<p>طول زنجیر جای آویز را روی گردن تعیین می‌کند. طول زنجیر این قطعه در «مشخصات» آمده است؛ طول دیگری خواستید، در سفارش اختصاصی بنویسید.</p>
<div class="pi-chain">${R.chainFig ? R.chainFig().replace('data-on="0"', 'data-on="all"') : ''}<table class="szp-tbl"><thead><tr><th scope="col">طول زنجیر</th><th scope="col">کجای گردن می‌نشیند</th></tr></thead><tbody>${R.BZ_CHAIN.filter((x) => x[2]).map(([v, d]) => `<tr><td>${v}</td><td>${d}</td></tr>`).join('')}</tbody></table></div>`;
    }
    return '';
  }

  /* ---------- ارسال و بازگشت ---------- */
  function shipTab(p) {
    const free = typeof shipFreeMin === 'function' ? shipFreeMin() : 0, pg = typeof pageOf === 'function' ? pageOf('shipping') : null, days = PI().makeDays;
    return `<ul class="pi-list">
<li><b>ارسال بیمه‌شده</b> به سراسر ایران${free ? `؛ رایگان برای خریدهای بالای ${R.tmn(free)} تومان` : ''}. هزینه و روش ارسال در «تکمیل خرید» نشان داده می‌شود.</li>
<li><b>${p.ready ? 'آماده‌ی ارسال' : 'ساخت پس از سفارش'}:</b> ${p.ready ? 'این قطعه آماده است و پس از تأیید پرداخت بسته‌بندی و ارسال می‌شود.' : `این قطعه پس از سفارش در کارگاه رستا ساخته می‌شود${days ? `؛ حدود ${esc(days)}` : '؛ [زمان ساخت]'}.`}</li>
<li><b>فاکتور رسمی</b> با هر خرید؛ برای فروش یا تعویض بعدی، همیشه در حساب رستای شما می‌ماند.</li>
</ul>${pg && pg.body ? `<div class="pi-md">${md(pg.body)}</div>` : ''}${pg ? `<a class="lnk" href="#page-shipping">صفحه‌ی کامل ارسال و بازگشت</a>` : ''}`;
  }

  /* ---------- مشاوره ---------- */
  function consultTab(p) {
    const k = R.contact || {}, url = (typeof SITE === 'function' ? SITE() : '') + (typeof pPath === 'function' ? pPath(p) : ''), msg = `سلام، درباره‌ی «${p.name}» سؤال دارم.${url ? '\n' + url : ''}`, hours = ((typeof SETTINGS !== 'undefined' && SETTINGS.contact) || {}).hours;
    return `<p>${esc(PI().consult || '')}</p>
<div class="pi-acts">${k.wa ? `<a class="btn" href="https://wa.me/${esc(k.wa)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${R.I.chat || ''}پیام در واتس‌اپ</a>` : ''}${k.tel ? `<a class="btn o" href="tel:${esc(k.tel)}">${R.I.phone || ''}تماس تلفنی</a>` : ''}<a class="btn o" href="#visit">گالری رستا</a><a class="btn o" href="#bespoke" data-from="${p.id}">ساخت همین طرح با تغییرات</a></div>
${!k.wa && !k.tel ? '<p class="pi-note">[شماره‌ی واتس‌اپ و تلفن رستا از پنل ← تنظیمات ← اطلاعات تماس وارد می‌شود]</p>' : ''}
<p class="pi-note">ساعت پاسخ‌گویی: ${hours ? esc(hours) : '[ساعت کار گالری]'}</p>`;
  }

  /* ---------- پرسش‌ها ---------- */
  function faqOf(p) {
    const kind = kindOf(p), own = (p.faq || []).filter((x) => x && x.q && x.a);
    const auto = [
      ['قیمت این قطعه چطور حساب می‌شود؟', 'قیمت = وزن طلا × (قیمت روز طلا + اجرت) + ۷٪ سود + متعلقات + ۱۰٪ مالیات از سود و اجرت. قیمت روز طلا خودکار به‌روز می‌شود، پس قیمت این صفحه همیشه قیمت امروز است.'],
      ['فاکتور رسمی دارد؟', 'بله. فاکتور رسمی هر خرید بعد از صدور همیشه در حساب رستای شما می‌ماند تا برای فروش یا تعویض نگران گم شدنش نباشید.'],
      kind ? ['اگر سایز من در سایزهای آماده نبود؟', 'سایزتان را در کادر سایز همین صفحه بنویسید؛ رستا همین طرح را با سایز شما در کارگاه می‌سازد و برای قیمت نهایی و زمان ساخت با شما تماس می‌گیرد.'] : null,
      [p.ready ? 'کی به دستم می‌رسد؟' : 'ساختش چقدر طول می‌کشد؟', p.ready ? 'این قطعه آماده است و پس از تأیید پرداخت، بیمه‌شده ارسال می‌شود.' : `پس از سفارش در کارگاه رستا ساخته می‌شود${PI().makeDays ? `؛ حدود ${PI().makeDays}` : ''}. کارشناس رستا زمان دقیق را خبر می‌دهد.`],
      ['می‌شود همین طرح را با تغییر ساخت؟', 'بله؛ با «ساخت همین طرح با تغییرات» عیار، رنگ طلا، نگین، وزن یا سایز دلخواهتان را بنویسید. طرح نهایی پیش از ساخت برای تأیید شما فرستاده می‌شود.']
    ].filter(Boolean).map(([q, a]) => ({ q, a }));
    return own.concat(auto.filter((a) => !own.some((o) => o.q.trim() === a.q)));
  }

  /* ---------- نظرها ---------- */
  function revTab(p) {
    const l = okRevs(p.id), avg = typeof revAvg === 'function' ? revAvg(l) : 0, ph = session(), mine = ph ? revs().find((r) => +r.pid === p.id && r.phone === ph && r.st === 'wait') : null;
    return `<div class="rv-sum">${l.length ? `<b>${fa(avg)}</b>${stars(avg)}<small>از ${fa(l.length)} نظر</small>` : '<span class="rv-empty">هنوز نظری برای این قطعه نوشته نشده است. اگر آن را دارید، اولین نظر را شما بنویسید.</span>'}<button class="btn o" type="button" data-pi="rv-new" data-id="${p.id}">نوشتن نظر</button></div>
${mine ? '<p class="pi-note rv-wait">نظر شما ثبت شده و پس از بررسی رستا همین‌جا نشان داده می‌شود.</p>' : ''}
${l.length ? `<ul class="rv-list">${l.map((r) => `<li><div class="rv-h">${stars(+r.rate)}<b>${esc(r.name || 'مشتری رستا')}</b>${r.buyer ? '<span class="rv-buy">خریدار این قطعه</span>' : ''}<time>${typeof jdate === 'function' ? jdate(r.at, true) : ''}</time></div><p>${esc(r.text)}</p>${r.reply && r.reply.text ? `<div class="rv-rep"><b>پاسخ رستا</b><p>${esc(r.reply.text)}</p></div>` : ''}</li>`).join('')}</ul>` : ''}`;
  }

  function tabsOf(p) {
    const s = PI(), story = (p.story || '').trim(), sz = sizeTab(p), nRev = okRevs(p.id).length;
    return [
      ['story', 'داستان و جزئیات', story ? `<div class="pi-md">${md(story)}</div>` : `<div class="pi-md"><p>${esc(p.desc || p.note || '')}</p></div>`],
      ['spec', 'مشخصات', specs(p)],
      ['box', s.boxT || 'جعبه‌ی رستا', `<div class="pi-box">${s.boxImg ? `<img src="${esc(IMG(s.boxImg))}" alt="${esc(s.boxT || 'جعبه‌ی رستا')}" loading="lazy">` : ''}<div class="pi-md">${md(s.boxB || '')}</div></div>`],
      ['ship', 'ارسال و بازگشت', shipTab(p)],
      sz ? ['size', NECK.includes((catOf(p.cat) || {}).slug) && !kindOf(p) ? 'طول زنجیر' : 'راهنمای سایز', sz] : null,
      ['consult', 'مشاوره با رستا', consultTab(p)],
      ['faq', 'پرسش‌ها', R.faqHTML ? R.faqHTML(faqOf(p)) : ''],
      s.reviews !== false ? ['rev', nRev ? `نظرها (${fa(nRev)})` : 'نظرها', revTab(p)] : null
    ].filter(Boolean);
  }
  /* desktop: tabs; phone: each part opens on its own */
  function html(p) {
    const T = tabsOf(p);
    return `<section class="pinf wrap" id="pi" aria-label="درباره‌ی ${esc(p.name)}">
<div class="pi-tabs" role="tablist" aria-label="درباره‌ی این قطعه">${T.map(([k, t], i) => `<button type="button" role="tab" id="pit-${k}" aria-controls="pis-${k}" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-pi-tab="${k}">${t}</button>`).join('')}</div>
${T.map(([k, t, b], i) => `<section class="pi-s${i ? '' : ' on'}" id="pis-${k}" role="tabpanel" aria-labelledby="pit-${k}" data-k="${k}"><h3 class="pi-h"><button type="button" aria-expanded="false" aria-controls="pib-${k}" data-pi-acc="${k}">${t}</button></h3><div class="pi-b" id="pib-${k}">${b}</div></section>`).join('')}
</section>`;
  }
  /* under the product name: the stars, if there are reviews; a tap opens «نظرها» */
  function starsLine(p) { const l = okRevs(p.id); return l.length ? `<a class="rv-line" href="#pis-rev" data-pi="rv-go">${stars(revAvg(l))}<span>${fa(revAvg(l))} · ${fa(l.length)} نظر</span></a>` : ''; }
  const phone = () => matchMedia('(max-width: 899px)').matches;
  function show(k, focus) {
    const root = $('#pi'); if (!root) return;
    root.querySelectorAll('[data-pi-tab]').forEach((b) => { const on = b.dataset.piTab === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    root.querySelectorAll('.pi-s').forEach((s) => s.classList.toggle('on', s.dataset.k === k));
  }
  function openAcc(k, force) {
    const s = $(`#pis-${k}`); if (!s) return; const open = force != null ? force : !s.classList.contains('open');
    s.classList.toggle('open', open); const b = s.querySelector('[data-pi-acc]'); if (b) b.setAttribute('aria-expanded', open);
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-pi-tab]'); if (t) { show(t.dataset.piTab); return; }
    const a = e.target.closest('[data-pi-acc]'); if (a) { openAcc(a.dataset.piAcc); return; }
    const g = e.target.closest('[data-pi="rv-go"]'); if (g) { e.preventDefault(); if (phone()) openAcc('rev', true); else show('rev'); const s = $('#pi'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const n = e.target.closest('[data-pi="rv-new"]'); if (n) { revForm(+n.dataset.id); return; }
    const st = e.target.closest('[data-rv-star]'); if (st) { const f = st.closest('form'); f.querySelector('[name="rate"]').value = st.dataset.rvStar; f.querySelectorAll('[data-rv-star]').forEach((x) => { const on = +x.dataset.rvStar <= +st.dataset.rvStar; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(+x.dataset.rvStar === +st.dataset.rvStar)); }); const er = f.querySelector('#e-rvr'); if (er) er.textContent = ''; }
  });
  /* arrow keys move between tabs */
  document.addEventListener('keydown', (e) => {
    const t = e.target.closest && e.target.closest('[data-pi-tab]'); if (!t || !/^Arrow(Left|Right)$|^Home$|^End$/.test(e.key)) return;
    const l = [...document.querySelectorAll('#pi [data-pi-tab]')], i = l.indexOf(t), rtl = getComputedStyle(t).direction === 'rtl';
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? l.length - 1 : (i + ((e.key === 'ArrowLeft') === rtl ? 1 : -1) + l.length) % l.length;
    e.preventDefault(); show(l[j].dataset.piTab, true);
  });

  /* ---------- writing a review: stars, text, name; the phone is confirmed with a code, as for orders ---------- */
  const RATE_W = ['', 'خیلی ضعیف', 'ضعیف', 'متوسط', 'خوب', 'عالی'];
  function revForm(pid) {
    const p = byId(pid); if (!p) return; const a = me();
    openSheet('نظر شما درباره‌ی این قطعه', `<form class="login rv-f" id="rv-f" data-id="${pid}" novalidate>
<div class="added"><span class="im"><img class="wb ld" src="${IMG(p.img)}" alt=""></span><div><b>${esc(p.name)}</b><span>نظر شما پس از بررسی رستا منتشر می‌شود.</span></div></div>
<div class="rv-rate" role="radiogroup" aria-labelledby="rv-rl"><span id="rv-rl">امتیاز شما</span><div>${[1, 2, 3, 4, 5].map((i) => `<button type="button" role="radio" aria-checked="false" data-rv-star="${i}" aria-label="${fa(i)} ستاره، ${RATE_W[i]}">${STAR}</button>`).join('')}</div><input type="hidden" name="rate" value=""></div><span class="err" id="e-rvr" role="alert"></span>
<label for="rv-t">نظر شما<textarea id="rv-t" name="text" rows="4" maxlength="600" placeholder="از کیفیت ساخت، اندازه، رنگ طلا، بسته‌بندی یا تجربه‌ی خریدتان بنویسید."></textarea></label><span class="err" id="e-rvt" role="alert"></span>
<label for="rv-n">نامی که کنار نظر نوشته شود<input id="rv-n" name="fullname" autocomplete="name" maxlength="40" value="${esc((a && a.name) || '')}" placeholder="مثلاً: مریم ر."></label><span class="err" id="e-rvn" role="alert"></span>
<label for="rv-p">شماره‌ی موبایل<input id="rv-p" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="۰۹۱۲ ۰۰۰ ۰۰۰۰" value="${a ? esc(phFa(a.phone)) : ''}"></label><span class="err" id="e-rvp" role="alert"></span>
<p class="opt-note">شماره‌تان نمایش داده نمی‌شود؛ فقط برای تأیید این‌که نظر را یک آدم واقعی نوشته است.</p>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<button class="btn block" type="submit">ثبت نظر</button></form>`);
  }
  document.addEventListener('submit', (e) => {
    const f = e.target; if (!f || f.id !== 'rv-f') return; e.preventDefault();
    if (f.querySelector('[name="website"]').value) return;
    const pid = +f.dataset.id, rate = +f.querySelector('[name="rate"]').value, text = f.querySelector('#rv-t').value.trim(), name = f.querySelector('#rv-n').value.trim(), ph = normPh(f.querySelector('#rv-p').value);
    const err = (id, m) => { const x = f.querySelector('#' + id); if (x) x.textContent = m; };
    ['e-rvr', 'e-rvt', 'e-rvn', 'e-rvp'].forEach((x) => err(x, ''));
    let bad = false;
    if (!(rate >= 1 && rate <= 5)) { err('e-rvr', 'به این قطعه از یک تا پنج ستاره بدهید.'); bad = true; }
    if (text.length < 10) { err('e-rvt', 'دست‌کم یک جمله بنویسید.'); bad = true; }
    if (!name) { err('e-rvn', 'نامی بنویسید که کنار نظر بیاید.'); bad = true; }
    if (!/^09\d{9}$/.test(ph)) { err('e-rvp', 'شماره‌ی موبایل را درست بنویسید (۰۹…).'); bad = true; }
    if (bad) return;
    const save = (phone) => {
      const l = revs();
      if (l.some((r) => +r.pid === pid && r.phone === phone && r.st !== 'rej')) { closeSheet(); toast('برای این قطعه قبلاً نظر داده‌اید.'); return; }
      l.unshift({ id: 'rv' + Date.now().toString(36), pid, at: Date.now(), name, phone, rate, text, st: 'wait', buyer: bought(phone, pid) });
      if (!putRevs(l)) { toast('ثبت نشد؛ دوباره امتحان کنید.'); return; }
      closeSheet(); toast('نظر شما ثبت شد و پس از بررسی رستا منتشر می‌شود.'); R.rerender();
    };
    if (session() === ph) save(ph);
    else otpStart(ph, 'برای ثبت نظر، شماره‌ی موبایلتان را تأیید کنید.', (p2) => { logIn(p2, name); save(p2); });
  });

  window.PINF = { html, starsLine, faqOf };
})();

/* Rasta seasonal themes, panel: فروشگاه ← تم‌های مناسبتی. Loaded after admin.js (tools on window.RADMIN) and season.js (SSN).
   #seasons        every theme, its days (worked out from the calendars, never typed), which one the store shows now, on/off
   #season-<id>    one theme: colour, top strip, the box under the slides (drawing, photo or plain), homepage effect, music,
                   an optional first slide; a small live picture of the homepage with the effect, and a preview in the store */
(() => {
  'use strict';
  const R = window.RADMIN; if (!R || typeof SSN === 'undefined') return;
  const { NAV, VIEWS, ACT, SECTION, card, fIn, fSel, fSw, fSeg, noteBox, chip, empty, toast, ask, show, head, editor, setDirty, paint, persist, esc, fa, oneImg, pickList } = R;
  const $ = (s, r) => (r || document).querySelector(s);
  const sv = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    ssn: sv('<path d="M12 3c.5 4.6 4.4 8.5 9 9-4.6.5-8.5 4.4-9 9-.5-4.6-4.4-8.5-9-9 4.6-.5 8.5-4.4 9-9z"/>'),
    up: sv('<path d="m6 15 6-6 6 6"/>'), down: sv('<path d="m6 9 6 6 6-6"/>'),
    play: sv('<path d="M8 5.5v13l10-6.5z"/>'), stop: sv('<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>'),
    music: sv('<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
    eye: sv('<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    trash: sv('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
    plus: sv('<path d="M12 5v14M5 12h14"/>')
  };
  const db = () => R.db;
  const cfg = () => SSN.load(db().seasons);
  const save = (c) => { db().seasons = { v: 2, mode: c.mode, fixed: c.fixed, list: c.list }; return persist(); };
  const COLORS = ['#7D1528', '#A3203D', '#B0476A', '#1E4A35', '#2F6B3F', '#0F5D57', '#1C2B45', '#8A6A2B', '#111111'];
  /* where a strip, menu item or slide can link to */
  function links() {
    const L = [['#ssn', 'صفحه‌ی ویژه‌ی همین مناسبت'], ['#offers', 'صفحه‌ی تخفیف‌ها'], ['#gifts-list', 'هدیه‌ها'], ['#new-list', 'تازه‌ها'], ['#loved-list', 'محبوب‌ترین‌ها'], ['#best-list', 'پرفروش‌ترین‌ها'], ['#wedding', 'عقد و عروسی'], ['#bespoke', 'سفارش اختصاصی'], ['#atelier', 'آتلیه‌ی رستا'], ['#plate', 'طراحی پلاک'], ['#shop', 'فروشگاه (همه‌ی دسته‌ها)']];
    (typeof CATS !== 'undefined' ? CATS : []).forEach((c) => L.push(['#cat-' + c.slug, 'دسته: ' + c.name]));
    (typeof COLS !== 'undefined' ? COLS : []).forEach((c) => L.push(['#col-' + c.slug, 'کالکشن: ' + c.name]));
    (typeof PAGES !== 'undefined' ? PAGES : []).forEach((p) => L.push(['#' + (p.size ? p.slug : 'page-' + p.slug), 'صفحه: ' + p.title]));
    return L;
  }
  const linkSel = (label, f, v, none) => { const L = links(); if (v && !L.some((x) => x[0] === v)) L.push([v, v]); return fSel(label, f, v, (none ? [['', 'بدون پیوند']] : []).concat(L)); };

  /* ---------- nav ---------- */
  NAV.forEach((g) => { if (g[1].some((x) => x[0] === 'bans') && !g[1].some((x) => x[0] === 'seasons')) { const i = g[1].findIndex((x) => x[0] === 'bans'); g[1].splice(i + 1, 0, ['seasons', 'تم‌های مناسبتی', IC.ssn]); } });
  SECTION.season = 'seasons';

  /* ---------- status of one theme ---------- */
  function state(t, c) {
    const shown = SSN.pick(Object.assign({}, c, { list: c.list }), Date.now());
    if (!t.on) return chip('st-draft', 'خاموش');
    const n = SSN.next(t);
    if (n && n.in === 0) return shown && shown.id === t.id ? chip('st-ok', 'الان در فروشگاه') : chip('st-warn', `هم‌زمان؛ «${esc(shown ? shown.name : '')}» نشان داده می‌شود`);
    return !n ? chip('st-draft', 'در یک سال آینده نیست') : chip('plain', n.in === 1 ? 'از فردا' : `${fa(n.in)} روز دیگر`);
  }
  const sndTxt = (t) => (t.snd && t.snd.src ? (t.snd.src === 'file' ? 'موسیقی خودتان' : 'موسیقی ساخته‌ی سایت') : '');
  const whenTxt = (t) => { const n = SSN.next(t); return n ? (n.in === 0 ? 'الان: ' : 'بار بعد: ') + SSN.range(n.w) : ''; };

  /* ---------- #seasons ---------- */
  VIEWS.seasons = () => {
    head('تم‌های مناسبتی');
    const c0 = cfg(), now = SSN.pick(c0);
    const next = c0.list.filter((t) => t.on && t.kind !== 'mourn' && SSN.nextIn(t) > 0).sort((a, b) => SSN.nextIn(a) - SSN.nextIn(b))[0];
    editor({
      data: c0,
      re: /^(mode|fixed|list\.\d+\.on)$/,
      view: (d) => `<div class="stack" style="gap:16px;max-width:900px">
${card('', '', `<div class="sa-now">${now ? `<span class="sa-dot" style="--c:${esc(now.color)}">${IC.ssn}</span><div style="flex:1;min-width:200px"><b>الان در فروشگاه: ${esc(now.name)}</b><small>${esc(whenTxt(now))}${now.kind !== 'mourn' && now.fx && now.fx.type ? ' · ' + esc(SSN.fxName(now.fx.type)) : ''}${now.kind !== 'mourn' && sndTxt(now) ? ' · ' + sndTxt(now) : ''}</small></div><a class="btn o sm" href="index.html?theme=${esc(now.id)}" target="_blank" rel="noopener">${IC.eye}دیدن در فروشگاه</a><a class="btn o sm" href="#season-${esc(now.id)}">ویرایش</a>`
  : `<span class="sa-dot" style="--c:#C9C9CF">${IC.ssn}</span><div style="flex:1"><b>الان هیچ تمی روشن نیست</b><small>فروشگاه با ظاهر همیشگی دیده می‌شود.</small></div>`}</div>
${next ? `<p style="margin:14px 0 0;color:var(--mute);font-size:13.5px">بعدی: <b style="color:var(--ink)">${esc(next.name)}</b>، ${SSN.nextIn(next) === 1 ? 'از فردا' : fa(SSN.nextIn(next)) + ' روز دیگر'} (${esc(SSN.when(next))}).</p>` : ''}`)}
${card('چه وقت تم عوض شود', '', `<div class="stack">${fSeg('', 'mode', d.mode, [['auto', 'خودکار با تقویم'], ['fixed', 'همیشه یک تم'], ['off', 'خاموش']])}
${d.mode === 'fixed' ? fSel('کدام تم', 'fixed', d.fixed, d.list.map((t) => [t.id, t.name])) : ''}
${noteBox(d.mode === 'auto' ? 'تاریخ‌ها را لازم نیست بزنید: هر تم روزهای مناسبتش را خودش از تقویم شمسی، میلادی و قمری پیدا می‌کند و بعد خودش خاموش می‌شود. اگر دو تم هم‌زمان باشند، تمی که روزش نزدیک‌تر است نشان داده می‌شود؛ در روزهای سوگواری تم‌های جشن خاموش می‌شوند.' : d.mode === 'fixed' ? 'این تم بدون توجه به تقویم نشان داده می‌شود تا دوباره «خودکار با تقویم» را بزنید.' : 'هیچ تمی نشان داده نمی‌شود.')}</div>`)}
${card('تم‌ها', 'هر تم فقط نوار بالای سایت، یک باکس زیر اسلایدهای صفحه‌ی اصلی، افکت صفحه‌ی اصلی، موسیقی و (اگر بخواهید) اولین اسلاید را عوض می‌کند.', `<div class="sa-list">${d.list.map((t, i) => `<div class="sa-row">
  <span class="sa-dot" style="--c:${esc(t.color)}"></span>
  <a class="tx" href="#season-${esc(t.id)}" style="color:inherit;text-decoration:none"><b>${esc(t.name)}</b><small>${esc(whenTxt(t))}${t.kind === 'mourn' ? ' · بدون افکت و موسیقی' + (t.nodisc !== false ? ' و بدون تخفیف' : '') : (t.fx && t.fx.type ? ' · ' + esc(SSN.fxName(t.fx.type)) : '') + (sndTxt(t) ? ' · ' + sndTxt(t) : '') + (t.disc && t.disc.on ? ' · تخفیف ' + fa(t.disc.pct) + '٪' : '') + (t.feat && (t.feat.items || []).length ? ' · ' + fa(t.feat.items.length) + ' قطعه‌ی ویژه' : '')}</small></a>
  <span class="chips">${state(t, d)}</span>
  ${fSw('روشن', `list.${i}.on`, t.on)}
  <a class="btn o sm" href="#season-${esc(t.id)}">ویرایش</a>
</div>`).join('')}</div>`)}
</div>`,
      save: (d) => { if (!save(d)) return { err: 'ذخیره نشد؛ فضای مرورگر پر است.' }; return { msg: 'ذخیره شد و روی فروشگاه اعمال شد.' }; }
    });
  };

  /* ---------- #season-<id> ---------- */
  let mini = null;
  const stopMini = () => { if (mini) { mini.stop(); mini = null; } };
  const stopSnd = () => { if (SSN.MUS.on) SSN.MUS.stop(); const b = $('[data-act="sa-play"]'); if (b) b.innerHTML = IC.play + 'پخش نمونه'; };
  addEventListener('hashchange', () => { stopMini(); stopSnd(); });
  function startMini(d) {
    stopMini();
    const cv = $('#sa-mini-cv'); if (!cv || !d.fx || !d.fx.type || d.kind === 'mourn') return;
    mini = SSN.FX(cv, { type: d.fx.type, n: d.fx.n, color: d.color, box: true });
  }
  /* a small picture of the homepage top with this theme: strip, slide, the box, the effect */
  const miniHTML = (d) => `<div class="sa-mini" id="sa-mini" style="--c:${esc(d.color)};--tc:${SSN.textOn(d.color)};--ink2:${SSN.inkOn(d.color)}">
  ${d.strip.on && d.strip.text ? `<div class="mstrip"><span data-mini="st">${d.kind === 'mourn' ? '' : '✦ '}${esc(d.strip.text)}</span>${d.strip.label && d.strip.link ? `<u data-mini="lb">${esc(d.strip.label)}</u>` : ''}</div>` : ''}
  <div class="mhero" style="background-image:url('${esc(typeof IMG === 'function' ? IMG(d.kind !== 'mourn' && d.slide.on && (d.slide.d || d.slide.m) ? d.slide.d || d.slide.m : 'hero_d') : '')}')">${d.kind !== 'mourn' && d.slide.on && d.slide.t ? `<b style="background:rgba(0,0,0,.35);padding:6px 12px;border-radius:8px">${esc(d.slide.t)}</b>` : ''}${d.kind === 'mourn' && d.ribbon !== false ? '<span class="rb" aria-hidden="true"></span>' : ''}</div>
  ${d.kind === 'mourn' ? '' : `<div class="mbox" id="sa-mbox">${SSN.boxHTML(d, { mini: 1 })}</div>`}
  <canvas id="sa-mini-cv" aria-hidden="true"></canvas>
</div>`;
  VIEWS['season-'] = (id) => {
    const c = cfg(), idx = c.list.findIndex((t) => t.id === id);
    if (idx < 0) { head('تم مناسبتی', ['seasons', 'تم‌های مناسبتی']); show(empty('این تم پیدا نشد.', '', '<a class="btn o" href="#seasons">همه‌ی تم‌ها</a>')); return; }
    const t0 = c.list[idx], e0 = (t0.ev || [])[0] || {}, oneEv = (t0.ev || []).length === 1 && t0.kind !== 'mourn';
    head(t0.name, ['seasons', 'تم‌های مناسبتی'], `<button class="btn o sm" type="button" data-act="sa-try">${IC.eye}پیش‌نمایش در فروشگاه</button>`);
    editor({
      data: Object.assign(SSN.clone(t0), { win: t0.win || { b: e0.b || 0, a: e0.a || 0 } }),
      re: /^(on|snd\.src|snd\.style|fx\.type|fx\.n|slide\.on|strip\.on|box\.on|box\.bg|box\.art|box\.img|ribbon|disc\.on|nodisc)$/,
      onChange: (f, d) => {
        if (/^win\.[ab]$/.test(f)) { const b = +d.win.b, a = +d.win.a, w = $('.sa-when b'); if (w && b >= 0 && b <= 40 && a >= 0 && a <= 40) { const t = Object.assign({}, d, { win: { b, a } }), nx = SSN.next(t); w.textContent = nx ? (nx.in === 0 ? 'الان روشن است: ' : nx.in === 1 ? 'از فردا: ' : `${fa(nx.in)} روز دیگر: `) + SSN.range(nx.w) : 'در یک سال آینده نیست'; } }
        const m = $('#sa-mini'); if (!m) return;
        if (/^strip\./.test(f)) { const e = m.querySelector('[data-mini="st"]'); if (e) e.textContent = (d.kind === 'mourn' ? '' : '✦ ') + d.strip.text; const l = m.querySelector('[data-mini="lb"]'); if (l) l.textContent = d.strip.label; }
        if (/^box\.(t|s|c|link)$/.test(f)) { const bx = $('#sa-mbox'); if (bx) bx.innerHTML = SSN.boxHTML(d, { mini: 1 }); }
        if (f === 'snd.vol' && SSN.MUS.on) stopSnd();
        if (f === 'color' && /^#[0-9a-f]{6}$/i.test(d.color)) { m.style.setProperty('--c', d.color); m.style.setProperty('--tc', SSN.textOn(d.color)); m.style.setProperty('--ink2', SSN.inkOn(d.color)); const bx = $('#sa-mbox'); if (bx) bx.innerHTML = SSN.boxHTML(d, { mini: 1 }); document.querySelectorAll('.sa-sw button').forEach((x) => x.classList.toggle('on', x.dataset.c.toLowerCase() === d.color.toLowerCase())); }
      },
      view: (d) => {
        setTimeout(() => startMini(d), 0);
        const mourn = d.kind === 'mourn', s = d.snd, b = d.box;
        return `<div class="stack" style="gap:16px;max-width:900px">
<nav class="jump" aria-label="بخش‌ها"><a href="#" data-act="jump" data-to="sa-gen">کلی</a><a href="#" data-act="jump" data-to="sa-top">نوار بالا</a>${mourn ? '' : '<a href="#" data-act="jump" data-to="sa-box">باکس</a><a href="#" data-act="jump" data-to="sa-disc">تخفیف</a><a href="#" data-act="jump" data-to="sa-feat">قطعه‌های ویژه</a><a href="#" data-act="jump" data-to="sa-fx">افکت</a><a href="#" data-act="jump" data-to="sa-snd">موسیقی</a><a href="#" data-act="jump" data-to="sa-sl">اسلاید</a>'}</nav>
${card('صفحه‌ی اصلی با این تم', 'نمونه‌ی کوچک؛ برای دیدن کامل «پیش‌نمایش در فروشگاه» را بزنید.', miniHTML(d))}
${card('کلی', '', `<div class="stack">
${fSw('روشن', 'on', d.on, 'خاموش باشد، در روزهایش هم نشان داده نمی‌شود.')}
${(() => { const nx = SSN.next(d); return `<div class="sa-when"><span class="fl">روزهای این تم (خودکار از تقویم)</span><b>${nx ? (nx.in === 0 ? 'الان روشن است: ' : nx.in === 1 ? 'از فردا: ' : `${fa(nx.in)} روز دیگر: `) + esc(SSN.range(nx.w)) : 'در یک سال آینده نیست'}</b><small>${esc(SSN.rule(d))}</small></div>`; })()}
${oneEv ? `<div class="cols2">${fIn('شروع: چند روز پیش از مناسبت', 'win.b', d.win.b, { t: 'n', im: 'numeric', unit: 'روز', hint: '۰ یعنی از خود روز مناسبت.' })}${fIn('پایان: چند روز بعد از مناسبت', 'win.a', d.win.a, { t: 'n', im: 'numeric', unit: 'روز', hint: '۰ یعنی آخر همان روز؛ ۱ یعنی روز بعد هم.' })}</div><small class="fh" style="margin-top:-6px">تاریخ مناسبت هر سال خودکار پیدا می‌شود؛ این‌جا فقط می‌گویید کمپین چند روز زودتر شروع و چند روز بعد تمام شود. تم و تخفیفش با هم شروع و تمام می‌شوند.</small>` : ''}
${mourn ? '' : `<div class="f"><span class="fl">رنگ تم</span><div class="sa-sw">${COLORS.map((x) => `<button type="button" data-act="sa-col" data-c="${x}" style="--c:${x}" class="${x.toLowerCase() === String(d.color).toLowerCase() ? 'on' : ''}" aria-label="رنگ ${x}"></button>`).join('')}<input type="color" data-f="color" value="${esc(d.color)}" aria-label="رنگ دلخواه"></div><small class="fh">رنگ نوار بالا و باکس. رنگ نوشته روی آن خودکار سفید یا مشکی می‌شود تا خوانا بماند.</small></div>`}
${mourn ? fSw('روبان مشکی کوچک بالای صفحه', 'ribbon', d.ribbon !== false, 'در روزهای سوگواری افکت، موسیقی، باکس و اسلاید ویژه‌ی تم‌های جشن خاموش است.') + fSw('در این روزها هیچ تخفیفی نشان داده نشود', 'nodisc', d.nodisc !== false, '«ردیف تخفیف» صفحه‌ی اصلی و تخفیف قطعه‌ها در روزهای سوگواری پنهان می‌شود و بعد خودش برمی‌گردد.') : ''}
</div>`, { id: 'sa-gen' })}
${card('نوار بالای سایت', mourn ? 'اختیاری: یک خط تسلیت در نوار بالا (کامپیوتر).' : 'نوار باریک بالای سایت در کامپیوتر.', `<div class="stack">
${fSw('نوار بالا', 'strip.on', d.strip.on)}
${d.strip.on ? `${fIn('متن نوار', 'strip.text', d.strip.text, { max: 90 })}${mourn ? '' : `<div class="cols2">${fIn('متن پیوند', 'strip.label', d.strip.label, { opt: 1, max: 24 })}${linkSel('پیوند به', 'strip.link', d.strip.link, true)}</div>`}` : ''}
</div>`, { id: 'sa-top' })}
${mourn ? '' : card('باکس زیر اسلایدها', 'در صفحه‌ی اصلی، زیر اسلایدها؛ هم گوشی، هم کامپیوتر.', `<div class="stack">
${fSw('باکس', 'box.on', b.on)}
${b.on ? `<div class="cols2">${fIn('عنوان', 'box.t', b.t, { max: 30 })}${fIn('یک جمله', 'box.s', b.s, { opt: 1, max: 90 })}</div>
<div class="cols2">${fIn('متن دکمه', 'box.c', b.c, { opt: 1, max: 22 })}${linkSel('پیوند به', 'box.link', b.link, true)}</div>
${fSeg('پس‌زمینه', 'box.bg', b.bg, [['art', 'طرح مناسبت'], ['photo', 'عکس خودتان'], ['none', 'ساده (فقط رنگ)']])}
${b.bg === 'art' ? fSel('طرح', 'box.art', b.art || d.id, SSN.ARTS) + '<small class="fh" style="margin-top:-8px">طرح خطی ظریف به رنگ نوشته، سمت چپ باکس.</small>' : ''}
${b.bg === 'photo' ? oneImg('عکس پس‌زمینه (افقی، حدود ۲۰۰۰×۶۰۰)', 'box.img', b.img, 'سمت راست عکس (جای نوشته) کمی تیره می‌شود تا نوشته خوانا بماند.') : ''}` : ''}
</div>`, { id: 'sa-box' })}
${mourn ? '' : card('تخفیف این مناسبت', 'اختیاری. در همان روزهای تم شروع و تمام می‌شود و در صفحه‌ی اصلی جای «ردیف تخفیف» را می‌گیرد (با شمارش معکوس تا پایانش). تخفیف فقط از اجرت کم می‌شود.', `<div class="stack">
${fSw('تخفیف مناسبت', 'disc.on', d.disc.on)}
${d.disc.on ? `<div class="cols2">${fIn('عنوان', 'disc.title', d.disc.title, { max: 40, ph: 'مثلاً تخفیف‌های یلدا' })}${fIn('درصد پیش‌فرض تخفیف اجرت', 'disc.pct', d.disc.pct, { t: 'n', unit: '٪', im: 'numeric' })}</div>
${fIn('زیرعنوان', 'disc.sub', d.disc.sub, { opt: 1, max: 90 })}
<div class="f"><span class="fl">قطعه‌های تخفیف‌دار</span><small class="fh">برای هر قطعه می‌توانید درصد جدا بگذارید؛ خالی بماند، درصد پیش‌فرض اعمال می‌شود.</small>${pickList('disc.items', (d.disc.items || []).map((x) => +x.id), { pct: 'disc.items', def: d.disc.pct })}</div>` : ''}
</div>`, { id: 'sa-disc' })}
${mourn ? '' : card('قطعه‌های ویژه‌ی این مناسبت', 'اختیاری. قطعه‌هایی که مال این مناسبت‌اند ولی تخفیف ندارند (مثلاً پلاک هندوانه برای یلدا): با قیمت عادی، کنار قطعه‌های تخفیف‌دار همین مناسبت، در ردیف صفحه‌ی اصلی و در «صفحه‌ی ویژه‌ی همین مناسبت» (#ssn) نشان داده می‌شوند. اگر قطعه‌ای را در هر دو بگذارید، تخفیفش اعمال می‌شود.', `<div class="stack">
<div class="cols2">${fIn('عنوان ردیف و صفحه', 'feat.title', d.feat.title, { max: 40, ph: 'ویژه‌ی ' + d.name })}${fIn('زیرعنوان', 'feat.sub', d.feat.sub, { opt: 1, max: 90, ph: d.disc && d.disc.on ? d.disc.sub : '' })}</div>
<div class="f"><span class="fl">قطعه‌ها (بدون تخفیف)</span>${pickList('feat.items', (d.feat.items || []).map(Number))}</div>
<small class="fh">وقتی این فهرست خالی نیست، در روزهای این تم ردیف صفحه‌ی اصلی «${esc(d.feat.title || 'ویژه‌ی ' + d.name)}» می‌شود: اول قطعه‌های تخفیف‌دار با شمارش معکوس، بعد این‌ها. برای دکمه‌ی باکس یا نوار بالا «صفحه‌ی ویژه‌ی همین مناسبت» را انتخاب کنید.</small>
</div>`, { id: 'sa-feat' })}
${mourn ? '' : card('افکت صفحه‌ی اصلی', 'فقط روی صفحه‌ی اصلی می‌بارد، نه روی بخش «سفارش اختصاصی» و نه صفحه‌های دیگر. بازدیدکننده با دکمه‌ی کوچک پایین صفحه خاموشش می‌کند؛ برای کسی که در دستگاهش «کاهش حرکت» را زده خاموش شروع می‌شود.', `<div class="stack">
${fSel('افکت', 'fx.type', d.fx.type, SSN.FXS)}
${d.fx.type ? `${fSeg('مقدار', 'fx.n', d.fx.n, [['low', 'کم'], ['mid', 'متوسط'], ['high', 'زیاد']])}${fSw('در گوشی هم', 'fx.phone', d.fx.phone !== false)}` : ''}
</div>`, { id: 'sa-fx' })}
${mourn ? '' : card('موسیقی', 'هیچ‌وقت خودش با باز شدن سایت پخش نمی‌شود (مرورگرها هم اجازه نمی‌دهند). در صفحه‌ی اصلی کنار دکمه‌ی افکت یک دکمه‌ی موسیقی می‌آید؛ بازدیدکننده با یک لمس پخشش می‌کند و انتخابش یادش می‌ماند. با رفتن به صفحه‌های دیگر قطع نمی‌شود.', `<div class="stack">
${fSeg('', 'snd.src', s.src, [['', 'بی‌صدا'], ['gen', 'آهنگ ساخته‌ی سایت'], ['file', 'فایل خودتان']])}
${s.src === 'gen' ? `${fSel('سبک', 'snd.style', s.style, SSN.STYLES)}<small class="fh" style="margin-top:-8px">ملودی کوتاه و آرامی که خود سایت می‌سازد (بدون فایل و بدون حق پخش) و تکرار می‌شود.</small>` : ''}
${s.src === 'file' ? `<div class="sa-snd"><label class="btn o sm" style="cursor:pointer">${IC.music}${s.file ? 'عوض کردن فایل' : 'انتخاب فایل صدا'}<input type="file" accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,.mp3,.m4a,.aac,.ogg,.wav" data-sa-aud hidden></label>${s.file ? `<span style="font-size:13px;color:var(--mute)">${esc(s.fname || 'فایل صدا')}</span>` : '<span style="font-size:13px;color:var(--mute)">MP3 یا M4A، حداکثر ۸ مگابایت</span>'}</div>${noteBox('فقط موسیقی‌ای بگذارید که حق پخشش را دارید (خریده‌اید یا مجوز استفاده‌ی تجاری دارد).', 1)}` : ''}
${s.src ? `<div class="cols2"><label class="f"><span class="fl">بلندی صدا</span><span class="sa-vol"><input type="range" min="10" max="100" step="5" data-f="snd.vol" data-t="n" value="${+s.vol || 45}"><b>${fa(+s.vol || 45)}٪</b></span></label><div class="f" style="align-self:end"><button class="btn o sm" type="button" data-act="sa-play">${SSN.MUS.on ? IC.stop + 'توقف' : IC.play + 'پخش نمونه'}</button></div></div>
${fSw('با اولین کلیک بازدیدکننده روی صفحه پخش شود', 'snd.auto', s.auto, 'خاموش (پیشنهادی): فقط با دکمه‌ی موسیقی. روشن: با اولین لمس یا کلیک هر جای صفحه شروع می‌شود، مگر بازدیدکننده قبلاً قطعش کرده باشد.')}` : ''}
</div>`, { id: 'sa-snd' })}
${mourn ? '' : card('اسلاید ویژه‌ی صفحه‌ی اصلی', 'اختیاری: در روزهای این تم، اولین اسلاید صفحه‌ی اصلی. عکس مناسبت را رستا می‌دهد.', `<div class="stack">
${fSw('اسلاید ویژه', 'slide.on', d.slide.on)}
${d.slide.on ? `<div class="cols2">${oneImg('عکس کامپیوتر (افقی، حدود ۲۴۰۰×۱۲۰۰)', 'slide.d', d.slide.d)}${oneImg('عکس گوشی (عمودی، حدود ۱۲۰۰×۱۵۰۰)', 'slide.m', d.slide.m)}</div>
<div class="cols2">${fIn('عنوان', 'slide.t', d.slide.t, { max: 40 })}${fIn('یک جمله', 'slide.s', d.slide.s, { opt: 1, max: 110 })}</div>
<div class="cols2">${fIn('متن دکمه', 'slide.c', d.slide.c, { max: 22 })}${linkSel('پیوند دکمه', 'slide.href', d.slide.href)}</div>
${fIn('توضیح عکس (برای گوگل و نابینایان)', 'slide.alt', d.slide.alt, { opt: 1 })}` : ''}
</div>`, { id: 'sa-sl' })}
</div>`;
      },
      save: (d) => {
        if (!/^#[0-9a-f]{6}$/i.test(d.color)) d.color = t0.color;
        if (d.strip.on && !String(d.strip.text).trim()) return { err: 'متن نوار بالا را بنویسید یا نوار را خاموش کنید.', f: 'strip.text' };
        if (d.strip.label && !d.strip.link) return { err: 'برای متن پیوند، صفحه‌ای انتخاب کنید.', f: 'strip.link' };
        if (d.kind !== 'mourn' && d.box.on) {
          if (!String(d.box.t).trim()) return { err: 'عنوان باکس را بنویسید یا باکس را خاموش کنید.', f: 'box.t' };
          if (d.box.c && !d.box.link) return { err: 'برای دکمه‌ی باکس، صفحه‌ای انتخاب کنید.', f: 'box.link' };
          if (d.box.bg === 'photo' && !d.box.img) return { err: 'عکس پس‌زمینه را انتخاب کنید، یا «طرح مناسبت» یا «ساده» را بزنید.', f: 'box.bg' };
        }
        if (d.kind !== 'mourn' && d.slide.on) {
          if (!(d.slide.d || d.slide.m)) return { err: 'برای اسلاید ویژه دست‌کم یک عکس انتخاب کنید، یا اسلاید را خاموش کنید.', f: 'slide.on' };
          if (!String(d.slide.t).trim()) return { err: 'عنوان اسلاید را بنویسید.', f: 'slide.t' };
        }
        if (d.snd.src === 'file' && !d.snd.file) return { err: 'فایل صدا را انتخاب کنید یا «آهنگ ساخته‌ی سایت» را بزنید.', f: 'snd.src' };
        let win = null;
        if (oneEv) { const b = +d.win.b, a = +d.win.a; if (!(b >= 0 && b <= 40)) return { err: 'شروع را بین ۰ تا ۴۰ روز پیش از مناسبت بنویسید.', f: 'win.b' }; if (!(a >= 0 && a <= 40)) return { err: 'پایان را بین ۰ تا ۴۰ روز بعد از مناسبت بنویسید.', f: 'win.a' }; d.win = { b, a }; win = b === (e0.b || 0) && a === (e0.a || 0) ? null : { b, a }; }
        if (d.kind !== 'mourn' && d.disc.on) {
          if (!String(d.disc.title).trim()) return { err: 'عنوان تخفیف را بنویسید.', f: 'disc.title' };
          if (!(+d.disc.pct >= 1 && +d.disc.pct <= 100)) return { err: 'درصد تخفیف را بین ۱ تا ۱۰۰ بنویسید.', f: 'disc.pct' };
          if (!(d.disc.items || []).length) return { err: 'قطعه‌های تخفیف‌دار را انتخاب کنید یا تخفیف را خاموش کنید.', f: 'disc.on' };
          d.disc.items = d.disc.items.map((x) => ({ id: +x.id, pct: x.pct === '' || x.pct == null ? '' : +x.pct }));
        }
        d.feat = { title: String(d.feat.title || '').trim(), sub: String(d.feat.sub || '').trim(), items: (d.feat.items || []).map(Number).filter(Boolean) };
        const c2 = cfg(), i = c2.list.findIndex((t) => t.id === id); if (i < 0) return { err: 'این تم دیگر نیست.' };
        c2.list[i] = SSN.fill(Object.assign({}, d, { win }));
        if (!save(c2)) return { err: 'ذخیره نشد؛ فضای مرورگر پر است.' };
        return { msg: 'ذخیره شد و روی فروشگاه اعمال شد.' };
      }
    });
  };
  ACT['sa-col'] = (b) => { const E = R.ED; if (!E) return; E.draft.color = b.dataset.c; setDirty(true); paint(true); };
  ACT['sa-play'] = (b) => {
    const E = R.ED; if (!E) return;
    if (SSN.MUS.on) { stopSnd(); return; }
    const c = SSN.sndCfg(E.draft); if (!c) return;
    c.onfail = () => { toast('مرورگر این فایل را پخش نکرد.', true); b.innerHTML = IC.play + 'پخش نمونه'; };
    if (SSN.MUS.play(c)) b.innerHTML = IC.stop + 'توقف';
  };
  ACT['sa-try'] = () => {
    const E = R.ED; if (!E) return;
    try { localStorage.setItem('rasta2-ssn-try', JSON.stringify(E.draft)); } catch (e) { toast('پیش‌نمایش باز نشد؛ فضای مرورگر پر است.', true); return; }
    window.open('index.html?theme=try#home', '_blank', 'noopener');
  };
  /* the gallery's own music file: kept with the uploaded pictures (IndexedDB) */
  document.addEventListener('change', async (e) => {
    const el = e.target; if (!el.matches || !el.matches('input[data-sa-aud]') || !el.files.length) return;
    const E = R.ED, f = el.files[0]; if (!E) return;
    if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|wav)$/i.test(f.name)) { toast('این فایل صدا نیست.', true); return; }
    if (f.size > 8 * 1048576) { toast('فایل بیشتر از ۸ مگابایت است؛ کوتاه‌ترش کنید.', true); return; }
    toast('در حال ذخیره‌ی فایل صدا…');
    stopSnd();
    const key = await RMedia.put(f); if (!key) { toast('ذخیره نشد.', true); return; }
    Object.assign(E.draft.snd, { file: key, fname: f.name, src: 'file' }); setDirty(true); paint(true); toast('فایل صدا آماده است؛ «ذخیره» را بزنید.');
  });
  /* the % next to the volume slider */
  document.addEventListener('input', (e) => { const el = e.target; if (el.matches && el.matches('.sa-vol input')) { const b = el.parentNode.querySelector('b'); if (b) b.textContent = fa(el.value) + '٪'; } });

  /* ---------- dashboard ---------- */
  function todo() {
    const c = cfg(); if (c.mode !== 'auto') return [];
    const soon = c.list.filter((t) => t.on && t.kind !== 'mourn' && (SSN.nextIn(t) || 99) <= 7 && SSN.nextIn(t) > 0);
    return [[soon.length, soon.length === 1 ? `تم «${esc(soon[0].name)}» ${SSN.nextIn(soon[0]) === 1 ? 'از فردا' : fa(SSN.nextIn(soon[0])) + ' روز دیگر'} روشن می‌شود` : 'تم مناسبتی که تا یک هفته‌ی دیگر روشن می‌شود', 'متن، باکس، افکت و موسیقی‌اش را یک بار ببینید', soon.length === 1 ? '#season-' + soon[0].id : '#seasons']];
  }
  window.SEASA = { todo };
})();
